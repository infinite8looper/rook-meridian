'use strict';

// Bw08_Roid_Miner_1/2 and their fixed 60 m beryllium faces. The medium and
// large holding positions are in open space aft of the machinery.
const berylExtractors=[
 {name:'Beryl Works One',pos:[9947,0,19542],yaw:0,face:[9951,-40,19382],angles:[0,0,0]},
 {name:'Beryl Works Two',pos:[9915,0,22374],yaw:-145,face:[9999,-40,22485],angles:[90,90,0]}
];
const berylShift={
 speaker:'Beryl shift control',
 beryllium:'Both cutters are in the seam. Keep clear of the forward arms. The freight moors are aft.',
 tender:'Transfer watch standing by. Call us on the way in.',
 lead:'We put fifteen cases aboard the Milk Run. It passed the last work lamp heading east. The receipt never came back.',
 warning:'Watch your fire. I have people out on the suction lines.',
 hostile:'The transfer watch has closed your approach. Stay away from our rigs.'
};
function placeBerylExtractors(restore,arrival){
 if(p.system!=='Tau-23'||!chartedOuterWrecks()||p.mission?.source==='story')return;
 if(!p.berylExtractionSurvey&&restore&&p.loc&&!p.port&&!arrival)return;
 p.berylExtractionSurvey=1;
 for(const [i,site] of berylExtractors.entries()){
  addFreightExcavator(site,{berylRig:i+1,walkerRig:120+i,faction:'Bretonia Mining and Manufacturing',walkerMineral:'Beryllium'},
   {walkerFace:'beryl'+i,walkerGeology:'ore',model:9+i,geologySeed:'Drift-23 beryl face '+i},'worked face');
 }
}
function berylTransferCamera(port){
 const large=ship().mooring==='large',basis=V.basis(port.yaw),site=excavatorMoorPoints[large?'large':'medium'];
 const berth=mountToWorld(site.mount,port.pos,basis,1),deck=mountToWorld([0,0,60],port.pos,basis,1);
 const eye=mountToWorld([large?174:136,large?163:64,large?220:194],port.pos,basis,1);
 return lookAt(eye,V.mix(deck,berth,large?.6:.52),.91,basis[1]);
}
