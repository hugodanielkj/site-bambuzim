# 0010: Estoque por tamanho, opcional, com reserva ao pedir

**Status:** Aceita · 02/12/2026 · **Substitui** a [ADR 0004](0004-venda-sob-demanda-sem-estoque.md)

## Contexto

Sem limite de unidades, várias clientes podiam pedir e pagar a mesma peça que a V só
encontraria uma vez na loja, o que gerava reembolsos e frustração. A V precisa informar
quantas unidades há, e o sistema precisa parar de vender quando acabar.

## Decisão

- **Por tamanho:** `products.stock` é um JSON `{ "6M": 2, "9M": 3 }`. Tamanho **sem número
  continua sob demanda** (sem limite), então a quantidade é opcional.
- **`stock` = unidades ainda não vendidas.** A venda acontece quando a V **confirma o Pix**:
  aí o estoque baixa. Se um pedido já pago é cancelado, as unidades voltam (menos as que a V
  marcou como "não achei").
- **Reserva ao pedir:** pedidos `aguardando_pagamento` e `pagamento_informado` seguram as
  unidades. **Disponível = estoque − reservado**, e é isso que a vitrine e o checkout usam.
  A reserva não é gravada: é calculada a partir dos pedidos em aberto, então expirar ou
  cancelar um pedido libera a unidade sozinho.
- **Prazo curto:** como a reserva segura a peça, o prazo do Pix passa a ser em minutos, com
  **padrão de 5 minutos** (ADR 0009), e a página mostra uma contagem regressiva.
- **Concorrência:** o checkout trava as linhas das peças (`SELECT … FOR UPDATE`) antes de
  contar as reservas. Duas clientes não conseguem pegar a mesma última unidade.
- **Vitrine:** tamanhos esgotados aparecem riscados na página da peça e somem dos filtros.
  Peça totalmente esgotada sai da vitrine (o link direto mostra "Esgotado"). Com 3 ou menos
  unidades, a vitrine mostra "Últimas unidades".

## Consequências

- ✅ Não se vende o que não existe, e a V não precisa devolver Pix por excesso de pedidos.
- ✅ Peças "de arara cheia" continuam simples: é só deixar a quantidade em branco.
- ⚠️ "Já paguei" não expira (ADR 0009), então uma cliente pode segurar a peça só tocando no
  botão. A V resolve com "Não encontrei o Pix", que devolve o pedido ao prazo normal.
- ⚠️ Se a V diminuir o estoque abaixo do que já está reservado, a confirmação do Pix de
  algum desses pedidos é recusada com uma mensagem clara (ajustar o estoque ou cancelar).
