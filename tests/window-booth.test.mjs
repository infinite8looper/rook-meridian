import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {game} from '../scripts/game-vm.mjs';
import {anchoredCastTrace} from '../scripts/play/cast-bone-audit.mjs';

test('the painted booth stays textured up to the left edge on Canvas',()=>{
 const run=game();
 const sheets=run(`(()=>{
  const out=[];
  Object.assign(renderer,{begin(){},finish(){},mesh(key,make){
   if(/^Hearth booth (room|table) /.test(key))out.push(make());
  }});
  boothPainting.render(boothPainting.lens,0,()=>{});
  return out;
 })()`);
 assert.equal(sheets.length,2);
 for(const {p,uv} of sheets){
  assert.equal(uv.length,p.length/3*2);
  assert.ok(uv.includes(0));
  assert.ok(uv.every(value=>value>=0&&value<=1));
 }
});

function table(){
 const run=game();
 run('hearthSeated').install(gunzipSync(readFileSync(run('hearthSeated.path'))),b=>new TextDecoder().decode(b));
 run('storyCast').install('ward',new Uint8Array(gunzipSync(readFileSync(run("storyCast.path('ward')")))));
 return run;
}
const take=(run,speaker,line)=>{
 const clip=run('VoiceBank').clips[run('VoiceBank').key(line,speaker)];
 return ['ashbyPhones','hearthBoothPhones','reunionPhones'].map(name=>run(name)[clip]).find(Boolean);
};
const versions=[[null,null],['lonner','warn'],['ship','iona'],[null,'crew']];
const at=(m,p)=>[0,4,8].map(i=>m[i]*p[0]+m[i+1]*p[1]+m[i+2]*p[2]+m[i+3]);
const span=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));

test('every person at the table keeps fixed bones and reaches each contact through every recording',()=>{
 const run=table(),scene=run('windowBooth'),cast=run('motorCast');
 const device={castRig:true,mesh(){}};
 let frames=0;
 // Lines common to several pilots only need one pass at each junction.
 const seen=new Set();
 const visits=versions.map(([concern,ward])=>[run(`p=newPilot('classic');p.ashbyOldOrder=false;p.hearthConcern=${JSON.stringify(concern)};p.wardReply=${JSON.stringify(ward)};
   ashbyDialogue('bar').filter(([,line])=>!ashbyProp('bar',line))`),false]);
 visits.push([run(`[...hearthMeetings.bar.slice(1),hearthCounterLines.concern,...Object.values(hearthConcerns).flatMap(c=>[['Elias Rook',c.ask],['Kade',c.answer]])]`),false]);
 visits.push([run(`['toast','change','window','neither','wardBar','medal','glance'].map(key=>sphereTalk[key])`),true]);
 for(const [lines,reunion] of visits){
  const traces=new Map();
  let view;
  for(const [speaker,line] of lines){
   const junction=(view?.line||'')+'|'+line;
   view=scene.open(speaker,line,lines,view,reunion);
   if(seen.has(junction)){view.lineAge=20;view.turnAge=20;scene.party(view);continue}
   seen.add(junction);
   const seconds=take(run,speaker,line)?.seconds??6.5; // Marr speaks from his counter, out of shot
   const last=new Map();
   for(let i=0;i<=(seconds+3)*30;i++){
    const {cast:people}=scene.party(view);
    assert.deepEqual(Array.from(people,a=>a.role),view.ward?['rook','kade','ward']:['rook','kade']);
    for(const a of people){
     a.eye=[-16.2,1.2,20];cast.draw(a,view.clock,device);
     const m=a.fitted,where=a.role+' in "'+line.slice(0,24)+'" at '+view.lineAge.toFixed(2);
     if(!traces.has(a.role))traces.set(a.role,anchoredCastTrace(m,a.role,30));
     traces.get(a.role).sample(frames);
     const root=run('V').basis(a.yaw),local=q=>root.map(axis=>axis.reduce((sum,v,k)=>sum+v*(q[k]-a.pos[k]),0));
     for(const [k,{s,e,w,h,a:foot}] of m.bones.entries()){
      const b=k?8:2,arm=a.marks.arms[k],wrist=at(m.frames[b+2],w);
      assert.ok(span(at(m.frames[b+5],foot),local(a.feet[k]))<1e-6,where+' lifted a foot');
      if(arm.contactPad&&arm.pad)assert.ok(span(at(m.frames[b+2],arm.contactPad),local(arm.pad))<.002,where+' missed the case or table');
      else if(arm.wrist){
       const goal=local(arm.wrist);
       assert.ok(Math.hypot(wrist[0]-goal[0],wrist[2]-goal[2])<.004,where+' slid a planted hand');
      }
      // An elbow never folds back through the straight arm.
      assert.ok(span(at(m.frames[b],s),wrist)<span(s,e)+span(e,w)-.001,where+' locked an elbow');
      const key=a.role+k,previous=last.get(key);
      if(previous)assert.ok(span(previous,wrist)<.075,where+' jumped '+span(previous,wrist).toFixed(3)+' m');
      last.set(key,wrist);
     }
     const gaze=[2,6,10].map(j=>m.frames[1][j]),old=last.get(a.role);
     if(old)assert.ok(2*Math.asin(span(gaze,old)/2)<.16,where+' snapped its head');
     last.set(a.role,gaze);
    }
    frames++;view.clock+=1/30;view.lineAge+=1/30;view.turnAge+=1/30;
   }
  }
  for(const [role,trace] of traces){
   if(trace.trace.frames.length<90)continue;
   const report=trace.result();
   assert.ok(report.maxGap<=1e-6&&report.maxSocketGap<=1e-6,role+' '+JSON.stringify(report));
   assert.ok(report.maxHeadTurnDeg>4,role+' should respond to the conversation');
  }
 }
 assert.ok(frames>1500);
});

test('each acted line has its installed recording, mouth timing and cues',()=>{
 const run=table(),scene=run('windowBooth'),{clips}=run('VoiceBank');
 const lines=run(`[...ashbyRooms.bar.slice(0,4),...Object.values(hearthConcerns).map(c=>['Kade',c.callback]),...Object.values(wardReplies).map(w=>['Ward',w.callback]),
  ...hearthMeetings.bar.slice(1),hearthCounterLines.concern,...Object.values(hearthConcerns).flatMap(c=>[['Elias Rook',c.ask],['Kade',c.answer]]),
  ...['change','window','neither','wardBar','medal','glance'].map(key=>sphereTalk[key])]`);
 for(const [speaker,line] of lines){
  const clip=clips[run('VoiceBank').key(line,speaker)],timing=take(run,speaker,line);
  assert.ok(existsSync(clip));
  assert.equal(createHash('sha256').update(readFileSync(clip)).digest('hex'),timing.hash);
  assert.ok(scene.cues[line],line);
  for(const [,phone] of timing.phones)assert.ok(run('senetPhoneFamily')[phone],line+' needs a mouth shape for '+phone);
  for(const kind of ['nod','brow','smile','lean','hand'])for(const rows of Object.values(scene.cues[line][kind]||{}))
   for(const [a,b,c,d] of rows)assert.ok(a<b&&b<=c&&c<d&&a<timing.seconds,line);
 }
});

test('the table keeps its clock between lines and gives way to the case close-ups',()=>{
 const run=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=1;p.port='Manhattan';p.wardReply='warn';spawnLocal();startMission('story',1);ashbyAction('open')`);
 assert.ok(run("ashbyStage.scene===windowBooth&&!ashbyInsert&&!ashbyStage.ward"));
 run("ashbyStage.clock=5;ashbyAction('next')");
 assert.ok(run("ashbyStage.clock===5&&ashbyStage.lineAge===0"));
 run("while(!ashbyStage.ward)ashbyAction('next')");
 assert.ok(run("ashbyStage.entrance&&ashbyStage.line===ashbyRooms.bar[3][1]"));
 run("ashbyAction('next')");
 assert.ok(run("ashbyStage.ward&&!ashbyStage.entrance&&ashbyStage.line===wardReplies.warn.callback"));
 run("ashbyAction('next')");
 assert.ok(run("!ashbyStage&&ashbyInsert.id==='scan'"));
 run("ashbyAction('later')");
 assert.ok(run("!ashbyStage&&!ashbyInsert"));
 run("startMission('story',1);p.mission.ashby.line=0;showAshbyRoom();stationPage('concourse')");
 assert.ok(run("!ashbyStage"));
});

test('the first meeting stays at the table through the question, its answer and a look outside',()=>{
 const run=table();
 run("AudioDeck.unlock=()=>{};p=newPilot('classic');spawnLocal();beginHearthRecruitment();p.recruitment.barPlace='booth';p.recruitment.bar=1;Object.assign(renderer,{presentingStory:true,storyFrame:SpaceRenderer.prototype.storyFrame,begin(){},mesh(){}});stationPage('bar')");
 const act=()=>run('hearthBarVisit.act');
 assert.ok(act().line===run('hearthMeetings.bar[1][1]')&&!act().company&&!act().ward);
 run("hearthBarVisit.clock=6;renderHearthBar(.1);doAction('hearth:next')");
 assert.ok(act().line===run('hearthMeetings.bar[2][1]'));
 run("while(p.recruitment.bar<hearthMeetings.bar.length)doAction('hearth:next')");
 assert.equal(act().line,run('hearthCounterLines.concern[1]'));
 run("doAction('hearth:lonner');renderHearthBar(.1)");
 assert.equal(act().line,run('hearthBarVisit.line'));
 run("doAction('hearth:window');renderHearthBar(.1);doAction('hearth:window');renderHearthBar(.1)");
 assert.equal(act().line,run('hearthBarVisit.line'));
});
