import {
  type Bind, type P, PI, tau, sin, cos, abs, min, max, lerp, smooth, mix,
  bead, cord, jewel, tassel, knot, spline, surface, groups, put,
} from './mesh'
import { floorLine } from '../lib/rig'

export const ankleSegments = 72
const silk = 0xfffcff, silver = 0xa295b4
const heelCenter = -8.5, heelRadius = 3.75
// One half of the last, from the centre of the vamp to the heel counter.
const opening = spline([
  [0,810,53], [6.4,810.8,51.7], [12,811,47], [14.9,808,40],
  [14,802,33], [12.9,796,26], [12.2,789,19], [12,781.5,11],
  [12.3,774.5,3.2], [12.9,768,-4.1], [11.6,762,-10], [7.3,758,-14], [0,756.6,-15.4],
])
const perimeter = spline([
  [0,0,85.7], [5.2,0,79.9], [11.64,0,71.4], [16.29,0,62],
  [17.96,0,52], [16.7,0,42], [14.6,0,32], [12.8,0,22],
  [12.2,0,12], [13.4,0,2], [12.7,0,-8], [8.7,0,-15.2], [0,0,-18.4],
])
const half = (a: number) => Math.acos(max(-1, min(1, cos(a)))) / PI
const direction = (a: number) => sin(a) < 0 ? -1 : 1
const soleY = (z: number, edge = 0) => floorLine - 44 * (1 - smooth(1, 46, z)) - 2.26 * smooth(66, 87, z)
  - 3.15 * edge ** 4 * smooth(25,52,z) * smooth(86,65,z)
// The IK solver uses the same contact polygon as the exported tread, including the toe spring.
export const contactPatch = [
  [floorLine - 756, heelCenter - heelRadius],
  ...Array.from({ length: ankleSegments / 2 + 1 }, (_, i) => {
    const z = perimeter(i * 2 / ankleSegments)[2]
    return [soleY(z) - 756, z]
  }),
]

export function slipper(side: number, calf: number, skinWeight: (t: number, p: P) => Bind) {
  const shin = 'Shin' + side, foot = 'Foot' + side, cx = 23 * side
  const rim = (a: number): P => {
    const [x,y,z] = opening(half(a))
    return [cx + direction(a) * x, y, z]
  }
  const skin = (a: number, v: number): P => {
    const [x,y,z] = rim(a), front = smooth(-.3, 1, cos(a))
    const bend = v * (1 - v), tendon = smooth(.22, .9, cos(a))
    const width = lerp(11.35 * sin(a), x - cx, v) + sin(a) * bend * (4.8 - 6 * front)
    return [cx + width, lerp(744, y, v), lerp(1 + 13.55 * cos(a), z, v) - bend * (6.7 + 8 * front - 4 * tendon)]
  }
  // Join the last calf loop by index. The exposed skin stops at the shoe mouth;
  // there is no hidden toe volume which can emerge when the ankle bends.
  const tri = groups.get('Skin')!.tri
  for (let j = 1; j <= 22; j++) {
    let next = 0
    for (let i = 0; i < ankleSegments; i++) {
      const a = tau * i / ankleSegments, v = j / 22, p = skin(a,v)
      const tone = .72 + .21 * cos(a) - .25 * v ** 7 - .09 * cos(3 * a) * sin(PI * v)
      const id = put('Skin', [p, mix(0xe7a3ab,0xffe8de,tone), skinWeight(v,p)])
      if (!i) next = id
      const b = (i + 1) % ankleSegments
      tri.push(calf+i, id, calf+b, id, next+b, calf+b)
    }
    calf = next
  }
  const last = (a: number, t: number): P => {
    const [x,y,z] = rim(a), [w,,end] = perimeter(half(a))
    const vamp = smooth(38,78,end), arch = sin(PI * t)
    const reach = lerp(z, end, t) + arch * (vamp * 4.5 - 1.1 * smooth(3,-14,end))
    const height = lerp(y, soleY(end,1) - 2.6, t) - 1.72 * arch * vamp
    const swell = arch * (1.46 + 1.7 * smooth(25,-6,end))
    return [cx + direction(a) * (lerp(abs(x-cx),w,t) + swell * sin(PI * half(a)) ** .56), height, reach]
  }
  surface('Slipper', ankleSegments, 24, (u,t) => {
    const a = u * tau, p = last(a,t)
    const shine = .16 * cos(6*a + t) + .084 * sin(10*a + .8*t)
    return [p, mix(0xb8a9d1,silk,.8 + shine - .21 * t ** 5), foot]
  }, true)
  surface('Outsole', ankleSegments, 5, (u,t) => {
    const a = u * tau, [x,y,z] = last(a,1)
    return [[x + .32 * sin(a) * sin(PI*t), y + 2.6*t, z], mix(0x736384,silk,.32+.43*sin(PI*t)), foot]
  }, true)
  surface('Outsole', 12, ankleSegments/2, (u,t) => {
    const [w,,z] = perimeter(1-t)
    return [[cx+(2*u-1)*w,soleY(z,2*u-1),z],mix(0x776487,0xb1a7bf,.38+.17*sin(PI*u)),foot]
  })
  const heel = spline([[11.9,785.8,-6.2],[10.6,789,-6.5],[7.2,793,-7.3],[5,800,-8.1],[4,814,heelCenter],[3.61,827,heelCenter],[heelRadius,829,heelCenter]])
  surface('Slipper', 32, 30, (u,v) => {
    const [r,y,z] = heel(v), a = tau*u
    return [[cx+r*sin(a),y,z+r*cos(a)],mix(silver,silk,.65+.28*cos(a*2)-.25*(1-v)**7),foot]
  },true)
  surface('Outsole',32,3,(u,v) => {
    const r = v === 1 ? 0 : heelRadius
    return [[cx+r*sin(tau*u), 829+min(1,1.5*v)*2, heelCenter+r*cos(tau*u)],v<.34?silver:0x726285,foot]
  },true)
  const path = (n:number, at:(a:number)=>P) => Array.from({length:n+1},(_,i)=>at(tau*i/n))
  cord('Filigree',path(ankleSegments,rim),.82,silver,foot,8,ankleSegments)
  cord('Lace',path(ankleSegments,a=>last(a,.132)),.48,0xd3c5df,foot,6,ankleSegments)

  // Lace follows the same angular sections and blend as the dorsum, including at toe-off.
  const strap = (a:number):P => {
    const f = smooth(-.65,1,cos(a)), v = .61-.18*f+.035*cos(6*a)
    const [x,y,z] = skin(a,v)
    return [x+.85*sin(a),y-.53*f,z+1.05*cos(a)]
  }
  const weight = (_:number,p:P) => skinWeight(0,p)
  cord('Filigree',path(72,strap),1.26,silver,weight,8,72)
  for (let i=0;i<22;i++) {
    const p=strap(tau*i/22)
    bead(p, i%2?1.48:1.76,weight(0,p),i%2?0xe3daef:silk)
  }
  const front=strap(0)
  jewel([cx,front[1]+1,front[2]+1.4],4.05,foot,1.47)
  const band = (a:number, k=0):P => [cx+side+13.64*sin(a),713+1.65*cos(8*a)+k,1+15.3*cos(a)]
  surface('Filigree',64,5,(u,v)=>[band(tau*u,7.8*(v-.5)),mix(silver,silk,.22+.48*sin(v*PI)),shin],true)
  for(const k of [-4,4])cord('Filigree',path(64,a=>band(a,k)),.72,silver,shin,6,64)
  for(let j=0;j<16;j++)bead(band(tau*j/16),2.22,shin)
  jewel([cx+side,715,17],4.42,shin)
  const outside = cx+side*16.2
  cord('Filigree',[[outside,713,4],[outside+side,724,5],[outside+side,735,5]],.82,silver,shin)
  jewel([outside+side,725,5],2.74,shin)
  tassel([outside+side,735,5],3.6,shin)

  // Mount the small embossed rose on the curved vamp, not on the foot bone origin.
  const mount:P = [cx,812.45,62]
  bead(mount,8.46,foot,0xb2a2be,2.56,8.0,'Filigree')
  knot([cx,810.6,62],8.35,foot,0,1.26)
  bead([cx,808.94,62.5],1.34,foot)
}
