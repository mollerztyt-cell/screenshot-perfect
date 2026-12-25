// Emuladores nativos do Vyron (main process).
//
// Registry só com fonte OFICIAL de cada projeto (GitHub do projeto ou CDN
// oficial), build portátil Windows x64 estável quando o projeto publica
// estável. Nada de endpoint/host de terceiro, nada de BIOS/ROM/keys:
// o Vyron baixa só o emulador; BIOS e jogo são do usuário.
// Ryujinx baixa pela continuação Ryubing no Forgejo oficial do projeto
// (git.ryujinx.app). Sudachi entra só pra detectar/abrir cópia já instalada:
// encerrou em 2025, a página no SourceForge é só catálogo (sem projeto nem
// arquivos) e o restante é reupload — instalar devolve erro claro.
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");
const { spawn, execFile } = require("node:child_process");
const { DownloadManager } = require("./download-manager.cjs");

/**
 * source: { github|forgejo: "owner/repo", forgejoHost?, asset, exclude?,
 *           tag?, prerelease?: true, pinned?: {version,url} }
 * core: core libretro oficial (buildbot) rodando dentro do RetroArch.
 * unavailable: sem download oficial; só detecta/abre cópia manual.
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
  {
    id: "eglantine", name: "Eglantine", consoles: ["SWITCH2"], exe: ["eglantine.exe"],
    homepage: "https://github.com/Eglantine-Community/Eglantine",
    // Experimental: só publica daily/rc; é o canal oficial do projeto.
    source: { github: "Eglantine-Community/Eglantine", prerelease: true, asset: /windows.*(?:x86_64|amd64).*\.zip$/i, exclude: /arm64|aarch64|source/i },
    extensions: [".nsp", ".xci", ".nca", ".nro"],
    args: (game) => ["-f", "-g", game],
    note: "Experimental. Precisa das suas keys/firmware do Switch 2.",
  },
  {
    id: "eden", name: "Eden", consoles: ["SWITCH"], exe: ["eden.exe"],
    homepage: "https://eden-emu.dev",
    source: { forgejo: "eden-emu/eden", asset: /Eden-Windows-.*-amd64-msvc-standard\.zip$/i },
    extensions: [".nsp", ".xci", ".nca", ".nro"],
    args: (game) => ["-f", "-g", game],
    note: "Precisa das suas keys/firmware do Switch.",
  },
  {
    id: "ryujinx", name: "Ryujinx", consoles: ["SWITCH"], exe: ["Ryujinx.exe"],
    homepage: "https://ryujinx.app",
    // Continuação Ryubing, Forgejo oficial do projeto; só tag estável.
    source: {
      forgejo: "projects/Ryubing", forgejoHost: "https://git.ryujinx.app",
      tag: /^\d+\.\d+\.\d+$/, asset: /^ryujinx-.*-win_x64\.zip$/i,
      exclude: /arm64|canary/i,
    },
    extensions: [".nsp", ".xci", ".nca", ".nro"],
    args: (game) => ["--fullscreen", game],
    note: "Continuação Ryubing. Precisa das suas keys/firmware do Switch.",
  },
  {
    id: "sudachi", name: "Sudachi", consoles: ["SWITCH"], exe: ["sudachi.exe", "Sudachi.exe"],
    homepage: "",
    unavailable: "Sudachi encerrou em 2025 (última versão em 02/07/2025) e não restou download oficial confiável — o SourceForge só tem página de catálogo, sem arquivos. Se já estiver instalado neste PC, o Vyron detecta e abre; pra baixar, use o Eden.",
    extensions: [".nsp", ".xci", ".nca", ".nro"],
    args: (game) => ["-f", "-g", game],
    note: "Encerrado em 2025, sem download oficial confiável.",
  },
  {
    id: "mesen", name: "Mesen", consoles: ["NES"], exe: ["Mesen.exe"],
    homepage: "https://www.mesen.ca",
    // MesenCE é a continuação oficial indicada pelo repositório arquivado.
    source: { github: "nesdev-org/MesenCE", asset: /Mesen_.*_Windows\.zip$/i, exclude: /7_And_8/i },
    extensions: [".nes", ".fds", ".unf", ".unif", ".zip"],
    args: (game) => ["--fullscreen", game],
  },
  {
    id: "mednafen", name: "Mednafen", consoles: ["SATURN", "PCENGINE"], exe: ["mednafen.exe"],
    homepage: "https://mednafen.github.io",
    source: { pinned: { version: "1.32.1", url: "https://mednafen.github.io/releases/files/mednafen-1.32.1-win64.zip" } },
    extensions: [".cue", ".ccd", ".toc", ".m3u", ".pce", ".sgx"],
    args: (game) => ["-video.fs", "1", game],
    note: "Saturn/PC Engine CD precisam da BIOS do seu console.",
  },
  {
    id: "rmg", name: "RMG", consoles: ["N64"], exe: ["RMG.exe"],
    homepage: "https://github.com/Rosalie241/RMG",
    source: { github: "Rosalie241/RMG", asset: /RMG-Portable-Windows64-.*\.zip$/i },
    extensions: [".n64", ".z64", ".v64", ".ndd", ".zip"],
    args: (game) => ["--fullscreen", game],
  },
  {
    id: "sameboy", name: "SameBoy", consoles: ["GB", "GBC"], exe: ["sameboy.exe", "SameBoy.exe"],
    homepage: "https://sameboy.github.io",
    source: { github: "LIJI32/SameBoy", asset: /sameboy_winsdl_.*\.zip$/i },
    extensions: [".gb", ".gbc", ".sgb", ".zip"],
    args: (game) => [game],
  },
  {
    id: "genesis-plus-gx", name: "Genesis Plus GX", consoles: ["MEGADRIVE", "MASTERSYSTEM", "GAMEGEAR", "SEGACD", "SG1000"],
    exe: ["retroarch.exe"], core: "genesis_plus_gx_libretro.dll",
    homepage: "https://docs.libretro.com/library/genesis_plus_gx/",
    source: { pinned: { version: "nightly", url: "https://buildbot.libretro.com/nightly/windows/x86_64/latest/genesis_plus_gx_libretro.dll.zip" } },
    extensions: [".md", ".gen", ".smd", ".sms", ".gg", ".sg", ".cue", ".chd", ".zip"],
    note: "Core oficial do RetroArch. Sega CD precisa da BIOS do seu console.",
  },
  {
    id: "mame", name: "MAME", consoles: ["ARCADE"], exe: ["mame.exe"],
    homepage: "https://www.mamedev.org",
    source: { github: "mamedev/mame", asset: /b_x64\.exe$/i, exclude: /arm64|source/i },
    extensions: [".zip", ".7z"],
    // MAME abre pelo nome do romset, procurando na pasta do arquivo.
    args: (game) => [path.basename(game).replace(/\.(zip|7z)$/i, ""), "-rompath", path.dirname(game), "-nowindow", "-skip_gameinfo"],
    note: "O romset precisa ser da mesma versão do MAME; BIOS são suas.",
  },
  {
    id: "finalburn-neo", name: "FinalBurn Neo", consoles: ["ARCADE"], exe: ["fbneo.exe", "fbneo64.exe"],
    homepage: "https://github.com/finalburnneo/FBNeo",
    // Canal oficial atual é o build "latest" do próprio projeto.
    source: { github: "finalburnneo/FBNeo", asset: /^windows-x86_64\.zip$/i },
    extensions: [".zip", ".7z"],
    args: (game) => [path.basename(game).replace(/\.(zip|7z)$/i, ""), "-fullscreen"],
    note: "BIOS/romset são seus e precisam casar com a versão.",
  },
  {
    id: "stella", name: "Stella", consoles: ["ATARI2600"], exe: ["Stella.exe", "stella.exe"],
    homepage: "https://stella-emu.github.io",
    source: { github: "stella-emu/stella", asset: /Stella-.*-windows\.zip$/i },
    extensions: [".a26", ".bin", ".rom", ".zip"],
    args: (game) => ["-fullscreen", "1", game],
  },
  {
    id: "fs-uae", name: "FS-UAE", consoles: ["AMIGA"], exe: ["fs-uae.exe", "FS-UAE.exe"],
    homepage: "https://fs-uae.net",
    source: { pinned: { version: "3.2.35", url: "https://github.com/FrodeSolheim/fs-uae/releases/download/v3.2.35/FS-UAE_3.2.35_Windows_x86-64.zip" } },
    extensions: [".adf", ".adz", ".dms", ".ipf", ".cue", ".iso", ".lha", ".zip"],
    args: (game) => ["--fullscreen", `--floppy-drive-0=${game}`],
    note: "Precisa da Kickstart ROM do seu Amiga.",
  },
  {
    id: "beetle-neopop", name: "Beetle NeoPop", consoles: ["NGP", "NGPC"],
    exe: ["retroarch.exe"], core: "mednafen_ngp_libretro.dll",
    homepage: "https://docs.libretro.com/library/beetle_neopop/",
    source: { pinned: { version: "nightly", url: "https://buildbot.libretro.com/nightly/windows/x86_64/latest/mednafen_ngp_libretro.dll.zip" } },
    extensions: [".ngp", ".ngc", ".zip"],
    note: "Core oficial do RetroArch.",
  },
  {
    id: "pokemini", name: "PokeMini", consoles: ["POKEMONMINI"],
    exe: ["retroarch.exe"], core: "pokemini_libretro.dll",
    homepage: "https://docs.libretro.com/library/pokemini/",
    source: { pinned: { version: "nightly", url: "https://buildbot.libretro.com/nightly/windows/x86_64/latest/pokemini_libretro.dll.zip" } },
    extensions: [".min", ".zip"],
    note: "Core oficial do RetroArch. BIOS é sua.",
  },
  {
    id: "opera", name: "Opera", consoles: ["3DO"],
    exe: ["retroarch.exe"], core: "opera_libretro.dll",
    homepage: "https://docs.libretro.com/library/opera/",
    source: { pinned: { version: "nightly", url: "https://buildbot.libretro.com/nightly/windows/x86_64/latest/opera_libretro.dll.zip" } },
    extensions: [".cue", ".iso", ".chd", ".m3u"],
    note: "Core oficial do RetroArch. BIOS do 3DO é sua.",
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
  "nintendo switch": "SWITCH", switch: "SWITCH",
  "nintendo switch 2": "SWITCH2", "switch 2": "SWITCH2", switch2: "SWITCH2",
  "pc engine": "PCENGINE", turbografx: "PCENGINE", "turbografx-16": "PCENGINE",
  "sega cd": "SEGACD", "mega cd": "SEGACD", "sg-1000": "SG1000",
  amiga: "AMIGA", "commodore amiga": "AMIGA",
  "neo geo pocket": "NGP", "neo geo pocket color": "NGPC", ngp: "NGP", ngpc: "NGPC",
  "pokemon mini": "POKEMONMINI", "pokémon mini": "POKEMONMINI",
  "3do": "3DO", "panasonic 3do": "3DO",
};

function normalizeConsole(value) {
  const key = String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
  return CONSOLE_ALIASES[key] || key.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

const PREFERRED = {
  SWITCH: "eden", SWITCH2: "eglantine", NES: "mesen", N64: "rmg",
  GB: "sameboy", GBC: "sameboy", SATURN: "mednafen", PCENGINE: "mednafen",
  MEGADRIVE: "genesis-plus-gx", MASTERSYSTEM: "genesis-plus-gx",
  GAMEGEAR: "genesis-plus-gx", SEGACD: "genesis-plus-gx", SG1000: "genesis-plus-gx",
  ARCADE: "mame", ATARI2600: "stella", AMIGA: "fs-uae",
  NGP: "beetle-neopop", NGPC: "beetle-neopop", POKEMONMINI: "pokemini", "3DO": "opera",
};

function emulatorForConsole(consoleName) {
  const code = normalizeConsole(consoleName);
  return REGISTRY.find((item) => item.id === PREFERRED[code]) ||
    REGISTRY.find((item) => item.consoles.includes(code)) || null;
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
  corePath(entry) { return path.join(this.root, entry.id, entry.core || ""); }

  async detect(entry) {
    if (entry.core) {
      const retro = await this.detect(this.entry("retroarch"));
      const core = this.corePath(entry);
      if (retro.installed && fs.existsSync(core)) {
        const state = await this.state();
        return { installed: true, source: "vyron", exePath: retro.exePath, corePath: core, version: state[entry.id]?.version || "" };
      }
      return { installed: false, source: "", exePath: "", corePath: "", version: "" };
    }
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
        unavailable: entry.unavailable || "", core: entry.core || "",
        installing: this.installing.has(entry.id), ...found,
      });
    }
    return out;
  }

  /** URL oficial da versão estável mais nova (ou a fixada no registry). */
  async resolveDownload(entry) {
    if (entry.unavailable) throw new Error(entry.unavailable);
    const { source } = entry;
    if (source.pinned) return { version: source.pinned.version, url: source.pinned.url, fileName: path.basename(new URL(source.pinned.url).pathname) };
    const forgejoHost = source.forgejoHost || "https://git.eden-emu.dev";
    const response = await this.fetch(
      source.forgejo
        ? `${forgejoHost}/api/v1/repos/${source.forgejo}/releases?limit=30`
        : `https://api.github.com/repos/${source.github}/releases?per_page=30`,
      { headers: { Accept: "application/vnd.github+json", "User-Agent": "Vyron-Launcher" } },
    );
    if (!response.ok) throw new Error(`Fonte oficial do ${entry.name} respondeu ${response.status}.`);
    const releases = await response.json();
    for (const release of Array.isArray(releases) ? releases : []) {
      if (release.draft || (release.prerelease && !source.prerelease)) continue;
      if (source.tag && !source.tag.test(release.tag_name || "")) continue;
      const asset = (release.assets || []).find((item) =>
        source.asset.test(item.name) && !(source.exclude && source.exclude.test(item.name)));
      if (asset) {
        // Forgejo: asset tem que vir do próprio host oficial do projeto.
        if (source.forgejo && new URL(asset.browser_download_url).origin !== new URL(forgejoHost).origin) continue;
        return { version: release.tag_name, url: asset.browser_download_url, fileName: asset.name };
      }
    }
    throw new Error(`Não achei build Windows estável do ${entry.name} na fonte oficial.`);
  }

  async install(id) {
    const entry = this.entry(id);
    if (this.installing.has(entry.id)) return this.installing.get(entry.id);
    const work = (async () => {
      if (entry.unavailable) throw new Error(entry.unavailable);
      if (entry.core) {
        const retro = await this.detect(this.entry("retroarch"));
        if (!retro.installed) await this.install("retroarch");
      }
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
      if (/\.(7z|rar|tar|xz|gz|exe)$/i.test(fileName) && fs.existsSync(archive)) {
        await this.extract(archive, destination);
      } else {
        // ZIP já veio extraído pelo download manager.
        await fsp.cp(job.installPath, destination, { recursive: true });
      }
      const exePath = entry.core
        ? (await this.detect(this.entry("retroarch"))).exePath
        : await findExe(destination, entry.exe);
      if (entry.core && !fs.existsSync(this.corePath(entry))) {
        throw new Error(`Baixei o ${entry.name}, mas não achei o core dele.`);
      }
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
    if (!found.installed) throw new Error(entry.unavailable || `${entry.name} ainda não está instalado.`);
    return this.launchExe(entry, found.exePath, entry.core ? ["-f", "-L", found.corePath] : []);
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
    if (!found.installed) throw new Error(entry.unavailable || `${entry.name} ainda não está instalado. Instale em Emuladores.`);
    let target = input.gamePath || input.path || "";
    if (!target && input.id) {
      const games = await this.installedGames();
      target = games.find((game) => game.id === input.id)?.path || "";
    }
    if (!target) throw new Error("Jogo ainda não está instalado neste PC.");
    const gameFile = await findGameFile(target, entry.extensions);
    const args = entry.core ? ["-f", "-L", found.corePath, gameFile] : entry.args(gameFile);
    return { ...this.launchExe(entry, found.exePath, args), gameFile };
  }
}

module.exports = { EmulatorManager, REGISTRY, emulatorForConsole, normalizeConsole, findGameFile, extractArchive };
