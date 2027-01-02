import {execFileSync} from 'node:child_process';
import path from 'node:path';

// Observe the geometry submitted by the actual opening. The capture fails
// if a ship, a departure, the breakup or a recorded call disappears.
export async function havenFilm(evaluate){
 await evaluate(`(()=>{
  const submit=renderer.mesh.bind(renderer);
  if(!lastRender)lastRender=performance.now();
  globalThis.havenFilmSample={pieces:0,boat:null,packet:false,intruders:0,patrol:0,domes:0};
  // Every structural piece of the hub, the bridges and the districts. Glass
  // and smoke fade on their own, so they are not counted.
  prepareHavenWreck(Infinity);
  const wreck=new Set(havenWreck.filter(s=>!s.fade).flatMap(s=>s.pieces.map(piece=>'haven wreck '+s.key+'/'+piece.serial))),loose=new Set();
  havenFilmSample.wreck=wreck.size;
  renderer.mesh=(key,build,pos,...args)=>{
   const s=havenFilmSample;
   if(key==='haven relief boat')s.boat=pos;
   if(wreck.has(key)){if(!s.pieces)loose.clear();loose.add(key);s.pieces=loose.size}
   if(key.startsWith('haven district '))s.domes++;
   if(key==='haven unidentified'||key==='h38')s.intruders++;
   if(key==='h49#a59572')s.packet=true;
   if(key==='h5#748990')s.patrol++;
   return submit(key,build,pos,...args);
  };
  updateHavenOpening(0);
 })()`);
 const radio=await evaluate("havenRadio.map(({at,line,speaker})=>({at,path:VoiceBank.clips[VoiceBank.key(line,speaker)]}))");
 const cues=new Set();let district=false,escort=false,contact=false,breakup=0,firstBoat,lastBoat;
 return {radio,async frame(){
  const s=await evaluate(`(()=>{const s={...havenFilmSample,cue:cinema?.frames[cinema.index].caption,index:cinema?.index};
   Object.assign(havenFilmSample,{pieces:0,boat:null,packet:false,intruders:0,patrol:0,domes:0});return s})()`);
  if(s.cue)cues.add(s.index);
  district||=s.domes>=3&&s.packet;escort||=s.patrol>=3;contact||=s.intruders>=3;
  if(s.wreck&&s.pieces===s.wreck&&s.domes===0)breakup=s.wreck;
  if(s.boat){firstBoat??=s.boat;lastBoat=s.boat}
 },finish(){
  const travel=firstBoat&&Math.hypot(...lastBoat.map((v,i)=>v-firstBoat[i]));
  if(!district||!escort||!contact||!breakup||cues.size!==radio.length||!(travel>1900))throw Error('Incomplete Haven opening '+JSON.stringify({district,escort,contact,breakup,cues:cues.size,travel}));
  return radio.length+' calls, all three domes and escort ships, '+breakup+' pieces of wreckage and '+Math.round(travel)+' m of rescue flight';
 }};
}

// Observe the actual submitted still and its decoded resource, not merely the
// requested camera. Keep the mesh hook for the one live visit through glass.
function observeHearth(record){
 if(!lastRender)lastRender=performance.now();
 const story=renderer.storyFrame.bind(renderer),mesh=renderer.mesh.bind(renderer);
 const sample={file:null,doors:0,glass:false};
 renderer.storyFrame=(file,move)=>{
   const result=story(file,move),image=Art.image(file);
   if(!result||!image?.naturalWidth||!image.naturalHeight||(renderer.gl&&!renderer.images.has(file)))
     throw Error('Missing rendered Hearth artwork '+file);
   sample.file=file;
   record?.(file);
   return result;
 };
 // The live hall counts once its painted walls and everybody in it are drawn.
 const hall=arrivalHall.render,draw=motorCast.draw;let people=0;
 motorCast.draw=(...args)=>{people++;return draw(...args)};
 arrivalHall.render=(name,view,clock,...rest)=>{
   const file=arrivalHall.plates[name].art,image=Art.image(file),expected=arrivalTalk.present(arrivalTalk.at(clock)).length;
   if(!image?.naturalWidth||!image.naturalHeight)throw Error('Missing rendered Hearth artwork '+file);
   people=0;hall(name,view,clock,...rest);
   if(people!==expected)throw Error('Hearth hall drew '+people+' of '+expected+' people');
   sample.file=file;record?.(file);
 };
 // So do the live counter and the live booth in the arrivals bar.
 const table=(scene,file,live)=>{
   const render=scene.render;
   scene.render=(...args)=>{
     const ready=live(...args);people=0;
     const result=render(...args);
     if(ready){
       const [shot,count]=typeof file==='function'?file(result,...args):[file,2];
       if(people!==count)throw Error('Hearth bar drew '+people+' of '+count+' people');
       sample.file=shot;record?.(shot);
     }
     return result;
   };
 };
 table(barEntrance,()=>[barEntrance.art,4],()=>true);
 table(counterTalk,barCounter.art,()=>true);
 table(barAisle,({shot})=>shot==='walk'?[barAisle.art,3]:['live badge',1],()=>true);
 // The first conversation there is painted. Nobody is drawn over its pictures.
 table(windowBooth,(_,view)=>{const plate=windowBooth.plate(view);return plate?[plate.file,0]:['live booth',2]},view=>windowBooth.ready(view.company));
 renderer.mesh=(key,...args)=>{
   if(typeof key==='string'){
     if((key.startsWith('arrival ')&&!key.startsWith('arrival supply '))||
       /^(?:booth |Hearth ambulance trolley|Hearth rescue blankets|Hearth counter cloth)/.test(key))
       throw Error('Legacy Hearth geometry '+key);
     if(key==='Hearth pressure glass'){
       const {eye,basis,atmosphere}=renderer.cam;
       sample.glass=!!atmosphere?.base?.naturalWidth&&
         V.dot(basis[2],V.unit(V.sub([0,1.57,17.8],eye)))>.99;
     }
     if(key==='Hearth ward door')sample.doors++;
   }
   return mesh(key,...args);
 };
 return sample;
}

const apronCuts=[[0,'hearth-landing-rain'],[21,'hearth-hall-bay'],[44,'hearth-hall-desk'],[106,'hearth-hall-bay']];
const apronVoices=[[0,''],[3,'Meridian Wire'],[13,'Meridian Wire'],[26,'Freeport survivor'],[34,'Elias Rook'],
 [44,'Sima Ilyan'],[52,'Elias Rook'],[61,'Sima Ilyan'],[70,'Elias Rook'],[81,'Sima Ilyan'],
 [89,'Elias Rook'],[96,'Sima Ilyan'],[106,'Freeport survivor']];

export async function hearthFilm(evaluate){
 const radio=await evaluate(`(()=>{
   const o=globalThis.apronRecording={shots:[],voices:[]};
   (${observeHearth})(file=>{
     const at=hearthArrivalElapsed(),i=Math.round(at*18),cue=cinema.frames[cinema.index];
     if((o.end!=null&&i!==o.end+1)||Math.abs(at*18-i)>.001)throw Error('Hearth capture gap at '+at);
     o.start??=i;o.end=i;
     if(o.shots.at(-1)?.[1]!==file)o.shots.push([i,file]);
     if(cue.at){
       const key=VoiceBank.key(cue.line,cue.speaker);
       if(!cue.line||!hearthSpeech[key]||!VoiceBank.clips[key])throw Error('Missing Hearth voice at '+at);
     }
     if(o.voices.at(-1)?.[1]!==cue.at)o.voices.push([i,cue.at,cue.speaker]);
   });
   updateHearthArrival(0);
   return hearthArrivalFrames.filter(f=>f.line).map(f=>({at:f.at,path:VoiceBank.clips[VoiceBank.key(f.line,f.speaker)]}));
 })()`);
 const observe=()=>evaluate('apronRecording');
 return {radio,frame(){},observe,async finish(){return verifyApron([await observe()])}};
}

// Workers share one exposure at each join. Require the same shot and voice
// there and allow one frame for floating-point game clocks crossing a cut.
export function verifyApron(samples){
 const fail=()=>{throw Error('Incomplete Hearth medical arrival '+JSON.stringify(samples))};
 const shots=[],voices=[];
 function merge(list,take,events){
   if(events?.[0]?.[0]!==take.start)fail();
   for(const [i,...value] of events){
     const last=list.at(-1),same=last&&last.length===value.length+1&&value.every((v,k)=>v===last[k+1]);
     if(i<take.start||i>take.end||(i===take.start&&last&&!same))fail();
     if(!same)list.push([i,...value]);
   }
 }
 let end=0;
 for(const sample of samples){
   if(sample.start!==end||!(sample.end>sample.start))fail();
   merge(shots,sample,sample.shots);merge(voices,sample,sample.voices);end=sample.end;
 }
 const onTime=(frame,at)=>frame===18*at||frame===18*at+1;
 if(end!==119*18-1||shots.length!==apronCuts.length||voices.length!==apronVoices.length||
   shots.some(([i,file],k)=>!onTime(i,apronCuts[k][0])||file!=='art/'+apronCuts[k][1]+'.webp')||
   voices.some(([i,at,name],k)=>at!==apronVoices[k][0]||name!==apronVoices[k][1]||!onTime(i,at)))fail();
 return 'one painted approach, three live stages, twelve timed calls, stretcher, admissions desk and bar window';
}

const barCuts=[
 [0,'entrance','art/hearth-entrance.webp','Arrivals bar'],[10,'counter','art/hearth-counter.webp','Olin Marr',0],
 [20,'aisle','art/hearth-aisle.webp','The last table'],[24,'aisle','live badge','The last table'],
 [28,'booth','art/booth-pair.webp','Elias Rook',1],[550/18,'booth','art/booth-rook-asks.webp','Elias Rook',1],
 [36,'booth','art/booth-kade-guarded.webp','Kade',2],[42,'booth',null,'Kade',2],[44,'booth','art/booth-kade-guarded.webp','Kade',2]
];

export async function barFilm(evaluate){
 const radio=await evaluate(`(()=>{
   const sample=globalThis.barRecording=(${observeHearth})();
   sample.frames=0;
   renderHearthBar(0);
   return [10,28,36].map((at,i)=>{
     const [s,line]=hearthMeetings.bar[i],key=VoiceBank.key(line,s);
     if(!hearthSpeech[key]||!VoiceBank.clips[key])throw Error('Missing bar recording '+s);
     return {at,path:VoiceBank.clips[key]};
   });
 })()`);
 return {radio,async frame(i){
   const [,place,shot,speaker,line=-1]=barCuts.findLast(([second])=>i>=second*18);
   await evaluate(`(()=>{
     barVisitInput(${i},18);
     const o=barRecording,v=hearthBarVisit,windowView=!!p.recruitment.watchingWard;
     if(o.frames!==${i}||v.place!==${JSON.stringify(place)}||v.speaker!==${JSON.stringify(speaker)}||
       (${line}>=0&&v.line!==hearthMeetings.bar[${line}][1])||windowView!==${!shot}||
       (windowView?(!o.glass||o.doors<2):o.file!==${JSON.stringify(shot)}))
       throw Error('Incomplete bar visit at frame ${i} '+JSON.stringify({o,place:v.place,speaker:v.speaker,windowView}));
     o.frames++;o.file=null;o.glass=false;o.doors=0;
   })()`);
 },async finish(){
   if(!await evaluate("barRecording.frames===828&&!p.recruitment.watchingWard&&hearthBarVisit.speaker==='Kade'"))
     throw Error('Incomplete bar visit');
   return 'three timed voices, the live entrance, counter, walk and badge, three painted booth shots and a live ward window';
 }};
}

// Orrel's private number. Each row starts at the button that calls its line.
const boothCuts=[[0,'coat'],[6.5,'recovery'],[15,'terms'],[25.5,'keep'],[36,'replyKeep']];
const boothPictures=['orrel-easy','orrel-grave','orrel-reaches','orrel-number','rook-terms','rook-number','orrel-respect'];
export async function boothFilm(evaluate){
 const radio=await evaluate(`(()=>{
   const sample=globalThis.boothRecording=(${observeHearth})();
   Object.assign(sample,{frames:0,pictures:[]});
   // The still poses its line part way through. The film starts it.
   Object.assign(reunionStage,{lineAge:0,turnAge:0});renderReunion(0);
   return ${JSON.stringify(boothCuts)}.map(([at,cue])=>{
     const [s,line]=sphereTalk[cue],key=VoiceBank.key(line,s);
     if(!hearthSpeech[key]||!VoiceBank.clips[key])throw Error('Missing booth recording '+cue);
     return {at,path:VoiceBank.clips[key]};
   });
 })()`);
 return {radio,async frame(i){
   const [from,cue]=boothCuts.findLast(([second])=>i>=second*18);
   await evaluate(`(()=>{
     boothVisitInput(${i},18);
     const o=boothRecording,v=reunionStage;
     // At a cut the loop has drawn the outgoing line. Draw the new one at time zero.
     if(${i===from*18}&&v?.scene===lastBooth)v.scene.render(v,0);
     const file=lastBooth.plate(v)?.file;
     if(!v?.live||v.scene!==lastBooth||v.line!==sphereTalk[${JSON.stringify(cue)}][1]||o.frames!==${i}||!file||o.file!==file||Math.abs(v.lineAge-${i/18-from})>.06)
       throw Error('Incomplete last booth at frame ${i} '+JSON.stringify({o,file,line:v?.line,live:v?.live,lineAge:v?.lineAge}));
     if(o.pictures.at(-1)!==file)o.pictures.push(file);
     o.frames++;o.file=null;
   })()`);
 },async finish(){
   const {frames,pictures}=await evaluate('boothRecording');
   if(frames!==774||pictures.join()!==boothPictures.map(name=>'art/last-'+name+'.webp').join())throw Error('Incomplete last booth '+JSON.stringify({frames,pictures}));
   return 'five timed voices over seven paintings, the number laid down and then taken';
 }};
}

// Marr's change for Kade, and Petra Ilan. The rows are in bar-talks.js. Marr's
// table is live, with everybody drawn in every frame. Petra's visit is painted.
const talkPictures={marr:[],border:['all','petra-remembers','rook-listens','petra-glad','handshake','rook-easy'].map(name=>'art/delegation-'+name+'.webp')};
export async function barTalkFilm(evaluate,name){
 const {radio,total}=await evaluate(`(()=>{
   const talk=barTalks[${JSON.stringify(name)}],sample=globalThis.barTalkRecording=(${observeHearth})(),draw=motorCast.draw;
   Object.assign(sample,{frames:0,people:0,pictures:[]});
   motorCast.draw=(...args)=>{sample.people++;return draw(...args)};
   return {total:talk.seconds*18,radio:talk.rows.map(([at,,row])=>{
     const [s,line]=row(),key=VoiceBank.key(line,s);
     if(!hearthSpeech[key]||!VoiceBank.clips[key])throw Error('Missing bar recording '+line);
     return {at,path:VoiceBank.clips[key]};
   })};
 })()`);
 return {radio,async frame(i){
   await evaluate(`(()=>{
     const talk=barTalks[${JSON.stringify(name)}],o=barTalkRecording;
     // The first frame precedes the game loop. At each subsequent cut the
     // loop has drawn the outgoing line. Draw the new speaker at time zero.
     const cut=talk.rows.some(([at])=>at*18===${i});
     if(cut)o.people=0;
     barTalkInput(${JSON.stringify(name)},${i},18);
     const v=talk.stage(),line=talk.rows.findLast(([at])=>${i}>=at*18)[2]()[1];
     if(cut&&v?.scene===talk.scene())v.scene.render(v,0);
     const file=v?.scene.plate?.(v)?.file,shown=${!!talkPictures[name].length}?file&&o.file===file:o.people&&!(o.people%talk.people);
     if(v?.scene!==talk.scene()||v.line!==line||o.frames!==${i}||!shown)
       throw Error('Incomplete bar talk at frame ${i} '+JSON.stringify({o,file,line:v?.line}));
     if(file&&o.pictures.at(-1)!==file)o.pictures.push(file);
     o.frames++;o.people=0;o.file=null;
   })()`);
 },async finish(){
   const {frames,pictures}=await evaluate('barTalkRecording');
   if(frames!==total||pictures.join()!==talkPictures[name].join())throw Error('Incomplete bar talk '+JSON.stringify({frames,pictures}));
   return radio.length+' timed voices, '+(pictures.length?pictures.length+' paintings':'everybody in every frame');
 }};
}

// Verify two different phrases of every call in the final encoded mix. Frame
// counts alone miss a recorder dropping samples during a slow browser frame.
export function verifyRecordedLines(movie,build,radio,{maxCueOffset=Infinity}={}){
 const rate=4000;
 function pcm(file){
  const data=execFileSync('ffmpeg',['-v','error','-i',file,'-vn','-ac','1','-af','highpass=f=300','-ar',String(rate),'-f','s16le','pipe:1'],{maxBuffer:32*1024*1024});
  return new Int16Array(data.buffer,data.byteOffset,data.length/2);
 }
 const mix=pcm(movie);
 for(const call of radio){
  const take=pcm(path.join(build,call.path)),width=Math.min(Math.round(rate*.50),Math.floor(take.length/3)),times=[];
  // A fixed offset can land in a breath between sentences. Pick a voiced
  // half-second in each end of the studio take before inspecting the mix.
  function phrase(start,end){
   let at=start,power=0;
   for(let j=start;j<start+width;j++)power+=take[j]**2;
   let best=power;
   for(let j=start+1;j+width<=end;j++){
    power+=take[j+width-1]**2-take[j-1]**2;
    if(power>best){best=power;at=j}
   }
   return at;
  }
  for(const offset of [phrase(0,Math.floor(take.length*.44)),phrase(Math.ceil(take.length*.56),take.length)]){
   const cue=Math.round(call.at*rate)+offset;
   let strongest=0,matched=0,energy=0;
   for(let j=0;j<width;j++)energy+=take[offset+j]**2;
   for(let i=cue-Math.round(rate*.35);i<=cue+Math.round(rate*.45);i++){
    let sum=0,power=0;
    for(let j=0;j<width;j++){sum+=mix[i+j]*take[offset+j];power+=mix[i+j]**2}
    const correlation=sum/(Math.sqrt(energy*power)||1);
    if(correlation>strongest){strongest=correlation;matched=i}
   }
   if(strongest<.42)throw Error('Missing recorded phrase at '+(call.at+offset/rate).toFixed(2)+' s in '+path.basename(movie)+' (correlation '+strongest.toFixed(2)+')');
   times.push((matched-offset)/rate);
  }
  if(Math.abs(times[1]-times[0])>.10)throw Error('Interrupted radio at '+call.at+' s in '+path.basename(movie));
  if(times.some(time=>Math.abs(time-call.at)>maxCueOffset))
   throw Error('Dialogue is out of sync in '+path.basename(movie)+' (early and late cue offsets '+
    times.map(time=>Math.round(1000*(time-call.at))+' ms').join(', ')+')');
 }
}
