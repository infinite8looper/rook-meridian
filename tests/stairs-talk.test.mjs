import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {game} from '../scripts/game-vm.mjs';
import {anchoredCastTrace} from '../scripts/play/cast-bone-audit.mjs';

function stairs(){
 const run=game();
 for(const role of ['rook','kade'])run('motorCast').install(role,new Uint8Array(readFileSync(run('motorCast').path(role))));
 for(const role of ['witness','lonner','officer','kez'])run('storyCast').install(role,new Uint8Array(gunzipSync(readFileSync(run('storyCast').path(role)))));
 return run;
}
const take=(run,speaker,line)=>{
 const clip=run('VoiceBank').clips[run('VoiceBank').key(line,speaker)];
 return run('ashbyPhones')[clip]||run('apronPhones')[clip];
};
const at=(m,p)=>[0,4,8].map(i=>m[i]*p[0]+m[i+1]*p[1]+m[i+2]*p[2]+m[i+3]);
const span=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const visits=run=>[
 ['pad',run('ashbyRooms.pad.slice(0,4)')],
 ...['faces','windows'].map(q=>['after',run(`p=newPilot('classic');p.ashbyQuestion='${q}';ashbyDialogue('after').filter(([,line])=>!ashbyProp('after',line))`)]),
 ['witness',run('ashbyRooms.witness.slice(0,3)')],
 ['kez',run("[...departureTalk.witness,...['ledgerQuestion','ledgerAnswer','buyerQuestion','buyerAnswer','milo'].map(key=>departureTalk[key])]")],
 ['officer',run('departureTalk.officer')]
];

test('everyone at the stairs keeps fixed bones, planted feet and smooth hands through every recording',()=>{
 const run=stairs(),scene=run('stairsTalk'),cast=run('motorCast'),device={castRig:true,mesh(){}};
 for(const [room,lines] of visits(run)){
  const traces=new Map();
  let view,frames=0;
  for(const [speaker,line] of lines){
   view=scene.open(room,speaker,line,view);
   const seconds=take(run,speaker,line).seconds,last=new Map();
   for(let i=0;i<=(seconds+3)*30;i++){
    const {cast:people}=scene.party(view);
    assert.deepEqual(Array.from(people,a=>a.role),Array.from(scene.present(view)));
    for(const a of people){
     cast.draw(a,view.clock,device);
     const m=a.fitted,where=a.role+' in "'+line.slice(0,24)+'" at '+view.lineAge.toFixed(2);
     // Somebody who leaves and comes back is measured through each appearance.
     const stints=traces.get(a.role)||[];traces.set(a.role,stints);
     if(stints.at(-1)?.next!==frames)stints.push({trace:anchoredCastTrace(m,a.role,30),start:frames});
     const stint=stints.at(-1);stint.trace.sample(frames-stint.start);stint.next=frames+1;
     const root=a.frame||run('V').basis(a.yaw),local=q=>root.map(axis=>axis.reduce((sum,v,k)=>sum+v*(q[k]-a.pos[k]),0));
     for(const [k,{side,s,e,w,a:foot}] of m.bones.entries()){
      const b=k?8:2,wrist=at(m.frames[b+2],w);
      assert.ok(span(at(m.frames[b+5],foot),local(a.feet[k]))<1e-6,where+' lifted a foot');
      assert.ok(span(wrist,local(a.hands(side).wrist))<.03,where+' could not reach '+span(wrist,local(a.hands(side).wrist)).toFixed(3));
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
  for(const [role,stints] of traces){
   const reports=stints.map(({trace})=>trace.result());
   for(const report of reports)assert.ok(report.maxGap<=1e-6&&report.maxSocketGap<=1e-6,role+' '+JSON.stringify(report));
   assert.ok(Math.max(...reports.map(report=>report.maxHeadTurnDeg))>4,role+' should respond to the conversation');
  }
 }
});

test('each acted line at the stairs has its recording, mouth timing and cues inside the take',()=>{
 const run=stairs(),scene=run('stairsTalk'),{clips}=run('VoiceBank');
 const lines=visits(run).flatMap(([,rows])=>Array.from(rows));
 assert.deepEqual(new Set(Object.keys(scene.cues)),new Set(lines.map(([,line])=>line)));
 for(const [speaker,line] of lines){
  const clip=clips[run('VoiceBank').key(line,speaker)],timing=take(run,speaker,line),cue=scene.cues[line];
  assert.ok(existsSync(clip));
  assert.equal(createHash('sha256').update(readFileSync(clip)).digest('hex'),timing.hash);
  assert.ok(run('hearthSpeech')[run('VoiceBank').key(line,speaker)],line+' needs its loudness');
  for(const [,phone] of timing.phones)assert.ok(run('senetPhoneFamily')[phone],line+' needs a mouth shape for '+phone);
  for(const kind of ['nod','brow','smile','lean'])for(const rows of Object.values(cue[kind]||{}))
   for(const [a,b,c,d] of rows)assert.ok(a<b&&b<=c&&c<d&&a<timing.seconds,line);
  for(const [,,,[a,b,c,d]] of cue.pose||[])assert.ok(a<b&&b<=c&&c<d&&a<timing.seconds,line);
 }
});

test('fingers close at their own joints without changing length',()=>{
 const run=stairs(),talk=run('stairsTalk'),hands=run('handPose');
 for(const [role,stage] of [['rook','talk'],['witness','witness'],['lonner','talk'],['officer','apron'],['kez','care'],['kez','kez'],['rook','care'],['rook','offered']]){
  const m=talk.model(role,stage);
  assert.ok(m.xyz.every(Number.isFinite),role);
 }
 const joints=run("storyCast.get('witness').meta.hands.right"),bend={thumb:[.3,.3,.2],index:[.9,1,.5],middle:[.9,1,.5],ring:[.9,1,.5],little:[.9,1,.5]};
 const closed=hands.landmarks(joints,bend);
 for(let f=0;f<5;f++)for(let i=1;i<4;i++){
  const a=4*f+i;
  assert.ok(Math.abs(span(joints[a],joints[a+1])-span(closed[a],closed[a+1]))<1e-9);
 }
 assert.ok(span(closed[8],closed[0])<span(joints[8],joints[0])-.03,'a closed index finger comes back toward the palm');
});

test('the stairs scenes give way to the paper and the lift, and stop at the concourse',()=>{
 const run=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=1;p.port='Manhattan';spawnLocal();startMission('story',1);p.mission.ashby={room:'pad',line:0};ashbyAction('open')`);
 assert.ok(run("ashbyStage.scene===stairsTalk&&ashbyStage.room==='pad'&&!ashbyInsert"));
 run("ashbyStage.clock=5;ashbyAction('next')");
 assert.ok(run('ashbyStage.clock===5&&ashbyStage.lineAge===0'));
 run("ashbyAction('next');ashbyAction('next');ashbyAction('next')");
 assert.ok(run("!ashbyStage&&ashbyInsert.id==='manifest'"));
 run("ashbyAction('windows')");
 assert.ok(run("ashbyStage.room==='after'&&ashbyStage.line===ashbyQuestions.windows.ask"));
 run("ashbyAction('next');ashbyAction('next')");
 assert.ok(run("!ashbyStage&&ashbyInsert.id==='lift'"));
 run("ashbyAction('next')");
 assert.deepEqual(Array.from(run('stairsTalk.present(ashbyStage)')),['rook']);
 run("ashbyAction('follow')");
 assert.ok(run("ashbyStage.room==='witness'&&!ashbyStage.from"));
 run("ashbyAction('next');ashbyAction('next');ashbyAction('next')");
 assert.ok(run("!ashbyStage&&ashbyInsert.id==='mark'"));
 run("p.mission.ashby.line=1;showAshbyRoom();stationPage('concourse')");
 assert.ok(run('!ashbyStage'));
});

test('Kez goes down with the stone, and only Rook picks it up',()=>{
 const run=stairs(),scene=run('stairsTalk'),lines=run('departureTalk.officer'),at=(i,t)=>{
  const view=scene.open('officer',...lines[i],null);view.lineAge=t;return scene.party(view);
 };
 assert.deepEqual(Array.from(at(1,1).stone),['kez','right']);
 assert.equal(at(5,1).stone,null);
 assert.equal(at(6,1).stone,null);
 assert.deepEqual(Array.from(at(6,5).stone),['rook','left']);
 for(let i=4;i<9;i++){
  const {cast}=at(i,2),kez=cast.find(a=>a.role==='kez');
  assert.ok(!cast.some(a=>a.role==='officer'),'the officer has gone by line '+i);
  assert.equal(kez.closed,1);
  // Flat on the deck, with his chest to the sky and the frame still a rotation.
  const [x,y,z]=kez.frame,V=run('V');
  assert.ok(Math.abs(y[1])<1e-9&&z[1]>.999&&V.dot(V.cross(x,y),z)>.999);
 }
 assert.ok(at(1,.5).cast.find(a=>a.role==='kez').closed<.1,'he still sees Rook at first');
});

test('the apron plays from Kade leaving to the last line without a painting',()=>{
 const run=stairs(),scene=run('stairsTalk'),set=run('serviceStairs');
 for(const [room,lines] of visits(run).slice(-2))for(const [speaker,line] of lines){
  assert.ok(scene.acted(line),line);
  const {shot}=scene.cues[line];
  for(const name of typeof shot==='string'?[shot]:shot.map(([key])=>key))assert.ok(set.apronViews[name],room+' '+name);
 }
});
