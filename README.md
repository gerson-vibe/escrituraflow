# EscrituraFlow — Controle Fiscal

Painel web pessoal para acompanhamento mensal da escrituração fiscal municipal e estadual por empresa, com gráficos de desempenho, central de cadastros/logins/certificados, importação de planilhas Excel/CSV, exportação em PDF/Excel, persistência local via **IndexedDB** e sincronização opcional diretamente no seu **Google Drive pessoal**.

## Passo a Passo para Publicar no GitHub Pages (Online e Sem Instalação)

1. **Baixe os arquivos do Google AI Studio**: use o botão de download/exportar ZIP do AI Studio e extraia a pasta no computador. *(Se o download trouxer `node_modules` ou `dist`, não envie essas duas pastas para o GitHub).*
2. **Crie um repositório no GitHub**: acesse [github.com](https://github.com), clique em **New repository** (ex.: `escrituraflow`). Para usar o GitHub Pages gratuito, deixe o repositório como **Public** — o código-fonte não contém nenhum dado de cliente.
3. **Envie os arquivos**: no repositório vazio, clique em **uploading an existing file**, arraste todos os arquivos e pastas extraídos (incluindo a pasta oculta `.github` e o arquivo `firebase-applet-config.json`) e clique em **Commit changes**.
4. **Ative o GitHub Pages**: vá em **Settings → Pages**, em **Source** selecione **GitHub Actions**. O workflow automático vai compilar e publicar seu link no formato `https://SEU-USUARIO.github.io/escrituraflow/`.
5. **Autorize seu domínio do GitHub para o Google Drive**: acesse o [Firebase Console](https://console.firebase.google.com/) no projeto configurado em `firebase-applet-config.json`, abra **Authentication → Settings → Authorized domains** e adicione `SEU-USUARIO.github.io`.
6. **Vincule ao Google Sites**: no seu Google Sites restrito apenas ao seu e-mail, adicione um botão/link abrindo `https://SEU-USUARIO.github.io/escrituraflow/` em nova aba.

## Scripts Disponíveis

```bash
npm install
npm run dev
npm run lint
npm run build
npm run build:single
```
