import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {game} from '../scripts/game-vm.mjs';
import {anchoredCastTrace} from '../scripts/play/cast-bone-audit.mjs';

const people=['lonner','kez','doctor'];
function hall(){
 const run=game();
 for(const role of ['rook','porter'])run('motorCast').install(role,new Uint8Array(readFileSync(run('motorCast').path(role))));
 for(const role of people)run('storyCast').install(role,new Uint8Array(gunzipSync(readFileSync(run('storyCast').path(role)))));
 return run;
}
const at=(m,p)=>[0,4,8].map(i=>m[i]*p[0]+m[i+1]*p[1]+m[i+2]*p[2]+m[i+3]);
const span=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const acted=run=>Array.from(run('hearthArrivalLines')).slice(2);

test('everyone in the receiving hall keeps fixed bones, planted feet and smooth hands for the whole arrival',()=>{
 const run=hall(),scene=run('arrivalTalk'),cast=run('motorCast'),device={castRig:true,mesh(){}},stints=new Map();
 const end=run('hearthArrivalEnd');
 for(let i=0,t=21;t<end;t=21+ ++i/30){
  const view=scene.at(t),stage=scene.stageOf(view),party=scene.party(view);
  assert.deepEqual(Array.from(party.cast,a=>a.role),Array.from(scene.present(view)));
  for(const a of party.cast){
   cast.draw(a,view.clock,device);
   const m=a.fitted,where=a.role+' at '+t.toFixed(2),key=a.role+' '+stage;
   if(!stints.has(key))stints.set(key,{trace:anchoredCastTrace(m,a.role,30),start:i,last:new Map()});
   const {trace,start,last}=stints.get(key);trace.sample(i-start);
   const root=a.frame||run('V').basis(a.yaw),local=q=>root.map(axis=>axis.reduce((sum,v,k)=>sum+v*(q[k]-a.pos[k]),0));
   for(const [k,{side,s,e,w,a:foot}] of m.bones.entries()){
    const b=k?8:2,wrist=at(m.frames[b+2],w),goal=a.hands(side);
    assert.ok(span(at(m.frames[b+5],foot),local(a.feet[k]))<1e-6,where+' lifted a foot');
    // The porter's arms hang in their neutral study.
    if(goal.weight!==0){
     assert.ok(span(wrist,local(goal.wrist))<.03,where+' could not reach '+span(wrist,local(goal.wrist)).toFixed(3));
     assert.ok(span(at(m.frames[b],s),wrist)<span(s,e)+span(e,w)-.001,where+' locked an elbow');
    }
    if(last.has(k))assert.ok(span(last.get(k),wrist)<.075,where+' jumped '+span(last.get(k),wrist).toFixed(3)+' m');
    last.set(k,wrist);
   }
   const gaze=[2,6,10].map(j=>m.frames[1][j]),old=last.get('head');
   if(old)assert.ok(2*Math.asin(span(gaze,old)/2)<.16,where+' snapped its head');
   last.set('head',gaze);
  }
 }
 for(const [key,{trace}] of stints){
  const report=trace.result();
  assert.ok(report.maxGap<=1e-6&&report.maxSocketGap<=1e-6,key+' '+JSON.stringify(report));
  if(!key.startsWith('lonner'))assert.ok(report.maxHeadTurnDeg>4,key+' should respond to the conversation');
 }
});

test('each arrival line has its recording, mouth timing and cues inside its turn',()=>{
 const run=hall(),scene=run('arrivalTalk'),{clips,key}=run('VoiceBank'),lines=acted(run),end=run('hearthArrivalEnd');
 assert.equal(lines.length,10);
 for(const [k,[from,speaker,line]] of lines.entries()){
  const clip=clips[key(line,speaker)],timing=run('arrivalPhones')[clip],cue=scene.cues[line],turn=(lines[k+1]?.[0]??end)-from;
  assert.ok(existsSync(clip));
  assert.equal(createHash('sha256').update(readFileSync(clip)).digest('hex'),timing.hash);
  assert.ok(run('hearthSpeech')[key(line,speaker)],line+' needs its loudness');
  for(const [,phone] of timing.phones)assert.ok(run('senetPhoneFamily')[phone],line+' needs a mouth shape for '+phone);
  assert.ok(timing.seconds<turn,line+' runs into the next line');
  const shots=typeof cue.shot==='string'?[[cue.shot,0]]:cue.shot;
  for(const [shot,start] of shots)assert.ok(scene.shots[shot]&&start<turn,line+' cuts after its turn');
  for(const role of scene.present({line}))assert.ok(cue.look[role]?.length,role+' ignores '+line);
 }
});

test('the blanket covers Silas from the ribs to the toes in both rooms',()=>{
 const run=hall(),scene=run('arrivalTalk'),set=run('arrivalHall'),V=run('V'),origin=set.toWorld([0,0,0]);
 const axes=[0,1,2].map(k=>V.sub(set.toWorld([0,1,2].map(i=>+(i===k))),origin));
 for(const t of [28,37,45,90]){
  const view=scene.at(t),a=scene.party(view).cast.find(({role})=>role==='lonner'),cart=set.cart[scene.stageOf(view)];
  let mesh;run('motorCast').draw(a,view.clock,{mesh(key,build){const m=typeof build==='function'&&build();if(m?.p?.length>5e4)mesh=m}});
  assert.ok(mesh);
  let checked=0;
  for(let i=0;i<mesh.p.length;i+=3){
   const q=[0,1,2].map(k=>a.frame[0][k]*mesh.p[i]+a.frame[1][k]*mesh.p[i+1]+a.frame[2][k]*mesh.p[i+2]+a.pos[k]-origin[k]);
   const [x,y,z]=axes.map((axis,k)=>V.dot(axis,q)-cart[k]);
   if(x<.12||Math.abs(z)>.3)continue;
   checked++;assert.ok(y<set.lay(x,z)+.004,`${(y-set.lay(x,z)).toFixed(3)} m through the wool at ${[x,y,z].map(v=>v.toFixed(2))}`);
  }
  assert.ok(checked>1000);
 }
});

test('every camera stays inside its painting on wide, square and phone screens',()=>{
 const run=hall(),scene=run('arrivalTalk'),set=run('arrivalHall'),screen=run('renderer={canvas:{}}').canvas;
 for(const [clientWidth,clientHeight] of [[1440,900],[667,375],[844,390],[2560,1080],[1024,1024]]){
  Object.assign(screen,{clientWidth,clientHeight});
  for(let t=21;t<run('hearthArrivalEnd');t+=.5){
   const view=scene.at(t),shot=scene.shotFor(view),{camera}=scene.party(view),name=scene.shots[shot][0],{fov}=set.plates[name];
   assert.ok(camera.fov<=fov+1e-9,shot+' looks past its painting');
   const same=set.camera(name,{fov});assert.deepEqual(Array.from(camera.eye),Array.from(same.eye),shot+' moved off the painted viewpoint');
  }
 }
});

test('the arrival plays live once its people and materials are ready and keeps the painting until then',()=>{
 const run=game();
 assert.equal(run('arrivalTalk.ready(30)'),false);
 for(const file of ['hearth-hall-bay','hearth-hall-desk','arrival-wool','story-doctor-1'])assert.ok(existsSync(run('SIRIUS_ART')['art/'+file+'.webp']),file);
 assert.match(run('hearthArrivalStill(30)'),/hearth-footboard/);
});
