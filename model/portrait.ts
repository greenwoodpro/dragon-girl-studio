import {type P,type Morph,PI,surface,sin,cos,exp,pow,abs,clamp,sqrt,lerp,smooth,max,mix,lock,cord,bead,tassel,knot,tau,jewel,joint} from './mesh'

const head='Head'
const skin=0xffefe9
const gaussian=(x:number,r:number)=>exp(-((x/r)**2))
const cheeks=(x:number,y:number)=>gaussian(abs(x)-23,11)*gaussian(y-117,5.8)
const shape=[
  [37,.01,-7,1],[43,24,-6,31],[57,40,-5,45],[76,46,-4,50],[94,45,-3,49],
  [106,43,-2,47],[116,40,0,46],[123,36,4,41],[130,28,11,34],
  [137,18,19,24],[143,8,28,13],[146,.1,35,.2]
]
function profile(y:number){
  let i=1;while(i<shape.length-1&&shape[i][0]<y)i++
  const a=shape[i-1],b=shape[i],p=shape[max(0,i-2)],q=shape[Math.min(shape.length-1,i+1)],h=b[0]-a[0],t=clamp((y-a[0])/h)
  return [1,2,3].map(j=>lerp(a[j],b[j],t*t*(3-2*t))+h*t*(1-t)*((1-t)*(b[j]-p[j])/(b[0]-p[0])-t*(q[j]-a[j])/(q[0]-a[0])))
}
function depth(x:number,y:number){
  const [rx,c,rz]=profile(y)
  const nose=gaussian(x,4.4)*(1.84*gaussian(y-110,10)+3.85*gaussian(y-118,4.3))
  const lips=gaussian(x,8)*(1.4*gaussian(y-128,2)+.8*gaussian(y-132,2))
  const socket=gaussian(abs(x)-19,12)*gaussian(y-105,7)*1.65
  return c+rz*pow(max(0,1-(x/rx)**2),.37)+nose+lips-socket
}
function complexion(x:number,y:number){
  let shade=mix(skin,0xe3a5ae,.38*gaussian(y-84,15)+.25*gaussian(abs(x)-19,13)*gaussian(y-98,6))
  shade=mix(shade,0xff9fa8,.34*cheeks(x,y)+.14*gaussian(x,4)*gaussian(y-119,3.6))
  return mix(shade,0xf48594,.39*gaussian(x,7)*gaussian(y-129,1.8))
}
export function portrait(){
  joint(head,'Neck',[0,129,0])
  surface('Complexion',112,78,(u,v)=>{
    const y=37+109*v,[rx,c,r]=profile(y),x=rx*sin(tau*u),front=cos(tau*u)
    const z=front>0?depth(x,y):c+front*r
    return [[x,y,z],front>0?complexion(x,y):skin,head]
  },true)
  for(const s of [-1,1]){
    surface('Rouge',32,13,(u,v)=>{
      const x=s*(9+27*u),y=111+13*v,k=sin(PI*u)*sin(PI*v)
      const px=22.5*s+(x-22.5*s)*.01,py=117.5+(y-117.5)*.01,pz=depth(px,py)+.32
      return [[px,py,pz],mix(complexion(x,y),0xff828b,k*k*.62),head,{blush:[x-px,y-py,depth(x,y)+.47-pz]}]
    })
    const ear:P[]=[[37,102,12],[52,103,20],[79,97,13],[59,111,18],[44,119,13],[37,111,10],[37,102,12]]
    surface('Skin',36,16,(u,v)=>{
      const t=u*6,i=Math.floor(t),d=sin(PI*v)
      const x=lerp(ear[i][0],ear[i+1][0],t-i),y=lerp(ear[i][1],ear[i+1][1],t-i),z=lerp(ear[i][2],ear[i+1][2],t-i)
      return [[s*lerp(49,x,d),lerp(109,y,d),z*d+cos(PI*v)*4+gaussian(v-.38,.09)*4],mix(0xe78f95,skin,smooth(.12,.36,v)),head]
    },true)
    cord('Skin',[[s*43,112,5],[s*50,107,5],[s*66,103,-1]],1.5,0xffd6ca,head)
    eye(s)
  }
  lock('Features',[[-2.3,120,48.9,.05],[-.6,120.4,50.1,.47],[.9,119.6,51,.05]],0xdd9697,head)
  surface('Lips',32,8,(u,v)=>{
    const x=(u-.5)*14,arch=sin(PI*u),y=128.9+arch*(.46+v*.85),z=depth(x,y)+.48
    return [[x,y,z],mix(0x853953,0xea7e86,smooth(.25,.84,v)),head,{
      jawOpen:[x*.22,arch*(v*11-2),arch*v*.04],smile:[x*.52,-3*(1-arch),-.45*(1-arch)],pout:[-x*.52,1.8-3.2*arch,.35],round:[-x*.45,0,0]
    }]
  })
  surface('Lips',22,7,(u,v)=>{
    const x=(u-.5)*10,y=129+v*.5,a=sin(PI*u)
    return [[x,y,depth(x,y)-1.2],mix(0xff7c8f,0xffb5ae,v),head,{tongue:[x*.1,2+v*a*7,2.2+v],jawOpen:[0,3*a,0]}]
  })
  surface('Lips',20,2,(u,v)=>{
    const x=(u-.5)*11.6,a=cos(PI*x/14),y=128.9+a*.46
    return [[x,y,depth(x,y)+.27],0xfffbf9,head,{jawOpen:[x*.22,a*(v*1.65-2),.85],smile:[x*.52,-3*(1-a),-.45*(1-a)],round:[-x*.45,0,-1.2],pout:[-x*.52,1.8-3.2*a,.35]}]
  })
  const earring=joint('Earring',head,[53,102,32])
  cord('Filigree',[[42,82,22],[47,87,33],[50,96,34],[53,103,32]],1.45,0x9584b1,head)
  bead([49,86,33],10.8,head,0x9584b1,11,3.5)
  knot([50,86,39],13.5,head,.48,-.08)
  cord('Filigree',[[53,101,32],[53,113,32],[53,126,32]],.82,0x9180a8,earring)
  for(let i=0;i<3;i++)bead([53,101+5*i,32],1.76,i===0?head:earring,0xf6e8ff)
  jewel([53,117.5,32],3.23,earring)
  tassel([53,123.5,32],3.96,earring)
}
function eye(s:number){
  const blink=s>0?'blinkL':'blinkR'
  const line=0x402b4c
  const lid=(x:number)=>106.75-.066*(x-18)
  const eyeZ=(x:number,y:number)=>depth(x,y)+.95+1.7*gaussian(x-18,10)*gaussian(y-106,7)
  function deformation(x:number,y:number,z:number,iris=false,liner=false):Morph{
    const lineY=lid(x)+1.55-3.1*gaussian(x-18,8),dy=lineY-y
    return {[blink]:[0,dy,eyeZ(x,lineY)-z+(liner?1.05:-1.7)],wide:[0,(y-lid(x))*.24,0],...(iris?{lookX:[2.4,0,-s*.82],lookY:[0,-1.45,0]}:{})}
  }
  const border=(u:number)=>{const x=6.7+24*u,h=pow(max(0,sin(PI*u)),.71);return {x,h,top:lid(x)-6.17*h-.58*u,bottom:lid(x)+6.26*h-.44*u}}
  surface('Eyes',32,16,(u,v)=>{
    const {x,top,bottom}=border(u),y=lerp(top,bottom,v),z=eyeZ(x,y)
    return [[x*s,y,z],mix(0xb8a5c7,0xfffcfe,smooth(0,.4,v)),head,deformation(x,y,z)]
  })
  surface('Eyes',56,22,(u,v)=>{
    const x=18.35+7.08*sin(tau*u)*v,y=106.18-6.55*cos(tau*u)*v,z=eyeZ(x,y)+.53+.45*(1-v*v)
    let c=mix(0x473965,0xd0c1ff,smooth(100,112,y)+.11*cos(tau*u*29+.3*sin(9*tau*u))*v)
    c=mix(c,0x413052,smooth(.86,1,v)+smooth(.54,.31,v)*.92)
    c=mix(c,0xffdaff,gaussian(y-111.2,1.05)*gaussian(x-18,3.6))
    return [[s*x,y,z],c,head,deformation(x,y,z,true)]
  },true)
  for(const [xx,yy,r] of [[17-s*3.45,103.7,1.95],[18+s*3.7,108.8,1.06],[17-s*5,106.9,.58]]){
    surface('Eyes',12,3,(u,v)=>{
      const x=xx+r*sin(tau*u)*v,y=yy+r*cos(tau*u)*v,z=eyeZ(x,y)+1.31
      return [[s*x,y,z],0xffffff,head,deformation(x,y,z,true)]
    },true)
  }
  for(const bottom of [false,true])surface('Liner',38,4,(u,v)=>{
    const {x,top,bottom:lo,h}=border(u),y=bottom?lo+h*v*.68:top+1.14*h-v*(1.89*h+u*1.32),z=eyeZ(x,y)+1.56
    const d=deformation(x,y,z,false,true)
    d[blink][1]+=bottom?.05*v:(.3-v)*(1.56*h+1.2*u)
    return [[s*x,y,z],bottom?0xa76271:mix(line,0x76435d,(1-u)*.68),head,d]
  })
  for(let i=0;i<4;i++){
    const x=30.4-1.52*i,y=104-1.38*i,z=eyeZ(x,y)+1.56
    lock('Liner',[[x*s,y,z,1.7-i*.22],[(x+3)*s,y-1,z-1,1.12],[(x+6-i*.65)*s,y-4-i*.25,z-3,0]],line,head,{morph:([x,y,z])=>deformation(abs(x),y,z,false,true)})
  }
  surface('Brows',24,3,(u,v)=>{
    const x=8+22*u,y=92.8-3*sin(PI*u)+v*(1.66-.8*u),z=depth(x,y)+.6
    return [[x*s,y,z],0x956e86,head,{brow:[0,-5,0],tilt:[0,(.5-u)*8,0],doubt:[0,3*s,0]}]
  })
}
