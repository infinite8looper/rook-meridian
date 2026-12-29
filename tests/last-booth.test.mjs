import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {game} from '../scripts/game-vm.mjs';
import {anchoredCastTrace} from '../scripts/play/cast-bone-audit.mjs';

function table(orrel=true){
 const run=game();
 run('hearthSeated').install(gunzipSync(readFileSync(run('hearthSeated.path'))),b=>new TextDecoder().decode(b));
 if(orrel)run('storyCast').install('orrel',new Uint8Array(gunzipSync(readFileSync(run("storyCast.path('orrel')")))));
 return run;
}
const at=(m,p)=>[0,4,8].map(i=>m[i]*p[0]+m[i+1]*p[1]+m[i+2]*p[2]+m[i+3]);
const span=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));

const talk=['coat','recovery','terms','keep','replyKeep','later','replyLater'];
// Play one answer through, or stop each line early, and call back every frame.
function play(run,keys,seconds,frame,hz=30){
 const scene=run('lastBooth');let view=null;
 for(const key of keys){
  const [speaker,line]=run('sphereTalk.'+key);view=scene.open(speaker,line,view);
  for(let i=0;i<=seconds(key)*hz;i++){
   frame(scene.party(view),view,key);
   view.clock+=1/hz;view.lineAge+=1/hz;view.turnAge+=1/hz;
  }
 }
 return view;
}

test('Orrel and Rook keep fixed bones and planted feet through both answers, and every reach lands',()=>{
 for(const keys of [['coat','recovery','terms','keep','replyKeep'],['terms','later','replyLater']]){
  const run=table(),cast=run('motorCast'),V=run('V'),traces=new Map(),device={castRig:true,mesh(){}};
  let n=0;
  play(run,keys,key=>key==='terms'||key==='keep'?13:6,({cast:people},view,key)=>{
   assert.deepEqual(Array.from(people,a=>a.role),['rook','orrel']);
   for(const a of people){
    a.eye=[-16.3,1.2,20.2];cast.draw(a,view.clock,device);
    const m=a.fitted;
    if(!traces.has(a.role))traces.set(a.role,anchoredCastTrace(m,a.role,30));
    traces.get(a.role).sample(n);
    const root=V.basis(a.yaw),local=q=>root.map(axis=>axis.reduce((sum,v,k)=>sum+v*(q[k]-a.pos[k]),0));
    for(const [k,{w,a:foot}] of m.bones.entries()){
     const b=k?8:2,goal=a.hands?.(k?1:-1)?.wrist||a.marks.arms[k].wrist,wrist=at(m.frames[b+2],w),when=a.role+' '+key+' '+view.lineAge.toFixed(2);
     assert.ok(span(at(m.frames[b+5],foot),local(a.feet[k]))<1e-6,when+' lifted a foot');
     const mark=local(goal);
     assert.ok(Math.hypot(wrist[0]-mark[0],wrist[2]-mark[2])<.004,when+' missed hand '+k);
    }
   }
   n++;
  });
  for(const trace of traces.values())trace.finish?.();
 }
});

test('each line has its installed recording, mouth timing and cues, and the smile waits for its words',()=>{
 const run=table(),phones=run('reunionPhones');
 for(const key of talk){
  const [speaker,line]=run('sphereTalk.'+key),id=run('VoiceBank').key(line,speaker),clip=run('VoiceBank').clips[id],take=phones[clip];
  assert.ok(run('lastBooth').cues[line],key+' has no cues');
  assert.equal(createHash('sha256').update(readFileSync(clip)).digest('hex'),take?.hash,key);
  assert.ok(run('hearthSpeech')[id]?.envelope.length>=take.seconds*20-1,key+' has no jaw');
 }
 // "nothing" starts at 3.83 seconds and "shoulders" ends at 5.85.
 play(run,['coat'],()=>6,({cast:[,orrel]},view)=>{
  if(view.lineAge<3.8)assert.equal(view.play.orrel.smile,0,'smiled early at '+view.lineAge.toFixed(2));
  if(view.lineAge>5.5)assert.ok(view.play.orrel.smile>.8);
 });
});

test('the card is laid down once, stays put, and matches the answer',()=>{
 const run=table(),place=run('lastBooth.place');
 const follow=(keys,seconds)=>{
  const seen=[];let last=null;
  play(run,keys,seconds,({card},view,key)=>{
   if(card&&last)assert.ok(span(card.pos,last)<.05,key+' card jumped at '+view.lineAge.toFixed(2));
   const state=!card?'none':span(card.pos,place)<1e-9?'table':'hand';
   if(seen.at(-1)?.[0]!==state)seen.push([state,key,view.lineAge]);
   last=card?.pos;
  });
  return seen;
 };
 const long=key=>key==='terms'||key==='keep'?11:6,states=rows=>rows.map(row=>row[0]);
 const kept=follow(['coat','recovery','terms','keep','replyKeep'],long);
 assert.deepEqual(states(kept),['none','hand','table','hand','none']);
 assert.deepEqual(kept.map(row=>row[1]),['coat','terms','terms','keep','keep']);
 const left=follow(['terms','later','replyLater'],long);
 assert.deepEqual(states(left),['none','hand','table']);
 // An answer given at once still sees the card laid down before it is taken.
 for(const skip of [.2,1.5,3,5.2,8]){
  assert.deepEqual(states(follow(['terms','keep','replyKeep'],key=>key==='replyKeep'?14:skip)),['none','hand','table','hand','none'],'skipped at '+skip);
  assert.deepEqual(states(follow(['terms','later','replyLater'],key=>key==='replyLater'?14:skip)),['none','hand','table'],'skipped at '+skip);
 }
 // A saved line opens on its own ending.
 for(const [key,state] of [['coat','none'],['recovery','none'],['keep','table'],['replyKeep','none'],['later','table'],['replyLater','table']])
  assert.equal(follow([key],()=>0)[0][0],state,'restored '+key);
});

test('two closer shots show the smile arrive and the card under his hand, above the caption',()=>{
 const run=table(),V=run('V');
 // The caption starts at 70% of the height on a phone and lower on a desktop.
 for(const [w,h] of [[1440,900],[667,375]]){
  run(`renderer.canvas={clientWidth:${w},clientHeight:${h}}`);
  const cuts=[];
  play(run,['coat','recovery','terms','keep','replyKeep'],key=>key==='terms'?10.5:6,({shot,camera,card,cast:[,orrel]},view,key)=>{
   const place=p=>{const d=V.sub(p,camera.eye),z=V.dot(d,camera.basis[2])*Math.tan(camera.fov/2);return [V.dot(d,camera.basis[0])/z*h/w,V.dot(d,camera.basis[1])/z]};
   const inside=(p,what)=>{const [a,b]=place(p);assert.ok(Math.abs(a)<.75&&b<.8&&b>-.3,`${what} at ${view.lineAge.toFixed(2)} of ${key}: ${a.toFixed(2)}, ${b.toFixed(2)}`)};
   if(cuts.at(-1)?.[0]!==shot)cuts.push([shot,key,view.lineAge]);
   if(shot==='face'){
    orrel.eye=camera.eye;run('motorCast').draw(orrel,view.clock,{castRig:true,mesh(){}});
    const mouth=at(orrel.fitted.frames[1],orrel.fitted.meta.joints['face-13']);
    inside(V.basis(orrel.yaw).reduce((sum,axis,k)=>V.add(sum,V.mul(axis,mouth[k])),orrel.pos),'his mouth');
   }
   if(shot==='card'){
    inside(card.pos,'the card');
    // "Would you mind" to "number" runs from 8.25 to 9.91 seconds.
    if(view.lineAge>8.2&&view.lineAge<9.9)assert.ok(span(orrel.marks.arms[1].wrist,card.pos)<.2,'his hand left the card at '+view.lineAge.toFixed(2));
   }
  });
  assert.deepEqual(cuts.map(([shot,key])=>shot+' '+key),['wide coat','face coat','wide recovery','card terms','wide keep']);
  // Each cut comes just before its words: "nothing" at 3.83 and "would" at 8.25.
  assert.ok(cuts[1][2]>3.2&&cuts[1][2]<3.83);assert.ok(cuts[3][2]>7.7&&cuts[3][2]<8.25);
 }
});

test('Orrel keeps still while Rook cannot',()=>{
 const run=table(),turn={rook:0,orrel:0},before={};
 play(run,talk.slice(0,2),()=>7,({cast:people})=>{
  for(const {role,marks} of people){
   const pose=[...marks.head,...marks.chest];
   if(before[role])turn[role]+=pose.reduce((sum,v,i)=>sum+Math.abs(v-before[role][i]),0);
   before[role]=pose;
  }
 });
 assert.ok(turn.rook>1.6*turn.orrel,JSON.stringify(turn));
});

test('the last booth waits for Orrel before it leaves the painting',()=>{
 const run=table(false);
 assert.equal(run('lastBooth.ready()'),false);
 assert.equal(run("storyCast.ready('orrel')"),false);
 // The earlier evenings at the same table still seat Kade.
 assert.deepEqual(Array.from(run("windowBooth.party(windowBooth.open('Kade',sphereTalk.window[1],[],null,false)).cast"),a=>a.role),['rook','kade']);
});

test('the lamp is the key light and the camera stays inside the painting at every size',()=>{
 const run=table(),V=run('V'),[speaker,line]=run('sphereTalk.coat'),[x,y,z]=run('lastBooth.lampAt');
 for(const [w,h] of [[1440,900],[1920,1080],[667,375],[844,390],[1024,768]]){
  run(`renderer.canvas={clientWidth:${w},clientHeight:${h}}`);
  for(const age of [0,5.9]){
   const view=run('lastBooth').open(speaker,line);view.lineAge=age;
   const {camera}=run('lastBooth').party(view,!age),[wall,,lamp]=camera.workLamps,k=Math.tan(camera.fov/2);
  assert.equal(camera.lateLamp,1);
  assert.ok(Math.hypot(lamp[0]-x,lamp[2]-z)<.15&&lamp[1]>y);
  assert.ok(lamp[3]<=1&&wall[3]<=1);
  // The corners of the view, on the painter's own lens.
  const lens=run('lookAt')(camera.eye,V.add(camera.eye,[1,-.0857,0]),.52),full=Math.tan(.26);
  for(const u of [-1,1])for(const v of [-1,1]){
   const ray=V.add(camera.basis[2],V.add(V.mul(camera.basis[0],u*k*w/h),V.mul(camera.basis[1],v*k))),[a,b,c]=lens.basis.map(axis=>V.dot(axis,ray));
   assert.ok(Math.abs(a/c)<=full*1672/941*1.035,w+' wide leaves the painting');
   assert.ok(Math.abs(b/c)<=full*1.035,h+' high leaves the painting');
  }
  }
 }
});

test('his reference sheets keep their recorded sources',()=>{
 const root=new URL('../',import.meta.url),dir=new URL('docs/reference/hearth-orrel/',root),guide=JSON.parse(readFileSync(new URL('guide.json',dir)));
 const hash=url=>createHash('sha256').update(readFileSync(url)).digest('hex');
 for(const made of [guide.plate,guide.card,guide.closeCard]){
  assert.equal(hash(new URL(made.file,root)),made.sha256);
  assert.equal(hash(new URL(made.references[0].file,root)),made.references[0].sha256);
 }
 for(const sheet of Object.values(guide.sheets)){
  assert.equal(hash(new URL(sheet.file,dir)),sheet.sha256);
  for(const source of sheet.references)assert.equal(hash(new URL(source.file,root)),source.sha256);
  assert.ok(sheet.prompt.length>200);
 }
});
