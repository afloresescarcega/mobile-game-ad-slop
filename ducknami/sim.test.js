import test from "node:test";
import assert from "node:assert/strict";
import { level, offer, perks, hats, pairs, paired, CHUTE_X } from "./levels.js";
import { createGame, step, steer, honk, frontline, BREACH } from "./sim.js";
import { autopilot } from "./bot.js";

function play(game, control, seconds = 200) {
  for (let t = 0; t < seconds && game.status === "playing"; t += 1 / 60) {
    control(game);
    step(game, 1 / 60);
    game.events.length = 0;
  }
  return game;
}
function run(game, seconds) {
  for (let t = 0; t < seconds; t += 1 / 60) step(game, 1 / 60);
}
// A level with no horde in the way, for testing one rule at a time.
function empty(number, owned) {
  const game = createGame(level(number), owned);
  for (const column of game.columns) column.count = 0;
  return game;
}

test("the first five levels can be won without any hats", () => {
  for (let n = 1; n <= 5; n++)
    assert.equal(play(createGame(level(n)), autopilot).status, "won", "L" + n);
});

test("a campaign that keeps its hats can get through three rounds", () => {
  const owned = [];
  for (let n = 1; n <= 15; n++) {
    assert.equal(
      play(createGame(level(n), owned), autopilot).status,
      "won",
      "L" + n,
    );
    owned.push(offer(n)[0].id);
  }
});

test("standing still or only hoarding eggs loses every level", () => {
  for (let n = 1; n <= 5; n++) {
    const idle = play(createGame(level(n)), (g) => steer(g, 0));
    const hoard = play(createGame(level(n)), (g) => steer(g, -CHUTE_X));
    assert.equal(idle.status, "lost", "idle L" + n);
    assert.equal(hoard.status, "lost", "hoard L" + n);
  }
});

test("eggs grow the squad, and collecting means not firing", () => {
  const game = empty(1);
  steer(game, -CHUTE_X);
  run(game, 3);
  assert.ok(game.squad > 6);
  assert.equal(game.shots.length, 0);
  steer(game, 0);
  run(game, 1);
  assert.ok(game.shots.length > 0);
});

test("a gate multiplies each duck exactly once", () => {
  const game = empty(1);
  game.boss.alive = false;
  const gate = game.gates[0];
  game.squad = 0.0001; // too few to fire during the test
  game.shots.push({
    x: 0,
    z: gate.z + 0.05,
    drift: 0,
    w: 3,
    passed: 0,
    seed: 0.5,
  });
  step(game, 1 / 60);
  const total = () => game.shots.reduce((sum, s) => sum + s.w, 0);
  assert.equal(total(), 3 * gate.mult);
  run(game, 0.3);
  assert.equal(total(), 3 * gate.mult);
});

test("golden eggs wait until the crate is smashed", () => {
  const game = empty(2);
  game.boss.z = -40;
  game.squad = 20;
  steer(game, CHUTE_X);
  const before = game.gold.map((egg) => egg.z);
  run(game, 1);
  assert.deepEqual(
    game.gold.map((egg) => egg.z),
    before,
  );
  run(game, 4);
  assert.equal(game.crate.hp, 0);
  assert.ok(game.gold.length < before.length);
});

test("honk needs a full charge and spends it", () => {
  const game = createGame(level(1));
  assert.equal(honk(game), false);
  game.charge = 1;
  const count = () => game.columns.reduce((sum, c) => sum + c.count, 0);
  const before = count();
  assert.equal(honk(game), true);
  run(game, 3);
  assert.ok(count() < before - 100);
  assert.equal(honk(game), false);
});

test("bunnies that cross the line eat the squad", () => {
  const game = createGame(level(1));
  game.columns[0].front = BREACH - 0.01;
  game.squad = 8;
  // Stand in the egg chute (no firing) with the eggs cleared away.
  steer(game, -CHUTE_X);
  for (let i = 0; i < 180; i++) {
    game.eggs.length = 0;
    step(game, 1 / 60);
  }
  assert.ok(game.squad <= 5, "squad " + game.squad);
});

test("a boss that reaches the line ends the run", () => {
  const game = createGame(level(1));
  game.boss.z = BREACH - game.boss.r;
  step(game, 1 / 60);
  assert.equal(game.status, "lost");
});

test("winning clears thrown objects and pops the whole horde", () => {
  const game = createGame(level(3));
  game.boss.hp = 1;
  game.hazards.push({ x: 0, t: 0, dur: 1.5, fromX: 0, fromZ: -20 });
  game.charge = 1;
  game.boss.z = -6;
  honk(game);
  play(game, () => {});
  assert.equal(game.status, "won");
  run(game, 3);
  assert.equal(game.hazards.length, 0);
  assert.equal(frontline(game), -46);
});

test("hats are offered three at a time and their perks stack", () => {
  for (let n = 1; n <= 60; n++)
    assert.equal(new Set(offer(n).map((h) => h.id)).size, 3);
  assert.equal(perks(["chef", "chef"]).squad, 6);
  assert.equal(createGame(level(1), ["crown"]).gates[0].mult, 6);
});

test("every hat has one partner, and a pair needs both halves", () => {
  assert.deepEqual(
    pairs.flatMap((p) => p.hats).sort(),
    hats.map((h) => h.id).sort(),
  );
  assert.equal(paired(["propeller", "propeller", "chef"]).length, 0);
  assert.equal(paired(["party", "propeller"])[0].id, "rush");
});

test("Quack Attack doubles the fire rate for a few seconds after a honk", () => {
  const fired = (owned) => {
    const game = empty(1, owned);
    game.boss.z = -40;
    game.squad = 10;
    game.charge = 1;
    honk(game);
    run(game, 3);
    const rush = game.events.filter((e) => e.type === "fire").length;
    run(game, 2);
    assert.equal(game.rush, 0);
    return rush;
  };
  const ratio = fired(["propeller", "party"]) / fired(["propeller"]);
  assert.ok(ratio > 1.9 && ratio < 2.1, "ratio " + ratio);
});

test("Golden Omelette turns every fifth egg golden", () => {
  const eggs = (owned) => {
    const game = empty(1, owned);
    steer(game, -CHUTE_X);
    run(game, 4);
    return game.events.filter((e) => e.type === "collect").map((e) => e.value);
  };
  assert.deepEqual(eggs(["chef", "top"]).slice(0, 6), [1, 1, 1, 1, 8, 1]);
  assert.ok(eggs(["chef"]).every((value) => value === 1));
});

test("Royal Bonk doubles boss damage only for ducks that used a gate", () => {
  const damage = (owned, passed) => {
    const game = empty(1, owned);
    game.squad = 0.0001;
    const { x, z } = game.boss;
    game.shots.push({ x, z: z + 0.9, drift: 0, w: 10, passed, seed: 0.5 });
    step(game, 1 / 60);
    return game.boss.max - game.boss.hp;
  };
  const both = ["viking", "crown"];
  assert.ok(damage(both, 0) > 0);
  assert.equal(damage(both, 1), 2 * damage(both, 0));
  assert.equal(damage(["viking"], 1), damage(["viking"], 0));
});
