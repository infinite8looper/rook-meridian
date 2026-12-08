import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();
 run(`arrive('Leeds');renderer.card=()=>{};mountViewer=()=>{};
 const rig=n=>world.find(e=>e.greyRig===n);
 const finish=()=>{for(let i=0;i<900&&mode==='approach';i++)approachFrame(.05)};`);
 return run;
}

for(const [n,from,yaw,mooring] of [[2,[70111,9,-16236],0,'medium'],[3,[70003,260,-20320],90,'large']]){
 test('Greyhaven '+n+' preserves the measured outfit, freighter approach and Niobium sale',()=>{
  const run=visit();
  const actual=run(`let e=rig(${n});const lights=[],basis=V.basis(e.yaw,0,0);drawDrift29RunningLights(e,{glow:(pt,col)=>lights.push([pt,col])},basis,.5);
   JSON.stringify([e.pos,e.yaw*180/Math.PI,walkerArms(e,0,basis).length,getE(e.walkerFaceId)?.pos||null,
   lights.filter(l=>l[1]==='#ed4138').length,defenseGunCount(e),portOwner(e),dockingAllowed(e)])`);
  assert.deepEqual(JSON.parse(actual),[from,yaw,n===2?0:2,n===2?null:[69853,220,-20327],n===2?2:0,10,'Bretonia Mining and Manufacturing',false]);
  assert.ok(run(`p.ship=U.ships.findIndex(h=>h.mooring==='${mooring}');p.rep[e.faction]=0;const mark=berthFrame(e);flight.pos=mark.exit.slice();focusId=e.id;keyFlight('F3',{});approachFrame(.85);
   const before=JSON.stringify([flight.pos,flight.vel,flight.sequence.t]);save();startPilot('free');e=rig(${n});flight.sequence.port===e&&JSON.stringify([flight.pos,flight.vel,flight.sequence.t])===before`));
  assert.ok(run(`finish();dockedWalkerRig()===e&&p.notebook[JSON.stringify(['installation',[p.system,e.name]])].greyRig===${n}
   &&CommodityMarkets.stock(p.system,p.port).join()==='Niobium'`));
  assert.ok(run(`const good=U.goods.findIndex(g=>g.name==='Niobium'),cash=p.credits;doAction('pickware:'+good);doAction('transact');
   doAction('dock:${n===2?'skidWindow':'cutWindow'}');p.credits===cash-16&&p.cargo.Niobium===1&&lastPortTab==='${n===2?'skidWindow':'cutWindow'}'`));
  assert.ok(run(`doAction('launch');finish();mode==='flight'&&dist(flight.pos,e.pos)>460`));
 });
}

test('the existing campaign chart and the absent legacy survey change only on an appropriate new arrival',()=>{
 const run=visit();
 assert.ok(run(`save();const legacy=readStore(slotKey('free'));delete legacy.greyhavenExtractionSurvey;legacy.loc.pos=[70111,9,-16236];
 localStorage.setItem(slotKey('free'),JSON.stringify(legacy));startPilot('free');!rig(2)&&flight.pos.join()==='70111,9,-16236'`));
 assert.ok(run(`arrive('Tau-31');arrive('Leeds');!!rig(2)&&!!rig(3)`));
 assert.ok(run(`p=newPilot('classic');p.chapter=6;arrive('Leeds');!rig(2)`));
 assert.ok(run(`p.chapter=13;delete p.greyhavenSurvey;arrive('Tau-31');arrive('Leeds');!!rig(2)&&p.greyhavenSurvey===1`));
});

test('the Greywether corridor joins the station to either moor and has its original cylinder and jobs',()=>{
 const run=visit();
 assert.ok(run(`const route=greyhavenFreightSurvey.routes[0],z=greyhavenFreightSurvey.freightZones[0],[a,b]=route.guideLegs[0];
 dist(z.center,[53769,0,-17752])<.001&&Math.abs(dist(a,b)-31846)<.001&&
 dist(a,[37906.5918,0,-19139.7809])<.01&&dist(b,[69631.4082,0,-16364.2191])<.01&&
 z.density===5&&z.relief===20&&z.repop===90&&z.battle===4&&greyhavenFreightSurvey.freightZones.length===1`));
 assert.ok(run(`for(let i=0;i<120;i++){const [a,b]=cedarChooseStops(route);if(a[1]===b[1]||dist(cedarFreightCenter(a[0]),cedarFreightCenter(b[0]))<5000)throw Error('paired adjacent mines')}
 const twin=greyhavenFreightSurvey.byKey.get(route.key+'/pair'),escort=crownIndustrialFreightHull(twin,[0,0,0],7,2);
 escort.cmStock===20&&escort.mineStock===0&&escort.disruptorStock===0&&escort.missileStock===0&&escort.gunLoadout.map(n=>U.guns[n].registry).join()==='Flashpoint,Flashpoint,Heavy Starbeam'`));
});

test('an admitted Greywether freight wing retains individual utility bodies, scanners and an empty type-three hold on Continue',()=>{
 const run=visit();
 assert.ok(run(`const oldRoll=Math.random;Math.random=seeded('Greyhaven utility grades');flight.pos=greyhavenFreightSurvey.freightZones[0].center.slice();
 for(let i=0;i<700&&!world.some(q=>q.cedarHaul);i++)updateSaffronPatrols(3);
 Math.random=oldRoll;const crew=()=>world.filter(q=>q.cedarHaul),sketch=()=>JSON.stringify(crew().map(e=>[e.model,e.vesselClass,e.pos,e.vel,e.cedarHaul,e.pilotLevel,e.cargo]));
 const lead=crew()[0];flight.pos=V.add(lead.pos,[0,180,0]);focusId=lead.id;keyFlight('KeyO',{});
 const before=sketch(),actual=lead.scanReport;save();startPilot('free');
 crew().length&&crew().every(e=>e.faction===greyhavenMineOwner&&e.pilotLevel===(e.cedarHaul.job==='escort'?4:5))&&
 sketch()===before&&actual.ship===lead.vesselClass&&actual.weapons.length===5&&Object.keys(actual.cargo).length===0`));
});
