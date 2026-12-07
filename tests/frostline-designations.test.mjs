import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Frostline transmits its escort and eight original gate marks at their separate triggers',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,hearthSurvey:1,zone21Survey:1,vigilSurvey:1});
 p.mission={source:'story',index:10,step:5,system:p.system,ferryOrigin:'Texas',foldCrossed:true,rescueRevision:1};
 spawnLocal();enterFlight();
 let s=expeditionState(),r=s.vigilArray;
 const marks=()=>expeditionShips().filter(missionMarked).map(e=>e.expeditionRole).sort().join(',');
 const panel=()=>{contactBand='Important';contactsPage();return ui.innerHTML};
 const radarReturns=()=>{
  const colors=[];
  const g=new Proxy({fillRect(){colors.push(this.fillStyle)}},{get:(o,key)=>o[key]??(()=>{})});
  cockpitRadar(g,0,0,32,{round:true});return colors.filter(color=>color==='#ffcb7c').length;
 };
 const tick=()=>{updateRadio(.1);updateFlight(.1)};
 const until=condition=>{for(let i=0;i<1800&&!condition();i++)tick();if(!condition())throw Error(s.phase)};
 const reopen=()=>{save();startPilot('classic');s=expeditionState();r=s.vigilArray};
 Object.assign(r,{clock:150,deployed:8,watchArrived:10,departed:150});s.lost=['dish','screen0','screen1','screen2','screen3','screen4','screen5'];
 rescuePhase('muster');const cruiser=expeditionShip('strider'),kade=expeditionShip('kade');
 flight.pos=V.add(cruiser.pos,[4100,800,0]);kade.pos=V.add(cruiser.pos,[4400,0,0]);flight.speed=flight.throttle=0;
 focusId=expeditionShip('selvedge0').id;`);
 assert.equal(run('marks()'),'kade,ward');
 run("until(()=>r.heard.includes('fence'))");
 const allies='kade,strider,tender,ward';
 assert.equal(run('marks()'),allies);
 run("kade.pos=V.add(cruiser.pos,[2499,0,0]);updateFrostlineMuster(s,0);");
 assert.equal(run('s.phase'),'fence');
 assert.equal(run('marks()'),allies);
 assert.equal(run("target()?.expeditionRole"),'selvedge0');
 run(`const gateRange=d=>{flight.pos=V.add(expeditionShip('gateWatch0').pos,[0,0,-d]);updateFrostlineConvoy(s,0)};
 gateRange(9000);`);
 assert.equal(run('s.phase'),'fence');
 run('gateRange(8999.9)');
 const originals=['gateWatch0','gateWatch1',...Array.from({length:6},(_,i)=>'prototype'+i)];
 const expected=[...allies.split(','),...originals].sort().join(',');
 assert.equal(run('marks()'),expected);
 assert.equal(run('radarReturns()'),13);
 assert.equal(run('target()?.expeditionRole'),'selvedge0');
 assert.equal(run("(panel().match(/ · marked/g)||[]).length"),12);
 run("reopen()");
 assert.equal(run('marks()'),expected);
 assert.equal(run('target()?.expeditionRole'),'selvedge0');
 assert.equal(run("bandContacts('Important').slice(0,12).every(missionMarked)"),true);
 run("expeditionShip('prototype0').docked=true");
 assert.equal(run("marks().includes('prototype0')"),false);
 run("delete expeditionShip('prototype0').docked;hurt(expeditionShip('prototype0'),1e7);reopen()");
 assert.equal(run('marks()'),expected.split(',').filter(r=>r!=='prototype0').join(','));
 run(`r.hackAt=r.clock;r.secondRelief=true;buildFrostlineWatch(s);`);
 assert.equal(run("expeditionShips().filter(e=>e.expeditionRole.startsWith('gatewing')).length"),8);
 assert.equal(run("expeditionShips().filter(e=>/^(gatewing|gatePlatform|selvedge|cruiserEscort)/.test(e.expeditionRole)).some(missionMarked)"),false);
 run('delete p.zone21Survey');
 assert.equal(run('marks()'),'');
});

test('coincident edge arrows keep the lock and objective legible and group only their own formation',()=>{
 const {run}=game({startFree:false});
 const labels=run(`(()=>{
  const row=(name,priority,formation=null)=>({name,priority,formation,x:380,y:120,color:'#ffc481'});
  const rows=[row('Wingmate',1,'escort'),row('Cruiser',1,'escort'),row('Trials 1',1,'gate-defence'),
   row('Trials 2',1,'gate-defence'),row('Current objective',2),row('Independent lock',3)];
  const labels=[];drawEdgeContactLabels(rows,800,(name,x,y)=>labels.push([name,y]));return JSON.stringify(labels)
 })()`);
 assert.deepEqual(JSON.parse(labels),[['Independent lock',120],['Current objective',135],['Wingmate +1',150],['Trials 1 +1',165]]);
});

test('crowded on-screen wings keep a nearest-name count and leave the primary readout clear',()=>{
 const {run}=game({startFree:false});
 const labels=run(`(()=>{
  const row=(name,x,d,formation)=>({name,x,y:120,d,formation,color:'#ffc481'});
  const candidates=[row('Trials 3',201,120,'trials'),row('Trials 1',200,100,'trials'),row('Trials 2',199,110,'trials'),
   row('Gate watch',601,125,'watch'),row('Cruiser',900,150,'escort')];
  const result=[];drawDesignatedFlightLabels(candidates,[{x:900,y:120,half:80}],name=>result.push(name));
  return result.join('|')
 })()`);
 assert.equal(labels,'Trials 1 +2|Gate watch');
});
