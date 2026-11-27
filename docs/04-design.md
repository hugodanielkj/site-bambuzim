# 4. Design

## Direção

**Quiet luxury, feminino, com fofura.** Muito respiro, tipografia elegante, cor usada
com parcimônia e detalhes delicados (o panda, um raminho de bambu), sem cara de
"liquidação". As referências são as artes da marca: fundo creme, balões verde-sálvia,
títulos em oliva profundo e o pêssego do logo.

## Paleta (`src/app/globals.css`)

| Token                   | Hex                   | Uso                                    |
| ----------------------- | --------------------- | -------------------------------------- |
| `creme`                 | `#fbf8f2`             | fundo de tudo                          |
| `linho`                 | `#f4efe4`             | fundo de foto/placeholder, hovers      |
| `areia`                 | `#e8e0cf`             | bordas e divisores                     |
| `salvia-50/100/200/400` | `#f2f5e8` → `#a6b878` | blocos de destaque suave, selos "ok"   |
| `oliva`                 | `#3e4a21`             | títulos, botão principal, seleção      |
| `musgo`                 | `#6f7559`             | texto secundário                       |
| `tinta`                 | `#2c2f24`             | texto principal                        |
| `pessego`               | `#e3884f`             | acento: marca, contadores, "Já paguei" |
| `pessego-50/700`        | `#fcefe4` / `#b8622e` | avisos (reembolso, erro)               |

A regra é **um acento por tela**. O pêssego aparece pouco, e por isso chama atenção quando aparece.

## Tipografia

- **Fraunces** (eixo `SOFT` no máximo): títulos. Uma serifa suave, levemente "fofa", que dá o ar premium.
- **Quicksand**: interface e texto. Arredondada como o lettering do logo.
- **Rótulo** (`.rotulo`): caixa alta minúscula com espaçamento largo, o "sussurro" do quiet luxury.
- Campos com 16px para o iPhone não dar zoom ao focar.

## Forma e movimento

- Cantos generosos (`rounded-nuvem` = 28px), como os balões das artes.
- Sombras quase imperceptíveis (`shadow-macia`). Barras fixas com desfoque de fundo.
- Uma única animação de entrada (`animate-surge`, 260ms) e `active:scale-[0.98]` nos botões.

## Componentes base (`src/components/ui.tsx`)

`Button`/`LinkButton` (primary, secondary, ghost, accent, danger), `chipClasses`
(tamanhos e filtros), `Card` (tons default, salvia, pessego), `Badge`, `Field` + `Input`/`Textarea`,
`ErrorNote` e `Divider` (raminho de bambu). Ícones de traço fino em `icons.tsx`.

## Padrões de tela

- **Cliente:** cabeçalho com panda + "bambuzim baby" e sacola. Ação principal fixa no rodapé quando a página rola (peça).
- **Painel:** barra inferior com 4 destinos e o **+** central (cadastrar é a ação mais frequente). O início mostra só **3 números** que importam, na ordem do trabalho: conferir Pix → comprar → entregar.
- **Estados vazios** sempre com o panda e uma frase gentil.

## Assets de marca

`public/brand/logo-completo.webp` (original) gera, via `node scripts/build-brand-assets.mjs`:
`public/brand/panda.png` (transparente), `src/app/icon.png` e `src/app/apple-icon.png`.
