// Rook's neutral admission sleeve. Move the sewn rim and its thread
// with the fabric. Ease the cut over the elbow without rotating the hand.
import {transformSurface} from './studio-volume.mjs';
import {clothStats,radial} from './rook-drape.mjs';
const smooth=(a,b,x)=>{
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
 return t*t*(3-2*t);
};

// Radial corrections in mm at 23 mm intervals from y=905. Same section
// convention as the drape. The inner and outer layers share this field.
const elbow=[
 [-2.2,-2.5,-2.8,-2.3,-1.5,-1.1,-1,-1.6,-3.6,-8.1,-10.7,-4.6],
 [-1.7,-4.3,-3.4,-2.5,-1.6,-1,-0.8,-1.1,-2.7,-8,-11,-3.6],
 [-2,-10,-4.9,-2.9,-1.6,-0.8,-0.3,-0.2,-0.3,-1.9,-11,-1.3],
 [0,-10.9,-5.7,-3,-1.4,-0.5,0.2,0.8,1.8,2.4,-11,0.2],
 [4.4,-11,-5.7,-2.8,-1.1,-0.1,0.7,1.7,3.2,2.8,-10,-2],
 [7,-11,-5,-2.2,-0.7,0.3,1.3,2.6,4.9,8.7,-3.9,-6.7],
 [11,-3.6,-2.9,-1.3,0,0.8,1.8,3.3,5.8,9,-0.4,-6.9],
 [11,6.7,0.2,-0.2,0.6,1.2,2.2,3.7,6.5,11,7.2,-4.9],
 [5,-0.6,-0.6,0.5,1.2,1.5,2.4,3.9,6.8,11,11,-2.2],
 [4.5,-3.8,0.6,1.4,1.6,1.7,2.5,3.9,6.6,9.2,8.8,0.9],
 [11,-3,0.9,1.5,1.6,1.8,2.5,3.8,6.5,6.6,2.9,4.6],
 [4.2,-9.7,4.7,1.9,1.5,1.7,2.4,3.6,7.3,5.1,1.4,4.8],
 [-1,-3.7,3.7,0.4,1.1,1.5,2.2,3.2,6.3,3.4,2,3.1],
 [0.7,-0.9,0.9,0.1,0.6,1.3,2,2.8,5.7,2.6,2.2,2.4],
 [2.6,0.9,0.8,0.4,0.6,1.2,1.8,2.5,4.4,2.8,2.3,2.4],
 [2.4,1.3,0.8,0.6,0.7,1.2,1.7,2.2,3.6,2.8,2.4,2.3]
];

export function turnPoint(part,x,y,z,q){
 const rear=smooth(23,-77,z);
 const lift=14+21*rear;
 let flex=1;
 if(part==='arm'){
  // Extend the flesh hidden under the turn. Leave the band and the
  // wrist joint where the measured hand meets them.
  // The cap is a fan of very thin triangles on an oblique plane.
  // Stop shaping before that plane and translate the whole cap rigidly.
  const along=y-.32*(z+35)+.06*(x-217);
  flex=smooth(1087,1040,along);
  const belly=smooth(908,1000,y)*smooth(1087,1010,along);
  x+=3*belly;
  z+=belly;
  y+=28.7*smooth(995,1087,along);
 }else if(part==='roll'){
  y+=lift*(.14+.86*smooth(1175,1052,y));
 }else if(part==='sleeve'){
  y+=lift*.76*smooth(1200,1070,y);
 }else throw Error('Unknown elbow surface');
 q[0]=x;q[1]=y;q[2]=z;
 if(y<=907||y>=1240)return;
 const low=smooth(1120,903,y);
 const u=x-220-16*low,v=z+38-68*low,r=Math.hypot(u,v);
 const delta=radial(elbow,(y-905)/23,6*Math.atan2(v,u)/Math.PI);
 const factor=flex*delta*smooth(907,966,y)*smooth(1240,1170,y)*smooth(0,42,r)/Math.max(47,r);
 q[0]+=factor*u;
 q[2]+=factor*v;
}

export function fitTurn(draws){
 const parts={sleeve:'sleeve rook1 booth',roll:'forearm rook1 rolled',arm:'forearm rook1 rolled wrist'};
 const stats={},draft=new Map();
 for(const [part,name] of Object.entries(parts)){
  const found=draws.filter(d=>d.key==='fitting arrival '+name);
  if(found.length!==1)throw Error('Expected one '+name);
  const d=found[0],copy={...d,obj:{...d.obj}};
  transformSurface([copy],(x,y,z,q)=>turnPoint(part,x,y,z,q));
  stats[part]=clothStats(d,copy,part==='arm'?31:36);
  draft.set(d,copy.obj.m);
 }
 for(const [d,m] of draft)d.obj.m=m;
 return stats;
}
