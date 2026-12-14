import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function coast(slot='classic'){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('${slot}');Object.assign(p,{chapter:7,rank:13,system:'Kyushu',port:'Kyushu',
   credits:70000,azureSurvey:1,metHasumi:true,storyWork:{chapter:7,target:150000}});
 p.visited.push(p.system);spawnLocal();stationPage('bar');
 const act=k=>doAction('lamplog:'+k),resume=()=>{save();startPilot(p.slot)};
 const bearing=k=>p.localDiscoveries[locationKey(lampHull(k))].bearingOnly;
 const scan=(k,d)=>{const e=lampHull(k);focusId=e.id;flight.pos=V.add(e.pos,[d,0,0]);scanTarget()};
 const before=p.credits;
 `);
 return run;
}

test('The archive opens on the Coast after the ferry, later in the campaign or in free flight',()=>{
 const run=coast();
 run("act('take')");
 assert.ok(run("!lampBody()&&!p.thirdLamp"));
 run("p.chapter=8;act('take')");
 assert.ok(run("p.thirdLamp&&bearing('escort')&&bearing('tender')"));
 assert.equal(run("DisplayNames.text('Seventh Bell')"),'Seventh Bell');
 const free=coast('free');
 free("p.chapter=1;act('take')");
 assert.ok(free("p.thirdLamp&&lampBody().includes('Seventh Bell')"));
});

for(const [first,last,ending,port] of [['escort','tender','names','Kyushu'],['tender','escort','bell','Tsushima Depot']]){
 test('The third lamp · start at '+first+', resume with salvage intact and cast '+ending,()=>{
  const run=coast();
  run(`p.tideBook={card:'kade',time:'05:40'};const first='${first}',last='${last}';
  const loot=()=>JSON.stringify([first,last].map(k=>dawnManifest(lampHull(k))));
  const loaded=loot();act('take');const code=p.thirdLamp.code;act('unlock');act('bell');`);
  assert.ok(run("bearing(first)&&bearing(last)&&!p.mission&&before===p.credits&&!p.thirdLamp.open"));
  run("doAction('launch');finishApproach();scan(first,651)");
  assert.ok(run("!p.thirdLamp[first]&&lampRoute().length===2"));
  run("scan(first,650);resume()");
  assert.ok(run("p.thirdLamp[first]&&!bearing(first)&&bearing(last)&&lampRoute().join()===last"));
  run("scan(last,410)");
  assert.ok(run("loot()===loaded&&!bearing(last)&&lampRoute().join()==='willow,capital'"));
  run(`dockAt(laneRoutePort('${port}'));stationPage('bar');act('unlock')`);
  assert.equal(run("p.thirdLamp.miss"),'escort');
  run(`function set(keys){[...keys].forEach((v,i)=>{if(v!==p.thirdLamp.keys[i])act('key'+i)})}
  set(code.slice(0,4)+(code[4]==='-'?'.':'-'));act('unlock');resume();stationPage('bar')`);
  assert.equal(run("p.thirdLamp.miss"),'tender');
  run("set(code);act('unlock');resume();stationPage('bar')");
  assert.ok(run("p.thirdLamp.open&&before===p.credits&&code===p.thirdLamp.code"));
  run(`act('${ending}');act('names');act('bell');resume();stationPage('bar');act('take')`);
  assert.equal(run('p.thirdLamp.ending'),ending);
  assert.ok(run("p.credits===before+6400&&!lampRoute().length&&!p.mission&&p.notebook[JSON.stringify(['artifact',lampProofId])]"));
  assert.match(run('lampLog()'),ending==='names'?/Tam/:/children/);
  run(`let axis;const view={...lampProofModel({mesh:(key,m,pos,k,basis)=>{axis=basis}})}`);
  assert.ok(run("view.mesh.p.length>5000&&view.mesh.p.every(Number.isFinite)&&view.mesh.n.every(Number.isFinite)"));
  if(ending==='bell'){
   run(`const performance={now:()=>1000};view.extra();const rest=JSON.stringify(axis);
    view.hammer.strike=performance.now();view.hammer.damping=5;view.extra()`);
   assert.ok(run('JSON.stringify(axis)!==rest&&lampSwing(view.hammer,view.hammer.strike+1800)===0'));
  }else assert.ok(run('!view.extra'));
 });
}
