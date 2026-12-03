# 0004: Venda sob demanda, sem estoque nem reserva

**Status:** Substituída pela [ADR 0010](0010-estoque-por-tamanho-com-reserva.md) em 02/12/2026 · original de 27/11/2026

## Contexto

V fotografa a arara do outlet e só compra **depois** do Pix. Normalmente há vários
tamanhos e unidades, e ela volta à loja para comprar o que foi pago.

## Decisão

- Uma peça tem uma **lista de tamanhos disponíveis**, sem quantidade em estoque.
- Várias clientes podem comprar a mesma peça e o mesmo tamanho. **Não há reserva nem expiração** de pedido.
- Se a loja não tiver mais a peça, V marca **"Não achei"**. O sistema calcula o reembolso e avisa a cliente na página do pedido.
- V pode **ocultar** uma peça ou **remover um tamanho** a qualquer momento.

## Consequências

- ✅ Modelo simples, fiel ao processo real, sem cliente "perdendo" a peça por causa de um timer.
- ⚠️ Existe risco de vender algo que acabou. Por isso a política de reembolso está explícita na vitrine, na sacola e no pedido.
