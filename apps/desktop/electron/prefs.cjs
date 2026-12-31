// Preferences, in a single file. Anything odd in it or from a window stays out.
const fs = require("node:fs");
const path = require("node:path");

const one = (...all) => (v) => all.includes(v);
const flag = one(true, false);
const number = Number.isFinite;
const KNOWN = {
  original: [false, flag], dark: [false, flag], radius: ["soft", one("sharp", "subtle", "soft")], motion: ["full", one("full", "reduced", "none")],
  density: ["default", one("compact", "default", "comfortable")], text: ["default", one("default", "large", "larger")], contrast: ["default", one("default", "more")],
  cover: [false, flag],
  // Only look for new versions when asked to.
  updates: [false, flag],
  // For how many days the history stays; 0 is forever.
  keep: [0, one(0, 30, 90, 365)],
  sub: ["", (v) => typeof v === "string" && v.length < 100],
  page: ["home", one("home", "videos", "rules", "tvs", "settings")], period: [7, one(7, 30)], profile: ["", one("", "kids", "normal")], format: ["", one("", "video", "short")], tv: ["", (v) => typeof v === "string" && v.length < 100], narrow: [false, flag],
  pinned: [false, flag], at: [null, (v) => v === null || (number(v?.right) && number(v?.bottom))],
  board: [null, (v) => v === null || ["x", "y", "width", "height"].every((k) => number(v?.[k]))], full: [false, flag],
  // Already knows that closing is not quitting.
  told: [false, flag],
  // Already went through the first steps.
  welcomed: [false, flag],
};

const clean = (o) => Object.fromEntries(Object.entries(o ?? {}).filter(([k, v]) => Object.hasOwn(KNOWN, k) && KNOWN[k][1](v)));

class Prefs {
  constructor(file) {
    this.file = file;
    this.now = Object.fromEntries(Object.entries(KNOWN).map(([k, [first]]) => [k, first]));
    try { Object.assign(this.now, clean(JSON.parse(fs.readFileSync(file, "utf8")))); } catch {}
  }

  // Write beside it, then rename: a crash halfway does not ruin the file.
  save(change) {
    Object.assign(this.now, clean(change));
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.writeFileSync(`${this.file}.new`, JSON.stringify(this.now));
    fs.renameSync(`${this.file}.new`, this.file);
  }
}

module.exports = { Prefs };
