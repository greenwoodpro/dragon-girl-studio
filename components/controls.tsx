'use client'

import { useState } from 'react'
import { ArrowLeft, Check, ChevronDown, Pause, PersonStanding, Play, Repeat2, RotateCcw, SlidersHorizontal, Smile, Wind } from 'lucide-react'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { actions, faces, expressions, faceKeys, poseKeys, type Settings, type Update } from '@/lib/performance'
import { asset } from '@/lib/assets'

interface Props { state:Settings; update:Update }
function Range({name,value,onChange,min=0,max=1,step=.01}:{name:string;value:number;onChange:(v:number)=>void;min?:number;max?:number;step?:number}){
  return <Slider aria-label={name} value={[value]} min={min} max={max} step={step} onValueChange={v=>onChange(typeof v==='number'?v:v[0])}/>
}
function Knob(props:Parameters<typeof Range>[0]){
  return <div className="setting"><span>{props.name}</span><Range {...props}/><output>{Math.round(props.value*100)}%</output></div>
}
function Section({children}:{children:React.ReactNode}){return <h2 className="section-title">{children}</h2>}
function Toggle({name,checked,onChange}:{name:string;checked:boolean;onChange:(on:boolean)=>void}){
  return <label className="flex items-center justify-between"><span>{name}</span><Switch checked={checked} onCheckedChange={onChange}/></label>
}
function Tile({label,selected,src,choose}:{label:string;selected:boolean;src?:string;choose:()=>void}){
  return <button type="button" className="tile" aria-pressed={selected} onClick={choose}>
    <span className="tile-art">{src?<img alt="" draggable={false} src={asset(src)}/>:<SlidersHorizontal size={27} strokeWidth={1.7}/>}</span>
    <span>{label}</span>{selected&&<span className="tick"><Check size={11} strokeWidth={3.5}/></span>}
  </button>
}
function Player({state,update}:Props){
  return <div className="player">
    <button type="button" className="play" title={state.playing?'暂停':'播放'} aria-label={state.playing?'暂停':'播放'} onClick={()=>update({playing:!state.playing})}>
      {state.playing?<Pause fill="currentColor" size={18}/>:<Play fill="currentColor" size={18}/>}
    </button>
    <button type="button" className="loop" title={state.loop?'关闭循环':'开启循环'} aria-label="循环播放" aria-pressed={state.loop} onClick={()=>update({loop:!state.loop})}><Repeat2 size={21}/></button>
    <span className="divider"/><span>速度</span>
    <Range name="播放速度" min={.2} max={2} step={.1} value={state.speed} onChange={speed=>update({speed})}/>
    <output>{state.speed.toFixed(1)}×</output>
  </div>
}
function ActionControls({state,update}:Props){
  const [editor,edit]=useState(false)
  if(editor)return <div className="control-list">
    <div className="flex items-center justify-between">
      <button className="link" type="button" onClick={()=>edit(false)}><ArrowLeft size={17}/>自定义姿势</button>
      <button className="link" type="button" onClick={()=>update({pose:{}})}><RotateCcw size={15}/>重置</button>
    </div>
    <p className="text-muted-foreground">叠加在「{actions[state.action]}」上，暂停后可定格调节。</p>
    {Object.entries(poseKeys).map(([key,name])=><Knob name={name} key={key} min={key.startsWith('arm')?-.18:key.startsWith('fore')?0:-1} value={state.pose[key]||0} onChange={v=>update({pose:{...state.pose,[key]:v}})}/>)}
  </div>
  const tile=(label:string,index:number)=><Tile key={label} label={label} selected={index===state.action} src={`/icons/actions-${index}.webp`} choose={()=>update({action:index,playing:true,revision:state.revision+1})}/>
  return <div className="action-content">
    <Section>基础动作</Section>
    <div className="tile-grid">{actions.slice(0,6).map(tile)}</div>
    <Section>互动动作</Section>
    <div className="tile-grid">{actions.slice(6).map((a,i)=>tile(a,i+6))}<Tile label="自定义" selected={Object.values(state.pose).some(Boolean)} choose={()=>edit(true)}/></div>
  </div>
}
function FaceControls({state,update}:Props){
  const [edit,setEdit]=useState(false)
  return edit?<div className="control-list">
    <div className="flex items-center justify-between"><button type="button" className="link" onClick={()=>setEdit(false)}><ArrowLeft size={17}/>面部微调</button>
      <button className="link" type="button" onClick={()=>update({face:{},fade:1})}><RotateCcw size={15}/>重置</button></div>
    {Object.entries(faceKeys).map(([key,name])=><Knob key={key} name={name} min={['brow','tilt','lookX','lookY','smile'].includes(key)?-1:0} value={state.face[key]??(faces[state.expression][key]||0)*state.fade} onChange={v=>update({face:{...state.face,[key]:v}})}/>)}
    <Toggle name="自然眨眼" checked={state.blink} onChange={blink=>update({blink})}/>
    <Toggle name="视线跟随" checked={state.gaze} onChange={gaze=>update({gaze})}/>
  </div>:<div className="action-content">
    <Section>表情预设</Section>
    <div className="tile-grid face-grid">{expressions.map((name,i)=><Tile label={name} key={name} selected={i===state.expression} src={`/icons/faces-${i}.webp`} choose={()=>update({expression:i,face:{}})}/>)}</div>
    <div className="face-options">
      <Knob name="表情强度" value={state.fade} onChange={fade=>update({fade})}/>
      <button type="button" className="link" onClick={()=>setEdit(true)}><SlidersHorizontal size={17}/>面部微调</button>
    </div>
  </div>
}
function Physics({state,update}:Props){
  return <div className="control-list">
    <Section>龙翼与龙尾</Section>
    <Toggle name="龙翼扇动" checked={state.wing} onChange={wing=>update({wing})}/>
    <Knob name="展开幅度" value={state.spread} onChange={spread=>update({spread})}/>
    <Toggle name="龙尾摆动" checked={state.tail} onChange={tail=>update({tail})}/>
    <Knob name="卷曲程度" value={state.curl} onChange={curl=>update({curl})}/>
    <Section>物理随动</Section>
    <Toggle name="发束随动" checked={state.hair} onChange={hair=>update({hair})}/>
    <Toggle name="裙摆、臂布与流苏" checked={state.cloth} onChange={cloth=>update({cloth})}/>
    <Knob name="衣发惯性" value={state.inertia} onChange={inertia=>update({inertia})}/>
    <Section>面部动态</Section>
    <Toggle name="自然眨眼" checked={state.blink} onChange={blink=>update({blink})}/>
    <Toggle name="视线跟随" checked={state.gaze} onChange={gaze=>update({gaze,face:Object.fromEntries(Object.entries(state.face).filter(([key])=>!key.startsWith('look')))})}/>
  </div>
}
export function Controls(props:Props){
  const [collapsed,collapse]=useState(false)
  return <aside className="panel glass" data-collapsed={collapsed} aria-label="角色控制">
    <Tabs defaultValue="action" onValueChange={()=>collapse(false)}>
      <TabsList variant="line" aria-label="控制模式" onClick={()=>collapse(false)}>
        <TabsTrigger value="action"><PersonStanding/>动作</TabsTrigger>
        <TabsTrigger value="face"><Smile/>表情</TabsTrigger>
        <TabsTrigger value="physics"><Wind/>动态</TabsTrigger>
      </TabsList>
      <button type="button" className="fold" aria-label={collapsed?'展开控制面板':'收起控制面板'} onClick={()=>collapse(!collapsed)}><ChevronDown size={20}/></button>
      <TabsContent value="action"><ActionControls {...props}/></TabsContent>
      <TabsContent value="face"><FaceControls {...props}/></TabsContent>
      <TabsContent value="physics"><Physics {...props}/></TabsContent>
    </Tabs>
    <Player {...props}/>
  </aside>
}
