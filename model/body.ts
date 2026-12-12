import { type P,type Bind,type Section,PI,tau,sin,cos,smooth,abs,mix,lock,cord,bead,jewel,joint,surface,lerp,exp,spline } from './mesh'
import {ankleSegments,slipper} from './slipper'
import {buildHand,wristSegments} from './hand'
import {collar,setting} from './finery'
const flesh=0xffece3, ivory=0xfffbff, metal=0xa79bb8
const bell=(d:number,r:number)=>exp(-((d/r)**2))
export function torso(_:number,[x,y,z]:P):Bind{
  const base:[string,string,number]=y<264?['Spine','Chest',smooth(264,213,y)]:['Hips','Spine',smooth(326,264,y)]
  const side=smooth(-14,14,x)
  const lift=smooth(176,211,y)*smooth(255,224,y)*smooth(1,32,z)
  if(lift>0)return {a:base,b:['Dart-1','Dart1',side],t:lift}
  const waist=smooth(246,269,y)*smooth(318,275,y)*smooth(0,30,z)
  return waist>0?{a:base,b:['Breath','Breath',0],t:waist}:base
}
export function body(){
  joint('Root','',[0,831,0]);joint('Hips','Root',[0,345,0]);joint('Spine','Hips',[0,276,0]);joint('Chest','Spine',[0,215,0]);joint('Neck','Chest',[0,164,0])
  lock('Skin',[[0,113,0,16],[0,140,0,14.6,17],[0,154,0,17.8,21]],(a,v)=>mix(0xe7a8ac,flesh,.62+.24*cos(a)-.15*v),(_,p)=>['Chest','Neck',smooth(169,131,p[1])],{u:48})
  joint('Breath','Spine',[0,273,20])
  for(const s of [-1,1])joint('Dart'+s,'Chest',[s*21,216,32])
  const profile=spline([[18,22,153],[25,27,166],[40,43.6,190],[45.3,59.1,206],[46.5,61,222],[40.7,47.6,236],[35.5,40.1,252],[32.8,37.2,276],[39.3,38.1,299],[50,44.5,322],[56,46,349],[53,42,371],[31,23,385]])
  const back = spline([21,24,29.4,31,30,28,25,23.5,30,39,44,40,22].map(d => [d,0,0]))
  const plunge=7/12
  // Both sides of the halter share the same seam and weights, even in a bow.
  const cut=(v:number)=>.36+.673*smooth(.018,.234,v)+.49*smooth(.262,.424,v)
    +(PI-1.523)*Math.min(1,Math.max(0,(v-.399)/(plunge-.399)))**1.31
  const pos=(a:number,v:number):P=>{
    const [r,d,y]=profile(v),c=cos(a)
    const shoulder=bell(y-177,11)*smooth(.48,.94,abs(sin(a)))
    const side=smooth(.56,.97,abs(sin(a)))
    const cup=bell(y-217,y<217?20.7:14.85),waist=bell(y-262,24)
    const x=sin(a)*(r+14.5*shoulder+side*(1.2*cup-2.26*bell(y-194,10)-.86*bell(y-268,17)))
    const support=9.4*bell(abs(x)-23,18.9)-.77*bell(x,7)+4.55*bell(abs(x)-39,10)
    const stretch=(.38*sin(a*12-.072*y)+.31*cos(a*17+.14*y))*(.12+.88*waist)
    const tension=waist*(1.12*bell(abs(x)-12,9)-.82*bell(x,3.4))+.83*bell(y-294,13)
    const undercut=1.43*bell(y-238+1.8*cos(a*5),5.55)
    const front=c*d+(cup*support+stretch+tension-undercut)*smooth(.02,.65,c)+3.25*side*cup*smooth(-.1,.43,c)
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
  collar()
  for(const [v,r] of [[.18,1.7],[.265,1.7],[.334,2.1],[.419,4.22],[.494,3.39]]){
    const p=pos(0,v);p[2]+=1.39
    jewel(p,r,torso(0,p),1.39)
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
        cord('Lace',ribbon,.82,0xc5b8d0,torso,6,rows*8)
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
  setting(s,'wrist')
}
function leg(s:number){
  const thigh=joint('Thigh'+s,'Hips',[s*25,357,0]),leg=joint('Shin'+s,thigh,[s*30,558,11]),foot=joint('Foot'+s,leg,[s*23,756,0])
  const w=(_:number,[,y,z]:P):Bind=>y<407?['Hips',thigh,smooth(335,391,y+z*.29)]:y<633?[thigh,leg,smooth(533,580,y)]:[leg,foot,smooth(730,755,y)]
  const pad=(path:Section[]):Section[]=>path.map(([x,y,z,r,h])=>[x*s,y,z,r,h])
  const calf=lock('Skin',pad([[25,325,0,8],[27,359,0,30,36],[28,399,3,31,35],[31,445,6,28.5,33],[30,511,10,21,23],[30,547,12,18,21],[30,562,12,18,20],[29,586,3,19.7,23],[28,619,-3,21.6,25],[27,654,-4,19,21],[25.1,688,-1.4,14.4,16],[24,713,1,12.1,13.7],[23,730,1,11.3,13],[23,744,1,11.35,13.55]]),(a,t,[,y])=>{
    const knee=bell(y-554,17)*(.69+.31*cos(3*a))
    const shade=.84+.16*cos(a)-.17*sin(a)*s-.28*knee-.18*bell(y-581,9)-.19*bell(y-477,13)
    return mix(0xec9ea6,flesh,shade)
  },w,{u:ankleSegments,v:104,shape:([x,y,z])=>{
    const lateral=s*x-30, patella=bell(y-557,10)*bell(lateral,9)*smooth(17,29,z)
    const inner=bell(y-520,20)*bell(lateral+14,7)
    const calf=bell(y-612,36),taper=smooth(702,675,y)
    return [x+s*taper*(.85*calf-1.2*inner+.66*bell(y-564,7)*Math.tanh(lateral/8)),y,
      z+taper*(1.12*patella-.89*bell(y-570,5)+.89*inner-.97*calf+.67*bell(lateral,4)*calf)]
  }})
  setting(s,'leg')
  slipper(s,calf,w)
}
