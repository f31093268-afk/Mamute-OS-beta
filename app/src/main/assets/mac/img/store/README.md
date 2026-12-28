# Ícones reais da Loja Mamute

Um PNG por app: `<id>.png` (id do catálogo em `js/apps/store.js`), quadrado,
192×192 recomendado (leve p/ celular fraco).

Como preencher: `python3 tools/store-icons.py --accept-trademark-notice`
(baixa do site oficial de cada app; leia o aviso de licença/marca no script).

Como a Loja usa: `js/store-icons-manifest.js` lista os ids com PNG presente.
Só esses ganham `<img loading="lazy">` sobre o SVG desenhado
(`Icons.brand` em `js/icons.js`); se o PNG falhar, o SVG volta. Sem PNG,
nada muda e nenhum pedido extra é feito.

Colocou PNG à mão? Rode o script uma vez (ou edite o manifesto) para o id
entrar na lista — é o manifesto que evita 404 em massa na abertura da Loja.
