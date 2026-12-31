const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { Prefs } = require("./prefs.cjs");

test("o que foi escolhido volta, e o que é estranho não entra", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pipa-"));
  const file = path.join(dir, "dados", "preferencias.json");
  new Prefs(file).save({ dark: true, period: 30, page: "tvs", radius: "torto", outro: 1, board: { x: 1 } });
  const again = new Prefs(file).now;
  assert.deepEqual([again.dark, again.period, again.page, again.radius, again.outro, again.board], [true, 30, "tvs", "soft", undefined, null]);
  fs.writeFileSync(file, "{quebrado");
  assert.equal(new Prefs(file).now.dark, false);
  fs.rmSync(dir, { recursive: true });
});
