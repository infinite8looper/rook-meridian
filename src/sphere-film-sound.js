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

// Decode once per visit, then start all stems on one Web Audio clock. Pausing,
// changing pilots or rewinding invalidates pending decodes as playback owners.
let sphereFilmAudio=null;
const sphereFilmAudioTracks=['effects','score','voices'];
function stopSphereFilmSources(session){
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
  const session={context,origin:null,time,tracks:sphereFilmAudioTracks.map(name=>({name}))};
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
 for(const track of session.tracks){
  if(!track.buffer||offset>=track.buffer.duration)continue;
  const audible=track.name==='score'?prefs.music:track.name==='voices'?prefs.voice:true;
  if(!track.source){
   track.source=context.createBufferSource();track.source.buffer=track.buffer;
   track.level=context.createGain();track.level.gain.value=Number(audible);
   track.source.connect(track.level);track.level.connect(output);
   track.source.start(context.currentTime,offset);
   track.audible=audible;
  }else if(track.audible!==audible){
   track.level.gain.setTargetAtTime(Number(audible),context.currentTime,.012);
   track.audible=audible;
  }
 }
}
