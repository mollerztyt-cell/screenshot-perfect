import manifest from "./image-manifest.json";

const images: Record<string, string> = manifest;

export function assetUrl(path: string) {
  return images[path] ?? path;
}

/** True only when the Lovable asset manifest actually carries this file. */
export function hasAsset(path: string) {
  return path in images;
}
