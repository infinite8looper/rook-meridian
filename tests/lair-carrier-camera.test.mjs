import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the plasma launch camera follows its ship-relative path and holds the final constellation until release',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:null,mission:{
  source:'story',index:11,step:1,n:0,system:'Omicron Beta',lairRevision:1,lairChart:1}});
  spawnLocal();enterFlight();renderer.canvas.width=1600;renderer.canvas.height=900;
  const state=()=>lairState().plasmaWatch,poseAt=t=>{state().clock=t;return carrierDropCamera()};
  const opening=poseAt(.001),middle=poseAt(17),ending=poseAt(36.875),hold=poseAt(40);
  const activeAt40=carrierDropCameraActive();
  save();startPilot('classic');const resumed=carrierDropCamera(),original=lairState().carrierPos||cellDrop();
  const offset=V.sub(ending.eye,original);
  const near=(a,b)=>dist(a,b)<.002;
  const stopped=()=>!carrierDropCameraActive();poseAt(42.187);const timedOut=stopped();
  poseAt(29);state().heard.push('flank');const returned=stopped();
  state().heard.pop();lairState().manualCamera=true;`);
 assert.ok(run('near(offset,[-502.746034,-222.283508,189.850722])'));
 assert.ok(run('near(ending.basis[1],[-.369282,.897557,.240877])&&near(ending.basis[2],[.751765,.440898,-.490366])'));
 assert.ok(run('dist(opening.eye,middle.eye)>180&&dist(middle.eye,ending.eye)>180&&near(ending.eye,hold.eye)&&near(hold.eye,resumed.eye)'));
 assert.ok(run('Math.abs(2*Math.atan(Math.tan(ending.fov/2)*16/9)-70*Math.PI/180)<1e-10'));
 assert.ok(run('activeAt40&&timedOut&&returned&&stopped()'));
});
