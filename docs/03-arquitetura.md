# 3. Arquitetura

## Visão geral

Um único app **Next.js (App Router)**: páginas renderizadas no servidor, **Server
Actions** para escrever e **Postgres** (Docker) como fonte da verdade. Fotos ficam
no disco local, servidas por uma rota própria.

```
Celular (cliente / V)
   │  HTML (RSC) + Server Actions
   ▼
Next.js ─── src/app ............ rotas, páginas e Server Actions (finas)
   │        src/components ..... UI (server e client components)
   │        src/server/services  regras que tocam banco/arquivos
   │        src/domain ......... regras puras (sem I/O), 100% testadas
   ├──► Postgres 17 (docker-compose, porta 5434)  via Drizzle ORM
   └──► ./storage (fotos WebP)                     via porta FileStorage
```

### Camadas e dependências

| Camada                      | Pode depender de                    | Exemplos                                                         |
| --------------------------- | ----------------------------------- | ---------------------------------------------------------------- |
| `src/domain`                | nada                                | `pix.ts`, `order-status.ts`, `money.ts`, `shopping-list.ts`      |
| `src/server`                | `domain`                            | `services/*.service.ts`, `db/`, `storage/`, `payments/`, `auth/` |
| `src/app` (actions/páginas) | `server`, `domain`, `components`    | `admin/actions.ts`, `(loja)/actions.ts`                          |
| `src/components`            | `domain`, `lib`; actions por import | `store/*`, `admin/*`, `ui.tsx`                                   |

Regra: **lógica de negócio não mora em componente nem em action.** Actions só validam
a entrada, chamam um service e traduzem erros. Assim as regras são testáveis sem navegador.

## Estrutura de pastas

```
src/
  app/
    (loja)/            vitrine, peça, sacola, pedido + actions da cliente
    admin/entrar       login
    admin/(painel)/    início, pedidos, compras, peças, ajustes (protegidos)
    admin/actions.ts   todas as Server Actions do painel (exigem sessão)
    media/[...key]     serve as fotos do storage
  components/          ui.tsx (design system), icons.tsx, store/*, admin/*
  domain/              regras puras
  lib/                 utilitários de navegador (sacola, compressão de foto, datas)
  server/
    db/                schema Drizzle, cliente, migrador
    services/          products, orders, settings
    storage/           FileStorage (disco local) + pipeline de imagens (sharp)
    payments/          PaymentProvider (Pix manual hoje)
    auth/              sessão da V (cookie assinado)
    env.ts             variáveis de ambiente validadas (zod)
drizzle/               migrações SQL versionadas
tests/unit             domínio (rápidos, sem banco)
tests/integration      services contra Postgres real (banco bambuzim_test)
docs/                  esta documentação + ADRs
```

## Modelo de dados

```mermaid
erDiagram
  products ||--o{ product_photos : "1..5 fotos"
  products |o--o{ order_items : "snapshot"
  orders ||--|{ order_items : contém
  products {
    uuid id PK
    text name
    text brand
    text store "só no painel"
    int price_cents "> 0"
    text[] sizes "ou ['Único']"
    product_audience audience "bebes | adultos"
    text category "slug de domain/catalog.ts"
    product_gender gender "feminino | masculino | unissex"
    bool is_visible
  }
  product_photos {
    uuid id PK
    uuid product_id FK
    int position "0 = capa"
    text storage_key
  }
  orders {
    uuid id PK
    text code UK "BZ7K4Q, vai no Pix"
    text public_token UK "URL da cliente"
    text customer_name
    text customer_phone "55DDDNUMERO"
    order_status status
    int total_cents
    timestamptz paid_at "e demais marcos"
  }
  order_items {
    uuid id PK
    uuid order_id FK
    uuid product_id FK "SET NULL"
    text product_name "snapshot"
    text store "snapshot"
    text photo_key "snapshot"
    text size
    int quantity
    int price_cents "snapshot"
    order_item_status status
    timestamptz refunded_at
  }
  settings {
    text key PK
    jsonb value
  }
```

- **Dinheiro em centavos (int).** Nunca float.
- **Catálogo:** `audience` e `gender` são enums do Postgres; `category` é texto validado pela taxonomia em `src/domain/catalog.ts` (ver [ADR 0008](adr/0008-taxonomia-do-catalogo-em-codigo.md)). A vitrine filtra em memória com `filterCatalog`/`catalogFacets`, que são funções puras e testadas.
- **Snapshot nos itens.** O pedido é um documento histórico.
- **Dois identificadores de pedido:** `code` curto (humano, vai no Pix e no WhatsApp) e `public_token` longo e aleatório (URL). Ninguém consegue "chutar" o pedido de outra cliente.
- **Concorrência:** mudanças de status usam `SELECT … FOR UPDATE` na transação.

## Pix

O BR Code (EMV-MPM) é gerado em `domain/pix.ts`: chave, valor, nome e cidade do
recebedor, **txid = código do pedido** e CRC16 (testado contra o vetor padrão).
`server/payments/payment-provider.ts` define a porta `PaymentProvider`. A
implementação atual (`ManualPixProvider`) gera o copia-e-cola e o QR (SVG), e a
confirmação é feita pela V. Ver [ADR 0003](adr/0003-pix-manual-com-porta-de-pagamento.md).

## Fotos

1. **No celular:** `lib/compress-image.ts` reduz para ≤ 2000px JPEG 85% (respeitando a orientação).
2. **No servidor:** `storage/images.ts` (sharp) aplica a rotação EXIF, **remove metadados (inclusive GPS)** e gera `-lg.webp` (≤1600px) e `-sm.webp` (≤640px).
3. **Entrega:** `/media/...` com `Cache-Control: immutable`. As chaves têm UUID, então o conteúdo nunca muda.
4. Fotos removidas são apagadas do disco **só se nenhum pedido as usa** como miniatura.

## Segurança

| Tema                | Como                                                                                                                                                      |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Painel              | Senha única (`ADMIN_PASSWORD`) e cookie `httpOnly` assinado com HMAC (`SESSION_SECRET`), 30 dias. `requireAdmin()` no layout **e** em cada Server Action. |
| Força bruta         | Limite de 5 tentativas/minuto por IP (memória).                                                                                                           |
| Comparação de senha | `timingSafeEqual` sobre hashes de tamanho fixo.                                                                                                           |
| Entrada             | Tudo validado com **zod** no servidor. Preços sempre recalculados do banco.                                                                               |
| CSRF                | Server Actions do Next checam a origem.                                                                                                                   |
| Arquivos            | Chaves validadas por regex e confinadas ao `STORAGE_DIR` (sem path traversal). Só imagens, até 12 MB.                                                     |
| Privacidade (LGPD)  | Coleta mínima (nome + WhatsApp). Páginas de pedido e painel com `noindex`. EXIF/GPS removidos das fotos.                                                  |
| Segredos            | `.env` fora do git. `.env.example` documenta tudo.                                                                                                        |

## Testes e qualidade

```bash
npm run check   # typecheck + lint + unit + integração
```

- **Unitários (`tests/unit`):** Pix/CRC, dinheiro, telefone, máquina de estados, lista de compras, tamanhos, mensagens.
- **Integração (`tests/integration`):** checkout (preço do banco, tamanho inválido, peça oculta, rodada fechada, telefone inválido), ciclo completo do pedido e regras de status, contra um Postgres real recriado a cada execução.
- **TypeScript estrito** (`noUncheckedIndexedAccess`), ESLint (`next/core-web-vitals` + TS) e Prettier.
