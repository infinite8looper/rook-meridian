'use strict';

// Senet's trench and the loading cut are staged at human scale. The spoken
// line selects a camera setup. People, light and dust follow one saved clock,
// so opening the field notes or reloading never rewinds a performance.
const goldenCastRoles={trench:['senet','kade','rook','nell'],pad:['nell','senet','kade','fitter','clerk']};
const goldenSetups={
 dig:'table',voss:'table',alone:'table',stone:'offer',identify:'sample',ticket:'offer',ladder:'offer',plate:'sample',
 ink:'lintel',alphabet:'lintel',panelCut:'lintel',panelReading:'lintel',letters:'sign',prior:'reader',doubtCloak:'reader',
 insist:'pilots',panelTrust:'reader',panelWitness:'pilots',trenchReport:'report',trenchOrder:'report',trenchReply:'report',trenchLeave:'report',
 shock:'blast',away:'trolley',rackCall:'trolley',rackSeat:'rack',rackCount:'count',rackRelease:'count'
};
const goldenGroundArt=['golden-trench-materials','golden-loading-materials','sky-golden-canyon','golden-anchor-lintel','golden-anchor-sample'];
function goldenGroundPreload(){
 roomShader.prepare(renderer);
 for(const art of goldenGroundArt)Art.cache('art/'+art+'.webp');
 motorCast.preload([...new Set(Object.values(goldenCastRoles).flat())]);
}
function goldenGroundReady(room){
 return goldenCastRoles[room].every(role=>motorCast.has(role))&&goldenGroundArt.every(art=>Art.image('art/'+art+'.webp'));
}
// Keep the painted study up only while the first download is in progress, and
// lift it on the frame the live room can be drawn.
function goldenGroundCurtain(room,key){
 const painting=storyBackdrop&&backdrop.style.backgroundImage;
 if(!goldenGroundReady(room)){setStoryBackdrop(goldenBackdrop(room,key));return true}
 if(painting){
  setBackdrop('');overlay.style.display='none';
  dissolveStudy(painting);
 }
 return false;
}
// Dissolve a painted study over the first live frames.
function dissolveStudy(painting){
 if(!backdrop.animate||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const still=document.createElement('div');still.className='story-dissolve';still.style.backgroundImage=painting;
 backdrop.style.display='block';backdrop.appendChild(still);
 still.animate([{opacity:1},{opacity:0}],{duration:480,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>{
  if(still.parentNode!==backdrop)return;
  still.remove();if(!backdrop.className)backdrop.style.display='none';
 };
}
// Time since the cue. Every moving mark below eases to rest, so a player may
// leave any line open without a limb drifting away from its contact.
const goldenEase=(t,a,b)=>smoothStep(clamp((t-a)/(b-a),0,1));
// Lines can be skipped at any moment. Damp each gesture and glance toward its
// new mark, so advancing the conversation never snaps an arm or a head.
const goldenMotion={clock:0,setup:null,held:new Map()};
function goldenPace(setup,clock,age){
 const dt=clock-goldenMotion.clock,fresh=goldenMotion.setup!==setup||dt<0||dt>.75;
 if(fresh)goldenMotion.held.clear();
 Object.assign(goldenMotion,{clock,setup,dt:fresh?0:dt,late:age>.6});
}
function goldenHold(name,target,from=target,rate=5.2){
 const goal=[].concat(target),held=goldenMotion.held;
 if(!held.has(name))held.set(name,{x:goldenMotion.late?goal.slice():[].concat(from),v:goal.map(()=>0)});
 const {x,v}=held.get(name),steps=Math.ceil(goldenMotion.dt/.02);
 for(let i=0;i<steps;i++){
  const h=goldenMotion.dt/steps;
  for(let k=0;k<goal.length;k++){v[k]+=h*rate*(rate*(goal[k]-x[k])-2*v[k]);x[k]+=h*v[k]}
 }
 return Array.isArray(target)?x.slice():x[0];
}
const goldenFrom=(pos,yaw,local)=>mountToWorld(local,pos,V.basis(yaw),1);
function goldenReach(pos,yaw,wrist,fingers,palm,weight=1,pole){
 const basis=V.basis(yaw),turn=v=>worldWeaponAxis(v,basis);
 return {wrist:goldenFrom(pos,yaw,wrist),fingers:turn(fingers),palm:turn(palm),weight,pole};
}
const goldenNames={'Mara Senet':'senet','Kade':'kade','Elias Rook':'rook','Nell Ives':'nell'};
const goldenHeads={senet:1.56,kade:1.60,rook:1.68,nell:1.55};
function goldenSpeech(key,age){
 const [actor,line]=quillTalk[key],role=goldenNames[actor];
 const take=hearthSpeech[VoiceBank.key(line,actor)];
 if(p.mission.goldenVisit?.briefing)return {role,jaw:0,talking:false};
 return {role,jaw:recordedJaw(take,age),talking:age<(take?.seconds??line.length*.065)};
}
function goldenTrenchParty(key,t,clock,shot){
 const setup=goldenSetups[key],speech=goldenSpeech(key,t),people=[];
 const at={},add=(role,pos,yaw,extra={})=>{at[role]=V.add(pos,[0,goldenHeads[role],0]);people.push({role,pos,yaw,phase:{senet:.21,kade:.58,rook:.83,nell:.37}[role],...extra})};
 const sway=(phase,scale=1)=>[.022*Math.sin(clock*.43+phase)*scale,-.02+.008*Math.sin(clock*.61+phase*2),.012*Math.sin(clock*.37+phase)*scale];
 const table=[goldenBench[0],0,goldenBench[2]],props={};
 if(['table','offer','sample'].includes(setup)){
  const senet=[.72,0,9.64],yaw=Math.PI,plate=goldenHold('plate',+(key==='plate'&&t>.4),0,3.4);
  // Her left hand stays on the edge of the table. The right hand turns the
  // plate to the light, then returns it to the same easel.
  const lift=plate,wrist=V.mix([.285,1.035,.535],[.375,1.150,.440],lift);
  add('senet',senet,yaw,{body:[.05+.03*Math.sin(clock*.4),-.155+.05*lift,.02],
   hands:side=>side<0?goldenReach(senet,yaw,[-.30,.948,.405],[-.05,-.10,1],[0,-1,-.08]):
    goldenReach(senet,yaw,wrist,[-.22,.10-.20*(1-lift),1],[-.62,-.35,.1])});
  props.plate={lift,wrist:goldenFrom(senet,yaw,V.add(wrist,[-.05,.03,.17]))};
  const given=goldenHold('given',+(key==='stone'&&t>.5),0,3.4),rook=[-1.24,0,8.80],ry=1.16;
  const palm=V.mix([.24,1.02,.30],[.18,1.11,.45],given);
  add('rook',rook,ry,{body:[.04*given,-.03-.06*given,0],hands:side=>side>0&&given>0?
   goldenReach(rook,ry,palm,[-.08,.02,1],[0,1,.12],given):null});
  // Open palm until it touches the bench. The later setups find it there.
  if(key==='stone')props.stone={pos:goldenFrom(rook,ry,V.add(palm,[-.012,.024,.105])),yaw:ry+.3,show:given};
  else if(goldenRooms.trench.lines.indexOf(key)>3||key==='ticket'||key==='ladder')props.stone={pos:[1.0,.901,8.41],yaw:.4,show:1};
  const kade=[-.46,0,9.98];
  add('kade',kade,2.35,{body:sway(1.7),hands:side=>side<0?goldenReach(kade,2.35,[-.235,1.005,.06],[.55,-.45,.62],[1,.1,-.2]):null});
  const lens=[.35,1.03,8.75];
  const look=speech.role==='senet'?at.senet:speech.role==='rook'?at.rook:at.kade;
  for(const actor of people){
   const own=actor.role===speech.role;
   actor.look=actor.role==='senet'?key==='plate'?props.plate.wrist:key==='dig'||key==='identify'?V.mix(lens,at.rook,goldenEase(t,1.1,1.9)):own?V.mix(at.kade,at.rook,.5+.5*Math.sin(clock*.35)):look:
    own?at.senet:look;
   if(actor.role==='rook'&&key==='identify')actor.look=V.mix(at.senet,[1.0,.93,8.41],goldenEase(t,.6,1.4)*(1-goldenEase(t,3.8,4.6)));
  }
 }else{
  const senet=[1.02,0,setup==='report'?6.0:5.15],face=setup==='report'?-.55:setup==='reader'||setup==='pilots'?-1.42:1.20;
  const point=goldenHold('point',['ink','panelCut','panelReading','letters'].includes(key)?1:0,0,3.6);
  const row=key==='letters'?.13*Math.sin(clock*.7):0;
  add('senet',senet,face,{body:sway(.4),hands:side=>side<0&&point>0?
   goldenReach(senet,face,[-.20+row,1.30,.43],[-.10+row*.5,.30,1],[.45,-.75,-.1],point):side>0?
   goldenReach(senet,face,[.235,1.0,.05],[-.55,-.45,.62],[-1,.1,-.2]):null});
  const rook=setup==='report'?[-2.05,0,7.25]:[-1.72,0,5.0],kade=[-.92,0,6.08],ry=1.26,ky=setup==='report'?.28:1.42;
  const open=goldenHold('open',+(['insist','panelWitness'].includes(key)&&t>.4&&t<5.4),0,3.8);
  add('rook',rook,setup==='report'?1.02:ry,{body:sway(2.3)});
  add('kade',kade,ky,{body:sway(1.1),hands:side=>side>0&&open?goldenReach(kade,ky,[.25,1.11,.36],[-.12,.12,1],[-.35,.9,.1],open):
   side<0?goldenReach(kade,ky,[-.235,1.005,.06],[.55,-.45,.62],[1,.1,-.2]):null});
  if(setup==='report'){
   // Nell comes down the walkway once. Later lines find her standing there.
   const k=goldenEase(shot,0,5.1),from=[-.62,0,14.9],to=[.02,0,9.33];
   const yaw=Math.atan2(to[0]-from[0],to[2]-from[2]);
   add('nell',V.mix(from,to,k),yaw,{along:dist(from,to)*k,distance:dist(from,to),strides:8,body:[0,-.035,0]});
  }
  const mark=[3.25,1.92+.35*Math.sin(clock*.31),5.9],speaker=at[speech.role]||at.senet;
  for(const actor of people){
   const own=actor.role===speech.role;
   if(actor.role==='nell')actor.look=at.senet;
   else if(actor.role==='senet')actor.look=setup==='report'?at.nell:point>.2?V.mix(mark,at.rook,goldenEase(Math.sin(clock*.42),.55,.95)):own?V.mix(at.rook,at.kade,.5+.5*Math.sin(clock*.33)):speaker;
   else actor.look=own?(setup==='report'?at.nell:at.senet):key==='ink'||key==='panelReading'||key==='panelCut'?V.mix(at.senet,mark,goldenEase(t,.8,1.9)):speaker;
  }
 }
 return {people,props,speech,setup,table};
}
function goldenPadParty(key,t,clock){
 const setup=goldenSetups[key],speech=goldenSpeech(key,t),people=[],at={};
 const add=(role,pos,yaw,extra={})=>{at[role]=V.add(pos,[0,goldenHeads[role]||1.58,0]);people.push({role,pos,yaw,phase:{senet:.21,kade:.58,nell:.37,fitter:.7,clerk:.12}[role],...extra})};
 const sway=phase=>[.020*Math.sin(clock*.43+phase),-.025+.008*Math.sin(clock*.61+phase*2),.011*Math.sin(clock*.37+phase)];
 const nell=[-1.16,0,3.26],senet=[1.74,0,3.50];
 // The blast reaches each person a moment apart. Everyone flinches, drops
 // with bent knees over planted feet, looks for the hit, then gets moving.
 const shock=key==='shock',hits={kade:.06,nell:.17,senet:.29,fitter:.22,clerk:.36};
 const flinch=role=>{const q=t-hits[role];return goldenHold('flinch '+role,shock?goldenEase(q,0,.18)*(1-goldenEase(q,.55,1.2)):0,0,16)};
 const crouch=role=>{const q=t-hits[role];return goldenHold('crouch '+role,shock?goldenEase(q,.04,.5)*(1-.84*goldenEase(q,2.5,3.9)):key==='away'?.32*(1-goldenEase(t,.4,2.1)):0,key==='away'?.32:0,12)};
 const turned=role=>{const q=t-hits[role];return goldenHold('turned '+role,shock?goldenEase(q,.75,1.4)*(1-goldenEase(q,2.6,3.5)):0,0,7)};
 const low={},wince={},twist={};
 for(const role in hits){low[role]=crouch(role);wince[role]=flinch(role);twist[role]=turned(role)}
 // One arm comes up to shield the face from grit thrown across the pad.
 const shield=(pos,yaw,side,k,rest)=>{
  const up=goldenReach(pos,yaw,[side*.15,1.17,.34],[-side*.42,.88,-.12],[0,.12,-1]),out={weight:1};
  for(const part of ['wrist','fingers','palm'])out[part]=V.mix(rest[part],up[part],k);
  return out;
 };
 const ny=1.02,sy=setup==='count'?-1.5:-1.28;
 const rail=side=>side>0?[-.61,1.062,3.42]:[-.61,1.062,3.84];
 // Hands stay on the near push bar while the rack is moving to the ship.
 const count=setup==='count',tally=goldenHold('tally',+count,0,3.8);
 add('nell',nell,ny,{body:[-.34*twist.nell+.10*wince.nell,-.10-.30*low.nell-.12*wince.nell,-.05*wince.nell,.34*low.nell,.13*low.nell],hands:side=>count?side<0?
   goldenReach(nell,ny,[-.11,1.10,.30],[.75,.18,.62],[.1,.95,-.25],tally):goldenReach(nell,ny,[.13,1.17,.30],[-.72,-.05,.65],[-.55,-.72,-.1],tally):
   side>0?{wrist:[-.665,1.115,3.44],fingers:[.92,-.32,.20],palm:[-.25,-.95,0],weight:1}:shield(nell,ny,-1,low.nell*(1-.25*twist.nell),goldenReach(nell,ny,[-.235,1.0,.05],[.55,-.45,.62],[1,.1,-.2]))});
 const signal=goldenHold('signal',+(key==='away'&&t>.4&&t<4),0,4.2);
 // Her near hand lifts from the push bar to call the crew, then returns.
 const bar={wrist:[1.445,1.112,3.42],fingers:[-.94,-.30,.02],palm:[.25,-.95,0]},call=goldenReach(senet,sy,[-.30,1.30,.25],[-.62,.35,.7],[.2,-.7,.6]);
 const near={weight:1};for(const part of ['wrist','fingers','palm'])near[part]=V.mix(bar[part],call[part],signal);
 add('senet',senet,sy,{body:[.22*twist.senet-.10*wince.senet,-.06-.32*low.senet-.12*wince.senet,.05*wince.senet,.36*low.senet,.14*low.senet],hands:side=>{
  if(side<0&&!count)return near;
  const rest=goldenReach(senet,sy,[side*.235,1.0,.05],[-side*.55,-.45,.62],[-side,.1,-.2]);
  return count?rest:shield(senet,sy,side,low.senet,rest);
 }});
 if(setup==='blast'){
  // Kade drops first, then runs low past Nell toward the open hatch.
  const from=[-2.42,0,1.28],to=[-2.12,0,3.62],distance=dist(from,to),run=goldenEase(t,2.7,4.7),kade=V.mix(from,to,run),y=Math.atan2(to[0]-from[0],to[2]-from[2]);
  const rest=side=>goldenReach(kade,y,[side*.235,1.0,.07],[-side*.45,-.35,.8],[-side,.1,-.2]);
  add('kade',kade,y,{along:distance*run,distance,strides:4,body:[-.10*twist.kade,-.03-.36*low.kade-.10*wince.kade,.05*wince.kade,.36*low.kade,.13*low.kade],
   hands:side=>side<0?shield(kade,y,side,low.kade,rest(side)):rest(side)});
 }
 // The last two trench workers climb during the count. Their paths and
 // pace are continuous across the three camera setups.
 const boarding=clock;
 for(const [role,x,start] of [['fitter',2.05,1.0],['clerk',3.55,3.7]]){
  const distance=12.4,k=clamp((boarding-start)/(distance/1.12),0,1),along=distance*k,z=4.9+along;
  const on=z>goldenRamp.z0&&z<goldenRamp.z1;
  add(role,[x+.35*(1-goldenEase(k,0,.35))*(x<3?1:-1),goldenRampHeight(z),z],0,{along,distance,strides:18,slope:on?goldenRampSlope:0,
   body:[0,(on?-.13:-.05)-.20*low[role],0,.17*low[role],.05*low[role]],look:V.mix([2.75,2.9,16],[-9.5,2.4,30],twist[role])});
 }
 const speaker=at[speech.role]||[2.75,1.7,9];
 for(const actor of people){
  if(actor.look)continue;
  const own=actor.role===speech.role,q=t-hits[actor.role];
  if(actor.role==='nell')actor.look=count&&own?V.mix([-.88,1.2,3.6],at.senet,goldenEase(Math.sin(clock*.55),.1,.8)):own?key==='rackCall'?V.mix([.35,1.2,3.7],[-1.4,1.75,-1.8],goldenEase(t,.3,1.1)):at.senet:speaker;
  else if(actor.role==='senet')actor.look=own?V.mix(at.nell,[-.8,1.64,-1.4],key==='rackRelease'?.72:.2+.2*Math.sin(clock*.4)):speaker;
  else actor.look=[-9.5,2.6,30];
  if(shock){
   // Heads duck away from the flash before anyone dares to look at it.
   const away=goldenFrom(actor.pos,actor.yaw,[actor.role==='senet'?-.25:.25,.35,1.1]);
   const next=actor.role==='kade'?[1.6,2.0,11]:actor.role==='nell'?at.senet:at.nell;
   const mark=q<0?actor.look:q<.62?away:q<2.6?[-9.5,2.6,30]:next;
   actor.look=mark;
  }
 }
 return {people,props:{},speech,setup};
}
function goldenGroundCamera(room,setup,t,phone,aspect){
 const drift=1-Math.exp(-t/16),u=.5+.5*Math.sin(t*.09);
 const views={
  table:[[-.18-.18*drift,1.60,5.55+.36*drift],[-.20,1.14,9.35],.80],
  offer:[[1.42-.10*drift,1.56,6.25+.12*drift],[-.30,1.22,9.15],.74],
  sample:[[-.86+.14*drift,1.60,7.15+.10*drift],[.42,1.15,9.35],.70],
  lintel:[[-1.35-.10*drift,1.66,-.10+.30*drift],[.98,1.66,5.4],.92],
  sign:[[1.18+.10*drift,1.58,2.62],[1.62,1.50,5.6],.76],
  reader:[[-.62+.14*drift,1.58,3.28],[1.16,1.42,5.35],.68],
  pilots:[[.52-.10*drift,1.58,2.72],[-1.36,1.32,5.6],.66],
  report:[[.22+.06*drift,1.64,2.45+.25*drift],[.10,1.26,7.4],.80],
  blast:[[.72,1.55,-2.10+.10*drift],[-1.40,1.55,5.2],.86],
  trolley:[[-.16-.16*drift,1.58,-1.10+.16*drift],[.42,1.27,4.6],.80],
  rack:[[-.75+.18*drift,1.38,.78],[.52,1.02,4.1],.72],
  count:[[1.05-.18*drift,1.56,.10],[-.10,1.28,4.4],.80]
 };
 let [eye,at,fov]=views[setup];
 // A shallow screen gives more of its height to the caption. Tilt down to
 // lift the faces, without changing the lens or their floor contact.
 if(phone)at=V.add(at,[0,-({sample:.17,lintel:.86,blast:.84,trolley:.66,count:.62,rack:.40,report:.46}[setup]||.30)*.42*dist(eye,at)/4,0]);
 if(aspect<1.35)fov=Math.min(1.32,2*Math.atan(Math.tan(fov/2)*1.35/aspect));
 const camera=lookAt(V.add(eye,[.010*Math.sin(t*.71),.007*Math.sin(t*.53+1),0]),at,fov);
 camera.closeupDetail=true;return camera;
}
const goldenFloors=new Map();
function goldenFloorLight(room,stage,lamp){
 const trench=room==='trench';let map=goldenFloors.get(room);
 if(!map){
  const x0=trench?-4.2:-9,z0=trench?-3.2:-5,density=trench?26:20,w=trench?156:432,h=trench?460:560;
  map={w,h,x0,z0,density,planeY:0,layer:'golden '+room,base:new Uint8Array(w*h).fill(255),pixels:new Uint8Array(w*h),revision:0};
  const put=(x,z,rx,rz,a)=>shadeDeckFootprint(map,map.base,x,z,rx,rz,a);
  if(trench){
   put(goldenBench[0],goldenBench[2],1.62,.98,.62);
   for(const x of [-1.02,1.02])for(const z of [-.36,.36])put(goldenBench[0]+x,goldenBench[2]+z,.16,.17,.6);
   for(const [x,z] of [[-3.05,3.35],[-3.15,5.6],[-3,1.35],[1.18,6.35],[.98,11.5],[-2.9,10.9]])put(x,z,.82,.66,.74);
   for(let z=-3;z<15;z+=.8){put(1.72,z,.35,.9,.38);put(-4.05,z,.75,1.0,.55)}
   put(-1.6,9.6,2.7,2.2,.24);
  }else{
   put(2.75,14.6,4.8,5.6,.72);put(2.75,8.9,2.3,1.7,.40);
   for(const [x,z] of [[-5.9,4],[-6.05,6.2],[-5.6,1.5],[6.75,4.9],[-4.9,7.45]])put(x,z,.95,.75,.70);
   for(let z=-4;z<26;z+=1.2){put(-7.7,z,1.2,1.3,.55);put(10,z,1.3,1.3,.55)}
  }
  goldenFloors.set(room,map);
 }
 map.pixels.set(map.base);
 const put=(x,z,rx,rz,a)=>shadeDeckFootprint(map,map.pixels,x,z,rx,rz,a);
 if(!trench){
  const [x,,z]=stage.trolley;put(x,z,1.15,.60,.66);for(const a of [-.74,.74])for(const b of [-.36,.36])put(x+a,z+b,.20,.15,.62);
 }
 for(const actor of stage.people){
  if(actor.pos[1]>.03)continue;
  const [x,,z]=actor.pos,dx=x-lamp[0],dz=z-lamp[2],l=Math.hypot(dx,dz)||1;
  put(x,z,.36,.36,.40);
  for(let i=1;i<6;i++)put(x+dx/l*i*.23,z+dz/l*i*.23,.24+.03*i,.24+.03*i,.23-.027*i);
  for(const side of [-1,1]){
   const f=motorPoolStep(actor,side),at=goldenFrom(actor.pos,actor.yaw,[.105*side,0,f.reach+.045]);
   put(at[0],at[2],.16,.17,.78*(1-clamp(f.lift/.10,0,.8)));
  }
 }
 map.revision++;return map;
}
// The survey relay burns on the second ridge. Smoke leans with the same
// wind that carries dust through the cut.
function goldenRelayFire(r,clock,flare){
 for(let i=0;i<12;i++){
  const age=(clock*.045+i/12)%1;
  r.card('golden-dust/'+i%3,[-13.5+7*age**1.4,3.6+8.5*age,46.4],1.6+5.4*age,i*1.7+age,i%2?1:-1,.62*Math.sin(Math.PI*age)**.7,false);
 }
 for(let i=0;i<4;i++)r.glow([-13.9+.55*i,3.55+.25*Math.sin(clock*(5+i)+i),46],'#ffb060',.9*flare);
}
function goldenMotes(r,camera,room,clock,burst){
 const axes=[camera.basis[0],V.mul(camera.basis[1],.36)];
 for(let i=0;i<26;i++){
  const phase=(clock/(13+i%7)+i*.618)%1,x=room==='trench'?-3.6+6.4*((i*.37)%1)+1.2*(phase-.5):-6.4+9.2*((i*.37)%1)+1.5*(phase-.5);
  const z=(room==='trench'?11:13)+((i*1.93)%15),y=.35+2.7*((i*.71)%1)+.6*phase;
  r.card('golden-dust/'+i%3,[x,y,z],3.2+i%5*.7,.12*Math.sin(i),i%2?1:-1,.085*Math.sin(Math.PI*phase),false,axes);
 }
 if(burst<=0)return;
 for(let i=0;i<22;i++){
  const phase=(clock*.42+i*.271)%1,a=i*2.4;
  const at=room==='trench'?[-3+5.4*((i*.43)%1),4.7-3.6*phase,5.6+i*.52]:[-5.4+3.8*((i*.43)%1)+1.4*phase,.6+2.2*((i*.61)%1)+.6*phase,20-6*phase-(i%6)];
  r.card('golden-dust/'+i%3,at,1.0+2.3*phase,a,i%2?1:-1,.30*burst*Math.sin(Math.PI*phase),false);
 }
}
// Lamps smear toward the camera on the damp deck. Mirror each source in the
// floor, then draw the streak where that reflected ray meets the concrete.
function goldenPuddles(r,camera,flicker){
 const [ex,ey,ez]=camera.eye;
 const streak=(at,width,length,path,power)=>{
  const part=ey/(ey+at[1]),x=ex+(at[0]-ex)*part,z=ez+(at[2]-ez)*part,d=Math.hypot(x-ex,z-ez)||1;
  if(z<ez+.8)return;
  const along=[(x-ex)/d,0,(z-ez)/d];
  for(const [k,s] of [[1,1],[.45,.55]])r.card(path,[x,.014,z],width*s,0,1,power*k,true,[[along[2],0,-along[0]],V.mul(along,length/width*(2-s))]);
 };
 for(const lamp of goldenPadLamps)streak(lamp,.95,3.4,'vent-smoke/0',.62*flicker);
 streak([2.75,3.2,12.2],1.9,2.6,'golden-dust/1',.70*flicker);
}
function renderGoldenGround(s,key){
 const r=renderer,room=s.room==='trench'?'trench':'pad';
 if(goldenGroundCurtain(room,key))return;
 const t=s.time||0,clock=s.groundTime||0,setup=goldenSetups[key];
 // One saved clock per setup. A second line in the same setup continues
 // its camera move instead of jumping to the first mark.
 if(s.groundSetup!==room+'/'+setup){s.groundSetup=room+'/'+setup;s.groundCut=clock}
 if(s.groundRoom!==room){s.groundRoom=room;s.groundEntry=clock}
 const local=clock-(s.groundEntry||0),phone=r.canvas?.clientHeight<=520,aspect=(r.canvas?.clientWidth||16)/(r.canvas?.clientHeight||9);
 goldenPace(room+'/'+setup,clock,clock-(s.groundCut||0));
 const stage=room==='trench'?goldenTrenchParty(key,t,local,clock-(s.groundCut||0)):goldenPadParty(key,t,local);
 const camera=goldenGroundCamera(room,setup,clock-(s.groundCut||0),phone,aspect);
 const blast=key==='shock'?t:key==='trenchLeave'?t:Infinity,burst=blast<9?goldenEase(blast,0,.3)*(1-goldenEase(blast,2.5,9)):0;
 if(burst){
  const shake=.016*Math.exp(-blast*1.7);
  camera.eye=V.add(camera.eye,[shake*Math.sin(blast*31),shake*Math.sin(blast*37+1),0]);
 }
 const dip=burst?1-.45*burst*Math.max(0,Math.sin(blast*17)):1,flicker=dip*(1+.012*Math.sin(clock*7.3)+.009*Math.sin(clock*11.7));
 r.fog=null;r.spaceDust=null;camera.enclosedWorkroom=camera.roomLamps=true;
 let lamp;
 if(room==='trench'){
  const table=['table','offer','sample'].includes(setup);
  lamp=table?goldenTrenchLamps.bench:goldenTrenchLamps.near;
  camera.workLamps=table?[[...goldenTrenchLamps.bench,1.5*flicker],[-1.6,4.6,4.4,5.2],[-1.2,12,42,150]]:
   [[goldenTrenchLamps.near[0],1.36,goldenTrenchLamps.near[2],3.0*flicker],[-2.4,5.6,1.4,15],[-1.2,12,42,170]];
 }else{
  lamp=goldenPadLamps[0];
  const fire=.5+.5*burst;
  camera.workLamps=[[2.75,4.0,12.3,5.4*flicker],[-2.7,4.1,.2,9.5*flicker],[-4.9,3.0,20,20*fire]];
 }
 r.begin(camera,'art/sky-golden-canyon.webp','#e4b58f',prefs.quality,null,{pos:[-510,850,-1050],directional:true},1,null,clock);
 const set=room==='trench'?Landmarks.goldenTrench():Landmarks.goldenLoading(),mesh=(name,part,pos=[0,0,0],scale=1,basis=null,light=null)=>
  r.mesh('golden '+room+' '+name,()=>part,pos,scale,basis,27,'#ffffff',null,light);
 if(room==='pad')stage.trolley=[.35,0,3.68];
 const light=goldenFloorLight(room,stage,lamp);
 roomShader.enter(r);
 mesh('rock',set.rock);mesh('floor',set.floor,[0,0,0],1,null,light);
 if(room==='trench'){
  mesh('bench',set.bench,goldenBench,1,V.basis(Math.PI));mesh('fly',set.fly);
  const [bx,,bz]=goldenBench,rest=[bx-.42,1.03,bz-.03],{plate,stone}=stage.props,lift=plate?.lift||0;
  mesh('plate left',set.plates[0],[bx+.14,1.034,bz+.015],1);
  mesh('plate right',set.plates[1],lift?V.mix([bx-.42,1.034,bz+.015],V.add(plate.wrist,[0,-.06,0]),lift):[bx-.42,1.034,bz+.015],1,V.basis(.25*lift,-.12*lift));
  if(stone?.show>.02)mesh('stone',set.stone,stone.pos,1,V.basis(stone.yaw));
 }else{
  mesh('freighter',set.freighter);mesh('trolley',set.trolley,stage.trolley);
  r.mesh('golden pad panels',Landmarks.goldenPanels,V.add(stage.trolley,[0,goldenTrolleyRack.y,0]),goldenTrolleyRack.scale,V.basis(Math.PI),27);
 }
 for(const actor of stage.people){
  const own=actor.role===stage.speech.role;
  actor.look=goldenHold('look '+actor.role,actor.look,actor.look,5.4);
  actor.jaw=own?stage.speech.jaw:0;actor.eye=camera.eye;actor.fitted=motorCast.standing(actor.role);
  const talk=goldenHold('talk '+actor.role,+(own&&stage.speech.talking),0,6);
  actor.nod=talk*(.016*Math.sin(clock*2.7)+.010*Math.sin(clock*4.3))+(1-talk)*.006*Math.sin(clock*.9+actor.phase*8);
  motorCast.draw(actor,clock,r);
 }
 roomShader.leave(r);
 if(room==='trench'){
  for(const [x,y,z] of Object.values(goldenTrenchLamps))r.glow([x,y-.02,z],'#ffc26d',.27*flicker);
  r.glow([goldenBench[0]-.12,1.05,goldenBench[2]],'#ffd9a0',.18);
 }else{
  for(const [x,y,z] of goldenPadLamps)r.glow([x,y,z-.2],'#d8ecf2',.72*flicker);
  for(const [i,[x,z]] of goldenBeacons.entries())r.glow([x,.16,z],'#ff5a3c',.22+.36*Math.max(0,Math.cos(clock*3.4-i*.9))**3);
  const flare=.55+.12*Math.sin(clock*3.1)+.08*Math.sin(clock*7.7);
  goldenRelayFire(r,clock,flare);
  r.glow([-13.5,4.0,46],'#ff9348',3.4*flare+13*(key==='shock'?Math.exp(-Math.max(0,t-.05)*1.5):0));
 }
 if(room==='pad')goldenPuddles(r,camera,flicker);
 goldenMotes(r,camera,room,clock,burst);
 r.finish(true);
}
