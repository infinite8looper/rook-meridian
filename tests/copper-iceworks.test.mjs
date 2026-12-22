import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function enter(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};
 p=newPilot('classic');
 Object.assign(p,{chapter:2,rank:5,copperSurvey:1,borderSurvey:1,system:'California',port:null});
 spawnLocal();enterFlight();
 const port=()=>laneRoutePort('California Minor'),b=berthFrame(port()),origin=copperWorksOrigin(port(),b);
 const local=v=>mountToWorld(v,origin,b.basis,1);
 const facing=V.mul(b.axis,-1),yaw=Math.atan2(facing[0],facing[2]);
 Object.assign(flight,{pos:b.exit.slice(),yaw,pitch:0,roll:0,vel:[0,0,0],direction:V.basis(yaw,0)});
 const begin=kind=>stationTransition(kind,port(),kind==='dock'?()=>dockAt(port()):finishLaunch);
 const sample=(s,t)=>{s.t=t;approachPose(s,t/s.duration)};
 `);
 return run;
}

test('Copper Reach has a continuous, collidable landing site with a clear arrival and launch',()=>{
 const run=enter();
 const out=run(`(()=>{
  const h=berthSurface(port(),b.exit,facing,370);
  const stack=berthSurface(port(),local([154,17,105]),facing,100);
  const hits=[],legs=[];
  for(const kind of ['dock','launch']){
   begin(kind);
   const s=flight.sequence;
   let gap=Infinity,maxStep=0,prior,forward;
   for(let i=0;i<=200;i++){
    sample(s,s.duration*i/200);
    if(prior){
     const d=dist(prior,flight.pos);
     const hit=berthPilotContact(port(),prior,flight.pos,d,probePilotSweep(prior,flight.pos,flight,pilotModelRadius()+1));
     if(hit&&hits.length<4)hits.push([kind,i,hit.distance]);
     maxStep=Math.max(maxStep,d);
     gap=Math.min(gap,V.dot(forward,flight.direction[2]));
    }
    forward=flight.direction[2];prior=flight.pos;
   }
   const end=kind==='dock'?local([copperPadX,0,s.iceLift.deck]):b.exit;
   legs.push({gap,maxStep,miss:dist(flight.pos,end),speed:flight.speed});
   finishApproach();
  }
  return {hits,legs,ground:h?.distance,stack:stack?.distance,mode};
 })()`);
 assert.ok(out.ground>300&&out.ground<320&&out.stack>72&&out.stack<79,JSON.stringify(out));
 assert.equal(out.hits.length,0,JSON.stringify(out.hits));
 for(const leg of out.legs)assert.ok(leg.gap>.995&&leg.maxStep<5&&leg.miss<1e-6,JSON.stringify(leg));
 assert.equal(out.legs[0].speed,0);
 assert.equal(out.legs[1].speed,35);
 assert.equal(out.mode,'flight');
});

for(const kind of ['dock','launch'])test('Continue preserves height, controls and direction on the '+kind+' lift',()=>{
 const run=enter();
 if(kind==='launch')run("begin('dock');finishApproach()");
 const result=run(`(()=>{
  begin('${kind}');
  const s=flight.sequence;
  sample(s,(s.kind==='dock'?s.iceLift.ringTime:0)+3.2);
  const before=flight.pos.slice(),nose=flight.direction[2].slice(),speed=flight.speed;
  save();startPilot('classic');
  const restored=flight.sequence;
  const state={mode,kind:restored?.kind,drift:dist(before,flight.pos),aim:V.dot(flight.direction[2],nose),speed:flight.speed-speed,t:restored?.t,frame:!!restored?.iceLift?.frame?.mesh};
  finishApproach();
  return {...state,result:mode};
 })()`);
 assert.equal(result.mode,'approach',JSON.stringify(result));
 assert.ok(result.frame&&result.kind===kind&&result.drift<.001&&result.aim>.99999&&Math.abs(result.speed)<.001,JSON.stringify(result));
 assert.equal(result.result,kind==='dock'?'station':'flight');
});

test('both renderers share the pad and chimneys and WebGL uses their own shadow depths',()=>{
 const run=enter();
 const stats=run(`[false,true].map(compact=>{
  const m=Landmarks.copperWorks(compact);
  const valid=m.p.length===m.n.length&&m.p.length===m.c.length&&m.e.length*3===m.p.length&&m.p.every(Number.isFinite);
  const field=m.plant.siteShadow;
  const depth=(x,y,z)=>field?.depth[Math.floor(512+2*(y-z))*1024+Math.floor(512+2*(x-.31*z))];
  return {valid,stack:depth(154,17,29),pad:depth(copperPadX,0,5.5),
   count:m.p.length/9,extent:m.plant.p.reduce((mx,v,i)=>i%3===2?Math.max(mx,v):mx,0)};
 })`);
 for(const result of stats)assert.ok(result.valid&&result.count<60000&&result.extent>=35,JSON.stringify(result));
 assert.equal(stats[0].extent,stats[1].extent);
 assert.ok(stats[0].stack>=180&&stats[0].pad>=138,JSON.stringify(stats));
});

test('the warm layer follows altitude and falls away below the landing collar',()=>{
 const run=enter();
 const levels=run(`[7,70,120,180,220].map(height=>copperSurfaceAir(local([0,0,height]),{density:0}).density)`);
 assert.ok(levels[0]>0&&levels[4]===0&&levels.slice(1).every((v,i)=>v<levels[i]));
 assert.equal(run("copperSurfaceAir(local([1000,0,7]),{density:0}).density"),0);
});
