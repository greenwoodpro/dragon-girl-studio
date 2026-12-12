import {Euler,Matrix4,Quaternion,Vector3} from 'three'
import {type Point,armBase,chest,pelvis,spine} from './rig'

export type Rotations=Record<string,Quaternion>
export const rotation=(x=0,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(x,y,z,'YXZ'))
export const relative=(parent:Quaternion,world:Quaternion)=>parent.clone().invert().multiply(world)
export const vector=([x,y,z]:Point)=>new Vector3(x,-y,z)
export const between=(a:Point,b:Point)=>vector(b).sub(vector(a))
export const aim=(a:Vector3,b:Vector3)=>new Quaternion().setFromUnitVectors(a.clone().normalize(),b.clone().normalize())

export function torsoFrame(q:Rotations){
  const waist=q.Hips.clone().multiply(q.Spine)
  const center=between(pelvis,spine).applyQuaternion(q.Hips).add(between(spine,chest).applyQuaternion(waist))
  return {center,orientation:waist.multiply(q.Chest)}
}
function twoLink(first:Vector3,second:Vector3,to:Vector3,pole:Vector3){
  const a=first.length(),b=second.length()
  const d=Math.max(Math.abs(a-b)+.01,Math.min(a+b-.015,to.length()))
  const axis=to.clone().normalize(),projection=(a*a-b*b+d*d)/(2*d)
  const bend=pole.clone().addScaledVector(axis,-pole.dot(axis)).normalize()
  const upper=axis.clone().multiplyScalar(projection).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-projection*projection)))
  const lower=axis.multiplyScalar(d).sub(upper)
  const shoulder=aim(first,upper)
  const elbow=aim(second.applyQuaternion(shoulder),lower).multiply(shoulder)
  return {shoulder,elbow}
}

const upperLeg=(s:number)=>new Vector3(s*5,-201,11)
const lowerLeg=(s:number)=>new Vector3(-7*s,-198,-11)
const hip=(s:number)=>new Vector3(25*s,-12,0)

// Endpoints are in the unspun character frame, measured from the pelvis pivot.
export function plantFoot(q:Rotations,s:number,target:Vector3,orientation:Quaternion){
  const offset=hip(s).applyQuaternion(q.Hips)
  const {shoulder,elbow}=twoLink(upperLeg(s),lowerLeg(s),target.clone().sub(offset),new Vector3(.083*s,0,1))
  q['Thigh'+s]=relative(q.Hips,shoulder)
  q['Shin'+s]=relative(shoulder,elbow)
  q['Foot'+s]=relative(elbow,orientation)
}
export function legPoints(q:Rotations,s:number){
  const thigh=q.Hips.clone().multiply(q['Thigh'+s]),calf=thigh.clone().multiply(q['Shin'+s])
  const origin=hip(s).applyQuaternion(q.Hips)
  const knee=upperLeg(s).applyQuaternion(thigh).add(origin)
  const ankle=lowerLeg(s).applyQuaternion(calf).add(knee)
  return {origin,knee,ankle,orientation:calf.multiply(q['Foot'+s])}
}
function basis(direction:Vector3,normal:Vector3){
  const y=direction.clone().normalize(),x=y.clone().cross(normal).normalize()
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,x.clone().cross(y)))
}
export function placeHand(q:Rotations,s:number,wrist:Point,pole:Point,fingers:Point,dorsal:Point){
  const {center,orientation}=torsoFrame(q)
  const origin=between(chest,armBase(s)).applyQuaternion(orientation).add(center)
  const upper=new Vector3(s*33,-86,2),lower=new Vector3(s*39,-81,19)
  const {shoulder,elbow}=twoLink(upper,lower,between(pelvis,wrist).sub(origin),new Vector3(...pole))
  q['Arm'+s]=relative(orientation,shoulder)
  q['Elbow'+s]=relative(shoulder,elbow)
  const hand=basis(new Vector3(...fingers),new Vector3(...dorsal))
  hand.multiply(basis(new Vector3(.4472*s,-.8944,.105),new Vector3(0,0,1)).invert())
  q['Hand'+s]=relative(elbow,hand)
}
