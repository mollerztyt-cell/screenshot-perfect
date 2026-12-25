const test = require("node:test");
const assert = require("node:assert/strict");
const { ViGEm, padReport, DRIVER, CLIENT } = require("./vigem.cjs");

test("padReport mapeia botões, gatilhos e analógicos", () => {
  const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
  buttons[0].pressed = true;
  buttons[6].value = 0.5;
  buttons[7].value = 1;
  buttons[12].pressed = true;
  const r = padReport({ buttons, axes: [1, -1, 0, 0.5] });
  assert.deepEqual(r.buttons, ["A", "Up"]);
  assert.equal(r.leftTrigger, 128);
  assert.equal(r.rightTrigger, 255);
  assert.equal(r.leftThumbX, 32767);
  assert.equal(r.leftThumbY, 32767);
  assert.equal(r.rightThumbY, -16383);
});

test("fontes oficiais pinadas", () => {
  assert.match(DRIVER.url, /^https:\/\/github\.com\/nefarius\/ViGEmBus\/releases\//);
  assert.match(CLIENT.url, /^https:\/\/api\.nuget\.org\//);
  assert.match(DRIVER.sha256, /^[a-f0-9]{64}$/);
  assert.match(CLIENT.sha256, /^[a-f0-9]{64}$/);
});

test("padState só com token da sala ativa", async () => {
  const v = new ViGEm({ userData: "/tmp", platform: "win32" });
  assert.throws(() => v.padState("x", {}), /Nenhuma sala/);
  const lines = [];
  v.helper = { stdin: { write: (s) => lines.push(s), end() {} }, kill() {} };
  v.room = { id: "sala-1", token: "segredo" };
  assert.throws(() => v.padState("errado", {}), /Token/);
  v.padState("segredo", { buttons: [true], axes: [0, 0, 0, 0] });
  assert.match(lines[0], /"A"/);
  await v.stopRoom();
  assert.throws(() => v.padState("segredo", {}), /Nenhuma sala/);
});

test("status fora do Windows", async () => {
  const v = new ViGEm({ userData: "/tmp", platform: "linux" });
  assert.deepEqual(await v.status(), { installed: false, supported: false });
});
