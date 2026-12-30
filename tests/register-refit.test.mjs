import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

// The pilot who finished the live play: starter hull and gun, money unspent.
function docked(setup=''){
 const session=game({startFree:false});
 session.run(`mountViewer=renderPortVista=()=>{};Math.random=seeded('refit');
  p=newPilot('register');p.chapter=8;p.rank=12;p.system='Kyushu';p.port='Kyushu';p.credits=71448;p.visited.push('Kyushu');
  ${setup};spawnLocal();mode='station';stationPage('concourse');
  var card=()=>ui.innerHTML.includes('data-register-refit');`);
 return session;
}

test('Kade points out the better yard once, and both offers can be bought',()=>{
 const {run}=docked();
 assert.ok(run('card()'));
 assert.ok(run("ui.innerHTML.includes(esc(registerRefitLine))"));
 const offer=run('(()=>{const o=registerRefitOffer();return {hull:o.hull.index,gun:o.gun.index}})()');
 // The rest of the desk stays usable: the card never blocks the next job.
 assert.ok(run("ui.innerHTML.includes('dock:dispatch')"));
 run(`doAction('registerrefit:ship/${offer.hull}')`);
 assert.equal(run("lastPortTab+'/'+counter.selected.ship"),'ships/'+offer.hull);
 run("doAction('dock:concourse')");
 assert.ok(run('card()'),'the card closed before the pilot left');
 run(`doAction('registerrefit:gun/${offer.gun}')`);
 assert.equal(run("lastPortTab+'/'+armTab+'/'+counter.selected.gun"),'outfit/guns/'+offer.gun);
 assert.ok(run(`U.guns[${offer.gun}].tier<=U.ships[${offer.hull}].weaponClass`));
 assert.ok(run(`shipCost(${offer.hull})+U.guns[${offer.gun}].price<=p.credits`));
});

test('the word is not repeated after a launch or a reload',()=>{
 const {run}=docked();
 run("save();startPilot('register');stationPage('concourse')");
 assert.ok(run('card()'),'a reload in port hid the card');
 run(`doAction('launch');for(let i=0;i<200&&mode!=='flight';i++){if(mode==='station')updatePortDeparture(.5);if(mode==='approach')finishApproach()}
  updateFlight(.05)`);
 assert.equal(run('mode'),'flight');
 run("p.port='Kyushu';mode='station';stationPage('concourse')");
 assert.ok(!run('card()'));
 run("save();startPilot('register');stationPage('concourse')");
 assert.ok(!run('card()'));
});

test('no word for an early pilot, a poor one, an equipped one, a poor yard or the other campaign',()=>{
 for(const [why,setup] of [['early','p.chapter=5'],['poor','p.credits=900'],
  ['finished','p.chapter=Story.length'],['classic',"p.slot='classic'"],
  ['equipped',"p.ship=U.ships.findIndex(s=>s.name==='Kestrel Vanguard');p.mounts=Array(4).fill(U.guns.findIndex(g=>g.name==='Violet Lance VII'));p.gun=p.mounts[0]"],
  ['poor yard',"p.system='Frankfurt';p.port='Mannheim Station'"]]){
  const {run}=docked(setup);
  assert.ok(!run('card()'),why);
  assert.equal(run('p.registerRefit'),undefined,why+' used up the one showing');
 }
});

test('the line has its recording',()=>{
 const {run}=docked();
 const file=run("VoiceBank.clips[VoiceBank.key(registerRefitLine,'Kade')]");
 assert.ok(file&&existsSync(new URL('../'+file,import.meta.url)),file);
});

// A Hollow Choir pilot between chapters, still in the starter Waylark.
function choir(chapter,system,port,credits,rank,setup=''){
 const session=game({startFree:false});
 session.run(`mountViewer=renderPortVista=()=>{};Math.random=seeded('refit');
  p=newPilot('classic');delete p.recruitment;p.mission=null;p.chapter=${chapter};p.rank=${rank};p.credits=${credits};p.mounts=[0,0,170];
  p.system='${system}';p.port='${port}';p.visited.push('${system}');${setup};spawnLocal();mode='station';stationPage('dispatch');
  var note=()=>ui.innerHTML.includes('data-story-refit');`);
 return session;
}

for(const [chapter,system,port,credits,rank,name] of [
 [4,'Leeds','Leeds',66474,8,'Needlefish'],[7,'Kyushu','Kyushu',110125,13,'Cutlassfish'],
 [8,'Chugoku','Kyoto Base',163921,15,'Lintel'],[11,'New York','Battleship Night Ferry',226048,19,'Jackal Crown']
])test(`before chapter ${chapter+1} the desk names the ${name}, and buying it leaves money for guns`,()=>{
 const {run}=choir(chapter,system,port,credits,rank,system==='Chugoku'?"p.rep['Blood Dragons']=65":'');
 const count=()=>run("ui.innerHTML.split('data-story-refit').length-1");
 assert.equal(count(),1);
 assert.equal(run("stationPage('concourse');ui.innerHTML.split('data-story-refit').length-1"),1);
 assert.match(run('ui.innerHTML'),new RegExp(name+' · [\\d,]+ cr after trade-in.*Hull \\d+ \\(yours 100\\)'));
 const index=run('storyRefitOffer().index'),price=run(`shipCost(${index})`),shield=run(`shipShield(U.ships[${index}])`);
 assert.ok(price<=credits/2);
 run(`doAction('storyrefit:ship/${index}');doAction('transact');doAction('exchangecomplete')`);
 assert.equal(run('ship().name'),name);assert.equal(run('p.credits'),credits-price);
 assert.ok(Math.abs(run('maxShield()')-shield)<1,'the note promised another shield');
 run("stationPage('concourse')");
 assert.ok(!run('note()'),'the desk still asks for a ship');
 assert.match(run('ui.innerHTML'),/hangargun:/,'guns come next');
});

test('the note is silent when the pilot is poor, up to plan, under orders or has waved it off',()=>{
 const {run}=choir(4,'Leeds','Leeds',66474,8);
 assert.ok(run('note()'));
 assert.equal(run("p.credits=4000;storyRefitNote()"),'');
 assert.equal(run("p.credits=66474;p.mission={source:'board'};storyRefitNote()"),'');
 assert.equal(run("p.mission=null;p.ship=U.ships.findIndex(s=>s.name==='Velite');storyRefitNote()"),'');
 run("p.ship=0;stationPage('dispatch')");assert.ok(run('note()'));
 run("doAction('refitlater')");
 assert.doesNotMatch(run('ui.innerHTML'),/data-story-refit|hangargun:/);
 assert.doesNotMatch(run("stationPage('concourse');ui.innerHTML"),/data-story-refit|hangargun:/);
 run("p=JSON.parse(JSON.stringify(p));stationPage('dispatch')");assert.ok(!run('note()'));
 run("p.chapter=5;p.rank=10;stationPage('dispatch')");assert.ok(run('note()'),'the next chapter should ask again');
});

test('a ship sold elsewhere gets a course to its yard, and the yard is selected on arrival',()=>{
 const {run}=choir(4,'Leeds','Leeds',66474,8);
 run("p.system='New York';p.port='Fort Bush';p.visited=['New York','Leeds','New London','Magellan','Manchester','Cambridge'];p.chapter=4;spawnLocal();mode='station'");
 const yard=JSON.parse(run('JSON.stringify(storyRefitOffer()?.yard||null)'));
 assert.ok(yard,'no yard was named');
 run("stationPage('dispatch')");
 assert.match(run('ui.innerHTML'),new RegExp('Sold at .*jump'));
 run("doAction('storyrefit:ship/'+storyRefitOffer().index)");
 assert.equal(run('routeEnd'),yard.system);
 assert.match(run('ui.innerHTML'),/Course plotted\. Launch/);
 run(`refitArrival('Leeds')`);
 assert.equal(run('p.refitCourse?.system'),yard.system==='Leeds'?undefined:yard.system);
 run(`p.port=null;p.system='${yard.system}';spawnLocal();p.refitCourse=${JSON.stringify(yard)};refitArrival('${yard.system}')`);
 assert.equal(run('getE(focusId)?.name'),yard.port);
 assert.equal(run('p.refitCourse'),undefined);
});

test('a refit during a wait leaves the earnings still to make unchanged',()=>{
 const {run}=choir(8,'Chugoku','Kyoto Base',163921,15,"p.rep['Blood Dragons']=65;beginStoryInterval()");
 const gap=()=>run('p.storyWork.target-pilotWorth()'),start=gap();
 assert.ok(start>0);
 const index=run('storyRefitOffer().index');
 run(`doAction('storyrefit:ship/${index}');doAction('transact');doAction('exchangecomplete')`);
 assert.equal(run('ship().name'),'Lintel');assert.equal(gap(),start);
 run("stationPage('concourse');var pick=outboundGunCheck(true).index;doAction('hangargun:'+pick);doAction('transact');doAction('fit:add')");
 assert.ok(run('p.mounts.includes(pick)'));assert.equal(gap(),start);
 assert.ok(!run('p.storyWork.earned'));
});
