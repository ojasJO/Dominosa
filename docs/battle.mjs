const arena = document.querySelector('#arena')
const hero = document.querySelector('#hero')
const foe = document.querySelector('#enemy')
const canvas = document.querySelector('#effects')
const ctx = canvas.getContext('2d')
const scene = document.querySelector('#scene')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const score = document.querySelector('#score')
score.volume = 0.27
let sound = false
let context
let motes = []
let sequence
let last = 0

export function setSound(value) {
  sound = value
  document.querySelector('#sound use').setAttribute('href', value ? '#volume' : '#silent')
  document
    .querySelector('#sound')
    .setAttribute('aria-label', value ? 'Mute sound' : 'Turn on sound')
  if (sound && !document.hidden) score.play().catch(() => {})
  else score.pause()
}
document.addEventListener('visibilitychange', () => setSound(sound))
document.addEventListener('pointerdown', () => {
  if (sound && score.paused) setSound(true)
})

// Short percussive hits, with downward pitch envelopes for weight.
export function hit(pitch = 500, length = 0.12, type = 'sine') {
  if (!sound || document.hidden || !window.AudioContext) return
  context ??= new AudioContext()
  if (context.state === 'suspended') context.resume().catch(() => {})
  const t = context.currentTime
  const osc = context.createOscillator()
  const gain = context.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(pitch, t)
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.28, t + length)
  gain.gain.setValueAtTime(0.001, t)
  gain.gain.exponentialRampToValueAtTime(0.16, t + 0.007)
  gain.gain.exponentialRampToValueAtTime(0.001, t + length)
  osc.connect(gain).connect(context.destination)
  osc.start()
  osc.stop(t + length)
}
// A short rush of air leads into the impact. Inharmonic partials ring
// longer on a successful block, so it sounds different from a sword hit.
function steel(blocked) {
  if (!sound || document.hidden || !context) return
  const t = context.currentTime
  const noise = context.createBuffer(1, Math.round(context.sampleRate * 0.18), context.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++)
    samples[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / samples.length)
  const blade = context.createBufferSource()
  blade.buffer = noise
  const band = context.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.setValueAtTime(550, t)
  band.frequency.exponentialRampToValueAtTime(3900, t + 0.15)
  const air = context.createGain()
  air.gain.value = 0.15
  blade.connect(band).connect(air).connect(context.destination)
  blade.start(t)
  for (const frequency of [1170, 1915, 3077]) {
    const ring = context.createOscillator()
    ring.frequency.value = frequency * (blocked ? 1.13 : 1)
    const amp = context.createGain()
    const end = t + (blocked ? 0.63 : 0.32)
    amp.gain.setValueAtTime(0.001, t + 0.1)
    amp.gain.exponentialRampToValueAtTime(0.032, t + 0.104)
    amp.gain.exponentialRampToValueAtTime(0.0001, end)
    ring.connect(amp).connect(context.destination)
    ring.start(t + 0.1)
    ring.stop(end)
  }
}
function bounds(actor) {
  const { left, top, width, height } = actor.getBoundingClientRect()
  const frame = arena.getBoundingClientRect()
  return { x: left - frame.left + width / 2, y: top - frame.top + height / 2, r: height / 2 }
}
function burst({ x, y }, color, count, force) {
  if (reduce.matches) return
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2,
      v = Math.random() * force
    motes.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - force * 0.35,
      life: 1,
      size: 1 + Math.random() * 4,
      color: i % 3 ? color : '#fff7cf',
    })
  }
}

let swing
// The dash stops at sword range, independent of the width of the arena.
// Change pose at wind-up, extension, contact and recovery.
function lunge(attacker, target, technique, duration = 780) {
  const sign = attacker === hero ? 1 : -1
  const origin = bounds(attacker),
    end = bounds(target)
  const reach = origin.r * 1.08 + end.r * 0.14
  const x = end.x - origin.x - sign * reach
  const leap = technique === 'Smite'
  const high = leap || technique === 'Cleave' || technique === 'Flame arc'
  const dash = attacker.animate(
    [
      { translate: '0', offset: 0 },
      { translate: -sign * origin.r * 0.16 + 'px', offset: 0.13 },
      {
        translate: x * 0.55 + 'px ' + -origin.r * (leap ? 1.15 : high ? 0.38 : 0.1) + 'px',
        offset: 0.31,
      },
      { translate: x + 'px', offset: 0.44 },
      { translate: x + 'px', offset: 0.63 },
      { translate: x * 0.57 + 'px ' + -origin.r * 0.18 + 'px', offset: 0.81 },
      { translate: '0', offset: 1 },
    ],
    { duration },
  )
  attacker.style.zIndex = 1
  function pose(name) {
    if (attacker === hero) hero.dataset.pose = name
  }
  pose('ready')
  const timers = [
    setTimeout(() => pose(high ? 'raise' : 'ready'), duration * 0.135),
    setTimeout(() => pose('reach'), duration * 0.37),
    setTimeout(() => pose(technique === 'Thrust' ? 'reach' : 'slash'), duration * 0.51),
    setTimeout(() => pose('ready'), duration * 0.7),
  ]
  const restore = () => {
    timers.forEach(clearTimeout)
    attacker.style.zIndex = ''
    delete hero.dataset.pose
  }
  dash.onfinish = dash.oncancel = restore
  return {
    cancel() {
      restore()
      dash.cancel()
    },
  }
}

export function clash(enemy, points, technique, onImpact) {
  const attacker = enemy ? foe : hero,
    target = enemy ? hero : foe
  if (reduce.matches) {
    hit(320)
    onImpact()
    return
  }
  lunge(attacker, target, technique)
  const ink = enemy
    ? '#ff886a'
    : technique === 'Flame arc'
      ? '#ff841c'
      : technique === 'Smite'
        ? '#ffd251'
        : '#60eeff'
  const start = performance.now()
  const spot = bounds(target)
  swing = { start, spot, enemy, ink, technique, blocked: points === 0 }
  setTimeout(() => {
    onImpact()
    hit(enemy ? 175 : 375, 0.28, 'triangle')
    steel(!points)
    const kick = (enemy ? -1 : 1) * spot.r * (points ? 0.21 : 0.05)
    target.animate(
      [
        { translate: '0' },
        { translate: kick + 'px', filter: 'brightness(2.5)' },
        { translate: '0' },
      ],
      { duration: 330 },
    )
    burst(spot, points ? ink : '#6fe8f0', 32 + points * 14, spot.r * 2.8)
    const text = document.createElement('span')
    text.className = 'impact'
    text.textContent = points ? '−' + points : 'Blocked'
    target.append(text)
    text.animate(
      [
        { opacity: 0, translate: '0 18px' },
        { opacity: 1, offset: 0.17 },
        { opacity: 1, offset: 0.68 },
        { opacity: 0, translate: '0 -15px' },
      ],
      { duration: 550 },
    ).onfinish = () => text.remove()
  }, 330)
}

function trace(t) {
  if (!swing) return
  const { start, spot, enemy, ink, technique, blocked } = swing
  const u = (t - start - 265) / 370
  if (u > 1) {
    swing = null
    return
  }
  if (u < 0) return
  const r = spot.r
  ctx.save()
  ctx.translate(spot.x, spot.y)
  ctx.scale(enemy ? -1 : 1, 1)
  ctx.shadowBlur = r * 0.15
  ctx.shadowColor = ink
  ctx.globalAlpha = Math.min(1, (1 - u) * 2.3)
  if (blocked) {
    arc({ x: 0, y: 0 }, r * 1.03, '#8fffee', 1.9, 4.45, 6)
  } else if (technique === 'Thrust') {
    const x = r * (Math.min(1, u * 3) * 1.8 - 1)
    ctx.fillStyle = '#cdffff'
    ctx.beginPath()
    ctx.moveTo(-r * 0.98, -r * 0.03)
    ctx.lineTo(x, 0)
    ctx.lineTo(-r * 0.98, r * 0.03)
    ctx.fill()
  } else {
    const slash = (p) => {
      const end = -1.34 + 2.7 * Math.min(1, p * 1.9)
      const center = { x: -r * 1.07, y: 0 }
      arc(center, r * 1.25, ink, -1.35, end, r * 0.2 * (1 - u))
      arc(center, r * 1.25, 'white', -1.35, end, r * 0.073 * (1 - u))
    }
    slash(u)
    if ((technique === 'Crosscut' || technique === 'king') && u > 0.24) {
      ctx.scale(1, -1)
      slash(u - 0.24)
    }
    if (technique === 'Smite' || technique === 'Flame arc')
      arc({ x: 0, y: 0 }, r * 1.2 * u, ink, 0, Math.PI * 2, r * 0.085)
  }
  ctx.restore()
}

function paint(t) {
  const dt = Math.min(0.05, (t - last) / 1000)
  last = t
  const w = arena.clientWidth,
    h = arena.clientHeight
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  ctx.clearRect(0, 0, w, h)
  if (arena.dataset.mode === 'training') {
    if (!reduce.matches) {
      for (let i = 0; i < 16; i++) {
        const x = (i * 0.618 * w + t * 0.027 + 30 * Math.sin(t * 0.001 + i)) % w
        const y = (i * 0.37 * h + t * (0.032 + 0.004 * (i % 4))) % h
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(i + t * 0.0014)
        ctx.fillStyle = i % 3 ? '#c13725' : '#ff9441'
        ctx.fillRect(-5, -1, 10, 3)
        ctx.fillRect(-3, -3, 6, 6)
        ctx.restore()
      }
    }
    requestAnimationFrame(paint)
    return
  }
  if (!reduce.matches && Math.random() < dt * 13) {
    motes.push({
      x: Math.random() * w,
      y: bounds(hero).y + Math.random() * h * 0.3,
      vx: Math.random() * 34 - 17,
      vy: -22 - Math.random() * 55,
      life: 1,
      color: '#ffae53',
      size: 2,
      ember: true,
    })
  }
  if (sequence && !reduce.matches) sequence.frame(t)
  trace(t)
  for (const p of motes) {
    p.x += p.vx * dt
    p.y += p.vy * dt
    if (!p.ember) p.vy += 380 * dt
    p.life -= dt * (p.ember ? 0.46 : 1.35)
    ctx.globalAlpha = Math.max(p.life, 0)
    ctx.fillStyle = p.color
    ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size)
  }
  ctx.globalAlpha = 1
  motes = motes.filter((p) => p.life > 0)
  requestAnimationFrame(paint)
}
requestAnimationFrame(paint)

function arc(target, radius, color, start, end, weight) {
  ctx.strokeStyle = color
  ctx.lineWidth = weight
  ctx.beginPath()
  ctx.arc(target.x, target.y, radius, start, end)
  ctx.stroke()
}

function spell(stage, target, ms, power) {
  ctx.save()
  ctx.translate(target.x, target.y)
  ctx.scale(target.r / 100, target.r / 100)
  ctx.shadowColor = ctx.strokeStyle = stage.color
  ctx.shadowBlur = 10
  ctx.globalAlpha = power
  ctx.lineWidth = 3
  const reach = power * 155
  for (let i = 0; i < 12; i++) {
    ctx.save()
    ctx.rotate((i * Math.PI) / 6 + ms / 1100)
    ctx.beginPath()
    switch (stage.art) {
      case 'wraith':
        for (let j = 0; j < 3; j++) {
          ctx.beginPath()
          ctx.ellipse(reach, (j - 1) * 27, j === 1 ? 5 : 9, 18, 0, 0, 2 * Math.PI)
          ctx.stroke()
        }
        break
      case 'wolf':
        ctx.moveTo(reach, 0)
        ctx.quadraticCurveTo(reach, -55, reach - 38, -80)
        ctx.quadraticCurveTo(reach - 9, -51, reach, 0)
        ctx.fillStyle = stage.color
        ctx.fill()
        break
      case 'stag':
        ctx.moveTo(94, 0)
        ctx.lineTo(reach + 12, 16)
        ctx.lineTo(reach + 22, -4)
        ctx.moveTo(reach, 13)
        ctx.lineTo(reach + 20, 32)
        break
      case 'oracle':
        ctx.arc(reach, 0, 9, 0, Math.PI * 2)
        ctx.fillStyle = '#fff6bf'
        ctx.fill()
        ctx.moveTo(reach, -9)
        ctx.lineTo(reach + 9, -60)
        ctx.lineTo(reach + 9, 1)
        break
      case 'seraph':
        ctx.moveTo(104, 0)
        ctx.lineTo(reach + 48, 0)
        ctx.moveTo(reach, -9)
        ctx.lineTo(reach, 9)
        break
      case 'king':
        ctx.moveTo(85, 0)
        for (let j = 1; j <= 6; j++) ctx.lineTo(85 + (reach * j) / 10, Math.random() * 22 - 11)
        break
      default:
        ctx.arc(0, 0, reach, -0.2, 0.2)
    }
    ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
}

// A charged ward closes around the enemy. On victory, the knight dashes
// across the bridge and cuts an arc through the ward on the impact frame.
export function cinematic(stage, victory, done, defeat = false) {
  const attacker = defeat ? foe : hero
  const defender = defeat ? hero : foe
  const phase = victory ? 'victory' : 'intro'
  arena.dataset.phase = phase
  arena.style.setProperty('--spell', stage.color)
  scene.hidden = false
  scene.querySelector('#scene-label').textContent = victory ? 'Final strike' : stage.spell
  scene.querySelector('h2').textContent = victory ? (defeat ? 'Fallen' : 'Vanquished') : stage.name
  scene.querySelector('p').textContent = victory ? '' : stage.rule
  scene.querySelector('#taunt').textContent = victory ? '' : '“' + stage.line + '”'
  scene.querySelector('article').hidden = victory
  const start = performance.now()
  const duration = reduce.matches ? 850 : victory ? 2280 : 2750
  const anims = []
  let struck = false
  if (!reduce.matches) {
    if (victory) {
      anims.push(lunge(attacker, defender, 'Smite', 1220))
      hit(300, 0.5)
    } else {
      anims.push(
        foe.animate(
          [
            { translate: '0', filter: 'brightness(.2)' },
            { translate: '0 -3vh', filter: 'brightness(1.7)' },
            { translate: '0', filter: 'brightness(1)' },
          ],
          { duration: 1800 },
        ),
      )
      hit(130, 0.9, 'triangle')
    }
  } else scene.querySelector('article').hidden = false

  function finish() {
    clearTimeout(timer)
    sequence = null
    scene.hidden = true
    for (const a of anims) a.cancel()
    arena.dataset.phase = 'play'
    motes = []
    done()
  }
  const timer = setTimeout(finish, duration)
  sequence = {
    finish,
    frame(t) {
      const ms = Math.max(0, t - start)
      const target = bounds(defender)
      if (!victory) {
        const power = Math.min(1, ms / 700, Math.max(0, (2450 - ms) / 700))
        spell(stage, target, ms, power)
        if (ms >= 810 && !struck) {
          struck = true
          burst(target, stage.color, 80, 240)
          hit(180, 0.45)
        }
      } else if (ms >= 540) {
        const p = Math.min(1, (ms - 540) / 400)
        if (!struck) {
          struck = true
          burst(target, stage.color, 180, 420)
          hit(170, 0.7, 'triangle')
          steel(false)
          hit(1200, 0.17)
          anims.push(
            defender.animate(
              [
                { filter: 'brightness(4)' },
                { translate: defeat ? '-4vw' : '4vw', opacity: 1, offset: 0.25 },
                {
                  translate: defeat ? '-5vw 2vh' : '5vw 2vh',
                  opacity: 0,
                  clipPath: 'inset(95% 0 0 0)',
                },
              ],
              { duration: 700, fill: 'forwards' },
            ),
          )
        }
        if (p < 1) {
          ctx.save()
          if (defeat) {
            ctx.translate(target.x * 2, 0)
            ctx.scale(-1, 1)
          }
          ctx.shadowBlur = 24
          ctx.shadowColor = '#65ddff'
          ctx.globalAlpha = 1 - p
          const angle = -1.45 + p * 2.7
          arc(
            { ...target, x: target.x - target.r * 0.85 },
            target.r * 1.34,
            defeat ? '#ff9581' : '#a1faff',
            -1.8,
            angle,
            23 * (1 - p),
          )
          arc(
            { ...target, x: target.x - target.r * 0.85 },
            target.r * 1.34,
            'white',
            -1.8,
            angle,
            12 * (1 - p),
          )
          ctx.restore()
        }
        if (ms > 1100) scene.querySelector('article').hidden = false
      }
    },
  }
}
document.querySelector('#skip').onclick = () => sequence?.finish()
document.addEventListener('keydown', (e) => {
  if (sequence && ['Escape', 'Enter', ' '].includes(e.key)) {
    e.preventDefault()
    sequence.finish()
  }
})
