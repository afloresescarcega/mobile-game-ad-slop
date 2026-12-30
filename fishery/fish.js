export const wheelX = 2,
  lane = 13.5,
  slices = 12,
  interval = 0.375,
  goldenWithin = 6,
  goldenTip = 10;
const goldenChance = 0.15;
export function radius(progress) {
  return 0.32 + 0.65 * Math.sqrt(progress / slices);
}
export class Fish {
  phase = "idle";
  progress = 0;
  elapsed = 0;
  stalled = false;
  golden = false; // decided at the harpoon, shown once it surfaces
  tips = 0;
  // `dry` counts plain fish since the last golden one.
  constructor(dry = 0, random = Math.random) {
    this.dry = dry;
    this.random = random;
  }
  get goldenIn() {
    return goldenWithin - this.dry;
  }
  get shown() {
    return this.golden && this.phase !== "reel";
  }
  get back() {
    return wheelX - (slices - this.progress) * interval;
  }
  step(dt, player, dx, wide, auto, dest, events) {
    const near = (x, z) => Math.hypot(player.x - x, player.z - z) < 1.2;
    if (this.phase === "idle") {
      if (near(0, 18)) {
        this.phase = "reel";
        this.elapsed = 0;
        // Never two in a row, and never later than the promised catch.
        this.golden =
          this.goldenIn <= 1 || (this.dry > 0 && this.random() < goldenChance);
        events.push(["launch", "launch"]);
      }
      return;
    }
    if (this.phase !== "feed") {
      this.elapsed += dt;
      if (this.elapsed >= 1) {
        this.elapsed -= 1;
        this.phase = { reel: "cut", cut: "arc", arc: "peel", peel: "feed" }[
          this.phase
        ];
        events.push([this.phase, "launch"]);
        if (this.phase === "cut") {
          this.dry = this.golden ? 0 : this.dry + 1;
          if (this.golden) events.push(["golden", "launch"]);
        }
      }
      return;
    }
    this.stalled = !wide && radius(this.progress) > 0.65;
    this.full = dest.count === dest.capacity;
    this.pushing = near(this.back - 0.55, lane) && dx > 0;
    if (this.stalled || this.full || !(auto || this.pushing)) return;
    const before = Math.floor(this.progress);
    this.progress += dt * (auto ? 2 : 1.6);
    if (Math.floor(this.progress) > before) {
      dest.add(1);
      if (this.golden) this.tips += goldenTip;
      events.push(["slice", "wheel"]);
      if (this.progress >= slices) {
        this.phase = "idle";
        this.golden = false;
        this.progress = 0;
        this.pushing = false;
      }
    }
  }
}
