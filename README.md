# Contrato na Lupa

[Abra o app no GitHub Pages](https://leoportogtr86.github.io/contrato-na-lupa/)

Uma bancada didática para verificar o contrato de uma mensagem (por exemplo, o evento `pedido.criado`) antes de decidir como o consumidor deve tratá-la.

1. Escolha os campos, tipos e obrigatoriedade na coluna **Contrato**.
2. Cole um objeto JSON na coluna **Evento JSON**, ou use os exemplos gerados pelo contrato atual.
3. Clique em **Validar JSON** (ou use Ctrl/⌘ + Enter no editor).
4. Clique num caminho como `$.quantidade` ou `$.etiquetas[1]` para selecionar o valor no editor. Um campo ausente tem caminho, mas não tem um trecho de código para selecionar.
5. Use **Exportar JSON Schema** para baixar o mesmo contrato no formato Draft 2020-12.

O exemplo inicial mostra por que `"quantidade": "2"` (texto) é diferente de `"quantidade": 2` (inteiro). Ligue **Não aceitar campos extras** para rejeitar propriedades não declaradas. Um campo opcional pode ficar ausente, mas, se estiver presente, precisa ter o tipo certo: `null` não equivale a um campo ausente.

Tudo roda no navegador, sem backend, conta, upload ou armazenamento dos textos inseridos. Os exemplos são fictícios. A versão atual modela um **objeto raiz com até 30 campos**, com texto, inteiro seguro, número finito, booleano e lista de textos. Não importa esquemas externos, não define objetos aninhados no formulário e não substitui a validação no consumidor. O editor aceita até 60 mil caracteres e rejeita chaves duplicadas, comentários e vírgulas finais.

## Rodar localmente

Node.js 22.12+ ou 24 recomendado.

```sh
npm ci
npm test
npm run dev
```

`npm run build` gera `dist/`. O GitHub Pages serve a cópia em `docs/` da branch `main`; mantenha `docs/.nojekyll` na atualização.

## Organização

- `src/contract.js`: compila, valida e exporta a mesma definição usando [Zod](https://zod.dev/).
- `src/json-document.js`: diferencia sintaxe inválida de contrato rejeitado e associa caminhos a intervalos no editor, usando [jsonc-parser](https://github.com/microsoft/node-jsonc-parser).
- `src/examples.js`: gera exemplos sintéticos a partir dos campos escolhidos.
- `src/editor.js` e `src/view.js`: destaque de código, formulário e mensagens.
- `src/app.js`: conecta interações aos módulos.
- `test/contract.test.js`: verifica tipos, caminhos, exemplos, sintaxe e exportação.

Licença MIT. Os avisos de terceiros estão em `public/THIRD-PARTY-NOTICES.txt`.
