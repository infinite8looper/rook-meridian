import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';
import {campusRound} from '../scripts/play/campus-round.mjs';

function onCampus(){
 const {run}=game();
 run(`Math.random=seeded("Scholars Reach");mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};arrive('Cambridge');`);
 return code=>run(code,120000);
}

test('Twelve moons survives both clearances, formation reloads and either choice at the desk',()=>{
 assert.ok(campusRound(null,20)>12);
});

test('the running lights show a long pulse down and two short pulses up without a third strobe',()=>{
 const run=onCampus();
 const signals=JSON.parse(run(`(()=>{
  const e={cedarHaul:{signal:true}},scale=4.8;
  let bright=0;
  const r={cam:{eye:[0,0,-50]},cache:new Map(),mesh(k,build){if(!this.cache.has(k))this.cache.set(k,{m:build()})},
   glow(at,color,radius){bright=Math.max(bright,radius/scale)}};
  return JSON.stringify([false,true].map(reverse=>{
   e.patrolReverse=reverse;
   let frames='',off=0;
   for(let i=0;i<180;i++){
    const t=(i+.5)/60;
    bright=0;drawShip(10,[0,0,0],scale,V.basis(),null,0,r,false,campusFlash(e,t),t,null,null,0,e);
    if(bright<.8)off=Math.max(off,bright);
    frames+=bright>=.8?'1':'0';
   }
   return [frames.match(/1+/g)?.map(s=>s.length),off];
  }));
 })()`));
 assert.deepEqual(signals.map(([widths])=>widths),[[47],[13,12]]);
 for(const [,off] of signals)assert.ok(off<.07);
 assert.equal(run("campusFlash({docked:true,cedarHaul:{signal:true}},.1)"),false);
});

test('watch pairs complete the campus, gates, freight ports and field circuits with clearance',()=>{
 const run=onCampus();
 for(const key of ['steps','assay','south','border','lantern','amber','crown','rift']){
  const result=JSON.parse(run(`(()=>{
   const route=currentPatrolRoute('campus/${key}'),[a,b]=route.legs[0];
   flight.pos=V.add(V.mix(a,b,.6),[0,80,0]);flight.vel=[0,0,0];
   updateSaffronPatrols(.1);
   const pair=world.filter(q=>q.saffronPatrol===route.key&&!q.dead);
   if(pair.length!==2)return JSON.stringify({count:pair.length});
   let clearance=Infinity,hits=0,turns=0;
   for(let i=0;i<6200&&turns<route.legs.length;i++){
    const leg=pair[0].patrolLeg;
    for(const e of pair){
     const prev=e.pos;
     flySaffronPatrol(e,.05);
     if(sweepFlightSolids(prev,e.pos,.05,{craft:e,radius:14}))hits++;
    }
    if(pair[0].patrolLeg!==leg)turns++;
    clearance=Math.min(clearance,dist(pair[0].pos,pair[1].pos));
   }
   return JSON.stringify({turns,clearance,hits});
  })()`));
  assert.equal(result.turns,4,key);assert.equal(result.hits,0,key);assert.ok(result.clearance>60,key);
 }
});

test('mission arrivals do not start a shift and a late mission leaves live routes resolvable',()=>{
 const run=onCampus();
 run("p.port=campusService.receiver;p.slot='classic';p.chapter=4;p.mission={source:'story'};startCampusFerry()");
 assert.equal(run("campusTrafficActive()||!!p.saffronPatrols?.campusShift||!!campusDesk()"),false);
 run("p.chapter=13;p.mission=null;startCampusFerry()");
 assert.ok(run('campusDesk()'));
 run("p.mission={source:'story'}");
 assert.equal(run("campusDesk()"),'');
 assert.ok(run("currentPatrolRoute(campusService.route.key)===campusService.route"));
});

test('a signed load needs observed cargo and cargo at unloading, and either order works',()=>{
 const run=onCampus();
 run(`const courier={cargo:{Optronics:12},cedarHaul:{campus:true}};
  const receive=()=>signCampusRun(courier,{name:campusService.receiver});receive();
  courier.scanReport={cargo:{Optronics:12}};courier.cargo={};receive();`);
 assert.ok(run('!p.campusLights'));
 run(`courier.cargo={Optronics:12};receive();receive()`);
 assert.ok(run('p.campusLights.glass&&!p.campusLights.ready'));
 run(`courier.scanReport.cargo=courier.cargo={Pharmaceuticals:18};signCampusRun(courier,{name:'Cambridge'})`);
 assert.ok(run('p.campusLights.ready'));
 run("campusChoice('lights')");
 assert.ok(run('!p.campusLights.choice'));
});
