// Conexões de verdade no Windows: detecta as lojas instaladas (registro
// de desinstalação + caminhos conhecidos) e lista os jogos locais pelos
// manifestos de cada uma. Nada de senha: Steam usa a conta já ligada no
// Vyron (renderer) e as outras só leem o que está neste PC.
const { execFile, spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

// Script fixo: chaves de desinstalação (64/32 bits, máquina/usuário).
const REGISTRY_SCRIPT = [
  "$ErrorActionPreference='SilentlyContinue'",
  "$roots=@('HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*')",
  "$rows=Get-ItemProperty $roots | Where-Object DisplayName | Select-Object DisplayName,InstallLocation,DisplayIcon,UninstallString,Publisher",
  "if ($rows) { $rows | ConvertTo-Json -Compress } else { '[]' }",
].join("; ");

const STORE_IDS = ["steam", "epic", "xbox", "ea", "battle", "ubisoft"];

// Nome no registro -> loja. Xbox app é pacote MSIX: nem sempre aparece
// aqui; a pasta do pacote e C:\XboxGames cobrem.
const REGISTRY_MATCH = {
  steam: /^steam$/i,
  epic: /^epic games launcher$/i,
  xbox: /^(xbox|microsoft gaming|gaming services)$/i,
  ea: /^(ea app|ea desktop|origin)$/i,
  battle: /^battle\.net$/i,
  ubisoft: /^(ubisoft connect|uplay)$/i,
};

function parseRegistry(input) {
  let rows = input;
  if (typeof input === "string") {
    const text = input.trim();
    if (!text) return [];
    try {
      rows = JSON.parse(text);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(rows)) rows = rows ? [rows] : [];
  return rows
    .filter((row) => row && typeof row.DisplayName === "string")
    .map((row) => ({
      name: row.DisplayName.trim(),
      installLocation: String(row.InstallLocation ?? "").trim().replace(/^"|"$/g, ""),
      displayIcon: String(row.DisplayIcon ?? "").trim(),
      uninstallString: String(row.UninstallString ?? "").trim(),
    }));
}

/** "C:\...\Steam.exe,0" / "\"C:\...\unins000.exe\" /S" -> caminho do exe. */
function exeFrom(value) {
  const text = String(value ?? "").trim();
  const quoted = text.match(/^"([^"]+\.exe)"/i);
  if (quoted) return quoted[1];
  const plain = text.match(/^(.+?\.exe)(?:,.*|\s+.*)?$/i);
  return plain ? plain[1].trim() : "";
}

/** libraryfolders.vdf -> pastas das bibliotecas Steam. */
function parseLibraryFolders(text) {
  const folders = [];
  for (const match of String(text ?? "").matchAll(/"path"\s+"([^"]+)"/g)) {
    folders.push(match[1].replace(/\\\\/g, "\\"));
  }
  return [...new Set(folders)];
}

/** appmanifest_*.acf (KeyValues) -> jogo, ou null se incompleto. */
function parseAppManifest(text) {
  const field = (name) =>
    String(text ?? "").match(new RegExp(`"${name}"\\s+"([^"]*)"`, "i"))?.[1] ?? "";
  const appid = field("appid");
  const name = field("name");
  if (!/^\d+$/.test(appid) || !name) return null;
  // StateFlags bit 4 (FullyInstalled); sem o campo, aceita.
  const flags = Number(field("StateFlags"));
  if (Number.isFinite(flags) && flags !== 0 && !(flags & 4)) return null;
  return {
    id: appid,
    title: name,
    installDir: field("installdir"),
    sizeBytes: Number(field("SizeOnDisk")) || 0,
  };
}

/** LauncherInstalled.dat / *.item da Epic -> jogos. */
function parseEpicInstalled(text) {
  let json;
  try {
    json = JSON.parse(String(text ?? ""));
  } catch {
    return [];
  }
  const list = Array.isArray(json?.InstallationList) ? json.InstallationList : [json];
  const games = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const title = String(item.DisplayName ?? item.AppName ?? "").trim();
    const installLocation = String(item.InstallLocation ?? "").trim();
    if (!title || !installLocation) continue;
    games.push({
      id: String(item.CatalogItemId ?? item.AppName ?? title),
      title,
      path: installLocation,
      exe: item.LaunchExecutable
        ? path.win32.join(installLocation, String(item.LaunchExecutable))
        : "",
    });
  }
  return games;
}

const cleanTitle = (name) =>
  String(name ?? "")
    .replace(/\s+/g, " ")
    .trim();

class StoreDetector {
  constructor(options = {}) {
    this.platform = options.platform ?? process.platform;
    this.env = options.env ?? process.env;
    this.fs = options.fsImpl ?? fs;
    this.execFileImpl = options.execFileImpl ?? execFile;
    this.spawnImpl = options.spawnImpl ?? spawn;
    this.openExternal = options.openExternal ?? (() => Promise.resolve());
    this.cache = null; // último scan: launch só abre o que ele achou
  }

  envPath(name, fallback) {
    return this.env[name] || fallback;
  }

  roots() {
    const pf = this.envPath("ProgramFiles", "C:\\Program Files");
    const pf86 = this.envPath("ProgramFiles(x86)", "C:\\Program Files (x86)");
    const local = this.envPath("LOCALAPPDATA", "");
    const appData = this.envPath("APPDATA", "");
    const programData = this.envPath("ProgramData", "C:\\ProgramData");
    const systemDrive = this.envPath("SystemDrive", "C:");
    return { pf, pf86, local, appData, programData, systemDrive };
  }

  /** Caminhos conhecidos do app de cada loja: [pasta, exe]. */
  knownApps() {
    const { pf, pf86, local } = this.roots();
    const join = path.win32.join;
    return {
      steam: [[join(pf86, "Steam"), join(pf86, "Steam", "Steam.exe")]],
      epic: [
        [
          join(pf86, "Epic Games", "Launcher"),
          join(pf86, "Epic Games", "Launcher", "Portal", "Binaries", "Win64", "EpicGamesLauncher.exe"),
        ],
      ],
      xbox: [
        [join(local, "Packages", "Microsoft.GamingApp_8wekyb3d8bbwe"), ""],
        [join(pf, "WindowsApps"), ""],
      ],
      ea: [
        [join(pf, "Electronic Arts", "EA Desktop"), join(pf, "Electronic Arts", "EA Desktop", "EADesktop.exe")],
        [join(pf86, "Origin"), join(pf86, "Origin", "Origin.exe")],
      ],
      battle: [[join(pf86, "Battle.net"), join(pf86, "Battle.net", "Battle.net Launcher.exe")]],
      ubisoft: [
        [
          join(pf86, "Ubisoft", "Ubisoft Game Launcher"),
          join(pf86, "Ubisoft", "Ubisoft Game Launcher", "UbisoftConnect.exe"),
        ],
      ],
    };
  }

  exists(target) {
    if (!target) return false;
    try {
      return this.fs.existsSync(target);
    } catch {
      return false;
    }
  }

  readDir(target) {
    try {
      return this.fs.readdirSync(target, { withFileTypes: true });
    } catch {
      return [];
    }
  }

  readFile(target) {
    try {
      return this.fs.readFileSync(target, "utf8");
    } catch {
      return "";
    }
  }

  /** Subpastas de uma pasta de jogos viram jogos (EA/Xbox/Ubisoft/Battle). */
  folderGames(dirs, skip = /^(common|_commonredist|redist|directx|vcredist|easyanticheat)$/i) {
    const games = [];
    const seen = new Set();
    for (const dir of dirs) {
      for (const entry of this.readDir(dir)) {
        if (!entry.isDirectory() || skip.test(entry.name)) continue;
        const title = cleanTitle(entry.name);
        const key = title.toLowerCase();
        if (!title || seen.has(key)) continue;
        seen.add(key);
        const gamePath = path.win32.join(dir, entry.name);
        games.push({ id: key, title, path: gamePath, exe: this.findExe(gamePath) });
      }
    }
    return games.sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
  }

  /** Primeiro .exe plausível na pasta do jogo (não instalador/uninstall). */
  findExe(dir, depth = 0) {
    if (depth > 2) return "";
    const entries = this.readDir(dir);
    const bad = /(unins|setup|install|redist|vcredist|dxsetup|crash|helper|launcher)/i;
    const exes = entries
      .filter((e) => e.isFile() && /\.exe$/i.test(e.name) && !bad.test(e.name))
      .map((e) => path.win32.join(dir, e.name));
    if (exes.length) return exes.sort((a, b) => a.length - b.length)[0];
    for (const entry of entries) {
      if (!entry.isDirectory() || /^(redist|_commonredist|directx)$/i.test(entry.name)) continue;
      const found = this.findExe(path.win32.join(dir, entry.name), depth + 1);
      if (found) return found;
    }
    return "";
  }

  steamGames(steamDir) {
    const join = path.win32.join;
    const libraries = new Set([steamDir]);
    for (const vdf of [
      join(steamDir, "steamapps", "libraryfolders.vdf"),
      join(steamDir, "config", "libraryfolders.vdf"),
    ]) {
      for (const folder of parseLibraryFolders(this.readFile(vdf))) libraries.add(folder);
    }
    const games = [];
    const seen = new Set();
    for (const library of libraries) {
      const appsDir = join(library, "steamapps");
      for (const entry of this.readDir(appsDir)) {
        if (!entry.isFile() || !/^appmanifest_\d+\.acf$/i.test(entry.name)) continue;
        const game = parseAppManifest(this.readFile(join(appsDir, entry.name)));
        if (!game || seen.has(game.id)) continue;
        seen.add(game.id);
        games.push({
          id: game.id,
          title: game.title,
          path: game.installDir ? join(appsDir, "common", game.installDir) : appsDir,
          exe: "",
          sizeBytes: game.sizeBytes,
          cover: `https://cdn.cloudflare.steamstatic.com/steam/apps/${game.id}/library_600x900.jpg`,
        });
      }
    }
    return games.sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
  }

  epicGames() {
    const { programData } = this.roots();
    const base = path.win32.join(programData, "Epic");
    const games = [];
    const seen = new Set();
    const add = (list) => {
      for (const game of list) {
        const key = game.path.toLowerCase();
        if (seen.has(key) || !this.exists(game.path)) continue;
        seen.add(key);
        games.push({ ...game, exe: game.exe && this.exists(game.exe) ? game.exe : this.findExe(game.path) });
      }
    };
    add(parseEpicInstalled(this.readFile(path.win32.join(base, "UnrealEngineLauncher", "LauncherInstalled.dat"))));
    const manifests = path.win32.join(base, "EpicGamesLauncher", "Data", "Manifests");
    for (const entry of this.readDir(manifests)) {
      if (entry.isFile() && /\.item$/i.test(entry.name)) {
        add(parseEpicInstalled(this.readFile(path.win32.join(manifests, entry.name))));
      }
    }
    return games.sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
  }

  localGames(id, appDir) {
    const { pf, pf86, systemDrive } = this.roots();
    const join = path.win32.join;
    switch (id) {
      case "steam":
        return appDir ? this.steamGames(appDir) : [];
      case "epic":
        return this.epicGames();
      case "xbox":
        return this.folderGames([join(systemDrive, "XboxGames"), join(pf, "XboxGames")]);
      case "ea":
        return this.folderGames([
          join(pf, "EA Games"),
          join(pf86, "Origin Games"),
          join(pf, "Origin Games"),
        ]);
      case "battle": {
        // Jogos Blizzard moram soltos em Program Files (x86): só nomes
        // conhecidos, pra não listar programa qualquer como jogo.
        const known =
          /^(world of warcraft|diablo (ii|iii|iv|immortal)|overwatch|hearthstone|starcraft( ii)?|heroes of the storm|warcraft( iii)?|call of duty.*|crash bandicoot.*|tony hawk.*)$/i;
        return this.folderGames([pf86, pf]).filter((game) => known.test(game.title));
      }
      case "ubisoft":
        return this.folderGames([
          join(pf86, "Ubisoft", "Ubisoft Game Launcher", "games"),
          ...(appDir ? [join(appDir, "games")] : []),
        ]);
      default:
        return [];
    }
  }

  registryRows() {
    if (this.platform !== "win32") return Promise.resolve([]);
    return new Promise((resolve) => {
      this.execFileImpl(
        "powershell.exe",
        ["-NoProfile", "-NonInteractive", "-Command", REGISTRY_SCRIPT],
        { timeout: 8000, windowsHide: true, maxBuffer: 8 * 1024 * 1024 },
        (error, stdout) => resolve(error ? [] : parseRegistry(stdout)),
      );
    });
  }

  /** Scan completo: instalado? onde? quais jogos locais? */
  async scan() {
    const rows = await this.registryRows();
    const known = this.knownApps();
    const stores = {};
    for (const id of STORE_IDS) {
      let appDir = "";
      let exe = "";
      const row = rows.find((item) => REGISTRY_MATCH[id].test(item.name));
      if (row) {
        exe = exeFrom(row.displayIcon) || exeFrom(row.uninstallString);
        appDir = row.installLocation || (exe ? path.win32.dirname(exe) : "");
        if (exe && !this.exists(exe)) exe = "";
        if (appDir && !this.exists(appDir)) appDir = exe ? path.win32.dirname(exe) : "";
      }
      if (!appDir && !exe) {
        for (const [dir, candidate] of known[id]) {
          if (candidate && this.exists(candidate)) {
            appDir = dir;
            exe = candidate;
            break;
          }
          if (!candidate && dir && this.exists(dir)) {
            appDir = dir;
            break;
          }
        }
      }
      // Xbox: ter jogos em C:\XboxGames também prova o ecossistema.
      // Linha no registro já prova instalação, mesmo se a pasta mudou.
      const games = this.localGames(id, appDir);
      const installed = Boolean(row || appDir || exe || (id === "xbox" && games.length > 0));
      stores[id] = {
        id,
        installed,
        path: appDir,
        exe,
        games: installed || games.length ? games : [],
      };
    }
    this.cache = stores;
    // O renderer não precisa de caminho de exe de cada jogo pra listar;
    // launch resolve pelo cache. Path fica pra depurar/mostrar origem.
    return stores;
  }

  async openApp(id) {
    const stores = this.cache ?? (await this.scan());
    const store = stores[id];
    if (!store?.installed) throw new Error("Esse app não está instalado neste PC.");
    if (id === "xbox" && !store.exe) {
      await this.openExternal("ms-xbox://");
      return { ok: true };
    }
    if (!store.exe) throw new Error("Não achei o executável desse app neste PC.");
    this.spawnImpl(store.exe, [], {
      detached: true,
      stdio: "ignore",
      windowsHide: false,
      cwd: path.win32.dirname(store.exe),
    }).unref?.();
    return { ok: true };
  }

  async launchGame(storeId, gameId) {
    const stores = this.cache ?? (await this.scan());
    const game = stores[storeId]?.games.find((item) => item.id === String(gameId));
    if (!game) throw new Error("Esse jogo não está mais neste PC. Atualize a lista.");
    if (storeId === "steam") {
      await this.openExternal(`steam://rungameid/${game.id}`);
      return { ok: true };
    }
    const exe = game.exe && this.exists(game.exe) ? game.exe : this.findExe(game.path);
    if (!exe) {
      // Sem exe achado, abre o app da loja: o jogo abre por lá.
      return this.openApp(storeId);
    }
    this.spawnImpl(exe, [], {
      detached: true,
      stdio: "ignore",
      windowsHide: false,
      cwd: path.win32.dirname(exe),
    }).unref?.();
    return { ok: true };
  }
}

module.exports = {
  StoreDetector,
  parseRegistry,
  parseLibraryFolders,
  parseAppManifest,
  parseEpicInstalled,
  exeFrom,
  REGISTRY_SCRIPT,
  STORE_IDS,
};
