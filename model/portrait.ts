import {type P,type Morph,PI,surface,sin,cos,exp,pow,abs,clamp,sqrt,lerp,smooth,max,mix,lock,cord,bead,tassel,knot,tau,jewel,joint} from './mesh'

import {hairPivot} from '../lib/rig'

const head='Head'
const skin=0xffefe9
const gaussian=(x:number,r:number)=>exp(-((x/r)**2))
const cheeks=(x:number,y:number)=>gaussian(abs(x)-23,11)*gaussian(y-117,5.8)
const shape=[
  [37,.01,-7,1],[43,24,-6,31],[57,40,-5,46],[76,46,-4,52.2],[92,45.4,-3,50.2],
  [100,43.6,-2,47.2],[106,42.5,-1.9,45.4],[111,40.9,-1,45],[117,38.3,0,45.1],
  [122,33.7,3.3,40.5],[126,28.85,7.9,35.5],[130,23.5,13.5,29.7],[134,17.58,19.1,22.3],
  [138,11.5,25.7,14.9],[141.5,5.82,32,7.3],[143,2.46,35.9,2.5],[143.45,.03,37.6,.04]
]
function profile(y:number){
  let i=1;while(i<shape.length-1&&shape[i][0]<y)i++
  const a=shape[i-1],b=shape[i],p=shape[max(0,i-2)],q=shape[Math.min(shape.length-1,i+1)],h=b[0]-a[0],t=clamp((y-a[0])/h)
  return [1,2,3].map(j=>lerp(a[j],b[j],t*t*(3-2*t))+h*t*(1-t)*((1-t)*(b[j]-p[j])/(b[0]-p[0])-t*(q[j]-a[j])/(q[0]-a[0])))
}
function depth(x:number,y:number){
  const [rx,c,rz]=profile(y)
  const bridge=gaussian(x,4.3)*gaussian(y-112.6,7.6)*2.34
  const corner=y-116.15
  const tip=gaussian(x,3.88)*max(0,1-Math.hypot(corner,.25)/(corner<0?8.5:3.85))**1.12*7.66
    -gaussian(x,4.25)*gaussian(y-120.5,1.64)*.86
  const lips=gaussian(x,6.5)*(1.04*gaussian(y-127.8,1.56)+.85*gaussian(y-130.8,1.53)-.65*gaussian(y-133.7,1.67))
  const socket=gaussian(abs(x)-19,12.4)*gaussian(y-104.4,6.83)*2.93
  return c+rz*pow(max(0,1-(x/rx)**2),.39)+bridge+tip+lips-socket
}
function complexion(x:number,y:number){
  let shade=mix(skin,0xd69ca9,.31*gaussian(y-84,15)+.22*gaussian(abs(x)-19,13)*gaussian(y-98,6))
  shade=mix(shade,0xf79ea8,.24*cheeks(x,y)+.095*gaussian(x,4)*gaussian(y-119,3.6))
  shade=mix(shade,0xd898a5,.17*gaussian(abs(x)-20,10)*gaussian(y-113,1.6))
  return mix(shade,0xe99199,.29*gaussian(x,5.2)*gaussian(y-129,1.8))
}
export function portrait(){
  joint(head,'Neck',[0,129,0])
  surface('Complexion',176,144,(u,v)=>{
    const y=37+106.45*(1.62*v-.62*v*v),[rx,c,r]=profile(y),x=rx*sin(tau*u),front=cos(tau*u)
    const z=front>0?depth(x,y):c+front*r
    return [[x,y,z],front>0?complexion(x,y):skin,head]
  },true)
  for(const s of [-1,1]){
    surface('Rouge',32,13,(u,v)=>{
      const x=s*(9+27*u),y=111+13*v,k=sin(PI*u)*sin(PI*v)
      const px=22.5*s+(x-22.5*s)*.01,py=117.5+(y-117.5)*.01,pz=depth(px,py)+.32
      return [[px,py,pz],mix(complexion(x,y),0xff828b,k*k*.62),head,{blush:[x-px,y-py,depth(x,y)+.47-pz]}]
    })
    const ear=(u:number,v:number):P=>{
      const angle=PI*v, rim=sin(angle), face=cos(angle), width=(1-u)**.86
      const roll=gaussian(abs(rim)-.79,.18)*2.05
      const bowl=gaussian(rim-.12,.59)*smooth(.035,.31,u)
      const relief=width*(face*3.24+smooth(-.06,.63,face)*(roll-2.6*bowl))
      const arch=sin(PI*u)
      return [s*(36.1+39.3*u+2.3*arch+.71*relief),110.5-12.8*u-(10.75+2.3*arch)*rim*width-1.92*arch,
        10.8-38*u+2.1*arch+.71*relief]
    }
    surface('Ear',56,36,(u,v)=>{
      const a=2*u,r=sin(PI*a),soft=gaussian(r-.08,.61)*smooth(.04,.64,cos(PI*a))
      return [ear(v,a),mix(0xffe7dc,0xdb8999,soft*(.82-.44*v)+.17*gaussian(v-.12,.13)),head]
    },true,s>0)
    const rim=(t:number,v:number):P=>{const p=ear(t,v);p[0]+=s*.31*(1-t);p[2]+=.34*(1-t);return p}
    lock('Ear',[[...rim(.07,.277),.47],[...rim(.23,.287),.84],[...rim(.54,.291),.66],[...rim(.85,.301),.33],[...rim(.993,.31),.02]],0xffefe6,head,{u:12,v:32})
    lock('Ear',[[...rim(.14,-.27),.42],[...rim(.27,-.2),1.04],[...rim(.45,-.09),.86],[...rim(.76,.105),.02]],0xffc9c2,head,{u:12,v:24})
    eye(s)
  }
  lock('Features',[[-1.98,119.55,depth(-1.98,119.55)+.18,.03],[-.58,120.13,depth(-.58,120.13)+.2,.34],[.85,119.61,depth(.85,119.61)+.17,.03]],0xd59898,head)
  surface('Lips',32,8,(u,v)=>{
    const x=(u-.5)*10.8,arch=sin(PI*u),y=128.9+arch*(.21+v*.64),z=depth(x,y)+.48
    return [[x,y,z],mix(0x935364,0xe98a95,smooth(.25,.84,v)),head,{
      jawOpen:[x*.52,arch*(v*11-2),arch*v*.04],smile:[x*.82,-3*(1-arch),-.45*(1-arch)],pout:[-x*.49,1.8-3.2*arch,.35],round:[-x*.5,0,0]
    }]
  })
  surface('Lips',22,7,(u,v)=>{
    const x=(u-.5)*10,y=129+v*.5,a=sin(PI*u)
    return [[x,y,depth(x,y)-1.2],mix(0xff7c8f,0xffb5ae,v),head,{tongue:[x*.1,2+v*a*7,2.2+v],jawOpen:[0,3*a,0]}]
  })
  surface('Lips',20,2,(u,v)=>{
    const x=(u-.5)*8.45,a=cos(PI*x/10.8),y=128.9+a*.21
    return [[x,y,depth(x,y)+.27],0xfffbf9,head,{jawOpen:[x*.52,a*(v*1.65-2),.85],smile:[x*.82,-3*(1-a),-.45*(1-a)],round:[-x*.5,0,-1.2],pout:[-x*.49,1.8-3.2*a,.35]}]
  })
  const earring=joint('Earring',head,hairPivot([58,100,15]))
  cord('Filigree',[[46,71,-5],[54,82,8],[57.5,94,14],[58,100,15]],1.38,0x8b7ba6,head)
  bead([51,85.5,11],7.3,head,0x927fae,10.7,7)
  knot([55.5,85.5,16.5],13.6,head,.73,-.09)
  cord('Filigree',[[58,99.5,15],[58.7,112,16],[59,126,16]],.88,0x88769e,earring)
  for(let i=0;i<3;i++)bead([58.6,100.5+5*i,16],1.82,i===0?head:earring,0xffefff)
  jewel([58.7,117.5,16],3.18,earring)
  tassel([59,123.5,16],4.13,earring)
}
function eye(s:number){
  const blink=s>0?'blinkL':'blinkR'
  const line=0x48334d
  const lid=(x:number)=>107.18-.165*(x-18.7)
  const eyeZ=(x:number,y:number)=>depth(x,y)+.91+1.35*gaussian(x-18,10)*gaussian(y-106,7)
  function deformation(x:number,y:number,z:number,iris=false,liner=false):Morph{
    const lineY=lid(x)+1.55-3.1*gaussian(x-18,8),dy=lineY-y
    const slope = (eyeZ(x+.1,y)-eyeZ(x-.1,y))/.2
    return {[blink]:[0,dy,eyeZ(x,lineY)-z+(liner?1.05:-1.7)],wide:[0,(y-lid(x))*.26,0],...(iris?{lookX:[1.95,0,s*slope*1.95],lookY:[0,-1.04,0]}:{})}
  }
  const border=(u:number)=>{const x=7.28+23.7*u,h=pow(max(0,sin(PI*u)),.71);return {x,h,top:lid(x)-4.96*h-.64*u,bottom:lid(x)+5.54*h-.19*u}}
  surface('Eyes',32,16,(u,v)=>{
    const {x,top,bottom}=border(u),y=lerp(top,bottom,v),z=eyeZ(x,y)
    return [[x*s,y,z],mix(0xb8a5c7,0xfffcfe,smooth(0,.4,v)),head,deformation(x,y,z)]
  })
  surface('Eyes',76,22,(u,v)=>{
    const a=tau*u,x=18.9+5.85*sin(a)*v,y=106.83-5.28*cos(a)*v,z=eyeZ(x,y)+.56+.4*(1-v*v)
    const shimmer=.086*cos(28*a+.41*sin(7*a))+.055*sin(17*a+2*v)
    const pupil=Math.hypot((x-18.9)/1.65,(y-106.94)/2.48)
    let c=mix(0x5c497d,0xd3c7f4,smooth(102,112,y)+shimmer*v)
    c=mix(c,0x53436a,smooth(.876,1,v)*.74+smooth(1.26,.54,pupil)*.88)
    c=mix(c,0x433857,.42*smooth(106,102,y))
    c=mix(c,0xffefff,gaussian(y-110.9+.067*(x-19)**2,.75)*gaussian(x-19,3.3)*.75)
    return [[s*x,y,z],c,head,deformation(x,y,z,true)]
  },true)
  for(const [xx,yy,r] of [[18.7-s*2.72,105.35,1.04],[19.1+s*3.23,109.12,.69],[18.8-s*3.93,107.26,.37]]){
    surface('Eyes',12,3,(u,v)=>{
      const x=xx+r*sin(tau*u)*v,y=yy+r*cos(tau*u)*v,z=eyeZ(x,y)+1.31
      return [[s*x,y,z],0xffffff,head,deformation(x,y,z,true)]
    },true)
  }
  for(const bottom of [false,true])surface('Liner',38,4,(u,v)=>{
    const {x,top,bottom:lo,h}=border(u),y=bottom?lo+h*v*.36:top+.82*h-v*(1.52*h+1.12*u)
    const z=eyeZ(x,y)+1.42+(bottom?0:h*(1.48+u)*v**1.38)
    const d=deformation(x,y,z,false,true)
    d[blink][1]+=bottom?.05*v:(.28-v)*(1.17*h+.84*u)
    return [[s*x,y,z],bottom?mix(0xf5cac6,0xa9757a,u):mix(line,0x946975,(1-u)**2),head,d]
  })
  surface('Liner',24,2,(u,v)=>{
    const {x,top}=border(.12+.73*u),y=top-2.4-1.42*sin(PI*u)+.41*v*sin(PI*u),z=depth(x,y)+.4
    const d=deformation(x,y,z)
    d[blink]=[0,1.7,-1]
    return [[s*x,y,z],mix(0xe1abb0,0xb67f94,.66*sin(PI*u)),head,d]
  })
  for(let i=0;i<7;i++){
    const b=border(.964-i*.083)
    surface('Liner',12,3,(u,v)=>{
      const x=b.x+u*(5.68-i*.73),y=b.top+.29-u*(.94+i*.055)-1.92*u*u-v*(1.87-.16*i)*(1-u)**1.25
      const z=eyeZ(b.x,b.top)+1.44+u*(3.9+.36*i)+.57*sin(PI*u),d=deformation(x,y,z,false,true)
      d[blink][1]-=u*(1.65+.14*i)+v*(1-u)*1.3
      d[blink][2]+=u*3.28
      return [[x*s,y,z],mix(line,0x86637d,u*.47),head,d]
    })
  }
  surface('Brows',28,3,(u,v)=>{
    const x=8.4+21.3*u,y=94.55-2.73*sin(PI*u)-.5*u+v*(1.3-.6*u)*sin(PI*u)**.39,z=depth(x,y)+.9
    return [[x*s,y,z],mix(0xad8899,0x80657e,sin(PI*u)*.64),head,{brow:[0,-5,0],tilt:[0,(.5-u)*8,0],doubt:[0,3*s,0]}]
  })
}
