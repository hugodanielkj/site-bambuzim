# 0003: Pix manual, com porta para Pix automático

**Status:** Aceita · 27/11/2026

## Contexto

V tem CNPJ, então poderia usar uma API de Pix com confirmação automática por webhook.
Mas isso exige conta no provedor, credenciais e uma **URL pública** para o webhook,
algo frágil para um app rodando no computador local, com prazo de uma semana.

## Decisão

**Pix manual agora**, preparado para virar automático:

- O site gera o **BR Code estático** (copia-e-cola + QR) com a chave do CNPJ, o **valor exato** e o **código do pedido como txid** (`src/domain/pix.ts`).
- A cliente toca em "Já paguei" e V confere o extrato e toca em "Pix recebido".
- O acesso passa pela interface `PaymentProvider` (`src/server/payments/payment-provider.ts`).

## Como migrar para automático

1. Criar `MercadoPagoPixProvider` (ou Asaas/Efí) implementando `createPixCharge` com a API do provedor e `confirmsAutomatically = true`.
2. Criar `src/app/api/webhooks/pix/route.ts` que valida a assinatura do provedor e chama `confirmPayment(orderId)` de `orders.service`. A transição já é idempotente.
3. Trocar a instância exportada em `payment-provider.ts`.
4. Na página do pedido, esconder "Já paguei" quando `confirmsAutomatically`.

## Consequências

- ✅ Funciona hoje, sem cadastro em provedor e sem taxa por transação.
- ✅ Valor e identificador certos: menos erro de digitação e conferência fácil no extrato.
- ⚠️ V precisa conferir os Pix manualmente. O painel destaca "Pix para conferir" para isso.
