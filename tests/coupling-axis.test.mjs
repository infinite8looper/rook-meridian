import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function range(){
 const run=game();
 run(`world=[];spawnClock=1e6;hazardZones=[];mode='flight';
 function reset(pos,yaw){
  world=[];transit=null;flight=newFlight();p.hull=100;p.shield=100;
  Object.assign(flight,{pos,vel:[0,0,0],yaw,pitch:0,roll:0,speed:0,throttle:0,direction:V.basis(yaw),lastHit:-1});
 }
 function approach(kind,start,dt){
  const axes=V.basis(-.27,.16,.47),axis=axes[2],entryPos=[0,0,0];
  reset(mountToWorld(start,entryPos,axes,1),Math.PI/2);
  const entry=add(kind,'Entry',entryPos,{r:42,scale:16,yaw:-.27,pitch:.16,roll:.47});
  if(kind==='lane'){
   const exit=add('lane','Return',V.mul(axis,3600),{r:42,scale:16});
   entry.mate=exit.id;exit.mate=entry.id;
  }else entry.destination='Texas';
  maneuver('dock',entry);
  const expected=kind==='gate'&&start[2]>0?V.mul(axis,-1):axis;
  let behind=false;
  for(let i=0;i<20/dt&&!transit&&flight.auto!=null;i++){
   updateFlight(dt);
   if(start[2]>0&&kind==='lane'&&dist(entryPos,flight.pos)<32)behind=true;
  }
  if(!transit)return {stalled:true,pos:flight.pos};
  const facing=V.dot(expected,flight.direction[2]),depth=-V.dot(flight.pos,expected);
  const alignment=V.dot(expected,transit.axis);
  let hit=false;
  for(let i=0;i<130&&transit;i++){
   const from=flight.pos;
   updateTransit(.02);
   if(sweepFlightSolids(from,flight.pos,0,{craft:flight,radius:16}))hit=true;
  }
  if(kind==='lane')updateTransit(transit.duration-transit.age+.01);
  return {facing,depth,alignment,behind,hit,impact:flight.lastHit>=0,release:V.dot(expected,flight.direction[2]),speed:flight.speed};
 }`);
 return run;
}

test('a lateral or reverse lane approach goes around the frame, enters nose first and releases down the line',()=>{
 const run=range();
 for(const [x,y,z,dt] of [[270,0,0,.05],[0,0,72,.05],[-80,0,46,.033],[43,0,46,1/60],[-93,0,46,1/60],[0,43,46,.05],[30,-30,46,1/60],[120,30,370,.05],[0,104,-50,.016],[0,0,-500,.05]]){
  const r=run('approach("lane",['+[x,y,z]+'],'+dt+')');
  const details=JSON.stringify({x,y,z,r});
  assert.ok(!r.stalled&&!r.hit&&!r.impact&&!r.behind,details);
  assert.ok(r.alignment>.99999&&r.facing>.999&&r.depth>40,details);
  assert.ok(r.release>.99999&&Math.abs(r.speed-60)<.001,details);
 }
});

test('either side of a tilted jump gate captures the pilot on the near face',()=>{
 const run=range();
 for(const z of [-45,45]){
  const r=run('approach("gate",[180,22,'+z+'],.05)');
  assert.ok(!r.stalled&&!r.hit&&!r.impact&&r.depth>40&&r.facing>.999&&r.alignment>.99999,JSON.stringify(r));
 }
});

test('Go To holds thrust through a reversal near a rock, then clears it on the original order',()=>{
 const run=range();
 run(`reset([0,0,0],0);
 const rock=add('rock','Cliff',[0,0,72],{r:50,scale:50,model:0});
 const mark=add('waypoint','Beacon',[0,0,-1800],{r:6});
 maneuver('goto',mark);let gap=Infinity;
 for(let i=0;i<500&&flight.auto!=null;i++){
  updateFlight(.05);gap=Math.min(gap,dist(flight.pos,rock.pos)-rock.r);
 }`);
 assert.ok(run('gap>21&&flight.lastHit<0&&flight.auto==null&&dist(flight.pos,mark.pos)<85'));
});

test('freight pilots arrive from the side and behind without repeatedly striking the relay',()=>{
 const run=range();
 run(`function freight(start){
  reset([20000,20000,20000],0);
  const entry=add('lane','Entry',[0,0,0],{scale:16,r:42}),exit=add('lane','Exit',[0,0,6400],{scale:16,r:42});
  entry.mate=exit.id;exit.mate=entry.id;
  add('station','Origin',[-3000,0,-2500],{r:56,scale:32});
  const port=add('station','Far side',[0,0,7300],{r:56,scale:32});
  const ship=add('traffic','Freight',start,{model:0,r:12,scale:2.5,faction:'Zoners',routeLane:entry.id,routeDestination:port.id});
  let stopped=0;
  for(let n=0;n<240&&!ship.npcLane;n++){
   updateNpcRoute(ship,.05);
   if(V.len(ship.vel)<.01)stopped++;
  }
  return ship.npcLane?.exit===exit.id&&stopped===0&&ship.pos[2]<-35&&Math.hypot(...ship.pos.slice(0,2))<12;
 }`);
 for(const start of [[350,0,0],[0,0,220],[-120,75,215],[130,-160,225],[0,180,-100],[0,0,-700]]){
  assert.ok(run('freight(['+start+'])'),String(start));
 }
});
