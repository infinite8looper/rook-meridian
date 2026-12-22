'use strict';
// The customs and weather feeds can arrive while Rook is still several
// jumps away. Stage at the sender without switching systems or touching
// flight entities. Rook's reverse angles keep the receiver's local sky.
function registerFeedCamera(ci,age){
 if(ci.chapter!==Story[ci.number-1]||![7,10].includes(ci.number))return null;
 const frame=ci.frames[ci.index],closing=ci.chapter.outro.includes(frame);
 const customs=ci.number===7;
 const subject=frame.shot==='ship'?'receiver':frame.shot==='station'?'station':
  customs?'tender':'weather';
 const travel=1-Math.exp(-age*.19);
 let eye,at=[0,0,0],fov=.73;
 if(subject==='weather'){
  const detail=closing&&frame.shot==='signal';
  eye=detail?[1.3-travel,.54,-7.65+.48*travel]:[-.85+1.2*travel,3.45,-10.7+.95*travel];
  at=[0,detail?.15:-.04,0];
 }else if(subject==='station'){
  eye=customs?[114-61*travel,102,-313+27*travel]:[113-49*travel,64,-266+18*travel];
  at=[0,customs?-6:-5,0];
 }else if(subject==='tender'){
  eye=frame.shot==='planet'?[36-16*travel,12,-48+7*travel]:
      closing?[-17+4*travel,4,-28+3*travel]:[19-5*travel,6,-25+2*travel];
  at=[0,-.6,0];
 }else{
  eye=[(closing?1:-1)*(12-4*travel),4.7,-15+1.8*travel];
  at=[0,-.5,0];
 }
 const forward=V.unit(V.sub(at,eye));
 const short=typeof innerHeight==='number'&&innerHeight<530;
 if(short){
  forward[1]-=subject==='station'?.056:.085;
  if(subject==='station')fov=.86;
  if(subject==='weather'&&closing&&frame.shot==='signal')fov=.81;
 }
 const camera=lookAt(eye,V.add(eye,forward),fov);
 camera.closeupDetail=true;
 camera.feed={subject,age,closing,customs,wide:frame.shot==='planet'};
 return camera;
}
function customsKnock(age){
 const phase=age%3.6;
 return phase>=.32&&phase<.54||phase>=.74&&phase<.96||phase>=1.94&&phase<2.24;
}
function drawWeatherRelay(r,pos,scale,basis,t,active){
 r.mesh('freight-weather-relay',Landmarks.freightWeatherRelay,pos,scale,basis);
 const lamp=(v,c,s)=>r.glow(mountToWorld(v,pos,basis,scale),c,s*scale);
 for(const s of [-1,1])lamp([s*1.17,.57,0],'#ffbc5b',.061);
 lamp([0,1.44,-.285],active?'#baf6ff':'#ffb349',.095+.052*Math.cos(t*4));
 if(active)for(let i=0;i<3;i++){
  const phase=(t*2.25+4-i*.21)%1;
  lamp([.14*(i-1),-.29,-1.09],'#ffb545',.065+.22*Math.exp(-phase*5));
 }
}
function renderRegisterFeed(r,camera){
 const {age,subject,customs,closing,wide}=camera.feed;
 const receiver=subject==='receiver';
 const sky=receiver?regionArt():customs?'greenwater':'rheinland';
 const color=receiver?sys().color:customs?'#e69ba7':'#bbad8b';
 const lights={ambient:customs&&subject==='station'?[.23,.26,.29]:[.094,.11,.145],weight:1,rays:[
  {axis:V.unit([-.85,.58,-.55]),rgb:[1.54,1.02,.58]},
  {axis:V.unit([.63,.4,.81]),rgb:[.35,.55,.88]}
 ]};
 if(!r.gl){
  lights.ambient=lights.ambient.map(Math.sqrt);
  for(const ray of lights.rays)ray.rgb=ray.rgb.map(v=>Math.sqrt(v)*.77);
 }
 r.fog=null;r.spaceDust=null;r.projectorContacts=null;r.projectorContact=null;r.canvasBody=null;r.riftDetail=null;
 const place=(x,y,z)=>mountToWorld([x,y,z],camera.eye,camera.basis,1);
 // The star sits just above the port wing. Keep it below the title on
 // short displays and out of frame on the reverse and receiver angles.
 const sun={pos:subject==='weather'&&camera.eye[1]>2?[-940,-775,2820]:[-2400,1490,-1470],radius:44,color:'#e1edff'};
 r.begin(camera,'art/sky-'+sky+'.webp',color,prefs.quality,null,sun,.69,{sample:()=>lights});
 const body=receiver?world.find(e=>e.kind==='planet'&&!e.dead):
  customs?{name:'New Tokyo',texture:'terran'}:{name:'Holstein',texture:'ocean'};
 if(body){
  const globe=planetSurfacePath(body,receiver?p.system:customs?'New Tokyo':'Frankfurt');
  const pos=wide?place(1310,-685,2100):receiver?place(closing?-1800:1760,-1930,1690):subject==='station'?place(1500,-1840,1800):place(closing?-510:320,-2600,1940);
  r.mesh('sphere',r.sphere,pos,wide?1770:2260,V.basis(1.28+age*.002),1,color,globe);
 }
 const origin=[0,0,0];
 if(subject==='station'){
  if(customs)visitSlateLanding({pos:origin},r,V.basis(.43),age);
  else r.mesh('s1',()=>Models.station(1),origin,35,V.basis(.44));
 }else if(subject==='tender'){
  drawShip(7,origin,5.2,V.basis(wide?1.84:Math.PI+.1,.015),null,.52,r,false,
    !wide&&!closing&&customsKnock(age),age,null,hullFinish(hash('Senda')));
 }else if(receiver){
  drawShip(ship().model,origin,pilotHullScale,V.basis(closing?2.82:.51,.045),ship().livery||null,
   .46,r,false,false,age,null,pilotHullFinish());
 }else drawWeatherRelay(r,origin,1,V.basis(-.27,0,.063),age,closing);
 r.finish();
}
// A direct scan can succeed before Ena finishes explaining the seal.
// Hold only the reply, never the interceptors or the new objective.
function announceRelayDefense(m,st){
 if(!publicRelayLeg(m)||st.kind!=='kill'||!radio||!AudioDeck.isSpeaking()||
    Story[9].steps[0].radio!==radio.speaker+' — '+radio.line)return false;
 radio.relayReply=st;
 return true;
}
function publicRelayLeg(m){
 return p.slot==='register'&&m?.source==='story'&&m.index===9;
}
function placePublicRelay(m){
 // A rebuild removes mission entities, so retain the surveyed coordinates
 // through combat, objective changes and a save made beside the array.
 m.relaySite??={pos:forwardPoint(410,10,6),yaw:flight.yaw-.27,pitch:flight.pitch};
 const site=m.relaySite;
 return add('beacon',Story[9].steps[0].targetName,site.pos.slice(),{
  weatherRelay:true,transmitting:m.step>0,mission:true,scale:6,r:31,yaw:site.yaw,pitch:site.pitch,roll:.063
 });
}
