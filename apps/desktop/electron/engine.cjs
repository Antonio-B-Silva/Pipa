// The Blood engine: follows the TVs and says one line of JSON at a time.
const { spawn } = require("node:child_process");
const { EventEmitter } = require("node:events");
const fs = require("node:fs");

const ACTS = new Set(["play", "pause", "next", "video", "block", "allow", "swap", "forget", "ban", "unban", "mode", "master", "pair", "screen", "remote", "unlink"]);
const TEXTS = ["tv", "video_id", "title", "channel", "channel_id", "mode", "code", "screen_id", "ip"];
/** After this many failed starts in a row it is not coming back by itself. */
const TRIES = 4;

class Engine extends EventEmitter {
  /** The program, the folder that holds `data/` and the script that presses the TV's
      remote. */
  constructor(exe, home, remote) {
    super();
    Object.assign(this, { exe, home, remote });
    this.ending = false;
    this.wait = 1000;
    this.fails = 0;
    // The latest news, for a window that opens later.
    this.last = null;
    this.start();
  }

  start() {
    const child = spawn(this.exe, [], { cwd: this.home, env: { ...process.env, PIPA_REMOTE: this.remote }, windowsHide: true, stdio: ["pipe", "pipe", "ignore"] });
    this.child = child;
    let gone = false;
    const lost = () => {
      if (gone) return;
      gone = true;
      this.child = null;
      this.last = null;
      if (this.ending) return this.emit("ended");
      // Without the engine nothing is blocked: the window says so while it comes back.
      this.fails += 1;
      this.emit("line", this.down());
      setTimeout(() => this.ending || this.start(), this.wait);
      this.wait = Math.min(this.wait * 2, 30000);
    };
    child.on("error", lost);
    child.on("exit", lost);
    child.stdin.on("error", () => {});
    let rest = "";
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (text) => {
      const lines = (rest + text).split("\n");
      rest = lines.pop();
      for (const line of lines) {
        let said;
        try { said = JSON.parse(line); } catch { continue; }
        if (said.kind === "news") { this.last = said; this.wait = 1000; this.fails = 0; }
        this.emit("line", said);
      }
    });
  }

  /** An antivirus may take the engine away: then only the user can bring it back. */
  down() { return { kind: "down", stuck: this.fails >= TRIES || !fs.existsSync(this.exe) }; }

  said() { return this.last ?? (this.fails ? this.down() : null); }

  ask(order) {
    if (!this.child || !order || !ACTS.has(order.act)) return false;
    const clean = { act: order.act, for_kids: order.for_kids === true };
    for (const k of TEXTS) clean[k] = String(order[k] ?? "").slice(0, 300);
    this.write(clean);
    return true;
  }

  /** Forgets the viewings that started before then. */
  erase(before_ms) { if (this.child) this.write({ act: "erase", before_ms }); }

  /** All that the goals stop from now on. False without an engine. */
  hold(holds) {
    if (!this.child) return false;
    this.write({ act: "hold", holds });
    return true;
  }

  /** The address of a TV changed. */
  move(tv, ip) { if (this.child) this.write({ act: "move", tv, ip }); }

  write(order) { this.child.stdin.write(JSON.stringify(order) + "\n"); }

  // Closing its input asks it to stop; only insist if it stays.
  end() {
    this.ending = true;
    if (!this.child) return Promise.resolve();
    const child = this.child;
    return new Promise((done) => {
      const timer = setTimeout(() => { child.kill(); done(); }, 6000);
      this.once("ended", () => { clearTimeout(timer); done(); });
      child.stdin.end();
    });
  }
}

module.exports = { Engine };
