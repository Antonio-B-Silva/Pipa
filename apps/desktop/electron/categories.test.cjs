const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const test = require("node:test");
const { Categories, lengthOf } = require("./categories.cjs");
const { History } = require("./history.cjs");

const KEY = "chave-inventada-para-teste";
const seen = (video_id, started_ms) => ({ tv: "Quarto", video_id, title: "T", channel: "C", channel_id: "c", started_ms, watched_ms: 1000, note: "", profile: "", duration_ms: 0 });
const safe = { isEncryptionAvailable: () => true, encryptString: (s) => Buffer.from(s).reverse(), decryptString: (b) => Buffer.from(b).reverse().toString() };
const reply = (status, items = []) => ({ status, ok: status === 200, json: async () => ({ items }) });

function setup(t, fetch) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pipa-"));
  const history = new History(dir);
  const file = path.join(dir, "youtube.key");
  const made = [];
  const make = () => { const c = new Categories(history, { file, safe, fetch, wanted: () => true }); made.push(c); return c; };
  t.after(() => { made.forEach((c) => c.end()); history.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  return { history, file, make };
}

test("lengths as YouTube writes them", () => {
  assert.deepEqual(["PT45S", "PT1H2M3S", "P1DT1S", "P0D", undefined].map(lengthOf), [45e3, 3723e3, 86401e3, 0, 0]);
});

test("with a key, videos get their category and length, and those gone get none", async (t) => {
  const asked = [];
  const { history, file, make } = setup(t, async (url, { headers }) => { asked.push([url, headers["x-goog-api-key"]]); return reply(200, [{ id: "aaaaaaaaaaa", snippet: { categoryId: "27" }, contentDetails: { duration: "PT10M" } }]); });
  history.add([seen("aaaaaaaaaaa", 1), seen("bbbbbbbbbbb", 2)]);
  const c = make();
  assert.equal(asked.length, 0);
  const done = new Promise((go) => history.on("change", go));
  await c.use(KEY);
  await done;
  assert.deepEqual(history.all().map((e) => [e.category, e.duration_ms, e.short]), [[27, 600e3, false], [0, 0, null]]);
  assert.ok(asked.every(([url, key]) => key === KEY && !url.includes(KEY)));
  assert.equal(fs.readFileSync(file, "utf8").includes(KEY), false);
  assert.equal(make().key, KEY);
  await c.use("");
  assert.deepEqual([c.state, fs.existsSync(file)], ["none", false]);
});

test("a wrong key is not kept", async (t) => {
  const { file, make } = setup(t, async () => reply(400));
  const c = make();
  await c.use(KEY);
  assert.deepEqual([c.state, c.key, fs.existsSync(file)], ["bad", "", false]);
});

test("a history from 0.4.0 gains the category and loses nothing", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pipa-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const first = new History(dir);
  first.add([seen("aaaaaaaaaaa", 1)]);
  first.close();
  const db = new DatabaseSync(path.join(dir, "pipa.db"));
  db.exec("ALTER TABLE videos DROP COLUMN category; PRAGMA user_version = 1");
  db.close();
  const again = new History(dir);
  assert.deepEqual([again.damaged, again.all().length, again.all()[0].category], [undefined, 1, null]);
  again.close();
});
