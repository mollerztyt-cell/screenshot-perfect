const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  StoreDetector,
  parseRegistry,
  parseLibraryFolders,
  parseAppManifest,
  parseEpicInstalled,
  exeFrom,
} = require("./store-detector.cjs");

test("parsers: registro, libraryfolders, appmanifest, Epic", () => {
  const rows = parseRegistry(JSON.stringify([
    { DisplayName: "Steam", InstallLocation: "D:\\Steam", DisplayIcon: "D:\\Steam\\Steam.exe,0" },
    { DisplayName: "Battle.net", UninstallString: "\"C:\\Program Files (x86)\\Battle.net\\Battle.net Launcher.exe\" --uninstall" },
  ]));
  assert.equal(rows[0].installLocation, "D:\\Steam");
  assert.equal(exeFrom(rows[0].displayIcon), "D:\\Steam\\Steam.exe");
  assert.equal(exeFrom(rows[1].uninstallString), "C:\\Program Files (x86)\\Battle.net\\Battle.net Launcher.exe");
  assert.deepEqual(parseRegistry("lixo"), []);

  const vdf = '"libraryfolders"\n{\n "0" { "path" "D:\\\\Steam" }\n "1" { "path" "E:\\\\SteamLibrary" }\n}';
  assert.deepEqual(parseLibraryFolders(vdf), ["D:\\Steam", "E:\\SteamLibrary"]);

  const acf = '"AppState" { "appid" "730" "name" "Counter-Strike 2" "StateFlags" "4" "installdir" "Counter-Strike Global Offensive" "SizeOnDisk" "100" }';
  assert.deepEqual(parseAppManifest(acf), {
    id: "730", title: "Counter-Strike 2",
    installDir: "Counter-Strike Global Offensive", sizeBytes: 100,
  });
  assert.equal(parseAppManifest(acf.replace('"4"', '"2"')), null); // baixando
  assert.equal(parseAppManifest(""), null);

  const epic = parseEpicInstalled(JSON.stringify({
    InstallationList: [
      { AppName: "Fortnite", InstallLocation: "D:\\Epic\\Fortnite" },
      { DisplayName: "Alan Wake 2", CatalogItemId: "abc", InstallLocation: "D:\\Epic\\AW2", LaunchExecutable: "AlanWake2.exe" },
      { AppName: "SemPasta" },
    ],
  }));
  assert.deepEqual(epic.map((g) => g.title), ["Fortnite", "Alan Wake 2"]);
  assert.equal(epic[1].exe, "D:\\Epic\\AW2\\AlanWake2.exe");
  assert.deepEqual(parseEpicInstalled("não é json"), []);
});

/** FS falso: mapa caminho -> conteúdo (string) ou lista de filhos. */
function fakeFs(tree) {
  const norm = (p) => String(p).replace(/\//g, "\\").replace(/\\+$/, "").toLowerCase();
  const map = new Map(Object.entries(tree).map(([k, v]) => [norm(k), v]));
  return {
    existsSync: (p) => map.has(norm(p)),
    readFileSync: (p) => {
      const value = map.get(norm(p));
      if (typeof value !== "string") throw new Error("sem arquivo");
      return value;
    },
    readdirSync: (p) => {
      const value = map.get(norm(p));
      if (!Array.isArray(value)) throw new Error("sem pasta");
      return value.map((name) => ({
        name,
        isDirectory: () => !/\.[a-z0-9]+$/i.test(name),
        isFile: () => /\.[a-z0-9]+$/i.test(name),
      }));
    },
  };
}

const ENV = {
  ProgramFiles: "C:\\Program Files",
  "ProgramFiles(x86)": "C:\\Program Files (x86)",
  LOCALAPPDATA: "C:\\Users\\Eu\\AppData\\Local",
  APPDATA: "C:\\Users\\Eu\\AppData\\Roaming",
  ProgramData: "C:\\ProgramData",
  SystemDrive: "C:",
};

test("scan acha lojas pelo registro/caminho e lista jogos locais", async () => {
  const fsImpl = fakeFs({
    "D:\\Steam": [],
    "D:\\Steam\\Steam.exe": "",
    "D:\\Steam\\steamapps": ["appmanifest_730.acf", "libraryfolders.vdf"],
    "D:\\Steam\\steamapps\\libraryfolders.vdf": '"libraryfolders" { "0" { "path" "D:\\\\Steam" } "1" { "path" "E:\\\\Lib" } }',
    "D:\\Steam\\steamapps\\appmanifest_730.acf": '"AppState" { "appid" "730" "name" "Counter-Strike 2" "StateFlags" "4" "installdir" "CS2" }',
    "E:\\Lib\\steamapps": ["appmanifest_620.acf"],
    "E:\\Lib\\steamapps\\appmanifest_620.acf": '"AppState" { "appid" "620" "name" "Portal 2" "StateFlags" "4" "installdir" "Portal 2" }',
    "C:\\ProgramData\\Epic\\UnrealEngineLauncher\\LauncherInstalled.dat": JSON.stringify({
      InstallationList: [{ AppName: "Fortnite", InstallLocation: "D:\\Epic\\Fortnite" }],
    }),
    "D:\\Epic\\Fortnite": ["Fortnite.exe"],
    "D:\\Epic\\Fortnite\\Fortnite.exe": "",
    "C:\\Program Files\\EA Games": ["The Sims 4", "common"],
    "C:\\Program Files\\EA Games\\The Sims 4": ["TS4_x64.exe"],
    "C:\\Program Files\\EA Games\\The Sims 4\\TS4_x64.exe": "",
    "C:\\XboxGames": ["Forza Horizon 5"],
    "C:\\XboxGames\\Forza Horizon 5": ["Content"],
    "C:\\XboxGames\\Forza Horizon 5\\Content": ["ForzaHorizon5.exe"],
    "C:\\XboxGames\\Forza Horizon 5\\Content\\ForzaHorizon5.exe": "",
    "C:\\Program Files (x86)\\Battle.net": [],
    "C:\\Program Files (x86)\\Battle.net\\Battle.net Launcher.exe": "",
    "C:\\Program Files (x86)": ["Diablo IV", "Steam", "Notepad++"],
    "C:\\Program Files (x86)\\Diablo IV": ["Diablo IV.exe"],
    "C:\\Program Files (x86)\\Diablo IV\\Diablo IV.exe": "",
    "C:\\Program Files": ["EA Games"],
  });
  const detector = new StoreDetector({
    platform: "win32",
    env: ENV,
    fsImpl,
    execFileImpl: (file, args, options, callback) => {
      assert.equal(file, "powershell.exe");
      callback(null, JSON.stringify([
        { DisplayName: "Steam", InstallLocation: "D:\\Steam", DisplayIcon: "D:\\Steam\\Steam.exe,0" },
        { DisplayName: "Epic Games Launcher", InstallLocation: "C:\\Program Files (x86)\\Epic Games\\Launcher" },
        { DisplayName: "EA app", InstallLocation: "C:\\Program Files\\Electronic Arts\\EA Desktop" },
      ]));
    },
  });
  const stores = await detector.scan();
  assert.equal(stores.steam.installed, true);
  assert.deepEqual(stores.steam.games.map((g) => g.title), ["Counter-Strike 2", "Portal 2"]);
  assert.match(stores.steam.games[0].cover, /apps\/730\//);
  assert.equal(stores.epic.installed, true);
  assert.deepEqual(stores.epic.games.map((g) => [g.title, g.exe]), [["Fortnite", "D:\\Epic\\Fortnite\\Fortnite.exe"]]);
  assert.equal(stores.ea.installed, true);
  assert.deepEqual(stores.ea.games.map((g) => g.title), ["The Sims 4"]);
  assert.equal(stores.xbox.installed, true); // jogos em C:\XboxGames
  assert.deepEqual(stores.xbox.games.map((g) => g.title), ["Forza Horizon 5"]);
  assert.equal(stores.battle.installed, true); // caminho conhecido
  assert.deepEqual(stores.battle.games.map((g) => g.title), ["Diablo IV"]);
  assert.equal(stores.ubisoft.installed, false);
  assert.deepEqual(stores.ubisoft.games, []);
});

test("launch usa só o que o scan achou (Steam por protocolo, resto pelo exe)", async () => {
  const opened = [];
  const spawned = [];
  const detector = new StoreDetector({
    platform: "win32",
    env: ENV,
    fsImpl: fakeFs({
      "D:\\Steam": [], "D:\\Steam\\Steam.exe": "",
      "D:\\Steam\\steamapps": ["appmanifest_730.acf"],
      "D:\\Steam\\steamapps\\appmanifest_730.acf": '"AppState" { "appid" "730" "name" "CS2" "StateFlags" "4" "installdir" "CS2" }',
      "C:\\Program Files\\EA Games": ["The Sims 4"],
      "C:\\Program Files\\EA Games\\The Sims 4": ["TS4_x64.exe"],
      "C:\\Program Files\\EA Games\\The Sims 4\\TS4_x64.exe": "",
      "C:\\Program Files": ["EA Games"],
      "C:\\Program Files (x86)": [],
    }),
    execFileImpl: (_f, _a, _o, cb) => cb(null, JSON.stringify([
      { DisplayName: "Steam", InstallLocation: "D:\\Steam", DisplayIcon: "D:\\Steam\\Steam.exe,0" },
      { DisplayName: "EA app", InstallLocation: "C:\\Program Files\\Electronic Arts\\EA Desktop" },
    ])),
    openExternal: async (url) => opened.push(url),
    spawnImpl: (exe) => { spawned.push(exe); return { unref() {} }; },
  });
  await detector.scan();
  await detector.launchGame("steam", "730");
  assert.deepEqual(opened, ["steam://rungameid/730"]);
  await detector.launchGame("ea", "the sims 4");
  assert.deepEqual(spawned, ["C:\\Program Files\\EA Games\\The Sims 4\\TS4_x64.exe"]);
  await assert.rejects(() => detector.launchGame("ea", "C:\\Windows\\System32\\calc.exe"));
  await assert.rejects(() => detector.openApp("ubisoft"));
});
