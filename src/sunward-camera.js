'use strict';

// Camera marks are in hull lengths, referenced to the same sockets as the
// running gear. Take a new view on a change of speaker. Interpolating the
// camera through the 300 m between ships would put it inside the formation.
function sunwardShot(s,position,chase){
 const civilian=witnessShip('lighter'),lead=witnessShip('navy0')||witnessShip('navy1')||witnessShip('navy2');
 const still=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const age=s.age,elapsed=age-(s.voiceUntil||0)+witnessSlotSeconds(s.lastCall||'hail');
 const ease=t=>still?.5:smoothStep(clamp(t,0,1));
 function frame(e,eye,aim,lens){
  const basis=V.basis(e.yaw,e.pitch,e.roll||0);
  const local=v=>mountToWorld(v,e.pos,basis,e.scale);
  return lookAt(local(eye),local(aim),lens);
 }
 const key=s.lastCall;

 if(lead&&key==='silence'){
  const k=ease(elapsed/5);
  return frame(lead,[4.8-k,1.2+k,-6.5-k],[.8,.17,.38],.55);
 }
 if(s.ending==='silence'){
  // Both sections keep the lighter's pre-impact centre-of-mass velocity.
  const at=V.add(position,V.mul(s.breakup?.vel||[0,0,0],s.endAge));
  const pose=s.breakup||{yaw:0,pitch:0,scale:4.1};
  return sunwardImpactView({...pose,pos:at},s.endAge);
 }
 if(!civilian)return chase;
 if(lead&&key==='order'){
  const salvo=bolts.filter(b=>b.witnessVolley&&b.age<b.ttl);
  // The leader hits first. Follow the second round through both impacts
  // so losing the first motor doesn't snap the lens onto the lighter.
  const missile=salvo.find(b=>b.patrolRole==='navy1')||salvo[0];
  if(missile){
   const gap=dist(missile.pos,position);
   if(gap<89)return sunwardImpactView(civilian,0,gap);
   const forward=V.unit(missile.vel),right=V.unit(V.cross([0,1,0],forward));
   const offset=V.add(V.mul(right,9.9),V.add([0,3.9,0],V.mul(forward,-9)));
   return lookAt(V.add(missile.pos,offset),V.add(missile.pos,V.mul(forward,2.7)),.59);
  }
  if(s.volley>age)return sunwardImpactView(civilian,0);
  // Move to the illuminated launch collar before the order ends.
  const k=ease(elapsed/2.7);
  return frame(lead,[4.6-k*1.3,1.3-k,4.9-k],[.33,0,.4],.52);
 }
 if(lead&&key==='arrest'){
  const k=ease(elapsed/7.84);
  return frame(lead,[4.9-k,2.35-.58*k,4.6+k],[.08,.08,.2],.52);
 }
 if(lead&&key==='sighted'){
  // Let the two outriders enter the field alongside the lead.
  const k=ease(elapsed/5.2),forward=V.unit(V.sub(position,lead.pos));
  const eye=V.add(lead.pos,V.add([0,11,0],V.mul(forward,-92+13*k)));
  return lookAt(eye,V.add(lead.pos,V.mul(forward,36)),.78);
 }
 if(key==='plea'){
  const k=ease(elapsed/9);
  return frame(civilian,[-4.9-k,1.45+.6*k,-5.2+k],[-.1,.08,-.2],.52);
 }
 if(key==='lists'){
  const k=ease(elapsed/7.4);
  return frame(civilian,[5-k,1.8+.74*k,5+k],[0,.14,.47],.51);
 }
 if(key==='meet'){
  // The freighter turns back towards the gate here. Hold a fixed track
  // instead of rotating the spectator around the vessel with its yaw.
  const k=ease(elapsed/8);
  const eye=V.add(position,V.add([0,11-k*4,0],V.mul(witnessRelaySide,34+4*k)));
  return lookAt(eye,V.add(position,V.mul(witnessRelayTrack,3)),.58);
 }
 const k=ease((s.ending?s.endAge:age)/8.8);
 return frame(civilian,[-4.75+.8*k,2.35-k*.59,-4.7-.76*k],[-.12,.05,.07],.54);
}
function sunwardImpactView(ship,t,gap=0){
 const basis=V.basis(ship.yaw,ship.pitch,ship.roll||0);
 // Frame the *incoming* side. Pull in from behind the salvo, finishing
 // on a fixed mark before impact so the cut to the fragments is seamless.
 const k=smoothStep(clamp((gap-8)/63,0,1));
 const at=mountToWorld([4.95+1.75*k+t*.93,2.1+.4*t,-7.55-20*k-t*.73],ship.pos,basis,ship.scale);
 const aim=mountToWorld([0,0,-.36-13*k],ship.pos,basis,ship.scale);
 return lookAt(at,aim,.55+.32*k);
}

// The fourth container ends at the service joint. Clip the actual ship
// and its fitted rack at that joint rather than substituting a stock wreck.
function breakRellHull({mesh,box,tube,quad,sliceHull},bow,compact){
 const cut=-.68,dir=bow?-1:1;
 const m=sliceHull(Models.ship(7,undefined,compact),bow,cut);
 const rack=sliceHull(Models.rellLighter('rack',compact),bow,cut);
 for(const key of ['p','n','e','c'])m[key]=m[key].concat(rack[key]);
 // The power trunk breaks at two staggered sockets inside a blackened rim.
 box(m,[0,0,cut],[.97,.45,.045],'#282328');
 box(m,[0,.06,cut+.031*dir],[.64,.22,.04],'#110f12');
 for(let i=-4;i<=4;i++){
  const x=i*.088,z=cut+dir*(.07+.026*Math.sin(i*13));
  tube(m,[x,.02,cut],[x,.065,z],.033,.025,'#62524b',7);
  tube(m,[x,.065,z],[x,.064,z+.008*dir],.019,.018,i%3?'#341f15':'#ef6130',7,i%3?0:.44);
 }
 for(let i=-1;i<=1;i+=2){
  box(m,[.73*i,0,cut],[.48,.37,.018],'#353138');
  // The cut also passes through the lower transverse beam.
  box(m,[.59*i,-.197,cut],[.81,.096,.018],'#353138');
  for(const h of [-.11,.11])box(m,[.73*i,h,cut+dir*.014],[.4,.024,.021],'#72523e');
 }
 m.e=m.e.map(x=>x*.24);
 m.canvasDepth=m.canvasAssembly=true;
 m.surfaceTexture='art/material-hull.webp';
 return m;
}

function rellSectionPose(s,bow){
 const t=s.endAge,b=s.breakup,axes=V.basis(b.yaw,b.pitch,b.roll);
 const centre=V.add(s.lastPosition,V.mul(b.vel,t));
 const local=v=>mountToWorld(v,[0,0,0],axes,1);
 const roll=bow?-.087:.16,pitch=bow?.044:-.137,yaw=bow?.074:-.14;
 const basis=V.basis(yaw*t,pitch*t,roll*t).map(local);
 // The smaller drive section recoils faster. Rotate each rigid section
 // about its own centre. No size animation, no reset on a mid-call load.
 const pivot=[0,0,bow?.63:-1.38],v=bow?[.47,.26,1.92]:[-.94,-.52,-3.84];
 const mass=V.add(mountToWorld(pivot,centre,axes,b.scale),V.mul(local(v),t));
 return {pos:V.sub(mass,mountToWorld(pivot,[0,0,0],basis,b.scale)),basis,scale:b.scale};
}
function drawSunwardBreakup(r){
 const s=witnessAssignment()?.witness;
 if(!s?.breakup||s.ending!=='silence'||dist(r.cam.eye,s.lastPosition)>1600)return;
 const compact=!r.gl,t=s.endAge;
 for(const bow of [true,false]){
  const {pos,scale,basis}=rellSectionPose(s,bow);
  r.mesh('rell-section-'+bow+'-'+compact,()=>Models.rellSection(bow,compact),pos,scale,basis,0);
  if(bow)r.mesh('rell-head'+(compact?'-compact':''),()=>Models.rellLighter('head',compact),
    mountToWorld(rellBearing,pos,basis,scale),scale,basis,0);
  const heat=mountToWorld([0,.03,-.68],pos,basis,scale);
  r.glow(heat,'#fe7a32',(.83+.15*Math.cos(21*t))*(.6+6*Math.exp(-t*.92)));
 }
}
