// Olin Marr, neutral study. Coordinates are millimetres in the common
// fitting frame. +X is Marr's right and +Z points through his nose.
import {eyes} from './tailor-layers.mjs';
import {marrHair} from './marr-anatomy-hair.mjs';

const {abs,exp,sin,cos,PI}=Math;
const mix=(a,b,t)=>a+t*(b-a);
const bell=x=>exp(-x*x);
function ease(a,b,x){
 const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
 return t*t*(3-2*t);
}
function sample(rows,h){
 let i=1;
 while(i<rows.length-1&&h>rows[i][0])i++;
 const a=rows[i-1],b=rows[i],t=Math.min(1,Math.max(0,(h-a[0])/(b[0]-a[0])));
 return a.slice(1).map((p,j)=>mix(p,b[j+1],t));
}

// Cross sections measured against the 724px front and back and each
// profile. Centre of wrist at front x=117/329 and the thumb pad at
// x=141/309. The side view includes the far hand in a few rows. Keep
// the asymmetric depth found by triangulation instead of matching it twice.
// y, donor arm axis, x correction, radial scale, z correction
const arm=[
 [710,243,-12,1.03,-6],[759,260,-11,1.07,-6],[805,267,-10,1.10,-6],
 [842,266,-9,1.11,-6],[875,267,-7,1.23,-5],[926,263,-5,1.09,-7],
 [975,258,-6,1.04,-10],[1030,250,-5,1,-15],[1090,244,-4,.99,-18],
 [1130,240,-7,1,-18],[1220,218,0,1.01,-15],[1300,198,4,.98,-13],
 [1360,190,1,.96,-12],[1410,180,-4,.98,-13],[1460,162,-7,1,-10]
];
// Torso depth corrections. Inferred inside the vest and apron by
// allowing ease on both edges rather than fitting skin to cloth.
const trunk=[
 [660,0,0],[785,-17,-4],[880,-24,-7],[975,-26,-7],[1060,-28,-8],
 [1120,-33,-8],[1210,-27,-10],[1290,-28,-14],[1360,-26,-9],
 [1430,-18,-1],[1490,-8,5],[1520,0,0]
];
function figure([x,y,z]){
 const s=Math.sign(x),u=abs(x);
 const limb=ease(178,204,u)+(1-ease(178,204,u))*ease(127,177,u)*ease(970,1340,y);
 const [cx,dx,rx,dz]=sample(arm,y);
 const hand=ease(885,824,y);
 // Broaden the thenar pad and draw the thumb away from the index.
 const thumb=ease(850,774,y)*ease(262,237,u)*ease(24,50,z)*ease(732,756,y);
 const X=u+dx+(u-cx)*(rx-1)-8*thumb;
 const Z=z+dz+(z-21)*.095*hand;
 const [back,front]=sample(trunk,y);
 const torso=z+mix(back,front,ease(-75,87,z));
 // Lower the shoulder line under the work shirt, preserving a smooth
 // transition through the trapezius into the back of the neck.
 const drop=ease(1270,1452,y)*ease(1514,1475,y)*ease(25,126,u);
 const chest=ease(1060,1260,y)*ease(1475,1360,y)*ease(55,147,u);
 const leg=ease(740,425,y);
 const legX=u-4*leg*ease(0,70,u)+3*ease(160,55,y)*ease(-5,100,z);
 const legZ=z+11*leg*ease(155,365,y)+11*ease(120,60,y)*ease(-6,123,z);
 const f=ease(650,699,y)*limb;
 return [s*mix(legX-4*chest,X,f),y-32*drop-5*f*hand,mix(torso+(legZ-z),Z,f)];
}

// Portrait landmarks are on a different scale to the standing turn.
// Front 1.605 px/mm. The pupil row is 191px, lip split 295px, chin
// 359px. The right profile places the nose tip at pixel 427 and the
// concha at 237. Shape both halves around the donor's sagittal plane.
function portrait([x,y,z],axis){
 if(y<=1500)return [x,y,z];
 const s=Math.sign(x-axis),u=abs(x-axis),neck=ease(1500,1541,y);
 const orbit=ease(34,16,Math.hypot(u-28.2,y-1608,z-94));
 const temple=ease(21,64,u);
 const face=ease(42,96,z);
 const brow=bell((y-1619)/9)*bell((u-23)/20);
 // Narrow cheek planes, retain a square angle at the jaw. Soften the
 // lateral orbital ridge and shape the nasolabial crease beside the lip.
 const fold=bell((u-19+.63*(y-1566))/3.5)*bell((y-1554)/17);
 const jaw=bell((y-1539)/28)*bell((z-48)/45);
 const maxilla=bell((y-1583)/17)*bell((u-38)/15);
 const ear=ease(61,74,u)*ease(54,31,z)*ease(-49,-2,z)*ease(1554,1570,y)*ease(1628,1614,y);
 const flare=ear*ease(72,88,u);
 const dx=-temple*(7.7+2.7*bell((y-1580)/65)-3.4*jaw-2.15*bell((y-1620)/56)*ease(89,69,u))*neck
  +face*(1.8*bell((u-19)/11)*bell((y-1549)/13)-.32*fold+1.7*bell((u-12)/6)*bell((y-1573)/6));
 // At the lateral canthus the upper and lower lids approach one
 // another. Lift the lid aperture over the iris without moving its
 // centre or the ball. At the mouth bring the lower lip into contact.
 const lid=ease(91,102,z)*bell((y-1607)/12)*bell((u-28)/17);
 const U=u-28.2,V=y-1608.065,W=z-93.527;
 const yaw=.021*U*lid,tilt=lid*(.052-.015*ease(4,12,abs(U))*(V+1));
 const depth=U*sin(yaw)+W*cos(yaw);
 const dxEye=U*cos(yaw)-W*sin(yaw)-U;
 const dyEye=V*cos(tilt)+depth*sin(tilt)-V;
 const dzEye=depth*cos(tilt)-V*sin(tilt)-W;
 const lip=face*ease(27,12,u)*bell((y-1548.6)/5);
 const dy=face*(6*ease(1541,1608,y)*ease(1680,1635,y)+.84*bell((y-1549)/10)+4.6*bell((y-1576)/12)*bell(u/15)-2*bell((y-1516)/12));
 const dz=face*(1.35*brow+2.9*maxilla-1.35*fold-4.1*bell((y-1658)/37)
  +-2.15*bell((y-1583)/22)*bell(u/14)-1.6*bell((y-1530)/15)+3.3*bell((y-1545)/5)*ease(23,5,u));
 // Seat the helix back against the head, keeping the lower lobe free.
 // Enlarge the outer rim from 47 to about 54 mm between tips.
 return [x+s*mix(dx,0,orbit)-s*1.1*flare+s*dxEye,
  y+mix(dy,6,orbit)+dyEye-.78*lip*(y-1548.6)+ear*(.15*(y-1592)-1),
  z+mix(dz,-4,orbit)-7.5*ear-9*flare+dzEye];
}

// The source pinna has a sharp ridge on the top helix. Relax locally
// on its own adjacency, preserving the attachment and concha.
function roundRim(vertices,triangles){
 const edges=new Map();
 for(const t of triangles)for(const i of t){
  const [x,y,z]=vertices[i];
  if(abs(x)<64||y<1560||y>1623||z>32||z< -24)continue;
  if(!edges.has(i))edges.set(i,new Set());
  for(const k of t)if(k!==i)edges.get(i).add(k);
 }
 for(let pass=0;pass<3;pass++){
  const prior=vertices.slice();
  for(const [i,ring] of edges){
   const [,y]=prior[i],weight=.19+.42*ease(1600,1615,y)+.14*ease(1581,1566,y);
   vertices[i]=prior[i].map((v,k)=>mix(v,[...ring].reduce((a,j)=>a+prior[j][k],0)/ring.size,weight));
  }
 }
}

export function marrAnatomy(data){
 const source=data.body;
 const shape=p=>portrait(figure(p),source.vertices[294][0]);
 const vertices=source.vertices.map(shape);
 roundRim(vertices,source.triangles);
 const digits=Object.fromEntries(Object.entries(source.digits).map(([k,ps])=>[k,ps.map(figure)]));
 const skin={...source,name:'Marr • continuous skin',kind:'skin',layer:'base',vertices,digits,eyes:source.eyes.map(shape)};
 // Keep measured positions intact. The viewer and OBJ companion file
 // distinguish observations from the fitted rest positions.
 for(const j of Object.values(data.joints))j.rest=shape(j.xyz);
 return [skin,...eyes(skin.eyes).map(m=>({...m,layer:'base'})),...marrHair(skin)];
}
