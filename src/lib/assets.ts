import manifest from "./image-manifest.json";

const images: Record<string, string> = manifest;

export function assetUrl(path: string) {
  return images[path] ?? path;
}
