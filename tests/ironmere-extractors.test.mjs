import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();run(`arrive('Manchester');renderer.card=()=>{};mountViewer=()=>{};
 const rig=n=>world.find(e=>e.ironRig===n),port=()=>laneRoutePort('Birmingham Station');
 const finish=()=>{for(let i=0;i<900&&mode==='approach';i++)approachFrame(.05)};`);return run;
}
for(const [n,pos,face,yaw,pitch,berth] of [[1,[-20642,-120,-52347],[-20564,-160,-52472],-30,0,'large'],[2,[-21614,280,-52090],[-21754,240,-52088],90,65,'medium']]){
 test('Ironmere Carbon '+n+' cuts its source stone and delivers at the measured freighter coupling',()=>{
  const run=visit();
  assert.deepEqual(JSON.parse(run(`let e=rig(${n});const rock=getE(e.walkerFaceId);JSON.stringify([e.pos,rock.pos,Math.round(e.yaw*180/Math.PI),Math.round(rock.shelfPitch*180/Math.PI),
   e.cutterSeats.length,defenseGunCount(e),portOwner(e),dockingAllowed(e),CommodityMarkets.stock(p.system,e.name)])`)),
   [pos,face,yaw,pitch,2,10,'Bretonia Mining and Manufacturing',false,['Hydrocarbons']]);
  assert.ok(run(`p.ship=U.ships.findIndex(h=>h.mooring==='${berth}');p.rep[e.faction]=0;flight.pos=berthFrame(e).exit.slice();focusId=e.id;keyFlight('F3',{});approachFrame(1.25);
   const was=JSON.stringify([flight.pos,flight.vel,flight.sequence.t]);save();startPilot('free');e=rig(${n});flight.sequence.port===e&&JSON.stringify([flight.pos,flight.vel,flight.sequence.t])===was`));
  assert.ok(run(`finish();const cash=p.credits;doAction('pickware:'+U.goods.findIndex(g=>g.name==='Hydrocarbons'));doAction('transact');doAction('dock:skidWindow');
   dockedWalkerRig()===e&&p.cargo.Hydrocarbons===1&&p.credits===cash-4&&lastPortTab==='skidWindow'&&p.notebook[JSON.stringify(['installation',[p.system,e.name]])].ironRig===${n}`));
  assert.ok(run(`doAction('launch');finish();mode==='flight'&&dist(flight.pos,e.pos)>460`));
 });
}

test('rotating drums, valve travel and vapour follow the same mechanical clock and collision visitor',()=>{
 const run=visit();
 assert.ok(run(`const e=rig(2),b=V.basis(e.yaw),process=t=>{const rot=[],caps=[],vapor=[];
  visitIronmereProcess(e,{mesh:(key,build,pt,scale,axes)=>{if(!build().p.length)throw Error('Missing process mesh');if(key.endsWith('cap'))caps.push(pt);else rot.push(axes)},
   glow:pt=>vapor.push(pt)},b,t);return {rot,caps,vapor}};
 const a=process(.2),c=process(2.1),states=Array.from({length:81},(_,n)=>process(n*.08));
 a.rot.length===2&&a.caps.length===2&&JSON.stringify(a.rot)!==JSON.stringify(c.rot)&&
 states.some(s=>!s.vapor.length)&&states.some(s=>s.vapor.length>0)&&states.some(s=>Math.abs(s.caps[0][1]-a.caps[0][1])>.8)`));
});

test('the two cylinders join the source station with one of the two physical berths and keep individual freight orders across Continue',()=>{
 const run=visit();
 assert.ok(run(`const survey=ironmereFreightSurvey,route=survey.routes[0],zones=survey.freightZones;
 dist(port().pos,[-2772,0,-29003])<.01&&zones.length===2&&zones.every(z=>z.density===5&&z.repop===90&&z.relief===20)&&
 Math.abs(dist(...route.legs[0])-26455)<.01&&Math.abs(dist(...route.legs[1])-5631)<.01&&dist(route.guideLegs[0][1],route.guideLegs[1][0])<.001&&
 dist(route.guideLegs[0][0],rig(2).pos)<500&&dist(route.guideLegs[1][1],port().pos)<750`));
 assert.ok(run(`const savedRandom=Math.random;Math.random=seeded('Pale Harbor bracket');flight.pos=V.add(zones[0].center,V.mul(zones[0].axis,8500));for(let i=0;i<900&&!world.some(e=>e.cedarHaul);i++)updateSaffronPatrols(3);Math.random=savedRandom;
  const crew=()=>world.filter(e=>e.cedarHaul),snapshot=()=>JSON.stringify(crew().map(e=>[e.pos,e.vel,e.pilotLevel,e.cedarHaul,e.vesselClass,e.cargo]));
  const lead=crew()[0],before=snapshot();save();startPilot('free');
  !!lead&&crew().every(e=>Object.keys(e.cargo).length===0&&[e.cedarHaul.from,e.cedarHaul.to].includes('Birmingham Station'))&&snapshot()===before`));
});

test('an unsurveyed airborne pilot keeps the compressed station seat until a new visit',()=>{
 const run=visit();
 assert.ok(run(`save();const old=readStore(slotKey('free'));delete old.ironmereExtractionSurvey;old.loc.pos=[-20500,-120,-52347];localStorage.setItem(slotKey('free'),JSON.stringify(old));startPilot('free');
 !rig(1)&&flight.pos.join()==='-20500,-120,-52347'&&dist(port().pos,[-2772,0,-29003])>25000`));
 assert.ok(run(`arrive('Leeds');arrive('Manchester');!!rig(1)&&dist(port().pos,[-2772,0,-29003])<.01`));
 assert.ok(run(`p=newPilot('classic');p.chapter=6;arrive('Manchester');!rig(1)&&!activePatrolRoutes()`));
});
