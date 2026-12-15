// Start from first contact at the depot. The first frame uses the pilot's
// real seat. Then track the live carrier with a witness camera, leaving
// the convoy, time, materials and system lighting alone.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
export default async function alderHull(play){
 await play.loadSave(process.env.AMBER_PILOT);
 const pilot=createHash('sha256').update(readFileSync(process.env.AMBER_PILOT)).digest('hex');
 const bundle=await play.evaluate(`document.querySelector('script[src*="rook-meridian.js"]')?.src.split('?v=')[1]`);
 play.note(JSON.stringify({pilot,bundle}));
 await play.waitFor("mode==='flight'&&passageShip('lead')?.model===33&&flight.autoMode==='formation'");
 await play.wait(500);
 await play.shot('formation');
 const info=await play.stage(()=>{
  const e=passageShip('lead'),finish=npcHullFinish(e);
  window.bayCamera=null;
  const camera=flightCamera,broadcast=flightBroadcastName;
  flightBroadcastName=()=>window.bayCamera?'Alder':broadcast();
  flightCamera=dt=>{
   if(!window.bayCamera)return camera(dt);
   const [eye,at,fov]=window.bayCamera;
   const basis=V.basis(e.yaw||0,e.pitch||0,e.roll||0),point=v=>mountToWorld(v,e.pos,basis,e.scale);
   return lookAt(point(eye),point(at),fov,basis[1]);
  };
  return {finish,scale:e.scale,model:e.model,paint:skinFor(e)};
 });
 play.note(JSON.stringify(info));
 if(process.env.FREIGHT_HOME){
  const [phase,mark,critical,drive]=await play.evaluate("((s)=>[s.phase,s.mark,s.critical,s.mineGone])(p.mission.passage)");
  assert.ok(phase==='travel'&&mark>=5&&critical&&drive,'Use a surviving convoy after the venting call');
 }
 if(process.env.FREIGHT_VENT){
  await play.waitFor("mode==='dead'||p.mission.passage.ventAt!=null",125000);
  assert.equal(await play.evaluate("mode"),'flight');
  await play.shot('signal');
  await play.stage(()=>{window.bayCamera=[[2.15,.41,.57],[.87,.37,.28],.85]});
  for(const [name,age] of [['release',.8],['stream',2],['fade',6]]){
   await play.waitFor("mode==='dead'||p.mission.passage.age-p.mission.passage.ventAt>="+age);
   if(await play.evaluate("mode==='dead'"))break;
   await play.shot(name);
  }
  play.assertNoErrors();return;
 }
 const astern=[[.19,.46,-3.43],[0,.07,-1.81],.64];
 const frames=[
  ['drives',...astern],
  ['port',[-4,.44,.18],[0,.02,-.02],.68],
  ['starboard',[3.94,-.52,-.35],[0,.02,-.02],.70],
  ['upper',[-1.9,.49,-.31],[-.86,.04,-.12],.59],
  ['latches',[1.62,-.09,.27],[.86,.025,.17],.65],
  ['wheelhouse',[-1.18,.20,1.64],[-.34,.225,1.36],.57],
  ['sunward',[1.18,.20,1.64],[.34,.225,1.36],.57],
  ['glass',[.94,.458,1.01],[.31,.374,1.33],.47],
  ['stern',[1.87,.83,-2.47],[.55,.08,-.68],.68],
  ['bow',[.52,.59,3.16],[0,.11,1.47],.64],
  ['deck',[-.76,1.73,-1.12],[0,.25,-.64],.72],
  ['disabled',...astern],
  ['quarters',[-1.60,.54,-2.83],[-.35,.08,-1.51],.52]
 ];
 for(const [name,eye,at,fov] of frames){
  await play.stage((eye,at,fov)=>{window.bayCamera=[eye,at,fov]},eye,at,fov);
  if(name==='disabled'&&!process.env.FREIGHT_HOME){
   await play.waitFor('p.mission.passage.mineGone===true');
   await play.wait(2600);
  }
  await play.wait(540);
  const state=await play.evaluate(`(()=>{
   const e=passageShip('lead'),key='h33'+(skinFor(e)||''),mesh=(renderer.cache.get(key+'-compact')||renderer.cache.get(key))?.m;
   return {model:e.model,triangles:mesh?.p.length/9,wear:mesh?.wearPanelCount,age:p.mission.passage.age,
     hull:e.health,yaw:e.yaw,pitch:e.pitch,
     portOffline:!!p.mission.passage.mineGone};
  })()`);
  play.note(JSON.stringify({name,...state}));
  assert.ok(state.triangles>0&&state.model===33);
  if(process.env.FREIGHT_HOME)assert.ok(state.portOffline&&state.hull>0);
  else if(name==='drives'||name==='disabled')assert.equal(state.portOffline,name==='disabled');
  await play.shot(name);
 }
 play.assertNoErrors();
}
