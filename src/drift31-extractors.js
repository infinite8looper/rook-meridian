'use strict';

const drift31Guild='Independent Miners Guild',drift31Project='Planetform, Inc.';
const drift31Extractors=[
 {slot:1,name:'Cedar Melt One',pos:[-9536,0,24374],yaw:170,face:[-9557,-30,24508],angles:[0,-70,0],product:'Water',faction:drift31Guild,market:'gd_im_water_miner',camera:[-1,.41,1.11]},
 {slot:3,name:'Cedar Oxygen Three',pos:[-9488,30,22423],yaw:-5,face:[-9476,-10,22277],angles:[0,0,0],product:'Oxygen',faction:drift31Guild,market:'gd_im_oxygen_miner',camera:[1,.39,.98]},
 {slot:4,name:'Cedar Melt Four',pos:[-10722,0,23384],yaw:110,face:[-10849,-30,23435],angles:[0,0,0],product:'Water',faction:drift31Guild,market:'gd_im_water_miner',camera:[1,.29,1.21]},
 {slot:5,name:'Reclamation Water Five',pos:[-26878,0,8998],yaw:-140,face:[-26798,-30,9104],angles:[0,0,0],product:'Water',faction:drift31Project,market:'co_ti_water_miner',camera:[-1,.25,1.29]}
];
const drift31Shift={
 speaker:'Cedar ice watch',water:'Keep the intake on the clean side of the face. Those dark flakes choke the filter.',
 oxygen:'We split the melt in the cells and dry the oxygen before it goes into the cylinders. Bring your water invoice to this coupling.',
 tender:'The heads are parked. Use the guide lights to pick out your coupling.',
 lead:'The lower and upper banks belong to the Guild. There is another water works out along the reclamation route.',
 warning:'Clear the pressure lines. We have people at the pump.',hostile:'The coupling is closed. Stand away from the works.'
};
const drift31ReclamationShift={...drift31Shift,speaker:'Reclamation shift',
 water:'I send the first melt to the lab. The reservoir is for clean water only.',
 lead:'The planet is at one end of our freight run. The Guild tank bank is at the other.'};
function placeDrift31Extractors(restore,arrival){
 if(!p.cedarSurvey||p.mission?.source==='story'||p.slot!=='free'&&p.chapter<13)return;
 if(!p.drift31ExtractionSurvey&&restore&&p.loc&&!p.port&&!arrival)return;
 p.drift31ExtractionSurvey=1;
 for(const s of drift31Extractors){
  addFreightExcavator(s,{cedarRig:s.slot,walkerRig:140+s.slot,faction:s.faction,walkerMineral:s.product},
   {walkerFace:'drift31-'+s.slot,walkerGeology:'ice',ice:true,model:10+s.slot,geologySeed:'Drift-31 clear ice '+s.slot},'fixed ice face');
 }
 for(const [i,y] of [-120,120].entries()){
  const part='tank bank',mesh=veilSolidMesh(part);
  add('installation','Cedar Guild '+(i?'upper':'lower')+' tank bank',[-9400,y,23425],{veilPart:part,walkerBuilding:true,
   r:contactTree(mesh).radius,scale:1,pitch:i*Math.PI,faction:drift31Guild});
 }
}
function fittedProcessExcavator(serial){if(ashenwaldMachine.has(serial)||serial===171||serial===152||serial===153||serial===161||serial===162)return true;return serial>=132&&serial<=137||serial>=141&&serial<=145}
function iceExcavatorCameraSeat(port){
 if(port.ashenwaldRig)return port.ashenwaldRig%2?[1,.40,1.10]:[-1,.40,1.10];
 if(port.highfellRig)return highfellCutter.camera;
 if(port.ironRig)return ironmereExtractors.find(s=>s.slot===port.ironRig).camera;
 if(port.greyRig)return greyhavenExtractors.find(s=>s.slot===port.greyRig).camera;
 return port.cedarRig?drift31Extractors.find(s=>s.slot===port.cedarRig).camera:drift29CameraSeats[port.hollowRig];
}
function cedarProcessCamera(port){
 const b=V.basis(port.yaw),side=iceExcavatorCameraSeat(port)[0],slot=port.walkerRig%10,z=59+(slot%3)*3+side*(slot%2)*3;
 const eye=mountToWorld([side*34,40,z+18],port.pos,b,1),detail=mountToWorld([side*24,19,z-1],port.pos,b,1);
 return lookAt(eye,detail,.94,b[1]);
}
