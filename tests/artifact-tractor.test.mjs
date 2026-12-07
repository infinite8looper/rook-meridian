import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function pilot(){
 const {run}=game();run(`
 const relicSite=id=>world.find(e=>e.artifact===id&&!e.dead),piece=id=>world.find(e=>e.artifactCase===id&&!e.dead);
 const approach=(site,gap=105)=>{flight.pos=V.add(site.pos,[0,gap,0]);flight.vel=[0,0,0];flight.speed=flight.throttle=0;focusId=site.id};
 const archive=id=>!!p.notebook?.[JSON.stringify(['artifact',id])];`);return run;
}
test('all sixteen unique signals release one modeled artifact before they grant their archive and cargo',()=>{
 const run=pilot();
 const receipts=JSON.parse(run(`JSON.stringify(U.artifacts.map((a,i)=>{
  arrive(a.system);const wreck=relicSite(a.id);approach(wreck);
  keyFlight(i%2?'KeyB':'KeyE',{shiftKey:i%2===1});const e=piece(a.id);
  const fresh=e?.tractor?.haul===null&&target()===e&&!p.artifacts[a.id]&&!archive(a.id)&&!p.cargo[a.name];
  const fixed=wreck.pos.slice();interact(wreck);
  const single=world.filter(q=>q.artifactCase===a.id).length===1;
  updateSalvageTractor(.1);const midway=!!e.tractor&&dist(e.pos,wreck.pos)>0&&dist(wreck.pos,fixed)===0;
  updateSalvageTractor(1.2);return [a.id,fresh,single,midway,p.cargo[a.name],archive(a.id),wreck.dead&&!piece(a.id)];
 }))`));
 assert.equal(receipts.length,16);for(const [id,...r] of receipts)assert.deepEqual(r,[true,true,true,1,true,true],id);
});
test('a sealed site keeps its close search range, and an interrupted loose artifact keeps its pose and extended reach',()=>{
 const run=pilot();
 run(`const a=U.artifacts[0],site=relicSite(a.id);
 approach(site,119.01);keyFlight('KeyB',{shiftKey:true});const outside=!piece(a.id);
 approach(site,119);p.cargo.Water=holdSize();keyFlight('KeyE',{});const full=!piece(a.id);
 p.cargo.Water=0;keyFlight('KeyE',{});let e=piece(a.id);
 updateSalvageTractor(.23);const detached=e.pos.slice();flight.pos=V.add(e.pos,[1508,5,0]);updateSalvageTractor(.01);
 const free=!e.tractor&&dist(e.pos,detached)===0;save();startPilot('free');
 const local=piece(a.id);const restored=dist(detached,local.pos)===0&&!local.tractor;arrive('California');arrive(a.system);
 e=piece(a.id);const visited=dist(e.pos,detached)===0&&!e.tractor&&!p.artifacts[a.id];
 flight.pos=V.add(flight.pos,V.sub(V.add(e.pos,[1500.1,0,0]),tractorOrigin()));focusId=e.id;keyFlight('KeyB',{shiftKey:true});const far=!e.tractor;
 flight.pos[0]-=.2;keyFlight('KeyB',{shiftKey:true});const near=!!e.tractor;
 updateSalvageTractor(.2);p.cargo.Water=holdSize();updateSalvageTractor(2);
 const blocked=!p.cargo[a.name]&&!archive(a.id)&&!e.tractor&&!e.dead;
 p.cargo.Water=0;keyFlight('KeyB',{});updateSalvageTractor(1.1);save();startPilot('free');`);
 assert.ok(run('outside&&full&&free&&restored&&visited&&far&&near&&blocked&&p.cargo[a.name]===1&&archive(a.id)&&!relicSite(a.id)&&!piece(a.id)'));
});
test('serializing during reach and haul preserves both clocks, the moving pose and single custody',()=>{
 const run=pilot();
 run(`const a=U.artifacts[0];approach(relicSite(a.id));keyFlight('KeyE',{});let e=piece(a.id);
 updateSalvageTractor(.013);const sample=()=>JSON.stringify([piece(a.id).pos,piece(a.id).tractor]);
 let reach=sample();save();startPilot('free');const reachKept=sample()===reach&&piece(a.id).tractor.reach===26&&target()===piece(a.id);
 updateSalvageTractor(.41);let mid=sample();save();startPilot('free');const haulKept=sample()===mid&&target()===piece(a.id)&&piece(a.id).tractor.haul>0&&piece(a.id).tractor.haul<1;
 e=piece(a.id);updateSalvageTractor(e.tractor.haul-.001);const pending=!archive(a.id)&&!p.cargo[a.name];updateSalvageTractor(.0011);
 const tally=p.log.filter(x=>x.includes('Artifact recovered')).length;
 delete p.cargo[a.name];save();startPilot('free');arrive(a.system);`);
 assert.ok(run('reachKept&&haulKept&&pending&&tally===1&&archive(a.id)&&!piece(a.id)&&!relicSite(a.id)&&!p.cargo[a.name]'));
});
test('the Punch visit follows its permanent record while the Counterfoil visit follows held cargo',()=>{
 const run=pilot();run(`p=newPilot('classic');p.chapter=10;p.heronSecured=p.yardBenchVisited=p.kesselLetterRead=true;
 const visits=()=>{const was=[p.system,p.port];p.system='Chugoku';p.port='Kyoto Base';const punch=yardVisit();
 p.system=p.port='New Berlin';const claim=kesselVisit();[p.system,p.port]=was;return [punch,claim]};
 const results=[];
 for(const a of [shorePunch,warClaim]){arrive(a.system);approach(relicSite(a.id));keyFlight('KeyE',{});updateSalvageTractor(.12);
 results.push(visits());updateSalvageTractor(1.2);results.push(visits());delete p.cargo[a.name];results.push(visits())}
 p.artifacts={'relic-0':{system:'New York',recoveredAt:1}};arrive('New York');`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(results)')),[[null,null],['punch',null],['punch',null],['punch',null],['punch','claim'],['punch',null]]);
 assert.ok(run("!piece('relic-0')&&!relicSite('relic-0')&&!p.cargo['Meridian Lens']"));
});
