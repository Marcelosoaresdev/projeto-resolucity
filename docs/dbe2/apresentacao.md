# DBE2 — Roteiro da apresentação (3 slides)

Material de apoio para a apresentação de **Banco de Dados 2 / Desenvolvimento
Backend 2**: transações complexas e consultas complexas sobre as tabelas
relacionadas, com subqueries, stored procedures e triggers.

**Duração sugerida:** 6 a 8 minutos + perguntas.
**Material pronto:** `docs/dbe2/apresentacao-dbe2.pptx` (3 slides, 16:9) — importe
no Canva em *Importar arquivo*.

---

## Slide 1 — Capa e o mapa

**Título:** Transações e consultas complexas no Resolucity
**Subtítulo:** Onde cada item da disciplina foi implementado de verdade — no banco, não no slide.

**Os cinco itens e onde cada um foi implementado:**

| Item da disciplina | Onde no Resolucity |
|---|---|
| Transação complexa | criação do relato: uma transação com procedure e 4 triggers |
| Stored procedures | `criar_relato`, `resumo_por_categoria`, `registrar_tentativa_login` |
| Triggers | validar categoria, gerar protocolo, auditar status, contar por categoria |
| Subqueries | `NOT EXISTS`, subquery escalar correlacionada, subquery no `FROM` |
| Window function | `RANK()` no ranking de resolução por categoria |

**Ponto de partida (faixa amarela):** 5 tabelas, 1 única FK e **zero função, zero
trigger, zero procedure**.

> **Nota:** dizer que aqui cada item virou código rodando no Postgres do
> Resolucity — não um desenho de slide. Card no board: **#29**, PR **#30**.

---

## Slide 2 — A transação complexa

**O problema:** `createReport` fazia `INSERT` e depois `UPDATE` do protocolo como
**duas queries soltas no pool** — sem atomicidade e sem rollback. Se a segunda
falhassem, o relato ficava salvo sem protocolo e sem como desfazer.

**A solução:** transação explícita que retém a conexão do pool
(`BEGIN` → `criar_relato(...)` → `COMMIT`, com `ROLLBACK` em caso de erro), a
stored procedure validando categoria e tipo no banco, e os triggers gerando o
protocolo, gravando a auditoria e atualizando os contadores.

**O que o banco faz sozinho (verificado):** protocolo `RC-33-202611302002317543`
gerado no trigger AFTER INSERT · evento `criado` gravado em `report_events` ·
contadores de `category_stats` atualizados.

> **Nota:** este é o slide do antes e depois. Mostrar o problema concreto (duas
> queries soltas) e a solução. Se der tempo, abrir o terminal e mostrar o
> `SELECT` do protocolo gerado pelo trigger.

---

## Slide 3 — As consultas complexas

**GET `/api/dashboard/insights`** — cada consulta usa um recurso diferente do SQL:

| Consulta | Recurso SQL | Resultado no banco de hoje |
|---|---|---|
| Categorias que nunca receberam relato | anti-join com `NOT EXISTS` | 9 de 16 categorias |
| Relatos pendentes há mais de 15 dias | `JOIN reports × users` + intervalo | 20 relatos (62 e 63 dias) |
| Ranking das categorias por taxa de resolução | subquery no `FROM` + `RANK() OVER` | Infraestrutura em 1º, com 5 relatos |
| Usuários que nunca protocolaram relato | subquery escalar correlacionada | 1 cidadão com 0 relatos |
| Categorias órfãs (nos relatos, fora do catálogo) | subquery correlacionada + `GROUP BY` | 4 categorias legadas |

**O passivo que as consultas revelaram:** as 4 categorias órfãs são relatos
antigos gravados com texto livre, antes do catálogo existir. O trigger de
validação já impede que isso volte a acontecer — categoria inválida é recusada
pelo banco com SQLSTATE 23503.

> **Nota:** vá linha a linha mostrando o recurso SQL e o número real que saiu do
> banco de produção. O último bloco é o mais forte para a banca: as consultas
> complexas encontraram um passivo de dados que o time não sabia que tinha.

---

## Detalhes técnicos (para as perguntas)

### Transação explícita

```js
// src/database/transacao.js
const client = await pool.connect();   // o Pool entrega conexões diferentes
await client.query('BEGIN');            // a cada query: um BEGIN solto não
try {                                    // garantiria atomicidade
    const resultado = await callback(client);
    await client.query('COMMIT');
    return resultado;
} catch (error) {
    await client.query('ROLLBACK');
    throw error;
} finally {
    client.release();
}
```

### Stored procedures e functions criadas

| Objeto | Assinatura |
|---|---|
| `criar_relato` | `(p_userId, p_categoria, p_tipo, p_endereco, p_descricao, p_latitude, p_longitude) RETURNS reports` |
| `resumo_por_categoria` | `(p_period, p_start, p_end) RETURNS TABLE(categoria, total, resolvidos, pendentes, em_andamento)` |
| `registrar_tentativa_login` | `(p_email, p_sucesso) RETURNS TABLE(login_email, failed_attempts, locked_until, bloqueado)` |
| `conta_bloqueada` | `(p_email) RETURNS TABLE(login_email, bloqueado, locked_until, minutos_restantes)` |

### Triggers criados

| Trigger | Momento | Efeito |
|---|---|---|
| `trg_reports_before_insert` | BEFORE INSERT | normaliza e valida a categoria contra o catálogo |
| `trg_reports_after_insert` | AFTER INSERT | gera o protocolo, grava a auditoria, atualiza os contadores |
| `trg_reports_before_update` | BEFORE UPDATE | carimbo de `atualizadoEm` |
| `trg_reports_after_update` | AFTER UPDATE | auditoria da mudança de status e ajuste dos contadores |

### O gotcha de PL/pgSQL que vale contar

O parâmetro de saída da procedure se chama `login_email` (e não `email`) porque,
em PL/pgSQL, o nome do parâmetro de saída vira uma variável e passaria a colidir
com a coluna `email` da tabela — o `ON CONFLICT (email)` ficava ambíguo
(**SQLSTATE 42702**).

### Como rodar

```bash
npm install
npm test          # Poku — 11 arquivos, verde
npm start         # a aplicação aplica o DDL sozinha no primeiro acesso
```

O DDL fica em `src/database/dbe2/ddl.js` (módulo JS, e não `.sql`, para ser
empacotado no deploy da Vercel) e é aplicado de forma idempotente por
`src/database/dbe2/bootstrap.js`.

### Evidências verificadas

- `npm test` → **PASS 11 / FAIL 0**
- `/api/stats` → payload **idêntico** ao anterior (comparado período a período:
  `all`, `7d`, `30d`, `ano`) — a mesma informação, agora agregada pelo Postgres
- `GET /api/dashboard/insights` → 20 relatos, 3 cidadãos, 2 contas ativas,
  16 categorias no catálogo, 11 em uso, 20 contados
- Bloqueio de login pela API: 5 tentativas inválidas → a 6ª responde **HTTP 423**
  *"Conta bloqueada por tentativas inválidas. Tente novamente em 15 minuto(s)."*
- Transação com `ROLLBACK`: nada persiste (verificado em transação revertida)

### Onde o código está

| Arquivo | Conteúdo |
|---|---|
| `src/database/dbe2/ddl.js` | schema, procedures, functions e triggers (SQL) |
| `src/database/dbe2/bootstrap.js` | aplica o DDL de forma idempotente |
| `src/database/transacao.js` | `withTransaction()` — BEGIN / COMMIT / ROLLBACK |
| `src/repositories/insightRepository.js` | as consultas complexas |
| `src/repositories/loginAttemptRepository.js` | bloqueio de login no banco |
| `src/repositories/reportRepository.js` | `createReport` transacional; `getStats` pela função |

---

## Ajustes no Canva

- **Fonte:** Poppins (a mesma do projeto). O bloco de código usa Consolas.
- **Cores:** preto `#0C0C0C`, amarelo `#FFCC00`, verde `#146C43`, cinza `#F7F7F7`.
- **Antes de apresentar:** o layout foi calculado por medidas, não renderizado
  (não há LibreOffice nem PowerPoint na máquina), então vale uma passada rápida
  em cada slide depois da importação.
