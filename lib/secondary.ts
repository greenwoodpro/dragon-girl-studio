import {MathUtils,Quaternion,Vector3} from 'three'
import {type Point,armBase,chest,floorLine,lockLanes,pelvis,seatedDrop,seatedTail,sideLocks,sleevePath,tailPath,tailRadii,wingBase,wingKnuckle} from './rig'
import {type Rotations,aim,between,relative,rotation,torsoFrame,legPoints} from './kinematics'

const {clamp,lerp,smoothstep}=MathUtils
const {min,max,sin,cos,sqrt}=Math
const up=new Vector3(0,1,0),forward=new Vector3(0,0,1)
import type {DrapeSolver} from './dynamics'
export interface BackDrive {
  solver?:DrapeSolver
  lift:number
  sit:number
  flap:number
  fold:number
  curl:number
  tail:number[]
  hair:number[]
}
interface Capsule {a:Vector3;b:Vector3;r:number}

// Project along the depth axis of the chest. A strand stays on its assigned side even after a large head turn.
function clearCapsule(p:Vector3,body:Capsule,side:number,radius:number,offset=0){
  const {a,b,r}=body,dx=b.x-a.x,dy=b.y-a.y
  const t=clamp(((p.x+offset-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy+.00001),0,1)
  const dist=(p.x+offset-a.x-dx*t)**2+(p.y-a.y-dy*t)**2
  const square=(r+radius)**2-dist
  if(square<=0)return
  const z=lerp(a.z,b.z,t)+side*sqrt(square)
  if((p.z-z)*side<0)p.z=z
}

function turnJoint(q:Rotations,key:string,value:Quaternion){
  if(q[key])q[key].copy(value)
  else q[key]=value
}
function follow(q:Rotations,prefix:string,path:Point[],origin:Vector3,parent:Quaternion,goals:Vector3[],constrain:(p:Vector3,i:number)=>void){
  const points=[origin]
  let prev=parent
  for(let i=1;i<path.length;i++){
    const bone=between(path[i-1],path[i]),length=bone.length(),start=points[i-1]
    const next=goals[i].clone()
    for(let n=0;n<4;n++){
      constrain(next,i)
      next.sub(start).setLength(length).add(start)
    }
    const orientation=aim(bone,next.clone().sub(start))
    turnJoint(q,prefix+(i-1),relative(prev,orientation))
    prev=orientation;points.push(next)
  }
  return points
}

function solveTail(q:Rotations,drive:BackDrive){
  const {sit,lift,curl,tail}=drive
  const bend=new Vector3()
  const stride=Math.max(-legPoints(q,-1).ankle.z,-legPoints(q,1).ankle.z)
  const clearance=88*smoothstep(stride,54,187)
  const goals=tailPath.map((p,i)=>{
    if(i>4){
      const amount=curl*((i-4)/8)**1.35
      const link=between(tailPath[i-1],p)
      const twisted=link.clone().applyAxisAngle(forward,-2.24*amount).applyAxisAngle(up,.5*sit*amount)
      bend.add(twisted.sub(link))
    }
    const swing=tail[i]||0
    const goal=between(pelvis,p).lerp(between(pelvis,seatedTail[i]),sit)
    goal.lerp(goal.clone().applyQuaternion(q.Hips),1-smoothstep(i,0,7))
    goal.addScaledVector(bend,1-.36*sit)
    goal.x+=swing;goal.z+=swing*.42-curl*max(0,i-4)*3-clearance*smoothstep(i,2,7)
    goal.y+=swing*.25
    return goal
  })
  const bottom=pelvis[1]-floorLine-lift
  return follow(q,'Tail',tailPath,goals[0],q.Hips,goals,(p,i)=>{
    const radius=tailRadii[i]*1.065+3
    p.y=max(p.y,bottom+radius)
    if(i<2)return
    const v=clamp((pelvis[1]-p.y-319)/(495-sit*seatedDrop),0,1),k=v**2.8
    const width=73+124*k+radius+sit*21
    const section=1-((p.x-19*k)/width)**2
    if(section>0)p.z=min(p.z,-53*k-(75+112*k+radius)*sqrt(section)-sit*13)
  })
}

export function positionBack(q:Rotations,drive:BackDrive){
  const {flap,fold,hair}=drive
  const wings:Capsule[]=[]
  for(const s of [-1,1]){
    const a=between(chest,wingBase(s))
    const wing=rotation(.026*flap,s*(-.15*fold+.052*flap),s*(.036*flap+.013*fold))
    const fan=rotation(-.033*flap,s*(.92*fold+.053*flap),s*(-.12*fold+.02*flap))
    turnJoint(q,'Wing'+s,wing);turnJoint(q,'Fan'+s,fan)
    const elbow=between(wingBase(s),wingKnuckle(s)).applyQuaternion(wing).add(a)
    const socket=between(wingBase(s),[s*55,237,-69]).applyQuaternion(wing).add(a)
    const spar=between(wingKnuckle(s),[s*87,288,-92]).applyQuaternion(fan).applyQuaternion(wing).add(elbow)
    const point=between(wingBase(s),[s*82,178,-85]).applyQuaternion(wing).add(a)
    wings.push({a,b:socket,r:8},{a:socket,b:elbow,r:8},{a:elbow,b:spar,r:5},{a:elbow,b:point,r:5})
  }
  const {center,orientation}=torsoFrame(q),toChest=orientation.clone().invert()
  const tail=solveTail(q,drive).slice(0,4).map(p=>p.sub(center).applyQuaternion(toChest))
  const obstacles=wings.slice()
  for(let i=1;i<tail.length;i++)obstacles.push({a:tail[i-1],b:tail[i],r:max(tailRadii[i],tailRadii[i-1])+3})
  const gravity=new Vector3(0,-1,0).applyQuaternion(toChest)
  const head=q.Neck.clone().multiply(q.Head)
  for(const [lane,{prefix,span,path}] of lockLanes.entries()){
    const root=between(chest,path[0])
    const swept=between([0,129,0],path[0])
    const twist=swept.clone().applyQuaternion(head).sub(swept)
    const goals=path.map((p,i)=>{
      const v=between(chest,p),soft=smoothstep(i,0,5)
      const f=lerp(hair[i]||0,hair[max(0,i-1)]||0,.29*lane)
      if(prefix==='Nape'){
        v.addScaledVector(twist,.18*(1-soft))
        v.x+=clamp(f*.4+gravity.x*i*2,-4,4)
        v.z+=clamp(gravity.z*i*4,-12,1.3)
        return v
      }
      v.addScaledVector(twist,(prefix==='Mantle'?.28:.48)*(1-soft))
      v.x+=f*(1+.15*lane)+gravity.x*(root.y-v.y)*(.22+.15*soft)
      v.z+=.28*f+clamp(gravity.z*soft*41,-16,13)
      if(prefix==='Mantle'){
        const close=smoothstep(fold,.07,1)*smoothstep(i,.36,3.86)
        v.x=lerp(v.x,-26+f*.37,close)
        v.z-=close*18
      }
      return v
    })
    drive.solver?.project(prefix,path,goals,orientation,center)
    follow(q,prefix,path,root,new Quaternion(),goals,(p,i)=>{
      if(prefix==='Nape'){
        const depth=path[i][2]
        p.z=clamp(p.z,depth-11,depth+1.6)
        if(i>=5) for(const c of obstacles.slice(wings.length))clearCapsule(p,c,-1,5)
        return
      }
      for(const c of obstacles){
        for(let j=-2;j<=2;j++)clearCapsule(p,c,-1,i>4?15:17,j*span*.57)
      }
    })
  }
  for(const s of [-1,1]){
    const path=sideLocks(s)
    const goals=path.map((p,i)=>{
      const v=between(chest,p),f=hair[i+1]||0
      v.x+=.63*f;v.z+=s*.45*f
      return v
    })
    follow(q,'Curl'+s+'_',path,goals[0],new Quaternion(),goals,(p,i)=>{
      if(i>1)for(const c of wings)clearCapsule(p,c,1,15)
    })
  }
}

type SleeveResponse=(side:number,index:number,origin:Vector3)=>[number,number]

export function positionSleeves(q:Rotations,sit:number,travel:number,response?:SleeveResponse,solver?:DrapeSolver){
  const {orientation,center}=torsoFrame(q)
  const left=legPoints(q,-1),right=legPoints(q,1)
  const support=smoothstep(Math.max(Math.abs(left.knee.x),Math.abs(right.knee.x)),40,79)
  const bend=smoothstep(Math.max(Math.abs(left.knee.z),Math.abs(right.knee.z)),63,112)
  const transition=4*sit*(1-sit)
  for(const s of [-1,1]){
    const path=sleevePath(s),base=armBase(s)
    const arm=orientation.clone().multiply(q['Arm'+s])
    const forearm=arm.clone().multiply(q['Elbow'+s])
    const shoulder=between(chest,base).applyQuaternion(orientation).add(center)
    const elbow=between(base,path[0]).applyQuaternion(arm).add(shoulder)
    const wrist=new Vector3(39*s,-81,19).applyQuaternion(forearm).add(elbow)
    const tip=new Vector3(24*s,-52,4).applyQuaternion(forearm.clone().multiply(q['Hand'+s])).add(wrist)
    const hand={a:wrist,b:tip,r:15}
    const reach=smoothstep(elbow.x*s,90,154)
    const goals=path.map((station,i)=>{
      const v=between(path[0],station),k=i/(path.length-1)
      const [x,z]=response?.(s,i,elbow)??[0,0]
      v.x=v.x*(1-.9*reach)+s*sit*24*k+x
      v.z+=z-travel*(5*k+14*smoothstep(i,1,3)+10*smoothstep(i,0,2)*(1-smoothstep(i,3,5)))+13*sit*k
      return v.add(elbow)
    })
    solver?.project('Drape'+s,path,goals)
    // The long side is supported by the elbow, not the wrist. Project the free length
    // against the hand and skirt in the gravity frame before returning to arm space.
    follow(q,'Drape'+s+'_',path,elbow,arm,goals,(p,i)=>{
      const y=pelvis[1]-p.y
      const depth=clamp((y-318)/(495-sit*seatedDrop),0,1)
      const spread=depth**2.8
      const lap=smoothstep(depth,.025,.28)
      const flare=smoothstep(y,418-47*sit,664-106*sit)
      const sideTrain=(s<0?49*flare:0)+13*smoothstep(y,399-47*sit,504-50*sit)
      const hem=72+135*spread+(14+25*sit+14*travel)*lap
      const depthOffset=p.z+53*spread-66*sit*lap
      const contact=sqrt(max(0,1-(depthOffset/(hem+53))**2))
      const lean=smoothstep(Math.abs(q.Hips.z),.015,.032)
      const room=Math.max(54*support,52*lean,20*bend)*(1-sit)+43*sit+42*transition
      const width=(hem+sideTrain)*contact+19+spread*s*19+10*smoothstep(y,414,496)
        +room*smoothstep(y,305-45*sit,427-56*sit)
        +24*travel*smoothstep(y,397,512)+11*smoothstep(y,430,513)
      p.x=s*max(p.x*s,width,57)
      if(i<=3){
        clearCapsule(p,hand,-1,29+5*travel,-7*s)
        clearCapsule(p,hand,-1,(i===3?33:20)+5*travel,9*s)
      }
    })
  }
}
export function pendants(q:Rotations,sit:number){
  for(const [name,z] of [['0.05',-1],['0.63',.25],['0.85',.7],['0.96',1]] as const){
    turnJoint(q,'Pendant'+name,rotation(-1.35*sit,0,z*.16*sit))
  }
}
