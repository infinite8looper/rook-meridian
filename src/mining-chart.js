'use strict';

function chartMiningFields(){
 const fields=[];
 for(const f of liveMining){
  if(!f.good||!(f.yield?.[1]>0))continue;
  const voids=f.cuts?.filter(([,,,clearMoving])=>clearMoving).map(([x,z,r])=>({pos:[x,0,z],r}));
  // Li04 marks the outer Negra cloud as mineable on the chart. Its nested
  // scrap field has its own, smaller volume for generating physical wreckage.
  const cloud=f.cloud&&p.system==='Texas'&&hazardZones.find(z=>z.kind==='nebula'&&z.name+' debris'===f.field);
  fields.push(cloud?{...f,axes:cloud.axes,r:cloud.r,field:cloud.name,zone:f.zone.replace(/_debris$/,''),voids}:{...f,voids});
 }
 if(surveyedSilentArch())for(const f of silverFields)fields.push({...f,field:f.name,good:f.ore,voids:silverOpenings});
 if(chartedJuniper())fields.push({...juniperField,field:juniperField.name,good:juniperField.ore,
  voids:[...juniperOpenings,{pos:juniperPass.center,half:juniperPass.half,angle:juniperPass.angle}]});
 if(innerSphereActive())fields.push({...innerDebris,field:innerDebris.name,good:innerDebris.ore,
  voids:innerDebrisOpenings});
 for(const zone of hazardZones){
  if(zone.mineableGood)fields.push({...zone,field:zone.name,good:zone.mineableGood});
  if(zone.prisonCloud)fields.push({...zone,field:zone.name,good:'Water',
   voids:[...prisonIcePockets,prisonIcePass,...frostlineFreightCut]});
  if(chartedBrassSpire()&&zone===hazardZones[0])fields.push({...zone,field:zone.name,good:'Copper',voids:spireClearings});
  if(zone.site===finchCloud&&zone.kind==='nebula')fields.push({...zone,field:zone.name,good:'Alien Organisms',voids:finchClearings});
  if(zone.site?.lava&&zone.kind==='asteroid field')fields.push({...zone,field:zone.name,good:'Diamonds',voids:zone.site.clear});
 }
 if(hazardZones.some(z=>z.site===walkerFields[0])){
  for(const [x,z,r,good] of walkerSeams){
   const pos=[x,0,z],site=walkerFields.findLast(f=>dist(f.center,pos)<f.radius);
   fields.push({pos,r,field:site.field,good});
  }
 }
 return fields;
}
// The map keeps the physical survey separate from the pilot's discoveries.
// The system rebuild replaces liveMining, including on an in-flight reload.
let lastMiningSurvey=null,activeMiningMap=[];
function activeMiningMapFields(){
 if(lastMiningSurvey!==liveMining){
  activeMiningMap=chartMiningFields().map(f=>({...f,radius:f.radius??f.r,cos:f.cos??1,sin:f.sin??0,
   key:f.zone||JSON.stringify([f.field,f.good,f.pos])}));
  lastMiningSurvey=liveMining;
 }
 return activeMiningMap;
}
function recordMiningDiscoveries(){
 if(p.charted?.[p.system])return false;
 let changed=false;
 for(const field of activeMiningMapFields()){
  if(p.miningDiscoveries?.[p.system]?.[field.key])continue;
  if(!insideMining(field,flight.pos))continue;
  ((p.miningDiscoveries??={})[p.system]??={})[field.key]=true;changed=true;
 }
 return changed;
}
function knownMiningFields(){
 const fields=activeMiningMapFields();
 return p.charted?.[p.system]?fields:fields.filter(f=>p.miningDiscoveries?.[p.system]?.[f.key]);
}
function drawChartMining(g,coord,metric,addLabel){
 g.save();g.fillStyle='#e7aa4e45';g.strokeStyle='#f9c472';g.lineWidth=1.3;
 for(const f of knownMiningFields()){
  const [x,y]=coord(f),rx=metric*(f.axes?.[0]??f.r),ry=metric*(f.axes?.[2]??f.r);
  const angle=-Math.atan2(f.sin||0,f.cos??1),span=Math.max(rx,ry);
  g.save();g.beginPath();g.ellipse(x,y,rx,ry,angle,0,Math.PI*2);g.clip();
  for(const gap of f.voids||[]){
   const [cx,cy]=coord(gap);
   g.beginPath();g.rect(x-span-1,y-span-1,2*span+2,2*span+2);
   if(gap.r){g.moveTo(cx+gap.r*metric,cy);g.arc(cx,cy,gap.r*metric,0,2*Math.PI)}
   else if(gap.half){
    g.save();g.translate(cx,cy);g.rotate(gap.angle||0);
    g.rect(-gap.half[0]*metric,-gap.half[2]*metric,2*gap.half[0]*metric,2*gap.half[2]*metric);g.restore();
   }
   g.clip('evenodd');
  }
  g.fillRect(x-span-1,y-span-1,2*span+2,2*span+2);g.restore();
  g.beginPath();g.ellipse(x,y,rx,ry,angle,0,Math.PI*2);g.stroke();
  addLabel(f.field+' · '+f.good,x,y,'#ffe1a4');
 }
 // On older regional charts some mines exist solely as actual nearby rocks.
 // The return identifies breakable material; never expose a drifter's hidden loot roll.
 for(const e of world){
  if(e.kind!=='rock'||e.dead||e.hp===Infinity||e.ore===0||!sensorVisible(e))continue;
  if(e.miningDrifter||e.texasDrifter||e.walkerDrifter||e.finchDrifter||e.furnaceFragment)continue;
  const [x,y]=coord(e);g.fillStyle='#ffe1a4';g.fillRect(x-1.5,y-1.5,3,3);
 }
 g.restore();
}
