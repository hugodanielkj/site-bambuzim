# Registros de decisão (ADR)

Cada arquivo registra **uma** decisão: o contexto, o que foi decidido e as consequências.
Para mudar uma decisão, crie um novo ADR que "substitui" o anterior, em vez de reescrever o histórico.

| #                                                   | Decisão                                                 | Status               |
| --------------------------------------------------- | ------------------------------------------------------- | -------------------- |
| [0001](0001-monolito-nextjs.md)                     | Monólito Next.js com Server Actions                     | Aceita               |
| [0002](0002-postgres-drizzle-docker.md)             | Postgres em Docker + Drizzle ORM                        | Aceita               |
| [0003](0003-pix-manual-com-porta-de-pagamento.md)   | Pix manual, com porta para Pix automático               | Aceita               |
| [0004](0004-venda-sob-demanda-sem-estoque.md)       | Venda sob demanda, sem estoque nem reserva              | Substituída por 0010 |
| [0005](0005-fotos-em-disco-com-porta-de-storage.md) | Fotos em disco local, atrás de uma porta de storage     | Aceita               |
| [0006](0006-autenticacao-senha-unica.md)            | Painel com senha única e cookie assinado                | Aceita               |
| [0007](0007-cliente-sem-login.md)                   | Cliente sem login, com sacola no navegador              | Aceita               |
| [0008](0008-taxonomia-do-catalogo-em-codigo.md)     | Taxonomia do catálogo (público, tipo, gênero) em código | Aceita               |
| [0009](0009-expiracao-preguicosa-de-pedidos.md)     | Expiração de pedidos não pagos sem agendador            | Aceita               |
| [0010](0010-estoque-por-tamanho-com-reserva.md)     | Estoque por tamanho, opcional, com reserva ao pedir     | Aceita               |
