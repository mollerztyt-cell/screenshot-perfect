// Detecção nativa de controles no Windows, sem depender de apertar um
// botão (a Gamepad API do Chromium só enxerga o controle depois disso).
// Consulta os dispositivos PnP presentes via PowerShell/CIM com um script
// fixo — nada vindo do renderer entra no comando, então não há injeção.
const { execFile } = require("node:child_process");

// Script constante: lista dispositivos presentes e devolve JSON enxuto.
// O filtro de verdade (o que é controle) fica no parser abaixo, testável.
const POWERSHELL_SCRIPT = [
  "$ErrorActionPreference='SilentlyContinue'",
  "$devices = Get-PnpDevice -PresentOnly | Select-Object FriendlyName,InstanceId,Class,Status,Manufacturer",
  "if ($devices) { $devices | ConvertTo-Json -Compress } else { '[]' }",
].join("; ");

const CONTROLLER_WORDS =
  /\b(xbox|dualsense|dualshock|playstation|gamepad|game controller|joystick|joy-?con|pro controller|wireless controller|8bitdo|gamesir|flydigi|gulikit|nacon|razer wolverine|elite controller|steam controller|stadia controller|luna controller)\b/i;
// Periféricos que também são HID mas não são controle.
const NOT_CONTROLLER =
  /\b(mouse|keyboard|teclado|headset|headphone|microphone|microfone|webcam|camera|touch ?pad|pen|stylus|fingerprint|sensor|receiver dongle)\b/i;
const GENERIC_NAME =
  /^(hid-compliant game controller|hid game controller|usb input device|dispositivo de entrada usb|controlador de jogo compatível com hid|wireless controller)$/i;

function vendorProduct(instanceId) {
  const text = String(instanceId ?? "");
  // Bluetooth vem como VID&0002045E: o VID de verdade são os últimos 4.
  const vid = text.match(/VID[_&][0-9a-f]*?([0-9a-f]{4})(?![0-9a-f])/i)?.[1]?.toLowerCase();
  const pid = text.match(/PID[_&][0-9a-f]*?([0-9a-f]{4})(?![0-9a-f])/i)?.[1]?.toLowerCase();
  return { vendorId: vid, productId: pid };
}

function kindOf(name, vendorId) {
  const text = name.toLowerCase();
  if (vendorId === "045e" || /\bxbox\b|xinput/.test(text)) return "xbox";
  if (vendorId === "054c" || /dualsense|dualshock|playstation/.test(text)) return "playstation";
  if (vendorId === "057e" || /joy-?con|pro controller|nintendo/.test(text)) return "nintendo";
  return "generic";
}

const KIND_LABEL = {
  xbox: "Controle Xbox",
  playstation: "Controle PlayStation",
  nintendo: "Controle Nintendo",
  generic: "Controle genérico",
};

function isController(row) {
  const name = String(row?.FriendlyName ?? row?.Name ?? "").trim();
  if (!name) return false;
  const cls = String(row?.Class ?? row?.PNPClass ?? "");
  const { vendorId } = vendorProduct(row?.InstanceId ?? row?.DeviceID ?? row?.PNPDeviceID);
  // Xbox aparece também como XnaComposite; o resto é HID/Bluetooth.
  if (/xnacomposite/i.test(cls)) return true;
  if (!/hid|bluetooth/i.test(cls) && cls) return false;
  if (NOT_CONTROLLER.test(name) && !CONTROLLER_WORDS.test(name)) return false;
  if (CONTROLLER_WORDS.test(name)) return true;
  // Nome genérico de HID só conta com fabricante de controle conhecido.
  return GENERIC_NAME.test(name) && ["045e", "054c", "057e"].includes(vendorId ?? "");
}

/**
 * JSON do Get-PnpDevice -> controles normalizados, sem duplicar o mesmo
 * aparelho (o Windows lista o mesmo controle em várias entradas HID).
 */
function parseDevices(input) {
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

  const byKey = new Map();
  for (const row of rows) {
    if (!isController(row)) continue;
    const rawName = String(row.FriendlyName ?? row.Name ?? "").trim().replace(/\s+/g, " ");
    const instanceId = String(row.InstanceId ?? row.DeviceID ?? row.PNPDeviceID ?? "");
    const { vendorId, productId } = vendorProduct(instanceId);
    const kind = kindOf(rawName, vendorId);
    const name = GENERIC_NAME.test(rawName) ? KIND_LABEL[kind] : rawName;
    // Mesmo VID/PID = mesmo controle (entradas HID/XnaComposite/Bluetooth).
    const key = vendorId && productId ? `${vendorId}:${productId}` : instanceId || name.toLowerCase();
    const device = {
      id: `windows:${key}`,
      name,
      kind,
      connected: true,
      source: "windows",
      ...(vendorId ? { vendorId } : {}),
      ...(productId ? { productId } : {}),
    };
    const previous = byKey.get(key);
    // Nome específico ganha do genérico ("Xbox Wireless Controller" > "Controle Xbox").
    if (!previous || (GENERIC_NAME.test(previous.name) && !GENERIC_NAME.test(rawName))) {
      byKey.set(key, device);
    } else if (previous.name === KIND_LABEL[previous.kind] && name !== KIND_LABEL[kind]) {
      byKey.set(key, device);
    }
  }
  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name));
}

class ControllerDetector {
  constructor({ platform = process.platform, execFileImpl = execFile, intervalMs = 2500, timeoutMs = 4000, onChange } = {}) {
    this.platform = platform;
    this.execFileImpl = execFileImpl;
    this.intervalMs = intervalMs;
    this.timeoutMs = timeoutMs;
    this.onChange = onChange;
    this.cache = [];
    this.timer = null;
    this.running = false;
    this.stopped = true;
  }

  async list() {
    if (this.platform !== "win32") return [];
    const stdout = await new Promise((resolve) => {
      try {
        this.execFileImpl(
          "powershell.exe",
          ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", POWERSHELL_SCRIPT],
          { timeout: this.timeoutMs, windowsHide: true, maxBuffer: 4 * 1024 * 1024 },
          (error, out) => resolve(error ? "" : String(out ?? "")),
        );
      } catch {
        resolve("");
      }
    });
    return parseDevices(stdout);
  }

  async poll() {
    if (this.running || this.stopped) return this.cache;
    this.running = true;
    try {
      const next = await this.list();
      if (JSON.stringify(next) !== JSON.stringify(this.cache)) {
        this.cache = next;
        this.onChange?.(next);
      }
      return this.cache;
    } finally {
      this.running = false;
    }
  }

  start() {
    if (this.platform !== "win32" || this.timer) return;
    this.stopped = false;
    void this.poll();
    this.timer = setInterval(() => void this.poll(), this.intervalMs);
    this.timer.unref?.();
  }

  stop() {
    this.stopped = true;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}

module.exports = { ControllerDetector, parseDevices, POWERSHELL_SCRIPT };
