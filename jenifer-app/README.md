# Jenifer Feito Flor

Loja virtual em React + TypeScript + Vite. Vitrine com pedido pelo WhatsApp.

## Como rodar

```sh
cd jenifer-app
npm install
npm run dev
```

Para conferir o build:

```sh
npm run build
```

## WhatsApp dos pedidos

O número que recebe os pedidos está em `src/config.ts`, na constante `WHATSAPP_NUMBER`.

## Frete por CEP

A tabela de frete está em `src/shipping.ts`, na constante `SHIPPING_ZONES`. Cada zona tem os dois primeiros dígitos do CEP de destino, o preço e o prazo.

ATENÇÃO: os valores e prazos que estão lá são EXEMPLOS para ajustar. Antes de publicar o envio para outras cidades, preencha a tabela com os valores reais, usando o CEP de origem, o peso e as medidas das embalagens e os preços dos Correios ou da transportadora. Enquanto os valores forem de exemplo, o site avisa isso e o frete é confirmado pelo WhatsApp.

A cidade e a UF do CEP digitado são buscadas na API pública ViaCEP. Nenhum dado pessoal é enviado para ela.

## React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
