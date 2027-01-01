// Tells, once each, when a goal is near, over or met. `sums` is `src/goals.ts`.
const WAIT_MS = 10e3;

class Goals {
  constructor({ history, prefs, sums, tell, now = Date.now }) {
    Object.assign(this, { history, prefs, sums, tell, now });
    history.on("change", () => { this.timer ??= setTimeout(() => { this.timer = null; this.go(); }, WAIT_MS); });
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

  end() { this.ended = true; clearTimeout(this.timer); }
}

module.exports = { Goals };
