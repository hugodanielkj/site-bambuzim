# 0009: Expiração de pedidos não pagos sem agendador

**Status:** Aceita · 02/12/2026

## Contexto

Pedidos "aguardando Pix" de clientes que desistiram ficavam para sempre no painel da V,
misturados com os que importam. Era preciso expirá-los depois de um prazo. O site roda
no computador do responsável (pode ficar desligado), sem infraestrutura de cron.

## Decisão

- Cada pedido guarda **`payment_due_at`**, calculado na criação com o prazo configurado em
  Ajustes (padrão 5 minutos desde a ADR 0010, porque o pedido reserva estoque). Mudar o prazo vale só para pedidos novos; a cliente vê o prazo
  (numa contagem regressiva) e ele não muda depois.
- A expiração é **preguiçosa**: `expireOverdueOrders()` roda sempre que alguém consulta
  pedidos (painel, detalhe, página da cliente). É um único `UPDATE ... WHERE status =
'aguardando_pagamento' AND payment_due_at <= now()`, atômico e idempotente.
- Pedido expirado vira `cancelado` com **`cancel_reason = 'expirado'`** (cancelamento pela
  V é `'manual'`), para o painel e a cliente mostrarem a mensagem certa.
- **"Já paguei" não expira**: a cliente diz que pagou, então a V decide.
- Pedido expirado pode ser **reaberto** pela V (Pix que caiu depois do prazo), com prazo novo.

## Alternativas consideradas

- **Cron / job agendado:** precisa de processo sempre ligado e não roda com o computador
  desligado. Com a expiração preguiçosa, quem olha sempre vê o estado certo.
- **Calcular "expirado" só na leitura, sem gravar:** espalharia a regra por todas as
  consultas e contagens. Gravar o status mantém filtros e totais simples.

## Consequências

- ✅ Funciona igual em desenvolvimento, no computador local e hospedado.
- ✅ Com o Pix automático (ADR 0003), o mesmo prazo vira a validade da cobrança dinâmica.
- ⚠️ Um pedido vencido continua no banco como "aguardando" até a próxima consulta. Ninguém vê
  esse estado intermediário, porque toda leitura expira antes.
