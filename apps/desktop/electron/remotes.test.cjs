const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { Remotes } = require("./remotes.cjs");

/** A home with the TV "Quarto" at .5, as Pipa knows it; `there` is what is really at each address. */
function home(t, there) {
  const data = fs.mkdtempSync(path.join(os.tmpdir(), "pipa-"));
  t.after(() => fs.rmSync(data, { recursive: true, force: true }));
  fs.writeFileSync(path.join(data, "tvs.json"), '[{"name":"Quarto","screen_id":"screen-a"}]');
  fs.writeFileSync(path.join(data, "remotes.json"), '[{"tv":"Quarto","ip":"192.168.0.5","token":"1","pin":"AB"}]');
  const seen = { moved: [], told: [], scans: 0, at: 0 };
  const remotes = new Remotes({
    data, now: () => seen.at,
    screenOf: async (ip) => there[ip] ?? null,
    scan: async () => { seen.scans += 1; return Object.keys(there).map((ip) => ({ ip })); },
    move: (...a) => seen.moved.push(a), tell: (tv) => seen.told.push(tv),
  });
  return { seen, see: (more = {}) => remotes.watch([{ tv: "Quarto", remote: true, state: "playing", trouble: "", ...more }]) };
}

test("a TV at another address is found, and never mistaken for its neighbor", async (t) => {
  const { seen, see } = home(t, { "192.168.0.5": "screen-b", "192.168.0.9": "screen-a" });
  await see();
  assert.deepEqual(seen.moved, [["Quarto", "192.168.0.9"]]);
  assert.deepEqual(seen.told, []);
});

test("a TV in its place is asked once each time it comes on", async (t) => {
  const { seen, see } = home(t, { "192.168.0.5": "screen-a" });
  await see();
  await see();
  assert.deepEqual([seen.scans, seen.moved], [0, []]);
});

test("a TV that does not obey is told once until it obeys or goes off", async (t) => {
  const { seen, see } = home(t, { "192.168.0.5": "screen-a" });
  await see();
  await see({ trouble: "denied" });
  await see({ trouble: "denied" });
  assert.deepEqual(seen.told, ["Quarto"]);
  await see();
  await see({ trouble: "denied" });
  assert.equal(seen.told.length, 2);
  await see({ state: "off" });
  await see({ trouble: "denied" });
  assert.equal(seen.told.length, 3);
});

test("a TV nowhere to be found is not looked for all the time", async (t) => {
  const { seen, see } = home(t, {});
  await see();
  await see();
  assert.equal(seen.scans, 1);
  seen.at = 61e3;
  await see();
  assert.equal(seen.scans, 2);
});

test("a TV without the remote is left alone", async (t) => {
  const { seen, see } = home(t, {});
  await see({ remote: false });
  assert.equal(seen.scans, 0);
});
