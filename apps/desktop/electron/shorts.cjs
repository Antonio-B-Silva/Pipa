// Finds out which videos are Shorts. The TV does not say, but YouTube does: the address
// of a Short answers, and that of any other video sends to the usual page.
const PAUSE_MS = 1500;
const RETRY_MS = 5 * 60e3;

/** Asks about one video: true, false, or null without a clear answer. */
function ask(net, id) {
  return new Promise((done) => {
    if (!/^[\w-]{11}$/.test(id)) return done(null);
    const req = net.request({ method: "HEAD", url: `https://www.youtube.com/shorts/${id}`, redirect: "manual", credentials: "omit" });
    const end = (answer) => { clearTimeout(timer); done(answer); req.abort(); };
    const timer = setTimeout(() => end(null), 8000);
    req.on("redirect", (_status, _method, to) => end(new URL(to).pathname === "/watch" ? false : null));
    req.on("response", (res) => end(res.statusCode === 200 ? true : null));
    req.on("error", () => end(null));
    req.end();
  });
}

/** Goes through the videos nobody knows about, one at a time, whenever the history
    changes. */
class Shorts {
  constructor(history, find) {
    Object.assign(this, { history, find });
    this.asked = new Set();
    this.busy = false;
    history.on("change", () => this.go());
    this.go();
  }

  async go() {
    if (this.busy || this.ended) return;
    this.busy = true;
    let wait = 0;
    for (;;) {
      const id = this.history.unknown().find((v) => !this.asked.has(v));
      if (!id) break;
      const short = await this.find(id);
      if (this.ended) return;
      // No answer is usually no internet: leave the others for later.
      if (short === null) { this.asked.add(id); wait = RETRY_MS; break; }
      this.history.tell(id, short);
      await new Promise((go) => { this.timer = setTimeout(go, PAUSE_MS); });
      if (this.ended) return;
    }
    if (wait) await new Promise((go) => { this.timer = setTimeout(go, wait); });
    this.busy = false;
    if (wait) this.go();
  }

  end() { this.ended = true; clearTimeout(this.timer); }
}

module.exports = { ask, Shorts };
