// ThemeCAD theme module for Arithmetic Dynamics — open in https://pcad.cognotik.com/
// or solve directly with: npm run solve:theme
export default {
  project: 'Arithmetic Dynamics',

  output: {
    css: 'tokens.css',
    manifest: 'themes.js',
    prefix: 'color-',
    format: 'oklch',
    scope: ':root',
    switchMode: ['attribute'],
    defaultTheme: 'mainMenu',
    fallback: false,
  },

  pcad: `space oklab
units none deg
gamut srgb

var stepL      = 0.055 locked
var hoverStep  = 0.07  locked
var textL      = 0.94  locked
var mutedL     = 0.74  locked
var borderL    = 0.58  locked
var accentDH   = 56    locked
var accentC    = 0.14  locked
var accentL    = 0.74  locked
var onBrandL   = 0.14  locked
var onAccentL  = 0.14  locked
var statusL    = 0.78  locked
var tileBgL    = 0.96  locked
var tileBgC    = 0.025 locked
var tileTextL  = 0.22  locked
var opAddL     = 0.58  locked
var opMulL     = 0.58  locked
var onOpL      = 0.98  locked
var onStatusL  = 0.18  locked

# orientation references (not exported)
point readingGray at oklch(86% 0.02 260)  orientation
point dangerRef   at oklch(76% 0.16 25)   orientation
point warningRef  at oklch(82% 0.14 84)   orientation
point successRef  at oklch(80% 0.14 148)  orientation
point opAddRef    at oklch(58% 0.15 252)  orientation
point opMulRef    at oklch(58% 0.17 352)  orientation

# 14 Core UI Tokens (canvas & brand are anchors per theme)
point canvas      at oklch(16% 0.02 266)  anchor
point brand       at oklch(72% 0.14 252)  anchor
point surface1    at oklch(21.5% 0.02 272) derived
point surface2    at oklch(27% 0.02 278)  derived
point text        at oklch(94% 0.02 260)  derived
point textMuted   at oklch(74% 0.02 260)  derived
point border      at oklch(58% 0.04 252)  derived
point brandHover  at oklch(79% 0.12 252)  derived
point accent      at oklch(74% 0.14 308)  derived
point onAccent    at oklch(14% 0.02 308)  derived
point link        at oklch(72% 0.14 252)  derived
point success     at oklch(78% 0.14 148)  derived
point warning     at oklch(78% 0.14 84)   derived
point danger      at oklch(74% 0.15 25)   derived

# Game-specific Arithmetic Dynamics tokens
point onBrand     at oklch(14% 0.02 252)  derived
point tileBg      at oklch(96% 0.025 266) derived
point tileText    at oklch(22% 0.05 266)  derived
point opAdd       at oklch(58% 0.15 252)  derived
point opMul       at oklch(58% 0.17 352)  derived
point onOpAdd     at oklch(98% 0.01 252)  derived
point onOpMul     at oklch(98% 0.01 352)  derived
point onSuccess   at oklch(18% 0.03 148)  derived
point onWarning   at oklch(18% 0.04 84)   derived

# strict sRGB gamut enforcement on all derived tokens
gamut surface1   <= 0 weight 30
gamut surface2   <= 0 weight 30
gamut text       <= 0 weight 30
gamut textMuted  <= 0 weight 30
gamut border     <= 0 weight 30
gamut brandHover <= 0 weight 30
gamut accent     <= 0 weight 30
gamut onAccent   <= 0 weight 30
gamut link       <= 0 weight 30
gamut success    <= 0 weight 30
gamut warning    <= 0 weight 30
gamut danger     <= 0 weight 30
gamut onBrand    <= 0 weight 30
gamut tileBg     <= 0 weight 30
gamut tileText   <= 0 weight 30
gamut opAdd      <= 0 weight 30
gamut opMul      <= 0 weight 30
gamut onOpAdd    <= 0 weight 30
gamut onOpMul    <= 0 weight 30
gamut onSuccess  <= 0 weight 30
gamut onWarning  <= 0 weight 30

# surface ramp
dL canvas surface1   = stepL weight 2.5
dL surface1 surface2 = stepL weight 2.5
distance canvas surface1   >= 0.045 weight 5
distance surface1 surface2 >= 0.045 weight 5
dH canvas surface1   = 6 weight 0.5
dH surface1 surface2 = 6 weight 0.5
lock C canvas surface1 surface2 weight 1.2

# reading family
lock H readingGray text textMuted
lock C readingGray text textMuted weight 1.5
L text      = textL  weight 0.3
L textMuted = mutedL weight 0.3
contrast text canvas        >= 7   weight 5
contrast text surface1      >= 5.5 weight 4
contrast text surface2      >= 4.5 weight 4
contrast textMuted canvas   >= 4.5 weight 4
contrast textMuted surface1 >= 4   weight 3
contrast textMuted surface2 >= 3.5 weight 3

# borders
lock H brand border weight 1.2
C border = 0.05 weight 1.0
L border = borderL weight 0.3
contrast border canvas >= 3 weight 3

# brandHover, onBrand, link
dL brand brandHover = hoverStep weight 1.5
lock H brand brandHover weight 2
lock C brand brandHover weight 0.5
contrast brandHover canvas >= 4.5 weight 4

lock H brand onBrand weight 0.4
C onBrand = 0.015 weight 1.5
L onBrand = onBrandL weight 0.4
contrast onBrand brand >= 4.5 weight 5

lock H brand link weight 2
lock L brand link weight 0.5
lock C brand link weight 0.5
contrast link canvas   >= 4.5 weight 4
contrast link surface1 >= 4   weight 3

# accent & onAccent
dH brand accent = accentDH weight 2
L accent = accentL weight 0.4
C accent = accentC weight 2
contrast accent canvas >= 4.5 weight 4

lock H accent onAccent weight 0.4
C onAccent = 0.015 weight 1.5
L onAccent = onAccentL weight 0.4
contrast onAccent accent >= 4.5 weight 5

# semantic status tokens
lock H successRef success
L success = statusL weight 0.4
C success = 0.14 weight 2
contrast success canvas >= 4.5 weight 4

lock H success onSuccess weight 0.4
C onSuccess = 0.02 weight 1.5
L onSuccess = onStatusL weight 0.4
contrast onSuccess success >= 4.5 weight 5

lock H warningRef warning
L warning = statusL weight 0.4
C warning = 0.13 weight 2
contrast warning canvas >= 4.5 weight 4

lock H warning onWarning weight 0.4
C onWarning = 0.03 weight 1.5
L onWarning = onStatusL weight 0.4
contrast onWarning warning >= 4.5 weight 5

lock H dangerRef danger
L danger = statusL weight 0.4
C danger = 0.15 weight 2
contrast danger canvas >= 4.5 weight 4

# Arithmetic Dynamics tile tokens
lock H canvas tileBg weight 0.6
L tileBg = tileBgL weight 1.5
C tileBg = tileBgC weight 2
lock H canvas tileText weight 0.6
L tileText = tileTextL weight 0.5
C tileText = 0.05 weight 1.2
contrast tileText tileBg >= 7 weight 5

# Operator tile tokens (+ / - and x / div)
lock H opAddRef opAdd
L opAdd = opAddL weight 0.5
C opAdd = 0.15 weight 2
lock H opAdd onOpAdd weight 0.4
C onOpAdd = 0.01 weight 1.5
L onOpAdd = onOpL weight 0.5
contrast onOpAdd opAdd >= 4.5 weight 5

lock H opMulRef opMul
L opMul = opMulL weight 0.5
C opMul = 0.17 weight 2
lock H opMul onOpMul weight 0.4
C onOpMul = 0.01 weight 1.5
L onOpMul = onOpL weight 0.5
contrast onOpMul opMul >= 4.5 weight 5

# =========================================================================
# 8 CANONICAL CORE THEMES
# =========================================================================

theme mainMenu {
  canvas      at oklch(16% 0.02 266)
  brand       at oklch(72% 0.14 252)
  readingGray at oklch(86% 0.02 260)
}

theme newGame {
  var stepL      = -0.048
  var hoverStep  = -0.07
  var textL      = 0.22
  var mutedL     = 0.44
  var borderL    = 0.56
  var accentDH   = 52
  var accentC    = 0.15
  var accentL    = 0.48
  var onBrandL   = 0.98
  var onAccentL  = 0.98
  var statusL    = 0.46
  var tileBgL    = 0.99
  var tileBgC    = 0.008
  var tileTextL  = 0.20
  var opAddL     = 0.48
  var opMulL     = 0.48
  var onOpL      = 0.98
  var onStatusL  = 0.98
  canvas      at oklch(97% 0.01 250)
  brand       at oklch(48% 0.16 256)
  readingGray at oklch(28% 0.02 255)
  surface1    at oklch(92% 0.01 256)
  surface2    at oklch(87% 0.01 262)
  text        at oklch(22% 0.02 255)
  textMuted   at oklch(44% 0.02 255)
  border      at oklch(56% 0.04 256)
  brandHover  at oklch(41% 0.15 256)
  accent      at oklch(48% 0.15 308)
  onAccent    at oklch(98% 0.01 308)
  onBrand     at oklch(98% 0.01 256)
  link        at oklch(48% 0.16 256)
  success     at oklch(46% 0.14 148)
  warning     at oklch(48% 0.12 84)
  danger      at oklch(48% 0.15 25)
  onSuccess   at oklch(98% 0.01 148)
  onWarning   at oklch(98% 0.01 84)
  tileBg      at oklch(99% 0.008 250)
  tileText    at oklch(20% 0.04 250)
  opAdd       at oklch(48% 0.15 252)
  opMul       at oklch(48% 0.17 352)
  onOpAdd     at oklch(98% 0.01 252)
  onOpMul     at oklch(98% 0.01 352)
}

theme hardcoreMode {
  var stepL      = 0.06
  var hoverStep  = 0.06
  var textL      = 0.98
  var mutedL     = 0.84
  var borderL    = 0.74
  var accentDH   = 115
  var accentC    = 0.14
  var accentL    = 0.84
  var onBrandL   = 0.10
  var onAccentL  = 0.10
  var statusL    = 0.84
  var tileBgL    = 0.98
  var tileBgC    = 0.004
  var tileTextL  = 0.10
  var opAddL     = 0.76
  var opMulL     = 0.74
  var onOpL      = 0.10
  var onStatusL  = 0.10
  canvas      at oklch(8% 0.004 260)
  brand       at oklch(88% 0.15 95)
  readingGray at oklch(96% 0.004 260)
  surface1    at oklch(14% 0.004 266)
  surface2    at oklch(20% 0.004 272)
  text        at oklch(98% 0.004 260)
  textMuted   at oklch(84% 0.004 260)
  border      at oklch(74% 0.05 95)
  brandHover  at oklch(94% 0.11 95)
  accent      at oklch(84% 0.14 210)
  onAccent    at oklch(10% 0.01 210)
  onBrand     at oklch(10% 0.01 95)
  link        at oklch(88% 0.15 95)
  success     at oklch(84% 0.14 148)
  warning     at oklch(86% 0.14 84)
  danger      at oklch(80% 0.15 25)
  onSuccess   at oklch(10% 0.01 148)
  onWarning   at oklch(10% 0.01 84)
  tileBg      at oklch(98% 0.004 260)
  tileText    at oklch(10% 0.01 260)
  opAdd       at oklch(76% 0.14 252)
  opMul       at oklch(74% 0.16 352)
  onOpAdd     at oklch(10% 0.01 252)
  onOpMul     at oklch(10% 0.01 352)
}

theme synthwave {
  var stepL      = 0.06
  var hoverStep  = 0.06
  var accentDH   = -150
  var accentC    = 0.13
  var accentL    = 0.82
  var onBrandL   = 0.14
  var onAccentL  = 0.14
  canvas      at oklch(22% 0.09 295)
  brand       at oklch(74% 0.17 345)
  readingGray at oklch(88% 0.03 305)
  surface1    at oklch(28% 0.09 301)
  surface2    at oklch(34% 0.09 307)
  text        at oklch(95% 0.03 305)
  textMuted   at oklch(78% 0.03 305)
  border      at oklch(66% 0.06 345)
  brandHover  at oklch(80% 0.14 345)
  accent      at oklch(82% 0.13 195)
  onAccent    at oklch(14% 0.02 195)
  onBrand     at oklch(14% 0.02 345)
  link        at oklch(74% 0.17 345)
  tileBg      at oklch(96% 0.025 295)
  tileText    at oklch(24% 0.08 295)
}

theme hydroZone {
  var stepL      = 0.06
  var hoverStep  = 0.06
  var accentDH   = -118
  var accentC    = 0.14
  var accentL    = 0.82
  var onBrandL   = 0.14
  var onAccentL  = 0.14
  canvas      at oklch(23% 0.08 254)
  brand       at oklch(80% 0.13 198)
  readingGray at oklch(88% 0.03 230)
  surface1    at oklch(29% 0.08 260)
  surface2    at oklch(35% 0.08 266)
  text        at oklch(95% 0.03 230)
  textMuted   at oklch(80% 0.03 230)
  border      at oklch(66% 0.06 198)
  brandHover  at oklch(86% 0.10 198)
  accent      at oklch(82% 0.14 80)
  onAccent    at oklch(14% 0.02 80)
  onBrand     at oklch(14% 0.02 198)
  link        at oklch(80% 0.13 198)
  tileBg      at oklch(96% 0.025 254)
  tileText    at oklch(22% 0.06 254)
}

theme jungleBiome {
  var stepL      = 0.06
  var hoverStep  = 0.06
  var accentDH   = 165
  var accentC    = 0.14
  var accentL    = 0.78
  var onBrandL   = 0.14
  var onAccentL  = 0.14
  canvas      at oklch(23% 0.06 162)
  brand       at oklch(80% 0.15 134)
  readingGray at oklch(88% 0.03 150)
  surface1    at oklch(29% 0.06 168)
  surface2    at oklch(35% 0.06 174)
  text        at oklch(95% 0.03 150)
  textMuted   at oklch(80% 0.03 150)
  border      at oklch(66% 0.06 134)
  brandHover  at oklch(86% 0.12 134)
  accent      at oklch(78% 0.14 299)
  onAccent    at oklch(14% 0.02 299)
  onBrand     at oklch(14% 0.02 134)
  link        at oklch(80% 0.15 134)
  tileBg      at oklch(96% 0.025 162)
  tileText    at oklch(22% 0.05 162)
}

theme questLog {
  var stepL      = -0.05
  var hoverStep  = -0.07
  var textL      = 0.22
  var mutedL     = 0.42
  var borderL    = 0.50
  var accentDH   = 165
  var accentC    = 0.12
  var accentL    = 0.44
  var onBrandL   = 0.98
  var onAccentL  = 0.98
  var statusL    = 0.45
  var tileBgL    = 0.98
  var tileBgC    = 0.02
  var tileTextL  = 0.22
  var opAddL     = 0.46
  var opMulL     = 0.46
  var onOpL      = 0.98
  var onStatusL  = 0.98
  canvas      at oklch(93% 0.04 68)
  brand       at oklch(46% 0.14 32)
  readingGray at oklch(28% 0.03 50)
  surface1    at oklch(88% 0.04 74)
  surface2    at oklch(83% 0.04 80)
  text        at oklch(22% 0.03 50)
  textMuted   at oklch(42% 0.03 50)
  border      at oklch(50% 0.05 32)
  brandHover  at oklch(39% 0.13 32)
  accent      at oklch(44% 0.12 197)
  onAccent    at oklch(98% 0.01 197)
  onBrand     at oklch(98% 0.01 32)
  link        at oklch(46% 0.14 32)
  success     at oklch(45% 0.13 148)
  warning     at oklch(46% 0.11 84)
  danger      at oklch(46% 0.15 25)
  onSuccess   at oklch(98% 0.01 148)
  onWarning   at oklch(98% 0.01 84)
  tileBg      at oklch(98% 0.02 68)
  tileText    at oklch(22% 0.04 68)
  opAdd       at oklch(46% 0.15 252)
  opMul       at oklch(46% 0.16 352)
  onOpAdd     at oklch(98% 0.01 252)
  onOpMul     at oklch(98% 0.01 352)
}

theme powerUp {
  var stepL      = -0.05
  var hoverStep  = -0.07
  var textL      = 0.22
  var mutedL     = 0.42
  var borderL    = 0.50
  var accentDH   = 165
  var accentC    = 0.14
  var accentL    = 0.46
  var onBrandL   = 0.98
  var onAccentL  = 0.98
  var statusL    = 0.45
  var tileBgL    = 0.98
  var tileBgC    = 0.018
  var tileTextL  = 0.20
  var opAddL     = 0.46
  var opMulL     = 0.46
  var onOpL      = 0.98
  var onStatusL  = 0.98
  canvas      at oklch(94% 0.038 140)
  brand       at oklch(44% 0.13 152)
  readingGray at oklch(28% 0.03 142)
  surface1    at oklch(89% 0.038 146)
  surface2    at oklch(84% 0.038 152)
  text        at oklch(22% 0.03 142)
  textMuted   at oklch(42% 0.03 142)
  border      at oklch(50% 0.05 152)
  brandHover  at oklch(37% 0.12 152)
  accent      at oklch(46% 0.14 317)
  onAccent    at oklch(98% 0.01 317)
  onBrand     at oklch(98% 0.01 152)
  link        at oklch(44% 0.13 152)
  success     at oklch(45% 0.13 148)
  warning     at oklch(46% 0.11 84)
  danger      at oklch(46% 0.15 25)
  onSuccess   at oklch(98% 0.01 148)
  onWarning   at oklch(98% 0.01 84)
  tileBg      at oklch(98% 0.018 140)
  tileText    at oklch(20% 0.04 140)
  opAdd       at oklch(46% 0.15 252)
  opMul       at oklch(46% 0.16 352)
  onOpAdd     at oklch(98% 0.01 252)
  onOpMul     at oklch(98% 0.01 352)
}

solver gauss-newton iterations 250 tolerance 1e-6`,

  preview: {
    html: `<h2>Arithmetic Dynamics</h2>
<p>HUD body text on <code>canvas</code>. <span class="muted">Muted label.</span></p>
<div class="card"><b>surface1</b><div class="card"><b>surface2</b></div></div>
<p><span class="btn">Undo</span> <span class="badge">Radial</span> <span class="tile">12</span> <span class="op-add">+</span> <span class="op-mul">×</span></p>`,
    css: `body { margin: 0; padding: 20px; font: 14px/1.5 system-ui, sans-serif; background: var(--color-canvas); color: var(--color-text); }
.muted { color: var(--color-text-muted); }
.card { background: var(--color-surface-1); border: 1px solid var(--color-border); border-radius: 8px; padding: 12px; margin: 12px 0; }
.card .card { background: var(--color-surface-2); }
.btn { display: inline-block; background: var(--color-brand); color: var(--color-on-brand); border-radius: 6px; padding: 6px 12px; font-weight: 700; }
.badge { display: inline-block; background: var(--color-accent); color: var(--color-on-accent); border-radius: 6px; padding: 6px 12px; font-weight: 700; }
.tile { display: inline-block; background: var(--color-tile-bg); color: var(--color-tile-text); border-radius: 6px; padding: 6px 12px; font-weight: 900; }
.op-add { display: inline-block; background: var(--color-op-add); color: var(--color-on-op-add); border-radius: 6px; padding: 6px 12px; font-weight: 900; }
.op-mul { display: inline-block; background: var(--color-op-mul); color: var(--color-on-op-mul); border-radius: 6px; padding: 6px 12px; font-weight: 900; }`,
  },
};
