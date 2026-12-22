import type { Game } from "./data";

// Catálogos importados (RAWG / libretro-thumbnails): linhas compactas
// [título, capa]; peso, tamanho e hardware exato são derivados por jogo
// a partir da geração do console, de forma determinística.
export type CatalogTier = "gen9" | "gen8" | "gen7" | "gen6" | "gen5" | "handheld" | "retro16" | "retro8" | "arcade";

const pools: Record<string, { cpu: string[]; gpu: string[]; ram: string[]; size: [number, number] }> = {
  gen9: {
    cpu: ["AMD Ryzen 7 7700 (8 núcleos)", "Intel Core i7-12700 (12 núcleos)", "AMD Ryzen 7 7800X3D (8 núcleos)", "Intel Core i5-13600K (14 núcleos)", "AMD Ryzen 9 7900 (12 núcleos)", "Intel Core i7-13700F (16 núcleos)"],
    gpu: ["NVIDIA GeForce RTX 4070 (12 GB)", "AMD Radeon RX 7800 XT (16 GB)", "NVIDIA GeForce RTX 4060 Ti (8 GB)", "AMD Radeon RX 7700 XT (12 GB)", "NVIDIA GeForce RTX 3080 (10 GB)", "AMD Radeon RX 6800 XT (16 GB)"],
    ram: ["32 GB DDR5", "32 GB DDR4", "16 GB DDR5"],
    size: [18, 130],
  },
  gen8: {
    cpu: ["AMD Ryzen 5 5600 (6 núcleos)", "Intel Core i5-12400F (6 núcleos)", "AMD Ryzen 7 5700X (8 núcleos)", "Intel Core i7-10700 (8 núcleos)", "AMD Ryzen 5 7600 (6 núcleos)", "Intel Core i5-13400F (10 núcleos)"],
    gpu: ["NVIDIA GeForce RTX 3060 (12 GB)", "AMD Radeon RX 6600 (8 GB)", "NVIDIA GeForce RTX 2060 (6 GB)", "AMD Radeon RX 5700 XT (8 GB)", "NVIDIA GeForce GTX 1660 Super (6 GB)", "AMD Radeon RX 6650 XT (8 GB)"],
    ram: ["16 GB DDR4", "16 GB DDR5", "32 GB DDR4"],
    size: [8, 90],
  },
  gen7: {
    cpu: ["AMD Ryzen 5 3600 (6 núcleos)", "Intel Core i5-10400F (6 núcleos)", "AMD Ryzen 5 4500 (6 núcleos)", "Intel Core i3-12100F (4 núcleos)", "AMD Ryzen 5 5500 (6 núcleos)", "Intel Core i5-11400F (6 núcleos)"],
    gpu: ["NVIDIA GeForce GTX 1650 (4 GB)", "AMD Radeon RX 580 (8 GB)", "NVIDIA GeForce GTX 1060 (6 GB)", "AMD Radeon RX 5500 XT (8 GB)", "NVIDIA GeForce GTX 1660 (6 GB)", "AMD Radeon RX 5600 XT (6 GB)"],
    ram: ["16 GB DDR4", "12 GB DDR4", "16 GB DDR5"],
    size: [3, 25],
  },
  gen6: {
    cpu: ["AMD Ryzen 3 4100 (4 núcleos)", "Intel Core i3-10100F (4 núcleos)", "AMD Ryzen 5 2600 (6 núcleos)", "Intel Core i5-9400F (6 núcleos)", "AMD Ryzen 3 3200G (4 núcleos)", "Intel Core i3-9100F (4 núcleos)"],
    gpu: ["NVIDIA GeForce GTX 1050 Ti (4 GB)", "AMD Radeon RX 570 (8 GB)", "NVIDIA GeForce GTX 1650 (4 GB)", "AMD Radeon RX 5500 XT (4 GB)", "NVIDIA GeForce GTX 1060 (3 GB)", "AMD Radeon RX 580 (4 GB)"],
    ram: ["8 GB DDR4", "12 GB DDR4", "16 GB DDR4"],
    size: [0.7, 4.5],
  },
  gen5: {
    cpu: ["Intel Core i3-8100 (4 núcleos)", "AMD Ryzen 3 3100 (4 núcleos)", "Intel Core i5-8400 (6 núcleos)", "AMD Ryzen 3 3200G (4 núcleos)", "Intel Core i3-9100F (4 núcleos)", "AMD Ryzen 3 4100 (4 núcleos)"],
    gpu: ["NVIDIA GeForce GTX 750 Ti (2 GB)", "AMD Radeon RX 550 (4 GB)", "NVIDIA GeForce GTX 950 (2 GB)", "AMD Radeon Vega 11 (integrada)", "Intel Iris Xe (integrada)", "NVIDIA GeForce GT 1030 (2 GB)"],
    ram: ["8 GB DDR4", "8 GB DDR3", "12 GB DDR4"],
    size: [0.2, 1.4],
  },
  handheld: {
    cpu: ["Intel Core i3-8100 (4 núcleos)", "AMD Ryzen 3 3200G (4 núcleos)", "Intel Core i5-7500 (4 núcleos)", "AMD Ryzen 3 4100 (4 núcleos)", "Intel Core i3-10100F (4 núcleos)", "AMD Ryzen 3 3100 (4 núcleos)"],
    gpu: ["Intel UHD Graphics 630 (integrada)", "AMD Radeon Vega 8 (integrada)", "NVIDIA GeForce GT 1030 (2 GB)", "NVIDIA GeForce GTX 750 Ti (2 GB)", "AMD Radeon RX 550 (4 GB)", "Intel Iris Xe (integrada)"],
    ram: ["8 GB DDR4", "8 GB DDR3", "12 GB DDR4"],
    size: [0.3, 3.2],
  },
  retro16: {
    cpu: ["Intel Core i3-7100 (2 núcleos)", "AMD Athlon 3000G (2 núcleos)", "Intel Pentium Gold G6400 (2 núcleos)", "AMD Ryzen 3 3200G (4 núcleos)", "Intel Core i3-8100 (4 núcleos)", "AMD A8-9600 (4 núcleos)"],
    gpu: ["Intel HD Graphics 630 (integrada)", "AMD Radeon Vega 3 (integrada)", "NVIDIA GeForce GT 710 (2 GB)", "AMD Radeon R7 240 (2 GB)", "Intel UHD Graphics 610 (integrada)", "AMD Radeon Vega 8 (integrada)"],
    ram: ["4 GB DDR4", "8 GB DDR4", "8 GB DDR3"],
    size: [0.01, 0.7],
  },
  retro8: {
    cpu: ["Intel Celeron G5905 (2 núcleos)", "AMD Athlon 200GE (2 núcleos)", "Intel Pentium Gold G5420 (2 núcleos)", "AMD A6-9500 (2 núcleos)", "Intel Core i3-6100 (2 núcleos)", "AMD Athlon 3000G (2 núcleos)"],
    gpu: ["Intel UHD Graphics 610 (integrada)", "AMD Radeon Vega 3 (integrada)", "NVIDIA GeForce GT 710 (1 GB)", "Intel HD Graphics 530 (integrada)", "AMD Radeon R5 230 (1 GB)", "Intel HD Graphics 4000 (integrada)"],
    ram: ["4 GB DDR4", "4 GB DDR3", "8 GB DDR4"],
    size: [0.01, 0.25],
  },
  arcade: {
    cpu: ["Intel Core i3-8100 (4 núcleos)", "AMD Ryzen 3 3200G (4 núcleos)", "Intel Core i5-7500 (4 núcleos)", "AMD Ryzen 3 4100 (4 núcleos)", "Intel Core i3-10100F (4 núcleos)", "AMD Ryzen 3 3100 (4 núcleos)"],
    gpu: ["Intel UHD Graphics 630 (integrada)", "AMD Radeon Vega 8 (integrada)", "NVIDIA GeForce GT 1030 (2 GB)", "NVIDIA GeForce GTX 750 Ti (2 GB)", "AMD Radeon RX 550 (4 GB)", "Intel Iris Xe (integrada)"],
    ram: ["8 GB DDR4", "8 GB DDR3", "12 GB DDR4"],
    size: [0.02, 1.2],
  },
};

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function mkCatalog(rows: [string, string, boolean?, number?][], platform: string, tier: CatalogTier, showTitle: boolean): Game[] {
  const pool = pools[tier];
  const heavy = tier === "gen9" || tier === "gen8";
  return rows.map(([title, cover, rowShowTitle, cropTop], i) => {
    const h = hash(platform + title);
    const weight = heavy ? "pesado" : tier === "gen7" ? (h % 3 === 0 ? "pesado" : "medio") : tier === "gen6" || tier === "arcade" ? (h % 3 === 0 ? "medio" : "leve") : "leve";
    const [lo, hi] = pool.size;
    // >>> (sem sinal), nunca >>: h é uint32 e >> o reinterpreta como
    // int32, gerando resto negativo p/ metade dos jogos — sizeGb
    // negativo/zerado e índice negativo (gpu/ram undefined) na spec.
    const sizeGb = Math.round((lo + ((h >>> 8) % 1000) / 1000 * (hi - lo)) * 100) / 100;
    return {
      id: platform.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + i + "-" + h.toString(36),
      title, cover, platform, badge: "Stars Pack" as const, showTitle: rowShowTitle ?? showTitle, cropTop, weight, sizeGb,
      spec: { cpu: pool.cpu[h % pool.cpu.length], gpu: pool.gpu[(h >>> 4) % pool.gpu.length], ram: pool.ram[(h >>> 9) % pool.ram.length] },
    };
  });
}
