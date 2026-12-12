import * as T from 'three'

export function shadeCharacter(model:T.Group){
  const edges:T.SkinnedMesh[]=[]
  const outline=new T.MeshPhongMaterial({color:0x332044,emissive:0x615478,side:T.BackSide,specular:0x000000})
  outline.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`transformed += objectNormal * 0.00165;\n#include <project_vertex>`)
  }
  const hairInk = outline.clone()
  hairInk.emissive.setHex(0x817493)
  hairInk.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `transformed += objectNormal * 0.00093;\n#include <project_vertex>`)
  }
  model.traverse(obj=>{
    if(!(obj instanceof T.SkinnedMesh))return
    obj.frustumCulled=false
    const tag=obj.material.name
    const face=['Eyes','Lips','Brows','Liner','Features','Rouge'].includes(tag)
    const skin=tag==='Skin'||tag==='Complexion'||tag==='Ear'
    const metal=['Filigree','Pearl','Insignia','Amethyst','Lace'].includes(tag)
    const hair=tag==='SilverHair',emblem=tag==='Insignia',membrane=tag==='WingMembrane',porcelain=tag==='Complexion'
    const fabric=['Bodice','Satin','Lining','Sleeves','Ruffles','Slipper'].includes(tag)
    obj.castShadow=!face;obj.receiveShadow=!face
    const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:metal?44:hair?24:15,specular:metal?0xffeef8:skin?0x241315:0x766583})
    mat.name=tag
    const folded=tag==='Ruffles'||tag==='Sleeves'
    mat.customProgramCacheKey=()=>[face,skin,metal,hair,emblem,membrane,porcelain,fabric,tag==='Lace',folded,tag==='Sleeves'].join('-')
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float lambert = clamp(dot(reflectedLight.directDiffuse,vec3(0.42)) / max(0.012,dot(diffuseColor.rgb,vec3(0.333))),0.,1.);
        float sideGlow = pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        float ramp = 0.46 * smoothstep(0.03,0.26,lambert) + 0.54 * sqrt(lambert);
        vec3 tint = mix(${porcelain?'vec3(.91,.77,.82)':skin?'vec3(.85,.69,.75)':hair?'vec3(.62,.59,.78)':'vec3(.56,.52,.74)'}, vec3(1.076,1.046,1.03),ramp);
        vec3 shine = min(vec3(.5),reflectedLight.directSpecular)*${metal?'0.36':hair?'0.21':'0.14'};
        outgoingLight = diffuseColor.rgb*tint + shine + sideGlow*vec3(.15,.13,.2);
        ${fabric?`vec3 silkLight = mix(vec3(.66,.62,.81),vec3(1.0,.992,1.0),ramp);
          outgoingLight = diffuseColor.rgb * silkLight + shine * .31 + sideGlow * vec3(.04,.036,.055);`:''}
        ${folded?`if (!gl_FrontFacing) outgoingLight *= ${tag==='Sleeves'?'vec3(.945,.925,.97)':'vec3(.75,.70,.86)'};
          outgoingLight *= 1.-.25*smoothstep(.38,.92,sideGlow);`:''}
        ${tag==='Lace'?'outgoingLight = diffuseColor.rgb * (.82+.17*ramp) + shine * .12;':''}
        ${hair?`outgoingLight = diffuseColor.rgb * mix(vec3(.67,.62,.83),vec3(1.015,1.,1.03),ramp) + shine*.34;
          outgoingLight *= 1.-.19*smoothstep(.25,.9,sideGlow);`:''}
        ${face?'outgoingLight = diffuseColor.rgb;':''}
        ${emblem?'outgoingLight = diffuseColor.rgb * (0.79+0.32*ramp) + shine * .29;':''}
        ${membrane?'outgoingLight = mix(outgoingLight,diffuseColor.rgb*vec3(1.04,1.02,1.09),.62) + vec3(.06,.045,.08);':''}
        #include <opaque_fragment>`)
    }
    obj.material.dispose();obj.material=mat
    if(['Complexion','Skin','Ear','Horn','SilverHair','Bodice','WingEdge','Scales','Satin','Slipper','Outsole','Insignia'].includes(tag)){
      const edge=new T.SkinnedMesh(obj.geometry,hair ? hairInk : outline)
      edge.bind(obj.skeleton,obj.bindMatrix);edge.frustumCulled=false
      edge.name='Ink';edges.push(edge)
    }
  })
  model.add(...edges)
}

function sigil(){
  const map=document.createElement('canvas');map.width=map.height=1536
  const ctx=map.getContext('2d')!;ctx.translate(768,768)
  const floor=ctx.createRadialGradient(0,0,60,0,0,738)
  floor.addColorStop(0,'rgba(144,113,219,0.34)');floor.addColorStop(.65,'rgba(239,233,255,.35)');floor.addColorStop(1,'rgba(255,255,255,0)')
  ctx.fillStyle=floor;ctx.fillRect(-768,-768,1536,1536)
  ctx.strokeStyle='#ffffff';ctx.fillStyle='#ffffff';ctx.shadowBlur=16;ctx.shadowColor='#ffffff'
  const circle=(r:number,w:number,start=0,end=2*Math.PI)=>{
    ctx.beginPath();ctx.lineWidth=w;ctx.arc(0,0,r,start,end);ctx.stroke()
  }
  circle(536,5);circle(552,2);circle(641,3.6);circle(702,2.4)
  for(let i=0;i<16;i++){
    ctx.rotate(Math.PI/8);circle(664,6,.047,Math.PI/8-.047)
    ctx.beginPath();ctx.moveTo(614,0);ctx.lineTo(659,-9);ctx.lineTo(715,0);ctx.lineTo(659,9);ctx.fill()
    for(const k of [-1,1]){ctx.beginPath();ctx.arc(667,26*k,4,0,Math.PI*2);ctx.fill()}
  }
  const texture=new T.CanvasTexture(map);texture.anisotropy=4
  return new T.Mesh(new T.PlaneGeometry(1.96,1.96),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:T.DoubleSide}))
}
export function lightStage(scene:T.Scene){
  const key=new T.DirectionalLight(0xfff7f4,2.85);key.position.set(-2.8,4,3.6);key.castShadow=true
  key.target.position.set(0,1,0)
  Object.assign(key.shadow.camera,{left:-1.42,right:1.42,top:1.42,bottom:-1.42,near:.5,far:10})
  key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.00037;key.shadow.normalBias=.004;key.shadow.radius=2
  scene.add(key,key.target)
  const rim=new T.DirectionalLight(0xd8c6ff,1.17);rim.position.set(2,1,-3);scene.add(rim)
  const ground=new T.Mesh(new T.PlaneGeometry(8,8),new T.ShadowMaterial({opacity:.17,color:0x53418a,depthWrite:false}))
  ground.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 vFloor;\n'+shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvFloor=position.xy;')
    shader.fragmentShader='varying vec2 vFloor;\n'+shader.fragmentShader.replace('#include <tonemapping_fragment>','gl_FragColor.a*=1.-smoothstep(.26,.98,length(vFloor));\n#include <tonemapping_fragment>')
  }
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;ground.position.y=-.0004;ground.renderOrder=2
  const ring=sigil();ring.scale.y=.63;ring.rotation.x=-Math.PI/2;ring.position.y=-.014
  scene.add(ring,ground)
  return ring
}
