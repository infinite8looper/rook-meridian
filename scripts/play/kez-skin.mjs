import {eyes} from './tailor-layers.mjs';
import {refineSkin} from './cast-subdivide.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';

const smooth=(x,a,b)=>{
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
 return t*t*(3-2*t);
};
const bell=(x,a,r)=>Math.exp(-(((x-a)/r)**2));

// Profile corrections from the registered forehead, nose and underside
// of the chin. The upper lip is largely hidden by the moustache.
const depth=[
 [1494,1],[1503,2.0],[1516,1.4],[1525,-.7],[1538,.2],[1555,-.6],
 [1564,-4.3],[1570,-1.1],[1576,3.8],[1592,4.8],[1605,4.7],
 [1617,3.5],[1635,3.6],[1657,4.9],[1679,1.6],[1700,0]
];

function shape([x,y,z]){
 if(y<1420)return [x,y,z];
 const side=Math.sign(x+.93),a=Math.abs(x+.93);
 // The two lobes reach rows 264 and 267 and lie forward of the helix.
 // Narrow the broad lateral flare and open the concha in profile.
 const ear=smooth(a,55,74)*smooth(y,1532,1569)*smooth(y,1642,1614)*
  smooth(z,-52,-7)*smooth(z,57,21);
 const socket=bell(a,31,17)*bell(y,1608.6,10.5)*smooth(z,70,90);
 const chin=bell(y,1508,20)*smooth(z,44,100);
 const jaw=bell(y,1534,31)*smooth(z,-8,48);
 const front=smooth(z,55,102);
 const nose=bell(y,1571,12)*bell(a,0,14)*smooth(z,114,134);
 const brow=bell(y,1620,6)*bell(a,25,22)*front;
 const throat=bell(y,1484,39)*smooth(z,12,59)*smooth(z,101,64);
 const mouth=bell(y,1538,6)*smooth(z,96,116);
 const ridge=patternRow(depth,y)[0]*front*bell(a,0,y>1617?44:21);
 const dx=-.93*(1-smooth(y,1420,1490))+side*(
  -5.9*ear+4.9*jaw*bell(a,46,21)+7.4*chin*bell(a,19,14)*smooth(a,0,16)
  +2.6*bell(y,1581,19)*bell(a,44,15)*front);
 const dy=ear*(-7.7+.22*(y-1591))-nose*2.0+socket*(.5-.065*(y-1608.6))
  -1.35*chin+mouth*(1.3-.28*(y-1538));
 const dz=ear*(-4.7+.35*(z-7)-.22*(y-1591))+ridge+2.2*brow+10*throat
  +4.4*jaw*bell(a,40,15)+2*chin*bell(a,20,16);
 return [x+dx,y+dy,z+dz];
}
export const roundPart=m=>({...m,layer:m.layer||'base',vertices:m.vertices.map(p=>p.map(x=>{
 if(!Number.isFinite(x))throw Error('Non-finite Kez vertex in '+m.name);
 return +x.toFixed(3);
}))});
export function kezSkin({body,joints}){
 const poles=[468,473].map(id=>joints['face-'+id].xyz);
 const base={...body,name:'Kez',vertices:body.vertices.map(shape),eyes:poles};
 const b=refineSkin(base,([,y])=>y>1425?.7:null);
 return [b,...eyes(poles)].map(roundPart);
}
export function kezPortrait(data){
 const [{areas,digits,...skin},...globes]=kezSkin(data);
 return [roundPart(trimPanel(skin,(_,y)=>y-1464)),...globes];
}
