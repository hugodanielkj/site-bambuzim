# syntax=docker/dockerfile:1
# Imagem de produção do Bambuzim (ver docs/05-deploy.md).
FROM node:24-alpine AS base
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

# Dependências completas (inclui tsx/drizzle para migrações).
FROM base AS deps
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

# Build do Next. PUBLIC_BASE_URL entra na build porque o next.config libera essa
# origem para as Server Actions (o túnel da Cloudflare muda o Host).
FROM deps AS build
ARG PUBLIC_BASE_URL
ENV PUBLIC_BASE_URL=$PUBLIC_BASE_URL
COPY . .
RUN npm run build

# Etapa usada só pelo serviço "migrate" do compose: aplica as migrações e sai.
FROM deps AS migrate
COPY drizzle ./drizzle
COPY src ./src
COPY tsconfig.json ./
CMD ["npx", "tsx", "src/server/db/migrate.ts"]

# Servidor enxuto que vai para produção.
FROM node:24-alpine AS runtime
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 \
    STORAGE_DIR=/data/storage
WORKDIR /app
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
# Fotos enviadas pela V: ficam num volume (ver docker-compose.prod.yml).
RUN mkdir -p /data/storage && chown -R node:node /data
USER node
EXPOSE 3000
CMD ["node", "server.js"]
