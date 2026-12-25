import test from 'node:test'
import assert from 'node:assert/strict'
import { stages, encounter } from '../docs/campaign.mjs'
import { profile, score } from '../docs/progress.mjs'
import { health, strike, chooseMove, legalMoves, play, newDuel, rivals } from '../docs/duel.mjs'

test('a saved campaign resumes on the same board after adding lessons', () => {
  const game = { moves: [[0, 1]], hints: 1, seed: 98 }
  const save = profile({ level: 1, cleared: 1, games: { 1: game }, medals: [true] })
  assert.equal(save.level, 3)
  assert.equal(save.cleared, 3)
  assert.deepEqual(save.games[3], game)
  assert.ok(save.medals[2])
  assert.deepEqual(profile(save), save)
  assert.equal(profile({ level: 0, cleared: 0, games: { 0: { moves: [] } } }).level, 0)
})
test('only a lesson with player moves keeps the earlier board size', () => {
  const prior = (moves) => profile({ version: 2, games: { 0: { moves, seed: 0 } } })
  assert.equal(
    prior([
      [1, 2],
      [3, 7],
    ]).games[0],
    undefined,
  )
  const started = prior([
    [1, 2],
    [3, 7],
    [10, 11],
  ])
  assert.equal(started.games[0].legacy, true)
  assert.deepEqual(profile(started), started)
})
test('training only scores live pairs, excludes givens and rewards a clean finish', () => {
  const state = { moves: encounter(stages[1]).solution, hints: 0 }
  assert.equal(score(state, 2), 400)
  assert.equal(score(state, 2, true), 900)
  state.revisions = 1
  assert.equal(score(state, 2, true), 650)
  state.hints = 1
  assert.equal(score(state, 2, true), 325)
  assert.equal(encounter(stages[0]).grid.length, 6)
})
test('double counters stack and combat abilities expire on use', () => {
  const game = encounter({ max: 2, seed: 0 })
  assert.equal(strike([0, 2, 2, 2], [2, 3], [0, 1]), 3)
  const state = newDuel(0, 1)
  state.guard = state.smite = 'ready'
  assert.equal(play(game, state, [1, 2]), 4)
  assert.equal(play(game, state, [3, 7]), 0)
  assert.equal(state.guard, 'spent')
  assert.equal(state.smite, 'spent')
})
for (const [i, rival] of rivals.entries())
  test(rival.stage.name + ' plays legal turns to a result', () => {
    for (let seed = 0; seed < 7; seed++) {
      const game = encounter({ max: i ? 4 : 3, seed })
      const state = newDuel(i, seed)
      while (state.winner === undefined) {
        const before = legalMoves(game, state.moves)
        const move = chooseMove(game, state, () => 0)
        assert.ok(before.some(([a, b]) => a === move[0] && b === move[1]))
        const turn = state.moves.length
        play(game, state, move)
        assert.ok(turn < game.deck.length)
      }
      const { player, rival } = health(state)
      if (player > 0 && rival > 0) assert.equal(legalMoves(game, state.moves).length, 0)
      const [a, b] = state.points
      assert.equal(state.winner, a === b ? (state.moves.length - 1) % 2 : a > b ? 0 : 1)
    }
  })
test('mastery improves only the intended attacks', () => {
  const grid = [0, 2, 2, 2, 1]
  assert.equal(strike(grid, [2, 3], [0, 1], 5), 4)
  assert.equal(strike(grid, [2, 3], [0, 1], 8), 5)
  assert.equal(strike(grid, [3, 4], [0, 1], 8), 3)
  assert.equal(strike(grid, [3, 4], undefined, 8), 1)
})
test('a knockout ends combat even with legal pairs remaining', () => {
  const state = newDuel(0, 0)
  const game = encounter({ max: 2, seed: 0 })
  state.points[0] = health(state).max - 1
  play(game, state, [1, 2])
  assert.equal(state.winner, 0)
  assert.equal(health(state).rival, 0)
  assert.ok(legalMoves(game, state.moves).length > 0)
})
