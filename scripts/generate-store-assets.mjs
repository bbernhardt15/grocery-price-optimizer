/**
 * Rebuild the square app icon, favicons, PWA icons, and native splash
 * screens from assets/logo.svg (the white tile) and public/brand/gitter-logo.png.
 * The icon viewBox is square, so resizing does not stretch the cart.
 * Maskable and round icons keep the cobalt border inside the safe circle.
 */
import { writeFileSync } from "node:fs";
import { copyFile, readdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const iconSvg = path.join(root, "assets/logo.svg");
const logoSvg = path.join(root, "public/brand/gitter-logo.svg");
const logoPng = path.join(root, "public/brand/gitter-logo.png");

await copyFile(iconSvg, path.join(root, "public/brand/gitter-icon.svg"));
await sharp(logoSvg, { density: 300 }).resize(980, 831, { fit: "fill" }).png().toFile(logoPng);

function writeIco(dest, pngs) {
  const header = Buffer.alloc(6 + pngs.length * 16);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  let offset = header.length;
  const parts = [header];
  pngs.forEach((png, index) => {
    const entry = 6 + index * 16;
    header[entry] = png.size >= 256 ? 0 : png.size;
    header[entry + 1] = png.size >= 256 ? 0 : png.size;
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(png.buffer.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.buffer.length;
    parts.push(png.buffer);
  });
  writeFileSync(dest, Buffer.concat(parts));
}

async function squareIcon(size) {
  return sharp(iconSvg, { density: 1024 })
    .resize(size, size, { fit: "fill" })
    .flatten({ background: "#ffffff" })
    .png();
}

const icons = path.join(root, "public/icons");
for (const [size, name] of [
  [16, "gitter-icon-16.png"],
  [32, "gitter-icon-32.png"],
  [48, "gitter-icon-48.png"],
  [180, "gitter-apple-touch-icon.png"],
  [192, "gitter-icon-192.png"],
  [512, "gitter-icon-512.png"],
]) {
  await (await squareIcon(size)).toFile(path.join(icons, name));
}
await (await squareIcon(1024)).toFile(path.join(root, "assets/logo.png"));
await (await squareIcon(1024)).toFile(
  path.join(root, "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png")
);

async function maskable(size) {
  const inner = Math.round(size * 0.6);
  const icon = await (await squareIcon(inner)).toBuffer();
  const offset = Math.round((size - inner) / 2);
  return sharp({
    create: { width: size, height: size, channels: 3, background: "#ffffff" },
  })
    .composite([{ input: icon, left: offset, top: offset }])
    .png();
}
await (await maskable(192)).toFile(path.join(icons, "gitter-icon-maskable-192.png"));
await (await maskable(512)).toFile(path.join(icons, "gitter-icon-maskable-512.png"));

const icoPngs = [];
for (const size of [16, 32, 48]) {
  icoPngs.push({ size, buffer: await (await squareIcon(size)).toBuffer() });
}
writeIco(path.join(root, "public/favicon.ico"), icoPngs);
writeIco(path.join(root, "public/gitter-favicon.ico"), icoPngs);

async function splash(width, height, dest) {
  const logoW = Math.max(48, Math.round(Math.min(width, height) * 0.46));
  const logo = await sharp(logoPng).resize({ width: logoW }).png().toBuffer();
  const meta = await sharp(logo).metadata();
  const left = Math.round((width - meta.width) / 2);
  const top = Math.round((height - meta.height) / 2);
  await sharp({
    create: { width, height, channels: 3, background: "#ffffff" },
  })
    .composite([{ input: logo, left, top }])
    .png()
    .toFile(dest);
}

async function walk(dir, match) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full, match)));
    else if (match(entry.name)) out.push(full);
  }
  return out;
}

const androidRes = path.join(root, "android/app/src/main/res");
const iosSplash = path.join(root, "ios/App/App/Assets.xcassets/Splash.imageset");
for (const file of [
  ...(await walk(androidRes, (name) => name === "splash.png")),
  ...(await walk(iosSplash, (name) => name.endsWith(".png"))),
]) {
  const meta = await sharp(file).metadata();
  await splash(meta.width, meta.height, file);
}

const densities = {
  ldpi: { launcher: 36, adaptive: 81 },
  mdpi: { launcher: 48, adaptive: 108 },
  hdpi: { launcher: 72, adaptive: 162 },
  xhdpi: { launcher: 96, adaptive: 216 },
  xxhdpi: { launcher: 144, adaptive: 324 },
  xxxhdpi: { launcher: 192, adaptive: 432 },
};
for (const [density, sizes] of Object.entries(densities)) {
  const dir = path.join(androidRes, `mipmap-${density}`);
  const launcher = await (await squareIcon(sizes.launcher)).toBuffer();
  await sharp(launcher).toFile(path.join(dir, "ic_launcher.png"));
  const roundInner = Math.round(sizes.launcher * 0.6);
  const roundIcon = await (await squareIcon(roundInner)).toBuffer();
  const roundOffset = Math.round((sizes.launcher - roundInner) / 2);
  await sharp({
    create: { width: sizes.launcher, height: sizes.launcher, channels: 3, background: "#ffffff" },
  })
    .composite([{ input: roundIcon, left: roundOffset, top: roundOffset }])
    .png()
    .toFile(path.join(dir, "ic_launcher_round.png"));
  await sharp({
    create: { width: sizes.adaptive, height: sizes.adaptive, channels: 3, background: "#ffffff" },
  })
    .png()
    .toFile(path.join(dir, "ic_launcher_background.png"));
  const inner = Math.round(sizes.adaptive * 0.7);
  const fgIcon = await (await squareIcon(inner)).toBuffer();
  const offset = Math.round((sizes.adaptive - inner) / 2);
  await sharp({
    create: {
      width: sizes.adaptive,
      height: sizes.adaptive,
      channels: 4,
      background: { r: 255, g: 255, b: 255, alpha: 0 },
    },
  })
    .composite([{ input: fgIcon, left: offset, top: offset }])
    .png()
    .toFile(path.join(dir, "ic_launcher_foreground.png"));
}
console.log("generated");
