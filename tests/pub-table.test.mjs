import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {game} from '../scripts/game-vm.mjs';

test('Rook and Kade face each other across the table with their arms on it, in frame at every size',()=>{
 const run=game(),V=run('V'),scene=run('pubTable'),cast=run('motorCast');
 run('hearthSeated').install(gunzipSync(readFileSync(run('hearthSeated.path'))),b=>new TextDecoder().decode(b));
 for(const [w,h] of [[1440,900],[667,375],[844,390]])for(const line of ['changed','coat','answer','ash','room','offer','cover']){
  run(`renderer.canvas={clientWidth:${w},clientHeight:${h}}`);
  const {cast:people,camera}=scene.party(scene.open(...run('quillTalk.'+line))),k=Math.tan(camera.fov/2);
  const across=q=>{const d=V.sub(q,camera.eye),z=V.dot(d,camera.basis[2])*k;return [V.dot(d,camera.basis[0])/z*h/w,V.dot(d,camera.basis[1])/z]};
  assert.deepEqual(Array.from(people,a=>a.role),['rook','kade']);
  const heads=people.map(a=>{
   assert.ok(a.fitted,a.role+' is not fitted');a.eye=camera.eye;cast.draw(a,3,{castRig:true,mesh(){}});
   const at=(m,p)=>[0,4,8].map(i=>m[i]*p[0]+m[i+1]*p[1]+m[i+2]*p[2]+m[i+3]);
   const out=q=>V.basis(a.yaw).reduce((sum,axis,i)=>V.add(sum,V.mul(axis,q[i])),a.pos);
   const head=a.fitted.frames[1],lip=a.fitted.meta.joints['face-13'],lips=out(at(head,lip)),nape=out(at(head,[lip[0],lip[1],lip[2]-.1]));
   const seen=across(lips);assert.ok(Math.abs(seen[0])<.95&&Math.abs(seen[1])<.9,a.role+' face is cut off at '+w+': '+seen);
   for(const arm of a.marks.arms)assert.ok(arm.wrist[1]>.78&&arm.wrist[1]<.95,a.role+' lifts a wrist off the table');
   return {lips,facing:V.unit(V.sub(lips,nape))};
  });
  heads.forEach(({lips,facing},i)=>{const to=V.unit(V.sub(heads[1-i].lips,lips));assert.ok(V.dot(facing,to)>.6,people[i].role+' looks away')});
  assert.ok(across(heads[0].lips)[0]<across(heads[1].lips)[0]);
 }
});

test('the empty table and the softened atlas keep their recorded sources',()=>{
 const root=new URL('../',import.meta.url),hash=file=>createHash('sha256').update(readFileSync(new URL(file,root))).digest('hex');
 const guide=JSON.parse(readFileSync(new URL('docs/reference/university-table/guide.json',root)));
 for(const made of [guide.plate,guide.atlas])for(const file of [made,...made.references])assert.equal(hash(file.file),file.sha256,file.file);
});

test('the interview, refusal and second visit use the installed takes and return to the painting at the tram line',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{system:'Cambridge',chapter:4,rank:9,tobinGift:true,kadeCheckedIn:true,port:'Cambridge',storyWork:{chapter:4,earned:true}});
 spawnLocal();stationPage('bar');`);
 const check=key=>{
  assert.equal(run('pubStage?.key'),key);
  const take=run(`(()=>{const [speaker,line]=quillTalk.${key},id=VoiceBank.key(line,speaker),file=VoiceBank.clips[id];return {file,alignment:pubPhones[file],levels:hearthSpeech[id]}})()`);
  assert.equal(take.alignment.hash,createHash('sha256').update(readFileSync(take.file)).digest('hex'),key);
  assert.ok(Math.abs(take.alignment.seconds-take.levels.seconds)<.06&&take.levels.envelope.match(/[^#]/),key);
 };
 for(const key of ['changed','coat','answer','ash','room']){
  check(key);run("expeditionRoomAction('next')");
 }
 check('offer');run("expeditionRoomAction('later')");check('declineRook');
 run("expeditionRoomAction('next')");check('later');run("expeditionRoomAction('next')");
 assert.equal(run('pubStage'),null);
 run("stationPage('bar')");check('backAtTable');run("expeditionRoomAction('next')");check('offer');
 run("expeditionRoomAction('join')");check('acceptInterview');run("expeditionRoomAction('next')");check('cover');
 run("expeditionRoomAction('next')");
 assert.equal(run('pubStage'),null);
 assert.match(run('backdrop.style.backgroundImage'),/voss-docket/);
});

test('the bicycle cut follows the recorded voice and a narrow view keeps the speaker and mouth clear',()=>{
 const run=game(),scene=run('pubTable'),V=run('V');
 run('hearthSeated').install(gunzipSync(readFileSync(run('hearthSeated.path'))),b=>new TextDecoder().decode(b));
 for(const [w,h] of [[768,1024],[1080,676],[667,375],[844,390]]){
  run(`renderer.canvas={clientWidth:${w},clientHeight:${h}};AudioDeck.recordedTime=()=>9.36`);
  for(const key of ['changed','ash']){
   const view=scene.open(...run('quillTalk.'+key)),wide=scene.party(view);
   if(key==='ash'){
    run('windowBooth.acting.step')(view,.1);assert.equal(view.lineAge,9.36);
   }
   const stage=scene.party(view),camera=stage.camera,speaker=stage.cast.find(a=>a.speech);
   if(key==='ash')assert.ok(camera.fov<wide.camera.fov*.7);
   const d=V.sub(scene.eyes[speaker.role],camera.eye),z=V.dot(d,camera.basis[2])*Math.tan(camera.fov/2);
   assert.ok(Math.abs(V.dot(d,camera.basis[0])/z*h/w)<.87);
   assert.ok(V.dot(d,camera.basis[1])/z>-.32);
   assert.ok(stage.cast.filter(a=>!a.speech).every(a=>a.jaw===0));
  }
 }
});
