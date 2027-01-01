// The category and the length of each video, from YouTube's own data service. It takes a
// key, free, which the person brings: without one nothing is asked.
const { EventEmitter } = require("node:events");
const fs = require("node:fs");

const ADDRESS = "https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=";
/** The most videos YouTube describes at once. */
const MOST = 50;
const PAUSE_MS = 1000;
const RETRY_MS = 5 * 60e3;
/** The limit for one day resets once a day: no use insisting. */
const REST_MS = 6 * 3600e3;
/** The first video on YouTube, to try a key when there is nothing else to ask. */
const ANY = "jNQXAC9IVRw";

/** "PT1H2M3S" in milliseconds; a live broadcast has none. */
function lengthOf(text) {
  const [, d = 0, h = 0, m = 0, s = 0] = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(text ?? "") ?? [];
  return ((+d * 24 + +h) * 60 + +m) * 60e3 + +s * 1e3;
}

/** `none` without a key, `looking`, `ok`, `bad` for a wrong key, `refused` when YouTube
    does not serve it now and `offline`. Says "change" each time. */
class Categories extends EventEmitter {
  /** `safe` keeps the key so that only this Windows user can read it. */
  constructor(history, { file, safe, fetch, wanted }) {
    super();
    Object.assign(this, { history, file, safe, fetch, wanted });
    this.key = this.read();
    this.state = this.key ? "ok" : "none";
    history.on("change", () => this.go());
    this.go();
  }

  read() {
    try { return this.safe.decryptString(fs.readFileSync(this.file)); } catch { return ""; }
  }

  /** Changes the key, or removes it when empty. A wrong one is not kept. */
  async use(key) {
    clearTimeout(this.timer);
    this.timer = null;
    this.key = "";
    fs.rmSync(this.file, { force: true });
    if (!key) return this.say("none");
    if (!/^[\w-]{20,100}$/.test(key)) return this.say("bad");
    this.say("looking");
    const { state } = await this.ask([ANY], key);
    if (state === "bad" || this.ended) return this.say(state);
    if (!this.safe.isEncryptionAvailable()) return this.say("unsaved");
    try { fs.writeFileSync(this.file, this.safe.encryptString(key)); } catch { return this.say("unsaved"); }
    this.key = key;
    this.say(state);
    this.go();
  }

  say(state) {
    if (state === this.state) return;
    this.state = state;
    this.emit("change");
  }

  /** What YouTube says about these videos. */
  async ask(ids, key) {
    try {
      const res = await this.fetch(ADDRESS + ids.join(","), { headers: { "x-goog-api-key": key }, credentials: "omit", signal: AbortSignal.timeout(15000) });
      if (res.status === 400) return { state: "bad" };
      if (!res.ok) return { state: res.status < 500 ? "refused" : "offline" };
      const found = new Map((await res.json()).items.map((v) => [v.id, v]));
      // Private or removed videos do not come back: they stay without a category.
      return { state: "ok", videos: ids.map((id) => ({ video_id: id, category: Number(found.get(id)?.snippet.categoryId) || 0, duration_ms: lengthOf(found.get(id)?.contentDetails.duration) })) };
    } catch { return { state: "offline" }; }
  }

  /** Asks about whatever is missing, whenever the history changes. */
  async go() {
    if (this.busy || this.timer || this.ended || !this.key || !this.wanted()) return;
    const ids = this.history.bare(MOST);
    if (!ids.length) return;
    this.busy = true;
    const { key } = this;
    const { state, videos } = await this.ask(ids, key);
    this.busy = false;
    if (this.ended) return;
    if (key !== this.key) return this.go();
    this.say(state);
    const wait = { ok: PAUSE_MS, offline: RETRY_MS }[state] ?? REST_MS;
    this.timer = setTimeout(() => { this.timer = null; this.go(); }, wait);
    if (videos) this.history.describe(videos);
  }

  end() { this.ended = true; clearTimeout(this.timer); }
}

module.exports = { Categories, lengthOf };
