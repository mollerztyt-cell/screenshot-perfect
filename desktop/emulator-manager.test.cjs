const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { EmulatorManager, REGISTRY, emulatorForConsole } = require("./emulator-manager.cjs");

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "vyron-emu-"));

test("registry completo da tela: 30, só fonte oficial", () => {
  assert.equal(REGISTRY.length, 30);
  assert.equal(new Set(REGISTRY.map((e) => e.id)).size, 30);
  for (const entry of REGISTRY) {
    if (entry.unavailable) continue;
    const url = entry.source.pinned?.url ||
      (entry.source.forgejo ? `${entry.source.forgejoHost || "https://git.eden-emu.dev"}/` : `https://github.com/${entry.source.github}`);
    assert.match(url, /^https:\/\/(github\.com|dl\.dolphin-emu\.org|buildbot\.libretro\.com|git\.eden-emu\.dev|git\.ryujinx\.app|mednafen\.github\.io)\//, entry.id);
  }
  assert.equal(emulatorForConsole("PlayStation 2").id, "pcsx2");
  assert.equal(emulatorForConsole("Wii").id, "dolphin");
  assert.equal(emulatorForConsole("Nintendo Switch").id, "eden");
  assert.equal(emulatorForConsole("Switch 2").id, "eglantine");
  assert.equal(emulatorForConsole("NES").id, "mesen");
  assert.equal(emulatorForConsole("Nintendo 64").id, "rmg");
  assert.equal(emulatorForConsole("Sega Saturn").id, "mednafen");
  assert.equal(emulatorForConsole("Mega Drive").id, "genesis-plus-gx");
  assert.equal(emulatorForConsole("Arcade").id, "mame");
  assert.equal(emulatorForConsole("Amiga").id, "fs-uae");
  assert.equal(emulatorForConsole("Neo Geo Pocket Color").id, "beetle-neopop");
  assert.equal(emulatorForConsole("Pokémon mini").id, "pokemini");
  assert.equal(emulatorForConsole("3DO").id, "opera");
});

test("Ryujinx resolve Ryubing estável no Forgejo oficial; Sudachi sem fonte confiável", async () => {
  const calls = [];
  const manager = new EmulatorManager({
    userData: tmp(),
    fetchImpl: async (url) => {
      calls.push(String(url));
      return { ok: true, json: async () => [
        { tag_name: "canary-1.4.18", draft: false, prerelease: false, assets: [
          { name: "ryujinx-canary-1.4.18-win_x64.zip", browser_download_url: "https://git.ryujinx.app/projects/Ryubing/releases/download/canary-1.4.18/ryujinx-canary-1.4.18-win_x64.zip" }] },
        { tag_name: "1.4.0", draft: false, prerelease: false, assets: [
          { name: "ryujinx-1.4.0-win_arm64.zip", browser_download_url: "https://git.ryujinx.app/projects/Ryubing/releases/download/1.4.0/ryujinx-1.4.0-win_arm64.zip" },
          { name: "ryujinx-1.4.0-win_x64.zip", browser_download_url: "https://git.ryujinx.app/projects/Ryubing/releases/download/1.4.0/ryujinx-1.4.0-win_x64.zip" }] },
      ] };
    },
  });
  const resolved = await manager.resolveDownload(manager.entry("ryujinx"));
  assert.equal(calls[0], "https://git.ryujinx.app/api/v1/repos/projects/Ryubing/releases?limit=30");
  assert.equal(resolved.version, "1.4.0");
  assert.equal(resolved.fileName, "ryujinx-1.4.0-win_x64.zip");
  await assert.rejects(() => manager.install("sudachi"), /sem download oficial confiável|não restou download oficial confiável/);
  const list = await manager.list();
  assert.equal(list.length, 30);
  assert.equal(list.find((e) => e.id === "ryujinx").unavailable, "");
  assert.match(list.find((e) => e.id === "sudachi").unavailable, /Eden/);
});

test("instala da fonte oficial via download manager, detecta e abre jogo", async () => {
  const userData = tmp();
  // ZIP mínimo com o executável dentro (store).
  const name = Buffer.from("duckstation-qt.exe");
  const data = Buffer.from("MZ-fake");
  const crcTable = [];
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c; }
  let crc = 0xffffffff;
  for (const b of data) crc = crcTable[(crc ^ b) & 0xff] ^ (crc >>> 8);
  crc = (crc ^ 0xffffffff) >>> 0;
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4);
  local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6);
  central.writeUInt32LE(crc, 16); central.writeUInt32LE(data.length, 20); central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(name.length, 28);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10);
  end.writeUInt32LE(46 + name.length, 12); end.writeUInt32LE(30 + name.length + data.length, 16);
  const zip = Buffer.concat([local, name, data, central, name, end]);

  const fetchImpl = async (url, options = {}) => {
    if (String(url).includes("api.github.com")) {
      return { ok: true, json: async () => [{
        tag_name: "latest", draft: false, prerelease: false,
        assets: [{ name: "duckstation-windows-x64-release.zip", browser_download_url: "https://github.com/stenzek/duckstation/releases/download/latest/duckstation-windows-x64-release.zip" }],
      }] };
    }
    const match = /bytes=(\d+)-(\d+)/.exec(options.headers?.Range || "");
    if (match) {
      const start = Number(match[1]); const stop = Math.min(Number(match[2]), zip.length - 1);
      return new Response(zip.subarray(start, stop + 1), {
        status: 206,
        headers: { "content-range": `bytes ${start}-${stop}/${zip.length}`, "content-length": String(stop - start + 1) },
      });
    }
    return new Response(zip, { status: 200, headers: { "content-length": String(zip.length) } });
  };

  const spawned = [];
  const gameDir = path.join(userData, "games", "jogo-ps1");
  fs.mkdirSync(gameDir, { recursive: true });
  fs.writeFileSync(path.join(gameDir, "jogo.cue"), "FILE jogo.bin BINARY");
  fs.writeFileSync(path.join(gameDir, "jogo.bin"), Buffer.alloc(1000));

  const manager = new EmulatorManager({
    userData, fetchImpl,
    spawnImpl: (exe, args) => { spawned.push({ exe, args }); return { pid: 42, unref() {} }; },
    installedGames: async () => [{ id: "jogo-ps1", path: gameDir }],
  });

  assert.equal((await manager.list()).find((e) => e.id === "duckstation").installed, false);
  const installed = await manager.install("duckstation");
  assert.equal(installed.installed, true);
  assert.ok(fs.existsSync(installed.exePath));
  assert.equal((await manager.list()).find((e) => e.id === "duckstation").source, "vyron");

  const launched = await manager.launchGame({ id: "jogo-ps1", console: "PlayStation" });
  assert.equal(launched.pid, 42);
  assert.ok(spawned[0].args.at(-1).endsWith("jogo.cue"), "abre pelo .cue, não pelo .bin");

  await assert.rejects(() => manager.launchGame({ id: "x", console: "Nintendo Switch" }), /Eden ainda não está instalado/);
  await manager.uninstall("duckstation");
  assert.equal((await manager.list()).find((e) => e.id === "duckstation").installed, false);
});

test("core libretro instala com RetroArch e abre jogo com -L", async () => {
  const userData = tmp();
  const retroDir = path.join(userData, "emulators", "retroarch");
  fs.mkdirSync(retroDir, { recursive: true });
  fs.writeFileSync(path.join(retroDir, "retroarch.exe"), "MZ");
  const spawned = [];
  const manager = new EmulatorManager({
    userData,
    spawnImpl: (exe, args) => { spawned.push({ exe, args }); return { pid: 7, unref() {} }; },
  });
  manager.downloads.start = async (job) => {
    const dir = path.join(userData, "core-job");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "genesis_plus_gx_libretro.dll"), "DLL");
    manager._job = { id: job.id, completed: true, installPath: dir };
  };
  manager.downloads.list = async () => [manager._job];
  const installed = await manager.install("genesis-plus-gx");
  assert.equal(installed.installed, true);
  assert.ok(fs.existsSync(path.join(userData, "emulators", "genesis-plus-gx", "genesis_plus_gx_libretro.dll")));
  const game = path.join(userData, "sonic.md");
  fs.writeFileSync(game, "rom");
  await manager.launchGame({ console: "Mega Drive", gamePath: game });
  assert.ok(spawned[0].exe.endsWith("retroarch.exe"));
  assert.deepEqual(spawned[0].args.slice(0, 2), ["-f", "-L"]);
  assert.ok(spawned[0].args[2].endsWith("genesis_plus_gx_libretro.dll"));
  assert.equal(spawned[0].args.at(-1), game);
});
