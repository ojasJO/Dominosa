import test from 'node:test'
import assert from 'node:assert/strict'
import { adjacent, generate, pairs, solve } from '../docs/puzzle.mjs'
import { stages, encounter } from '../docs/campaign.mjs'

test('a row break is not an edge', () => {
  assert.equal(adjacent(4, 5, 5), false)
  assert.equal(adjacent(0, 5, 5), true)
  assert.equal(adjacent(5, 4, 5), false)
})

test('unique and deterministic boards for every set', () => {
  for (let max = 2; max <= 6; max++)
    for (let seed = 0; seed < 8; seed++) {
      const puzzle = generate(max, seed)
      assert.deepEqual(puzzle, generate(max, seed))
      assert.equal(solve(puzzle.grid, max).length, 1)
      assert.equal(puzzle.grid.length, pairs(max).length * 2)
    }
})

for (const stage of stages)
  test(stage.name + ' can be defeated under its placement rules', () => {
    const game = encounter(stage)
    const moves = []
    const occupied = new Set()
    assert.equal(solve(game.grid, stage.max).length, 1)
    for (let i = 0; i < game.deck.length; i++) {
      const { move, remove } = game.hint(moves)
      assert.equal(remove, false)
      assert.ok(game.open(moves).includes(game.id(move)))
      assert.ok(adjacent(...move, game.width))
      for (const x of move) {
        assert.ok(!occupied.has(x))
        occupied.add(x)
      }
      moves.push(move)
    }
    assert.deepEqual(
      moves.map(game.id).sort((a, b) => a - b),
      game.deck,
    )
    assert.equal(occupied.size, game.grid.length)
    assert.deepEqual(game.open(moves), [])
  })
test('hint identifies a legal placement that blocks completion', () => {
  const game = encounter(stages.find((stage) => stage.art === 'warden' && stage.max === 3))
  assert.deepEqual(game.hint([[6, 7]]), { move: [6, 7], remove: true })
})
