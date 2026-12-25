const test = require("node:test");
const assert = require("node:assert");
const http = require("node:http");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const zlib = require("node:zlib");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { DownloadManager } = require("./download-manager.cjs");

function servePayload(payload, ranges = []) {
  const server = http.createServer((req, res) => {
    const match = /bytes=(\d+)-(\d+)/.exec(req.headers.range || "");
    if (!match) { res.writeHead(200, { "content-length": payload.length }); res.end(payload); return; }
    ranges.push(req.headers.range);
    const start = Number(match[1]);
    const end = Math.min(Number(match[2]), payload.length - 1);
    res.writeHead(206, {
      "content-range": `bytes ${start}-${end}/${payload.length}`,
      "content-length": end - start + 1,
    });
    res.end(payload.subarray(start, end + 1));
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

async function waitStatus(manager, status) {
  for (let i = 0; i < 200; i++) {
    const [job] = await manager.list();
    if (job && job.status === status) return job;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(`download não chegou em ${status}: ${JSON.stringify(await manager.list())}`);
}

// ZIP mínimo (store) pra não depender de ferramenta externa no teste.
function storedZip(name, content) {
  const nameBuf = Buffer.from(name);
  const data = Buffer.from(content);
  const crcTable = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c;
  }
  let crc = 0xffffffff;
  for (const byte of data) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  crc = (crc ^ 0xffffffff) >>> 0;
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4);
  local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18);
  local.writeUInt32LE(data.length, 22); local.writeUInt16LE(nameBuf.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6);
  central.writeUInt32LE(crc, 16); central.writeUInt32LE(data.length, 20);
  central.writeUInt32LE(data.length, 24); central.writeUInt16LE(nameBuf.length, 28);
  const centralAt = 30 + nameBuf.length + data.length;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10);
  end.writeUInt32LE(46 + nameBuf.length, 12); end.writeUInt32LE(centralAt, 16);
  return Buffer.concat([local, nameBuf, data, central, nameBuf, end]);
}

test("baixa em Range, extrai ZIP e indexa instalado", async () => {
  const payload = storedZip("pasta/arquivo.txt", "x".repeat(20000));
  const ranges = [];
  const server = http.createServer((req, res) => {
    const match = /bytes=(\d+)-(\d+)/.exec(req.headers.range || "");
    if (!match) { res.writeHead(200); res.end(payload); return; }
    ranges.push(req.headers.range);
    const start = Number(match[1]);
    const end = Math.min(Number(match[2]), payload.length - 1);
    res.writeHead(206, {
      "content-range": `bytes ${start}-${end}/${payload.length}`,
      "content-length": end - start + 1,
    });
    res.end(payload.subarray(start, end + 1));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const userData = fs.mkdtempSync(path.join(os.tmpdir(), "vyron-download-"));
    const manager = new DownloadManager({ userData, segmentBytes: 4096, parallel: 3 });
    await manager.start({
      id: "jogo", title: "Jogo", console: "PS2",
      downloadUrl: `http://127.0.0.1:${server.address().port}/jogo.zip`,
    });
    for (let i = 0; i < 100 && !(await manager.list())[0]?.completed; i++) {
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    assert.equal((await manager.list())[0].completed, true);
    assert.ok(ranges.length > 2, "usou vários segmentos Range");
    const [installed] = await manager.installed();
    assert.equal(fs.readFileSync(path.join(installed.path, "pasta", "arquivo.txt"), "utf8").length, 20000);
    await assert.rejects(() => manager.start({ id: "sem", title: "Sem" }), /link de download/);
    assert.ok(zlib.crc32); // ambiente Node moderno
  } finally {
    server.close();
  }
});

test("extrai .7z/.rar/.iso pelo tar e confere SHA256 certo", async () => {
  // Pacote em formato tar com nome .7z: o tar detecta pelo conteúdo,
  // igual ao tar.exe do Windows com 7z/RAR/ISO de verdade.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vyron-tar-"));
  fs.mkdirSync(path.join(dir, "jogo"));
  fs.writeFileSync(path.join(dir, "jogo", "disco.txt"), "conteudo do jogo");
  const archive = path.join(dir, "jogo.7z");
  execFileSync("tar", ["-cf", archive, "-C", dir, "jogo"]);
  const payload = fs.readFileSync(archive);
  const sha256 = crypto.createHash("sha256").update(payload).digest("hex");
  const server = await servePayload(payload);
  try {
    const userData = fs.mkdtempSync(path.join(os.tmpdir(), "vyron-download-"));
    const manager = new DownloadManager({ userData, segmentBytes: 4096, parallel: 2 });
    await manager.start({
      id: "jogo7z", title: "Jogo 7z", console: "PS2", sha256: `sha256:${sha256}`,
      downloadUrl: `http://127.0.0.1:${server.address().port}/jogo.7z`,
    });
    const job = await waitStatus(manager, "completed");
    assert.equal(fs.readFileSync(path.join(job.installPath, "jogo", "disco.txt"), "utf8"), "conteudo do jogo");
  } finally {
    server.close();
  }
});

test("SHA256 errado barra a instalação e apaga o pacote", async () => {
  const payload = storedZip("arquivo.txt", "x".repeat(5000));
  const server = await servePayload(payload);
  try {
    const userData = fs.mkdtempSync(path.join(os.tmpdir(), "vyron-download-"));
    const manager = new DownloadManager({ userData, segmentBytes: 4096 });
    await manager.start({
      id: "corrompido", title: "Corrompido", sha256: "0".repeat(64),
      downloadUrl: `http://127.0.0.1:${server.address().port}/jogo.zip`,
    });
    const job = await waitStatus(manager, "error");
    assert.match(job.error, /SHA256 não confere/);
    assert.equal((await manager.installed()).length, 0);
    assert.equal(fs.existsSync(path.join(userData, "vyron-downloads", "partials", "corrompido.part")), false);
    await assert.rejects(
      () => manager.start({ id: "x", title: "X", sha256: "abc", downloadUrl: "https://example.com/j.zip" }),
      /SHA256 cadastrado.*inválido/,
    );
  } finally {
    server.close();
  }
});

test("sem espaço em disco não baixa (só o probe)", async () => {
  const payload = storedZip("arquivo.txt", "x".repeat(20000));
  const ranges = [];
  const server = await servePayload(payload, ranges);
  try {
    const userData = fs.mkdtempSync(path.join(os.tmpdir(), "vyron-download-"));
    const manager = new DownloadManager({
      userData, segmentBytes: 4096,
      statfsImpl: async () => ({ bavail: 1, bsize: 1024 }),
    });
    await manager.start({
      id: "semespaco", title: "Sem Espaço",
      downloadUrl: `http://127.0.0.1:${server.address().port}/jogo.zip`,
    });
    const job = await waitStatus(manager, "error");
    assert.match(job.error, /Espaço insuficiente no disco/);
    assert.match(job.error, /Libere espaço/);
    assert.equal(ranges.length, 1, "só o probe Range 0-0, nenhum segmento");
  } finally {
    server.close();
  }
});

test("sem tar.exe, .rar falha com erro claro e guarda o pacote", async () => {
  const payload = Buffer.from("rar-falso".repeat(1000));
  const server = await servePayload(payload);
  try {
    const userData = fs.mkdtempSync(path.join(os.tmpdir(), "vyron-download-"));
    const manager = new DownloadManager({ userData, segmentBytes: 4096, tarCommand: null });
    await manager.start({
      id: "semtar", title: "Sem Tar",
      downloadUrl: `http://127.0.0.1:${server.address().port}/jogo.rar`,
    });
    const job = await waitStatus(manager, "error");
    assert.match(job.error, /\.rar.*não tem o tar\.exe/);
    assert.equal(fs.existsSync(path.join(userData, "vyron-downloads", "partials", "semtar.part")), true);
  } finally {
    server.close();
  }
});
