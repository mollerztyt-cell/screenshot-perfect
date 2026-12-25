# Vyron Launcher — app Windows

App desktop estilo Arena: janela **fullscreen** com exatamente a mesma tela do
site. Nada do web foi reescrito — o build atual (TanStack Start) roda como
servidor local em `127.0.0.1` dentro do Electron, então rotas, server
functions (busca Steam etc.) e `localStorage` funcionam igual.

## Como funciona

- `scripts/build-web.mjs` roda o build normal com `NITRO_PRESET=node-server`,
  gerando `.output/` (servidor Node + assets). Sem essa variável, o build web
  continua Cloudflare/Lovable — **a web não muda**.
- `main.cjs` sobe esse servidor numa porta livre usando o Node do próprio
  Electron (`ELECTRON_RUN_AS_NODE`), espera responder e abre fullscreen.
  Links externos abrem no navegador do sistema. Instância única.
  `F11`/`Alt+Enter` alterna fullscreen, `Ctrl+Q` fecha.
- `preload.cjs` expõe `window.vyronDesktop.isDesktop` pra UI saber que está
  no app (base pras funções nativas depois: downloads reais, detectar
  instalado, abrir emulador).
- Chave Steam: defina `STEAM_API_KEY` no ambiente antes de abrir o app
  (a Biblioteca usa; o Descobrir funciona sem). Não vai chave no instalador.

## Gerar o instalador (.exe)

No Windows (ou pelo GitHub Actions, workflow **Vyron Desktop**):

```powershell
cd desktop
npm install
npm run dist
```

Sai `desktop/release/Vyron-Setup-0.1.0.exe` (NSIS x64, atalho na área de
trabalho e menu Iniciar, escolhe a pasta de instalação).

Testar sem empacotar: `npm run build:web` e depois `npm start`.
Contra o dev server: `$env:VYRON_DEV_URL="http://localhost:8080"; npm start`.

## Editar na pasta local (sem baixar ZIP toda vez)

Sim: o app sai desta pasta. Baixe/clone **uma vez** e trabalhe sempre nela;
mudança nova do GitHub entra com `git pull` na raiz (pasta baixada como ZIP
não tem `.git` — clone uma vez pra poder puxar depois):

```powershell
git clone https://github.com/mollerztyt-cell/screenshot-perfect.git
cd screenshot-perfect
npm install
cd desktop
npm install
```

Depois, pra atualizar: `git pull` na raiz. Pra testar editando, sem gerar
instalador: terminal 1 na raiz `npm run dev`; terminal 2 em `desktop`
`$env:VYRON_DEV_URL="http://localhost:8080"; npm start` — salvou o arquivo,
o app recarrega. Instalador novo só quando for entregar: em `desktop`,
`npm run dist`. O app já instalado **não** se atualiza sozinho ainda
(sem auto-update): mudança só entra nele reinstalando o `.exe` novo.

## Limites honestos desta versão

- Instalador **sem assinatura digital**: o Windows SmartScreen vai avisar
  "editor desconhecido" na primeira instalação (normal sem certificado).
- Sem auto-update ainda (dá pra ligar `electron-updater` + GitHub Releases).
- Download nativo: o botão Adicionar jogo baixa pelo processo principal
  (HTTP Range em segmentos, pausar/continuar/cancelar), extrai `.zip`
  (próprio) e `.7z`/`.rar`/`.iso` pelo `tar.exe` do Windows quando ele
  existe (sem ele, erro claro pedindo atualizar o Windows ou usar ZIP),
  e grava em `userData/games/<id>` + índice
  `vyron-downloads/installed.json`. Antes de baixar confere o espaço em
  disco (pacote + reserva pra extrair) e, se o jogo tiver `sha256`
  cadastrado, confere o pacote baixado antes de extrair. O jogo precisa
  de `downloadUrl` (catálogo) ou link de download no painel admin
  (coluna `catalog_overrides.download_url`); sem link, o app avisa e não
  baixa nada. Só HTTPS (HTTP só localhost, pra teste).
- Abrir emulador com o jogo ainda é a próxima camada nativa.
