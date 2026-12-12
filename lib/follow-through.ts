import {MathUtils,Quaternion,Vector3} from 'three'
import {aim,between,relative,torsoFrame,type Rotations} from './kinematics'
import {armBase,chest,forelocks,hairPivot,pelvis,unit,type Point} from './rig'

type Particle={at:Vector3; speed:Vector3; goal:Vector3; local:Vector3}
const gravity=new Vector3(0,-9.81/unit,0)
const neutral=new Quaternion()
const neck:Point=[0,164,0],head:Point=[0,129,0]
const point=(base:Point,target:Point,q:Quaternion,origin:Vector3)=>between(base,target).applyQuaternion(q).add(origin)

// Integrate in world space, not on the moving parent. The rest shape already carries
// its upright load, so only the change in gravity in the joint frame bends the spring.
export class FollowThrough {
  private particles=new Map<string,Particle>()
  private dt=0
  private spring(key:string,goal:Vector3,frame:Quaternion,omega:number,drag:number,weight:number,radius:number){
    let state=this.particles.get(key)
    if(!state){
      state={at:goal.clone(),speed:new Vector3(),goal:goal.clone(),local:new Vector3()}
      this.particles.set(key,state)
    }
    const {at,speed,goal:previous,local}=state
    if(this.dt<=0){
      previous.copy(goal);at.copy(local).applyQuaternion(frame).add(goal)
      return local.clone()
    }
    const force=gravity.clone().sub(gravity.clone().applyQuaternion(frame)).multiplyScalar(weight)
    const steps=Math.ceil(this.dt*144),h=this.dt/steps
    const change=goal.clone().sub(previous).divideScalar(this.dt)
    const d=new Vector3(),anchor=new Vector3(),k=omega*omega,c=2*omega*drag
    for(let i=1;i<=steps;i++){
      anchor.lerpVectors(previous,goal,i/steps)
      d.subVectors(anchor,at).multiplyScalar(k).add(force).addScaledVector(change,c*.86)
      speed.addScaledVector(d,h).multiplyScalar(1/(1+c*h+k*h*h))
      at.addScaledVector(speed,h)
      d.subVectors(at,anchor)
      if(d.lengthSq()>radius*radius){
        d.normalize();at.copy(anchor).addScaledVector(d,radius)
        speed.addScaledVector(d,-Math.max(0,speed.dot(d)-change.dot(d)))
      }
    }
    previous.copy(goal)
    local.subVectors(at,goal).applyQuaternion(frame.clone().invert())
    return local.clone()
  }
  solve(q:Rotations,root:Vector3,dt:number,breath:number,hair=1,cloth=1){
    this.dt=dt
    const torso=torsoFrame(q),chestFrame=q.Root.clone().multiply(torso.orientation)
    const center=torso.center.applyQuaternion(q.Root).add(root)
    const neckFrame=chestFrame.clone().multiply(q.Neck),headFrame=neckFrame.clone().multiply(q.Head)
    const crown=point(neck,head,neckFrame,point(chest,neck,chestFrame,center))
    const offsets:Record<string,Point>={Breath:[0,-.36*breath,1.53*breath]}
    const set=(name:string,value:Quaternion)=>{
      if(q[name])q[name].copy(value)
      else q[name]=value
    }
    const hang=(name:string,base:Vector3,frame:Quaternion,length:number,rate:number)=>{
      const axis=new Vector3(0,-length,1.2)
      const target=axis.clone().applyQuaternion(frame).add(base)
      const d=this.spring(name,target,frame,rate,.49,.55,length*.56)
      d.z=Math.max(d.z,-.9)
      set(name,aim(axis,axis.clone().addScaledVector(d,cloth)))
    }
    for(const s of [-1,1]){
      const at=point(chest,[s*21,216,32],chestFrame,center)
      const d=this.spring('Dart'+s,at,chestFrame,29+s*.26,.63,.44,4.62).multiplyScalar(cloth)
      offsets['Dart'+s]=[.29*d.x+s*.23*breath,-.65*d.y-.81*breath,.43*d.z-.12*d.y+1.16*breath]
      const arm=chestFrame.clone().multiply(q['Arm'+s])
      const shoulder=point(chest,armBase(s),chestFrame,center)
      hang('Clasp'+s,point(armBase(s),[s*84,221,16],arm,shoulder),arm,18,18.5)
      const hips=q.Root.clone().multiply(q.Hips),thigh=hips.clone().multiply(q['Thigh'+s])
      const hip:Point=[25*s,357,0]
      hang('Chain'+s,point(hip,[s*40,489,39],thigh,point(pelvis,hip,hips,root)),thigh,9,25)
    }
    hang('Earring',point(head,hairPivot([58,100,15]),headFrame,crown),headFrame,35,13.8)
    for(const [lane,{key,path}] of forelocks.entries()){
      const long=key.startsWith('Fringe'),tuft=key==='Wisp'
      let parent=neutral,start=between(head,path[0])
      for(let i=1;i<path.length;i++){
        const id=key+'_'+(i-1),link=between(path[i-1],path[i])
        const goal=point(head,path[i],headFrame,crown)
        const rate=(long?19:tuft?23:26)+1.8*Math.cos(3*lane)-i*2.35
        const bend=this.spring(id,goal,headFrame,rate,.51,long?.46:.19,(long?4.1:tuft?1.8:1.64)*i)
        if(!tuft)bend.z=MathUtils.clamp(bend.z,long?-1.25:-.83,(long?4.3:1.44)*i)
        const desired=between(head,path[i]).addScaledVector(bend,hair).sub(start)
        const orientation=aim(link,desired)
        const angle=neutral.angleTo(orientation),limit=(long?.057:tuft?.147:.073)*i
        if(angle>limit)orientation.slerp(neutral,1-limit/angle)
        set(id,relative(parent,orientation))
        start.add(link.applyQuaternion(orientation));parent=orientation
      }
    }
    return offsets
  }
}
