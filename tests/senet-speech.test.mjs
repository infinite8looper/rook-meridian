import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

test('aligned Senet consonants, vowels and pauses belong to the installed recording',()=>{
 const {run}=game();
 const [clip,hash,seconds]=run('[senetDoorRecording,senetDoorClipHash,senetDoorSeconds]');
 assert.equal(createHash('sha256').update(readFileSync(clip)).digest('hex'),hash);
 assert.equal(seconds,8.16);
 run("const take=hearthSpeech[VoiceBank.key(quillTalk.shopClear[1],quillTalk.shopClear[0])];const face=t=>senetDoorPerformance(t,take)");
 assert.equal(run('face(.26).jaw'),0);
 assert.ok(run('face(.60).round>.9&&face(.71).jaw>.36'));
 assert.ok(run('face(2.72).jaw===0&&face(2.72).press>.6')); // final M in tram
 assert.ok(run('face(3.02).press===0&&face(3.02).jaw===0')); // sentence break
 assert.ok(run('face(3.84).bite>.8&&face(4.25).press>.65')); // F in left, P in apron
 assert.ok(run('face(4.947).tongue>.80&&face(5.15).press>.6')); // voiced TH, M
 assert.ok(run('face(1.19).blink>.99&&face(5.42).blink>.99&&face(5.78).blink===0'));
 assert.ok(run('face(8.161).jaw===0&&face(8.161).spread===0'));
});

test('fitted actions spread and round the lips, blink the lids and release to the exact neutral mesh',()=>{
 const {run}=game();
 const metrics=run(`(()=>{
  const mesh=Landmarks.deckHead('senet'),skin=new DeckJointSkin(mesh),rotation=[0,0,0,1];
  const neutral={jaw:0,round:0,spread:0,press:0,bite:0,tongue:0,blink:0};
  const near=(x,y,z)=>{
   let at=0,best=Infinity;
   for(let i=0;i<hearthHeadFaces.length*3;i+=3){
    const d=Math.hypot(mesh.p[i]-x,mesh.p[i+1]-y,mesh.p[i+2]-z);
    if(d<best){best=d;at=i}
   }return at;
  };
  const lip=near(.025,.066,.112);
  const offset=(channel,at,axis)=>{
   const posed=skin.pose(rotation,1,{...neutral,[channel]:1});return posed.p[at+axis]-mesh.p[at+axis];
  };
  const roundForward=offset('round',lip,2),roundWidth=offset('round',lip,0),spreadWidth=offset('spread',lip,0);
  skin.pose(rotation,0);
  let upperLid=0;
  const blink=skin.pose(rotation,1,{...neutral,blink:1}).p;
  for(let i=0;i<3*hearthHeadFaces.length;i+=3)if(mesh.p[i+1]>.122&&mesh.p[i+1]<.17)
    upperLid=Math.max(upperLid,mesh.p[i+1]-blink[i+1]);
  const relaxed=skin.pose(rotation,0).p;
  let drift=0;
  for(let i=0;i<relaxed.length;i++)drift=Math.max(drift,Math.abs(relaxed[i]-mesh.p[i]));
  return {roundForward,roundWidth,spreadWidth,upperLid,drift};
 })()`);
 assert.ok(metrics.roundForward>.004&&metrics.roundWidth<-.002&&metrics.spreadWidth>.0005,JSON.stringify(metrics));
 assert.ok(metrics.upperLid>.007&&metrics.drift<1e-6,JSON.stringify(metrics));
});

test('the speaking actor uses the playing take clock, restores the audio offset and finishes the silent cue',()=>{
 const {run}=game();run(`p=newPilot('classic');Object.assign(p,{system:'Leeds',port:'Leeds',chapter:4,senetPanels:'aboard'});
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.quillRoom==='shop'),n:0,system:p.system,quillRevision:1,wickPassage:true};
 mountViewer=()=>{counter.view=null};spawnLocal();showExpeditionRoom();
 for(let i=0;i<tobinHomeLines.indexOf('shopClear');i++)expeditionRoomAction('next');
 let actors={},spokenOffset=null;
 renderer.mesh=(key,build,pos,scale,axes,material)=>{if(key.startsWith('arrival head '))actors[key.slice(13)]=material};
 const visit=p.mission.shopVisit;
 AudioDeck.recordedTime=()=>2.72;visit.age=2.42;renderTobinHome(0);
 const atAudio=actors.senet.performance.press;
 // The recording advances between the last drawing and a manual save.
 AudioDeck.recordedTime=()=>3.02;save();
 AudioDeck.recordedTime=()=>null;
 AudioDeck.speak=(words,actor,offset)=>{spokenOffset=offset};
 startPilot('classic');
 const restored=spokenOffset;
 const atScene=actors.senet.performance.press;
 const cameraAge=p.mission.shopVisit.age;
 p.mission.shopVisit.age=8.10;updateTobinHome(.030);const before=tobinHomeLines[p.mission.quillLine];
 updateTobinHome(.040);const after=tobinHomeLines[p.mission.quillLine];`);
 assert.ok(run('atAudio>.6&&atScene<.1'));
 assert.equal(run('restored'),3.02);
 assert.equal(run('cameraAge'),2.42);
 assert.equal(run('p.mission.shopVisit.speechLead'),undefined);
 assert.equal(run("Object.values(actors).filter(actor=>actor.performance).length"),0);
 assert.equal(run('before'),'shopClear');assert.equal(run('after'),'intro');
});

test('listeners at the door react at different words while Senet keeps both boots planted',()=>{
 const {run}=game();
 const result=run(`(()=>{
  p=newPilot('classic');Object.assign(p,{system:'Leeds',port:'Leeds',chapter:4,senetPanels:'aboard'});
  p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.quillRoom==='shop'),n:0,system:p.system,quillRevision:1,wickPassage:true};
  mountViewer=()=>{counter.view=null};spawnLocal();showExpeditionRoom();
  for(let i=0;i<tobinHomeLines.indexOf('shopClear');i++)expeditionRoomAction('next');
  const feet={},heads={};
  renderer.mesh=(key,build,pos,scale,axes)=>{
   if(key.startsWith('arrival boot senet'))feet[key]=pos;
   if(key.startsWith('arrival head '))heads[key.slice(13)]=axes[2];
  };
  const pose=time=>{
   AudioDeck.recordedTime=()=>time;
   renderTobinHome(0);
   return {...heads,boots:Object.values(feet)};
  };
  const first=pose(0),tram=pose(2.6),left=pose(3.6),apron=pose(4.9),last=pose(8.15);
  const moved=(a,b,key)=>dist(a[key],b[key]);
  const drift=Math.max(...[tram,left,apron,last].flatMap(s=>s.boots.map((boot,i)=>dist(boot,first.boots[i]))));
  return {boots:first.boots.length,spread:dist(...first.boots),drift,kade:moved(first,tram,'kade'),
   tobin:moved(tram,left,'tobin'),rookDip:left.rook[1]-apron.rook[1],
   reset:Math.max(...['kade','tobin','rook'].map(k=>moved(first,last,k)))};
 })()`);
 assert.equal(result.boots,2);
 assert.ok(result.spread>.20&&result.spread<.32&&result.drift<1e-6,JSON.stringify(result));
 assert.ok(result.kade>.1&&result.tobin>.1&&result.rookDip>Math.sin(4*Math.PI/180),JSON.stringify(result));
 assert.ok(result.reset<.001,JSON.stringify(result));
});

test('the fitted coat keeps both load straps and their metalwork separate from the surveyed quay',()=>{
 const {run}=game();
 const result=run(`(()=>{
  const coat=Landmarks.hearthCoat('senet'),yard=Landmarks.tobinReceivingQuay();
  const valid=m=>m.p.length===m.n.length&&m.e.length*3===m.p.length&&
   [m.p,m.n,m.e].every(v=>v.every(Number.isFinite));
  const hardware=[0,0];
  for(let i=0;i<coat.e.length;i++)if(coat.e[i]===-11&&coat.p[3*i+1]>1.20){
   hardware[Number(coat.p[3*i]>0)]++;
  }
  const sleeves=[-1,1].map(side=>Landmarks.hearthSleeve('sleeve','senet',side));
  const dry=[Landmarks.hearthSleeve('forearm','senet',1),yard];
  return {valid:[coat,yard,...sleeves].every(valid),hardware,
   rain:coat.rainBeads&&sleeves.every(m=>m.rainBeads)&&dry.every(m=>!m.rainBeads),
   mapped:yard.uv.length*3===yard.p.length*2&&yard.uv.every(v=>Number.isFinite(v)&&v>=0&&v<=1)};
 })()`);
 assert.ok(result.valid&&result.mapped&&result.rain,JSON.stringify(result));
 assert.ok(result.hardware.every(n=>n>0));
});
