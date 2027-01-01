const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { test } = require("node:test");
const { Goals } = require("./goals.cjs");

test("each goal tells once when near and once when over", () => {
  const told = [];
  const prefs = { now: { parental: true, notices: true, goals: [{ id: "a" }], useful: [], warned: {} }, save(c) { Object.assign(this.now, c); } };
  let alarm = null;
  const sums = { neededFrom: () => 0, measure: () => ({ alarm }), notice: (g, p) => `${g.id} ${p.alarm.state}` };
  const goals = new Goals({ history: Object.assign(new EventEmitter(), { from: () => [] }), prefs, sums, tell: (n) => told.push(n) });
  const at = (key, state) => { alarm = state ? { key, state } : null; goals.go(); };
  at(1, "near"); at(1, "near"); at(1, "over"); at(1, "over"); at(1, "near"); at(0, ""); at(1, "over"); at(2, "near");
  assert.deepEqual(told, ["a near", "a over", "a near"]);
  prefs.now.notices = false;
  at(2, "over");
  prefs.now.notices = true;
  at(2, "over");
  alarm = { key: 3, state: "over" };
  goals.go(true);
  goals.go();
  assert.equal(told.length, 3);
  prefs.now.goals = [];
  goals.go();
  assert.deepEqual(prefs.now.warned, {});
});

test("only goals that act, and were not let go, reach the engine, and only when something changes", () => {
  const sent = [];
  let changes = 0, alive = true;
  const prefs = { now: { parental: true, goals: [{ id: "a", acts: true }, { id: "b" }], useful: [], freed: {} } };
  const sums = { neededFrom: () => 0, holds: (list) => list.map((g) => ({ goal: g.id, tv: "", profile: "", video_id: "" })) };
  const goals = new Goals({ history: Object.assign(new EventEmitter(), { from: () => [] }), prefs, sums, stop: (h) => alive && sent.push(h.length), changed: () => { changes += 1; }, now: () => 100 });
  goals.act([]); goals.act();
  assert.deepEqual([sent, goals.holding, changes], [[1], ["a"], 1]);
  prefs.now.freed = { a: 101 };
  goals.act(); goals.act();
  prefs.now.freed = { a: 100 };
  goals.act();
  assert.deepEqual([sent, changes], [[1, 0, 1], 3]);
  // What was watched tells it too, without waiting for the next news.
  prefs.now.freed = { a: 101 };
  goals.history.emit("change");
  prefs.now.freed = {};
  goals.history.emit("change");
  assert.deepEqual(sent.splice(3), [0, 1]);
  clearTimeout(goals.timer);
  // Another engine knows nothing, and one that is away is told later.
  goals.fresh();
  alive = false; goals.act(); alive = true; goals.act();
  prefs.now.parental = false;
  goals.act();
  assert.deepEqual(sent, [1, 0, 1, 1, 0]);
});
