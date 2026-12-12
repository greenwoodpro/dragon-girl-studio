import {
  type P, type Bind, PI, tau, sin, cos, mix, smooth, lock, chain, joint, knot,
  cord, bead, jewel, surface, spline, lerp, put, groups, type Vertex,
} from './mesh'
import { sleevePath } from '../lib/rig'
import { skirtPanels } from './skirt-panels'
import { setting } from './finery'

const silk = 0xfffdff
const silver = 0x867494

function silkTassel(p: P, radius: number, length: number, w: Bind) {
  const [x, y, z] = p
  const at = (t: number): P => [x, y + length * t, z + t * 3]
  bead(p, radius * .45, w, silver)
  lock('Filigree', [
    [...at(0), .58], [...at(.078), radius * .51], [...at(.15), radius * .63],
    [...at(.21), radius * .54], [...at(.26), radius * .4],
  ], (a, t) => mix(silver, silk, .26 + .42 * sin(t * PI) + .17 * cos(a * 6)), w, { u: 16, v: 7 })
  surface('Lace', 32, 12, (u, t) => {
    const a = tau * u, twist = a + .15 * t
    const r = radius * (.46 + .57 * t ** .72 + .066 * cos(8 * twist))
    const [cx, cy, cz] = at(.19 + .8 * t)
    return [[cx + r * sin(a), cy + .54 * t * cos(8 * twist), cz + r * cos(a)],
      mix(silver, silk, .56 + .2 * sin(a + 1) + .13 * cos(8 * twist) - .32 * t ** 5), w]
  }, true)
  bead(at(.977), radius * .99, w, silver, .86, radius * .99, 'Filigree')
}

function belt() {
  const line = spline([[-62, 326, 32], [-40, 330, 57], [-15, 345, 69], [21, 360, 72], [48, 368, 54], [64, 369, 33]])
  const thread = (p: P[], spacing: number, size = 1.2) => {
    cord('Filigree', p, size, silver, 'Hips', 6, p.length * 2)
    for (let i = 0; i < p.length; i += spacing) bead(p[i], size * 1.31, 'Hips', 0xf0e8fa)
  }
  thread(Array.from({ length: 56 }, (_, i) => line(i / 55)), 2, 1.36)
  const stay = spline([[28, 295, 25], [27, 315, 43], [24, 339, 62], line(.6)])
  thread(Array.from({ length: 13 }, (_, i) => stay(i / 12)), 2, .97)
  jewel(stay(.38), 3.7, 'Hips')
  thread([[52, 342, 45], [56, 356, 45], line(.8)], 2, .97)
  for (const s of [-1, 1]) {
    const front: P = [s < 0 ? -46 : 53, s < 0 ? 319 : 338, 46]
    bead(front, 15.7, 'Hips', 0x9483ac, 14.6, 7)
    knot([front[0], front[1], 52], 17.6, 'Hips', s * .42)
    knot([s * 47, 336, -41], 16.7, 'Hips', PI - s * .66)
    const rear = spline([[s * 56, 333, 32], [s * 67, 351, 10], [s * 70, 370, -14], [s * 54, 363, -43], [s * 35, 353, -57]])
    thread(Array.from({ length: 23 }, (_, i) => rear(i / 22)), 2)
    thread([[s * 47, 335, -41], [s * 53, 349, -42], rear(.75)], 2, .91)
    jewel(rear(.75), 3.4, 'Hips')
  }
  const drops = [
    { key: .05, start: line(0), links: 0, length: 25 },
    { key: .63, start: line(.6), links: 0, length: 28 },
    { key: .85, start: line(.8), links: 0, length: 29 },
    { key: .96, start: line(1), links: 3, length: 35 },
  ]
  for (const { key, start, links, length } of drops) {
    const [x, y, z] = start
    const w = joint('Pendant' + key, 'Hips', start)
    const step = 18, end = y + 9 + links * step
    cord('Filigree', [start, [x, y + 6, z + 2.3], [x, end, z + 4 + 2 * links]], .82, silver, w)
    for (let i = 0; i <= links; i++) {
      const cy = y + 3 + i * step, cz = z + 2 + i * 2
      jewel([x, cy, cz], i === 0 ? 4.4 : 5.6, w, 1.38)
      if (i < links) bead([x, cy + 8.8, cz + 1], 1.64, w, silver)
    }
    silkTassel([x, end, z + 4 + 2 * links], links ? 5.9 : 4.28, length, w)
  }
}

export function gown() {
  skirtPanels()
  belt()
  for (const s of [-1, 1]) sleeve(s)
}

function robeSleeve(s:number){
  const upper='Arm'+s,elbow='Elbow'+s
  const drape=chain('Drape'+s+'_',upper,sleevePath(s))
  // A single open bias strip on each arm. Consecutive turns nest radially;
  // the free panel grows from the last half turn, sharing its seam indices.
  const count=144,begin=112,end=144,rows=90
  const sleeve=(u:number,t:number):Vertex=>{
    const a=PI/2-tau*(2.25*u-.4375),outer=sin(a),face=cos(a)
    const open=smooth(.41,1,u), edge=smooth(.64,1,t)
    const fold=5*a+.43*t+.17*s+.53*sin(2*a-.7)
    const gather=cos(fold)+.26*sin(2*fold)
    const flare=1.8*edge+open*(1.36+2.5*t)
    const cuff=(1-smooth(.366,.495,u))*(1-t)**1.9
    const width=17.85+3.04*t+flare+(1.24+open*1.3)*gather+edge*1.7*sin(3*a+.8)
    const r=lerp(width,17.76,cuff)
    const sweep=-8.7*sin(a+.28)+4.9*cos(2*a-.42)+open*3.4*sin(3*a+.6)
    const drop=lerp(63.6*u+31.8*t+sweep*(.42+.58*smooth(.055,.38,u)),6.24+7.4*u,cuff)
    const p:P=[s*(64.2+.397*drop+outer*r*.928),212+drop-outer*r*.368,
      1.2+8.8*(drop/99)**2+face*r]
    const hang=smooth(.59,.89,u)*smooth(.28,1,t)
    const w:Bind={a:[upper,elbow,smooth(42,79,drop)],b:drape(.07),t:hang}
    const value=.84+.11*gather+.048*sin(a+t*2)-.43*(1-t)**4+.14*edge-.24*smooth(.84,.99,t)
    return [p,mix(0x9785af,silk,value),w]
  }
  const fall=(u:number,t:number):Vertex=>{
    const [top,color,w]=sleeve(lerp(begin,end,u)/count,1)
    if(t===0)return [top,color,w]
    const join=smooth(0,.19,t),edge=(2*u-1)**4
    const grain=tau*(2.08*u-.118*sin(t*3.1)-.067*t)
    const fold=cos(grain)-.18*cos(2*grain+.15)
    const ripple=tau*(3.38*t+.27*u+.047*s+.077*sin(5.7*t))
    const ruffle=(5+12.1*smooth(.03,.52,t))*edge
    const x=89+45*t+(u-.4)*(18+12*t)+(9+3.9*t)*fold+ruffle*sin(ripple)
    const z=25-(58+21*t)*u+5*sin(3.15*t)+ruffle*.61*cos(ripple)
    const finish=596+46*sin(PI*u)+9*sin(3*PI*u+.82)-49*u
    const y=lerp(top[1],finish,t)+join*(ruffle*.77*cos(ripple)+3.5*fold)
    const p:P=[lerp(top[0],s*x,join),y,lerp(top[2],z,join)]
    const shadow=.36*edge*Math.max(0,-cos(ripple))+.23*Math.max(0,-fold)
    const tone=.92+.135*fold+.08*sin(ripple+.6*u)-shadow-.1*edge
    return [p,mix(color,mix(0x9381ac,silk,tone),join),drape(.07+.91*t)]
  }
  const seam=surface('Sleeves',count,19,sleeve,false,s>0)
  const tri=groups.get('Sleeves')!.tri
  let last=seam+begin
  for(let i=1;i<=rows;i++){
    let next=0
    for(let j=0;j<=end-begin;j++){
      const n=put('Sleeves',fall(j/(end-begin),i/rows))
      if(!j){next=n;continue}
      const a=last+j-1,b=last+j
      if(s>0)tri.push(a,b,n-1,n-1,b,n)
      else tri.push(a,n-1,b,n-1,n,b)
    }
    last=next
  }
  const piping=(sample:(t:number)=>Vertex,n:number,r:number)=>{
    const curve=Array.from({length:n+1},(_,i)=>sample(i/n)[0])
    cord('Lace',curve,r,(a)=>mix(silver,silk,.34+.29*cos(a)),t=>sample(t)[2],6,n)
  }
  piping(u=>sleeve(u*begin/count,1),begin,.86)
  piping(t=>sleeve(1,t),24,.74)
  for(const k of [0,1]){
    piping(t=>fall(k,t),rows,1.02)
    piping(t=>fall(k? .973 : .027,t),rows,.39)
  }
  piping(u=>fall(u,1),end-begin,1.04)
}

function sleeve(s:number){
  robeSleeve(s)
  setting(s,'arm')
}
