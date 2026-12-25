import {project} from './reference-tailor.mjs';

// Hand-marked centres in the original sheets, in full image pixels.
// These features were used to fit the harness. Their errors measure
// registration on training views, not likeness on an unseen painting.
const marks={
 'body-1':[
  ['Right shoulder frame',123,181],['Left shoulder frame',230,181],
  ['Right chest frame',122,234],['Left chest frame',236,234],
  ['Right lower frame',122,281],['Left lower frame',236,280],
  ['Front belt buckle frame',171,332],['Case hasp frame',239,355]],
 'body-4':[
  ['Left rear frame',982,190],['Right rear frame',1060,191],
  ['Back reinforcement',1019,248],['Right back frame',994,287],
  ['Left back frame',1044,287],['Rear belt slider frame',1019,330]],
 'body-2':[
  ['Right shoulder frame',447,182],['Right chest frame',462,234],
  ['Right lower frame',457,280],['Front belt buckle frame',506,332],['Case hasp frame',563,355]],
 'body-6':[
  ['Left shoulder frame',1640,182],['Left chest frame',1635,234],
  ['Left lower frame',1638,281],['Front belt buckle frame',1571,332],['Case hasp frame',1638,355]],
 'rear-1':[
  ['Left rear frame',198,313],['Right rear frame',295,297],
  ['Back reinforcement',244,394],['Right back frame',224,454],
  ['Left back frame',282,451],['Rear belt slider frame',264,534]],
 'rear-2':[
  ['Left rear frame',798,297],['Right rear frame',899,313],
  ['Back reinforcement',850,394],['Right back frame',804,451],
  ['Left back frame',874,454],['Rear belt slider frame',832,534]]
};
const round=x=>+x.toFixed(3);
export function senetFasteners(gear){
 const centres={};
 for(const m of gear){
  if(!m.name.endsWith(' frame')&&m.name!=='Back reinforcement')continue;
  centres[m.name]=[0,1,2].map(i=>{
   const q=m.vertices.map(p=>p[i]);
   return .5*(Math.min(...q)+Math.max(...q));
  });
 }
 return v=>{
  const rows=marks[v.name].map(([part,x,y])=>{
   const [u,w]=project(v,centres[part]);
   const dx=u+v.cell[0]-x,dy=w+v.cell[1]-y;
   return {part,mark:[x,y],dx:round(dx),dy:round(dy),error:round(Math.hypot(dx,dy))};
  });
  return {meanPx:round(rows.reduce((n,p)=>n+p.error,0)/rows.length),rows};
 };
}

export function measureHarness(parts,views){
 const measure=senetFasteners(parts);
 return Object.fromEntries(Object.keys(marks).map(id=>[id,measure(views[id])]));
}

// Trial oblique cameras fitted jointly to the standing contours, hands,
// skeletal marks and harness. Preserve every original camera for comparison.
export function gearViews(views){
 const trial=structuredClone(views);
 for(const [id,yaw,center] of [['body-2',36,127],['body-6',-22,164],['rear-1',152,277],['rear-2',-152,258]]){
  const v=trial[id],a=yaw*Math.PI/180;
  Object.assign(v,{center,sin:Math.sin(a),cos:Math.cos(a),camera:[yaw,center,...v.camera.slice(2)]});
 }
 return trial;
}
