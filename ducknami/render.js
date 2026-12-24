import * as T from "three";
import * as models from "./models.js";
import { LANE, CHUTE_X } from "./levels.js";
import { colX, BREACH, FAR, GAP, CRATE_Z, MEGA_R, MAX_SHOTS } from "./sim.js";

const dummy = new T.Object3D();
const tint = new T.Color();
const hsh = (n) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

function canvasTexture(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const redraw = (...args) => {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, width, height);
    paint(ctx, width, height, ...args);
    texture.needsUpdate = true;
  };
  return { texture, redraw };
}

function lettering(ctx, text, x, y, size, fill = "#fff", edge = "#1d1240") {
  ctx.font = size + 'px "Lilita One", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = size * 0.2;
  ctx.strokeStyle = edge;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function badge(text, color) {
  const { texture, redraw } = canvasTexture(160, 112, (ctx, w, h) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(6, 6, w - 12, h - 12, 30);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
    lettering(ctx, text, w / 2, h / 2 + 4, 72);
  });
  redraw();
  return texture;
}

function laneTexture(theme) {
  const [a, b] = theme.lane;
  const { texture, redraw } = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = b;
    ctx.strokeStyle = b;
    if (theme.pattern === "check") {
      for (let x = 0; x < 4; x++)
        for (let y = 0; y < 4; y++)
          if ((x + y) % 2) ctx.fillRect(x * 64, y * 64, 64, 64);
    } else if (theme.pattern === "stripes") {
      for (let y = 0; y < 4; y++) ctx.fillRect(0, y * 64 + 6, w, 22);
      ctx.fillStyle = "#8a5f35";
      for (let y = 0; y < 4; y++) ctx.fillRect(0, y * 64, w, 4);
    } else if (theme.pattern === "dots") {
      for (let x = 0; x < 4; x++)
        for (let y = 0; y < 4; y++) {
          ctx.beginPath();
          ctx.arc(x * 64 + (y % 2) * 32 + 16, y * 64 + 32, 13, 0, 7);
          ctx.fill();
        }
    } else {
      ctx.lineWidth = theme.pattern === "ice" ? 4 : 9;
      ctx.strokeStyle = theme.pattern === "ice" ? "#eaf6ff" : "#a9eef7";
      for (let i = 0; i < 14; i++) {
        const x = hsh(i + 2) * 200 + 20,
          y = hsh(i + 40) * 220 + 15;
        ctx.beginPath();
        if (theme.pattern === "ice") {
          ctx.moveTo(x - 20, y + 10);
          ctx.lineTo(x + 18, y - 12);
        } else ctx.arc(x, y, 18, 0.4, 2.7);
        ctx.stroke();
      }
    }
  });
  redraw();
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(2, 22);
  return texture;
}

function beltTexture() {
  const { texture, redraw } = canvasTexture(128, 128, (ctx) => {
    ctx.fillStyle = "#39406b";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#59639c";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(24, 40);
    ctx.lineTo(64, 80);
    ctx.lineTo(104, 40);
    ctx.stroke();
  });
  redraw();
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(1, 45);
  return texture;
}

export function createView(host) {
  const renderer = new T.WebGLRenderer({ antialias: true });
  host.prepend(renderer.domElement);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(54, 1, 0.5, 200);
  const eye = new T.Vector3(0, 17, 11);
  scene.add(new T.HemisphereLight(0xffffff, 0x8d7fc0, 2.1));
  const sun = new T.DirectionalLight(0xfff0d0, 1.9);
  sun.position.set(-6, 12, 7);
  scene.add(sun);

  const lambert = new T.MeshLambertMaterial({ vertexColors: true });
  const basic = (color, opacity = 1) =>
    new T.MeshBasicMaterial({
      color,
      opacity,
      transparent: opacity < 1,
      depthWrite: opacity === 1,
    });
  const solid = (color) => new T.MeshLambertMaterial({ color });
  const plane = new T.PlaneGeometry(1, 1);
  const cube = new T.BoxGeometry(1, 1, 1);

  function mesh(geometry, material, p = [0, 0, 0], s = [1, 1, 1], to = scene) {
    const m = new T.Mesh(geometry, material);
    m.position.set(...p);
    m.scale.set(...s);
    to.add(m);
    return m;
  }
  const flat = (material, x, y, z, w, d, to) => {
    const m = mesh(plane, material, [x, y, z], [w, d, 1], to);
    m.rotation.x = -Math.PI / 2;
    return m;
  };
  function crowd(geometry, material, max) {
    const m = new T.InstancedMesh(geometry, material, max);
    m.frustumCulled = false;
    m.count = 0;
    scene.add(m);
    return m;
  }
  function put(m, x, y, z, s = 1, ry = 0, rx = 0, rz = 0, sy = s) {
    if (m.count >= m.instanceMatrix.count) return;
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(s, sy, s);
    dummy.updateMatrix();
    m.setMatrixAt(m.count++, dummy.matrix);
  }

  const duckShape = models.duck();
  const ducks = crowd(duckShape, lambert, MAX_SHOTS + 80);
  let bunnies = crowd(models.bunny(0x8d3f9f), lambert, 1800);
  const shade = crowd(plane, basic(0x1b0b30, 0.22), 16);
  const eggs = crowd(models.egg(0xfff6e0, 0xc9893f), lambert, 40);
  const golds = crowd(models.egg(0xffc61a, 0xff8a1a), lambert, 16);
  const eggTags = crowd(
    plane,
    new T.MeshBasicMaterial({ map: badge("+1", "#1b8cf0"), transparent: true }),
    40,
  );
  const goldTags = crowd(
    plane,
    new T.MeshBasicMaterial({ map: badge("+5", "#f09a0c"), transparent: true }),
    16,
  );
  const puffs = crowd(
    new T.IcosahedronGeometry(0.5, 0),
    basic(0xffffff, 0.85),
    500,
  );
  const confetti = crowd(plane, new T.MeshBasicMaterial({ side: 2 }), 500);
  const snow = crowd(
    new T.IcosahedronGeometry(0.5, 0),
    basic(0xffffff, 0.9),
    160,
  );
  const hats = Object.fromEntries(
    ["chef", "propeller", "viking", "top", "party", "crown", "santa"].map(
      (id) => [id, crowd(models.hat(id), lambert, 12)],
    ),
  );
  const cannon = models.cannon();
  scene.add(cannon);
  const mega = new T.Group();
  mesh(models.duck(2), lambert, [0, 0, 0], [6, 6, 6], mega);
  const megaCrown = mesh(
    models.hat("crown"),
    lambert,
    [0, 0, 0],
    [6, 6, 6],
    mega,
  );
  scene.add(mega);

  const ringShape = new T.RingGeometry(0.82, 1, 36);
  const aura = mesh(ringShape, basic(0xfff27a, 0.85));
  aura.rotation.x = -Math.PI / 2;
  const warnings = [0, 1, 2].map(() => {
    const m = mesh(ringShape, basic(0xff2440, 0.9));
    m.rotation.x = -Math.PI / 2;
    return m;
  });
  const ball = new T.IcosahedronGeometry(0.5, 1);
  const lobs = [0, 1, 2].map(() => mesh(ball, solid(0xffffff)));

  // Gates
  // Signs are sized to their gate so the lettering is never squashed.
  function gateSign(mult, width) {
    const sign = canvasTexture(Math.round(width * 100), 180, (ctx, w, h) => {
      ctx.fillStyle = mult >= 8 ? "#ff8a0c" : "#8b4dff";
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.roundRect(5, 5, w - 10, h - 10, 30);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 11;
      ctx.stroke();
      lettering(ctx, "×" + mult, w / 2, h / 2 + 7, 152);
    });
    sign.redraw();
    return sign.texture;
  }
  const gatePool = [0, 1].map(() => {
    const group = new T.Group();
    const panel = mesh(
      plane,
      new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
      [0, 1.05, 0],
      [1, 1.8, 1],
      group,
    );
    panel.rotation.x = -0.45;
    const post = new T.CylinderGeometry(0.12, 0.15, 1.7, 10);
    const posts = [-1, 1].map((side) =>
      mesh(post, solid(0xffd31c), [side, 0.85, 0], [1, 1, 1], group),
    );
    scene.add(group);
    return { group, panel, posts, flash: 0 };
  });

  // Gift crate guarding the golden chute
  const crate = new T.Group();
  mesh(cube, solid(0xe8394c), [0, 0.65, 0], [1.6, 1.3, 1], crate);
  mesh(cube, solid(0xffe04a), [0, 0.66, 0], [0.24, 1.34, 1.04], crate);
  mesh(cube, solid(0xffe04a), [0, 1.34, 0], [1.66, 0.08, 1.06], crate);
  for (const side of [-1, 1]) {
    const bow = mesh(
      new T.TorusGeometry(0.22, 0.09, 8, 16),
      solid(0xffe04a),
      [side * 0.22, 1.56, 0],
      [1, 0.8, 1],
      crate,
    );
    bow.rotation.z = side * 0.5;
  }
  const crateSign = canvasTexture(256, 144, (ctx, w, h, hp) =>
    lettering(ctx, String(hp), w / 2, h / 2 + 4, 108),
  );
  const crateLabel = mesh(
    plane,
    new T.MeshBasicMaterial({
      map: crateSign.texture,
      transparent: true,
      depthTest: false,
    }),
    [0, 0.82, 0.62],
    [1.45, 0.82, 1],
    crate,
  );
  crateLabel.rotation.x = -0.5;
  crateLabel.renderOrder = 3;
  crate.position.set(CHUTE_X, 0, CRATE_Z);
  scene.add(crate);

  let stage = new T.Group();
  let boss, belt, lane;
  let particles = [],
    bits = [];
  let crateShown, deadFor, shake, recoil, look, owned;
  const snowy = new Date().getMonth() === 11;

  function dispose(object) {
    object.traverse((o) => {
      if (!o.isMesh) return;
      if (o.geometry !== plane && o.geometry !== cube) o.geometry.dispose();
      o.material.map?.dispose();
      o.material.dispose();
    });
    scene.remove(object);
  }

  function scenery(theme) {
    const deco = new T.Group();
    const kind = theme.boss;
    const ball = new T.SphereGeometry(0.5, 12, 10);
    const cone = new T.ConeGeometry(0.5, 1, 9);
    const tube = new T.CylinderGeometry(0.5, 0.5, 1, 12);
    const torus = new T.TorusGeometry(0.4, 0.17, 8, 16);
    const colors = new Map();
    const mat = (c) => {
      if (!colors.has(c)) colors.set(c, solid(c));
      return colors.get(c);
    };
    const add = (g, c, x, y, z, w, h, d) =>
      mesh(g, mat(c), [x, y, z], [w, h, d], deco);
    for (let i = 0; i < 46; i++) {
      const side = i % 2 ? 1 : -1;
      const z = 3 - Math.floor(i / 2) * 2.3 - hsh(i) * 1.4;
      const x = side * (5.3 + hsh(i + 9) * 3.4);
      const r = hsh(i + 77);
      if (kind === "fluff") {
        // Bath bubbles and toy blocks
        if (i % 5 === 0)
          add(cube, [0xff6b6b, 0xffd93d, 0x6bcb77][i % 3], x, 0.5, z, 1, 1, 1);
        else {
          const s = 0.4 + r * 1.3;
          add(ball, 0xffffff, x, s * 0.35, z, s, s, s);
          add(
            ball,
            0xe6fbff,
            x + s * 0.5,
            s * 0.2,
            z + s * 0.2,
            s * 0.6,
            s * 0.6,
            s * 0.6,
          );
        }
      } else if (kind === "toast") {
        // Jars, sugar cubes and donuts
        if (i % 3 === 0) {
          add(
            tube,
            [0xe8555a, 0x8ec9e8, 0xf3b54a][i % 3],
            x,
            0.8,
            z,
            1.1,
            1.6,
            1.1,
          );
          add(tube, 0xfff4dc, x, 1.7, z, 1.2, 0.25, 1.2);
        } else if (i % 3 === 1) {
          const d = add(
            torus,
            r > 0.5 ? 0xff86b5 : 0x9a5b32,
            x,
            0.25,
            z,
            1.4,
            1.4,
            1.4,
          );
          d.rotation.x = -Math.PI / 2;
        } else
          add(cube, 0xffffff, x, 0.35, z, 0.7, 0.7, 0.7).rotation.y = r * 3;
      } else if (kind === "gnome") {
        // Round trees, mushrooms and flowers
        if (i % 3 === 0) {
          add(tube, 0x8a5a35, x, 0.6, z, 0.35, 1.2, 0.35);
          add(ball, 0x3f9b4a, x, 1.8, z, 1.8, 1.8, 1.8);
        } else if (i % 3 === 1) {
          add(tube, 0xfff1dc, x, 0.3, z, 0.35, 0.6, 0.35);
          add(cone, 0xe8463c, x, 0.85, z, 1.2, 0.7, 1.2);
        } else {
          add(ball, i % 2 ? 0xff86b5 : 0xffffff, x, 0.3, z, 0.6, 0.3, 0.6);
          add(ball, 0xffb01f, x, 0.45, z, 0.22, 0.2, 0.22);
        }
      } else if (kind === "sock") {
        // Floating lost socks and buttons
        const c = [0xff4f9a, 0x35d0c4, 0xffd25e, 0xf4f0ff][i % 4];
        const y = 0.5 + r * 2.5;
        const leg = add(tube, c, x, y, z, 0.55, 1.3, 0.55);
        leg.rotation.z = r * 4;
        add(
          ball,
          c,
          x + Math.sin(r * 4) * 0.65,
          y - Math.cos(r * 4) * 0.65,
          z,
          0.75,
          0.6,
          0.9,
        );
      } else {
        // Pines and presents
        if (i % 3) {
          add(tube, 0x6b4328, x, 0.25, z, 0.3, 0.5, 0.3);
          for (let j = 0; j < 3; j++) {
            add(
              cone,
              0x1f7a58,
              x,
              0.95 + j * 0.6,
              z,
              2 - j * 0.45,
              1.1,
              2 - j * 0.45,
            );
            add(
              cone,
              0xf2f8ff,
              x,
              1.32 + j * 0.6,
              z,
              0.9 - j * 0.18,
              0.4,
              0.9 - j * 0.18,
            );
          }
        } else {
          const c = i % 2 ? 0x35b06a : 0xe8394c;
          add(cube, c, x, 0.45, z, 0.9, 0.9, 0.9);
          add(cube, 0xffe04a, x, 0.46, z, 0.18, 0.93, 0.93);
        }
      }
    }
    return deco;
  }

  function setLevel(g, hatList) {
    const theme = g.spec.theme;
    owned = hatList;
    look = theme;
    dispose(stage);
    if (boss) dispose(boss);
    stage = new T.Group();
    scene.add(stage);
    scene.background = new T.Color(theme.sky);
    scene.fog = new T.Fog(theme.sky, 40, 82);
    flat(solid(theme.ground), 0, -0.06, -30, 80, 110, stage);
    lane = laneTexture(theme);
    flat(
      new T.MeshLambertMaterial({ map: lane }),
      0,
      0,
      -26,
      LANE.max - LANE.min,
      66,
      stage,
    );
    belt = beltTexture();
    const beltMaterial = new T.MeshLambertMaterial({ map: belt });
    flat(beltMaterial, -CHUTE_X, 0.01, -26, 1.5, 66, stage);
    if (g.spec.crate) flat(beltMaterial, CHUTE_X, 0.01, -26, 1.5, 66, stage);
    const curbs = g.spec.crate
      ? [-4.45, -2.75, 2.75, 4.45]
      : [-4.45, -2.75, 2.75];
    for (const x of curbs) {
      mesh(cube, solid(theme.curb), [x, 0.11, -26], [0.17, 0.24, 66], stage);
      for (let z = 4; z > -44; z -= 3.4)
        mesh(cube, solid(theme.accent), [x, 0.15, z], [0.22, 0.34, 0.5], stage);
    }
    // Danger line the horde must not cross.
    for (let i = 0; i < 13; i++)
      flat(
        basic(i % 2 ? 0xff3355 : 0xffffff, 0.75),
        LANE.min + 0.2 + i * 0.4,
        0.02,
        BREACH + 0.25,
        0.4,
        0.16,
        stage,
      );
    stage.add(scenery(theme));

    scene.remove(bunnies);
    bunnies.geometry.dispose();
    bunnies.dispose();
    bunnies = crowd(models.bunny(theme.foe), lambert, 1800);

    boss = models.boss(theme.boss, theme.foe);
    boss.scale.setScalar(g.boss.r / 1.3);
    scene.add(boss);
    lobs.forEach((m) =>
      m.material.color.set(
        {
          fluff: 0x9d8aa8,
          toast: 0x8a4b1f,
          gnome: 0xb5762c,
          sock: 0xff4f9a,
          snowman: 0xf4faff,
        }[theme.boss],
      ),
    );
    gatePool.forEach((gate, i) => {
      const data = g.gates[i];
      gate.group.visible = !!data;
      if (!data) return;
      gate.panel.material.map?.dispose();
      gate.panel.material.map = gateSign(data.mult, data.width);
      gate.panel.material.needsUpdate = true;
      gate.panel.scale.x = data.width;
      gate.posts[0].position.x = -data.width / 2;
      gate.posts[1].position.x = data.width / 2;
    });
    crate.visible = !!g.crate;
    crateShown = null;
    particles = [];
    bits = [];
    deadFor = 0;
    shake = 0;
    recoil = 0;
  }

  function burst(x, y, z, amount = 90, spread = 1) {
    const colors = [0xff4f9a, 0xffd31c, 0x35e0d0, 0xffffff, 0x8b4dff, 0x7be04a];
    for (let i = 0; i < amount && bits.length < 500; i++)
      bits.push({
        x,
        y,
        z,
        vx: (Math.random() - 0.5) * 9 * spread,
        vy: 4 + Math.random() * 9 * spread,
        vz: (Math.random() - 0.5) * 7 * spread,
        life: 1 + Math.random(),
        color: colors[i % colors.length],
        spin: Math.random() * 9,
      });
  }
  function puff(x, z, size = 0.5, y = 0.35) {
    if (particles.length < 500)
      particles.push({ x, y, z, size, life: 0.35, max: 0.35 });
  }

  function event(e) {
    if (e.type === "pop") puff(e.x, e.z + 0.1, 0.55);
    else if (e.type === "bite") puff(e.x, e.z, 0.7);
    else if (e.type === "fire") recoil = 0.09;
    else if (e.type === "crateBreak") {
      burst(CHUTE_X, 0.8, CRATE_Z, 110);
      for (let i = 0; i < 12; i++)
        puff(
          CHUTE_X + (Math.random() - 0.5) * 2,
          CRATE_Z,
          1.2,
          Math.random() * 1.5,
        );
      shake = 0.25;
    } else if (e.type === "honk") shake = 0.3;
    else if (e.type === "gate") gatePool[e.gate].flash = 0.09;
    else if (e.type === "splat") {
      for (let i = 0; i < 10; i++)
        puff(e.x + (Math.random() - 0.5) * 1.6, Math.random() - 0.5, 0.8);
      shake = e.hit ? 0.35 : 0.1;
    } else if (e.type === "win") shake = 0.4;
  }

  function drawBoss(g, dt, t) {
    const b = g.boss;
    if (b.alive) {
      boss.position.set(b.x, Math.abs(Math.sin(t * 2.4)) * 0.18, b.z);
      boss.rotation.set(0, Math.sin(t * 1.3) * 0.12, Math.sin(t * 2.4) * 0.06);
      const squash = b.hit > 0 ? 1.06 : 1;
      boss.scale.set(
        (b.r / 1.3) * squash,
        b.r / 1.3 / squash,
        (b.r / 1.3) * squash,
      );
    } else {
      deadFor += dt;
      boss.position.y += (16 - deadFor * 18) * dt;
      boss.position.z -= 6 * dt;
      boss.rotation.x -= 7 * dt;
      boss.rotation.z += 4 * dt;
      if (deadFor < 1.4 && Math.random() < 0.3) burst(b.x, 2, b.z + 1, 14, 0.8);
    }
    boss.visible = deadFor < 2.2;
    const flash = b.hit > 0 && Math.sin(t * 50) > 0 ? 0.55 : 0;
    for (const m of boss.userData.materials.values())
      m.emissive.setScalar(flash);
  }

  function draw(g, dt, t) {
    for (const m of [
      ducks,
      bunnies,
      shade,
      eggs,
      golds,
      eggTags,
      goldTags,
      puffs,
      confetti,
      snow,
      ...Object.values(hats),
    ])
      m.count = 0;

    for (const [c, column] of g.columns.entries()) {
      if (!column.count) continue;
      const x = colX(c);
      const rows = Math.min(
        column.count,
        Math.floor((column.front - FAR) / GAP),
      );
      for (let k = 0; k < rows; k++) {
        const id = column.killed + k;
        const n = id * 13 + c * 131;
        const hop = Math.abs(Math.sin(t * 6 + id * 0.9 + c * 1.7)) * 0.08;
        const light = 0.74 + hsh(n + 4) * 0.5;
        bunnies.setColorAt(bunnies.count, tint.setRGB(light, light, light));
        put(
          bunnies,
          x + (hsh(n) - 0.5) * 0.17,
          hop,
          column.front - k * GAP + (hsh(n + 1) - 0.5) * 0.14,
          0.98 + hsh(n + 2) * 0.24,
          (hsh(n + 3) - 0.5) * 0.8,
        );
      }
      const length = rows * GAP;
      if (rows)
        put(
          shade,
          x,
          0.015,
          column.front - length / 2,
          0.47,
          0,
          -Math.PI / 2,
          0,
          length + 0.3,
        );
    }

    for (const s of g.shots) {
      const size = Math.min(
        1.6,
        (s.passed ? 1.08 : 0.9) + Math.log2(s.w) * 0.12,
      );
      put(
        ducks,
        s.x,
        0.05 + Math.abs(Math.sin(t * 15 + s.seed * 20)) * 0.2,
        s.z,
        size,
        -s.drift * 0.6,
        0,
        Math.sin(t * 18 + s.seed * 30) * 0.18,
      );
    }

    // The squad huddles round the cannon; the first few wear your hats.
    recoil = Math.max(0, recoil - dt);
    const visible = Math.min(g.squad, 46);
    const wardrobe = [...owned].reverse();
    if (snowy && !wardrobe.length) wardrobe.push("santa");
    for (let i = 0; i < visible; i++) {
      const ring = i < 7 ? 0 : i < 18 ? 1 : i < 32 ? 2 : 3;
      const first = [0, 7, 18, 32][ring];
      const size = [7, 11, 14, 14][ring];
      // Seat ducks behind and beside the cannon, never in front of its mouth.
      const a = -1.95 + ((i - first + 0.5) / size) * 3.9;
      const radius = 0.72 + ring * 0.34;
      const x = Math.max(-4.4, Math.min(4.4, g.x + Math.sin(a) * radius));
      const z = 0.3 + Math.cos(a) * radius * 0.72;
      const hop =
        Math.abs(Math.sin(t * (recoil > 0 ? 13 : 4) + i * 1.3)) * 0.07;
      const ry = -Math.sin(a) * 0.4 + Math.sin(i * 7) * 0.25;
      put(ducks, x, hop, z, 0.92, ry);
      if (i < Math.min(12, wardrobe.length * 3))
        put(hats[wardrobe[i % wardrobe.length]], x, hop, z, 0.92, ry);
    }
    cannon.position.set(g.x, 0, 0.15 + recoil * 1.4);
    cannon.scale.setScalar(1 + recoil * 0.9);
    aura.position.set(g.x, 0.04, 0.3);
    aura.scale.setScalar(
      0.95 + Math.min(1, g.squad / 40) * 0.8 + Math.sin(t * 5) * 0.03,
    );

    for (const e of g.eggs) {
      put(eggs, -CHUTE_X, 0, e.z, 1, 0, 0, Math.sin(t * 5 + e.z * 2) * 0.09);
      // The tag rides high enough that the egg in front never hides it.
      put(eggTags, -CHUTE_X, 0.82, e.z + 0.12, 0.82, 0, -0.85, 0, 0.52);
    }
    for (const e of g.gold) {
      put(golds, CHUTE_X, 0, e.z, 1.2, 0, 0, Math.sin(t * 6 + e.z * 2) * 0.12);
      put(goldTags, CHUTE_X, 0.98, e.z + 0.14, 0.98, 0, -0.85, 0, 0.64);
    }

    g.gates.forEach((gate, i) => {
      const pane = gatePool[i];
      pane.group.position.set(gate.x, 0, gate.z);
      pane.flash = Math.max(0, pane.flash - dt);
      pane.panel.scale.y = 1.8 * (1 + pane.flash * 1.4);
    });
    if (g.crate) {
      crate.visible = g.crate.hp > 0;
      const hp = Math.ceil(g.crate.hp);
      if (hp !== crateShown) crateSign.redraw((crateShown = hp));
      const jolt = g.crate.hit > 0 ? Math.sin(t * 70) * 0.05 : 0;
      crate.position.x = CHUTE_X + jolt;
      crate.scale.setScalar(1 + Math.max(0, g.crate.hit) * 0.4);
    }

    if (bunnies.instanceColor) bunnies.instanceColor.needsUpdate = true;

    drawBoss(g, dt, t);

    mega.visible = !!g.mega;
    if (g.mega) {
      mega.position.set(g.mega.x, Math.abs(Math.sin(t * 9)) * 0.5, g.mega.z);
      mega.rotation.z = Math.sin(t * 9) * 0.18;
      megaCrown.visible = true;
      for (let i = 0; i < 2; i++)
        puff(
          g.mega.x + (Math.random() - 0.5) * MEGA_R * 2,
          g.mega.z + 1,
          0.8,
          0.2,
        );
    }

    warnings.forEach((m, i) => {
      const h = g.hazards[i];
      m.visible = lobs[i].visible = !!h;
      if (!h) return;
      const p = h.t / h.dur;
      m.position.set(h.x, 0.06, 0.3);
      m.scale.setScalar(1.05 - p * 0.25 + Math.sin(t * 20) * 0.06);
      lobs[i].position.set(
        h.fromX + (h.x - h.fromX) * p,
        0.4 + Math.sin(p * Math.PI) * 6 + (1 - p) * 2,
        h.fromZ + (0.3 - h.fromZ) * p,
      );
      lobs[i].rotation.set(t * 7, t * 5, 0);
      lobs[i].scale.setScalar(1.15);
    });

    particles = particles.filter((p) => (p.life -= dt) > 0);
    for (const p of particles) {
      const k = p.life / p.max;
      put(
        puffs,
        p.x,
        p.y + (1 - k) * 0.7,
        p.z,
        p.size * (0.35 + k * 0.65),
        k * 3,
      );
    }
    bits = bits.filter((b) => (b.life -= dt) > 0);
    for (const b of bits) {
      b.vy -= 17 * dt;
      b.x += b.vx * dt;
      b.y = Math.max(0.05, b.y + b.vy * dt);
      b.z += b.vz * dt;
      confetti.setColorAt(confetti.count, tint.set(b.color));
      put(
        confetti,
        b.x,
        b.y,
        b.z,
        0.2,
        b.spin * b.life,
        b.spin * b.life * 2,
        0,
        0.12,
      );
    }
    if (confetti.instanceColor) confetti.instanceColor.needsUpdate = true;

    if (snowy || look.boss === "snowman")
      for (let i = 0; i < (look.boss === "snowman" ? 130 : 45); i++) {
        const y = 9 - ((t * (0.8 + hsh(i) * 0.9) + hsh(i + 5) * 9) % 9);
        put(
          snow,
          (hsh(i + 11) - 0.5) * 16 + Math.sin(t + i) * 0.4,
          y,
          4 - hsh(i + 23) * 30,
          0.07 + hsh(i + 3) * 0.08,
        );
      }

    if (lane) lane.offset.y = look.pattern === "water" ? t * 0.06 : 0;
    if (belt) belt.offset.y = (-t * 3.2) / (66 / 45);

    for (const m of [
      ducks,
      bunnies,
      shade,
      eggs,
      golds,
      eggTags,
      goldTags,
      puffs,
      confetti,
      snow,
      ...Object.values(hats),
    ])
      m.instanceMatrix.needsUpdate = true;

    shake = Math.max(0, shake - dt);
    camera.position.set(
      eye.x + (Math.random() - 0.5) * shake * 0.7,
      eye.y + (Math.random() - 0.5) * shake * 0.7,
      eye.z,
    );
    renderer.render(scene, camera);
  }

  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    camera.aspect = w / h;
    camera.position.copy(eye);
    camera.lookAt(0, 0, -9);
    // Keep both chutes on screen however narrow the phone is.
    const half = Math.max(
      Math.tan((27 * Math.PI) / 180),
      4.55 / (19.16 * camera.aspect),
    );
    camera.fov = (Math.atan(half) * 360) / Math.PI;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h);
  }

  const point = new T.Vector3();
  function project(x, y, z) {
    point.set(x, y, z).project(camera);
    return [
      ((point.x + 1) / 2) * host.clientWidth,
      ((1 - point.y) / 2) * host.clientHeight,
    ];
  }

  resize();
  window.addEventListener("resize", resize);
  return { setLevel, draw, event, burst, project, resize };
}
