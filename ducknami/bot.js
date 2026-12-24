// A simple player used by the tests and by the title screen's demo.
import { CHUTE_X, LANE } from "./levels.js";
import { steer, honk, frontline, colX, zone } from "./sim.js";

export function autopilot(g, goal = 36) {
  const front = frontline(g);
  if (g.charge >= 1 && (front > -9 || g.boss.z > -16)) honk(g);
  // Commit to a trip to the eggs instead of dithering between the two.
  if (front > -4.2 || g.squad >= goal) g.collecting = false;
  else if (front < -6.5 || g.squad < 8) g.collecting = true;
  const calm = front < -6.5;
  let x;
  if (g.collecting) x = -CHUTE_X;
  else if (calm && g.crate?.hp > 0) x = CHUTE_X;
  else if (front < -4.5 && g.crate?.hp === 0 && g.gold.some((e) => e.z > -3))
    x = CHUTE_X;
  else {
    // Aim at the most forward part of the horde, or the boss once exposed.
    let best = -Infinity;
    x = 0;
    g.columns.forEach((column, c) => {
      const score = column.count
        ? column.front - Math.abs(colX(c)) * 0.04
        : -99;
      if (score > best) {
        best = score;
        x = colX(c);
      }
    });
    const gate = g.gates.at(-1);
    if (front < gate.z + 1.5) x = gate.x;
    if (front < g.boss.z + 2 && front > -30) x = (x + g.boss.x) / 2;
    x = Math.max(LANE.min, Math.min(LANE.max, x));
  }
  const threat = g.hazards.find((h) => h.dur - h.t < 0.7);
  if (threat && Math.abs(x - threat.x) < 1.3 && zone(g, x) === "lane")
    x = threat.x > 0 ? threat.x - 1.5 : threat.x + 1.5;
  steer(g, x);
}
