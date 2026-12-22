import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function evacuation(){
 const {run}=game({spoken:[]});
 run(`mountViewer=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:4,system:'Omega-3',riftSurvey:1,port:null,senetPanels:'aboard'});
 const startLeg=(system,leg)=>{
  p.system=system;p.port=null;
  p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(st=>st.expedition===leg),n:0,
   system,quillRevision:1,escapeCollar:true,wickPassage:true};
  spawnLocal();enterFlight();
 };
 const gallery=()=>wickVisitors(laneRoutePort('Wick Sound Survey Station'),p.mission.wickVisit);
 const seen=()=>world.filter(e=>!e.dead&&isDappleMare(e));
 const plates=e=>[e.model,e.scale,skinFor(e),...npcHullFinish(e)].join('/');
 const fittings=e=>npcWeaponMounts(e).map(m=>m.index).join('/');
 const reload=()=>{save();startPilot('classic')};
 startLeg('Omega-3','ice');
 const original=expeditionShip('senet'),paint=plates(original),gear=fittings(original);`);
 return run;
}

test('Dapple Mare keeps her original plate pattern and fittings on the Wick apron and after a darkroom reload',()=>{
 const run=evacuation();
 run(`finishExpeditionLeg();p.port='Wick Sound Survey Station';
 p.rep['Bretonia Police']=0;
 beginWickVisit();gallery();`);
 assert.ok(run('seen().length===1&&seen()[0]===original&&original.wickVisitor==="senet"'));
 assert.ok(run('plates(original)===paint&&fittings(original)===gear'));
 run('reload();gallery()');
 assert.ok(run('seen().length===1&&seen()[0]!==original&&seen()[0].wickVisitor==="senet"'));
 assert.ok(run('plates(seen()[0])===paint&&fittings(seen()[0])===gear'));
 run(`for(const action of ['print','next','next','next','window','next','next','receive','next','deck'])wickSceneAction(action);
 launch();finishApproach();reload()`);
 assert.ok(run('expeditionLeg()==="breakout"&&seen().length===1&&expeditionShip("senet")===seen()[0]'));
 assert.ok(run('plates(seen()[0])===paint&&fittings(seen()[0])===gear'));
});

test('Senet carries the same hull finish through the crossing and return without repainting unrelated freighters',()=>{
 const run=evacuation();
 for(const [system,leg] of [['Cambridge','defectors'],['Leeds','homeward']]){
  run(`startLeg('${system}','${leg}');reload()`);
  assert.ok(run('seen().length===1&&plates(expeditionShip("senet"))===paint'));
 }
 assert.ok(run(`!isDappleMare({model:10,name:original.name})&&!isDappleMare({model:6,wickVisitor:'senet'})`));
});
