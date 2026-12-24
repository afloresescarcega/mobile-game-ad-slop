// Original music and sound effects, synthesised so there is nothing to download.
const note = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Scale degrees for two four-bar phrases of sixteenths; null rests.
const lead = `
0 . 2 . 3 . 4 . . 3 . 2 . . 0 .
1 . 1 2 . 3 . . 4 . 3 . 2 . . .
0 . 2 . 3 . 4 . 5 . . 4 . 3 . 4
5 . 4 . 3 . 2 . 3 . . . 0 . . .
7 . . 5 . 4 . . 5 . 4 . 3 . . .
4 . 4 . 5 . 4 . 2 . . 1 . 2 . .
7 . . 5 . 4 . . 5 . 7 . 8 . . 7
5 . 4 . 2 . 3 . 0 . . . . . . .
`
  .trim()
  .split(/\s+/)
  .map((s) => (s === "." ? null : Number(s)));
const chords = [0, 0, 5, 7, 0, 0, 7, 0];

export function createAudio() {
  let ctx, out, musicBus, sfxBus, noise, timer;
  let theme,
    stepIndex = 0,
    nextAt = 0,
    heat = 0;
  const on = { music: true, sound: true };
  const last = {};

  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!ctx) {
      ctx = new Audio();
      out = ctx.createDynamicsCompressor();
      out.connect(ctx.destination);
      musicBus = ctx.createGain();
      sfxBus = ctx.createGain();
      musicBus.connect(out);
      sfxBus.connect(out);
      noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      apply();
    }
    if (ctx.state === "suspended") ctx.resume();
  }
  function apply() {
    if (!ctx) return;
    musicBus.gain.value = on.music ? 0.55 : 0;
    sfxBus.gain.value = on.sound ? 0.9 : 0;
  }

  function tone(bus, at, type, from, to, length, volume, filter) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    let head = osc;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = filter;
      f.Q.value = 2.5;
      head = osc.connect(f);
    }
    head.connect(gain).connect(bus);
    osc.start(at);
    osc.stop(at + length + 0.02);
  }
  function hiss(bus, at, length, volume, pass) {
    const source = ctx.createBufferSource(),
      gain = ctx.createGain(),
      f = ctx.createBiquadFilter();
    source.buffer = noise;
    f.type = "highpass";
    f.frequency.value = pass;
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(f).connect(gain).connect(bus);
    source.start(at);
    source.stop(at + length + 0.02);
  }

  const gaps = {
    quack: 0.11,
    pop: 0.06,
    thud: 0.09,
    crack: 0.1,
    bite: 0.14,
    gate: 0.22,
  };
  function play(name, pitch = 0) {
    if (!ctx || !on.sound) return;
    const t = ctx.currentTime;
    if (t - (last[name] ?? -9) < (gaps[name] || 0)) return;
    last[name] = t;
    const s = (...a) => tone(sfxBus, t, ...a);
    if (name === "quack") {
      const p = 330 + Math.random() * 190;
      s("sawtooth", p * 1.35, p * 0.7, 0.1, 0.16, 1150);
    } else if (name === "pop")
      hiss(sfxBus, t, 0.05, 0.1, 1800 + Math.random() * 1500);
    else if (name === "egg") {
      const f = note(72 + Math.min(24, pitch));
      s("sine", f, f * 1.02, 0.12, 0.2);
      tone(sfxBus, t + 0.05, "sine", f * 1.5, f * 1.52, 0.14, 0.14);
    } else if (name === "gold")
      [0, 4, 7, 12].forEach((n, i) =>
        tone(
          sfxBus,
          t + i * 0.055,
          "triangle",
          note(79 + n),
          note(79 + n),
          0.2,
          0.2,
        ),
      );
    else if (name === "gate") s("triangle", 500, 1250, 0.18, 0.12);
    else if (name === "thud") s("square", 150, 60, 0.09, 0.09);
    else if (name === "crack") hiss(sfxBus, t, 0.07, 0.16, 700);
    else if (name === "smash") {
      hiss(sfxBus, t, 0.45, 0.45, 300);
      s("square", 220, 50, 0.35, 0.18);
      [0, 4, 7, 12, 16].forEach((n, i) =>
        tone(
          sfxBus,
          t + 0.12 + i * 0.07,
          "triangle",
          note(72 + n),
          note(72 + n),
          0.3,
          0.2,
        ),
      );
    } else if (name === "honk") {
      for (const d of [0, 0.28]) {
        tone(sfxBus, t + d, "sawtooth", 196, 165, 0.3 + d, 0.3, 700);
        tone(sfxBus, t + d, "square", 147, 131, 0.3 + d, 0.14);
      }
    } else if (name === "ready") {
      s("square", 660, 660, 0.09, 0.1);
      tone(sfxBus, t + 0.1, "square", 990, 990, 0.16, 0.1);
    } else if (name === "lob") s("sine", 900, 250, 0.6, 0.12);
    else if (name === "splat") hiss(sfxBus, t, 0.22, 0.35, 500);
    else if (name === "bite") s("square", 260, 110, 0.12, 0.1);
    else if (name === "win")
      [0, 4, 7, 12, 7, 12, 16].forEach((n, i) =>
        tone(
          sfxBus,
          t + i * 0.12,
          "square",
          note(67 + n),
          note(67 + n),
          i === 6 ? 0.7 : 0.16,
          0.12,
        ),
      );
    else if (name === "lose")
      [7, 6, 5, 4].forEach((n, i) =>
        tone(
          sfxBus,
          t + i * 0.26,
          "sawtooth",
          note(55 + n),
          note(54 + n),
          i === 3 ? 0.8 : 0.24,
          0.2,
          600,
        ),
      );
    else if (name === "click") s("sine", 700, 900, 0.07, 0.15);
  }

  function schedule() {
    if (!ctx || ctx.state !== "running" || !theme) return;
    const sixteenth = 60 / (126 + heat * 18) / 4;
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
    while (nextAt < ctx.currentTime + 0.15) {
      const i = stepIndex % lead.length;
      const beat = i % 16;
      const chord = chords[Math.floor(i / 16)];
      const { root, scale } = theme;
      const degree = lead[i];
      if (degree !== null) {
        const midi =
          root + scale[degree % 5] + 12 * Math.floor(degree / 5) + 12;
        tone(
          musicBus,
          nextAt,
          "square",
          note(midi),
          note(midi),
          sixteenth * 1.7,
          0.045,
        );
        tone(
          musicBus,
          nextAt,
          "triangle",
          note(midi + 12),
          note(midi + 12),
          sixteenth,
          0.035,
        );
      }
      if (beat % 2 === 0) {
        const bass = root - 24 + chord + (beat % 4 === 2 ? 12 : 0);
        tone(
          musicBus,
          nextAt,
          "triangle",
          note(bass),
          note(bass),
          sixteenth * 1.6,
          0.17,
        );
      }
      if (beat % 8 === 0 || beat === 10)
        tone(musicBus, nextAt, "sine", 160, 42, 0.14, 0.32);
      if (beat % 8 === 4) hiss(musicBus, nextAt, 0.11, 0.14, 1400);
      if (beat % 2 === 0 || heat > 0.5)
        hiss(musicBus, nextAt, 0.025, 0.05, 7000);
      stepIndex++;
      nextAt += sixteenth;
    }
  }

  return {
    unlock,
    play,
    set(channel, value) {
      on[channel] = value;
      apply();
    },
    music(next) {
      if (next !== theme) stepIndex = 0;
      theme = next;
      if (next && !timer) timer = setInterval(schedule, 40);
      if (!next && timer) timer = clearInterval(timer);
    },
    intensity(value) {
      heat = value;
    },
    suspend() {
      ctx?.suspend();
    },
  };
}
