// Tells, through Windows, about sensitive words in what plays and about a day far from the
// usual. `sums` is `src/alerts.ts`.
const DAY = 864e5;
const WAIT_MS = 10e3;
/** What started before this is no news: it came with the history, or Pipa was closed. */
const NEWS_MS = 30 * 6e4;
/** One notice of words at a time: what comes in between goes together in the next. */
const PAUSE_MS = 10 * 6e4;
/** The same video, or the same kind of change, only tells again after this. */
const AGAIN_MS = 7 * DAY;

class Alerts {
  constructor({ history, prefs, sums, tell, now = Date.now }) {
    Object.assign(this, { history, prefs, sums, tell, now, rest: 0 });
    history.on("change", () => this.soon(WAIT_MS));
  }

  soon(ms) { this.timer ??= setTimeout(() => { this.timer = null; this.go(); }, ms); }

  /** `quiet` takes note of how things are, without telling. */
  go(quiet = false) {
    const { parental, notices, topics, muted, words, sudden, alerted } = this.prefs.now;
    if (!parental || this.ended) return;
    const { sums } = this, at = this.now();
    const told = Object.fromEntries(Object.entries(alerted).filter(([, ms]) => ms > at - AGAIN_MS));
    const silent = quiet || !notices;

    // What Pipa cut did not get to be watched. A goal pauses what was already on.
    const fresh = sums.found(this.history.from(at - NEWS_MS), { topics, muted, words })
      .filter(({ e }) => (!e.note || e.note === "goal") && !told[e.video_id]);
    if (fresh.length && !silent && at < this.rest) this.soon(this.rest - at);
    else if (fresh.length) {
      const last = new Map(fresh.map((f) => [f.e.video_id, f]));
      for (const id of last.keys()) told[id] = at;
      if (!silent) { this.rest = at + PAUSE_MS; this.tell(sums.wordNotice([...last.values()].reverse())); }
    }

    const today = sums.dayOf(at);
    const key = (c) => `${c.kind} ${c.tv} ${c.profile}`;
    const odd = (sudden ? sums.changes(this.history.from(sums.neededFrom(at)), today, today) : []).filter((c) => !told[key(c)]);
    for (const change of odd) told[key(change)] = at;
    if (odd.length && !silent) this.tell(sums.changeNotice(odd));
    this.note(told);
  }

  /** The history went away, and with it what was told about it. */
  forget() { this.note({}); }

  note(alerted) {
    if (JSON.stringify(alerted) !== JSON.stringify(this.prefs.now.alerted)) try { this.prefs.save({ alerted }); } catch {}
  }

  end() { this.ended = true; clearTimeout(this.timer); }
}

module.exports = { Alerts };
