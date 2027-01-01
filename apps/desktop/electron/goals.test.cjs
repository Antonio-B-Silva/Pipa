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
