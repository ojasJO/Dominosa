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
  if (!sound || !window.AudioContext) return
  context ??= new AudioContext()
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
export function damage() {
  if (reduce.matches) return
  burst(bounds(foe), '#ff8c58', 24, 160)
  foe.animate(
    [{ translate: '0' }, { translate: '9px', filter: 'brightness(2)' }, { translate: '0' }],
    { duration: 220 },
  )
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
export function cinematic(stage, victory, done) {
  const phase = victory ? 'victory' : 'intro'
  arena.dataset.phase = phase
  arena.style.setProperty('--spell', stage.color)
  scene.hidden = false
  scene.querySelector('#scene-label').textContent = victory ? 'Ward broken' : stage.spell
  scene.querySelector('h2').textContent = victory ? 'Vanquished' : stage.name
  scene.querySelector('p').textContent = victory ? '' : stage.rule
  scene.querySelector('#taunt').textContent = victory ? '' : '“' + stage.line + '”'
  scene.querySelector('article').hidden = victory
  const start = performance.now()
  const duration = reduce.matches ? 850 : victory ? 2280 : 2750
  const anims = []
  let struck = false
  if (!reduce.matches) {
    if (victory) {
      const distance = bounds(foe).x - bounds(hero).x
      anims.push(
        hero.animate(
          [
            { translate: '0', offset: 0 },
            { translate: '-3vw', rotate: '-6deg', offset: 0.25 },
            { translate: distance * 0.8 + 'px', rotate: '13deg', offset: 0.53 },
            { translate: distance * 0.84 + 'px', rotate: '0deg', offset: 0.78 },
            { translate: distance * 0.67 + 'px', offset: 1 },
          ],
          { duration: 1100, fill: 'forwards' },
        ),
      )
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
      const target = bounds(foe)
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
          hit(1200, 0.17)
          anims.push(
            foe.animate(
              [
                { filter: 'brightness(4)' },
                { translate: '4vw', opacity: 1, offset: 0.25 },
                { translate: '5vw 2vh', opacity: 0, clipPath: 'inset(95% 0 0 0)' },
              ],
              { duration: 700, fill: 'forwards' },
            ),
          )
        }
        if (p < 1) {
          ctx.save()
          ctx.shadowBlur = 24
          ctx.shadowColor = '#65ddff'
          ctx.globalAlpha = 1 - p
          const angle = -1.45 + p * 2.7
          arc(
            { ...target, x: target.x - target.r * 0.85 },
            target.r * 1.34,
            '#a1faff',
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
