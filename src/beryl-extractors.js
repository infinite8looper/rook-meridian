'use strict';

// Bw08_Roid_Miner_1/2 and their fixed 60 m beryllium faces. The medium and
// large holding positions are in open space aft of the machinery.
const berylExtractors=[
 {name:'Beryl Works One',pos:[9947,0,19542],yaw:0,face:[9951,-40,19382],facePitch:0,faceYaw:0},
 {name:'Beryl Works Two',pos:[9915,0,22374],yaw:-145,face:[9999,-40,22485],facePitch:90,faceYaw:90}
];
const berylMoorPoints={
 medium:{mount:[.154328,.578537,115.852715],inner:416.887482,outer:469.377960},
 large:{mount:[.154333,130.884949,115.852715],inner:419.527496,outer:472.296906}
};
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
 const rad=Math.PI/180;
 for(const [i,site] of berylExtractors.entries()){
  const face=add('rock',site.name+' · worked face',site.face.slice(),{
   walkerOutcrop:true,walkerFace:'beryl'+i,walkerGeology:'ore',geologySeed:'Drift-23 beryl face '+i,
   hp:Infinity,ore:0,r:30,scale:30,model:9+i,yaw:site.faceYaw*rad,shelfPitch:site.facePitch*rad,spin:0});
  const rig=add('traffic',site.name,site.pos.slice(),{
   berylRig:i+1,walkerRig:120+i,walkerFaceId:face.id,walkerMineral:'Beryllium',vesselClass:'Excavator',
   faction:'Bretonia Mining and Manufacturing',structure:true,yardBattery:true,model:0,scale:1,r:350,yaw:site.yaw*rad,
   health:10000,maxHealth:10000,shield:0,gunIndex:reliefGunIndex(true),retaliating:!!p.walkerAggression?.[site.name]});
  rig.cutterSeats=walkerCutSeats(rig,face);
 }
}
function berylMoorFrame(port,craft){
 const spec=berylMoorPoints[craft.mooring]||berylMoorPoints.medium,basis=V.basis(port.yaw),axis=basis[2];
 const mouth=mountToWorld(spec.mount,port.pos,basis,1),socket=freightSocket(craft);
 const offset=V.sub(V.mul(basis[0],socket.seat[0]),V.mul(basis[1],socket.seat[1]));
 const at=z=>V.add(mouth,V.mul(axis,z-spec.mount[2]));
 return {planet:false,basis,axis,origin:mouth,mouth,body:port.r,mouthRadius:spec.outer-spec.mount[2],
  inside:V.add(V.add(mouth,V.mul(axis,socket.reach)),offset),entry:at(spec.inner),exit:at(spec.outer),
  bound:5,scale:1,mesh:null,key:'Beryl Works freight moor'};
}
function berylTransferCamera(port){
 const large=ship().mooring==='large',basis=V.basis(port.yaw),site=berylMoorPoints[large?'large':'medium'];
 const berth=mountToWorld(site.mount,port.pos,basis,1),deck=mountToWorld([0,0,60],port.pos,basis,1);
 const eye=mountToWorld([large?174:136,large?163:64,large?220:194],port.pos,basis,1);
 return lookAt(eye,V.mix(deck,berth,large?.6:.52),.91,basis[1]);
}
function berylMoorOccupied(pos,r){
 if(!p.berylExtractionSurvey)return false;
 // The fixed face is real; drifting chips should not materialize in it, a
 // ship on the freight axis, or through the moving cutter machinery.
 return berylExtractors.some(s=>{
  if(dist(pos,s.pos)<164+r||dist(pos,s.face)<30+r)return true;
  const basis=V.basis(s.yaw*Math.PI/180);
  return Object.values(berylMoorPoints).some(q=>segmentGap(
   mountToWorld(q.mount,s.pos,basis,1),mountToWorld([q.mount[0],q.mount[1],q.outer],s.pos,basis,1),pos)<12+r);
 });
}
