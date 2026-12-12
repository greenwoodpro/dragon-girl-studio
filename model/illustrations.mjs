import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
await mkdir('public/icons',{recursive:true})
for (const sheet of ['actions','faces']) {
  const face=sheet==='faces'
  for(let i=0;i<(face?16:11);i++){
    const col=i%4,row=Math.floor(i/4),width=face?212:230,height=face?204:301
    const left=face?34+248*col:[28,272,520,765][col],top=face?36+247*row:[32,361,693][row]
    const data=await sharp(`public/${sheet}.png`).extract({width,height,left,top}).ensureAlpha().raw().toBuffer()
    const stack=[]
    for(let x=0;x<width;x++)stack.push(x,(height-1)*width+x)
    for(let y=0;y<height;y++)stack.push(y*width,y*width+width-1)
    while(stack.length){
      const k=stack.pop(),j=k*4
      if(k<0||k>=width*height||data[j+3]!==255||Math.min(data[j],data[j+1],data[j+2])<202) continue
      data[j+3]=Math.max(0,Math.min(254,(249-data[j+1])*4))
      stack.push(k-1,k+1,k-width,k+width)
    }
    await sharp(data,{raw:{width,height,channels:4}}).trim({threshold:20}).resize({height:face?116:172}).webp({quality:93}).toFile(`public/icons/${sheet}-${i}.webp`)
  }
}
await sharp('public/sky.png').modulate({hue:17,saturation:1.14,brightness:1.055}).webp({quality:93}).toFile('public/sky.webp')
