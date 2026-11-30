# GAS1 — Metodologia de entrega: do In Progress ao Done

Material de apoio para a atividade **GAS1** do Resolucity ("Cidadania em Ação").

Este documento descreve o fluxo de trabalho adotado no repositório
`Marcelosoaresdev/projeto-resolucity-main`: como uma tarefa sai do backlog,
vira branch, passa por Pull Request, chega ao `Done` e como cada etapa é
rastreada no GitHub Projects.

---

## 1. O que é o board

O board é um **GitHub Project (v2)** do repositório, no formato Kanban.
Ele é a fonte única do estado do trabalho: cada card corresponde a uma
entrega real do código.

| Coluna           | Significado                                                                     |
|------------------|---------------------------------------------------------------------------------|
| **To Do**        | Card criado e priorizado, ainda sem branch. Backlog imediato.                   |
| **In Progress**  | Trabalho iniciado: branch `feature/*` criada e código em andamento.            |
| **In Review**    | Pull Request aberto, aguardando revisão e verificação dos testes.                |
| **Done**         | PR revisado, testes passando e código mergeado na `main`.                        |

**Link do board:** `https://github.com/users/Marcelosoaresdev/projects/1`

---

## 2. O fluxo, passo a passo

```
┌─────────┐   1. branch    ┌─────────────┐   2. commit    ┌────────────┐
│  To Do  │ ─────────────► │ In Progress │ ─────────────► │  código    │
└─────────┘  feature/xxx   └─────────────┘   testado      │  versionado│
                                                            └─────┬──────┘
                                                                  │ 3. push
                                                                  ▼
┌──────────┐   4. PR aberto  ┌─────────────┐   5. revisão    ┌────────┐
│   Done   │ ◄───────────── │ In Review   │ ─────────────► │  merge │
└──────────┘  6. merge      └─────────────┘  testes OK     └────────┘
```

1. **Branch:** todo card vira uma branch exclusiva (`feature/*`) a partir da `main`.
   Nenhum commit vai direto na `main`.
2. **Commit + teste local:** a suíte de testes (`npm test`, Poku) roda **antes** de
   qualquer push. Commit com mensagem no padrão Conventional Commits.
3. **Push e Pull Request:** a branch sobe para o GitHub e abre um PR com o padrão
   `feat(...)`, `fix(...)`, `chore(...)`, sempre referenciando o card.
4. **Revisão:** o PR passa pelos checks automáticos do CI (testes) e por leitura do diff.
5. **Merge:** com tudo verde, o PR é mergeado (squash) na `main` e o card vai para `Done`.

Nenhum card chega ao `Done` sem passar por branch, PR e verificação de testes.

---

## 3. Cards, branches e Pull Requests

| Card | RF | Branch | Pull Request |
|------|----|--------|--------------|
| Corrigir testes assíncronos quebrados | — | `feature/corrigir-testes-assincronos` | |
| CI: testes automáticos em cada PR | — | `feature/ci-github-actions` | |
| Corrigir PUT de relato (bug de runtime) | RF-001 | `feature/corrigir-update-report` | |
| API de categorias `/api/categorias` | RF-001 | `feature/api-categorias` | |
| Tratamento de relatos sem coordenadas | RF-002 | `feature/relatos-sem-coordenadas` | |
| Exportar estatísticas em CSV | RF-003 | `feature/exportar-csv` | |
| Bloqueio temporário após tentativas de login | RF-005 | `feature/bloqueio-login` | |

---

## 4. Convenção de nomes

- **Branch:** `feature/<descricao-em-kebab-case>` — uma branch por card.
- **Commit:** Conventional Commits (`feat:`, `fix:`, `chore:`, `test:`).
- **PR:** mesma convenção do commit, com o corpo descrevendo o card e o motivo.

---

## 5. Comandos de referência

```bash
# Criar a branch do card
git switch -c feature/nome-do-card main

# Rodar a suíte de testes antes de qualquer push
npm test

# Publicar e abrir o PR
git push -u origin feature/nome-do-card
gh pr create --title "fix: ..." --body "..."

# Merge após a revisão
gh pr merge <n> --squash --delete-branch
```

---

## 6. Roteiro sugerido para a apresentação

1. **Contexto** — o que é o Resolucity e o que a GAS1 pede (dinâmica In Progress → Done).
2. **O board** — as 4 colunas e o que cada estado significa.
3. **Um card completo, do início ao fim** —展示 do board → branch → diff → PR → checks → merge.
4. **O resultado** — o board com todos os cards em `Done` e o `git log` do repositório.
5. **Lições** — o que quebrou durante o processo e como o board/cc helped a detectar.
