# Bambuzim Baby 🐼

> _amor, calor, cheirinho e carinho_

Vitrine e painel de vendas **sob encomenda** da Bambuzim Baby. A vendedora fotografa as
peças nos outlets e publica na hora pelo celular. As clientes escolhem o tamanho e pagam
por Pix. A vendedora compra só o que já foi pago, com uma lista organizada por loja.

**Mobile-first** · Next.js 16 · Postgres 17 (Docker) · Drizzle · Tailwind 4

## Documentação

| Documento                                        | Conteúdo                                                                     |
| ------------------------------------------------ | ---------------------------------------------------------------------------- |
| [docs/01-contexto.md](docs/01-contexto.md)       | O problema, a conversa que originou o projeto e as decisões de negócio       |
| [docs/02-produto.md](docs/02-produto.md)         | Jornadas (cliente e vendedora), regras de negócio, estados do pedido, escopo |
| [docs/03-arquitetura.md](docs/03-arquitetura.md) | Camadas, pastas, modelo de dados, Pix, fotos, segurança, testes              |
| [docs/04-design.md](docs/04-design.md)           | Direção visual, paleta, tipografia, componentes                              |
| [docs/05-deploy.md](docs/05-deploy.md)           | Colocar no ar com Cloudflare Tunnel, atualizar e fazer backup                |
| [docs/adr/](docs/adr/README.md)                  | Registros de decisão de arquitetura                                          |

## Rodando localmente

**Pré-requisitos:** Node 22+ e Docker.

```bash
npm install
cp .env.example .env        # depois edite: senha, segredo e chave Pix
npm run setup               # sobe o Postgres (Docker) e aplica as migrações
npm run dev                 # http://localhost:3000
```

Opcional, para ver o site com peças de exemplo:

```bash
npm run db:seed
```

| Endereço                      | O quê                                          |
| ----------------------------- | ---------------------------------------------- |
| `http://localhost:3000`       | Vitrine (clientes)                             |
| `http://localhost:3000/admin` | Painel da vendedora (senha = `ADMIN_PASSWORD`) |

### Configuração (`.env`)

| Variável                                  | Para quê                                                                       |
| ----------------------------------------- | ------------------------------------------------------------------------------ |
| `DATABASE_URL`                            | Postgres do docker-compose (porta **5434**)                                    |
| `PUBLIC_BASE_URL`                         | Endereço público do site, usado nos links do WhatsApp                          |
| `ADMIN_PASSWORD`                          | Senha do painel                                                                |
| `SESSION_SECRET`                          | Gere com `openssl rand -base64 32`                                             |
| `STORAGE_DIR`                             | Pasta das fotos (padrão `./storage`)                                           |
| `PIX_KEY`                                 | **Chave Pix do CNPJ.** Sem ela, a página do pedido pede para falar no WhatsApp |
| `PIX_MERCHANT_NAME` / `PIX_MERCHANT_CITY` | Nome (≤25) e cidade (≤15) do recebedor, sem acentos                            |

O WhatsApp da loja, o prazo da rodada, as informações de retirada e o recado da vitrine
são editados no painel, em **Ajustes**.

## Acesso pelo celular e pelas clientes

Rodando só no seu computador, o site abre apenas em `localhost`. Para a vendedora (no
exterior) e as clientes (pelo link no grupo) acessarem, o site precisa de um endereço
público. Duas opções:

1. **Túnel a partir do seu computador** (mais rápido; o computador precisa ficar ligado):
   ```bash
   npm run build && npm start
   ```
   ```bash
   cloudflared tunnel --url http://localhost:3000
   ```
   Depois coloque a URL `https://….trycloudflare.com` em `PUBLIC_BASE_URL` e reinicie.
   Para um endereço fixo, use um túnel nomeado do Cloudflare com domínio próprio.
   Para o site ficar no ar no seu domínio, use o caminho completo em
   [docs/05-deploy.md](docs/05-deploy.md) (Docker + túnel nomeado, como no Convergia Start).
2. **Hospedar** (Railway, Render, Fly.io, VPS) com Postgres gerenciado e um volume para `storage/`.

## Scripts

| Comando                       | O quê                                                |
| ----------------------------- | ---------------------------------------------------- |
| `npm run dev`                 | Servidor de desenvolvimento                          |
| `npm run build` / `npm start` | Build e servidor de produção                         |
| `npm run check`               | Typecheck + lint + testes unitários + integração     |
| `npm test`                    | Testes unitários (domínio)                           |
| `npm run test:integration`    | Testes contra Postgres real (requer `npm run db:up`) |
| `npm run db:up` / `db:down`   | Sobe e derruba o Postgres                            |
| `npm run db:generate`         | Gera migração após mudar `src/server/db/schema.ts`   |
| `npm run db:migrate`          | Aplica as migrações                                  |
| `npm run db:seed`             | Dados de exemplo (só para desenvolvimento)           |
| `npm run db:studio`           | Interface visual do banco (Drizzle Studio)           |

## Backup

Tudo o que importa está no volume do Postgres e na pasta `storage/`:

```bash
docker exec bambuzim-db pg_dump -U bambuzim bambuzim > backup-$(date +%F).sql
```

```bash
tar czf fotos-$(date +%F).tgz storage
```
