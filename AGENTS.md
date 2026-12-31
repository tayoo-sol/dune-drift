# Dune Drift

Endless sandboard carver: a cute fennec fox (huge ears, fluttering
scarf, blinking eyes, reactive face) carves down a giant golden-hour
dune on a clearcoat sandboard. Drag carves CONTINUOUSLY left/right
(instant lean, sand spray, pressed carve trail); tap / Space / ⬆ =
jump, tap again mid-air = 360 spin trick (+points, combo up, only if
the spin completes before landing); striped sand ramps launch sky-high
(two tricks per flight). Sun coins strung along carve lines and
airborne arcs, near-miss bonus. Rocks from the start, saguaro cacti
(30m+), rolling tumbleweeds drifting sideways (60m+), chasm cracks
across the whole line that must be jumped (140m+), tall hoodoo spires
(240m+), wandering dust devils (360m+). Magnet + shield powerups,
rare hearts. 3 hearts, invulnerability blink, combo to x8, speed
11→28 + spawn density ramp, gentle first ~10s, phases every 400m
(Golden Dunes → Rose Canyon with strata cliff walls sliding in →
Starry Oasis Night with lanterns, oasis pools, glowing coins,
shooting stars). Built free (0 credits) as a local Remix project for
Studio "Import Game". English name/description/achievements, no "3D"
in the title.

Visibly volumetric + HD (fix for games reading flat/2D; user judged
the whole catalogue slipping 30 Dec): angled chase camera behind+above
(FOV 62, follows carve, roll via lean, shake), procedural rippled-sand
texture with bump scrolling into fog, gradient sky SHADER dome with
zone colours lerped smoothly (sky/fog/sand/light/sun/cliffs/lanterns),
rounded layered models only (elongated dune sea + near dunes, strata
cliffs/hoodoos, segmented cacti with flowers, curved palms — no flat
triangles), parallax dune/palm/cloud layers, directional soft shadows
(2048 map) + fill light + hemisphere, physical materials (clearcoat
board, metallic emissive sun coins), sand-spray + confetti particles,
carve trail, blob shadow that shrinks with height. On-screen text
near zero: HUD icons+numbers only, one tiny hint that hides on first
input, numeric popups throttled, zone = single icon toast.

Keep index.html, remix.json and the game-main.ts entry.

## Rules
- lifecycle scored. Best only via platform.saveState + platform.saves —
  NEVER browser storage (Build Security rejects).
- 4 achievements wired via platform.achievements.unlock(key):
  first-coin (1 sun coin), coin-collector (15 coins in a run),
  trick-star (5 landed spin tricks in a run), dune-legend (800m).
  No XP from custom achievements.
- HUD root fixed z-index 10, popup/flash 11, canvas no z-index.
- Music synth groove throughout (tempo rises with speed) + looping
  wind + SFX <1s + mute via host bus. Alive: scarf flutter, ear flop/
  flatten on near-miss surprise, wide eyes, cheer bounce, dizzy head,
  balancing arms (windmill mid-trick), tail sway, squash/stretch,
  shield bubble pulse, shake, haptics, red damage flash.
- Controls instant: continuous carve, exponential approach capped
  22 u/s, target retargets mid-move (buffered direction), immediate
  lean, high drag sensitivity (~165px crosses the dune), tap fires
  jump/trick within ~120ms unless it becomes a drag.
- Physics/state machine: every obstacle resolves exactly once crossing
  z=0 (prevZ<0<=z, lag-frame safe) or despawns z>9, jump/ramp airtime
  lands exactly once, trick spin completes only airborne (landing
  cancels), invulnerability 1.4s expires, shield consumed once then
  next hit resolves normally, magnet 8s expires, crack hits grounded
  at any x (must jump), run always ends at 0 hearts, restart resets.
- Playtest hook window.__ddState (phase/score/best/coins/tricks/hearts/
  combo/distance/playerX/boardY/lean/speed/zone/achievementsAttempted
  + start/restart/steer/jump/trick).
