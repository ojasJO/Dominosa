export const ranks = [
  'Squire',
  'Scout',
  'Sentinel',
  'Knight',
  'Vanguard',
  'Champion',
  'Paladin',
  'Warden',
  'High Marshal',
  'Crowned',
]
export const rewards = {
  1: ['Reveal', 'Place one correct pair or lift a mistake, free on every training board.'],
  2: ['Guard', 'Block up to two damage from the next enemy hit, once per duel.'],
  4: ['Second sight', 'Use Reveal twice on every training board.'],
  6: ['Smite', 'Add two damage to your next strike, once per duel.'],
  9: ['Crown of dawn', 'Your knight now carries a golden aura.'],
}
export function charges(cleared) {
  return cleared >= 4 ? 2 : cleared >= 1 ? 1 : 0
}

export function score(state, given = 0, complete = false) {
  const base = 100 * (state.moves.length - given)
  const bonus = complete && !state.hints ? (state.revisions ? 250 : 500) : 0
  return Math.max(0, base + bonus - state.hints * 75)
}

export function profile(previous) {
  const data = {
    level: 0,
    cleared: 0,
    games: {},
    sound: false,
    medals: [],
    best: [],
    wins: 0,
    losses: 0,
    streak: 0,
    ...previous,
  }
  // Two shorter lessons precede the original seven boards. Keep existing
  // players on their current board, including its seed and placed dominoes.
  if (previous && !previous.version && (previous.cleared || previous.games?.[0]?.moves.length)) {
    data.games = Object.fromEntries(
      Object.entries(data.games).map(([i, game]) => [Number(i) + 2, game]),
    )
    data.level += 2
    data.cleared += 2
    data.medals = [false, false, ...data.medals]
  }
  data.version = 2
  return data
}
