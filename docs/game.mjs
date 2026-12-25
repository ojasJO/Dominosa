import { stages, encounter } from './campaign.mjs'
import { adjacent } from './puzzle.mjs'
import { setSound, hit, cinematic, clash } from './battle.mjs'
import { ranks, score, profile, colors, rewards } from './progress.mjs'
import { health, rivals, newDuel, play, chooseMove, strike, legalMoves } from './duel.mjs'

const $ = (selector) => document.querySelector(selector)
const arena = $('#arena'),
  board = $('#board'),
  dialog = $('dialog')
const key = 'dominosa.crown.v1'
let previous
try {
  previous = JSON.parse(localStorage.getItem(key))
} catch {}
const save = profile(previous)
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(save))
  } catch {}
}

let stage, game, state, selected, focusPair, clue, pointer, timer, turnTimer
let attacking = false
let past = [],
  given = [],
  duel = false
const seed = () => Math.floor(Math.random() * 4294967296)
const aiTurn = () => duel && state.moves.length % 2 === 1
const rank = () => 'Lv. ' + (save.cleared + 1) + ' · ' + ranks[save.cleared]
const changeMode = (mode) => {
  clearTimeout(turnTimer)
  clearTimeout(timer)
  clear()
  close()
  past = []
  given = []
  duel = mode === 'duel'
  arena.dataset.mode = mode
  arena.dataset.phase = 'play'
  arena.classList.toggle('crowned', save.cleared === stages.length)
  $('#controls').hidden = duel
  $('#skills').hidden = !duel
  $('#rack').hidden = mode !== 'training'
  $('h1').textContent = mode === 'training' ? 'Training' : 'Dominosa'
  arena.style.setProperty('--hue', colors[save.color].hue + 'deg')
  arena.classList.remove('opening')
  if (!duel) delete arena.dataset.rival
}
function home() {
  changeMode('home')
  $('#enemy .sprite').className = 'sprite king'
  $('#training-note').textContent = save.games[save.level]
    ? 'Resume trial ' + digits(save.level + 1)
    : save.cleared === stages.length
      ? 'Replay the trials'
      : 'Solo · Trial ' + digits(save.level + 1) + ' of ' + stages.length
  $('#duel-note').textContent = save.duel
    ? 'Resume vs ' + rivals[save.duel.rival].stage.name
    : 'Turn-based · vs AI'
  $('#rank').textContent = rank()
  const next = Object.keys(rewards).find((n) => n > save.cleared)
  $('#record').textContent =
    !save.wins && !save.losses && next
      ? 'Clear trial ' + digits(next) + ' to unlock ' + rewards[next][0] + '.'
      : save.wins + 'W  ·  ' + save.losses + 'L  ·  Streak ' + save.streak
}

const digits = (i) => String(i).padStart(2, '0')
const label = (k) => Math.floor(k / 10) + '–' + (k % 10)
const cellAt = (i) => board.children[i]
const pairAt = (i) => state.moves.find((m) => m.includes(i))
const inPlay = () =>
  arena.dataset.phase === 'play' &&
  arena.dataset.mode !== 'home' &&
  !dialog.open &&
  !aiTurn() &&
  !attacking &&
  state.winner === undefined
const clear = () => {
  selected = null
  focusPair = null
  clue = null
  pointer = null
}

function status(message, warning = false) {
  clearTimeout(timer)
  let fallback = stage.rule
  if (duel) {
    const last = state.moves.at(-1)
    fallback = aiTurn()
      ? stage.name + ' is choosing a pair…'
      : last
        ? 'Counter ' + label(game.id(last)) + ' by matching either number.'
        : 'Claim a pair. Doubles deal ' + (save.cleared >= 5 ? 3 : 2) + ' damage.'
  } else if (save.level === 0 && state.moves.length === given.length) {
    fallback = 'Tap the two glowing tiles to make a pair.'
  } else if (save.level === 0 && game.hint(state.moves).remove) {
    fallback = 'That leaves a tile stranded. Tap Undo to try again.'
  }
  $('#status').textContent = message || fallback
  $('#status').classList.toggle('warn', warning)
  if (message) timer = setTimeout(() => status(), 4000)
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
  dialog.scrollTop = 0
}
const close = () => dialog.close()
$('#close').onclick = close
function onBackdrop(e) {
  if (e.target !== dialog) return false
  const r = dialog.getBoundingClientRect()
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
}
let backdropPress = false
dialog.onpointerdown = (e) => {
  backdropPress = onBackdrop(e)
}
dialog.onclick = (e) => {
  if (backdropPress && onBackdrop(e)) close()
  backdropPress = false
}

function load(level) {
  changeMode('training')
  save.level = level
  stage = save.games[level]?.legacy ? { ...stages[level], max: 2, given: 2 } : stages[level]
  const show = !save.games[level]
  const boardSeed = show
    ? level < save.cleared
      ? seed()
      : stage.seed
    : (save.games[level].seed ?? stage.seed)
  game = encounter({ ...stage, seed: boardSeed })
  given = game.solution.slice(0, stage.given || 0)
  if (show) save.games[level] = { seed: boardSeed, moves: [...given], hints: 0, revisions: 0 }
  state = save.games[level]
  state.revisions ??= 0
  persist()
  mount()
}
function fight(rival) {
  changeMode('duel')
  if (!save.duel) save.duel = newDuel(rival, seed())
  state = save.duel
  const enemy = rivals[state.rival]
  arena.dataset.rival = state.rival
  state.maxHP ??= Math.max(enemy.hp, ...state.points.map((n) => n + 1))
  $('#location').textContent = enemy.place
  stage = {
    ...enemy.stage,
    max: state.rival === 0 ? 3 : 4,
    rank: undefined,
    spell: enemy.difficulty + ' duel',
    rule: 'Drain their health or finish with more HP.',
  }
  game = encounter({ ...stage, seed: state.seed })
  persist()
  mount()
  if (!state.moves.length) cinematic(stage, false, () => {})
  else if (aiTurn()) respond()
}
function mount() {
  arena.classList.toggle('opening', !duel && stage.max === 1)
  if (duel) {
    $('#enemy .sprite').className = 'sprite ' + stage.art
    $('.monster h2 span').textContent = stage.name
  }
  $('#level').textContent = 'Trial ' + digits(save.level + 1) + ' · ' + stage.name
  arena.classList.toggle('large', stage.max >= 5)
  arena.classList.toggle('final', stage.max === 6)
  arena.style.setProperty('--total', duel ? state.maxHP : game.deck.length)
  arena.style.setProperty('--cols', game.width)
  arena.style.setProperty('--across', stage.max <= 2 ? 3 : stage.max >= 5 ? 7 : 5)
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
    ...(duel ? [] : game.deck).map((k) => {
      const pair = button(
        '',
        () => {
          if (!inPlay()) return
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
  const guide =
    !duel && save.level === 0 && n === given.length && focusPair === null
      ? game.hint(moves).move
      : []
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
    if (move && duel && moves.indexOf(move) % 2) tile.classList.add('rival-tile')
    if (move && given.some(([a, b]) => a === move[0] && b === move[1])) tile.classList.add('given')
    if (selected === i) tile.classList.add('selected')
    if (guide.includes(i)) tile.classList.add('guide')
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
        (move ? ', paired ' + label(game.id(move)) : '') +
        (duel && move ? (moves.indexOf(move) % 2 ? ', rival' : ', yours') : ''),
    )
  })
  if (!duel)
    game.deck.forEach((k, i) => {
      const pair = $('#deck').children[i]
      const kind = used.includes(k) ? 'used' : open.includes(k) ? 'available' : 'locked'
      pair.className = 'pair ' + kind + (focusPair === k ? ' active' : '')
      pair.setAttribute('aria-label', label(k) + ', ' + kind)
      pair.setAttribute('aria-pressed', String(focusPair === k))
    })

  $('#progress').textContent = n + ' / ' + total
  if (duel) {
    if (!attacking) updateHealth()
    $('#level').textContent =
      state.winner !== undefined ? 'Duel over' : aiTurn() ? 'Rival’s turn' : 'Your turn'
    for (const [skill, min] of [
      ['guard', 2],
      ['smite', 6],
    ]) {
      const el = $('#' + skill)
      const name = skill === 'guard' ? 'Guard' : 'Smite'
      const locked = save.cleared < min
      el.disabled =
        attacking || aiTurn() || state.winner !== undefined || state[skill] === 'spent' || locked
      el.setAttribute('aria-pressed', String(state[skill] === 'ready'))
      el.textContent =
        name +
        (locked
          ? ' · Lv ' + (min + 1)
          : state[skill] === 'ready'
            ? ' ✓'
            : state[skill] === 'spent'
              ? ' · used'
              : '')
    }
    board.setAttribute('aria-busy', String(attacking || aiTurn()))
  } else {
    board.removeAttribute('aria-busy')
    $('#best').textContent = 'Best ' + (save.best[save.level] ?? '—')
    $('#points').textContent = score(state, given.length) + ' pts'
    $('#undo').disabled = !past.length
    $('#reset').disabled = n === given.length
  }
  status()
}
function change(moves) {
  past.push(state.moves)
  if (moves.length < state.moves.length) state.revisions++
  state.moves = moves
  clear()
  render()
  if (moves.length < game.deck.length) return persist()
  const level = save.level
  const first = level === save.cleared
  const final = level === stages.length - 1
  const points = score(state, given.length, true)
  const old = save.best[level] || 0
  save.best[level] = Math.max(points, old)
  if (!state.hints) save.medals[level] = true
  delete save.games[level]
  if (first) {
    save.cleared++
    if (!final) save.level++
  }
  persist()
  hit(940, 0.42)
  // Let the final tap finish before revealing buttons underneath the finger.
  busy(true)
  $('#controls').inert = true
  turnTimer = setTimeout(() => {
    busy(false)
    $('#controls').inert = false
    trainingResult(level, first, final, points, old)
  }, 320)
}
function trainingResult(level, first, final, points, old) {
  const reward = first && rewards[save.cleared]
  result(
    final ? 'The Hollow Crown' : first ? 'Rank up' : 'Trial complete',
    '<div class="big-score">' +
      points +
      ' pts</div><p>' +
      (!state.hints
        ? state.revisions
          ? '★ No hints · +250'
          : '★ Flawless · +500'
        : state.hints + (state.hints === 1 ? ' hint used' : ' hints used')) +
      ' · ' +
      (points > old ? 'New best' : 'Best ' + old) +
      '</p>' +
      (first ? '<strong>' + rank() + '</strong>' : '') +
      (reward
        ? '<p class="reward"><strong>' + reward[0] + ' unlocked</strong><br>' + reward[1] + '</p>'
        : ''),
  )
  if (reward && colors.some((c) => c.level === save.cleared))
    $('#contents').append(
      button('Equip ' + reward[0], (e) => {
        save.color = colors.findIndex((c) => c.level === save.cleared)
        persist()
        arena.style.setProperty('--hue', colors[save.color].hue + 'deg')
        e.currentTarget.textContent = 'Equipped ✓'
        e.currentTarget.disabled = true
      }),
    )
  if (!final) $('#contents').append(button('Next trial', () => load(level + 1), 'primary'))
  $('#contents').append(
    button('Enter duel', duelMenu, final ? 'primary' : ''),
    button('Replay trial', () => load(level)),
    button('Main menu', home),
  )
}
function result(title, body) {
  modal(title, body)
  dialog.onclose = () => {
    dialog.onclose = null
    if (!dialog.open && (state.winner !== undefined || state.moves.length === game.deck.length))
      home()
  }
}

function updateHealth() {
  const hp = health(state)
  for (const key of ['player', 'rival']) {
    const panel = $(key === 'player' ? '.player' : '.monster')
    panel.querySelector('i').style.width = (100 * hp[key]) / hp.max + '%'
    panel.querySelector('strong').textContent = hp[key] + ' / ' + hp.max
  }
}
function busy(value) {
  attacking = value
  for (const id of ['levels', 'help', 'armory', 'rules', 'guard', 'smite']) {
    $('#' + id).disabled = value
  }
}
function takeTurn(move) {
  const enemy = aiTurn()
  const [a, b] = move.map((i) => game.grid[i])
  const counter = state.moves.at(-1)?.some((i) => [a, b].includes(game.grid[i]))
  const technique = enemy
    ? stage.art
    : state.smite === 'ready'
      ? 'Smite'
      : save.cleared >= 8 && counter
        ? 'Crosscut'
        : save.cleared >= 5 && a === b
          ? 'Flame arc'
          : a === b
            ? 'Cleave'
            : 'Thrust'
  const points = play(game, state, move, save.cleared)
  clear()
  busy(true)
  render()
  $('#level').textContent = enemy ? 'Incoming strike' : technique
  clash(enemy, points, technique, updateHealth)
  const who = enemy ? stage.name : technique
  status(
    who + ' · ' + label(game.id(move)) + ' · ' + (points === 0 ? 'Blocked!' : points + ' damage'),
  )
  if (state.winner !== undefined) {
    const won = state.winner === 0
    if (won) {
      save.wins++
      save.streak++
    } else {
      save.losses++
      save.streak = 0
    }
    delete save.duel

    turnTimer = setTimeout(() => {
      cinematic(
        stage,
        true,
        () => {
          busy(false)
          result(
            won ? 'Duel won' : 'Defeated',
            '<div class="big-score">' +
              health(state).player +
              ' – ' +
              health(state).rival +
              ' HP' +
              '</div><p>' +
              stage.name +
              ' · ' +
              rivals[state.rival].difficulty +
              '</p><p>' +
              (state.points.some((n) => n >= state.maxHP)
                ? 'Knockout!'
                : state.points[0] === state.points[1]
                  ? 'Health tied. The last strike decided it.'
                  : 'No pairs left to play.') +
              '</p><strong>' +
              save.wins +
              (save.wins === 1 ? ' win · ' : ' wins · ') +
              save.losses +
              (save.losses === 1 ? ' loss · Streak ' : ' losses · Streak ') +
              save.streak +
              '</strong>',
          )
          $('#contents').append(
            ...(won && state.rival < rivals.length - 1
              ? [button('Next arena', () => fight(state.rival + 1), 'primary')]
              : []),
            button('Rematch', () => fight(state.rival), won && state.rival < 2 ? '' : 'primary'),
            button('Change rival', duelMenu),
            button('Main menu', home),
          )
        },
        !won,
      )
    }, 930)
  } else {
    turnTimer = setTimeout(() => {
      busy(false)
      render()
      if (!enemy) respond()
    }, 800)
  }
  persist()
}
function respond() {
  // Pause at either step when a menu is open so a turn is never missed.
  const later = (action, ms) => {
    turnTimer = setTimeout(() => {
      if (dialog.open || document.hidden) return later(action, 250)
      action()
    }, ms)
  }
  later(() => {
    const move = chooseMove(game, state)
    for (const i of move) cellAt(i).classList.add('target')
    status(stage.name + ' targets ' + label(game.id(move)) + '…')
    later(() => takeTurn(move), 650)
  }, 390)
}

function select(i) {
  if (!inPlay()) return
  const move = pairAt(i)
  focusPair = null
  clue = null
  if (move) {
    if (duel || given.some(([a, b]) => a === move[0] && b === move[1])) {
      clear()
      render()
      status(duel ? 'Claimed pairs stay on the board.' : 'The two starting pairs are sealed.')
      return
    }
    hit(310)
    change(state.moves.filter((m) => m !== move))
    return
  }
  if (selected === null || selected === i || !adjacent(selected, i, game.width)) {
    selected = selected === i ? null : i
    hit(680, 0.08)
    render()
    if (duel && selected !== null) {
      const choices = legalMoves(game, state.moves).filter((m) => m.includes(i))
      for (const m of choices) {
        const other = m.find((j) => j !== i)
        const value =
          strike(game.grid, m, state.moves.at(-1), save.cleared) + (state.smite === 'ready' ? 2 : 0)
        cellAt(other).classList.add('candidate')
        cellAt(other).dataset.damage = '+' + value
      }
      status(
        choices.length
          ? 'Choose a highlighted tile to strike.'
          : 'No open pair here. Try another tile.',
      )
    }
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
  if (duel) return takeTurn(next)
  hit(425 + state.moves.length * 12)
  change([...state.moves, next])
}
board.onpointerdown = (e) => {
  const tile = e.target.closest('.tile')
  if (!inPlay() || !tile || !e.isPrimary || e.button !== 0) return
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
  if (past.at(-1).length < state.moves.length) state.revisions++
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
        change([...given])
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

for (const skill of ['guard', 'smite']) {
  $('#' + skill).onclick = () => {
    if (!inPlay()) return
    state[skill] = state[skill] === 'ready' ? null : 'ready'
    clear()
    hit(620, 0.17)
    persist()
    render()
    if (state[skill])
      status(
        skill === 'guard'
          ? 'Guard will block up to 2 damage.'
          : 'Smite adds 2 to your next strike.',
      )
  }
}
function levels() {
  modal('Training', '<strong>' + rank() + '</strong>')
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
      (row.disabled
        ? 'Locked'
        : save.games[i]
          ? 'Resume'
          : save.best[i] !== undefined
            ? save.best[i] + ' pts'
            : i < save.cleared
              ? 'Replay'
              : 'Play') +
      '</small>'
    $('#contents').append(row)
  })
  $('#contents').append(button('Armory', armory), button('Main menu', home))
}

function armory() {
  modal(
    'Armory',
    '<div class="preview"><div class="sprite knight"></div></div><div id="dyes"></div><strong id="outfit"></strong>',
  )
  colors.forEach((color, i) => {
    const locked = save.cleared < color.level
    const choice = button(
      '',
      () => {
        save.color = i
        persist()
        showColor()
        hit(680, 0.12)
      },
      'dye',
    )
    choice.style.setProperty('--ink', color.ink)
    choice.disabled = locked
    choice.title = color.name + (locked ? ' · Clear trial ' + color.level : '')
    choice.setAttribute('aria-label', choice.title)
    if (locked) choice.textContent = digits(color.level)
    $('#dyes').append(choice)
  })
  function showColor() {
    const c = colors[save.color]
    arena.style.setProperty('--hue', c.hue + 'deg')
    $('#outfit').textContent = c.name + ' · ' + rank()
    Array.from($('#dyes').children).forEach((el, i) =>
      el.setAttribute('aria-pressed', String(save.color === i)),
    )
  }
  showColor()
  $('#contents').insertAdjacentHTML(
    'beforeend',
    '<small>Numbers on locked colors show which trial to clear.</small>',
  )
  $('#contents').append(button('All rewards', abilities), button('Done', close, 'primary'))
}
$('#armory').onclick = armory
function abilities() {
  modal('Trial rewards', '<strong>' + rank() + '</strong>')
  for (const [level, [name, description]] of Object.entries(rewards)) {
    $('#contents').insertAdjacentHTML(
      'beforeend',
      '<p><strong>' +
        (save.cleared >= level ? '✓ ' : 'Trial ' + digits(level) + ' · ') +
        name +
        '</strong><br>' +
        description +
        '</p>',
    )
  }
  $('#contents').append(button('Armory', armory))
}
function duelMenu() {
  if (save.duel) return fight(save.duel.rival)
  modal(
    'Choose a rival',
    '<p>Take turns claiming dominoes. Each hit deals 1 damage. Add 1 for a double and 1 for matching a number from the last move.</p><p>Win by knockout or lead on health when the board locks. The last strike breaks a tie.</p>',
  )
  rivals.forEach(({ stage, difficulty, place, hp }, i) => {
    const row = button('', () => fight(i), 'rival')
    row.innerHTML =
      '<span>' +
      stage.name +
      ' · ' +
      difficulty +
      '</span><small>' +
      place +
      ' · ' +
      hp +
      ' HP</small>'
    $('#contents').append(row)
  })
}
$('#training').onclick = () => (save.cleared === stages.length ? levels() : load(save.level))
$('#duel').onclick = duelMenu
$('#levels').onclick = () => {
  if (arena.dataset.mode === 'home') return levels()
  modal('Menu', '<strong>' + rank() + '</strong>')
  $('#contents').append(
    button('Resume', close, 'primary'),
    button('Training levels', levels),
    button('Armory', armory),
  )
  if (duel) {
    $('#contents').append(
      button('Concede duel', () => {
        modal('Concede duel?', '<p>This counts as a loss and ends your streak.</p>')
        $('#contents').append(
          button('Keep fighting', close, 'primary'),
          button('Concede', () => {
            save.losses++
            save.streak = 0
            delete save.duel
            persist()
            home()
          }),
        )
      }),
    )
  } else $('#contents').append(button('Enter duel', duelMenu))
  $('#contents').append(button('Main menu', home))
}
$('#help').onclick = () => {
  const training =
    '<p><strong>Training</strong> · Cover every tile with unique dominoes. Tap to remove a pair. Check the domino rack for unused pairs. Dimmed pairs unlock as you meet each trial’s rule.</p><p>Earn 100 points per new pair. Finish without hints for 250 extra, or 500 if you never take a pair back. Hints cost 75 each.</p>'
  const versus =
    '<p><strong>Duel</strong> · Take turns with the AI. Your pairs are blue, theirs are red. Each pair deals 1 damage. Add 1 for doubles and 1 for sharing a number with the last pair.</p><p>Moves are permanent. Reduce your rival to zero HP or lead on health when the board locks. Last strike breaks a tie.</p><p>Arm Guard to block 2 or Smite to deal 2 extra. Flame arc boosts doubles and Crosscut boosts counters automatically. Check the Armory for unlocks.</p>'
  const menu = arena.dataset.mode === 'home'
  modal(
    'How to play',
    '<p>Tap two neighboring tiles or drag between them. Join across or down. Use each pair once. A 1–2 counts as a 2–1.</p>' +
      (menu
        ? training + versus
        : duel
          ? versus
          : training + '<p><strong>' + stage.name + '</strong> · ' + stage.rule + '</p>') +
      '<small>Arrow keys to move · Enter to select' +
      (!duel ? ' · Z to undo · H for a hint' : '') +
      '</small>',
  )
  $('#contents').append(button('Got it', close, 'primary'))
}
$('#rules').onclick = $('#help').onclick
document.addEventListener('keydown', (e) => {
  if (!inPlay() || e.altKey || e.metaKey || e.ctrlKey) return
  if (e.key === 'Escape') {
    clear()
    render()
  }
  if (duel) return
  if (e.key.toLowerCase() === 'z') $('#undo').click()
  if (e.key.toLowerCase() === 'h') $('#hint').click()
})
setSound(save.sound)
home()
