import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();
 run(`arrive('Omega-5');p.rep.Corsairs=p.rep['Red Hessians']=0;p.credits=80000;
 drawPrisonIceCard=()=>false;renderer.card=()=>{};mountViewer=()=>{counter.view=null};
 const refresh=()=>{save();startPilot('free')};
 const choose=role=>{p.ship=role?U.ships.findIndex(s=>s.mooring===role):0};
 const snapshot=()=>JSON.stringify([flight.pos,flight.vel,flight.yaw,flight.pitch,flight.roll,flight.sequence?.t,p.cobaltBay]);`);
 return run;
}
const stations=[
 ['Ronneburg Base',2,10/3,[[-29.1784,-42.3914,7.8017],[47.6497,-17.0206,-1.3703],[-119.5196,-1.0413,7.6199],[126.7744,2.678,81.1271]]],
 ['Cadiz Base',3,8,[[-811.9200,313.2771,178.7843],[413.1814,-298.9502,346.2452],[-117.9157,-295.4120,-364.0951],[-876.4445,549.8173,215.8166],[-911.1285,212.1442,-189.5479]]]
];
test('the Cadiz iris is a closed outward-facing wedge and both ice bases have visible rear walls',()=>{
 const run=visit();
 const result=JSON.parse(run(`(()=>{
  const leaf=Landmarks.rift5Base('cadiz','door'),edges=new Map(),bad=[];
  // Exclude the raised trim on the exterior. Check the actual faces used
  // by Canvas, since two-sided collision rays also hit reversed triangles.
  for(let i=0;i<leaf.p.length;i+=9){
   const points=[0,3,6].map(j=>leaf.p.slice(i+j,i+j+3));
   if(points.some(v=>v[2]>1))continue;
   if(V.dot(leaf.n.slice(i,i+3),V.sub(points[0],[26,0,-.5]))<=0)bad.push(i);
   points.forEach((v,j)=>{
    const edge=[v,points[(j+1)%3]].map(p=>p.join(',')).sort().join('/');
    edges.set(edge,(edges.get(edge)||0)+1);
   });
  }
  const backs=[];
  for(const type of ['cadiz','ronneburg']){
   const spec=rift5Bases[type],m=Landmarks.rift5Base(type,'gallery');
   for(const bay of spec.docks.slice(0,spec.bays)){
    const axis=bay.basis[2],rear=V.add(bay.mount,V.mul(axis,type==='cadiz'?-30:-19));
    let visible=0;
    for(let j=0;j<m.p.length;j+=9)
     if(dist(m.p.slice(j,j+3),rear)<.001&&V.dot(m.n.slice(j,j+3),axis)>.999)visible++;
    backs.push(visible);
   }
  }
  return JSON.stringify([bad,edges.size,[...edges.values()].every(n=>n===2),backs]);
 })()`));
 assert.deepEqual(result,[[],42,true,[12,12,12,12,12]]);
});
for(const [name,bays,travel,mounts] of stations){
 test(name+' has its measured sockets, physical doors and separate medium and large couplings',()=>{
  const run=visit();run(`const base=()=>laneRoutePort('${name}')`);
  for(const [slot,mount] of mounts.entries()){
   const row=JSON.parse(run(`(()=>{const e=base(),b=cobaltDockFrame(e,${slot},null),ray=V.unit(V.sub(b.mount,b.entry)),look=()=>!!berthSurface(e,b.entry,ray,dist(b.entry,b.mount)-.5);
    const closed=look();reserveShutters(e,20,${slot});worldClock+=${travel/2};const halfway=shutterOpening(e,${slot});worldClock+=${travel/2};
    return JSON.stringify([V.sub(b.mount,e.pos),b.trigger,closed,halfway,look()])})()`));
   assert.ok(Math.hypot(...row[0].map((x,i)=>x-mount[i]))<.0002);
   assert.deepEqual([row[1],row[2],row[4]],[slot<bays?2.5:slot===bays?5:10,slot<bays,false]);
   assert.ok(Math.abs(row[3]-(slot<bays?.5:1))<1e-8);
  }
 });
 test(name+' restores each approaching and launching pilot in the selected bay or moor and reopens its market',()=>{
  const run=visit();run(`const base=()=>laneRoutePort('${name}');world=world.filter(e=>e.regionalSlot==null);`);
  for(let slot=0;slot<mounts.length;slot++){
   const type=slot<bays?null:slot===bays?'medium':'large';
   run(`choose(${JSON.stringify(type)});const start${slot}=cobaltDockFrame(base(),${slot});flight.pos=start${slot}.exit.slice();flight.vel=[0,0,0];focusId=base().id;keyFlight('F3',{});`);
   assert.ok(run(`mode==='approach'&&flight.sequence.berthRoute.frame.slot===${slot}`));
   assert.ok(run(`flight.sequence.t=1.25;approachPose(flight.sequence,1.25/flight.sequence.duration);globalThis.before=snapshot();refresh();snapshot()===before`));
   assert.ok(run(`finishApproach();refresh();p.port==='${name}'&&cobaltBaySlot(flight,base())===${slot}`));
   assert.ok(run("const purse"+slot+"=p.credits;tradeCommodity(standardDealerStock('goods')[0],1,false);p.credits<purse"+slot));
   assert.ok(run(`launch();flight.sequence.t=.85;approachPose(flight.sequence,.85/flight.sequence.duration);before=snapshot();refresh();snapshot()===before`));
   assert.ok(run(`finishApproach();!p.port&&dist(flight.pos,cobaltDockFrame(base(),${slot}).exit)<.001`));
  }
 });
}
test('a specific fighter approach keeps its original assignment when a visitor subsequently occupies that bay',()=>{
 const run=visit();run(`const base=laneRoutePort('Cadiz Base'),b=cobaltDockFrame(base,0);
 flight.pos=V.add(b.exit,V.mul(b.axis,200));flight.vel=[0,0,0];focusId=base.id;keyFlight('F3',{});
 const visitor=world.find(e=>e.regionalSlot!=null);visitor.mooring=null;visitor.pos=b.exit.slice();visitor.harborBay=0;visitor.npcPort={port:base.id,ticket:++portQueueTicket,phase:'approach'};
 flight.pos=b.exit.slice();interact(base,true);`);
 assert.ok(run("p.cobaltBay===0&&flight.portRequest?.port===base.id&&!flight.sequence"));
 assert.ok(run("visitor.npcPort=null;updateFlight(.01);flight.sequence?.berthRoute.frame.slot===0"));
});
test('a prior in-flight pilot keeps the unsurveyed station until returning through a passage',()=>{
 const run=visit();
 assert.ok(run(`const old=flight.pos.slice();save();delete p.rift5BaseSurvey;localStorage.setItem(slotKey('free'),JSON.stringify(p));startPilot('free');
 !laneRoutePort('Cadiz Base').rift5Docks&&!p.rift5BaseSurvey&&dist(flight.pos,old)<.001`));
 assert.ok(run("arrive('Omega-41');arrive('Omega-5');p.rift5BaseSurvey&&laneRoutePort('Cadiz Base').rift5Docks==='cadiz'"));
});

test('both discovered ice bases retain their own dock geometry in the notebook',()=>{
 const run=visit();
 for(const key of ['cadiz','ronneburg']){
  assert.ok(run(`(()=>{const base=world.find(e=>e.rift5Docks==='${key}');observeContact(base,'Pilot scan');
   const entry=Object.values(p.notebook).find(e=>e.rift5Docks==='${key}');
   const view=notebookModel(entry,{mesh(){}});
   return view.mesh===Landmarks.rift5Base('${key}','ice')&&view.fieldOnly&&typeof view.extra==='function';
  })()`));
 }
});
