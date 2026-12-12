import { type P,type Bind,type Section,PI,tau,sin,cos,smooth,abs,mix,lock,cord,bead,jewel,joint,knot,surface,lerp,exp,spline } from './mesh'
import {buildHand,wristSegments} from './hand'
const flesh=0xffe3d7, ivory=0xfffbff, metal=0xae9bc6
export const torso=(_:number,[,y]:P):Bind=>y<264?['Spine','Chest',smooth(264,213,y)]:['Hips','Spine',smooth(326,264,y)]
export function body(){
  joint('Root','',[0,831,0]);joint('Hips','Root',[0,345,0]);joint('Spine','Hips',[0,276,0]);joint('Chest','Spine',[0,215,0]);joint('Neck','Chest',[0,164,0])
  lock('Skin',[[0,113,0,16],[0,140,0,14.6,17],[0,154,0,17.8,21]],(a,v)=>mix(0xe7a8ac,flesh,.62+.24*cos(a)-.15*v),(_,p)=>['Chest','Neck',smooth(169,131,p[1])],{u:48})
  const profile=spline([[18,22,153],[25,27,166],[44,46,190],[47,63,206],[46.8,66,222],[40,53,236],[35,44,252],[33.6,42,276],[40,42,299],[50,45,322],[56,46,349],[53,42,371],[31,23,385]])
  const back = spline([21,24,29.4,31,30,28,25,23.5,30,39,44,40,22].map(d => [d,0,0]))
  const bell=(d:number,r:number)=>exp(-((d/r)**2))
  const plunge=7/12
  // Both sides of the halter share the same seam and weights, even in a bow.
  const cut=(v:number)=>.34+1.01*smooth(.028,.29,v)+.31*smooth(.26,.416,v)
    +(PI-1.66)*Math.min(1,Math.max(0,(v-.395)/(plunge-.395)))**1.37
  const pos=(a:number,v:number):P=>{
    const [r,d,y]=profile(v),c=cos(a)
    const shoulder=bell(y-177,11)*smooth(.48,.94,abs(sin(a)))
    const x=sin(a)*(r+14.5*shoulder)
    const cup=bell(y-216,18.4),waist=bell(y-262,24)
    const support=4.7*bell(abs(x)-17,13)-1.05*bell(x,6.5)
    const stretch=(.48*sin(a*12-.072*y)+.34*cos(a*17+.14*y))*(.22+.78*waist)
    const front=c*d+(cup*support+stretch)*smooth(.02,.66,c)
    const blades=bell(y-206,23)*bell(abs(x)-19,10)
    const groove=(1.13*bell(x,6.1)-1.18*blades)*smooth(-.21,-.79,c)
    const rear=c*back(v)[0]+groove
    const z=lerp(rear,front,smooth(-.19,.34,c))
    return [x,y,z]
  }
  surface('Bodice',88,120,(u,v)=>{
    const a=(2*u-1)*cut(v),p=pos(a,v),y=p[1]
    const under=bell(y-237+2.5*cos(6*a),5.7)*smooth(.02,.68,cos(a))
    const tension=.051*sin(y*.43-6*abs(a))+.043*cos(10*a+.06*y)
    const col=mix(0xb09fca,ivory,.83+.115*cos(a)+tension-.29*under-.13*bell(y-231,9))
    return [p,col,torso(v,p)]
  })
  surface('Skin',76,70,(u,t)=>{
    const v=t*plunge,a=lerp(cut(v),tau-cut(v),u),p=pos(a,v)
    const [x,y]=p,spine=bell(x,4.8)*bell(y-222,54)
    const scapula=bell(abs(x)-20,8)*bell(y-213,23)
    const hem=bell((PI-cut(v))*(1-abs(2*u-1)),.12)
    const tone=.88-.26*spine-.18*scapula-.22*hem-.36*bell(y-160,13)+.083*cos(a*3)
    return [p,mix(0xe3a1a9,0xffe6db,tone),torso(v,p)]
  })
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
    const edge=(v:number,offset=0):P=>{
      const a=s*(cut(v)-offset),p=pos(a,v)
      p[0]+=.91*sin(a);p[2]+=1.14*cos(a)
      return p
    }
    const path=Array.from({length:71},(_,n)=>edge(plunge*n/70))
    cord('Filigree',path,1.21,0x9985ae,torso,8,106)
    cord('Lace',path.map((_,n)=>edge(plunge*n/70,.093)),.69,0xe1d6ed,torso,6,95)
    let dist=0
    path.forEach((p,n)=>{
      if(n>0)dist+=Math.hypot(...p.map((k,i)=>k-path[n-1][i]))
      if(dist>5.25){bead(p,1.52,torso(0,p),ivory);dist=0}
    })
    const chain:P[]=[]
    for(let i=0;i<=23;i++){
      const k=i/23,a=s*(PI-1.04*k),p=pos(a,plunge+.17*k)
      p[0]+=2*sin(a);p[2]+=2*cos(a)
      chain.push(p)
      if(i===0&&s===1||i===13)jewel(p,i===0?4.4:2.8,torso(0,p),1.33)
    }
    cord('Filigree',chain,1.02,metal,torso)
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
