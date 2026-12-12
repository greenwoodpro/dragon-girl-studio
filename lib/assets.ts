export const resources=[
  {file:'/dragon-source.zip',name:'全部工程文件',ext:'ZIP',note:'源码、建模脚本、素材、成品、说明与手记'},
  {file:'/dragon-studio.html',name:'离线交互成品',ext:'HTML',note:'无需安装，用支持 WebGL 2 的浏览器打开'},
  {file:'/dragon.glb',name:'角色模型',ext:'GLB',note:'含骨骼、11 段动作和 14 个面部形变通道'},
] as const

export type ResourceSizes=Partial<Record<typeof resources[number]['file'],number>>
declare global {interface Window { dragonAssets?:Record<string,string> }}
export function asset(url:string){return typeof window==='undefined'?url:window.dragonAssets?.[url]??url}
