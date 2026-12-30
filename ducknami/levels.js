// Field layout, in world units. The launcher sits at z = 0 and the horde
// marches from negative z towards it.
export const LANE = { min: -2.6, max: 2.6, cols: 12 };
export const EGG_ZONE = -2.85; // launcher x left of this collects eggs
export const GOLD_ZONE = 2.85; // launcher x right of this works the gold chute
export const CHUTE_X = 3.6;

export const themes = [
  {
    name: "Bubble Bath Bay",
    sky: 0x8fe3ef,
    ground: 0xbff3f4,
    lane: ["#5fd0e8", "#54c4df"],
    pattern: "water",
    curb: 0xffffff,
    accent: 0x1b9fc4,
    foe: 0x8d3f9f,
    boss: "fluff",
    bossName: "Big Fluff",
    root: 60,
    scale: [0, 2, 4, 7, 9],
  },
  {
    name: "Crumb Canyon",
    sky: 0xffd9a0,
    ground: 0xe9a864,
    lane: ["#fff4dc", "#f4a6a0"],
    pattern: "check",
    curb: 0xc77b43,
    accent: 0xd9583f,
    foe: 0x5b3b91,
    boss: "toast",
    bossName: "Baron von Burnt",
    root: 62,
    scale: [0, 3, 5, 7, 10],
  },
  {
    name: "Gnome Man's Land",
    sky: 0xbdeaff,
    ground: 0x74c956,
    lane: ["#d9b27c", "#cfa46c"],
    pattern: "stripes",
    curb: 0xf6ecd4,
    accent: 0x3f9b4a,
    foe: 0x6d3f86,
    boss: "gnome",
    bossName: "Grand Gnome",
    root: 57,
    scale: [0, 2, 3, 7, 9],
  },
  {
    name: "The Sock Dimension",
    sky: 0x3b2166,
    ground: 0x55318c,
    lane: ["#8f6bc9", "#8260bd"],
    pattern: "dots",
    curb: 0xffd25e,
    accent: 0xb06cff,
    foe: 0xd63d78,
    boss: "sock",
    bossName: "Lint Leviathan",
    root: 55,
    scale: [0, 3, 5, 7, 10],
  },
  {
    name: "North Pole Nightfall",
    sky: 0x14244e,
    ground: 0xdfeaff,
    lane: ["#b9d2f2", "#aac5ea"],
    pattern: "ice",
    curb: 0xe04a4a,
    accent: 0x3b6fd0,
    foe: 0x4a3c8c,
    boss: "snowman",
    bossName: "Mister Frostbite",
    root: 64,
    scale: [0, 2, 4, 7, 11],
  },
];

const gate = (z, mult, x = 0, width = 5.2, sway = 0, speed = 0) => ({
  z,
  mult,
  x,
  width,
  sway,
  speed,
});

const specs = [
  {
    squad: 1,
    count: 800,
    front: -11,
    speed: 0.5,
    gates: [gate(-9.5, 5)],
    boss: { z: -30, hp: 1200, r: 1.4 },
    hint: "Grab eggs on the left, then flood the middle!",
  },
  {
    squad: 1,
    count: 1150,
    front: -12,
    speed: 0.54,
    gates: [gate(-9.5, 8, 0, 2.6, 1.3, 0.8)],
    boss: { z: -33, hp: 2200, r: 1.5 },
    crate: 60,
    gold: 6,
    hint: "Smash the crate on the right for golden eggs!",
  },
  {
    squad: 2,
    count: 1350,
    front: -12,
    speed: 0.55,
    gates: [gate(-6.5, 2, -1.3, 2.4), gate(-13, 8)],
    boss: { z: -34, hp: 2700, r: 1.5, lob: 5 },
    crate: 110,
    gold: 7,
    hint: "Dodge whatever the boss throws!",
  },
  {
    squad: 2,
    count: 1500,
    front: -12,
    speed: 0.55,
    gates: [gate(-7, 3, 1.2, 2.4, 0.2, 1.1), gate(-13.5, 6, -0.4, 3, 1, 0.9)],
    boss: { z: -34, hp: 2900, r: 1.6, lob: 4.5 },
    crate: 150,
    gold: 8,
    hint: "Two gates. Thread both!",
  },
  {
    squad: 2,
    count: 1600,
    front: -12,
    speed: 0.55,
    gates: [gate(-10, 12, 0, 2.6, 1.3, 0.95)],
    boss: { z: -35, hp: 3200, r: 1.6, lob: 4 },
    crate: 180,
    gold: 9,
    hint: "Save your Mega Duck for the crunch!",
  },
];

export function level(number) {
  const index = (number - 1) % specs.length;
  const loop = Math.floor((number - 1) / specs.length);
  const base = specs[index];
  return {
    ...base,
    number,
    theme: themes[index],
    count: Math.round(base.count * (1 + 0.18 * loop)),
    speed: Math.min(0.85, base.speed + 0.03 * loop),
    gates: base.gates.map((g) => ({ ...g })),
    boss: {
      ...base.boss,
      hp: Math.round(base.boss.hp * (1 + 0.28 * loop)),
      lob: base.boss.lob && Math.max(2.6, base.boss.lob - 0.3 * loop),
    },
    crate: base.crate && Math.round(base.crate * (1 + 0.2 * loop)),
  };
}

export const hats = [
  {
    id: "chef",
    icon: "👨‍🍳",
    name: "Chef Toque",
    perk: "Extra Yolk",
    text: "Start with 3 more ducks",
  },
  {
    id: "propeller",
    icon: "🧢",
    name: "Propeller Cap",
    perk: "Rapid Quack",
    text: "Fire 15% faster",
  },
  {
    id: "viking",
    icon: "⚔️",
    name: "Viking Helm",
    perk: "Boss Bonker",
    text: "+40% damage to bosses and crates",
  },
  {
    id: "top",
    icon: "🎩",
    name: "Top Hat",
    perk: "Golden Touch",
    text: "Golden eggs hatch 3 extra ducks",
  },
  {
    id: "party",
    icon: "🥳",
    name: "Party Hat",
    perk: "Early Honk",
    text: "Mega Duck charges 25% faster",
  },
  {
    id: "crown",
    icon: "👑",
    name: "Tiny Crown",
    perk: "Royal Gates",
    text: "Every gate multiplies by 1 more",
  },
];

// Secret pairs: owning both hats unlocks something neither does alone.
export const pairs = [
  {
    id: "rush",
    hats: ["propeller", "party"],
    name: "Quack Attack",
    text: "Every honk doubles your fire rate for 4 seconds",
  },
  {
    id: "omelette",
    hats: ["chef", "top"],
    name: "Golden Omelette",
    text: "Every 5th egg hatches like a golden one",
  },
  {
    id: "royal",
    hats: ["viking", "crown"],
    name: "Royal Bonk",
    text: "Ducks that pass a gate hit bosses twice as hard",
  },
];
export const paired = (owned) =>
  pairs.filter((p) => p.hats.every((id) => owned.includes(id)));

export function perks(owned) {
  const count = (id) => owned.filter((h) => h === id).length;
  return {
    squad: 3 * count("chef"),
    rate: 1 + 0.15 * count("propeller"),
    boss: 1 + 0.4 * count("viking"),
    gold: 3 * count("top"),
    charge: 1 + 0.25 * count("party"),
    gate: count("crown"),
    pairs: new Set(paired(owned).map((p) => p.id)),
  };
}

// Three distinct hats on offer after a win. Seeded so a reload offers the same.
export function offer(levelNumber) {
  const pool = [...hats];
  let seed = levelNumber * 7919 + 17;
  return Array.from({ length: 3 }, () => {
    seed = (seed * 48271) % 2147483647;
    return pool.splice(seed % pool.length, 1)[0];
  });
}
