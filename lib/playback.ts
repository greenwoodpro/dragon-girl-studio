import {AnimationMixer,LoopOnce,LoopRepeat,MathUtils,Vector3,type AnimationClip,type AnimationAction,type Bone,type Group,type SkinnedMesh} from 'three'
import {floorLine,pelvis,unit} from './rig'
import {type Rotations,legPoints,plantFoot} from './kinematics'
import type {Settings} from './performance'

function snapshot(bone:Bone){
  return {rotation:bone.quaternion.clone(),position:bone.position.clone(),scale:bone.scale.clone()}
}
export function playback(root:Group,clips:AnimationClip[],bones:Record<string,Bone>,q:Rotations,onEnd:()=>void){
  const mixer=new AnimationMixer(root),actions=clips.map(clip=>mixer.clipAction(clip))
  let action:AnimationAction|undefined,revision=-1,progress=1,duration=.36
  const records=Object.values(bones).map(bone=>({bone,baked:snapshot(bone),from:snapshot(bone),pose:snapshot(bone)}))
  const sole=(root.getObjectByName('Outsole') as SkinnedMesh).geometry.getAttribute('position')
  const feet=[-1,1].map(s=>{
    const tread:Vector3[]=[]
    const ankle=new Vector3(s*23,floorLine-756,0)
    for(let i=0;i<sole.count;i++)if(sole.getX(i)*s>0){
      tread.push(new Vector3().fromBufferAttribute(sole,i).divideScalar(unit).sub(ankle))
    }
    return {s,tread,...legPoints(q,s)}
  })
  const acceleration=new Vector3()
  mixer.addEventListener('finished',e=>{if(e.action===action)onEnd()})
  function update(state:Settings,delta:number){
    // Three's mixer skips identical tracks, so remove all procedural offsets before evaluating it.
    for(const {bone,baked} of records){
      bone.position.copy(baked.position);bone.quaternion.copy(baked.rotation);bone.scale.copy(baked.scale)
    }
    if(actions[state.action]!==action||state.revision!==revision){
      if(action){
        for(const {bone,pose,from} of records){
          from.position.copy(pose.position);from.rotation.copy(pose.rotation);from.scale.copy(pose.scale)
          bone.quaternion.copy(pose.rotation)
        }
        for(const foot of feet){
          const p=legPoints(q,foot.s)
          foot.ankle.copy(p.ankle);foot.orientation.copy(p.orientation)
        }
        progress=0;duration=state.action===4||action===actions[4]?.75:.36
        action.stop()
      }
      action=actions[state.action].reset().play();revision=state.revision
    }
    action.setLoop(state.loop?LoopRepeat:LoopOnce,state.loop?Infinity:1)
    action.clampWhenFinished=!state.loop
    if(state.playing&&action.paused)action.reset().play()
    mixer.update(delta)
    progress=Math.min(1,progress+delta/duration)
    const alpha=MathUtils.smootherstep(progress,0,1)
    const targets=progress<1?feet.map(({s})=>legPoints(q,s)):[]
    for(const {bone,baked,from} of records){
      baked.rotation.copy(bone.quaternion);baked.position.copy(bone.position);baked.scale.copy(bone.scale)
      if(progress===1)continue
      bone.quaternion.slerpQuaternions(from.rotation,baked.rotation,alpha)
      bone.position.lerpVectors(from.position,baked.position,alpha)
      bone.scale.lerpVectors(from.scale,baked.scale,alpha)
    }
    if(progress<1){
      feet.forEach(({s,ankle,orientation,tread},i)=>{
        const target=targets[i]
        const to=acceleration.lerpVectors(ankle,target.ankle,alpha)
        const leg:Rotations={Hips:q.Hips}
        const shoe=orientation.clone().slerp(target.orientation,alpha)
        // Interpolating rotations can move the heel below both endpoint planes.
        const down=new Vector3(0,-1,0).applyQuaternion(shoe.clone().invert())
        let support=0
        for(const p of tread)support=Math.max(support,p.dot(down))
        to.y=Math.max(to.y,support+.031-(floorLine-pelvis[1])-bones.Root.position.y/unit)
        plantFoot(leg,s,to,shoe)
        for(const key of ['Thigh'+s,'Shin'+s,'Foot'+s])q[key].copy(leg[key])
      })
    }
    for(const {bone,pose} of records){
      pose.rotation.copy(bone.quaternion);pose.position.copy(bone.position);pose.scale.copy(bone.scale)
    }
    return progress<1
  }
  return {update,dispose(){mixer.stopAllAction();mixer.uncacheRoot(root)}}
}
