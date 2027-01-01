// Tells, once each, when a goal is near, over or met, and has the engine stop what the
// goals that act do not allow. `sums` is `src/goals.ts`.
const WAIT_MS = 10e3;

class Goals {
  constructor({ history, prefs, sums, tell, stop, changed, now = Date.now }) {
    Object.assign(this, { history, prefs, sums, tell, stop, changed, now });
    /** The goals that stop something now. */
    this.holding = [];
    this.runs = new Map();
    this.beats = [];
    this.fresh();
    // The time watched comes after the news of the TV, and may be what crosses a limit.
    history.on("change", () => { this.act(); this.timer ??= setTimeout(() => { this.timer = null; this.go(); }, WAIT_MS); });
  }

  /** `quiet` takes note of how things are, without telling. */
  go(quiet = false) {
    const { parental, notices, goals, useful, warned } = this.prefs.now;
    if (!parental || this.ended) return;
    const at = this.now();
    const all = goals.length ? this.history.from(this.sums.neededFrom(at)) : [];
    const next = {};
    for (const goal of goals) {
      const progress = this.sums.measure(goal, all, at, useful);
      const old = warned[goal.id];
      const { key, state } = progress.alarm ?? {};
      // Nothing now, or already over in this period: what was told stays told.
      if (!state || old === `${key} over`) { if (old) next[goal.id] = old; continue; }
      next[goal.id] = `${key} ${state}`;
      if (!quiet && notices && next[goal.id] !== old) this.tell(this.sums.notice(goal, progress));
    }
    if (JSON.stringify(next) !== JSON.stringify(warned)) try { this.prefs.save({ warned: next }); } catch {}
  }

  /** Another engine, which starts with nothing to stop. */
  fresh() { this.sent = "[]"; }

  /** What to stop, at each news of the TVs or change of the goals. */
  act(beats = this.beats) {
    if (this.ended) return;
    this.beats = beats;
    const { parental, goals, useful, freed } = this.prefs.now;
    const at = this.now();
    const acting = parental ? goals.filter((g) => g.acts && !(freed[g.id] > at)) : [];
    const list = acting.length ? this.sums.holds(acting, this.history.from(this.sums.neededFrom(at)), at, useful, beats, this.runs) : [];
    const text = JSON.stringify(list);
    if (text !== this.sent && this.stop(list.map(({ goal, ...hold }) => hold))) this.sent = text;
    const holding = [...new Set(list.map((h) => h.goal))];
    if (holding.join() === this.holding.join()) return;
    this.holding = holding;
    this.changed();
  }

  end() { this.ended = true; clearTimeout(this.timer); }
}

module.exports = { Goals };
