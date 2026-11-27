# 0001: Monólito Next.js com Server Actions

**Status:** Aceita · 27/11/2026

## Contexto

Uma vendedora, poucas centenas de clientes, uma semana de operação, rodando no computador
do responsável. Precisa ser simples de rodar, de manter e de evoluir.

## Decisão

Um único app **Next.js (App Router)** com React Server Components para leitura e
**Server Actions** para escrita. Sem API REST separada nem SPA.

## Consequências

- ✅ Um processo, um deploy, um `npm run dev`. Tipos ponta a ponta.
- ✅ Páginas chegam prontas do servidor: rápidas no celular, com boa prévia no WhatsApp.
- ⚠️ Para um app nativo no futuro, será preciso expor uma API. As regras já ficam em `src/server/services`, então isso vira só uma camada nova.
