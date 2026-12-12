import { type P,type Section,tau,sin,cos,PI,surface,chain,joint,smooth,lerp,mix,abs,lock,cord,spline,frames,clamp } from './mesh'
import {tailPath,tailRadii,wingBase,wingKnuckle} from '../lib/rig'

const ivory=0xfffbff
function wing(s:number){
  const w=joint('Wing'+s,'Chest',wingBase(s))
  const tip=joint('Fan'+s,w,wingKnuckle(s))
  const bind=(x:number):[string,string,number]=>[w,tip,smooth(75,111,x)]
  const apex=wingKnuckle(1)
  const ribs:P[][]=[
    [[25,230,-19],[45,240,-55],[70,231,-82],apex],
    [[43,278,-45],[57,249,-66],[77,225,-84],apex],
    [[87,288,-92],[80,254,-94],[82,222,-96],apex],
    [[140,315,-130],[125,267,-132],[105,224,-116],apex],
    [[211,380,-167],[200,307,-160],[155,243,-136],apex],
  ]
  const curves=ribs.map(spline)
  for(let j=0;j<ribs.length-1;j++){
    const sample=(u:number,v:number):P=>{
      const a=curves[j](v),b=curves[j+1](v),arch=Math.pow(Math.max(0,sin(PI*u)),.61)*(1-v)**2.85
      return [s*lerp(a[0],b[0],u),lerp(a[1],b[1],u)-arch*[5,19,28,39][j],lerp(a[2],b[2],u)-sin(PI*u)*(6+8*sin(PI*v))*(1-v)]
    }
    surface('WingMembrane',26,28,(u,v)=>{
      const p=sample(u,v),silk=Math.pow(sin(PI*u),.48)
      const light=.32+.39*silk+.15*sin(PI*v)-.19*v+.036*cos(u*PI*10)*v
      return [p,mix(0xa08ac6,0xfbf5ff,light),bind(abs(p[0]))]
    },false,s<0)
    cord('WingEdge',Array.from({length:27},(_,k)=>sample(k/26,0)),1.12,0x8672a5,(_,p)=>bind(abs(p[0])))
  }
  ribs.forEach((r,j)=>{
    const outer=j===4||j===0
    lock('WingEdge',r.map(([x,y,z],i)=>[x*s,y,z,i===0&&j!==0?.25:outer?2.6+i*1.25:1.04+i*.57]),(a,t)=>mix(0x9886b5,ivory,.65+.26*cos(a)+.08*t),(_,p)=>bind(abs(p[0])),{u:14,v:32})
  })
  lock('WingEdge',[[s*76,215,-90,6],[s*87,199,-94,6],[s*88,190,-92,3.6],[s*82,178,-85,0]],(a,t)=>mix(0xa895bf,ivory,.67+.24*cos(a)+.1*t),w)
  lock('WingEdge',[[s*23,230,-17,7,5],[s*30,233,-33,7.7,5.6],[s*43,239,-53,6.3,5],[s*57,237,-70,4.5]],(a)=>mix(0xad96ce,ivory,.68+.27*cos(3*a)),w,{u:18})
  for(let i=0;i<3;i++)lock('WingEdge',[[s*(56-i*7),236-i,-69+9*i,5],[s*(65-i*8),237+i*3,-69+9*i,3],[s*(71-i*8),244+i*3,-68+9*i,.1]],0xe7def7,w)
}
export function dragon(){
  wing(1);wing(-1)
  const chainAt=chain('Tail','Hips',tailPath),local=frames(tailPath)
  const at=(t:number)=>chainAt(t-.46/(tailPath.length-1))
  const size=spline(tailRadii.map(r=>[r,0,0]))
  const rows=32
  let plane=local(0),prev=-1
  surface('Scales',112,rows*7,(u,v)=>{
    const col=u*14,r=size(v)[0],row=v*rows
    if(v!==prev){plane=local(v);prev=v}
    const x=sin(PI*(col+row*.84)),y=sin(PI*(col-row*.84))
    const lip=smooth(.025,.285,abs(x*y)),facet=abs(x*y)**.58
    const overlap=.5+.5*sin(PI*row*1.68)*cos(PI*col*2)
    const h=.21*facet+.64*lip+.15*overlap
    const shade=clamp(.31+.39*lip+.133*facet+.11*overlap+.042*cos(tau*u))
    const radius=r*(1+.025*h)
    return [plane(radius*sin(tau*u),radius*cos(tau*u)),mix(0xb09cca,ivory,shade),at(v)]
  },true)
  // The dorsal row emerges from the upper rear quadrant rather than sticking out sideways.
  for(let j=0;j<18;j++){
    const t=.103+j*.035,r=size(t)[0],path:Section[]=[]
    const angle=.81+.12*sin(PI*t)-.19*smooth(.42,.7,t)
    const height=.94-.51*smooth(.36,.72,t)
    const length=.043-.014*smooth(.43,.72,t)
    for(const [d,h,w] of [[0,-.14,.226],[.22,.056,.228],[.46,.223,.157],[.76,.34,.076],[1,.41,.001]]){
      const v=t+d*length,offset=size(v)[0]*(1+h*height)
      const [x,y,z]=local(v)(offset*sin(angle),-offset*cos(angle))
      path.push([x,y,z,w*r,w*r*.52])
    }
    lock('Scales',path,(a,v)=>mix(0x9e8fba,ivory,.41+.54*v+.17*cos(2*a)+.08*cos(a)),v=>at(t+length*v),{u:16,v:16,ripple:a=>1+.11*cos(3*a)})
  }
}
