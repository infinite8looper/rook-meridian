import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function enter(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:2,rank:5,copperSurvey:1,borderSurvey:1,system:'California',port:null});
 p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:7};
 spawnLocal();enterFlight();placeWitnessArrival('New York');updateFlight(.05);
 const light=witnessShip('lighter'),s=witnessState();
 function screen(cam,at){
   const d=V.sub(at,cam.eye),[r,u,f]=cam.basis,z=V.dot(d,f),h=2*Math.tan(cam.fov/2)*z;
   return [.5+V.dot(d,r)*9/(16*h),.5-V.dot(d,u)/h,z]
 }
 function framed(at){
   const [x,y,z]=screen(flightCamera(0),at);
   return z>0&&x>.03&&x<.97&&y>.15&&y<.81;
 }`);
 return run;
}

test('the surveyed broadcast frames the actual actors and holds the firing lane through to impact',()=>{
 const run=enter();
 const metrics=run(`(()=>{
   let cold=0,frame=0,lost=[],near=Infinity,tracked=0,cut=[];
   const heard=[];
   for(let i=0;i<1600&&step().kind==='witness';i++){
     const cam=flightCamera(0),key=s.lastCall;
     if(heard.at(-1)!==key)heard.push(key);
     const lead=witnessShip('navy0');
     const rounds=bolts.filter(b=>b.witnessVolley&&b.age<b.ttl);
     if(key==='plea'&&V.len(light.vel)<.001&&!npcDrivePower(light))cold++;
     if(key==='order'&&rounds.length&&!light.dead){
       tracked++;
       if(!rounds.some(b=>framed(b.pos)))lost.push([s.age,dist(rounds[0].pos,light.pos),rounds.map(b=>screen(cam,b.pos))]);
     }else{
       const actor=key==='silence'||(!s.ending&&['arrest','sighted','order'].includes(key))?lead.pos:s.lastPosition||light.pos;
       if(!framed(actor)&&cut.length<6)cut.push([s.age,key,screen(cam,actor)]);
     }
     for(const e of world)if(e.witnessRole&&!e.dead)near=Math.min(near,dist(cam.eye,e.pos)-e.r);
     frame++;updateFlight(.05);
   }
   return {cold,frame,lost,near,tracked,cut,heard,ending:p.sunwardWitness};
 })()`);
 assert.equal(metrics.ending,'silence');
 assert.deepEqual([...metrics.heard],['hail','lists','meet','sighted','arrest','plea','order','mayday','silence']);
 assert.ok(metrics.near>1&&metrics.cold>100&&metrics.tracked>20,JSON.stringify(metrics));
 assert.equal(metrics.cut.length,0,JSON.stringify(metrics));
 assert.equal(metrics.lost.length,0,JSON.stringify(metrics));
});

test('the lighter splits between containers with stable caps, rigid pivots and a repeatable cold resume',()=>{
 const run=enter();
 run(`s.heard=7;s.age=52;hurt(light,10000,10000,'explosive',false);
 const split=(age,bow)=>rellSectionPose({...s,endAge:age},bow);
 const point=(pose,v)=>mountToWorld(v,pose.pos,pose.basis,pose.scale);
 const arm=[.8,.12,-.68];
 for(const bow of [true,false]){
   if(dist(point(split(0,bow),arm),mountToWorld(arm,s.lastPosition,V.basis(light.yaw,light.pitch,light.roll||0),light.scale))>.0001)throw Error('broken registration');
   for(const t of [0,.3,.65,2,4]){
     const pose=split(t,bow);
     if(Math.abs(dist(point(pose,arm),pose.pos)-light.scale*V.len(arm))>.0001)throw Error('scale drift');
   }
   for(const compact of [true,false]){
     const m=Models.rellSection(bow,compact);
     if(!m.p.length||m.p.length!==m.n.length||m.c.length!==m.p.length||m.e.length*3!==m.p.length||!m.p.every(Number.isFinite))throw Error('invalid fragment');
     for(let i=2;i<m.p.length;i+=3)if((m.p[i]+.68)*(bow?1:-1)<-.12)throw Error('fragment spans joint');
   }
 }
 s.endAge=2;const pose=split(2,true);save();startPilot('classic');`);
 assert.ok(run("dist(rellSectionPose(witnessState(),true).pos,pose.pos)<.001"));
});

test('the final seconds offer a relay only when enough of the permit has been copied',()=>{
 const run=enter();
 const html=run(`(()=>{
  const s={age:48,voiceUntil:48,lastCall:'plea',heard:6,started:true,surveyed:true,lost:[]};
  const e={pos:flight.pos};
  const late=rellLinkBody(s,e);
  s.link={seconds:5};
  const partial=rellLinkBody(s,e);
  s.link.seal='SR–301';
  return [late,partial,rellLinkBody(s,e)];
 })()`);
 assert.match(html[0],/Copy window closed/);
 assert.doesNotMatch(html[0],/rell:join/);
 assert.match(html[1],/data-rell-copy/);
 assert.match(html[2],/rell:file/);
});
