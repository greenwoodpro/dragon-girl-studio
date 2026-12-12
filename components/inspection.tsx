'use client'

import { ArrowLeft, Columns3, Expand, Layers, X } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Slider } from '@/components/ui/slider'
import { asset } from '@/lib/assets'
import type { Settings, Update } from '@/lib/performance'

interface Props {
  state: Settings
  update: Update
}

const views=['正面','侧面','背面']

export function InspectionTools({state,update,compare,onCompare}:{compare:boolean;onCompare:(show:boolean)=>void}&Props){
  function separate(){
    onCompare(false)
    update({inspect:!state.inspect,closeup:false,footView:false,separation:1,shot:state.shot+1})
  }
  function showReference(){
    onCompare(!compare)
    if(!compare)update({inspect:false,view:state.view==='自由'?'正面':state.view,shot:state.shot+1})
  }
  return <div className="inspect-tools glass" role="group" aria-label="模型研究">
    <button type="button" aria-pressed={compare} onClick={showReference} title="与原始三视图并排对照">
      <Columns3 aria-hidden="true"/>原画对照
    </button>
    <span className="divider" />
    <button type="button" aria-pressed={state.inspect} onClick={separate} title="逐层展开角色部件">
      <Layers aria-hidden="true"/>{state.inspect?'退出拆解':'拆解演示'}
    </button>
  </div>
}

export function ReferencePanel({state,update,close}:Props&{close:()=>void}){
  const index=Math.max(0,views.indexOf(state.view))
  const image=asset('/gpt-reference.webp')
  return <aside className="reference-panel panel glass" aria-label="原画对照">
    <div className="reference-heading">
      <h2>三视图原画</h2>
      <button type="button" aria-label="关闭原画对照" onClick={close}><X aria-hidden="true"/></button>
    </div>
    <div className="reference-frame">
      <img alt={`龙娘设定原画 · ${views[index]}`} draggable={false} src={image} style={{objectPosition:`${50*index}% center`}}/>
    </div>
    <div className="reference-actions">
      {views.map((view,i)=><button key={view} type="button" aria-pressed={index===i} onClick={()=>update({view,shot:state.shot+1})}>{view}</button>)}
      <Dialog>
        <DialogTrigger title="查看完整三视图" aria-label="查看完整三视图"><Expand aria-hidden="true"/></DialogTrigger>
        <DialogContent className="reference-dialog">
          <DialogHeader>
            <DialogTitle>龙娘 · 三视图原画</DialogTitle>
            <DialogDescription>从左至右为正面、侧面、背面。</DialogDescription>
          </DialogHeader>
          <img src={image} alt="银白长发的成年龙娘，正面、侧面与背面服装和配饰设定" />
        </DialogContent>
      </Dialog>
    </div>
  </aside>
}

export function InspectionBar({state,update}:Props){
  return <div className="inspection-bar glass">
    <span>拆解幅度</span>
    <Slider aria-label="拆解幅度" min={0} max={1} step={.01} value={[state.separation]} onValueChange={v=>update({separation:typeof v==='number'?v:v[0]})}/>
    <output>{Math.round(state.separation*100)}%</output>
    <span className="divider"/>
    <button type="button" className="link" onClick={()=>update({inspect:false,shot:state.shot+1})}><ArrowLeft aria-hidden="true"/>复原</button>
  </div>
}
