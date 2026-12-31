// Puts the windows, the engine and Electron together in a folder with Pipa.exe.
// Usage: node scripts/package.mjs <folder with Engine.exe> <output folder>
import { packager } from "@electron/packager";
import fs from "node:fs/promises";
import path from "node:path";

const [engine, out] = process.argv.slice(2);
const here = path.join(import.meta.dirname, "..");
const root = path.join(here, "..", "..");
const icon = path.join(root, "packages", "brand", "pipa.ico");
const LANGS = new Set(["pt-BR.pak", "en-US.pak"]);
// The built windows are self-contained: only these parts go in.
const PARTS = /^\/(electron(\/(?!.*(\.test\.|\.ps1)).*)?|dist(\/.*)?|package\.json)$/;

const [made] = await packager({
  dir: here, out, name: "Pipa", platform: "win32", arch: "x64", overwrite: true, asar: true, prune: false, icon,
  ignore: (file) => file !== "" && !PARTS.test(file.replaceAll("\\", "/")),
  extraResource: [path.join(engine, "Engine.exe"), path.join(root, "packages", "link", "remote.ps1"), path.join(here, "electron", "swap.ps1"), icon],
  win32metadata: { FileDescription: "Pipa", ProductName: "Pipa" },
});
const locales = path.join(made, "locales");
for (const name of await fs.readdir(locales)) if (!LANGS.has(name)) await fs.rm(path.join(locales, name));
console.log(made);
