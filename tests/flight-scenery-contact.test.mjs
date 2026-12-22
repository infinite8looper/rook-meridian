import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function route(){
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();flight.pos=[1000,0,0];
 const trip=(x,scale,stream=false)=>{
   world=[];
   const rock=add('rock','Chip',[0,0,0],{r:scale,scale,model:5,yaw:0,pitch:0,roll:0,spin:0,fieldRock:stream,outerRockCell:stream});
   if(stream)for(let i=0;i<98;i++)add('waypoint','Distant marker',[1000,0,1000+i]);
   const start=[x,0,-12],e=add('traffic','Freighter',start.slice(),{scale:2.25,r:6,model:0,yaw:0,pitch:0,roll:0,vel:[0,0,565],cruise:true});
   updateNpcRoute(e,.05,{pos:[0,0,5000],r:0,offLane:true});
   const end=V.add(start,V.mul(V.unit(V.sub(e.pos,start)),26)),pose={...e,pos:end};
   const path=fittedShipSweep(start,end,part=>visitVesselSolids(pose,part));
   const touch=path.mesh(asteroidMesh(rock),rock.pos,asteroidBasis(rock),scale);
   return {touch:touch?.distance,moved:dist(start,e.pos),speed:V.len(e.vel),streamed:!flightActors().includes(rock)};
 };`);
 return run;
}

test('cruising traffic stops on the near side of ordinary and streamed ore, even with both endpoints clear',()=>{
 const run=route();
 for(const stream of [false,true]){
   const {touch,moved,speed,streamed}=run(`trip(0,2,${stream})`);
   assert.equal(streamed,stream);
   assert.ok(touch>5&&touch<7);
   assert.ok(moved<touch&&moved>touch-.2,`travelled ${moved} m past a contact at ${touch} m`);
   assert.equal(speed,0);
 }
});

test('a padded asteroid radius cannot stop a clear pass',()=>{
 const {touch,speed}=route()('trip(9,6)');
 assert.equal(touch,undefined);
 assert.ok(speed>450);
});

test('traffic can cross an empty lane bore but cannot tunnel through the rim',()=>{
 const run=route();
 run(`const pass=x=>{
   world=[];
   add('lane','Lane fixture',[0,0,0],{r:10,scale:9,yaw:0,pitch:0,roll:0});
   const e=add('traffic','Courier',[x,0,-12],{model:0,r:6,scale:2.25,yaw:0,pitch:0,roll:0,vel:[0,0,565],cruise:true});
   updateNpcRoute(e,.05,{pos:[x,0,5000],r:0,offLane:true});
   return e;
 };
 const clear=pass(0),rim=pass(10);`);
 assert.ok(run('clear.pos[2]>12&&clear.cruise&&rim.pos[2]<0&&!rim.cruise&&V.len(rim.vel)===0'));
});

test('far traffic does not construct fitted hulls while crossing sparse streamed scenery',()=>{
 const run=route();
 run(`world=[];
 for(let i=0;i<300;i++)add('rock','Remote ore',[1000,0,i*10],{scale:5,r:5,outerRockCell:true,fieldRock:true});
 const e=add('traffic','Courier',[0,0,-12],{model:0,r:6,scale:2.25,yaw:0,pitch:0,roll:0,vel:[0,0,565],cruise:true});
 let built=0;const old=visitVesselSolids;
 visitVesselSolids=(...args)=>{built++;return old(...args)};
 updateNpcRoute(e,.05,{pos:[0,0,5000],r:0,offLane:true});`);
 assert.ok(run('built===0&&e.pos[2]>12'));
});

test('the pilot hits the physical surface of a gas planet ahead of the ship center',()=>{
 const run=route();
 run(`world=[];const gas=add('planet','Cloud sea',[0,0,0],{gasGiant:true,r:100,scale:100,avoidRadius:150});
 const from=[0,0,-160],to=[0,0,-80];
 flight.direction=V.basis();flight.vel=[0,0,20];flight.pos=to.slice();
 const hit=fittedPilotSweep(from,to).sphere(gas.pos,gas.r);
 sweepFlightSolids(from,to,.04);`);
 assert.ok(run('hit&&Math.abs(dist(from,flight.pos)-hit.distance)<.6&&flight.pos[2]<-100'));
});

test('a carrier without a fixed berth stops a through-crossing at its rendered hull',()=>{
 const run=route();
 run(`world=[];const port=add('station','Visiting carrier',[0,0,0],{carrier:true,model:37,scale:18,r:65,yaw:0,pitch:0,roll:0});
 const from=[0,0,-100],to=[0,0,100];
 flight.direction=V.basis();flight.vel=[0,0,20];flight.pos=to.slice();
 const hit=fittedPilotSweep(from,to).mesh(shipMesh(port.model),port.pos,V.basis(),port.scale);
 sweepFlightSolids(from,to,.04);`);
 assert.ok(run('!hasFixedBerth(port)&&hit&&Math.abs(dist(from,flight.pos)-hit.distance)<.6'));
});

function wingFlight(){
 const run=route();
 run(`world=[];
 const wing=add('traffic','Kade',[0,0,-140],{scale:2.25,r:6,model:6,yaw:0,pitch:0,roll:0,vel:[0,0,200]});
 const lead={id:200,pos:[25,0,-90],vel:[0,0,145],direction:V.basis()},seat=[-25,0,0];
 const rock=(x,z,r)=>add('rock','Chip',[x,0,z],{r,scale:r,model:5,yaw:0,pitch:0,roll:0,spin:0,fieldRock:true,outerRockCell:true});
 const slot=()=>V.add(lead.pos,seat);
 let closest=Infinity,drift=0,touches=0,builds=0,largestSearch=0;
 const oldVisit=visitVesselSolids,bypass=rockBypass;
 visitVesselSolids=(...args)=>{builds++;return oldVisit(...args)};
 rockBypass=(...args)=>{largestSearch=Math.max(largestSearch,args[6]?.length||world.length);return bypass(...args)};
 const tick=(steps,dt=.05)=>{
   for(let j=0;j<steps;j++){
    const before=wing.pos;
    followWingSlot(wing,dt,seat,lead);
    lead.pos=V.add(lead.pos,V.mul(lead.vel,dt));
    for(const body of obstacles){
     const gap=segmentGap(before,wing.pos,body.pos);
     closest=Math.min(closest,gap);
     if(gap<body.r+9&&fittedShipSweep(before,wing.pos,part=>oldVisit(wing,part))
        .mesh(asteroidMesh(body),body.pos,asteroidBasis(body),body.scale))touches++;
    }
    drift=Math.max(drift,Math.hypot(wing.pos[0],wing.pos[1]));
   }
 };`);
 return run;
}

test('a moving wing takes the free side of paired rocks and rejoins without crossing either surface',()=>{
 const run=wingFlight();
 run(`const obstacles=[rock(0,0,21),rock(35,6,24)];
 for(let i=0;i<140;i++)rock(110+i,12,3);
 tick(240,1/30);`);
 assert.ok(run('largestSearch>0&&largestSearch<=12&&touches===0&&drift>25&&closest>25'));
 assert.ok(run('dist(wing.pos,slot())<.01&&wing.slotLeader===lead.id'));
});

test('a wing holds outside an occupied slot then rejoins once it moves clear',()=>{
 const run=wingFlight();
 run(`const obstacles=[rock(0,0,21)];
 wing.vel=[0,0,0];lead.pos=[25,0,0];lead.vel=[0,0,0];
 tick(150);const held=wing.pos[2]<-26&&V.len(wing.vel)<.05;
 lead.pos[2]=120;tick(160);`);
 assert.ok(run('held&&touches===0&&dist(wing.pos,slot())<.01'));
});

test('late wing braking clips the fitted hull at a thin rock, while a clear slot costs no mesh builds',()=>{
 const run=wingFlight();
 run(`const obstacles=[rock(0,0,2)];
 wing.pos=[0,0,-12];wing.vel=[0,0,565];lead.pos=[25,0,50];lead.vel=[0,0,0];
 tick(1);const arrested=wing.pos[2]<0&&builds>0&&touches===0;
 tick(159);`);
 assert.ok(run('arrested&&touches===0&&dist(wing.pos,slot())<.01'));
 run(`wing.pos=[0,0,-120];wing.vel=[0,0,0];lead.pos=[25,0,90];
 obstacles[0].pos=[110,0,0];drift=0;builds=0;tick(160);`);
 assert.ok(run('drift===0&&builds===0&&dist(wing.pos,slot())<.01'));
});
