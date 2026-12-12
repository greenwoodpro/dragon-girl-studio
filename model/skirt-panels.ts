import {
  type Bind, type P, type Vertex, PI, abs, cos, exp, joint, knot, lerp, max, min,
  groups, mix, pow, put, sin, smooth, surface, tau,
} from './mesh'
import { skirtRows, skirtBone } from '../lib/rig'

const silk = 0xfffdff
const lavender = 0xb1a4cc
const steps = 216
const square = (n: number) => n * n

// Every trim point samples the unembellished fabric's four weights, not its own radius.
function bind([x, y, z]: P): Bind {
  if (y <= skirtRows[0]) return 'Hips'
  let row = 1
  while (row < skirtRows.length - 1 && y > skirtRows[row]) row++
  const t = min(1, (y - skirtRows[row - 1]) / (skirtRows[row] - skirtRows[row - 1]))
  const bloom = pow(max(0, (y - 320) / 490), 2.8)
  const angle = 8 + Math.atan2(x - 19 * bloom, z + 53 * bloom) * 8 / tau
  const sector = Math.floor(angle)
  const pair = (i: number): [string, string, number] => [skirtBone(i, row - 1), skirtBone(i, row), t]
  return { a: pair(sector), b: pair(sector + 1), t: angle - sector }
}

function cut(u: number, v: number) {
  const opening = .007 + .292 * smooth(.18, .39, v) + .43 * smooth(.61, 1, v)
  const fall = .31 * pow(v, 5) + .47 * pow(u, 6) * smooth(.67, 1, v)
  const slit = .168 * smooth(.299,.502,v) * smooth(.933,.68,v) * (1-u)**5
  const a = -.61 + tau * u + opening * cos(PI * u) + fall + slit
  const front = smooth(-.06, .86, cos(a))
  const phi = Math.atan2(sin(a), cos(a))
  const spread = smooth(.26, .67, v)
  const relax = smooth(.23,.62,v)
  const thread = a - front * (.42 * v + .45 * v * v) * (1-.47*relax) - .074 * sin(a * 3) * v
  const grain = 12 * thread + .56 * sin(5 * thread + 1.7 * v) + .25 * sin(3 * a - 6 * v)
  const tuck = max(0, cos(grain)) ** 3
  const fold = .55 * sin(grain) - .74 * tuck + .33 * cos(7 * thread - .55) + .14 * sin(grain * 2 + .3)
  // Swags pull up at the two waist knots, then open into oblique folds along the slit.
  const sag = square((phi - .04) * 1.35)
  const garland = v * 86 + (5.1 + 19 * v) * sag - 1.55 * sin(2 * a)
  const swags = front * smooth(.012, .09, v) * smooth(.309, .126, v)
  const drape = swags * (sin(garland) - .64 * max(0, cos(garland)) ** 3)
  const bias = 17 * (phi + .54 - .89 * v ** 1.46) + .44 * sin(4 * a + 3 * v)
  const crease = front * smooth(.16, .41, v) * smooth(1, .86, v) * max(0, cos(bias)) ** 4
  const train = v ** 2.8, wave = sin(PI * v), flare = smooth(.6, 1, v)
  const seam = exp(-square(u / .115))
  const ripple = sin(16 * a + .9) + .47 * sin(9 * a - .2)
  const hem = 3.9 * ripple * smooth(.892, 1, v) + 2.5 * flare - seam * (1 - wave) * 6
  const y = 314 + 18 * cos(a + .38) * (1 - v) + (496 + hem) * v + 5 * sin(2 * a + wave) * wave
  const pinch = cos(a * 17 + v * 9) * smooth(.209, .05, v) * 1.25 * (1 - .6 * front)
  const strength = (1.5 + 5.7 * v + spread * 5.2) * (1 - .63 * swags)
  const gathers = pinch + strength * fold + drape * 2.25 - 2.2 * crease + 1.7 * smooth(.08,.21,v)
  const pool = smooth(.87, 1, v) * (9 + 6.4 * ripple)
  const r = 53 + 14 * smooth(0, .12, v) + 12 * wave + 125 * train + gathers + pool
  const d = 47 + 10 * smooth(0, .13, v) + 13 * wave + 110 * train + gathers + pool * front
  const x = r * sin(a) + 19 * train
  const z = d * cos(a) - train * 53
  const anchor: P = [x, y, z]
  // These standing folds are part of the dress pattern, not extra strips over the skirt.
  // Compress the grain at the ridge, then let the excess length fall over both valleys.
  const side = u > .5 ? -1 : 1
  const phase = tau * (2.62 * v + .17 * sin(PI * v) + .073 * side)
  const crest = side < 0 ? .943 + .013 * v : .194 - .048 * v
  const k = (u - crest) * side / (.062 - .024 * v)
  const ridge = exp(-square(k * 1.76)), skirt = exp(-square(k * 1.02))
  const hang = smooth(.17,.335,v) * smooth(1,side < 0 ? .86 : .64,v)
  const curl = phase + k * .85 + .15 * sin(2*phase)
  const reach = hang * (skirt * 6 + ridge * (8 + 3.8 * sin(curl)))
  const pleat = hang * ridge
  const frontCut = smooth(.545,.915,v) * smooth(.345,.128,u) * smooth(-.64,.17,cos(a))
  const grainX = (53+14*smooth(0,.12,v)+12*wave+125*train+pool)*sin(a)+19*train
  const slope = smooth(36,116,grainX) * frontCut
  const trainDepth = z - slope*(57 + 25*smooth(.765,1,v))
  const point: P = [x + side * (reach + 2.6 * pleat * cos(curl)) + 8*slope,
    y + pleat * (3.6 * cos(curl) + 2.6) + 2.1 * skirt * hang,
    trainDepth + reach * .64 + pleat * (6 + 4 * cos(curl))]
  const tone = .88 + (.19 * fold - .29 * tuck + .072 * cos(grain * 2 - .9)) * (1 - .84 * swags)
    + drape * .235 - .20 * crease - .21 * exp(-square((v - .049) / .053)) - .085 * smooth(.86, 1, v)
    + .115 * pleat - .37 * hang * exp(-square((abs(k)-.57)*4.4)) - .28 * pleat * max(0,-cos(curl))
  const pleating = smooth(.07,.34,v) * smooth(.956,.82,v)
  const satin = .046*cos(2*grain+1.1*sin(6*v)) - .087*max(0,cos(3*grain+.48*sin(11*v)))**5
  const tension = .112 * front * sin(4.2*phi*phi+v*72) * smooth(.49,.195,v)
  return { point, a, tone: tone + pleating*satin - tension, anchor }
}

type Panel = (u: number, v: number, relief?: number) => Vertex
function mainPanel(u: number, v: number, relief = 0): Vertex {
  const { point, a, tone, anchor } = cut(u, v)
  const [x, y, z] = point
  return [[x + relief * sin(a), y, z + relief * cos(a)], mix(lavender, silk, tone), bind(anchor)]
}

// A bias-cut flounce hangs from the high hip, rising above the opposite train.
function flounce(u: number, t: number, relief = 0): Vertex {
  const along = (153 + 62 * u) / steps
  const arch = sin(PI * u)
  const v = t * (.936 - .235 * arch ** 1.6 + .016 * sin(tau * 2 * u))
  const { point, a, tone, anchor } = cut(along, v)
  const [x, y, z] = point
  const swing = smooth(.29, 1, t) ** 1.48
  const crest = cos(5.3 * PI * u + .9 * t) + .25 * sin(10 * PI * u)
  const fullness = (1.2 * t + 51 * swing + 5.2 * crest * t) * arch ** .75
  const roll = smooth(.72, 1, t) * cos(11 * PI * u)
  const lift = 1.6 * smooth(0, .08, t) + .84 * t + relief + 2.3 * smooth(.23,.5,t)
  const p: P = [x - fullness + sin(a) * lift, y + roll * 3.6,
    z + cos(a) * lift + arch * (8 + 5*crest) * t]
  return [p, mix(lavender, silk, .56 + .38 * tone + .085 * crest - .07 * t), bind(anchor)]
}


function lining() {
  const lower: Panel = (u, t, relief = 0) => {
    const v = .79 + .21 * t, { point, a, anchor } = cut(u, v)
    const [x, y, z] = point
    const flute = 23 * tau * u + .86 * sin(8 * a) - 1.3 * t
    const reveal = smooth(.57, 1, t)
    const depth = -10 - 3.6 * t + reveal * (23 + 10 * cos(flute)) + relief
    const radius = depth * (cos(a) < 0 && depth > 0 ? .25 : 1)
    const bottom = lerp(y - 1.8, 824.8 + 4.1 * sin(flute) + 1.55 * sin(a * 12), t ** 4)
    const p: P = [x + radius * sin(a), bottom, z + radius * cos(a)]
    return [p, mix(0x9687ba, silk, .27 + .53 * t + .22 * cos(flute + .5)), bind(anchor)]
  }
  const inner: Panel = (u, t) => {
    const { point, a, anchor } = cut(u, .16 + .63 * t)
    const d = 3 + 7 * t
    return [[point[0] - d * sin(a), point[1] - 1.8 * t, point[2] - d * cos(a)],
      mix(0x9587b8, 0xc3b7dd, .59 + .28 * cos(12 * a + t) - .22 * t), bind(anchor)]
  }
  surface('Lining', steps, 31, inner)
  surface('Lining', steps, 22, lower)
  for (const edge of [0, 1]) {
    surface('Lining', 3, 50, (s, t) => {
      const v = .16 + .84 * t
      const [p, , w] = mainPanel(edge, v)
      const [q] = v < .79 ? inner(edge, (v - .16) / .63) : lower(edge, (v - .79) / .21)
      return [[lerp(p[0], q[0], s), lerp(p[1], q[1], s), lerp(p[2], q[2], s)], mix(silk, lavender, s), w]
    })
  }
  surface('Lace', steps, 2, (u, t) => {
    const [p, , w] = lower(u, .993 + .007 * t, .65)
    return [p, mix(0x75668f, silk, .32 * sin(PI * t)), w]
  })
}

function hem(panel: Panel, count: number, depth: number) {
  const band = (start: number, width: number, shade: number) => {
    surface('Lace', 4 * count, 3, (u, t) => {
      const [p, , w] = panel(u, 1 - depth * (start + width * (1 - t)), 1.45)
      return [p, mix(shade, silk, .55 * sin(PI * t) + .1 * cos(tau * count * u)), w]
    })
  }
  band(0, .0037, 0x847495)
  band(.029, .0056, 0x9f8fba)
  band(.055, .0032, 0xab9cc3)
  const repeats=Math.round(count/3)
  for(let i=0;i<repeats;i++){
    const center=(i+.5)/repeats
    for(const side of [-1,1]){
      for(const stem of [false,true])surface('Lace',2,16,(u,t)=>{
        const arch=sin(PI*t),base=stem?.065:.067
        const x=stem?.112*arch**1.5:.42*t-.036*sin(2*PI*t)
        const y=stem?.051*t:.017*arch+.015*t+.011*sin(2*PI*t)
        const width=(.011+.017*arch)*(u-.5)
        const [p,,w]=panel(center+(side*x+width)/repeats,1-depth*(base+y+.001*(u-.5)),1.73)
        return [p,mix(0xab9ac0,silk,.24+.46*u+.09*arch),w]
      })
    }
    surface('Lace',12,3,(u,t)=>{
      const a=u*tau,r=sin(t*PI)
      const [p,,w]=panel(center+.044*r*sin(a)/repeats,1-depth*(.091+.011*cos(a)*r),1.97+t*.48)
      return [p,mix(0xa297b9,silk,.13+.74*t),w]
    },true)
  }
  for (const offset of [0,.5]) {
    surface('Lace', count*12, 2, (u,t) => {
      const thread = sin(tau*(count*u+offset))
      const [p,,w] = panel(u,1-depth*(.019+.0068*thread+.0025*t),1.57)
      return [p,mix(0xc4b5d4,silk,.28+.41*sin(t*PI)),w]
    })
  }
  // The two offset scallops leave open almond shapes between the threads.
  for (const side of [-1, 1]) {
    surface('Lace', count * 8, 2, (u, t) => {
      const leaf = .5 - .5 * cos(tau * count * u)
      const v = 1 - depth * (.044 + side * .0108 * leaf + (1 - t) * .0037)
      const [p, , w] = panel(u, v, 1.7)
      return [p, mix(0x9986b6, silk, .21 + .34 * sin(PI * t)), w]
    })
  }
  surface('Lace', count * 8, 2, (u, t) => {
    const v = 1 - depth * (.055 + .012 * abs(sin(count * PI * u)) + (1 - t) * .003)
    const [p, , w] = panel(u, v, 1.68)
    return [p, mix(0xb2a2c8, silk, t * .62), w]
  })
}

function rosette(panel: Panel, u: number, v: number, size: number, stem = true) {
  const [center, , w] = panel(u, v)
  // Resolve the embroidery in the horizontal grain of the cloth, even on the rising flounce.
  const h = panel === flounce ? .026 : .006
  const du = panel(u + h, v)[0], left = panel(u - h, v)[0]
  const dv = panel(u, v + h)[0], top = panel(u, v - h)[0]
  const height = dv[1] - top[1], dy = du[1] - left[1]
  const dx = du[0] - left[0] - dy * (dv[0] - top[0]) / height
  const dz = du[2] - left[2] - dy * (dv[2] - top[2]) / height
  const width = Math.hypot(dx, dz)
  const lean = ((dv[0] - top[0]) * dx + (dv[2] - top[2]) * dz) / width
  const local = (x: number, y: number, z: number) => {
    const a = (x - y * lean / height) / width
    const b = (y - a * dy) / height
    return panel(max(.001, min(.999, u + 2 * h * a)), v + 2 * h * b, z)
  }
  knot(center, size, w, 0, 0, (x, y, z) => {
    const [p, , weights] = local(x, y, 2 + z)
    return [p, weights]
  })
  if (!stem) return
  for (const s of [-1, 1]) {
    surface('Lace', 2, 12, (k, t) => {
      const x = s * size * (.315 * sin(PI * t) - .085 * sin(tau * t)) + (k - .5) * 1.5
      const [p, , weights] = local(x, -size * (1.03 + 1.45 * t), 2)
      return [p, mix(0x9887b2, silk, .25 + .26 * sin(PI * k)), weights]
    })
    surface('Lace', 2, 15, (k, t) => {
      const [p, , weights] = local(s * size * (.33 + .87 * sin(PI * t)) + (k - .5) * 1.2, size * (.98 - 2.35 * t), 1.8)
      return [p, mix(lavender, silk, .4), weights]
    })
  }
}

function split() {
  for (const edge of [0, 1]) {
    surface('Lace', 3, 135, (u, v) => {
      const [p, , w] = mainPanel(edge ? 1 - .0038 * u : .0038 * u, v, 1.35)
      return [p, mix(0x756483, silk, .2 + .52 * sin(PI * u)), w]
    })
    surface('Lace', 2, 216, (u, t) => {
      const v = .181 + t * .805
      const swale = .003 + .009 * abs(sin(27 * PI * t)) + .0023 * u
      const [p, , w] = mainPanel(edge ? 1 - swale : swale, v, 1.49)
      return [p, mix(0xa693bf, silk, .16 + .28 * sin(PI * u)), w]
    })
  }
}

export function skirtPanels() {
  for (let i = 0; i < 8; i++) skirtRows.forEach((y, row) => {
    if (row) joint(skirtBone(i, row), 'Hips', [0, y, 0])
  })
  const bottom = surface('Satin', steps, 96, mainPanel)
  // Extend from existing vertices: a floating overlay cannot open up on a pose change.
  function extend(seam: number, columns: number, rows: number, panel: Panel) {
    const indices = groups.get('Satin')!.tri
    for (let j=1; j<=rows; j++) {
      const first = put('Satin',panel(0,j/rows))
      for(let i=1;i<=columns;i++){
        const b=seam+i,d=put('Satin',panel(i/columns,j/rows))
        indices.push(b-1,d-1,b,d-1,d,b)
      }
      seam=first
    }
  }
  extend(bottom-96*(steps+1)+153,62,72,flounce)
  extend(bottom,steps,6,(u,t) => {
    const {point:[x,y,z],a,anchor}=cut(u,1)
    const fold=1.35*(1-cos(PI*t))
    return [[x-fold*sin(a),y+1.6*sin(PI*t),z-fold*cos(a)],mix(silk,lavender,t),bind(anchor)]
  })
  lining()
  split()
  hem(mainPanel, 66, 1)
  hem(flounce, 22, 1.38)
  surface('Lace', steps, 3, (u, t) => {
    const [p, , w] = mainPanel(u, .012 * t, 1.4)
    return [p, mix(0x9788aa, silk, .32 + .48 * sin(PI * t)), w]
  })
  rosette(mainPanel, .028, .736, 14.3, false)
  rosette(mainPanel, .027, .824, 15.5, false)
  rosette(mainPanel, .065, .906, 17.5)
  for (const u of [.245, .393, .54, .664, .798, .944]) {
    rosette(mainPanel, u, .882 + .012 * cos(u * tau * 5), 16.5)
  }
  rosette(flounce, .78, .783, 17.1)
}
