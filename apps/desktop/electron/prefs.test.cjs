const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { Prefs } = require("./prefs.cjs");

test("what was chosen comes back, and what is odd stays out", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pipa-"));
  const file = path.join(dir, "data", "preferences.json");
  new Prefs(file).save({ dark: true, period: 30, page: "tvs", radius: "crooked", metrics: ["hours", "odd"], agreed: [22, 7], other: 1, board: { x: 1 } });
  const again = new Prefs(file).now;
  assert.deepEqual([again.dark, again.period, again.page, again.radius, again.other, again.board, again.metrics.length, again.agreed], [true, 30, "tvs", "soft", undefined, null, 10, [22, 7]]);
  fs.writeFileSync(file, "{broken");
  assert.equal(new Prefs(file).now.dark, false);
  fs.rmSync(dir, { recursive: true });
});
