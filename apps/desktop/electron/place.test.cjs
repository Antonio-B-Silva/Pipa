const test = require("node:test");
const assert = require("node:assert");
const { clamp, corner } = require("./place.cjs");
const area = { x: 0, y: 0, width: 1920, height: 1032 };
const size = { width: 344, height: 400 };

test("the card never goes past the taskbar or the edges", () => {
  assert.deepEqual(clamp(area, size, 9999, 9999), corner(area));
  assert.deepEqual(clamp(area, size, -500, -500), { right: 356, bottom: 412 });
  assert.deepEqual(clamp(area, size, 900, 700), { right: 900, bottom: 700 });
});

test("it also holds on another display, left of the main one", () => {
  assert.deepEqual(clamp({ x: -1280, y: 0, width: 1280, height: 984 }, size, 50, 500), { right: -12, bottom: 500 });
});
