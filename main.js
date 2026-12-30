import '@fontsource/luckiest-guy/latin-400.css'
import '@fontsource/lilita-one/latin-400.css'
import './style.css'
import { draw, gate, unit, project, particle, roller } from './world.js'
import { waveCount, course, applyGate, streakBonus } from './game.js'

const $ = (id) => document.getElementById(id)
const game = $('game')
const skull =
  '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M4 16C-2 5 7 1 12 1s14 4 8 15l-3 1v5H7v-5zm1-5a3 3 0 1 0 6 0 3 3 0 1 0-6 0m8 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0"/></svg>'
const people =
  '<svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="4"/><circle cx="4" cy="10" r="3"/><circle cx="20" cy="10" r="3"/><path d="M6 21v-3a6 6 0 0 1 12 0v3M0 20v-3q0-4 6-3l-1 6m14 0-1-6q6-1 6 3v3"/></svg>'
const save = {
  level: 1,
  coins: 0,
  boost: 0,
  mute: false,
  streak: 0,
  bestWave: 0,
  ...JSON.parse(localStorage.getItem('mobRush1') || '{}'),
}
let audio,
  mode,
  previous,
  round,
  n,
  index,
  x,
  target,
  gateZ,
  enemyZ,
  clash,
  steps,
  pointer,
  anchor,
  origin
let particles = [],
  hazardX = 0
const state = { time: 0, distance: 0, shake: 0 }
function store() {
  localStorage.setItem('mobRush1', JSON.stringify(save))
  $('balance').textContent = save.coins
  $('sound').innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M2 8h4l6-5v18l-6-5H2Z"/><path fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" d="' +
    (save.mute ? 'M16 9l6 6m0-6-6 6' : 'M16 8q4 4 0 8m3-11q7 7 0 14') +
    '"/></svg>'
  $('sound').ariaLabel = save.mute ? 'Enable sound' : 'Mute sound'
}
function beep(hz, duration = 0.12, end = hz * 1.5) {
  if (save.mute || !audio) return
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime
  o.frequency.value = hz
  o.frequency.exponentialRampToValueAtTime(end, t + duration)
  g.gain.setValueAtTime(0.075, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  o.connect(g).connect(audio.destination)
  o.start()
  o.stop(t + duration)
}
function unlock() {
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume()
}
$('sound').onclick = () => {
  unlock()
  save.mute = !save.mute
  store()
  beep(640)
}
const wins = (n) => n + (n === 1 ? ' win' : ' wins in a row')
function hud() {
  $('level').textContent = 'LEVEL ' + save.level
  $('progress').innerHTML = Array.from(
    { length: waveCount(save.level) },
    (_, i) =>
      '<i class="' +
      (i < index ? 'done' : i === index ? 'current' : '') +
      '"></i>',
  ).join('')
  $('hint').hidden = mode !== 'ready'
  $('streak').hidden = mode !== 'ready' || !save.streak
  $('streak').textContent =
    '🔥 ' + wins(save.streak) + ' • next win +' + streakBonus(save.streak + 1)
  document.querySelector('h1').hidden = mode !== 'ready'
}
function setup(first) {
  round = course(save.level)[index]
  hazardX = hazardPosition()
  gateZ = first ? -4.45 : -13
  enemyZ = gateZ - 7.55
  hud()
}
function reset() {
  clash = 0
  mode = 'ready'
  index = 0
  n = 12 + save.boost
  x = target = 0
  state.distance = state.shake = 0
  particles = []
  state.level = save.level
  $('toast').textContent = ''
  $('overlay').hidden = true
  setup(true)
}
function panel(title, details, buttons) {
  pointer = null
  $('overlay').hidden = false
  $('panel').innerHTML = '<h2>' + title + '</h2>' + details
  for (const [label, fn, disabled] of buttons) {
    const b = document.createElement('button')
    b.textContent = label
    b.disabled = !!disabled
    b.onclick = fn
    $('panel').append(b)
  }
}
function resume() {
  if (previous === 'ready') return reset()
  mode = previous
  $('overlay').hidden = true
  hud()
}
function pause(shop = false) {
  if (!$('overlay').hidden) return
  previous = mode
  mode = 'pause'
  if (shop) return upgrades()
  const risk = previous === 'run' && save.streak > 0
  panel(
    'Paused',
    'Level ' +
      save.level +
      ' • Wave ' +
      (index + 1) +
      (risk ? '<small>Restarting ends your win streak.</small>' : ''),
    [
      ['Resume', resume],
      [
        'Restart level',
        () => {
          if (risk) {
            save.streak = 0
            store()
          }
          reset()
        },
      ],
    ],
  )
}
function upgrades() {
  const cost = (save.boost + 1) * 25
  panel(
    'Upgrades',
    '🪙 ' +
      save.coins +
      ' coins<small>Starting crowd • ' +
      (12 + save.boost) +
      ' runners<br>Upgrades apply on your next start.</small>',
    [
      [
        save.boost === 10 ? 'Maxed out' : '+1 runner • ' + cost + ' coins',
        () => {
          save.coins -= cost
          save.boost++
          store()
          beep(790)
          upgrades()
        },
        save.coins < cost || save.boost === 10,
      ],
      ['Back', () => (previous === 'ready' ? reset() : resume())],
    ],
  )
}
$('pause').onclick = () => pause()
$('shop').onclick = () => pause(true)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'run') pause()
})
function start() {
  unlock()
  if (mode === 'ready') {
    mode = 'run'
    hud()
    beep(360)
    if (save.level === 3) toast('DODGE RED!')
  }
}
game.onpointerdown = (e) => {
  if (e.target.closest('button,section,#overlay') || pointer != null) return
  start()
  if (mode !== 'run') return
  pointer = e.pointerId
  anchor = e.clientX
  origin = target = x
  game.setPointerCapture(pointer)
}
const clamp = (v) => Math.min(3.55, Math.max(-3.55, v))
game.onpointermove = (e) => {
  if (pointer !== e.pointerId) return
  target = clamp(
    origin +
      ((e.clientX - anchor) * 14) / Math.min(innerWidth, innerHeight * 0.8),
  )
  origin = target
  anchor = e.clientX
}
game.onlostpointercapture = (e) => {
  if (pointer === e.pointerId) pointer = null
}
window.onkeydown = (e) => {
  if (e.key === 'Escape') return mode === 'pause' ? resume() : pause()
  if (
    !['ArrowLeft', 'ArrowRight', 'a', 'd', ' '].includes(e.key) ||
    !$('overlay').hidden
  )
    return
  e.preventDefault()
  start()
  if (e.key !== ' ') target = ['ArrowLeft', 'a'].includes(e.key) ? -3.4 : 3.4
}
function toast(text) {
  $('toast').textContent = text
  $('toast').className = ''
  void $('toast').offsetWidth
  $('toast').className = 'pop'
}
function burst(amount, colors) {
  for (let i = 0; i < amount; i++)
    particles.push({
      x: x + (Math.random() - 0.5) * 3,
      y: 1,
      z: -1,
      vx: Math.random() * 8 - 4,
      vy: Math.random() * 6 + 2,
      c: colors[i % colors.length],
    })
}
function finish(won) {
  mode = 'end'
  if (!won) {
    beep(240, 0.55, 54)
    const wave = index + 1,
      record = wave > save.bestWave,
      lostStreak = save.streak
    // The clash has already cancelled runners one for one, so what is left of
    // the red crowd, plus one survivor, is exactly the shortfall.
    const missing = round.enemy + 1
    save.bestWave = Math.max(wave, save.bestWave)
    save.streak = 0
    store()
    panel(
      'Overrun!',
      '<strong>' +
        (round.loss
          ? missing +
            ' more runner' +
            (missing === 1 ? '' : 's') +
            ' would have ' +
            (round.last ? 'won the level!' : 'cleared wave ' + wave + '!')
          : 'The roller got your last runner!') +
        '</strong><small>Level ' +
        save.level +
        ' • Wave ' +
        wave +
        ' of ' +
        waveCount(save.level) +
        ' • ' +
        (record ? 'New best!' : 'Best: wave ' + save.bestWave) +
        (lostStreak
          ? '<br>Streak lost: ' +
            wins(lostStreak) +
            ' (next was +' +
            streakBonus(lostStreak + 1) +
            ')'
          : '') +
        '</small>',
      [
        ['Try again', reset],
        [
          'Upgrades',
          () => {
            previous = 'ready'
            upgrades()
          },
        ],
      ],
    )
    return
  }
  save.streak++
  save.bestWave = 0
  const bonus = streakBonus(save.streak)
  const reward = 20 + 5 * save.level + Math.min(n, 25) + bonus
  save.coins += reward
  save.level++
  store()
  burst(130, [0xffc900, 0x00ffcc, 0xff4578])
  beep(550, 0.45, 1450)
  panel(
    'Victory!',
    '+' +
      reward +
      ' coins<small>' +
      n +
      ' runners made it through' +
      (bonus
        ? '<br>🔥 ' + wins(save.streak) + ': +' + bonus + ' included'
        : '') +
      '</small>',
    [
      ['Play level ' + save.level, reset],
      [
        'Upgrades',
        () => {
          previous = 'ready'
          upgrades()
        },
      ],
    ],
  )
}
function hazardPosition() {
  return (
    2.78 *
    Math.sin(state.time * (1.65 + Math.min(1.8, save.level * 0.1)) + index)
  )
}
function tick(dt) {
  if (mode === 'pause') return
  state.time += dt
  state.shake = Math.max(0, state.shake - dt * 0.68)
  particles = particles.filter((p) => {
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vy -= 15 * dt
    p.z += dt
    return p.y > 0
  })
  if (mode === 'ready') {
    hazardX = hazardPosition()
    return
  }
  if (mode !== 'run') return
  x += (target - x) * (1 - Math.exp(-16 * dt))
  if (clash > 0) {
    clash -= dt
    const lost = steps - Math.max(0, Math.round((round.loss * clash) / 0.61))
    steps -= lost
    n -= lost
    round.enemy -= lost
    if (clash <= 0) {
      if (!n) return finish(false)
      if (round.last) return finish(true)
      index++
      setup(false)
      beep(520)
      toast(round.last ? 'FINAL WAVE' : 'WAVE ' + (index + 1))
    }
    return
  }
  const speed = 3.35 + Math.min(5, (save.level - 1) * 0.36) + index * 0.21
  state.distance += speed * dt
  gateZ += speed * dt
  enemyZ += speed * dt
  if (!round.passed) {
    round.offset =
      save.level >= 2
        ? Math.sin(state.time * (1.65 + Math.min(3, save.level * 0.16))) *
          Math.min(2.3, save.level * 0.49)
        : 0
    if (gateZ >= 0) {
      const choice = round.choices[Number(x > round.offset)]
      const before = n
      n = applyGate(choice, n)
      toast((n >= before ? '+' : '') + (n - before))
      burst(36, [0xffce00, 0x25eaff, 0xffffff])
      beep(n >= before ? 620 : 160)
      round.passed = true
    }
  }
  if (round.hazard) {
    hazardX = hazardPosition()
    if (gateZ >= 3.5) {
      round.hazard = false
      if (Math.abs(x - hazardX) < 1.72) {
        const loss = Math.ceil(n * 0.38)
        n -= loss
        state.shake = 0.12
        beep(160, 0.25, 40)
        toast('−' + loss)
        burst(24, [0xff2222, 0xff7212])
        if (!n) return finish(false)
      } else {
        beep(930)
        toast('DODGED!')
      }
    }
  }
  if (enemyZ >= -2.45) {
    clash = 0.61
    steps = round.loss = Math.min(n, round.enemy)
    state.shake = 0.13
    burst(64, [0xff2140, 0x0088ff, 0xffdf20])
    beep(185, 0.3, 40)
  }
}
function label(cls) {
  const el = document.createElement('div')
  el.className = cls
  $('labels').append(el)
  return (value, x, y, z, size) => {
    el.hidden = value === null
    if (el.hidden) return
    const [a, b] = project(x, y, z)
    el.style.left = a + 'px'
    el.style.top = b + 'px'
    el.style.fontSize = size + 'px'
    if (el.value !== value) {
      el.innerHTML = value
      el.value = value
    }
  }
}
const blue = label('count'),
  red = label('count red'),
  choices = [label('gate'), label('gate')]
function crowd(count, cx, z, enemy) {
  if (!count) return [cx, z]
  const visible = Math.min(count, enemy ? 66 : 54)
  const cols = enemy
    ? Math.min(9, Math.ceil(Math.sqrt(visible * 1.85)))
    : Math.ceil(Math.sqrt(visible * 1.25))
  const rows = Math.ceil(visible / cols)
  const size = enemy ? Math.min(1.08, 7.8 / cols) : Math.min(0.95, 5.3 / cols)
  const step = size * 0.83
  const middle =
    Math.sign(cx) * Math.min(Math.abs(cx), 5.12 - (cols * step) / 2)
  const back = z - (rows - 1) * step * 0.42
  for (let i = 0; i < visible; i++) {
    const row = Math.floor(i / cols),
      col = i % cols
    const a =
      middle +
      (col - (Math.min(cols, visible - row * cols) - 1) / 2) * step +
      Math.sin(i * 31) * 0.09
    const b = back + row * step * 0.84 + Math.cos(i * 24) * 0.105
    unit(a, b, enemy, size, state.time, i)
  }
  if (enemy) unit(middle, back - 0.82, true, 1.73, state.time, 91, true)
  return [middle, back]
}
function render() {
  const [bx, bz] = crowd(n, x, 0, false)
  const [ex, ez] = crowd(
    round.enemy,
    round.passed ? x * Math.max(0, 1 + enemyZ / 8) : 0,
    enemyZ,
    true,
  )
  const s = Math.min(innerHeight, innerWidth * 1.5)
  const ready = mode === 'ready' || (mode === 'pause' && previous === 'ready')
  blue(
    n ? people + n : null,
    bx,
    ready ? 2.23 : 0,
    ready ? bz : 2.54,
    s * 0.037,
  )
  const wide = innerWidth / innerHeight > 0.64 || enemyZ < -13
  const side = ex > 0 ? -1 : 1
  red(
    round.enemy && enemyZ > -17 ? skull + round.enemy : null,
    ex + (wide ? side * 2.74 : 0),
    wide ? 3.15 : 4.36 * ((innerWidth / innerHeight) * 1.27) ** 0.72,
    ez - 0.95,
    s * 0.041,
  )
  for (let i = 0; i < 2; i++) {
    if (round.passed) {
      choices[i](null)
      continue
    }
    const f = i ? 1 : -1,
      w = 5.17 - f * round.offset
    const a = round.offset + f * (w / 2 + 0.04),
      value = round.choices[i]
    const h = gate(a, gateZ, w, typeof value === 'string', value < 0)
    choices[i](
      (value > 0 ? '+' : '') + value,
      a,
      h * 0.54,
      gateZ,
      Math.min(
        s * 0.082,
        Math.abs(project(w, 0, gateZ)[0] - innerWidth / 2) * 0.32,
      ),
    )
  }
  if (round.hazard) roller(hazardX, gateZ - 3.5, state.time)
  particles.forEach(particle)
}
let last = performance.now()
function frame(now) {
  const dt = Math.min(0.06, (now - last) / 1000)
  last = now
  tick(dt)
  draw(state, render)
  requestAnimationFrame(frame)
}
store()
reset()
requestAnimationFrame(frame)
