import { stages, encounter } from './campaign.mjs'
import { adjacent } from './puzzle.mjs'
import { setSound, hit, damage, cinematic } from './battle.mjs'

const $ = (selector) => document.querySelector(selector)
const arena = $('#arena'),
  board = $('#board'),
  dialog = $('dialog')
const key = 'dominosa.crown.v1'
const save = { level: 0, cleared: 0, games: {}, sound: false, medals: [] }
try {
  Object.assign(save, JSON.parse(localStorage.getItem(key)))
} catch {}
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(save))
  } catch {}
}
let stage, game, state, selected, focusPair, clue, pointer, timer
let past = []
const digits = (i) => String(i).padStart(2, '0')
const label = (k) => Math.floor(k / 10) + '–' + (k % 10)
const cellAt = (i) => board.children[i]
const pairAt = (i) => state.moves.find((m) => m.includes(i))
const inPlay = () => arena.dataset.phase === 'play' && !dialog.open
const clear = () => {
  selected = null
  focusPair = null
  clue = null
  pointer = null
}
function status(message, warning = false) {
  clearTimeout(timer)
  $('#status').textContent =
    message || (save.level === 0 ? 'Pair neighboring tiles. Use each domino once.' : stage.rule)
  $('#status').classList.toggle('warn', warning)
  if (message) timer = setTimeout(() => status(), 4200)
}
function button(text, action, className = '') {
  const el = document.createElement('button')
  el.type = 'button'
  el.textContent = text
  el.className = className
  el.onclick = action
  return el
}
function modal(title, content = '') {
  $('#modal-title').textContent = title
  $('#contents').innerHTML = content
  dialog.showModal()
}
const close = () => dialog.close()
$('#close').onclick = close
dialog.onclick = (e) => {
  if (e.target !== dialog) return
  const r = dialog.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    close()
}
function load(level, replay = false) {
  close()
  save.level = level
  stage = stages[level]
  clear()
  past = []
  const show = replay || !save.games[level]
  if (show) {
    const seed = level < save.cleared ? Math.floor(Math.random() * 4294967296) : stage.seed
    save.games[level] = { moves: [], hints: 0, seed }
  }
  state = save.games[level]
  game = encounter({ ...stage, seed: state.seed ?? stage.seed })
  persist()
  $('#enemy .sprite').className = 'sprite ' + stage.art
  $('.monster h2 span').textContent = stage.name
  $('#level').textContent = 'Level ' + digits(level + 1)
  arena.classList.toggle('large', stage.max >= 5)
  arena.classList.toggle('final', stage.max === 6)
  arena.style.setProperty('--total', game.deck.length)
  arena.style.setProperty('--cols', game.width)
  arena.style.setProperty('--across', stage.max >= 5 ? 7 : 5)
  board.replaceChildren(
    ...game.grid.map((v, i) => {
      const tile = button(
        '',
        (e) => {
          if (!e.detail) select(i)
        },
        'tile',
      )
      tile.dataset.index = i
      tile.innerHTML = '<span>' + v + '</span>'
      return tile
    }),
  )
  $('#deck').replaceChildren(
    ...game.deck.map((k) => {
      const pair = button(
        '',
        () => {
          clearTimeout(timer)
          selected = null
          clue = null
          focusPair = focusPair === k ? null : k
          render()
          if (focusPair === null) return
          if (state.moves.some((m) => game.id(m) === k))
            status(label(k) + ' is already on the board.')
          else if (!game.open(state.moves).includes(k)) status(stage.rule, true)
          else status('Highlighting possible spots for ' + label(k) + '.')
        },
        'pair',
      )
      pair.innerHTML = '<span>' + Math.floor(k / 10) + '</span><span>' + (k % 10) + '</span>'
      return pair
    }),
  )
  arena.dataset.phase = 'play'
  render()
  if (show) cinematic(stage, false, () => {})
}
function render() {
  const { moves } = state
  const n = moves.length,
    total = game.deck.length
  const used = moves.map(game.id),
    open = game.open(moves)
  const spots = new Set()
  if (focusPair !== null) {
    for (let i = 0; i < game.grid.length; i++) {
      for (const j of [i + 1, i + game.width]) {
        if (j >= game.grid.length || !adjacent(i, j, game.width) || game.id([i, j]) !== focusPair)
          continue
        if ((!pairAt(i) && !pairAt(j)) || pairAt(i)?.includes(j)) {
          spots.add(i)
          spots.add(j)
        }
      }
    }
  }
  game.grid.forEach((value, i) => {
    const tile = cellAt(i),
      move = pairAt(i)
    tile.className = 'tile'
    if (move) {
      const [a, b] = move
      const horizontal = b - a === 1
      tile.classList.add(
        'linked',
        horizontal ? (a === i ? 'east' : 'west') : a === i ? 'south' : 'north',
      )
    }
    if (selected === i) tile.classList.add('selected')
    if (focusPair !== null && !spots.has(i)) tile.classList.add('dim')
    if (clue?.move.includes(i)) tile.classList.add(clue.remove ? 'wrong' : 'suggest')
    tile.setAttribute('aria-pressed', String(!!move || selected === i))
    tile.setAttribute(
      'aria-label',
      value +
        ', row ' +
        (1 + Math.floor(i / game.width)) +
        ', column ' +
        (1 + (i % game.width)) +
        (move ? ', paired ' + label(game.id(move)) : ''),
    )
  })
  game.deck.forEach((k, i) => {
    const pair = $('#deck').children[i]
    const kind = used.includes(k) ? 'used' : open.includes(k) ? 'available' : 'locked'
    pair.className = 'pair ' + kind + (focusPair === k ? ' active' : '')
    pair.setAttribute('aria-label', label(k) + ', ' + kind)
    pair.setAttribute('aria-pressed', String(focusPair === k))
  })
  $('.player i').style.width = (n / total) * 100 + '%'
  $('.monster i').style.width = (1 - n / total) * 100 + '%'
  $('#progress').textContent = $('.player strong').textContent = n + ' / ' + total
  $('.monster strong').textContent = total - n + ' / ' + total
  $('#undo').disabled = !past.length
  $('#reset').disabled = !n
  status()
}
function change(moves) {
  past.push(state.moves)
  state.moves = moves
  clear()
  render()
  if (moves.length === game.deck.length) {
    const level = save.level
    save.cleared = Math.max(save.cleared, level + 1)
    if (!state.hints) save.medals[level] = true
    delete save.games[level]
    const final = level === stages.length - 1
    if (!final) save.level++
    persist()
    cinematic(stage, true, () => {
      if (!final) load(level + 1)
      else {
        modal(
          'The Hollow Crown',
          '<p>At dawn, the bridge is empty. The crown fits you perfectly.</p><p><strong>7 guardians defeated</strong> · ' +
            save.medals.filter(Boolean).length +
            ' without hints</p>',
        )
        $('#contents').append(
          button('Choose a level', levels, 'primary'),
          button('Replay the king', () => load(level, true)),
        )
        dialog.onclose = () => {
          dialog.onclose = null
          if (state.moves.length === game.deck.length) load(level, true)
        }
      }
    })
  } else persist()
}
function select(i) {
  if (!inPlay()) return
  const move = pairAt(i)
  focusPair = null
  clue = null
  if (move) {
    hit(310)
    change(state.moves.filter((m) => m !== move))
    return
  }
  if (selected === null || selected === i || !adjacent(selected, i, game.width)) {
    selected = selected === i ? null : i
    hit(680, 0.08)
    render()
    return
  }
  const next = [Math.min(selected, i), Math.max(selected, i)]
  const k = game.id(next)
  if (!game.open(state.moves).includes(k)) {
    const used = state.moves.some((m) => game.id(m) === k)
    clear()
    render()
    hit(145, 0.23, 'triangle')
    status(used ? label(k) + ' is already paired. Try another neighbor.' : stage.rule, true)
    return
  }
  hit(425 + state.moves.length * 12)
  damage()
  change([...state.moves, next])
}
board.onpointerdown = (e) => {
  const tile = e.target.closest('.tile')
  if (!tile || !e.isPrimary || e.button !== 0) return
  board.setPointerCapture(e.pointerId)
  pointer = Number(tile.dataset.index)
}
board.onpointercancel = () => {
  pointer = null
}
board.onpointerup = (e) => {
  if (!e.isPrimary || pointer === null) return
  const from = pointer
  pointer = null
  const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('.tile')
  if (!target) return
  const to = Number(target.dataset.index)
  if (from !== to) {
    if (!adjacent(from, to, game.width) || pairAt(from) || pairAt(to)) return
    selected = from
  }
  select(to)
}
board.onkeydown = (e) => {
  const i = Number(e.target.dataset.index)
  const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: game.width, ArrowUp: -game.width }[e.key]
  if (d) {
    e.preventDefault()
    if (adjacent(i, i + d, game.width)) cellAt(i + d)?.focus()
  }
}

$('#undo').onclick = () => {
  if (!past.length) return
  state.moves = past.pop()
  clear()
  render()
  persist()
  hit(260)
}
$('#hint').onclick = () => {
  clear()
  clue = game.hint(state.moves)
  state.hints++
  render()
  persist()
  hit(890, 0.3)
  status(
    clue.remove
      ? 'Unpair the red domino. It blocks the solution.'
      : 'Join the two gold tiles to place ' + label(game.id(clue.move)) + '.',
  )
}
$('#reset').onclick = () => {
  modal('Reset puzzle?', '<p>Clear the board and keep your campaign progress.</p>')
  $('#contents').append(
    button(
      'Reset board',
      () => {
        close()
        change([])
      },
      'primary',
    ),
    button('Cancel', close),
  )
}
$('#sound').onclick = () => {
  save.sound = !save.sound
  setSound(save.sound)
  persist()
  hit(560)
}
function levels() {
  modal('Campaign')
  stages.forEach((s, i) => {
    const row = button('', () => load(i), i === save.level ? 'current' : '')
    row.dataset.level = i
    row.disabled = i > save.cleared
    row.innerHTML =
      '<span>' +
      digits(i + 1) +
      ' · ' +
      s.name +
      '</span><small>' +
      (save.medals[i] ? '★ ' : '') +
      (row.disabled ? 'Locked' : save.games[i] ? 'Resume' : i < save.cleared ? 'Rematch' : 'Play') +
      '</small>'
    $('#contents').append(row)
  })
  $('#contents').insertAdjacentHTML(
    'beforeend',
    '<small>★ Win without hints to earn a star. Each rematch deals a new puzzle.</small>',
  )
}
$('#levels').onclick = levels
$('#help').onclick = () => {
  modal(
    'How to play',
    `
    <p>Tap two neighboring numbers to make a domino, or drag between them. Join across or down, never diagonally.</p>
    <p>Use <strong>every pair exactly once</strong>. A 2–1 counts as 1–2. Tap a placed domino to lift it.</p>
    <p>Tap a pair in the tracker to see possible spots. Dimmed pairs are locked until you meet the guardian’s rule.</p>
    <p><strong>${stage.spell}</strong> · ${stage.rule}</p>
    <p>Cover the board to charge your blade and defeat ${stage.name}.</p>
    <small>Arrow keys to move · Enter to select · Z to undo · H for a hint</small>`,
  )
  $('#contents').append(button('Return to battle', close, 'primary'))
}
document.addEventListener('keydown', (e) => {
  if (!inPlay() || e.altKey || e.metaKey || e.ctrlKey) return
  if (e.key === 'Escape') {
    clear()
    render()
  }
  if (e.key.toLowerCase() === 'z') $('#undo').click()
  if (e.key.toLowerCase() === 'h') $('#hint').click()
})
setSound(save.sound)
load(save.level)
