import "@fontsource/lilita-one/latin.css";
import {
  area,
  width,
  height,
  capacity,
  colors,
  createSand,
  colorOf,
  step,
} from "./sand.js";
const $ = (s) => document.querySelector(s);
const ctx = $("canvas").getContext("2d");
const pixels = ctx.createImageData(width, height);
const palette = colors.flatMap((hex) => {
  const rgb = hex
    .slice(1)
    .match(/../g)
    .map((v) => parseInt(v, 16));
  return [0.6, 0.75, 0.85, 0.95, 1, 1.08, 1.16, 1.35].map((k) =>
    rgb.map((v) => v * k + Math.max(0, k - 1) * 62),
  );
});
const names = ["Indigo", "Blue", "Green", "Yellow", "Orange", "Pink"];
const slots = [];
for (let i = 0; i < 31; i++) {
  if ([8, 16, 17].includes(i)) {
    const wall = document.createElement("div");
    wall.className = i === 8 ? "wall" : "wall short";
    $("#slots").append(wall);
  }
  const el = document.createElement("div");
  el.className = "slot";
  el.dataset.slot = i;
  $("#slots").append(el);
  slots.push(el);
}
let level = 1,
  muted = false,
  audio,
  field,
  cups,
  done,
  drag,
  active;
try {
  level = Number(localStorage.duneLevel) || 1;
  muted = localStorage.duneMute === "true";
} catch {}
function soundLabel() {
  $("#sound").style.opacity = muted ? 0.45 : 1;
  $("#sound").setAttribute("aria-pressed", String(!muted));
}
soundLabel();
function tone(freq) {
  if (muted || !window.AudioContext) return;
  audio ??= new AudioContext();
  const osc = audio.createOscillator(),
    gain = audio.createGain();
  osc.frequency.value = freq;
  gain.gain.value = 0.055;
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.16);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 0.18);
}
$("#sound").onclick = () => {
  muted = !muted;
  soundLabel();
  tone(660);
  try {
    localStorage.duneMute = muted;
  } catch {}
};
function draw() {
  for (let i = 0; i < area; i++) {
    const p = i * 4;
    if (!field[i]) {
      pixels.data[p + 3] = 0;
      continue;
    }
    const rgb = palette[field[i] - 1];
    pixels.data[p] = rgb[0];
    pixels.data[p + 1] = rgb[1];
    pixels.data[p + 2] = rgb[2];
    pixels.data[p + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
}
function update(cup) {
  const pct = Math.floor((100 * cup.fill) / capacity) + "%";
  if (cup.el.firstChild.textContent === pct) return;
  cup.el.firstChild.textContent = pct;
  cup.el.style.setProperty("--pct", pct);
  cup.el.setAttribute("aria-label", names[cup.color] + " " + pct);
}
function start() {
  done = 0;
  active = false;
  field = createSand(level);
  cups = slots.map((slot, i) => {
    slot.replaceChildren();
    if (i < 7) return null;
    const color =
      ([3, 0, 1, 0, 5, 2, 5, 3, 1, 4, 3, 4, 0, 5, 1, 2, 4, 1, 2, 5, 2, 4, 0, 3][
        i - 7
      ] +
        level -
        1) %
      6;
    const el = document.createElement("button");
    el.className = "cup";
    el.style.setProperty("--color", colors[color]);
    el.append(document.createElement("strong"));
    slot.append(el);
    const cup = { el, color, fill: 0 };
    update(cup);
    return cup;
  });
  $("#level").textContent = "Level " + level;
  render();
}
function render() {
  draw();
  let collected = done * capacity;
  cups.forEach((cup, i) => {
    if (!cup) return;
    collected += cup.fill;
    if (cup.fill < capacity) {
      update(cup);
      return;
    }
    done++;
    tone(760 + cup.color * 70);
    cups[i] = null;
    const el = cup.el;
    el.style.pointerEvents = "none";
    el.animate(
      [{ scale: 1 }, { scale: 1.15, offset: 0.3 }, { scale: 0, opacity: 0 }],
      { duration: 220 },
    ).finished.then(() => el.remove());
  });
  $(".wall").textContent = done + " / 24 FILLED";
  $("#meter div").style.width = (100 * collected) / area + "%";
  if (done === 24) {
    active = false;
    promptLevel(true);
  }
}
function promptLevel(win) {
  if (drag) release();
  $("h2").textContent = win
    ? "Level " + level + " cleared!"
    : "Restart this level?";
  $("#cancel").hidden = win;
  $("#go").textContent = win ? "Next level" : "Restart";
  $("#go").onclick = () => {
    if (win) level++;
    try {
      localStorage.duneLevel = level;
    } catch {}
    $("dialog").close();
    start();
  };
  $("dialog").showModal();
}
$("#reset").onclick = () => promptLevel(false);
$("#cancel").onclick = () => $("dialog").close();
$("dialog").oncancel = (e) => {
  if (done === 24) e.preventDefault();
};
function move(i, j) {
  if (j < 0 || i === j) return;
  const a = cups[i],
    b = cups[j];
  cups[i] = b;
  cups[j] = a;
  slots[j].append(a.el);
  if (b) slots[i].append(b.el);
  tone(300 + a.color * 55);
  active = true;
}
function tap(i) {
  if (i < 7) {
    move(
      i,
      cups.findIndex((c, k) => k >= 7 && !c),
    );
    return;
  }
  let best = -1,
    score = -Infinity;
  for (let j = 0; j < 7; j++) {
    let value = cups[j] ? -1 : 0;
    for (let row = 1; row <= 20; row++)
      for (let x = 0; x < 24; x++) {
        const color = colorOf(field[area - row * width + j * 24 + x]);
        if (color === cups[i].color) value++;
        if (color === cups[j]?.color) value -= 2;
      }
    if (value > score) {
      score = value;
      best = j;
    }
  }
  move(i, best);
}
const board = $("#slots");
board.onpointerdown = (e) => {
  const el = e.target.closest(".cup");
  if (!el || drag || e.button !== 0) return;
  board.setPointerCapture(e.pointerId);
  drag = {
    id: e.pointerId,
    el,
    i: +el.parentNode.dataset.slot,
    x: e.clientX,
    y: e.clientY,
  };
};
board.onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < 6) return;
  drag.moved = true;
  drag.el.classList.add("drag");
  drag.el.style.transform = "translate(" + dx + "px," + dy + "px) scale(1.1)";
  drag.target?.classList.remove("target");
  drag.target = document
    .elementFromPoint(e.clientX, e.clientY)
    ?.closest(".slot");
  drag.target?.classList.add("target");
};
function release() {
  drag.target?.classList.remove("target");
  drag.el.classList.remove("drag");
  drag.el.style.transform = "";
  drag = null;
}
board.onlostpointercapture = board.onpointercancel = (e) => {
  if (drag?.id === e.pointerId) release();
};
board.onpointerup = (e) => {
  if (drag?.id !== e.pointerId) return;
  const { i, moved, target } = drag;
  release();
  if (!moved) tap(i);
  else if (target) move(i, +target.dataset.slot);
};
board.onclick = (e) => {
  if (e.detail === 0 && e.target.closest(".cup"))
    tap(+e.target.closest(".slot").dataset.slot);
};
let last = 0;
function frame(now) {
  if (active && !drag && !$("dialog").open) {
    let count = Math.min(8, Math.floor((now - last) / 8));
    if (count > 0) {
      last = now - ((now - last) % 8);
      while (count-- && active) active = step(field, cups);
      render();
    }
  } else last = now;
  requestAnimationFrame(frame);
}
start();
requestAnimationFrame(frame);
