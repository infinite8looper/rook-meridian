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

// Verify two different phrases of every call in the final encoded mix. Frame
// counts alone miss a recorder dropping samples during a slow browser frame.
export function verifyHavenRadio(movie,build,radio){
 const rate=4000;
 function pcm(file){
  const data=execFileSync('ffmpeg',['-v','error','-i',file,'-vn','-ac','1','-af','highpass=f=300','-ar',String(rate),'-f','s16le','pipe:1']);
  return new Int16Array(data.buffer,data.byteOffset,data.length/2);
 }
 const mix=pcm(movie);
 for(const call of radio){
  const take=pcm(path.join(build,call.path)),width=Math.round(rate*.50),times=[];
  for(const offset of [Math.floor(take.length*.17),Math.floor(take.length*.69)]){
   const cue=Math.round(call.at*rate)+offset;
   let strongest=0,matched=0,energy=0;
   for(let j=0;j<width;j++)energy+=take[offset+j]**2;
   for(let i=cue-Math.round(rate*.35);i<=cue+Math.round(rate*.45);i++){
    let sum=0,power=0;
    for(let j=0;j<width;j++){sum+=mix[i+j]*take[offset+j];power+=mix[i+j]**2}
    const correlation=sum/(Math.sqrt(energy*power)||1);
    if(correlation>strongest){strongest=correlation;matched=i}
   }
   if(strongest<.42)throw Error('Missing recorded phrase at '+call.at+' s in '+path.basename(movie));
   times.push((matched-offset)/rate);
  }
  if(Math.abs(times[1]-times[0])>.10)throw Error('Interrupted radio at '+call.at+' s in '+path.basename(movie));
 }
}
