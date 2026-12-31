// As preferências, em um arquivo só. O que vier estranho dele ou da tela não entra.
const fs = require("node:fs");
const path = require("node:path");

const one = (...all) => (v) => all.includes(v);
const flag = one(true, false);
const number = Number.isFinite;
const KNOWN = {
  original: [false, flag], dark: [false, flag], radius: ["soft", one("sharp", "subtle", "soft")], motion: ["full", one("full", "reduced", "none")],
  density: ["default", one("compact", "default", "comfortable")], text: ["default", one("default", "large", "larger")], contrast: ["default", one("default", "more")],
  cover: [false, (v) => typeof v === "boolean"],
  sub: ["", (v) => typeof v === "string" && v.length < 100],
  page: ["inicio", one("inicio", "videos", "regras", "tvs", "config")], period: [7, one(7, 30)], profile: ["", one("", "kids", "normal")], tv: ["", (v) => typeof v === "string" && v.length < 100], narrow: [false, flag],
  pinned: [false, flag], at: [null, (v) => v === null || (number(v?.right) && number(v?.bottom))],
  board: [null, (v) => v === null || ["x", "y", "width", "height"].every((k) => number(v?.[k]))], full: [false, flag],
  // Já soube que fechar não é sair.
  told: [false, flag],
};

const clean = (o) => Object.fromEntries(Object.entries(o ?? {}).filter(([k, v]) => Object.hasOwn(KNOWN, k) && KNOWN[k][1](v)));

class Prefs {
  constructor(file) {
    this.file = file;
    this.now = Object.fromEntries(Object.entries(KNOWN).map(([k, [first]]) => [k, first]));
    try { Object.assign(this.now, clean(JSON.parse(fs.readFileSync(file, "utf8")))); } catch {}
  }

  // Grava ao lado e troca de nome: uma queda no meio não estraga o arquivo.
  save(change) {
    Object.assign(this.now, clean(change));
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.writeFileSync(`${this.file}.novo`, JSON.stringify(this.now));
    fs.renameSync(`${this.file}.novo`, this.file);
  }
}

module.exports = { Prefs };
