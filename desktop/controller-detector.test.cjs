const { test } = require("node:test");
const assert = require("node:assert/strict");
const { ControllerDetector, parseDevices, POWERSHELL_SCRIPT } = require("./controller-detector.cjs");

test("parser acha Xbox/PlayStation e ignora mouse/teclado/headset", () => {
  const devices = parseDevices(JSON.stringify([
    { FriendlyName: "Xbox Wireless Controller", InstanceId: "BTHENUM\\VID&0002045E_PID&0B13\\1", Class: "Bluetooth", Status: "OK" },
    { FriendlyName: "HID-compliant game controller", InstanceId: "HID\\VID_045E&PID_0B13&COL01\\1", Class: "HIDClass", Status: "OK" },
    { FriendlyName: "DualSense Wireless Controller", InstanceId: "HID\\VID_054C&PID_0CE6\\2", Class: "HIDClass", Status: "OK" },
    { FriendlyName: "HID-compliant mouse", InstanceId: "HID\\VID_046D&PID_C52B\\3", Class: "HIDClass", Status: "OK" },
    { FriendlyName: "USB Keyboard", InstanceId: "HID\\VID_046D&PID_C31C\\4", Class: "Keyboard", Status: "OK" },
    { FriendlyName: "ATK N9 PRO Headset", InstanceId: "USB\\VID_1234&PID_5678\\5", Class: "MEDIA", Status: "OK" },
  ]));
  assert.deepEqual(devices.map((d) => [d.name, d.kind]), [
    ["DualSense Wireless Controller", "playstation"],
    ["Xbox Wireless Controller", "xbox"],
  ]);
  assert.ok(devices.every((d) => d.connected && d.source === "windows"));
});

test("parser aceita objeto único, vazio e lixo", () => {
  assert.equal(parseDevices({ FriendlyName: "Pro Controller", InstanceId: "HID\\VID_057E&PID_2009\\1", Class: "HIDClass" })[0].kind, "nintendo");
  assert.deepEqual(parseDevices(""), []);
  assert.deepEqual(parseDevices("[]"), []);
  assert.deepEqual(parseDevices("não é json"), []);
});

test("detector chama PowerShell fixo com timeout e emite mudança", async () => {
  const calls = [];
  const changes = [];
  const detector = new ControllerDetector({
    platform: "win32",
    onChange: (list) => changes.push(list),
    execFileImpl: (file, args, options, callback) => {
      calls.push({ file, args, options });
      callback(null, JSON.stringify([
        { FriendlyName: "Xbox 360 Controller for Windows", InstanceId: "USB\\VID_045E&PID_028E\\1", Class: "XnaComposite" },
      ]));
    },
  });
  detector.stopped = false;
  const list = await detector.poll();
  assert.equal(list[0].kind, "xbox");
  assert.equal(changes.length, 1);
  assert.equal(calls[0].file, "powershell.exe");
  assert.ok(calls[0].args.includes(POWERSHELL_SCRIPT));
  assert.equal(calls[0].options.timeout, 4000);
  // Segunda leitura igual não emite de novo.
  await detector.poll();
  assert.equal(changes.length, 1);
});

test("fora do Windows não chama nada", async () => {
  const detector = new ControllerDetector({
    platform: "linux",
    execFileImpl: () => { throw new Error("não era pra chamar"); },
  });
  assert.deepEqual(await detector.list(), []);
});
