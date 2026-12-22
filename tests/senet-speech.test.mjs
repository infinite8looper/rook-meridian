import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

test('All three speakers use the installed counter and booth takes for both choices',()=>{
 const {run}=game();
 const lines=run(`[...hearthMeetings.bar,hearthCounterLines.concern,
   ...Object.values(hearthConcerns).flatMap(c=>[['Elias Rook',c.ask],['Kade',c.answer]])].map(([speaker,line])=>{
    const key=VoiceBank.key(line,speaker),clip=VoiceBank.clips[key];
    const {hash,seconds,phones}=hearthBoothPhones[clip];
    if(seconds!==hearthSpeech[key].seconds)throw Error('stale envelope '+line);
    for(const [index,[start,phone]] of phones.entries()){
      if(!senetPhoneFamily[phone]||start>=seconds*100||index&&phones[index-1][0]>=start)
        throw Error('check '+line+' at '+start);
    }
    return {clip,hash};
  })`);
 assert.equal(lines.length,11);
 for(const {clip,hash} of lines)assert.equal(createHash('sha256').update(readFileSync(clip)).digest('hex'),hash);
 run(`const boothSample=(i,t)=>hearthBarParty('booth',4,...hearthMeetings.bar[i],t,4).cast
  .filter(a=>a.boothPortrait).map(a=>a.performance)`);
 assert.ok(run('boothSample(2,.47)[1].press>.65&&boothSample(2,.47)[0].press===undefined'));
 assert.ok(run('boothSample(2,.77)[1].bite>.73&&boothSample(2,.93)[1].spread>.55'));
 assert.ok(run('boothSample(2,4.02)[1].brow>.7&&boothSample(2,1.65)[1].brow<.3'));
 assert.ok(run('boothSample(5,2.09)[0].jaw===0&&boothSample(5,2.32)[0].tongue>.80'));
 assert.ok(run('boothSample(5,2.71)[0].jaw===0&&boothSample(5,2.71)[0].press===0'));
 assert.ok(run('boothSample(5,5)[0].jaw===0&&boothSample(5,-.5)[0].spread===0'));
});

test('Marr closes on money and pilot, releases the vowels and blinks on the room clock',()=>{
 const {run}=game({startFree:false});
 const samples=run(`(()=>{
  const pose=(t,clock)=>hearthBarParty('counter',4+t,...hearthMeetings.bar[0],t,clock)
   .cast.find(a=>a.role==='bartender').performance;
  const skin=new DeckJointSkin(Landmarks.deckHead('bartender'));
  const relaxed=pose(2.26,4),shut=pose(2.26,5.04);
  const sample=p=>skin.pose([0,0,0,1],1,p).p;
  const base=sample(relaxed).slice(),closed=sample(shut);
  let down=0;
  for(let i=0;i<skin.rest.headFaces.length;i++){
   const j=i*3;
   if(boothEyeUV(skin.rest.uv,i*2)){
    if(closed[j+1]!==base[j+1])throw Error('moving eye globe');
   }else if(base[j+1]>.15&&base[j+1]<.164)down=Math.max(down,base[j+1]-closed[j+1]);
  }
  if(sample(relaxed).some((v,i)=>v!==base[i]))throw Error('blink did not release');
  return {down,relaxed,shut,seal:[pose(4.28,8),pose(6.74,8)],open:pose(7.48,8)};
 })()`);
 assert.ok(samples.down>.005&&samples.shut.blink===1&&samples.relaxed.blink===0);
 for(const p of samples.seal)assert.ok(p.jaw===0&&p.press>=.65&&p.lipRaise===0);
 assert.ok(samples.open.jaw>.5&&samples.open.lipRaise>.5);
});

test('Hearth vowels clear the fitted lip seal and return to a full closure',()=>{
 const {run}=game();
 const data=run(`(()=>{
  const open=[1,2].map((index,k)=>{
    const t=k===0?2.52:1.72;
    const party=hearthBarParty('booth',4+t,...hearthMeetings.bar[index],t,4+t);
    return party.cast.find(a=>a.role===(k===0?'rook':'kade')).performance.jaw;
  });
  const limits=Object.values(hearthBoothPhones).map(take=>{
    let peak=0,last=0;
    for(let i=0;i<=take.seconds*60;i++){
      const {jaw,lipRaise}=boothArticulation(take,i/60,1);
      if(!(lipRaise>=0&&lipRaise<=1))throw Error('lip lift outside fitted shape');
      if(!(jaw>=0&&jaw<=1))throw Error('jaw outside fitted shape');
      // A short glide after an M used to jump by a third of the
      // fitted range in one frame under a sustained envelope.
      if(Math.abs(last-jaw)>.265)throw Error('abrupt jaw change at frame '+i);
      last=jaw;
      peak=Math.max(peak,jaw);
    }
    return peak;
  });
  for(const consonant of ['M','B','P']){
    const take={seconds:1,phones:[[0,'AA'],[40,consonant],[55,'AE']]};
    const pose=boothArticulation(take,.46,1);
    if(pose.jaw!==0||pose.lipRaise!==0||pose.press<.65)throw Error(consonant+' lost seal');
  }
  return {open,limits};
 })()`);
 assert.equal(data.limits.length,11);
 assert.ok(data.limits.every(peak=>peak>.35));
 assert.ok(data.open.every(value=>value>.58&&value<.90),JSON.stringify(data.open));
});

test('Rook releases the M into the open part of mouth before rounding off the vowel',()=>{
 const {run}=game();
 const samples=run(`[2.09,2.16,2.20,2.24,2.30].map(t=>{
   const {cast}=hearthBarParty('booth',4+t,...hearthMeetings.bar[5],t,4+t);
   const {jaw,round,press,tongue}=cast.find(a=>a.role==='rook').performance;
   return {jaw,round,press,tongue};
 })`);
 const [closed,onset,open,glide,end]=samples;
 const info=JSON.stringify(samples);
 assert.ok(closed.jaw===0&&closed.press>.65,info);
 assert.ok(onset.jaw>0&&onset.jaw<open.jaw&&open.jaw>.5,info);
 assert.ok(glide.round>open.round&&glide.jaw<open.jaw&&glide.jaw>.4,info);
 assert.ok(end.jaw<.25&&end.tongue>.6,info);
});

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

test('the nape curls turn with the skull instead of stretching down to the shirt',()=>{
 const {run}=game();
 const result=run(`(()=>{
  const mesh=Landmarks.deckHead('senet'),skin=new DeckJointSkin(mesh);
  const pose=skin.pose([0,Math.sin(.52),0,Math.cos(.52)],.65);
  let loose=0,drift=0,neck=0;
  for(let i=0;i<mesh.p.length;i+=3){
   if(mesh.p[i+1]>=jawHeight)continue;
   const distance=Math.hypot(pose.p[i]-mesh.p[i],pose.p[i+1]-mesh.p[i+1],pose.p[i+2]-mesh.p[i+2]);
   if(mesh.e[i/3]===-10){
    loose++;drift=Math.max(drift,distance);
   }else if(mesh.p[i+1]<collarHeight)neck=Math.max(neck,distance);
  }
  return {loose,drift,neck};
 })()`);
 assert.ok(result.loose>0&&result.drift<1e-6&&result.neck>.01,JSON.stringify(result));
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

test('Senet’s rolled sleeves keep skin separate from the rain-darkened twill on both arms',()=>{
 const {run}=game();
 run(`const sleeves=[-1,1].map(side=>Landmarks.hearthSleeve('sleeve','senet',side));
 const valid=m=>m.p.length===m.n.length&&m.p.length===m.c.length&&m.p.length===m.e.length*3&&
  m.uv.length===m.e.length*2&&[m.p,m.n,m.c,m.e,m.uv].every(a=>a.every(Number.isFinite))`);
 assert.ok(run("sleeves.every(m=>valid(m)&&valid(m.elbow)&&m.e.includes(-11)&&m.e.includes(-10))"));
 assert.ok(run(`sleeves.every(m=>{
   const ys=q=>q.p.filter((_,i)=>i%3===1);
   const hem=Math.min(...ys(m)),arm=ys(m.elbow);
   return Math.min(...arm)<-.295&&Math.max(...arm)>hem&&hem>-.25;
 })`));
});

test('the room listens to Senet on three different cues, with planted feet and no extra speakers',()=>{
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Leeds',port:'Leeds',chapter:4,senetPanels:'aboard'});
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.quillRoom==='shop'),n:0,system:p.system,quillRevision:1,wickPassage:true};
 mountViewer=()=>{counter.view=null};spawnLocal();showExpeditionRoom();
 for(let i=0;i<tobinHomeLines.indexOf('shopClear');i++)expeditionRoomAction('next');
 let doorSampleTime=0,poses;
 AudioDeck.recordedTime=()=>doorSampleTime;
 renderer.mesh=(key,build,pos,scale,axes,material)=>{
  if(key.startsWith('arrival head '))poses[key.slice(13)]={pos,front:axes[2],up:axes[1],jaw:material.jaw};
  if(key.includes('boot'))poses.feet.push(pos);
  if(key.startsWith('arrival boot senet'))poses.boots.push(pos);
  if(key.startsWith('arrival thigh senet'))poses.hips.push(pos);
 };
 // Advance the camera and the recording together. Holding the scene at
 // time zero leaves Senet facing the yard, even as the dialogue plays.
 const sample=t=>{
  doorSampleTime=t;p.mission.shopVisit.age=t;p.mission.shopVisit.doorCamera=clamp(t/.90,0,1);
  poses={feet:[],boots:[],hips:[]};renderTobinHome(0);return poses
 };
 const resting=sample(.4),again=sample(8.12);
 const turn=(name,t)=>dist(sample(t)[name].front,resting[name].front);`);
 assert.ok(run('resting.feet.length>=8&&JSON.stringify(resting.feet)===JSON.stringify(sample(4.8).feet)'));
 assert.ok(run(`resting.hips.length===2&&resting.boots.every((boot,i)=>{
  const [x,y,z]=V.sub(resting.hips[i],boot);
  return Math.hypot(x,z)<.08&&y>.75&&Math.abs(boot[1]-.13*arrivalBuilds.senet.stature)<.001;
 })`),'Each ankle stays close to vertical under its hip while Senet speaks');
 assert.ok(run(`dist(sample(3.36).senet.up,sample(3.66).senet.up)>.055&&
  sample(4.98).senet.front[1]<sample(4.08).senet.front[1]-.065&&
  dist(sample(6.71).senet.front,sample(7.65).senet.front)>.035`),
  'Senet responds to individual phrases after the turn while her feet stay planted');
 for(const [name,when,other] of [['rook',7.22,4.95],['kade',3.22,5.1],['tobin',4.9,3.1]]){
  const [turn,quiet,release,jaw]=run(`[turn('${name}',${when}),turn('${name}',${other}),turn('${name}',8.12),sample(${when})['${name}'].jaw]`);
  assert.ok(turn>.09&&turn>quiet+.05&&release<.001,name+' '+[turn,quiet,release]);
  assert.equal(jaw,0);
 }
});
