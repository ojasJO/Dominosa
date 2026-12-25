import { generate, pairId } from './puzzle.mjs'

export const stages = [
  {
    name: 'First Steel',
    art: 'warden',
    max: 2,
    seed: 0,
    given: 2,
    color: '#ffb864',
    spell: 'First lesson',
    rule: 'Join two neighboring numbers. Use each pair once.',
    line: 'Two bonds are sealed. Four are yours.',
  },
  {
    name: 'Trial of Mist',
    art: 'wraith',
    max: 2,
    seed: 5,
    color: '#4be6ed',
    spell: 'Second lesson',
    rule: 'Find all six pairs on your own, or use Reveal.',
    line: 'Look for a pair that can only fit once.',
  },
  {
    name: 'Bone Warden',
    art: 'warden',
    max: 3,
    seed: 6,
    color: '#ff9357',
    spell: 'Bone Ward',
    rule: 'Use every pair once to break the ward.',
    line: 'Ten bones. One way through.',
  },
  {
    name: 'Chain Wraith',
    art: 'wraith',
    max: 3,
    seed: 503,
    color: '#4be6ed',
    spell: 'Twin Chains',
    rule: 'Place all doubles first.',
    line: 'Only like can break like.',
    rank: (a, b) => (a === b ? 0 : 1),
  },
  {
    name: 'Moonfang',
    art: 'wolf',
    max: 4,
    seed: 247,
    color: '#ffba66',
    spell: 'Blood Hunt',
    rule: 'Place pairs with an odd sum first.',
    line: 'I can smell the odd ones.',
    rank: (a, b) => (a + b + 1) % 2,
  },
  {
    name: 'Briar Stag',
    art: 'stag',
    max: 4,
    seed: 391,
    color: '#bfe55e',
    spell: 'Deep Roots',
    rule: 'Save every pair containing zero for last.',
    line: 'Bury the hollow stones beneath the rest.',
    rank: (a) => (a === 0 ? 1 : 0),
  },
  {
    name: 'Ash Oracle',
    art: 'oracle',
    max: 5,
    seed: 995,
    color: '#ff6644',
    spell: 'Trial by Fire',
    rule: 'Place pairs totaling 6 or more first.',
    line: 'The heaviest stones burn hottest.',
    rank: (a, b) => (a + b >= 6 ? 0 : 1),
  },
  {
    name: 'Last Seraph',
    art: 'seraph',
    max: 5,
    seed: 876,
    color: '#ffda82',
    spell: 'Divine Order',
    rule: 'Place doubles, then odd sums, then the rest.',
    line: 'Even mercy has an order.',
    rank: (a, b) => (a === b ? 0 : (a + b) % 2 ? 1 : 2),
  },
  {
    name: 'Hollow King',
    art: 'king',
    max: 6,
    seed: 889,
    color: '#ce74ff',
    spell: 'Final Decree',
    rule: 'Place sums 0–4, then 5–7, then 8–12.',
    line: 'Take my crown. In time, you will take my place.',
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
