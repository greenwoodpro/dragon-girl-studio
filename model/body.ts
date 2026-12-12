import { type P,type Bind,type Section,PI,tau,sin,cos,smooth,abs,mix,lock,cord,bead,jewel,joint,knot,surface,lerp,exp,spline } from './mesh'
import {buildHand,wristSegments} from './hand'
const flesh=0xffe3d7, ivory=0xfffbff, metal=0xae9bc6
export const torso=(_:number,[,y]:P):Bind=>y<264?['Spine','Chest',smooth(264,213,y)]:['Hips','Spine',smooth(326,264,y)]
export function body(){
  joint('Root','',[0,831,0]);joint('Hips','Root',[0,345,0]);joint('Spine','Hips',[0,276,0]);joint('Chest','Spine',[0,215,0]);joint('Neck','Chest',[0,164,0])
  lock('Skin',[[0,113,0,16],[0,143,0,14,17],[0,160,0,20,22],[0,172,0,49,29],[0,187,-1,57,34],[0,206,-1,45,34],[0,234,1,37,29],[0,267,2,28]],(a,v)=>mix(0xebadaf,flesh,.5+.36*cos(a)+.13*sin(v*32)),(_,p)=>['Chest','Neck',smooth(176,125,p[1])],{u:44})
  const profile=spline([[19,22,153],[23,24,167],[42,39,191],[47.5,47,209],[47,49,223],[41,39,239],[34.5,34,263],[33,32,280],[41,37,303],[51.5,42,324],[56,46,349],[53,42,371],[31,23,385]])
  const pos=(a:number,v:number):P=>{
    const [r,d,y]=profile(v),x=sin(a)*r,z=d*cos(a),curve=exp(-(((y-217)/21)**2))
    const form=z>0?curve*(12-((abs(x)-21)/8)**2)+smooth(245,212,y)*4:-4*curve
    const dart=1+.011*sin(10*a+y*.07)+.008*cos(14*a-y*.09)
    return [x*dart,y,z*dart+form]
  }
  surface('Bodice',76,62,(u,v)=>{
    const a=tau*u,p=pos(a,v)
    const col=mix(0xb8a9d8,ivory,.76+.17*cos(a)+.08*sin(v*49+a*3)-.32*exp(-(((p[1]-239)/6)**2)))
    return [p,col,torso(v,p)]
  },true)
  lock('Satin',[[0,143,1,19,23],[0,150,1,18,23],[0,162,1,22,27],[0,166,1,24,29]],0xddd5ec,'Neck',{u:32})
  for(const y of [144,163])lock('Filigree',[[0,y,1,y===144?20:24,y===144?24:28],[0,y+2.4,1,y===144?20:25,y===144?24:29]],metal,'Neck',{u:36})
  for(let i=0;i<9;i++){
    const p=pos(0,.068+.055*i);p[2]+=1.8
    jewel(p,i===0?6:i===8?4:3.4,torso(0,p),1.34)
  }
  for(const s of [-1,1]){
    for(const [start,end,rows,base,radius] of [[.122,.389,5,0,.142],[.425,.702,5,s*.94,.156]]){
      for(const direction of base?[1,-1]:[s]){
        const ribbon=Array.from({length:rows*8+1},(_,i)=>{
          const t=i/(rows*8),v=lerp(start,end,t)
          const a=base*(1-.19*t)+direction*radius*cos(PI*rows*t)
          const p=pos(a,v)
          p[0]+=1.26*sin(a);p[2]+=1.4*cos(a)
          if(i%8===0)bead(p,1.42,torso(0,p),0xece1f3)
          return p
        })
        cord('Lace',ribbon,.895,0xb7a5cf,torso,5,rows*8)
      }
    }
    const path:P[]=[]
    for(let n=0;n<25;n++){
      const k=n/24,p=pos(s*(.1+k*1.19),.07+.21*k);p[2]+=1.8;path.push(p)
      if(n%2===0)bead(p,1.85,'Chest')
    }
    cord('Filigree',path,1.56,metal,'Chest')
    const panel:P[]=[]
    for(let n=0;n<25;n++){
      const k=n/24,p=pos(s*(1-.38*k),.42+.32*k);p[2]+=1.44;panel.push(p)
      if(n%5===0)jewel(p,3,torso(0,p))
    }
    cord('Filigree',panel,1.13,metal,torso)
    arm(s);leg(s)
  }
}
function arm(s:number){
  const upper=joint('Arm'+s,'Chest',[s*51,183,1]),fore=joint('Elbow'+s,upper,[s*84,269,3]),hand=joint('Hand'+s,fore,[s*123,350,22])
  const pad=(path:Section[]):Section[]=>path.map(([x,y,z,r,h])=>[x*s,y,z,r,h])
  const bind=(v:number,[,y]:P):Bind=>y<195?['Chest',upper,smooth(163,188,y)]:y<302?[upper,fore,smooth(253,286,y)]:[fore,hand,smooth(.934,1.034,v)]
  const wrist=lock('Skin',pad([[36,171,0,5],[48,178,0,17.7],[55,190,1,19.1],[63,212,1,16.4],[72,237,1,15],[83,265,2,12],[87,278,4,13.6],[94,293,7,13.9],[109,322,14,11.7],[119,342,21,8.8,7.8],[123,350,22,8.45,6.95]]),(a,v)=>mix(0xf4b9b7,flesh,.63+.29*cos(a)+.15*sin(v*18)),bind,{u:wristSegments,v:52})
  buildHand(s,wrist)
  lock('Filigree',pad([[116,334,19,11.6],[117,336,19,11.8],[119,340,20,10.55],[121,345,21,10.3]]),metal,fore,{u:28,ripple:(a,t)=>1+.048*cos(a*8)+.046*cos(t*6)})
  for(let j=0;j<10;j++){
    const a=j*tau/10
    bead([s*(120+8.9*sin(a)),343-4.6*sin(a)+cos(5*a),21+10.3*cos(a)],1.7,fore)
  }
  jewel([119*s,341,31],4.25,fore)
}
function leg(s:number){
  const thigh=joint('Thigh'+s,'Hips',[s*25,357,0]),leg=joint('Shin'+s,thigh,[s*30,558,11]),foot=joint('Foot'+s,leg,[s*23,756,0])
  const w=(_:number,[,y,z]:P):Bind=>y<407?['Hips',thigh,smooth(335,391,y+z*.29)]:y<633?[thigh,leg,smooth(533,580,y)]:[leg,foot,smooth(732,768,y)]
  const pad=(path:Section[]):Section[]=>path.map(([x,y,z,r,h])=>[x*s,y,z,r,h])
  lock('Skin',pad([[25,325,0,8],[27,359,0,30,36],[28,399,3,31,35],[31,445,6,28.5,33],[30,511,10,21,23],[30,547,12,18,21],[30,562,12,18,20],[29,586,3,19.7,23],[28,619,-3,21.6,25],[27,654,-4,19,21],[24,718,1,12,13],[23,749,1,11,13],[23,766,4,12,16],[24,788,23,14,17],[25,813,47,16,10],[25,819,61,1]]),(a,t,p)=>mix(0xf1afb0,0xffe6dc,.59+.36*cos(a)-.27*exp(-(((p[1]-553)/18)**2))),w,{u:24})
  lock('Filigree',pad([[30,461,7,29.2,32],[30,473,7,27.8,31],[30,478,7,27,31]]),0xb8a8cd,thigh,{u:24,ripple:(a,t)=>1+.034*sin(9*a+t*3)})
  jewel([s*30,479,40],5,thigh)
  lock('Filigree',pad([[23,708,1,13.8,15],[23,713,1,14.1,15.1],[23,719,1,13.5,14.5]]),metal,leg,{u:24})
  for(let j=0;j<12;j++)bead([s*23+13*sin(j*tau/12),714+2*cos(j*PI),1+15*cos(j*tau/12)],2.5,leg)
  jewel([s*23,718,16],4,leg)
  lock('Satin',pad([[23,754,-14,2],[23,767,-8,14,10],[23,782,3,16,12],[24,799,22,16,9],[25,812,44,18,13],[26,818,63,18,12],[27,822,78,10,8],[27,825,86,.1]]),ivory,foot,{u:24})
  lock('Filigree',pad([[23,765,-8,9],[23,781,-9,5],[23,824,-9,3],[23,831,-9,4]]),metal,foot)
  cord('Filigree',[[s*23,715,14],[s*22,757,17],[s*24,782,37],[s*25,804,53]],1.3,metal,w)
  knot([s*25,805,64],8,foot,0,1.1)
}
