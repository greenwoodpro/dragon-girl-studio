import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {AnimationMixer,Bone,BufferGeometry,DoubleSide,Float32BufferAttribute,Matrix4,Ray,SkinnedMesh,Vector2,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshBVH} from 'three-mesh-bvh'
import {defaults,takes,expressions as labels,faces} from '../lib/performance'
import {animator} from '../lib/animator'
import {positionBack} from '../lib/secondary'
import {legPoints,type Rotations} from '../lib/kinematics'
import {unit,cascade,tailPath,forelocks} from '../lib/rig'
import {stepTarget} from './gait'

const verbose=process.argv.includes('--detail')
const poseOnly=process.argv.includes('--sample')
const simulate=process.argv.includes('--live')
const identity=new Matrix4()
const pairings=[
  ['SilverHair','WingEdge'],['SilverHair','WingMembrane'],['SilverHair','Scales'],['SilverHair','Ear'],
  ['Scales','WingEdge'],['Scales','WingMembrane'],['Satin','Scales'],['Hands','Satin'],
  ['Hands','Sleeves'],['Sleeves','Scales'],['Sleeves','WingMembrane'],['Sleeves','WingEdge'],
  ['Hands','Ruffles'],['Ruffles','Scales'],['Ruffles','WingEdge'],['Ruffles','WingMembrane'],
  ['Knees','Satin'],['Knees','Lining'],['Knees','Ruffles'],['Hands','Lining'],
  ['Feet','Slipper'],['Feet','Outsole'],['Feet','Satin'],['Feet','Lining'],
  ['Slipper','Satin'],['Slipper','Lining'],['Outsole','Satin'],['Outsole','Lining'],
  ['SlipperLeft','SlipperRight'],['Slipper','Scales'],
  ['Sleeves','Skirt'],['Sleeves','Lining'],
] as const

function checkHands(skin:SkinnedMesh){
  const g=skin.geometry,index=g.index!,weights=g.getAttribute('skinWeight'),joints=g.getAttribute('skinIndex')
  const parent=Array.from({length:weights.count},(_,i)=>i)
  const root=(i:number):number=>parent[i]===i?i:(parent[i]=root(parent[i]))
  const edgeCount=new Map<number,number>()
  for(let i=0;i<index.count;i++){
    const a=index.getX(i),b=index.getX(i%3===2?i-2:i+1)
    parent[root(a)]=root(b)
    const key=Math.min(a,b)*weights.count+Math.max(a,b)
    edgeCount.set(key,1+(edgeCount.get(key)??0))
  }
  const mask=parent.map(()=>false)
  for(const s of [-1,1]){
    const ids=new Set<number>(),digits=new Set<string>()
    for(let i=0;i<parent.length;i++)for(let j=0;j<4;j++){
      if(weights.getComponent(i,j)<.001)continue
      const name=skin.skeleton.bones[joints.getComponent(i,j)].name
      if(name.startsWith('Tip'+s))digits.add(name)
      if(name==='Elbow'+s||name==='Hand'+s||['Tip','Phalanx','Digit'].some(k=>name.startsWith(k+s+'_'))){
        ids.add(root(i));if(name!=='Elbow'+s)mask[i]=true
      }
    }
    assert.equal(digits.size,5,`Finger count: ${s}`)
    assert.equal(ids.size,1,`Disconnected hand: ${s}`)
  }
  for(const [key,count] of edgeCount)if(mask[key%weights.count])assert.equal(count,2,'Open hand seam')
  return mask
}
function checkSleeves(mesh:SkinnedMesh){
  const g=mesh.geometry,index=g.index!,pos=g.getAttribute('position')
  const weights=g.getAttribute('skinWeight'),joints=g.getAttribute('skinIndex')
  const parent=Array.from({length:pos.count},(_,i)=>i)
  const root=(i:number):number=>i===parent[i]?i:(parent[i]=root(parent[i]))
  for(let i=0;i<index.count;i+=3){
    const a=root(index.getX(i))
    parent[root(index.getX(i+1))]=a
    parent[root(index.getX(i+2))]=a
  }
  assert.equal(new Set(parent.map(root)).size,2,'Each robe sleeve should be one connected surface')
  for(const s of [-1,1]){
    const supports=new Set<string>(),parts=new Set<number>()
    for(let i=0;i<pos.count;i++)if(pos.getX(i)*s>0){
      parts.add(root(i))
      for(let j=0;j<4;j++)if(weights.getComponent(i,j)>0){
        const name=mesh.skeleton.bones[joints.getComponent(i,j)].name
        assert(name==='Arm'+s||name==='Elbow'+s||name.startsWith('Drape'+s+'_'),'Unsupported sleeve attachment: '+name)
        supports.add(name)
      }
    }
    assert.equal(parts.size,1,'Detached drape: '+s)
    assert(supports.has('Arm'+s)&&supports.has('Elbow'+s)&&supports.has('Drape'+s+'_5'))
  }
}
function checkSkirt(satin:SkinnedMesh,ruffles:SkinnedMesh){
  const geo=satin.geometry,index=geo.index!,points=geo.getAttribute('position')
  const parent=Array.from({length:points.count},(_,i)=>i)
  const root=(i:number):number=>i===parent[i]?i:(parent[i]=root(parent[i]))
  for(let i=0;i<index.count;i+=3){
    const a=root(index.getX(i))
    parent[root(index.getX(i+1))]=a
    parent[root(index.getX(i+2))]=a
  }
  const skirt=new Set<number>()
  for(let i=0;i<points.count;i++)if(831-points.getY(i)/unit>280)skirt.add(root(i))
  assert.equal(skirt.size,1,'The outer dress and its side folds must share vertices')
  const trim=ruffles.geometry.getAttribute('position')
  for(let i=0;i<trim.count;i++)assert(831-trim.getY(i)/unit<270,'An independent skirt strip was exported')
}
function probe(mesh:SkinnedMesh,filter?:(id:number)=>boolean){
  const {geometry}=mesh,source=geometry.getAttribute('position')
  const p=new Float32BufferAttribute(new Float32Array(source.count*3),3)
  const active=Array.from({length:source.count},(_,i)=>!filter||filter(i))
  const tri=geometry.index!,index:number[]=[]
  for(let i=0;i<tri.count;i+=3){
    const a=tri.getX(i),b=tri.getX(i+1),c=tri.getX(i+2)
    if(active[a]&&active[b]&&active[c])index.push(a,b,c)
  }
  const geo=new BufferGeometry().setAttribute('position',p).setIndex(index)
  const out=new Vector3()
  let tree:MeshBVH
  return {p,active,get bvh(){return tree},update(){
    for(let i=0;i<source.count;i++)if(active[i]){
      mesh.applyBoneTransform(i,out.fromBufferAttribute(source,i)).divideScalar(unit)
      p.setXYZ(i,out.x,831-out.y,out.z)
    }
    if(tree)tree.refit();else tree=new MeshBVH(geo)
  }}
}
async function main(){
  const data=readFileSync('public/dragon.glb')
  const {scene,animations}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'')
  assert.deepEqual(animations.map(a=>a.name),takes)
  assert.deepEqual(scene.userData.expressionPresets,Object.fromEntries(labels.map((label,i)=>[label,faces[i]])))
  const expressions=new Set<string>()
  scene.traverse(node=>{
    if(node instanceof SkinnedMesh)for(const k of Object.keys(node.morphTargetDictionary??{}))expressions.add(k)
  })
  assert.deepEqual(expressions,new Set(['brow','tilt','doubt','wide','blinkL','blinkR','lookX','lookY','blush','smile','jawOpen','pout','round','tongue']))
  const mixer=new AnimationMixer(scene),bones:Record<string,Bone>={},q:Rotations={}
  scene.traverse(obj=>{if(obj instanceof Bone){bones[obj.name]=obj;q[obj.name]=obj.quaternion}})
  const mesh=(name:string)=>scene.getObjectByName(name) as SkinnedMesh
  const skin=mesh('Skin'),mask=checkHands(skin)
  const fitted=['Dart-1','Dart1','Breath'].map(name=>({name,rest:bones[name].position.clone()}))
  const secondary=Object.fromEntries([...forelocks.map(({key})=>key+'_2'),'Clasp-1','Clasp1','Chain-1','Chain1','Earring',...fitted.map(b=>b.name)].map(name=>[name,0]))
  const rotationKeys=Object.keys(secondary).filter(k=>!fitted.some(b=>b.name===k))
  for(const clip of animations){
    const channels=new Set(clip.tracks.map(t=>t.name))
    for(const name of rotationKeys)assert(channels.has(name+'.quaternion'),`${clip.name}: ${name} not baked`)
    for(const {name} of fitted)assert(channels.has(name+'.position'),`${clip.name}: ${name} not baked`)
  }
  checkSleeves(mesh('Sleeves'))
  checkSkirt(mesh('Satin'),mesh('Ruffles'))
  let backDepth=0,waistDepth=0
  for(const name of ['Skin','Bodice']){
    const back=mesh(name).geometry.getAttribute('position')
    for(let i=0;i<back.count;i++){
      const y=831-back.getY(i)/unit,d=-back.getZ(i)/unit
      if(y>=185&&y<=255)backDepth=Math.max(backDepth,d)
      if(Math.abs(back.getX(i)/unit)>8||d<=0)continue
      if(y>178&&y<258)assert.equal(name,'Skin','Fabric covers the open back')
      if(y>267&&y<274)waistDepth=Math.max(waistDepth,d)
    }
  }
  assert(waistDepth>20&&waistDepth<backDepth-4,'Lumbar contour missing')
  assert(backDepth>25&&backDepth<33,`Upper back outside its profile: ${backDepth}`)
  const rest=skin.geometry.getAttribute('position')
  const shoe=mesh('Slipper'),upper=shoe.geometry.getAttribute('position')
  const key=(p:typeof rest,i:number)=>[p.getX(i),p.getY(i),p.getZ(i)].join(':')
  const opening=new Set(Array.from({length:upper.count},(_,i)=>key(upper,i)))
  const border=new Set<number>()
  for(let i=0;i<rest.count;i++)if(opening.has(key(rest,i)))border.add(i)
  assert.equal(border.size,144,'A foot no longer meets its full shoe rim')
  const satin=mesh('Satin'),fabric=satin.geometry.getAttribute('position')
  const probes:Record<string,ReturnType<typeof probe>>={
    Hands:probe(skin,i=>mask[i]),
    Skirt:probe(satin,i=>831-fabric.getY(i)/unit>280),
    Feet:probe(skin,i=>831-rest.getY(i)/unit>=716),
    SlipperLeft:probe(shoe,i=>upper.getX(i)>0),
    SlipperRight:probe(shoe,i=>upper.getX(i)<0),
    Knees:probe(skin,i=>{
      const y=831-rest.getY(i)/unit
      return y>=384&&y<=740
    }),
  }
  for(const name of new Set(pairings.flat()))if(!probes[name])probes[name]=probe(mesh(name))
  let samples=0,gaitError=0,handMin=Infinity,groundMin=Infinity,stanceError=0
  const hits=new Map<string,number>()
  const ray=new Ray(new Vector3(),new Vector3(0,1,0))
  const live=simulate?animator(scene,animations,()=>{}):null,cursor=new Vector2()
  const schedule=live?[0,1,2,0,4,1,3,5,6,7,8,9,10,0]:animations.map((_,i)=>i)
  for(const id of schedule){
    const clip=animations[id]
    if(poseOnly&&!['Idle','Walk','Sit','Run','Bow','Dance'].includes(clip.name))continue
    const action=live?null:mixer.clipAction(clip).reset().play()
    const factors:Record<string,number>={Walk:4,Run:6,Bow:5,Sit:3,Dance:3}
    const factor=factors[clip.name]??2
    const phases=poseOnly?[1/24,.125,5/24,.625,19/24]:Array.from({length:6*factor},(_,i)=>((i/factor+.25)/6)%1)
    const times=live?[.08,.18,.28,.39,.52,.63,.74,...phases.map(t=>.81+t*clip.duration).sort((a,b)=>a-b)]:phases.map(t=>t*clip.duration)
    let elapsed=0
    for(const [i,seconds] of times.entries()){
      const t=seconds/clip.duration
      if(live){
        while(elapsed<seconds-1e-6){
          const dt=Math.min(1/30,seconds-elapsed)
          live.update({...defaults,action:id},dt,cursor);elapsed+=dt
        }
      }else if(action){action.time=seconds;mixer.update(0)}
      for(const key of rotationKeys){
        const angle=2*Math.acos(Math.min(1,Math.abs(bones[key].quaternion.w)))
        secondary[key]=Math.max(secondary[key],angle*180/Math.PI)
      }
      for(const {name,rest} of fitted)secondary[name]=Math.max(secondary[name],bones[name].position.distanceTo(rest)*1000)
      const blended=!!live&&seconds<.75
      const lift=bones.Root.position.y/unit,seated=clip.name==='Sit'&&!blended
      if(!blended&&(clip.name==='Walk'||clip.name==='Run'))for(const s of [-1,1]){
        const ankle=legPoints(q,s).ankle.addScaledVector(bones.Root.position,1/unit);ankle.y+=486
        gaitError=Math.max(gaitError,ankle.distanceTo(stepTarget(t,s,clip.name==='Run').at))
      }
      const spin=bones.Root.quaternion.clone(),pos=bones.Root.position.clone()
      bones.Root.quaternion.identity();bones.Root.position.set(0,0,0)
      const saved=new Map(Object.values(bones).map(b=>[b,b.quaternion.clone()]))
      for(const folded of live?[false]:[false,true]){
        if(folded)positionBack(q,{lift,sit:Number(seated),flap:Math.sin(i*2.4),fold:1,curl:1,tail:tailPath.map((_,j)=>j*1.9*Math.sin(i-j*.54)),hair:cascade.map((_,j)=>j*2*Math.sin(i-j*.5))})
        scene.updateMatrixWorld(true)
        for(const probe of Object.values(probes))probe.update()
        samples++
        if(!folded){
          const outsole=mesh('Outsole').geometry.getAttribute('position'), tread=probes.Outsole.p
          const contact=[Infinity,Infinity,Infinity,Infinity]
          for(let j=0;j<tread.count;j++){
            const d=831+lift-tread.getY(j),id=Number(outsole.getX(j)>0)*2+Number(outsole.getZ(j)/unit>30)
            contact[id]=Math.min(d,contact[id]);groundMin=Math.min(d,groundMin)
          }
          if(!blended&&clip.name==='Idle')stanceError=Math.max(stanceError,...contact.map(Math.abs))
        }
        for(const [a,b] of pairings){
          let n=0,lo=Infinity,hi=-Infinity,first=''
          probes[a].bvh.bvhcast(probes[b].bvh,identity,{intersectsTriangles(tri,other){
            if(!tri.intersectsTriangle(other))return false
            if(a==='Feet'&&b==='Slipper'){
              // A contact on the sewn rim is expected. Test the interiors independently.
              const A=[tri.a,tri.b,tri.c],B=[other.a,other.b,other.c]
              if(A.some(p=>B.some(t=>p.distanceToSquared(t)<1e-8))){
                const inside=tri.clone(),center=tri.getMidpoint(new Vector3())
                for(const p of [inside.a,inside.b,inside.c])p.lerp(center,.003)
                if(!other.intersectsTriangle(inside))return false
              }
            }
            const {x,y,z}=other.a
            // The opening where the tail joins the waist is an intentional shared volume.
            if(a==='Satin'&&b==='Scales'&&y<407&&Math.abs(x)<88)return false
            if(n===0)first=`${x.toFixed()},${y.toFixed()},${z.toFixed()}`
            n++;lo=Math.min(lo,y);hi=Math.max(hi,y);return false
          }})
          const key=a+'/'+b
          if(n){
            hits.set(key,(hits.get(key)||0)+1)
            if(verbose)console.info(`${clip.name} ${t.toFixed(3)} ${folded?'fold':'open'} ${key} ${n} pairs @ ${first} y=${lo.toFixed()}…${hi.toFixed()}`)
          }
        }
        if(seated&&!folded){
          const {p,active}=probes.Hands
          let summary=''
          for(const s of [-1,1]){
            let min=Infinity,max=-Infinity
            for(let j=0;j<p.count;j++)if(active[j]&&p.getX(j)*s>0&&p.getZ(j)>99){
              ray.origin.set(p.getX(j),270,p.getZ(j))
              const hit=probes.Satin.bvh.raycastFirst(ray,DoubleSide,0,107)
              if(!hit)continue
              const gap=hit.point.y-p.getY(j)
              min=Math.min(min,gap);max=Math.max(max,gap)
            }
            assert(min>0&&min*unit<.006,`Seated hand ${s} out of contact range: ${min*unit} m`)
            handMin=Math.min(handMin,min)
            summary+=` ${s}: ${min.toFixed(2)}…${max.toFixed(2)}`
          }
          if(verbose)console.info('Hand clearance in model units',summary)
        }
      }
      saved.forEach((quat,b)=>b.quaternion.copy(quat))
      bones.Root.quaternion.copy(spin);bones.Root.position.copy(pos)
    }
    action?.stop()
  }
  const result={mode:live?'runtime':'clips',joints:Object.keys(bones).length,continuousHands:2,continuousSleeves:2,continuousOuterSkirt:1,shoeRimVertices:border.size,minSoleClearanceMm:Number((groundMin*unit*1000).toFixed(3)),stanceContactErrorMm:Number((stanceError*unit*1000).toFixed(3)),lowerBackDepthMm:Number((waistDepth*unit*1000).toFixed(2)),upperBackDepthMm:Number((backDepth*unit*1000).toFixed(2)),samples,checkedPairs:pairings,gaitErrorMm:Number((1000*unit*gaitError).toFixed(2)),minSeatedClearanceMm:Number((1000*unit*handMin).toFixed(2)),intersectingSamples:Object.fromEntries(hits)}
  for(const [name,value] of Object.entries(secondary)){
    assert(Number.isFinite(value)&&value>.001,`${name}: missing motion`)
    assert(value<(rotationKeys.includes(name)?47:12),`${name}: secondary response out of range: ${value}`)
    secondary[name]=Number(value.toFixed(3))
  }
  Object.assign(result,{peakRotationDegrees:Object.fromEntries(rotationKeys.map(k=>[k,secondary[k]])),peakTranslationMm:Object.fromEntries(fitted.map(({name})=>[name,secondary[name]]))})
  console.info(process.argv.includes('--json')?JSON.stringify(result):result)
  assert(gaitError*unit<.001,'Ankle trajectory deviates from foot targets by at least 1 mm')
  assert(stanceError*unit<.001,'Heel or forefoot fails to plant in idle')
  assert(groundMin>=-.001,'Sole drops below the floor')
  assert.equal(hits.size,0,'Check intersections using --detail')
  live?.dispose();mixer.uncacheRoot(scene)
}
main().catch(e=>{console.error(e);process.exitCode=1})
