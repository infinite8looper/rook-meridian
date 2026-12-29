'use strict';

// Seconds from the first view of Haven. Silent intervals belong to the
// flight action. The archive uses the established cast recordings.
const havenRadio=[
 {at:5,seconds:3.92,speaker:'Lane control',caption:'Haven Seven · Traffic control',line:'You’re clear for departure, Nell. See you next week.'},
 {at:8.92,seconds:5.68,speaker:'Nell Armitage',caption:'Nell Armitage · Freighter Packet Nine',line:'Night, Haven. Am I taking this whole load out alone?'},
 {at:13.65,seconds:3.6,speaker:'Lane control',caption:'Haven Seven · Traffic control',line:'Look behind you. Three of our fighters, all yours.'},
 {at:22.85,seconds:5.2,speaker:'Nell Armitage',caption:'Nell Armitage · Freighter Packet Nine',line:'I see your three. Who’s that coming up underneath the station?'},
 {at:31.1,seconds:4.1,speaker:'Lane control',caption:'Haven Seven · Traffic control',line:'Those aren’t ours. All decks, seal the pressure doors!'},
 {at:35.65,seconds:3.9,speaker:'Nell Armitage',caption:'Nell Armitage · Freighter Packet Nine',line:'Missiles! They’re firing at the station!'},
 {at:52,seconds:5,speaker:'Elias Rook',caption:'Elias Rook · Rescue boat',line:'Silas, take my sleeve. Hold on. I’ve got to stop the bleeding.'},
 {at:57.35,seconds:2.7,speaker:'Freeport survivor',caption:'Haven survivor · Rescue boat',line:'Rook, what about your ship?'},
 {at:61.2,seconds:3.3,speaker:'Elias Rook',caption:'Elias Rook · Rescue boat',line:'She was still docked. Just get us to Hearth.'}
];
const havenOpeningEnd=68.5;
const havenFrames=[{at:0,line:'',speaker:''},...havenRadio.slice(0,6),{at:40.25,line:'',speaker:''},...havenRadio.slice(6)].map(frame=>({...frame,shot:'haven'}));
const havenDomes=[[518,0,0],[-520,0,0],[0,0,391]];
// Fly a parallel escort past the starboard end of the hub. The bridge
// below the formation connects the district to the receiving tower.
const havenPatrol=[[315,118,170],[299,127,192],[332,110,193]];
const havenIntruders=[[895,-280,-623],[900,-288,-614],[899,-289,-629]];
const havenWatchLaunch=havenRadio[2].at+1.8;
const havenReveal=havenRadio[3].at+6,havenFire=havenReveal+2,havenBreak=40.25;
const havenEscape=havenBreak+3;

function havenTrack(from,to,speed,seconds){
 const delta=V.sub(to,from),axis=V.unit(delta);
 return {pos:V.add(from,V.mul(axis,clamp(speed*seconds,0,V.len(delta)))),basis:V.basis(Math.atan2(axis[0],axis[2]),Math.asin(axis[1]))};
}
function havenPatrolPose(i,t){
 const from=havenPatrol[i];
 return havenTrack(from,V.add(from,[-275,170,-1620]),109,t-havenWatchLaunch);
}
function havenPacketPose(t){
 return havenTrack([-85,110,-124],[-218,190,-1744],23,t);
}
function havenBoatPose(t){
 const from=[205,-80,-245],to=[1800,-566,-1260],length=dist(from,to),elapsed=Math.max(0,t-havenEscape);
 const braking=clamp(elapsed-(length-100)/100,0,2);
 const travel=Math.min(length-100,elapsed*100)+100*braking-25*braking*braking;
 return {...havenTrack(from,to,1,travel),thrust:1-braking/2};
}
function havenCamera(t){
 if(t<havenRadio[2].at){
  const packet=havenPacketPose(t);
  const q=smoothStep(clamp((t-1)/10,0,1));
  return lookAt(V.mix([-492,278,-1250],V.add(packet.pos,[64,24,-89]),q),
   V.mix([35,8,15],V.add(packet.pos,[0,0,17]),q),.87-.055*q);
 }
 if(t<havenReveal){
  const patrol=havenPatrolPose(0,t);
  const q=smoothStep(clamp((t-havenWatchLaunch)/8,0,1));
  const eye=V.add(patrol.pos,V.mix([76,49,27],[63,36,-42],q));
  return lookAt(eye,V.add(patrol.pos,[0,-4,14]),.85);
 }
 if(t<havenBreak){
  const pose=havenTrack(havenIntruders[0],[0,0,0],0,0);
  const q=clamp((t-havenReveal)/12,0,1);
  const eye=mountToWorld([-13+8*q,7.6,-51+q*10],pose.pos,pose.basis,1);
  return lookAt(eye,mountToWorld([3,-1,68],pose.pos,pose.basis,1),.82);
 }
 if(t<havenEscape+6){
  const q=clamp((t-havenBreak)/7,0,1);
  return lookAt([733+q*64,225-q*32,-1070],[0,0,15],.87);
 }
 const boat=havenBoatPose(t),q=smoothStep(clamp((t-havenEscape-6)/11,0,1));
 const offset=V.mix([188,88,-175],[42,11,52],q);
 // The boat is centred before the first voice aboard it.
 const found=smoothStep(clamp((t-havenEscape-6)/(havenRadio[6].at-havenEscape-6),0,1));
 return lookAt(mountToWorld(offset,boat.pos,boat.basis,1),V.mix(V.mul(boat.pos,.77),boat.pos,found),.78);
}
function havenBlast(at,pos,size,id,t){
 const age=t-at,ttl=5.8;if(age<0||age>=ttl)return null;
 const vents=Array.from({length:8},(_,i)=>{
  const a=id*.71+i*2.40,h=Math.sin(i*4.33+id)*.83;
  return {axis:V.unit([Math.cos(a),h,Math.sin(a)]),delay:i?.18+i*.23:0,span:i?1.25+i*.10:3.9,twist:a};
 });
 return {type:'detonation',pos,size,age,ttl,roll:id,vents};
}
function renderHavenOpening(t){
 const r=renderer,camera=havenCamera(t),up=V.basis(),sky='art/sky-haven.webp';
 const star={pos:[165000,71000,-298000],radius:2540,color:'#fdd9a5'};
 r.fog=null;r.spaceDust=null;r.begin(camera,sky,'#87b7a2',prefs.quality,null,star);
 const blasts=[];
 const addBlast=(at,pos,size,id)=>{const f=havenBlast(at,pos,size,id,t);if(f)blasts.push(f)};
 if(t<havenBreak+.45)r.mesh('haven hub',Landmarks.havenHub,[0,0,0],1,up,17);
 addBlast(havenBreak,[0,18,-32],420,0);
 for(const [i,pos] of havenDomes.entries()){
  const end=havenBreak+i+1,axis=V.unit(pos),start=V.mul(axis,i===2?66:161);
  const length=V.len(V.sub(pos,start))-[115,123,108][i]*.84;
  if(t<end+.32){
   r.mesh('haven district '+i,()=>Landmarks.havenDome(i),pos,1,V.basis([Math.PI,0,Math.PI/2][i]),17);
   r.mesh('haven pressure glass '+i,()=>Landmarks.havenDome(i).glazing,pos,1,V.basis([Math.PI,0,Math.PI/2][i]),25);
   r.mesh('haven bridge '+i,()=>Landmarks.havenBridge(length),start,1,V.basis(Math.atan2(axis[0],axis[2])),17);
   for(let k=1;k<=4;k++){
    const lamp=V.add(start,V.mul(axis,k*length/5));lamp[1]+=8;
    r.glow(lamp,(k+i)%3?'#ffd39b':'#87dee6',2.1);
   }
  }else{
   const age=t-end;
   const fix=V.add(pos,[axis[0]*age*5,-age*(2.5+i),axis[2]*age*5]);
   const axes=V.basis([Math.PI,0,Math.PI/2][i]+age*.013,age*.014,(i-1)*age*.022);
   r.mesh('ruptured haven district '+i,()=>Landmarks.havenDome(i,true),fix,1,axes,0);
   // The insulation and escaping atmosphere continue travelling after the
   // flash. Several vents drift away from the same torn ring of the dome.
   for(let k=0;k<4;k++){
    const a=i*.69+k*1.74,spread=19+age*(4+k);
    const plume=V.add(fix,[Math.sin(a)*spread,age*(4.1+k*1.3),Math.cos(a)*spread]);
    r.card('vent-smoke/'+(k%3),plume,82+age*(5+k),a+age*.045,k%2?1:-1,.53*Math.exp(-age*.063));
    if(age<11)r.glow(plume,'#dd8449',18*(1-age/11)**1.7);
   }
  }
  addBlast(end,pos,265+i*19,i+1);
 }
 // Large structural fragments survive the initial flash. Their motion follows
 // the same clock on a fresh run, a recording or a resumed pilot.
 if(t>=havenBreak)for(let i=0;i<havenRemains.length;i++){
  const group=i%4,base=group?havenDomes[group-1]:[0,0,0],age=t-havenBreak-group;
  if(age<.12)continue;
  const a=i*2.4+.16,drift=[Math.cos(a)*(7+i%4),Math.sin(i*1.7)*9-1,Math.sin(a)*(6+i%5)];
  const pos=V.add(base,V.mul(drift,age+2)),rot=V.basis(a+age*.045,(i%3-1)*age*.039,i*.67+age*.027);
  r.mesh('haven-remnant-'+(i+1),()=>Landmarks.havenRemnant(havenRemains[i][1],i+1),pos,1,rot,17);
 }
 if(t<havenReveal){
  const packet=havenPacketPose(t);
  drawShip(49,packet.pos,7,packet.basis,'#a59572',.57,r);
 }
 if(t<havenReveal)for(const i of havenPatrol.keys()){
  const pose=havenPatrolPose(i,t);
  drawShip(5,pose.pos,2.3,pose.basis,'#748990',t>=havenWatchLaunch?1.22:.09,r);
 }
 if(t>=havenReveal&&t<havenBreak+.30){
  const reveal=clamp((t-havenReveal)/1.18,0,1),fade=clamp((havenBreak+.30-t)/.3,0,1);
  for(const [i,from] of havenIntruders.entries()){
   const pose=havenTrack(from,[0,0,0],0,0),amount=Math.min(reveal,fade);
   const model=shipMesh(38),size=2.3;
   if(amount<1){
    const bounds=contactTree(model),plane=bounds.lo[2]+(bounds.hi[2]-bounds.lo[2])*(1-amount);
    r.mesh('haven unidentified',()=>model,from,size,pose.basis,0,'#ffffff',null,null,plane);
    r.glow(mountToWorld([0,0,plane],from,pose.basis,size),'#a694ee',3.2*Math.sin(Math.PI*amount));
   }else drawShip(38,from,size,pose.basis,null,.79,r);
   const launch=havenFire+i*.51;
   if(t<launch||t>havenBreak+.1)continue;
   const u=clamp((t-launch)/(havenBreak-launch),0,1),start=mountToWorld([0,-.28,1.7],from,pose.basis,size);
   const impact=[(i-1)*43,16-i*3,-40+i*12],head=V.mix(start,impact,u),tail=V.mix(start,impact,Math.max(0,u-.021));
   r.mesh('flying-missile-torpedo',()=>missileBody('torpedo'),head,1.35,pose.basis);
   r.beam(tail,head,'#b995fa',.69);r.glow(head,'#f1defa',4);
  }
 }
 if(t>=havenEscape){
  const boat=havenBoatPose(t);
  r.mesh('haven relief boat',Landmarks.havenBoat,boat.pos,1,boat.basis,17);
  for(const side of [-1,1]){
   const mouth=mountToWorld([side*5.05,-1.33,-14],boat.pos,boat.basis,1);
   if(boat.thrust>.01)queueDriveJet(r,mouth,V.mul(boat.basis[2],-1),1.30,boat.thrust*1.28,[1,.63,.3],t*9+side);
  }
 }
 renderDetonations(r,blasts);r.finish(true);
}
function havenElapsed(){return Math.min(havenOpeningEnd,cinema.frames[cinema.index].at+cinema.age)}
const havenMaterials=['art/sky-haven.webp','art/deck-bay-materials.webp','art/material-hull-surface.webp'];
function prepareHaven(){
 // Ask for all three together, including the atlas on the tower. Loading
 // the sky alone still leaves its panels white on a cold GPU.
 let ready=true;
 for(const path of havenMaterials)if(!renderer.tex(path))ready=false;
 return ready;
}
function beginHavenOpening(){
 const t=clamp(Number(p.havenOpening?.at)||0,0,havenOpeningEnd);
 if(t>=havenOpeningEnd){finishHavenOpening();return}
 const index=havenFrames.findLastIndex(f=>f.at<=t);
 p.havenOpening={at:t};
 playScene(havenFrames,{title:'The last departure',location:'Haven Seven',haven:true,preparing:!!renderer?.tex&&!prepareHaven()},finishHavenOpening,{index,age:t-havenFrames[index].at});
 save();
}
function finishHavenOpening(){
 delete p.havenOpening;beginHearthArrival();
}
function havenCaption(f){
 if(cinema.chapter.preparing){
  ui.className='';
  ui.innerHTML='<div class="haven-leader"><span class="eyebrow">The Hollow Choir</span><h1>Haven Seven</h1><p>A free port in the Veil</p></div>'+
   '<div class="cineactions">'+button('Skip scene','skip','smallBtn')+'</div>';
  ensurePadFocus();return;
 }
 // Name each place on arrival, then leave the picture clear.
 const boat=f.at>=havenRadio[6].at,arrived=boat?f.at===havenRadio[6].at:f.at<=havenRadio[0].at;
 if(boat)openingCaption(f,'Rescue boat','Bound for Hearth',arrived);
 else openingCaption(f,'Haven Seven','Free port · Veil-17',arrived);
 if(cinema.chapter.radioOnly){
  const event=f.at>=52?'Survivors aboard':f.at>=40?'Station lost':f.at>=31?'Distress call':f.at>=22?'Unknown contacts':'Departure clearance';
  ui.innerHTML='<div class="haven-leader"><span class="eyebrow">Haven Seven · Flight recorder</span><h1>'+event+'</h1></div>'+ui.innerHTML;
 }
}
function openingCaption(f,place,area,named=true){
 ui.className='';ui.innerHTML='<div class="cinemabars"></div>'+(named?'<div class="cineinfo"><div class="eyebrow">'+esc(area)+'</div><h1>'+esc(place)+'</h1></div>':'')+
  '<div class="cineactions">'+button('Skip scene','skip','smallBtn')+'</div>'+
  (f.line?'<div class="cinesub"><div style="flex:1"><span class="eyebrow">'+esc(DisplayNames.text(f.caption||f.speaker))+'</span><p>'+esc(f.line)+'</p></div>'+button('Next','next','smallBtn')+'</div>':'');
 ensurePadFocus();
}
function updateHavenOpening(dt,draw=true){
 const c=cinema,old=havenElapsed();
 if(c.chapter.preparing){
  c.loadTime=(c.loadTime||0)+dt;
  // Slow or failed requests must never expose a bare mesh. Keep the
  // timed radio story playable and rejoin the shot once all maps arrive.
  if(!prepareHaven()){
   if(c.loadTime<12&&!havenMaterials.some(path=>Art.faults.has(path)))return;
   c.chapter.radioOnly=true;
  }
  c.chapter.preparing=false;
  const f=c.frames[c.index];
  havenCaption(f);
  if(f.line&&c.age<f.seconds)AudioDeck.speak(f.line,f.speaker,c.age);
  dt=0;
 }
 c.age+=dt;worldClock+=dt;
 const t=havenElapsed(),next=c.frames[c.index+1];
 if(t>=havenOpeningEnd){advanceScene(true);return}
 if(next&&t>=next.at){
  advanceScene(false,t-next.at);
 }
 const f=c.frames[c.index],sub=ui.querySelector('.cinesub');
 if(sub)sub.style.display=c.age>f.seconds+.5?'none':'';
 for(const [at,cue,details] of [[havenReveal,'shield',{external:true}],
   ...havenIntruders.map((_,i)=>[havenFire+i*.51,'missile',{kind:'torpedo',external:true,pan:(i-1)*.32}]),
   [havenBreak,'explosion',{size:420}],[havenBreak+1,'explosion',{size:265,pan:.65}],[havenBreak+2,'explosion',{size:284,pan:-.65}],[havenBreak+3,'explosion',{size:303}]]){
  if(old<at&&t>=at)sound(cue,details);
 }
 if(Math.floor(old/3)!==Math.floor(t/3))save();
 if(c.chapter.radioOnly){
  if(!prepareHaven())return;
  c.chapter.radioOnly=false;havenCaption(f);
 }
 if(draw){renderHavenOpening(t);resizeOverlay()}
}
