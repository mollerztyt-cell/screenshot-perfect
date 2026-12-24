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

## Limites honestos desta versão

- Instalador **sem assinatura digital**: o Windows SmartScreen vai avisar
  "editor desconhecido" na primeira instalação (normal sem certificado).
- Sem auto-update ainda (dá pra ligar `electron-updater` + GitHub Releases).
- Downloads/instalação reais, detecção de jogos instalados e abrir emulador
  são a próxima camada nativa — o `preload` já é o ponto de entrada.
