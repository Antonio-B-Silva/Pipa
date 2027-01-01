const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { test } = require("node:test");
const { Alerts } = require("./alerts.cjs");

const MIN = 6e4;
function home() {
  const o = { told: [], at: 1e12, list: [], odd: [] };
  o.prefs = { now: { parental: true, notices: true, topics: [], muted: [], words: [], sudden: true, alerted: {} }, save(c) { Object.assign(this.now, c); } };
  const sums = { found: (all) => all, dayOf: () => 1, neededFrom: () => 0, changes: () => o.odd, wordNotice: (l) => l.map((f) => f.e.video_id).join(), changeNotice: (l) => l.map((c) => c.kind).join() };
  o.alerts = new Alerts({ history: Object.assign(new EventEmitter(), { from: () => o.list }), prefs: o.prefs, sums, tell: (n) => o.told.push(n), now: () => o.at });
  o.see = (id, note = "") => { o.list = [...o.list, { e: { video_id: id, note } }]; o.alerts.go(); };
  return o;
}

test("each video tells once, and those that come too soon go together later", () => {
  const o = home();
  o.see("a"); o.see("a"); o.see("b"); o.see("c"); o.see("cut", "blocked"); o.see("held", "goal");
  assert.deepEqual(o.told, ["a"]);
  o.at += 10 * MIN;
  o.alerts.go(); o.alerts.go();
  assert.deepEqual(o.told, ["a", "held,c,b"]);
  o.alerts.end();
});

test("a change tells once a week, and nothing is told with the notices off or right after choosing", () => {
  const o = home();
  o.odd = [{ kind: "time", tv: "Quarto", profile: "kids" }, { kind: "hour", tv: "Quarto", profile: "kids" }];
  o.alerts.go(); o.alerts.go();
  assert.deepEqual(o.told, ["time,hour"]);
  o.at += 8 * 864e5;
  o.prefs.now.notices = false;
  o.see("a");
  o.prefs.now.notices = true;
  o.list = []; o.see("a");
  assert.deepEqual(o.told, ["time,hour"]);
  o.list = [{ e: { video_id: "b", note: "" } }];
  o.alerts.go(true); o.alerts.go();
  assert.deepEqual(o.told, ["time,hour"]);
  o.alerts.forget();
  assert.deepEqual(o.prefs.now.alerted, {});
  o.alerts.end();
});
