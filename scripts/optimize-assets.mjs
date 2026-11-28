#!/usr/bin/env node
/**
 * Idempotent automatic image & SVG optimizer for active site assets.
 *
 * Uses a SHA-256 manifest (`scripts/.asset-optimize-manifest.json`) so
 * already-processed files are skipped in milliseconds and never double-compressed.
 */
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const MANIFEST_PATH = path.join(ROOT, "scripts", ".asset-optimize-manifest.json");
const HOME_CONTENT_PATH = path.join(ROOT, "src", "lib", "home-content.ts");

const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".svg"]);
const SKIPPED_DIRS = new Set(["archive", "askim-barisalim"]);
const MANAGED_RECURSIVE_DIRS = [
  "public/images",
  "public/posts",
  "public/assets",
];
const EXPLICIT_FILES = [
  "src/app/icon.png",
  "src/app/apple-icon.png",
  "public/favicon.svg",
];
const LOSSLESS_PNG_FILES = new Set([
  "src/app/icon.png",
  "src/app/apple-icon.png",
]);
const MIN_SAVINGS_RATIO = 0.98; // Require at least 2% savings before overwriting.

function toPosix(relPath) {
  return relPath.split(path.sep).join("/");
}

function sha256(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function fileExists(absPath) {
  try {
    const stat = await fs.stat(absPath);
    return stat.isFile();
  } catch {
    return false;
  }
}

async function walkManagedDir(relDir) {
  const absDir = path.join(ROOT, relDir);
  let entries;
  try {
    entries = await fs.readdir(absDir, { withFileTypes: true });
  } catch (error) {
    if (error && error.code === "ENOENT") return [];
    throw error;
  }

  const files = [];
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (SKIPPED_DIRS.has(entry.name)) continue;
      files.push(...(await walkManagedDir(path.join(relDir, entry.name))));
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (IMAGE_EXTENSIONS.has(ext)) {
        files.push(toPosix(path.join(relDir, entry.name)));
      }
    }
  }
  return files;
}

/**
 * Parse active `/projects/...` references from `src/lib/home-content.ts`
 * so legacy unreferenced files in `public/projects/` are left untouched
 * while active & newly added project assets are automatically optimized.
 */
async function getActiveProjectAssets() {
  const map = new Map(); // relPath -> { featured: boolean }
  let source;
  try {
    source = await fs.readFile(HOME_CONTENT_PATH, "utf8");
  } catch (error) {
    if (error && error.code === "ENOENT") return map;
    throw error;
  }

  const blockPattern = /\{[^{}]*imageUrl\s*:\s*["'`]\/projects\/([^"'`]+)["'`][^{}]*\}/g;
  for (const match of source.matchAll(blockPattern)) {
    const block = match[0];
    const filename = match[1];
    const ext = path.extname(filename).toLowerCase();
    if (!IMAGE_EXTENSIONS.has(ext)) continue;
    const relPath = toPosix(path.join("public/projects", filename));
    const featured = /\bfeatured\s*:\s*true\b/.test(block);
    map.set(relPath, { featured });
  }

  const anyProjectPattern = /["'`]\/projects\/([^"'`\s]+\.(?:png|jpe?g|webp|svg))["'`]/gi;
  for (const match of source.matchAll(anyProjectPattern)) {
    const relPath = toPosix(path.join("public/projects", match[1]));
    if (!map.has(relPath)) {
      map.set(relPath, { featured: false });
    }
  }

  return map;
}

async function collectTargets() {
  const targetSet = new Set();

  for (const dir of MANAGED_RECURSIVE_DIRS) {
    for (const file of await walkManagedDir(dir)) {
      targetSet.add(file);
    }
  }

  for (const relPath of EXPLICIT_FILES) {
    if (await fileExists(path.join(ROOT, relPath))) {
      targetSet.add(relPath);
    }
  }

  const publicEntries = await fs.readdir(path.join(ROOT, "public"), {
    withFileTypes: true,
  });
  for (const entry of publicEntries) {
    if (entry.isFile() && /^bird-svgrepo-com.*\.svg$/i.test(entry.name)) {
      targetSet.add(toPosix(path.join("public", entry.name)));
    }
  }

  const activeProjects = await getActiveProjectAssets();
  for (const relPath of activeProjects.keys()) {
    if (await fileExists(path.join(ROOT, relPath))) {
      targetSet.add(relPath);
    }
  }

  return {
    files: Array.from(targetSet).sort(),
    activeProjects,
  };
}

function isLosslessPngTarget(relPath) {
  return (
    LOSSLESS_PNG_FILES.has(relPath) ||
    relPath.startsWith("public/assets/parrot/")
  );
}

/**
 * Inspect WebP RIFF chunks to determine if a WebP file uses lossless/near-lossless
 * VP8L encoding so we never downgrade crisp UI screenshots to lossy VP8.
 */
function isWebpVP8L(buffer) {
  if (buffer.length < 16) return false;
  if (buffer.subarray(0, 4).toString("ascii") !== "RIFF") return false;
  if (buffer.subarray(8, 12).toString("ascii") !== "WEBP") return false;

  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const fourCC = buffer.subarray(offset, offset + 4).toString("ascii");
    const chunkSize = buffer.readUInt32LE(offset + 4);
    if (fourCC === "VP8L") return true;
    offset += 8 + chunkSize + (chunkSize % 2);
  }
  return false;
}

/**
 * Compare two image buffers for strict visible pixel identity
 * (ignores hidden RGB values where both pixels have alpha === 0).
 */
async function visiblePixelsIdentical(bufA, bufB) {
  const [rawA, rawB] = await Promise.all([
    sharp(bufA).ensureAlpha().raw().toBuffer(),
    sharp(bufB).ensureAlpha().raw().toBuffer(),
  ]);
  if (rawA.length !== rawB.length) return false;
  for (let i = 0; i < rawA.length; i += 4) {
    const a1 = rawA[i + 3];
    const a2 = rawB[i + 3];
    if (a1 === 0 && a2 === 0) continue;
    if (
      rawA[i] !== rawB[i] ||
      rawA[i + 1] !== rawB[i + 1] ||
      rawA[i + 2] !== rawB[i + 2] ||
      a1 !== a2
    ) {
      return false;
    }
  }
  return true;
}

function minifySvg(svgText, { stripDecorativeMeta = false } = {}) {
  let out = svgText;
  out = out.replace(/<\?xml[\s\S]*?\?>/gi, "");
  out = out.replace(/<!DOCTYPE[\s\S]*?>/gi, "");
  out = out.replace(/<!--[\s\S]*?-->/g, "");

  if (stripDecorativeMeta) {
    out = out.replace(/<(metadata|title|desc)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
    out = out.replace(/<(metadata|title|desc)\b[^>]*\/>/gi, "");
  } else {
    out = out.replace(/<(metadata|title|desc)\b[^>]*>\s*<\/\1>/gi, "");
    out = out.replace(/<(metadata|title|desc)\b[^>]*\/>/gi, "");
  }

  // Collapse whitespace inside double-quoted attribute values without altering coordinates/colors.
  out = out.replace(
    /="([^"]*)"/g,
    (_, val) => `="${val.replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").trim()}"`
  );

  // Collapse inter-tag whitespace.
  out = out.replace(/>\s+</g, "><");

  // Collapse redundant whitespace inside tags outside quoted attribute values.
  out = out.replace(/<[^>]+>/g, (tag) => {
    let result = "";
    let quote = null;
    let prevSpace = false;
    for (let i = 0; i < tag.length; i++) {
      const ch = tag[i];
      if (quote) {
        result += ch;
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
        result += ch;
        prevSpace = false;
      } else if (/\s/.test(ch)) {
        if (!prevSpace) {
          result += " ";
          prevSpace = true;
        }
      } else {
        result += ch;
        prevSpace = false;
      }
    }
    return result.replace(/\s+(\/?>)/g, "$1");
  });

  out = out.trim();
  if (!out.includes("<svg")) {
    return svgText;
  }
  return out;
}

async function optimizeBuffer(relPath, original, activeProjects) {
  const ext = path.extname(relPath).toLowerCase();

  if (ext === ".svg") {
    const isDecorativeBird = /^public\/bird-svgrepo-com.*\.svg$/i.test(relPath);
    const minified = minifySvg(original.toString("utf8"), {
      stripDecorativeMeta: isDecorativeBird,
    });
    return Buffer.from(minified, "utf8");
  }

  if (ext === ".jpg" || ext === ".jpeg") {
    const meta = await sharp(original).metadata();
    let pipeline = sharp(original).rotate();
    if ((meta.width ?? 0) > 1920) {
      pipeline = pipeline.resize({ width: 1920, withoutEnlargement: true });
    }
    return pipeline
      .jpeg({ quality: 86, mozjpeg: true, progressive: true })
      .toBuffer();
  }

  if (ext === ".webp") {
    if (isWebpVP8L(original)) {
      return sharp(original).webp({ lossless: true, effort: 6 }).toBuffer();
    }

    const meta = await sharp(original).metadata();
    let pipeline = sharp(original);

    if (relPath.startsWith("public/projects/")) {
      const projectMeta = activeProjects.get(relPath);
      const maxWidth = projectMeta ? (projectMeta.featured ? 640 : 256) : 1792;
      if ((meta.width ?? 0) > maxWidth) {
        pipeline = pipeline.resize({ width: maxWidth, withoutEnlargement: true });
      }
      return pipeline.webp({ quality: 75, effort: 6 }).toBuffer();
    }

    if (relPath.endsWith("-avatar.webp")) {
      if ((meta.width ?? 0) > 224) {
        pipeline = pipeline.resize(224, 224, { fit: "cover" });
      }
      return pipeline.webp({ quality: 75, effort: 6 }).toBuffer();
    }

    if ((meta.width ?? 0) > 1920) {
      pipeline = pipeline.resize({ width: 1792, withoutEnlargement: true });
    }
    return pipeline.webp({ quality: 86, effort: 6 }).toBuffer();
  }

  if (ext === ".png") {
    if (isLosslessPngTarget(relPath)) {
      const [paletteBuf, nonPaletteBuf] = await Promise.all([
        sharp(original)
          .png({ palette: true, compressionLevel: 9, effort: 10 })
          .toBuffer(),
        sharp(original)
          .png({ palette: false, compressionLevel: 9, effort: 10 })
          .toBuffer(),
      ]);

      const losslessCandidates = [];
      if (await visiblePixelsIdentical(original, paletteBuf)) {
        losslessCandidates.push(paletteBuf);
      }
      if (await visiblePixelsIdentical(original, nonPaletteBuf)) {
        losslessCandidates.push(nonPaletteBuf);
      }
      if (losslessCandidates.length === 0) return original;
      losslessCandidates.sort((a, b) => a.length - b.length);
      return losslessCandidates[0];
    }

    const [paletteBuf, nonPaletteBuf] = await Promise.all([
      sharp(original)
        .png({ palette: true, quality: 92, compressionLevel: 9, effort: 10 })
        .toBuffer(),
      sharp(original)
        .png({ palette: false, compressionLevel: 9, effort: 10 })
        .toBuffer(),
    ]);
    return paletteBuf.length <= nonPaletteBuf.length ? paletteBuf : nonPaletteBuf;
  }

  return original;
}

async function loadManifest() {
  try {
    const raw = await fs.readFile(MANIFEST_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (error) {
    if (error && error.code === "ENOENT") return {};
    throw error;
  }
}

async function saveManifestIfChanged(manifest) {
  const sorted = Object.fromEntries(
    Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b))
  );
  const nextJson = `${JSON.stringify(sorted, null, 2)}\n`;
  let prevJson = "";
  try {
    prevJson = await fs.readFile(MANIFEST_PATH, "utf8");
  } catch {
    prevJson = "";
  }
  if (nextJson !== prevJson) {
    await fs.writeFile(MANIFEST_PATH, nextJson, "utf8");
  }
}

async function main() {
  const startMs = performance.now();
  const prevManifest = await loadManifest();
  const nextManifest = {};
  const { files, activeProjects } = await collectTargets();

  let skipped = 0;
  let optimized = 0;
  let unchanged = 0;
  let totalSaved = 0;

  for (const relPath of files) {
    const absPath = path.join(ROOT, relPath);
    const original = await fs.readFile(absPath);
    const originalHash = sha256(original);

    if (prevManifest[relPath] === originalHash) {
      nextManifest[relPath] = originalHash;
      skipped++;
      continue;
    }

    const candidate = await optimizeBuffer(relPath, original, activeProjects);
    if (candidate.length < original.length * MIN_SAVINGS_RATIO) {
      await fs.writeFile(absPath, candidate);
      nextManifest[relPath] = sha256(candidate);
      const saved = original.length - candidate.length;
      totalSaved += saved;
      optimized++;
      console.log(
        `  optimized ${relPath}: ${formatBytes(original.length)} -> ${formatBytes(candidate.length)} (-${((saved / original.length) * 100).toFixed(1)}%)`
      );
    } else {
      nextManifest[relPath] = originalHash;
      unchanged++;
    }
  }

  await saveManifestIfChanged(nextManifest);

  const elapsedMs = Math.round(performance.now() - startMs);
  console.log(
    `[optimize-assets] checked=${files.length} skipped=${skipped} optimized=${optimized} unchanged=${unchanged} saved=${formatBytes(totalSaved)} (${elapsedMs}ms)`
  );
}

main().catch((error) => {
  console.error("[optimize-assets] Failed:", error);
  process.exit(1);
});
