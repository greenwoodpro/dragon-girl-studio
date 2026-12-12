export type Point = [number,number,number]
export const unit=.00225
export const floorLine=831
export const seatedDrop=186
export const pelvis:Point=[0,345,0]
export const chest:Point=[0,215,0]
export const spine:Point=[0,276,0]
export const armBase=(s:number):Point=>[s*51,183,1]
export const wingBase=(s:number):Point=>[s*31,231,-30]
export const wingKnuckle=(s:number):Point=>[s*87,199,-94]
export const cascade:Point[]=[[0,122,-70],[-7,174,-99],[-23,222,-117],[-36,273,-126],[-41,317,-135],[-31,355,-152],[-19,388,-173]]
export const lockLanes=[
  {prefix:'Cascade',path:cascade,span:19},
  {prefix:'Drift',path:[[27,122,-61],[24,171,-91],[14,216,-109],[8,264,-120],[-1,302,-136],[-8,342,-154],[-4,375,-174]] as Point[],span:15},
  {prefix:'Mantle',path:[[-29,122,-60],[-39,168,-95],[-49,218,-119],[-64,263,-121],[-77,314,-120],[-78,355,-132],[-63,387,-150]] as Point[],span:19},
]
export const sideLocks=(s:number):Point[]=>[[s*46,108,-23],[s*70,151,-32],[s*90,195,-38],[s*101,246,-39],[s*111,304,-43]]
export const tailPath:Point[]=[[0,336,-37],[10,371,-131],[56,448,-184],[131,523,-202],[190,596,-215],[212,667,-224],[210,724,-233],[182,764,-252],[147,781,-277],[111,778,-296],[88,754,-299],[88,729,-292],[103,715,-282]]
export const seatedTail:Point[]=[[0,336,-37],[10,371,-131],[62,443,-184],[148,501,-210],[222,549,-243],[271,592,-279],[289,620,-330],[267,623,-377],[226,628,-397],[192,630,-375],[174,635,-349],[184,632,-326],[204,627,-319]]
export const tailRadii=[25,41,44,43,38,32,26,19,13,9,6,3,.04]
export const skirtRows=[309,339,395,472,527,566,619,700,815]
export const skirtBone=(sector:number,row:number)=>row===0?'Hips':`Silk${(sector+8)%8}_${row}`
export const sleevePath=(s:number):Point[]=>[[s*84,269,3],[s*88,318,-5],[s*96,364,-11],[s*104,423,-11],[s*113,487,-7],[s*124,548,-6],[s*135,609,-4]]
