import { type Bind,type P,abs,cos,sin,PI,tau,mix,smooth,lerp,groups,joint,put } from './mesh'

const skin=0xffe3d7
const ringSize=36
export const wristSegments=ringSize

export function buildHand(s:number,wrist:number){
  const hand='Hand'+s,tri=groups.get('Skin')!.tri
  const point=(x:number,d:number,z:number):P=>[s*(123+.8944*x+.4472*d),350-.4472*x+.8944*d,22+z+.105*d]
  const face=(a:number,b:number,c:number)=>{if(s===1)tri.push(a,b,c);else tri.push(a,c,b)}
  function bridge(a:number[],b:number[],opening=false){
    for(let i=0;i<a.length;i++){
      if(opening&&(i>=33||i===0))continue
      const j=(i+1)%a.length
      face(a[i],b[i],a[j]);face(b[i],b[j],a[j])
    }
  }
  const rows=[Array.from({length:ringSize},(_,i)=>wrist+(s*(i-8)+ringSize)%ringSize)]
  const depth=(u:number)=>27.2-4.7*u*u-1.65*u
  for(const [d,width,h] of [[4,9.65,6.7],[10,11.35,6.5],[16,12.24,5.95],[21,12.5,5],[27,12.25,3.48]]){
    const end=d===27
    const row=Array.from({length:ringSize},(_,i)=>{
      if(d===10&&(i>=34||i===0))return rows[1][i]
      const a=(i-8)*tau/ringSize,side=i===17||i===35
      const u=side?(i===17?1:-1):((i<=16?i:34-i)-8)/8
      const x=lerp(sin(a),u*(side?1:.974),smooth(0,19,d))*width
      const knuckle=.5-.5*cos(i*PI/2)
      const z=lerp(cos(a),side?0:Math.sign(cos(a))*(1-.28*u*u),smooth(0,19,d))*h
      const l=end?depth(u)+knuckle-.65:d+(depth(u)-27)*smooth(13,26,d)
      const palm=sin(PI*d/28), pad=Math.exp(-(((u+.56)/.47)**2))*palm
      const relief=cos(a)>0?.42*knuckle*smooth(4,22,d):.44*palm-1.26*pad
      const color=mix(0xf0a6ac,0xffebe1,.88+.09*cos(a)-.16*Number(end)*knuckle-.17*pad)
      return put('Skin',[point(x,l,z-.75*u*u+relief),color,hand])
    })
    bridge(rows[rows.length-1],row,d===10||d===16)
    rows.push(row)
  }
  const rim=rows[5],web=[rim[35]]
  // Both neighbouring fingers use the same edge through the web, even when fully curled.
  for(const i of [4,8,12]){
    const u=(i-8)/8
    web.push(put('Skin',[point(12*u,depth(u)+1,-.5),0xf6bcb3,hand]))
  }
  web.push(rim[17])
  const thumb=[33,34,35,0,1].map(i=>rows[1][i]).concat(rows[2][1],[1,0,35,34,33].map(i=>rows[3][i]),rows[2][33])
  const digits=[
    [-10,10,-10.6,28,3.92],[-8.87,depth(-.75),-3.8,27.8,3.02],[-2.98,depth(-.25),-.65,31,3.08],
    [2.98,depth(.25),1.28,28.8,2.9],[8.87,depth(.75),3.96,22.8,2.48],
  ]
  digits.forEach(([x,d,dx,dl,r],j)=>{
    const i=(j-1)*4
    let prev=j===0?thumb:[...rim.slice(i,i+5),web[j],...rim.slice(30-i,35-i),web[j-1]]
    const angle=Math.atan2(dx,dl)
    const at=(v:number,u=0,z=0)=>{
      const pad=j===0?-2.6*sin(PI*v):0
      return point(x+dx*v+pad+u*cos(angle),d+dl*v-u*sin(angle),z-.25-4.25*v*v-(j===0?1.8*v:0))
    }
    const key=s+'_'+j
    const a=joint('Phalanx'+key,hand,at(.04)),b=joint('Digit'+key,a,at(.468)),tip=joint('Tip'+key,b,at(.751))
    const weights=(v:number):Bind=>v<.29?[hand,a,smooth(0,.24,v)]:v<.61?[a,b,smooth(.34,.59,v)]:[b,tip,smooth(.64,.85,v)]
    for(const [v,w] of [[.085,1.02],[.17,.97],[.29,.89],[.41,.84],[.47,.89],[.55,.84],[.65,.75],[.73,.77],[.78,.79],[.87,.748],[.935,.685],[.97,.52],[.992,.29]]){
      const ring=Array.from({length:12},(_,k)=>{
        const theta=k*PI/6-(j===0?5:2)*PI/6
        const nail=v>.765&&v<.978&&cos(theta)>.48&&abs(v-.881)+.035*abs(sin(theta))<.139
        const crease=(v===.47||v===.73)&&cos(theta)<0
        const pigment=mix(skin,0xe8999d,.07+v*.38+.07*sin(PI*v*5)-.084*cos(theta)+(crease?.13:0))
        const color=nail?mix(0xf0b1bb,0xfff4f6,.21+.44*Number(v>.921)+.25*cos(theta)):pigment
        const depth=r*w*(.97+.058*sin(PI*v*4)-(crease?.11:0))
        return put('Skin',[at(v,r*w*(1-.066*v)*sin(theta),depth*cos(theta)+(nail?.15:0)),color,weights(v)])
      })
      bridge(prev,ring);prev=ring
    }
    const end=put('Skin',[at(1),0xf6b8b3,tip])
    for(let i=0;i<prev.length;i++)face(prev[i],end,prev[(i+1)%prev.length])
  })
}
