// Vyron Launcher — Electron shell (Windows app, Arena-style fullscreen).
// The web app is NOT rewritten: the same TanStack Start build runs as a
// local Node server (Nitro node-server preset) on 127.0.0.1 and the window
// loads it fullscreen. Server functions (Steam API etc.) keep working and
// the Steam key stays server-side via the STEAM_API_KEY env var.
const { app, BrowserWindow, shell, dialog, ipcMain, desktopCapturer, session } = require("electron");
const { spawn } = require("node:child_process");
const { machineId } = require("./machine-id.cjs");
const { DownloadManager } = require("./download-manager.cjs");
const { EmulatorManager } = require("./emulator-manager.cjs");
const { ControllerDetector } = require("./controller-detector.cjs");
const { StoreDetector } = require("./store-detector.cjs");
const { ViGEm } = require("./vigem.cjs");
const { createServer } = require("node:net");
const path = require("node:path");
const fs = require("node:fs");

const DEV_URL = process.env.VYRON_DEV_URL || "";
let serverProcess = null;
let mainWindow = null;
let downloads = null;
let emulators = null;
let controllers = null;
let stores = null;
let vigem = null;

// Porta fixa: conta, perfil e ajustes ficam salvos por endereço. Com uma
// porta sorteada, cada abertura do app começaria do zero.
const VYRON_PORT = 47813;

function freePort(wanted = VYRON_PORT) {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.once("error", (error) => (wanted ? resolve(freePort(0)) : reject(error)));
    srv.listen(wanted, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function serverEntry() {
  // Packaged: extraResources/vyron-server/server/index.mjs
  // Dev (running from the repo): ../.output/server/index.mjs
  const packaged = path.join(process.resourcesPath || "", "vyron-server", "server", "index.mjs");
  if (app.isPackaged && fs.existsSync(packaged)) return packaged;
  return path.join(__dirname, "..", ".output", "server", "index.mjs");
}

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      /* server still starting */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("O servidor local do Vyron não respondeu a tempo.");
}

async function startLocalServer() {
  const entry = serverEntry();
  if (!fs.existsSync(entry)) {
    throw new Error(
      "Build do Vyron não encontrado (.output/server/index.mjs). Rode `npm run build:web` na pasta desktop antes.",
    );
  }
  const port = await freePort();
  serverProcess = spawn(process.execPath, [entry], {
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      HOST: "127.0.0.1",
      PORT: String(port),
      NODE_ENV: "production",
    },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  serverProcess.stdout.on("data", (d) => process.stdout.write(`[vyron-server] ${d}`));
  serverProcess.stderr.on("data", (d) => process.stderr.write(`[vyron-server] ${d}`));
  serverProcess.once("exit", (code) => {
    if (code && code !== 0 && mainWindow && !mainWindow.isDestroyed()) {
      dialog.showErrorBox("Vyron Launcher", `O servidor local parou (código ${code}). Feche e abra o Vyron de novo.`);
    }
  });
  const url = `http://127.0.0.1:${port}/`;
  await waitForServer(url);
  return url;
}

function createWindow(url) {
  // Só a janela do Vyron pode perguntar a placa-mãe (já vem em resumo).
  const origin = new URL(url).origin;
  ipcMain.removeHandler("vyron:machine-id");
  ipcMain.handle("vyron:machine-id", (event) => {
    if (new URL(event.senderFrame.url).origin !== origin) throw new Error("origem recusada");
    return machineId();
  });
  machineId().catch(() => undefined); // já vai lendo, pra entrada não esperar
  if (!downloads) {
    downloads = new DownloadManager({
      userData: app.getPath("userData"),
      onProgress: (progress) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send("vyron:downloads:progress", progress);
        }
      },
    });
  }
  const downloadHandle = (channel, action) => {
    ipcMain.removeHandler(channel);
    ipcMain.handle(channel, (event, payload) => {
      if (new URL(event.senderFrame.url).origin !== origin) throw new Error("origem recusada");
      return action(payload);
    });
  };
  downloadHandle("vyron:downloads:start", (game) => downloads.start(game));
  downloadHandle("vyron:downloads:pause", (id) => downloads.pause(id));
  downloadHandle("vyron:downloads:resume", (id) => downloads.resume(id));
  downloadHandle("vyron:downloads:cancel", (id) => downloads.cancel(id));
  downloadHandle("vyron:downloads:list", () => downloads.list());
  downloadHandle("vyron:downloads:installed", () => downloads.installed());
  if (!emulators) {
    emulators = new EmulatorManager({
      userData: app.getPath("userData"),
      installedGames: () => downloads.installed(),
      onProgress: (progress) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send("vyron:emulators:progress", progress);
        }
      },
    });
  }
  downloadHandle("vyron:emulators:list", () => emulators.list());
  downloadHandle("vyron:emulators:install", (id) => emulators.install(id));
  downloadHandle("vyron:emulators:pause", (id) => emulators.pause(id));
  downloadHandle("vyron:emulators:resume", (id) => emulators.resume(id));
  downloadHandle("vyron:emulators:cancel", (id) => emulators.cancel(id));
  downloadHandle("vyron:emulators:uninstall", (id) => emulators.uninstall(id));
  downloadHandle("vyron:emulators:open", (id) => emulators.open(id));
  downloadHandle("vyron:emulators:launch-game", (game) => emulators.launchGame(game));
  // Controle detectado pelo Windows, antes de apertar qualquer botão.
  if (!controllers) {
    controllers = new ControllerDetector({
      onChange: (list) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send("vyron:controllers:changed", list);
        }
      },
    });
    controllers.start();
  }
  if (!stores) stores = new StoreDetector({ openExternal: (url) => shell.openExternal(url) });
  downloadHandle("vyron:stores:scan", () => stores.scan());
  downloadHandle("vyron:stores:open-app", (id) => stores.openApp(id));
  downloadHandle("vyron:stores:launch-game", (payload) =>
    stores.launchGame(payload?.store, payload?.game),
  );
  if (!vigem) vigem = new ViGEm({ userData: app.getPath("userData"), openPath: (p) => shell.openPath(p) });
  downloadHandle("vyron:vigem:status", () => vigem.status());
  downloadHandle("vyron:vigem:install-driver", () => vigem.installDriver());
  downloadHandle("vyron:vigem:start-room", (roomId) => vigem.startRoom(roomId));
  downloadHandle("vyron:vigem:pad-state", (payload) => vigem.padState(payload?.token, payload?.pad));
  downloadHandle("vyron:vigem:stop-room", () => vigem.stopRoom());
  downloadHandle("vyron:controllers:list", async () => {
    await controllers.poll();
    return controllers.cache;
  });
  mainWindow = new BrowserWindow({
    // Só tela cheia: kiosk, sem moldura/botões, não minimiza nem redimensiona.
    kiosk: true,
    fullscreen: true,
    frame: false,
    minimizable: false,
    maximizable: false,
    resizable: false,
    autoHideMenuBar: true,
    backgroundColor: "#0a0a12",
    show: false,
    icon: app.isPackaged
      ? path.join(process.resourcesPath, "icon.png")
      : path.join(__dirname, "build", "icon.png"),
    webPreferences: {
      // App local: som da VSL/intro não pode ficar preso na política de
      // autoplay do Chromium (clique sintético do controle não conta).
      autoplayPolicy: "no-user-gesture-required",
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Multiplayer: compartilhar a tela sem seletor do sistema (tela principal).
  session.defaultSession.setDisplayMediaRequestHandler(async (_request, callback) => {
    try {
      const sources = await desktopCapturer.getSources({ types: ["screen"] });
      callback(sources[0] ? { video: sources[0] } : {});
    } catch {
      callback({});
    }
  });
  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.loadURL(url);

  // External links (Steam store, etc.) open in the system browser.
  mainWindow.webContents.setWindowOpenHandler(({ url: target }) => {
    if (/^https?:\/\//.test(target) && !target.startsWith(url)) {
      shell.openExternal(target);
      return { action: "deny" };
    }
    return { action: "allow" };
  });
  mainWindow.webContents.on("will-navigate", (event, target) => {
    if (!target.startsWith(url) && /^https?:\/\//.test(target)) {
      event.preventDefault();
      shell.openExternal(target);
    }
  });

  // F11 / Alt+Enter não saem da tela cheia; Ctrl+Q fecha.
  mainWindow.webContents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown") return;
    if (input.key === "F11" || (input.alt && input.key === "Enter")) {
      event.preventDefault();
    } else if (input.control && input.key.toLowerCase() === "q") {
      app.quit();
    }
  });

  // Se algo tirar da tela cheia/minimizar, volta na hora.
  const stayFullscreen = () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    if (!mainWindow.isKiosk()) mainWindow.setKiosk(true);
    if (!mainWindow.isFullScreen()) mainWindow.setFullScreen(true);
    mainWindow.focus();
  };
  mainWindow.on("leave-full-screen", stayFullscreen);
  mainWindow.on("minimize", stayFullscreen);
  mainWindow.on("unmaximize", stayFullscreen);

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      const url = DEV_URL || (await startLocalServer());
      createWindow(url);
    } catch (error) {
      dialog.showErrorBox("Vyron Launcher", String(error && error.message ? error.message : error));
      app.quit();
    }
  });

  app.on("window-all-closed", () => app.quit());
  app.on("before-quit", () => {
    controllers?.stop();
    vigem?.stopRoom();
    if (serverProcess && !serverProcess.killed) serverProcess.kill();
  });
}
