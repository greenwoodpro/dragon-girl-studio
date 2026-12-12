import { type P,type Bind,tau,PI,sin,cos,abs,pow,max,min,lerp,smooth,exp,mix,surface,lock,chain,joint,knot,cord,bead,jewel,tassel } from './mesh'

import {skirtRows,skirtBone,sleeveAnchor} from '../lib/rig'

const silk=0xfffdff,metal=0xaa99bd
const fold=(a:number,t:number)=>sin(a*10+2*t)+.52*cos(15*a-4*t)+.25*cos(a*26+2*t)
export function gown(){
  for(let i=0;i<8;i++)skirtRows.forEach((y,row)=>{
    if(row)joint(skirtBone(i,row),'Hips',[0,y,0])
  })
  function weight([x,y,z]:P):Bind{
    if(y<=skirtRows[0])return 'Hips'
    const last=skirtRows.length-1
    let row=1
    while(row<last&&y>skirtRows[row])row++
    const t=Math.min(1,(y-skirtRows[row-1])/(skirtRows[row]-skirtRows[row-1]))
    const bloom=pow(Math.max(0,(y-320)/490),2.8)
    const a=8+Math.atan2(x-19*bloom,z+53*bloom)*8/tau,sector=Math.floor(a)
    return {a:[skirtBone(sector,row-1),skirtBone(sector,row),t],b:[skirtBone(sector+1,row-1),skirtBone(sector+1,row),t],t:a-sector}
  }
  function dress(u:number,v:number,offset=0):P{
    const edge=cos(PI*u),swirl=sin(PI*v),k=smooth(.52,1,v)
    const cut=.007+.292*smooth(.18,.39,v)+.511*smooth(.61,1,v)
    const a=-.61+tau*u+cut*edge+.53*pow(v,5)
    const ruffle=fold(a,v),bloom=pow(v,2.8)
    const slit=exp(-((u/.116)**2))*9*(1-sin(v*PI))
    const y=314+18*cos(a+.38)+v*(496-18*cos(a+.38)-slit)+k*(5.6*sin(a*16)+3.9*sin(a*9))+5*sin(2*a+swirl)*swirl
    const gather=cos(a*17+v*9)*smooth(.28,.05,v)*2.4
    const r=53+14*smooth(0,.12,v)+12*swirl+125*bloom+(2+10*v)*ruffle+offset+gather
    const d=47+10*smooth(0,.13,v)+13*swirl+110*bloom+(2+10*v)*ruffle+offset+gather
    return [r*sin(a)+19*bloom,y,d*cos(a)-bloom*53]
  }
  function bind(u:number,v:number){return weight(dress(u,v))}
  surface('Satin',158,66,(u,v)=>{
    const p=dress(u,v),a=Math.atan2(p[0],p[2])
    const sheen=.79+.14*fold(a,v)+.055*cos(27*a+v*4)-.25*exp(-(((v-.054)/.058)**2))+.09*sin(v*6)
    return [p,mix(0xb8abdc,silk,sheen),bind(u,v)]
  })
  surface('Lining',158,15,(u,t)=>{
    const v=.92+t*.08,p=dress(u,v,-9+t*6+t*5*cos(39*tau*u))
    p[1]+=t*(14+5*sin(30*tau*u))
    return [p,mix(0xc3b7df,silk,.5+.4*sin(tau*u*39)),bind(u,v)]
  })
  for(const row of [0,.934,.95,.994]){
    surface('Lace',190,3,(u,t)=>{
      const v=row+t*(row===0?.013:.005),p=dress(u,v,1.4)
      return [p,mix(0xb2a3ca,0xfffbff,.36+.25*cos(t*tau)+.15*cos(58*tau*u)),bind(u,v)]
    })
  }
  for(const edge of [0,1]){
    surface('Lace',4,78,(u,v)=>{
      const x=abs(edge-.004*u);return [dress(x,v,1.5),metal,bind(x,v)]
    })
  }
  for(let j=0;j<27;j++){
    const path:P[]=[]
    for(let i=0;i<=6;i++)path.push(dress(.003+.006*sin(PI*i/6),.244+.0245*(j+i/6),2.1))
    cord('Lace',path,.89,0xc2b4d7,(_,p)=>weight(p),5,6)
    if(j%6===1){const v=.244+.0245*j;const p=dress(.013,v,4);knot(p,8.6,bind(.013,v),Math.atan2(p[0],p[2]))}
  }
  for(let j=0;j<92;j++){
    const path:P[]=[]
    for(let i=0;i<=6;i++)path.push(dress((i/6+j)/92,.935-.017*sin(PI*i/6),1.45))
    cord('Lace',path,.94,0xc7b7df,(_,p)=>weight(p),5,6)
  }
  for(const u of [.025,.113,.22,.33,.434,.55,.66,.765,.884,.976]){
    const p=dress(u,.89,4),a=Math.atan2(p[0]-10,p[2]+31),w=bind(u,.89)
    knot(p,15,w,a,.42)
    const diamond=dress(u,.822,3)
    jewel(diamond,4.2,weight(diamond))
    for(const sign of [-1,1]){
      const path=Array.from({length:21},(_,i)=>{
        const f=i/20
        return dress(u+sign*(.022*sin(PI*f)+.004*sin(3*PI*f)),.814+.114*f,2.6)
      })
      cord('Lace',path,.94,0xd0c4e1,(_,p)=>weight(p),5,20)
    }
  }
  const chainPath=(t:number):P=>{
    const a=-1.18+2.44*t
    return [71*sin(a),321+46*t+9*sin(PI*t),64*cos(a)+9]
  }
  cord('Filigree',Array.from({length:24},(_,k)=>chainPath(k/23)),1.68,metal,'Hips')
  for(let j=0;j<26;j++)bead(chainPath(j/25),1.97,'Hips')
  for(const u of [.05,.63,.85,.96]){
    const [x,y,z]=chainPath(u),w=joint('Pendant'+u,'Hips',[x,y,z])
    const n=u===.96?3:1
    cord('Filigree',[[x,y,z],[x,y+9*n,z+4],[x,y+18*n+4,z+4+3*n]],.82,0x8b789f,w)
    for(let i=0;i<n;i++)jewel([x,y+9+18*i,z+3+3*i],5.24,w)
    tassel([x,y+18*n,z+3+3*n],5.3,w)
  }
  for(const s of [-1,1]){
    const front:P=[s*49,330+s*8,42]
    bead(front,14,'Hips',0xad9bbb,14,7)
    knot([s*50,front[1],50],16.4,'Hips',s*.48)
    knot([s*47,336,-39],15,'Hips',PI-s*.78)
    sleeve(s)
  }
}
function sleeve(s:number){
  const shoulder='Arm'+s
  lock('Satin',[[s*63,210,0,17],[s*65,219,0,19.5],[s*69,227,1,20],[s*71,235,2,17]],(a,t)=>mix(0xbfaed8,silk,.65+.24*sin(8*a+t)),shoulder,{u:26})
  for(let j=0;j<16;j++){
    const a=tau*j/16
    bead([s*(65+17*sin(a)),216-7*sin(a)+2*cos(j*PI),20*cos(a)],2.8,shoulder)
  }
  jewel([65*s,221,20],4.4,shoulder)
  knot([s*78,213,15.5],8.2,shoulder,s*.86,-.23)
  cord('Filigree',[[s*77,218,14],[s*82,231,16],[s*87,238,14]],.97,metal,shoulder)
  jewel([s*87,239,14],2.67,shoulder)
  const drape=chain('Drape'+s+'_',shoulder,[sleeveAnchor(s),[s*83,298,-19],[s*98,376,-14],[s*109,455,19],[s*117,533,54],[s*126,612,78],[s*132,690,88]])
  for(let k=0;k<2;k++){
    const point=(u:number,t:number):P=>{
      const w=tau*(3.68*t+.107*u)+k*2.52+s*.42
      const r=(10+22*smooth(.02,.29,t)+6*t)*(k?.69:1)
      const flutter=sin(w)*r*(.33+.55*u)
      const y=221+t*(k?395:471)+(14+34*t)*(u-.5)*cos(w)+15*smooth(.82,1,t)*sin(PI*u)
      const x=70+41*smooth(0,.93,t)+r*(u-.23)*1.15+flutter*.64+3*sin(w*.63)+k*8
      const flare=smooth(.32,.64,t)
      const z=-11-5*sin(PI*t)+149*smooth(.3,.98,t)+u*r*(.21+.94*flare)*cos(w)+(3+6*flare)*sin(PI*u)-k*(5+18*flare)
      return [s*x,y,z]
    }
    surface('Sleeves',14,97,(u,t)=>{
      const p=point(u,t)
      const g=.67+.27*sin(t*23.1+u*1.2+2.52*k)+.1*cos(u*9)-.16*k
      return [p,mix(0xb3a3d7,0xfffcff,g),drape((p[1]-221)/469)]
    },false,s<0)
    for(const edge of [0,1]){
      const path=Array.from({length:94},(_,j)=>point(edge,j/93))
      cord('Lace',path,1.03,0xb3a2ce,(_,p)=>drape((p[1]-221)/469),6,93)
    }
  }
}
