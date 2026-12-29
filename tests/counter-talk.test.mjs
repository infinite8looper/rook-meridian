import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {game} from '../scripts/game-vm.mjs';
import {anchoredCastTrace} from '../scripts/play/cast-bone-audit.mjs';

const at=(m,p)=>[0,4,8].map(i=>m[i]*p[0]+m[i+1]*p[1]+m[i+2]*p[2]+m[i+3]);
const span=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function bar(){
 const run=game(),file=path=>new Uint8Array(readFileSync(path));
 run('motorCast').install('rook',file(run('motorCast').path('rook')));
 run('storyCast').install('marr',new Uint8Array(gunzipSync(file(run('storyCast').path('marr')))));
 const scene=run('counterTalk'),view=t=>run('({t,line})=>({scene:counterTalk,speaker:"Olin Marr",line,lineAge:t,turnAge:t,clock:t+2})')({t,line:scene.line});
 return {run,scene,view};
}

test('Marr and Rook keep fixed bones, reachable hands and smooth heads through the whole line',()=>{
 const {run,scene,view}=bar(),cast=run('motorCast'),device={castRig:true,mesh(){}},V=run('V'),last=new Map(),traces=new Map();
 for(let i=0;i<=480;i++){
  const {cast:people}=scene.party(view(i/30));
  assert.deepEqual(Array.from(people,a=>a.role),['marr','rook']);
  for(const a of people){
   cast.draw(a,i/30+2,device);
   const m=a.fitted,where=a.role+' at '+(i/30).toFixed(2);
   if(!traces.has(a.role))traces.set(a.role,anchoredCastTrace(m,a.role,30));
   traces.get(a.role).sample(i);
   const root=a.frame||V.basis(a.yaw),local=q=>root.map(axis=>axis.reduce((sum,v,k)=>sum+v*(q[k]-a.pos[k]),0));
   for(const [k,{side,s,e,w}] of m.bones.entries()){
    const b=k?8:2,wrist=at(m.frames[b+2],w),goal=local(a.hands(side).wrist),key=a.role+k;
    assert.ok(span(wrist,goal)<.03,where+' could not reach '+span(wrist,goal).toFixed(3));
    assert.ok(span(at(m.frames[b],s),wrist)<span(s,e)+span(e,w)-.001,where+' locked an elbow');
    if(last.has(key))assert.ok(span(last.get(key),wrist)<.075,where+' jumped');
    last.set(key,wrist);
   }
   const gaze=[2,6,10].map(j=>m.frames[1][j]),old=last.get(a.role);
   if(old)assert.ok(2*Math.asin(span(gaze,old)/2)<.16,where+' snapped its head');
   last.set(a.role,gaze);
  }
 }
 for(const [role,trace] of traces){
  const report=trace.result();
  assert.ok(report.maxGap<=1e-6&&report.maxSocketGap<=1e-6,role+' '+JSON.stringify(report));
  assert.ok(report.maxHeadTurnDeg>4,role+' should respond');
 }
});

test('the change crosses the oak under his hand and stays on Rook\'s side',()=>{
 const {run,scene,view}=bar(),set=run('barCounter'),world=run('arrivalHall').toWorld;
 const coins=t=>{const {slide}=scene.party(view(t));return Array.from(set.coins,([along,across])=>set.at(along,across-set.push*slide,set.top))};
 assert.ok(Array.from(set.coins).every(([,across])=>across>set.width/2),'the change starts on his side');
 for(let t=3.05;t<=4.2;t+=.05){
  const marr=scene.party(view(t)).cast[0],wrist=marr.hands(-1).wrist,[near]=coins(t).map(q=>span(world(q),wrist)).sort((a,b)=>a-b);
  assert.ok(near>.10&&near<.21,'fingertips left the coins at '+t.toFixed(2)+', '+near.toFixed(3)+' m');
 }
 const end=coins(12);assert.deepEqual(end,coins(4.3));
 assert.ok(end.every(q=>q[1]===set.top));
 assert.ok(Array.from(set.coins).every(([,across])=>across-set.push<set.width/2));
});

test('his line has its recording, mouth timing and cues inside the take',()=>{
 const {run,scene}=bar(),{clips,key}=run('VoiceBank'),[speaker,line]=run('hearthMeetings.bar[0]');
 assert.equal(line,scene.line);
 const clip=clips[key(line,speaker)],timing=run('hearthBoothPhones')[clip],cue=scene.cues[line];
 assert.equal(createHash('sha256').update(readFileSync(clip)).digest('hex'),timing.hash);
 for(const [,phone] of timing.phones)assert.ok(run('senetPhoneFamily')[phone],phone);
 for(const [shot,start] of cue.shot)assert.ok(scene.shots[shot]&&start<timing.seconds,shot);
 for(const role of scene.present())assert.ok(cue.look[role].length);
});

test('the camera stays at the painted viewpoint and inside the painting on every screen',()=>{
 const {run,scene,view}=bar(),set=run('arrivalHall'),screen=run('renderer={canvas:{}}').canvas,{fov}=set.plates.counter;
 for(const [clientWidth,clientHeight] of [[1440,900],[667,375],[844,390],[2560,1080],[1024,1024]]){
  Object.assign(screen,{clientWidth,clientHeight});
  for(let t=0;t<16;t+=.5){
   const {camera}=scene.party(view(t));
   assert.ok(camera.fov<=fov+1e-9);
   assert.deepEqual(Array.from(camera.eye),Array.from(set.camera('counter',{fov}).eye));
  }
 }
});

test('the painting stands in until the people and the bar have loaded',()=>{
 const run=game();
 assert.equal(run('counterTalk.ready()'),false);
 for(const file of ['hearth-counter','story-marr-1'])assert.ok(existsSync(run('SIRIUS_ART')['art/'+file+'.webp']),file);
 assert.equal(run("p=newPilot('classic');spawnLocal();let shown;Object.assign(renderer,{presentingStory:true,storyFrame:file=>{shown=file}});beginHearthRecruitment();hearthAction('next');renderHearthBar(0);shown"),'art/hearth-counter.webp');
});
