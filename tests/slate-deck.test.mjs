import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/game-vm.mjs';
import {anchoredCastTrace} from '../scripts/play/cast-bone-audit.mjs';

function deck(){
 const run=game(),cast=run('motorCast');
 run(`p=newPilot('classic');p.chapter=1;p.system='New York';p.ashbyQuestion='windows';
  p.mission={source:'story',index:1,step:ClassicStory[1].steps.length-1,system:p.system,n:0,ashbyRevision:9,advancePaid:1000,prisoner:true,slateDispatch:true,transport:{reports:[]}};
  spawnLocal();Art.image=()=>({width:2048,height:2048});
  Object.defineProperty(renderer,'presentingStory',Object.getOwnPropertyDescriptor(SpaceRenderer.prototype,'presentingStory'))`);
 for(const role of run('slateDeck.cast'))cast.install(role,readFileSync(cast.path(role)));
 run('dockAt(receivingShip())');
 return {run,cast};
}
// Advance the real scene clock one frame, then draw what the game loop draws.
const frame=dt=>`cinema.age+=${dt};cinema.shotAge=(cinema.shotAge||0)+${dt};cinema.deckAge+=${dt};
 if(cinema.frames[cinema.index].shot==='deck')renderCustodyDeck();else if(!custodyReceiptCue())renderCustodyDeck();`;

test('every line on the receiving deck keeps its recording and has a jaw track for the people present',()=>{
 const {run}=deck();
 const frames=run('cinema.frames.map(f=>({...f}))');
 assert.equal(frames.length,19);
 for(const {speaker,line} of frames){
  const key=run(`VoiceBank.key(${JSON.stringify(line)},${JSON.stringify(speaker)})`);
  assert.ok(run('VoiceBank.clips')[key],'No recording for '+line);
  if(speaker==='Kade'||speaker==='Elias Rook')assert.ok(run('hearthSpeech')[key]?.seconds>.5,'No jaw track for '+line);
 }
});

test('the party and the two speakers keep every bone length, and no standing foot leaves the deck',t=>{
 const {run,cast}=deck(),rigs={},seen=new Set();
 let worst=0,lift=0,last={};
 for(const role of run('slateDeck.cast'))rigs[role]=[anchoredCastTrace(cast.standing(role),role,60),0];
 run(`globalThis.drawn=[];const draw=motorCast.draw;motorCast.draw=(actor,clock,r)=>{const done=draw(actor,clock,{castRig:true,mesh(){}});drawn.push(actor);return done}`);
 const lines=run('cinema.frames.length');
 for(let i=0;i<lines;i++){
  // Hold the last deck line past the pressure check. Skip through the rest.
  const steps=run('cinema.frames[cinema.index].holdDeckUntil')?1180:130;
  for(let k=0;k<steps;k++){
   run('drawn.length=0;'+frame(1/60));
   const cue=run('p.mission.transferDeck.setup'),now=run('cinema.deckAge');
   for(const actor of run('drawn')){
    const rig=rigs[actor.role];rig[0].sample(rig[1]++);seen.add(actor.role);
    for(const {side,w,a} of actor.fitted.bones){
     const j=side<0?2:8,put=(n,p)=>{const f=actor.fitted.frames[n];return [0,4,8].map(q=>f[q]*p[0]+f[q+1]*p[1]+f[q+2]*p[2]+f[q+3])};
     if(actor.along==null)lift=Math.max(lift,Math.abs(put(j+5,a)[1]-a[1]));
     const at=put(j+2,w),key=actor.role+side;
     // The gauge insert hides everybody for five seconds.
     if(last[key]?.cue===cue&&now-last[key].now<.02&&actor.role!=='port-watch'){
      const speed=60*Math.hypot(...at.map((v,n)=>v-last[key].at[n]));
      worst=Math.max(worst,speed);assert.ok(speed<3.2,`${actor.role} wrist jumps at ${speed} m/s on line ${i}`);
     }
     last[key]={at,cue,now};
    }
   }
  }
  if(i+1<lines)run('advanceScene()');
 }
 assert.equal(seen.size,5);
 for(const [role,[rig]] of Object.entries(rigs)){
  const report=rig.result();
  assert.equal(report.segments.length,10);assert.ok(report.maxError<1e-5&&report.maxSocketGap<1e-5,role+JSON.stringify([report.maxError,report.maxSocketGap]));
 }
 assert.ok(lift<.001,'A standing foot floats '+lift+' m');
 t.diagnostic('fastest wrist '+worst.toFixed(2)+' m/s');
});

test('the medic holds the push bar while the trolley moves, and the port watch stays on the hatch',()=>{
 const {run,cast}=deck(),grip=run('Landmarks.custodyCart().grip');
 for(const time of [3,8,18,24]){
  run(`cinema.index=cinema.frames.findIndex(f=>f.shot==='${time>20?'receipt':'deck'}');cinema.deckAge=${time};`);
  const {z}=run(`slateDeck.party(${time},${time>20?20:null})`);
  const people=run(`slateDeck.stage(cinema.frames[cinema.index],slateDeck.party(${time},${time>20?20:null}),${time},1,${time},true).people`);
  const medic=people.find(a=>a.role==='medic');medic.fitted=cast.standing('medic');medic.jaw=0;
  cast.draw(medic,time,{castRig:true,mesh(){}});
  for(const {side,w} of medic.fitted.bones){
   const f=medic.fitted.frames[(side<0?2:8)+2],at=[0,4,8].map(k=>f[k]*w[0]+f[k+1]*w[1]+f[k+2]*w[2]+f[k+3]);
   const gap=Math.hypot(at[0]-side*grip.x,at[1]-grip.y,at[2]+medic.pos[2]-z-grip.z);
   assert.ok(gap<.19,`Wrist ${gap} m from the bar at ${time}`);
  }
 }
 const post=run('slateDeck.sentry(slateDeck.party(60,20))');
 assert.ok(post.pos[2]<19&&Math.abs(Math.cos(post.yaw)+1)<.05,'The sentry faces the deck');
 assert.ok(run('slateDeck.party(60,20).z')>31,'The pod has reached sickbay');
});

test('a reload keeps the party on its mark and the signed case on the bench',()=>{
 const {run}=deck();
 run(`while(cinema.frames[cinema.index].deckKey!=='ward')advanceScene();cinema.deckAge=31;cinema.age=2;cinema.shotAge=9;${frame(0)}saveCustodyDeck();`);
 const before=run('JSON.stringify(p.mission.transferDeck)');
 assert.ok(run('p.mission.custodySigned&&p.mission.transferDeck.leaveAt===22'));
 run(`const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');Art.image=()=>({width:2048,height:2048});${frame(0)}`);
 assert.equal(run('JSON.stringify(p.mission.transferDeck)'),before);
});

test('the painting holds the frame only until the people and materials arrive',()=>{
 const {run}=deck();
 run(`globalThis.shown=[];renderer.storyFrame=file=>shown.push(file);renderer.mesh=key=>shown.push(key);
  const image=Art.image;Art.image=()=>null;renderCustodyDeck()`);
 assert.deepEqual([...run('shown')],['art/slate-receiving-deck.webp']);
 run(`shown.length=0;Art.image=image;renderCustodyDeck()`);
 assert.ok(run(`shown.length>20&&!shown.includes('art/slate-receiving-deck.webp')`));
});
