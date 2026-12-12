import * as T from 'three'
import { faces, type Settings } from './performance'
import {type Rotations} from './kinematics'
import {unit,skirtRows,skirtBone,cascade,tailPath} from './rig'
import {positionBack,positionSleeves} from './secondary'
import {pattern} from './skirt'
import {playback} from './playback'
import {DrapeSolver} from './dynamics'
import {FollowThrough} from './follow-through'

export interface VoiceFrame { jawOpen?:number; round?:number; smile?:number }
declare global {interface Window { dragonLipSync?:(frame:VoiceFrame|null)=>void }}

class Springs {
  private state = new Map<string,[number,number]>()
  move(key:string,goal:number,dt:number,frequency=9,damping=.68){
    let [v,speed]=this.state.get(key)??[goal,0]
    for(let d=dt;d>0;d-=1/120){
      const step=Math.min(d,1/120)
      speed+=((goal-v)*frequency*frequency-speed*frequency*2*damping)*step
      v+=speed*step
    }
    this.state.set(key,[v,speed]);return v
  }
}
export function animator(root:T.Group,clips:T.AnimationClip[],onEnd:()=>void){
  const spring=new Springs(),solver=new DrapeSolver(),q:Rotations={}
  const bones:Record<string,T.Bone>={},facial:T.Mesh[]=[]
  root.traverse(node=>{
    if(node instanceof T.Bone){bones[node.name]=node;q[node.name]=node.quaternion}
    if(node instanceof T.Mesh&&node.morphTargetDictionary)facial.push(node)
  })
  const player=playback(root,clips,bones,q,onEnd)
  const drapeBase=new Map(Object.values(bones).filter(b=>b.name.startsWith('Silk')).map(b=>[b.name,b.position.clone()]))
  const ornaments=Object.keys(bones).filter(k=>k.startsWith('Pendant'))
  const follow=new FollowThrough()
  const fitted=Object.fromEntries(['Breath','Dart-1','Dart1'].map(name=>[name,bones[name]?.position.clone()]))
  const angles=new T.Euler(0,0,0,'YXZ'),additive=new T.Quaternion()
  const morph:Record<string,number>={}
  facial.forEach(node=>Object.keys(node.morphTargetDictionary!).forEach(k=>morph[k]=0))
  let time=0,nextBlink=3.7,voice:VoiceFrame|null=null
  let previousLift=0,previousAngle=0,wind=0,turn=0
  const lipSync=(frame:VoiceFrame|null)=>{voice=frame}
  function offset(key:string,x:number,y:number,z:number){
    q[key].multiply(additive.setFromEuler(angles.set(x,y,z)))
  }
  const up=new T.Vector3(0,1,0)
  function update(state:Settings,dt:number,cursor:T.Vector2,facing=0){
    const delta=state.playing?dt*state.speed:0
    time+=delta
    const blending=player.update(state,delta)
    // Apply the inspection heading after the mixer so the Turn clip keeps its own footwork.
    if(facing){
      additive.setFromAxisAngle(up,facing)
      q.Root.premultiply(additive)
      bones.Root.position.applyQuaternion(additive)
    }
    const seated=T.MathUtils.clamp((bones.Seat.scale.x-.00001)/.99999,0,1)
    const pose=state.pose
    const custom=(key:string)=>spring.move(key,pose[key]||0,dt,23,.95)
    offset('Head',custom('headPitch')*.57,custom('headYaw')*.95,0)
    offset('Spine',0,0,custom('body')*.53)
    const head=bones.Head.rotation
    const lift=bones.Root.position.y,yaw=angles.setFromQuaternion(q.Root,'YXZ').y+head.y
    if(delta>0){
      wind=T.MathUtils.clamp((lift-previousLift)/delta,-.72,.72)
      const diff=yaw-previousAngle
      turn=T.MathUtils.clamp(Math.atan2(Math.sin(diff),Math.cos(diff))/delta,-2,2)
      previousLift=lift;previousAngle=yaw
    }
    const step=state.action===1||state.action===2
    const move=state.action===2?1.67:step?1.35:1
    const hair=Number(state.hair),cloth=Number(state.cloth)
    let adjustLeg=false
    const reach=blending?4*seated*(1-seated):0
    for(const s of [-1,1]){
      const id=s===1?'L':'R',leg=custom('leg'+id)
      adjustLeg ||= Math.abs(leg)>.001
      offset('Arm'+s,-.225*reach,0,s*(custom('arm'+id)*2.28+.178*reach))
      offset('Elbow'+s,-custom('fore'+id)*2.3-.23*reach,0,0)
      offset('Thigh'+s,-leg*1.25,0,0)
    }
    solver.begin(delta,q.Root,bones.Root.position,state.hair,state.cloth,state.inertia)
    positionBack(q,{
      solver,sit:seated,lift:lift/unit,
      flap:spring.move('flap',Number(state.wing)*Math.sin(time*1.54),dt,9),
      fold:T.MathUtils.clamp(spring.move('fold',1-state.spread,dt,9,.88),0,1),
      curl:spring.move('curl',state.curl,dt,10,.88),
      hair:cascade.map((_,i)=>spring.move('locks'+i,hair*i*(.81*Math.sin(time*1.69-i*.51)*move+.76*turn+.65*wind-.71*head.y),delta,13-1.24*i,.78)),
      tail:tailPath.map((_,i)=>spring.move('tail'+i,Number(state.tail)*i*(1.71*Math.sin(time*1.58-i*.434)-.87*turn),delta,8-i*.26,.72)),
    })
    positionSleeves(q,seated,Number(step),(s,i,origin)=>{
      const k=i/6,scale=cloth*k*(1-.61*seated),id='fall'+s+'_'+i
      const lag=(axis:'x'|'z')=>T.MathUtils.clamp(spring.move(id+axis,origin[axis],delta,19-11*k,.69)-origin[axis],-38,38)
      const twist=spring.move(id+'twist',s*turn*6+wind*5,delta,13-7*k,.63)
      return [scale*lag('x')*.42,scale*(lag('z')*.5+twist*.44)]
    },solver)
    const respiration=.86*Math.sin(1.21*time-.41)+.14*Math.sin(2.42*time-.28)
    const fittedOffsets=follow.solve(q,bones.Root.position.clone().divideScalar(unit),delta,respiration,hair*state.inertia,cloth*state.inertia)
    for(const [key,[x,y,z]] of Object.entries(fittedOffsets)){
      const base=fitted[key]
      if(base)bones[key].position.set(base.x+x*unit,base.y-y*unit,base.z+z*unit)
    }
    const fit=adjustLeg||blending?pattern(q,lift/unit,seated,time,move*.48):null
    for(let row=1;row<skirtRows.length;row++){
      const k=row/(skirtRows.length-1)
      const drag=1-.29*k**5
      const swing=cloth*k*k*drag*(2.25*Math.sin(time*1.86-1.7*k)*move+5.5*turn+3.4*wind)
      const d=spring.move('Silk'+row,swing,delta,14-row*.96,.74+.13*k)
      for(let i=0;i<8;i++){
        const name=skirtBone(i,row),p=bones[name].position
        if(fit){
          const [x,y,z]=fit[name]
          p.copy(drapeBase.get(name)!).addScaledVector(new T.Vector3(x,-y,z),unit)
        }
        p.x+=unit*d;p.z+=unit*d*.47*Math.sin(i*Math.PI/4)
      }
    }
    solver.skirtStep(bones)
    for(const key of ornaments){
      const d=spring.move(key,cloth*(.054*Math.sin(time*2.4+key.length)*move+.15*wind+.064*turn),delta,11,.57)
      offset(key,-Math.abs(d),0,d)
    }
    if(time>nextBlink+.22)nextBlink=time+2.8+Math.random()*3
    const blink=state.blink?Math.max(0,1-Math.abs(time-nextBlink-.108)/.108):0
    for(const key in morph){
      let value=state.face[key]??((faces[state.expression][key]||0)*state.fade)
      if(voice&&['jawOpen','round','smile'].includes(key)){
        const v=voice[key as keyof VoiceFrame];if(typeof v==='number'&&Number.isFinite(v))value=T.MathUtils.clamp(v,0,1)
      }
      if(state.gaze&&state.face[key]===undefined){
        if(key==='lookX')value+=cursor.x*.72+.12*Math.sin(time*1.5)
        if(key==='lookY')value+=cursor.y*.55+.08*Math.sin(time*.71)
      }
      if(key.startsWith('blink'))value=Math.max(blink,value)
      morph[key]=T.MathUtils.damp(morph[key],T.MathUtils.clamp(value,-1,1),key.startsWith('blink')?52:14,dt)
    }
    const openness=1-Math.max(morph.blinkL,morph.blinkR)
    for(const mesh of facial)for(const [key,i] of Object.entries(mesh.morphTargetDictionary!))mesh.morphTargetInfluences![i]=morph[key]*(key==='wide'||key.startsWith('look')?openness:1)
  }
  return {update,lipSync,focus(out:T.Vector3){return bones.Head.localToWorld(out.set(0,.065,.062))},dispose:player.dispose}
}
