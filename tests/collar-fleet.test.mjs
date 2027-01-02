import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function launchDig(){
 const {run}=game({spoken:[]});
 run(`mountViewer=renderWorld=overlayFlight=()=>{};Math.random=seeded("ice cloud");
 p=newPilot('classic');
 Object.assign(p,{system:'Omega-3',chapter:4,rank:9,senetPanels:'aboard',port:'Sprague',riftSurvey:1});
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(st=>st.expedition==='ice'),
  n:0,system:p.system,quillRevision:1,escapeCollar:true};
 spawnLocal();launch();finishApproach();
 const reload=()=>{save();startPilot('classic')};
 const allies=()=>['kade','senet'].map(expeditionShip);
 const pose=()=>JSON.stringify(allies().map(e=>[e.pos,e.vel,e.yaw,e.pitch,e.roll,e.thrust]));
 let smallest=Infinity,forward=1,slew=0,accel=0;
 const sample=dt=>{
  const ships=expeditionShips(),before=ships.map(e=>({pos:e.pos.slice(),speed:V.len(e.vel),yaw:e.yaw}));
  updateFlight(dt);
  for(const [i,e] of ships.entries()){
   if(e.dead)continue;
   const prior=before[i],velocity=V.sub(e.pos,prior.pos);
   if(!e.expeditionFoe){
    if(V.len(velocity)>.01)forward=Math.min(forward,V.dot(V.unit(velocity),V.basis(e.yaw,e.pitch)[2]));
    slew=Math.max(slew,Math.abs(normAngle(e.yaw-prior.yaw))/dt);
    accel=Math.max(accel,Math.abs(V.len(e.vel)-prior.speed)/dt);
   }
   for(let j=0;j<i;j++){
    const q=ships[j];if(q.dead)continue;
    const separation=segmentGap(V.sub(prior.pos,before[j].pos),V.sub(e.pos,q.pos),[0,0,0]);
    smallest=Math.min(smallest,separation-e.r-q.r);
   }
  }
 };`);
 return run;
}

test('Kade and Senet leave nose first, bank once through the elbow and coast to a cold stop after reload',()=>{
 const run=launchDig();
 run('for(let i=0;i<140;i++)sample(1/30);const before=pose();reload()');
 assert.ok(run('before===pose()'));
 assert.ok(run('allies().every(e=>e.thrust>.4)'));
 run('for(let i=0;i<170;i++)sample(1/30)');
 assert.ok(run('forward>.9999&&slew<1.6&&accel<138'),run('JSON.stringify({forward,slew,accel})'));
 assert.ok(run('allies().every(e=>npcDrivePower(e)===0&&V.len(e.vel)===0)'));
 assert.ok(run('expeditionHostiles().length===8&&smallest>6'),run('smallest'));
});

test('the pursuing wing has room on its attack runs and through withdrawal into the ice',()=>{
 const run=launchDig();
 run(`const fresh=p.shield;let struck=false;
 for(let i=0;i<120*20&&mode==='flight';i++){
  const guide=quillFlightGuide();if(guide?.control)doAction(guide.control.action);
  sample(.05);if(p.shield<fresh)struck=true;
  if(expeditionState().escapeCollar.gone)break;
 }`,180000);
 assert.ok(run('struck&&p.hull>0&&mode==="flight"'));
 assert.ok(run('smallest>6'),run('smallest'));
 assert.ok(run('expeditionState().escapeCollar.gone&&!expeditionHostiles().length'));
 assert.ok(run('allies().every(e=>dist(e.pos,wickIcePocket())<150&&npcDrivePower(e)===0)'));
});
