# Lava Jato Do Faro — Site Oficial & Agendamento Online

Projeto web completo em **React + TypeScript + Vite + Tailwind CSS v4**, com tema **Escuro & Azul Elétrico** baseado na identidade visual oficial (`logo-lava-jato-do-faro.jpg`).

## Identidade Visual Configurada

- **Favicon & Ícones**: Gerados a partir da imagem oficial em `public/favicon.ico`, `public/favicon-16x16.png`, `public/favicon-32x32.png`, `public/apple-touch-icon.png`, `public/icon-192.png`, `public/icon-512.png` e `public/site.webmanifest`.
- **Imagem de Fundo & Abertura (Splash Screen)**: Configurados em `src/components/BrandAssets.tsx` e `index.html` usando `/logo-lava-jato-do-faro.jpg` com vinheta escura azulada.

## Como Editar o Site

1. **Pelo Navegador (Ao Vivo)**: Acesse a aba **Painel & Editor** → **Editar Site & Preços** para alterar nome, endereço, telefone, WhatsApp, chave PIX, valores dos serviços e opacidade do fundo. Você pode exportar suas configurações em JSON.
2. **Pelo Código (Fixo para Produção)**: Edite `src/config/siteConfig.ts` para atualizar textos, serviços, adicionais, horários e dados da empresa antes de publicar.
3. **Trocar Logo**: Substitua o arquivo `public/logo-lava-jato-do-faro.jpg` (e os ícones em `public/` se desejar).

## Como Rodar Localmente

Requer **Node.js 20+** instalado:

```bash
npm install
npm run dev
```

Para gerar a versão final de produção (`dist/`):

```bash
npm run build
```

## Como Subir para Produção (Deploy)

O projeto já está pronto para publicação direta com headers de segurança (`vercel.json` e `public/_headers`):

- **Vercel**: Suba o repositório no GitHub e importe na Vercel (ou execute `npx vercel --prod`). Framework detectado automaticamente: **Vite**.
- **Netlify / Cloudflare Pages**: Conecte o repositório usando build command `npm run build` e diretório de saída `dist`.
# lavajato
