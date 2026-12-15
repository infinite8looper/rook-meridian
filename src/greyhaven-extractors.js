'use strict';

const greyhavenMineOwner='Bretonia Mining and Manufacturing';
const greyhavenExtractors=[
 {slot:2,name:'Greywether Transfer Two',pos:[70111,9,-16236],yaw:0,camera:[1,.44,1.08]},
 {slot:3,name:'Greywether Cut Three',pos:[70003,260,-20320],yaw:90,face:[69853,220,-20327],angles:[0,0,0],camera:[-1,.32,1.14]}
];
const greyhavenWorks=[
 ['North storage battery','tank bank',[70565,-100,-16215],0],
 ['South storage battery','tank bank',[70567,-100,-16674],0],
 ['Greywether service works','works',[70098,0,-16448],90],
 ['Greywether transfer rack','tank rack',[70565,-130,-16446],0]
];
const greyhavenMineShift={
 speaker:'Greywether weigh office',niobium:'Two cutters on the face. The black stone goes through the screens. The assay slip travels with the concentrate.',
 tender:'Watch the red lights above the engines. Both couplings are open. Your consignment is ready on this hull.',
 lead:'The parked ship is next to the service works. The cutting ship sits four kilometres south of us and higher above the field.',
 warning:'Hold your fire. That is an occupied hull.',hostile:'Our freight couplings are closed to you.'
};
function placeGreyhavenExtractors(restore,arrival){
 if(!p.greyhavenSurvey||!independentExtractionPilot())return;
 if(!p.greyhavenExtractionSurvey&&restore&&p.loc&&!p.port&&!arrival)return;
 p.greyhavenExtractionSurvey=1;
 for(const site of greyhavenExtractors){
  addFreightExcavator(site,{greyRig:site.slot,walkerRig:150+site.slot,faction:greyhavenMineOwner,walkerMineral:'Niobium'},
   {walkerFace:'greyhaven-'+site.slot,walkerGeology:'ore',model:12,geologySeed:'Greywether niobium face'},'niobium face');
 }
 for(const [name,part,pos,yaw] of greyhavenWorks){
  const mesh=veilSolidMesh(part);
  add('installation',name,pos.slice(),{veilPart:part,walkerBuilding:true,r:contactTree(mesh).radius,
   scale:1,yaw:yaw*Math.PI/180,faction:greyhavenMineOwner});
 }
}
function equippedExcavator(e){return !!(e?.ashenwaldRig||e?.highfellRig||e?.hollowRig||e?.cedarRig||e?.greyRig||e?.ironRig)}
function freightPatrolMoor(e){return !!(e?.berylRig||e?.hollowRig||e?.ashenwaldRig||e?.highfellRig||e?.cedarRig||e?.greyRig||e?.ironRig)}
// HpDockLight01/02 occur on the idle utility outfit only. Their stalks sit
// above the engine frames, with the red lens at the measured hardpoint.
const greyhavenDockLamps=[[85.139,33.689,77.523],[-85.225,33.048,77.223]];
function greyhavenSkid(pipeRun,plate,side,x,z,parked){
 const iron='#485254',edge='#a1a6a0',brass=parked?'#b58b56':'#91775a';
 // The removable dry hoppers and grading screens are original deck hardware.
 if(parked){
  for(const dx of [-4,4]){
   plate([x+dx,6,z],[6,6,15],iron);
   const cx=x+dx;
   for(const dz of [-5,0,5]){
    const cz=z+dz;
    plate([cx,9.2,cz],[6.2,.5,3.9],brass);
    // The hinge pins and handles clear the central aisle between the bins.
    pipeRun([cx+Math.sign(dx)*2.75,9.57,cz-1.2],[cx+Math.sign(dx)*2.75,9.57,cz+1.2],.24,.24,edge,10);
    for(const end of [-.75,.75])pipeRun([cx,9.4,cz+end],[cx,10,cz+end],.17,.17,iron,8);
    pipeRun([cx,10,cz-.75],[cx,10,cz+.75],.18,.18,iron,10);
   }
   pipeRun([cx,7,z+7.45],[cx,7,z+11],1.6,1.2,edge,16);
   pipeRun([cx,7,z+10.7],[cx,7,z+11.1],1.6,1.6,iron,20);
   for(let i=0;i<6;i++){
    const a=i*Math.PI/3,bx=cx+1.34*Math.cos(a),by=7+1.34*Math.sin(a);
    pipeRun([bx,by,z+11.05],[bx,by,z+11.21],.19,.19,edge,6);
   }
  }
 }else{
  for(const dz of [-5,5]){
   plate([x,6,z+dz],[10,3,7],iron);
   for(let k=-4;k<=4;k+=2)plate([x+k,7.7,z+dz],[.54,.55,6.5],edge);
   for(const k of [-1,1])plate([x+k*5.15,8,z+dz],[.68,3,8],brass);
  }
  pipeRun([x,5,z+9],[x+side*8,7,z+11],2.4,1.45,iron,16);
 }
}
