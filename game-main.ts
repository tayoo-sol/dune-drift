// Dune Drift — endless sandboard carver. A cute fennec fox (huge ears,
// fluttering scarf, blinking eyes, reactive face) carves down a giant
// golden-hour dune: drag carves continuously, tap jumps, tap mid-air
// spins a trick, sand ramps launch sky-high. Rocks, saguaro cacti,
// rolling tumbleweeds, chasm cracks to leap, hoodoo spires and dust
// devils unlock in stages; sun coins, magnet/shield/heart powerups,
// near-miss bonuses, combo to x8. Phases every 400m: Golden Dunes ->
// Rose Canyon -> Starry Oasis Night, with smoothly lerped sky/fog/light.
// Visibly volumetric + HD (threejs lighting/materials/textures/shaders/
// performance skills): angled chase camera with roll + FOV kick,
// procedural rippled-sand texture, gradient sky shader dome, rounded
// layered dune/cliff/palm models (no flat triangles), physical materials
// (clearcoat board, metallic emissive sun coins), 2048 soft shadows,
// fill light, atmospheric fog, sand-spray particles + carve trail.
// On-screen text near zero (icons+numbers only).
// NEVER browser storage: best score via platform saves only.
import { createGame, followRig, shakeRig } from '@remix-gg/three'
import * as THREE from '@remix-gg/three/three'

// ---- Pure ramp / scoring logic (mirrored by smoke-test.mjs) ----
export const FIELD_HALF_X = 4.8
export const CACTUS_UNLOCK_M = 30
export const TUMBLEWEED_UNLOCK_M = 60
export const CRACK_UNLOCK_M = 140
export const HOODOO_UNLOCK_M = 240
export const DUSTDEVIL_UNLOCK_M = 360
export const COIN_POINTS = 25
export const TRICK_POINTS = 80
export const NEAR_MISS_POINTS = 30
export const JUMP_VY = 9.5
export const RAMP_VY = 14.5
export const GRAVITY = 24
export const TRICK_SPIN_S = 0.45
export const MAGNET_S = 8
export const INVULN_S = 1.4
export function speedAt(dist: number): number { return 11 + Math.min(17, Math.max(0, dist) * 0.022) }
export function spawnIntervalAt(dist: number): number { return Math.max(0.52, 1.25 - Math.max(0, dist) * 0.001) }
export function canSpawn(type: string, dist: number): boolean {
  if (type === 'cactus') return dist >= CACTUS_UNLOCK_M
  if (type === 'tumbleweed') return dist >= TUMBLEWEED_UNLOCK_M
  if (type === 'crack') return dist >= CRACK_UNLOCK_M
  if (type === 'hoodoo') return dist >= HOODOO_UNLOCK_M
  if (type === 'dustdevil') return dist >= DUSTDEVIL_UNLOCK_M
  return true
}
export function comboAt(streak: number): number { return Math.max(1, Math.min(8, streak)) }
export function coinPoints(streakAfter: number): number { return COIN_POINTS * comboAt(streakAfter) }
export function trickPoints(streakAfter: number): number { return TRICK_POINTS * comboAt(streakAfter) }
export function nearMissPoints(streakAfter: number): number { return NEAR_MISS_POINTS * comboAt(streakAfter) }
export function phaseZoneAt(dist: number): number { return Math.floor(Math.max(0, dist) / 400) % 3 }
export const ZONE_ICONS = ['☀️', '🌹', '🌙']
/** Continuous carve steering: exponential approach, capped speed,
 *  field-clamped. Retargeting mid-move is instant (buffered direction)
 *  — rapid left-right reversals never wait for an animation. */
export function steerStep(v: number, target: number, dt: number, lo: number, hi: number): number {
  const goal = Math.max(lo, Math.min(hi, target))
  const k = 1 - Math.exp(-dt * 20)
  let next = v + (goal - v) * k
  const maxMove = 22 * dt
  if (next - v > maxMove) next = v + maxMove
  if (v - next > maxMove) next = v - maxMove
  return Math.max(lo, Math.min(hi, next))
}
/** Vertical physics: jump/ramp launch, gravity, landing exactly once. */
export function airStep(y: number, vy: number, dt: number): { y: number; vy: number; landed: boolean } {
  if (y <= 0 && vy <= 0) return { y: 0, vy: 0, landed: false }
  const nvy = vy - GRAVITY * dt
  const ny = y + nvy * dt
  if (ny <= 0) return { y: 0, vy: 0, landed: true }
  return { y: ny, vy: nvy, landed: false }
}
/** Hazard hit test: lateral offset dx + board height y. Tall hazards
 *  need a ramp launch (or a carve around); cracks must be jumped. */
export function obstacleHits(type: string, dx: number, y: number): boolean {
  const adx = Math.abs(dx)
  if (type === 'rock') return adx < 0.85 && y < 0.9
  if (type === 'cactus') return adx < 0.8 && y < 1.7
  if (type === 'tumbleweed') return adx < 0.85 && y < 1.1
  if (type === 'crack') return y < 0.55
  if (type === 'hoodoo') return adx < 0.95 && y < 3.2
  if (type === 'dustdevil') return adx < 1.05 && y < 2.6
  return false
}
/** Near miss: passed close beside a hazard (or skimmed a crack low). */
export function isNearMiss(type: string, dx: number, y: number): boolean {
  const adx = Math.abs(dx)
  if (type === 'rock') return adx >= 0.85 && adx < 1.7 && y < 0.9
  if (type === 'cactus') return adx >= 0.8 && adx < 1.65 && y < 1.7
  if (type === 'tumbleweed') return adx >= 0.85 && adx < 1.75 && y < 1.1
  if (type === 'crack') return y >= 0.55 && y < 1.05
  if (type === 'hoodoo') return adx >= 0.95 && adx < 1.85 && y < 3.2
  if (type === 'dustdevil') return adx >= 1.05 && adx < 2.0 && y < 2.6
  return false
}
/** Pure damage step: invulnerability blocks, shield absorbs one hit,
 *  else -1 heart. Caller resets combo + grants invulnerability. */
export function applyDamage(lives: number, invulnS: number, shield: boolean):
  { lives: number; hurt: boolean; dead: boolean; shieldUsed: boolean } {
  if (invulnS > 0 || lives <= 0) return { lives, hurt: false, dead: lives <= 0, shieldUsed: false }
  if (shield) return { lives, hurt: false, dead: false, shieldUsed: true }
  const next = lives - 1
  return { lives: next, hurt: true, dead: next <= 0, shieldUsed: false }
}
/** Trick spin step: completes only if the spin finishes before landing;
 *  landing mid-spin cancels it (no points, no count). */
export function trickStep(spinT: number, airborne: boolean, dt: number):
  { spinT: number; completed: boolean; cancelled: boolean } {
  if (spinT <= 0) return { spinT: 0, completed: false, cancelled: false }
  if (!airborne) return { spinT: 0, completed: false, cancelled: true }
  const next = spinT - dt
  if (next <= 0) return { spinT: 0, completed: true, cancelled: false }
  return { spinT: next, completed: false, cancelled: false }
}

type RemixGameLike = Awaited<ReturnType<typeof createGame>>
let G: RemixGameLike | null = null
type Phase = 'menu' | 'play' | 'over'
type ObType = 'rock' | 'cactus' | 'tumbleweed' | 'crack' | 'hoodoo' | 'dustdevil'
  | 'ramp' | 'coin' | 'magnet' | 'shield' | 'heart'
interface Ob {
  type: ObType; group: THREE.Group; x: number; y: number; z: number; prevZ: number
  alive: boolean; resolved: boolean; phase: number; driftDir: number
  spin: THREE.Object3D | null
}
let phase: Phase = 'menu'
let score = 0, best = 0, lives = 3, coinsCollected = 0, tricksLanded = 0
let streak = 0, bestStreak = 0
let distance = 0, zone = 0, renderTime = 0, gameOverSent = false
let playerX = 0, targetX = 0, lean = 0, boardY = 0, vy = 0
let spinT = 0, spinDir = 1, tricksThisAir = 0
let squashT = 0, invulnT = 0, cheerT = 0, dizzyT = 0, surpriseT = 0
let spawnT = 0.9, sprayT = 0, trailT = 0, redFlashT = 0, carveSfxT = 0
let magnetT = 0, shieldOn = false, pendingTapT = -1, shootingStarT = 4
let lastHudDist = -1
const keyDirs = new Set<string>()
const obs: Ob[] = []
const attemptedUnlocks = new Set<string>()
type AchKey = 'first-coin' | 'coin-collector' | 'trick-star' | 'dune-legend'
const ACH_NAME: Record<AchKey, string> = {
  'first-coin': 'First Coin', 'coin-collector': 'Coin Collector',
  'trick-star': 'Trick Star', 'dune-legend': 'Dune Legend',
}
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

// ---- Audio: synth desert groove (tempo rises with speed) + SFX <1s ----
let audioCtx: AudioContext | null = null
let masterGain: GainNode | null = null, musicGain: GainNode | null = null, sfxGain: GainNode | null = null
let noiseBuf: AudioBuffer | null = null, muted = false, nextNoteAt = 0, stepIndex = 0
let windGain: GainNode | null = null
function ensureAudio(): void {
  if (audioCtx) { if (audioCtx.state === 'suspended') void audioCtx.resume(); return }
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  if (!AC) return
  audioCtx = new AC()
  masterGain = audioCtx.createGain(); masterGain.gain.value = muted ? 0 : 1; masterGain.connect(audioCtx.destination)
  musicGain = audioCtx.createGain(); musicGain.gain.value = 0.1; musicGain.connect(masterGain)
  sfxGain = audioCtx.createGain(); sfxGain.gain.value = 0.5; sfxGain.connect(masterGain)
  noiseBuf = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate)
  const d = noiseBuf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  // Looping desert wind, gain follows speed (set in scheduleMusic).
  const wind = audioCtx.createBufferSource(); wind.buffer = noiseBuf; wind.loop = true
  const wf = audioCtx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 700; wf.Q.value = 0.6
  windGain = audioCtx.createGain(); windGain.gain.value = 0
  wind.connect(wf); wf.connect(windGain); windGain.connect(masterGain); wind.start()
  nextNoteAt = audioCtx.currentTime + 0.1
}
function syncMuteFromBus(b: boolean): void {
  muted = b
  if (masterGain && audioCtx) masterGain.gain.setTargetAtTime(muted ? 0 : 1, audioCtx.currentTime, 0.03)
}
function tone(freq: number, dur: number, type: OscillatorType, vol: number, when = 0, slideTo?: number, dest?: GainNode | null): void {
  if (!audioCtx || !sfxGain) return
  const t0 = audioCtx.currentTime + when
  const osc = audioCtx.createOscillator(); const g = audioCtx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur)
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(g); g.connect(dest ?? sfxGain); osc.start(t0); osc.stop(t0 + dur + 0.05)
}
function noiseHit(dur: number, vol: number, f0: number, f1: number, when = 0): void {
  if (!audioCtx || !sfxGain || !noiseBuf) return
  const t0 = audioCtx.currentTime + when
  const src = audioCtx.createBufferSource(); src.buffer = noiseBuf; src.loop = true
  const f = audioCtx.createBiquadFilter(); f.type = 'bandpass'
  f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur)
  const g = audioCtx.createGain()
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.02)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  src.connect(f); f.connect(g); g.connect(sfxGain); src.start(t0); src.stop(t0 + dur + 0.05)
}
const sfxCoin = () => { tone(1568, 0.14, 'sine', 0.3); tone(2093, 0.2, 'sine', 0.26, 0.05) }
const sfxJump = () => { noiseHit(0.3, 0.3, 500, 2200); tone(440, 0.28, 'sine', 0.22, 0, 880) }
const sfxRamp = () => { noiseHit(0.5, 0.38, 400, 3400); tone(523, 0.42, 'triangle', 0.3, 0, 1319) }
const sfxTrick = () => { [880, 1109, 1319, 1760].forEach((f, i) => tone(f, 0.2, 'triangle', 0.34, i * 0.055)) }
const sfxLand = () => { noiseHit(0.22, 0.32, 900, 220) }
const sfxCarve = () => { noiseHit(0.18, 0.1, 1800, 700) }
const sfxHeart = () => { [659, 880, 1109].forEach((f, i) => tone(f, 0.2, 'triangle', 0.36, i * 0.09)) }
const sfxPower = () => { tone(880, 0.16, 'triangle', 0.34); tone(1175, 0.26, 'triangle', 0.34, 0.09) }
const sfxNear = () => { noiseHit(0.22, 0.28, 2400, 500); tone(1319, 0.12, 'sine', 0.2, 0.02, 880) }
const sfxHit = () => { tone(300, 0.35, 'sawtooth', 0.32, 0, 70); noiseHit(0.35, 0.46, 1200, 150) }
const sfxShieldBreak = () => { tone(1568, 0.3, 'sine', 0.38, 0, 523); noiseHit(0.25, 0.3, 4200, 900) }
const sfxHorn = () => { tone(587, 0.16, 'triangle', 0.28); tone(740, 0.16, 'triangle', 0.28, 0.13); tone(880, 0.3, 'triangle', 0.3, 0.26) }
const sfxAch = () => { tone(1047, 0.12, 'triangle', 0.38); tone(1319, 0.12, 'triangle', 0.38, 0.09); tone(1568, 0.24, 'triangle', 0.4, 0.18) }
// Desert-flavoured groove (hijaz-ish lead over a driving bass).
const BASS_LINE = [110, 0, 110, 110, 0, 131, 0, 110, 98, 0, 98, 98, 0, 147, 131, 0]
const LEAD_LINE = [880, 0, 988, 1047, 0, 988, 880, 0, 784, 0, 880, 988, 0, 0, 659, 0]
function scheduleMusic(): void {
  if (!audioCtx || !musicGain || phase === 'over') return
  const speed = phase === 'play' ? speedAt(distance) : 11
  const bpm = 108 + speed * 1.35 // tempo rises gently with speed
  const stepS = 60 / bpm / 2
  if (windGain) windGain.gain.setTargetAtTime(phase === 'play' ? 0.015 + speed * 0.0016 : 0.008, audioCtx.currentTime, 0.2)
  while (nextNoteAt < audioCtx.currentTime + 0.18) {
    const i = stepIndex % 16
    const when = Math.max(0, nextNoteAt - audioCtx.currentTime)
    if (BASS_LINE[i]) tone(BASS_LINE[i], stepS * 0.95, 'triangle', 0.6, when, undefined, musicGain)
    if (LEAD_LINE[i]) tone(LEAD_LINE[i], stepS * 0.92, 'triangle', phase === 'menu' ? 0.28 : 0.4, when, undefined, musicGain)
    if (i % 4 === 2) noiseHit(0.05, 0.07, 6500, 4200, when)
    if (i % 8 === 0) noiseHit(0.09, 0.12, 300, 120, when)
    nextNoteAt += stepS; stepIndex++
  }
}

// ---- Procedural canvas textures (HD detail, threejs textures skill) ----
function makeSandTexture(): THREE.CanvasTexture {
  // Rich golden sand: deep warm base, very soft ripple shading (no hard
  // bands), fine low-contrast grain, sparse pebbles, faint wind streaks.
  const c = document.createElement('canvas'); c.width = 512; c.height = 512
  const ctx = c.getContext('2d') as CanvasRenderingContext2D
  const base = ctx.createLinearGradient(0, 0, 512, 512)
  base.addColorStop(0, '#e9b45f'); base.addColorStop(0.5, '#e3a94f'); base.addColorStop(1, '#ecba68')
  ctx.fillStyle = base; ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 40; i++) { // soft tonal patches, no tile seams
    const gx = Math.random() * 512, gy = Math.random() * 512, gr = 50 + Math.random() * 130
    const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr)
    grad.addColorStop(0, Math.random() < 0.5 ? 'rgba(255,214,140,0.16)' : 'rgba(196,128,52,0.16)')
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = grad; ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2)
  }
  for (let y = -30; y < 560; y += 34) { // gentle ripple crests, low contrast
    ctx.strokeStyle = 'rgba(255,230,175,0.07)'; ctx.lineWidth = 5; ctx.lineCap = 'round'
    ctx.beginPath()
    for (let x = -10; x <= 522; x += 18) ctx.lineTo(x, y + Math.sin(x * 0.02 + y * 0.13) * 10)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(150,92,36,0.05)'; ctx.lineWidth = 6
    ctx.beginPath()
    for (let x = -10; x <= 522; x += 18) ctx.lineTo(x, y + 7 + Math.sin(x * 0.02 + y * 0.13) * 10)
    ctx.stroke()
  }
  for (let i = 0; i < 2600; i++) { // fine grain, mostly warm tones
    const v = Math.random()
    ctx.fillStyle = v < 0.3 ? 'rgba(255,236,190,0.28)' : v < 0.85 ? 'rgba(165,102,42,0.22)' : 'rgba(115,68,30,0.3)'
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.8, 1.8)
  }
  for (let i = 0; i < 22; i++) { // pebble flecks with highlight
    const x = Math.random() * 512, y = Math.random() * 512, r = 2 + Math.random() * 3.5
    ctx.fillStyle = 'rgba(132,88,50,0.75)'; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill()
    ctx.fillStyle = 'rgba(255,238,195,0.6)'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.45, 0, 6.29); ctx.fill()
  }
  ctx.strokeStyle = 'rgba(255,236,190,0.09)'; ctx.lineWidth = 8 // wind streaks
  for (let i = 0; i < 20; i++) {
    const x = Math.random() * 512, y = Math.random() * 512
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 40 + Math.random() * 70, y + rand(-8, 8)); ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3.5, 8)
  tex.anisotropy = 8
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
function makeTrackTexture(): THREE.CanvasTexture {
  // Carve-line overlay: darker packed groove down the middle with soft
  // edges + two pale edge lines, so the riding line reads at a glance.
  // Alpha is baked horizontally; faint longitudinal streaks scroll with
  // the sand (same repeat/offset sync in updateSim).
  const c = document.createElement('canvas'); c.width = 256; c.height = 256
  const ctx = c.getContext('2d') as CanvasRenderingContext2D
  const g = ctx.createLinearGradient(0, 0, 256, 0)
  g.addColorStop(0, 'rgba(146,90,34,0)')
  g.addColorStop(0.14, 'rgba(146,90,34,0.10)')
  g.addColorStop(0.5, 'rgba(138,82,30,0.13)')
  g.addColorStop(0.86, 'rgba(146,90,34,0.10)')
  g.addColorStop(1, 'rgba(146,90,34,0)')
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256)
  for (const ex of [30, 226]) { // pale worn edge lines
    const eg = ctx.createLinearGradient(ex - 9, 0, ex + 9, 0)
    eg.addColorStop(0, 'rgba(255,240,205,0)')
    eg.addColorStop(0.5, 'rgba(255,240,205,0.14)')
    eg.addColorStop(1, 'rgba(255,240,205,0)')
    ctx.fillStyle = eg; ctx.fillRect(ex - 9, 0, 18, 256)
  }
  for (let i = 0; i < 55; i++) { // longitudinal carve streaks
    const x = 34 + Math.random() * 188, y = Math.random() * 256, len = 26 + Math.random() * 70
    ctx.strokeStyle = Math.random() < 0.5 ? 'rgba(120,70,26,0.05)' : 'rgba(255,232,185,0.05)'
    ctx.lineWidth = 2 + Math.random() * 2.5; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + rand(-4, 4), y + len); ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(1, 8)
  tex.anisotropy = 8
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
function makeStripeTexture(colors: string[]): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128
  const ctx = c.getContext('2d') as CanvasRenderingContext2D
  const w = 256 / colors.length
  colors.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(i * w, 0, w + 1, 128) })
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(0, 0, 256, 20)
  ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(0, 104, 256, 24)
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = 'rgba(0,0,0,0.08)'
    ctx.fillRect(Math.random() * 256, Math.random() * 128, 2, 2)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
function makeStrataTexture(): THREE.CanvasTexture {
  // Canyon/hoodoo rock strata: wavy horizontal bands, speckle.
  const c = document.createElement('canvas'); c.width = 256; c.height = 256
  const ctx = c.getContext('2d') as CanvasRenderingContext2D
  const bands = ['#c96a4a', '#e08a5a', '#b85a3e', '#eda06a', '#a84e38', '#e8b07a']
  let y = 0, bi = 0
  while (y < 256) {
    const h = 18 + Math.random() * 30
    ctx.fillStyle = bands[bi++ % bands.length]
    ctx.beginPath(); ctx.moveTo(0, y)
    for (let x = 0; x <= 256; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.05 + bi * 2) * 4)
    ctx.lineTo(256, y + h + 6); ctx.lineTo(0, y + h + 6); ctx.closePath(); ctx.fill()
    y += h
  }
  for (let i = 0; i < 2200; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255,230,200,0.25)' : 'rgba(90,40,24,0.3)'
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2.4, 2.4)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

// ---- Materials (physical/standard, roughness variation) ----
const MAT = {
  sand: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96 }),
  duneFar: new THREE.MeshStandardMaterial({ color: 0xdd9e4e, roughness: 1 }),
  duneNear: new THREE.MeshStandardMaterial({ color: 0xeab25e, roughness: 1 }),
  duneShadow: new THREE.MeshStandardMaterial({ color: 0xc9823a, roughness: 1 }),
  rock: new THREE.MeshStandardMaterial({ color: 0x9a7a5e, roughness: 0.95, flatShading: true }),
  rockDark: new THREE.MeshStandardMaterial({ color: 0x7a5c42, roughness: 1, flatShading: true }),
  strata: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }),
  cactus: new THREE.MeshStandardMaterial({ color: 0x2e9e57, roughness: 0.62 }),
  cactusLight: new THREE.MeshStandardMaterial({ color: 0x45b86e, roughness: 0.6 }),
  flower: new THREE.MeshStandardMaterial({ color: 0xff6a9a, emissive: 0xa1123c, emissiveIntensity: 0.45, roughness: 0.5 }),
  tumble: new THREE.MeshStandardMaterial({ color: 0xb08a4e, roughness: 1, flatShading: true }),
  crackPit: new THREE.MeshStandardMaterial({ color: 0x2a180c, roughness: 1 }),
  crackLip: new THREE.MeshStandardMaterial({ color: 0xf2cf8e, roughness: 1 }),
  dust: new THREE.MeshStandardMaterial({ color: 0xe8c188, roughness: 1, transparent: true, opacity: 0.5, depthWrite: false }),
  dustCore: new THREE.MeshStandardMaterial({ color: 0xd9a95e, roughness: 1, transparent: true, opacity: 0.65, depthWrite: false }),
  ramp: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }),
  fox: new THREE.MeshStandardMaterial({ color: 0xe8873a, roughness: 0.6 }),
  foxCream: new THREE.MeshStandardMaterial({ color: 0xfff3da, roughness: 0.68 }),
  foxDark: new THREE.MeshStandardMaterial({ color: 0x6a3d1e, roughness: 0.7 }),
  earInner: new THREE.MeshStandardMaterial({ color: 0xffb3c4, emissive: 0xcc5577, emissiveIntensity: 0.25, roughness: 0.55 }),
  scarf: new THREE.MeshStandardMaterial({ color: 0xe63a5a, roughness: 0.55, side: THREE.DoubleSide }),
  scarfAlt: new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.55, side: THREE.DoubleSide }),
  board: new THREE.MeshPhysicalMaterial({ color: 0x0e9db8, roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.25 }),
  boardStripe: new THREE.MeshPhysicalMaterial({ color: 0xff6a4d, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.25 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x241612, roughness: 0.55 }),
  eyeWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22 }),
  cheek: new THREE.MeshStandardMaterial({ color: 0xff9eb5, emissive: 0xcc5577, emissiveIntensity: 0.4, roughness: 0.5 }),
  gold: new THREE.MeshPhysicalMaterial({ color: 0xffd94d, emissive: 0xdd9500, emissiveIntensity: 1.2, metalness: 0.85, roughness: 0.24 }),
  coinCore: new THREE.MeshStandardMaterial({ color: 0xfff0a0, emissive: 0xffb300, emissiveIntensity: 1.35, roughness: 0.22 }),
  palmTrunk: new THREE.MeshStandardMaterial({ color: 0x8a6238, roughness: 0.95 }),
  palmLeaf: new THREE.MeshStandardMaterial({ color: 0x1f7a3d, roughness: 0.8, flatShading: true }),
  palmLeaf2: new THREE.MeshStandardMaterial({ color: 0x57c46a, roughness: 0.8, flatShading: true }),
  lantern: new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xff9a2e, emissiveIntensity: 0.35, roughness: 0.4 }),
  tent: new THREE.MeshStandardMaterial({ color: 0xc9553e, roughness: 0.85, flatShading: true }),
  tentAlt: new THREE.MeshStandardMaterial({ color: 0xf2e3c2, roughness: 0.85, flatShading: true }),
  oasis: new THREE.MeshPhysicalMaterial({ color: 0x2e9ad9, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.92 }),
  cloud: new THREE.MeshBasicMaterial({ color: 0xfdfdff, transparent: true, opacity: 0.96, fog: false }),
  acaciaLeaf: new THREE.MeshStandardMaterial({ color: 0x5a8a3a, roughness: 0.9, flatShading: true }),
  acaciaLeaf2: new THREE.MeshStandardMaterial({ color: 0x74a84a, roughness: 0.9, flatShading: true }),
  grassDry: new THREE.MeshStandardMaterial({ color: 0xc9a24e, roughness: 1, flatShading: true }),
  coinHalo: new THREE.MeshBasicMaterial({ color: 0xffcf4d, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
  magnetRed: new THREE.MeshStandardMaterial({ color: 0xe63a3a, roughness: 0.4 }),
  magnetTip: new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.35, metalness: 0.6 }),
  shieldPickup: new THREE.MeshStandardMaterial({ color: 0x5ae6ff, emissive: 0x0a7a9e, emissiveIntensity: 0.9, roughness: 0.3 }),
  shieldBubble: new THREE.MeshPhysicalMaterial({ color: 0x9aeaff, transparent: true, opacity: 0.3, roughness: 0.15, clearcoat: 1, depthWrite: false }),
  heart: new THREE.MeshStandardMaterial({ color: 0xff5a8a, emissive: 0xa1123c, emissiveIntensity: 0.7, roughness: 0.45 }),
  sunBall: new THREE.MeshBasicMaterial({ color: 0xffe9a8, fog: false }),
  blob: new THREE.MeshBasicMaterial({ color: 0x5a3410, transparent: true, opacity: 0.28, depthWrite: false }),
}
// Zone palettes: Golden Dunes -> Rose Canyon -> Starry Oasis Night.
// Colors lerp smoothly toward the active zone (no hard cuts).
const ZONE_SKY = [
  { top: new THREE.Color(0x2a72cc), mid: new THREE.Color(0x7cc0ee), low: new THREE.Color(0xffd9a0) },
  { top: new THREE.Color(0x6a3a8a), mid: new THREE.Color(0xf27a5a), low: new THREE.Color(0xffc98a) },
  { top: new THREE.Color(0x0a0a30), mid: new THREE.Color(0x241a52), low: new THREE.Color(0x4a3577) },
]
const ZONE_FOG = [new THREE.Color(0xf2c98a), new THREE.Color(0xf2a077), new THREE.Color(0x33255e)]
const ZONE_CLOUD = [new THREE.Color(0xfdfdff), new THREE.Color(0xffd9c4), new THREE.Color(0x3a3566)]
const ZONE_SAND_TINT = [new THREE.Color(0xffffff), new THREE.Color(0xffc4a3), new THREE.Color(0x8a8fc4)]
const ZONE_SUN = [new THREE.Color(0xfff2d8), new THREE.Color(0xffb37a), new THREE.Color(0xaac4ff)]
const ZONE_SUN_POS = [
  new THREE.Vector3(17, 20, -110), new THREE.Vector3(-19, 13, -110), new THREE.Vector3(-15, 32, -110),
]
const ZONE_SUN_BALL = [new THREE.Color(0xffe9a8), new THREE.Color(0xff9a5a), new THREE.Color(0xe8ecff)]
function sph(r: number, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), mat); m.position.set(x, y, z); m.castShadow = true; return m
}
function box(w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m
}
function cyl(rt: number, rb: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 14): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; return m
}
function cone(r: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 12): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; return m
}

// Particles (pooled Points, threejs performance skill)
interface Particle { alive: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; maxLife: number; r: number; g: number; b: number }
const particles: Particle[] = []
let particlePoints: THREE.Points | null = null
let particlePos: Float32Array | null = null, particleCol: Float32Array | null = null
function burst(x: number, y: number, z: number, color: number, n: number, spread: number, up: number, life: number): void {
  const c = new THREE.Color(color)
  let made = 0
  for (const p of particles) {
    if (made >= n) break
    if (p.alive) continue
    p.alive = true; p.life = 0; p.maxLife = life * (0.6 + Math.random() * 0.7)
    p.x = x; p.y = y; p.z = z
    p.vx = (Math.random() * 2 - 1) * spread; p.vy = Math.random() * up - up * 0.2
    p.vz = (Math.random() * 2 - 1) * spread * 0.7
    p.r = c.r; p.g = c.g; p.b = c.b; made++
  }
}
const CONFETTI = [0xffd23f, 0xff5a8a, 0x2ec4e6, 0x3ecf6e, 0xffffff]

// ---- World building ----
let hero: THREE.Group | null = null
let heroSpin: THREE.Group | null = null
let heroHead: THREE.Group | null = null
let earL: THREE.Group | null = null, earR: THREE.Group | null = null
let armL: THREE.Group | null = null, armR: THREE.Group | null = null
let tailGroup: THREE.Group | null = null
let shieldMesh: THREE.Mesh | null = null
let eyeL: THREE.Mesh | null = null, eyeR: THREE.Mesh | null = null
let blobShadow: THREE.Mesh | null = null
const scarfSegs: THREE.Mesh[] = []
let sandTex: THREE.CanvasTexture | null = null
let trackTex: THREE.CanvasTexture | null = null
let skyUniforms: { top: { value: THREE.Color }; mid: { value: THREE.Color }; low: { value: THREE.Color } } | null = null
let sunMesh: THREE.Mesh | null = null
const parallax: { g: THREE.Group; speedF: number; wrapZ: number; resetX: () => number }[] = []
const swayers: { o: THREE.Object3D; ph: number }[] = []
let sunLight: THREE.DirectionalLight | null = null
let hemiLight: THREE.HemisphereLight | null = null
let nightStars: THREE.Points | null = null
let cliffL: THREE.Group | null = null, cliffR: THREE.Group | null = null
let oasisGroup: THREE.Group | null = null
const trailPool: { m: THREE.Mesh; life: number }[] = []
const SAND_TILE = 12 // world units per sand texture repeat (z)

function makeDune(r: number, mat: THREE.Material): THREE.Group {
  // Rounded volumetric dune: elongated flattened sphere + crest ridge.
  const g = new THREE.Group()
  const body = sph(r, mat, 0, 0, 0)
  body.scale.set(1, 0.34, 1.9); body.castShadow = false; body.receiveShadow = true; g.add(body)
  const crest = sph(r * 0.72, mat, r * 0.16, r * 0.2, -r * 0.3)
  crest.scale.set(0.55, 0.22, 1.7); crest.castShadow = false; g.add(crest)
  const shoulder = sph(r * 0.55, MAT.duneShadow, -r * 0.5, -r * 0.05, r * 0.7)
  shoulder.scale.set(1, 0.3, 1.4); shoulder.castShadow = false; g.add(shoulder)
  return g
}
function makePalm(scale = 1, lanterns = false): THREE.Group {
  const t = new THREE.Group()
  let x = 0, y = 0
  const bend = rand(0.14, 0.3) * (Math.random() < 0.5 ? -1 : 1)
  for (let i = 0; i < 5; i++) { // curved segmented trunk
    const seg = cyl(0.13 * scale * (1 - i * 0.09), 0.17 * scale * (1 - i * 0.09), 0.85 * scale, MAT.palmTrunk, x, y + 0.42 * scale, 0, 9)
    seg.rotation.z = -bend * i * 0.32
    t.add(seg)
    x += Math.sin(bend * i * 0.32) * 0.8 * scale; y += 0.78 * scale
  }
  const crown = new THREE.Group(); crown.position.set(x, y + 0.15 * scale, 0)
  // Dead-frond skirt under the crown
  const skirt = cone(0.55 * scale, 0.7 * scale, MAT.grassDry, 0, -0.32 * scale, 0, 10)
  skirt.rotation.x = Math.PI; skirt.castShadow = false; crown.add(skirt)
  for (let i = 0; i < 11; i++) { // two-segment fronds that arc up then droop
    const a = (i / 11) * Math.PI * 2 + rand(-0.12, 0.12)
    const frond = new THREE.Group()
    const lift = rand(0.28, 0.55)
    const seg1 = sph(0.62 * scale, i % 2 ? MAT.palmLeaf : MAT.palmLeaf2, 0.52 * scale, 0.16 * scale, 0)
    seg1.scale.set(1.35, 0.12, 0.46); seg1.rotation.z = lift; frond.add(seg1)
    const seg2 = sph(0.58 * scale, i % 2 ? MAT.palmLeaf2 : MAT.palmLeaf, 1.28 * scale, (0.16 + lift * 0.55) * scale, 0)
    seg2.scale.set(1.5, 0.1, 0.38); seg2.rotation.z = -rand(0.5, 0.85); frond.add(seg2)
    const tip = sph(0.4 * scale, i % 2 ? MAT.palmLeaf : MAT.palmLeaf2, 1.95 * scale, (lift * 0.55 - 0.42) * scale, 0)
    tip.scale.set(1.35, 0.08, 0.2); tip.rotation.z = -rand(0.9, 1.25); tip.castShadow = false; frond.add(tip)
    frond.rotation.y = -a
    crown.add(frond)
  }
  crown.add(sph(0.17 * scale, MAT.foxDark, 0.22 * scale, -0.12 * scale, 0.1 * scale))
  crown.add(sph(0.15 * scale, MAT.foxDark, -0.2 * scale, -0.16 * scale, -0.12 * scale))
  crown.add(sph(0.13 * scale, MAT.foxDark, 0.02 * scale, -0.2 * scale, 0.24 * scale))
  t.add(crown)
  if (lanterns) {
    const lamp = sph(0.2 * scale, MAT.lantern, x + 0.55 * scale, y - 0.7 * scale, 0.3 * scale)
    lamp.castShadow = false; t.add(lamp)
    const capTop = cone(0.26 * scale, 0.22 * scale, MAT.tent, x + 0.55 * scale, y - 0.42 * scale, 0.3 * scale, 8)
    t.add(capTop)
  }
  swayers.push({ o: crown, ph: Math.random() * 6.28 })
  return t
}
function makeAcacia(scale = 1): THREE.Group {
  // Umbrella acacia: gnarled branching trunk, flat-topped layered canopy.
  const t = new THREE.Group()
  const trunk = cyl(0.16 * scale, 0.26 * scale, 1.9 * scale, MAT.foxDark, 0, 0.95 * scale, 0, 8)
  trunk.rotation.z = rand(-0.1, 0.1); t.add(trunk)
  const canopy = new THREE.Group(); canopy.position.y = 2.6 * scale
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + rand(-0.4, 0.4)
    const branch = cyl(0.06 * scale, 0.11 * scale, 1.5 * scale, MAT.foxDark,
      Math.cos(a) * 0.55 * scale, 2.15 * scale, Math.sin(a) * 0.55 * scale, 7)
    branch.rotation.z = Math.cos(a) * 0.75; branch.rotation.x = -Math.sin(a) * 0.75
    t.add(branch)
    const pad = sph(rand(0.8, 1.05) * scale, i % 2 ? MAT.acaciaLeaf : MAT.acaciaLeaf2,
      Math.cos(a) * 1.05 * scale, rand(-0.12, 0.22) * scale, Math.sin(a) * 1.05 * scale)
    pad.scale.set(1.2, 0.46, 1.2); canopy.add(pad)
    const under = sph(rand(0.55, 0.8) * scale, MAT.acaciaLeaf,
      Math.cos(a) * 1.3 * scale, -0.28 * scale, Math.sin(a) * 1.3 * scale)
    under.scale.set(1.15, 0.4, 1.15); canopy.add(under)
  }
  const topPad = sph(1.25 * scale, MAT.acaciaLeaf2, 0, 0.36 * scale, 0)
  topPad.scale.set(1.3, 0.44, 1.3); canopy.add(topPad)
  const crown2 = sph(0.85 * scale, MAT.acaciaLeaf, 0.5 * scale, 0.62 * scale, -0.3 * scale)
  crown2.scale.set(1.2, 0.48, 1.2); canopy.add(crown2)
  t.add(canopy)
  swayers.push({ o: canopy, ph: Math.random() * 6.28 })
  return t
}
function makeGrassTuft(scale = 1): THREE.Group {
  // Dry grass tuft: thin bent blades fanning from a sandy base.
  const t = new THREE.Group()
  const base = sph(0.3 * scale, MAT.duneShadow, 0, 0.05 * scale, 0)
  base.scale.y = 0.4; base.castShadow = false; t.add(base)
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rand(-0.3, 0.3)
    const blade = cone(0.028 * scale, rand(0.7, 1.15) * scale, i % 3 ? MAT.grassDry : MAT.tumble,
      Math.cos(a) * 0.16 * scale, 0.42 * scale, Math.sin(a) * 0.16 * scale, 5)
    blade.rotation.z = Math.cos(a) * rand(0.3, 0.6)
    blade.rotation.x = -Math.sin(a) * rand(0.3, 0.6)
    blade.castShadow = false; t.add(blade)
  }
  return t
}
function makeCloudPuffs(n: number, rMin: number, rMax: number): THREE.Group {
  // Clean white layered puffs: wide soft base row + smaller domes on top.
  const c = new THREE.Group()
  for (let j = 0; j < n; j++) {
    const puff = sph(rand(rMin, rMax), MAT.cloud, (j - (n - 1) / 2) * rand(0.85, 1.15), rand(-0.15, 0.2), rand(-0.5, 0.5))
    puff.scale.y = 0.58; puff.castShadow = false; puff.receiveShadow = false; c.add(puff)
  }
  for (let j = 0; j < Math.max(2, n - 2); j++) {
    const dome = sph(rand(rMin * 0.8, rMax * 0.85), MAT.cloud, (j - (n - 3) / 2) * rand(0.9, 1.2), rand(0.45, 0.75), rand(-0.4, 0.4))
    dome.scale.y = 0.72; dome.castShadow = false; dome.receiveShadow = false; c.add(dome)
  }
  return c
}
function makeCliffWall(side: number): THREE.Group {
  // Rose Canyon side wall: stacked rounded strata blocks receding in z.
  const g = new THREE.Group()
  for (let i = 0; i < 9; i++) {
    const h = rand(7, 13)
    const block = cyl(rand(2.6, 4.2), rand(3.6, 5.2), h, MAT.strata, rand(-1, 1), h / 2 - 1.2, -i * 16 + rand(-3, 3), 9)
    block.scale.z = 1.7
    block.castShadow = false; block.receiveShadow = true
    g.add(block)
    const cap = sph(rand(2.2, 3.4), MAT.strata, block.position.x, h - 1.1, block.position.z)
    cap.scale.set(1, 0.4, 1.6); cap.castShadow = false; g.add(cap)
  }
  g.position.set(side * 52, 0, 6) // parked far out; slides in for zone 1
  return g
}
function buildHero(): THREE.Group {
  const h = new THREE.Group()
  heroSpin = new THREE.Group()
  h.add(heroSpin)
  // Sandboard: wide clearcoat teal deck, coral centre stripe + cream
  // pinstripes, upturned nose/tail — big enough to read from the chase cam
  const board = box(1.3, 0.13, 3.15, MAT.board, 0, 0.1, 0)
  heroSpin.add(board)
  const stripe = box(0.34, 0.07, 2.95, MAT.boardStripe, 0, 0.19, 0.02)
  heroSpin.add(stripe)
  for (const s of [-1, 1]) {
    const pin = box(0.09, 0.07, 2.95, MAT.foxCream, s * 0.42, 0.19, 0.02)
    pin.castShadow = false; heroSpin.add(pin)
    const rail = box(0.1, 0.16, 3.0, MAT.board, s * 0.62, 0.12, 0)
    heroSpin.add(rail)
  }
  const nose = box(1.26, 0.12, 0.72, MAT.board, 0, 0.3, -1.78)
  nose.rotation.x = -0.6; heroSpin.add(nose)
  const noseStripe = box(0.34, 0.07, 0.66, MAT.boardStripe, 0, 0.4, -1.8)
  noseStripe.rotation.x = -0.6; heroSpin.add(noseStripe)
  const tailKick = box(1.26, 0.12, 0.58, MAT.board, 0, 0.24, 1.74)
  tailKick.rotation.x = 0.48; heroSpin.add(tailKick)
  // Legs + long fox feet planted sideways, clearly on top of the board
  for (const s of [-1, 1]) {
    const foot = sph(0.21, MAT.fox, s * 0.16, 0.27, s * 0.64)
    foot.scale.set(0.85, 0.55, 1.7); heroSpin.add(foot)
    const toes = sph(0.15, MAT.foxDark, s * 0.16, 0.25, s * 0.64 + 0.3)
    toes.scale.set(0.9, 0.5, 0.9); heroSpin.add(toes)
    const leg = cyl(0.16, 0.19, 0.6, MAT.fox, s * 0.14, 0.58, s * 0.6, 10)
    leg.rotation.x = s * 0.16; heroSpin.add(leg)
    const sock = cyl(0.165, 0.175, 0.22, MAT.foxCream, s * 0.15, 0.4, s * 0.62, 10)
    sock.rotation.x = s * 0.16; heroSpin.add(sock)
  }
  // Warm orange body, cream belly toward camera
  const body = sph(0.66, MAT.fox, 0, 1.12, 0.05); body.scale.set(0.92, 1.02, 0.88); heroSpin.add(body)
  const belly = sph(0.48, MAT.foxCream, 0, 1.0, 0.36); belly.scale.set(0.78, 0.92, 0.64); heroSpin.add(belly)
  // Balancing arms (rotate with lean, flail mid-trick)
  function makeArm(s: number): THREE.Group {
    const pivot = new THREE.Group(); pivot.position.set(s * 0.55, 1.38, 0.05)
    const arm = sph(0.34, MAT.fox, s * 0.42, -0.05, 0)
    arm.scale.set(1.45, 0.42, 0.5); pivot.add(arm)
    pivot.add(sph(0.17, MAT.foxCream, s * 0.92, -0.08, 0))
    heroSpin?.add(pivot); return pivot
  }
  armL = makeArm(-1); armR = makeArm(1)
  // Big fluffy tail arcing out beside the board, cream tip held high
  tailGroup = new THREE.Group(); tailGroup.position.set(0.72, 0.62, 0.55)
  const t1 = sph(0.46, MAT.fox, 0.18, 0.02, 0.34); t1.scale.set(0.8, 0.8, 1.55); tailGroup.add(t1)
  const t2 = sph(0.4, MAT.fox, 0.34, 0.3, 0.86); t2.scale.set(0.78, 0.85, 1.35); tailGroup.add(t2)
  const tTip = sph(0.3, MAT.foxCream, 0.42, 0.6, 1.22); tTip.scale.set(0.75, 0.9, 1.25); tailGroup.add(tTip)
  heroSpin.add(tailGroup)
  // Head turned back toward camera: pointed muzzle, cheek ruffs, huge ears
  heroHead = new THREE.Group(); heroHead.position.set(0, 1.98, 0.18)
  const skull = sph(0.52, MAT.fox, 0, 0.04, -0.02); skull.scale.set(0.96, 0.98, 0.94); heroHead.add(skull)
  const face = sph(0.42, MAT.foxCream, 0, -0.16, 0.18); face.scale.set(0.9, 0.8, 0.72); heroHead.add(face)
  for (const s of [-1, 1]) { // cream cheek ruffs sweeping out and down
    const cheek = sph(0.3, MAT.foxCream, s * 0.44, -0.22, 0.12)
    cheek.scale.set(0.55, 1.05, 0.7); cheek.rotation.z = s * 0.5; heroHead.add(cheek)
    const cheekTip = cone(0.16, 0.42, MAT.foxCream, s * 0.56, -0.52, 0.1, 8)
    cheekTip.rotation.z = s * 0.35; cheekTip.rotation.x = Math.PI; heroHead.add(cheekTip)
  }
  // Long tapered muzzle: orange bridge into a cream point, black nose
  const bridge = sph(0.26, MAT.fox, 0, -0.1, 0.42); bridge.scale.set(0.72, 0.62, 1.15); heroHead.add(bridge)
  const muzzle = cone(0.24, 0.66, MAT.foxCream, 0, -0.2, 0.62, 12)
  muzzle.rotation.x = Math.PI / 2 - 0.1; muzzle.scale.set(0.92, 1, 0.78); heroHead.add(muzzle)
  const noseBall = sph(0.105, MAT.dark, 0, -0.15, 0.95); noseBall.scale.set(1, 0.85, 0.8); heroHead.add(noseBall)
  eyeL = sph(0.125, MAT.eyeWhite, -0.23, 0.16, 0.42); heroHead.add(eyeL)
  eyeR = sph(0.125, MAT.eyeWhite, 0.23, 0.16, 0.42); heroHead.add(eyeR)
  for (const s of [-1, 1]) {
    heroHead.add(sph(0.07, MAT.dark, s * 0.23, 0.16, 0.53))
    const glint = sph(0.028, MAT.eyeWhite, s * 0.2, 0.21, 0.59)
    glint.castShadow = false; heroHead.add(glint)
    const blush = sph(0.09, MAT.cheek, s * 0.4, -0.14, 0.34)
    blush.scale.set(1, 0.7, 0.5); blush.castShadow = false; heroHead.add(blush)
  }
  function makeEar(s: number): THREE.Group {
    // Tall pointed-oval fennec ear: dark rim behind, orange shell, pink inner
    const pivot = new THREE.Group(); pivot.position.set(s * 0.32, 0.4, -0.04)
    const rim = sph(0.45, MAT.foxDark, s * 0.16, 0.52, -0.05)
    rim.scale.set(0.74, 1.52, 0.3); rim.rotation.z = s * -0.2; pivot.add(rim)
    const outer = sph(0.44, MAT.fox, s * 0.16, 0.52, 0.01)
    outer.scale.set(0.7, 1.5, 0.34); outer.rotation.z = s * -0.2; pivot.add(outer)
    const tip = cone(0.2, 0.5, MAT.fox, s * 0.3, 1.18, 0, 10)
    tip.scale.z = 0.45; tip.rotation.z = s * -0.2; pivot.add(tip)
    const inner = sph(0.31, MAT.earInner, s * 0.18, 0.48, 0.13)
    inner.scale.set(0.58, 1.28, 0.18); inner.rotation.z = s * -0.2; pivot.add(inner)
    heroHead?.add(pivot); return pivot
  }
  earL = makeEar(-1); earR = makeEar(1)
  heroSpin.add(heroHead)
  // Scarf: neck wrap + fluttering striped tail (rounded segments)
  const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.16, 10, 20), MAT.scarf)
  wrap.position.set(0, 1.6, 0.12); wrap.rotation.x = Math.PI / 2 - 0.25; wrap.castShadow = true
  heroSpin.add(wrap)
  for (let i = 0; i < 6; i++) {
    const seg = sph(0.17 - i * 0.012, i % 2 ? MAT.scarfAlt : MAT.scarf, -0.56, 1.66 - i * 0.02, 0.45 + i * 0.38)
    seg.scale.set(0.95 - i * 0.05, 0.32, 1.5)
    seg.castShadow = false; heroSpin.add(seg); scarfSegs.push(seg)
  }
  shieldMesh = sph(1.5, MAT.shieldBubble, 0, 1.15, 0.1)
  shieldMesh.castShadow = false; shieldMesh.visible = false
  h.add(shieldMesh)
  return h
}
function buildWorld(game: RemixGameLike): void {
  const scene = game.scene
  scene.background = new THREE.Color(0x7cc0ee)
  scene.fog = new THREE.Fog(ZONE_FOG[0].getHex(), 34, 108)
  // Gradient sky dome via shader (uniforms lerp between zones)
  skyUniforms = {
    top: { value: ZONE_SKY[0].top.clone() },
    mid: { value: ZONE_SKY[0].mid.clone() },
    low: { value: ZONE_SKY[0].low.clone() },
  }
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: [
      'uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP;',
      'void main(){ float h = normalize(vP).y;',
      ' vec3 c = h > 0.03 ? mix(mid, top, smoothstep(0.03, 0.55, h)) : mix(low, mid, smoothstep(-0.2, 0.03, h));',
      ' gl_FragColor = vec4(c, 1.0); }',
    ].join('\n'),
  })
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(165, 24, 16), skyMat)
  skyDome.position.set(0, 4, -40)
  scene.add(skyDome)
  hemiLight = new THREE.HemisphereLight(0xffe8c8, 0xb57a3e, 1.5); scene.add(hemiLight)
  sunLight = new THREE.DirectionalLight(0xfff2d8, 2.7)
  sunLight.position.set(12, 17, 7)
  sunLight.castShadow = true
  sunLight.shadow.mapSize.set(2048, 2048)
  sunLight.shadow.camera.left = -17; sunLight.shadow.camera.right = 17
  sunLight.shadow.camera.top = 24; sunLight.shadow.camera.bottom = -24
  sunLight.shadow.camera.far = 60
  sunLight.shadow.radius = 4
  scene.add(sunLight); scene.add(sunLight.target)
  const fill = new THREE.DirectionalLight(0xffd9b0, 0.5)
  fill.position.set(-12, 6, 14); scene.add(fill)
  sunMesh = sph(4.6, MAT.sunBall, ZONE_SUN_POS[0].x, ZONE_SUN_POS[0].y, ZONE_SUN_POS[0].z)
  sunMesh.castShadow = false
  scene.add(sunMesh)
  const glowCanvas = document.createElement('canvas'); glowCanvas.width = 128; glowCanvas.height = 128
  const gctx = glowCanvas.getContext('2d') as CanvasRenderingContext2D
  const ggrad = gctx.createRadialGradient(64, 64, 4, 64, 64, 64)
  ggrad.addColorStop(0, 'rgba(255,240,195,0.85)')
  ggrad.addColorStop(0.35, 'rgba(255,222,150,0.38)')
  ggrad.addColorStop(1, 'rgba(255,214,140,0)')
  gctx.fillStyle = ggrad; gctx.fillRect(0, 0, 128, 128)
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(glowCanvas), transparent: true, depthWrite: false, fog: false,
  }))
  sunGlow.scale.setScalar(34)
  sunMesh.add(sunGlow)
  // Rippled sand plain scrolling into fog (bump from same canvas)
  sandTex = makeSandTexture()
  MAT.sand.map = sandTex
  MAT.sand.bumpMap = sandTex; MAT.sand.bumpScale = 0.16
  MAT.strata.map = makeStrataTexture()
  MAT.ramp.map = makeStripeTexture(['#f2a03e', '#fff3da', '#f2a03e', '#e63a5a', '#f2a03e', '#fff3da'])
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(190, 220), MAT.sand)
  ground.rotation.x = -Math.PI / 2
  ground.position.set(0, 0, -82)
  ground.receiveShadow = true
  scene.add(ground)
  // Packed carve groove + pale edge lines down the riding line
  trackTex = makeTrackTexture()
  const track = new THREE.Mesh(
    new THREE.PlaneGeometry(12.4, 220),
    new THREE.MeshBasicMaterial({ map: trackTex, transparent: true, depthWrite: false }),
  )
  track.rotation.x = -Math.PI / 2
  track.position.set(0, 0.015, -82)
  scene.add(track)
  // Far dune sea (slow parallax) — rounded, layered, into the fog
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? -1 : 1
    const d = makeDune(rand(7, 13), i % 3 ? MAT.duneFar : MAT.duneShadow)
    d.position.set(side * rand(20, 46), -1.2, 12 - Math.random() * 132)
    scene.add(d)
    parallax.push({ g: d, speedF: rand(0.32, 0.5), wrapZ: 136, resetX: () => side * rand(20, 46) })
  }
  // Near dunes flanking the carve line (faster parallax, real depth),
  // evenly spread so the opening frame already has layered sides
  for (let i = 0; i < 20; i++) {
    const side = i % 2 ? -1 : 1
    const d = makeDune(rand(3.2, 5.6), i % 3 ? MAT.duneNear : MAT.duneShadow)
    d.position.set(side * rand(10.5, 15), -0.9, 8 - i * 6.4 + rand(-2, 2))
    scene.add(d)
    parallax.push({ g: d, speedF: rand(0.78, 0.92), wrapZ: 132, resetX: () => side * rand(10.5, 15) })
  }
  // Side props at full-ish speed, dense from the first metres: palms,
  // umbrella acacias, saguaro cacti, rock clusters, grass tufts, bones.
  // Even z spread guarantees scenery in the opening frame.
  for (let i = 0; i < 32; i++) {
    const g = new THREE.Group()
    const roll = Math.random()
    if (roll < 0.3) g.add(makePalm(rand(0.95, 1.4), false))
    else if (roll < 0.48) g.add(makeAcacia(rand(0.8, 1.15)))
    else if (roll < 0.66) { // decorative saguaro (same model as the hazard)
      const cactus = buildOb('cactus').group
      cactus.scale.setScalar(rand(0.75, 1.15))
      cactus.rotation.y = Math.random() * 6.28
      g.add(cactus)
    } else if (roll < 0.8) { // rock cluster
      const r = new THREE.Mesh(new THREE.DodecahedronGeometry(rand(0.7, 1.3), 0), MAT.rock)
      r.position.y = 0.4; r.castShadow = true; r.receiveShadow = true; g.add(r)
      const r2 = new THREE.Mesh(new THREE.DodecahedronGeometry(rand(0.35, 0.6), 0), MAT.rockDark)
      r2.position.set(rand(-1, 1), 0.2, rand(-0.8, 0.8)); r2.castShadow = true; g.add(r2)
      const r3 = new THREE.Mesh(new THREE.DodecahedronGeometry(rand(0.25, 0.45), 0), MAT.rock)
      r3.position.set(rand(-1.2, 1.2), 0.14, rand(-1, 1)); r3.castShadow = true; g.add(r3)
    } else if (roll < 0.93) { // dry bush + grass tufts
      for (let j = 0; j < 4; j++) {
        const twig = sph(rand(0.3, 0.52), MAT.tumble, rand(-0.5, 0.5), rand(0.25, 0.55), rand(-0.4, 0.4))
        twig.scale.y = 0.7; g.add(twig)
      }
      const tuft = makeGrassTuft(rand(0.9, 1.4))
      tuft.position.set(rand(-0.9, 0.9), 0, rand(-0.7, 0.7)); g.add(tuft)
      const tuft2 = makeGrassTuft(rand(0.7, 1.1))
      tuft2.position.set(rand(-1.3, 1.3), 0, rand(-1, 1)); g.add(tuft2)
    } else { // bleached ribcage arcs
      for (let j = 0; j < 4; j++) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.85 - j * 0.1, 0.07, 8, 16, Math.PI), MAT.foxCream)
        rib.position.set(0, 0.05, -j * 0.42); rib.castShadow = true; g.add(rib)
      }
      const tuft = makeGrassTuft(1)
      tuft.position.set(0.9, 0, 0.3); g.add(tuft)
    }
    const side = i % 2 ? -1 : 1
    g.position.set(side * rand(6.3, 9.6), 0, 7 - i * 4.05 + rand(-1.4, 1.4))
    scene.add(g)
    parallax.push({ g, speedF: rand(0.94, 1), wrapZ: 130, resetX: () => side * rand(6.3, 9.6) })
  }
  // Extra grass tufts right at the track edge (fast foreground streaks)
  for (let i = 0; i < 22; i++) {
    const side = i % 2 ? -1 : 1
    const tuft = makeGrassTuft(rand(0.8, 1.3))
    tuft.position.set(side * rand(5.6, 6.4), 0, 6 - i * 5.9 + rand(-1.5, 1.5))
    scene.add(tuft)
    parallax.push({ g: tuft, speedF: 1, wrapZ: 130, resetX: () => side * rand(5.6, 6.4) })
  }
  // Clean white clouds, small and high, kept off-centre so they never
  // cover the score HUD (slowest parallax layer)
  for (let i = 0; i < 10; i++) {
    const c = makeCloudPuffs(4, 1.3, 2.3)
    const side = i % 2 ? -1 : 1
    c.position.set(side * rand(14, 40), rand(21, 28), -26 - i * 10 + rand(-4, 4))
    scene.add(c)
    parallax.push({ g: c, speedF: rand(0.1, 0.2), wrapZ: 130, resetX: () => side * rand(14, 40) })
  }
  // Distant dune ridge across the horizon (fog-blended backdrop)
  for (let i = 0; i < 8; i++) {
    const ridge = makeDune(rand(13, 19), i % 3 ? MAT.duneShadow : MAT.duneFar)
    ridge.position.set(-70 + i * 20 + rand(-4, 4), -1.6, -102 + rand(-5, 5))
    ridge.rotation.y = rand(-0.4, 0.4)
    scene.add(ridge)
  }
  // Rose Canyon walls (slide in during zone 1) + oasis camp (zone 2)
  cliffL = makeCliffWall(-1); scene.add(cliffL)
  cliffR = makeCliffWall(1); scene.add(cliffR)
  oasisGroup = new THREE.Group()
  for (const s of [-1, 1]) {
    const pool = cyl(3.4, 3.8, 0.22, MAT.oasis, s * 14.5, 0.06, -34, 22)
    pool.castShadow = false; pool.receiveShadow = true; oasisGroup.add(pool)
    const p1 = makePalm(1.25, true); p1.position.set(s * 9.4, 0, -30); oasisGroup.add(p1)
    const p2 = makePalm(1.05, true); p2.position.set(s * 13.6, 0, -38); oasisGroup.add(p2)
    const tent = cone(2.1, 2.4, MAT.tent, s * 12.4, 1.2, -24, 4)
    tent.rotation.y = Math.PI / 4; oasisGroup.add(tent)
    const tentStripe = cone(2.16, 0.7, MAT.tentAlt, s * 12.4, 0.42, -24, 4)
    tentStripe.rotation.y = Math.PI / 4; oasisGroup.add(tentStripe)
    for (let j = 0; j < 3; j++) {
      const lampPost = cyl(0.06, 0.08, 1.7, MAT.palmTrunk, s * (10.6 + j * 0.4), 0.85, -20 - j * 7, 7)
      oasisGroup.add(lampPost)
      const lamp = sph(0.3, MAT.lantern, s * (10.6 + j * 0.4), 1.85, -20 - j * 7)
      lamp.castShadow = false; oasisGroup.add(lamp)
      const lampCap = cone(0.42, 0.34, MAT.tent, s * (10.6 + j * 0.4), 2.2, -20 - j * 7, 8)
      oasisGroup.add(lampCap)
    }
  }
  oasisGroup.position.y = -7 // buried until Starry Oasis Night
  scene.add(oasisGroup)
  // Night stars
  const SN = 380, spos = new Float32Array(SN * 3)
  for (let i = 0; i < SN; i++) {
    spos[i * 3] = rand(-85, 85); spos[i * 3 + 1] = rand(9, 58); spos[i * 3 + 2] = rand(-128, -55)
  }
  const sgeo = new THREE.BufferGeometry()
  sgeo.setAttribute('position', new THREE.BufferAttribute(spos, 3))
  nightStars = new THREE.Points(sgeo, new THREE.PointsMaterial({ size: 0.62, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false }))
  scene.add(nightStars)
  hero = buildHero()
  hero.scale.setScalar(0.92)
  scene.add(hero)
  blobShadow = new THREE.Mesh(new THREE.CircleGeometry(0.95, 20), MAT.blob)
  blobShadow.rotation.x = -Math.PI / 2
  blobShadow.position.set(0, 0.03, 0)
  scene.add(blobShadow)
  // Carve trail pool: fading flattened ellipses pressed into the sand
  const trailGeo = new THREE.CircleGeometry(0.5, 14)
  for (let i = 0; i < 56; i++) {
    const m = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ color: 0xb57a34, transparent: true, opacity: 0, depthWrite: false }))
    m.rotation.x = -Math.PI / 2
    m.position.set(0, 0.02, 99)
    m.scale.set(0.85, 2.1, 1)
    scene.add(m)
    trailPool.push({ m, life: 0 })
  }
  // Particles
  const N = 900
  for (let i = 0; i < N; i++) particles.push({ alive: false, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, r: 1, g: 1, b: 1 })
  particlePos = new Float32Array(N * 3); particleCol = new Float32Array(N * 3)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3))
  geo.setAttribute('color', new THREE.BufferAttribute(particleCol, 3))
  particlePoints = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.17, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false }))
  scene.add(particlePoints)
}
let zoneToastDone = 0
function applyZone(): void {
  const prev = zone
  zone = phaseZoneAt(distance)
  if (zone !== prev && phase === 'play' && distance > 10) {
    showToast(ZONE_ICONS[zone], 1100); sfxHorn(); zoneToastDone = zone
  }
  void zoneToastDone
}
/** Smooth zone blend: sky/fog/sand/light/sun/cliffs/lanterns lerp. */
function blendZone(dt: number): void {
  const k = Math.min(1, dt * 0.55)
  if (skyUniforms) {
    skyUniforms.top.value.lerp(ZONE_SKY[zone].top, k)
    skyUniforms.mid.value.lerp(ZONE_SKY[zone].mid, k)
    skyUniforms.low.value.lerp(ZONE_SKY[zone].low, k)
  }
  const scene = G?.scene
  if (scene?.fog) (scene.fog as THREE.Fog).color.lerp(ZONE_FOG[zone], k)
  if (scene) (scene.background as THREE.Color)?.lerp?.(ZONE_SKY[zone].mid, k)
  MAT.sand.color.lerp(ZONE_SAND_TINT[zone], k)
  MAT.duneFar.color.lerp(zone === 2 ? new THREE.Color(0x6a6aa8) : zone === 1 ? new THREE.Color(0xe09a68) : new THREE.Color(0xdd9e4e), k)
  MAT.duneNear.color.lerp(zone === 2 ? new THREE.Color(0x7a7ab8) : zone === 1 ? new THREE.Color(0xeda87a) : new THREE.Color(0xeab25e), k)
  MAT.gold.emissiveIntensity = lerp(MAT.gold.emissiveIntensity, zone === 2 ? 1.9 : 1.2, k)
  MAT.coinCore.emissiveIntensity = lerp(MAT.coinCore.emissiveIntensity, zone === 2 ? 2.1 : 1.35, k)
  MAT.cloud.color.lerp(ZONE_CLOUD[zone], k)
  MAT.lantern.emissiveIntensity = lerp(MAT.lantern.emissiveIntensity, zone === 2 ? 2.4 : 0.35, k)
  if (sunLight) {
    sunLight.color.lerp(ZONE_SUN[zone], k)
    sunLight.intensity = lerp(sunLight.intensity, zone === 2 ? 1.25 : 2.7, k)
  }
  if (hemiLight) hemiLight.intensity = lerp(hemiLight.intensity, zone === 2 ? 0.85 : 1.5, k)
  if (sunMesh) {
    sunMesh.position.lerp(ZONE_SUN_POS[zone], k)
    MAT.sunBall.color.lerp(ZONE_SUN_BALL[zone], k)
    const s = lerp(sunMesh.scale.x, zone === 2 ? 0.62 : 1, k)
    sunMesh.scale.setScalar(s)
  }
  if (nightStars) {
    const m = nightStars.material as THREE.PointsMaterial
    m.opacity = lerp(m.opacity, zone === 2 ? 0.95 : 0, k)
  }
  if (oasisGroup) oasisGroup.position.y = lerp(oasisGroup.position.y, zone === 2 ? 0 : -7, Math.min(1, dt * 0.35))
  const cliffTarget = zone === 1 ? 15.5 : 52
  if (cliffL) cliffL.position.x = lerp(cliffL.position.x, -cliffTarget, Math.min(1, dt * 0.4))
  if (cliffR) cliffR.position.x = lerp(cliffR.position.x, cliffTarget, Math.min(1, dt * 0.4))
}

// ---- Obstacle / pickup builders (rounded, volumetric, textured) ----
function displacedRock(r: number, mat: THREE.Material): THREE.Mesh {
  const geo = new THREE.DodecahedronGeometry(r, 1)
  const pos = geo.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const s = 0.82 + Math.random() * 0.4
    pos.setXYZ(i, pos.getX(i) * s, pos.getY(i) * s * 0.82, pos.getZ(i) * s)
  }
  geo.computeVertexNormals()
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = true; m.receiveShadow = true
  return m
}
function buildOb(type: ObType): { group: THREE.Group; spin: THREE.Object3D | null } {
  const g = new THREE.Group()
  let spin: THREE.Object3D | null = null
  if (type === 'rock') {
    const main = displacedRock(rand(0.72, 0.95), MAT.rock); main.position.y = 0.42; g.add(main)
    const side = displacedRock(rand(0.34, 0.5), MAT.rockDark); side.position.set(rand(-0.8, 0.8), 0.2, rand(-0.5, 0.5)); g.add(side)
    const cap = displacedRock(0.3, MAT.rock); cap.position.set(rand(-0.3, 0.3), 0.92, rand(-0.25, 0.25)); g.add(cap)
  } else if (type === 'cactus') {
    // Saguaro: ribbed trunk, two bent arms, flower crown, spine dots
    const trunk = cyl(0.42, 0.5, 2.3, MAT.cactus, 0, 1.15, 0, 14); g.add(trunk)
    const top = sph(0.42, MAT.cactusLight, 0, 2.3, 0); top.scale.y = 0.8; g.add(top)
    for (let i = 0; i < 8; i++) { // vertical ribs
      const a = (i / 8) * Math.PI * 2
      const rib = cyl(0.055, 0.055, 2.15, MAT.cactusLight, Math.cos(a) * 0.44, 1.15, Math.sin(a) * 0.44, 6)
      rib.castShadow = false; g.add(rib)
    }
    for (const s of [-1, 1]) {
      const elbow = sph(0.3, MAT.cactus, s * 0.72, 1.25 + (s > 0 ? 0.35 : 0), 0); g.add(elbow)
      const horiz = cyl(0.26, 0.28, 0.75, MAT.cactus, s * 0.55, 1.25 + (s > 0 ? 0.35 : 0), 0, 12)
      horiz.rotation.z = Math.PI / 2; g.add(horiz)
      const up = cyl(0.24, 0.27, 0.95, MAT.cactusLight, s * 0.9, 1.75 + (s > 0 ? 0.35 : 0), 0, 12); g.add(up)
      const tip = sph(0.24, MAT.cactusLight, s * 0.9, 2.22 + (s > 0 ? 0.35 : 0), 0); tip.scale.y = 0.8; g.add(tip)
    }
    for (let i = 0; i < 5; i++) { // pink flowers
      const a = (i / 5) * Math.PI * 2
      const f = cone(0.13, 0.24, MAT.flower, Math.cos(a) * 0.26, 2.68, Math.sin(a) * 0.26, 8)
      f.castShadow = false; g.add(f)
    }
    g.add(sph(0.14, MAT.flower, 0, 2.72, 0))
  } else if (type === 'tumbleweed') {
    spin = new THREE.Group(); spin.position.y = 0.62
    const core = sph(0.55, MAT.tumble, 0, 0, 0); core.scale.set(1, 0.92, 1); spin.add(core)
    for (let i = 0; i < 7; i++) { // twiggy rings at random tilts
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rand(0.5, 0.66), 0.045, 6, 18), MAT.foxDark)
      ring.rotation.set(Math.random() * 3.14, Math.random() * 3.14, Math.random() * 3.14)
      ring.castShadow = true; spin.add(ring)
    }
    for (let i = 0; i < 10; i++) {
      const twig = cyl(0.025, 0.04, rand(0.7, 1.1), MAT.tumble, rand(-0.4, 0.4), rand(-0.35, 0.35), rand(-0.4, 0.4), 5)
      twig.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3)
      twig.castShadow = false; spin.add(twig)
    }
    g.add(spin)
  } else if (type === 'crack') {
    // Chasm crack across the whole carve line: dark pit, jagged lips.
    const pit = box(13.5, 0.3, 2.3, MAT.crackPit, 0, -0.1, 0)
    pit.castShadow = false; g.add(pit)
    for (let i = 0; i < 15; i++) {
      const x = -6.3 + i * 0.9 + rand(-0.2, 0.2)
      const lipA = displacedRock(rand(0.3, 0.52), MAT.crackLip)
      lipA.position.set(x, 0.1, -1.25 + rand(-0.18, 0.18)); lipA.scale.y = 0.55; g.add(lipA)
      const lipB = displacedRock(rand(0.3, 0.52), MAT.rock)
      lipB.position.set(x + rand(-0.3, 0.3), 0.1, 1.25 + rand(-0.18, 0.18)); lipB.scale.y = 0.55; g.add(lipB)
      const shard = box(rand(0.5, 0.9), 0.16, rand(0.4, 0.8), MAT.crackPit, x, 0.04, rand(-0.7, 0.7))
      shard.rotation.y = rand(-0.5, 0.5); shard.castShadow = false; g.add(shard)
    }
    const glow = box(13.5, 0.08, 0.5, new THREE.MeshStandardMaterial({ color: 0xff8a3c, emissive: 0xcc4400, emissiveIntensity: 0.8, roughness: 1 }), 0, 0.02, 0)
    glow.castShadow = false; g.add(glow)
  } else if (type === 'hoodoo') {
    // Hoodoo spire: stacked strata drums + cap rock (tall blocker)
    let y = 0
    const drums = 5 + Math.floor(Math.random() * 2)
    for (let i = 0; i < drums; i++) {
      const r = rand(0.62, 0.95) * (1 - i * 0.07)
      const h = rand(0.75, 1.05)
      const drum = cyl(r * 0.86, r, h, MAT.strata, rand(-0.09, 0.09), y + h / 2, rand(-0.09, 0.09), 11)
      g.add(drum)
      const bulge = sph(r * 0.94, MAT.strata, drum.position.x, y + h * 0.55, drum.position.z)
      bulge.scale.y = 0.52; g.add(bulge)
      y += h * 0.92
    }
    const cap = displacedRock(rand(0.85, 1.05), MAT.rockDark)
    cap.position.y = y + 0.42; cap.scale.y = 0.72; g.add(cap)
    const base = displacedRock(0.55, MAT.rock); base.position.set(0.85, 0.24, 0.4); g.add(base)
  } else if (type === 'dustdevil') {
    spin = new THREE.Group()
    for (let i = 0; i < 6; i++) { // stacked translucent swirl cones
      const r = 0.42 + i * 0.24
      const layer = cone(r, 0.95, i % 2 ? MAT.dust : MAT.dustCore, 0, 0.5 + i * 0.62, 0, 14)
      layer.rotation.x = Math.PI // wide end up
      layer.castShadow = false
      spin.add(layer)
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.82, 0.09, 7, 20), MAT.dustCore)
      ring.rotation.x = Math.PI / 2
      ring.position.y = 0.62 + i * 0.62
      ring.castShadow = false
      spin.add(ring)
    }
    const debris = displacedRock(0.2, MAT.rock); debris.position.set(0.9, 1.5, 0); spin.add(debris)
    const debris2 = displacedRock(0.15, MAT.tumble); debris2.position.set(-0.75, 2.6, 0.3); spin.add(debris2)
    g.add(spin)
  } else if (type === 'ramp') {
    // Natural sand ramp with striped launch face + side banks
    const face = box(3.1, 0.34, 3.6, MAT.ramp, 0, 0.72, 0)
    face.rotation.x = 0.42; g.add(face)
    const lip = cyl(0.2, 0.2, 3.1, MAT.boardStripe, 0, 1.48, -1.62, 10)
    lip.rotation.z = Math.PI / 2; g.add(lip)
    for (const s of [-1, 1]) {
      const bank = sph(1.15, MAT.duneNear, s * 1.75, 0.1, 0.2)
      bank.scale.set(0.75, 0.62, 1.7); g.add(bank)
      const flagPole = cyl(0.045, 0.045, 1.9, MAT.palmTrunk, s * 1.72, 1.15, -1.55, 7)
      g.add(flagPole)
      const flag = box(0.62, 0.36, 0.04, s > 0 ? MAT.scarf : MAT.scarfAlt, s * 1.72 + (s > 0 ? 0.34 : -0.34), 1.92, -1.55)
      flag.castShadow = false; g.add(flag)
    }
    const mound = sph(1.7, MAT.duneNear, 0, -0.55, 0.9)
    mound.scale.set(1.15, 0.55, 1.25); g.add(mound)
  } else if (type === 'coin') {
    spin = new THREE.Group()
    const halo = sph(0.92, MAT.coinHalo, 0, 0, -0.08)
    halo.scale.z = 0.4; halo.castShadow = false; spin.add(halo)
    const disc = cyl(0.54, 0.54, 0.15, MAT.gold, 0, 0, 0, 24)
    disc.rotation.x = Math.PI / 2; spin.add(disc)
    const core = sph(0.32, MAT.coinCore, 0, 0, 0.06); core.scale.z = 0.55; core.castShadow = false; spin.add(core)
    const coreB = sph(0.32, MAT.coinCore, 0, 0, -0.06); coreB.scale.z = 0.55; coreB.castShadow = false; spin.add(coreB)
    for (let i = 0; i < 8; i++) { // sun rays
      const a = (i / 8) * Math.PI * 2
      const ray = cone(0.12, 0.44, MAT.gold, Math.cos(a) * 0.74, Math.sin(a) * 0.74, 0, 7)
      ray.rotation.z = a - Math.PI / 2; ray.castShadow = false; spin.add(ray)
    }
    g.add(spin)
  } else if (type === 'magnet') {
    spin = new THREE.Group()
    const shoe = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.21, 12, 24, Math.PI), MAT.magnetRed)
    shoe.rotation.z = Math.PI; shoe.castShadow = true; spin.add(shoe)
    spin.add(box(0.42, 0.34, 0.42, MAT.magnetTip, -0.52, -0.05, 0))
    spin.add(box(0.42, 0.34, 0.42, MAT.magnetTip, 0.52, -0.05, 0))
    g.add(spin)
  } else if (type === 'shield') {
    spin = new THREE.Group()
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), MAT.shieldPickup)
    core.scale.set(0.9, 1.25, 0.9); core.castShadow = true; spin.add(core)
    const bubble = sph(0.78, MAT.shieldBubble, 0, 0, 0); bubble.castShadow = false; spin.add(bubble)
    g.add(spin)
  } else {
    spin = new THREE.Group()
    spin.add(sph(0.34, MAT.heart, -0.29, 0.21, 0)); spin.add(sph(0.34, MAT.heart, 0.29, 0.21, 0))
    const tip = cone(0.5, 0.82, MAT.heart, 0, -0.29, 0, 12)
    tip.rotation.x = Math.PI; tip.scale.z = 0.6; spin.add(tip)
    g.add(spin)
  }
  return { group: g, spin }
}
function addOb(type: ObType, x: number, y: number, z: number): void {
  const scene = G?.scene; if (!scene) return
  const built = buildOb(type)
  const ob: Ob = {
    type, group: built.group, x, y, z, prevZ: z,
    alive: true, resolved: false, phase: Math.random() * 6.28,
    driftDir: Math.random() < 0.5 ? -1 : 1, spin: built.spin,
  }
  ob.group.position.set(x, y, z)
  scene.add(ob.group)
  obs.push(ob)
}
const HAZARDS: ObType[] = ['rock', 'cactus', 'tumbleweed', 'crack', 'hoodoo', 'dustdevil']
function coinLine(x0: number, z0: number, arc = false): void {
  // Sun coins strung along a carve line (or an airborne arc over a ramp)
  const n = 5 + Math.floor(Math.random() * 3)
  const sway = rand(0.7, 1.6) * (Math.random() < 0.5 ? -1 : 1)
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const x = clamp(x0 + Math.sin(t * Math.PI * 1.15) * sway, -FIELD_HALF_X, FIELD_HALF_X)
    const y = arc ? 1.1 + Math.sin(t * Math.PI) * 2.5 : 0.95
    addOb('coin', x, y, z0 - i * 3.1)
  }
}
function spawnOb(): void {
  const easyStart = distance < 110 // first ~10s: very gentle
  const roll = Math.random()
  let type: ObType = 'coin'
  if (roll < 0.3) type = 'coin'
  else if (roll < 0.42) type = 'rock'
  else if (roll < 0.52) type = canSpawn('cactus', distance) ? 'cactus' : 'coin'
  else if (roll < 0.6) type = canSpawn('tumbleweed', distance) ? 'tumbleweed' : 'rock'
  else if (roll < 0.67) type = canSpawn('crack', distance) ? 'crack' : 'coin'
  else if (roll < 0.74) type = canSpawn('hoodoo', distance) ? 'hoodoo' : 'cactus'
  else if (roll < 0.8) type = canSpawn('dustdevil', distance) ? 'dustdevil' : 'coin'
  else if (roll < 0.89) type = 'ramp'
  else if (roll < 0.95) type = Math.random() < 0.5 ? 'magnet' : 'shield'
  else type = lives < 3 ? 'heart' : 'coin'
  if (easyStart && HAZARDS.includes(type) && Math.random() < 0.72) type = 'coin'
  // Never wall off the dune: too many hazards near spawn depth -> coins.
  const nearHazards = obs.filter((o) => o.alive && o.z < -78 && HAZARDS.includes(o.type)).length
  if (nearHazards >= 2 && HAZARDS.includes(type)) type = 'coin'
  // A crack owns its stretch: no second hazard right behind it.
  if (type !== 'crack' && HAZARDS.includes(type)
    && obs.some((o) => o.alive && o.type === 'crack' && o.z < -82)) type = 'coin'
  const x = rand(-3.7, 3.7)
  if (type === 'coin') { coinLine(x, -94); return }
  if (type === 'crack') {
    addOb('crack', 0, 0, -96)
    if (Math.random() < 0.7) coinLine(rand(-2.4, 2.4), -90, true) // reward the leap
    return
  }
  if (type === 'ramp') {
    addOb('ramp', x, 0, -96)
    coinLine(x, -102, true) // airborne coin arc past the lip
    return
  }
  if (type === 'magnet' || type === 'shield' || type === 'heart') { addOb(type, x, 1.15, -96); return }
  addOb(type, x, 0, -96)
  // Sometimes a coin line teases the safe line beside the hazard.
  if (Math.random() < 0.4) coinLine(clamp(x + (x > 0 ? -2.6 : 2.6), -4, 4), -92)
}
function removeOb(o: Ob): void {
  o.alive = false
  G?.scene.remove(o.group)
}

// ---- HUD: icons + numbers only, no floating labels ----
let scoreHud: { set(v: number): void } | null = null
let distChip: { set(t: string): void; el: HTMLElement } | null = null
let coinChip: { set(t: string): void; el: HTMLElement } | null = null
let livesChip: { set(t: string): void; el: HTMLElement } | null = null
let comboChip: { set(t: string): void; el: HTMLElement } | null = null
let toastEl: HTMLDivElement | null = null, hintEl: HTMLDivElement | null = null
let popupLayer: HTMLDivElement | null = null, flashEl: HTMLDivElement | null = null
let muteBtn: HTMLButtonElement | null = null, playAgainBtn: HTMLButtonElement | null = null
let jumpBtn: HTMLButtonElement | null = null
let bannerRef: { dismiss(): void } | null = null
let toastTimer: ReturnType<typeof setTimeout> | null = null
function buildHud(game: RemixGameLike): void {
  game.hud.root.style.position = 'fixed'; game.hud.root.style.zIndex = '10'
  const sr = game.viewport.safeRect
  scoreHud = game.hud.score({ anchor: 'top' }); scoreHud?.set(0)
  distChip = game.hud.chip('0m', { anchor: 'top-left' })
  coinChip = game.hud.chip('☀️ 0', { anchor: 'top-left' })
  livesChip = game.hud.chip('♥♥♥', { anchor: 'top-right' })
  comboChip = game.hud.chip('', { anchor: 'top-right' })
  const toastLayer = game.hud.layer('center')
  toastEl = document.createElement('div')
  const toastSize = Math.max(26, Math.min(38, Math.floor(sr.width / 14)))
  toastEl.style.cssText = `font-size:${toastSize}px;font-weight:800;color:#fff8e6;text-shadow:0 3px 12px rgba(0,0,0,.6);opacity:0;transition:opacity .25s ease-out,transform .25s ease-out;pointer-events:none;white-space:nowrap;text-align:center;transform:scale(1);`
  toastLayer.appendChild(toastEl)
  hintEl = document.createElement('div')
  hintEl.textContent = 'Drag to carve · tap to jump'
  hintEl.style.cssText = 'font-size:14px;font-weight:600;letter-spacing:.06em;color:rgba(255,255,255,.95);text-shadow:0 1px 6px rgba(0,0,0,.65);pointer-events:none;white-space:nowrap;text-align:center;animation:ddpulse 1.4s ease-in-out infinite;'
  toastLayer.appendChild(hintEl)
  const style = document.createElement('style')
  style.textContent = '@keyframes ddpulse { 0%,100% { opacity:.65; transform:scale(1);} 50% { opacity:1; transform:scale(1.05);} }'
  game.hud.root.appendChild(style)
  popupLayer = game.hud.layer('center')
  if (popupLayer) { popupLayer.style.position = 'relative'; popupLayer.style.zIndex = '11' }
  flashEl = document.createElement('div')
  flashEl.style.cssText = 'position:fixed;inset:0;background:radial-gradient(ellipse at center,transparent 45%,rgba(255,30,30,.55) 100%);opacity:0;pointer-events:none;z-index:11;transition:opacity .12s ease-out;'
  game.hud.root.appendChild(flashEl)
  muteBtn = game.hud.button('🔊', () => {
    const g = G; if (!g) return
    try {
      g.audio.setMuted(!g.audio.muted); syncMuteFromBus(g.audio.muted)
      if (muteBtn) muteBtn.textContent = g.audio.muted ? '🔇' : '🔊'
    } catch { /* silent */ }
  }, { anchor: 'bottom-right', variant: 'ghost' })
  jumpBtn = game.hud.button('⬆', () => { ensureAudio(); jumpOrTrick() }, { anchor: 'bottom', variant: 'cta' })
  if (jumpBtn) jumpBtn.style.display = 'none'
  playAgainBtn = game.hud.button('▶ Play Again', () => { G?.restart() }, { anchor: 'bottom', variant: 'cta' })
  if (playAgainBtn) playAgainBtn.style.display = 'none'
}
function showToast(text: string, ms = 1200): void {
  if (!toastEl) return
  toastEl.textContent = text; toastEl.style.opacity = '1'; toastEl.style.transform = 'scale(1.12)'
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { if (toastEl) { toastEl.style.opacity = '0'; toastEl.style.transform = 'scale(1)' } }, ms)
}
let lastPopupAt = 0
function spawnPopup(text: string, color: string): void {
  if (!popupLayer) return
  const now = performance.now()
  if (now - lastPopupAt < 260) return
  lastPopupAt = now
  const d = document.createElement('div')
  const dx = (Math.random() * 120 - 60).toFixed(0)
  d.textContent = text
  d.style.cssText = `position:absolute;left:calc(50% + ${dx}px);top:42%;transform:translate(-50%,0);font-size:26px;font-weight:900;color:${color};text-shadow:0 2px 8px rgba(0,0,0,.6);opacity:1;transition:transform .7s ease-out,opacity .7s ease-out;pointer-events:none;white-space:nowrap;z-index:11;`
  popupLayer.appendChild(d)
  requestAnimationFrame(() => { d.style.transform = 'translate(-50%,-64px) scale(1.12)'; d.style.opacity = '0' })
  setTimeout(() => d.remove(), 800)
}
function tryUnlock(key: AchKey): void {
  if (attemptedUnlocks.has(key)) return
  attemptedUnlocks.add(key)
  try {
    const g = G; if (!g) return
    const api = g.platform.achievements as unknown as
      | { isUnlocked?: (k: string) => boolean; unlock?: (k: string) => Promise<unknown> } | null | undefined
    if (!api || typeof api.unlock !== 'function') return
    if (typeof api.isUnlocked === 'function' && api.isUnlocked(key)) return
    void api.unlock(key).then((res) => {
      const r = res as { ok?: boolean; unlocked?: boolean } | null
      if (r && r.ok && r.unlocked) { showToast(`🏆 ${ACH_NAME[key]}`); sfxAch() }
    }).catch(() => { /* keep playing */ })
  } catch { /* never crash */ }
}
function updateHud(): void {
  scoreHud?.set(score)
  distChip?.set(`${Math.floor(distance)}m`)
  coinChip?.set(`☀️ ${coinsCollected}`)
  livesChip?.set(lives > 0 ? '♥'.repeat(lives) : '♥')
  if (comboChip) {
    comboChip.el.style.display = streak >= 2 && phase !== 'over' ? '' : 'none'
    if (streak >= 2) comboChip.set(`🔥 x${comboAt(streak)}`)
  }
  if (jumpBtn && phase === 'play') jumpBtn.textContent = boardY > 0.05 ? '🌀' : '⬆'
}
function checkAchievements(): void {
  if (coinsCollected >= 1) tryUnlock('first-coin')
  if (coinsCollected >= 15) tryUnlock('coin-collector')
  if (tricksLanded >= 5) tryUnlock('trick-star')
  if (distance >= 800) tryUnlock('dune-legend')
}

// ---- Gameplay ----
function jumpOrTrick(): void {
  if (phase !== 'play') return
  if (boardY <= 0.01 && vy <= 0) {
    vy = JUMP_VY; boardY = 0.02; tricksThisAir = 0; squashT = -0.18
    burst(playerX, 0.25, 0.6, 0xf2cf8e, 16, 1.8, 1.6, 0.55)
    sfxJump()
    try { G?.platform.haptic?.('light') } catch { /* ignore */ }
  } else if (spinT <= 0) {
    // Mid-air tap: spin trick. Points land only if the spin completes.
    spinT = TRICK_SPIN_S
    spinDir = lean >= 0 ? 1 : -1
    burst(playerX, boardY + 1.1, 0, 0xffffff, 12, 1.6, 1.2, 0.45)
    tone(660, 0.3, 'sine', 0.2, 0, 1320)
    try { G?.platform.haptic?.('light') } catch { /* ignore */ }
  }
  updateHud()
}
function landTrick(): void {
  tricksLanded++; tricksThisAir++
  streak++; bestStreak = Math.max(bestStreak, streak)
  const pts = trickPoints(streak)
  score += pts
  cheerT = 0.6
  for (const c of CONFETTI) burst(playerX, boardY + 1.4, 0, c, 7, 2.6, 3, 0.8)
  spawnPopup(`🌀 +${pts}`, '#ffffff')
  sfxTrick()
  try { rig.shake(0.1) } catch { /* ignore */ }
  try { G?.platform.haptic?.('medium') } catch { /* ignore */ }
  if (score > best) best = score
  checkAchievements()
  updateHud()
}
function launchRamp(): void {
  vy = RAMP_VY; boardY = Math.max(boardY, 0.1); tricksThisAir = 0; squashT = -0.26
  burst(playerX, 0.5, 0.8, 0xf2cf8e, 30, 2.6, 3, 0.7)
  burst(playerX, 1.2, 0, 0xffd23f, 14, 1.8, 2.6, 0.6)
  spawnPopup('🚀', '#ffd94d')
  sfxRamp()
  try { rig.shake(0.14) } catch { /* ignore */ }
  try { G?.platform.haptic?.('medium') } catch { /* ignore */ }
  updateHud()
}
function collectCoin(o: Ob): void {
  coinsCollected++; streak++; bestStreak = Math.max(bestStreak, streak)
  const pts = coinPoints(streak)
  score += pts
  cheerT = Math.max(cheerT, 0.35)
  burst(o.x, o.y, 0, 0xffe97a, 14, 1.7, 2.4, 0.55)
  spawnPopup(`+${pts}`, '#ffe97a')
  sfxCoin()
  if (score > best) best = score
  checkAchievements()
  updateHud()
}
function nearMiss(): void {
  streak++; bestStreak = Math.max(bestStreak, streak)
  const pts = nearMissPoints(streak)
  score += pts
  surpriseT = 0.55 // ears flatten, eyes widen — then relief
  spawnPopup(`+${pts}`, '#b8f1cc')
  burst(playerX, boardY + 0.8, 0.5, 0xffffff, 8, 1.5, 1.4, 0.4)
  sfxNear()
  if (score > best) best = score
  updateHud()
}
function hurtPlayer(): void {
  const res = applyDamage(lives, invulnT, shieldOn)
  if (res.shieldUsed) {
    shieldOn = false; invulnT = INVULN_S; dizzyT = 0.5
    if (shieldMesh) shieldMesh.visible = false
    burst(playerX, boardY + 1, 0, 0x5ae6ff, 30, 3, 3.2, 0.7)
    spawnPopup('🛡️', '#9aeaff')
    sfxShieldBreak()
    try { rig.shake(0.3) } catch { /* ignore */ }
    try { G?.platform.haptic?.('medium') } catch { /* ignore */ }
    updateHud()
    return
  }
  if (!res.hurt) return
  lives = res.lives; streak = 0; invulnT = INVULN_S; dizzyT = 1; redFlashT = 0.35; squashT = 0.22
  if (flashEl) flashEl.style.opacity = '1'
  burst(playerX, boardY + 0.9, 0, 0xff5a3c, 24, 2.6, 3.2, 0.7)
  burst(playerX, boardY + 0.3, 0.4, 0xf2cf8e, 18, 2.2, 2.2, 0.6)
  sfxHit()
  try { rig.shake(0.55) } catch { /* ignore */ }
  try { G?.platform.haptic?.('medium') } catch { /* ignore */ }
  updateHud()
  if (res.dead) endRun()
}

// Input: drag = continuous carve (high sensitivity), tap / Space / ⬆
// button = jump, tap mid-air = spin trick, arrows/AD carve while held.
// A press that does not become a drag fires jump/trick within ~120ms.
let pressX = 360, pressY = 700, lastDragX = 360, pressHeld = false
let pressStartedRun = false, draggedThisPress = false, tapFired = false
function pressDown(x: number, y: number): void {
  ensureAudio()
  pressHeld = true; pressStartedRun = false; draggedThisPress = false; tapFired = false
  pressX = x; pressY = y; lastDragX = x
  if (phase === 'menu') { pressStartedRun = true; startRun(); if (hintEl) hintEl.style.display = 'none'; return }
  if (phase === 'play') {
    if (hintEl) hintEl.style.display = 'none'
    pendingTapT = 0.12 // fires unless a drag cancels it first
  }
}
function bindInput(game: RemixGameLike): void {
  game.input.on('press', (data) => {
    try { void game.audio.unlock() } catch { /* ignore */ }
    pressDown(data.x, data.y)
  })
  game.input.on('drag', (data) => {
    if (phase !== 'play') return
    const dx = data.x - lastDragX
    lastDragX = data.x
    if (Math.abs(data.x - pressX) > 12 || Math.abs(data.y - pressY) > 18) {
      draggedThisPress = true
      pendingTapT = -1 // it is a carve, not a tap
    }
    // High sensitivity: ~165 design px of drag crosses the whole dune.
    targetX = clamp(targetX + dx * 0.058, -FIELD_HALF_X, FIELD_HALF_X)
  })
  game.input.on('release', (data) => {
    pressHeld = false
    if (pressStartedRun) { pressStartedRun = false; pendingTapT = -1; return }
    if (phase !== 'play' || draggedThisPress || tapFired) { pendingTapT = -1; return }
    const moved = Math.hypot(data.x - pressX, data.y - pressY)
    pendingTapT = -1
    if (moved > 30) return
    tapFired = true
    jumpOrTrick() // quick tap release fires immediately
  })
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase()
    if (k === ' ' || k === 'enter') {
      e.preventDefault()
      if (phase === 'menu') pressDown(360, 490)
      else if (phase === 'play') jumpOrTrick()
      return
    }
    if (k === 'r' && phase === 'over') { startRun(); return }
    if (['arrowleft', 'arrowright', 'a', 'd'].includes(k)) {
      e.preventDefault()
      if (phase === 'menu') pressDown(360, 490)
      else keyDirs.add(k)
    }
  })
  window.addEventListener('keyup', (e) => { keyDirs.delete(e.key.toLowerCase()) })
}

// Run flow
function clearField(): void {
  for (const o of obs) if (o.alive) G?.scene.remove(o.group)
  obs.length = 0
}
function resetRunState(): void {
  score = 0; lives = 3; coinsCollected = 0; tricksLanded = 0
  streak = 0; bestStreak = 0
  distance = 0; playerX = 0; targetX = 0; lean = 0; boardY = 0; vy = 0
  spinT = 0; tricksThisAir = 0; squashT = 0; keyDirs.clear()
  invulnT = 0; magnetT = 0; shieldOn = false; pendingTapT = -1
  spawnT = 1.1; gameOverSent = false
  if (shieldMesh) shieldMesh.visible = false
  clearField()
  applyZone()
}
function resetToMenu(): void {
  phase = 'menu'
  resetRunState()
  if (hintEl) hintEl.style.display = ''
  if (playAgainBtn) playAgainBtn.style.display = 'none'
  if (jumpBtn) jumpBtn.style.display = 'none'
  bannerRef?.dismiss(); bannerRef = null
  updateHud()
}
function startRun(): void {
  resetRunState()
  phase = 'play'
  if (playAgainBtn) playAgainBtn.style.display = 'none'
  if (jumpBtn) jumpBtn.style.display = ''
  bannerRef?.dismiss(); bannerRef = null
  if (hintEl) hintEl.style.display = 'none'
  ensureAudio(); sfxHorn(); showToast('🦊', 800)
  // Opening coin line straight ahead: first-session reward in seconds,
  // with the first hazards already visible up the dune (offset from the
  // coin line so the opening seconds stay gentle).
  coinLine(0, -26)
  addOb('rock', -3.1, 0, -48)
  addOb('cactus', 3.3, 0, -62)
  updateHud()
}
function endRun(): void {
  if (phase === 'over' || gameOverSent) return
  phase = 'over'; gameOverSent = true
  if (score > best) best = score
  burst(playerX, boardY + 1.2, 0, 0xff8c42, 40, 3.6, 4.4, 0.9)
  for (const c of CONFETTI) burst(playerX, boardY + 2, 0, c, 16, 3.2, 4.2, 1.15)
  sfxHit()
  const g = G
  if (g) {
    try {
      g.platform.saveState({ best })
      const saves = g.platform.saves as unknown as
        | { put?: (arg: { slot: string; data: Record<string, unknown> }) => Promise<unknown> } | null | undefined
      if (saves && typeof saves.put === 'function') void saves.put({ slot: 'main', data: { best } }).catch(() => undefined)
    } catch { /* ignore */ }
    try { bannerRef = g.hud.banner('🏁', `Score ${score} · ☀️ ${coinsCollected} · 🌀 ${tricksLanded} · ${Math.floor(distance)}m · Best ${best}`) } catch { /* ignore */ }
    try { g.gameOver(score) } catch { /* ignore */ }
  }
  if (jumpBtn) jumpBtn.style.display = 'none'
  if (playAgainBtn) playAgainBtn.style.display = ''
  updateHud()
}

// Simulation (fixed-step from createGame)
function updateSim(step: number): void {
  scheduleMusic()
  cheerT = Math.max(0, cheerT - step)
  dizzyT = Math.max(0, dizzyT - step)
  surpriseT = Math.max(0, surpriseT - step)
  squashT = squashT > 0 ? Math.max(0, squashT - step) : Math.min(0, squashT + step)
  if (redFlashT > 0) { redFlashT -= step; if (redFlashT <= 0 && flashEl) flashEl.style.opacity = '0' }
  const riding = phase === 'play' || phase === 'menu'
  const speed = phase === 'play' ? speedAt(distance) : 7.5
  if (phase === 'play') {
    distance += speed * step
    score += Math.floor(speed * step) // distance points trickle
    applyZone()
    checkAchievements()
    invulnT = Math.max(0, invulnT - step)
    magnetT = Math.max(0, magnetT - step)
    if (pendingTapT >= 0) { // tap that never became a drag
      pendingTapT -= step
      if (pendingTapT < 0 && pressHeld && !draggedThisPress && !tapFired) {
        tapFired = true; jumpOrTrick()
      }
    }
    if (keyDirs.has('arrowleft') || keyDirs.has('a')) targetX = clamp(targetX - step * 13, -FIELD_HALF_X, FIELD_HALF_X)
    if (keyDirs.has('arrowright') || keyDirs.has('d')) targetX = clamp(targetX + step * 13, -FIELD_HALF_X, FIELD_HALF_X)
    spawnT -= step
    if (spawnT <= 0) { spawnOb(); spawnT = spawnIntervalAt(distance) * rand(0.85, 1.2) }
    if (Math.floor(distance) !== lastHudDist) { lastHudDist = Math.floor(distance); updateHud() }
  }
  // Continuous carve: instant retarget, lean from steering error.
  if (phase === 'play') {
    playerX = steerStep(playerX, targetX, step, -FIELD_HALF_X, FIELD_HALF_X)
    lean += (clamp((targetX - playerX) * 0.5, -1, 1) - lean) * Math.min(1, step * 24)
  } else {
    lean *= Math.pow(0.001, step)
    playerX = Math.sin(renderTime * 0.55) * 1.1 // menu idle carve sway
    targetX = playerX
  }
  // Jump / ramp airtime + trick spin resolution
  if (phase === 'play' && (boardY > 0 || vy > 0)) {
    const air = airStep(boardY, vy, step)
    boardY = air.y; vy = air.vy
    const ts = trickStep(spinT, !air.landed && boardY > 0, step)
    spinT = ts.spinT
    if (ts.completed) landTrick()
    if (air.landed) {
      squashT = 0.2
      burst(playerX, 0.25, 0.5, 0xf2cf8e, 20, 2.2, 1.8, 0.6)
      sfxLand()
      try { G?.platform.haptic?.('light') } catch { /* ignore */ }
      updateHud()
    }
  }
  if (!riding) return
  blendZone(step)
  // Sand scroll + parallax layers
  if (sandTex) sandTex.offset.y += (speed * step) / SAND_TILE
  if (trackTex) trackTex.offset.y += (speed * step) / SAND_TILE
  for (const p of parallax) {
    p.g.position.z += speed * p.speedF * step
    if (p.g.position.z > 18) { p.g.position.z -= p.wrapZ; p.g.position.x = p.resetX() }
  }
  // Sand spray while carving hard + pressed carve trail
  sprayT -= step; trailT -= step; carveSfxT -= step
  if (phase === 'play' && boardY < 0.05 && Math.abs(lean) > 0.22) {
    if (sprayT <= 0) {
      sprayT = 0.035
      burst(playerX - Math.sign(lean) * 0.55, 0.22, 0.75, 0xf2cf8e, 4, 1.1, 2.4, 0.55)
      burst(playerX - Math.sign(lean) * 0.4, 0.15, 1.0, 0xe2ab58, 2, 0.8, 1.5, 0.45)
    }
    if (carveSfxT <= 0) { carveSfxT = 0.4; sfxCarve() }
  }
  if (trailT <= 0 && boardY < 0.05) {
    trailT = 0.055
    const slot = trailPool.find((t) => t.life <= 0)
    if (slot) {
      slot.life = 1
      slot.m.position.set(playerX, 0.02, 0.55)
      slot.m.rotation.z = -lean * 0.7
    }
  }
  for (const t of trailPool) {
    if (t.life <= 0) continue
    t.life -= step * 0.55
    t.m.position.z += speed * step
    const mat = t.m.material as THREE.MeshBasicMaterial
    mat.opacity = Math.max(0, t.life) * 0.34
    if (t.life <= 0 || t.m.position.z > 16) { t.life = 0; t.m.position.z = 99; mat.opacity = 0 }
  }
  // Night shooting stars
  if (zone === 2 && phase === 'play') {
    shootingStarT -= step
    if (shootingStarT <= 0) {
      shootingStarT = rand(3.5, 8)
      const sx = rand(-26, 26), sy = rand(17, 26)
      for (let i = 0; i < 14; i++) burst(sx - i * 0.85, sy - i * 0.34, -72, 0xffffff, 1, 0.12, 0.12, 0.9)
    }
  }
  if (phase !== 'play') return
  // Obstacles approach; each resolves exactly once crossing z=0
  // (prevZ<0<=z catches lag frames that jump past the plane).
  for (const o of obs) {
    if (!o.alive) continue
    o.prevZ = o.z
    o.z += speed * step
    if (o.type === 'tumbleweed') {
      o.x += o.driftDir * step * (1.7 + distance * 0.0012)
      if (o.x > FIELD_HALF_X + 0.6) { o.x = FIELD_HALF_X + 0.6; o.driftDir = -1 }
      if (o.x < -FIELD_HALF_X - 0.6) { o.x = -FIELD_HALF_X - 0.6; o.driftDir = 1 }
    }
    if (o.type === 'dustdevil') {
      o.x += Math.sin(renderTime * 1.35 + o.phase) * step * 2.1
      o.x = clamp(o.x, -FIELD_HALF_X - 0.4, FIELD_HALF_X + 0.4)
      if (o.z > -34 && Math.random() < 0.5) burst(o.x + rand(-0.8, 0.8), rand(0.3, 3.4), o.z, 0xe8c188, 2, 1.2, 1.6, 0.6)
    }
    if (o.type === 'coin' && magnetT > 0 && o.z > -17 && o.z < 0.5) {
      const dx = playerX - o.x, dy = boardY + 1 - o.y
      if (Math.hypot(dx, dy) < 7) {
        o.x += dx * Math.min(1, step * 5.5)
        o.y += dy * Math.min(1, step * 5.5)
      }
    } else if (o.type === 'coin' && o.z > -7 && o.z < 0.5) {
      const dx = playerX - o.x, dy = boardY + 1 - o.y
      if (Math.abs(dx) < 2.1 && Math.abs(dy) < 2.1) {
        o.x += dx * Math.min(1, step * 5)
        o.y += dy * Math.min(1, step * 5)
      }
    }
    o.group.position.x = o.x
    o.group.position.y = o.y
    o.group.position.z = o.z
    if (!o.resolved && o.prevZ < 0 && o.z >= 0 && phase === 'play') {
      o.resolved = true
      const dx = playerX - o.x
      if (o.type === 'ramp') {
        if (Math.abs(dx) < 1.65 && boardY < 0.75) launchRamp()
        else if (Math.abs(dx) < 2.4 && boardY < 0.75) nearMiss()
      } else if (HAZARDS.includes(o.type)) {
        if (obstacleHits(o.type, dx, boardY)) {
          burst(o.type === 'crack' ? playerX : o.x, boardY + 0.7, 0, 0xf2cf8e, 22, 2.6, 3, 0.65)
          hurtPlayer()
        } else if (isNearMiss(o.type, dx, boardY)) {
          nearMiss()
        }
      }
    }
    if ((o.type === 'coin' || o.type === 'heart' || o.type === 'magnet' || o.type === 'shield')
      && !o.resolved && Math.abs(o.z) < 1.25 && phase === 'play') {
      const dx = Math.abs(o.x - playerX)
      const dy = Math.abs(o.y - (boardY + 1))
      if (dx < 1.15 && dy < 1.3) {
        o.resolved = true
        if (o.type === 'coin') collectCoin(o)
        else if (o.type === 'heart') {
          lives = Math.min(3, lives + 1)
          burst(o.x, o.y, 0, 0xff5a8a, 22, 2, 3.2, 0.8)
          spawnPopup('♥', '#ffb3c9')
          sfxHeart(); updateHud()
        } else if (o.type === 'magnet') {
          magnetT = MAGNET_S
          burst(o.x, o.y, 0, 0xe63a3a, 22, 2, 3, 0.8)
          spawnPopup('🧲', '#ffb3b3')
          sfxPower(); updateHud()
        } else {
          shieldOn = true
          if (shieldMesh) shieldMesh.visible = true
          burst(o.x, o.y, 0, 0x5ae6ff, 22, 2, 3, 0.8)
          spawnPopup('🛡️', '#9aeaff')
          sfxPower(); updateHud()
        }
        removeOb(o)
        continue
      }
    }
    if (o.z > 9) removeOb(o) // watchdog despawn
  }
}

// Render: angled chase camera (roll + FOV kick), hero alive, obs animated
const camTarget = new THREE.Object3D()
camTarget.position.set(0, 1.3, -9)
const rig = shakeRig(
  followRig(camTarget, { offset: new THREE.Vector3(0, 6.9, 17.5), smoothing: 0.14, fov: 62 }),
  { maxOffset: 0.4, maxRoll: 0.05, decay: 1.9 },
)
function renderFrame(dt: number): void {
  renderTime += dt
  const speedF = phase === 'play' ? speedAt(distance) : 7.5
  camTarget.position.x = playerX * 0.58
  camTarget.position.y = 1.3 + boardY * 0.42 + Math.sin(renderTime * 2.1) * 0.1
  if (hero) {
    const bob = boardY > 0.05 ? 0 : Math.abs(Math.sin(renderTime * 7.5)) * 0.07
    hero.position.set(playerX, boardY + bob, 0)
    hero.rotation.z = -lean * 0.42 // carve lean into the turn
    hero.rotation.y = -lean * 0.55 // board points across the fall line
    hero.rotation.x = boardY > 0.05 ? clamp(vy * 0.016, -0.3, 0.34) : Math.sin(renderTime * 7.5) * 0.02
    hero.visible = !(invulnT > 0 && Math.floor(renderTime * 14) % 2 === 0)
    const sq = squashT !== 0 ? Math.sign(squashT) * Math.min(1, Math.abs(squashT) / 0.22) : 0
    hero.scale.set(0.92 * (1 + sq * 0.14), 0.92 * (1 - sq * 0.17), 0.92 * (1 + sq * 0.14))
  }
  if (heroSpin) {
    // Trick spin: full 360 roll around the board axis while spinT runs.
    heroSpin.rotation.y = spinT > 0 ? spinDir * (1 - spinT / TRICK_SPIN_S) * Math.PI * 2 : 0
  }
  if (blobShadow) {
    blobShadow.position.x = playerX
    const s = clamp(1.15 - boardY * 0.16, 0.45, 1.15)
    blobShadow.scale.set(s, s * 1.5, 1)
    MAT.blob.opacity = clamp(0.3 - boardY * 0.045, 0.1, 0.3)
  }
  if (heroHead) {
    heroHead.rotation.z = -lean * 0.35 + (dizzyT > 0 ? Math.sin(renderTime * 16) * 0.3 * dizzyT : 0)
    heroHead.rotation.y = lean * 0.4
    heroHead.position.y = 1.98 + (cheerT > 0 ? Math.abs(Math.sin(renderTime * 14)) * 0.12 : Math.sin(renderTime * 5.2) * 0.035)
  }
  const blink = Math.sin(renderTime * 1.7) > 0.985 ? 0.12 : 1
  const eyeScale = surpriseT > 0 ? 1.45 : 1
  if (eyeL) { eyeL.scale.y = blink * eyeScale; eyeL.scale.x = eyeScale }
  if (eyeR) { eyeR.scale.y = blink * eyeScale; eyeR.scale.x = eyeScale }
  // Ears: perk up with speed, flatten on surprise, flop mid-trick
  const earFlop = spinT > 0 ? Math.sin(renderTime * 26) * 0.3 : Math.sin(renderTime * 6.5) * 0.07
  const earFlat = surpriseT > 0 ? 0.55 : 0
  if (earL) earL.rotation.z = 0.12 + earFlop + earFlat - lean * 0.18
  if (earR) earR.rotation.z = -0.12 - earFlop - earFlat - lean * 0.18
  // Arms balance the carve; windmill mid-trick
  const armWave = spinT > 0 ? Math.sin(renderTime * 24) * 0.85 : Math.sin(renderTime * 5) * 0.14
  if (armL) armL.rotation.z = 0.35 + lean * 0.75 + armWave
  if (armR) armR.rotation.z = -0.35 + lean * 0.75 - armWave
  if (tailGroup) {
    tailGroup.rotation.y = Math.sin(renderTime * 4.6) * 0.22 - lean * 0.5
    tailGroup.rotation.x = boardY > 0.05 ? -0.35 : Math.sin(renderTime * 7.5) * 0.08
  }
  scarfSegs.forEach((seg, i) => {
    seg.position.x = -0.56 + Math.sin(renderTime * 10 - i * 0.85) * (0.1 + i * 0.05) - lean * i * 0.09
    seg.position.y = 1.66 - i * 0.02 + Math.sin(renderTime * 12 - i) * 0.045 + speedF * 0.005 * i
    seg.rotation.y = Math.sin(renderTime * 10 - i * 0.85) * 0.55
  })
  if (shieldMesh && shieldOn) {
    const p = 1 + Math.sin(renderTime * 5) * 0.05
    shieldMesh.scale.set(p, p, p)
  }
  for (const s of swayers) s.o.rotation.z = Math.sin(renderTime * 2.2 + s.ph) * 0.045
  for (const o of obs) {
    if (!o.alive) continue
    if (o.type === 'tumbleweed' && o.spin) {
      o.spin.rotation.x += dt * (2.2 + speedF * 0.14)
      o.spin.rotation.z -= dt * o.driftDir * 1.6
      o.spin.position.y = 0.62 + Math.abs(Math.sin(renderTime * 5.5 + o.phase)) * 0.16
    } else if (o.type === 'dustdevil' && o.spin) {
      o.spin.rotation.y += dt * 9
      o.group.rotation.z = Math.sin(renderTime * 2.4 + o.phase) * 0.07
    } else if ((o.type === 'coin' || o.type === 'heart' || o.type === 'magnet' || o.type === 'shield') && o.spin) {
      if (o.type === 'coin') o.spin.rotation.z += dt * 2.4
      else o.spin.rotation.y += dt * 3.8
      o.spin.position.y = Math.sin(renderTime * 4 + o.phase) * 0.13
      if (o.type === 'coin' && zone === 2) {
        const p = 1 + Math.sin(renderTime * 6 + o.phase) * 0.09
        o.spin.scale.set(p, p, p)
      }
    }
  }
  if (particlePoints && particlePos && particleCol) {
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i]
      if (pt.alive) {
        pt.life += dt
        if (pt.life >= pt.maxLife) { pt.alive = false; pt.y = -99 }
        else {
          pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.z += (pt.vz + speedF * 0.55) * dt
          pt.vy -= 5.2 * dt
          if (pt.y < 0.04) { pt.y = 0.04; pt.vy *= -0.3 }
        }
      }
      particlePos[i * 3] = pt.x; particlePos[i * 3 + 1] = pt.y; particlePos[i * 3 + 2] = pt.z
      particleCol[i * 3] = pt.r; particleCol[i * 3 + 1] = pt.g; particleCol[i * 3 + 2] = pt.b
    }
    particlePoints.geometry.attributes.position.needsUpdate = true
    particlePoints.geometry.attributes.color.needsUpdate = true
  }
}

// Boot
const game = await createGame({
  design: { width: 720, height: 1080 },
  camera: rig,
  fixedStep: 1 / 60,
  setup(g) {
    G = g
    try { buildWorld(g) } catch { /* HUD/menu must still show */ }
    buildHud(g); bindInput(g)
    try {
      const st = g.platform.state
      if (st && typeof st.best === 'number') best = st.best
    } catch { /* ignore */ }
    try {
      const saves = g.platform.saves as unknown as
        | { get?: (slot: string) => Promise<{ data?: Record<string, unknown> } | null> } | null | undefined
      if (saves && typeof saves.get === 'function') {
        void saves.get('main').then((slot) => {
          const b = slot?.data?.best
          if (typeof b === 'number' && b > best) { best = b; updateHud() }
        }).catch(() => undefined)
      }
    } catch { /* ignore */ }
    try {
      g.platform.onToggleMute((m) => {
        syncMuteFromBus(m)
        if (muteBtn) muteBtn.textContent = m ? '🔇' : '🔊'
      })
    } catch { /* ignore */ }
    resetToMenu()
  },
  restart() { startRun() },
  update(_g, step) { updateSim(step) },
  render(_g, dt) { renderFrame(dt) },
})
void game

;(window as unknown as { __ddState?: unknown }).__ddState = {
  get phase() { return phase },
  get score() { return score },
  get best() { return best },
  get coins() { return coinsCollected },
  get tricks() { return tricksLanded },
  get hearts() { return lives },
  get lives() { return lives },
  get combo() { return comboAt(streak) },
  get streak() { return streak },
  get distance() { return Math.floor(distance) },
  get playerX() { return playerX },
  get targetX() { return targetX },
  get boardY() { return boardY },
  get lean() { return lean },
  get shield() { return shieldOn },
  get magnetT() { return magnetT },
  get speed() { return speedAt(distance) },
  get zone() { return zone },
  get phaseZone() { return zone },
  get obstacles() { return obs.filter((o) => o.alive).length },
  get achievementsAttempted() { return [...attemptedUnlocks] },
  start() { if (phase === 'menu') startRun() },
  restart() { startRun() },
  steer(x: number) { targetX = clamp(x, -FIELD_HALF_X, FIELD_HALF_X) },
  jump() { jumpOrTrick() },
  trick() { jumpOrTrick() },
}
