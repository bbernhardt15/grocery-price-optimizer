/**
 * Build the Preact shopper app into web/dist and copy the static files
 * Capacitor and Express still need (legal pages, icons, native config).
 */
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "web", "dist");
const pub = join(root, "public");

const built = spawnSync("npx", ["vite", "build", "--config", "web/vite.config.mjs"], {
  cwd: root,
  stdio: "inherit",
  env: process.env,
});
if (built.status !== 0) process.exit(built.status ?? 1);

mkdirSync(dist, { recursive: true });

const copies = [
  "privacy.html",
  "terms.html",
  "support.html",
  "legal.css",
  "favicon.ico",
  "gitter-favicon.ico",
  "manifest.webmanifest",
  "native-config.js",
  "native-shell.js",
  "sentry-loader.js",
  "handoff.html",
  "oauth-sim.html",
];
for (const file of copies) {
  const from = join(pub, file);
  if (existsSync(from)) cpSync(from, join(dist, file));
}
for (const dir of ["icons", "brand"]) {
  const from = join(pub, dir);
  if (existsSync(from)) cpSync(from, join(dist, dir), { recursive: true });
}
if (existsSync(join(pub, "sentry.js"))) cpSync(join(pub, "sentry.js"), join(dist, "sentry.js"));
cpSync(join(root, "web", "public", "sw.js"), join(dist, "sw.js"));

const htmlPath = join(dist, "index.html");
let html = readFileSync(htmlPath, "utf8");
if (!html.includes('name="gg-build"')) {
  html = html.replace("<head>", '<head>\n    <meta name="gg-build" content="" />');
}
writeFileSync(htmlPath, html);
console.log(JSON.stringify({ type: "web-build", outDir: "web/dist" }));
