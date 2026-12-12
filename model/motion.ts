import {Quaternion,Vector3} from 'three'
import {type P,PI,sin,cos,smooth,tau,scale,lerp} from './mesh'
import {seatedDrop,tailPath,cascade} from '../lib/rig'
import {type Rotations,placeHand,rotation} from '../lib/kinematics'
import {pendants,positionBack,positionSleeves} from '../lib/secondary'
import {pattern} from '../lib/skirt'
import {legPose} from './gait'

function fingers(q:Rotations,s:number,action:number,phase:number){
  const nudge=sin(phase-.62*s),wave=action===7&&s===-1
  for(let j=0;j<5;j++){
    const id=s+'_'+j
    let flex=.118+j*.037+.023*nudge,spread=(j-2.52)*.038
    if(j===0){flex=.09;spread=-.087}
    if(action===0||action===3||action===6||action===10){
      const follow=sin(phase-.25*j-.56*s)+.31*sin(2*phase-.46*j)
      flex+=.039*follow+.013*j
      spread+=.008*(j-2)*follow
    }
    if(action===1)flex+=.043*s*sin(phase-.65-.084*j)
    if(action===2)flex=(j===0?.38:.86+j*.052)+.044*nudge
    if(action===4){flex=.049+.016*j+.008*nudge;spread=(j-2)*.026}
    if(wave){flex=.055+.055*sin(phase*2-.36*j);spread=(j-2.7)*(.083+.012*cos(2*phase-.23*j))}
    if(action===9)flex=s>0?.14+j*.082:.21
    if(action===8){flex=j<=1?.045:.71+.12*(j-2);spread=j===0?-.38:j===1?.21:(j-2)*.055}
    const theta=[.12,.33,.448,.516,.623][j],axis=new Vector3(cos(theta),s*sin(theta),0)
    const segment=(angle:number,z=0)=>rotation(0,0,s*z).multiply(new Quaternion().setFromAxisAngle(axis,angle))
    q['Phalanx'+id]=segment(flex*.61,spread)
    q['Digit'+id]=segment(flex*(j===0?.8:1.12),action===8&&j===1?-.72:0)
    q['Tip'+id]=segment(flex*.63,action===8&&j===1?-.36:0)
  }
}

function arms(q:Rotations,s:number,action:number,a:number,leap:number,crouch:number,bow:number){
  const swing=cos(a-.16)*s,follow=cos(a-.48)*s,pulse=sin(2*a)
  const run=action===2,step=run||action===1,sit=action===4
  let raise=-.011+.022*sin(a-.3*s),pitch=-.041+.025*sin(a-.21*s),elbow=-.125-.035*cos(a)
  let wrist=.016+.026*sin(a-.52),tilt=.142+.037*cos(a-.58)
  if(action===0){
    const lag=sin(a-1.06-s*.37)
    raise+=.021+.01*lag;tilt+=.14+.036*lag;wrist+=.043*cos(a-.47*s)
    elbow+=.017*sin(a-.64*s)
  }
  if(step){
    // Keep the bent arm in front of the wing socket on the return stroke.
    raise=(run?-.128:.014)+.055*follow
    pitch=(run?.399:.312)*swing-(run?.086:.004)
    elbow=(run?-1.16:-.423)-(run?.048:.081)*follow
    wrist=.093-.08*follow;tilt=(run?-.047:.165)+.028*follow
  }else if(action===3){
    const backswing=smooth(0,.75,-s*sin(a))
    // On the return stroke keep the elbow out until the loose fold has dropped past the fingers.
    raise+=.52*(1-cos(a))*.5+.13*s*sin(a)+.176*backswing
    pitch-=.28*s*sin(a)+.072*backswing
    elbow-=.056*backswing;tilt+=.061*backswing
  }else if(action===5){
    raise+=1.07*leap+.21*crouch;pitch+=.43*crouch-leap*(.33+.22*s);elbow-=.18*leap
  }else if(action===6){
    raise+=1.07+s*.883*sin(a-.25);pitch+=-.42*cos(a)+.13*s;elbow-=.46+.41*s*cos(a-.32)
    wrist+=.19*sin(2*a-.7);tilt+=.22*s*cos(a-.7)
  }
  q['Arm'+s]=rotation(pitch,step?-.054*s:0,s*raise)
  q['Elbow'+s]=rotation(elbow,s*.025,s*(.01+.022*sin(a-.46)))
  q['Hand'+s]=rotation(wrist,s*(step?.97:.47),s*tilt)
  if(sit){
    placeHand(q,s,[s*41-3,303.05-1.48*s,121-10*s],[s*.64,-.7,-.97],[-.36*s,-.025,1],[0,1,.075])
  }else if(action===7&&s===-1){
    placeHand(q,s,[s*(135+23*pulse),132+3*cos(4*a),69+6*sin(a)],[s,-1,-.28],[s*(.21+.48*sin(2*a-.57)),1,.03],[0,.09,-1])
  }else if(action===8){
    placeHand(q,s,[s*(39+.42*cos(a)),248+2*sin(a),115+3*cos(a)],[s*.95,-.92,-.28],[-s*.575,.818,-.01],[0,-.04,-1])
  }else if(action===9){
    if(s===1)placeHand(q,s,[45,170+1.1*sin(a),54],[.35,-1,.19],[-.11,.88,-.34],[1,.2,.35])
    else placeHand(q,s,[23,271,77],[-.36,-.86,-.23],[1,.21,.18],[0,-.47,.89])
  }else if(action===10){
    const from=q['Arm'+s],elbow=q['Elbow'+s],hand=q['Hand'+s]
    const t=a/tau, gather=smooth(.014,.254,t)*smooth(.986,.75,t)
    placeHand(q,s,[s*28,322+11*bow,94+4*bow],[s*.72,-.8,-1],[-s*.32,-.94,.14],[0,.16,1])
    for(const [k,r] of [['Arm',from],['Elbow',elbow],['Hand',hand]] as const)q[k+s]=r.slerp(q[k+s],gather)
    // Clear the front of the skirt on the way in and out, not only at the held pose.
    q['Elbow'+s].multiply(rotation(-.27*sin(PI*gather)))
  }
  fingers(q,s,action,a)
}

export function sample(action:number,t:number){
  const a=tau*t,b=sin(a),c=cos(a),pulse=sin(2*a),breath=sin(a-.41)
  const q:Rotations={}
  const run=action===2,step=action===1||run,sit=action===4,dance=action===6
  const turn=action===3?smooth(.073,.937,t):0
  const bow=action===10?smooth(.04,.413,t)*smooth(.96,.58,t):0
  const leap=action===5?sin(PI*smooth(.244,.715,t)):0
  const crouch=action===5?sin(PI*smooth(.016,.265,t))+.79*sin(PI*smooth(.69,.95,t)):0
  const load=sin(a-.29)
  let dx=4.6+2.62*b,height=-3.6+.5*breath,dz=-15*bow
  if(step){
    dx=(run?7.1:11.3)*load
    height=run?-20.4-19.4*pulse:-13.6-6.36*pulse
  }else if(sit){
    dx=0;height=-seatedDrop
  }else if(action===3){
    dx=7*sin(2*a);height=-5.5-3.2*cos(4*a)
  }else if(action===5){
    dx=2+3*leap;height+=57*leap-42*crouch;dz=-11*crouch
  }else if(dance){
    dx=24*b;height=-12.3-7.8*cos(2*a);dz=6*pulse
  }
  const root:P=[dx,height,dz],displacement:P=[dx*scale,height*scale,dz*scale]
  q.Root=rotation(0,turn*tau,0)
  q.Hips=rotation(step?.032+.009*pulse:sit?-.037:.059*crouch,
    step?-(run?.131:.092)*c:dance?.157*pulse:sit?.034:.029+.017*b,
    step?(run?.041:.052)*load:dance?.078*b:sit?-.017:.021+.011*b)
  q.Spine=rotation(.46*bow+.194*crouch+(run?.103:step?.014:sit?.105:-.015)+.013*breath,
    step?.089*cos(a-.1):dance?.088*c:sit?-.088:-.017*b,
    step?-.07*load:dance?-.169*b:sit?.031+.017*b:-.027-.024*b)
  q.Chest=rotation(.406*bow+(run?.063:sit?.039:.014)+.018*sin(a-.13),
    step?(run?.186:.118)*cos(a-.145):action===7?-.177:action===9?.105:dance?-.16*pulse:-.023*c,
    (step?.034*load:.012*c)+(sit?.02:0))
  q.Neck=rotation(-.13*bow-.045*Number(run)-.012*sin(a-.37),step?-.031*c:0)
  const tilt=action===9?-.165:action===7?.095:action===8?.065:sit?-.087:0
  const look=action===7?.15:action===9?-.15:action===3?.394*b:sit?.079+.11*b:step?-.074*cos(a-.26):.069*b
  const nod=step?.025*sin(2*a-.78):action===7?.035*sin(2*a-.19):action===5?-.059*leap+.052*crouch:0
  const lead=action===0?.036*sin(2*a-.27):0
  q.Head=rotation((sit?.013:step?-.047:.009)+.023*sin(a-.82)-.274*bow-.073*Number(run)+nod,look+lead,tilt+.028*cos(a-.53))
  for(const s of [-1,1]){
    legPose(q,root,s,action,t,leap)
    arms(q,s,action,a,leap,crouch,bow)
  }
  const n=Number(sit),activity=run?1.66:step||dance?1:.36
  const offsets=pattern(q,height,n,a,activity)
  positionSleeves(q,n,Number(step),(s,i)=>{
    const lag=i/6,phase=a-lag*1.47
    return [lag*activity*4*sin(phase+s),lag*(step?-s*activity*12*sin(phase):activity*4*cos(phase)+s*turn*(1-turn)*38)]
  })
  pendants(q,n)
  positionBack(q,{
    lift:height,sit:n,flap:sin(a),fold:0,curl:0,
    hair:cascade.map((_,i)=>sin(a-.52*i)*i*lerp(.68,1.46,activity/1.66)),
    tail:tailPath.map((_,i)=>sin(a-.52*i)*i*1.65),
  })
  return {q,displacement,offsets,seat:sit?1:.00001}
}
