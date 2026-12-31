const assert = require("node:assert/strict");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { Engine } = require("./engine.cjs");

test("without its file, the engine says it is stuck instead of restarting forever", async () => {
  const engine = new Engine(path.join(os.tmpdir(), "no-such-engine.exe"), os.tmpdir(), "");
  const line = await new Promise((done) => engine.once("line", done));
  assert.deepEqual(line, { kind: "down", stuck: true });
  assert.deepEqual(engine.said(), [line]);
  await engine.end();
});
