# GAS1 — Roteiro da apresentação (3 slides)

Material de apoio para a apresentação da atividade **GAS1** (apresentação da
dinâmica do In Progress ao Done, com feature branches e Pull Requests).

**Duração sugerida:** 6 a 8 minutos + perguntas.
**Material pronto:** `docs/gas1/apresentacao-gas1.pptx` (3 slides, 16:9) — importe no
Canva em *Importar arquivo* e ele vira um design editável.

A apresentação tem três slides: **o fluxo**, **o board** (com espaço reservado para
a imagem do Kanban) e **um card como referência**, do começo ao fim.

---

## Slide 1 — Capa e o fluxo

**Título:** Do In Progress ao Done
**Subtítulo:** Feature branches e pull requests no projeto Resolucity
**Abaixo:** GitHub Projects (board Kanban Resolucity) + GitHub Flow (branch → PR → merge)

**O fluxo em 4 passos:**

| Passo | Etapa | Evidência |
|---|---|---|
| 1 | Card | no Sprint Backlog |
| 2 | Branch + commits | `feature/*` criada a partir da `main` |
| 3 | PR + CI verde | a suíte de testes rodando no Pull Request |
| 4 | Merge → Done | o código entrou na `main` |

**Links no rodapé:** board `github.com/users/Marcelosoaresdev/projects/1/views/1` ·
repositório `github.com/Marcelosoaresdev/projeto-resolucity`

> **Nota:** diga que a apresentação tem três slides: o fluxo, o board e um card
> completo como referência. Em vez de descrever a metodologia, mostrar o board real
> com os cards que passaram por branch, PR e merge. Se sobrar tempo, cite os outros
> cards: 7 no total, 4 mergeados, um PR em revisão e um em andamento.

---

## Slide 2 — O board (aqui vai a imagem)

**Título:** Onde o trabalho fica visível
**Subtítulo:** GitHub Project "Kanban Resolucity" · os cards são issues reais do repositório

**À esquerda, as colunas:**

| Coluna | Significado |
|---|---|
| Product Backlog | Ideia que ainda não entrou no sprint |
| Sprint Backlog | Card priorizado, pronto para começar |
| In progress | Branch criada e código em andamento |
| In review | PR aberto, aguardando revisão e checks |
| Done | PR revisado, testes verdes e merge na `main` |

**À direita:** quadro tracejado reservado — **inserir aqui o print do Kanban
Resolucity**, com as colunas visíveis.

**Embaixo:** por que os cards são issues? Porque a issue já está no repositório:
quando o PR referencia o card, o campo "Linked pull requests" do board se preenche
sozinho. O board e o repositório contam a mesma história — não é um mural atualizado
à mão.

> **Nota:** este é o slide visual. Fale as colunas da esquerda para a direita
> acompanhando a imagem. **Dica de captura:** no board, abra a visão Backlog, deixe
> as colunas In progress / In review / Done visíveis e tire o print em tela cheia.

---

## Slide 3 — Referência: um card do começo ao fim

**Título:** Um card do começo ao fim
**Subtítulo:** Card #17 — API de categorias: o front passa a consumir a API em vez da lista hardcoded

**O problema:**
- A lista de categorias estava duplicada em 3 lugares e as cópias divergiam.
- O `<option>` do formulário dizia "Redes Elétricas / Luz" e a chave do código era
  "Redes Elétricas/Luz".
- → o campo Tipo ficava vazio e **o relato não podia ser enviado**.

**O que foi implementado:**
- lista canônica das 16 categorias no servidor + tabela e seed (`npm run seed`)
- `GET /api/categorias` e `/api/categories`, com repository, controller e rotas
- formulário e filtro do mapa consumindo a API; listas hardcoded removidas
- 8 casos de teste novos (repository e controller)

**O percurso do card:**

| Etapa | Evidência |
|---|---|
| Card | issue #17 no Sprint Backlog |
| Branch | `feature/api-categorias`, criada da `main` |
| Commit | `feat: centraliza as categorias no servidor` |
| PR | #25 aberto — checks "Testes" e "Vercel" verdes |
| Merge | squash na `main` — card movido para Done |

**Como foi verificado:** `npm test` → PASS 9 / FAIL 0 · `GET /api/categorias` → 200
com as 16 categorias · `GET /api/categorias/999` → 404 JSON

**Fechamento (na faixa verde):** o board é o contrato: card, branch, PR e merge
contam a mesma história em quatro lugares — e qualquer um deles pode ser auditado.

> **Nota:** este é o único card detalhado, escolhido de propósito: é um *feature*
> (não uma manutenção) e tem um problema real de usuário por trás. Se o professor
> pedir para ver: issue #17, branch `feature/api-categorias` e PR #25 no
> repositório.

---

## Ajustes no Canva

- **Fonte:** Poppins (a mesma do projeto) — é o que o arquivo PPTX já usa.
- **Cores:** preto `#0C0C0C`, amarelo `#FFCC00`, verde `#146C43`, cinza `#F7F7F7`.
- **Importação:** Canva → *Criar design* → **Importar arquivo** → subir o
  `apresentacao-gas1.pptx`. O Canva converte para um design editável, mantendo as
  caixas de texto e as notas.
- **A imagem do board:** no slide 2, clique no quadro tracejado e substitua pela
  captura de tela do Kanban. O quadro tem 7,0 × 3,85 polegadas — use uma imagem
  larga (o print em tela cheia do board fica melhor que um recorte).
- **Notas do apresentador:** já preenchidas no PPTX; no Canva ficam em *Notas*.
- **Antes de apresentar:** o layout foi calculado por medidas, não renderizado (não
  há LibreOffice nem PowerPoint nesta máquina), então vale uma passada rápida em
  cada slide depois da importação.
