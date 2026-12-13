import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

const bar=`mountViewer=()=>{};p.system='Magellan';p.port='Freeport 4';spawnLocal();stationPage('bar');`;
const action="doAction('reconcile:Liberty%20Rogues')";

test('the broker uses the native cash steps on both sides of neutral and stops offering at +60',()=>{
 const {run}=game();run(bar);
 const prices=[[-90,150000],[-60,120000],[-45,100000],[-20,80000],[0,60000],[9.6,50000],[12.3,47500],[14.321,45500],[58.75,1250],[59.9,100],[59.99,10]];
 for(const [standing,price] of prices)assert.equal(run(`p.rep['Liberty Rogues']=${standing};reconciliationCost('Liberty Rogues')`),price);
 run("p.rep['Liberty Rogues']=59.99;p.credits=9;");
 assert.match(run('brokerBody()'),/data-action="reconcile:Liberty%20Rogues"[^>]* disabled/);
 run(action);assert.equal(run("p.rep['Liberty Rogues']===59.99&&p.credits===9"),true);
 run('p.credits=10;'+action);assert.equal(run("p.rep['Liberty Rogues']===60&&p.credits===0"),true);
 for(const standing of [60,90,91,95]){
  run(`p.credits=200000;p.rep['Liberty Rogues']=${standing}`);
  assert.doesNotMatch(run('brokerBody()'),/data-action="reconcile:Liberty%20Rogues"/);
  assert.equal(run("reconcileFaction('Liberty Rogues')"),false);assert.equal(run('p.credits'),200000);
 }
});

test('a neutral or unknown local faction can be paid once through the bar, and its allies and rivals persist',()=>{
 const {run}=game();run(bar+`p.rep={Outcasts:10,'Liberty Police, Inc.':15,'Liberty Rogues':0};p.credits=75000;`);
 assert.match(run('brokerBody()'),/Standing 0 → \+60/);
 assert.match(run('brokerBody()'),/Standing falls with/);
 run(action+';'+action);
 const result=()=>JSON.parse(run("JSON.stringify([p.credits,p.rep['Liberty Rogues'],p.rep.Outcasts,p.rep['Liberty Police, Inc.'],p.reputationEvents.filter(e=>e.reason==='Broker settlement').length])"));
 const paid=result();assert.deepEqual(paid.slice(0,3),[15000,60,31]);assert.ok(paid[3]<15);assert.equal(paid[4],1);
 run("doAction('home');doAction('slot:free');doAction('dock:bar')");assert.deepEqual(result(),paid);
 assert.doesNotMatch(run('brokerBody()'),/data-action="reconcile:Liberty%20Rogues"/);
 run("p.rep={};world=[]");assert.match(run('brokerBody()'),/data-action="reconcile:Gateway%20Shipping"/);
 assert.equal(run("reconcileFaction('Corsairs')"),false);
 run("mode='flight';p.credits=200000");assert.equal(run("reconcileFaction('Gateway Shipping')"),false);
});

test('only the New York mission carrier has its eight extra brokers; its reunion remains reachable',()=>{
 const {run}=game();run(`p=newPilot('classic');p.system='New York';p.port=ferryName;p.chapter=11;
 stationFerry(p.system);spawnLocal();mountViewer=()=>{};stationPage('concourse');`);
 assert.equal(run("brokerOffers().join('|')"),'Liberty Police, Inc.|Gateway Shipping|Kishiro Technologies|Samura Industries|Liberty Rogues|Outcasts|Xenos|Bounty Hunters Guild');
 assert.match(run('ui.innerHTML'),/data-action="dock:lair"/);
 assert.match(run('ui.innerHTML'),/data-action="reconcile:Xenos"/);
 run("p.credits=200000;p.rep.Xenos=0;doAction('reconcile:Xenos')");
 assert.equal(run("p.rep.Xenos===60&&p.credits===140000&&lastPortTab==='concourse'"),true);
 assert.equal(run("pilotAddresses().introductions.get('Xenos').length"),0);
 run("addressView='brokers';addressBookPage(false)");
 assert.match(run('ui.innerHTML'),/60,000 cr paid.*Prior payment only/);
 run("stationPage('concourse')");
 run("doAction('dock:bar')");assert.equal(run("lastPortTab==='lair'"),true);
 for(const system of ['Texas','Omicron Beta','Omicron Minor']){
  run(`p.system='${system}';stationFerry(p.system)`);
  assert.equal(run("brokerOffers(ferryName).length"),0);
 }
});

test('a named Hearth broker can reconcile a hostile or lawful pilot, while a cold intermediary can refuse',()=>{
 for(const [before,price,partner] of [[-60,120000,-3],[14,46000,-28.9]]){
  const {run}=game();
  run(`p=newPilot('free');p.hullRegistry=114;p.port='Manhattan';p.credits=150000;
  p.rep={'Liberty Rogues':${before},Outcasts:-45};mountViewer=()=>{};renderPortVista=()=>{};spawnLocal(true);
  stationPage('concourse');doAction('dock:bar');const dell=quietOccupants().find(q=>q.id==='li0101_junkers_001_m');`);
  assert.equal(run("dell.offer.kind==='bribe'&&dell.offer.faction==='Liberty Rogues'&&dell.offer.price"),price);
  assert.equal(run("reconcileFaction('Liberty Rogues')"),false);
  run("p.rep.Junkers=-1;doAction('talkresident:'+dell.id);doAction('residentaccept:'+dell.id)");
  assert.equal(run("p.credits===150000&&residentVisit().reply===residentReplies.coldFirst"),true);
  run("p.rep.Junkers=0;doAction('talkresident:'+dell.id)");
  assert.ok(run("ui.innerHTML.includes('residentaccept:'+dell.id)"));
  run("doAction('residentaccept:'+dell.id);doAction('residentaccept:'+dell.id)");
  assert.equal(run("factionStanding('Liberty Rogues')"),60);
  assert.equal(run('p.credits'),150000-price);
  assert.equal(run('p.rep.Outcasts'),partner);
 }
});
