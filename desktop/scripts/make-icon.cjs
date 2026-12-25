const fs = require("node:fs");
const path = require("node:path");
const icon = require("../icon-data.cjs");
const out = path.join(__dirname, "..", "build", "icon.png");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.from(icon.replace(/\s/g, ""), "base64"));
console.log("Ícone Vyron gerado:", out);
