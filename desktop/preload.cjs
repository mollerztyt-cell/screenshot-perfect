// Minimal, isolated bridge: lets the web UI know it is running in the
// Windows app (for future native features) without exposing Node.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("vyronDesktop", {
  isDesktop: true,
  platform: process.platform,
  // Resumo (hash) da placa-mãe: a entrada do Vyron prende o e-mail a este PC.
  machineId: () => ipcRenderer.invoke("vyron:machine-id"),
});
