// Placa-mãe deste PC, só em resumo (hash): o número de série nunca sai daqui.
// É a chave que prende o e-mail da pessoa a um PC só.
const { execFile } = require("node:child_process");
const { createHash } = require("node:crypto");
const path = require("node:path");

// Stop: se o Windows falhar na leitura, é erro. Um campo vazio por engano
// viraria outra "placa" e deixaria a pessoa de fora.
const SCRIPT = [
  "$ErrorActionPreference='Stop'",
  "$b=Get-CimInstance Win32_BaseBoard | Select-Object -First 1",
  "$p=Get-CimInstance Win32_ComputerSystemProduct | Select-Object -First 1",
  "$g=(Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Cryptography').MachineGuid",
  "[Console]::OutputEncoding=[Text.Encoding]::UTF8",
  "@{maker=$b.Manufacturer;model=$b.Product;serial=$b.SerialNumber;uuid=$p.UUID;guid=$g} | ConvertTo-Json -Compress",
].join("; ");

function readBoard() {
  const powershell = path.join(
    process.env.SystemRoot || "C:\\Windows",
    "System32\\WindowsPowerShell\\v1.0\\powershell.exe",
  );
  return new Promise((resolve, reject) => {
    execFile(
      powershell,
      ["-NoProfile", "-NonInteractive", "-Command", SCRIPT],
      { windowsHide: true, timeout: 15000, encoding: "utf8" },
      (error, stdout) => {
        if (error) return reject(error);
        try {
          resolve(JSON.parse(stdout.replace(/^\uFEFF/, "").trim()));
        } catch (parseError) {
          reject(parseError);
        }
      },
    );
  });
}

// Placa barata vem com texto de fábrica no lugar do número: igual em mil PCs.
const JUNK =
  /^(default string|to be filled.*|system serial number|base ?board serial number|serial number|none|null|unknown|invalid|not (applicable|specified|available|defined)|n\/?a|o\.?e\.?m\.?|0?123456789.*|03000200-0400-0500-0006-000700080009)$/i;

function clean(value) {
  const text = String(value ?? "").trim();
  const plain = text.replace(/[^a-z0-9]/gi, "");
  if (plain.length < 4 || JUNK.test(text) || /^(.)\1*$/i.test(plain)) return "";
  return text.toUpperCase();
}

/** Do mais firme pro menos: série da placa, UUID da placa, id do Windows. */
function identify(board) {
  const serial = clean(board.serial);
  const uuid = clean(board.uuid);
  const guid = clean(board.guid);
  const parts = serial
    ? ["placa", String(board.maker ?? "").trim(), String(board.model ?? "").trim(), serial]
    : uuid
      ? ["uuid", uuid]
      : guid
        ? ["windows", guid]
        : null;
  if (!parts) throw new Error("Este PC não informa a placa-mãe.");
  return createHash("sha256")
    .update(`vyron|${parts.join("|")}`)
    .digest("hex");
}

let reading = null;

/** Lê uma vez por abertura; se falhar, a próxima chamada tenta de novo. */
function machineId() {
  reading ??= readBoard()
    .catch(() => readBoard())
    .then(identify)
    .catch((error) => {
      reading = null;
      throw error;
    });
  return reading;
}

module.exports = { machineId, identify, clean };
