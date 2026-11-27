# 0007: Cliente sem login, com sacola no navegador

**Status:** Aceita · 27/11/2026

## Contexto

As clientes chegam por um link no grupo do WhatsApp, quase sempre no celular. Cada tela a
mais (cadastro, senha, código por SMS) derruba a conversão e gera dúvida.

## Decisão

- **Sacola no `localStorage`**, sincronizada entre abas. O servidor recalcula preços no checkout.
- O checkout pede só **nome + WhatsApp**, lembrados no aparelho para a próxima compra.
- O pedido é acessado por um **link com token aleatório** (`/pedido/<token>`).

## Consequências

- ✅ Do link no grupo ao Pix em poucos toques.
- ⚠️ Se a cliente perder o link, V reenvia pelo painel (botão de WhatsApp no pedido já inclui o link).
