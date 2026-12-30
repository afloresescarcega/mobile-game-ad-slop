import test from 'node:test'
import assert from 'node:assert/strict'
import { course, applyGate, waveCount, streakBonus } from './game.js'

test('all levels have a winning route without upgrades', () => {
  for (let level = 1; level <= 300; level++) {
    let runners = 12
    for (const { choices, enemy } of course(level)) {
      runners =
        Math.max(...choices.map((choice) => applyGate(choice, runners))) - enemy
      assert.ok(runners > 0, 'level ' + level)
    }
  }
})
test('the first level rewards changing lanes', () => {
  function play(path) {
    let n = 12
    for (const [i, w] of course(1).entries()) {
      n = applyGate(w.choices[path[i]], n) - w.enemy
      if (n <= 0) return false
    }
    return true
  }
  assert.equal(play([1, 0, 0]), true)
  assert.equal(play([0, 0, 0]), false)
  assert.equal(play([1, 1, 1]), false)
})
test('later levels introduce hazards and longer courses', () => {
  assert.equal(waveCount(1), 3)
  assert.equal(waveCount(10), 6)
  assert.equal(
    course(2).some((w) => w.hazard),
    false,
  )
  assert.ok(course(3)[0].hazard)
})
test('a win streak pays from the second win and levels off', () => {
  assert.deepEqual([0, 1, 2, 3, 6, 60].map(streakBonus), [0, 0, 10, 20, 50, 50])
})
