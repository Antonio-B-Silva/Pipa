const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { Reports } = require("./reports.cjs");

const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), "pipa-"));

test("a spreadsheet goes where the person says, and a name cannot leave the folder", async () => {
  const d = dir(), asked = [];
  const r = new Reports({ where: (o) => { asked.push(o.name); return path.join(d, "a.csv"); } });
  assert.deepEqual(await r.save({ kind: "csv", name: "..\\..\\x:y", text: "é;1" }), { how: "saved", name: "a.csv" });
  assert.deepEqual([asked[0], fs.readFileSync(path.join(d, "a.csv"), "utf8")], ["..-..-x-y.csv", "é;1"]);
  r.where = () => null;
  assert.equal((await r.save({ kind: "csv", name: "x", text: "" })).how, "canceled");
  r.where = () => { throw Object.assign(new Error(), { code: "EBUSY" }); };
  assert.equal((await r.save({ kind: "csv", name: "x", text: "" })).how, "locked");
  assert.equal((await r.save({ kind: "exe", name: "x" })).how, "failed");
  fs.rmSync(d, { recursive: true });
});

test("a PDF waits for the page, one at a time, and its window always goes away", async () => {
  const d = dir();
  let gone = 0;
  const open = () => ({ webContents: { printToPDF: async () => Buffer.from("%PDF") }, isDestroyed: () => false, destroy: () => { gone += 1; } });
  const r = new Reports({ where: () => path.join(d, "a.pdf"), open, late: 50 });
  const first = r.save({ kind: "pdf", name: "a", job: { tv: "Sala" } });
  assert.equal((await r.save({ kind: "pdf", name: "a", job: {} })).how, "failed");
  assert.equal(r.sheet.job.tv, "Sala");
  r.sheet.go();
  assert.equal((await first).how, "saved");
  assert.equal((await r.save({ kind: "pdf", name: "a", job: {} })).how, "failed");
  assert.deepEqual([gone, r.sheet, r.busy], [2, null, false]);
  fs.rmSync(d, { recursive: true });
});
