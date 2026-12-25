// Minimal, isolated bridge: lets the web UI know it is running in the
// Windows app (for future native features) without exposing Node.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("vyronDesktop", {
  isDesktop: true,
  platform: process.platform,
  // Resumo (hash) da placa-mãe: a entrada do Vyron prende o e-mail a este PC.
  machineId: () => ipcRenderer.invoke("vyron:machine-id"),
  emulators: {
    list: () => ipcRenderer.invoke("vyron:emulators:list"),
    install: (id) => ipcRenderer.invoke("vyron:emulators:install", id),
    pause: (id) => ipcRenderer.invoke("vyron:emulators:pause", id),
    resume: (id) => ipcRenderer.invoke("vyron:emulators:resume", id),
    cancel: (id) => ipcRenderer.invoke("vyron:emulators:cancel", id),
    uninstall: (id) => ipcRenderer.invoke("vyron:emulators:uninstall", id),
    open: (id) => ipcRenderer.invoke("vyron:emulators:open", id),
    launchGame: (game) => ipcRenderer.invoke("vyron:emulators:launch-game", game),
    onProgress: (listener) => {
      const handler = (_event, progress) => listener(progress);
      ipcRenderer.on("vyron:emulators:progress", handler);
      return () => ipcRenderer.removeListener("vyron:emulators:progress", handler);
    },
  },
  stores: {
    scan: () => ipcRenderer.invoke("vyron:stores:scan"),
    openApp: (id) => ipcRenderer.invoke("vyron:stores:open-app", id),
    launchGame: (store, game) => ipcRenderer.invoke("vyron:stores:launch-game", { store, game }),
  },
  controllers: {
    list: () => ipcRenderer.invoke("vyron:controllers:list"),
    onChange: (listener) => {
      const handler = (_event, list) => listener(list);
      ipcRenderer.on("vyron:controllers:changed", handler);
      return () => ipcRenderer.removeListener("vyron:controllers:changed", handler);
    },
  },
  vigem: {
    status: () => ipcRenderer.invoke("vyron:vigem:status"),
    installDriver: () => ipcRenderer.invoke("vyron:vigem:install-driver"),
    startRoom: (roomId) => ipcRenderer.invoke("vyron:vigem:start-room", roomId),
    padState: (token, pad) => ipcRenderer.invoke("vyron:vigem:pad-state", { token, pad }),
    stopRoom: () => ipcRenderer.invoke("vyron:vigem:stop-room"),
  },
  downloads: {
    start: (game) => ipcRenderer.invoke("vyron:downloads:start", game),
    pause: (id) => ipcRenderer.invoke("vyron:downloads:pause", id),
    resume: (id) => ipcRenderer.invoke("vyron:downloads:resume", id),
    cancel: (id) => ipcRenderer.invoke("vyron:downloads:cancel", id),
    list: () => ipcRenderer.invoke("vyron:downloads:list"),
    installed: () => ipcRenderer.invoke("vyron:downloads:installed"),
    onProgress: (listener) => {
      const handler = (_event, progress) => listener(progress);
      ipcRenderer.on("vyron:downloads:progress", handler);
      return () => ipcRenderer.removeListener("vyron:downloads:progress", handler);
    },
  },
});
