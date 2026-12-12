import { CatmullRomCurve3, Color, ExtrudeGeometry, Vector3 } from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { DOMParser } from 'linkedom'
import { readFileSync } from 'node:fs'
import { floorLine,unit,portraitScale } from '../lib/rig'

export type P = [number, number, number]
type BonePair = [string, string, number]
export type Bind = string | BonePair | {a:BonePair;b:BonePair;t:number}
export type Morph = Record<string, P>
export type Vertex = [P, number, Bind, Morph?]
export type Section = [number,number,number,number,number?]
export const { sin, cos, abs, sqrt, max, min, PI, pow, exp } = Math
export const tau = PI * 2
export const clamp = (x:number) => max(0,min(1,x))
export const lerp = (a:number,b:number,t:number) => a+(b-a)*t
export const smooth = (a:number,b:number,t:number) => { const k=clamp((t-a)/(b-a)); return k*k*(3-2*k) }
export const mix = (a:number,b:number,t:number) => {
  t=clamp(t)
  return (Math.round(lerp(a>>16,b>>16,t))<<16) + (Math.round(lerp(a>>8&255,b>>8&255,t))<<8) + Math.round(lerp(a&255,b&255,t))
}
export const scale=unit
export const world = ([x,y,z]:P):P => [x*scale,(floorLine-y)*scale,z*scale]
export const bones: {name:string;parent:string;point:P}[]=[]
export function joint(name:string,parent:string,point:P){bones.push({name,parent,point});return name}
export function chain(prefix:string, parent:string, path:P[]){
  path.forEach((p,i)=>joint(prefix+i,i?prefix+(i-1):parent,p))
  return (t:number):BonePair=>{ const n=clamp(t)*(path.length-1), a=min(path.length-2,Math.floor(n));return [prefix+a,prefix+(a+1),n-a] }
}
export const groups=new Map<string, {p:number[],c:number[],tri:number[],w:Bind[],d:Map<string,number[]>}>()
const color=new Color()
export function put(name:string,[p,c,w,d]:Vertex){
  if(!groups.has(name)) groups.set(name,{p:[],c:[],tri:[],w:[],d:new Map()})
  const bucket=groups.get(name)!
  const at=bucket.w.length
  // Stretch the entire portrait about the chin, including the hairline and ear jewellery.
  const portrait=p[1]<145 && (w==='Head'||w==='Earring'||name==='SilverHair')
  const height=portrait?portraitScale:1
  bucket.p.push(...world([p[0],145+(p[1]-145)*height,p[2]]));bucket.w.push(w)
  color.setHex(c);bucket.c.push(Math.round(color.r*255),Math.round(color.g*255),Math.round(color.b*255),255)
  if(d)for(const [key,v] of Object.entries(d)){
    if(!bucket.d.has(key)) bucket.d.set(key,new Array(at*3).fill(0))
    const a=bucket.d.get(key)!;while(a.length<at*3)a.push(0)
    a.push(v[0]*scale,-v[1]*scale*height,v[2]*scale)
  }
  return at
}
export function surface(name:string,U:number,V:number,sample:(u:number,v:number)=>Vertex,loop=false,flip=false){
  const row=loop?U:U+1
  const start=groups.get(name)?.w.length||0
  for(let j=0;j<=V;j++)for(let i=0;i<row;i++){
    put(name,sample(i/U,j/V))
    if(j>0&&i<U){
      const a=start+(j-1)*row+i,b=a-i+(i+1)%row,c=a+row,d=b+row
      const idx=groups.get(name)!.tri
      if(flip)idx.push(a,b,c,c,b,d);else idx.push(a,c,b,c,d,b)
    }
  }
  return start+V*row
}
export function spline(points:P[]){
  const curve=new CatmullRomCurve3(points.map(p=>new Vector3(...p)),false,'catmullrom',.48)
  return (v:number):P=>curve.getPoint(clamp(v)).toArray()
}
export function frames(points:P[],front:P=[0,0,1]){
  const path=spline(points)
  return (t:number)=>{
    const pos=new Vector3(...path(t)),dir=new Vector3(...path(t+.0005)).sub(new Vector3(...path(t-.0005))).normalize()
    const right=dir.clone().cross(new Vector3(...front)).normalize(),out=right.clone().cross(dir).normalize()
    return (x:number,z:number):P=>pos.clone().addScaledVector(right,x).addScaledVector(out,z).toArray()
  }
}
export type Paint=number|((a:number,v:number,p:P)=>number)
export type Weight=Bind|((v:number,p:P,a:number)=>Bind)
export function lock(name:string,sections:Section[],paint:Paint,bind:Weight,options:{u?:number,v?:number;front?:P;shape?:(p:P,t:number)=>P;ripple?:(a:number,t:number)=>number;morph?:(p:P,t:number,a:number)=>Morph}={}){
  const path=frames(sections.map(([x,y,z])=>[x,y,z]),options.front)
  const width=spline(sections.map(([,,,w,h])=>[w,h??w,0]))
  let last=-1,local=path(0),size=width(0)
  return surface(name,options.u??10,options.v??(sections.length-1)*4,(u,v)=>{
    if(v!==last){last=v;local=path(v);size=width(v)}
    const a=u*tau,r=options.ripple?.(a,v)??1,raw=local(sin(a)*max(.002,size[0])*r,cos(a)*max(.002,size[1])*r)
    const p=options.shape?.(raw,v)??raw
    return [p,typeof paint==='function'?paint(a,v,p):paint,typeof bind==='function'?bind(v,p,a):bind,options.morph?.(p,v,a)]
  },true)
}
export function cord(name:string,path:P[],r:number,color:Paint,w:Weight,n=6,V=0){
  lock(name,path.map(([x,y,z])=>[x,y,z,r]),color,w,{u:n,v:V||path.length*2})
}
export function bead(p:P,r:number,w:Bind,c=0xfffaff,y=r,z=r,name='Pearl'){
  surface(name,10,7,(u,v)=>[[p[0]+r*sin(u*tau)*sin(v*PI),p[1]-y*cos(v*PI),p[2]+z*cos(u*tau)*sin(v*PI)],c,w],true)
}
export function jewel([x,y,z]:P,r:number,w:Bind,length=1.56){
  const diamond:P[]=[[x,y-r*length,z],[x+r,y,z],[x,y+r*length,z],[x-r,y,z],[x,y-r*length,z]]
  for(let i=0;i<4;i++)cord('Filigree',[diamond[i],diamond[i+1]],r*.145,0x897c99,w,6,1)
  surface('Amethyst',8,4,(u,v)=>[[x+r*.76*sin(tau*u)*sin(PI*v),y-length*r*.8*cos(tau*u)*sin(PI*v),z+v*r],mix(0x8e7ba3,0xfffbff,.28+.34*v+.18*cos(3*tau*u+v*5)+.19*sin(tau*u)),w],true)
  bead([x-r*.19,y-r*.3,z+.81*r],r*.13,w)
}
Object.assign(globalThis,{DOMParser})
const symbol=new SVGLoader().parse(readFileSync('public/knot.svg','utf8')).paths[0].toShapes()
const emblem=new ExtrudeGeometry(symbol,{depth:20,bevelSegments:1,bevelThickness:4,bevelSize:3,curveSegments:3}).getAttribute('position')
export function knot(p:P,r:number,w:Bind,theta=0,tilt=0,fit?:(x:number,y:number,depth:number)=>[P,Bind]){
  const name='Insignia'
  function place(x:number,y:number,z:number):[P,Bind]{
    if(fit)return fit(x,y,z)
    const h=y*cos(tilt)-z*sin(tilt),d=z*cos(tilt)+y*sin(tilt)
    return [[p[0]+x*cos(theta)+d*sin(theta),p[1]+h,p[2]+d*cos(theta)-x*sin(theta)],w]
  }
  // A thin scalloped setting follows the same cloth warp as the interlaced petals.
  surface('Filigree',60,6,(u,v)=>{
    const a=tau*u,petal=cos(6*a+.6),lip=sin(v*PI)
    const radius=r*(.70+.26*v+.078*petal*v)
    const [point,bind]=place(radius*sin(a),-radius*cos(a),r*(.025*lip+.019*petal-.033))
    return [point,mix(0x867291,0xfffbff,.35+.33*lip+.21*petal),bind]
  },true)
  const reuse=new Map<string,number>()
  const triangle:number[]=[]
  for(let i=0;i<emblem.count;i++){
    const x=(emblem.getX(i)-357.837)*r/177.34,y=(emblem.getY(i)-357.837)*r/177.34,z=emblem.getZ(i)*r/177.34
    const key=[x,y,z].join('/')
    let n=reuse.get(key)
    if(n===undefined){
      const relief=.042*r*max(0,1-(x*x+y*y)/(r*r))
      const [point,bind]=place(x,y,z+relief)
      n=put(name,[point,z>r*.12?0xfffbff:z>r*.1?0x88769f:0x594467,bind])
      reuse.set(key,n)
    }
    triangle.push(n)
    if(i%3===2){groups.get(name)!.tri.push(...triangle);triangle.length=0}
  }
}
export function tassel(p:P,r:number,w:Bind){
  const [x,y,z]=p
  bead(p,r*.48,w,0x9b8bb0)
  lock('Filigree',[[x,y,z,0],[x,y+r,z,r*.5],[x,y+1.4*r,z,r*.47],[x,y+5*r,z,r],[x,y+5.1*r,z,.1]],(a,v)=>mix(0x817397,0xffffff,.45+.27*cos(a)+.15*sin(a*8)+.1*v),w,{u:16,v:9})
}
