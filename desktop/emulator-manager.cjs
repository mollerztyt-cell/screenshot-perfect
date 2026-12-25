// Emuladores nativos do Vyron (main process).
//
// Registry só com fonte OFICIAL de cada projeto (GitHub do projeto ou CDN
// oficial), build portátil Windows x64 estável quando o projeto publica
// estável. Nada de endpoint/host de terceiro, nada de BIOS/ROM/keys:
// o Vyron baixa só o emulador; BIOS e jogo são do usuário.
// Ryujinx NÃO entra: o projeto original encerrou em 2024 e não tem mais
// download oficial (forks não são fonte oficial do Ryujinx).
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");
const { spawn, execFile } = require("node:child_process");
const { DownloadManager } = require("./download-manager.cjs");

/**
 * source: { github: "owner/repo", asset: /regex/, exclude?: /regex/,
 *           tag?: /regex/ (só releases estáveis), pinned?: {version,url} }
 * args(gameFile): argumentos pra abrir direto no jogo, tela cheia quando
 * o emulador tem flag conhecida.
 */
const REGISTRY = [
  {
    id: "pcsx2", name: "PCSX2", consoles: ["PS2"], exe: ["pcsx2-qt.exe", "pcsx2.exe"],
    homepage: "https://pcsx2.net",
    // Estável do PCSX2 é vX.Y.0/vX.Y.Z par; nightly sobe o patch sem parar.
    source: { github: "PCSX2/pcsx2", tag: /^v\d+\.\d+\.0$/, asset: /windows-x64-Qt\.7z$/i, exclude: /symbols/i },
    extensions: [".iso", ".chd", ".cso", ".bin", ".elf"],
    args: (game) => ["-fullscreen", "--", game],
    note: "Precisa da BIOS do seu PS2 (não vem com o emulador).",
  },
  {
    id: "dolphin", name: "Dolphin", consoles: ["GAMECUBE", "WII"], exe: ["Dolphin.exe"],
    homepage: "https://dolphin-emu.org",
    source: { pinned: { version: "2512", url: "https://dl.dolphin-emu.org/releases/2512/dolphin-2512-x64.7z" } },
    extensions: [".rvz", ".iso", ".wbfs", ".gcm", ".gcz", ".wad", ".dol", ".elf"],
    args: (game) => ["-b", "-e", game],
  },
  {
    id: "duckstation", name: "DuckStation", consoles: ["PS1"], exe: ["duckstation-qt-x64-ReleaseLTCG.exe", "duckstation-qt.exe", "duckstation-nogui-x64-ReleaseLTCG.exe"],
    homepage: "https://www.duckstation.org",
    source: { github: "stenzek/duckstation", asset: /^duckstation-windows-x64-release\.zip$/i },
    extensions: [".cue", ".chd", ".iso", ".bin", ".img", ".pbp", ".exe"],
    args: (game) => ["-fullscreen", "-batch", game],
    note: "Precisa da BIOS do seu PS1 (não vem com o emulador).",
  },
  {
    id: "ppsspp", name: "PPSSPP", consoles: ["PSP"], exe: ["PPSSPPWindows64.exe", "PPSSPPWindows.exe"],
    homepage: "https://www.ppsspp.org",
    source: { github: "hrydgard/ppsspp", asset: /ppsspp.*win.*\.zip$/i, exclude: /gold/i },
    extensions: [".iso", ".cso", ".pbp", ".elf"],
    args: (game) => [game, "--fullscreen"],
  },
  {
    id: "rpcs3", name: "RPCS3", consoles: ["PS3"], exe: ["rpcs3.exe"],
    homepage: "https://rpcs3.net",
    source: { github: "RPCS3/rpcs3-binaries-win", asset: /win64\.7z$/i },
    extensions: [".iso", ".pkg", ".elf", ".self"],
    args: (game) => ["--fullscreen", game],
    note: "Precisa do software de sistema do PS3 instalado por você.",
  },
  {
    id: "cemu", name: "Cemu", consoles: ["WIIU"], exe: ["Cemu.exe"],
    homepage: "https://cemu.info",
    source: { github: "cemu-project/Cemu", asset: /windows-x64\.zip$/i },
    extensions: [".wua", ".wux", ".wud", ".rpx"],
    args: (game) => ["-f", "-g", game],
    note: "Precisa das keys do seu Wii U (não vêm com o emulador).",
  },
  {
    id: "azahar", name: "Azahar", consoles: ["3DS"], exe: ["azahar.exe", "azahar-room.exe"],
    homepage: "https://azahar-emu.org",
    source: { github: "azahar-emu/azahar", asset: /windows.*\.zip$/i, exclude: /installer|setup/i },
    extensions: [".3ds", ".cci", ".cxi", ".cia"],
    args: (game) => ["-f", game],
  },
  {
    id: "melonds", name: "melonDS", consoles: ["NDS"], exe: ["melonDS.exe"],
    homepage: "https://melonds.kuribo64.net",
    source: { github: "melonDS-emu/melonDS", asset: /windows.*\.zip$/i },
    extensions: [".nds", ".dsi"],
    args: (game) => [game],
  },
  {
    id: "mgba", name: "mGBA", consoles: ["GBA", "GB", "GBC"], exe: ["mGBA.exe"],
    homepage: "https://mgba.io",
    source: { github: "mgba-emu/mgba", asset: /win64\.7z$/i },
    extensions: [".gba", ".gb", ".gbc", ".zip"],
    args: (game) => ["-f", game],
  },
  {
    id: "flycast", name: "Flycast", consoles: ["DREAMCAST"], exe: ["flycast.exe"],
    homepage: "https://github.com/flyinghead/flycast",
    source: { github: "flyinghead/flycast", asset: /win64.*\.zip$/i },
    extensions: [".gdi", ".cdi", ".chd", ".cue"],
    args: (game) => [game],
  },
  {
    id: "xemu", name: "xemu", consoles: ["XBOX"], exe: ["xemu.exe"],
    homepage: "https://xemu.app",
    source: { github: "xemu-project/xemu", asset: /windows.*\.zip$/i },
    extensions: [".iso", ".xiso"],
    args: (game) => ["-full-screen", "-dvd_path", game],
    note: "Precisa de BIOS/EEPROM do seu Xbox (não vêm com o emulador).",
  },
  {
    id: "xenia", name: "Xenia Canary", consoles: ["XBOX360"], exe: ["xenia_canary.exe", "xenia.exe"],
    homepage: "https://xenia.jp",
    // Xenia só publica canary; é o canal oficial do projeto.
    source: { github: "xenia-canary/xenia-canary", asset: /^xenia_canary\.zip$/i },
    extensions: [".iso", ".xex", ".zar"],
    args: (game) => ["--fullscreen=true", game],
  },
  {
    id: "retroarch", name: "RetroArch", consoles: ["SNES", "NES", "N64", "MEGADRIVE", "MASTERSYSTEM", "GAMEGEAR", "SATURN", "ATARI2600", "ARCADE"],
    exe: ["retroarch.exe"],
    homepage: "https://www.retroarch.com",
    source: { pinned: { version: "1.22.2", url: "https://buildbot.libretro.com/stable/1.22.2/windows/x86_64/RetroArch.7z" } },
    extensions: [".sfc", ".smc", ".nes", ".n64", ".z64", ".md", ".gen", ".sms", ".gg", ".cue", ".chd", ".zip"],
    // Sem core baixado o RetroArch abre na tela dele; core é escolha do usuário.
    args: (game) => ["-f", game],
    note: "Os cores são baixados dentro do próprio RetroArch.",
  },
  {
    id: "snes9x", name: "Snes9x", consoles: ["SNES"], exe: ["snes9x-x64.exe", "snes9x.exe"],
    homepage: "https://www.snes9x.com",
    source: { github: "snes9xgit/snes9x", asset: /win.*x64.*\.zip$/i },
    extensions: [".sfc", ".smc", ".zip"],
    args: (game) => ["-fullscreen", game],
  },
];

const CONSOLE_ALIASES = {
  "playstation 2": "PS2", ps2: "PS2",
  playstation: "PS1", "playstation 1": "PS1", ps1: "PS1", psx: "PS1",
  "playstation 3": "PS3", ps3: "PS3",
  "playstation portable": "PSP", psp: "PSP",
  gamecube: "GAMECUBE", "nintendo gamecube": "GAMECUBE",
  wii: "WII", "wii u": "WIIU", wiiu: "WIIU",
  "nintendo 3ds": "3DS", "3ds": "3DS", "new nintendo 3ds": "3DS",
  "nintendo ds": "NDS", nds: "NDS", ds: "NDS",
  "game boy advance": "GBA", gba: "GBA",
  "game boy color": "GBC", gbc: "GBC",
  "game boy": "GB", gb: "GB",
  dreamcast: "DREAMCAST", "sega dreamcast": "DREAMCAST",
  xbox: "XBOX", "xbox 360": "XBOX360",
  "super nintendo": "SNES", snes: "SNES", "super famicom": "SNES",
  nes: "NES", "nintendo entertainment system": "NES",
  "nintendo 64": "N64", n64: "N64",
  "mega drive": "MEGADRIVE", genesis: "MEGADRIVE",
  "master system": "MASTERSYSTEM", "game gear": "GAMEGEAR",
  "sega saturn": "SATURN", saturn: "SATURN",
  "atari 2600": "ATARI2600", arcade: "ARCADE", mame: "ARCADE",
};

function normalizeConsole(value) {
  const key = String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
  return CONSOLE_ALIASES[key] || key.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function emulatorForConsole(consoleName) {
  const code = normalizeConsole(consoleName);
  return REGISTRY.find((item) => item.consoles.includes(code)) || null;
}

async function readJson(file, fallback) {
  try { return JSON.parse(await fsp.readFile(file, "utf8")); } catch { return fallback; }
}

async function findExe(dir, names, depth = 0) {
  if (depth > 4) return "";
  let entries;
  try { entries = await fsp.readdir(dir, { withFileTypes: true }); } catch { return ""; }
  const wanted = names.map((n) => n.toLowerCase());
  for (const entry of entries) {
    if (entry.isFile() && wanted.includes(entry.name.toLowerCase())) return path.join(dir, entry.name);
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const found = await findExe(path.join(dir, entry.name), names, depth + 1);
    if (found) return found;
  }
  return "";
}

async function findGameFile(target, extensions) {
  const stat = await fsp.stat(target).catch(() => null);
  if (!stat) throw new Error("Jogo instalado não encontrado neste PC.");
  if (stat.isFile()) return target;
  const found = [];
  const walk = async (dir, depth) => {
    if (depth > 4) return;
    for (const entry of await fsp.readdir(dir, { withFileTypes: true }).catch(() => [])) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full, depth + 1);
      else if (extensions.includes(path.extname(entry.name).toLowerCase())) {
        found.push({ full, size: (await fsp.stat(full).catch(() => ({ size: 0 }))).size });
      }
    }
  };
  await walk(target, 0);
  if (!found.length) throw new Error("Não achei o arquivo do jogo na pasta instalada.");
  // Prioridade da extensão (.cue antes do .bin dele), depois o maior arquivo.
  found.sort((a, b) =>
    extensions.indexOf(path.extname(a.full).toLowerCase()) - extensions.indexOf(path.extname(b.full).toLowerCase()) ||
    b.size - a.size);
  return found[0].full;
}

function execFileAsync(file, args) {
  return new Promise((resolve, reject) => {
    execFile(file, args, { windowsHide: true, maxBuffer: 64 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) reject(new Error(String(stderr || error.message).trim() || "Falha ao extrair."));
      else resolve(stdout);
    });
  });
}

/** .7z/.rar pelo tar.exe do Windows (libarchive), com trava de caminho. */
async function extractArchive(archive, destination) {
  const tar = process.platform === "win32" ? "tar.exe" : "tar";
  const listing = await execFileAsync(tar, ["-tf", archive]);
  for (const entry of listing.split(/\r?\n/)) {
    const name = entry.replace(/\\/g, "/");
    if (!name) continue;
    if (name.startsWith("/") || /^[a-z]:/i.test(name) || name.split("/").includes("..")) {
      throw new Error("Arquivo do emulador com caminho inseguro.");
    }
  }
  await fsp.mkdir(destination, { recursive: true });
  await execFileAsync(tar, ["-xf", archive, "-C", destination]);
}

class EmulatorManager {
  constructor({ userData, onProgress = () => {}, fetchImpl = fetch, spawnImpl = spawn,
    extractImpl = extractArchive, installedGames = async () => [], env = process.env }) {
    this.userData = userData;
    this.root = path.join(userData, "emulators");
    this.stateFile = path.join(this.root, "installed.json");
    this.onProgress = onProgress;
    this.fetch = fetchImpl;
    this.spawn = spawnImpl;
    this.extract = extractImpl;
    this.installedGames = installedGames;
    this.env = env;
    // Download de emulador em pasta própria: não mistura com Meus jogos.
    this.downloads = new DownloadManager({
      userData: path.join(userData, "emulator-downloads"),
      fetchImpl,
      onProgress: (progress) => {
        const id = String(progress.id || "").replace(/^emulator-/, "");
        this.onProgress({ ...progress, id, emulatorId: id });
      },
    });
    this.installing = new Map();
  }

  entry(id) {
    const found = REGISTRY.find((item) => item.id === String(id || "").toLowerCase());
    if (!found) throw new Error("Emulador não está no catálogo do Vyron.");
    return found;
  }

  async state() {
    const saved = await readJson(this.stateFile, {});
    return saved && typeof saved === "object" ? saved : {};
  }

  async saveState(state) {
    await fsp.mkdir(this.root, { recursive: true });
    const tmp = `${this.stateFile}.tmp-${process.pid}`;
    await fsp.writeFile(tmp, JSON.stringify(state, null, 2));
    await fsp.rename(tmp, this.stateFile);
  }

  /** Instalado pelo Vyron ou já presente no Windows (Program Files etc.). */
  async detect(entry) {
    const state = await this.state();
    const saved = state[entry.id];
    if (saved?.exePath && fs.existsSync(saved.exePath)) {
      return { installed: true, source: "vyron", exePath: saved.exePath, version: saved.version || "" };
    }
    const own = await findExe(path.join(this.root, entry.id), entry.exe);
    if (own) return { installed: true, source: "vyron", exePath: own, version: saved?.version || "" };
    const bases = [this.env.ProgramFiles, this.env["ProgramFiles(x86)"],
      this.env.LOCALAPPDATA && path.join(this.env.LOCALAPPDATA, "Programs")].filter(Boolean);
    for (const base of bases) {
      for (const folder of [entry.name, entry.id]) {
        const exe = await findExe(path.join(base, folder), entry.exe, 2);
        if (exe) return { installed: true, source: "windows", exePath: exe, version: "" };
      }
    }
    return { installed: false, source: "", exePath: "", version: "" };
  }

  async list() {
    const out = [];
    for (const entry of REGISTRY) {
      const found = await this.detect(entry);
      out.push({
        id: entry.id, name: entry.name, consoles: entry.consoles,
        homepage: entry.homepage, note: entry.note || "",
        installing: this.installing.has(entry.id), ...found,
      });
    }
    return out;
  }

  /** URL oficial da versão estável mais nova (ou a fixada no registry). */
  async resolveDownload(entry) {
    const { source } = entry;
    if (source.pinned) return { version: source.pinned.version, url: source.pinned.url, fileName: path.basename(new URL(source.pinned.url).pathname) };
    const response = await this.fetch(
      `https://api.github.com/repos/${source.github}/releases?per_page=30`,
      { headers: { Accept: "application/vnd.github+json", "User-Agent": "Vyron-Launcher" } },
    );
    if (!response.ok) throw new Error(`Fonte oficial do ${entry.name} respondeu ${response.status}.`);
    const releases = await response.json();
    for (const release of Array.isArray(releases) ? releases : []) {
      if (release.draft || release.prerelease) continue;
      if (source.tag && !source.tag.test(release.tag_name || "")) continue;
      const asset = (release.assets || []).find((item) =>
        source.asset.test(item.name) && !(source.exclude && source.exclude.test(item.name)));
      if (asset) return { version: release.tag_name, url: asset.browser_download_url, fileName: asset.name };
    }
    throw new Error(`Não achei build Windows estável do ${entry.name} na fonte oficial.`);
  }

  async install(id) {
    const entry = this.entry(id);
    if (this.installing.has(entry.id)) return this.installing.get(entry.id);
    const work = (async () => {
      const { version, url, fileName } = await this.resolveDownload(entry);
      this.onProgress({ id: entry.id, emulatorId: entry.id, status: "downloading", percent: 0, version });
      const jobId = `emulator-${entry.id}`;
      await this.downloads.start({ id: jobId, title: entry.name, console: entry.consoles[0], downloadUrl: url, fileName });
      let job;
      for (let i = 0; i < 7200; i++) {
        job = (await this.downloads.list()).find((item) => item.id === jobId);
        if (job?.completed) break;
        if (job?.status === "error") throw new Error(job.error || `Não consegui baixar o ${entry.name}.`);
        if (!job) throw new Error("Download do emulador foi cancelado.");
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
      if (!job?.completed) throw new Error(`Download do ${entry.name} demorou demais.`);
      this.onProgress({ id: entry.id, emulatorId: entry.id, status: "extracting", percent: 100, version });
      const destination = path.join(this.root, entry.id);
      await fsp.rm(destination, { recursive: true, force: true });
      await fsp.mkdir(destination, { recursive: true });
      const archive = path.join(job.installPath, fileName);
      if (/\.(7z|rar|tar|xz|gz)$/i.test(fileName) && fs.existsSync(archive)) {
        await this.extract(archive, destination);
      } else {
        // ZIP já veio extraído pelo download manager.
        await fsp.cp(job.installPath, destination, { recursive: true });
      }
      const exePath = await findExe(destination, entry.exe);
      if (!exePath) throw new Error(`Baixei o ${entry.name}, mas não achei o executável dele.`);
      const state = await this.state();
      state[entry.id] = { version, exePath, sourceUrl: url, installedAt: new Date().toISOString() };
      await this.saveState(state);
      const result = { id: entry.id, name: entry.name, installed: true, source: "vyron", exePath, version };
      this.onProgress({ ...result, emulatorId: entry.id, status: "completed", percent: 100 });
      return result;
    })();
    this.installing.set(entry.id, work);
    try { return await work; } finally { this.installing.delete(entry.id); }
  }

  pause(id) { return this.downloads.pause(`emulator-${this.entry(id).id}`); }
  resume(id) { return this.downloads.resume(`emulator-${this.entry(id).id}`); }
  cancel(id) { return this.downloads.cancel(`emulator-${this.entry(id).id}`); }

  async uninstall(id) {
    const entry = this.entry(id);
    const found = await this.detect(entry);
    if (found.source === "windows") throw new Error(`${entry.name} foi instalado fora do Vyron; desinstale pelo Windows.`);
    await fsp.rm(path.join(this.root, entry.id), { recursive: true, force: true });
    const state = await this.state();
    delete state[entry.id];
    await this.saveState(state);
    return { id: entry.id, installed: false };
  }

  launchExe(entry, exePath, args) {
    const child = this.spawn(exePath, args, {
      cwd: path.dirname(exePath), detached: true, stdio: "ignore", windowsHide: false,
    });
    child.unref?.();
    return { emulatorId: entry.id, emulator: entry.name, exePath, pid: child.pid || 0 };
  }

  async open(id) {
    const entry = this.entry(id);
    const found = await this.detect(entry);
    if (!found.installed) throw new Error(`${entry.name} ainda não está instalado.`);
    return this.launchExe(entry, found.exePath, []);
  }

  /**
   * Abre jogo instalado no emulador do console dele.
   * input: { id?, console, gamePath? } — sem gamePath, procura o id no
   * índice de jogos instalados do download manager.
   */
  async launchGame(input = {}) {
    const entry = input.emulatorId ? this.entry(input.emulatorId) : emulatorForConsole(input.console);
    if (!entry) throw new Error(`Ainda não tem emulador conectado pra ${input.console || "esse console"}.`);
    const found = await this.detect(entry);
    if (!found.installed) throw new Error(`${entry.name} ainda não está instalado. Instale em Emuladores.`);
    let target = input.gamePath || input.path || "";
    if (!target && input.id) {
      const games = await this.installedGames();
      target = games.find((game) => game.id === input.id)?.path || "";
    }
    if (!target) throw new Error("Jogo ainda não está instalado neste PC.");
    const gameFile = await findGameFile(target, entry.extensions);
    return { ...this.launchExe(entry, found.exePath, entry.args(gameFile)), gameFile };
  }
}

module.exports = { EmulatorManager, REGISTRY, emulatorForConsole, normalizeConsole, findGameFile, extractArchive };
