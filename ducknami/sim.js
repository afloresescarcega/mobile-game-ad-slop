// The whole rulebook: no DOM and no three.js, so tests can play it headless.
import { LANE, EGG_ZONE, GOLD_ZONE, CHUTE_X, perks } from "./levels.js";

export const COL_W = (LANE.max - LANE.min) / LANE.cols;
export const GAP = 0.36;
export const BREACH = -1.15;
export const FAR = -46;
export const DUCK_SPEED = 11.5;
// Multiplied ducks waddle slower, so they bunch up into a visible wave.
const WAVE_SPEED = 6.5;
export const CRATE_Z = -3.6;
export const MEGA_R = 1.5;
export const MAX_SQUAD = 80;
export const MAX_SHOTS = 800;
const EGG_SPEED = 3.2;
const EGG_GAP = 1.2;
const MEGA_KILLS = 320;
const RUSH_TIME = 4;

export const colX = (c) => LANE.min + (c + 0.5) * COL_W;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const colOf = (x) =>
  clamp(Math.floor((x - LANE.min) / COL_W), 0, LANE.cols - 1);

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGame(spec, owned = [], seed = 1) {
  const perk = perks(owned);
  const rand = random(seed + spec.number * 101);
  const columns = Array.from({ length: LANE.cols }, (_, c) => ({
    count:
      Math.floor(spec.count / LANE.cols) + (c < spec.count % LANE.cols ? 1 : 0),
    front: spec.front - rand() * 0.9,
    killed: 0,
    bite: 0,
  }));
  const eggs = [];
  for (let z = -1.6; z > -34; z -= EGG_GAP) eggs.push({ z });
  return {
    spec,
    perk,
    rand,
    columns,
    eggs,
    status: "playing",
    time: 0,
    x: 0,
    target: 0,
    squad: spec.squad + perk.squad,
    shots: [],
    gates: spec.gates.map((g) => ({
      ...g,
      home: g.x,
      mult: g.mult + perk.gate,
    })),
    boss: {
      ...spec.boss,
      max: spec.boss.hp,
      x: 0,
      alive: true,
      hit: 0,
      next: spec.boss.lob || 0,
    },
    crate: spec.crate ? { hp: spec.crate, max: spec.crate, hit: 0 } : null,
    gold: Array.from({ length: spec.gold || 0 }, (_, i) => ({
      z: CRATE_Z - 1.1 - i * 1.1,
    })),
    hazards: [],
    mega: null,
    charge: 0,
    rush: 0,
    hatched: 0,
    ammo: 0,
    cooldown: 0,
    kills: 0,
    closest: -99,
    events: [],
  };
}

export function zone(g, x = g.x) {
  if (x < EGG_ZONE) return "eggs";
  if (g.spec.crate && x > GOLD_ZONE) return "gold";
  return "lane";
}

export function frontline(g) {
  let front = FAR;
  for (const c of g.columns)
    if (c.count && c.front > front) front = Math.min(c.front, BREACH);
  return front;
}

export function steer(g, x) {
  g.target = clamp(x, -CHUTE_X, g.spec.crate ? CHUTE_X : LANE.max);
}

export function honk(g) {
  if (g.status !== "playing" || g.mega || g.charge < 1) return false;
  g.charge = 0;
  if (g.perk.pairs.has("rush")) g.rush = RUSH_TIME;
  g.mega = { x: clamp(g.x, -1.2, 1.2), z: 0.4, hit: false };
  g.events.push({ type: "honk" });
  return true;
}

// Remove up to n foes around column c, always eating the most forward first.
function kill(g, c, n) {
  let done = 0;
  while (done < n) {
    let best = -1;
    for (let i = Math.max(0, c - 1); i <= Math.min(LANE.cols - 1, c + 1); i++)
      if (
        g.columns[i].count &&
        (best < 0 || g.columns[i].front > g.columns[best].front)
      )
        best = i;
    if (best < 0) break;
    const column = g.columns[best];
    if (done % 3 === 0)
      g.events.push({
        type: "pop",
        x: colX(best),
        z: Math.min(column.front, BREACH),
      });
    column.count--;
    column.killed++;
    column.front -= GAP;
    done++;
  }
  g.kills += done;
  g.charge = Math.min(1, g.charge + (done * g.perk.charge) / MEGA_KILLS);
  return done;
}

function hurtBoss(g, damage) {
  const boss = g.boss;
  if (!boss.alive) return;
  boss.hp = Math.max(0, boss.hp - damage * g.perk.boss);
  boss.hit = 0.12;
  g.events.push({ type: "bossHit" });
  if (boss.hp > 0) return;
  boss.alive = false;
  g.status = "won";
  g.events.push({ type: "win" });
}

function hurtCrate(g, damage) {
  const crate = g.crate;
  crate.hp = Math.max(0, crate.hp - damage * g.perk.boss);
  crate.hit = 0.1;
  g.events.push({ type: "crateHit" });
  if (!crate.hp) g.events.push({ type: "crateBreak" });
}

function spawn(g, x, weight, into) {
  g.shots.push({
    x,
    z: -0.5,
    drift: (g.rand() - 0.5) * 0.35,
    w: weight,
    passed: 0,
    into,
    seed: g.rand(),
  });
}

function fire(g, dt) {
  const where = zone(g);
  const atCrate = where === "gold" && g.crate.hp > 0;
  if (where !== "lane" && !atCrate) {
    g.ammo = 0;
    return;
  }
  const rate = g.squad * 1.9 * g.perk.rate * (g.rush > 0 ? 2 : 1);
  g.ammo += rate * dt;
  g.cooldown -= dt;
  if (g.cooldown > 0 || g.ammo < 1) return;
  // Above 45 shots a second, each visible duck stands for several.
  const weight = rate > 45 ? Math.floor(g.ammo) : 1;
  g.ammo -= weight;
  g.cooldown = Math.max(0, g.cooldown + 1 / 45);
  const spread = Math.min(1.5, 0.25 + g.squad * 0.035);
  const x = g.x + (g.rand() - 0.5) * spread;
  if (atCrate) spawn(g, clamp(x, EGG_ZONE * -1, 4.3), weight, "crate");
  else spawn(g, clamp(x, LANE.min + 0.1, LANE.max - 0.1), weight, "lane");
  g.events.push({ type: "fire" });
}

function moveShots(g, dt) {
  const born = [];
  for (const shot of g.shots) {
    const before = shot.z;
    shot.z -= (shot.passed ? WAVE_SPEED : DUCK_SPEED) * dt;
    if (shot.into === "crate") {
      if (shot.z <= CRATE_Z + 0.5) {
        if (g.crate.hp > 0) hurtCrate(g, shot.w);
        shot.w = 0;
      }
      continue;
    }
    const boss = g.boss;
    // Ducks fan out across a gate, then swarm the boss as they close in.
    if (boss.alive && shot.z - boss.z < 5)
      shot.aim = boss.x + (shot.seed - 0.5) * boss.r * 1.5;
    if (shot.aim !== undefined)
      shot.x += (shot.aim - shot.x) * (1 - Math.exp(-5 * dt));
    shot.x = clamp(shot.x + shot.drift * dt, LANE.min, LANE.max);
    const c = colOf(shot.x);
    const column = g.columns[c];
    const foeAt = column.count ? column.front + 0.15 : -Infinity;
    const bossAt =
      boss.alive && Math.abs(shot.x - boss.x) < boss.r
        ? boss.z + boss.r * 0.6
        : -Infinity;
    if (shot.z <= bossAt && bossAt >= foeAt && shot.z > boss.z - boss.r) {
      const royal = shot.passed && g.perk.pairs.has("royal");
      hurtBoss(g, shot.w * (royal ? 2 : 1));
      shot.w = 0;
      continue;
    }
    if (shot.z <= foeAt) {
      shot.w -= kill(g, c, shot.w);
      continue;
    }
    g.gates.forEach((gate, i) => {
      const bit = 1 << i;
      if (shot.passed & bit || !(before > gate.z && shot.z <= gate.z)) return;
      if (Math.abs(shot.x - gate.x) > gate.width / 2) return;
      shot.passed |= bit;
      const total = shot.w * gate.mult;
      const room = MAX_SHOTS - g.shots.length - born.length;
      const parts = clamp(Math.min(gate.mult, 8, room + 1), 1, total);
      const each = Math.floor(total / parts);
      shot.w = total - each * (parts - 1);
      const lane = () =>
        clamp(
          gate.x + (g.rand() - 0.5) * gate.width,
          LANE.min + 0.15,
          LANE.max - 0.15,
        );
      shot.aim = lane();
      for (let p = 1; p < parts; p++)
        born.push({
          ...shot,
          x: clamp(shot.x + (g.rand() - 0.5) * 0.8, LANE.min, LANE.max),
          aim: lane(),
          z: shot.z + g.rand() * 1.1,
          drift: (g.rand() - 0.5) * 0.5,
          w: each,
          seed: g.rand(),
        });
      g.events.push({ type: "gate", gate: i });
    });
  }
  g.shots = g.shots.concat(born).filter((s) => s.w > 0 && s.z > FAR);
}

// The march slowly quickens so a stalled fight cannot last for ever.
const pace = (g) => g.spec.speed * (1 + Math.min(0.4, g.time / 140));

function moveHorde(g, dt) {
  const speed = pace(g);
  const fronts = g.columns.map((c) => (c.count ? c.front : -Infinity));
  for (const [i, column] of g.columns.entries()) {
    if (!column.count) continue;
    const neighbour = Math.max(
      fronts[i - 1] ?? -Infinity,
      fronts[i + 1] ?? -Infinity,
    );
    // Stragglers close ranks so a single drilled column cannot stay open.
    const hurry = column.front < neighbour - 1.4 ? 2.6 : 1;
    column.front += speed * hurry * dt;
    if (column.front < BREACH) {
      column.bite = 0;
      continue;
    }
    column.front = BREACH;
    column.bite += dt * 1.4;
    while (column.bite >= 1 && column.count && g.squad > 0) {
      column.bite--;
      column.count--;
      column.killed++;
      g.squad--;
      g.events.push({ type: "bite", x: colX(i), z: BREACH });
    }
  }
  g.closest = Math.max(g.closest, frontline(g));
  const boss = g.boss;
  if (!boss.alive) return;
  boss.z += pace(g) * dt;
  boss.x = Math.sin(g.time * 0.55) * 0.9;
  if (boss.z + boss.r >= BREACH) {
    g.status = "lost";
    g.events.push({ type: "lose", why: "boss" });
  }
}

function moveEggs(g, dt) {
  const where = zone(g);
  for (const egg of g.eggs) egg.z += EGG_SPEED * dt;
  const collect = (egg, value, x) => {
    g.squad = Math.min(MAX_SQUAD, g.squad + value);
    g.events.push({ type: "collect", value, x, z: egg.z });
    egg.gone = true;
  };
  if (where === "eggs")
    for (const egg of g.eggs)
      if (egg.z > -0.5 && egg.z < 1.6) {
        const golden = ++g.hatched % 5 === 0 && g.perk.pairs.has("omelette");
        collect(egg, golden ? 5 + g.perk.gold : 1, -CHUTE_X);
      }
  g.eggs = g.eggs.filter((e) => !e.gone && e.z < 1.6);
  let last = g.eggs.length ? Math.min(...g.eggs.map((e) => e.z)) : 0;
  while (last > -34 + EGG_GAP) {
    last -= EGG_GAP;
    g.eggs.push({ z: last });
  }
  if (!g.crate || g.crate.hp > 0) return;
  for (const egg of g.gold) egg.z += EGG_SPEED * 0.9 * dt;
  if (where === "gold")
    for (const egg of g.gold)
      if (egg.z > -0.7 && egg.z < 1.6) collect(egg, 5 + g.perk.gold, CHUTE_X);
  // Missed golden eggs ride round again rather than being lost for good.
  for (const egg of g.gold)
    if (egg.z >= 1.6) egg.z = Math.min(-10, ...g.gold.map((e) => e.z)) - 1.1;
  g.gold = g.gold.filter((e) => !e.gone);
}

function moveMega(g, dt) {
  const mega = g.mega;
  if (!mega) return;
  mega.z -= 9 * dt;
  g.columns.forEach((column, c) => {
    if (Math.abs(colX(c) - mega.x) > MEGA_R) return;
    while (column.count && column.front > mega.z - 0.8) {
      column.count--;
      column.killed++;
      g.kills++;
      if (column.count % 3 === 0)
        g.events.push({ type: "pop", x: colX(c), z: column.front });
      column.front -= GAP;
    }
  });
  const boss = g.boss;
  if (!mega.hit && boss.alive && mega.z <= boss.z + boss.r) {
    mega.hit = true;
    hurtBoss(g, boss.max * 0.12);
  }
  if (g.crate?.hp > 0 && mega.z <= CRATE_Z && mega.x > 0.9) hurtCrate(g, 999);
  if (mega.z < FAR) g.mega = null;
}

function moveHazards(g, dt) {
  const boss = g.boss;
  if (boss.lob && boss.alive && boss.z > -32) {
    boss.next -= dt;
    if (boss.next <= 0) {
      boss.next = boss.lob;
      g.hazards.push({ x: g.x, t: 0, dur: 1.5, fromX: boss.x, fromZ: boss.z });
      g.events.push({ type: "lob" });
    }
  }
  for (const h of g.hazards) {
    h.t += dt;
    if (h.t < h.dur) continue;
    const hit = Math.abs(g.x - h.x) < 0.95;
    if (hit) g.squad = Math.max(1, g.squad - Math.ceil(g.squad * 0.25));
    g.events.push({ type: "splat", x: h.x, hit });
  }
  g.hazards = g.hazards.filter((h) => h.t < h.dur);
}

// After a win the ducks march on and the leaderless horde pops in a wave.
function celebrate(g, dt) {
  g.time += dt;
  g.hazards = [];
  for (const shot of g.shots) shot.z -= WAVE_SPEED * dt;
  g.shots = g.shots.filter((s) => s.z > FAR);
  if (g.mega && (g.mega.z -= 9 * dt) < FAR) g.mega = null;
  g.popping = (g.popping || 0) + dt * 90;
  for (; g.popping >= 1; g.popping--)
    for (const [c, column] of g.columns.entries()) {
      if (!column.count) continue;
      if ((column.count + c) % 5 === 0)
        g.events.push({ type: "pop", x: colX(c), z: column.front });
      column.count--;
      column.killed++;
      column.front -= GAP;
    }
}

export function step(g, dt) {
  if (g.status === "won") return celebrate(g, dt);
  if (g.status !== "playing") return;
  g.time += dt;
  g.rush = Math.max(0, g.rush - dt);
  g.x += (g.target - g.x) * (1 - Math.exp(-18 * dt));
  for (const gate of g.gates)
    gate.x = gate.home + Math.sin(g.time * gate.speed) * gate.sway;
  if (g.boss.hit > 0) g.boss.hit -= dt;
  if (g.crate?.hit > 0) g.crate.hit -= dt;
  moveEggs(g, dt);
  fire(g, dt);
  moveShots(g, dt);
  if (g.status !== "playing") return;
  moveMega(g, dt);
  if (g.status !== "playing") return;
  moveHorde(g, dt);
  moveHazards(g, dt);
  if (g.status === "playing" && g.squad <= 0) {
    g.status = "lost";
    g.events.push({ type: "lose", why: "squad" });
  }
}

export function stars(g) {
  return g.closest < -6 ? 3 : g.closest < -2 ? 2 : 1;
}
