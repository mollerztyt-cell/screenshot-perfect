import { readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { padKindLabel, type PadState } from "@/components/arena/controller/use-gamepads";

// Exercise the private presentation helper without exporting it from the UI module.
const source = readFileSync("src/components/arena/gamepad-tester.tsx", "utf8");
const helper = source.slice(source.indexOf("function friendlyPadName("), source.indexOf("export function GamepadTester("));
const compiled = ts.transpileModule(helper, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
const friendlyPadName = new Function("padKindLabel", `${compiled}; return friendlyPadName;`)(padKindLabel) as (pad: PadState) => string;

describe("friendlyPadName", () => {
  it.each([
    ["playstation", "Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)", "PS4 Controller"],
    ["playstation", "Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0000)", "Controle PlayStation"],
    ["playstation", "Wireless Controller (STANDARD GAMEPAD Vendor: 0000 Product: 09cc)", "Controle PlayStation"],
    ["generic", "Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)", "Controle genérico"],
    ["playstation", "DualShock", "PS4 Controller"],
    ["playstation", "DualSense", "PS5 Controller"],
    ["xbox", "Xbox", "Controle Xbox"],
  ] as const)("names %s / %s as %s", (kind, id, expected) => {
    expect(friendlyPadName({ kind, id, index: 0, values: [], axes: [] })).toBe(expected);
  });
});