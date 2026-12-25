// Download nativo do Vyron (main process): HTTP Range em segmentos
// paralelos, pausa/retomada/cancelamento, conferência de espaço em disco
// e de SHA256 (quando cadastrado), extração ZIP/7z/RAR/ISO e índice de
// instalados em userData. A URL vem do catálogo/admin do próprio Vyron;
// nenhum hoster de terceiro é resolvido aqui.
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const zlib = require("node:zlib");
const { execFile } = require("node:child_process");
const { Readable, Transform } = require("node:stream");
const { pipeline } = require("node:stream/promises");

const SEGMENT_BYTES = 8 * 1024 * 1024;
const PARALLEL = 4;

const cleanId = (value) => {
  const raw = String(value || "").trim();
  const safe = raw.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100);
  if (safe && safe !== "." && safe !== "..") return safe;
  return crypto.createHash("sha256").update(raw || "jogo").digest("hex").slice(0, 24);
};

const cleanFileName = (value, fallback = "jogo.bin") => {
  const base = path.basename(String(value || "").replace(/\\/g, "/"));
  const safe = base.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").replace(/^\.+/, "").trim();
  return safe || fallback;
};

function formatBytes(bytes) {
  const value = Number(bytes) || 0;
  if (value >= 1024 ** 3) return `${(value / 1024 ** 3).toFixed(1).replace(".", ",")} GB`;
  if (value >= 1024 ** 2) return `${Math.ceil(value / 1024 ** 2)} MB`;
  if (value >= 1024) return `${Math.ceil(value / 1024)} KB`;
  return `${value} B`;
}

// SHA256 opcional do arquivo baixado (o pacote, antes de extrair).
// Aceita "sha256:<hex>" ou só o hex; qualquer outra coisa é erro de
// cadastro e aparece claro em vez de baixar à toa.
function cleanSha256(value) {
  const raw = String(value || "").trim().toLowerCase().replace(/^sha256:/, "");
  if (!raw) return "";
  if (!/^[0-9a-f]{64}$/.test(raw)) {
    throw new Error("O SHA256 cadastrado pra este jogo está inválido. Confira no painel admin.");
  }
  return raw;
}

async function sha256File(file) {
  const hash = crypto.createHash("sha256");
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
}

// Formatos que o tar.exe do Windows (bsdtar/libarchive) abre além do ZIP
// próprio: 7z, RAR e ISO são os de jogo de console; tar.* entra de quebra.
const TAR_ARCHIVE = /\.(7z|rar|iso|tar|tgz|tar\.gz|tar\.xz|tar\.bz2)$/i;

function archiveKind(fileName) {
  if (/\.zip$/i.test(fileName)) return "zip";
  const match = TAR_ARCHIVE.exec(fileName);
  return match ? match[1].toLowerCase() : "";
}

function resolveTarCommand(option) {
  if (option !== undefined) return option || null; // teste pode forçar/fora
  if (process.platform === "win32") {
    const systemRoot = process.env.SystemRoot || process.env.WINDIR || "C:\\Windows";
    const candidate = path.join(systemRoot, "System32", "tar.exe");
    return fs.existsSync(candidate) ? candidate : null;
  }
  return "tar";
}

function runTar(tarCommand, args) {
  return new Promise((resolve, reject) => {
    execFile(tarCommand, args, { windowsHide: true, maxBuffer: 64 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) {
        error.stderr = String(stderr || "").trim();
        reject(error);
      } else resolve(String(stdout || ""));
    });
  });
}

async function extractWithTar(tarCommand, archiveFile, destination, kind) {
  if (!tarCommand) {
    throw new Error(
      `Este jogo veio em .${kind} e este Windows não tem o tar.exe pra abrir. ` +
        "Atualize o Windows ou baixe a versão em ZIP.",
    );
  }
  // Lista antes de extrair: nada de caminho absoluto, ".." ou link
  // apontando pra fora da pasta do jogo.
  let listing;
  let verbose;
  try {
    listing = await runTar(tarCommand, ["-tf", archiveFile]);
    verbose = await runTar(tarCommand, ["-tvf", archiveFile]);
  } catch (error) {
    const detail = error.stderr ? ` (${error.stderr.split("\n")[0].slice(0, 200)})` : "";
    throw new Error(`Não consegui abrir o arquivo .${kind} deste jogo${detail}. Ele pode estar corrompido.`);
  }
  // Link (simbólico ou duro) dentro do pacote pode apontar pra fora da
  // pasta do jogo: recusa o pacote inteiro.
  for (const line of verbose.split(/\r?\n/)) {
    if (/^[lh]/.test(line)) throw new Error(`Arquivo .${kind} com link interno não é aceito.`);
  }
  for (const entry of listing.split(/\r?\n/)) {
    const name = entry.trim().replace(/\\/g, "/");
    if (!name) continue;
    if (name.startsWith("/") || /^[a-zA-Z]:/.test(name) || name.split("/").includes("..")) {
      throw new Error(`Arquivo .${kind} com caminho inseguro: ${name}`);
    }
  }
  try {
    await runTar(tarCommand, ["-xf", archiveFile, "-C", destination]);
  } catch (error) {
    const detail = error.stderr ? ` (${error.stderr.split("\n")[0].slice(0, 200)})` : "";
    throw new Error(`Não consegui extrair o arquivo .${kind} deste jogo${detail}.`);
  }
}

function checkedUrl(value) {
  let url;
  try {
    url = new URL(String(value || "").trim());
  } catch {
    throw new Error("Este jogo ainda não tem link de download cadastrado.");
  }
  const local = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) {
    throw new Error("O link de download precisa ser HTTPS.");
  }
  if (url.username || url.password) throw new Error("O link de download não pode ter senha embutida.");
  return url;
}

async function readJson(file, fallback) {
  try {
    return JSON.parse(await fsp.readFile(file, "utf8"));
  } catch {
    return fallback;
  }
}

async function writeJsonAtomic(file, value) {
  await fsp.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  await fsp.writeFile(tmp, JSON.stringify(value, null, 2));
  await fsp.rename(tmp, file);
}

/* ---------------- ZIP (store/deflate, zip64, sem dependência) ---------------- */

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buffer, crc = 0xffffffff) {
  let c = crc;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return c;
}

function zip64Extra(extra, sizes) {
  let offset = 0;
  const out = { ...sizes };
  while (offset + 4 <= extra.length) {
    const id = extra.readUInt16LE(offset);
    const length = extra.readUInt16LE(offset + 2);
    const body = extra.subarray(offset + 4, offset + 4 + length);
    if (id === 0x0001) {
      let p = 0;
      const take = () => {
        const value = Number(body.readBigUInt64LE(p));
        p += 8;
        return value;
      };
      if (out.uncompressedSize === 0xffffffff) out.uncompressedSize = take();
      if (out.compressedSize === 0xffffffff) out.compressedSize = take();
      if (out.localOffset === 0xffffffff) out.localOffset = take();
    }
    offset += 4 + length;
  }
  return out;
}

async function extractZip(zipFile, destination) {
  const handle = await fsp.open(zipFile, "r");
  try {
    const { size } = await handle.stat();
    const tailLength = Math.min(size, 22 + 65535);
    const tail = Buffer.alloc(tailLength);
    await handle.read(tail, 0, tailLength, size - tailLength);
    let eocd = -1;
    for (let i = tailLength - 22; i >= 0; i--) {
      if (tail.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error("Arquivo ZIP inválido.");
    let entries = tail.readUInt16LE(eocd + 10);
    let centralSize = tail.readUInt32LE(eocd + 12);
    let centralOffset = tail.readUInt32LE(eocd + 16);

    // Zip64: localizador fica logo antes do EOCD comum.
    if (entries === 0xffff || centralSize === 0xffffffff || centralOffset === 0xffffffff) {
      const locatorAt = size - tailLength + eocd - 20;
      const locator = Buffer.alloc(20);
      await handle.read(locator, 0, 20, locatorAt);
      if (locator.readUInt32LE(0) !== 0x07064b50) throw new Error("ZIP64 inválido.");
      const recordAt = Number(locator.readBigUInt64LE(8));
      const record = Buffer.alloc(56);
      await handle.read(record, 0, 56, recordAt);
      if (record.readUInt32LE(0) !== 0x06064b50) throw new Error("ZIP64 inválido.");
      entries = Number(record.readBigUInt64LE(32));
      centralSize = Number(record.readBigUInt64LE(40));
      centralOffset = Number(record.readBigUInt64LE(48));
    }

    const central = Buffer.alloc(centralSize);
    await handle.read(central, 0, centralSize, centralOffset);
    await fsp.mkdir(destination, { recursive: true });
    const root = path.resolve(destination);
    let p = 0;
    for (let index = 0; index < entries; index++) {
      if (central.readUInt32LE(p) !== 0x02014b50) throw new Error("Índice do ZIP inválido.");
      const method = central.readUInt16LE(p + 10);
      const expectedCrc = central.readUInt32LE(p + 16);
      const nameLength = central.readUInt16LE(p + 28);
      const extraLength = central.readUInt16LE(p + 30);
      const commentLength = central.readUInt16LE(p + 32);
      const name = central.subarray(p + 46, p + 46 + nameLength).toString("utf8");
      const extra = central.subarray(p + 46 + nameLength, p + 46 + nameLength + extraLength);
      const sizes = zip64Extra(extra, {
        compressedSize: central.readUInt32LE(p + 20),
        uncompressedSize: central.readUInt32LE(p + 24),
        localOffset: central.readUInt32LE(p + 42),
      });
      p += 46 + nameLength + extraLength + commentLength;

      const normalized = name.replace(/\\/g, "/");
      if (!normalized || normalized.endsWith("/")) {
        if (normalized) {
          const dir = path.resolve(root, normalized);
          if (!dir.startsWith(root + path.sep)) throw new Error("ZIP com caminho inseguro.");
          await fsp.mkdir(dir, { recursive: true });
        }
        continue;
      }
      const target = path.resolve(root, normalized);
      if (!target.startsWith(root + path.sep)) throw new Error("ZIP com caminho inseguro.");
      await fsp.mkdir(path.dirname(target), { recursive: true });

      const local = Buffer.alloc(30);
      await handle.read(local, 0, 30, sizes.localOffset);
      if (local.readUInt32LE(0) !== 0x04034b50) throw new Error("Entrada do ZIP inválida.");
      const dataAt = sizes.localOffset + 30 + local.readUInt16LE(26) + local.readUInt16LE(28);
      const source = fs.createReadStream(zipFile, {
        start: dataAt,
        end: dataAt + sizes.compressedSize - 1,
      });
      let crc = 0xffffffff;
      let written = 0;
      const meter = new Transform({
        transform(chunk, _encoding, callback) {
          crc = crc32(chunk, crc);
          written += chunk.length;
          callback(null, chunk);
        },
      });
      const decoder = method === 0 ? meter : method === 8 ? zlib.createInflateRaw() : null;
      if (!decoder) throw new Error(`ZIP com compressão não suportada (${method}).`);
      if (method === 8) await pipeline(source, decoder, meter, fs.createWriteStream(target));
      else await pipeline(source, meter, fs.createWriteStream(target));
      if (written !== sizes.uncompressedSize || ((crc ^ 0xffffffff) >>> 0) !== expectedCrc) {
        throw new Error(`Arquivo corrompido no ZIP: ${name}`);
      }
    }
  } finally {
    await handle.close();
  }
}

/* ---------------- Download manager ---------------- */

class DownloadManager {
  constructor({
    userData, onProgress = () => {}, fetchImpl = fetch, segmentBytes = SEGMENT_BYTES, parallel = PARALLEL,
    tarCommand, statfsImpl,
  }) {
    this.root = path.join(userData, "vyron-downloads");
    this.partials = path.join(this.root, "partials");
    this.gamesDir = path.join(userData, "games");
    this.jobsFile = path.join(this.root, "jobs.json");
    this.installedFile = path.join(this.root, "installed.json");
    this.onProgress = onProgress;
    this.fetch = fetchImpl;
    this.segmentBytes = segmentBytes;
    this.parallel = Math.max(1, Math.min(8, parallel));
    this.tarCommand = resolveTarCommand(tarCommand);
    this.statfs = statfsImpl || (fsp.statfs ? (dir) => fsp.statfs(dir) : null);
    this.jobs = new Map();
    this.ready = this.load();
  }

  async load() {
    await fsp.mkdir(this.partials, { recursive: true });
    await fsp.mkdir(this.gamesDir, { recursive: true });
    const saved = await readJson(this.jobsFile, []);
    for (const job of Array.isArray(saved) ? saved : []) {
      if (!job || !job.id || !job.url) continue;
      this.jobs.set(job.id, {
        ...job,
        status: job.status === "completed" ? "completed" : "paused",
        controllers: new Set(),
        segmentProgress: new Map(),
        speedBps: 0,
        lastEmit: 0,
        lastSampleAt: 0,
        lastSampleBytes: job.downloadedBytes || 0,
      });
    }
  }

  snapshot(job) {
    const downloadedBytes = job.totalBytes
      ? Math.min(job.totalBytes, (job.completedSegments || []).reduce((sum, i) => sum + this.segmentLength(job, i), 0) +
          [...job.segmentProgress.values()].reduce((sum, n) => sum + n, 0))
      : job.downloadedBytes || 0;
    return {
      id: job.id,
      title: job.title,
      console: job.console,
      cover: job.cover,
      status: job.status,
      active: ["downloading", "extracting"].includes(job.status),
      paused: job.status === "paused",
      completed: job.status === "completed",
      downloadedBytes,
      totalBytes: job.totalBytes || 0,
      percent: job.totalBytes ? Math.min(100, (downloadedBytes / job.totalBytes) * 100) : 0,
      speedBps: job.status === "downloading" ? job.speedBps || 0 : 0,
      error: job.error || "",
      installPath: job.installPath || "",
      sha256: job.sha256 || "",
    };
  }

  segmentLength(job, index) {
    const start = index * this.segmentBytes;
    return Math.max(0, Math.min(this.segmentBytes, job.totalBytes - start));
  }

  emit(job, force = false) {
    const now = Date.now();
    const snap = this.snapshot(job);
    if (job.status === "downloading" && job.lastSampleAt && now > job.lastSampleAt) {
      const instant = ((snap.downloadedBytes - job.lastSampleBytes) * 1000) / (now - job.lastSampleAt);
      if (instant >= 0) job.speedBps = job.speedBps ? job.speedBps * 0.7 + instant * 0.3 : instant;
    }
    if (now - job.lastSampleAt >= 500) {
      job.lastSampleAt = now;
      job.lastSampleBytes = snap.downloadedBytes;
    }
    if (!force && now - job.lastEmit < 100) return snap;
    job.lastEmit = now;
    this.onProgress({ ...snap, speedBps: job.status === "downloading" ? job.speedBps || 0 : 0 });
    return snap;
  }

  async persist() {
    // Segmentos terminam juntos: grava um de cada vez.
    this.persistQueue = (this.persistQueue || Promise.resolve()).then(() => this.persistNow());
    return this.persistQueue;
  }

  async persistNow() {
    const jobs = [...this.jobs.values()].map((job) => ({
      id: job.id, title: job.title, console: job.console, cover: job.cover,
      url: job.url, fileName: job.fileName, totalBytes: job.totalBytes || 0,
      downloadedBytes: this.snapshot(job).downloadedBytes,
      completedSegments: job.completedSegments || [], supportsRange: Boolean(job.supportsRange), status: job.status,
      error: job.error || "", installPath: job.installPath || "",
      sha256: job.sha256 || "", expectedBytes: job.expectedBytes || 0,
      updatedAt: new Date().toISOString(),
    }));
    await writeJsonAtomic(this.jobsFile, jobs);
  }

  async list() {
    await this.ready;
    return [...this.jobs.values()].map((job) => this.snapshot(job));
  }

  async installed() {
    await this.ready;
    const list = await readJson(this.installedFile, []);
    return Array.isArray(list) ? list : [];
  }

  async start(input = {}) {
    await this.ready;
    const url = checkedUrl(input.downloadUrl || input.url);
    const sha256 = cleanSha256(input.sha256 || input.checksumSha256 || input.checksum);
    const expectedBytes = Math.max(
      0,
      Math.floor(Number(input.expectedBytes || input.sizeBytes || input.fileSize || input.totalBytes) || 0),
    );
    const id = cleanId(input.id || input.title);
    let job = this.jobs.get(id);
    if (job && ["downloading", "extracting"].includes(job.status)) return this.snapshot(job);
    if (!job || job.url !== url.href || job.status === "completed" || job.status === "error") {
      job = {
        id,
        title: String(input.title || "Jogo"),
        console: String(input.console || input.platform || ""),
        cover: String(input.cover || ""),
        url: url.href,
        fileName: cleanFileName(input.fileName || decodeURIComponent(url.pathname.split("/").pop() || "")),
        totalBytes: 0,
        downloadedBytes: 0,
        completedSegments: [],
        status: "paused",
        error: "",
        installPath: "",
        sha256,
        expectedBytes,
        controllers: new Set(),
        segmentProgress: new Map(),
        speedBps: 0, lastEmit: 0, lastSampleAt: 0, lastSampleBytes: 0,
      };
      this.jobs.set(id, job);
    } else {
      job.title = String(input.title || job.title);
      job.console = String(input.console || input.platform || job.console);
      job.cover = String(input.cover || job.cover);
      if (sha256) job.sha256 = sha256;
      if (expectedBytes) job.expectedBytes = expectedBytes;
    }
    job.error = "";
    await this.persist();
    // Não segura o IPC até baixar tudo: progresso vai por evento.
    this.run(job).catch(() => {});
    return this.snapshot(job);
  }

  async probe(job) {
    const controller = new AbortController();
    job.controllers.add(controller);
    try {
      const response = await this.fetch(job.url, {
        headers: { Range: "bytes=0-0" },
        signal: controller.signal,
        redirect: "follow",
      });
      const range = response.headers.get("content-range") || "";
      const match = range.match(/\/(\d+)\s*$/);
      if (response.status === 206 && match) {
        job.totalBytes = Number(match[1]);
        job.supportsRange = true;
        await response.body?.cancel().catch(() => {});
        return;
      }
      if (!response.ok) throw new Error(`Servidor respondeu ${response.status}.`);
      const length = Number(response.headers.get("content-length") || 0);
      job.totalBytes = Number.isFinite(length) ? length : 0;
      job.supportsRange = false;
      // Sem Range não dá pra fatiar/retomar com segurança: guarda o corpo
      // desta resposta pra baixar em fluxo único.
      job.pendingResponse = response;
    } finally {
      job.controllers.delete(controller);
    }
  }

  partialPath(job) {
    return path.join(this.partials, `${job.id}.part`);
  }

  // Antes de baixar: o que falta do pacote + uma reserva do tamanho do
  // pacote pra extrair (o jogo extraído costuma ser maior que o pacote,
  // então a reserva é o mínimo honesto). Sem statfs, não trava o download.
  async checkDiskSpace(job) {
    const total = job.totalBytes || job.expectedBytes || 0;
    if (!total || !this.statfs) return;
    let available;
    try {
      const stats = await this.statfs(this.root);
      available = Number(stats.bavail) * Number(stats.bsize);
    } catch {
      return;
    }
    if (!Number.isFinite(available)) return;
    const already = this.snapshot(job).downloadedBytes;
    const remaining = Math.max(0, total - already);
    const reserve = archiveKind(job.fileName) ? total : 0;
    const needed = remaining + reserve;
    if (available < needed) {
      throw new Error(
        `Espaço insuficiente no disco pra baixar ${job.title}: precisa de ${formatBytes(needed)} livres ` +
          `e só tem ${formatBytes(available)}. Libere espaço e tente de novo.`,
      );
    }
  }

  async run(job) {
    if (job.running) return;
    job.running = true;
    job.status = "downloading";
    job.error = "";
    job.lastSampleAt = Date.now();
    job.lastSampleBytes = this.snapshot(job).downloadedBytes;
    this.emit(job, true);
    try {
      // Com tamanho cadastrado dá pra barrar antes de qualquer byte;
      // depois do probe confere de novo com o tamanho real do servidor.
      await this.checkDiskSpace(job);
      if (!job.totalBytes || job.supportsRange === undefined) await this.probe(job);
      await this.checkDiskSpace(job);
      if (job.pauseRequested) throw Object.assign(new Error("paused"), { code: "VYRON_PAUSED" });
      if (job.supportsRange && job.totalBytes > 0) await this.runSegments(job);
      else await this.runSingle(job);
      if (job.pauseRequested) throw Object.assign(new Error("paused"), { code: "VYRON_PAUSED" });
      await this.install(job);
      job.status = "completed";
      job.speedBps = 0;
      await this.persist();
      this.emit(job, true);
    } catch (error) {
      if (error?.code === "VYRON_PAUSED" || job.pauseRequested) {
        job.status = "paused";
        job.error = "";
      } else if (error?.code === "VYRON_CANCELLED" || job.cancelRequested) {
        this.jobs.delete(job.id);
        await fsp.rm(this.partialPath(job), { force: true }).catch(() => {});
        await this.persist();
        this.onProgress({ ...this.snapshot(job), status: "cancelled", active: false, paused: false });
        return;
      } else {
        job.status = "error";
        job.error = error?.message || "Não consegui baixar este jogo.";
      }
      job.speedBps = 0;
      await this.persist().catch(() => {});
      this.emit(job, true);
    } finally {
      job.running = false;
      job.pauseRequested = false;
      job.cancelRequested = false;
      job.pendingResponse?.body?.cancel().catch(() => {});
      job.pendingResponse = null;
    }
  }

  async runSegments(job) {
    const file = this.partialPath(job);
    const handle = await fsp.open(file, fs.existsSync(file) ? "r+" : "w+");
    try {
      const stat = await handle.stat();
      if (stat.size !== job.totalBytes) {
        await handle.truncate(job.totalBytes);
        if (stat.size > job.totalBytes) job.completedSegments = [];
      }
      const done = new Set(job.completedSegments || []);
      const totalSegments = Math.ceil(job.totalBytes / this.segmentBytes);
      let next = 0;
      const worker = async () => {
        while (true) {
          if (job.pauseRequested || job.cancelRequested) return;
          while (next < totalSegments && done.has(next)) next++;
          if (next >= totalSegments) return;
          const index = next++;
          const start = index * this.segmentBytes;
          const end = Math.min(job.totalBytes - 1, start + this.segmentBytes - 1);
          const controller = new AbortController();
          job.controllers.add(controller);
          let received = 0;
          try {
            const response = await this.fetch(job.url, {
              headers: { Range: `bytes=${start}-${end}` },
              signal: controller.signal,
              redirect: "follow",
            });
            if (response.status !== 206 || !response.body) {
              throw new Error(`Servidor não aceitou baixar em partes (${response.status}).`);
            }
            for await (const chunk of Readable.fromWeb(response.body)) {
              if (job.pauseRequested || job.cancelRequested) {
                controller.abort();
                return;
              }
              await handle.write(chunk, 0, chunk.length, start + received);
              received += chunk.length;
              job.segmentProgress.set(index, received);
              this.emit(job);
            }
            if (received !== end - start + 1) throw new Error("Download veio incompleto. Tente continuar.");
            done.add(index);
            job.completedSegments = [...done].sort((a, b) => a - b);
            job.segmentProgress.delete(index);
            await this.persist();
            this.emit(job);
          } catch (error) {
            job.segmentProgress.delete(index);
            if (job.pauseRequested || job.cancelRequested || error?.name === "AbortError") return;
            throw error;
          } finally {
            job.controllers.delete(controller);
          }
        }
      };
      await Promise.all(Array.from({ length: Math.min(this.parallel, totalSegments) }, worker));
      if (job.pauseRequested) throw Object.assign(new Error("paused"), { code: "VYRON_PAUSED" });
      if (job.cancelRequested) throw Object.assign(new Error("cancelled"), { code: "VYRON_CANCELLED" });
      if (done.size !== totalSegments) throw new Error("Download incompleto. Tente continuar.");
    } finally {
      await handle.close();
    }
  }

  async runSingle(job) {
    const file = this.partialPath(job);
    let response = job.pendingResponse;
    job.pendingResponse = null;
    if (!response) {
      const controller = new AbortController();
      job.controllers.add(controller);
      try {
        response = await this.fetch(job.url, { signal: controller.signal, redirect: "follow" });
      } finally {
        job.controllers.delete(controller);
      }
    }
    if (!response.ok || !response.body) throw new Error(`Servidor respondeu ${response.status}.`);
    if (!job.totalBytes) job.totalBytes = Number(response.headers.get("content-length") || 0);
    try {
      await this.checkDiskSpace(job);
    } catch (error) {
      await response.body.cancel().catch(() => {});
      throw error;
    }
    job.downloadedBytes = 0;
    job.completedSegments = [];
    const manager = this;
    const meter = new Transform({
      transform(chunk, _encoding, callback) {
        if (job.pauseRequested || job.cancelRequested) {
          callback(Object.assign(new Error("stopped"), { code: job.cancelRequested ? "VYRON_CANCELLED" : "VYRON_PAUSED" }));
          return;
        }
        job.downloadedBytes += chunk.length;
        manager.emit(job);
        callback(null, chunk);
      },
    });
    await pipeline(Readable.fromWeb(response.body), meter, fs.createWriteStream(file));
    if (job.totalBytes && job.downloadedBytes !== job.totalBytes) {
      throw new Error("Download veio incompleto. Tente de novo.");
    }
    if (!job.totalBytes) job.totalBytes = job.downloadedBytes;
  }

  async install(job) {
    job.status = "extracting";
    this.emit(job, true);
    const partial = this.partialPath(job);
    // SHA256 cadastrado: confere o pacote baixado antes de extrair.
    // Não bateu = pacote corrompido; apaga pra baixar de novo do zero
    // em vez de retomar os mesmos segmentos ruins.
    if (job.sha256) {
      const actual = await sha256File(partial);
      if (actual !== job.sha256) {
        job.completedSegments = [];
        job.downloadedBytes = 0;
        await fsp.rm(partial, { force: true }).catch(() => {});
        throw new Error(
          "O arquivo baixado veio corrompido (o SHA256 não confere). Tente baixar de novo; " +
            "se repetir, o link cadastrado pode estar errado.",
        );
      }
    }
    const destination = path.join(this.gamesDir, job.id);
    // Extrai numa pasta temporária e só troca no fim: se a extração
    // falhar, a instalação anterior continua intacta e o pacote fica
    // guardado pra tentar de novo sem baixar tudo outra vez.
    const staging = path.join(this.gamesDir, `.instalando-${job.id}-${crypto.randomBytes(4).toString("hex")}`);
    await fsp.mkdir(staging, { recursive: true });
    try {
      const kind = archiveKind(job.fileName);
      if (kind === "zip") {
        await extractZip(partial, staging);
      } else if (kind) {
        await extractWithTar(this.tarCommand, partial, staging, kind);
      } else {
        await fsp.copyFile(partial, path.join(staging, cleanFileName(job.fileName)));
      }
    } catch (error) {
      await fsp.rm(staging, { recursive: true, force: true }).catch(() => {});
      throw error;
    }
    await fsp.rm(destination, { recursive: true, force: true });
    await fsp.rename(staging, destination);
    await fsp.rm(partial, { force: true });
    job.installPath = destination;
    const installed = await this.installed();
    const entry = {
      id: job.id, title: job.title, console: job.console, cover: job.cover,
      path: destination, installedAt: new Date().toISOString(), sizeBytes: job.totalBytes || 0,
    };
    await writeJsonAtomic(this.installedFile, [entry, ...installed.filter((item) => item.id !== job.id)]);
  }

  async pause(id) {
    await this.ready;
    const job = this.jobs.get(cleanId(id));
    if (!job) throw new Error("Download não encontrado.");
    if (job.status === "downloading") {
      job.pauseRequested = true;
      for (const controller of job.controllers) controller.abort();
    } else if (job.status !== "completed") job.status = "paused";
    await this.persist();
    return this.snapshot(job);
  }

  async resume(id) {
    await this.ready;
    const job = this.jobs.get(cleanId(id));
    if (!job) throw new Error("Download não encontrado.");
    if (job.status === "completed") return this.snapshot(job);
    job.pauseRequested = false;
    job.cancelRequested = false;
    job.error = "";
    this.run(job).catch(() => {});
    return this.snapshot(job);
  }

  async cancel(id) {
    await this.ready;
    const job = this.jobs.get(cleanId(id));
    if (!job) return { id: cleanId(id), status: "cancelled" };
    job.cancelRequested = true;
    for (const controller of job.controllers) controller.abort();
    if (!job.running) {
      this.jobs.delete(job.id);
      await fsp.rm(this.partialPath(job), { force: true }).catch(() => {});
      await this.persist();
      this.onProgress({ ...this.snapshot(job), status: "cancelled", active: false, paused: false });
    }
    return { ...this.snapshot(job), status: "cancelled", active: false, paused: false };
  }
}

module.exports = {
  DownloadManager, extractZip, extractWithTar, checkedUrl, cleanId, cleanFileName,
  cleanSha256, archiveKind, formatBytes,
};
