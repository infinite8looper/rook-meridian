'use strict';

const margravineFix=[58535,0,-59781],margravineScreen=[59001,-28,-59087];
const margravineEscortSlots=[[0,0,0],[-45,0,14],[45,0,14],[-90,0,26],[90,0,26]];
function buildMargravineScreen(){
 const flag=surveyFormation(margravineFix,[.454300,-.005100,.890800,-.005600],(x,y,z)=>[x,y,z]);
 expeditionActor('flag','IDS Margravine',36,margravineFix.slice(),1050,true,{capital:true,escapeBattery:true,blockadeFoe:true,scale:25,r:60,gunIndex:reliefGunIndex(),yaw:flag.yaw,pitch:flag.pitch});
 const wing=surveyFormation(margravineScreen,[-.248600,.016100,.965900,.070800],(x,y,z)=>[x,y,z]);
 for(const [i,slot] of margravineEscortSlots.entries()){
  expeditionActor('fighter'+i,'Directorate battleship escort '+(i+1),15,wing.position(slot),145,true,{margravineGuard:true,yaw:wing.yaw,pitch:wing.pitch});
 }
}
function saveMargravineApproach(s){
 if(s.margravineCheckpoint||dist(flight.pos,margravineFix)>12000)return;
 save();const copy=JSON.parse(JSON.stringify(p)),state=copy.mission.expeditionState;
 const heading=surveyFormation([0,0,0],[.965200,-.015300,.261000,.006900],(x,y,z)=>[x,y,z]);
 copy.loc={pos:[67434,74,-45322],yaw:heading.yaw,pitch:heading.pitch,roll:0,controlBank:0};
 // The original retry starts behind the trigger, with the other four pilots already in position.
 state.phase='guide';state.age=0;state.margravineRetry=true;
 const lead=surveyFormation([64306,-128,-49447],[.998859,.046037,.003736,-.012130],(x,y,z)=>[x,y,z]);
 for(const [role,pos] of [['kade',[64523,-140,-49422]],['senet',[64316,-136,-49240]],['defector0',lead.position([0,0,0])],['defector1',lead.position([-45,0,14])]]){
  if(state.ships[role])Object.assign(state.ships[role],{pos,vel:[0,0,0],cloak:0});
 }
 s.margravineCheckpoint=copy;save();
}
