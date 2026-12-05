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
 const cues=new Set();let district=false,escort=false,contact=false,breakup=false,firstBoat,lastBoat;
 return {async frame(){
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
