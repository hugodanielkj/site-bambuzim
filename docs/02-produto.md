# 2. Produto: jornadas, regras e escopo

## Princípios

1. **Pouca carga cognitiva.** Cada tela tem **uma ação principal** óbvia. Opcional fica escondido ("+ Adicionar detalhes", "Prefiro o QR code").
2. **Mobile-first, polegar-first.** Botões principais no rodapé ou em largura total, com alvos de toque ≥ 44px.
3. **Sem login para a cliente.** Nome + WhatsApp, lembrados no aparelho para a próxima compra.
4. **WhatsApp continua sendo o canal.** O site gera links e mensagens; não tenta substituir a conversa.
5. **Desfazer em vez de confirmar.** V usa o painel com uma mão, dentro da loja. Ações frequentes ("Comprei") não pedem confirmação, mas podem ser desfeitas. Só ações difíceis de reverter (cancelar pedido, "não achei" na lista) perguntam antes.

## Jornada da cliente

```
Grupo do WhatsApp ──link──► Vitrine ──► Peça ──(tamanho)──► Sacola
     ──(nome + WhatsApp)──► Pedido: Pix copia-e-cola ──► "Já paguei"
     ──► acompanha pelo link: Pix ✓ → Compra na loja ✓ → Retirada
```

- **Vitrine** (`/`): novidades mais recentes primeiro e o "como funciona" em 3 passos. Os filtros ficam em três níveis, do mais importante ao mais fino:
  1. **Para quem** (seletor principal): **Bebês** | **Mamães & papais**. Só aparece se houver peças nos dois.
  2. **Tipo** (fileira de chips sempre à vista): Roupas, Mochilas, Garrafinhas, Acessórios para bebês; Relógios, Perfumes, Beleza, Óculos, Bolsas, Lingerie & pijamas, Roupas, Acessórios para os adultos.
  3. **Filtros** (gaveta que sobe do rodapé): **gênero** (Menina/Menino ou Mamãe/Papai; as peças unissex aparecem nos dois) e **tamanho**. O botão mostra quantos filtros estão ativos e "Ver N peças".

  Só aparecem opções que têm peças, e cada grupo considera os outros filtros ativos, para nunca levar a uma vitrine vazia. Os filtros ficam na URL (`?para=adultos&tipo=relogios`), então um link filtrado pode ser mandado no grupo.

- **Peça** (`/p/:id`): galeria deslizável (até 5 fotos), escolha de tamanho e botão fixo no rodapé. Se a cliente tocar em "Escolha o tamanho" sem ter escolhido, a tela rola até os tamanhos e eles balançam com um contorno pêssego. Produto de **tamanho único** (garrafinha, perfume, relógio) não mostra a escolha.
- **Sacola** (`/sacola`): quantidades, total, nome e WhatsApp.
- **Pedido** (`/pedido/:token`): o botão principal é **Copiar código Pix** (no celular, o QR fica na mesma tela, então copiar é o caminho natural). O QR fica disponível para quem paga de outro aparelho.

## Jornada da V

```
Na loja: [+] Nova peça → fotos → nome → preço → tamanhos → Publicar → "Cadastrar outra"
No grupo: Divulgar (compartilha o link da vitrine ou de uma peça)
Ao longo do dia: Início → "Pix para conferir" → confere extrato → "Pix recebido ✓"
De volta à loja: Compras → por loja: "6M ×2  [Comprei]"
Na entrega: Pedido → "Avisar que chegou" (WhatsApp pronto) → "Cliente retirou ✓"
```

- **Cadastro em sequência.** Depois de publicar, "Cadastrar outra peça" limpa o formulário mas **mantém loja e marca**, porque V fotografa várias peças da mesma loja seguidas.
- **Fotos leves.** O próprio celular reduz cada foto (~4–8 MB → ~300–600 KB) antes de enviar. V estará no exterior, em dados móveis.

## Regras de negócio

| Regra                                                                                                                                                              | Onde                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| Toda peça tem **público** (bebês / mamães & papais), **tipo** (da lista do público) e **gênero** (feminino, masculino, unissex). Tipo de outro público é recusado. | `productInputSchema`, `domain/catalog.ts` |
| **Tamanho único** é o tamanho `Único`, que não se mistura com outros. Tipos como garrafinha, perfume e relógio já vêm com ele no cadastro.                         | `domain/catalog.ts`, `ProductForm`        |
| Venda **sob demanda**: não há estoque nem reserva; várias clientes podem comprar a mesma peça/tamanho.                                                             | `orders.service.createOrder`              |
| Preço, nome e loja do pedido vêm **sempre do banco**, nunca do navegador.                                                                                          | `createOrder`                             |
| O pedido guarda **cópia** (snapshot) de nome, preço, loja e foto. Editar ou apagar a peça não altera pedidos.                                                      | `order_items`                             |
| Linhas repetidas (mesma peça + tamanho) são somadas; máximo 10 unidades por linha e 30 linhas.                                                                     | `createOrder`                             |
| Com **pedidos encerrados**, a vitrine continua visível, mas o checkout é recusado.                                                                                 | `settings.ordersOpen`                     |
| V só marca peças como compradas em **pedidos pagos**.                                                                                                              | `setItemsStatus`                          |
| O pedido fica **pronto para retirar** quando não há peça pendente e pelo menos uma foi comprada.                                                                   | `domain/order-status.ts`                  |
| **Peça não encontrada** gera valor a reembolsar, visível para V e para a cliente, até V marcar "reembolsado".                                                      | `refundDueCents`                          |
| "Já paguei" é idempotente; V pode voltar o pedido para "aguardando" ("Não encontrei o Pix").                                                                       | `reportPayment`, `rejectPaymentReport`    |

### Estados do pedido

```mermaid
stateDiagram-v2
  [*] --> aguardando_pagamento
  aguardando_pagamento --> pagamento_informado: cliente "Já paguei"
  aguardando_pagamento --> pago: V confirma Pix
  pagamento_informado --> pago: V confirma Pix
  pagamento_informado --> aguardando_pagamento: V não achou o Pix
  pago --> pronto_retirada: todas as peças resolvidas
  pronto_retirada --> pago: V desfaz uma compra
  pronto_retirada --> retirado: cliente retirou
  retirado --> pronto_retirada: desfazer
  aguardando_pagamento --> cancelado
  pagamento_informado --> cancelado
  pago --> cancelado
  pronto_retirada --> cancelado
```

Cada peça do pedido tem o próprio estado: `pendente` → `comprado` | `indisponivel` (com "desfazer").

## Escopo do MVP (entregue)

- Vitrine, página da peça com galeria, filtro por tamanho e prévia para WhatsApp (Open Graph).
- Sacola local, checkout sem login, Pix copia-e-cola + QR com valor e código do pedido.
- Página de acompanhamento do pedido.
- Painel: login por senha, início com tarefas do dia, pedidos com filtros, detalhe com ações por estado, lista de compras por loja, cadastro e edição de peças com até 5 fotos (reordenar capa, remover), ocultar e apagar peça, ajustes da rodada (abrir/encerrar, prazo, retirada, WhatsApp, recado).
- Mensagens de WhatsApp prontas por situação.

## Próximos passos sugeridos (fora do MVP)

1. **Pix automático** (Mercado Pago, Asaas ou Efí) com webhook. Ver [ADR 0003](adr/0003-pix-manual-com-porta-de-pagamento.md).
2. **Hospedagem** (ou túnel) para clientes e V acessarem de fora do computador. Ver o README.
3. **Rodadas/coleções** ("Orlando, dez/26") para separar vitrines e relatórios por viagem.
4. **Relatório da rodada**: total vendido, por loja, margem (se V informar custo).
5. **Avisos automáticos por WhatsApp** (API oficial) em vez de links prontos.
6. **Testes end-to-end** (Playwright) cobrindo o fluxo cliente → painel.
