// Keeps the remote of each TV within reach. The router may give a TV another address, and
// without the remote nothing is paused on YouTube for kids.
const fs = require("node:fs");
const path = require("node:path");

/** A TV that was not found is looked for again after this. */
const AGAIN_MS = 60e3;

class Remotes {
  /** `data` is the folder of the engine's files. `tell` hears the name of a TV that did
      not obey and was not fixed. */
  constructor({ data, scan, screenOf, move, tell, now = Date.now }) {
    Object.assign(this, { data, scan, screenOf, move, tell, now });
    // By TV: `right`, the address was checked since it came on; `next`, when to look again.
    this.known = new Map();
  }

  /** Looks at each TV when it comes on and when a press of its remote fails. */
  watch(beats) {
    return Promise.all(beats.filter((b) => b.remote).map((b) => this.see(b)));
  }

  async see({ tv, state, trouble }) {
    if (["off", "away"].includes(state)) return void this.known.delete(tv);
    const k = this.known.get(tv) ?? { right: false, next: 0, trouble: "", told: false };
    this.known.set(tv, k);
    if (trouble && !k.trouble) Object.assign(k, { right: false, next: 0 });
    k.trouble = trouble;
    if (!trouble) k.told = false;
    if (k.busy) return;
    if (!k.right && this.now() >= k.next) {
      k.busy = true;
      try { k.right = await this.check(tv); } catch { k.right = false; }
      k.busy = false;
      k.next = this.now() + AGAIN_MS;
      // At the new address, the engine tries again by itself.
      if (k.right === "moved") return;
    }
    if (k.trouble && !k.told) { k.told = true; this.tell(tv); }
  }

  /** Whether the TV is where it was. The id of the screen in YouTube tells which one it is:
      two Samsung TVs show the same certificate. */
  async check(tv) {
    const read = (name) => JSON.parse(fs.readFileSync(path.join(this.data, name), "utf8"));
    const remote = read("remotes.json").find((r) => r.tv === tv);
    const id = read("tvs.json").find((t) => t.name === tv)?.screen_id;
    if (!remote || !id) return false;
    if ((await this.screenOf(remote.ip)) === id) return true;
    for (const { ip } of await this.scan()) {
      if (ip === remote.ip || (await this.screenOf(ip)) !== id) continue;
      this.move(tv, ip);
      return "moved";
    }
    return false;
  }
}

module.exports = { Remotes };
