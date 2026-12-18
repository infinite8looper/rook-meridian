import {execFileSync} from 'node:child_process';
import path from 'node:path';

// Observe the geometry submitted by the actual opening. The capture fails
// if a ship, a departure, the breakup or a recorded call disappears.
export async function havenFilm(evaluate){
 await evaluate(`(()=>{
  const submit=renderer.mesh.bind(renderer);
  if(!lastRender)lastRender=performance.now();
  globalThis.havenFilmSample={pieces:0,boat:null,packet:false,intruders:0,patrol:0,domes:0};
  renderer.mesh=(key,build,pos,...args)=>{
   const s=havenFilmSample;
   if(key==='haven relief boat')s.boat=pos;
   if(key.startsWith('haven-remnant-'))s.pieces++;
   if(key.startsWith('haven district '))s.domes++;
   if(key==='haven unidentified'||key==='h38')s.intruders++;
   if(key==='h49#a59572')s.packet=true;
   if(key==='h5#748990')s.patrol++;
   return submit(key,build,pos,...args);
  };
  updateHavenOpening(0);
 })()`);
 const radio=await evaluate("havenRadio.map(({at,line,speaker})=>({at,path:VoiceBank.clips[VoiceBank.key(line,speaker)]}))");
 const cues=new Set();let district=false,escort=false,contact=false,breakup=false,firstBoat,lastBoat;
 return {radio,async frame(){
  const s=await evaluate(`(()=>{const s={...havenFilmSample,cue:cinema?.frames[cinema.index].caption,index:cinema?.index};
   Object.assign(havenFilmSample,{pieces:0,boat:null,packet:false,intruders:0,patrol:0,domes:0});return s})()`);
  if(s.cue)cues.add(s.index);
  district||=s.domes>=3&&s.packet;escort||=s.patrol>=3;contact||=s.intruders>=3;
  breakup||=s.pieces===13&&s.domes===0;
  if(s.boat){firstBoat??=s.boat;lastBoat=s.boat}
 },finish(){
  const travel=firstBoat&&Math.hypot(...lastBoat.map((v,i)=>v-firstBoat[i]));
  if(!district||!escort||!contact||!breakup||cues.size!==6||!(travel>1900))throw Error('Incomplete Haven opening '+JSON.stringify({district,escort,contact,breakup,cues:cues.size,travel}));
  return 'six calls, all three domes and escort ships, thirteen structural remains and '+Math.round(travel)+' m of rescue flight';
 }};
}

// Accumulate evidence inside the capture tab as each mesh reaches the game.
export async function hearthFilm(evaluate){
 const radio=await evaluate(`(()=>{
  const submit=renderer.mesh.bind(renderer);
  if(!lastRender)lastRender=performance.now();
  const obs=globalThis.apronRecording={cast:new Set(),speakers:new Set(),lines:new Set(),reader:new Set(),
   trolley:[],door:0,admissionStill:false};
  renderer.mesh=(key,build,pos,scale,basis,material,...args)=>{
   if(key.startsWith('arrival head ')){
    const role=key.slice('arrival head '.length);obs.cast.add(role);
    if(material?.jaw>.2)obs.speakers.add(role);
   }
   if(key==='Hearth ambulance trolley'){
    obs.trolley.push(pos[2]);if(hearthArrivalElapsed()>58&&hearthArrivalElapsed()<83&&Math.abs(pos[2]-4)<.01)obs.admissionStill=true;
   }
   if(key==='Hearth ward door')obs.door=Math.max(obs.door,Math.abs(pos[0]));
   if(key.startsWith('Hearth reader '))obs.reader.add(key.slice(13));
   if(cinema.frames[cinema.index].line)obs.lines.add(cinema.index);
   return submit(key,build,pos,scale,basis,material,...args);
  };
  updateHearthArrival(0);
  return hearthArrivalFrames.filter(f=>f.line).map(f=>({at:f.at,path:VoiceBank.clips[VoiceBank.key(f.line,f.speaker)]}));
 })()`);
 async function observe(){
  return evaluate(`(()=>{const o=apronRecording;return {cast:[...o.cast],speakers:[...o.speakers],lines:[...o.lines],
    reader:[...o.reader],start:o.trolley[0],end:o.trolley.at(-1),door:o.door,stop:o.admissionStill}})()`);
 }
 return {radio,frame(){},observe,async finish(){return verifyApron([await observe()])}};
}

// For distributed capture, combine observations from the frames actually
// rendered. Do not count a line or a speaker twice across a join.
export function verifyApron(samples){
 const count=key=>new Set(samples.flatMap(s=>s[key])).size;
 if(count('cast')!==8||count('speakers')!==3||count('lines')!==12||count('reader')!==3||
    !(Math.abs(samples[0].start+13)<=.02)||!(Math.abs(samples.at(-1).end-25)<=.02)||
    !samples.some(s=>s.door>=3.44)||!samples.some(s=>s.stop))
  throw Error('Incomplete Hearth medical arrival '+JSON.stringify(samples));
 return 'eight passengers and crew, twelve recorded calls, thumbprint admission and 38 m of stretcher travel';
}

export async function barFilm(evaluate){
 const radio=await evaluate(`(()=>{
   if(!lastRender)lastRender=performance.now();
   const sample=globalThis.barRecording={places:new Set(),speakers:new Set(),cast:new Set(),cloth:[],rook:[],ward:false};
   const mesh=renderer.mesh.bind(renderer);
   renderer.mesh=(key,build,pos,...rest)=>{
     // The mesh cache distinguishes fitted booth heads from the standard
     // portrait. Count the wearer once, whichever model the scene submits.
     if(key.startsWith('arrival head ')){
       const role=key.slice(13).split(' ')[0];
       sample.cast.add(role);
       if(role==='rook')sample.rook.push([...pos]);
     }
     if(key==='Hearth counter cloth')sample.cloth.push(pos[2]);
     return mesh(key,build,pos,...rest);
   };
   return [2,20,28].map((at,i)=>{const [s,line]=hearthMeetings.bar[i];return {at,path:VoiceBank.clips[VoiceBank.key(line,s)]}});
 })()`);
 return {radio,async frame(i){
   await evaluate(`barVisitInput(${i},18);barRecording.places.add(hearthBarVisit.place);
     if(hearthSpeech[VoiceBank.key(hearthBarVisit.line,hearthBarVisit.speaker)])barRecording.speakers.add(hearthBarVisit.speaker);
     barRecording.ward||=!!p.recruitment.watchingWard`);
 },async finish(){
   const s=await evaluate(`(()=>{const o=barRecording,at=o.rook;
     if(at.length<2||!o.cloth.length)throw Error('Missing bar motion samples for '+(at.length<2?'Rook':'the cloth')+' · cast '+[...o.cast].join(', '));
     return {places:o.places.size,speakers:o.speakers.size,cast:[...o.cast],ward:o.ward,
        stroke:Math.max(...o.cloth)-Math.min(...o.cloth),travel:dist(at[0],at.at(-1)),
        seated:at[0][1]-at.at(-1)[1],returned:!p.recruitment.watchingWard&&hearthBarVisit.speaker==='Kade'};})()`);
   if(s.places!==4||s.speakers!==3||!['rook','kade','bartender','father','daughter','kez'].every(role=>s.cast.includes(role))||
      !s.ward||!s.returned||s.stroke<.22||s.travel<8||s.seated<.25)throw Error('Incomplete bar visit '+JSON.stringify(s));
   return 'six patrons and staff, three voiced lines, walk to the booth and a look through the ward window';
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
