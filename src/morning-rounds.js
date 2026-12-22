'use strict';
// Lane control cuts to the ferry's own traffic camera after the last attacker.
// The convoy is kilometres downrange from the patrol. Its course is in Sunward
// coordinates, with the station, sky and other traffic drawn by renderWorld.
const morningDuration=9;
function openMorningChannel(m){
 if(!m.def?.patrolCall?.ward||m.terminalClosing?.reason||p.system!=='California'||p.port||
    mode!=='flight'||warp||transit||flight.sequence||flight.dockingWait)return;
 const port=defenseStation();
 if(!port)return;
 // Reserve room for the camera and the entire 520 m departure, including
 // the return arc. Do not run an exterior shot inside a station or planet.
 const obstacles=world.filter(e=>!e.dead&&!e.docked&&e.pos&&e.kind!=='waypoint');
 for(let i=0;i<24;i++){
  const yaw=.58+i*2.399963229728653,axes=V.basis(yaw);
  const lateral=3800+500*Math.floor(i/6),height=-550+340*(i%4);
  const start=mountToWorld([lateral,height,-540],port.pos,axes,1);
  if(dist(start,flight.pos)<1500||obstacles.some(e=>dist(e.pos,start)<(hasFixedBerth(e)?berthBodyRadius(e):e.r||1)+920))continue;
  p.oltRelay={age:0,early:!!m.bounty?.warned,start,yaw,lateral,height};
  if(morningUnderFire())p.oltRelay.wait=0;
  return;
 }
}
function morningUnderFire(){
 return simTime-flight.lastHit<1.2||bolts.some(e=>e.who==='enemy'&&!e.victim&&!e.decoy&&
  (e.track||dist(e.pos,flight.pos)<700&&V.dot(e.vel,V.sub(flight.pos,e.pos))>0));
}
function morningChannelValid(s){
 if(p.system!=='California'||mode!=='flight'||p.port||warp||transit||flight.sequence||flight.dockingWait)return false;
 const m=p.mission;
 return m?m.terminalClosing&&!m.terminalClosing.reason&&m.def?.patrolCall?.ward:p.paleWatch?.ferry?.early===s.early;
}
function morningChannel(){
 const s=p?.oltRelay;
 if(s&&s.wait==null&&s.age<morningDuration&&morningChannelValid(s))return s;
}
function updateMorningChannel(dt){
 const s=p?.oltRelay;
 if(!s)return;
 if(!morningChannelValid(s)){delete p.oltRelay;return}
 // Leave the cockpit available for decoys after the last fighter falls.
 // If the fight continues elsewhere, never seize the camera mid-defence.
 if(s.wait!=null){
  s.wait+=dt;
  if(s.wait>5){delete p.oltRelay;return}
  if(morningUnderFire())return;
  delete s.wait;
 }
 if((s.age+=dt)>=morningDuration)delete p.oltRelay;
}
function morningPose(s){
 const t=clamp(s.age/morningDuration,0,1),u=smoothStep(t);
 // Integrate velocity along the heading. A turn-back is flown at reduced
 // thrust, with zero angular velocity at entry and exit. Integrate from
 // channel time so a reload and every frame rate give the same position.
 // The station is to port of the outbound lane. The return heading
 // accounts for the displacement through the turn, not just its start.
 const lateral=s.lateral??3800,height=s.height??-550;
 // At the end of the turn the ship is about 70 m closer to the station
 // and 165 m along the lane. Pitch up to regain the docking plane too.
 const bearing=Math.atan2(70-lateral,540-165),tilt=Math.atan2(-height,Math.hypot(lateral,540));
 const course=q=>s.early?.12*smoothStep(q):.55+(bearing-.55)*smoothStep(q);
 const pitch=q=>s.early?0:tilt*smoothStep(q);
 const speed=q=>s.early?33+48*smoothStep(q):33-15*Math.sin(Math.PI*q)**2;
 const count=32,dt=t*morningDuration/count;
 let x=0,y=0,z=0;
 for(let i=0;i<count;i++){
  const q=t*(i+.5)/count,a=s.yaw+course(q),d=speed(q)*dt;
  const level=d*Math.cos(pitch(q));
  x+=Math.sin(a)*level;y+=Math.sin(pitch(q))*d;z+=Math.cos(a)*level;
 }
 const bank=(s.early?-.045:.38)*Math.sin(t*Math.PI)**2;
 const basis=V.basis(s.yaw+course(t),pitch(t),bank);
 return {pos:V.add(s.start,[x,y,z]),basis,vel:V.mul(basis[2],speed(t)),
  power:s.early?.34+.64*u:.54-.37*Math.sin(Math.PI*t)};
}
function morningCamera(s){
 const craft=morningPose(s),t=s.age/morningDuration,u=smoothStep(t);
 // A tracking shot from the forequarter, across the lock and aft.
 // The drone keeps its horizon while the hospital ferry banks away.
 const az=s.early?1.03+1.42*u:1.58-.22*u;
 const radius=62-9*Math.sin(t*Math.PI)+11*u;
 const eye=mountToWorld([Math.sin(az)*radius,16-23*u,Math.cos(az)*radius],craft.pos,V.basis(s.yaw),1);
 const aspect=renderer.canvas.clientWidth/renderer.canvas.clientHeight||16/9;
 const aim=V.add(craft.pos,[0,-1,0]);
 return {...lookAt(eye,aim,2*Math.atan(.433*Math.max(1,16/9/aspect))),morning:craft};
}
function drawMorningRounds(r,craft){
 const s=morningChannel();
 if(!s)return;
 const {pos,basis,power}=craft,scale=30,hull=Models.morningRounds();
 const previous=r.canvasBody;
 if(!r.gl)r.canvasBody=craft;
 r.mesh('morning-rounds',Models.morningRounds,pos,scale,basis,0);
 r.canvasBody=previous;
 // Keep emitter history in the renderer. Camera sampling must never mutate a save.
 const wakes=r.morningDrives??=new WeakMap();
 let drive=wakes.get(s);
 if(!drive){drive={};wakes.set(s,drive)}
 drive.vel=craft.vel;
 drawDriveExhaust(r,hull,pos,scale,basis,power,0,false,s.age,null,drive,0);
 for(const lamp of hull.runningLights||[]){
  const pulse=(s.age%1.5)<.11?1:.17;
  r.glow(mountToWorld(lamp.pos,pos,basis,scale),lamp.color||'#96d5ff',1.35*pulse);
 }
}
