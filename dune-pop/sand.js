export const width = 168,
  height = 156,
  area = width * height,
  capacity = area / 24;
export const colors = [
  "#4944dd",
  "#14aaff",
  "#7cd234",
  "#ffda24",
  "#ff7417",
  "#fb43ae",
];
// Points for the nth bucket filled before the sand settles. Three is the prize.
export function chainPoints(n) {
  return [0, 10, 20, 60][n] ?? 100;
}
export function createSand(level) {
  const field = new Uint8Array(area);
  const order = [];
  for (let i = 0; i < area; i++) {
    const x = i % width,
      y = Math.floor(i / width);
    const wave =
      9 * Math.sin(x / 25 + level) +
      4 * Math.sin((y + x) / 13) +
      2 * Math.random();
    const slope = [0.92, -0.8, 0, 0.55][(level - 1) % 4];
    const curve = level % 4 === 3 ? Math.abs(x - 84) : 0;
    order.push({ i, key: x * slope - y + wave + curve });
  }
  // Equal populations let every bucket fill exactly, even on irregular dunes.
  order
    .sort((a, b) => a.key - b.key)
    .forEach(({ i }, rank) => {
      const band = Math.floor(rank / (capacity * 4));
      field[i] =
        1 + 8 * ((band + level - 1) % 6) + Math.floor(Math.random() * 8);
    });
  return field;
}
export function colorOf(grain) {
  return (grain - 1) >> 3;
}
export function step(field, slots) {
  let changed = false;
  for (let x = 0; x < width; x++) {
    const cup = slots[Math.floor(x / 24)];
    if (!cup || cup.fill === capacity) continue;
    // Pull one matching grain per column through the shallow mixed layer.
    for (let i = area - width + x; i >= area - width * 20; i -= width) {
      if (colorOf(field[i]) !== cup.color) continue;
      cup.fill++;
      field[i] = 0;
      changed = true;
      break;
    }
  }
  for (let row = area - width; row > 0; row -= width) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    for (let x = dir === 1 ? 0 : width - 1; x >= 0 && x < width; x += dir) {
      const i = row + x;
      if (field[i]) continue;
      let from = i - width;
      if (!field[from]) {
        if (!(x > 0 && field[from - 1]) && !(x + 1 < width && field[from + 1]))
          continue;
        const d = Math.random() < 0.5 ? 1 : -1;
        if (x + d >= 0 && x + d < width && field[from + d]) from += d;
        else if (x - d >= 0 && x - d < width && field[from - d]) from -= d;
        else continue;
      }
      field[i] = field[from];
      field[from] = 0;
      changed = true;
    }
  }
  return changed;
}
