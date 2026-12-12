import {MathUtils,Vector3} from 'three'
import {type Point,skirtBone,skirtRows} from './rig'
import {type Rotations,legPoints} from './kinematics'

const {sin,cos,PI,max,min,abs}=Math
const {lerp,clamp}=MathUtils
// Row heights of a seated pattern: spread over the lap, turn over the knees, hang, then pool.
const lapY=[309,315,317,323,334,351,396,476,599]
const lapZ=[0,6,60,121,151,164,167,162,149]
const sideY=[309,337,365,395,414,432,466,531,625]
const rearY=[309,338,385,427,455,479,509,575,622]
const sideZ=[0,1,14,39,65,81,98,110,103]
const pocket=[0,2,6,15,21,25,29,30,29]
export type Offsets=Record<string,Point>
function kneeEnvelope(q:Rotations,s:number){
  const {origin,knee,ankle}=legPoints(q,s),inv=q.Hips.clone().invert()
  for(const p of [origin,knee,ankle])p.applyQuaternion(inv)
  return (y:number)=>{
    const first=clamp((y-357)/201,0,1),second=clamp((y-558)/198,0,1)
    const point=new Vector3().lerpVectors(origin,knee,first).lerp(ankle,second)
    return {z:point.z-11*first*(1-second),lift:max(0,point.y+min(756,y)-345),width:max(0,abs(point.x)-27)}
  }
}
export function pattern(q:Rotations,height:number,seated:number,phase:number,activity:number){
  const left=kneeEnvelope(q,-1),right=kneeEnvelope(q,1),p:Offsets={}
  const outerLeft = MathUtils.smoothstep(left(558).width, 25, 54)
  const outerRight = MathUtils.smoothstep(right(558).width, 25, 54)
  // A folded shin can be almost horizontal: the heel passes behind a row near knee height.
  const rearKick = (leg: ReturnType<typeof kneeEnvelope>) => {
    const ankle = leg(756)
    return MathUtils.smoothstep(-ankle.z, 70, 129) * MathUtils.smoothstep(ankle.lift, 25, 128)
  }
  const kick = max(rearKick(left), rearKick(right))
  for(let row=1;row<skirtRows.length;row++){
    const y=skirtRows[row],l=left(y),r=right(y),k=row/8
    const maxZ=max(l.z,r.z,0),minZ=min(l.z,r.z,0)
    const yFront=y-lapY[row],ySide=y-sideY[row],yBack=y-rearY[row]
    const wind=activity*k*k
    for(let i=0;i<8;i++){
      const a=i*PI/4,side=sin(a),front=cos(a),center=abs(side)<.01
      const leg=side>0?r:l,other=side>0?l:r
      const arc=front>0?maxZ:minZ
      const same=front>0?max(0,leg.z):min(0,leg.z)
      const zFollow=center?arc:lerp(same,arc,.58)
      const freeDepth=23+111*k**3
      const outer = (side>0 ? outerRight : outerLeft) * MathUtils.smoothstep(y, 339, 396) * (1 - MathUtils.smoothstep(y, 570, 710))
      const heelRoom = kick * max(0, 105 - abs(y-627)*.54)
      const kneeRoom = MathUtils.smoothstep(-minZ, 32, 90) * (row < 7 ? 12 : 5) + heelRoom
      const thighRoom = MathUtils.smoothstep(maxZ, 9, 35) * (row <= 3 ? 14 : 5) + (center ? 0 : 7*outer)
      const behind=min(0,zFollow+freeDepth)*.9+min(0,zFollow)*.12-kneeRoom
      const along=abs(front)<.01?(maxZ+minZ)*.26:front<0?behind:zFollow*(1-.21*k*k)+thighRoom
      const lift=lerp(leg.lift,max(other.lift,leg.lift),center?1:.56)
      const splay=leg.width*.78+min(23,(maxZ-minZ)*.093)+outer*18+(row<=3 ? .29*thighRoom : 0)
      const drift=wind*(5.6*sin(phase-2.7*k)+4*sin(2*a-phase*2+k))
      const ankleRoom=MathUtils.smoothstep(y,502,661)*MathUtils.smoothstep(leg.width,2,30)
      const openSlit=side>=0&&front>.2?ankleRoom*(21+.78*leg.width):0
      let dx=side*splay+drift+openSlit,dz=along+wind*(3*cos(a+phase)-7)
      let dy=-lift*(front>.05?.92:.64)-abs(drift)*.37
      if(y>706){
        const rim=new Vector3(19+side*212+dx,345-830,front*174-53+dz).applyQuaternion(q.Hips)
        const contact=height+rim.y+485
        const walking=MathUtils.smoothstep(activity,.38,1.32)
        dy=min(dy,contact-1.2-walking*6)
      }
      const panel=abs(front)<.01?0:front>0?1:-1
      const targetY=panel===1?yFront-(center?0:k*13):panel===0?ySide:yBack
      const targetZ=panel===1?lapZ[row]+(center?0:7*k):panel===0?sideZ[row]:-k*15
      dx=lerp(dx,side*pocket[row]-.025*lapZ[row],seated)
      dy=lerp(dy,-targetY,seated)
      dz=lerp(dz,targetZ,seated)
      p[skirtBone(i,row)]=[dx,dy,dz]
    }
  }
  return p
}
