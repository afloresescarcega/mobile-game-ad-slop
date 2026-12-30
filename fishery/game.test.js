import test from "node:test";
import assert from "node:assert/strict";
import { Game, points, prices, Inventory } from "./game.js";
import { goldenWithin } from "./fish.js";
function visit(g, id, seconds = 0.1) {
  [g.p.x, g.p.z] = points[id] || [3, 4];
  g.step(seconds);
}
function audit(g, start, cash = 0) {
  const { raw, grill, tray, p, counters, belts, cook, paid } = g;
  const sold = counters.reduce((n, c) => n + c.served, 0);
  assert.equal(
    raw.count +
      grill.count +
      tray.count +
      p.load.count +
      Number(cook !== null) +
      sold +
      counters.reduce((n, c) => n + c.stock.count, 0) +
      belts.reduce((n, b) => n + b.items.length, 0),
    start,
  );
  assert.equal(
    p.wallet + g.cash + Object.values(paid).reduce((a, b) => a + b, 0),
    cash + 5 * sold,
  );
}
test("fresh kitchen through two purchases and idle sale", () => {
  const g = new Game();
  for (const pad of ["input", "output"]) {
    if (pad === "input") {
      visit(g, "raw");
      visit(g, "grill");
    }
    visit(g, "idle", 12);
    visit(g, "tray");
    visit(g, "a", 8);
    assert.equal(g.cash, 25);
    visit(g, "cash");
    visit(g, pad, 2);
    assert.ok(g.built(pad));
  }
  visit(g, "idle", 20);
  assert.ok(g.cash >= 5);
  assert.equal(g.p.wallet, 0);
});
test("pad dwell and partial credit", () => {
  const g = new Game(false);
  g.p.wallet = 10;
  visit(g, "input", 0.2);
  assert.equal(g.p.wallet, 10);
  visit(g, "input", 2);
  visit(g, "idle");
  g.p.wallet = 20;
  visit(g, "input", 5);
  assert.equal(g.p.wallet, 5);
  audit(g, 10, 30);
});
test("full tray holds finished meal and blocked belts drain losslessly", () => {
  const h = new Game(false);
  h.paid = { input: 25, output: 25 };
  h.counters[0].blocked = true;
  let total = 10;
  for (let i = 0; i < 6; i++) {
    total += h.raw.add(10);
    h.step(10);
    audit(h, total, 50);
  }
  assert.equal(h.cook, 0);
  assert.equal(h.tray.count, 10);
  h.counters[0].blocked = false;
  h.step(120);
  audit(h, total, 50);
  assert.equal(h.cash, total * 5);
});
test("one portion, three contenders", () => {
  const g = new Game(false);
  g.paid = { ...prices };
  g.tray.add(1);
  visit(g, "tray");
  audit(g, 11, 160);
});
test("independent routes and deterministic throughput", () => {
  function run(fps) {
    const g = new Game();
    g.paid = { ...prices };
    const [a, b] = g.counters;
    a.blocked = true;
    g.step(50);
    assert.ok(b.served > 0);
    assert.equal(a.served, 0);
    a.blocked = false;
    g.step(120);
    const before = g.cash;
    for (let i = 0; i < 60 * fps; i++) g.step(1 / fps);
    assert.ok(a.served > 0);
    assert.ok(Math.abs(g.cash - before - 300) <= 5);
    return g.cash;
  }
  assert.equal(run(30), run(60));
});
test("inventory rejects invalid transfers", () => {
  const i = new Inventory("raw", 5);
  assert.throws(() => i.add(-1));
  assert.equal(i.add(6), 5);
  assert.equal(i.move(new Inventory("meal", 10)), 0);
});
function catchFish(mode) {
  const g = new Game(false, mode);
  visit(g, "launch", 4.2);
  g.p.x = -3;
  g.p.z = 13.5;
  g.step(0.3, 1);
  const part = g.fish.progress;
  assert.ok(part > 0 && part < 1);
  g.step(1);
  assert.equal(g.fish.progress, part);
  g.step(5, 1);
  assert.ok(g.fish.stalled);
  return g;
}
test("direct sales fund wider wheel and feeder on same fish", () => {
  const g = catchFish("direct");
  const progress = g.fish.progress;
  g.step(6);
  assert.equal(g.cash, 15);
  visit(g, "dockCash");
  visit(g, "wide", 2);
  assert.equal(g.fish.progress, progress);
  g.p.x = g.fish.back - 0.5;
  g.p.z = 13.5;
  g.step(2.6, 1);
  g.step(7);
  visit(g, "dockCash");
  visit(g, "feeder", 2);
  assert.ok(g.built("feeder"));
  g.step(12);
  assert.equal(g.fish.phase, "idle");
  audit(g, 12);
});
test("combined kitchen can recover after buying inlet first", () => {
  const g = catchFish("combined");
  assert.equal(g.raw.count, 3);
  for (let i = 0; i < 2; i++) {
    visit(g, "raw");
    visit(g, "grill", 4);
    visit(g, "tray");
    visit(g, "a", 6);
    visit(g, "cash");
    visit(g, "input", 2);
  }
  assert.ok(g.built("input"));
  visit(g, "raw");
  visit(g, "grill", 4);
  visit(g, "tray");
  visit(g, "a", 6);
  visit(g, "cash");
  visit(g, "wide", 2);
  assert.ok(g.built("wide"));
  audit(g, 3 + g.reserve);
});
test("full store pauses feed, freeing space resumes it", () => {
  const g = catchFish("combined");
  g.paid = { wide: 15, feeder: 20 };
  g.step(10);
  assert.equal(g.raw.count, 10);
  const progress = g.fish.progress;
  g.step(2);
  assert.equal(g.fish.progress, progress);
  visit(g, "raw");
  g.step(3);
  assert.equal(g.fish.phase, "idle");
  audit(g, 12, 35);
});
// Land fish hands-free and report which catches were golden.
function catches(n, random) {
  const g = new Game(false, "direct", 0, random);
  g.paid = { wide: 15, feeder: 20 };
  const golden = [];
  while (golden.length < n) {
    [g.p.x, g.p.z] = points.launch;
    g.step(0.1);
    assert.equal(g.fish.shown, false, "no spoiler while reeling");
    [g.p.x, g.p.z] = [4.5, 16];
    g.step(1.1);
    golden.push(g.fish.shown);
    for (let i = 0; g.fish.phase !== "idle" && i < 60; i++) g.step(1);
  }
  return { g, golden };
}
test("a golden fish always arrives within the promised catches", () => {
  const { golden } = catches(12, () => 0.99);
  assert.deepEqual(
    golden,
    golden.map((_, i) => i % goldenWithin === goldenWithin - 1),
  );
});
test("luck can bring one early, but never first or twice running", () => {
  assert.deepEqual(catches(4, () => 0).golden, [false, true, false, true]);
});
test("a golden fish pays a tip per slice on top of its sales", () => {
  const { g } = catches(2, () => 0);
  g.step(30);
  assert.equal(g.counters[0].served, 24);
  assert.equal(g.cash, 24 * 5 + 12 * 10);
});
