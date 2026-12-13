import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const renderer = new T.WebGLRenderer({ antialias: true, alpha: false })
document.querySelector('main').prepend(renderer.domElement)
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(46, 1, 0.1, 140)
camera.position.set(0, 13, 12.4)
camera.rotation.x = (-35 * Math.PI) / 180
scene.background = new T.Color(0x41dced)
scene.fog = new T.FogExp2(0x90eaff, 0.012)
scene.add(new T.HemisphereLight(0xfffaff, 0xc0c7ff, 1.85))
const sun = new T.DirectionalLight(0xfff5dc, 2.15)
sun.position.set(-7, 12, 5)
scene.add(sun)
let scale = 1
export function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, 2, 1900 / Math.max(innerWidth, innerHeight)),
  )
  renderer.setSize(innerWidth, innerHeight)
  scale = Math.min(1.12, camera.aspect * 1.27)
}
resize()
window.addEventListener('resize', resize)
const point = new T.Vector3()
export function project(x, y, z) {
  point.set(x * scale, y, z).project(camera)
  return [((point.x + 1) * innerWidth) / 2, ((1 - point.y) * innerHeight) / 2]
}
const box = new T.BoxGeometry(),
  round = new RoundedBoxGeometry(1, 1, 1, 2, 0.16)
const ball = new T.SphereGeometry(0.5, 16, 12),
  rock = new T.DodecahedronGeometry(0.5)
const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 16),
  cone = new T.ConeGeometry(0.5, 1, 7)
const leaf = new T.OctahedronGeometry(0.5)
const temp = new T.Object3D(),
  color = new T.Color(),
  batches = new Map()
const normal = new T.MeshStandardMaterial({ roughness: 0.35 })
const flat = new T.MeshBasicMaterial()
const glass = new T.MeshBasicMaterial({
  transparent: true,
  opacity: 0.73,
  depthWrite: false,
})
const shadow = new T.MeshBasicMaterial({
  transparent: true,
  opacity: 0.24,
  depthWrite: false,
})
function part(
  shape,
  c,
  x,
  y,
  z,
  w,
  h,
  d,
  rx = 0,
  ry = 0,
  rz = 0,
  mat = normal,
) {
  const key = shape.id + ':' + mat.id
  let mesh = batches.get(key)
  if (!mesh) {
    mesh = new T.InstancedMesh(shape, mat, 1200)
    mesh.frustumCulled = false
    mesh.count = 0
    scene.add(mesh)
    batches.set(key, mesh)
  }
  temp.position.set(x * scale, y, z)
  temp.rotation.set(rx, ry, rz)
  temp.scale.set(w * scale, h, d)
  temp.updateMatrix()
  mesh.setMatrixAt(mesh.count, temp.matrix)
  mesh.setColorAt(mesh.count++, color.set(c))
}
function shade(x, z, w, d, y = 0.018) {
  part(cylinder, 0x3b3355, x, y, z, w, 0.008, d, 0, 0, 0, shadow)
}
const sea = new T.Mesh(
  new T.PlaneGeometry(240, 180),
  new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, tint: { value: new T.Vector3() } },
    vertexShader: `varying vec3 p;
 void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 p; uniform float time;uniform vec3 tint;
 float hash(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 v){
 vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec2 v=p.xz*vec2(.53,1.45);float t=time*.4;
 float n=noise(v+t*.3)+.45*noise(v*2.7-t*.5);
 vec3 col=mix(vec3(.015,.59,.88),vec3(.18,.91,.91),.35+.32*noise(v*.29)+.23*n);
 col+=.05*smoothstep(.82,.86,n)+.22*smoothstep(1.14,1.17,n)+.3*smoothstep(1.29,1.31,n);
 gl_FragColor=vec4(col*tint,1.);}`,
  }),
)
sea.rotation.x = -Math.PI / 2
sea.position.set(0, -1.25, -35)
scene.add(sea)
function island(x, z, s, flip) {
  function local(g, c, a, b, e, w, h, d, rx = 0, ry = 0, rz = 0, m) {
    part(
      g,
      c,
      x + (a * s * flip) / scale,
      b * s - 1.25,
      z + e * s,
      (w * s) / scale,
      h * s,
      d * s,
      rx,
      ry,
      rz * flip,
      m,
    )
  }
  local(ball, 0x94ffff, 0, 0, 0, 7.6, 0.15, 5.6, 0, 0, 0, flat)
  local(ball, 0x46e6db, 0, 0.02, 0, 7.1, 0.22, 5.2, 0, 0, 0, flat)
  local(ball, 0xffda83, 0, 0.04, 0, 6.3, 1.3, 4.7)
  local(rock, 0xffdf91, 0, 0.27, 0, 5.6, 1.2, 4.2)
  for (let j = 0; j < 2; j++) {
    const a = j ? 1.1 : -0.55,
      k = j ? 0.71 : 1
    for (let i = 0; i < 6; i++) {
      local(
        cylinder,
        i % 2 ? 0xad5421 : 0xca702d,
        a - i * 0.095 * k,
        0.72 + i * 0.49 * k,
        -j * 0.6,
        (0.46 - i * 0.035) * k,
        0.55 * k,
        (0.46 - i * 0.035) * k,
        0,
        0,
        0.19,
      )
    }
    for (let i = 0; i < 9; i++) {
      const angle = i * 2.4,
        r = i < 6 ? 0.95 : 0.63
      local(
        leaf,
        [0x54cb21, 0x80db22, 0x11ac51][i % 3],
        a - 0.49 * k + Math.sin(angle) * r * k * flip,
        0.74 + (i < 6 ? 2.65 : 3.25) * k,
        -j * 0.6 + Math.cos(angle) * r * k,
        1.02 * k,
        0.48 * k,
        2.52 * k,
        i < 6 ? 0.37 : -0.38,
        angle,
      )
    }
  }
  for (let i = 0; i < 4; i++)
    local(
      rock,
      i % 2 ? 0x737d96 : 0x9198a6,
      1.75 - i * 0.39,
      0.28,
      1.25 + i * 0.19,
      1 - i * 0.12,
      1.44 - i * 0.28,
      0.87,
      0.2,
      i,
    )
  for (let i = 0; i < 6; i++)
    local(
      leaf,
      i % 2 ? 0x47bc39 : 0x9adc25,
      -1.42,
      0.81,
      0.45,
      0.63,
      1.6,
      0.54,
      0.54,
      i,
      i * 0.7,
    )
}
function track(dist) {
  const offset = dist % 3
  part(box, 0xb0a9a4, 0, -0.76, -25, 11.9, 1.4, 75)
  for (let j = -21; j <= 3; j++) {
    const z = j * 3 + offset
    part(box, 0xffdfb9, 0, -0.1, z, 11.56, 0.2, 2.983)
    for (const sign of [-1, 1]) {
      part(box, 0xc9bab0, sign * 5.55, 0.07, z, 0.84, 0.16, 3)
      part(round, 0xfff9ed, sign * 5.68, 0.31, z, 0.59, 0.64, 2.98)
      part(box, 0xffad18, sign * 5.68, 0.32, z, 0.6, 0.66, 0.68)
      part(
        box,
        0xfff8e6,
        sign * 4.87,
        0.01,
        z,
        0.105,
        0.015,
        1.65,
        0,
        0,
        0,
        flat,
      )
    }
  }
  for (let i = -5; i < 3; i++) {
    const z = i * 18 + (dist % 36)
    for (const f of [-1, 1]) {
      if (z > 17 || z < -58) continue
      const x = f * (6 + (4.3 + Math.cos((i % 2) * 3 + f)) / scale)
      island(
        x,
        z + (f === 1 ? -8 : 0),
        1.09 + 0.19 * Math.cos(i * Math.PI + f),
        f,
      )
      for (let k = 0; k < 3; k++) {
        const a = x - (f * (1.5 + k * 0.48)) / scale,
          b = z + (f === 1 ? -1 : 6) + k * 0.65
        part(
          ball,
          0x91ffff,
          a,
          -1.21,
          b,
          (2 - k * 0.41) / scale,
          0.08,
          1.68 - k * 0.33,
          0,
          0,
          0,
          flat,
        )
        part(
          rock,
          0x687b95,
          a,
          -1.03,
          b,
          (1.65 - k * 0.36) / scale,
          1.76 - k * 0.48,
          1.46 - k * 0.32,
          0.3,
          k,
        )
      }
    }
  }
}
export function gate(x, z, width, multiply, bad) {
  const c = bad ? 0xff3636 : multiply ? 0x00adff : 0x67e611,
    dark = bad ? 0xbd1321 : multiply ? 0x006dff : 0x35b800
  const h = 2.24 * Math.sqrt(scale)
  part(box, c, x, h / 2, z, width, h, 0.08, 0, 0, 0, glass)
  part(box, c, x, h, z, width, 0.13, 0.16, 0, 0, 0, flat)
  part(box, 0xffffff, x, h + 0.06, z, width, 0.035, 0.16, 0, 0, 0, flat)
  part(box, dark, x, 0.08, z, width, 0.16, 0.25)
  for (const f of [-1, 1]) {
    const a = x + f * (width / 2 - 0.13)
    part(round, dark, a, h / 2, z, 0.26, h + 0.36, 0.3)
    part(round, c, a, h + 0.1, z, 0.38, 0.28, 0.41)
    part(round, dark, a, 0.16, z, 0.51, 0.32, 0.54)
    shade(a, z, 0.78, 0.58)
  }
  return h
}
export function unit(x, z, enemy, size, t, id, boss = false) {
  const f = enemy ? 1 : -1,
    c = enemy ? 0xff1629 : 0x0085ff,
    dark = enemy ? 0xc80b25 : 0x0044d8
  const k = size * scale ** 0.72
  const walk = Math.sin(t * 10 + id * 4)
  const bob = Math.abs(walk) * 0.076
  shade(x + 0.1 * size, z - 0.07 * k, 1.14 * size, 0.83 * k)
  function body(g, col, a, b, e, w, h, d, rx = 0, ry = 0, rz = 0, mat) {
    part(
      g,
      col,
      x + a * size,
      (b + bob) * k,
      z + e * f * k,
      w * size,
      h * k,
      d * k,
      rx,
      ry,
      rz,
      mat,
    )
  }
  for (const side of [-1, 1]) {
    body(
      round,
      dark,
      side * 0.19,
      0.17,
      side * walk * 0.16,
      0.3,
      0.33,
      0.36,
      walk * side * 0.5,
    )
    body(
      ball,
      c,
      side * 0.39,
      0.61,
      -side * walk * 0.18,
      0.32,
      0.49,
      0.35,
      side * walk * 0.6,
      0,
      side * 0.34,
    )
  }
  body(ball, c, 0, 0.61, 0, 0.82, 0.93, 0.69)
  body(ball, c, 0, 1.22, 0, 1.09, 1.04, 1.04)
  if (enemy) {
    body(round, 0x2d1229, 0, 1.25, 0.42, 0.88, 0.48, 0.29, -0.14)
    for (const side of [-1, 1])
      body(
        round,
        0xfffcdf,
        side * 0.196,
        1.29,
        0.573,
        0.24,
        0.098,
        0.035,
        0,
        0,
        side * 0.4,
        flat,
      )
  } else {
    body(round, dark, 0, 0.65, -0.31, 0.55, 0.56, 0.22)
    body(round, 0x19baff, 0, 0.68, -0.41, 0.42, 0.3, 0.08)
    body(ball, 0x42caff, 0, 1.24, 0.07, 1.105, 0.28, 0.95)
  }
  if (boss) {
    body(cylinder, 0xffb000, 0, 1.68, 0, 1.02, 0.29, 1.02)
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7
      body(
        cone,
        0xffcc03,
        0.42 * Math.cos(a),
        1.96,
        0.42 * Math.sin(a),
        0.43,
        0.54,
        0.43,
      )
      body(
        ball,
        0xffdf31,
        0.42 * Math.cos(a),
        2.22,
        0.42 * Math.sin(a),
        0.13,
        0.13,
        0.13,
      )
    }
    body(rock, 0xf81336, 0, 1.71, 0.52, 0.21, 0.23, 0.14)
  }
}
export function particle(p) {
  part(box, p.c, p.x, p.y, p.z, 0.15, 0.22, 0.12, p.y * 4, p.x, p.z, flat)
}
export function draw(state, render) {
  for (const mesh of batches.values()) mesh.count = 0
  camera.position.x = state.shake * Math.sin(state.time * 97)
  camera.updateMatrixWorld()
  sea.material.uniforms.time.value = state.time
  const theme = Math.floor((state.level - 1) / 3) % 3
  sea.material.uniforms.tint.value.set(
    ...[
      [1, 1, 1],
      [0.74, 0.76, 1.07],
      [0.88, 1, 0.82],
    ][theme],
  )
  sun.color.set([0xfff5dc, 0xffd1bf, 0xdefaff][theme])
  track(state.distance)
  render()
  for (const mesh of batches.values()) {
    mesh.instanceMatrix.needsUpdate = true
    mesh.instanceColor.needsUpdate = true
  }
  renderer.render(scene, camera)
}
export function roller(x, z, t) {
  shade(x, z, 2.8, 1.35)
  part(
    cylinder,
    0xe80928,
    x,
    0.64,
    z,
    1.28 / scale,
    2.2 * scale,
    1.28,
    t * 5,
    0,
    Math.PI / 2,
  )
  for (let i = -1; i <= 1; i++) {
    part(
      cylinder,
      0x431f46,
      x + i * 0.92,
      0.64,
      z,
      1.32 / scale,
      0.22 * scale,
      1.32,
      0,
      0,
      Math.PI / 2,
    )
    for (let j = 0; j < 6; j++) {
      const a = t * 5 + (j * Math.PI) / 3
      part(
        cone,
        0xffdc95,
        x + i * 0.92,
        0.64 + Math.cos(a) * 0.77,
        z + Math.sin(a) * 0.77,
        0.36,
        0.48,
        0.36,
        a,
      )
    }
  }
}
