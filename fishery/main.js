import "@fontsource/lilita-one";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Game, points, prices } from "./game.js";
import { radius, goldenTip, goldenWithin } from "./fish.js";
const mode = new URLSearchParams(location.search).get("mode");
// The golden fish promise outlives a reload, even though the run does not.
let dry = 0;
try {
  dry = Number(localStorage.fisheryDry);
} catch {}
if (!Number.isInteger(dry) || dry < 0 || dry >= goldenWithin) dry = 0;
const game = new Game(
    true,
    ["direct", "combined"].includes(mode) ? mode : "kitchen",
    dry,
  ),
  p = game.p;
const $ = (id) => document.getElementById(id);
$("mode").value = game.direct ? "direct" : game.fish ? "combined" : "kitchen";
$("mode").onchange = (e) => (location.search = "?mode=" + e.target.value);
const renderer = new T.WebGLRenderer({ antialias: true });
document.body.prepend(renderer.domElement);
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-7, 7, 12, -12, 0.1, 100);
scene.background = new T.Color(0x24aaca);
scene.add(new T.HemisphereLight(0xfffaff, 0xc6d8ff, 2));
const sun = new T.DirectionalLight(0xffefd9, 2.2);
sun.position.set(-5, 10, 4);
scene.add(sun);
const navy = 0x233952,
  snow = 0xf5ffff,
  red = 0xf34539,
  gold = 0xffb725,
  wood = 0x995335,
  mint = 0x51ef83;
const materials = new Map();
function put(parent, obj, x, y, z) {
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
function group(parent, x = 0, y = 0, z = 0) {
  return put(parent, new T.Group(), x, y, z);
}
const cube = new RoundedBoxGeometry(1, 1, 1, 1, 0.09),
  disc = new T.CylinderGeometry(0.5, 0.5, 1, 20),
  sphere = new T.SphereGeometry(0.5, 12, 8);
function shape(parent, geo, color, x, y, z, w, h, d) {
  if (!materials.has(color))
    materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.8 }));
  const m = put(parent, new T.Mesh(geo, materials.get(color)), x, y, z);
  m.scale.set(w, h, d);
  return m;
}
const box = (parent, ...args) => shape(parent, cube, ...args);
const round = (parent, c, x, y, z, w, h, d = w) =>
  shape(parent, disc, c, x, y, z, w, h, d);
const ball = (parent, c, x, y, z, w, h = w, d = w) =>
  shape(parent, sphere, c, x, y, z, w, h, d);
function shadow(parent, x, z, w, d = w) {
  const m = round(parent, 0x513033, x, 0.015, z, w, 0.015, d);
  m.material.transparent = true;
  m.material.opacity = 0.24;
}
const dock = group(scene);
function deck(z, len) {
  box(dock, wood, 0, -0.54, z, 11.65, 0.85, len);
  for (let i = 0; i < len; i++) {
    const row = z - len / 2 + i + 0.5;
    box(
      dock,
      [0xe7a365, 0xf3b773, 0xf6bd7d, 0xefae69][i % 4],
      0,
      -0.12,
      row,
      11.55,
      0.23,
      0.987,
    );
    for (const x of [-5.48, 5.48])
      round(dock, wood, x, 0.003, row, 0.085, 0.015);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i <= len; i += 3) {
      const a = z - len / 2 + i,
        x = side * 5.85;
      round(dock, wood, x, -0.13, a, 0.48, 1.7);
      round(dock, snow, x, 0.74, a, 0.53, 0.17);
      round(dock, navy, x, 0.36, a, 0.5, 0.13);
      if (i < len - 2) box(dock, 0xfbe6b7, x, 0.34, a + 1.5, 0.105, 0.105, 3);
    }
  }
}
if (!game.direct) deck(-1, 18);
else {
  box(dock, wood, 3.5, -0.45, 6.4, 3.4, 0.8, 4.4);
  for (let i = 0; i < 5; i++)
    box(dock, 0xe7a365, 3.5, -0.09, 4.5 + i * 0.83, 3.38, 0.18, 0.8);
  ball(dock, snow, 3.5, 0.04, 4.35, 3.8, 0.82, 1.24);
}
for (let i = 0; i < 140; i++)
  box(
    dock,
    i % 3 ? 0x5ed5e6 : 0x98eff5,
    Math.sin(i * 82) * 17,
    -0.68,
    Math.cos(i * 27) * 18,
    0.3 + (i % 6) * 0.23,
    0.04,
    0.11,
  );
for (let i = 0; i < 13; i++) {
  const x = i * 2 - 12,
    z = -10.5 - Math.sin(i) * 0.54;
  ball(dock, snow, x, -0.4, z, 4, 1.6, 4);
  if (Math.abs(x) < 4) continue;
  for (let j = 0; j < 3; j++) {
    const size = 2.35 - j * 0.43;
    for (let k = 0; k < 2; k++)
      shape(
        dock,
        new T.ConeGeometry(0.5, 1, 9),
        k ? snow : 0x13827c,
        x,
        1 + j * 0.73 + k * 0.28,
        z,
        size - k * 0.17,
        2,
        size - k * 0.17,
      );
  }
}
for (const x of [-5.4, 5.4]) {
  ball(dock, snow, x, 0.06, -8, 1.6, 0.7, 4);
  const ring = put(
    dock,
    new T.Mesh(new T.TorusGeometry(0.54, 0.15, 10, 28), materials.get(snow)),
    x,
    0.46,
    7.92,
  );
  ring.rotation.x = 1.2;
  for (let i = 0; i < 4; i++)
    box(
      ring,
      red,
      Math.cos(i * 1.57) * 0.54,
      Math.sin(i * 1.57) * 0.54,
      0,
      0.34,
      0.34,
      0.33,
    );
}
function person(parent, x, z, color, chef = false) {
  const g = group(parent, x, 0, z);
  shadow(g, 0, 0, 1.05, 0.72);
  for (const s of [-1, 1]) {
    box(g, navy, s * 0.19, 0.16, 0.05, 0.31, 0.32, 0.45);
    ball(g, color, s * 0.395, 0.57, 0.08, 0.27, 0.5, 0.32);
  }
  box(g, color, 0, 0.57, 0, 0.72, 0.65, 0.59);
  box(g, chef ? navy : gold, 0, 0.83, 0, 0.76, 0.16, 0.64);
  box(g, 0xffbc87, 0, 1.13, 0, 0.74, 0.59, 0.69);
  for (const s of [-1, 1])
    ball(g, navy, s * 0.15, 1.14, 0.344, 0.083, 0.126, 0.063);
  round(g, chef ? snow : color, 0, 1.45, 0, 0.91, 0.26);
  if (chef)
    for (let i = -1; i <= 1; i++)
      ball(g, snow, i * 0.28, 1.69 - Math.abs(i) * 0.06, 0, 0.59, 0.53, 0.8);
  else {
    ball(g, color, 0, 1.55, 0, 0.82, 0.46, 0.81);
    ball(g, snow, 0, 1.81, 0, 0.21);
  }
  return g;
}
const hero = person(scene, p.x, p.z, 0x068aff, true);
hero.scale.setScalar(1.16);
const halo = put(
  scene,
  new T.Mesh(
    new T.RingGeometry(0.68, 0.77, 36),
    new T.MeshBasicMaterial({ color: 0xffed56, side: T.DoubleSide }),
  ),
  0,
  0.04,
  0,
);
halo.rotation.x = -Math.PI / 2;
function food(parent, raw) {
  const g = group(parent);
  if (raw) {
    round(g, navy, 0, 0.09, 0, 0.84, 0.17, 0.57);
    round(g, 0xff7963, 0, 0.19, 0, 0.79, 0.09, 0.53);
    round(g, 0xffe8be, 0, 0.24, 0, 0.17, 0.03);
  } else {
    round(g, snow, 0, 0.05, 0, 0.91, 0.1);
    box(g, 0xe97924, 0, 0.17, 0, 0.65, 0.18, 0.45);
    for (let i = -1; i <= 1; i++)
      box(g, 0x913d20, i * 0.16, 0.266, 0, 0.053, 0.025, 0.4).rotation.y = 0.28;
    ball(g, 0x4aab27, 0.21, 0.26, 0.18, 0.23, 0.14, 0.2);
  }
  return g;
}
function pile(parent, x, y, z, raw, max = 10) {
  const models = Array.from({ length: max }, (_, i) => {
    const m = food(parent, raw);
    m.position.set(x, y + 0.24 * i, z);
    return m;
  });
  return (n) => models.forEach((m, i) => (m.visible = i < n));
}
const hands = [true, false].map((raw) => pile(hero, 0, 0.77, 0.61, raw, 5));
function station(id, color, w = 2.55, d = 1.5) {
  const [x, z] = points[id],
    g = group(scene, x, 0, z);
  shadow(g, 0.1, 0.12, w * 1.2, d * 1.38);
  box(g, navy, 0, 0.39, 0, w, 0.76, d);
  box(g, color, 0, 0.48, 0, w + 0.04, 0.45, d + 0.04);
  box(g, snow, 0, 0.83, 0, w + 0.12, 0.16, d + 0.12);
  return g;
}
const raw = station("raw", 0x199bba, 2.15),
  tray = station("tray", gold),
  grill = station("grill", red, 2.95, 1.9);
for (const g of [raw, tray])
  for (const s of [-1, 1]) box(g, wood, s * 1, 0.99, 0, 0.1, 0.24, 1.5);
const stacks = [raw, tray].map((g) =>
  [-0.48, 0.48].map((x) => pile(g, x, 0.92, 0, g === raw, 5)),
);
box(grill, navy, 0, 0.95, 0, 2.95, 0.17, 1.84);
const heat = box(grill, 0xff5608, 0, 1.05, 0, 2.68, 0.05, 1.46);
for (let i = -6; i <= 6; i++)
  box(grill, navy, i * 0.2, 1.1, 0, 0.09, 0.1, 1.59);
const steak = food(grill, true);
steak.position.y = 1.16;
steak.scale.setScalar(1.5);
const steam = Array.from({ length: 5 }, () => ball(grill, snow, 0, 0, 0, 0.17));
const counters = game.counters.map(({ id }) => {
  const g = station(id, 0x00b495, 2.92);
  for (let i = -4; i <= 4; i++)
    box(g, i % 2 ? snow : red, i * 0.32, 0.63, 0.8, 0.325, 0.48, 0.12);
  const queue = Array.from({ length: 6 }, (_, i) =>
    person(
      g,
      ((i % 2) - 0.5) * 1.12,
      -1.5 - Math.floor(i / 2) * 1.35,
      [red, 0x008ac8, gold, 0xae62df, 0x19af89, 0xff6888][i],
    ),
  );
  return {
    g,
    queue,
    served: 0,
    advance: 0,
    show: pile(g, 0, 0.92, 0, false, 5),
  };
});
const bills = Array.from({ length: 7 }, (_, i) => {
  const g = group(scene, 0.35, 0.1 + i * 0.14, -3.75);
  box(g, 0x098149, 0, 0, 0, 1.04, 0.15, 0.64);
  box(g, mint, 0, 0.08, 0, 1, 0.04, 0.59);
  box(g, 0xffdf75, 0, 0.1, 0, 0.23, 0.04, 0.61);
  g.rotation.y = i % 2 ? 0.14 : -0.1;
  return g;
});
const pads = {};
for (const id in prices) {
  const [x, z] = points[id],
    g = group(scene, x, 0, z);
  pads[id] = g;
  round(g, snow, 0, 0.05, 0, 2.08, 0.1);
  round(g, 0x27ce77, 0, 0.115, 0, 1.9, 0.08);
}
const belts = game.belts.map(({ path, length }, i) => {
  const g = group(scene),
    curve = new T.CurvePath();
  const v = path.map(([x, z]) => new T.Vector3(x, 0.49, z));
  let last = v[0];
  for (let j = 1; j < v.length; j++) {
    const a = v[j],
      end = j === v.length - 1 ? a : a.clone().lerp(v[j - 1], 0.21);
    curve.add(new T.LineCurve3(last, end));
    if (j < v.length - 1) {
      last = a.clone().lerp(v[j + 1], 0.21);
      curve.add(new T.QuadraticBezierCurve3(end, a, last));
    }
  }
  function place(obj, t, y) {
    obj.position.copy(curve.getPointAt(t));
    obj.position.y = y;
    const d = curve.getTangentAt(t);
    obj.rotation.y = Math.atan2(d.x, d.z);
  }
  for (let j = 0; j < length * 3; j++) {
    const part = group(g);
    place(part, j / (length * 3), 0.45);
    box(part, navy, 0, 0, 0, 1.13, 0.33, 0.47);
    box(part, 0x647d90, 0, 0.17, 0, 0.91, 0.06, 0.28);
    if (j % 3 === 0)
      for (const s of [-1, 1])
        box(part, gold, s * 0.16, 0.212, 0, 0.38, 0.04, 0.09).rotation.y =
          s * 0.46;
  }
  const items = Array.from({ length: Math.ceil(length) + 1 }, () =>
    food(g, !i),
  );
  return (belt) => {
    g.visible = game.built(["input", "output", "right"][i]);
    items.forEach((m, j) => {
      m.visible = j < belt.items.length;
      if (m.visible) place(m, belt.items[j] / length, 0.67);
    });
  };
});
let sound = true,
  ctx,
  hiss;
function audio() {
  if (!sound) return;
  if (!ctx) {
    ctx = new AudioContext();
    const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = b.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() - 0.5) ** 3;
    const noise = ctx.createBufferSource();
    noise.buffer = b;
    noise.loop = true;
    hiss = ctx.createGain();
    hiss.gain.value = 0;
    noise.connect(hiss).connect(ctx.destination);
    noise.start();
  }
  if (ctx.state === "suspended") ctx.resume();
}
function tone(freq, delay = 0) {
  if (!ctx || !sound) return;
  const t = ctx.currentTime + delay,
    o = ctx.createOscillator(),
    v = ctx.createGain();
  o.frequency.value = freq;
  o.frequency.exponentialRampToValueAtTime(freq * 1.32, t + 0.1);
  v.gain.value = 0.065;
  v.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
  o.connect(v).connect(ctx.destination);
  o.start(t);
  o.stop(t + 0.16);
}
$("sound").onclick = () => {
  sound = !sound;
  $("sound").textContent = sound ? "Sound on" : "Muted";
  audio();
};
const keys = new Set();
let drag = null,
  dx = 0,
  dz = 0,
  moved = false;
onkeydown = (e) => {
  keys.add(e.key.toLowerCase());
  audio();
};
onkeyup = (e) => keys.delete(e.key.toLowerCase());
onpointerdown = (e) => {
  if (e.target.closest("button,select") || drag) return;
  audio();
  drag = e;
  const s = $("stick").style;
  s.display = "block";
  s.left = e.clientX - 43 + "px";
  s.top = e.clientY - 43 + "px";
};
onpointermove = (e) => {
  if (e.pointerId !== drag?.pointerId) return;
  const x = e.clientX - drag.clientX,
    z = e.clientY - drag.clientY,
    r = Math.max(34, Math.hypot(x, z));
  dx = x / r;
  dz = z / r;
  $("stick").firstChild.style.transform =
    "translate(" + dx * 34 + "px," + dz * 34 + "px)";
};
function stop() {
  drag = null;
  dx = dz = 0;
  $("stick").style.display = "none";
}
onpointercancel = onpointerup = (e) => {
  if (e.pointerId === drag?.pointerId) stop();
};
onblur = () => {
  stop();
  keys.clear();
};
let width, height;
onresize = () => {
  width = innerWidth;
  height = innerHeight;
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.setSize(width, height);
  const h = Math.max(18, (13 * height) / width),
    w = (h * width) / height;
  Object.assign(camera, {
    left: -w / 2,
    right: w / 2,
    top: h / 2,
    bottom: -h / 2,
  });
  camera.updateProjectionMatrix();
};
onresize();
const tags = {};
const highlighted = {};
function label(id, title, target = false, y = 2.15) {
  if (!tags[id])
    tags[id] = $("labels").appendChild(document.createElement("div"));
  const tag = tags[id],
    [x, z] = points[id],
    v = new T.Vector3(x, y, z).project(camera);
  tag.style.left = ((1 + v.x) * width) / 2 + "px";
  tag.style.top = ((1 - v.y) * height) / 2 + "px";
  tag.className =
    "tag" +
    (id in prices ? " pad" : "") +
    (target ? " target" : highlighted[id] > time ? " on" : "");
  if (tag.innerHTML !== title) tag.innerHTML = title;
  tag.hidden = false;
}
const names = {
  wide: "Wide wheel",
  feeder: "Feeder",
  input: "Inlet belt",
  output: "Serve belt",
  second: "Counter B",
  right: "Belt B",
};
function goal() {
  if (p.load.count)
    return p.load.type === "raw"
      ? "grill"
      : game.counters[0].stock.count === 5 && game.built("second")
        ? "b"
        : "a";
  const pad = game.pads.find((id) => !["wide", "feeder"].includes(id));
  if (pad && p.wallet + (game.paid[pad] || 0) >= prices[pad]) return pad;
  if (game.cash >= 25 || (game.cash && game.built("output"))) return "cash";
  if (game.built("output")) return null;
  if (
    game.tray.count ||
    game.grill.count ||
    game.cook !== null ||
    game.built("input")
  )
    return "tray";
  if (game.counters[0].stock.count || game.cash) return "cash";
  return "raw";
}
function fishingDock() {
  deck(13.5, 11);
  const fish = game.fish;
  const launcher = group(scene, 0, 0, 18);
  round(launcher, navy, 0, 0.25, 0, 1.7, 0.48);
  box(launcher, gold, 0, 0.69, 0, 1, 0.64, 1.3);
  box(launcher, navy, 0, 1, 0.57, 0.4, 0.43, 2);
  const tether = box(scene, snow, 0, 0.68, 18, 0.05, 0.05, 1);
  const body = group(scene),
    head = group(scene);
  const face = ball(head, 0x2280aa, 0, 0, 0, 1.9, 1.6, 1.94);
  ball(head, snow, 0, 0.7, 0.32, 0.54);
  ball(head, navy, 0, 0.89, 0.39, 0.3);
  const rings = Array.from({ length: 36 }, (_, i) => {
    const r = radius(12 - i / 3);
    const ring = round(body, 0x2183b3, i * 0.125, 0, 0, 1.65 * r, 0.134, 2 * r);
    ring.rotation.z = Math.PI / 2;
    return ring;
  });
  const flesh = 0xff7963;
  const saw = round(scene, 0xb5dae4, 0, 0, 0, 1.86, 0.13);
  saw.rotation.z = Math.PI / 2;
  for (let j = 0; j < 12; j++)
    box(
      saw,
      navy,
      0.5 * Math.sin(j * 0.524),
      0,
      0.5 * Math.cos(j * 0.524),
      0.085,
      1.3,
      0.085,
    );
  const shaft = group(scene, 2, 0.94, 13.5);
  shaft.rotation.y = -0.38;
  const wheel = group(shaft);
  const blade = round(wheel, 0xaed8e4, 0, 0, 0, 1.86, 0.36);
  blade.rotation.z = Math.PI / 2;
  const rim = put(
    wheel,
    new T.Mesh(new T.TorusGeometry(0.9, 0.12, 8, 32), materials.get(gold)),
    0,
    0,
    0,
  );
  rim.rotation.y = Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    box(
      wheel,
      navy,
      0.2,
      0.58 * Math.sin(a),
      0.58 * Math.cos(a),
      0.14,
      0.14,
      0.58,
    ).rotation.x = -a;
  }
  round(wheel, red, 0, 0, 0, 0.5, 0.58).rotation.z = Math.PI / 2;
  const feeder = group(scene);
  box(feeder, navy, -0.5, 0.13, 13.5, 5.5, 0.24, 2);
  for (let i = -3; i < 2; i++)
    for (const s of [-1, 1])
      box(feeder, gold, i, 0.27, 13.5 + s * 0.38, 0.18, 0.05, 0.88).rotation.y =
        -s * 0.54;
  const strips = Array.from({ length: 4 }, () =>
    put(
      scene,
      new T.Mesh(
        new T.TorusGeometry(0.35, 0.095, 8, 16, 4.5),
        materials.get(0x2183b3),
      ),
      0,
      0,
      0,
    ),
  );
  const direct = game.direct;
  if (direct) {
    raw.visible = tray.visible = grill.visible = false;
    counters[0].g.position.set(3.5, 0, 10.2);
    bills.forEach((m) => {
      m.position.x = 3.5;
      m.position.z = 10.95;
      m.position.y += 0.86;
    });
  }
  return () => {
    const { phase, elapsed: t, progress, back, stalled, full, shown } = fish;
    const skin = shown ? gold : 0x2183b3;
    face.material = materials.get(shown ? gold : 0x2280aa);
    const reel = phase === "reel",
      cut = phase === "cut",
      arc = phase === "arc",
      peel = phase === "peel",
      feed = phase === "feed";
    const z = reel
      ? 24 - 3.6 * t
      : cut
        ? 20.4
        : arc
          ? 20.4 - 6.9 * t
          : phase === "idle"
            ? 24
            : 13.5;
    body.position.set(
      feed ? back : -2.5,
      arc ? 0.3 + t * 0.83 + Math.sin(Math.PI * t) * 3 : z > 19 ? 0.3 : 1.13,
      z,
    );
    head.visible = z > 19 || arc;
    head.position.set(-3.25, cut ? 0.3 - t : 0.3, z + (arc ? 8 * t : 0));
    tether.visible = reel;
    tether.scale.z = z - 18;
    tether.position.z = (z + 18) / 2;
    saw.visible = cut;
    saw.position.set(-2.55, 1, 19.2 + t * 2.4);
    saw.rotation.x = time * 18;
    rings.forEach((r, i) => {
      r.visible = !feed || r.position.x + back <= 2;
      r.material = materials.get(
        feed || (peel && i < 36 * t) ? (shown ? 0xffdf75 : flesh) : skin,
      );
    });
    strips.forEach((m, i) => {
      m.visible = peel;
      m.material = materials.get(skin);
      m.position.set(
        -2.5 + 4.5 * t - i * 0.22,
        2 + Math.sin(t * 3 + i),
        13.5 + Math.cos(i * 3),
      );
      m.rotation.z = time * 8;
    });
    feeder.visible = game.built("feeder");
    wheel.scale.setScalar(game.built("wide") ? 1.44 : 1);

    if (feed && !full && !stalled && (fish.pushing || feeder.visible))
      wheel.rotateX(0.15);
    rim.material = materials.get(
      stalled && Math.sin(time * 16) > 0 ? red : gold,
    );
    if (stalled && fish.pushing)
      hero.rotation.z = -0.22 + Math.sin(time * 38) * 0.06;
    label(
      "launch",
      phase === "idle" ? "Catch fish" : feed ? "Harpoon" : phase.toUpperCase(),
      phase === "idle",
      2.1,
    );
    label(
      "wheel",
      stalled
        ? "Wider wheel!"
        : full
          ? "Full"
          : feed
            ? Math.floor(progress) + " / 12"
            : "Slicer",
      stalled,
      3,
    );
    if (feed && !stalled && !full && !feeder.visible) {
      points.push = [back - 0.65, 13.5];
      label("push", "Push →", true, 0.46);
    }
    if (direct && game.cash) label("dockCash", "$" + game.cash, true, 2.6);
  };
}
const dockView = game.fish ? fishingDock() : null;
// Batch the fixed scenery so a row of planks or posts costs one draw per material.
function batchScenery(root) {
  const groups = new Map();
  root.updateMatrixWorld(true);
  root.traverse((m) => {
    if (!m.isMesh || m.children.length || m.parent !== root) return;
    const key = m.geometry.uuid + m.material.uuid;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(m);
  });
  for (const models of groups.values()) {
    if (models.length < 2) continue;
    const { geometry, material } = models[0];
    const batch = new T.InstancedMesh(geometry, material, models.length);
    models.forEach((m, i) => {
      batch.setMatrixAt(i, m.matrix);
      root.remove(m);
    });
    root.add(batch);
  }
}
batchScenery(dock);

let focus = game.fish ? 14 : -1,
  time = 0,
  previous = performance.now();
const fx = [];
function event([type, id, n]) {
  highlighted[id] = time + 0.38;
  if (type === "launch" || type === "cut" || type === "peel") {
    for (let i = 1; i < 15; i++)
      tone(
        type === "cut"
          ? 75 + (i % 2) * 25
          : type === "launch"
            ? 180 + i * 12
            : 320 - i * 13,
        i * 0.063,
      );
  }
  if (type === "cut") {
    try {
      localStorage.fisheryDry = game.fish.dry;
    } catch {}
  }
  if (type === "golden")
    for (let i = 0; i < 6; i++) tone([660, 880, 1100][i % 3] * 1.1, i * 0.09);
  const [x, z] = points[game.direct && id === "a" ? "dockCash" : id];
  if (type === "slice") {
    const m = food(scene, true);
    fx.push({
      m,
      start: new T.Vector3(2, 1, 13.5),
      end: new T.Vector3(...(game.direct ? [3.5, 1, 10.2] : [-3.65, 1, 3])),
      age: 0,
    });
  }
  tone(
    {
      launch: 125,
      cut: 85,
      arc: 270,
      peel: 350,
      feed: 450,
      slice: 710,
      pay: 400 + game.paid[id] * 12,
      build: 105,
      pickup: 480,
      drop: 235,
      ready: 320,
      cash: 860,
      golden: 1320,
      sale: 620,
    }[type],
  );
  if (type === "pickup")
    for (let i = 1; i < n; i++) tone(480 + i * 95, i * 0.05);
  if (
    type === "sale" ||
    type === "build" ||
    type === "pickup" ||
    type === "drop"
  ) {
    for (let i = 0; i < (n || 8); i++) {
      const m = n
        ? food(scene, p.load.type === "raw")
        : ball(scene, type === "sale" ? snow : gold, 0, 0, 0, 0.36);
      const start = new T.Vector3(x, 1, z - (type === "sale" ? 1.5 : 0)),
        end = n
          ? new T.Vector3(p.x, 1.3, p.z)
          : start
              .clone()
              .add(new T.Vector3(Math.sin(i * 5), 0.8, Math.cos(i * 5)));
      fx.push({ m, start, end, reverse: type === "drop", age: -0.035 * i });
    }
  }
}
function frame(now) {
  const dt = Math.min(0.15, (now - previous) / 1000);
  previous = now;
  time += dt;
  const x = dx + Number(keys.has("d")) - Number(keys.has("a")),
    z = dz + Number(keys.has("s")) - Number(keys.has("w"));
  const walking = Math.hypot(x, z) > 0.01;
  moved ||= walking;
  game.step(dt, x, z);
  game.events.splice(0).forEach(event);
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i];
    f.age += dt;
    const t = Math.max(0, f.age / 0.36);
    if (t >= 1) {
      scene.remove(f.m);
      fx.splice(i, 1);
      continue;
    }
    f.m.visible = f.age >= 0;
    f.m.position.lerpVectors(f.start, f.end, f.reverse ? 1 - t : t);
    f.m.position.y += Math.sin(t * Math.PI) * 1.1;
    f.m.scale.setScalar(1 - t * 0.7);
  }
  hero.position.set(
    p.x,
    walking ? Math.abs(Math.sin(time * 13)) * 0.12 : 0,
    p.z,
  );
  hero.rotation.z =
    Math.sin(time * (walking ? 13 : 3)) * (walking ? 0.08 : 0.025);
  hero.rotation.y = x * 0.4;
  halo.position.set(p.x, 0.04, p.z);
  hands.forEach((show, i) =>
    show((p.load.type === "raw" ? 0 : 1) === i ? p.load.count : 0),
  );
  const follow = game.direct
    ? 14
    : game.fish
      ? Math.max(-1, Math.min(14, p.z - 2))
      : -1 + Math.sign(p.z) * Math.max(0, Math.abs(p.z) - 2) * 0.12;
  focus += (follow - focus) * (1 - Math.exp(-5 * dt));
  camera.position.set(0, 24, 18 + focus);
  camera.lookAt(0, 0, focus);
  camera.updateMatrixWorld();
  const target = goal();
  for (const tag of Object.values(tags)) tag.hidden = true;
  dockView?.();
  for (const [i, id] of ["raw", "tray"].entries()) {
    const count = game[id].count;
    stacks[i][0](Math.ceil(count / 2));
    stacks[i][1](Math.floor(count / 2));
    if (!game.direct)
      label(id, (i ? "Meals " : "Raw ") + count, id === target, 2.55);
  }
  heat.visible = steak.visible = game.cook !== null;
  if (hiss) hiss.gain.value = sound && game.cook > 0 ? 0.24 : 0;
  steam.forEach((m, i) => {
    const t = (time + i * 0.2) % 1;
    m.visible = game.cook > 0;
    m.position.set(Math.sin(i * 4) * 0.95, 1.5 + t, -0.25);
    m.scale.setScalar(1 - t);
  });
  if (!game.direct)
    label(
      "grill",
      "Grill " + (game.grill.count + Number(heat.visible)),
      target === "grill",
      2.3,
    );
  game.counters.forEach((c, i) => {
    const { g, queue, show } = counters[i];
    g.visible = !i || game.built("second");
    if (!g.visible) return;
    show(c.stock.count);
    const view = counters[i];
    if (view.served !== c.served) {
      view.served = c.served;
      view.advance = 1;
      queue.push(queue.shift());
    }
    view.advance = Math.max(0, view.advance - dt * 3);
    queue.forEach((q, j) => {
      const row = Math.floor(j / 2);
      q.position.set(
        ((j % 2) - 0.5) * (1 - 2 * view.advance) * 1.12,
        0.06 * Math.sin(time * 3 + j),
        -1.5 - row * 1.35 - (j % 2 ? 1.35 * view.advance : 0),
      );
      q.visible = j !== 5 || view.advance < 0.2;
    });
    if (!game.direct)
      label(
        c.id,
        "Serve " + c.id.toUpperCase() + " · " + c.stock.count,
        target === c.id,
        1.9,
      );
  });
  bills.forEach((m, i) => (m.visible = game.cash > i * 5));
  if (game.cash && !game.direct)
    label("cash", "$" + game.cash, target === "cash", 1.3);
  for (const [id, g] of Object.entries(pads)) {
    g.visible = game.pads.includes(id);
    if (g.visible)
      label(
        id,
        names[id] + "<br>$" + (prices[id] - (game.paid[id] || 0)),
        target === id,
        0.15,
      );
  }
  belts.forEach((update, i) => update(game.belts[i]));
  $("wallet").textContent = "$ " + p.wallet;
  $("stock").textContent = p.load.count
    ? p.load.count + (p.load.type === "raw" ? " raw" : " meals")
    : "Empty hands";
  $("golden").hidden = !game.fish;
  if (game.fish) {
    const { shown, goldenIn } = game.fish;
    $("golden").classList.toggle("on", shown || goldenIn === 1);
    $("golden").textContent = shown
      ? "★ Golden fish! +$" + goldenTip + " a slice"
      : goldenIn === 1
        ? "★ Next catch is golden!"
        : "★ Golden fish within " + goldenIn + " catches";
  }
  $("hint").textContent = !moved
    ? "Drag to move  •  WASD"
    : game.built("output")
      ? "Auto serving  •  " +
        game.counters.reduce((s, c) => s + c.served, 0) +
        " sold"
      : p.load.count
        ? "Take to " + (p.load.type === "raw" ? "grill" : "counter")
        : target === "cash"
          ? "Collect cash"
          : target === "tray"
            ? "Pick up meals"
            : names[target]
              ? "Stand on " + names[target]
              : "Pick up raw fish";
  if (game.fish && p.z <= 7 && !p.load.count) {
    if (game.fish.stalled && p.wallet >= 15)
      $("hint").textContent = "↓ Buy wide wheel";
    else if (
      game.fish.phase === "idle" &&
      !game.tray.count &&
      !game.grill.count &&
      !game.raw.count &&
      !game.cash
    )
      $("hint").textContent = "↓ Catch another fish";
  }
  if (game.fish && p.z > 7) {
    const f = game.fish;
    $("hint").textContent =
      f.phase === "idle"
        ? "Walk to harpoon"
        : f.phase !== "feed"
          ? "Preparing fish…"
          : f.stalled
            ? p.wallet >= 15
              ? "Buy wide wheel"
              : game.direct
                ? "Collect cash"
                : "↑ Cook at kitchen"
            : f.full
              ? "Storage full"
              : game.built("feeder")
                ? "Auto feeding"
                : "Push fish right";
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
