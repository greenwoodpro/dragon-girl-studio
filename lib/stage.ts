import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { animator } from './animator'
import { inspector } from './inspection'
import { lightStage,shadeCharacter } from './lighting'
import type { Settings,Update } from './performance'
import { asset } from './assets'

const heading=(view:string)=>view==='侧面'?-Math.PI/2:view==='背面'?-Math.PI:0
const wrap=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle))

export function startStage(canvas:HTMLCanvasElement,current:()=>Settings,update:Update,loaded:()=>void,fail:()=>void){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(19,1,.045,32)
  const controls=new OrbitControls(cam,canvas),ring=lightStage(scene)
  const axis=new T.Vector3(0,.045,1).normalize()
  // OrbitControls handles dolly and pan only. All heading changes belong to the rig.
  controls.enableRotate=false
  controls.minAzimuthAngle=controls.maxAzimuthAngle=0
  controls.minPolarAngle=controls.maxPolarAngle=Math.acos(axis.y)
  controls.enableDamping=true;controls.dampingFactor=.137
  controls.zoomSpeed=.76;controls.minDistance=.52;controls.zoomToCursor=true
  const mouse=new T.Vector2(),ray=new T.Raycaster(),aim=new T.Vector3(),destination=new T.Vector3()
  let actor:T.Group|null=null,player:ReturnType<typeof animator>|null=null
  let breakdown:ReturnType<typeof inspector>|null=null
  let active=true,auto=false,preset=true,wasSeated=false,shot=-1,last=0,clock=0,dist=0,clicks=0
  let facing=heading(current().view),target=facing,turning=false
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)')
  const background=new T.TextureLoader().load(asset('/sky.webp'),texture=>{texture.colorSpace=T.SRGBColorSpace})
  function view(now=false){
    const state=current(),face=state.closeup,sit=state.action===4
    if(shot!==state.shot){
      if(state.view!=='自由')target=heading(state.view)
      turning=true;shot=state.shot
    }
    const framed=sit?Math.max(2.12,2.35/cam.aspect)/(2*Math.tan(cam.fov*Math.PI/360)):dist
    const rear=T.MathUtils.smoothstep(-Math.cos(facing),0,1)
    const close=1.69+.18*Math.abs(Math.sin(facing))+1.56*rear
    const motion=[1,2,3,5,6].includes(state.action)
    const shoeDistance=motion?Math.max(2.35,3.9/cam.aspect):Math.max(1.41,1.81/cam.aspect)
    const spread=Math.max(2.56,3.34/cam.aspect)/(2*Math.tan(cam.fov*Math.PI/360))
    const d=state.inspect?spread:state.footView?shoeDistance:face?Math.max(close,(1.4+.55*rear)/cam.aspect):framed
    if(state.inspect)aim.set(0,sit?.835:.958,0)
    else if(state.footView){
      const depth=sit?.49:.066
      aim.set(depth*Math.sin(facing),motion?.263:.16,depth*Math.cos(facing))
    }else if(face&&player){
      player.focus(aim)
      aim.y-=.22*rear
    }else aim.set(0,face?1.645:sit?.662:.865,sit?-.023:0)
    destination.copy(aim).addScaledVector(axis,d)
    if(now){controls.target.copy(aim);cam.position.copy(destination);controls.update()}
    preset=true;wasSeated=sit;auto=!now
  }
  function resize(){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight)
    cam.aspect=w/h;cam.updateProjectionMatrix()
    dist=Math.max(2.235,1.55/cam.aspect)/(2*Math.tan(cam.fov*Math.PI/360));controls.maxDistance=dist*2.45
    renderer.setPixelRatio(Math.min(Math.max(1.4,window.devicePixelRatio),Math.sqrt(2350000/(w*h)),2))
    renderer.setSize(w,h,false);view(true);restAt=performance.now()+500
  }
  let lastState:Settings|undefined,restAt=0
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize()
  const free=()=>{auto=false;preset=false;restAt=performance.now()+500}
  controls.addEventListener('start',free)
  function turnBy(amount:number){
    target=wrap(target+amount);turning=true;restAt=performance.now()+500
    if(current().view!=='自由')update({view:'自由'})
  }
  const pointers=new Set<number>()
  let drag:{id:number;x:number;y:number;last:number;moved:boolean}|null=null
  const down=(e:PointerEvent)=>{
    pointers.add(e.pointerId)
    canvas.setPointerCapture(e.pointerId)
    if(pointers.size>1||e.button!==0){drag=null;return}
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,moved:false}
  }
  const move=(e:PointerEvent)=>{
    const r=canvas.getBoundingClientRect()
    mouse.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height)
    if(!drag||drag.id!==e.pointerId)return
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return
    if(!drag.moved)target=facing
    drag.moved=true
    turnBy((e.clientX-drag.last)*Math.PI*1.7/Math.max(1,Math.min(r.width,r.height)))
    drag.last=e.clientX
  }
  const interact=()=>{
    const [action,expression]=[[7,2],[8,5],[9,12],[10,1],[6,3]][clicks++%5]
    update({playing:true,action,expression,face:{},fade:1,pose:{},revision:current().revision+1})
  }
  const up=(e:PointerEvent)=>{
    pointers.delete(e.pointerId)
    const start=drag;drag=null
    if(e.type!=='pointerup'||!actor||!start||start.id!==e.pointerId||start.moved||Math.hypot(e.clientX-start.x,e.clientY-start.y)>5)return
    if(current().inspect)return
    move(e);ray.setFromCamera(mouse,cam)
    if(actor.children.some(o=>{
      if(!(o instanceof T.SkinnedMesh)||o.name==='Ink')return false
      o.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),2.4)
      return ray.intersectObject(o,false).length>0
    }))interact()
  }
  const key=(e:KeyboardEvent)=>{
    if(e.key==='Enter'){interact();return}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')turnBy(e.key==='ArrowLeft'?-.2:.2)
    else if(e.key==='+'||e.key==='='||e.key==='-'){
      free()
      const d=cam.position.distanceTo(controls.target)*(e.key==='-'?1.13:.88)
      cam.position.copy(controls.target).addScaledVector(axis,d)
    }else return
    e.preventDefault()
  }
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up)
  canvas.addEventListener('keydown',key);window.addEventListener('pointermove',move)
  function release(object:T.Object3D){
    object.traverse(o=>{
      if(o instanceof T.Mesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}
      if(o instanceof T.SkinnedMesh)o.skeleton.dispose()
      if(o instanceof T.DirectionalLight)o.shadow.dispose()
    })
  }
  const lipSync:NonNullable<Window['dragonLipSync']>=frame=>{
    player?.lipSync(frame)
    restAt=performance.now()+750
  }
  const reset=()=>{if(active)fail()};canvas.addEventListener('webglcontextlost',reset)
  new GLTFLoader().load(asset('/dragon.glb'),g=>{
    if(!active){release(g.scene);return}
    actor=g.scene;actor.name='Character'
    player=animator(actor,g.animations,()=>update({playing:false}))
    window.dragonLipSync=lipSync
    player.update(current(),0,mouse,facing)
    shadeCharacter(actor);breakdown=inspector(actor);scene.add(actor)
    renderer.render(scene,cam);loaded()
  },undefined,reset)
  const previousPointer=new T.Vector2()
  controls.addEventListener('change',()=>{restAt=performance.now()+450})
  function tick(t:number){
    if(!active||document.hidden||!actor||!player)return
    const state=current(),elapsed=(t-last)/1000,dt=Math.min(.09,elapsed)
    if(state!==lastState||!previousPointer.equals(mouse)){
      previousPointer.copy(mouse);lastState=state;restAt=t+1000
    }
    const split=state.inspect?state.separation:0
    if(!state.playing&&!auto&&!turning&&breakdown?.value===split&&t>restAt)return
    if(dt<1/62)return
    last=t
    if(breakdown&&breakdown.value!==split){
      breakdown.tick(split,dt,reduce.matches)
      canvas.dataset.split=breakdown.value.toFixed(3)
    }
    if(state.shot!==shot||preset&&wasSeated!==(state.action===4))view()
    if(turning){
      const delta=wrap(target-facing)
      const remaining=delta*Math.exp(-elapsed*(drag?24:10))
      facing=wrap(target-remaining)
      if(reduce.matches||Math.abs(remaining)<.002){facing=target;turning=false}
    }
    player.update(state,dt,mouse,facing)
    if(preset&&(state.closeup||state.footView))view()
    if(auto){
      const k=1-Math.exp(-dt*(state.closeup?14:state.action===4?5.4:9))
      controls.target.lerp(aim,k);cam.position.lerp(destination,k)
      if(cam.position.distanceTo(destination)<.002)auto=false
    }
    controls.update()
    if(state.playing)clock+=dt*state.speed
    if(ring.material.map){ring.material.map.center.set(.5,.5);ring.material.map.rotation=clock*.024}
    renderer.render(scene,cam)
    if(!turning&&canvas.dataset.facing!==state.view)canvas.dataset.facing=state.view
  }
  renderer.setAnimationLoop(tick)
  return {
    capture(){scene.background=background;renderer.render(scene,cam);scene.background=null;const a=document.createElement('a');a.download='GPT-龙娘.png';a.href=canvas.toDataURL('image/png');a.click()},
    dispose(){active=false;renderer.setAnimationLoop(null);observer.disconnect();breakdown?.dispose();player?.dispose();controls.dispose()
      canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up)
      canvas.removeEventListener('keydown',key);canvas.removeEventListener('webglcontextlost',reset)
      if(window.dragonLipSync===lipSync)delete window.dragonLipSync
      window.removeEventListener('pointermove',move);release(scene);renderer.dispose();background.dispose()
    }
  }
}
