// Every character is built from primitives here. Crowd models are merged into
// one vertex-coloured geometry each, so a thousand of them cost one draw call.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const dummy = new T.Object3D();
const sphere = (r, w = 10, h = 8) => new T.SphereGeometry(r, w, h);
const cone = (r, h, s = 8) => new T.ConeGeometry(r, h, s);
const tube = (a, b, h, s = 12) => new T.CylinderGeometry(a, b, h, s);
const box = (w, h, d) => new T.BoxGeometry(w, h, d);
const torus = (r, t, arc = Math.PI * 2) =>
  new T.TorusGeometry(r, t, 8, 20, arc);
const soft = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r);

function place(object, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  object.position.set(...p);
  object.rotation.set(...r);
  object.scale.set(...s);
  return object;
}

function part(geometry, color, p, r, s) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  g.deleteAttribute("uv");
  place(dummy, p, r, s).updateMatrix();
  g.applyMatrix4(dummy.matrix);
  const c = new T.Color(color);
  const colors = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
  g.setAttribute("color", new T.BufferAttribute(colors, 3));
  return g;
}

function fluff(radius, detail, amount) {
  const g = new T.IcosahedronGeometry(radius, detail);
  const p = g.attributes.position;
  const v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // Hash the position so shared corners move together.
    const n = Math.sin(v.x * 91.7 + v.y * 47.3 + v.z * 23.9) * 43758.5;
    v.multiplyScalar(1 + (n - Math.floor(n) - 0.5) * amount);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

// detail 2 is for the Mega Duck; the flock makes do with half the triangles.
export function duck(detail = 1) {
  const yellow = 0xffd31c,
    wing = 0xf2ae0c,
    orange = 0xff7a14;
  const round = (r, w, h) => sphere(r, w * detail, h * detail);
  return mergeGeometries([
    part(round(0.22, 8, 6), yellow, [0, 0.2, 0.02], [0, 0, 0], [1, 0.82, 1.2]),
    part(round(0.15, 8, 6), yellow, [0, 0.45, -0.12]),
    part(
      round(0.08, 6, 4),
      orange,
      [0, 0.42, -0.28],
      [0, 0, 0],
      [1.1, 0.45, 1.2],
    ),
    part(round(0.033, 4, 3), 0x1b1530, [-0.078, 0.49, -0.235]),
    part(round(0.033, 4, 3), 0x1b1530, [0.078, 0.49, -0.235]),
    part(cone(0.11, 0.22, 6 * detail), yellow, [0, 0.27, 0.27], [1.05, 0, 0]),
    part(
      round(0.12, 6, 4),
      wing,
      [-0.2, 0.23, 0.05],
      [0.2, 0, 0],
      [0.38, 0.62, 1.05],
    ),
    part(
      round(0.12, 6, 4),
      wing,
      [0.2, 0.23, 0.05],
      [0.2, 0, 0],
      [0.38, 0.62, 1.05],
    ),
  ]);
}

export function bunny(color) {
  const light = new T.Color(color).lerp(new T.Color(0xffffff), 0.18);
  const dark = 0x1d0f2c;
  const parts = [part(fluff(0.22, 1, 0.14), color, [0, 0.22, 0])];
  for (const side of [-1, 1])
    parts.push(
      part(
        sphere(0.062, 5, 5),
        light,
        [side * 0.12, 0.46, -0.05],
        [-0.25, 0, -side * 0.45],
        [1, 1.75, 0.75],
      ),
      part(sphere(0.07, 5, 4), light, [side * 0.07, 0.38, 0.03]),
      part(sphere(0.064, 5, 4), 0xffffff, [side * 0.08, 0.27, 0.185]),
      part(sphere(0.035, 4, 3), dark, [side * 0.072, 0.262, 0.245]),
      part(
        box(0.12, 0.034, 0.035),
        dark,
        [side * 0.082, 0.348, 0.215],
        [0, 0, side * 0.5],
      ),
    );
  parts.push(part(box(0.06, 0.055, 0.03), 0xffffff, [0, 0.135, 0.205]));
  return mergeGeometries(parts);
}

export function egg(color, nest) {
  return mergeGeometries([
    part(sphere(0.24, 10, 9), color, [0, 0.33, 0], [0, 0, 0], [1, 1.28, 1]),
    part(torus(0.24, 0.09), nest, [0, 0.11, 0], [Math.PI / 2, 0, 0]),
  ]);
}

// Hats sit on a duck head centred at (0, 0.45, -0.12).
export function hat(id) {
  const at = (x, y, z) => [x, 0.56 + y, -0.12 + z];
  const gold = 0xffc21a;
  const parts = {
    chef: () => [
      part(tube(0.1, 0.09, 0.13), 0xffffff, at(0, 0.05, 0)),
      part(
        sphere(0.13),
        0xffffff,
        at(0, 0.15, 0),
        [0, 0, 0],
        [1.05, 0.7, 1.05],
      ),
    ],
    propeller: () => [
      part(
        new T.SphereGeometry(0.13, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
        0x2f7df4,
        at(0, -0.02, 0),
      ),
      part(tube(0.015, 0.015, 0.1, 6), 0x333344, at(0, 0.14, 0)),
      part(box(0.3, 0.015, 0.06), 0xff3d55, at(0, 0.19, 0), [0, 0.6, 0]),
    ],
    viking: () => [
      part(
        new T.SphereGeometry(0.14, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
        0x8d99ad,
        at(0, -0.04, 0),
      ),
      part(cone(0.045, 0.18), 0xfff0cf, at(-0.17, 0.08, 0), [0, 0, 0.8]),
      part(cone(0.045, 0.18), 0xfff0cf, at(0.17, 0.08, 0), [0, 0, -0.8]),
    ],
    top: () => [
      part(tube(0.17, 0.17, 0.025), 0x231c38, at(0, 0, 0)),
      part(tube(0.11, 0.1, 0.21), 0x231c38, at(0, 0.11, 0)),
      part(tube(0.113, 0.112, 0.045), 0xff3d55, at(0, 0.04, 0)),
    ],
    party: () => [
      part(cone(0.11, 0.28, 10), 0xff4fa3, at(0, 0.12, 0)),
      part(torus(0.075, 0.018), 0x35e0d0, at(0, 0.08, 0), [Math.PI / 2, 0, 0]),
      part(sphere(0.045), 0xfff36b, at(0, 0.27, 0)),
    ],
    crown: () => [
      part(
        new T.CylinderGeometry(0.11, 0.1, 0.09, 10, 1, true),
        gold,
        at(0, 0.03, 0),
      ),
      ...[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return part(
          cone(0.035, 0.1, 5),
          gold,
          at(Math.sin(a) * 0.1, 0.11, Math.cos(a) * 0.1),
        );
      }),
    ],
    santa: () => [
      part(torus(0.11, 0.035), 0xffffff, at(0, 0, 0), [Math.PI / 2, 0, 0]),
      part(cone(0.11, 0.26, 10), 0xe9283c, at(0.03, 0.12, 0), [0, 0, -0.35]),
      part(sphere(0.045), 0xffffff, at(0.085, 0.24, 0)),
    ],
  }[id]();
  return mergeGeometries(parts);
}

// Bosses keep separate meshes so they can flash when hit.
function builder() {
  const group = new T.Group();
  const materials = new Map();
  const add = (geometry, color, p, r, s) => {
    let material = materials.get(color);
    if (!material) {
      material = new T.MeshStandardMaterial({ color, roughness: 0.6 });
      materials.set(color, material);
    }
    const mesh = place(new T.Mesh(geometry, material), p, r, s);
    group.add(mesh);
    return mesh;
  };
  group.userData.materials = materials;
  return { group, add };
}

// Angry eyes shared by every boss, facing the player.
function face(add, y, z, gap, size) {
  for (const side of [-1, 1]) {
    add(sphere(size), 0xfffdf6, [side * gap, y, z]);
    add(sphere(size * 0.5), 0x170b24, [
      side * gap * 0.9,
      y - size * 0.1,
      z + size * 0.75,
    ]);
    add(
      box(size * 2.4, size * 0.5, size * 0.6),
      0x2a1538,
      [side * gap, y + size * 1.05, z + size * 0.55],
      [0, 0, side * 0.42],
    );
  }
}

const bosses = {
  fluff(add, foe) {
    add(fluff(1.15, 3, 0.16), foe, [0, 1.15, 0]);
    for (const side of [-1, 1]) {
      add(
        sphere(0.3),
        foe,
        [side * 0.55, 2.55, -0.1],
        [-0.1, 0, -side * 0.3],
        [0.9, 2.6, 0.6],
      );
      add(
        sphere(0.2),
        0xff9fc4,
        [side * 0.55, 2.55, 0.06],
        [-0.1, 0, -side * 0.3],
        [0.8, 2.8, 0.4],
      );
      add(
        sphere(0.36),
        foe,
        [side * 1.15, 0.65, 0.5],
        [0, 0, 0],
        [1, 0.8, 1.2],
      );
      add(box(0.19, 0.3, 0.1), 0xffffff, [side * 0.11, 0.62, 1.1]);
    }
    face(add, 1.45, 0.98, 0.4, 0.25);
    add(
      new T.CylinderGeometry(0.46, 0.4, 0.3, 12, 1, true),
      0xffc21a,
      [0, 2.38, 0.1],
    ).material.side = T.DoubleSide;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      add(cone(0.12, 0.34, 6), 0xffc21a, [
        Math.sin(a) * 0.42,
        2.68,
        0.1 + Math.cos(a) * 0.42,
      ]);
    }
  },
  toast(add) {
    const crust = 0x8a4b1f,
      crumb = 0xeeb765,
      burnt = 0x4a2a1a;
    add(soft(2.3, 2.1, 0.7, 0.2), crust, [0, 1.45, 0]);
    for (const side of [-1, 1]) {
      add(
        sphere(0.7, 16, 12),
        crust,
        [side * 0.55, 2.4, 0],
        [0, 0, 0],
        [1.1, 0.8, 0.5],
      );
      add(
        sphere(0.56, 16, 12),
        crumb,
        [side * 0.52, 2.4, 0.12],
        [0, 0, 0],
        [1.1, 0.8, 0.5],
      );
      add(
        tube(0.12, 0.12, 0.9),
        crust,
        [side * 1.4, 1.3, 0.1],
        [0, 0, side * 0.9],
      );
      add(sphere(0.27), 0xffffff, [side * 1.78, 1.6, 0.15]);
      add(tube(0.12, 0.12, 0.55), crust, [side * 0.55, 0.3, 0]);
      add(
        cone(0.14, 0.75, 8),
        burnt,
        [side * 0.38, 1.12, 0.52],
        [0, 0, side * 1.85],
      );
    }
    add(soft(1.95, 1.8, 0.2, 0.09), crumb, [0, 1.48, 0.3]);
    for (const [x, y] of [
      [-0.65, 2.2],
      [0.7, 0.85],
      [-0.55, 0.8],
    ])
      add(sphere(0.2), burnt, [x, y, 0.38], [0, 0, 0], [1.3, 0.8, 0.15]);
    face(add, 1.65, 0.48, 0.4, 0.19);
    add(torus(0.27, 0.035), 0xffc21a, [0.4, 1.64, 0.68]);
    add(box(0.36, 0.13, 0.08), burnt, [0, 0.78, 0.44]);
  },
  gnome(add) {
    const coat = 0x2f6fd8,
      skin = 0xffbf98,
      red = 0xe63b32;
    add(tube(0.55, 1.05, 1.5), coat, [0, 0.85, 0]);
    add(tube(0.86, 0.9, 0.22), 0x3a2414, [0, 0.68, 0]);
    add(box(0.32, 0.3, 0.12), 0xffc21a, [0, 0.68, 0.86]);
    for (const side of [-1, 1]) {
      add(
        sphere(0.34),
        0x3a2414,
        [side * 0.5, 0.18, 0.5],
        [0, 0, 0],
        [1, 0.65, 1.4],
      );
      add(
        tube(0.2, 0.26, 0.9),
        coat,
        [side * 0.95, 1.35, 0.15],
        [0, 0, side * 0.85],
      );
      add(sphere(0.25), skin, [side * 1.32, 1.68, 0.18]);
      add(sphere(0.2), skin, [side * 0.68, 2.05, 0]);
    }
    add(sphere(0.66, 18, 14), skin, [0, 2.05, 0.05]);
    add(
      cone(0.68, 1.25, 16),
      0xf6f6ff,
      [0, 1.35, 0.55],
      [Math.PI - 0.22, 0, 0],
      [1, 1, 0.55],
    );
    for (const side of [-1, 1])
      add(
        sphere(0.22),
        0xffffff,
        [side * 0.24, 1.82, 0.66],
        [0, 0, side * 0.35],
        [1.5, 0.65, 0.7],
      );
    add(sphere(0.19), 0xff8f7a, [0, 1.98, 0.74]);
    face(add, 2.22, 0.56, 0.25, 0.13);
    add(torus(0.62, 0.11), red, [0, 2.52, 0.02], [Math.PI / 2, 0, 0]);
    add(cone(0.64, 1.6, 18), red, [0.12, 3.3, -0.08], [-0.1, 0, -0.14]);
  },
  sock(add) {
    const main = 0xf4f0ff,
      stripe = 0xff4f9a,
      toe = 0x35d0c4;
    add(tube(0.72, 0.8, 2.2, 18), main, [0, 1.6, -0.15]);
    add(torus(0.74, 0.13), toe, [0, 2.7, -0.15], [Math.PI / 2, 0, 0]);
    for (const y of [1.0, 1.55, 2.3])
      add(tube(0.82 - y * 0.03, 0.83 - y * 0.03, 0.2, 18), stripe, [
        0,
        y,
        -0.15,
      ]);
    add(sphere(0.82, 18, 12), main, [0, 0.62, 0.2], [0, 0, 0], [1, 0.82, 1.25]);
    add(sphere(0.6, 16, 12), toe, [0, 0.5, 0.82], [0, 0, 0], [1, 0.85, 0.9]);
    add(sphere(0.42), 0x2a1030, [0, 1.3, 0.55], [0, 0, 0], [1.25, 0.65, 0.6]);
    add(
      sphere(0.22),
      0xff5566,
      [0.08, 1.12, 0.74],
      [0, 0, -0.2],
      [0.9, 1.3, 0.5],
    );
    for (const side of [-1, 1]) {
      add(
        tube(0.3, 0.3, 0.14, 16),
        side < 0 ? 0xffc21a : 0x3b7cff,
        [side * 0.36, 2.05, 0.62],
        [Math.PI / 2, 0, 0],
      );
      for (const tilt of [-0.8, 0.8])
        add(
          box(0.36, 0.07, 0.05),
          0x231433,
          [side * 0.36, 2.05, 0.71],
          [0, 0, tilt],
        );
      add(
        box(0.55, 0.1, 0.1),
        0x231433,
        [side * 0.38, 2.43, 0.68],
        [0, 0, side * 0.42],
      );
      add(
        sphere(0.2),
        stripe,
        [side * 0.95, 1.5, 0],
        [0, 0, side * 0.7],
        [2.1, 0.8, 0.8],
      );
    }
    for (let i = -2; i <= 2; i++)
      add(
        cone(0.09, 0.55, 6),
        0x7a3fd0,
        [i * 0.2, 2.98, -0.15],
        [0, 0, -i * 0.25],
      );
  },
  snowman(add) {
    const snow = 0xf7fbff,
      coal = 0x222338,
      scarf = 0xe53a47;
    add(sphere(1, 20, 14), snow, [0, 0.85, 0]);
    add(sphere(0.74, 20, 14), snow, [0, 1.95, 0]);
    add(sphere(0.55, 18, 14), snow, [0, 2.95, 0]);
    add(torus(0.5, 0.14), scarf, [0, 2.52, 0], [Math.PI / 2, 0, 0]);
    add(box(0.28, 0.75, 0.12), scarf, [0.35, 2.15, 0.62], [-0.25, 0, 0.12]);
    add(cone(0.13, 0.7, 10), 0xff8a1e, [0, 2.9, 0.85], [Math.PI / 2, 0, 0]);
    face(add, 3.1, 0.44, 0.2, 0.11);
    for (const y of [1.65, 1.98, 2.28]) add(sphere(0.09), coal, [0, y, 0.73]);
    for (const side of [-1, 1]) {
      add(
        tube(0.055, 0.075, 1.35, 6),
        0x6b4328,
        [side * 1.15, 2.25, 0],
        [0, 0, -side * 1.05],
      );
      for (const spread of [-0.5, 0.45])
        add(
          tube(0.035, 0.045, 0.45, 5),
          0x6b4328,
          [side * 1.78, 2.68, 0],
          [0, 0, -side * 1.05 + spread],
        );
    }
    add(tube(0.62, 0.62, 0.09, 18), coal, [0, 3.42, 0]);
    add(tube(0.4, 0.38, 0.7, 18), coal, [0, 3.8, 0]);
    add(tube(0.41, 0.4, 0.15, 18), scarf, [0, 3.55, 0]);
  },
};

export function boss(kind, foe) {
  const { group, add } = builder();
  bosses[kind](add, foe);
  return group;
}

export function cannon() {
  const { group, add } = builder();
  const teal = 0x19b8c9,
    orange = 0xff7b2e;
  add(soft(0.95, 0.3, 1.05, 0.12), teal, [0, 0.27, 0]);
  for (const x of [-0.52, 0.52])
    for (const z of [-0.33, 0.33]) {
      add(tube(0.2, 0.2, 0.14, 14), 0x2a2250, [x, 0.2, z], [0, 0, Math.PI / 2]);
      add(
        tube(0.08, 0.08, 0.16, 8),
        0xffd31c,
        [x, 0.2, z],
        [0, 0, Math.PI / 2],
      );
    }
  add(sphere(0.33), orange, [0, 0.55, 0.1]);
  add(tube(0.33, 0.25, 0.85, 18), orange, [0, 0.72, -0.24], [-1.15, 0, 0]);
  add(
    torus(0.33, 0.085),
    0xffd31c,
    [0, 0.89, -0.63],
    [-1.15 + Math.PI / 2, 0, 0],
  );
  add(tube(0.25, 0.25, 0.02, 18), 0x3b1d22, [0, 0.89, -0.63], [-1.15, 0, 0]);
  return group;
}
