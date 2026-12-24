/**
 * Bundle the shopper ES modules into versioned files under public/bundles/.
 * HTML and the service worker stay unbundled so they can revalidate.
 */
import esbuild from "esbuild";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = join(root, "public");
const outDir = join(publicDir, "bundles");

function shellVersion() {
  const src = readFileSync(join(root, "src/buildInfo.ts"), "utf8");
  const match = src.match(/SHELL_VERSION = "([^"]+)"/);
  if (!match) throw new Error("SHELL_VERSION missing from src/buildInfo.ts");
  return match[1];
}

const version = shellVersion();
const entries = {
  app: join(publicDir, "app.js"),
  beta: join(publicDir, "shopper/beta.js"),
  handoff: join(publicDir, "shopper/handoffTab.js"),
};

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const result = await esbuild.build({
  entryPoints: entries,
  bundle: true,
  format: "esm",
  platform: "browser",
  target: ["es2020", "safari15", "chrome100"],
  outdir: outDir,
  entryNames: `[name].${version}`,
  chunkNames: `chunk.[hash].${version}`,
  minify: true,
  legalComments: "none",
  sourcemap: false,
  splitting: true,
  metafile: true,
});

const outputs = Object.keys(result.metafile.outputs)
  .filter((file) => file.endsWith(".js"))
  .sort();

let rawBytes = 0;
let gzipBytes = 0;
const files = [];
for (const file of outputs) {
  const buf = readFileSync(file);
  rawBytes += buf.length;
  gzipBytes += gzipSync(buf).length;
  const relative = file.startsWith(root) ? file.slice(root.length + 1) : file;
  files.push({ file: relative, rawBytes: buf.length, gzipBytes: gzipSync(buf).length });
}

const manifest = {
  version,
  files,
  rawBytes,
  gzipBytes,
};
writeFileSync(join(outDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(
  JSON.stringify({
    type: "frontend-bundle",
    version,
    fileCount: files.length,
    rawBytes,
    gzipBytes,
  })
);
