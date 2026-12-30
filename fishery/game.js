import { Fish, lane } from "./fish.js";
export class Inventory {
  constructor(type, capacity, count = 0) {
    this.type = type;
    this.capacity = capacity;
    this.count = 0;
    this.add(count);
  }
  add(n) {
    if (!Number.isSafeInteger(n) || n < 0)
      throw new RangeError("Invalid quantity");
    const moved = Math.min(n, this.capacity - this.count);
    this.count += moved;
    return moved;
  }
  move(dest, n = this.count) {
    if (dest.type !== this.type) return 0;
    const moved = dest.add(Math.min(n, this.count));
    this.count -= moved;
    return moved;
  }
}
export const points = {
  launch: [0, 18],
  wheel: [2, 13.5],
  wide: [-3.6, 10.3],
  feeder: [-3.6, 16.4],
  dockCash: [3.5, 10.2],
  raw: [-3.65, 3],
  grill: [0, 6],
  tray: [0, 1],
  a: [-2, -4],
  b: [2.7, -4],
  cash: [0.35, -3.75],
  input: [-3.6, 5.9],
  output: [-3.65, -0.8],
  second: [2.7, -4],
  right: [3.65, -0.8],
};
const routes = [
  [points.raw, [-4.85, 3.4], [-4.85, 7.4], [-0.2, 7.4], points.grill],
  [points.tray, [-4.95, 1], [-4.95, -4.65], [-2, -4.65]],
  [points.tray, [4.95, 1], [4.95, -4.65], [2.7, -4.65]],
];
class Belt {
  constructor(path, dest) {
    this.path = path;
    this.dest = dest;
    this.items = [];
    this.length = path
      .slice(1)
      .reduce(
        (s, [x, z], i) => s + Math.hypot(x - path[i][0], z - path[i][1]),
        0,
      );
  }
  enter(source) {
    if (!source.count || this.items.at(-1) < 1 - 1e-8) return false;
    source.count--;
    this.items.push(0);
    return true;
  }
  advance(dt) {
    let limit = this.length;
    this.items = this.items.map((d) => {
      const next = Math.min(limit, d + 2 * dt);
      limit = next - 1;
      return next;
    });
    if (this.items[0] === this.length && this.dest.add(1)) this.items.shift();
  }
}
export const prices = {
  input: 25,
  output: 25,
  second: 50,
  right: 25,
  wide: 15,
  feeder: 20,
};
export class Game {
  constructor(refill = true, mode = "kitchen", dry = 0, random = Math.random) {
    this.direct = mode === "direct";
    if (mode !== "kitchen") {
      this.fish = new Fish(dry, random);
      refill = false;
    }
    this.refill = refill;
    this.reserve = 0;
    this.raw = new Inventory("raw", 10, this.fish ? 0 : 10);
    this.grill = new Inventory("raw", 10);
    this.tray = new Inventory("meal", 10);
    this.counters = ["a", "b"].map((id) => ({
      id,
      stock: new Inventory("meal", 5),
      timer: 0,
      pending: 0,
      served: 0,
      blocked: false,
    }));
    this.belts = routes.map(
      (path, i) => new Belt(path, i ? this.counters[i - 1].stock : this.grill),
    );
    this.p = { x: 1.8, z: 3.5, load: new Inventory("raw", 5), wallet: 0 };
    if (this.fish) {
      this.p.z = 16;
      this.p.x = 0;
    }
    this.paid = {};
    this.next = 0;
    this.cook = null;
    this.hold = 0;
    this.events = [];
    this.ticks = 0;
  }
  built(id) {
    return this.paid[id] === prices[id] && id in prices;
  }
  get pads() {
    const fish = this.fish
      ? ["wide", "feeder"].filter(
          (id, i) => !this.built(id) && (!i || this.built("wide")),
        )
      : [];
    if (this.direct) return fish;
    return [
      ...fish,
      ...["input", "output", "second", "right"].filter(
        (id, i, ids) => !this.built(id) && (!i || this.built(ids[i - 1])),
      ),
    ];
  }
  get cash() {
    return this.counters.reduce((sum, c) => sum + c.pending, 0);
  }
  interact(dt) {
    const p = this.p,
      l = p.load;
    const valid = [];
    if (this.cash) valid.push(this.direct ? "dockCash" : "cash");
    // A hand-only reserve allows recovery if the first catch funded another purchase.
    if (
      this.fish?.stalled &&
      !this.direct &&
      !this.raw.count &&
      !l.count &&
      p.wallet + this.cash + (this.paid.wide || 0) < prices.wide &&
      Math.hypot(p.x - points.raw[0], p.z - points.raw[1]) < 1.24
    )
      this.reserve += this.raw.add(3);
    if (l.count < 5) {
      if (this.raw.count && (!l.count || l.type === "raw")) valid.push("raw");
      if (this.tray.count && (!l.count || l.type === "meal"))
        valid.push("tray");
    }
    if (l.count) {
      if (l.type === "raw") {
        if (this.grill.count < 10) valid.push("grill");
      } else
        for (const c of this.counters)
          if (c.stock.count < 5 && (c.id === "a" || this.built("second")))
            valid.push(c.id);
    }
    if (p.wallet) valid.push(...this.pads);
    let id = null,
      best = Infinity;
    for (const key of valid) {
      const [x, z] = points[key],
        d = Math.hypot(x - p.x, z - p.z);
      if (d < best && d <= (key in prices ? 0.91 : 1.24)) {
        best = d;
        id = key;
      }
    }
    if (id !== this.active) this.hold = 0;
    this.active = id;
    if (!id) return;
    if (id in prices) {
      this.hold += dt;
      if (this.hold + 1e-9 < 0.25) return;
      this.hold -= 0.065;
      p.wallet--;
      this.paid[id] = (this.paid[id] || 0) + 1;
      this.events.push([this.built(id) ? "build" : "pay", id]);
    } else if (id === "cash" || id === "dockCash") {
      p.wallet += this.cash;
      for (const c of this.counters) c.pending = 0;
      this.events.push(["cash", id]);
    } else if (id === "raw" || id === "tray") {
      l.type = this[id].type;
      this.events.push(["pickup", id, this[id].move(l)]);
    } else {
      const dest =
        id === "grill"
          ? this.grill
          : this.counters.find((c) => c.id === id).stock;
      this.events.push(["drop", id, l.move(dest)]);
    }
  }
  step(dt, dx = 0, dz = 0) {
    this.ticks += dt * 60;
    while (this.ticks >= 1 - 1e-9) {
      this.tick(1 / 60, dx, dz);
      this.ticks--;
    }
  }
  tick(dt, dx, dz) {
    const p = this.p,
      speed = (dt * 6) / Math.max(1, Math.hypot(dx, dz));
    p.x = Math.max(-4.9, Math.min(4.9, p.x + dx * speed));
    p.z = Math.max(
      this.direct ? 9 : -4.25,
      Math.min(this.fish ? 18.6 : 7.35, p.z + dz * speed),
    );
    if (this.fish) {
      const f = this.fish;
      if (
        f.phase === "feed" &&
        Math.abs(p.z - lane) < 0.95 &&
        p.x <= f.back &&
        dx > 0
      )
        p.x = Math.min(p.x, f.back - 0.5);
      f.step(
        dt,
        p,
        dx,
        this.built("wide"),
        this.built("feeder"),
        this.direct ? this.counters[0].stock : this.raw,
        this.events,
      );
      // Golden slices pay on the spot, on top of the usual sale.
      this.counters[0].pending += f.tips;
      f.tips = 0;
    }
    this.interact(dt);
    if (this.refill) this.raw.add(10);
    for (const c of this.counters) {
      if (c.blocked || !c.stock.count) continue;
      c.timer += dt;
      if (c.timer >= 1.5 - 1e-9) {
        c.stock.count--;
        c.served++;
        c.pending += 5;
        c.timer = 0;
        this.events.push(["sale", c.id]);
      }
    }
    const [input, ...out] = this.belts;
    for (const belt of this.belts) belt.advance(dt);
    if (this.built("input")) input.enter(this.raw);
    for (const i of [this.next, 1 - this.next]) {
      if (this.built(i ? "right" : "output") && out[i].enter(this.tray)) {
        this.next = 1 - i;
        break;
      }
    }
    if (this.cook !== null) {
      this.cook = Math.max(0, this.cook - dt);
      if (!this.cook && this.tray.add(1)) {
        this.cook = null;
        this.events.push(["ready", "tray"]);
      }
    }
    if (this.cook === null && this.grill.count) {
      this.grill.count--;
      this.cook = 1;
    }
  }
}
