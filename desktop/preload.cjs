// Minimal, isolated bridge: lets the web UI know it is running in the
// Windows app (for future native features) without exposing Node.
const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("vyronDesktop", {
  isDesktop: true,
  platform: process.platform,
});
