export function pairs(max) {
  const result = []
  for (let i = 0; i <= max; i++) for (let j = i; j <= max; j++) result.push(i * 10 + j)
  return result
}

export function pairId(a, b) {
  return Math.min(a, b) * 10 + Math.max(a, b)
}

export function adjacent(a, b, cols) {
  const d = Math.abs(a - b)
  return d === cols || (d === 1 && Math.floor(a / cols) === Math.floor(b / cols))
}

// Each placement covers two cells and one unordered pair. Branch on the
// least flexible remaining requirement, stopping at the second solution.
export function solve(grid, max, limit = 2) {
  const width = max + 2
  const deck = pairs(max)
  const requirements = Array.from({ length: grid.length + deck.length }, () => [])
  const used = new Uint8Array(requirements.length)
  for (let a = 0; a < grid.length; a++) {
    for (const b of [a + 1, a + width]) {
      if (b >= grid.length || !adjacent(a, b, width)) continue
      const id = grid.length + deck.indexOf(pairId(grid[a], grid[b]))
      const move = [a, b, id]
      for (const x of move) requirements[x].push(move)
    }
  }
  const stack = []
  const solutions = []
  const available = ([a, b, id]) => !used[a] && !used[b] && !used[id]
  function search() {
    if (stack.length === deck.length) {
      solutions.push(stack.map(([a, b]) => [a, b]))
      return
    }
    let choices
    for (let i = requirements.length - 1; i >= 0; i--) {
      if (used[i]) continue
      const moves = requirements[i].filter(available)
      if (!moves.length) return
      if (!choices || moves.length < choices.length) choices = moves
      if (choices.length === 1) break
    }
    for (const move of choices) {
      for (const x of move) used[x] = 1
      stack.push(move)
      search()
      stack.pop()
      for (const x of move) used[x] = 0
      if (solutions.length >= limit) return
    }
  }
  search()
  return solutions
}

// Stable seeds keep the same campaign boards on every device.
export function generate(max, seed) {
  if (!Number.isInteger(max) || max < 2 || max > 6) throw RangeError('Invalid domino set')
  function random(n) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed / 4294967296) * n)
  }
  const width = max + 2
  const grid = Array(width * (max + 1)).fill(-1)
  const deck = pairs(max)
  function tile(i) {
    if (i === deck.length) return true
    const a = grid.indexOf(-1)
    for (const b of random(2) ? [a + 1, a + width] : [a + width, a + 1]) {
      if (grid[b] !== -1 || !adjacent(a, b, width)) continue
      const values = [Math.floor(deck[i] / 10), deck[i] % 10]
      if (random(2)) values.reverse()
      grid[a] = values[0]
      grid[b] = values[1]
      if (tile(i + 1)) return true
      grid[a] = grid[b] = -1
    }
    return false
  }
  for (;;) {
    grid.fill(-1)
    for (let i = deck.length - 1; i > 0; i--) {
      const j = random(i + 1)
      ;[deck[i], deck[j]] = [deck[j], deck[i]]
    }
    tile(0)
    const solutions = solve(grid, max)
    if (solutions.length === 1) return { grid, solution: solutions[0], width, deck: pairs(max) }
  }
}
