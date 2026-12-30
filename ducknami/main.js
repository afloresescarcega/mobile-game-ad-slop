import "@fontsource/luckiest-guy/latin-400.css";
import "@fontsource/lilita-one/latin-400.css";
import "./style.css";
import {
  level,
  offer,
  hats,
  pairs,
  paired,
  themes,
  CHUTE_X,
} from "./levels.js";
import { createGame, step, steer, honk, stars, frontline } from "./sim.js";
import { autopilot } from "./bot.js";
import { createView } from "./render.js";
import { createAudio } from "./audio.js";

const $ = (s) => document.querySelector(s);
const game = $("#game");
const KEY = "ducknami1";
const params = new URLSearchParams(location.search);

const save = { level: 1, hats: [], stars: {}, music: true, sound: true };
try {
  Object.assign(save, JSON.parse(localStorage.getItem(KEY) || "{}"));
} catch {}
// A damaged or hand-edited save must not stop the game from starting.
const levelNumber = (value) => Math.max(1, Math.floor(Number(value)) || 1);
save.level = levelNumber(save.level);
save.hats = [save.hats].flat().filter((id) => hats.some((h) => h.id === id));
save.stars ||= {};
function store() {
  if (params.has("auto")) return; // the demo pilot never touches real progress
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {}
}

// Canvas signs need the font before they are first painted.
await Promise.race([
  document.fonts.load('64px "Lilita One"'),
  new Promise((done) => setTimeout(done, 1500)),
]).catch(() => {});

const view = createView(game);
const audio = createAudio();
audio.set("music", save.music);
audio.set("sound", save.sound);

let current = levelNumber(params.get("level") ?? save.level);
const auto = params.has("auto");
let g,
  mode,
  pointer = null,
  anchor = 0,
  origin = 0,
  streak = 0,
  streakAt = 0,
  total = 0,
  tallyEl,
  seen = {},
  endIn = 0,
  clock = 0,
  seed = 1,
  shownHp,
  shownSquad;
const held = new Set();

function setup() {
  g = createGame(level(current), save.hats, seed++);
  view.setLevel(g, save.hats);
  seen = {};
  endIn = 0;
  held.clear();
  pointer = null;
  $("#place b").textContent = "Level " + current;
  $("#place small").textContent = g.spec.theme.name;
  $("#boss span").textContent = g.spec.theme.bossName;
  $("#boss em").style.transform = "";
  $("#toast").className = "";
  $("#popups").textContent = "";
  $("#danger").className = "";
  shownHp = shownSquad = undefined;
}

function screen(next, html = "", actions = []) {
  mode = next;
  game.dataset.screen = next;
  const overlay = $("#overlay");
  overlay.hidden = !html;
  overlay.className = next;
  const panel = $("#panel");
  panel.className = next === "title" ? "" : "card";
  panel.innerHTML = html;
  for (const [selector, fn] of actions)
    panel.querySelectorAll(selector).forEach((el, i) => {
      el.onclick = () => {
        audio.unlock();
        audio.play("click");
        fn(i);
      };
    });
  const hud = next === "ready" || next === "play" || next === "paused";
  for (const id of ["#boss", "#squad", "#honk", "#place", "#pause"])
    $(id).style.visibility = next === "title" ? "hidden" : "";
  $("#honk").hidden = !hud;
  $("#hint").hidden = next !== "ready";
  $("#hint p").textContent = g.spec.hint;
}

const hat = (id) => hats.find((h) => h.id === id);

function title() {
  setup();
  const closet = hats
    .map((h) => {
      const owned = save.hats.filter((id) => id === h.id).length;
      return owned
        ? `<span title="${h.perk}">${h.icon}${owned > 1 ? `<sub>×${owned}</sub>` : ""}</span>`
        : `<span class="missing" title="Not found yet">${h.icon}</span>`;
    })
    .join("");
  const found = paired(save.hats);
  // Hats you own show up in their pair as a clue; the rest stay dark.
  const secrets = pairs
    .map((p) => {
      const icons = p.hats
        .map(
          (id) =>
            `<i${save.hats.includes(id) ? "" : ' class="missing"'}>${hat(id).icon}</i>`,
        )
        .join("+");
      return `<li>${icons}<small>${found.includes(p) ? p.name : "???"}</small></li>`;
    })
    .join("");
  const owned = new Set(save.hats).size;
  screen(
    "title",
    `<h1 class="logo">DUCKNAMI<small>SQUEAK. MULTIPLY. BONK.</small></h1>
     <div class="closet" role="img" aria-label="${owned} of ${hats.length} hats found">${closet}</div>
     <ul class="secrets" aria-label="${found.length} of ${pairs.length} secret pairs found">${secrets}</ul>
     <button class="primary">▶ PLAY LEVEL ${current}</button>
     ${save.level > 1 ? '<button class="quiet">Start over</button>' : ""}`,
    [
      [".primary", ready],
      [
        ".quiet",
        () => {
          const button = $("#panel .quiet");
          if (!button.dataset.armed) {
            button.dataset.armed = 1;
            button.textContent = "Tap again to erase progress";
            return;
          }
          Object.assign(save, { level: 1, hats: [], stars: {} });
          store();
          current = 1;
          title();
        },
      ],
    ],
  );
}

function ready() {
  setup();
  screen("ready");
  audio.music(g.spec.theme);
  if (auto) start();
}

function start() {
  if (mode !== "ready") return;
  audio.unlock();
  audio.music(g.spec.theme);
  screen("play");
}

let pausedFrom;
function pause() {
  if (mode !== "play" && mode !== "ready") return;
  pausedFrom = mode;
  held.clear();
  pointer = null;
  audio.music(null);
  screen(
    "paused",
    `<h2>Paused</h2><p>Level ${current} • ${g.spec.theme.name}</p>
     <button class="primary">Resume</button>
     <button class="quiet">Restart level</button>
     <button class="quiet">Title screen</button>`,
    [
      [".primary", resume],
      [".quiet", (i) => (i ? title() : ready())],
    ],
  );
}
function resume() {
  screen(pausedFrom);
  audio.music(g.spec.theme);
}

function victory() {
  const count = stars(g);
  save.stars[current] = Math.max(count, save.stars[current] || 0);
  const next = current + 1;
  save.level = Math.max(save.level, next);
  store();
  const choices = offer(current);
  const finale = current % themes.length === 0;
  screen(
    "won",
    `<h2>${finale ? "All five worlds saved!" : g.spec.theme.bossName + " bonked!"}</h2>
     ${finale ? "<p>The bunnies are regrouping. Next round is tougher.</p>" : ""}
     <div class="stars" aria-label="${count} of 3 stars">${"<b>★</b>".repeat(count)}${"★".repeat(3 - count)}</div>
     <p>Pick a hat for your ducks. You keep its power.</p>
     <div class="hats">${choices
       .map((h) => `<button><i>${h.icon}</i><b>${h.perk}</b>${h.text}</button>`)
       .join("")}</div>`,
    [
      [
        ".hats button",
        (i) => {
          const before = paired(save.hats);
          save.hats.push(choices[i].id);
          store();
          current = next;
          const fresh = paired(save.hats).find((p) => !before.includes(p));
          fresh ? reveal(fresh) : ready();
        },
      ],
    ],
  );
}

function reveal(pair) {
  audio.play("gold");
  view.burst(0, 3, -6, 220, 1.3);
  screen(
    "pair",
    `<h2>Secret pair!</h2>
     <div class="pair">${pair.hats.map((id) => hat(id).icon).join("+")}</div>
     <p><b>${pair.name}</b><br>${pair.text}</p>
     <button class="primary">Quack on!</button>`,
    [[".primary", ready]],
  );
}

function defeat(why) {
  const tip =
    why === "boss"
      ? "Keep firing at the boss once the bunnies part."
      : g.squad === 0 && g.boss.hp === g.boss.max
        ? "Hatch more ducks early, then flood the lane through the gate."
        : "Spend the Mega Duck when the line starts flashing.";
  screen(
    "lost",
    `<h2>${why === "boss" ? "Squashed!" : "Fluffed!"}</h2>
     <p>${tip}</p>
     <p>Boss health left: ${Math.ceil(g.boss.hp)}</p>
     <button class="primary">Try again</button>
     <button class="quiet">Title screen</button>`,
    [
      [".primary", ready],
      [".quiet", title],
    ],
  );
}

function toast(text) {
  const el = $("#toast");
  el.textContent = text;
  el.className = "";
  void el.offsetWidth;
  el.className = "show";
}
function popup(text, x, z, cls = "") {
  const box = $("#popups");
  if (box.children.length > 14) box.firstChild.remove();
  const el = document.createElement("span");
  el.textContent = text;
  el.className = cls;
  const [px, py] = view.project(x + (Math.random() - 0.5), 1.4, z);
  el.style.left = Math.max(52, Math.min(game.clientWidth - 52, px)) + "px";
  el.style.top = py + "px";
  el.onanimationend = () => el.remove();
  box.append(el);
  return el;
}
// A run of eggs counts up in one growing number instead of a pile of +1s.
function tally(value) {
  const chained = clock - streakAt < 0.4 && tallyEl?.isConnected;
  streak = chained ? streak + 1 : 0;
  total = chained ? total + value : value;
  streakAt = clock;
  tallyEl?.remove();
  tallyEl = popup("+" + total, g.x, -0.8, total >= 5 ? "big" : "");
}

function handle(e) {
  view.event(e);
  if (mode === "title") return;
  if (e.type === "fire") audio.play("quack");
  else if (e.type === "pop") audio.play("pop");
  else if (e.type === "gate") audio.play("gate");
  else if (e.type === "bossHit") audio.play("thud");
  else if (e.type === "crateHit") audio.play("crack");
  else if (e.type === "collect") {
    tally(e.value);
    audio.play(e.value > 1 ? "gold" : "egg", streak);
  } else if (e.type === "bite") {
    popup("−1", e.x, e.z, "bad");
    audio.play("bite");
  } else if (e.type === "crateBreak") {
    audio.play("smash");
    toast("GOLDEN EGGS!");
  } else if (e.type === "honk") {
    audio.play("honk");
    toast(g.rush > 0 ? "QUACK ATTACK!" : "MEGA DUCK!");
  } else if (e.type === "lob") {
    audio.play("lob");
    if (!seen.lob) toast("DODGE!");
    seen.lob = true;
  } else if (e.type === "splat") {
    audio.play("splat");
    if (e.hit) popup("SPLAT!", e.x, 0, "bad big");
  } else if (e.type === "win") {
    audio.music(null);
    audio.play("win");
    toast("BONK!");
    view.burst(0, 3, -6, 220, 1.3);
    endIn = 2;
  } else if (e.type === "lose") {
    audio.music(null);
    audio.play("lose");
    endIn = 0.9;
    seen.why = e.why;
  }
}

function update(dt) {
  if (["paused", "won", "lost", "pair"].includes(mode)) return;
  if (mode === "ready") return;
  if (mode === "title") autopilot(g);
  else if (auto) autopilot(g);
  else if (held.size) {
    const dir = (held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0);
    steer(g, g.target + dir * 11 * dt);
  }
  const charged = g.charge >= 1;
  step(g, dt);
  for (const e of g.events) handle(e);
  g.events.length = 0;

  if (mode === "title") {
    // The demo behind the title loops forever.
    if (g.status !== "playing") {
      endIn += dt;
      if (endIn > 2.5) setup();
    }
    return;
  }
  if (g.status !== "playing") {
    if (endIn > 0 && (endIn -= dt) <= 0)
      g.status === "won" ? victory() : defeat(seen.why);
    return;
  }
  if (!charged && g.charge >= 1) {
    audio.play("ready");
    if (!seen.charged) toast("HONK IS READY!");
    seen.charged = true;
  }
  const front = frontline(g);
  audio.intensity(front > -7 || g.boss.z > -12 ? 1 : 0);
  $("#danger").className = front > -3.2 || g.boss.z > -7 ? "on" : "";
  if (front > -3.2 && !seen.close) {
    toast("TOO CLOSE!");
    seen.close = true;
  }
  if (g.shots.length > 150 && !seen.wave) {
    toast("DUCKNAMI!!");
    seen.wave = true;
  }
}

function hud() {
  const b = g.boss;
  const [bx, by] = view.project(b.x, b.r * 2.9, b.z);
  const bar = $("#boss");
  bar.hidden = !b.alive;
  const header = $("header").offsetHeight + 34;
  bar.style.left = bx + "px";
  bar.style.top = Math.max(header + 26, by) + "px";
  if (b.hp !== shownHp) {
    shownHp = b.hp;
    $("#boss b").textContent = Math.ceil(b.hp);
    $("#boss i").style.transform = $("#boss em").style.transform =
      `scaleX(${b.hp / b.max})`;
  }
  const [sx, sy] = view.project(g.x, 0, 1.7);
  const squad = $("#squad");
  // Stay clear of the HONK button in the bottom corner.
  squad.style.left = Math.max(40, Math.min(game.clientWidth - 132, sx)) + "px";
  squad.style.top = Math.min(game.clientHeight - 40, sy) + "px";
  if (g.squad !== shownSquad) {
    squad.className = g.squad < shownSquad ? "hurt" : "";
    shownSquad = g.squad;
    squad.querySelector("b").textContent = g.squad;
  }
  const button = $("#honk");
  const rush = g.rush > 0 && g.status === "playing";
  button.querySelector("b").textContent = rush
    ? "×2  " + Math.ceil(g.rush)
    : "HONK!";
  button.classList.toggle("rush", rush);
  button.disabled = g.charge < 1;
  button.classList.toggle("ready", g.charge >= 1);
  button.style.setProperty("--charge", g.charge * 100 + "%");
}

let previous,
  bank = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, Math.max(0, (now - (previous ?? now)) / 1000));
  previous = now;
  const frozen = mode === "paused";
  if (!frozen) {
    clock += dt;
    // Fixed steps keep the rules identical on 60Hz and 120Hz screens.
    bank += dt;
    while (bank >= 1 / 60) {
      update(1 / 60);
      bank -= 1 / 60;
    }
  }
  view.draw(g, frozen ? 0 : dt, clock);
  hud();
}

// Dragging moves the launcher by the same distance your thumb travels.
const unitsPerPixel = () =>
  1.3 / (view.project(1, 0, 0)[0] - view.project(0, 0, 0)[0]);
game.addEventListener("pointerdown", (e) => {
  if (e.target.closest("button, #overlay") || pointer !== null) return;
  if (mode !== "ready" && mode !== "play") return;
  start();
  pointer = e.pointerId;
  anchor = e.clientX;
  origin = g.x;
  game.setPointerCapture(pointer);
});
game.addEventListener("pointermove", (e) => {
  if (e.pointerId !== pointer || mode !== "play") return;
  const wanted = origin + (e.clientX - anchor) * unitsPerPixel();
  steer(g, wanted);
  // Re-anchor at the walls so reversing responds at once.
  if (g.target !== wanted) {
    origin = g.target;
    anchor = e.clientX;
  }
});
for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
  game.addEventListener(type, (e) => {
    if (e.pointerId === pointer) pointer = null;
  });

const keys = { ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right" };
addEventListener("keydown", (e) => {
  if (e.key === "Escape") return mode === "paused" ? resume() : pause();
  if (mode !== "ready" && mode !== "play") return;
  const dir = keys[e.key];
  if (dir) {
    e.preventDefault();
    start();
    held.add(dir);
  } else if (e.key === " " || e.key === "ArrowUp") {
    e.preventDefault();
    start();
    honk(g);
  }
});
addEventListener("keyup", (e) => held.delete(keys[e.key]));
addEventListener("blur", () => held.clear());

// pointerdown so a second thumb can honk while the first keeps dragging;
// click with no pointer behind it covers keyboard activation.
function release() {
  audio.unlock();
  if (mode !== "ready" && mode !== "play") return;
  start();
  honk(g);
}
$("#honk").addEventListener("pointerdown", release);
$("#honk").addEventListener("click", (e) => e.detail || release());
$("#pause").onclick = pause;
for (const channel of ["music", "sound"]) {
  const button = $("#" + channel);
  button.setAttribute("aria-pressed", save[channel]);
  button.onclick = () => {
    audio.unlock();
    save[channel] = !save[channel];
    button.setAttribute("aria-pressed", save[channel]);
    audio.set(channel, save[channel]);
    store();
    audio.play("click");
  };
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) return;
  pause();
  audio.suspend();
});
// Browsers only start audio from a gesture.
addEventListener("pointerdown", () => audio.unlock());

title();
if (params.has("level")) ready();
requestAnimationFrame(frame);

// Read-only peek for the browser check.
window.ducknami = () => ({
  mode,
  level: current,
  squad: g.squad,
  x: g.x,
  boss: g.boss.hp,
  shots: g.shots.length,
  chute: CHUTE_X,
});
