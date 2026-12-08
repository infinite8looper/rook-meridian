import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {game} from '../scripts/play/seed-chapter.mjs';

const startingGroups=[
 [91,['Liberty Navy','Liberty Security Force']],
 [65,['Liberty Police, Inc.','Interspace Commerce','Deep Space Engineering','Synth Foods','Universal Shipping','Ageira Technologies']],
 [-30,['Daumann Heavy Construction','Kishiro Technologies','Republican Shipping','Samura Industries','Blood Dragons','Bundschuh','Farmers Alliance','Gaians','Golden Chrysanthemums','Hogosha','Junkers','LWB','Bounty Hunters Guild']],
 [-65,['Corsairs','Lane Hackers','Liberty Rogues','Mollys','Outcasts','Red Hessians','Unioners','Xenos','Nomads']]
];

test('starting the Hollow Choir loads every single-player standing without revealing distant factions',()=>{
 const {run}=game({startFree:false});
 run("startPilot('classic')");
 const expected=new Map(startingGroups.flatMap(([value,names])=>names.map(name=>[name,value])));
 const standings=JSON.parse(run('JSON.stringify(factionLedgerNames.map(name=>[name,factionStanding(name)]))'));
 assert.equal(standings.length,48);
 for(const [name,value] of standings)assert.equal(value,expected.get(name)??0,name);
 assert.equal(run("JSON.stringify(knownFactionStandings())"),'[["Liberty Police, Inc.",65]]');
 run("changeReputation('Xenos',-.84,'Ship destroyed')");
 // The Navy and LSF start beyond the ordinary event ceiling. Even a listed
 // zero-empathy partner is clamped when a consequence circulates.
 assert.equal(run("factionStanding('Liberty Navy')"),90);
 assert.equal(run("factionStanding('Liberty Security Force')"),90);
 assert.equal(run("factionStanding('Xenos')"),-65.84);
 assert.equal(run("knownFactionStandings().length"),1);
 run("p.rep['Kishiro Technologies']=95;changeReputation('Bretonia Police',.01)");
 assert.equal(run("factionStanding('Kishiro Technologies')"),90);
 assert.equal(run("factionStanding('Bretonia Armed Forces')"),.0035);
});

test('docking, ambient ships and the log agree at both exact campaign attitude thresholds',()=>{
 const {run}=game();
 run("p=newPilot('classic');spawnLocal();enterFlight();const port=world.find(e=>e.kind==='station'&&factionLedgerIndex.has(portOwner(e))),owner=portOwner(port),visitor={kind:'traffic',faction:owner};meetFaction(owner)");
 for(const [value,band] of [[-60,'Hostile'],[-59.99,'Neutral'],[-40,'Neutral'],[40,'Neutral'],[59.99,'Neutral'],[60,'Friendly']]){
  run('p.rep[owner]='+value);
  assert.equal(run('dockingAllowed(port)'),band!=='Hostile',String(value));
  assert.equal(run('isHostile(visitor)'),band==='Hostile',String(value));
  assert.equal(Boolean(run('isFriendly(visitor)')),band==='Friendly',String(value));
  assert.ok(run("reputationBody().includes(standingText(p.rep[owner])+' · '+factionDisposition(p.rep[owner]))"));
  assert.equal(run('factionDisposition(p.rep[owner])'),band);
 }
 run("p.rep[owner]=1;visitor.retaliating=true");assert.ok(run('isHostile(visitor)'));
});

test('the pilot meets a ship at radar range, filters story factions, and keeps contacts on Continue',()=>{
 const {run}=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();world=[];
 const encounter=(name,range,cloak=0)=>add('traffic',name,[0,0,range],{faction:name,cloak,model:0});
 flight.pos=[0,0,0];environment={...environment,sensorRange:5000};
 const junker=encounter('Junkers',2500),corsair=encounter('Corsairs',400,1),nomad=encounter('Nomads',300);
 const refresh=()=>{flight.notebookCheck=0;return updateNotebookSightings()};
 refresh();`);
 assert.equal(run('knownFactionStandings().length'),1);
 run('junker.pos[2]=2499;refresh();corsair.cloak=0;refresh();save();startPilot("classic")');
 assert.equal(run('JSON.stringify(knownFactionStandings())'),'[["Corsairs",-65],["Junkers",-30],["Liberty Police, Inc.",65]]');
 assert.equal(run("meetFaction('Nomads')||meetFaction('The Order')"),false);
});

test('old campaign pilots retain explicit and inherited standings, neutral clearances and earned hostility',()=>{
 const {run}=game();
 run(`p=newPilot('classic');delete p.arrivalStandings;p.rep={Liberty:43,Outcasts:-13};
 spawnLocal();enterFlight();save();startPilot('classic')`);
 assert.equal(run("factionStanding('Liberty Navy')"),43);
 assert.equal(run("factionStanding('Outcasts')"),-13);
 assert.equal(run("factionStanding('Liberty Rogues')"),-45);
 assert.equal(run("factionDisposition(-45)"),'Hostile');
 assert.equal(run("factionDisposition(43)"),'Friendly');
 run("p.rep.Junkers=-45;globalThis.oldPort=world.find(e=>e.owner==='Junkers')");
 assert.equal(run('contactDisposition(oldPort)'),'Hostile');
 assert.equal(run('dockingAllowed(oldPort)'),false);
 run("changeReputation('Liberty Navy',100)");
 assert.equal(run("factionStanding('Liberty Navy')"),100);
});

test('all campaign diplomacy values match the 55-group tables including undercover fleets',()=>{
 const {run}=game();run("p=newPilot('classic')");
 const hash=expr=>createHash('sha256').update(run('JSON.stringify('+expr+')')).digest('hex');
 // Measured from the retail empathy.ini and initialworld.ini in campaignGroupNames order.
 assert.equal(hash('campaignGroupNames.map(a=>campaignGroupNames.map(b=>(factionRelations(a)[b]||0)*1000))'),'246fa8a46835e026675c15718a443320d542f7ed0111d2f8ab21fb93e2e4645e');
 assert.equal(hash('campaignGroupNames.map(a=>campaignGroupNames.map(b=>factionAccord(a,b)))'),'c56c6ae47406a69ecda4c886d134304f2cbe70afa93d25b2e23f2c1e5af5e587');
 assert.equal(hash('campaignGroupNames.map(a=>[0,1,2,3].map(i=>factionEvent(a,i,null)))'),'f8a61091a5aa89f96158e388ab8994132e017753ee52b3e070523ebdbdcaa83f');
 run("changeReputation('Nomads',-3)");
 for(const fleet of ['Nomads','Corrupt Liberty Navy','Corrupt Kusari Naval Forces','Corrupt Rheinland Military']){
  assert.equal(run('factionStanding('+JSON.stringify(fleet)+')'),-68,fleet);
 }
 assert.equal(run('knownFactionStandings().length'),1);
});

test('a port transmits the same faction colors in the target displays as on its docking clearance',()=>{
 const {run}=game();run("p=newPilot('classic');spawnLocal();enterFlight()");
 for(const [name,band,color] of [['Manhattan','Friendly','#8be6bd'],['Newark Station','Friendly','#8be6bd'],['Buffalo Base','Hostile','#ff7d72']]){
  run('globalThis.port=world.find(e=>e.name==='+JSON.stringify(name)+')');
  assert.equal(run('contactDisposition(port)'),band,name);
  assert.equal(run('contactMarkerColor(port)'),color,name);
  assert.equal(run('dockingAllowed(port)'),band!=='Hostile',name);
 }
});
