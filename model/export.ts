import {Document,NodeIO, type TypedArray} from '@gltf-transform/core'
import {BufferGeometry,Float32BufferAttribute, Matrix4,Quaternion,Vector3} from 'three'
import {FollowThrough} from '../lib/follow-through'
import {world,bones,groups,scale} from './mesh'
import {seat} from './seat'
import {body} from './body'
import {portrait} from './portrait'
import {hair,maneRange} from './hair'
import {dragon} from './dragon'
import {gown} from './couture'
import {sample} from './motion'
import {expressions,faces,periods,takes} from '../lib/performance'

async function build(){
  body();portrait();hair();gown();dragon();seat()
  if(bones.length>256)throw Error('Joint index exceeds the byte range')
  const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene('GPT Dragon')
  doc.getRoot().setDefaultScene(scene)
  scene.setExtras({expressionPresets:Object.fromEntries(expressions.map((name,i)=>[name,faces[i]]))})
  const attr=(type:'SCALAR'|'VEC3'|'VEC4'|'MAT4',values:TypedArray)=>doc.createAccessor().setBuffer(buffer).setType(type).setArray(values)
  const skin=doc.createSkin('Celestial'),matrices:number[]=[]
  const nodes=bones.map(b=>doc.createNode(b.name))
  const joints=new Map(bones.map((b,i)=>[b.name,i]))
  const index=(s:string)=>{const i=joints.get(s);if(i===undefined)throw Error('Unknown joint '+s);return i}
  nodes[index('Seat')].setScale([.00001,.00001,.00001])
  bones.forEach((bone,i)=>{
    const node=nodes[i],point=world(bone.point)
    if(!bone.parent){scene.addChild(node);skin.setSkeleton(node)}else{
      const parent=index(bone.parent),base=world(bones[parent].point)
      nodes[parent].addChild(node);node.setTranslation([point[0]-base[0],point[1]-base[1],point[2]-base[2]])
    }
    skin.addJoint(node);matrices.push(...new Matrix4().makeTranslation(...point).invert().toArray())
  })
  skin.setInverseBindMatrices(attr('MAT4',new Float32Array(matrices)))
  let vertices=0,triangles=0
  const targets=new Set<string>()
  for(const [name,g] of groups){
    if(!g.p.every(Number.isFinite))throw Error('Invalid points: '+name)
    vertices+=g.w.length;triangles+=g.tri.length/3
    const geo=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(g.p,3)).setIndex(g.tri)
    geo.computeVertexNormals()
    const n=geo.getAttribute('normal')
    for(let i=0;i<n.count;i++)if(!n.getX(i)&&!n.getY(i)&&!n.getZ(i))n.setXYZ(i,0,1,0)
    const indices:number[]=[],weights:number[]=[]
    for(const b of g.w){
      if(typeof b==='string'){indices.push(index(b),0,0,0);weights.push(255,0,0,0)}else if(Array.isArray(b)){
        const k=Math.round(b[2]*255);indices.push(index(b[0]),index(b[1]),0,0);weights.push(255-k,k,0,0)
      }else{
        const k=Math.round(b.t*255),m=Math.round(b.a[2]*(255-k)),n=Math.round(b.b[2]*k)
        if(b.a[0]===b.b[0]){
          indices.push(index(b.a[0]),index(b.a[1]),index(b.b[1]),0);weights.push(255-m-n,m,n,0)
        }else{
          indices.push(index(b.a[0]),index(b.a[1]),index(b.b[0]),index(b.b[1]));weights.push(255-k-m,m,k-n,n)
        }
      }
    }
    for(let i=0;i<weights.length;i++)if(weights[i]===0)indices[i]=0
    const metal=['Filigree','Insignia','Amethyst','Pearl'].includes(name)
    const mat=doc.createMaterial(name).setDoubleSided(true).setRoughnessFactor(metal?.28:.76).setMetallicFactor(metal?.28:0)
    const prim=doc.createPrimitive().setMaterial(mat).setAttribute('POSITION',attr('VEC3',new Float32Array(g.p)))
      .setAttribute('NORMAL',attr('VEC3',new Float32Array(n.array))).setAttribute('COLOR_0',attr('VEC4',new Uint8Array(g.c)).setNormalized(true))
      .setAttribute('JOINTS_0',attr('VEC4',new Uint8Array(indices))).setAttribute('WEIGHTS_0',attr('VEC4',new Uint8Array(weights)).setNormalized(true))
      .setIndices(attr('SCALAR',g.w.length>65535?new Uint32Array(g.tri):new Uint16Array(g.tri)))
    const mesh=doc.createMesh(name).addPrimitive(prim)
    if(name==='SilverHair')mesh.setExtras({maneRange})
    if(g.d.size){
      for(const [k,d] of g.d){targets.add(k);const deltas=new Float32Array(g.p.length);deltas.set(d);prim.addTarget(doc.createPrimitiveTarget(k).setAttribute('POSITION',attr('VEC3',deltas)))}
      mesh.setWeights(Array(g.d.size).fill(0)).setExtras({targetNames:[...g.d.keys()]})
    }
    scene.addChild(doc.createNode(name).setSkin(skin).setMesh(mesh))
  }
  takes.forEach((name,i)=>{
    // Fast loading of the legs needs shorter intervals to keep interpolated heels on the floor.
    const anim=doc.createAnimation(name),fps=i===1||i===2?120:i===3||i===5?90:30
    const steps=2*Math.ceil(periods[i]*fps/2),times=Array.from({length:steps+1},(_,k)=>k/steps)
    const input=attr('SCALAR',new Float32Array(times.map(v=>v*periods[i])))
    const fixed=attr('SCALAR',new Float32Array([0,periods[i]]))
    const frames=times.map(t=>sample(i,t))
    const follow=new FollowThrough()
    // Warm up a complete cycle before recording the secondary joints.
    for(let j=-steps;j<=steps;j++){
      const k=j<0?steps+j:j,frame=frames[k]
      const breath=Math.sin(2*Math.PI*times[k]-.41)*Math.min(1,periods[i]/3.2)
      const root=new Vector3(...frame.displacement).divideScalar(scale)
      Object.assign(frame.offsets,follow.solve(frame.q,root,periods[i]/steps,breath))
    }
    function channel(k:string,path:'translation'|'rotation'|'scale',values:number[][]){
      const constant=values.every(v=>v.every((n,j)=>Math.abs(n-values[0][j])<1e-7))
      const data=constant?[values[0],values[0]]:values
      const array=new Float32Array(data.flat())
      if(!array.every(Number.isFinite))throw Error(`Invalid animation ${name}.${k}.${path}`)
      const output=attr(path==='rotation'?'VEC4':'VEC3',array)
      const sampler=doc.createAnimationSampler().setInput(constant?fixed:input).setOutput(output)
      anim.addSampler(sampler).addChannel(doc.createAnimationChannel().setTargetNode(nodes[index(k)]).setTargetPath(path).setSampler(sampler))
    }
    for(const k of Object.keys(frames[0].q)){
      let prev=new Quaternion()
      channel(k,'rotation',frames.map(({q})=>{
        const r=q[k].normalize()
        if(r.dot(prev)<0)r.set(-r.x,-r.y,-r.z,-r.w)
        prev=r;return r.toArray()
      }))
    }
    for(const k of Object.keys(frames[0].offsets)){
      const base=nodes[index(k)].getTranslation()
      channel(k,'translation',frames.map(({offsets})=>{
        const [x,y,z]=offsets[k]
        return [base[0]+x*scale,base[1]-y*scale,base[2]+z*scale]
      }))
    }
    channel('Root','translation',frames.map(f=>f.displacement))
    channel('Seat','scale',frames.map(f=>[f.seat,f.seat,f.seat]))
  })
  console.log({vertices,triangles,joints:bones.length,targets:[...targets],clips:takes.length})
  await new NodeIO().write('public/dragon.glb',doc)
}
build().catch(e=>{console.error(e);process.exitCode=1})
