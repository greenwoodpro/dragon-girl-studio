export const actions=['站立','行走','奔跑','转身','坐姿','跳跃','舞蹈','挥手','比心','托腮','鞠躬']
export const takes=['Idle','Walk','Run','Turn','Sit','Jump','Dance','Wave','Heart','Ponder','Bow']
export const periods=[5.2,1.14,.8,3.6,5.6,1.95,3.6,2.95,3.6,4.6,3.5]
export const expressions=['自然','微笑','开心','大笑','害羞','脸红','生气','惊讶','疑惑','困倦','悲伤','调皮','眨单眼','闭眼','嘟嘴','吐舌']
export const faces:Record<string,number>[]=[
  {},{smile:.93,blush:.38},{smile:1,jawOpen:.58,brow:.36,blush:.63},
  {smile:1,jawOpen:1,blinkL:1,blinkR:1,blush:.95},
  {brow:.33,tilt:-.62,smile:.42,blinkL:.36,blinkR:.36,blush:.9,lookY:-.6},
  {blush:1,smile:.28,wide:.25,lookX:.6},{brow:-.44,tilt:1,pout:.64,blinkR:.18,blinkL:.18},
  {brow:1,jawOpen:.76,round:.96,wide:1},{doubt:1,tilt:-.32,jawOpen:.25,round:.88,lookX:.6},
  {blinkL:.76,blinkR:.76,round:.75,jawOpen:.28,brow:-.55},{pout:.83,tilt:-1,lookY:-.4,blinkL:.18,blinkR:.18},
  {smile:.85,doubt:.75,blinkL:.36,blinkR:.19,tilt:.46},{blinkR:1,smile:.85,blush:.52},
  {blinkR:1,blinkL:1,smile:.18},{pout:1,round:.46,blush:.72,tilt:.43},{tongue:1,smile:.85,jawOpen:.62,blinkL:1,blinkR:1,blush:.6},
]
export const poseKeys={headYaw:'头部转向',headPitch:'抬头低头',body:'腰部倾斜',armL:'左臂抬起',armR:'右臂抬起',foreL:'左肘弯曲',foreR:'右肘弯曲',legL:'左腿抬起',legR:'右腿抬起'}
export const faceKeys={brow:'眉毛高度',tilt:'眉毛角度',blinkL:'左眼闭合',blinkR:'右眼闭合',lookX:'视线左右',lookY:'视线上下',smile:'嘴角',jawOpen:'张嘴',blush:'脸颊'}
export const defaults={action:0,expression:0,playing:true,loop:true,speed:1,revision:0,fade:1,face:{} as Record<string,number>,pose:{} as Record<string,number>,wing:true,spread:1,tail:true,curl:0,hair:true,cloth:true,gaze:true,blink:true,view:'正面',shot:0,closeup:false,footView:false,inertia:1,inspect:false,separation:1}
export type Settings=typeof defaults
export type Update=(v:Partial<Settings>)=>void
