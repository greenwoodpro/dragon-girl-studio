'use client'

import { useEffect,useRef,useState } from 'react'
import { Camera,Footprints,Fullscreen,LoaderCircle,Minimize,Mouse,MousePointer2,Move,RotateCcw,ScanFace,Scan } from 'lucide-react'
import { Controls } from '@/components/controls'
import { Downloads } from '@/components/downloads'
import { InspectionBar, InspectionTools, ReferencePanel } from '@/components/inspection'
import { defaults,type Settings,type Update } from '@/lib/performance'
import { asset,type ResourceSizes } from '@/lib/assets'
import type { startStage } from '@/lib/stage'

function Viewbar({state,update}:{state:Settings;update:Update}){
  function view(name:string,closeup=false,footView=false,reset=false){
    update({view:name,closeup,footView,inspect:!closeup&&!footView&&!reset&&state.inspect,shot:state.shot+1})
  }
  return <nav className="viewbar" aria-label="角色朝向与取景">
    <div className="views glass">{['正面','侧面','背面'].map((name,i)=><button key={name} type="button" aria-pressed={state.view===name} onClick={()=>view(name,state.closeup,state.footView)}>
      <span aria-hidden="true" className={`cube cube-${i}`}><span/><span/><span/></span>{name}
    </button>)}</div>
    <button type="button" aria-label={state.closeup?'查看全身':'面部特写'} title={state.closeup?'查看全身':'面部特写'} className="circle glass" aria-pressed={state.closeup} onClick={()=>view(state.view,!state.closeup)}>{state.closeup?<Scan/>:<ScanFace/>}</button>
    <button type="button" className="circle glass" aria-label={state.footView?'查看全身':'鞋履特写'} title={state.footView?'查看全身':'鞋履特写'} aria-pressed={state.footView} onClick={()=>view(state.view,false,!state.footView)}>{state.footView?<Scan/>:<Footprints/>}</button>
    <button type="button" className="circle glass" aria-label="重置视角" title="重置视角" onClick={()=>view('正面',false,false,true)}><RotateCcw/></button>
  </nav>
}
function Tips(){
  return <div className="tips" aria-label="操作提示"><span><Mouse/>拖动角色转身</span><i/><span><MousePointer2/>滚轮缩放</span><i/><span><Move/>右键平移</span></div>
}
export function Studio({sizes,offline=false}:{sizes:ResourceSizes;offline?:boolean}){
  const [state,setState]=useState(defaults),latest=useRef(defaults)
  const [status,ready]=useState<'loading'|'error'|'ready'>('loading')
  const [immersive,expand]=useState(false),[retry,reset]=useState(0)
  const [compare,showCompare]=useState(false)
  const [canvas,mountCanvas]=useState<HTMLCanvasElement|null>(null)
  const stage=useRef<ReturnType<typeof startStage>|null>(null)
  const [mounted,mount]=useState(false)
  useEffect(()=>mount(true),[])
  const update:Update=patch=>{latest.current={...latest.current,...patch};setState(latest.current)}
  useEffect(()=>{
    if(!canvas)return
    let live=true
    const fail=()=>{if(live)ready('error')}
    import('@/lib/stage').then(({startStage})=>{
      if(live)stage.current=startStage(canvas,()=>latest.current,update,()=>ready('ready'),fail)
    }).catch(fail)
    function escape(e:KeyboardEvent){if(e.key==='Escape')expand(false)}
    function fullChange(){expand(!!document.fullscreenElement)}
    document.addEventListener('fullscreenchange',fullChange);document.addEventListener('keydown',escape)
    return ()=>{live=false;stage.current?.dispose();document.removeEventListener('fullscreenchange',fullChange);document.removeEventListener('keydown',escape)}
  },[retry,canvas])
  function toggleFull(){
    if(immersive){if(document.fullscreenElement)void document.exitFullscreen();expand(false)}
    else {expand(true);document.documentElement.requestFullscreen?.().catch(()=>{})}
  }
  return <main className="studio" data-full={immersive} data-compare={compare} data-inspect={state.inspect} style={{backgroundImage:`url('${asset('/sky.webp')}')`}}>
    <div className="viewport">
      {mounted&&<canvas ref={mountCanvas} tabIndex={0} aria-label="GPT 龙娘三维角色。水平拖动让角色转身，滚轮缩放，右键平移。键盘左右键转身，加减号缩放，回车互动。" data-ready={status==='ready'}/>}
      {status!=='ready'&&<div className="notice glass" role="status">{status==='loading'?<><LoaderCircle className="animate-spin"/>正在加载龙娘</>:<><span>未能启动 3D 预览，请检查 WebGL 2 支持。</span><button type="button" className="link" onClick={()=>{ready('loading');reset(n=>n+1)}}>重试</button></>}</div>}
      {state.inspect?<InspectionBar state={state} update={update}/>:!state.closeup&&!state.footView&&<Tips/>}
    </div>
    <header>
      <div className="brand"><span className="mark" aria-hidden="true" style={{maskImage:`url('${asset('/knot.svg')}')`}}/><h1>GPT 龙娘</h1><span className="divider"/><span>3D 角色展示</span></div>
      <div className="tools">
        <InspectionTools state={state} update={update} compare={compare} onCompare={showCompare}/>
        <button type="button" className="circle glass" title="保存截图" aria-label="保存截图" disabled={status!=='ready'} onClick={()=>stage.current?.capture()}><Camera/></button>
        <button type="button" className="circle glass" title="全屏展示" aria-label="全屏展示" onClick={toggleFull}><Fullscreen/></button>
        <Downloads sizes={sizes} offline={offline}/>
      </div>
    </header>
    <Viewbar state={state} update={update}/>
    <Controls state={state} update={update}/>
    {compare&&<ReferencePanel state={state} update={update} close={()=>showCompare(false)}/>}
    {immersive&&<button type="button" className="circle glass exit" aria-label="退出全屏" title="退出全屏" onClick={toggleFull}><Minimize/></button>}
  </main>
}
