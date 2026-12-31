const test = require("node:test");
const assert = require("node:assert");
const { clamp, corner } = require("./lugar.cjs");
const area = { x: 0, y: 0, width: 1920, height: 1032 };
const size = { width: 344, height: 400 };

test("o cartão não passa da barra de tarefas nem das bordas", () => {
  assert.deepEqual(clamp(area, size, 9999, 9999), corner(area));
  assert.deepEqual(clamp(area, size, -500, -500), { right: 356, bottom: 412 });
  assert.deepEqual(clamp(area, size, 900, 700), { right: 900, bottom: 700 });
});

test("vale também em outro monitor, à esquerda do principal", () => {
  assert.deepEqual(clamp({ x: -1280, y: 0, width: 1280, height: 984 }, size, 50, 500), { right: -12, bottom: 500 });
});
