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
