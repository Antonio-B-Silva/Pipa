// New versions, only for those who asked: found on GitHub, checked and left ready beside
// the current one. `swap.ps1` renames both folders while Pipa is closed.
const { spawn, spawnSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const { EventEmitter } = require("node:events");
const fs = require("node:fs");
const path = require("node:path");

const ZIP = "Pipa-windows-x64.zip";
const SOURCE = { latest: "https://api.github.com/repos/Antonio-B-Silva/Pipa/releases/latest", files: "https://github.com/Antonio-B-Silva/Pipa/releases/download" };

const parts = (v) => /^v?(\d+)\.(\d+)\.(\d+)$/.exec(v)?.slice(1).map(Number) ?? null;
/** Only a stable and higher version counts: an odd tag is never news. */
function newer(a, b) {
  const [x, y] = [parts(a), parts(b)];
  if (!x || !y) return false;
  const i = x.findIndex((n, at) => n !== y[at]);
  return i >= 0 && x[i] > y[i];
}

/** Electron treats an .asar as a folder; here it is just a file. */
function plain(fn) {
  const before = process.noAsar;
  process.noAsar = true;
  try { return fn(); } finally { process.noAsar = before; }
}
const erase = (dir) => plain(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }));

function unzip(zip, dir) {
  return new Promise((done, fail) => {
    const tar = spawn(path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe"), ["-xf", zip, "-C", dir], { windowsHide: true, stdio: "ignore" });
    tar.on("error", fail);
    tar.on("exit", (code) => (code === 0 ? done() : fail(new Error(`tar ${code}`))));
  });
}

class Updates extends EventEmitter {
  /** The program's folder, the swap script and the version in use. */
  constructor({ program, script, version, fetch, source = SOURCE }) {
    super();
    Object.assign(this, { program, script, version, fetch, source, dir: `${program}.new` });
    this.now = { step: "idle", version: "", part: 0 };
    const kept = this.kept();
    if (kept) this.now = { step: "ready", version: kept, part: 100 };
  }

  /** The version already downloaded, checked and unpacked, waiting for the swap. */
  kept() {
    try {
      const { version } = JSON.parse(fs.readFileSync(path.join(this.dir, "ready.json"), "utf8"));
      return newer(version, this.version) && fs.existsSync(path.join(this.dir, "Pipa", "Pipa.exe")) ? version : null;
    } catch { return null; }
  }

  say(step, change = {}) {
    this.now = { ...this.now, ...change, step };
    this.emit("change");
  }

  async look() {
    if (["looking", "loading", "ready"].includes(this.now.step)) return;
    this.say("looking");
    try {
      const got = await this.fetch(this.source.latest, { headers: { accept: "application/vnd.github+json" }, signal: AbortSignal.timeout(30000) });
      // With no published version GitHub answers 404: that is not a failure.
      if (got.status === 404) return this.say("none");
      if (!got.ok) throw new Error(`GitHub ${got.status}`);
      const { tag_name: tag } = await got.json();
      if (!newer(tag, this.version)) return this.say("none");
      this.say("loading", { version: tag.replace(/^v/, ""), part: 0 });
      await this.load(tag);
      this.say("ready", { part: 100 });
    } catch {
      this.say("failed");
    }
  }

  async load(tag) {
    erase(this.dir);
    fs.mkdirSync(this.dir, { recursive: true });
    const from = `${this.source.files}/${tag}`;
    const sums = await this.fetch(`${from}/SHA256SUMS.txt`, { signal: AbortSignal.timeout(30000) });
    const sum = sums.ok && (await sums.text()).split("\n").map((l) => l.trim().split(/\s+/)).find(([, name]) => name === ZIP)?.[0];
    if (!/^[0-9a-f]{64}$/.test(sum || "")) throw new Error("no checksum");

    const got = await this.fetch(`${from}/${ZIP}`, { signal: AbortSignal.timeout(30 * 60000) });
    if (!got.ok) throw new Error(`GitHub ${got.status}`);
    const all = Number(got.headers.get("content-length"));
    const zip = path.join(this.dir, ZIP);
    const hash = createHash("sha256");
    const file = await fs.promises.open(zip, "w");
    try {
      let size = 0;
      for await (const piece of got.body) {
        hash.update(piece);
        await file.writeFile(piece);
        size += piece.length;
        const part = all ? Math.floor((size / all) * 20) * 5 : 0;
        if (part > this.now.part && part < 100) this.say("loading", { part });
      }
    } finally { await file.close(); }
    if (hash.digest("hex") !== sum) { fs.rmSync(zip); throw new Error("checksum mismatch"); }

    await unzip(zip, this.dir);
    fs.rmSync(zip);
    if (!fs.existsSync(path.join(this.dir, "Pipa", "Pipa.exe"))) throw new Error("incomplete package");
    fs.writeFileSync(path.join(this.dir, "ready.json"), JSON.stringify({ version: tag.replace(/^v/, "") }));
  }

  /** Hands the swap to a script that waits for this program to quit. One attempt only. */
  swap(argument = "") {
    if (!this.kept()) return false;
    fs.rmSync(path.join(this.dir, "ready.json"));
    // Through "start": PowerShell launched directly dies with this program, and detached
    // it does not even begin.
    const run = `powershell.exe -NoProfile -ExecutionPolicy Bypass -File "${this.script}" -Program "${this.program}" -WaitFor ${process.pid}${argument && ` -Argument ${argument}`}`;
    return spawnSync("cmd.exe", ["/d", "/s", "/c", `"start "" /b ${run}"`], { cwd: path.dirname(this.program), windowsHide: true, windowsVerbatimArguments: true, stdio: "ignore" }).status === 0;
  }

  /** Once this version opened well, the previous one and the download are useless. */
  tidy() {
    try {
      erase(`${this.program}.previous`);
      if (this.now.step === "idle" || this.now.step === "none") erase(this.dir);
    } catch {}
  }
}

module.exports = { Updates, newer };
