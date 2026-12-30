import test from "node:test";
import assert from "node:assert/strict";
import {
  createSand,
  area,
  capacity,
  step,
  colorOf,
  width,
  chainPoints,
} from "./sand.js";

for (let level = 1; level <= 4; level++) {
  test("Level " + level + " clears with exactly four buckets per color", () => {
    const field = createSand(level);
    const cups = Array.from({ length: 6 }, (_, color) => ({ color, fill: 0 }));
    const filled = Array(6).fill(0);
    const slots = Array(7).fill(null);
    for (let turn = 0; turn < 120 && field.some(Boolean); turn++) {
      // Choose the lane with the most accessible grains of one color.
      const counts = new Uint16Array(42);
      for (let i = area - width * 20; i < area; i++) {
        if (field[i])
          counts[Math.floor((i % width) / 24) * 6 + colorOf(field[i])]++;
      }
      const choice = counts.indexOf(Math.max(...counts));
      const color = choice % 6;
      const cup = cups[color];
      slots[Math.floor(choice / 6)] = cup;
      while (step(field, slots)) {}
      slots.fill(null);
      assert.ok(cup.fill > 0 && cup.fill <= capacity);
      if (cup.fill === capacity) {
        filled[color]++;
        cup.fill = 0;
      }
    }
    assert.deepEqual(filled, [4, 4, 4, 4, 4, 4]);
    assert.ok(!field.some(Boolean));
  });
}

test("the third bucket in a chain pays far more than the first two", () => {
  assert.ok(chainPoints(3) >= chainPoints(1) + chainPoints(2) + 30);
  assert.equal(chainPoints(4), chainPoints(24));
});
