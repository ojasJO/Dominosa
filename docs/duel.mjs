import { adjacent } from './puzzle.mjs'

export const rivals = [
  {
    stage: {
      name: 'Bone Warden',
      art: 'warden',
      color: '#ff9357',
      line: 'You will not cross this bridge.',
    },
    place: 'Moonlit Bridge',
    hp: 8,
    difficulty: 'Easy',
    depth: 0,
    style: 'Takes the first opening.',
  },
  {
    stage: { name: 'Briar Stag', art: 'stag', color: '#bfe55e', line: 'Every branch has a thorn.' },
    place: 'Stormwood',
    hp: 11,
    difficulty: 'Normal',
    depth: 1,
    style: 'Hunts doubles and counters.',
  },
  {
    stage: {
      name: 'Hollow King',
      art: 'king',
      color: '#ce74ff',
      line: 'Take my crown. In time, you will take my place.',
    },
    place: 'Cinder Keep',
    hp: 13,
    difficulty: 'Hard',
    depth: 3,
    style: 'Looks two replies ahead.',
  },
]
export function health(state) {
  const max = state.maxHP ?? rivals[state.rival].hp
  return {
    max,
    player: Math.max(0, max - state.points[1]),
    rival: Math.max(0, max - state.points[0]),
  }
}
export function newDuel(rival, seed) {
  return {
    rival,
    seed,
    maxHP: rivals[rival].hp,
    moves: [],
    points: [0, 0],
    guard: null,
    smite: null,
  }
}

export function legalMoves(game, moves) {
  const cells = new Set(moves.flat()),
    used = new Set(moves.map(game.id))
  const legal = []
  for (let a = 0; a < game.grid.length; a++) {
    if (cells.has(a)) continue
    for (const b of [a + 1, a + game.width]) {
      if (b >= game.grid.length || cells.has(b) || !adjacent(a, b, game.width)) continue
      if (!used.has(game.id([a, b]))) legal.push([a, b])
    }
  }
  return legal
}

export function strike(grid, move, previous, cleared = 0) {
  const [a, b] = move.map((i) => grid[i])
  const counter = previous?.some((i) => grid[i] === a || grid[i] === b)
  return 1 + Number(a === b) * (cleared >= 5 ? 2 : 1) + Number(!!counter) * (cleared >= 8 ? 2 : 1)
}

export function play(game, state, move, cleared = 0) {
  const side = state.moves.length % 2
  let points = strike(game.grid, move, state.moves.at(-1), side ? 0 : cleared)
  if (side === 0 && state.smite === 'ready') {
    points += 2
    state.smite = 'spent'
  }
  if (side === 1 && state.guard === 'ready') {
    points = Math.max(0, points - 2)
    state.guard = 'spent'
  }
  state.points[side] += points
  state.moves.push(move)
  if (state.points[side] >= health(state).max) {
    state.winner = side
  } else if (legalMoves(game, state.moves).length === 0) {
    state.winner =
      state.points[0] === state.points[1] ? side : Number(state.points[1] > state.points[0])
  }
  return points
}

// Only visible tiles and prior moves are available to the rival. Filter the
// remaining edges after each move rather than rebuilding the board in search.
export function chooseMove(game, state, random = Math.random) {
  const legal = legalMoves(game, state.moves)
  const { depth } = rivals[state.rival]
  const pick = (choices) => choices[Math.floor(random() * choices.length)]
  if (!depth) return pick(legal)
  function value(move, previous, options, ply) {
    const points = strike(game.grid, move, previous)
    if (ply === 1) return points
    const id = game.id(move)
    const left = options.filter((m) => !m.some((i) => move.includes(i)) && game.id(m) !== id)
    const reply = Math.max(0, ...left.map((m) => value(m, move, left, ply - 1)))
    return points - reply
  }
  const scores = legal.map((m) => value(m, state.moves.at(-1), legal, depth))
  const best = Math.max(...scores)
  return pick(legal.filter((_, i) => scores[i] === best))
}
