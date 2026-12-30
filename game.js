export function waveCount(level) {
  return Math.min(6, 3 + Math.floor(level / 3))
}

export function applyGate(choice, n) {
  return Math.min(
    999,
    typeof choice === 'number'
      ? Math.max(1, n + choice)
      : n * Number(choice.slice(1)),
  )
}

// Coins added to a win. The second win in a row is the first that pays.
export function streakBonus(streak) {
  return 10 * Math.min(5, Math.max(0, streak - 1))
}

// Plan from a perfect unupgraded run. Extra survivors and upgrades are the player's margin for mistakes.
export function course(level) {
  const difficulty = 1 - Math.exp(-(level - 1) / 10)
  let count = 12
  return Array.from({ length: waveCount(level) }, (_, index) => {
    const last = index === waveCount(level) - 1
    const start = level === 1 && index === 0
    const flip = (index + level) % 2 === 0
    const factor = start ? 3 : 2 + Number((index + level) % 3 === 1)
    const plus = start
      ? 10
      : Math.round(
          count * (factor - 1) * (0.54 + ((level * 11 + index * 7) % 9) / 9),
        )
    const bad = level >= 3 && (index + level) % 3 === 0
    const choices = [bad ? -Math.ceil(count * 0.45) : plus, '×' + factor]
    if (flip) choices.reverse()
    const best = Math.max(...choices.map((c) => applyGate(c, count)))
    const fraction =
      0.49 + 0.14 * difficulty + (last ? 0.17 : 0) + 0.012 * index
    const enemy = start ? 20 : Math.min(best - 2, Math.floor(best * fraction))
    count = best - enemy
    return {
      choices,
      enemy,
      hazard: level >= 3 && (index % 2 === 0 || level >= 6),
      passed: false,
      last,
      offset: 0,
    }
  })
}
