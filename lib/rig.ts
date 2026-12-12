export type Point = [number,number,number]
export const unit=.00225
export const floorLine=831
export const portraitScale=1.146
export const hairPivot=([x,y,z]:Point):Point=>[x,y<145?145+(y-145)*portraitScale:y,z]
const bangs=(key:string,points:Point[])=>({key,path:points.map(hairPivot)})
export const forelocks=[
  bangs('Petal',[[-3,48,39],[-6,66,54],[-4,85,56],[6,107,50]]),
  bangs('Veil',[[-7,49,38],[-11,68,51],[-10,87,52],[-2,106,50]]),
  bangs('Part',[[5,48,39],[8,68,54],[8,85,52],[2,107,50]]),
  ...[-1,1].map(s=>bangs('Brow'+s,[[13*s,48,33],[18*s,65,47],[21*s,82,49],[27*s,100,44]])),
  bangs('Wisp',[[0,37,17],[-5,23,15],[3,13,6],[15,18,-8]]),
  ...[-1,1].map(s=>bangs('Fringe'+s,[[s*38,94,25],[s*38,130,27],[s*30,161,36],[s*35,193,45]])),
]
export const seatedDrop=186
export const pelvis:Point=[0,345,0]
export const chest:Point=[0,215,0]
export const spine:Point=[0,276,0]
export const armBase=(s:number):Point=>[s*51,183,1]
export const wingBase=(s:number):Point=>[s*31,231,-30]
export const wingKnuckle=(s:number):Point=>[s*87,199,-94]
export const cascade:Point[]=[[0,122,-61],[-6,174,-68],[-16,222,-82],[-28,273,-91],[-41,317,-128],[-31,355,-152],[-19,388,-173]]
export const lockLanes=[
  {prefix:'Cascade',path:cascade,span:17},
  {prefix:'Drift',path:[[24,122,-55],[18,171,-59],[11,216,-67],[10,258,-70],[16,288,-73],[20,304,-75],[12,316,-78]] as Point[],span:13},
  {prefix:'Mantle',path:[[-29,122,-56],[-28,168,-71],[-35,218,-94],[-46,263,-98],[-70,314,-114],[-78,355,-132],[-63,387,-150]] as Point[],span:16},
  {prefix:'Nape',path:[[0,122,-48],[0,155,-41],[0,193,-42],[0,228,-41],[0,258,-37],[0,286,-41],[0,315,-53]] as Point[],span:8},
]
export const sideLocks=(s:number):Point[]=>[[s*46,108,-23],[s*70,151,-32],[s*90,195,-38],[s*101,246,-39],[s*111,304,-43]]
export const tailPath:Point[]=[[0,336,-37],[10,371,-131],[56,448,-184],[131,523,-202],[190,596,-215],[212,667,-224],[210,724,-233],[182,764,-252],[147,781,-277],[111,778,-296],[88,754,-299],[88,729,-292],[103,715,-282]]
export const seatedTail:Point[]=[[0,336,-37],[10,371,-131],[62,443,-184],[148,501,-210],[222,549,-243],[271,592,-279],[289,620,-330],[267,623,-377],[226,628,-397],[192,630,-375],[174,635,-349],[184,632,-326],[204,627,-319]]
export const tailRadii=[25,41,44,43,38,32,26,19,13,9,6,3,.04]
export const skirtRows=[309,339,395,472,527,566,619,700,815]
export const skirtBone=(sector:number,row:number)=>row===0?'Hips':`Silk${(sector+8)%8}_${row}`
export const sleevePath=(s:number):Point[]=>[[s*84,269,3],[s*88,318,-5],[s*96,364,-11],[s*104,423,-11],[s*113,487,-7],[s*124,548,-6],[s*135,609,-4]]
