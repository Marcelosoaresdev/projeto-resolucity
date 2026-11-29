# Imagem de producao do Resolucity.
# Multi-stage: a etapa de dependencias leva apenas o node_modules final para a
# imagem final, deixando o build reproduzivel e a imagem menor.

# ---- Etapa 1: dependencias de producao ----
FROM node:22-alpine AS deps

WORKDIR /app

# Copia apenas o manifesto para aproveitar o cache de camadas do Docker.
COPY package.json package-lock.json ./

RUN npm ci --omit=dev

# ---- Etapa 2: imagem final ----
FROM node:22-alpine AS runtime

ENV NODE_ENV=production
ENV PORT=3000

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

EXPOSE 3000

# A sessao e persistida no Postgres (connect-pg-simple) e o banco e criado
# na primeira query, entao nao ha script de migracao para rodar no boot.
CMD ["node", "server.js"]
