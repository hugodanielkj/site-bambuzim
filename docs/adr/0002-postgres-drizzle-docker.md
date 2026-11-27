# 0002: Postgres em Docker + Drizzle ORM

**Status:** Aceita · 27/11/2026

## Contexto

Pedido explícito: rodar localmente com **Postgres em Docker**. Há dinheiro envolvido,
então transações e restrições no banco importam.

## Decisão

- **Postgres 17** via `docker-compose.yml`, na porta **5434** do host (a 5432 e a 5433 já estavam em uso na máquina).
- **Drizzle ORM** com o driver `postgres` (postgres.js): schema em TypeScript, SQL previsível e migrações versionadas em `drizzle/`.
- Enums do Postgres para os status, `CHECK` para preço e quantidade positivos, `FOR UPDATE` nas transições.

## Consequências

- ✅ O schema do banco é código revisável, e as migrações vão para o git.
- ✅ Testes de integração usam o mesmo Postgres (banco `bambuzim_test` recriado a cada execução).
- ⚠️ Mudou o schema? Rode `npm run db:generate` e commite a migração gerada.
