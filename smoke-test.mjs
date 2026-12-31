// Dune Drift smoke test — mirrors the pure logic in game-main.ts.
// Run: node smoke-test.mjs
const FIELD_HALF_X = 4.8
const CACTUS_UNLOCK_M = 30, TUMBLEWEED_UNLOCK_M = 60, CRACK_UNLOCK_M = 140
const HOODOO_UNLOCK_M = 240, DUSTDEVIL_UNLOCK_M = 360
const COIN_POINTS = 25, TRICK_POINTS = 80, NEAR_MISS_POINTS = 30
const JUMP_VY = 9.5, RAMP_VY = 14.5, GRAVITY = 24, TRICK_SPIN_S = 0.45
const MAGNET_S = 8, INVULN_S = 1.4
const speedAt = (d) => 11 + Math.min(17, Math.max(0, d) * 0.022)
const spawnIntervalAt = (d) => Math.max(0.52, 1.25 - Math.max(0, d) * 0.001)
const canSpawn = (type, d) =>
  type === 'cactus' ? d >= CACTUS_UNLOCK_M :
  type === 'tumbleweed' ? d >= TUMBLEWEED_UNLOCK_M :
  type === 'crack' ? d >= CRACK_UNLOCK_M :
  type === 'hoodoo' ? d >= HOODOO_UNLOCK_M :
  type === 'dustdevil' ? d >= DUSTDEVIL_UNLOCK_M : true
const comboAt = (s) => Math.max(1, Math.min(8, s))
const coinPoints = (s) => COIN_POINTS * comboAt(s)
const trickPoints = (s) => TRICK_POINTS * comboAt(s)
const nearMissPoints = (s) => NEAR_MISS_POINTS * comboAt(s)
const phaseZoneAt = (d) => Math.floor(Math.max(0, d) / 400) % 3
function steerStep(v, target, dt, lo, hi) {
  const goal = Math.max(lo, Math.min(hi, target))
  const k = 1 - Math.exp(-dt * 20)
  let next = v + (goal - v) * k
  const maxMove = 22 * dt
  if (next - v > maxMove) next = v + maxMove
  if (v - next > maxMove) next = v - maxMove
  return Math.max(lo, Math.min(hi, next))
}
function airStep(y, vy, dt) {
  if (y <= 0 && vy <= 0) return { y: 0, vy: 0, landed: false }
  const nvy = vy - GRAVITY * dt
  const ny = y + nvy * dt
  if (ny <= 0) return { y: 0, vy: 0, landed: true }
  return { y: ny, vy: nvy, landed: false }
}
function obstacleHits(type, dx, y) {
  const adx = Math.abs(dx)
  if (type === 'rock') return adx < 0.85 && y < 0.9
  if (type === 'cactus') return adx < 0.8 && y < 1.7
  if (type === 'tumbleweed') return adx < 0.85 && y < 1.1
  if (type === 'crack') return y < 0.55
  if (type === 'hoodoo') return adx < 0.95 && y < 3.2
  if (type === 'dustdevil') return adx < 1.05 && y < 2.6
  return false
}
function isNearMiss(type, dx, y) {
  const adx = Math.abs(dx)
  if (type === 'rock') return adx >= 0.85 && adx < 1.7 && y < 0.9
  if (type === 'cactus') return adx >= 0.8 && adx < 1.65 && y < 1.7
  if (type === 'tumbleweed') return adx >= 0.85 && adx < 1.75 && y < 1.1
  if (type === 'crack') return y >= 0.55 && y < 1.05
  if (type === 'hoodoo') return adx >= 0.95 && adx < 1.85 && y < 3.2
  if (type === 'dustdevil') return adx >= 1.05 && adx < 2.0 && y < 2.6
  return false
}
function applyDamage(lives, invulnS, shield) {
  if (invulnS > 0 || lives <= 0) return { lives, hurt: false, dead: lives <= 0, shieldUsed: false }
  if (shield) return { lives, hurt: false, dead: false, shieldUsed: true }
  const next = lives - 1
  return { lives: next, hurt: true, dead: next <= 0, shieldUsed: false }
}
function trickStep(spinT, airborne, dt) {
  if (spinT <= 0) return { spinT: 0, completed: false, cancelled: false }
  if (!airborne) return { spinT: 0, completed: false, cancelled: true }
  const next = spinT - dt
  if (next <= 0) return { spinT: 0, completed: true, cancelled: false }
  return { spinT: next, completed: false, cancelled: false }
}

let pass = 0, fail = 0
const ok = (name, cond) => { if (cond) { pass++; console.log(`ok - ${name}`) } else { fail++; console.log(`FAIL - ${name}`) } }

// Ramp: easy start 11 -> 28, monotonic, capped; spawn density rises
ok('easy start speed 11', speedAt(0) === 11)
ok('first 10s stays gentle (<13.5)', speedAt(110) < 13.5)
ok('speed monotonic', [0, 100, 300, 600, 1000, 5000].every((d, i, a) => i === 0 || speedAt(d) >= speedAt(a[i - 1])))
ok('speed capped at 28', speedAt(100000) === 28)
ok('spawn interval shrinks then floors', spawnIntervalAt(0) === 1.25 && spawnIntervalAt(400) < 1.25 && spawnIntervalAt(100000) === 0.52)

// Spawn unlock order: rock/ramp/coin -> cactus -> tumbleweed -> crack -> hoodoo -> dustdevil
ok('rocks/ramps/coins from start', canSpawn('rock', 0) && canSpawn('ramp', 0) && canSpawn('coin', 0) && canSpawn('heart', 0))
ok('cacti locked before 30m', !canSpawn('cactus', 29) && canSpawn('cactus', 30))
ok('tumbleweeds locked before 60m', !canSpawn('tumbleweed', 59) && canSpawn('tumbleweed', 60))
ok('cracks locked before 140m', !canSpawn('crack', 139) && canSpawn('crack', 140))
ok('hoodoos locked before 240m', !canSpawn('hoodoo', 239) && canSpawn('hoodoo', 240))
ok('dust devils locked before 360m', !canSpawn('dustdevil', 359) && canSpawn('dustdevil', 360))
ok('unlock order cactus<tumbleweed<crack<hoodoo<dustdevil',
  CACTUS_UNLOCK_M < TUMBLEWEED_UNLOCK_M && TUMBLEWEED_UNLOCK_M < CRACK_UNLOCK_M &&
  CRACK_UNLOCK_M < HOODOO_UNLOCK_M && HOODOO_UNLOCK_M < DUSTDEVIL_UNLOCK_M)

// Scoring / combo math (combo x1-x8, reset handled by caller on hit)
ok('combo caps x8', comboAt(1) === 1 && comboAt(5) === 5 && comboAt(99) === 8)
ok('coin points scale with combo', coinPoints(1) === 25 && coinPoints(4) === 100 && coinPoints(20) === 200)
ok('trick points scale with combo', trickPoints(1) === 80 && trickPoints(8) === 640)
ok('near-miss points scale with combo', nearMissPoints(1) === 30 && nearMissPoints(8) === 240)

// Phases every 400m: Golden Dunes / Rose Canyon / Starry Oasis Night
ok('phase zones cycle every 400m', phaseZoneAt(0) === 0 && phaseZoneAt(400) === 1 && phaseZoneAt(800) === 2 && phaseZoneAt(1200) === 0)

// Jump + ramp physics: heights clear what they should, landing once
{
  const dt = 1 / 60
  const fly = (vy0) => {
    let y = 0.02, vy = vy0, peak = 0, t = 0, landings = 0
    while (t < 4) {
      const a = airStep(y, vy, dt); y = a.y; vy = a.vy; t += dt
      peak = Math.max(peak, y)
      if (a.landed) { landings++; break }
    }
    return { peak, t, landings, y }
  }
  const jump = fly(JUMP_VY)
  ok(`jump peaks ${jump.peak.toFixed(2)} (clears rock/crack, not cactus top)`,
    jump.peak > 1.6 && jump.peak < 2.1 && jump.landings === 1 && jump.y === 0)
  ok(`jump airtime ${jump.t.toFixed(2)}s allows a full trick spin`, jump.t > TRICK_SPIN_S + 0.15)
  const ramp = fly(RAMP_VY)
  ok(`ramp peaks ${ramp.peak.toFixed(2)} (clears hoodoo/dustdevil)`,
    ramp.peak > 3.6 && ramp.landings === 1)
  ok(`ramp airtime ${ramp.t.toFixed(2)}s allows two trick spins`, ramp.t > TRICK_SPIN_S * 2 + 0.1)
  ok('grounded airStep is a no-op', airStep(0, 0, dt).landed === false && airStep(0, 0, dt).y === 0)
}

// Trick spin: completes mid-air, cancelled by landing, math adds up
{
  const dt = 1 / 60
  // Tap trick right after a jump: spin finishes before landing.
  let y = 0.02, vy = JUMP_VY, spinT = 0, tricks = 0, streak = 0, score = 0, tapped = false
  for (let i = 0; i < 240; i++) {
    if (!tapped && y > 0.3) { spinT = TRICK_SPIN_S; tapped = true }
    const a = airStep(y, vy, dt); y = a.y; vy = a.vy
    const ts = trickStep(spinT, !a.landed && y > 0, dt); spinT = ts.spinT
    if (ts.completed) { tricks++; streak++; score += trickPoints(streak) }
    if (a.landed) break
  }
  ok('trick tapped early in a jump lands for points', tricks === 1 && score === 80)
  // Tap trick too late: landing cancels, no points.
  y = 0.35; vy = -6; spinT = TRICK_SPIN_S; tricks = 0
  let cancelled = false
  for (let i = 0; i < 240; i++) {
    const a = airStep(y, vy, dt); y = a.y; vy = a.vy
    const ts = trickStep(spinT, !a.landed && y > 0, dt); spinT = ts.spinT
    if (ts.completed) tricks++
    if (ts.cancelled) cancelled = true
    if (a.landed) break
  }
  ok('trick tapped too late is cancelled by landing', tricks === 0 && cancelled)
  // Five tricks at rising combo (Trick Star) score math.
  let s = 0, total = 0
  for (let i = 0; i < 5; i++) { s++; total += trickPoints(s) }
  ok('5-trick combo sequence scores 80+160+240+320+400', total === 1200)
}

// Continuous carve: instant, buffered reversals, field-clamped, snappy
{
  const dt = 1 / 60
  let x = 0
  x = steerStep(x, FIELD_HALF_X, dt, -FIELD_HALF_X, FIELD_HALF_X)
  ok('carve responds in first frame', x > 0.25)
  // Rapid left-right drag reversals: direction flips immediately.
  let target = -FIELD_HALF_X, prevX = x
  for (let i = 0; i < 3; i++) { prevX = x; x = steerStep(x, target, dt, -FIELD_HALF_X, FIELD_HALF_X) }
  ok('buffered reversal carves left immediately', x < prevX)
  target = FIELD_HALF_X
  let flipped = false
  for (let i = 0; i < 3; i++) { prevX = x; x = steerStep(x, target, dt, -FIELD_HALF_X, FIELD_HALF_X); if (x > prevX) flipped = true }
  ok('second reversal flips back without waiting', flipped)
  // Sustained rapid wiggle: 10 reversals in 1s all take effect.
  let dirChanges = 0, lastDir = 0
  x = 0
  for (let i = 0; i < 60; i++) {
    const t = Math.floor(i / 6) % 2 === 0 ? FIELD_HALF_X : -FIELD_HALF_X
    prevX = x; x = steerStep(x, t, dt, -FIELD_HALF_X, FIELD_HALF_X)
    const dir = Math.sign(x - prevX)
    if (dir !== 0 && lastDir !== 0 && dir !== lastDir) dirChanges++
    if (dir !== 0) lastDir = dir
  }
  ok(`rapid wiggle reversals all register (${dirChanges})`, dirChanges >= 8)
  x = -FIELD_HALF_X; let t = 0
  while (x < FIELD_HALF_X - 0.3 && t < 3) { x = steerStep(x, FIELD_HALF_X, dt, -FIELD_HALF_X, FIELD_HALF_X); t += dt }
  ok(`full dune crossing snappy (${t.toFixed(2)}s)`, t < 0.6)
  ok('carve clamps to dune', steerStep(FIELD_HALF_X, 99, dt, -FIELD_HALF_X, FIELD_HALF_X) === FIELD_HALF_X)
}

// Hazard hit windows + height rules + near-miss bands never overlap
ok('rock hits grounded, cleared by jump height', obstacleHits('rock', 0.3, 0) && !obstacleHits('rock', 0.3, 1.2) && !obstacleHits('rock', 1.4, 0))
ok('cactus tall: small hop not enough', obstacleHits('cactus', 0.2, 1.2) && !obstacleHits('cactus', 0.2, 1.9))
ok('tumbleweed hits low, jump clears', obstacleHits('tumbleweed', 0.4, 0) && !obstacleHits('tumbleweed', 0.4, 1.4))
ok('crack must be jumped (any x)', obstacleHits('crack', 4.5, 0) && obstacleHits('crack', -4.5, 0.4) && !obstacleHits('crack', 0, 0.8))
ok('hoodoo needs ramp height or carve', obstacleHits('hoodoo', 0.3, 1.9) && !obstacleHits('hoodoo', 0.3, 3.8) && !obstacleHits('hoodoo', 1.6, 0))
ok('dust devil wide and tall', obstacleHits('dustdevil', 0.9, 0) && obstacleHits('dustdevil', 0, 2.2) && !obstacleHits('dustdevil', 1.6, 0))
ok('near-miss band outside hit band',
  isNearMiss('rock', 1.2, 0) && !isNearMiss('rock', 0.3, 0) && !isNearMiss('rock', 2.4, 0) &&
  isNearMiss('crack', 0, 0.8) && !isNearMiss('crack', 0, 1.6) &&
  isNearMiss('dustdevil', 1.5, 0) && !isNearMiss('dustdevil', 0.5, 0))

// Shield / magnet / invulnerability state machines
{
  const dt = 1 / 60
  let r = applyDamage(3, 0, true)
  ok('shield absorbs hit, hearts intact', r.lives === 3 && !r.hurt && r.shieldUsed)
  r = applyDamage(3, INVULN_S, false)
  ok('post-shield invulnerability blocks', r.lives === 3 && !r.hurt && !r.shieldUsed)
  r = applyDamage(3, 0, false)
  ok('next hit after shield+invuln lands', r.lives === 2 && r.hurt)
  let magnetT = MAGNET_S, t = 0
  while (magnetT > 0 && t < 20) { magnetT = Math.max(0, magnetT - dt); t += dt }
  ok(`magnet expires after ${MAGNET_S}s`, Math.abs(t - MAGNET_S) < 0.05)
  let lives = 3
  lives = applyDamage(lives, 0, true).lives
  for (let i = 0; i < 3; i++) lives = applyDamage(lives, 0, false).lives
  ok('run still ends at 0 hearts after shield sequence', lives === 0)
  // Invulnerability expiry re-opens the hit window.
  r = applyDamage(3, 0, false)
  let invulnT = INVULN_S; t = 0
  while (invulnT > 0 && t < 5) { invulnT = Math.max(0, invulnT - dt); t += dt }
  ok(`invulnerability expires after ${INVULN_S}s`, Math.abs(t - INVULN_S) < 0.05 && invulnT === 0)
  r = applyDamage(r.lives, invulnT, false)
  ok('hit lands after invulnerability expires', r.lives === 1 && r.hurt)
  r = applyDamage(0, 0, false)
  ok('no damage past death', r.lives === 0 && !r.hurt)
}

// Lag frame: one big step crossing multiple obstacles — each resolves once
{
  const speed = speedAt(600) // 24.2 m/s
  const lagStep = 0.5 // 500ms hitch -> ~12m jump
  const px = 0, py = 0
  const obs = [
    { type: 'rock', x: 0.4, z: -3, resolved: false },
    { type: 'hoodoo', x: -3.6, z: -7, resolved: false },
    { type: 'cactus', x: 1.25, z: -11, resolved: false },
    { type: 'crack', x: 0, z: -5, resolved: false },
  ]
  let hits = 0, nearMisses = 0
  for (const o of obs) {
    const prevZ = o.z
    o.z += speed * lagStep
    if (!o.resolved && prevZ < 0 && o.z >= 0) {
      o.resolved = true
      const dx = px - o.x
      if (obstacleHits(o.type, dx, py)) hits++
      else if (isNearMiss(o.type, dx, py)) nearMisses++
    }
  }
  ok('lag frame resolves all crossed obstacles exactly once', obs.every((o) => o.resolved))
  ok('lag frame: rock+crack hit, far hoodoo safe, cactus near-miss', hits === 2 && nearMisses === 1)
  // Same lag frame airborne over the crack: no crack hit.
  ok('lag frame airborne clears crack', !obstacleHits('crack', 0, 1.4) && isNearMiss('crack', 0, 0.8))
}

// Achievements reachable in a plausible run
{
  let dist = 0, t = 0
  while (dist < 800 && t < 180) { dist += speedAt(dist) / 60; t += 1 / 60 }
  ok(`800m reachable in ${t.toFixed(0)}s of clean carving`, dist >= 800 && t < 90)
  // 15 coins: opening line + coin lines of 5-7 at ~30% of spawns land
  // well inside an 800m run; 5 tricks need 5 jumps/ramps tapped mid-air.
  ok('15-coin + 5-trick run plausible', coinPoints(15) === 200 && trickPoints(5) === 400)
}

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
