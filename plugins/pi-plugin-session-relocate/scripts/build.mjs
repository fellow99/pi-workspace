import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const srcDir = join(root, "src");

rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, "src"), { recursive: true });

const topLevelFiles = ["index.js", "ui.js"];
for (const file of topLevelFiles) {
  cpSync(join(root, file), join(dist, file));
}
for (const file of readdirSync(srcDir)) {
  if (!file.endsWith(".js")) continue;
  cpSync(join(srcDir, file), join(dist, "src", file));
}

const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const manifest = pkg.PiDesktop ?? {};
for (const [key, value] of [
  ["node", manifest.node],
  ["ui", manifest.ui],
]) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`package.json#PiDesktop.${key} must point to a built module`);
  }
  const relativePath = value.replace(/^\.\//, "");
  if (!relativePath.startsWith("dist/")) {
    throw new Error(`package.json#PiDesktop.${key} must point under ./dist/: ${value}`);
  }
  const target = join(root, relativePath);
  if (!existsSync(target)) {
    throw new Error(`build output missing: ${relativePath}`);
  }
}

const copied = [
  ...topLevelFiles.map((file) => `dist/${file}`),
  ...readdirSync(join(dist, "src")).sort().map((file) => `dist/src/${file}`),
];
console.log(`[pi-plugin-session-relocate] build ok: ${copied.join(", ")}`);
