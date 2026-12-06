import { readdir, readFile, stat, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

type Asset = { path: string; filename: string; format: string; width: number | null; height: number | null; suitable: boolean };

const root = process.cwd();

async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(entries.map(async (entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  }));
  return files.flat();
}

function pngSize(buf: Buffer): [number | null, number | null] {
  if (buf.length >= 24 && buf.toString("ascii", 1, 4) === "PNG") {
    return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  }
  return [null, null];
}

async function main() {
  const imageDir = path.join(root, "public", "images");
  const musicDir = path.join(root, "public", "music");
  await mkdir(path.dirname(path.join(root, "public", "assets-manifest.json")), { recursive: true });

  const imageFiles = await walk(imageDir).catch(() => []);
  const images: Asset[] = [];
  for (const file of imageFiles) {
    const rel = path.relative(root, file).replaceAll("\\", "/").replace(/^/, "/");
    const ext = path.extname(file).slice(1).toLowerCase();
    if (!["png", "jpg", "jpeg", "webp", "gif", "svg"].includes(ext)) continue;
    const buf = await readFile(file).catch(() => Buffer.alloc(0));
    const [width, height] = ext === "png" ? pngSize(buf) : [null, null];
    images.push({ path: rel.startsWith("/") ? rel.slice(1) : rel, filename: path.basename(file), format: ext, width, height, suitable: buf.length > 0 });
  }

  const musicFiles = await walk(musicDir).catch(() => []);
  const music = await Promise.all(musicFiles
    .filter((file) => [".mp3", ".wav", ".ogg", ".m4a"].includes(path.extname(file).toLowerCase()))
    .map(async (file) => {
      const info = await stat(file);
      return { path: path.relative(root, file).replaceAll("\\", "/"), filename: path.basename(file), bytes: info.size };
    }));

  await writeFile(path.join(root, "public", "assets-manifest.json"), JSON.stringify({ images, music }, null, 2));
  console.log(`Generated manifest: ${images.length} images, ${music.length} music tracks`);
}

main().catch((error) => { console.error(error); process.exit(1); });
