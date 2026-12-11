# Requisitos do Projeto — Lava Jato Do Faro

> **Nota sobre `requirements.txt`:** Este é um projeto **Node.js / React / TypeScript / Vite** (não Python). Evite colocar um arquivo chamado `requirements.txt` na raiz, pois plataformas de deploy (Vercel, Netlify, Railway, Cloudflare, Render) podem interpretar o repositório como Python e falhar no build. Use este arquivo `REQUIREMENTS.md` + `package.json` / `package-lock.json`.

## 1. Requisitos de Ambiente (Sistema)

- **Node.js**: `>= 20.0.0` (LTS recomendado; validado em `v26.15.0`)
- **npm**: `>= 10.0.0` (incluso no Node.js; validado em `11.21.3`)
- **Git** *(opcional)*: Necessário apenas se você for enviar o código via terminal para o GitHub/GitLab. Também é possível subir a pasta diretamente pelo site da Vercel ou Netlify.
- **Navegador moderno**: Chrome, Edge, Firefox ou Safari atualizado.

### Dica para Windows PowerShell

Se o PowerShell exibir erro de política de execução ao rodar `npm` (`npm.ps1 não pode ser carregado`), use `npm.cmd` no lugar de `npm` (ou execute em **Prompt de Comando / CMD**), por exemplo:

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run build
```

*(Ou libere scripts para o seu usuário com `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.)*

---

## 2. Dependências do Projeto (`package.json`)

### Produção (`dependencies`)
- `react`: `^19.0.0`
- `react-dom`: `^19.0.0`
- `lucide-react`: `^0.475.0`

### Desenvolvimento / Build (`devDependencies`)
- `vite`: `^6.2.0`
- `@vitejs/plugin-react`: `^4.3.4`
- `tailwindcss`: `^4.0.9`
- `@tailwindcss/vite`: `^4.0.9`
- `typescript`: `^5.7.3`
- `@types/react`: `^19.0.10`
- `@types/react-dom`: `^19.0.4`

---

## 3. Comandos Principais

```powershell
# 1. Instalar dependências
npm.cmd install

# 2. Verificar vulnerabilidades nos pacotes
npm.cmd audit

# 3. Validar tipagem TypeScript
npm.cmd run typecheck

# 4. Iniciar servidor local de desenvolvimento
npm.cmd run dev

# 5. Gerar build de produção (pasta dist/)
npm.cmd run build

# 6. Testar localmente a versão de produção gerada
npm.cmd run preview
```

---

## 4. Requisitos para Subir em Produção (Deploy)

- **Diretório raiz**: `.` (raiz do repositório)
- **Comando de build**: `npm run build`
- **Pasta de saída (Output Directory)**: `dist`
- **Configurações já incluídas**:
  - `vercel.json` (rewrites SPA + headers de segurança para Vercel)
  - `public/_headers` (headers de segurança para Netlify / Cloudflare Pages)
  - `public/site.webmanifest` e ícones/favicons gerados de `logo-lava-jato-do-faro.jpg`
