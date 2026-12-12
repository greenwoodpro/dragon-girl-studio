import * as T from 'three'

const parts=['SilverHair','Horn','Sleeves','Lace','WingEdge','WingMembrane','Scales']

function offsets(mesh:T.SkinnedMesh){
  const geometry=mesh.geometry,tag=mesh.name
  const {position,skinIndex,skinWeight}=geometry.attributes
  const data=new T.BufferAttribute(new Float32Array(position.count*4),4)
  const [from,to]=mesh.userData.maneRange??[0,0]
  for(let i=0;i<position.count;i++){
    const side=Math.sign(position.getX(i))
    if(tag==='SilverHair'){
      if(i>=from&&i<to)data.setXYZW(i,-.53,.11,.14,.31)
    }else if(tag==='Horn')data.setXYZW(i,.11*side,.19,0,.48)
    else if(tag==='WingEdge'||tag==='WingMembrane')data.setXYZW(i,side*.84,.29,.19,0)
    else if(tag==='Scales')data.setXYZW(i,.91,-.016,.08,.09)
    else{
      if(tag==='Lace'){
        const bone=mesh.skeleton.bones[skinIndex.getComponent(i,skinWeight.getX(i)>0?0:1)]
        if(!/^(Arm|Elbow|Drape)/.test(bone.name))continue
      }
      data.setXYZW(i,side*.39,-.32,.18,.18)
    }
  }
  geometry.setAttribute('partOffset',data)
}

// Apply offsets after skinning, so the exploded pieces keep moving with the
// skeleton. The same displacement is needed in both the ink and depth passes.
export function inspector(actor:T.Group){
  const progress={value:0}
  const patch=(mat:T.Material)=>{
    const compile=mat.onBeforeCompile.bind(mat)
    const original=mat.customProgramCacheKey()
    mat.customProgramCacheKey=()=>original+'-inspection'
    mat.onBeforeCompile=(shader,renderer)=>{
      compile(shader,renderer)
      shader.uniforms.uSplit=progress
      shader.vertexShader=`attribute vec4 partOffset; uniform float uSplit;\n`+shader.vertexShader.replace(
        '#include <skinning_vertex>',
        `#include <skinning_vertex>
        transformed += partOffset.xyz * smoothstep(partOffset.w, partOffset.w + .52, uSplit);`
      )
    }
  }
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  patch(depth)
  const ink=new Map<T.Material,T.Material>()
  actor.traverse(node=>{
    if(!(node instanceof T.SkinnedMesh))return
    if(parts.includes(node.name)){
      offsets(node);patch(node.material);node.customDepthMaterial=depth
    }else if(node.name==='Ink'&&node.geometry.hasAttribute('partOffset')){
      const source=node.material as T.Material
      if(!ink.has(source)){
        const copy=source.clone();copy.onBeforeCompile=source.onBeforeCompile;patch(copy);ink.set(source,copy)
      }
      node.material=ink.get(source)!
    }
  })
  return {
    get value(){return progress.value},
    tick(target:number,dt:number,reduce:boolean){
      const gap=target-progress.value
      const step=dt*(gap>0?.59:.88)
      progress.value=reduce||Math.abs(gap)<step?target:progress.value+Math.sign(gap)*step
    },
    dispose(){depth.dispose()}
  }
}
