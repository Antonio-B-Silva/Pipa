const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { clearAll } = require("./cleanup.cjs");
const { History, since } = require("./history.cjs");
const { Shorts } = require("./shorts.cjs");

const folder = (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pipa-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
};
const seen = (started_ms, more = {}) => ({ tv: "Quarto", video_id: "aaaaaaaaaaa", title: "T", channel: "C", channel_id: "c", url: "u", started_ms, watched_ms: 1000, note: "", profile: "kids", duration_ms: 0, ...more });

test("a viewing that goes on is one row, and never loses what was known", (t) => {
  const h = new History(folder(t));
  const heard = [];
  h.on("change", (rows) => heard.push(...rows));
  h.add([seen(10, { note: "blocked" })]);
  h.add([seen(10, { watched_ms: 5000, title: "", profile: "" })]);
  assert.equal(h.all().length, 1);
  assert.deepEqual({ ...h.all()[0] }, { tv: "Quarto", started_ms: 10, watched_ms: 5000, note: "blocked", profile: "kids", video_id: "aaaaaaaaaaa", title: "T", channel: "C", channel_id: "c", duration_ms: 0, short: null, category: null });
  assert.equal(heard.length, 2);
  h.close();
});

test("the old history comes in once, and only then its file goes", (t) => {
  const dir = folder(t);
  const old = path.join(dir, "history.json");
  fs.writeFileSync(old, JSON.stringify([seen(1), seen(2, { video_id: "bbbbbbbbbbb" })]));
  const h = new History(dir);
  assert.equal(h.all().length, 2);
  assert.equal(fs.existsSync(old), false);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, "recent.json"), "utf8")).length, 2);
  h.close();
  const again = new History(dir);
  assert.equal(again.all().length, 2);
  again.close();
});

test("an old history that cannot be read stays where it is", (t) => {
  const dir = folder(t);
  fs.writeFileSync(path.join(dir, "history.json"), "[{");
  const h = new History(dir);
  assert.equal(h.all().length, 0);
  assert.ok(fs.existsSync(path.join(dir, "history.json")));
  h.close();
});

test("what was erased does not come back from the engine", (t) => {
  const h = new History(folder(t));
  h.add([seen(1), seen(50, { video_id: "bbbbbbbbbbb" })]);
  assert.equal(h.erase(50), 1);
  h.add([seen(1)]);
  assert.deepEqual(h.all().map((e) => e.started_ms), [50]);
  assert.deepEqual(h.unknown(), ["bbbbbbbbbbb"]);
  h.close();
});

test("a damaged database is put aside and Pipa goes on", (t) => {
  const dir = folder(t);
  fs.writeFileSync(path.join(dir, "pipa.db"), "this is not a database at all, not even close to one");
  const h = new History(dir);
  assert.equal(h.damaged, true);
  h.add([seen(1)]);
  assert.equal(h.all().length, 1);
  assert.ok(fs.readdirSync(dir).some((name) => name.startsWith("pipa.db.damaged-")));
  h.close();
});

test("a long video is not a Short, and the others are asked about", async (t) => {
  const h = new History(folder(t));
  h.add([seen(1, { duration_ms: 600000 }), seen(2, { video_id: "bbbbbbbbbbb", duration_ms: 40000 })]);
  const asked = [];
  const told = new Promise((done) => h.on("change", done));
  const shorts = new Shorts(h, async (id) => { asked.push(id); return true; });
  await told;
  shorts.end();
  assert.deepEqual(asked, ["bbbbbbbbbbb"]);
  assert.deepEqual(h.all().map((e) => e.short), [false, true]);
  h.close();
});

test("starting over erases only what Pipa wrote", async (t) => {
  const dir = folder(t);
  const h = new History(dir);
  h.close();
  for (const name of ["rules.json", "mine.txt"]) fs.writeFileSync(path.join(dir, name), "x");
  await clearAll(dir, { clearCache: async () => {}, clearStorageData: async () => {} });
  assert.deepEqual(fs.readdirSync(dir), ["mine.txt"]);
});

test("the days to keep become a moment, and zero keeps everything", () => {
  assert.equal(since(0), 0);
  assert.equal(since(30, 31 * 864e5), 864e5);
});
