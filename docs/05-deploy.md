# 5. Colocar no ar (Cloudflare Tunnel)

Mesmo modelo do Convergia Start: o site roda em Docker **neste computador** (ou numa VM),
e a Cloudflare entrega o tráfego do seu domínio por um **túnel**. Nenhuma porta fica aberta
no roteador, e o HTTPS é da Cloudflare.

```
cliente ──https──► Cloudflare (seu domínio) ──túnel──► cloudflared ──► web:3000 ──► db
                                                        (tudo no docker-compose.prod.yml)
```

## Uma vez só

### 1. Criar o túnel na Cloudflare

1. Abra **one.dash.cloudflare.com** → **Networks → Tunnels → Create a tunnel**.
2. Tipo **Cloudflared**, nome `bambuzim`. Use um túnel **separado** do Convergia: cada
   compose tem o seu `cloudflared`.
3. Na tela de instalação, escolha **Docker** e copie só o **token** (o texto longo depois de
   `--token`). Ele vai no `.env.producao`. Não rode o comando que aparece lá.
4. Avance até **Public Hostname** e cadastre:
   - **Subdomain:** por exemplo `loja` (ou deixe vazio para usar o domínio raiz)
   - **Domain:** o seu domínio que já está na Cloudflare
   - **Service:** tipo `HTTP`, URL **`web:3000`**

   `web` é o nome do serviço no `docker-compose.prod.yml`. O `cloudflared` o enxerga pela
   rede interna do Docker.

### 2. Preencher os segredos

```bash
cp producao.env.exemplo .env.producao && chmod 600 .env.producao
```

Preencha:

| Variável                                            | Valor                                                              |
| --------------------------------------------------- | ------------------------------------------------------------------ |
| `PUBLIC_BASE_URL`                                   | `https://loja.seudominio.com.br`, exatamente o hostname do passo 1 |
| `TUNNEL_TOKEN`                                      | o token copiado                                                    |
| `POSTGRES_PASSWORD`                                 | `openssl rand -hex 24`                                             |
| `ADMIN_PASSWORD`                                    | senha forte do painel, **diferente** da de desenvolvimento         |
| `SESSION_SECRET`                                    | `openssl rand -hex 32`                                             |
| `PIX_KEY`, `PIX_MERCHANT_NAME`, `PIX_MERCHANT_CITY` | dados reais do recebedor                                           |

### 3. Subir

```bash
docker compose -f docker-compose.prod.yml --env-file .env.producao up -d --build
```

O compose sobe o banco, aplica as migrações (serviço `migrate`, que termina sozinho),
depois o site e o túnel. Em 1 ou 2 minutos, o túnel aparece como **Healthy** no painel da
Cloudflare e o site abre no seu domínio.

### 4. Conferir

- Abra o domínio no celular, fora do Wi-Fi de casa, e veja a vitrine.
- Entre em `/admin` com a senha nova e cadastre uma peça com foto.
- Em **Ajustes**, confira o Pix ("Configurado") e preencha WhatsApp e retirada.

## Para o site não cair

O site fica no ar enquanto o computador estiver ligado e com o Docker aberto.

- **Docker Desktop → Settings → General →** marque "Start Docker Desktop when you sign in".
- **macOS → Ajustes → Bateria/Energia →** impeça o repouso automático com a tela desligada
  (com o carregador conectado).
- Os containers têm `restart: unless-stopped`: voltam sozinhos quando o Docker volta.

Se o computador não puder ficar ligado durante a semana de vendas, o mesmo compose roda numa
VM pequena (Hetzner, DigitalOcean, Oracle Free Tier) com os mesmos passos.

## Atualizar o site depois de mudanças

```bash
git pull   # ou depois de commitar localmente
```

```bash
docker compose -f docker-compose.prod.yml --env-file .env.producao up -d --build
```

As migrações novas rodam sozinhas antes do site subir. Pedidos e fotos ficam nos volumes
`db-data` e `fotos` e não se perdem.

## Backup (faça antes de cada atualização e no fim de cada rodada)

```bash
docker compose -f docker-compose.prod.yml --env-file .env.producao exec -T db pg_dump -U bambuzim bambuzim > backup-$(date +%F).sql
```

```bash
docker compose -f docker-compose.prod.yml --env-file .env.producao cp web:/data/storage ./fotos-$(date +%F)
```

## Comandos úteis

| O quê                    | Comando (prefixo `docker compose -f docker-compose.prod.yml --env-file .env.producao`) |
| ------------------------ | -------------------------------------------------------------------------------------- |
| Ver se está tudo rodando | `ps`                                                                                   |
| Logs do site             | `logs -f web`                                                                          |
| Logs do túnel            | `logs -f cloudflared`                                                                  |
| Parar tudo               | `down` (os dados ficam nos volumes; **nunca** use `down -v`)                           |

## Dados de desenvolvimento

O banco de produção começa **vazio**. As peças de exemplo do `npm run db:seed` ficam só no
ambiente de desenvolvimento. Não rode o seed em produção.
