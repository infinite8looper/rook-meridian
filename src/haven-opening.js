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
const havenWatchLaunch=havenRadio[2].at-1.2;
const havenReveal=havenRadio[3].at+6,havenFire=havenReveal+2,havenChase=havenRadio[5].at-.1,havenBreak=40.25;
const havenEscape=havenBreak+3;

// Packet Nine lies alongside a pressure lock on the outer face of the hub.
// She slides clear on her thrusters before the main drives turn her away.
const packetPath=splinePath([[17,8,-86],[16,10,-98],[0,18,-118],[-52,34,-150],[-118,58,-226],[-168,86,-372],[-196,112,-600],[-214,138,-900],[-226,160,-1300],[-232,176,-1800],[-236,190,-2500]]);
const packetRun=speedCourse([[5.6,0],[9.4,5.5],[12.4,15],[17.5,48],[24,62],[70,62]]);
const packetHold={axis:[-1,0,0],from:7.4,to:11.4};
function havenPacketPlace(t){return packetPath.at(packetRun(t))}
function havenPacketPose(t){return flyPose(havenPacketPlace,t,{gravity:22,bank:.5,hold:packetHold})}

// The three escorts come round the end of the hub over its bridge, then open out
// into stations around the freighter. Each keeps its own line and timing.
// Wing lamps in hull units, and when the escort switches them off.
const havenLamp=[1.48,.07,-.9],havenLampsOut=17.5;
const havenPatrol=[[-38,12,-28],[36,15,-40],[4,32,-62]];
const patrolPaths=[0,1,2].map(i=>splinePath([[300+i*12,104+i*9,470+i*70],[284+i*9,92+i*9,260+i*50],[262+i*7,78+i*9,60+i*26],[206+i*4,70+i*10,-110],[104,72+i*10,-250],[-8,92+i*10,-400],[-90,120,-640],[-140,130,-1000],[-160,140,-1600]]));
// They round the hub while Nell asks for company and are closing on her stern
// when Traffic Control tells her to look back.
const havenWatchLead=4.5;
const patrolRuns=[0,1,2].map(i=>speedCourse([[havenWatchLaunch-1-havenWatchLead,92],[16+i*.4-havenWatchLead,74],[19.5+i*.3-havenWatchLead,60],[24-havenWatchLead,62],[70,62]]));
function havenPatrolPlace(i,t){
 const route=patrolPaths[i].at(190-i*16+patrolRuns[i](t));
 const nose=havenPacketPlace(t+.5),near=havenPacketPlace(t-.5),yaw=Math.atan2(nose[0]-near[0],nose[2]-near[2]);
 const side=V.basis(yaw),[x,y,z]=havenPatrol[i];
 const slot=V.add(havenPacketPlace(t),V.add(V.mul(side[0],x+2.2*Math.sin(t*.61+i*2)),V.add([0,y+1.5*Math.sin(t*.47+i*1.4),0],V.mul(side[2],z))));
 const join=clamp((t+havenWatchLead-16.2-i*.4)/6.4,0,1);
 return V.mix(route,slot,join**3*(10-15*join+6*join*join));
}
function havenPatrolPose(i,t){return flyPose(t=>havenPatrolPlace(i,t),t,{gravity:24,bank:1.15})}

// The raiders climb from below the hub. They are already moving when their
// cloaks drop and ease off once the torpedoes are away.
const havenIntruders=[[330,-400,60],[349,-421,74],[318,-424,82]];
const intruderAim=[0,-20,-30];
const intruderRun=speedCourse([[havenReveal-6,18],[havenFire+1,18],[havenBreak,9]]);
function havenIntruderPlace(i,t){
 const from=havenIntruders[i],axis=V.unit(V.sub(intruderAim,havenIntruders[0]));
 const sway=[2.4*Math.sin(t*.55+i*2),1.8*Math.sin(t*.43+i),0];
 return V.add(from,V.add(V.mul(axis,intruderRun(t)),sway));
}
function havenIntruderPose(i,t){return flyPose(t=>havenIntruderPlace(i,t),t,{gravity:9,bank:.5})}

// Each torpedo falls clear of its rail, lights and keeps accelerating. It
// ends on the plating it was aimed at, found with a ray against the hub.
let havenStrikes;
function havenStrike(i){
 havenStrikes??=havenIntruders.map((_,i)=>{
  const launch=havenFire+i*.51,pose=havenIntruderPose(i,launch);
  const from=mountToWorld([0,-.28,1.7],pose.pos,pose.basis,2.3);
  const aim=[(i-1)*58,8-i*14,-34+i*9],axis=V.unit(V.sub(aim,from));
  const hit=meshContact(Landmarks.havenHub(),from,axis,1600);
  return {launch,from,axis,end:V.add(from,V.mul(axis,(hit?.distance??dist(from,aim))-1.5)),start:pose.vel};
 });
 return havenStrikes[i];
}
function havenTorpedo(i,t){
 const s=havenStrike(i),age=t-s.launch,flight=havenBreak+i*.12-s.launch;
 const q=clamp(age/flight,0,1),reach=dist(s.from,s.end);
 const entry=Math.min(.6,V.dot(s.start,s.axis)*flight/reach);
 // Hermite start at the launching ship's speed, then a steady burn.
 const along=entry*(q-q**2.6)+q**2.6;
 const drop=1.9*Math.sin(Math.PI*Math.min(1,age/1.5))*(1-q);
 return {pos:V.add(V.mix(s.from,s.end,along),[0,-drop,0]),axis:s.axis,lit:smoothStep(clamp((age-.4)/.5,0,1)),age};
}

// The rescue boat breaks out of the smoke below the hub and keeps going.
const boatPath=splinePath([[96,-176,-40],[130,-184,-96],[190,-170,-210],[300,-112,-400],[440,-46,-640],[600,-16,-920],[790,-34,-1240],[1010,-84,-1600],[1400,-180,-2200],[2100,-330,-3200],[2900,-500,-4300]]);
const boatRun=speedCourse([[havenEscape-1.5,12],[havenEscape,34],[havenEscape+4.5,122],[havenEscape+9,104],[75,96]]);
function havenBoatPlace(t){return boatPath.at(boatRun(t))}
function havenBoatPose(t){
 const pose=flyPose(havenBoatPlace,t,{gravity:30,bank:.6});
 // Up to speed and clear of the wreck, the boat cuts its drive and coasts.
 return {...pose,thrust:clamp(.62+pose.push/40,.34,1.2)*(1-smoothRise(t,havenOpeningEnd-3,havenOpeningEnd-.5))};
}
const smoothRise=(t,from,to)=>{const q=clamp((t-from)/(to-from),0,1);return q*q*q*(10-15*q+6*q*q)};
function havenCamera(t){
 if(t<havenRadio[2].at){
  const packet=havenPacketPlace(t),q=smoothRise(t,.4,11.5);
  const eye=V.mix([-560,300,-1180],V.add(packet,[-66,17,-62]),q);
  return lookAt(eye,V.mix([30,10,15],V.add(packet,[12,-4,6]),q),.87-.05*q);
 }
 if(t<havenRadio[3].at){
  // Ahead of the freighter, looking back past her bow. The escorts are
  // already closing over her quarter on the first word of the call.
  const packet=havenPacketPose(t),q=smoothRise(t,havenRadio[2].at,havenRadio[3].at),b=V.basis(packet.yaw,packet.pitch);
  return lookAt(mountToWorld(V.mix([34,-4,48],[-25,10,64],q),packet.pos,b,1),mountToWorld(V.mix([-50,20,-40],[1,-1,-30],q),packet.pos,b,1),.92-.08*q);
 }
 if(t<havenReveal){
  // The same view of the formation, then down to the keel of the station.
  const packet=havenPacketPose(t),q=smoothRise(t,havenRadio[3].at+1.3,havenReveal-1.1),b=V.basis(packet.yaw,packet.pitch);
  const eye=mountToWorld(V.mix([-25,10,64],[-34,-6,52],q),packet.pos,b,1);
  const ahead=V.unit(V.sub(mountToWorld([1,-1,-30],packet.pos,b,1),eye)),below=V.unit(V.sub(V.add(havenIntruderPlace(0,t),[-40,46,0]),eye));
  return lookAt(eye,V.add(eye,V.mix(ahead,below,q)),.84-.30*q);
 }
 if(t<havenChase){
  const pose=havenIntruderPose(0,t),q=smoothRise(t,havenReveal,havenChase),b=V.basis(pose.yaw,pose.pitch);
  return lookAt(mountToWorld(V.mix([-14,6.5,-36],[-5,7.5,-28],q),pose.pos,b,1),mountToWorld([3,-2.5,40],pose.pos,b,1),.86);
 }
 if(t<havenBreak){
  const torpedo=havenTorpedo(1,t),q=smoothRise(t,havenChase,havenBreak),b=V.basis(Math.atan2(torpedo.axis[0],torpedo.axis[2]),Math.asin(torpedo.axis[1]));
  const eye=mountToWorld(V.mix([9,5,-30],[15,9,-62],q),torpedo.pos,b,1);
  return lookAt(eye,V.add(torpedo.pos,V.mul(torpedo.axis,90)),.9);
 }
 const q=clamp((t-havenBreak)/9,0,1),boat=havenBoatPlace(t);
 const wide=[764+q*40,232-q*40,-1090-q*40];
 // Join the boat as she passes and stay ahead of her bow, so the wreck she
 // has left remains behind her for the rest of the scene.
 const join=smoothRise(t,havenEscape+2.4,havenEscape+8.4),turn=smoothRise(t,havenEscape+5,havenOpeningEnd+3);
 const heading=V.unit(V.sub(havenBoatPlace(t+1.6),havenBoatPlace(t-1.6))),b=V.basis(Math.atan2(heading[0],heading[2]),Math.asin(heading[1]));
 const angle=.92-1.25*turn,range=74-26*turn;
 const beside=mountToWorld([range*Math.sin(angle),19-8*turn,range*Math.cos(angle)],boat,b,1);
 const aim=V.mix([30,0,15],V.add(boat,V.mul(b[0],-5)),smoothRise(t,havenEscape+.6,havenEscape+5.6));
 return lookAt(V.mix(wide,beside,join),aim,.87-.07*join);
}

// The station is cut into the pieces it will break into. Preparing them
// takes about a second in all, spread over the calls before the attack.
const havenPlanes=[0,Math.PI,Math.PI/2].map((_,i)=>V.basis([Math.PI,0,Math.PI/2][i]));
function havenBridgeFrame(i){
 const pos=havenDomes[i],axis=V.unit(pos),start=V.mul(axis,i===2?66:161);
 return {start,axis,length:V.len(V.sub(pos,start))-[115,123,108][i]*.84,basis:V.basis(Math.atan2(axis[0],axis[2]))};
}
let havenBridges;
function havenBridgeMesh(i){
 havenBridges??=havenDomes.map((_,i)=>Landmarks.havenBridge(havenBridgeFrame(i).length));
 return havenBridges[i];
}
// [key, mesh, pieces, seed, place, basis, release time, motion, options]
function havenSections(){
 const solid=renderer.gl?{}:{skin:0,stubs:false},list=[
  {key:'hub',mesh:()=>Landmarks.havenHub(),count:18,pos:[0,0,0],basis:V.basis(),mode:17,at:havenBreak+.38,motion:{push:23,spin:.13,blast:[0,18,-32]},options:solid}];
 for(const [i,pos] of havenDomes.entries()){
  const at=havenBreak+i+1,span=havenBridgeFrame(i),basis=havenPlanes[i],drift=V.mul(V.unit(pos),3.2);
  list.push({key:'bridge-'+i,mesh:()=>havenBridgeMesh(i),count:6,pos:span.start,basis:span.basis,mode:17,at:havenBreak+.5,lag:.9/span.length,motion:{push:15,spin:.24,scatter:.8,blast:[0,0,-span.length*.4]},options:solid});
  const shove=[0,(i%2?1:-1)*1.2,0];
  list.push({key:'dome-'+i,mesh:()=>Landmarks.havenDome(i),count:14,pos,basis,mode:17,at:at+.16,ward:i,drift:V.add(drift,shove),motion:{push:21,spin:.17,blast:[0,-24,0]},options:solid});
  list.push({key:'glass-'+i,mesh:()=>Landmarks.havenDome(i).glazing,count:46,pos,basis,mode:25,at,ward:i,drift:V.add(drift,shove),motion:{push:30,spin:.9,scatter:.3,blast:[0,0,0]},options:{skin:0,stubs:false},fade:5.5});
 }
 return list;
}
let havenWreck,havenCutting=null;
function prepareHavenWreck(limit=2.5){
 havenWreck??=havenSections();
 const until=limit===Infinity?Infinity:performance.now()+limit;
 do{
  if(!havenCutting){
   const next=havenWreck.find(s=>!s.pieces);if(!next)return true;
   havenCutting={section:next,work:shatterSteps(next.mesh(),next.count,'haven '+next.key,next.options)};
  }
  const step=havenCutting.work.next();
  if(step.done){
   const s=havenCutting.section;s.pieces=step.value;
   s.motions=s.pieces.map(piece=>pieceMotion(piece,'haven '+s.key,s.motion));
   havenCutting=null;
  }
 }while(limit===Infinity||performance.now()<until);
 return false;
}
function havenSectionFrame(s,t){
 // A district drifts from the moment the hub lets go of its bridge.
 const loose=pieceTravel(t-havenBreak-.5,.7);
 return s.drift?{pos:V.add(s.pos,V.mul(s.drift,loose)),basis:turnAbout(s.basis,[.31,.14,.94],loose*.011*(s.ward===1?-1:1))}:s;
}
function havenPiece(s,piece,t){
 const release=s.at+(s.lag?(piece.center[2])*s.lag:0);
 const frame=havenSectionFrame(s,t);
 return {...piecePose(piece,s.motions[piece.serial],t-release,frame.pos,frame.basis,1,.34),age:t-release};
}
function havenBlast(at,pos,size,id,t,ttl=5.8){
 const age=t-at;if(age<0||age>=ttl)return null;
 const vents=Array.from({length:8},(_,i)=>{
  const a=id*.71+i*2.40,h=Math.sin(i*4.33+id)*.83;
  return {axis:V.unit([Math.cos(a),h,Math.sin(a)]),delay:i?.18+i*.23:0,span:i?1.25+i*.10:3.9,twist:a};
 });
 return {type:'detonation',pos,size,age,ttl,roll:id,vents};
}
function drawHavenWreck(r,t){
 prepareHavenWreck(Infinity);
 for(const s of havenWreck){
  if(t<s.at)continue;
  const fade=s.fade?1-smoothStep(clamp((t-s.at-s.fade*.45)/(s.fade*.55),0,1)):1;
  if(fade<=0)continue;
  for(const piece of s.pieces){
   const pose=havenPiece(s,piece,t),key='haven wreck '+s.key+'/'+piece.serial;
   if(s.mode===25){
    if(fade*piece.radius>1)r.mesh(key,()=>piece.mesh,pose.pos,Math.max(.05,fade),pose.basis,25);
    continue;
   }
   drawPiece(r,key,piece,pose,1,s.mode);
   if(pose.age<0||s.key.startsWith('bridge'))continue;
   // Torn compartments burn while their air lasts. Smoke leaves each tear
   // and is left behind by the piece which shed it.
   const tear=mountToWorld(V.mul(piece.torn,1.1),pose.pos,pose.basis,1),heat=Math.exp(-pose.age*.22),n=piece.serial+s.key.length*3;
   const flicker=.78+.22*Math.sin(t*11+n*2.3)*Math.sin(t*7.1+n);
   r.glow(tear,n%3?'#ff7f3c':'#ffb56c',(15+8*(n%3))*heat*flicker);
   if(n%2)continue;
   for(let k=0;k<4;k++){
    const old=(t*.42+k/4+n*.13)%1,born=old*6;
    if(born>pose.age)continue;
    const past=havenPiece(s,piece,t-born),root=mountToWorld(piece.torn,past.pos,past.basis,1);
    const away=V.mul(s.motions[piece.serial].axis,born*(5+n%4));
    r.card('vent-smoke/'+(n+k)%3,V.add(root,away),16+born*13,n+born*.16,k%2?1:-1,.34*Math.sin(Math.PI*Math.min(1,old*1.02))*heat);
   }
  }
 }
}
function renderHavenOpening(t){
 const r=renderer,up=V.basis(),sky='art/sky-haven.webp';
 const star={pos:[165000,71000,-298000],radius:2540,color:'#fdd9a5'};
 if(t<havenBreak)prepareHavenWreck();
 const blasts=[];
 const addBlast=(at,pos,size,id,ttl)=>{const f=havenBlast(at,pos,size,id,t,ttl);if(f)blasts.push(f)};
 // Three hits on the plating, then the magazines and each district in turn.
 for(const i of havenIntruders.keys())addBlast(havenBreak+i*.12,havenStrike(i).end,95+i*14,11+i,2.4);
 addBlast(havenBreak+.3,[0,18,-32],520,0);addBlast(havenBreak+.34,[30,60,-70],240,6,4.2);
 for(const [i,pos] of havenDomes.entries()){
  addBlast(havenBreak+i+1,pos,265+i*19,i+1);
  addBlast(havenBreak+.62+i*.2,V.mul(V.unit(pos),i===2?120:250),92,i+20,2.6);
 }
 let camera=havenCamera(t);
 const light=detonationLight(blasts,camera.eye);
 if(light)camera={...camera,blastLight:{...light,reach:light.reach*1.5}};
 r.fog=null;r.spaceDust=null;r.begin(camera,sky,'#87b7a2',prefs.quality,null,star);
 if(t<havenBreak+.38)r.mesh('haven hub',Landmarks.havenHub,[0,0,0],1,up,17);
 for(const [i,pos] of havenDomes.entries()){
  const end=havenBreak+i+1,span=havenBridgeFrame(i),ward=t<end+.16&&havenSectionFrame({pos,basis:havenPlanes[i],ward:i,drift:V.add(V.mul(V.unit(pos),3.2),[0,(i%2?1:-1)*1.2,0])},t);
  if(ward)r.mesh('haven district '+i,()=>Landmarks.havenDome(i),ward.pos,1,ward.basis,17);
  if(t<end)r.mesh('haven pressure glass '+i,()=>Landmarks.havenDome(i).glazing,ward.pos,1,ward.basis,25);
  if(t<havenBreak+.5){
   r.mesh('haven bridge '+i,()=>havenBridgeMesh(i),span.start,1,span.basis,17);
   for(let k=1;k<=4;k++){
    const lamp=V.add(span.start,V.mul(span.axis,k*span.length/5));lamp[1]+=8;
    r.glow(lamp,(k+i)%3?'#ffd39b':'#87dee6',2.1);
   }
  }
 }
 if(t>=havenBreak+.38)drawHavenWreck(r,t);
 if(t<havenReveal){
  const packet=havenPacketPose(t),power=t<7.6?.05:drivePower(packet,.34,9);
  drawShip(49,packet.pos,7,packet.basis,'#a59572',power,r);
  // Side thrusters push her off the lock, then catch her.
  const puff=t>5.5&&t<9.6?packet.slide:0;
  if(Math.abs(puff)>.15)for(const z of [-14,11]){
   const side=Math.sign(puff),root=mountToWorld([-side*6.3,0,z],packet.pos,packet.basis,1);
   queueDriveJet(r,root,V.mul(packet.basis[0],-side),.5,Math.min(.9,Math.abs(puff)*.35),[.72,.86,1],t*9+z);
  }
 }
 if(t>=havenWatchLaunch-1-havenWatchLead&&t<havenReveal)for(const i of havenPatrol.keys()){
  const pose=havenPatrolPose(i,t);
  drawShip(5,pose.pos,2.3,pose.basis,'#748990',drivePower(pose,.62,26),r);
  // They come out of the cloud with landing lamps lit, so the eye finds
  // three ships on the call. The lamps go out as they join the packet.
  const lit=1-smoothStep(clamp((t-havenLampsOut)/1.5,0,1));
  if(lit>0)for(const side of [-1,1])r.glow(mountToWorld([side*havenLamp[0],havenLamp[1],havenLamp[2]],pose.pos,pose.basis,2.3),'#ffe9c4',2.4*lit);
 }
 if(t>=havenReveal-4&&t<havenReveal){
  // Nell sees three cold drives under the keel before the cloaks drop.
  const seen=smoothStep(clamp((t-havenReveal+4)/1.6,0,1));
  for(const i of havenIntruders.keys())r.glow(havenIntruderPlace(i,t),'#c2b4ff',(11+3*Math.sin(t*5+i*2))*seen);
 }
 if(t>=havenReveal&&t<havenBreak){
  const reveal=clamp((t-havenReveal)/1.18,0,1);
  for(const i of havenIntruders.keys()){
   const pose=havenIntruderPose(i,t),model=shipMesh(38),size=2.3;
   if(reveal<1){
    const bounds=contactTree(model),plane=bounds.lo[2]+(bounds.hi[2]-bounds.lo[2])*(1-reveal);
    r.mesh('haven unidentified',()=>model,pose.pos,size,pose.basis,0,'#ffffff',null,null,plane);
    r.glow(mountToWorld([0,0,plane],pose.pos,pose.basis,size),'#a694ee',3.2*Math.sin(Math.PI*reveal));
   }else drawShip(38,pose.pos,size,pose.basis,null,.79,r);
  }
 }
 if(t>=havenFire&&t<havenBreak+.4)for(const i of havenIntruders.keys()){
  const s=havenStrike(i);if(t<s.launch||t>havenBreak+i*.12)continue;
  const torpedo=havenTorpedo(i,t),b=V.basis(Math.atan2(torpedo.axis[0],torpedo.axis[2]),Math.asin(torpedo.axis[1]),torpedo.age*.5+i);
  r.mesh('flying-missile-torpedo',()=>missileBody('torpedo'),torpedo.pos,1.35,b);
  if(torpedo.lit>.02){
   const back=V.mul(torpedo.axis,-1),tail=V.add(torpedo.pos,V.mul(back,3.1));
   queueDriveJet(r,tail,back,.55,torpedo.lit*1.1,[.76,.58,1],t*9+i);
   r.beam(V.add(tail,V.mul(back,9+20*torpedo.lit)),tail,'#8f6ed2',.34*torpedo.lit);
   r.glow(tail,'#e6d3fa',2.3*torpedo.lit);
  }
 }
 if(t>=havenEscape-1.4){
  const boat=havenBoatPose(t);
  r.mesh('haven relief boat',Landmarks.havenBoat,boat.pos,1,boat.basis,0);
  for(const side of [-1,1]){
   const mouth=mountToWorld([side*5.05,-1.33,-14],boat.pos,boat.basis,1);
   queueDriveJet(r,mouth,V.mul(boat.basis[2],-1),1.30,boat.thrust*1.28,[1,.63,.3],t*9+side);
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
