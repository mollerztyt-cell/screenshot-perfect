// ViGEmBus (Nefarius) — controle virtual Xbox 360 pro convidado da sala.
// Driver: instalador oficial do GitHub nefarius/ViGEmBus (pinado + SHA256).
// Cliente: pacote oficial NuGet Nefarius.ViGEm.Client (DLL gerenciada com a
// ViGEmClient.dll nativa embutida via Costura), carregado por um helper
// PowerShell (Add-Type) — sem dependência nova no app.
const { spawn, execFile } = require("node:child_process");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { extractZip } = require("./download-manager.cjs");

const DRIVER = {
  version: "1.22.0",
  url: "https://github.com/nefarius/ViGEmBus/releases/download/v1.22.0/ViGEmBus_1.22.0_x64_x86_arm64.exe",
  sha256: "89220a7865076b342892f98865f3499fb7c4cfd673159e89d352c360fd014c6a",
  file: "ViGEmBus_1.22.0_x64_x86_arm64.exe",
};
const CLIENT = {
  version: "1.21.256",
  url: "https://api.nuget.org/v3-flatcontainer/nefarius.vigem.client/1.21.256/nefarius.vigem.client.1.21.256.nupkg",
  sha256: "ff460031b33e0882cd1166fe2d072d0fe97578480c61ed85dccfa6c930fdb55e",
  dll: "lib/netstandard2.0/Nefarius.ViGEm.Client.dll",
};

// Botões padrão Gamepad API -> Xbox360Button do cliente Nefarius.
const BUTTON_MAP = [
  [0, "A"], [1, "B"], [2, "X"], [3, "Y"],
  [4, "LeftShoulder"], [5, "RightShoulder"],
  [8, "Back"], [9, "Start"], [10, "LeftThumb"], [11, "RightThumb"],
  [12, "Up"], [13, "Down"], [14, "Left"], [15, "Right"], [16, "Guide"],
];

function clampAxis(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(-32768, Math.min(32767, Math.round(Math.max(-1, Math.min(1, n)) * 32767)));
}
function clampTrigger(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(255, Math.round(Math.max(0, Math.min(1, n)) * 255)));
}

/** Estado do controle do convidado -> relatório Xbox 360 (puro, testável). */
function padReport(pad) {
  const buttons = Array.isArray(pad?.buttons) ? pad.buttons : [];
  const axes = Array.isArray(pad?.axes) ? pad.axes : [];
  const pressed = (i) => {
    const b = buttons[i];
    return b === true || b?.pressed === true || Number(b?.value) > 0.5;
  };
  const value = (i) => Number(buttons[i]?.value ?? (buttons[i] === true ? 1 : 0));
  return {
    buttons: BUTTON_MAP.filter(([i]) => pressed(i)).map(([, name]) => name),
    leftTrigger: clampTrigger(value(6)),
    rightTrigger: clampTrigger(value(7)),
    leftThumbX: clampAxis(axes[0]),
    leftThumbY: clampAxis(-(Number(axes[1]) || 0)), // Gamepad Y invertido
    rightThumbX: clampAxis(axes[2]),
    rightThumbY: clampAxis(-(Number(axes[3]) || 0)),
  };
}

const HELPER_PS1 = String.raw`
param([Parameter(Mandatory=$true)][string]$Dll)
$ErrorActionPreference = 'Stop'
Add-Type -Path $Dll
$client = New-Object Nefarius.ViGEm.Client.ViGEmClient
$pad = $client.CreateXbox360Controller()
$pad.AutoSubmitReport = $false
$pad.Connect()
[Console]::Out.WriteLine('{"ready":true}')
[Console]::Out.Flush()
$allButtons = @('A','B','X','Y','LeftShoulder','RightShoulder','Back','Start','LeftThumb','RightThumb','Up','Down','Left','Right','Guide')
try {
  while (($line = [Console]::In.ReadLine()) -ne $null) {
    if (-not $line.Trim()) { continue }
    $r = $line | ConvertFrom-Json
    foreach ($name in $allButtons) {
      $btn = [Enum]::Parse([Nefarius.ViGEm.Client.Targets.Xbox360.Xbox360Button], $name)
      $pad.SetButtonState($btn, [bool]($r.buttons -contains $name))
    }
    $axis = [Nefarius.ViGEm.Client.Targets.Xbox360.Xbox360Axis]
    $slider = [Nefarius.ViGEm.Client.Targets.Xbox360.Xbox360Slider]
    $pad.SetAxisValue($axis::LeftThumbX, [int16]$r.leftThumbX)
    $pad.SetAxisValue($axis::LeftThumbY, [int16]$r.leftThumbY)
    $pad.SetAxisValue($axis::RightThumbX, [int16]$r.rightThumbX)
    $pad.SetAxisValue($axis::RightThumbY, [int16]$r.rightThumbY)
    $pad.SetSliderValue($slider::LeftTrigger, [byte]$r.leftTrigger)
    $pad.SetSliderValue($slider::RightTrigger, [byte]$r.rightTrigger)
    $pad.SubmitReport()
  }
} finally {
  try { $pad.Disconnect() } catch {}
  try { $client.Dispose() } catch {}
}
`;

async function download(url, dest, sha256) {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`Download falhou (${res.status}).`);
  const buf = Buffer.from(await res.arrayBuffer());
  const hash = crypto.createHash("sha256").update(buf).digest("hex");
  if (hash !== sha256) throw new Error("Arquivo baixado não confere (SHA256). Nada foi aberto.");
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
  return dest;
}

class ViGEm {
  constructor({ userData, platform = process.platform, run = execFile, spawnFn = spawn, openPath } = {}) {
    this.dir = path.join(userData || ".", "vigem");
    this.platform = platform;
    this.run = run;
    this.spawnFn = spawnFn;
    this.openPath = openPath;
    this.helper = null;
    this.room = null; // { id, token } — só sala ativa aceita estado
  }

  /** Driver instalado? Serviço/dispositivo ViGEmBus no Windows. */
  status() {
    if (this.platform !== "win32") return Promise.resolve({ installed: false, supported: false });
    const script =
      "$s = Get-Service -Name ViGEmBus -ErrorAction SilentlyContinue; " +
      "$d = Get-PnpDevice -PresentOnly -ErrorAction SilentlyContinue | Where-Object { $_.FriendlyName -match 'ViGEm|Virtual Gamepad' }; " +
      "if ($s -or $d) { 'installed' } else { 'missing' }";
    return new Promise((resolve) => {
      this.run(
        "powershell.exe",
        ["-NoProfile", "-NonInteractive", "-Command", script],
        { timeout: 8000, windowsHide: true },
        (error, stdout) =>
          resolve({ installed: !error && String(stdout).includes("installed"), supported: true }),
      );
    });
  }

  /** Baixa o instalador oficial (conferido) e abre pro dono aprovar o UAC. */
  async installDriver() {
    if (this.platform !== "win32") throw new Error("ViGEmBus é só no Windows.");
    const dest = path.join(this.dir, DRIVER.file);
    await download(DRIVER.url, dest, DRIVER.sha256);
    if (this.openPath) {
      const err = await this.openPath(dest);
      if (err) throw new Error(String(err));
    } else {
      this.spawnFn(dest, [], { detached: true, windowsHide: false }).unref?.();
    }
    return { opened: true, version: DRIVER.version };
  }

  async ensureClientDll() {
    const dll = path.join(this.dir, "Nefarius.ViGEm.Client.dll");
    if (fs.existsSync(dll)) return dll;
    const pkg = path.join(this.dir, "client.nupkg");
    await download(CLIENT.url, pkg, CLIENT.sha256);
    const staging = path.join(this.dir, "client-pkg");
    await extractZip(pkg, staging);
    fs.copyFileSync(path.join(staging, CLIENT.dll), dll);
    return dll;
  }

  /** Abre a sala: sobe o controle virtual e devolve o token da sala. */
  async startRoom(roomId) {
    if (this.platform !== "win32") throw new Error("Controle virtual é só no Windows.");
    if (!roomId || typeof roomId !== "string") throw new Error("Sala inválida.");
    const { installed } = await this.status();
    if (!installed) throw new Error("Driver ViGEmBus não instalado. Instale pra receber o controle do convidado.");
    await this.stopRoom();
    const dll = await this.ensureClientDll();
    fs.mkdirSync(this.dir, { recursive: true });
    const helperPath = path.join(this.dir, "vigem-helper.ps1");
    fs.writeFileSync(helperPath, HELPER_PS1);
    const child = this.spawnFn(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", helperPath, "-Dll", dll],
      { windowsHide: true, stdio: ["pipe", "pipe", "pipe"] },
    );
    this.helper = child;
    this.room = { id: roomId, token: crypto.randomBytes(24).toString("hex") };
    child.once?.("exit", () => {
      if (this.helper === child) { this.helper = null; this.room = null; }
    });
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Controle virtual não respondeu.")), 15000);
      child.stdout?.once("data", (d) => {
        clearTimeout(timer);
        String(d).includes("ready") ? resolve() : reject(new Error("Controle virtual falhou ao ligar."));
      });
      child.once?.("exit", () => { clearTimeout(timer); reject(new Error("Controle virtual fechou ao ligar.")); });
    }).catch(async (error) => { await this.stopRoom(); throw error; });
    return { roomId, token: this.room.token };
  }

  /** Estado do controle do convidado — só com token da sala ativa. */
  padState(token, pad) {
    if (!this.room || !this.helper) throw new Error("Nenhuma sala ativa.");
    if (!token || token !== this.room.token) throw new Error("Token da sala inválido.");
    this.helper.stdin.write(`${JSON.stringify(padReport(pad))}\n`);
    return { ok: true };
  }

  async stopRoom() {
    const child = this.helper;
    this.helper = null;
    this.room = null;
    if (child) {
      try { child.stdin?.end(); } catch { /* já fechou */ }
      try { child.kill?.(); } catch { /* já fechou */ }
    }
    return { ok: true };
  }
}

module.exports = { ViGEm, padReport, DRIVER, CLIENT, HELPER_PS1 };
