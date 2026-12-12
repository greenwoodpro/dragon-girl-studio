import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { animator } from './animator'
import { lightStage,shadeCharacter } from './lighting'
import type { Settings,Update } from './performance'
import { asset } from './assets'

export function startStage(canvas:HTMLCanvasElement,current:()=>Settings,update:Update,loaded:()=>void,fail:()=>void){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(19,1,.045,32)
  const controls=new OrbitControls(cam,canvas),ring=lightStage(scene)
  controls.enableDamping=true;controls.dampingFactor=.137;controls.rotateSpeed=.76
  controls.zoomSpeed=.76;controls.minDistance=.52;controls.maxPolarAngle=Math.PI*.555
  controls.minPolarAngle=.51;controls.zoomToCursor=true
  const mouse=new T.Vector2(),ray=new T.Raycaster(),aim=new T.Vector3(),destination=new T.Vector3()
  let actor:T.Group|null=null,player:ReturnType<typeof animator>|null=null
  let active=true,auto=false,preset=true,wasSeated=false,shot=-1,last=0,clock=0,dist=0,clicks=0,downX=0,downY=0
  const background=new T.TextureLoader().load(asset('/sky.webp'),texture=>{texture.colorSpace=T.SRGBColorSpace})
  function view(now=false){
    const state=current(),face=state.closeup
    const angle=state.view==='侧面'?Math.PI/2:state.view==='背面'?Math.PI:0
    const sit=state.action===4
    const framed=sit?Math.max(1.98,1.87/cam.aspect)/(2*Math.tan(cam.fov*Math.PI/360)):dist
    const d=face?Math.max(1.69,1.4/cam.aspect):framed
    if(face&&player)player.focus(aim)
    else aim.set(0,face?1.645:sit?.662:.865,sit&&state.view==='侧面'?-.125:sit?-.023:0)
    destination.set(aim.x+Math.sin(angle)*d,aim.y+(face?.012:sit?.094:.053)*d,aim.z+Math.cos(angle)*d)
    if(now){controls.target.copy(aim);cam.position.copy(destination);controls.update()}
    preset=true;wasSeated=sit;auto=!now;shot=state.shot
  }
  function resize(){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight)
    cam.aspect=w/h;cam.updateProjectionMatrix()
    dist=Math.max(2.235,1.55/cam.aspect)/(2*Math.tan(cam.fov*Math.PI/360));controls.maxDistance=dist*1.9
    renderer.setPixelRatio(Math.min(Math.max(1.4,window.devicePixelRatio),Math.sqrt(2350000/(w*h)),2))
    renderer.setSize(w,h,false);view(true);restAt=performance.now()+500
  }
  let lastState:Settings|undefined,restAt=0
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize()
  const free=()=>{auto=false;preset=false;restAt=performance.now()+500}
  controls.addEventListener('start',free)
  const move=(e:PointerEvent)=>{
    const r=canvas.getBoundingClientRect()
    mouse.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height)
  }
  const down=(e:PointerEvent)=>{downX=e.clientX;downY=e.clientY}
  const interact=()=>{
    const [action,expression]=[[7,2],[8,5],[9,12],[10,1],[6,3]][clicks++%5]
    update({playing:true,action,expression,face:{},fade:1,pose:{},revision:current().revision+1})
  }
  const click=(e:PointerEvent)=>{
    if(!actor||e.button!==0||Math.hypot(e.clientX-downX,e.clientY-downY)>5)return
    move(e);ray.setFromCamera(mouse,cam)
    if(actor.children.some(o=>{
      if(!(o instanceof T.SkinnedMesh)||o.name==='Ink')return false
      o.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),2.4)
      return ray.intersectObject(o,false).length>0
    }))interact()
  }
  const key=(e:KeyboardEvent)=>{
    if(e.key==='Enter'){interact();return}
    const dir=cam.position.clone().sub(controls.target)
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')dir.applyAxisAngle(new T.Vector3(0,1,0),e.key==='ArrowLeft'?-.2:.2)
    else if(e.key==='+'||e.key==='='||e.key==='-')dir.multiplyScalar(e.key==='-'?1.13:.88)
    else return
    e.preventDefault();free();cam.position.copy(controls.target).add(dir)
  }
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointerup',click);canvas.addEventListener('keydown',key)
  window.addEventListener('pointermove',move)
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
    player.update(current(),0,mouse)
    shadeCharacter(actor);scene.add(actor)
    renderer.render(scene,cam);loaded()
  },undefined,reset)
  const previousPointer=new T.Vector2()
  controls.addEventListener('change',()=>{restAt=performance.now()+450})
  function tick(t:number){
    if(!active||document.hidden||!actor||!player)return
    const state=current(),dt=Math.min(.09,(t-last)/1000)
    if(state!==lastState||!previousPointer.equals(mouse)){
      previousPointer.copy(mouse);lastState=state;restAt=t+1000
    }
    if(!state.playing&&!auto&&t>restAt)return
    if(dt<1/62)return
    last=t
    player.update(state,dt,mouse)
    if(state.shot!==shot||preset&&(state.closeup||wasSeated!==(state.action===4)))view()
    if(auto){
      const k=1-Math.exp(-dt*(state.closeup?14:state.action===4?5.4:9))
      const from=new T.Spherical().setFromVector3(cam.position.clone().sub(controls.target))
      const to=new T.Spherical().setFromVector3(destination.clone().sub(aim))
      const angle=to.theta-from.theta
      from.theta+=Math.atan2(Math.sin(angle),Math.cos(angle))*k
      from.phi+=(to.phi-from.phi)*k;from.radius+=(to.radius-from.radius)*k
      controls.target.lerp(aim,k);cam.position.setFromSpherical(from).add(controls.target)
      if(cam.position.distanceTo(destination)<.002)auto=false
    }
    controls.update()
    if(state.playing)clock+=dt*state.speed
    if(ring.material.map){ring.material.map.center.set(.5,.5);ring.material.map.rotation=clock*.024}
    renderer.render(scene,cam)
  }
  renderer.setAnimationLoop(tick)
  return {
    capture(){scene.background=background;renderer.render(scene,cam);scene.background=null;const a=document.createElement('a');a.download='GPT-龙娘.png';a.href=canvas.toDataURL('image/png');a.click()},
    dispose(){active=false;renderer.setAnimationLoop(null);observer.disconnect();player?.dispose();controls.dispose()
      canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointerup',click);canvas.removeEventListener('keydown',key);canvas.removeEventListener('webglcontextlost',reset)
      if(window.dragonLipSync===lipSync)delete window.dragonLipSync
      window.removeEventListener('pointermove',move);release(scene);renderer.dispose();background.dispose()
    }
  }
}
