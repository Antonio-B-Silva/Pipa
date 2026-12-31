// Junta a tela, o motor e o Electron em uma pasta com o Pipa.exe.
// Uso: node empacotar.mjs <pasta com o Motor.exe> <pasta de saída>
import { packager } from "@electron/packager";
import fs from "node:fs/promises";
import path from "node:path";

const [motor, out] = process.argv.slice(2);
const here = import.meta.dirname;
const root = path.join(here, "..");
const LANGS = new Set(["pt-BR.pak", "en-US.pak"]);
// O pacote já traz a tela montada: só estas partes entram.
const PARTS = /^\/(electron(\/(?!.*\.test\.).*)?|dist(\/.*)?|package\.json)$/;

const [made] = await packager({
  dir: here, out, name: "Pipa", platform: "win32", arch: "x64", overwrite: true, asar: true, prune: false,
  icon: path.join(root, "marca", "pipa.ico"),
  ignore: (file) => file !== "" && !PARTS.test(file.replaceAll("\\", "/")),
  extraResource: [path.join(motor, "Motor.exe"), path.join(root, "linha", "controle.ps1"), path.join(root, "marca", "pipa.ico")],
  win32metadata: { FileDescription: "Pipa", ProductName: "Pipa" },
});
const locales = path.join(made, "locales");
for (const name of await fs.readdir(locales)) if (!LANGS.has(name)) await fs.rm(path.join(locales, name));
console.log(made);
