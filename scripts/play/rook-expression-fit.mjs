// Rest shape only. Symmetric departures from the fitted hm08 mesh in
// millimetres. Use front landmarks for height, never for hidden depth.
import {project} from './reference-tailor.mjs';
const bell=t=>Math.exp(-t*t);
function ramp(a,b,x){
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
 return t*t*(3-2*t);
}
export function faceRelief(body,{views,detections}){
 const v=views['face-1'],points=detections['face-1'].face;
 if(body.vertices.length!==13380||body.eyes.length!==2||points.length!==478||
    v.sin||v.rollSin)throw Error('Expected neutral hm08 and frontal face landmarks');
 const axis=body.vertices[294][0],eye=body.eyes[0],offset=eye[0]-axis;
 const vertical=(p,target)=>(project(v,p)[1]-points[target][1])*(1-p[2]/8000)/v.scale;
 const lip=vertical(body.vertices[468],13);
 const nose=vertical(body.vertices[294],1);
 if(![lip,nose].every(d=>Math.abs(d)<6))throw Error('Check nose and lip registration');
 const vertices=body.vertices.map(p=>{
  const [x,y,z]=p,a=Math.abs(x-axis);
  if(y<1480||y>1650||a>105||z< -40)return p;
  const mask=ramp(1480,1512,y)*ramp(1650,1633,y);
  const front=ramp(59,99,z)*mask;
  const muzzle=bell(a/35)*bell((y-1539)/17);
  const bridge=bell(a/19)*bell((y-1569)/16);
  const d=a-offset,h=y-eye[1];
  const socket=bell(d/19);
  // Hood over the upper lid, recess below the brow, then the
  // lower orbital rim. Leave the eyeballs and their centres fixed.
  const brow=socket*(2.8*bell((h-11)/5.4)-.73*bell((h-5)/2.1));
  const cheek=bell((d-9)/15)*(1.62*bell((h+18)/10)-1.43*bell((h+39)/16));
  const lid=bell((d-4)/14)*bell((h-2)/3.2);
  // Both profile paintings show the lobe ~7 px below the donor.
  const ear=ramp(68,82,a)*ramp(103,95,a)*ramp(-40,-9,z)*ramp(48,28,z)*ramp(1550,1569,y)*ramp(1628,1602,y);
  const dy=front*(.10*lip*muzzle+1.75*bridge*bell((y-1562)/4.7)+.58*lid)-4.5*ear;
  const dz=front*(brow+cheek+.4*muzzle-.42*bridge)+3*ear;
  return [x,+(y+dy).toFixed(3),+(z+dz).toFixed(3)];
 });
 return {...body,vertices};
}
