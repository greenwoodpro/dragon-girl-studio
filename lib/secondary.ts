import {MathUtils,Quaternion,Vector3} from 'three'
import {type Point,cascade,chest,floorLine,pelvis,seatedDrop,seatedTail,sideLocks,tailPath,tailRadii,wingBase,wingKnuckle} from './rig'
import {type Rotations,aim,between,relative,rotation,torsoFrame,legPoints} from './kinematics'

const {clamp,lerp,smoothstep}=MathUtils
const {min,max,sin,cos,sqrt}=Math
const up=new Vector3(0,1,0),forward=new Vector3(0,0,1)
export interface BackDrive {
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
    wings.push({a,b:socket,r:8},{a:socket,b:elbow,r:8},{a:elbow,b:spar,r:5})
  }
  const {center,orientation}=torsoFrame(q),toChest=orientation.clone().invert()
  const tail=solveTail(q,drive).slice(0,4).map(p=>p.sub(center).applyQuaternion(toChest))
  const obstacles=wings.slice()
  for(let i=1;i<tail.length;i++)obstacles.push({a:tail[i-1],b:tail[i],r:max(tailRadii[i],tailRadii[i-1])+3})
  const locks=cascade.map((p,i)=>{
    const v=between(chest,p),f=hair[i]||0
    v.x+=f;v.z+=.28*f
    return v
  })
  follow(q,'Cascade',cascade,locks[0],new Quaternion(),locks,(p,i)=>{
    const span=i>4?34:46
    for(const c of obstacles){
      for(const x of [-span,-span/2,0,span/2,span])clearCapsule(p,c,-1,i>4?12:18,x)
    }
  })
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

export function positionSleeves(q:Rotations,sit:number,travel:number){
  const chestFrame=torsoFrame(q).orientation
  for(const s of [-1,1]){
    const arm=chestFrame.clone().multiply(q['Arm'+s])
    const forearm=arm.clone().multiply(q['Elbow'+s])
    const wrist=new Vector3(10*s,-48,7).applyQuaternion(arm)
      .add(new Vector3(39*s,-81,19).applyQuaternion(forearm))
    const tip=new Vector3(24*s,-52,4).applyQuaternion(forearm.multiply(q['Hand'+s])).add(wrist)
    const near=smoothstep(-wrist.y,66,109)*(1-smoothstep(min(wrist.z,tip.z+27),-28,52))
    const sweep=near*(1-sit)
    const fall=rotation(lerp(.026,-.368,sit)+(.215+.027*travel)*sweep,.04*s,s*(.038+.066*sit+.145*sweep))
    // Bend behind the moving hand, then let the free length hang down again.
    const key='Drape'+s+'_'
    turnJoint(q,key+'0',relative(arm,fall))
    turnJoint(q,key+'1',rotation(.47*sweep))
    turnJoint(q,key+'2',rotation(-.44*sweep,0,-.17*s*sweep))
    turnJoint(q,key+'3',rotation(-.37*sweep))
  }
}
export function pendants(q:Rotations,sit:number){
  for(const [name,z] of [['0.05',-1],['0.63',.25],['0.85',.7],['0.96',1]] as const){
    turnJoint(q,'Pendant'+name,rotation(-1.35*sit,0,z*.16*sit))
  }
}
