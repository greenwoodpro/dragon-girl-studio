import { type P, type Bind, PI, tau, sin, cos, abs, mix, smooth, surface, cord, bead, jewel, joint, knot } from './mesh'

const ivory=0xfffcff, silver=0x887c99, moon=0xe1ddec
const curve=(n:number,at:(v:number)=>P)=>Array.from({length:n+1},(_,i)=>at(i/n))

export function collar(){
  const band=(a:number,t:number,h=0):P=>{
    const valley=Math.max(0,cos(a))**15
    const r=18.85+4.2*t*t+h
    return [r*sin(a),142.5+22*t+valley*(5.4-2*t)+1.2*cos(4*a),1+(r+4.2+2*t)*cos(a)]
  }
  surface('Satin',88,16,(u,t)=>{
    const a=u*tau
    return [band(a,t),mix(0xa699bd,ivory,.28+.44*t+.15*cos(a*6)+.08*sin(a*17)), 'Neck']
  },true)
  for(const t of [0,.92,1])cord('Filigree',curve(64,u=>band(tau*u,t,.4)),t===.92?.45:.88,silver,'Neck',6,64)
  for(const s of [-1,1]){
    const tab=(u:number,t:number,h=0):P=>{
      const width=21-6*t, x=1+u*width+t*6
      return [s*x,156+8*u+t*(15+4*sin(PI*u)),27+11*t+3*u-8*u*u+h]
    }
    surface('Bodice',20,12,(u,t)=>[tab(u,t),mix(moon,ivory,.24+.64*t+.14*sin(PI*u)),'Neck'],false,s<0)
    cord('Filigree',curve(24,u=>tab(u,1,.4)),.88,silver,'Neck')
    cord('Lace',curve(24,u=>tab(u,.82,.56)),.56,moon,'Neck')
    cord('Filigree',curve(14,t=>tab(0,t,.45)),.86,silver,'Neck')
    cord('Filigree',curve(24,t=>band(s*(.055+.245*sin(PI*t)),.09+.89*t,.63)),.9,silver,'Neck')
    bead([s*4.1,156.9,27.4],3.86,'Neck',moon,6,1.64)
  }
  jewel([0,157.8,29.2],4.35,'Neck',1.58)
  jewel([0,168.8,36.6],3.44,'Neck',1.19)
}

// All three settings are cut on the local limb plane, including the wire edges.
export function setting(s:number,kind:'wrist'|'leg'|'arm'){
  const leg=kind==='leg',arm=kind==='arm'
  const w:Bind=(leg?'Thigh':arm?'Arm':'Elbow')+s
  const count=leg?10:arm?8:6, step=tau/count
  const phase=leg?.32:arm?.83:.17
  const span=leg?12:arm?14.4:15.9
  const at=(angle:number,t:number,h=0):P=>{
    const a=angle+phase,flute=cos(count*angle),wave=(.5+.5*flute)**2
    const d=(t-.5)*(span+5.7*wave)+1.16*sin(count*angle)+(leg?3.1*sin(2*a):0)
    const r=(leg?26.9-.106*d:arm?18.43-.036*d:10.48-.116*d)+h+.38*cos(2*a)
    const b=(r+(leg?4.26:arm?.7:-.62))*cos(a)
    const x=r*sin(a)
    if(leg)return [s*(30.6+x),478+d,8+b]
    if(arm)return [s*(65.8+.36*d+.933*x),220+.933*d-.36*x,1+b]
    return [s*(117.4+.44*d+.897*x),338+.897*d-.44*x-.15*b,19.3+.17*d+b]
  }
  const strip=arm?'Ruffles':'Filigree'
  surface(strip,count*12,12,(u,t)=>{
    const a=u*tau,edge=abs(2*t-1)**6
    const value=.72+.13*sin(3*a+.8)+.1*cos(count*a)-.4*edge+.12*sin(PI*t)
    return [at(a,t),mix(0xa496b8,ivory,value),w]
  },true,s<0)
  for(const edge of [0,1]){
    const rail=(a:number)=>at(a,edge,.33)
    cord('Filigree',curve(count*10,u=>rail(u*tau)),leg?.97:.79,silver,w,6,count*10)
    for(let i=0;i<count;i++)bead(rail(i*step),arm?1.45:1.13,w,ivory)
  }
  for(const side of [-1,1]){
    const trace=curve(count*14,u=>at(u*tau,.5+side*.36*cos(count*u*PI),.6))
    cord('Filigree',trace,leg?.72:.48,0xa99bb8,w,5,count*14)
  }
  for(let i=0;i<count;i++){
    const angle=step*i
    bead(at(angle,.51,.8),1.55,w,ivory,1.85,1.48)
    if(i%2===1)continue
    const wire=curve(16,t=>at(angle+.224*step*sin(tau*t),.5+.594*cos(tau*t),.91))
    cord('Filigree',wire,.58,silver,w,5,16)
  }
  const p=at(0,.48,1.42)
  if(arm){
    knot(p,7.15,w,s*phase,-.16)
    const b=at(0,1,1.8)
    const drop=joint('Clasp'+s,w,b)
    jewel(b,3.2,w,1.17)
    cord('Filigree',[b,[b[0]+s*2,b[1]+8,b[2]+1],[b[0]+s*5,b[1]+17,b[2]+4]],.81,silver,drop)
    bead([b[0]+s*5,b[1]+18,b[2]+4],2.26,drop,ivory,4.6,2.48)
  }else{
    const size=leg?6.3:4.04
    jewel(p,size,w,1.55)
    const b=at(0,1,1.72)
    bead(b,1.72,w,ivory)
    const anchor=leg?joint('Chain'+s,w,b):w
    jewel([b[0]+s*(leg?0:1.2),b[1]+(leg?6.2:3.3),b[2]+.94],size*.55,anchor,1.63)
    if(leg)for(const side of [-1,1]){
      const garland=curve(36,t=>at(side*t*1.76,.53-.76*sin(PI*t)+.32*t,1.13))
      cord('Filigree',garland,.84,silver,w,6,40)
      for(let i=2;i<36;i+=3)bead(garland[i],1.18,w,moon)
    }
  }
}
