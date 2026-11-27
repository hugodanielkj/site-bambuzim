# 1. Contexto: problema, conversa e decisões

> Registro da conversa que originou o projeto (27/11/2026). Serve para qualquer pessoa
> entender **por que** o sistema é como é, antes de olhar o **como**.

## O negócio

**V** é a vendedora da **Bambuzim Baby**: moda bebê/infantil de outlets (Carter's, GAP,
Tommy Hilfiger), com o lema _"amor, calor, cheirinho e carinho"_. **C** são as clientes.

### Fluxo atual (antes do site)

1. V vai às lojas e fotografa peças de outlet.
2. Posta as fotos no **grupo do WhatsApp** com o preço (já com a margem) e detalhes como tamanho.
3. As clientes interessadas mandam **direct** encaminhando a foto da peça para V.
4. V **espera o Pix** da cliente.
5. Só depois do Pix, V volta à loja e **compra** a peça.

### O gargalo

A **comunicação um-a-um**. Cada venda exige conversa, pergunta de tamanho, envio de
chave Pix, comprovante, conferência e controle de quem pagou o quê, tudo de cabeça ou
em conversas espalhadas. Com muitas clientes, isso não escala e gera erros.

### Restrições levantadas

| Pergunta             | Resposta                                                                                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Duração do ciclo     | **1 semana**. V viaja para outro país e vende **sob demanda** nesse período.                                                                            |
| Entrega              | As **clientes retiram** (sem frete).                                                                                                                    |
| Ritmo de compra      | V vai a uma loja, fotografa várias peças, manda tudo e **volta** se alguém comprou.                                                                     |
| Empresa              | V tem **CNPJ** (chave Pix de CNPJ).                                                                                                                     |
| Cadastro             | Pelo **site, no celular**, na hora: tirar foto e cadastrar nome, tamanho etc. **A foto é o mais importante**, com **até 5 fotos** por peça.             |
| Tamanhos             | **Vários tamanhos por foto.** V marca os tamanhos que viu na arara e a cliente escolhe. **Sem limite de estoque** (sob demanda).                        |
| Desconto progressivo | A arte antiga (10/15/20%) é **promoção antiga**: desconsiderar.                                                                                         |
| Preço                | V digita o **preço final em R$**.                                                                                                                       |
| Pix                  | **Manual agora, automático depois.** O site gera o QR/copia-e-cola e V confirma. A integração com API fica preparada.                                   |
| Execução             | Rodar **localmente** no computador do responsável, com **Postgres em Docker** e **Next.js**.                                                            |
| Estética             | Seguir as cores e a estética da marca. **Minimalista, intuitivo, pouca carga cognitiva, "quiet luxury" premium feminino com fofura.** **Mobile-first.** |

## Sugestões discutidas (resumo)

A ideia central é **tirar V do vai-e-vem de mensagens** e manter o WhatsApp como
**vitrine e canal de aviso**, não como sistema de pedidos:

1. **Vitrine com link compartilhável.** V cadastra pelo celular e cola o link no grupo,
   que aparece com prévia (foto, nome, preço).
2. **Sacola + checkout sem login.** A cliente escolhe o tamanho, informa nome e WhatsApp e paga por Pix.
3. **Pix com valor e identificador do pedido.** Sem digitar valor e sem confusão no extrato.
4. **Lista de compras automática.** Só o que já foi pago, agrupado por loja → peça → tamanho.
5. **Status do pedido para a cliente.** Um link que ela acompanha (Pix → compra → retirada).
6. **Política para peça não encontrada.** O valor é devolvido e o reembolso fica registrado no sistema.
7. **Mensagens de WhatsApp prontas.** Lembrete de Pix, confirmação, "chegou", reembolso.

Caminhos avaliados: loja pronta (Nuvemshop/Shopify), solução manual (planilha) e
**site sob medida enxuto (escolhido)**, porque o fluxo "paga antes, compra depois,
por loja" não existe pronto nas plataformas.

## O que mudou em relação ao fluxo antigo

| Antes                             | Agora                                                               |
| --------------------------------- | ------------------------------------------------------------------- |
| Foto + preço no grupo             | **Link da peça** no grupo (com prévia) ou link da vitrine           |
| Direct para V perguntando         | Cliente **escolhe tamanho e paga sozinha**                          |
| V manda chave Pix e confere valor | Site gera **Pix com valor exato e código do pedido**                |
| V controla de cabeça quem pagou   | Painel: **"Pix para conferir"** → um toque em "Pix recebido"        |
| V monta a lista do que comprar    | **Lista de compras automática** por loja/tamanho                    |
| V avisa cada cliente manualmente  | **Mensagens prontas** com um toque, e a cliente acompanha pelo link |
