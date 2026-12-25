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

export const colors = [
  { name: 'Crimson', level: 0, hue: 0, ink: '#ff5146' },
  { name: 'Sapphire', level: 1, hue: 225, ink: '#6096ff' },
  { name: 'Jade', level: 3, hue: 146, ink: '#36eba0' },
  { name: 'Amethyst', level: 4, hue: 280, ink: '#c786ff' },
  { name: 'Sunrise', level: 7, hue: 47, ink: '#ffbd57' },
]
export const rewards = {
  1: ['Sapphire', 'Equip your blue knight in the Armory.'],
  2: ['Guard', 'Block up to two damage from the next enemy hit, once per duel.'],
  3: ['Jade', 'Equip a green cloak in the Armory.'],
  4: ['Amethyst', 'Equip a violet cloak in the Armory.'],
  5: ['Flame arc', 'Doubles deliver a fiery slash for one extra damage.'],
  6: ['Smite', 'Leap into battle for two extra damage, once per duel.'],
  7: ['Sunrise', 'Equip a golden cloak in the Armory.'],
  8: ['Crosscut', 'Counter with a double strike for one extra damage.'],
  9: ['Crown of dawn', 'Your knight now carries a golden aura.'],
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
    color: 0,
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
  if (data.version === 2 && data.games[0]) {
    // Existing players can finish their original 4×3 lesson.
    if (data.games[0].moves.length > 2) data.games[0].legacy = true
    else delete data.games[0]
  }
  data.version = 3
  return data
}
