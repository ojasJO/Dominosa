import { generate, pairId } from './puzzle.mjs'

export const stages = [
  {
    name: 'First steps',
    max: 1,
    seed: 0,
    rule: 'Join neighbors across or down. Use every pair once.',
  },
  { name: 'The orchard', max: 2, seed: 5, rule: 'Look for a pair that can only fit once.' },
  { name: 'River stones', max: 3, seed: 6, rule: 'Find all ten dominoes, including doubles.' },
  {
    name: 'Twin peaks',
    max: 3,
    seed: 503,
    rule: 'Place all doubles first.',
    rank: (a, b) => (a === b ? 0 : 1),
  },
  {
    name: 'Autumn path',
    max: 4,
    seed: 247,
    rule: 'Place odd sums first.',
    rank: (a, b) => (a + b + 1) % 2,
  },
  {
    name: 'Deep roots',
    max: 4,
    seed: 391,
    rule: 'Save pairs containing zero for last.',
    rank: (a) => (a === 0 ? 1 : 0),
  },
  {
    name: 'High pass',
    max: 5,
    seed: 995,
    rule: 'Place pairs totaling 6 or more first.',
    rank: (a, b) => (a + b >= 6 ? 0 : 1),
  },
  {
    name: 'Three rivers',
    max: 5,
    seed: 876,
    rule: 'Place doubles, then odd sums, then the rest.',
    rank: (a, b) => (a === b ? 0 : (a + b) % 2 ? 1 : 2),
  },
  {
    name: 'The summit',
    max: 6,
    seed: 889,
    rule: 'Place sums 0–4, then 5–7, then 8–12.',
    rank: (a, b) => (a + b <= 4 ? 0 : a + b <= 7 ? 1 : 2),
  },
]

export function encounter(stage) {
  const puzzle = generate(stage.max, stage.seed)
  const { grid, deck, solution } = puzzle
  const id = ([a, b]) => pairId(grid[a], grid[b])
  const rank = (key) => stage.rank?.(Math.floor(key / 10), key % 10) ?? 0
  const open = (moves) => {
    const used = new Set(moves.map(id))
    const left = deck.filter((k) => !used.has(k))
    const first = Math.min(...left.map(rank))
    return left.filter((k) => rank(k) === first)
  }
  function hint(moves) {
    const wrong = moves.find(([a, b]) => !solution.some(([x, y]) => a === x && b === y))
    if (wrong) return { remove: true, move: wrong }
    const choices = open(moves)
    return { remove: false, move: solution.find((m) => choices.includes(id(m))) }
  }
  return { ...puzzle, id, open, hint }
}
