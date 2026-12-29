import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {game} from '../scripts/game-vm.mjs';
import {anchoredCastTrace} from '../scripts/play/cast-bone-audit.mjs';

function canteen(){
 const run=game();
 run('hearthSeated').install(gunzipSync(readFileSync(run('hearthSeated.path'))),b=>new TextDecoder().decode(b));
 for(const {role} of run('copperTalk.company'))run('motorCast').install(role,new Uint8Array(readFileSync(run('motorCast').path(role))));
 run('storyCast').install('strider',new Uint8Array(gunzipSync(readFileSync(run('storyCast').path('strider')))));
 return run;
}
const spoken=(run,scene='copperTalk')=>Object.keys(run(scene+'.cues')).map(line=>{
 const speaker=['Elias Rook','Kade','Strider','Meridian Wire'].find(name=>run('VoiceBank').clips[run('VoiceBank').key(line,name)]);
 assert.ok(speaker,line+' has no recording');
 return [speaker,line,run('copperPhones')[run('VoiceBank').clips[run('VoiceBank').key(line,speaker)]]];
});
const at=(m,p)=>[0,4,8].map(i=>m[i]*p[0]+m[i+1]*p[1]+m[i+2]*p[2]+m[i+3]);
const span=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));

function perform(run,name,others,expected){
 const scene=run(name),cast=run('motorCast'),device={castRig:true,mesh(){}},traces=new Map(),last=new Map(),seen=new Map();
 let view,frames=0;
 for(const [speaker,line,{seconds}] of spoken(run,name)){
  view=scene.open(speaker,line,view);
  // He gets up and leaves across a cut.
  if(scene.cues[line].risen||scene.cues[line].gone)for(const key of [...last.keys()])if(key.startsWith('strider'))last.delete(key);
  for(let i=0;i<=(seconds+2)*30;i++){
   const {cast:people,camera}=scene.party(view),diners=frames%6?[]:others(view.clock);
   assert.deepEqual(Array.from(people,a=>a.role),expected(scene.cues[line]));
   assert.ok(camera.eye.every(Number.isFinite));
   for(const a of [...people,...diners]){
    a.eye=camera.eye;cast.draw(a,view.clock,device);
    const m=a.fitted,where=a.role+' in "'+line.slice(0,24)+'" at '+view.lineAge.toFixed(2),seated=people.includes(a);
    if(!traces.has(a.role))traces.set(a.role,anchoredCastTrace(m,a.role,seated?30:5));
    const count=seen.get(a.role)||0;seen.set(a.role,count+1);
    traces.get(a.role).sample(count);
    const root=run('V').basis(a.yaw),local=q=>root.map(axis=>axis.reduce((sum,v,k)=>sum+v*(q[k]-a.pos[k]),0));
    for(const [k,{side,s,e,w,a:foot}] of m.bones.entries()){
     const b=k?8:2,wrist=at(m.frames[b+2],w),goal=a.marks.arms[k].wrist||a.hands?.(side).wrist;
     assert.ok(span(at(m.frames[b+5],foot),local(a.feet[k]))<1e-6,where+' lifted a foot');
     if(!seated||a.role==='strider')assert.ok(span(wrist,local(goal))<.03,where+' missed the table by '+span(wrist,local(goal)).toFixed(3));
     assert.ok(span(at(m.frames[b],s),wrist)<span(s,e)+span(e,w)-.001,where+' locked an elbow');
     if(!seated)continue;
     const previous=last.get(a.role+k);
     if(previous)assert.ok(span(previous,wrist)<.075,where+' jumped '+span(previous,wrist).toFixed(3)+' m');
     last.set(a.role+k,wrist);
    }
    if(!seated)continue;
    const gaze=[2,6,10].map(j=>m.frames[1][j]),old=last.get(a.role);
    if(old)assert.ok(2*Math.asin(span(gaze,old)/2)<.16,where+' snapped its head');
    last.set(a.role,gaze);
   }
   frames++;view.clock+=1/30;view.lineAge+=1/30;view.turnAge+=1/30;
  }
 }
 for(const [role,trace] of traces){
  const report=trace.result();
  assert.ok(report.maxGap<=1e-6&&report.maxSocketGap<=1e-6,role+' '+JSON.stringify(report));
  if(['rook','kade','strider'].includes(role))assert.ok(report.maxHeadTurnDeg>4,role+' should respond to the conversation');
 }
}

test('everyone in the canteen keeps fixed bones, planted feet and hands on the table',()=>{
 const run=canteen(),scene=run('copperTalk');
 perform(run,'copperTalk',clock=>Array.from(scene.company,who=>scene.diner(who,clock)),()=>['rook','kade']);
});

test('Strider sits, offers the pin, stands and leaves without a bone changing length',()=>{
 perform(canteen(),'captainTalk',()=>[],cue=>[...(cue.alone?[]:['rook']),'kade',...(cue.gone?[]:['strider'])]);
});

for(const [name,count] of [['copperTalk',18],['captainTalk',26]])test('each acted '+name+' line has its recording, mouth timing and cues inside the take',()=>{
 const run=canteen(),scene=run(name),lines=spoken(run,name);
 assert.equal(lines.length,count);
 for(const [speaker,line,timing] of lines){
  const clip=run('VoiceBank').clips[run('VoiceBank').key(line,speaker)],cue=scene.cues[line];
  assert.ok(existsSync(clip));
  assert.equal(createHash('sha256').update(readFileSync(clip)).digest('hex'),timing.hash);
  assert.ok(run('hearthSpeech')[run('VoiceBank').key(line,speaker)],line+' needs its loudness');
  for(const [,phone] of timing.phones)assert.ok(run('senetPhoneFamily')[phone],line+' needs a mouth shape for '+phone);
  for(const kind of ['nod','brow','smile','lean','hand','raise'])for(const rows of Object.values(cue[kind]||{}))
   for(const [a,b,c,d] of rows)assert.ok(a<b&&b<=c&&c<d&&a<timing.seconds,line);
  for(const [name,when] of [cue.shot].flat(2).length>1?cue.shot:[[cue.shot,0]])assert.ok(scene.shots[name]&&when<timing.seconds,line);
  for(const rows of Object.values(cue.look))for(const [when,name] of rows)assert.ok(scene.marks[name]&&when<timing.seconds+.5,line);
 }
});

test('the canteen is solid, and Canvas can tell which way every face points',()=>{
 const run=canteen(),set=run('Landmarks.copperCanteen()');
 for(const [name,m] of Object.entries(set)){
  assert.ok(m.p.length&&m.p.length%9===0&&Array.from(m.p).every(Number.isFinite),name);
  assert.equal(m.uv.length*3,m.p.length*2,name);
  let wrong=0;
  for(let i=0;i<m.p.length;i+=9){
   const at=k=>[m.p[i+k],m.p[i+k+1],m.p[i+k+2]],a=at(0),u=at(3).map((v,k)=>v-a[k]),w=at(6).map((v,k)=>v-a[k]);
   const face=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
   if(face.reduce((sum,v,k)=>sum+v*(m.n[i+k]+m.n[i+3+k]+m.n[i+6+k]),0)<-1e-9)wrong++;
  }
  assert.equal(wrong,0,name+' has faces wound away from their light');
 }
});

test('Kade frees her cuff, touches the paper and follows the ridge before withdrawing',()=>{
 const run=canteen(),scene=run('captainTalk'),view=scene.open(...run('captainLines.chart'));
 const V=run('V'),world=run('mountToWorld'),cast=run('motorCast'),device={castRig:true,mesh(){}};
 const trace=[];
 for(let frame=0;frame<=94;frame++){
  view.clock=view.turnAge=view.lineAge=frame/20;
  const {cast:people,camera}=scene.party(view,true),kade=people.find(a=>a.role==='kade');
  kade.eye=camera.eye;cast.draw(kade,view.clock,device);
  const {frames,xyz,handPoints}=kade.fitted,axes=V.basis(kade.yaw),pads=[[],[]];
  let low;
  for(let i=0;i<handPoints.length;i+=24){
   const j=handPoints[i],right=xyz[j]>0;
   const q=world(at(frames[right?10:4],xyz.subarray(j,j+3)),kade.pos,axes,1);
   pads[+right].push(q);
   if(right&&(!low||q[1]<low[1]))low=q;
  }
  let clearance=Infinity;
  for(const p of pads[0])for(const q of pads[1])
   clearance=Math.min(clearance,(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2);
  assert.ok(clearance>.006**2,'hands cross at '+view.lineAge);
  if(frame===20||frame===51){
   assert.ok(low[0]<-14.48&&low[1]>=.780&&low[1]<.80,'fingers off the paper at '+view.lineAge);
   trace.push(low[2]);
  }
 }
 assert.ok(trace[1]-trace[0]>.08);
});
