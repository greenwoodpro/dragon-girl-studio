import {
  type P, type Bind, PI, tau, sin, cos, mix, smooth, lock, chain, joint, knot,
  cord, bead, jewel, surface, spline, lerp, put, groups, type Vertex,
} from './mesh'
import { sleevePath } from '../lib/rig'
import { skirtPanels } from './skirt-panels'

const silk = 0xfffdff, metal = 0xaa99bd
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
  const count=64,begin=20,end=52,rows=90
  const sleeve=(u:number,t:number):Vertex=>{
    const a=PI/2-tau*u,outer=sin(a),face=cos(a)
    const open=smooth(.08,.99,t),sag=smooth(.23,.84,t)
    const fold=6*a-.63*sin(4.3*t)-.94*t
    const wave=3.36*PI*t+.76*sin(a)+s*.18
    const gathers=cos(fold)+.46*cos(2*fold-.8)
    const r=18.4+11.6*open+(1.12+1.72*open)*gathers+(1.2+4.2*sag)*sin(wave+1.2*a)
    const p:P=[s*(66.2+32.1*t+outer*r*.94+5*sag*smooth(-.32,-.93,outer)),
      221+88*t-outer*r*.36+open*(6.1*cos(3*a+.6*t)+2.8*gathers)+4.8*open*cos(wave)*face,
      1.5+8.2*t*t+face*r]
    const train=smooth(.18,begin/count,u)*smooth(.958,end/count,u)
    const hang=smooth(.3,.94,t)*train
    const w:Bind={a:[upper,elbow,smooth(.37,.91,t)],b:drape(.07*sag),t:hang}
    const value=.817+.139*cos(fold)+.109*sin(wave+1.2*a)-.12*cos(2*fold)-.17*(1-t)**6
    return [p,mix(0x9f90c4,silk,value),w]
  }
  const fall=(u:number,t:number):Vertex=>{
    const [top,color,w]=sleeve(lerp(begin,end,u)/count,1)
    if(t===0)return [top,color,w]
    const join=smooth(0,.25,t),edge=(2*u-1)**4,free=smooth(0,.18,t)
    const ripple=tau*(3.12*t+.22*u+.087*sin(PI*t))+s*.19
    const grain=5*PI*u-.71*sin(t*5.2)-.32*t
    const g=cos(grain)+.27*cos(2*grain)
    const flare=(6+15*smooth(.15,.64,t))*(.24+.76*edge)
    const x=98+12*smooth(0,.58,t)+34*t*t+(u-.32)*(26+12*t)-7*cos(tau*u-1.45)
      +.73*flare*sin(ripple)+4.4*g
    const z=19-55*u-5*t+flare*cos(ripple)+g*(5+3*t)
    const finish=535+75*sin(PI*u)+11*sin(3*PI*u+.82)-27*u
    const y=lerp(top[1],finish,t)+free*(flare*.93*cos(ripple)+4.7*g+3.2*sin(t*14+u*PI))
    const p:P=[lerp(top[0],s*x,join),y,lerp(top[2],z,join)]
    const shadow=.27*edge*Math.max(0,-cos(ripple))+.18*Math.max(0,-g)
    const tone=.83+.12*g+.102*sin(ripple+.6*u)-shadow-.079*cos(grain*2)+.064*edge
    return [p,mix(color,mix(0x9d8abd,silk,tone),free),drape(.07+.82*t)]
  }
  // Reuse the bell's inner half-ring. There is no separate strip or wrist attachment.
  const seam=surface('Sleeves',count,40,sleeve,true,s>0)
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
  piping(u=>sleeve(((end+u*(count-end+begin))/count)%1,1),count-end+begin,1.02)
  for(const k of [0,1])piping(t=>fall(k,t),rows,.9)
  piping(u=>fall(u,1),end-begin,.91)
}

function sleeve(s:number){
  robeSleeve(s)
  const shoulder='Arm'+s
  lock('Satin',[[s*63,211,0,17],[s*65,218,0,19.5],[s*68,225,1,20.6],[s*71,232,2,19.3]],(a,t)=>mix(0xbfaed8,silk,.61+.19*sin(8*a+t)),shoulder,{u:40})
  surface('Ruffles',64,9,(u,t)=>{
    const a=u*tau,r=18.55+4.5*t+t*1.93*cos(10*a+.61*t)
    return [[s*(65+6*t+.93*r*sin(a)),217+15*t-.36*r*sin(a)+t*t*2.4*cos(10*a),1+r*cos(a)],
      mix(0xa08ebd,silk,.7+.19*cos(10*a)+.15*t),shoulder]
  },true,s<0)
  for(let j=0;j<16;j++){
    const a=tau*j/16
    bead([s*(65+17*sin(a)),216-7*sin(a)+2*cos(j*PI),20*cos(a)],2.8,shoulder)
  }
  jewel([65*s,221,20],4.4,shoulder)
  knot([s*78,213,15.5],8.2,shoulder,s*.86,-.23)
  cord('Filigree',[[s*77,218,14],[s*82,231,16],[s*87,238,14]],.97,metal,shoulder)
  jewel([s*87,239,14],2.67,shoulder)
}
