const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { EmulatorManager, REGISTRY, emulatorForConsole } = require("./emulator-manager.cjs");

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "vyron-emu-"));

test("registry só fonte oficial, sem Ryujinx", () => {
  assert.ok(!REGISTRY.some((e) => e.id === "ryujinx"));
  for (const entry of REGISTRY) {
    const url = entry.source.pinned?.url || `https://github.com/${entry.source.github}`;
    assert.match(url, /^https:\/\/(github\.com|dl\.dolphin-emu\.org|buildbot\.libretro\.com)\//, entry.id);
  }
  assert.equal(emulatorForConsole("PlayStation 2").id, "pcsx2");
  assert.equal(emulatorForConsole("Wii").id, "dolphin");
  assert.equal(emulatorForConsole("Nintendo Switch"), null);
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

  await assert.rejects(() => manager.launchGame({ id: "x", console: "Nintendo Switch" }), /emulador conectado/);
  await manager.uninstall("duckstation");
  assert.equal((await manager.list()).find((e) => e.id === "duckstation").installed, false);
});
