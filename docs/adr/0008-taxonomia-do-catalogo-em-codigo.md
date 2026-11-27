# 0008: Taxonomia do catálogo (público, tipo, gênero) em código

**Status:** Aceita · 27/11/2026

## Contexto

A loja passou a vender também para os adultos ("mamães & papais": relógios Tommy Hilfiger,
Victoria's Secret, óculos, perfumes) e itens de bebê que não são roupa (mochilas,
garrafinhas). As clientes precisam filtrar por **para quem**, **tipo** e **gênero**,
e a lista de tipos vai crescer ("etc.").

## Decisão

- `audience` (bebes | adultos) e `gender` (feminino | masculino | unissex) são **enums no Postgres**: são estáveis e o banco garante os valores.
- `category` é **texto**, validado contra a lista de tipos de cada público em `src/domain/catalog.ts`. Incluir um tipo novo = acrescentar uma linha nessa lista, **sem migração**.
- Cada tipo diz se costuma ter tamanhos (`hasSizes`). Os que não têm usam o tamanho especial **`Único`**, o que mantém o fluxo de sacola e pedido igual para todos os produtos.
- No filtro, **unissex aparece em ambos os gêneros**.
- A vitrine carrega as peças visíveis e filtra **em memória** (dezenas/centenas por rodada). As regras e o cálculo das opções disponíveis ficam em funções puras testadas.

## Alternativas consideradas

- **Tabela de categorias editável no painel:** mais flexível, mas exige telas de cadastro, ordenação e exclusão (o que fazer com peças de uma categoria apagada?) para algo que muda raramente. Pode virar um ADR futuro se a V quiser criar tipos sozinha.
- **Filtrar no SQL:** desnecessário no volume atual, e espalharia a regra "unissex conta para os dois" entre SQL e código.

## Consequências

- ✅ Tipo novo é uma linha de código, e o TypeScript e os testes pegam erros.
- ✅ Filtros nunca levam a uma vitrine vazia, porque as opções são calculadas a partir das peças.
- ⚠️ Renomear o **slug** de um tipo exige atualizar as peças existentes (`UPDATE products SET category = ...`). Já o **rótulo** pode mudar à vontade.
- ⚠️ Se o catálogo passar de alguns milhares de peças, mover o filtro para o SQL.
