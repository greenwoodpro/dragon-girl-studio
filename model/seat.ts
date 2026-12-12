import {type P,cos,sin,tau,lock,bead,joint,mix} from './mesh'
import {floorLine,seatedDrop} from '../lib/rig'

export function seat(){
  const base=floorLine-seatedDrop
  const node=joint('Seat','Root',[0,393,44])
  lock('Cushion',[[0,385,44,.01],[0,386,44,50,71],[0,390,44,60,79],[0,399,44,61,80],[0,407,44,57,73],[0,410,44,.01]],(a,v)=>mix(0x9784c3,0xebe2ff,.64+.14*cos(20*a)-.23*v),node,{u:80,v:26,ripple:(a,t)=>1+.014*sin(20*a)*sin(Math.PI*t)})
  function rim(y:number,w:number,d:number){
    const at=(a:number):P=>[w*sin(a),y,44+d*cos(a)]
    for(let i=0;i<40;i++)bead(at(tau*i/40),2.05,node,0xe1d5f8)
    lock('Filigree',[[0,y-2.2,44,w-2,d-2],[0,y,44,w,d],[0,y+2.2,44,w-2,d-2]],0xc0add7,node,{u:64})
  }
  rim(401,61,80);rim(base-8,61,61)
  lock('Filigree',[[0,404,44,55,70],[0,419,44,48,52],[0,430,44,28],[0,457,44,15],[0,553,44,10],[0,603,44,19],[0,631,44,53],[0,base-6,44,60],[0,base,44,61],[0,base,44,.01]],(a,v)=>mix(0x8c79b0,0xfffaff,.61+.24*cos(16*a)+.12*sin(13*v)),node,{u:64,ripple:(a,t)=>1+.04*cos(16*a)*sin(3.14*t)})
}
