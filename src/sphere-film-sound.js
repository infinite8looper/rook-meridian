'use strict';
// Meridian's performances follow the START_SOUND marks of m13_hypergate_scene.thn.
// The two parts of Orrel's interrupted watch order have their own takes.
const sphereFilmLines=[
 [1.875,2.495,'Ellis Ward','Rook!'],
 [2.500,3.110,'Ellis Ward','Look up!'],
 [3.437,4.055,'Nami Kade','Elias!'],
 [4.059,5.100,'Nami Kade','Can you hear me?'],
 [6.812,12.220,'Orrel','That light on your hull is moving toward the cockpit. Rook, cut the cell loose.'],
 [13.000,15.850,'Nami Kade','His engine’s cold. The cell is pulling him in.'],
 [16.812,18.010,'Orrel','Can you reach him?'],
 [18.062,21.135,'Nami Kade','Coming alongside. Elias, open your tow latch.'],
 [21.187,22.540,'Orrel','Break off, Kade!'],
 [22.593,25.695,'Elias Rook','I’ve still got the trigger. Give me room.'],
 [25.750,27.100,'Nami Kade','Come back to me.'],
 [38.875,40.730,'Orrel','Where does that lead?'],
 [40.784,44.480,'von Kessel','Listen. The far gates are answering in the same key.'],
 [44.846,49.270,'Orrel','Their ships are tumbling. Keep the passage clear and let them go.'],
 [51.342,52.110,'Ellis Ward','Last one.'],
 [52.155,54.150,'Nami Kade','There’s his light. I see him.'],
 [55.062,57.050,'Orrel','Stand down, all flights.'],
 [57.092,59.013,'Orrel','Keep a watch on that gate.'],
 [59.062,65.003,'Orrel','I’ll take the first shift. Kade, bring your people home before anyone changes your orders.'],
 [65.059,67.855,'Elias Rook','Home. Where would that be these days?'],
 [67.905,70.250,'Nami Kade','Hearth. Your name’s still on a locker there.'],
 [71.280,78.020,'Elias Rook','I left my jacket in that locker. There’s a tram token in the pocket. If it still works, I know the way from the docks.']
];
function sphereFilmCaption(time){
 if(!Number.isFinite(time))return null;
 const cue=sphereFilmLines.find(([start,end])=>time>=start&&time<end);
 return cue?{speaker:cue[2],line:cue[3]}:null;
}

// Protect the opening calls and the radio under the gate and score crest.
// Leave the wordless impact and the gap before Ward at full level.
const sphereFilmBed=[
 [1.64,1],[1.84,.7],[3.11,.7],[3.42,1],
 [38.46,1],[38.84,.36],[49.29,.36],[49.86,1],
 [50.93,1],[51.32,.57],[54.15,.57],[55.04,.71],[59.04,.71],[65.01,.78],[65.6,1]
];
function sphereFilmBedGain(t){
 const i=sphereFilmBed.findIndex(([at])=>at>t);
 if(i<1)return 1;
 const [start,a]=sphereFilmBed[i-1],[end,b]=sphereFilmBed[i];
 return a+(b-a)*(t-start)/(end-start);
}
function mixSphereFilmBed(session,output,offset){
 const {context,origin}=session,now=origin+offset;
 const speech=prefs.voice&&session.tracks.some(track=>track.name==='voices'&&track.buffer);
 if(session.bed&&session.speech===speech)return;
 const first=!session.bed;
 if(first){session.bed=context.createGain();session.bed.connect(output)}
 const gain=session.bed.gain;
 const arrive=offset+(first?0:.04);
 if(first)gain.setValueAtTime(speech?sphereFilmBedGain(offset):1,now);
 else{
  gain.cancelScheduledValues(now);
  gain.setValueAtTime(session.speech?sphereFilmBedGain(offset):1,now);
  gain.linearRampToValueAtTime(speech?sphereFilmBedGain(arrive):1,origin+arrive);
 }
 if(speech)for(const [at,value] of sphereFilmBed){
  if(at>arrive)gain.linearRampToValueAtTime(value,origin+at);
 }
 session.speech=speech;
}

// Start/end, hull or surviving socket slot, resonant frequency. Split the
// formation at the camera cut so the change in viewpoint isn't a speed spike.
const sphereFilmPasses=[
 [2.349,3.18,0,314],[2.875,3.61,1,443],[3.171,4.01,2,252],
 [5.5,8.51,'rook',84],[8.23,11.15,'orrel',64],[10.95,13.312,'kade',109],
 [23.875,25.937,'rook',84],[57.25,61.216,'rook',84],
 [76.154,79.166,'kade',109],[76.32,79.166,'rook',84],[76.7,79.166,'orrel',64],
 [79.166,84.9,'orrel',64],[79.166,85.6,'kade',109],[79.166,86.1,'rook',84]
];
function sphereFilmPassBuffer(context,[start,end,role,hz]){
 const {min,max,sin,sqrt,exp,PI}=Math;
 const spark=typeof role==='number';
 const crystal=spark&&expeditionShips().filter(e=>e.innerCrystal!=null).sort((a,b)=>a.innerCrystal-b.innerCrystal)[role];
 if(spark&&!crystal)return null;
 const socket=spark&&V.add(innerCity,cityBeamSockets[crystal.innerCrystal]);
 const rate=16000,n=Math.round((end-start)*rate),step=rate/20;
 const buffer=context.createBuffer(2,n,rate),left=buffer.getChannelData(0),right=buffer.getChannelData(1);
 // Sample the moving listener and emitter at 20 Hz. Interpolate between
 // samples, including Doppler shift from the change in range, on both ears.
 function frame(i){
  const t=start+i/rate,cam=sphereFilmCamera(t);
  const q=V.sub(socket||sphereFilmShipPose(role,t).pos,cam.eye),range=Math.max(1,V.len(q));
  const pan=Math.max(-.95,Math.min(.95,2*V.dot(q,cam.basis[0])/range));
  return {range,pan,power:spark?0:sphereFilmEnginePower(role,0,t)};
 }
 let seed=hz*1000+Math.round(start*1000),phase=0,rumble=0,rush=0,a=frame(0),priorShift=1;
 for(let i=0;i<n;i+=step){
  const last=min(i+step,n-1),b=frame(last),span=max(1,last-i);
  const shift=max(.65,min(1.5,1+(a.range-b.range)*rate/span/185));
  for(let j=i;j<min(i+step,n);j++){
   const u=(j-i)/span,pan=a.pan+(b.pan-a.pan)*u,t=j/rate;
   seed=(1664525*seed+1013904223)>>>0;
   const noise=seed/2147483648-1;
   rumble+=.052*(noise-rumble);rush+=.28*(noise-rush);
   let sample;
   if(spark){
    phase+=2*PI*hz*(.42+exp(-6*t))/rate;
    const arc=max(0,sin(t*24+role));
    sample=.18*min(1,t*200)*exp(-4*t)*(.43*sin(phase)+(.27+arc)*(noise-rush));
   }else{
    const power=a.power+(b.power-a.power)*u,range=a.range+(b.range-a.range)*u;
    phase+=2*PI*hz*(priorShift+(shift-priorShift)*u)*(.76+.4*power)/rate;
    const level=min(1,t*4)*(.17+.83*power)*min(1,56/range);
    sample=.088*level*(rumble*2.2+rush*.61+.27*sin(phase)+.12*sin(phase*2.018));
   }
   sample*=min(1,(n-1-j)/(rate*(spark?.09:.32)));
   left[j]=sample*sqrt(1-pan);right[j]=sample*sqrt(1+pan);
  }
  a=b;priorShift=shift;
 }
 return buffer;
}
function scheduleSphereFilmPasses(session,offset){
 const {context,origin}=session;
 for(const cue of sphereFilmPasses){
  const [start,end]=cue;
  if(start>offset+.45||end<=offset||session.passes.has(cue))continue;
  const buffer=sphereFilmPassBuffer(context,cue);
  if(!buffer)continue;
  const source=context.createBufferSource(),at=Math.max(context.currentTime,origin+start);
  source.buffer=buffer;source.connect(session.bed);
  session.passes.set(cue,source);
  source.onended=()=>{source.disconnect();if(session.passes.get(cue)===source)session.passes.delete(cue)};
  source.start(at,Math.max(0,at-origin-start));
  // Stagger simultaneous upcoming formation cues over separate frames.
  if(start>offset+.12)break;
 }
}

// Decode once per visit, then start all stems on one Web Audio clock. Pausing,
// changing pilots or rewinding invalidates pending decodes as playback owners.
let sphereFilmAudio=null;
const sphereFilmAudioTracks=['effects','score','voices'];
function stopSphereFilmSources(session){
 for(const source of session.passes.values()){source.stop();source.disconnect()}
 session.passes.clear();
 if(session.bed){session.bed.disconnect();session.bed=null}
 for(const track of session.tracks){
  if(track.source){track.source.stop();track.source.disconnect();track.source=null}
  if(track.level){track.level.disconnect();track.level=null}
 }
 session.origin=null;
}
function stopSphereFilmSound(pause=false){
 if(!sphereFilmAudio||pause&&sphereFilmAudio.paused)return;
 stopSphereFilmSources(sphereFilmAudio);
 if(pause)sphereFilmAudio.paused=true;else sphereFilmAudio=null;
 AudioDeck.setFilmMix(false);
}
function updateSphereFilmSound(time,previousTime,resume=false){
 if(!Number.isFinite(time)||time<0||time>=86.5){stopSphereFilmSound();return}
 if(document.hidden){stopSphereFilmSound(true);return}
 const bus=AudioDeck.setFilmMix?.(true);
 if(!bus){stopSphereFilmSound();return}
 const {context,output}=bus;
 if(!sphereFilmAudio||sphereFilmAudio.context!==context){
  if(sphereFilmAudio)stopSphereFilmSources(sphereFilmAudio);
  const session={context,origin:null,time,passes:new Map(),tracks:sphereFilmAudioTracks.map(name=>({name}))};
  sphereFilmAudio=session;
  for(const track of session.tracks){
   fetch('assets/audio/sphere-film/'+track.name+'.mp3').then(response=>{
    if(!response.ok)throw Error(track.name);
    return response.arrayBuffer();
   }).then(data=>context.decodeAudioData(data)).then(buffer=>{
    track.buffer=buffer;
   }).catch(()=>{});
  }
 }
 const session=sphereFilmAudio;session.paused=false;
 // Each decoded stem joins the common clock as soon as it is ready.
 // Compare successive *film* times to detect a saved seek. Large divergence
 // from the sound clock is possible when a software frame takes unusually long.
 const running=session.origin!==null;
 const displaced=running&&Math.abs((context.currentTime-session.origin)-time)>.22;
 if(running&&(resume&&time!==session.time||time<session.time||Math.abs(session.time-previousTime)>.04||displaced))stopSphereFilmSources(session);
 session.time=time;
 const ready=session.tracks.some(track=>track.buffer);
 if(!ready)return;
 if(session.origin===null)session.origin=context.currentTime-time;
 const offset=Math.max(0,context.currentTime-session.origin);
 mixSphereFilmBed(session,output,offset);
 for(const track of session.tracks){
  if(!track.buffer||offset>=track.buffer.duration)continue;
  const audible=track.name==='score'?prefs.music:track.name==='voices'?prefs.voice:true;
  if(!track.source){
   track.source=context.createBufferSource();track.source.buffer=track.buffer;
   track.level=context.createGain();track.level.gain.value=Number(audible);
   track.source.connect(track.level);track.level.connect(track.name==='voices'?output:session.bed);
   track.source.start(context.currentTime,offset);
   track.audible=audible;
  }else if(track.audible!==audible){
   track.level.gain.setTargetAtTime(Number(audible),context.currentTime,.012);
   track.audible=audible;
  }
 }
 scheduleSphereFilmPasses(session,offset);
}
