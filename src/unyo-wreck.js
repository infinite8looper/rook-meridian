'use strict';

// HpCargo01..04 in the solar frame. The cargo shell's own HpConnect sits
// 5.002 m above its centre. Original ship noses face -Z, Meridian's face +Z.
const unyoPodSeats=[49.30387,18.62260,-49.59365,-18.91238].map(z=>[-.0071,-3.19625,-z-.03353]);
function unyoPodPosition(bay,age){
 const travel=smoothStep(clamp(age/1.6,0,1));
 return V.add(unyoPodSeats[bay],[0,-20*travel,0]);
}
function buildUnyoTransport(part,{mesh,box,tube,quad,tri}){
 const m=mesh(),steel='#5a666d',edge='#78848a',dark='#303b40';
 function pod(at){
  const q=(x,y,z)=>V.add(at,[x,y,z]);
  box(m,q(0,0,0),[7.46,7.46,5.37],'#314354');
  for(const s of [-1,1]){
   box(m,q(0,0,s*8.84),[10,10,12.32],'#385c80');
   for(const z of [3.04,8.6,14.58])box(m,q(0,0,s*z),[10.05,10.05,.33],'#688297');
   for(const x of [-3.72,3.72]){
    box(m,q(x,5.03,s*8.8),[.28,.10,10.6],'#283c50');
    box(m,q(5.035,x,s*8.8),[.08,.28,10.6],'#283c50');
   }
   for(const side of [-1,1])box(m,q(side*5.04,1.9,s*10.8),[.10,1.65,3.3],'#aeb9b6');
  }
 }
 if(part==='pod'){pod([0,0,0]);return m}
 if(part==='small turret'||part==='twin turret'){
  const twin=part==='twin turret';
  tube(m,[0,0,0],[0,.76,0],1.6,1.44,steel,12);box(m,[0,1.45,.1],[2.82,1.4,2.65],dark);
  for(const x of twin?[-1.1,1.1]:[0]){
   box(m,[x,1.8,1],[.78,.89,2.9],steel);
   tube(m,[x,1.86,1.85],[x,1.86,twin?8.92:6.05],.34,.24,edge,10);
  }
  return m;
 }
 // The four surviving CMP groups are the forward hull, two upper trusses,
 // stern block and ventral tail. The control tower and engines are gone.
 const ribs=(rings,paint)=>{
  let prior;
  for(const [z,width,bottom,top] of rings){
   const ring=[[-.72*width,bottom,z],[-width,bottom+1.3,z],[-width,top-1.1,z],[-.70*width,top,z],
    [.70*width,top,z],[width,top-1.1,z],[width,bottom+1.3,z],[.72*width,bottom,z]];
   if(!prior){for(let j=1;j<ring.length-1;j++)tri(m,ring[0],ring[j],ring[j+1],dark,0,[0,(top+bottom)/2,z+.1])}
   else for(let i=0;i<8;i++)quad(m,prior[i],prior[(i+1)%8],ring[(i+1)%8],ring[i],i<2||i>5?dark:paint,0,[0,(top+bottom)/2,(z+prior[0][2])/2]);
   prior=ring;
  }
  for(let j=1;j<7;j++)tri(m,prior[0],prior[j],prior[j+1],steel,0,[0,0,prior[0][2]-.1]);
 };
 ribs([[51.25,4.25,-5.2,4.4],[60,7.6,-8.9,5.5],[70.12,9,-9.82,6.21],[80,8.4,-8.8,4.8],[89.21,4.3,-4.4,2.2]],'#7a7467');
 ribs([[-83.13,8.8,-9,3.4],[-70,12.26,-12.81,5.3],[-62.7,11.8,-11,7.21],[-51.59,5.6,-5,5.1]],'#706f66');
 // The long keel carries four clamps with empty clearance beneath the rail.
 for(const x of [-5.7,5.7]){
  box(m,[x,4.75,0],[2.95,3.65,107],steel);
  for(let z=-51;z<51;z+=8.5){
   tube(m,[x,6.6,z],[x,3.1,z+8.2],.31,.31,'#9a8d73',7);
   box(m,[x,5.6,z],[3.05,.43,.5],edge);
  }
 }
 for(const z of [-49.6,-18.9,18.6,49.3]){box(m,[0,2.8,z],[14.1,1.9,4.1],dark);box(m,[0,1.96,z],[3.8,.3,3.8],'#917d61')}
 box(m,[0,5.15,-9.41],[13.1,2.13,5.2],steel);
 for(const x of [-1.64,1.64]){
  const face=[[x,-8.5,-69.47],[x,-12.6,-88.1],[x,-19.77,-95.39],[x,-16.92,-72.6]];
  quad(m,...face,steel,0,[0,-14,-80]);
 }
 for(const [a,b] of [[[0,-8.5,-69.47],[0,-12.6,-88.1]],[[0,-12.6,-88.1],[0,-19.77,-95.39]],[[0,-19.77,-95.39],[0,-16.92,-72.6]],[[0,-16.92,-72.6],[0,-8.5,-69.47]]])
  quad(m,[1.64,a[1],a[2]],[1.64,b[1],b[2]],[-1.64,b[1],b[2]],[-1.64,a[1],a[2]],edge,0,[0,-14,-80]);
 if(part==='loaded')for(const at of unyoPodSeats)pod(at);
 return m;
}
const unyoGuns=[
 {pos:[.00867,5.276,-69.551],up:[0,.978,-.208],type:'small turret'},
 {pos:[.00868,6.216,-9.407],up:[0,1,0],type:'small turret'},
 {pos:[.21206,-9.866,70.115],up:[0,-1,0],type:'twin turret'}
];
const unyoTransport={
 mesh:empty=>Landmarks.unyoTransport(empty?'frame':'loaded'),
 pod:()=>Landmarks.unyoTransport('pod'),podRadius:16.74,podPosition:unyoPodPosition,
 drawGuns(e,r,basis){
  for(const gun of unyoGuns){
   const up=V.unit(gun.up),right=V.unit(V.cross(up,[0,0,1])),axes=[right,up,V.cross(right,up)].map(v=>worldWeaponAxis(v,basis));
   r.mesh('Unyo '+gun.type,()=>Landmarks.unyoTransport(gun.type),mountToWorld(gun.pos,e.pos,basis,e.scale),e.scale,axes,22);
  }
 }
};
