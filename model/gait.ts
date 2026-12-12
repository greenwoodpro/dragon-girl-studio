import {Vector3} from 'three'
import {type Rotations,plantFoot,rotation} from '../lib/kinematics'
import {type P,cos,sin,smooth,tau,lerp} from './mesh'

function hermite(u:number,a:number,b:number,entry:number,exit:number){
  return lerp(a,b,u*u*(3-2*u))+u*(1-u)*((1-u)*entry-u*exit)
}
type Key=[number,number]
function curve(t:number,keys:Key[]){
  let i=1
  while(i<keys.length-1&&t>keys[i][0])i++
  const [l,x]=keys[i-1],[r,y]=keys[i]
  const slope=(k:number)=>{
    if(!k||k===keys.length-1)return 0
    const [a,b]=keys[k-1],[u,v]=keys[k],[c,d]=keys[k+1]
    if((v-b)*(d-v)<=0)return 0
    return 2/((u-a)/(v-b)+(c-u)/(d-v))
  }
  return hermite((t-l)/(r-l),x,y,(r-l)*slope(i-1),(r-l)*slope(i))
}

// Convex support points of the actual heeled shoe: (height below ankle, forward distance).
const sole=[[75,-13],[74.58,68.86],[74.33,72.52],[72.75,78.31],[69.09,85.96]]
export function shoeHeight(pitch:number){
  return Math.max(...sole.map(([h,z])=>h*cos(pitch)+z*sin(pitch)))
}
const walkPitch:Key[]=[[0,-.117],[.094,0],[.385,0],[.505,.18],[.61,.466],[.68,.549],[.784,.281],[.91,-.05],[.98,-.117],[1,-.117]]
const runPitch:Key[]=[[0,.048],[.09,0],[.188,.035],[.34,.49],[.47,1.01],[.57,1.12],[.72,.68],[.9,.054],[.96,.016],[1,.048]]
const walkClearance:Key[]=[[0,0],[.612,0],[.696,17],[.765,25],[.854,17],[.951,7],[1,0]]
const runClearance:Key[]=[[0,0],[.36,0],[.49,65],[.576,103],[.7,69],[.806,34],[.92,22],[1,0]]

export function stepTarget(phase:number,s:number,run:boolean){
  const t=(phase+(s<0?.5:0))%1
  const contact=run?.36:.612,pace=run?695:351,front=run?102:87.75
  const pitch=curve(t,run?runPitch:walkPitch)
  const lift=curve(t,run?runClearance:walkClearance)
  const speed=-pace*(1-contact)
  let z=front-pace*t
  if(t>contact){
    const u=(t-contact)/(1-contact)
    if(!run)z=hermite(u,front-pace*contact,front,speed,speed)
    else if(u<.29)z=hermite(u/.29,front-pace*contact,-264,speed*.29,0)
    else z=hermite((u-.29)/.71,-264,front,0,speed*.71)
  }
  const pin=pitch<0?-13:78,roll=pin*(1-cos(pitch))+(pitch<0?75:73)*sin(pitch)
  const yaw=s*(run?.048:.083)
  return {
    at:new Vector3(s*(run?19:22)+s*lift*.063+sin(yaw)*roll,shoeHeight(pitch)+lift+.12,z+cos(yaw)*roll),
    foot:rotation(pitch,yaw),
  }
}
export function legPose(q:Rotations,root:P,s:number,action:number,t:number,leap:number){
  const [dx,dy,dz]=root,a=tau*t,run=action===2,step=action===1||run,sit=action===4
  let pitch=0,yaw=s*.126,z=-s*18,lateral=s*19.6,clearance=0
  if(sit){
    z=201-s*24;lateral=s*20-10;yaw=s*.096-.12
  }else if(action===5){
    lateral=s*(23+leap*23);z=-s*12-leap*(54+68*s);pitch=leap*(.45+.12*s);clearance=leap*(108+34*s)
  }else if(action===6){
    const tap=smooth(.16,.98,-s*sin(a))
    z=-s*26*cos(a)+38*tap;lateral=s*(32+44*tap);pitch=.24*tap;clearance=20*tap
  }else if(action===3){
    const turn=smooth(0,.17,t)*smooth(1,.83,t)
    const cross=Math.max(0,s*sin(2*a))*turn
    z=-s*18+s*32*sin(2*a)*turn;lateral=s*(22+11*cross);pitch=.18*cross;clearance=31*cross;yaw+=turn*.24*cos(a*2)
  }
  const {at,foot}=step?stepTarget(t,s,run):{at:new Vector3(lateral,shoeHeight(pitch)+clearance+.12,z),foot:rotation(pitch,yaw)}
  plantFoot(q,s,at.sub(new Vector3(dx,486+dy,dz)),foot)
}
