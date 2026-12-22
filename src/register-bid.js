'use strict';
// The outgoing cradle faces the approach. Once the relay has confirmed a
// sale its packet leaves along the rails and brakes clear of the antennas.
function auctionLeg(m){
 return p?.slot==='register'&&m?.source==='story'&&m.index===3;
}
const auctionSlot=[0,-3.46,-3.65];
function exchangeSite(m,st){
 if(m.exchange)return m.exchange;
 let yaw,pitch,origin;
 for(let i=0;i<18;i++){
  yaw=flight.yaw+i*2.4;
  pitch=clamp(flight.pitch+(i===0?.075:i%2?.27:-.27),-.86,.86);
  origin=mountToWorld([0,0,st.kind==='scan'?1860:490],flight.pos,V.basis(yaw,pitch),1);
  if(!world.some(e=>!e.dead&&dist(e.pos,origin)<(e.r||0)+460)&&
     !hazardZones.some(z=>z.star&&dist(z.pos,origin)<z.r+460))break;
 }
 // Older saves in combat or recovery have already heard the confirmation.
 return m.exchange={origin,yaw:yaw-.38,pitch:pitch+.08,elapsed:st.kind==='scan'?0:8,
  cases:[{aboard:false}]};
}
function exchangeCasePose(site){
 const launch=clamp(site.elapsed/7,0,1),clear=smoothStep(clamp((site.elapsed-1.5)/5.5,0,1));
 const socket=auctionSlot.slice();
 socket[2]-=58*smoothStep(launch);
 return {pos:mountToWorld(socket,site.origin,V.basis(site.yaw,site.pitch),1),
  yaw:site.yaw+.36*clear,pitch:site.pitch+.37*clear,roll:-.42*clear};
}
function deployExchange(m,st){
 const site=exchangeSite(m,st),{yaw,pitch,origin}=site;
 const relay=add('beacon',Story[3].steps[0].targetName,origin.slice(),{
  mission:true,exchangeRelay:true,bidRead:st.kind!=='scan',yaw,pitch,r:17
 });
 const pose=exchangeCasePose(site),record=site.cases[0];
 const shell={mission:true,auctionShell:true,r:1.45,yaw:pose.yaw,pitch:pose.pitch,roll:pose.roll};
 if(st.kind==='salvage'){
  delete m.claimsWing;
  record.pos??=pose.pos;
  return deployRecoveryCases(site,st,'bidCase',()=>({...shell,name:st.targetName}));
 }
 add('beacon',st.kind==='scan'?'Outgoing tray':'Locked courier case',pose.pos,shell);
 if(st.kind==='scan')return relay;
 // Approach from the flanks so the relay doesn't screen all three
 // cutters. Their original flight numbers survive losses and re-entry.
 let first,order;
 for(let i=0;i<st.count-m.n;i++){
  const saved=m.claimsWing?.[i],slot=saved?.cutterSlot??(i+m.n);
  const offset=[[-200,48,136],[185,71,225],[-117,-95,332]][slot];
  const pos=mountToWorld(offset,origin,V.basis(yaw+.38,pitch-.08),1);
  const fighter=makeEnemy(pos,true,slot,{...st,enemyName:st.enemyName+' '+(slot+1)});
  fighter.cutterSlot=slot;fighter.yaw=yaw+Math.PI;
  restoreClaimsFighter(fighter,i,m);
  if(slot===site.objective)order=fighter;
  first??=fighter;
 }
 return order||first;
}
function advanceExchange(dt){
 const m=p.mission;
 if(!auctionLeg(m)||m.system!==p.system||!m.exchange||step()?.kind==='scan')return;
 const site=m.exchange;
 if(site.elapsed>=7||site.cases[0].caught)return;
 const parcel=world.find(e=>e.auctionShell&&!e.dead);
 if(!parcel)return;
 if(parcel.tractor?.haul!=null){site.cases[0].caught=true;return}
 site.elapsed=Math.min(7,site.elapsed+dt);
 Object.assign(parcel,exchangeCasePose(site));
}
function readExchange(e){
 if(!auctionLeg(p.mission)||!e.exchangeRelay&&!e.auctionShell)return false;
 if(step()?.kind==='scan'){
  if(!inInteractionRange(e,flight.pos)){notify('Approach the outgoing dish · N then E');return true}
  sound('exchangeSale');log('Exchange · Outgoing bid accepted. Courier lock active until the cutters stand down.');
  progressStage();
 }else if(step()?.kind==='kill')notify('Case locked · Clear the cutters first (R)');
 else {missionTarget();notify('Case released · E to retrieve the auction receipt')}
 return true;
}

function auctionCamera(c,t){
 // Ada's final recovery instruction can be carried across the cut.
 // Index by the actual speaker frame so a carried line cannot shift a reveal.
 const cue=c.frames[c.index],end=c.chapter.outro.indexOf(cue);
 const shot=cue.inProgress?6:end<0?c.chapter.scenes.indexOf(cue):3+end;
 const f=1-Math.exp(-.24*t);
 const [eye,at,angle]=[
  [[-15+1.25*f,-2+.9*f,-28-.45*f],[-4.78,.17,0],.56],
  [[8.62+1.94*f,3.8,-14-.94*f],[-2,-1.2,2],.73],
  [[-2.3+.82*f,-2.31,-8.21+.48*f],[0,-3.53,-3.75],.57],
  [[-.11+.14*f,2.51,-2.89+.08*f],[.012,.036,-.052],.397],
  [[.739-.083*f,1.29,-1.153+.1*f],[.515,.065,-.089],.61],
  [[-36.5-1.4*f,5.9,20-2.8*f],[0,.55,0],.414],
  [[-.42+.17*f,2.32,-3.34],[0,-.11,0],.48]
 ][shot];
 let fov=angle;
 const desk=shot===3||shot===4||shot===6;
 if(typeof innerHeight==='number'&&innerHeight<530){
  at[1]-=dist(eye,at)*(desk?.025:.051);fov*=1.1;
 }
 if(typeof innerWidth==='number'&&typeof innerHeight==='number'&&innerWidth/innerHeight<1.5)
  fov=2*Math.atan(Math.tan(fov/2)*1.5*innerHeight/innerWidth);
 const camera=lookAt(eye,at,fov);
 camera.bid={shot,t,desk};camera.closeupDetail=true;
 return camera;
}

function renderAuction(r,camera){
 const {shot,t,desk}=camera.bid;
 const short=typeof innerHeight==='number'&&innerHeight<530;
 const departure=shot===5,wide=shot===0;
 const key=V.unit(departure?[-.16,.65,.82]:desk?[-.7,.6,-.65]:[-.69,.56,-.52]);
 const light={weight:1,ambient:desk?[.105,.105,.115]:[.068,.08,.092],rays:[
  {axis:key,rgb:desk?[1.52,1.01,.61]:[1.49,1,.59]},
  {axis:V.unit(departure?[-.81,.16,-.55]:[.62,-.3,-.83]),rgb:[.21,.3,.46]}
 ]};
 if(!r.gl){
  light.ambient=light.ambient.map(Math.sqrt);
  for(const ray of light.rays)ray.rgb=ray.rgb.map(v=>Math.sqrt(v)*.77);
 }
 r.fog=null;r.spaceDust=null;r.projectorContacts=null;r.projectorContact=null;r.canvasBody=null;r.riftDetail=null;
 const loc=(x,y,z)=>mountToWorld([x,y,z],camera.eye,camera.basis,1);
 const sun={pos:departure?loc(-882,277,2840):wide?loc(short?-1960:-1412,694,2920):loc(-2030,1340,2920),lightPos:V.mul(key,4000),radius:departure?32:42,color:'#ffb467',haze:departure?.82:wide?.61:0};
 const planetLight={weight:1,ambient:departure?[.045,.055,.082]:[.05,.073,.093],rays:[
  {axis:V.unit(mountToWorld(departure?[-.17,.71,.9]:[-.72,.57,-.07],[0,0,0],camera.basis,1)),rgb:departure?[.72,.32,.124]:[.47,.64,.55]}
 ]};
 r.begin(camera,'art/sky-liberty.webp',departure?'#ffbea2':'#83e6d9',prefs.quality,null,desk?null:sun,.27,{
  sample:pos=>V.len(pos)>1500?planetLight:light
 });
 if(desk){drawAuctionReceipt(r,t,shot-3);r.finish(true);return}
 const path=departure?'art/planet-greyhaven.webp':planetSurfacePath({name:'New London',texture:'terran'},'New London');
 r.mesh('large-planet',()=>sphereMesh(144,96),departure?loc(-250,-2000,2200):loc(-364,-2370,2100),
  2200,V.basis(.52+.0009*t,.16),1,departure?'#d2c2af':'#72babc',path);
 if(departure){
  r.glow(sun.pos,'#ffad57',394);
  drawInfirmaryLaunch(r,[0,0,0],V.basis(0,.032,-.034),t);
  for(let i=0;i<3;i++){
   const at=loc(i*28-24-t*.86,(short?33+14*i:22+9*i),196+i*85);
   drawRegisterHauler(r,registerBerths[i],at,V.basis(-.39),4.25,t,dist(camera.eye,at));
  }
 }else{
  const at=shot===1?[-42,-1,42]:[0,0,0];
  drawAuctionExchange(r,at,V.basis(),t,false);
  drawAuctionCase(r,V.add(at,auctionSlot),V.basis(),t);
  if(shot===1)drawShip(ship().model,[0,0,.33*t],pilotHullScale,V.basis(-.36,.04,-.08),ship().livery||null,.59,r,false,false,t,null,pilotHullFinish());
  if(wide){
   r.glow(sun.pos,'#ffbe77',310);
   // Three unmarked tails on the outbound leg. The same hulls protect
   // the relay when the outgoing carrier is read.
   const formation=[[-44,11.2,108],short?[-85,11.9,158]:[-35,21.3,158],[-89,5.7,214]];
   formation.forEach(([x,y,z],i)=>{
    const pos=loc(x-2.4*(1-Math.exp(-.23*t)),y+.16*Math.sin(.52*t+i),z);
    drawShip([27,28,24][i],pos,3,V.basis(-1.62,.028,-.23),'#d5d6ce',.44,r,false,false,t,null,registerBerths[7+i].finish);
   });
  }
 }
 r.finish();
}
