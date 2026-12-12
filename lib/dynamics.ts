import { Quaternion, Vector3, type Bone } from 'three'
import { unit, skirtBone, skirtRows, type Point } from './rig'
import { between } from './kinematics'

type ChainState = { nodes:Vector3[]; old:Vector3[]; lengths:number[]; step:number }
const down = new Vector3(0,-9.81/unit,0)

// Store positions in the stage frame. Accelerating the root must not move a free
// particle instantly, including when the user changes the character's heading.
export class DrapeSolver {
  private chains=new Map<string,ChainState>()
  private spin=new Quaternion()
  private offset=new Vector3()
  private delta=0
  private hair=true
  private cloth=true
  private work=new Vector3()
  private inertia=1
  private skirt=Array.from({length:skirtRows.length*8},(_,n)=>{
    const row=Math.floor(n/8),a=n*Math.PI/4,y=skirtRows[row],bloom=(row/8)**3
    const radial=new Vector3(Math.sin(a),0,Math.cos(a))
    const offset=new Vector3((72+128*bloom)*radial.x+19*bloom,0,(65+112*bloom)*radial.z-53*bloom)
    return {row,key:skirtBone(n%8,row),radial,offset,y,rest:new Vector3(),p:new Vector3(),prev:new Vector3()}
  })
  private placed=false
  private lastStep=0
  begin(dt:number,rotation:Quaternion,position:Vector3,hair:boolean,cloth:boolean,inertia:number){
    this.inertia=inertia
    this.delta=dt
    this.spin.copy(rotation)
    this.offset.copy(position).divideScalar(unit)
    this.hair=hair;this.cloth=cloth
  }
  skirtStep(bones:Record<string,Bone>){
    if(!this.cloth||this.delta<=0){this.placed=false;return}
    const hips=bones.Hips,basis=this.spin.clone().multiply(hips.quaternion),inverse=basis.clone().invert()
    const center=hips.position.clone().divideScalar(unit).applyQuaternion(this.spin).add(this.offset)
    for(const n of this.skirt){
      if(n.row<2)continue
      n.rest.copy(bones[n.key].position).divideScalar(unit).add(n.offset).applyQuaternion(basis).add(center)
      if(!this.placed||n.row===2){n.p.copy(n.rest);n.prev.copy(n.rest)}
    }
    this.placed=true
    const steps=Math.ceil(this.delta*120),h=this.delta/steps,d=this.work
    const drag=Math.exp(-7*h)
    const link=(a:number,b:number,stiffness:number)=>{
      const n=this.skirt[a],m=this.skirt[b]
      d.subVectors(n.p,m.p)
      const stretch=1-n.rest.distanceTo(m.rest)/Math.max(.001,d.length())
      d.multiplyScalar(stiffness*stretch)
      n.p.addScaledVector(d,-.6)
      if(m.row>2)m.p.addScaledVector(d,.4)
    }
    for(let i=0;i<steps;i++){
      const retention=drag*Math.min(2,h/(this.lastStep||h))
      this.lastStep=h
      for(let j=24;j<this.skirt.length;j++){
        const {p,prev,rest,row}=this.skirt[j]
        d.subVectors(p,prev).multiplyScalar(retention)
        prev.copy(p)
        p.add(d).addScaledVector(down,h*h).lerp(rest,h*h*(410-33*row))
      }
      for(let pass=0;pass<4;pass++)for(let j=24;j<this.skirt.length;j++){
        const n=this.skirt[j],next=j%8===7?j-7:j+1
        link(j,j-8,.88);link(j,next,.56);link(j,next-8,.26)
        d.subVectors(n.p,n.rest).clampLength(0,1.7*(n.row-2))
        n.p.copy(n.rest).add(d)
        if(n.row===8&&n.p.y<17){
          n.p.y=Math.max(n.p.y,Math.min(n.rest.y,16))
          n.prev.x+=.45*(n.p.x-n.prev.x);n.prev.z+=.45*(n.p.z-n.prev.z)
        }
      }
    }
    for(let j=24;j<this.skirt.length;j++){
      const n=this.skirt[j]
      d.subVectors(n.p,n.rest).applyQuaternion(inverse)
      // Contact with the fitted underlayer may slide, but cannot move inwards.
      d.addScaledVector(n.radial,Math.max(0,-d.dot(n.radial)))
      d.y=Math.max(n.row===8?0:-1.8,d.y)
      bones[n.key].position.addScaledVector(d,unit*this.inertia*.58)
    }
  }
  project(key:string,path:Point[],goals:Vector3[],chest?:Quaternion,origin?:Vector3){
    const fabric=!chest
    if(!(fabric?this.cloth:this.hair)||!this.delta){this.chains.delete(key);return}
    const basis=this.spin.clone()
    const center=this.offset.clone()
    if(chest&&origin){center.add(origin.clone().applyQuaternion(this.spin));basis.multiply(chest)}
    const inverse=basis.clone().invert()
    const rest=goals.map(g=>g.clone().applyQuaternion(basis).add(center))
    let state=this.chains.get(key)
    if(!state){
      state={nodes:rest.map(p=>p.clone()),old:rest.map(p=>p.clone()),lengths:path.map((p,i)=>i?between(path[i-1],p).length():0),step:0}
      this.chains.set(key,state)
    }
    const {nodes,old,lengths}=state
    const steps=Math.max(1,Math.ceil(this.delta*120)),dt=this.delta/steps
    const retention=Math.exp(-(fabric?6:7.5)*dt)
    const d=this.work
    for(let step=0;step<steps;step++){
      nodes[0].lerp(rest[0],1/(steps-step))
      const damping=retention*Math.min(2,dt/(state.step||dt))
      state.step=dt
      for(let i=1;i<nodes.length;i++){
        const p=nodes[i]
        d.subVectors(p,old[i]).multiplyScalar(damping)
        old[i].copy(p)
        p.add(d).addScaledVector(down,dt*dt)
        // Bending stiffness is higher near the knot and decreases towards the hem.
        p.lerp(rest[i],Math.min(.5,dt*dt*((fabric?92:155)+440/(i*i))))
      }
      for(let pass=0;pass<5;pass++)for(let i=1;i<nodes.length;i++){
        const p=nodes[i],prev=nodes[i-1]
        d.subVectors(p,prev)
        d.multiplyScalar(1-lengths[i]/Math.max(.0001,d.length()))
        if(i>1)prev.addScaledVector(d,.36)
        p.addScaledVector(d,i>1?-.64:-1)
      }
      // Limit stretch against the cut of the garment before anatomical contacts.
      for(let i=1;i<nodes.length;i++){
        const limit=(fabric?6:3.5)*i
        d.subVectors(nodes[i],rest[i]).clampLength(0,limit)
        nodes[i].copy(rest[i]).add(d)
      }
    }
    for(let i=1;i<goals.length;i++){
      d.subVectors(nodes[i],center).applyQuaternion(inverse)
      goals[i].lerp(d,this.inertia*(fabric?.64:key==='Nape'?.25:.45))
    }
  }
}
