# Resolucity — Cidadania em Ação

Plataforma de engajamento cívico para relatar problemas urbanos em municípios
brasileiros. O cidadão se cadastra, registra uma ocorrência, acompanha o status
e acompanha as estatísticas de transparência da plataforma.

**Aplicação em produção:** https://projeto-resolucity-main.vercel.app

---

## Stack

| Camada            | Tecnologia                                             |
|-------------------|--------------------------------------------------------|
| Runtime           | Node.js 22                                             |
| Backend           | Express 5                                             |
| Banco de dados    | PostgreSQL (Neon)                                     |
| Acesso a dados    | `pg` com queries parametrizadas (`src/database/`)     |
| Sessão            | `express-session` + `connect-pg-simple` (Postgres)    |
| Hash de senha     | `crypto.scrypt` (nativo do Node)                      |
| Frontend          | HTML5, CSS3, JavaScript vanilla, Bootstrap 5.3.3       |
| HTTP client       | Axios                                                 |
| Mapas             | Leaflet + OpenStreetMap                                |
| Gráficos          | Chart.js / ApexCharts                                  |
| Testes            | Poku                                                   |
| Deploy            | Vercel (serverless) e Azure App Service (container)    |

---

## Rodando localmente

```bash
# 1. Dependencias
npm install

# 2. Variaveis de ambiente
cp .env.example .env      # preencha os valores

# 3. Banco: as tabelas users e reports sao criadas automaticamente
#    na primeira query (initializeDatabase em src/database/conexao.js)

# 4. Subir
npm run dev               # nodemon, http://localhost:3000
npm start                 # producao, http://localhost:3000
```

### Testes

```bash
npm test                  # Poku - suíte completa
```

A suíte é executada automaticamente em cada Pull Request pelo workflow
`.github/workflows/ci.yml`.

---

## Variáveis de ambiente

| Variável            | Obrigatória | Descrição                                                        |
|---------------------|-------------|------------------------------------------------------------------|
| `PORT`              | não         | Porta do servidor (padrão `3000`)                                |
| `SESSION_SECRET`    | **sim**     | Segredo do cookie de sessão — trocar em produção                |
| `DATABASE_URL`      | **sim**     | String de conexão do Postgres (formato do Neon)                  |
| `PGHOST` `PGPORT` `PGDATABASE` `PGUSER` `PGPASSWORD` | alternativa | Conexão do Postgres por campos separados                 |
| `DATABASE_SSL`      | não         | `true` para exigir SSL (Neon exige)                              |
| `BREVO_API_KEY`     | não         | Chave da API do Brevo, usada no e-mail de confirmação de conta   |
| `BREVO_SENDER_EMAIL`| não         | Remetente dos e-mails de confirmação                             |
| `BASE_URL`          | **sim**     | URL pública da aplicação, usada para montar o link de confirmação |
| `EMAIL_HOST` `EMAIL_PORT` `EMAIL_SECURE` `EMAIL_USER` `EMAIL_PASS` | não | SMTP alternativo ao Brevo             |

Sem `DATABASE_URL`, o `src/database/conexao.js` usa os campos `PG*`/`DB_*`.

---

## Container

```bash
docker build -t resolucity .
docker run --env-file .env -p 3000:3000 resolucity
```

O `Dockerfile` é multi-stage: a imagem final carrega apenas as dependências
de produção e roda `node server.js` na porta 3000.

---

## Estrutura

```
├── server.js               # ponto de entrada (local) / export default app (serverless)
├── Dockerfile
├── src/
│   ├── app.js              # configuracao Express: middlewares, rotas, estaticos
│   ├── database/           # conexao com o Postgres + criacao das tabelas
│   ├── models/             # (legado) — ver repositories/
│   ├── repositories/       # queries e regras de acesso a dados
│   ├── controllers/        # orquestram requisicao -> repository -> JSON
│   ├── routes/             # mapeamento de URLs
│   ├── middlewares/        # requireAuth / requireAuthPage
│   ├── factories/          # construcao de entidades
│   ├── observers/          # eventos (ex: usuario cadastrado -> email)
│   ├── utils/              # event bus, tokens, e-mail
│   └── tests/              # suíte Poku
├── public/                 # views (HTML/CSS/JS), consumidas via Axios
└── docs/gas1/              # material da atividade GAS1
```

A separação segue o padrão **Model-View-Controller**: os *repositories*
encapsulam as queries, os *controllers* não conhecem SQL e as *views* consomem
a API REST.

---

## API

### Auth — `/api/auth`

| Método | Rota        | Descrição                    | Auth |
|--------|-------------|------------------------------|------|
| POST   | `/register` | Cadastro de novo usuário     | Não  |
| POST   | `/login`    | Login, cria sessão           | Não  |
| POST   | `/logout`   | Encerra sessão               | Sim  |
| GET    | `/me`       | Dados do usuário logado      | Sim  |

### Relatos — `/api/reports`

| Método | Rota        | Descrição                          | Auth |
|--------|-------------|------------------------------------|------|
| GET    | `/`         | Listar denúncias (com filtros)     | Não  |
| GET    | `/mine`     | Listar apenas as declarações do usuário | Sim |
| POST   | `/`         | Criar nova denúncia                | Sim  |
| PUT    | `/:id`      | Atualizar denúncia (autor apenas)  | Sim  |
| DELETE | `/:id`      | Remover denúncia (autor apenas)    | Sim  |

### Estatísticas — `/api/stats`

| Método | Rota | Descrição                        | Auth |
|--------|------|----------------------------------|------|
| GET    | `/`   | Estatísticas agregadas           | Não  |

### Categorias — `/api/categorias` (também `/api/categories`)

| Método | Rota | Descrição                        | Auth |
|--------|------|----------------------------------|------|
| GET    | `/`   | Lista as categorias do catálogo  | Não  |
| GET    | `/:id` | Detalhe de uma categoria        | Não  |

### Dashboard — `/api/dashboard/insights`

| Método | Rota | Descrição                        | Auth |
|--------|------|----------------------------------|------|
| GET    | `/`   | Consultas complexas do banco     | Não  |
| GET    | `/historico/:id` | Auditoria de um relato     | Não  |

### Operação — `/api/health`

| Método | Rota | Descrição                        | Auth |
|--------|------|----------------------------------|------|
| GET    | `/`   | Health check (verifica o banco)  | Não  |

---

## Camada de banco de dados (DBE2)

O Postgres não é só um repositório de dados: parte da regra de negócio mora
nele. O DDL fica em `src/database/dbe2/ddl.js` (módulo JS, para ser empacotado
no deploy da Vercel) e é aplicado de forma **idempotente** por
`src/database/dbe2/bootstrap.js`, na primeira conexão.

| Objeto | O que faz |
|---|---|
| `criar_relato(...)` | Stored procedure: valida categoria e tipo no catálogo e cria o relato |
| `resumo_por_categoria(período, início, fim)` | Function: resolve o filtro de período e a agregação por categoria em SQL |
| `registrar_tentativa_login(email, sucesso)` | Procedure: conta as tentativas e bloqueia a conta por 15 minutos após 5 falhas |
| `conta_bloqueada(email)` | Function: estado do bloqueio e minutos restantes |
| `trg_reports_before_insert` | Trigger: normaliza e valida a categoria |
| `trg_reports_after_insert` | Trigger: gera o protocolo, grava a auditoria, atualiza os contadores |
| `trg_reports_before_update` | Trigger: carimbo de `atualizadoEm` |
| `trg_reports_after_update` | Trigger: auditoria da mudança de status |

**Transação explícita** — `src/database/transacao.js` (`withTransaction`)
retém a conexão do pool e faz `BEGIN`/`COMMIT`/`ROLLBACK`. A criação do relato
passou a ser uma transação: antes eram duas queries soltas, e se a segunda
falhasse o relato ficava salvo sem protocolo.

**Consultas complexas** — `src/repositories/insightRepository.js`, expostas em
`GET /api/dashboard/insights`: anti-join com `NOT EXISTS`, subquery escalar
correlacionada, subquery no `FROM` com window function `RANK()`, agregação com
`FILTER` e junção entre `reports` e `users`.

---

## Requisitos funcionais

| ID    | Requisito                                              | Prioridade |
|-------|--------------------------------------------------------|------------|
| RF-001| Cadastro de ocorrência (com protocolo único)          | Alta        |
| RF-002| Visualização em mapa interativo                        | Alta        |
| RF-003| Geração de estatísticas e relatórios                   | Média       |
| RF-004| Cadastro de usuário com confirmação por e-mail        | Alta        |
| RF-005| Autenticação e gestão de sessão                        | Alta        |
| RF-006| Acompanhamento das ocorrências pelo usuário            | Média       |

---

## Metodologia de trabalho

O fluxo de trabalho do time (board **Kanban Resolucity**, colunas
`Sprint Backlog → In progress → In review → Done`) está documentado em
[`docs/gas1/README.md`](docs/gas1/README.md), com o mapa card → branch →
Pull Request → merge de cada entrega.
