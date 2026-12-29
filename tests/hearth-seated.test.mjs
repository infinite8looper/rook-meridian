import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {game} from '../scripts/game-vm.mjs';
import {anchoredCastTrace} from '../scripts/play/cast-bone-audit.mjs';

test('Hearth seats use the fitted rigs through release, contact, listening and a mid-line resume',()=>{
 const run=game(),play=run('hearthSeated'),cast=run('motorCast');
 const take=play.install(gunzipSync(readFileSync(play.path)),b=>new TextDecoder().decode(b));
 const party=run(`(()=>{
  p=newPilot('classic');spawnLocal();p.hearthConcern='lonner';
  return (t,carry=false)=>{
   const record={bayView:'pair',outfit:hearthMeetings.outfit.length+(carry?1:0)};
   const view={age:carry?.1:t,clock:4.2+t,passStart:4.2};
   return hearthSeated.stage(motorPoolParty(record,view),record,view);
  };
 })()`);
 const renderer={castRig:true,mesh(){}};
 const traces=Object.entries(take.cast).map(([role,m])=>anchoredCastTrace(m,role,60));
 const k=take.cast.kade;
 const right=k.handPoints.filter(j=>k.xyz[j]>0);
 let previous;
 for(let i=0;i<=360;i++){
  const room=party(i/60);
  for(const a of room.cast.filter(a=>a.fitted)){
   assert.equal(a.fitted,take.cast[a.role]);
   assert.ok(cast.draw(a,room.age,renderer));
  }
  for(const trace of traces)trace.sample(i);
  let bottom=Infinity;
  for(const j of right)bottom=Math.min(bottom,k.mesh.p[j+1]);
  assert.ok(bottom>=.9785,'fingers under the worktop at '+i);
  if(i<=159)assert.ok(Math.abs(bottom-room.tag[1]-.00895)<.00001);
  if(i>=235)assert.ok(Math.abs(bottom-.9793)<.00001);
  if(previous)assert.ok(Math.abs(bottom-previous)<.008);
  previous=bottom;
  if(i===132||i===211){
   const after=party(i/60,true);
   assert.ok(Math.hypot(...after.tag.map((x,k)=>x-room.tag[k]))<1e-8);
   assert.ok(Math.hypot(...after.cast[2].pad.map((x,k)=>x-room.cast[2].pad[k]))<1e-8);
  }
 }
 for(const trace of traces){
  const report=trace.result();
  assert.ok(report.maxError<1e-9&&report.maxSocketGap<1e-9);
  assert.equal(report.frameCount,361);
 }
 assert.deepEqual(party(0).tag,take.frames[0].tag);
});

test('illustrated rooms keep native or full display quality on reduced flight settings',()=>{
 const run=game();
 for(const q of [.6,1,'native']){
  assert.equal(run(`(()=>{prefs.quality=${JSON.stringify(q)};let value;
   SpaceRenderer.prototype.storyFrame.call({begin(cam,file,tint,quality){value=quality},finish(){}},'art/hearth-marr.webp');
   return value})()`),q==='native'?'native':1);
 }
});

test('lamplight stays off the teeth, tongue and lining inside both seated mouths',()=>{
 const run=game(),play=run('hearthSeated');
 const {cast}=play.install(gunzipSync(readFileSync(play.path)),b=>new TextDecoder().decode(b));
 for(const role of ['rook','kade']){
  const {e,mouth,uv,tongue}=cast[role];let inside=0;
  for(let i=0;i<e.length;i++){
   // Only the lower teeth travel fully with the jaw. The tongue has its own weight.
   if(uv[2*i]<0&&(mouth[i]>.99||tongue[i]>0)){inside++;assert.equal(e[i],-7.5,role+' vertex '+i)}
   if(uv[2*i]>=0)assert.notEqual(e[i],-7.5,role+' skin '+i);
  }
  assert.ok(inside>900,role+' '+inside);
 }
});
