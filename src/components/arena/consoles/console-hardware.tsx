/**
 * Dados da vitrine de consoles: foto do aparelho, ano e cor da luz.
 * As fotos são do Wikimedia Commons (quase todas do Evan-Amos), livres
 * pra uso comercial. As que pedem crédito levam `credit`, e a vitrine
 * mostra essa linha no canto. No app de Windows elas vão junto do
 * instalador: basta trocar `photoUrl`.
 */
export type ConsolePhoto = {
  /** Caminho do arquivo no Commons. */
  path: string;
  width: number;
  height: number;
  /** Margem vazia da foto em %: esquerda, topo, direita, embaixo. */
  trim: readonly [number, number, number, number];
  credit?: string;
  /** Foto com fundo branco: a vitrine tira o branco. */
  white?: boolean;
};

const EA = "Evan-Amos, CC BY-SA 3.0";

function photo(
  path: string,
  width: number,
  height: number,
  trim: ConsolePhoto["trim"],
  credit?: string,
  white = false,
): ConsolePhoto {
  return { path, width, height, trim, white, ...(credit ? { credit } : {}) };
}

export const CONSOLE_PHOTOS: Record<string, ConsolePhoto> = {
  "32X": photo("8/8c/Sega-Genesis-Model2-32X.png", 3120, 2480, [2.4, 3.5, 2.4, 2]),
  "3DO": photo("f/f4/3DO-GDO-101M-Console-Set.png", 4220, 2320, [2, 4.4, 2, 3.6]),
  "3DS": photo("f/f0/Nintendo-3DS-XL-angled.png", 4740, 3780, [3.2, 4, 3.6, 4]),
  "64DD": photo("0/07/64DD-Attached.png", 2960, 2360, [2.8, 3, 2.4, 3.5], EA),
  AMIGA: photo("4/41/Amiga_500_Plus_%28transparent_background%29.png", 1095, 734, [5.6, 5.4, 3.6, 4.8]),
  "ARCADIA-2001": photo("9/91/Emerson-Arcadia-2001.png", 4300, 2500, [2.8, 7.6, 3.2, 8.3], EA),
  "ATARI 2600": photo("0/02/Atari-2600-Wood-4Sw-Set.png", 3760, 2300, [3.2, 7.8, 2.4, 5.2]),
  "ATARI 5200": photo("5/5f/Atari-5200-Console-Set.png", 3700, 2300, [2.4, 5.2, 2, 3.9]),
  "ATARI 7800": photo("c/cf/Atari-7800-Console-Set.png", 4000, 2100, [3.2, 6.9, 3.2, 6.9], EA),
  "CASIO LOOPY": photo("d/d0/Casio-Loopy-Console-Set.png", 4680, 2370, [4.8, 10.3, 4.4, 10.3], undefined, true),
  "CASIO PV-1000": photo("2/2c/Casio-PV1000-Console-Set.png", 4080, 1720, [2, 4.8, 1.6, 3.8], EA, true),
  "CHANNEL F": photo("3/34/Fairchild-Channel-F.png", 3800, 2500, [2, 3.7, 1.6, 2.4], EA),
  COLECOVISION: photo("2/2a/ColecoVision-wController-L.png", 5880, 2680, [1.2, 3.5, 1.2, 2.6]),
  CREATIVISION: photo("2/28/CreatiVision-Console-Set.png", 3880, 2380, [1.6, 3.3, 2, 2.6], EA),
  "DISK SYSTEM": photo("f/f4/Nintendo-Famicom-Disk-System.png", 3550, 3150, [10, 8.6, 6.4, 5.9]),
  Dreamcast: photo("0/07/Dreamcast-Console-Set.png", 4540, 2200, [1.6, 2.5, 1.6, 4.1], EA),
  "GAME & WATCH": photo("9/96/Game-and-watch-ball.png", 2696, 1647, [0, 0, 0, 0], "masatsu, CC BY-SA 2.0"),
  "GAME BOY": photo("7/7c/Game-Boy-FL.png", 2820, 3420, [4.4, 5, 4.4, 3.3]),
  "GAME BOY ADVANCE": photo("6/68/Nintendo-Game-Boy-Advance-Milky-Blue-FL.png", 4200, 2900, [6, 8.7, 6, 8.7]),
  "GAME BOY COLOR": photo("3/35/Nintendo-Game-Boy-Color-FL.png", 3000, 4080, [4.4, 4.7, 4.4, 2.6]),
  "GAME GEAR": photo("c/cf/Sega-Game-Gear-WB.png", 4420, 2960, [7.6, 11.4, 7.6, 12]),
  GAMECUBE: photo("2/2b/GameCube-Console-Set.png", 3760, 2110, [2, 2.9, 2, 3.6]),
  GP32: photo("7/71/GP32_black.png", 800, 800, [6.4, 23.2, 8.8, 19.6], "Neuroblaster, CC BY-SA 4.0", true),
  INTELLIVISION: photo("f/fc/Intellivision-Console-Set.png", 4300, 2280, [2.8, 5.3, 2, 5.3], EA),
  JAGUAR: photo("9/90/Atari-Jaguar-Console-Set.png", 3860, 1660, [2, 4.6, 1.2, 4.6], EA),
  LYNX: photo("e/eb/Atari-Lynx-I-Handheld.png", 3900, 2310, [1.2, 2.7, 1.2, 2.7]),
  "MEGA DRIVE": photo("b/be/Sega-Mega-Drive-JP-Mk1-Console-Set.png", 4240, 2120, [0.8, 3.2, 1.6, 3.2]),
  "MEGA-CD": photo("d/d1/Sega-CD-Model2-Set.png", 4780, 2840, [3.6, 5.4, 3.2, 5.4]),
  "Master System": photo("0/0b/Sega-Master-System-Set.png", 4000, 2200, [1.6, 3.6, 1.6, 2.2]),
  "NEO GEO": photo("d/d5/Neo_Geo_full_on.png", 844, 1517, [4.4, 2.7, 3.6, 2.9], "Beeblebrox, CC BY-SA 3.0"),
  "NEOGEO POCKET": photo("2/27/Neo-Geo-Pocket-Anthra-Left.png", 3630, 2580, [2.4, 2.2, 2, 2.2]),
  "NEO·GEO CD": photo("1/1b/Neo-Geo-CD-TL-FL.png", 4590, 3060, [2.8, 6, 2.4, 3.6]),
  NES: photo("b/b2/NES-Console-Set.png", 5560, 3020, [2.8, 5.1, 2.8, 5.1], undefined, true),
  "NINTENDO 64": photo("0/02/N64-Console-Set.png", 3917, 2108, [0.8, 1.5, 0.4, 1.5]),
  "NINTENDO DS": photo("5/56/Nintendo-DS-Lite-Black-Open.png", 3200, 2700, [2.4, 2.8, 2.4, 3.3]),
  "ODYSSEY²": photo("d/dd/Magnavox-Odyssey-2-Console-Set.png", 4272, 2560, [0.8, 3.3, 1.2, 2], EA),
  "PC Engine": photo("e/e0/PC-Engine-Console-Set.png", 4590, 2040, [4.8, 11.7, 5.2, 7.2]),
  "PC Engine CD": photo("2/26/PC-Engine-Duo-Console-Set.png", 4360, 1760, [2.4, 5.9, 2.8, 6.9], EA),
  "PHILIPS CD-i": photo("5/56/CD-i-910-Console-Set.png", 4236, 2365, [3.2, 5, 3.2, 4.3], EA),
  "POCKET COLOR": photo("9/94/Neo-Geo-Pocket-Color-Blue-Left.png", 4500, 3270, [1.6, 1.7, 1.6, 1.7]),
  PS2: photo("5/58/PS2-Fat-Console-Set.png", 2720, 3300, [2.4, 2.3, 2.8, 2.3]),
  PS3: photo("e/ed/Sony-PlayStation-3-CECHA01-wController-L.png", 5820, 2610, [4.4, 8.9, 4, 8.9]),
  PS4: photo("8/8c/PS4-Console-wDS4.png", 6000, 3000, [2, 3.2, 1.6, 3.2]),
  PS5: photo("2/27/PlayStation_5_and_DualSense_with_transparent_background_%28cropped%29.png", 2846, 3795, [26.4, 4.2, 26.4, 0.3], "Osh33m e Soberian, CC BY-SA 4.0"),
  PSP: photo("9/9a/PSP-1000.png", 3840, 2180, [2, 3.5, 2, 3.5], EA),
  PlayStation: photo("9/95/PSX-Console-wController.png", 4140, 1900, [1.6, 3.5, 1.6, 3.5]),
  "SEGA PICO": photo("4/43/SEGA_Pico_folded.png", 2820, 2331, [0, 0, 0.4, 0.5], "Tagg the Wolf, CC BY-SA 4.0"),
  "SEGA SATURN": photo("2/20/Sega-Saturn-Console-Set-Mk1.png", 4120, 2280, [1.6, 2.9, 1.6, 2.2]),
  "SG-1000": photo("b/bf/Sega-SG-1000-Console-Set.png", 3780, 2280, [2, 2.6, 2, 3.3], EA),
  "SUPER NINTENDO": photo("3/36/SNES-Mod1-Console-Set.png", 5472, 2840, [1.6, 5.4, 1.2, 4.6], EA),
  SUPERGRAFX: photo("e/e9/SuperGrafx-Console-Set.png", 3840, 2080, [1.6, 3.7, 2, 3], EA),
  SUPERVISION: photo("c/c1/Watara_Supervision_game_console.png", 2216, 3056, [8.4, 1.7, 3.2, 2.9], "Letzte*Spieler, CC BY-SA 3.0"),
  SWITCH: photo("b/bc/Nintendo-Switch-wJoyCons-BlRd-Standing-FL.png", 4375, 2416, [0.8, 1.4, 0.8, 1.4]),
  "SWITCH 2": photo("f/f2/Nintendo_Switch_2-Spieleequipment_20250605.png", 6428, 3692, [5.2, 8.3, 3.2, 9], "PantheraLeo1359531, CC BY 4.0"),
  VECTREX: photo("0/01/Vectrex-Console-Set.png", 2480, 3100, [3.2, 2.6, 2.8, 2.2], EA),
  "VIRTUAL BOY": photo("1/1d/Virtual-Boy-Set.png", 2660, 3380, [2.8, 2.2, 2.8, 2.2]),
  Wii: photo("f/f3/Wii-Console.png", 2500, 2500, [11.2, 4.4, 3.2, 1.6]),
  "Wii U": photo("4/4a/Wii_U_Console_and_Gamepad.png", 2900, 1400, [2.4, 6.6, 2.8, 8.3], "Takimata e Tokyoship, CC BY-SA 3.0"),
  WonderSwan: photo("2/27/WonderSwan-Black-Left.png", 4320, 3060, [1.6, 1.7, 1.6, 1.7]),
  "WonderSwan Color": photo("f/f0/WonderSwan-Color-Blue-Left.png", 4230, 2970, [1.2, 2.9, 1.6, 2.3]),
  XBOX: photo("c/c2/Xbox-Console-Set.png", 4800, 2200, [0.8, 2.6, 1.2, 2.6]),
  "XBOX 360": photo("6/6f/Microsoft-Xbox-360-Pro-Flat-wController-L.png", 4770, 2460, [6, 10.9, 4.8, 10.1]),
  "XBOX ONE": photo("2/2b/Microsoft-Xbox-One-Console-wKinect.png", 7680, 5040, [4, 5.5, 4, 6.1]),
  "XBOX SERIES": photo("f/f0/Xbox_Series_X_and_S_with_controllers_%28transparent_background%29_%28cropped%29.png", 1542, 1280, [1.6, 1.9, 0.4, 1.4], "Newfiebluejay, CC BY 4.0"),
  astrocade: photo("2/27/Bally-Arcade-Console.png", 4060, 2220, [1.6, 4.4, 1.6, 3.6], EA),
};

/** Ano e cor de quem não está na lista do Big Picture (CONSOLE_MOOD). */
export const CONSOLE_EXTRA: Record<string, { tint: string; year?: number }> = {
  XBOX: { tint: "#3f9a2f", year: 2001 },
  "WonderSwan Color": { tint: "#2f7fd6", year: 2000 },
  "Pokémon mini": { tint: "#d9a520", year: 2001 },
  GP32: { tint: "#6a6f96", year: 2001 },
  "V.SMILE": { tint: "#7c3fc4", year: 2004 },
  "GAME BOY COLOR": { tint: "#7a52c9", year: 1998 },
  "GAME GEAR": { tint: "#2a62c4", year: 1990 },
  "MEGA-CD": { tint: "#2b57b8", year: 1991 },
  "32X": { tint: "#b98a1e", year: 1994 },
  "NEO·GEO CD": { tint: "#b8862b", year: 1994 },
  "3DO": { tint: "#9c2f3a", year: 1993 },
  "VIRTUAL BOY": { tint: "#c21d28", year: 1995 },
  JAGUAR: { tint: "#b3231f", year: 1993 },
  "JAGUAR CD": { tint: "#b3231f", year: 1995 },
  "NEOGEO POCKET": { tint: "#3f6e9c", year: 1998 },
  "POCKET COLOR": { tint: "#3f83c9", year: 1999 },
  WonderSwan: { tint: "#5a6a96", year: 1999 },
  "PHILIPS CD-i": { tint: "#2f5fa8", year: 1991 },
  CDTV: { tint: "#51607a", year: 1991 },
  "SEGA PICO": { tint: "#18a59a", year: 1993 },
  "64DD": { tint: "#2a8f57", year: 1999 },
  Satellaview: { tint: "#3a6fc0", year: 1995 },
  "SUFAMI TURBO": { tint: "#c0622a", year: 1996 },
  "CASIO LOOPY": { tint: "#8d6fd0", year: 1995 },
  "SUPER A'CAN": { tint: "#b0443a", year: 1995 },
  SUPERVISION: { tint: "#5f7d8c", year: 1992 },
  "GAME MASTER": { tint: "#a8323e", year: 1990 },
  "game.com": { tint: "#3b6ea8", year: 1997 },
  "Master System": { tint: "#c2343a", year: 1985 },
  "ATARI 2600": { tint: "#a8591f", year: 1977 },
  "PC Engine": { tint: "#d0602a", year: 1987 },
  "PC Engine CD": { tint: "#c25a30", year: 1988 },
  SUPERGRAFX: { tint: "#3c62b5", year: 1989 },
  "ATARI 5200": { tint: "#3a67a8", year: 1982 },
  "ATARI 7800": { tint: "#a34a2a", year: 1986 },
  LYNX: { tint: "#b5781f", year: 1989 },
  "SG-1000": { tint: "#2b6cc0", year: 1983 },
  "DISK SYSTEM": { tint: "#c7342a", year: 1986 },
  "GAME & WATCH": { tint: "#b33a30", year: 1980 },
  COLECOVISION: { tint: "#3c5fae", year: 1982 },
  INTELLIVISION: { tint: "#a1692c", year: 1979 },
  "ODYSSEY²": { tint: "#8a744a", year: 1978 },
  VECTREX: { tint: "#2f86b8", year: 1982 },
  AMIGA: { tint: "#c04a3a", year: 1985 },
  "CHANNEL F": { tint: "#a66a2c", year: 1976 },
  astrocade: { tint: "#b5521f", year: 1978 },
  "ARCADIA-2001": { tint: "#9d6432", year: 1982 },
  "Super Cassette Vision": { tint: "#3f6ab0", year: 1984 },
  "CASIO PV-1000": { tint: "#2f62b8", year: 1983 },
  CREATIVISION: { tint: "#a55f24", year: 1982 },
  "ADVENTURE VISION": { tint: "#b03030", year: 1982 },
  MAME: { tint: "#2f7ed0" },
  "NEO GEO": { tint: "#c9302a", year: 1990 },
  "CPS I": { tint: "#d08a1e", year: 1988 },
  "CPS II": { tint: "#2f6fd0", year: 1993 },
  "CPS III": { tint: "#8a4fd0", year: 1996 },
  "FINALBURN NEO": { tint: "#d2521f" },
  "NAOMI 2": { tint: "#d8622a", year: 2000 },
  ATOMISWAVE: { tint: "#2f9bd0", year: 2003 },
  "LIGHT GUN": { tint: "#cf2f4a" },
};

/** Caixa quadrada (PlayStation, portáteis): a capa entra inteira no leque. */
export const SQUARE_COVERS: ReadonlySet<string> = new Set([
  "PlayStation",
  "Dreamcast",
  "GAME BOY",
  "GAME BOY COLOR",
  "GAME BOY ADVANCE",
  "NINTENDO DS",
  "3DS",
]);

const ORIGINALS = "https://upload.wikimedia.org/wikipedia/commons";
const THUMBS = "https://thumb.wikimedia.org/wikipedia/commons/thumb";

/** Foto na largura pedida (250, 500, 960 ou 1280). Foto menor que isso vem no original. */
export function photoUrl(item: ConsolePhoto, width: 250 | 500 | 960 | 1280): string {
  if (item.width <= width) return `${ORIGINALS}/${item.path}`;
  const file = item.path.split("/").pop() ?? "";
  return `${THUMBS}/${item.path}/${width}px-${file}`;
}

/** Proporção do aparelho sem a margem vazia. */
export function photoRatio({ width, height, trim: [l, t, r, b] }: ConsolePhoto): number {
  return (width * (100 - l - r)) / (height * (100 - t - b));
}
