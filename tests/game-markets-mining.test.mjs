import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {game} from './helpers/legacy-game.mjs';
import {takeRecovery, openDisposal} from './helpers/flight-fixtures.mjs';

test('retail afterburners follow the berth, fit any hull and retain their purchased burn time',()=>{
 const run=game();
 run(`mode='station';p.port='Manhattan';p.credits=10000;p.rank=6;hardwareSection='thruster'`);
 assert.equal(run("hardwareSpec('thruster').id"),'yard');
 assert.equal(run("hardwareBody().includes('Towline thruster')"),false);
 assert.equal(run("fitHardware('thruster','tug')"),false);
 run("p.port='Kyoto Base'");
 assert.equal(run("fitHardware('thruster','relay')"),true);
 assert.equal(run('p.credits'),4000);
 run(`p=JSON.parse(JSON.stringify(p));p.port='Manhattan';fitHardware('thruster','yard')`);
 assert.equal(run("fitHardware('thruster','relay')"),true);
 assert.equal(run('p.credits'),4000);
 run(`launch(true);if(mode==='approach')finishApproach();world=[];ambient=()=>{};stick.boost=true;
 for(let i=0;i<120;i++)updateFlight(1/30);const longReserve=flight.thruster;
 stick.boost=false;for(let i=0;i<60;i++)updateFlight(1/60);const charged=flight.thruster;
 flight.thruster=.1;stick.boost=true;for(let i=0;i<10;i++)updateFlight(.1);`);
 assert.ok(Math.abs(run('longReserve')-90)<1e-6);
 assert.ok(Math.abs(run('charged')-100)<1e-6);
 assert.equal(run('flight.boost'),false);
 run('stick.boost=false;updateFlight(.1);stick.boost=true;updateFlight(.1)');
 assert.equal(run('flight.boost'),true);
 run("delete p.hardware;delete p.hardwareOwned");
 assert.equal(run("hardwareSpec('thruster').id"),'standard');
});

test('every boost bell has a dark recessed injector and its mounting shoe meets the hull',()=>{
 const run=game();
 const errors=run(`(()=>{
  const errors=[];
  for(const spec of Hardware.thruster){
   const m=Items.hardware(spec,'thruster'),{point,radius}=m.boostNozzle;
   const from=V.add(point,[0,0,-.2]),hit=meshContact(m,from,[0,0,1]);
   const rim=meshContact(m,V.add(from,[radius*1.12,0,0]),[0,0,1]);
   if(!hit||!rim||hit.distance-rim.distance<radius*.5||m.e.some(v=>v>0))errors.push(spec.id+' bore');
  }
  const craft={pos:[4,2,-9],direction:V.basis(.3,-.4,.25)};
  for(const [i,h] of U.ships.entries()){
   p.ship=i;let found=false;
   visitPlayerEquipment(craft,{mesh(key,build,center,size,basis){
    if(!key.startsWith('mounted-thruster-'))return;
    const m=build(),foot=mountToWorld(m.boostFoot,center,basis,size);
    const socket=fixedSocket(h.model,0,'thruster');
    const surface=mountToWorld(socket.surface,craft.pos,craft.direction,pilotHullScale);
    found=dist(foot,surface)<.0001;
   }});
   if(!found)errors.push(h.registry+' shoe');
  }
  return errors.join(', ');
 })()`);
 assert.equal(errors,'');
});

test('the Vigil quartermaster sells a subsidized thruster with the original rank and force',()=>{
 const run=game();
 run("mode='station';p=newPilot('classic');p.port='Battleship Night Ferry';p.credits=1000;p.rank=15");
 assert.equal(run("fitHardware('thruster','vigil')"),false);
 run("p.rank=16");
 assert.equal(run("fitHardware('thruster','vigil')"),true);
 assert.equal(run('p.credits'),900);
 assert.equal(run("hardwareSpec('thruster').drain"),5);
 assert.equal(run("Hardware.thruster.filter(s=>s.jacket).every(s=>s.speed===1&&s.tier===1)"),true);
});

test('every commodity counter keeps its surveyed stock and posted prices',()=>{
 const run=game();
 // Base prices of the 38 traded goods.
 assert.equal(run("U.goods.filter(g=>g.standardCommodity).map(g=>g.name+':'+g.base).join(',')"),
  'Food Rations:58,Water:30,Oxygen:10,H-Fuel:300,Pharmaceuticals:152,Consumer Goods:60,Scrap Metal:5,Hull Panels:80,Engine Components:225,Optronics:210,Mining Machinery:150,Construction Machinery:100,Diamonds:660,Niobium:320,Gold:425,Silver:280,Copper:40,Cobalt:120,Beryllium:120,Boron:120,Basic Alloy:40,Super Alloy:120,High-Temperature Alloy:80,Hydrocarbons:40,Superconductors:100,Polymers:60,Optical Chips:80,Gate/Lane Parts:140,Light Arms:280,Luxury Consumer Goods:180,Luxury Food:160,Fertilizer:30,Terraforming Gases:5,MOX:240,Toxic Waste:2,Alien Organisms:100,Artifacts:270,Cardamine:750');
 // One line per berth: the goods sold there, then the posted price of all 38 goods in the order above.
 const ledger=run("systems.flatMap(s=>(s.ports||[]).map(o=>{const stock=CommodityMarkets.stock(s.name,o.name);return stock?o.name+'>'+stock.slice().sort().join(',')+'>'+U.goods.filter(g=>g.standardCommodity).map(g=>CommodityMarkets.price(s.name,o.name,g.name)).join(','):null})).filter(Boolean).sort().join('\\n')");
 const lines=ledger.split('\n');
 assert.equal(lines.length,161);
 assert.equal(lines.reduce((n,line)=>n+line.split('>')[1].split(',').filter(Boolean).length,0),829);
 assert.equal(lines.find(line=>line.startsWith('Manhattan>')),'Manhattan>Boron,Consumer Goods,Food Rations,H-Fuel,Luxury Consumer Goods,Oxygen,Pharmaceuticals,Water>50,15,5,360,120,66,5,80,225,210,150,130,990,912,850,630,40,120,120,156,40,120,80,40,100,60,80,140,154,180,1200,30,5,240,2,100,1283,1500');
 assert.equal(createHash('sha256').update(ledger).digest('hex'),'85da2a7e7cc3af379fef339169e5caec3671680848510d2543f24cf265994d0e');
 // A posted price is the same whether the pilot buys or sells.
 assert.equal(run("(()=>{const g=U.goods.find(o=>o.name==='Boron'),q=quoteAt(g,systemByName('New York'),'Manhattan');return q.buy+'/'+q.sell})()"),'156/156');
});
test('every thruster, dropper, dispenser and generator counter keeps its surveyed stock',()=>{
 const run=game();
 // One line per berth: thrusters, then mine droppers and decoy dispensers, then generator families.
 const ledger=run("systems.flatMap(s=>(s.ports||[]).map(o=>{const t=ThrusterMarkets.stock(o.name)||[],m=[...(OrdnanceMarkets.stock(s.name,o.name)||[])],g=[...(ShieldMarkets.stock(s.name,o.name)||[])];return t.length+m.length+g.length?o.name+'>'+t.slice().sort().join(',')+'>'+m.sort().join(',')+'>'+g.sort().join(','):null})).filter(Boolean).sort().join('\\n')");
 const lines=ledger.split('\n'),pairs=column=>lines.reduce((n,line)=>n+line.split('>')[column].split(',').filter(Boolean).length,0);
 assert.equal(lines.length,162);
 assert.deepEqual([pairs(1),pairs(2),pairs(3)],[192,800,584]);
 assert.equal(lines.find(line=>line.startsWith('Manhattan>')),'Manhattan>yard>mooring,scentline,spangle>graviton-1,graviton-2');
 assert.equal(createHash('sha256').update(ledger).digest('hex'),'811d668493a9f617e30f1c8c34feff96b45bdcac86722d514258150639da34f9');
 assert.equal(run("JSON.stringify([ThrusterMarkets.stock('Battleship Night Ferry'),[...OrdnanceMarkets.stock('Omicron Minor','Battleship Night Ferry')],[...ShieldMarkets.stock('Omicron Minor','Battleship Night Ferry')]])"),
  '[["coaster","vigil"],["heelhook","mudpike","wirefin","auger","whitecap"],["molecular-6","vigil"]]');
 // No counter sells a scanner or a tractor: every hull carries its own.
 assert.equal(run("Object.keys(Hardware).sort().join()"),'countermeasure,mine,shield,thruster');
});
test('the thirteen surveyed campaign-locked passages and the one open-flight shortcut are marked',()=>{
 const run=game();
 assert.equal(run("Object.entries(PassageDetails).filter(([,d])=>d.portals?.some(portal=>portal.restricted)).map(([pair])=>pair).sort().join('; ')"),
  'Alaska|New York; Cambridge|Leeds; Cambridge|Omega-3; Chugoku|Sigma-13; Chugoku|Tohoku; Dublin|Leeds; Frankfurt|Hamburg; Hokkaido|Tohoku; Leeds|Magellan; Magellan|New York; New Berlin|Sigma-13; Omicron Beta|Omicron Major; Omicron Beta|Omicron Minor; Omicron Major|Omicron Minor');
 assert.equal(run("PassageDetails['Omicron Beta|Omicron Major'].adapted"),true);
 assert.equal(run("Object.entries(PassageDetails).filter(([,d])=>d.adapted&&d.portals?.some(portal=>portal.restricted)).map(([pair])=>pair).join('; ')"),'Omicron Beta|Omicron Major; Omicron Beta|Omicron Minor');
 // The lock sits on the hole between Cambridge and Omega-3, and on the second hole between Frankfurt and Hamburg.
 assert.equal(run("JSON.stringify(PassageDetails['Cambridge|Omega-3'].portals.map(portal=>portal.kind+(portal.restricted?'!':'')))"),'["gate","hole!"]');
 assert.equal(run("JSON.stringify(PassageDetails['Frankfurt|Hamburg'].portals.map(portal=>portal.kind+(portal.restricted?'!':'')))"),'["hole","hole!"]');
});
test('eighty surveyed generators keep their capacity, recharge, rebuild, cutoff, power draw, field type and price',()=>{
 const run=game();
 // id, source capacity, source recharge per second, price. Flight shields are 0.15 of the source capacity.
 const table=[["vigil-heavy",3143.56,69.9,100],["graviton-1-light",600,13.3,1000],["graviton-1-heavy",654,14.5,1080],["graviton-1-freight",765.18,17,1270],["graviton-2-light",821,18.2,1720],["graviton-2-heavy",894.89,19.9,1860],["graviton-2-freight",1047.021,23.3,2190],["graviton-3-light",1124,25,3660],["graviton-3-heavy",1225.16,27.2,3950],["graviton-3-freight",1433.437,31.9,4650],["graviton-4-light",1539,34.2,7420],["graviton-4-heavy",1677.51,37.3,8010],["graviton-4-freight",1962.687,43.6,9420],["graviton-5-light",2107,46.8,14920],["graviton-5-heavy",2296.63,51,16110],["graviton-5-freight",2687.057,59.7,18940],["graviton-6-light",2884,64.1,28590],["graviton-6-heavy",3143.56,69.9,30880],["graviton-6-freight",3677.965,81.7,36310],["graviton-7-light",3948,87.7,49580],["graviton-7-heavy",4303.32,95.6,53550],["graviton-7-freight",5034.884,111.9,62970],["graviton-8-heavy",5890.36,130.9,118380],["molecular-1-light",450,10,1000],["molecular-1-heavy",490,10.9,1080],["molecular-1-freight",570,12.7,1270],["molecular-2-light",620,13.8,1720],["molecular-2-heavy",670,14.9,1860],["molecular-2-freight",790,17.6,2190],["molecular-3-light",840,18.7,3660],["molecular-3-heavy",920,20.4,3950],["molecular-3-freight",1080,24,4650],["molecular-4-light",1150,25.6,7420],["molecular-4-heavy",1260,28,8010],["molecular-4-freight",1470,32.7,9420],["molecular-5-light",1580,35.1,14920],["molecular-5-heavy",1720,38.2,16110],["molecular-5-freight",2020,44.9,18940],["molecular-6-light",2160,48,28590],["molecular-6-heavy",2360,52.4,30880],["molecular-6-freight",2760,61.3,36310],["molecular-7-light",2960,65.8,49580],["molecular-7-heavy",3230,71.8,53550],["molecular-7-freight",3780,84,62970],["molecular-8-light",4050,90,109610],["molecular-8-heavy",4420,98.2,118380],["molecular-8-freight",5170,114.9,139200],["molecular-9-light",5550,123.3,240960],["molecular-9-heavy",6050,134.4,260240],["molecular-9-freight",7080,157.3,306020],["positron-1-light",450,10,1000],["positron-1-heavy",490,10.9,1080],["positron-1-freight",570,12.7,1270],["positron-2-light",620,13.8,1720],["positron-2-heavy",670,14.9,1860],["positron-2-freight",790,17.6,2190],["positron-3-light",840,18.7,3660],["positron-3-heavy",920,20.4,3950],["positron-3-freight",1080,24,4650],["positron-4-light",1150,25.6,7420],["positron-4-heavy",1260,28,8010],["positron-4-freight",1470,32.7,9420],["positron-5-light",1580,35.1,14920],["positron-5-heavy",1720,38.2,16110],["positron-5-freight",2020,44.9,18940],["positron-6-light",2160,48,28590],["positron-6-heavy",2360,52.4,30880],["positron-6-freight",2760,61.3,36310],["positron-7-light",2960,65.8,49580],["positron-7-heavy",3230,71.8,53550],["positron-7-freight",3780,84,62970],["positron-8-light",4050,90,109610],["positron-8-heavy",4420,98.2,118380],["positron-8-freight",5170,114.9,139200],["positron-9-light",5550,123.3,240960],["positron-9-heavy",6050,134.4,260240],["positron-9-freight",7080,157.3,306020],["positron-10-light",7600,168.9,289150],["positron-10-heavy",8280,184,312280],["positron-10-freight",9690,215.3,367220]];
 assert.equal(table.length,80);assert.equal(run('ShieldMarkets.models.size'),80);
 for(const [id,capacity,recharge,price] of table){
  const m=JSON.parse(run(`JSON.stringify(ShieldMarkets.models.get('${id}'))`));
  assert.ok(Math.abs(m.shieldPoints-capacity*.15)<1e-3,id+' capacity');
  assert.ok(Math.abs(m.regen*m.shieldPoints-recharge*.15)<1e-6,id+' recharge');
  assert.deepEqual([m.price,m.rebuild,m.threshold],[price,12,.15],id);
  assert.equal(m.technology,id==='vigil-heavy'?'graviton':id.split('-')[0],id);
 }
 // Laser, photon and pulse; plasma and particle; tachyon and neutron against graviton, molecular and positron fields.
 const matrix={laser:[.8,1,1.2],photon:[.8,1,1.2],pulse:[.8,1,1.2],plasma:[1.2,.8,1],particle:[1.2,.8,1],tachyon:[1,1.2,.8],neutron:[1,1.2,.8]};
 for(const [kind,row] of Object.entries(matrix))assert.deepEqual(JSON.parse(run(`JSON.stringify(['graviton','molecular','positron'].map(t=>shieldFactor(t,'${kind}')))`)),row,kind);
 // registry, issued generator, reactor capacity. A rebuilding generator draws 10 units a second and an intact one draws nothing.
 const hulls=[["Starflier","graviton-1-light",1000],["Startracker","graviton-2-light",1800],["Hawk","graviton-4-light",3400],["Falcon","graviton-6-heavy",6400],["Eagle","graviton-7-heavy",10400],["Patriot","graviton-1-light",1300],["Defender","graviton-2-heavy",1500],["Rhino","graviton-1-freight",1300],["Cavalier","graviton-3-light",2100],["Crusader","graviton-3-heavy",2500],["Clydesdale","graviton-3-freight",1800],["Drake","graviton-4-light",2900],["Dragon","graviton-4-heavy",3400],["Drone","graviton-4-freight",2700],["Banshee","graviton-5-light",4700],["Valkyrie","graviton-6-heavy",5400],["Humpback","graviton-5-freight",4700],["Piranha","graviton-2-light",1800],["Barracuda","graviton-4-heavy",3400],["Hammerhead","graviton-7-heavy",7400],["Dagger","graviton-2-light",1800],["Stiletto","graviton-5-heavy",4700],["Sabre","graviton-7-heavy",10400],["Dromedary","graviton-4-freight",2900],["Legionnaire","graviton-3-light",2500],["Centurion","graviton-7-heavy",8900],["Titan","graviton-8-heavy",11900],["Bloodhound","graviton-2-light",1500],["Wolfhound","graviton-4-heavy",3400],["Mule","graviton-2-freight",1800],["Anubis","vigil-heavy",4000]];
 assert.equal(hulls.length,31);
 for(const [registry,kit,reactor] of hulls){
  run(`p.ship=U.ships.findIndex(s=>s.registry==='${registry}');p.shipyardFittings=true;delete p.hardware.shield;
   var issued=hardwareSpec('shield'),full=maxShield();p.shield=0;p.shieldCharge=0;p.shieldRecovery=12;flight.energy=100;updateShieldRecovery(1);
   var rebuilding=100-flight.energy,held=p.shield;p.shield=full;delete p.shieldCharge;p.shieldRecovery=0;flight.energy=100;updateShieldRecovery(1)`);
  assert.equal(run('issued.id'),kit,registry);assert.equal(run('ShieldMarkets.reactor(ship())'),reactor,registry);
  assert.ok(Math.abs(run('rebuilding')-1000/reactor)<1e-9,registry+' rebuild draw');assert.equal(run('held'),0);assert.equal(run('flight.energy'),100);
 }
});
test('retail shield dealers enforce three distinct casings and preserve hull-package fittings',()=>{
 const run=game();run(`mode='station';p.port='Manhattan';p.rank=40;p.credits=10000`);
 assert.equal(run("hardwareSpec('shield').id"),'graviton-1-light');
 assert.equal(run('maxShield()'),90);
 run("unmountShield('graviton-1-light')");
 assert.equal(run("fitHardware('shield','graviton-2-heavy')"),false);
 assert.equal(run("fitHardware('shield','molecular-2-light')"),false);
 assert.equal(run("fitHardware('shield','graviton-2-light')"),true);
 assert.equal(run('p.credits'),8280);
 run("p.port='Ryuku Base';unmountShield('graviton-2-light');fitHardware('shield','graviton-1-light',true);unmountShield('graviton-1-light');p=JSON.parse(JSON.stringify(p))");
 assert.equal(run("fitHardware('shield','graviton-2-light',true)"),true);
 assert.equal(run('p.credits'),8280);
 run('p.ship=7');assert.equal(run("hardwareSpec('shield').id"),'graviton-1-freight');
 run('p.ship=26');assert.equal(run("hardwareSpec('shield').id"),'graviton-8-heavy');
 assert.equal(run("localHardwareOffer('shield',hardwareSpec('shield'))"),false);
 assert.equal(run("p.hardwareOwned.shield.length"),1);
 assert.equal(run("U.ships.slice(0,31).every(h=>hardwareFits(ShieldMarkets.kit(h),h))"),true);
 assert.equal(run('ShieldMarkets.models.size'),80);
});

test('a retail generator draws power while offline and restores protection at the timer and charge thresholds',()=>{
 for(const hz of [30,60,144]){
  const run=game();run(`p.shield=maxShield()*.14;shieldCollapsed(maxShield());const stored=p.shieldCharge;
   p.hull=100;takeHit(5);const exposedHull=p.hull;
   flight.energy=100;for(let i=0;i<${hz*6};i++)updateShieldRecovery(1/${hz});
   const half=p.shieldCharge;const left=p.shieldRecovery;
   p=JSON.parse(JSON.stringify(p));flight=newFlight();for(let i=0;i<${hz*6+1};i++)updateShieldRecovery(1/${hz});`);
  assert.ok(run('exposedHull')<100);
  assert.ok(Math.abs(run('left')-6)<1e-7);
  assert.ok(Math.abs(run('half-stored')-11.97)<1e-7);
  assert.ok(Math.abs(run('p.shield-stored')-(12+1/hz)*1.995)<1e-7);
  assert.equal(run('p.shieldCharge'),undefined);
 }
 const run=game();run(`p.shield=0;shieldCollapsed(90);flight.energy=0;updateShieldRecovery(15)`);
 assert.equal(run('p.shield'),0);
 run('flight.energy=100;updateShieldRecovery(1);p.bats=1;useSupply("bat")');
 assert.equal(run('p.bats'),0);assert.equal(run('p.shieldRecovery'),0);
 assert.equal(run('p.shieldCharge'),undefined);
 assert.ok(Math.abs(run('p.shield')-(1.995+45))<1e-7);
});

test('ordnance counters keep cartridges with their own feeds across purchases, refits and saves',()=>{
 const run=game();run(`mode='station';p.port='Manhattan';p.rank=10;p.credits=6500;
 const mineCount=p.mines;fitHardware('mine','scentline');const unloaded=p.mines;
 buyOrdnance('mine','scentline');fitHardware('mine','mooring');buyOrdnance('mine','scentline');
 p=JSON.parse(JSON.stringify(p));fitHardware('mine','scentline');`);
 assert.equal(run('unloaded'),0);assert.equal(run('p.mines'),6);
 assert.equal(run('p.credits'),6500-860-500-6*43);
 run(`fitHardware('mine','standard');p.port='Ryuku Base';let money=p.credits`);
 assert.equal(run('p.mines'),run('mineCount'));
 assert.equal(run("buyOrdnance('mine','scentline')"),false);
 assert.equal(run("fitHardware('mine','scentline')"),true);
 assert.equal(run('p.mines'),6);assert.equal(run('p.credits'),run('money'));
 assert.equal(run("fitHardware('mine','serration')"),false);
});

test('ten surveyed mines keep their yield, seeker, drag, fuse, lifetime, interlock, cycle and price',()=>{
 const run=game();
 // id, dropper cr, round cr, hull yield, top speed m/s. Every source mine has no energy yield, a 16 m
 // blast, a 4 m fuse, a 400 m seeker, 200 m/s² acceleration, 0.4 drag, a 10 s life, a 4 s owner
 // interlock, a 1 s dropper cycle and a 20 m/s ejection.
 const table=[['mooring',500,25,326,60],['heelhook',1830,91.5,498,60],['mudpike',7460,373,808,60],['gavel',24790,1239.5,1394,60],['klaxon',120480,6024,3260,60],
  ['scentline',860,43,408,80],['wirefin',3710,185.5,632,80],['auger',14300,715,1054,80],['shears',54810,2740.5,2120,80],['serration',144580,7229,3912,80]];
 assert.equal(run('Hardware.mine.filter(m=>m.cartridge).length'),table.length);
 for(const [id,price,round,yieldPoints,speed] of table){
  const m=JSON.parse(run(`JSON.stringify(Hardware.mine.find(m=>m.id==='${id}'))`));
  assert.deepEqual([m.price,m.roundPrice,m.speed,m.radius,m.trigger,m.seek,m.accel,m.drag,m.lifetime,m.ownerSafe,m.refire],[price,round,speed,16,4,400,200,.4,10,4,1],id);
  // Hull yield on the flight scale of 0.15. A warhead without an energy yield takes half of that from a shield.
  assert.ok(Math.abs(m.damage-yieldPoints*.15)<1e-9&&Math.abs(m.shieldDamage-yieldPoints*.075)<1e-9,id);
  assert.equal(run(`cartridges.get('mine/${id}').price`),Math.round(round));
  run(`p.hardware.mine='${id}';p.rank=40;p.ship=26;p.mines=1;world=[];simTime=0;flight.vel=[0,0,0];flight.mineReady=0;useSupply('mine');var laid=world.find(e=>e.kind==='mine')`);
  assert.equal(run('laid.mineSpec.id'),id);assert.ok(Math.abs(run('V.len(laid.vel)')-20)<1e-9,id+' ejection');
  assert.deepEqual(JSON.parse(run('JSON.stringify([laid.life,laid.safeUntil,flight.mineReady])')),[10,4,1],id);
 }
});
test('three surveyed flares keep their diversion chance, reach, burn, drag, cycle and price',()=>{
 const run=game();
 // id, dispenser cr, round cr, diversion %. Every source flare reaches 1,000 m, burns 3 s, has 0.5 drag,
 // leaves at 10 m/s and cycles in 0.25 s.
 const table=[['spangle',500,25,70],['picket-flare',1500,30,80],['whitecap',2500,40,90]];
 assert.equal(run('Hardware.countermeasure.filter(m=>m.cartridge).length'),table.length);
 for(const [id,price,round,chance] of table){
  const m=JSON.parse(run(`JSON.stringify(Hardware.countermeasure.find(m=>m.id==='${id}'))`));
  assert.deepEqual([m.price,m.roundPrice,m.chance,m.radius,m.lifetime,m.drag,m.refire],[price,round,chance/100,1000,3,.5,.25],id);
  assert.equal(run(`cartridges.get('countermeasure/${id}').price`),round);
  for(const hz of [30,144]){
   run(`p.hardware.countermeasure='${id}';p.rank=40;p.ship=26;p.cm=1;world=[];bolts=[];simTime=0;flight.vel=[0,0,0];flight.countermeasureReady=0;useSupply('cm');
    var flare=world.find(e=>e.kind==='decoy'),from=flare.pos.slice(),speed=V.len(flare.vel),cycle=flight.countermeasureReady,cover=flare.coverage,burn=flare.life;
    for(let i=0;i<${hz};i++)updateCountermeasure(flare,1/${hz})`);
   assert.ok(Math.abs(run('speed')-10)<1e-9,id+' ejection');assert.deepEqual(JSON.parse(run('JSON.stringify([cycle,cover,burn])')),[.25,1000,3]);
   assert.ok(Math.abs(run('V.len(flare.vel)')-10*Math.exp(-.5))<1e-9&&Math.abs(run('dist(from,flare.pos)')-20*(1-Math.exp(-.5)))<1e-9,id+' drag at '+hz+' Hz');
   run(`for(let i=0;i<${2*hz+2};i++)updateCountermeasure(flare,1/${hz})`);assert.equal(run('flare.dead'),true);
  }
 }
 assert.equal(run('roundLimit'),50);
});
test('a retail dropper ejects from the fitted tube, cycles once per second and follows the nearest ship',()=>{
 const run=game();run(`p.hardware.mine='scentline';p.mines=3;world=[];simTime=0;
 const rack=ordnanceRack('mine'),ally=add('traffic','Recovery tug',V.add(rack.outlet,[0,0,-38]),{model:0,scale:2,r:7,shield:1000,health:1000,gunIndex:0,faction:'Zoners'});
 useSupply('mine');useSupply('mine');const mine=world.find(e=>e.kind==='mine'),startGap=dist(rack.outlet,mine.pos),before=p.shield;
 let peak=0;for(let i=0;i<90&&!mine.dead;i++){simTime+=1/60;updateMine(mine,1/60);peak=Math.max(peak,V.len(mine.vel))}
 const hit=mine.dead&&ally.shield<1000;
 simTime=1.1;const next=ordnanceRack('mine');useSupply('mine');`);
 assert.equal(run('startGap'),0);assert.equal(run('hit'),true);
 assert.ok(run('peak')>20&&run('peak')<=80.001);
 assert.equal(run('p.shield'),run('before'));assert.equal(run('p.mines'),1);
 assert.ok(run('dist(next.outlet,rack.outlet)')>.1);
});

test('each retail flare attempts diversion once per incoming missile and enforces its ejection interval',()=>{
 const run=game();run(`p.hardware.countermeasure='spangle';p.cm=6;world=[];bolts=[];simTime=0;
 launchBolt(V.add(flight.pos,[0,0,100]),[0,0,10],{who:'enemy',track:1});
 let rolls=0;Math.random=()=>{rolls++;return .8};
 useSupply('cm');const decoy=world[0];let after=rolls;
 for(let i=0;i<10;i++)updateCountermeasure(decoy,.01);
 const first=bolts[0].decoy===undefined&&rolls===after;
 useSupply('cm');const stock=p.cm;simTime=.26;Math.random=()=>.69;useSupply('cm');`);
 assert.equal(run('first'),true);assert.equal(run('stock'),5);assert.equal(run('p.cm'),4);
 assert.equal(run('bolts[0].decoy===world[1].id'),true);
});

test('Hollow Dawn restores the 23 burial flights, their hazardous passage and four source manifests',()=>{
 const run=game();run(`p.system='Omicron Alpha';spawnLocal();
 const wrecks=world.filter(e=>e.burialSerial&&!e.hunterWreck),hole=laneRoutePort('hole:Unknown Alpha');
 const cloud=environmentAt(hole.pos),hollow=environmentAt([26742,0,-19038]);
 const loaded=wrecks.filter(e=>e.burialWeapon);
 const hull=dawnWreckHull(wrecks[0]),other=dawnWreckHull(wrecks[1]);`);
 assert.equal(run('wrecks.length'),23);assert.equal(run('loaded.length'),4);
 assert.deepEqual([...run('loaded.map(e=>e.burialSerial)')],[16,17,18,23]);
 assert.ok(run('dist(hole.pos,[0,0,0])')>28000);assert.equal(run('cloud.sensorRange'),1400);
 assert.equal(run('hollow.sensorRange'),4000);assert.ok(run('cloud.radiation>0'));
 assert.ok(run('hull.p===other.p&&hull.c[0]!==other.c[0]&&hull.e.every(v=>v===0)'));
 run("p=JSON.parse(JSON.stringify(p));delete p.dawnBurialChart;p.loc={pos:[0,0,0]};p.port=null;spawnLocal(true)");
 assert.equal(run('world.some(e=>e.burialSerial)'),false);
});

test('gunfire and beams open the sealed cradles once and each recovered lot survives a reload',()=>{
 const run=game();run(`p.system='Omicron Alpha';p.discovered={'Omicron Alpha/Outcast wreck':true};spawnLocal();enterFlight();
 let wreck=world.find(e=>e.burialSerial===16),axis=[0,0,1],from=V.add(wreck.pos,[0,0,-80]);
 const shot={who:'player',age:0,ttl:1,damage:18,col:'#fff',vel:[0,0,700]};
 const hit=projectileImpact(shot,from,V.add(wreck.pos,[0,0,65]));applyProjectileImpact(shot,hit);
 openDawnStores(wreck,wreck.pos);const pods=world.filter(e=>e.burialSlot!==undefined);
 const recoveredGun=dawnManifest(wreck)[0];collectDawnStore(pods[0]);collectDawnStore(pods[0]);
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);wreck=world.find(e=>e.kind==='wreck'&&e.burialSerial===16);
 const remaining=world.filter(e=>e.burialSlot!==undefined);remaining.forEach(collectDawnStore);
 const dry=world.find(e=>e.burialSerial===1);openDawnStores(dry,dry.pos);
 const second=world.find(e=>e.burialSerial===17);fireBeam(V.add(second.pos,[0,0,-80]),axis,{range:160,damage:10,beamLife:.2,beamWidth:.2,color:'#fff'},0);
 world.filter(e=>e.burialSerial===17&&e.burialSlot!==undefined).forEach(collectDawnStore);`);
 assert.equal(run('pods.length'),4);assert.equal(run('remaining.length'),3);
 assert.equal(run('recoveredGun.count'),1);assert.equal(run('inventoryCounts()[recoveredGun.index]'),1);
 assert.equal(run('p.dawnStores[16].claimed'),15);assert.equal(run('p.dawnStores[17].claimed'),15);
 assert.equal(run('p.dawnStores[1]'),undefined);
 assert.equal(run('p.hardwareSpares.serration'),1);assert.equal(run('p.nullRounds'),20);
 assert.equal(run('p.ordnanceLocker.mine.serration'),10);
});

test('the Hollow Crown trial holds survive partial tractors, separate graveyards and the old expedition save',()=>{
 const run=game();run(`p.system='Omicron Gamma';p.discovered={'Omicron Gamma/Lost expedition':true};spawnLocal();
 const first=world.find(e=>e.burialSerial===1),hunter=world.find(e=>e.hunterWreck);
 const counts=world.filter(e=>e.burialSerial).length,total=world.filter(e=>e.burialSerial&&!e.hunterWreck).flatMap(dawnManifest).filter(l=>l.kind==='freight').reduce((n,l)=>n+l.count,0);
 const hunterLoads=dawnManifest(hunter),fog=environmentAt(first.pos),fix=laneRoutePort('hole:Unknown Gamma').pos;
 openDawnStores(first,first.pos);p.cargo={'Water':holdSize()-3};
 let box=world.find(e=>e.lotKind==='freight');collectDawnStore(box);collectDawnStore(box);
 const partial=p.cargo.Artifacts;p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 box=world.find(e=>e.lotKind==='freight');const label=box.name;p.cargo.Water=0;collectDawnStore(box);
 world.filter(e=>e.burialSlot===0).forEach(collectDawnStore);spawnLocal(true);
 p.system='Omicron Alpha';spawnLocal();const dawnHunter=world.find(e=>e.hunterWreck);`);
 assert.equal(run('counts'),17);assert.equal(run('total'),320);
 assert.equal(run('hunterLoads[0].count'),1);assert.ok(run('U.guns[hunterLoads[1].index].turret'));
 assert.equal(run('partial'),3);assert.equal(run('label'),'Artifacts × 17');
 assert.equal(run('p.cargo.Artifacts'),20);assert.equal(run('p.crownStores[1].claimed'),3);
 assert.equal(run('p.dawnStores'),undefined);assert.equal(run('dawnManifest(dawnHunter)[0].count'),2);
 assert.equal(run('dawnHunter.burialWeapon'),'PROMETHEUS');assert.equal(run('fog.sensorRange'),2000);
 assert.ok(run('fog.radiation')>2);assert.ok(run('V.len(fix)')>50000);
});

test('frontier crossings bring one four-ship wing with three working emitters and keep attrition on reload',()=>{
 const run=game();run(`p.system='Omicron Gamma';spawnLocal();enterFlight();
 const gate=laneRoutePort('hole:Unknown Gamma');flight.pos=gate.pos.slice();Math.random=()=>.1;
 updateFrontierPatrol(2.99);const quiet=world.every(e=>e.frontierSlot==null);updateFrontierPatrol(.011);
 const wing=world.filter(e=>e.frontierSlot!=null),leader=wing[0],guns=npcWeaponMounts(leader);
 leader.pos=leader.wanderOrder.point.slice();flyFrontierPatrol(leader,.016);const axis=V.basis(leader.yaw)[2];advanceNpcWeapons(leader,.016);fireNpcGuns(leader,axis,null,false,V.add(leader.pos,V.mul(axis,300)),.016);
 const volleys=bolts.filter(b=>b.source===leader.id);flight.pos=V.add(leader.pos,[0,0,-50]);scanShip(leader);
 leader.health-=54;wing[2].dead=true;saveFrontierPatrol();p=JSON.parse(JSON.stringify(p));
 spawnLocal(true);const survivors=world.filter(e=>e.frontierSlot!=null);updateFrontierPatrol(42);`);
 assert.equal(run('quiet'),true);assert.equal(run('wing.length'),4);assert.equal(run('guns.length'),3);
 assert.equal(run('leader.shield'),0);assert.equal(run('volleys.length'),3);
 assert.equal(run('leader.scanReport.ship'),'Choir interceptor');assert.equal(run('leader.scanReport.weapon'),'Choir strike emitter');
 assert.equal(run('leader.scanReport.cargo["Choir Harmonic Bore"]'),1);
 assert.ok(run('volleys.every(b=>Math.abs(V.len(b.vel)-750)<.01&&b.ttl===.8)'));
 assert.equal(run('survivors.length'),3);assert.equal(run('survivors[0].health'),run('leader.health'));
 assert.equal(run('survivors.every(e=>e.frontierSlot!==2)'),true);
});

test('alien weapon recovery rolls independently by net worth and the two prizes persist until tractored',()=>{
 const run=game();run(`p.system='Omicron Alpha';spawnLocal();enterFlight();flight.pos=[27325,0,-5911];
 Math.random=()=>.1;updateFrontierPatrol(3);const actor=world.find(e=>e.frontierSlot===0);
 const funds=p.credits,baseline=pilotWorth();p.credits+=646965-baseline;
 const ineligible=releaseFrontierWeapons(actor,()=>0);
 p.credits+=646964;const below=releaseFrontierWeapons(actor,()=>0);p.credits++;
 let chances=[.099,0,.1];releaseFrontierWeapons(actor,()=>chances.shift());
 const first=world.filter(e=>e.frontierPrize);p.credits+=646965;
 chances=[.099,.99999,.099,.25];releaseFrontierWeapons(actor,()=>chances.shift());
 saveFrontierPatrol();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const prizes=world.filter(e=>e.frontierPrize);
 p.cargo.Water=holdSize();const cargo=prizes[0];flight.pos=V.add(cargo.pos,[0,0,-12]);focusId=cargo.id;collect(true);updateSalvageTractor(2);
 saveFrontierPatrol();spawnLocal(true);
 const smuggled=U.guns.filter(g=>g.registry==='Nomad Energy Blaster'||g.registry==='Nomad Energy Cannon');`);
 assert.equal(run('ineligible'),null);assert.equal(run('below'),null);assert.equal(run('first.length'),1);
 assert.equal(run('U.guns[first[0].equipmentIndex].registry'),'Nomad Energy Blaster');
 assert.equal(run('prizes.length'),3);assert.equal(run('world.filter(e=>e.frontierPrize).length'),2);
 assert.equal(run('cargo.weaponWear/gunConditionScale(cargo.equipmentIndex)'),.5);
 assert.ok(run('prizes[1].weaponWear/gunConditionScale(prizes[1].equipmentIndex)>.20&&prizes[1].weaponWear/gunConditionScale(prizes[1].equipmentIndex)<.201'));
 assert.equal(run('smuggled.every(g=>g.energy===0&&g.missionLoot&&g.yards.length===0)'),true);
 assert.equal(run('inventoryCounts()[cargo.equipmentIndex]'),1);
 assert.ok(run('p.cargo.Water===holdSize()&&load()===holdSize()'));
});

test('the four frontier encounter volumes meet the actual jump exits without embedding the pilot',()=>{
 const run=game();run(`const visits=[];
 for(const [system,far] of [['Omicron Gamma','Unknown Gamma'],['Omicron Alpha','Unknown Alpha']]){
  p=newPilot('free');p.system=system;spawnLocal();enterFlight();
  for(const destination of [far,system]){
   const aperture=laneRoutePort('hole:'+destination);flight.pos=V.add(aperture.pos,[0,0,-40]);
   focusId=aperture.id;interact(aperture);for(let t=0;t<300&&transit;t++)updateTransit(.05);
   if(p.system!==destination)throw Error(system+' could not enter '+destination);
   const area=frontierArea(),clear=world.filter(e=>e.kind==='planet').every(e=>dist(e.pos,flight.pos)>e.r+pilotModelRadius());
   visits.push([p.system,!!area&&dist(flight.pos,area.center)<area.radius,clear]);
  }
 }`);
 for(const [name,patrol,clear] of run('visits')){assert.equal(patrol,true,name);assert.equal(clear,true,name)}
});

test('the ammunition desk trades unfitted rounds by unit and counts the active magazine only once',()=>{
 const run=game();run(`mode='station';p.port='Manhattan';p.credits=80000;
 const id='mine/heelhook',weapon=cartridges.get(id),initial=p.credits,worth=pilotWorth();
 const bought=tradeRounds(id,7),paid=initial-p.credits,worthAfter=pilotWorth();
 const fraction=tradeRounds(id,.5),negative=tradeRounds(id,-1),tooMany=tradeRounds(id,44);
 p.slot='classic';p.chapter=0;beginStoryInterval();p.rank=1;p.credits=0;
 const locked=tradeRounds(id,1),sold=tradeRounds(id,5,true),excess=tradeRounds(id,3,true);
 const i=p.secondary,loaded=roundsAboard(cartridges.get('launcher/'+i));(p.ammo??={})[i]=9999;
 const before=pilotWorth();p.ammo[i]=0;const after=pilotWorth();`);
 assert.equal(run('bought'),true);assert.equal(run('paid'),7*92);assert.equal(run('worthAfter'),run('worth'));
 assert.ok(run('!fraction&&!negative&&!tooMany&&!locked&&!excess&&sold'));
 assert.equal(run('p.credits'),460);assert.equal(run('roundsAboard(weapon)'),2);
 assert.equal(run('before'),run('after'));
 assert.ok(run("p.notebook[JSON.stringify(['cartridge',id])].name===weapon.name&&!p.hardwareOwned?.mine?.includes('heelhook')"));
 run(`mode='flight';p.port=null;const forged=tradeRounds(id,1,true);`);assert.equal(run('forged'),false);
});

test('service bay and wreck recovery respect each ammunition bin and preserve uncollected rounds',()=>{
 const run=game();run(`mode='station';p.port='Manhattan';p.credits=100000;p.missiles=49;refreshStation=()=>{};
 const wallet=p.credits,unit=U.secondaries[p.secondary].ammoPrice;equipAction('supply','missiles');equipAction('supply','missiles');
 const loaded=p.missiles,charge=wallet-p.credits;p.port=null;p.system='Omicron Alpha';spawnLocal();enterFlight();
 p.nullRounds=48;const m=cartridges.get('mine/serration');writeRounds(m,49);
 let wreck=world.find(e=>e.burialSerial===16);openDawnStores(wreck,wreck.pos);
 world.filter(e=>e.burialSerial===16&&['mines','warheads'].includes(e.lotKind)).forEach(collectDawnStore);
 const left={...p.dawnStores[16].roundsLeft},afterMines=roundsAboard(m),afterHeads=p.nullRounds;
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);const recover=world.filter(e=>e.burialSerial===16&&['mines','warheads'].includes(e.lotKind));
 const labels=recover.map(e=>e.name);writeRounds(m,43);p.nullRounds=41;recover.forEach(collectDawnStore);
 recordPilotInventory();const entry=p.notebook[JSON.stringify(['cartridge','null-letter'])];`);
 assert.equal(run('loaded'),50);assert.equal(run('charge'),run('unit'));
 assert.deepEqual({...run('left')},{2:4,3:8});assert.equal(run('afterMines'),50);assert.equal(run('afterHeads'),50);
 assert.deepEqual(Array.from(run('labels')),['Serration mines × 4','Null Letter warheads × 8']);
 assert.equal(run('roundsAboard(m)'),47);assert.equal(run('p.nullRounds'),49);
 assert.ok(run('validNotebookEntry(entry)&&notebookModel(entry,renderer).mesh.p.length>0&&recover.every(e=>e.dead)'));
});

test('the Veil leaves full-bin ammunition in the wreck without awarding its prototype twice',()=>{
 const run=game();run(`p.system='Sigma-13';spawnLocal();enterFlight();
 const f=world.find(e=>e.entry==='Sigma-13/Old Imperial wreck'),index=U.guns.findIndex(g=>g.name===f.loot);
 const mine=cartridges.get('mine/mooring');writeRounds(mine,49);
 recoverVeilFighter(f);const first=roundsAboard(mine),waiting=p.veilMagazines[f.entry][mine.id];
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);const here=world.find(e=>e.entry===f.entry);
 writeRounds(mine,2);recoverVeilFighter(here);recoverVeilFighter(here);`);
 assert.equal(run('first'),50);assert.equal(run('waiting'),19);assert.equal(run('roundsAboard(mine)'),21);
 assert.ok(run('here.salvaged&&p.discovered[f.entry]&&inventoryCounts()[index]===2&&!p.veilMagazines[f.entry]'));
});

test('the two outer survey charts preserve historical holds, old finds and separate saved records',()=>{
 const run=game();run(`p.system='Omicron Theta';p.port=null;
 const old='Omicron Theta/Abandoned prototype',oldKey=locationKey({entry:old});p.discovered={[old]:true};
 p.localDiscoveries={[oldKey]:{system:p.system,kind:'wreck',name:'Abandoned prototype',position:[0,0,0]}};
 recordObservation('wreck',[p.system,'Abandoned prototype'],'Abandoned prototype','Old survey');
 spawnLocal();enterFlight();const gannet=world.find(e=>e.name==='Gannet Survey'),ledger=world.find(e=>e.name==='Red Ledger');
 const historicFix=p.localDiscoveries[locationKey(ledger)],note=p.notebook[JSON.stringify(['wreck',[p.system,ledger.name]])];
 const remainingGun=dawnManifest(ledger)[0].count;openDawnStores(gannet,gannet.pos);const pod=world.find(e=>e.outerWreck&&e.lotKind==='freight');
 p.cargo.Water=holdSize()-4;collectDawnStore(pod);const cases=graveState(gannet).remaining;
 const gload=dawnManifest(gannet).map(l=>[l.index===undefined?l.name:U.guns[l.index].registry,l.count]);
 p.system='Tau-37';spawnLocal();const pearl=world.find(e=>e.name==='Pearl Diver'),winter=world.find(e=>e.name==='Long Winter');
 const independent=!graveState(pearl);openDawnStores(pearl,pearl.pos);
 const headings=[pearl.pitch,pearl.yaw,pearl.roll].map(n=>Math.round(n*180/Math.PI));
 const wload=dawnManifest(winter).map(l=>l.count),pfix=pearl.pos.slice();
 p.system='Omicron Theta';spawnLocal(true);const again=world.find(e=>e.name===gannet.name);
 const freight=world.find(e=>e.outerWreck&&e.lotKind==='freight');`);
 assert.equal(run('remainingGun'),1);assert.equal(run('cases'),16);assert.equal(run('independent'),true);
 assert.ok(run("note.outerWreck&&historicFix.name===ledger.name&&historicFix.position.join()===ledger.pos.join()&&!p.localDiscoveries[oldKey]"));
 // Retail SECRET_co_br_freighter_ew01 and _ew04 fit co_turret01_mark03 on HpTurret01 to HpTurret04.
 assert.deepEqual(Array.from(run('wload')),[2,4]);
 assert.equal(run('JSON.stringify(gload)'),JSON.stringify([['Heavy Starbeam',2],['Flashpoint Turret',4],['Artifacts',20]]));assert.deepEqual(Array.from(run('pfix')),[363,74,-26430]);
 assert.deepEqual(Array.from(run('headings')),[40,30,20]);assert.equal(run('freight.name'),'Artifacts × 16');
});

test('survey mining fields stream persistent native cells and leave each wreck clear',()=>{
 const run=game();run(`const results=[];for(const system of ['Omicron Theta','Tau-37']){
  p=newPilot('free');p.system=system;spawnLocal();enterFlight();
  for(const w of world.filter(e=>e.outerWreck&&e.kind==='wreck')){
   flight.pos=V.add(w.pos,[0,0,-50]);updateEnvironment(0);
   const n=world.filter(e=>e.outerRockCell),sample=n[0],coords=sample.pos.join(),key=sample.spireStone;
   const distinct=new Set(n.map(e=>e.geologySeed)).size,open=n.every(e=>dist(w.pos,e.pos)>w.r+e.r+60);
   (p.spireMined??={})[key]=true;
   const neighbors=n.slice(1,8).map(e=>e.spireStone+' '+e.pos.join()).sort().join('|');
   flight.pos=[-95000,50000,-95000];updateEnvironment(0);const left=world.some(e=>e.outerRockCell);
   flight.pos=V.add(w.pos,[0,0,-50]);updateEnvironment(0);
   results.push(n.length>100&&distinct===n.length&&open&&!left&&environment.sensorRange<1900&&environment.cloudScatter&&
    !world.some(e=>e.spireStone===key)&&neighbors===world.filter(e=>e.outerRockCell).slice(0,7).map(e=>e.spireStone+' '+e.pos.join()).sort().join('|'));
  }
 }`);
 assert.deepEqual(Array.from(run('results')),[true,true,true,true]);
});
// Literal figures from the pinned system charts and their field files: fix, half-axes or
// radius, heading, commodity, yield range, mining difficulty and mobile rocks.
const surveyedMining={
 'Omega-3':[['Wick Sound ice cloud',[-38660,0,5199],[24000,4000,12000],-65,'Water',[1,1],10,[10,150,15]],
  ['Cold Lathe',[22652,0,-15504],[15000,5000,15000],0,'Water',[1,1],10,[10,150,15]],
  ['Needlework',[-19842,0,-29336],[13000,5000,15000],0,'Water',[1,1],2,[10,150,15]],
  ['Sootfall',[0,0,35978],[17000,8000,16000],0,'Hydrocarbons',[1,1],3,[10,150,15]],
  ['Lampblack Reach',[27779,0,22140],[12000,7000,14000],0,'Hydrocarbons',[1,1],4,[10,150,15]]],
 'Sigma-13':[['Rivet Shoal',[-24025,0,6189],8000,0,'Scrap Metal',[1,1],2,[10,125,10]],
  ['Ledger Shoal',[-11799,0,18567],8000,0,'Scrap Metal',[1,1],2,[10,150,10]]],
 'Tau-23':[['Greenstone south seam',[-1130,0,-22248],3000,0,'Niobium',[1,1],4,[30,120,15]],
  ['Greenstone east seam',[-3859,0,-14468],3000,0,'Niobium',[1,1],4,[30,120,15]],
  ['Greenstone west seam',[-6588,0,-19399],2000,0,'Niobium',[1,1],4,[30,120,15]],
  ['Beryl works seam',[9164,0,20963],4000,0,'Beryllium',[1,1],4,[30,120,15]]],
 'Tau-29':[['Outer oxygen ice',[-242,0,-29597],[15000,5000,12000],0,'Oxygen',[1,1],2,[10,150,15]],
  ['Oxygen pocket 3',[8476,0,-25708],3000,0,'Oxygen',[1,1],2,[6,150,8]],
  ['Oxygen pocket 2',[126,0,-23058],3000,0,'Oxygen',[1,1],2,[6,150,8]],
  ['Oxygen pocket 1',[-8684,0,-24039],3000,0,'Oxygen',[1,1],2,[6,150,8]],
  ['Carbon works field',[26879,0,-136],[15000,7000,25000],0,'Hydrocarbons',[1,1],3,[10,150,15]],
  ['Juniper methane field',[-31104,0,-7591],[12000,3000,12000],0,'Water',[1,1],4,[10,150,15]],
  ['Freeport crystal field',[-4666,0,24134],[17000,8000,13000],-30,'Water',[1,1],2,[10,150,15]]],
 'Tau-31':[['Cedar ice shelf',[174,0,-118],100000,0,'Water',[1,1],2,[10,150,15]]],
 'Tau-37':[['Ferrybank',[-1789,0,17393],[18000,8000,8000],0,'Niobium',[1,1],2,[10,150,10]],
  ['Glasswake',[713,0,-18863],[18000,8000,8000],0,'Water',[4,10],10,[10,150,15]],
  ['Tinsel Narrows',[15379,0,-413],[4000,2000,8000],0,'Water',[1,1],5,[20,200,15]]],
 'Omicron Theta':[['Mallow Fen',[3316,0,-19980],[8000,8000,8000],-45,'Alien Organisms',[1,1],10,[10,150,10]],
  ['Sedge Sound',[23914,0,-3152],[8000,8000,18000],5,'Alien Organisms',[1,1],10,[10,150,10]],
  ['Reedmarsh',[8237,0,19985],[8000,8000,8000],30,'Artifacts',[1,1],20,[20,150,10]]],
 'Omicron Alpha':[['Alborada debris',[-7259,0,25722],[1500,1000,3000],70,'Scrap Metal',[1,1],4,[10,150,5]]],
 'Omicron Gamma':[['Trial Cloud',[18178,0,-34037],[22000,22000,45000],60,'Artifacts',[1,1],4,[20,150,10]],
  ['Quay Sweepings',[-4690,0,20036],3000,0,'Scrap Metal',[3,7],2,[10,150,5],['Tripoli Shipyard',[-4419,0,20210]]]],
 'Magellan':[['Eastwatch ice field',[58768,0,-4105],[45000,10000,70000],0,'Water',[1,1],4,[10,150,15]],
  ['Lantern ice field',[-48554,0,-5636],[42000,27000,77000],0,'Water',[1,1],10,[10,150,15]]],
 'Cortez':[['Saltglass Bar',[-381,0,29115],[15000,5000,20000],-90,'Water',[1,1],10,[15,150,15],['Montezuma Base',[2918,0,23758]]],
  ['Longnight Bank',[-34691,0,-1910],[18000,13000,28000],0,'Water',[1,1],10,[10,150,15],['Montezuma Base',[2918,0,23758]]],
  ['Dovecote Bank',[34847,0,-1910],[18000,13000,28000],0,'Water',[1,1],10,[20,150,15],['Montezuma Base',[2918,0,23758]]]],
 'Cambridge':[['Proctor seam',[32463,0,-62723],6000,0,'Beryllium',[1,1],10,[10,150,15]],
  ['Rift border ice',[72659,0,-15648],[23000,13000,38000],0,'Water',[1,1],10,[15,100,10]],
  ['South campus ice',[36860,0,46980],[23000,13000,28000],-40,'Water',[1,1],10,[10,150,15]]],
 'Leeds':[['Lampblack Bank',[-30350,0,-49060],[9200,3200,5800],-22,'Hydrocarbons',[1,2],6,[15,150,12]],
  ['Washhouse Shelf',[-35400,0,42200],[11400,3800,6500],34,'Water',[1,2],5,[14,150,14]],['Greywether Drift',[65098,0,-16919],[10000,4000,10000],0,'Niobium',[1,1],10,[30,150,15]]],
 'New Berlin':[['Breaker Shoal',[-55329,0,-25040],12000,0,'Scrap Metal',[1,1],2,[10,150,10]]]
};
test('every frontier system and three charted house systems carry their surveyed mining fields at the charted fix, size, commodity, yield and difficulty',()=>{
 const run=game();
 for(const [system,rows] of Object.entries(surveyedMining)){
  run(`p=newPilot('free');p.system=${JSON.stringify(system)};p.port=null;spawnLocal();enterFlight();updateEnvironment(0);`);
  assert.equal(run('liveMining.length'),rows.length,system);
  for(const [field,pos,size,angle,good,range,difficulty,mobile,anchor] of rows){
   const got=JSON.parse(run(`(()=>{const f=liveMining.find(f=>f.field===${JSON.stringify(field)}),port=${anchor?'laneRoutePort('+JSON.stringify(anchor[0])+')':'null'};
    return JSON.stringify(f&&{pos:port?V.add(V.sub(f.pos,port.pos),${JSON.stringify(anchor?.[1]||[0,0,0])}):f.pos,size:f.axes||f.radius,angle:Math.round(Math.atan2(f.sin,f.cos)*180/Math.PI),
     good:f.good,range:f.yield,difficulty:f.difficulty,mobile:f.mobile.slice(0,3),priced:U.goods.some(g=>g.name===f.good),
     label:f.host?hazardZones.some(z=>z.name===f.host&&dist(z.pos,f.pos)<1):hazardZones.some(z=>z.miningField===f&&z.name===f.field&&dist(z.pos,f.pos)<1e-9)})})()`));
   assert.ok(got,system+' '+field);
   assert.ok(got.pos.every((n,i)=>Math.abs(n-pos[i])<1e-6),field+' fix '+got.pos);
   assert.deepEqual([got.size,got.angle,got.good,got.range,got.difficulty,got.mobile,got.priced,got.label],[size,angle,good,range,difficulty,mobile,true,true],field);
  }
 }
 // Zones another survey already implements are listed, never duplicated.
 assert.deepEqual(JSON.parse(run(`JSON.stringify(Object.entries(miningCensus()).map(([s,rows])=>[s,rows.length,rows.filter(r=>r.by).length]))`)),
  [['Omega-3',5,0],['Omega-7',4,4],['Omega-11',1,1],['Sigma-13',2,0],['Tau-23',4,0],['Tau-29',7,0],['Tau-31',1,0],['Tau-37',3,0],['Omicron Beta',1,1],
   ['Omicron Theta',3,0],['Omicron Alpha',1,0],['Omicron Gamma',2,0],['Magellan',2,0],['Cortez',3,0],['Cambridge',3,0],['Leeds',3,0],['Manchester',3,3],['New Berlin',1,0],['Texas',6,0]]);
});
test('surveyed fixed rocks stay barren across mineral seams, radiation and debris fields',()=>{
 const run=game();
 const cases=[['Tau-23','e.verdantStone'],['Tau-37','e.outerRockCell'],['Omicron Theta','e.outerRockCell'],
  ['Omicron Beta','e.outerRockCell'],['Omicron Alpha','e.colonyPlate&&!e.miningDrifter'],['Omega-7','e.outerRockCell']];
 for(const [system,match] of cases){
  const result=JSON.parse(run(`(()=>{arrive('${system}');const at=p.system==='Omega-7'?[8679,0,-16587]:world.find(e=>e.outerWreck&&e.kind==='wreck')?.pos;
   if(at){flight.pos=V.add(at,[0,0,-55]);updateEnvironment(0)}
   const bed=world.filter(e=>e.kind==='rock'&&(${match})),loose=()=>world.filter(e=>e.kind==='salvage').length;
   const count=loose(),rock=bed.find(e=>e.good==='Beryllium')||bed[0];
   resolveProjectileContact({who:'player',damage:100,weaponKind:'laser'}, {entity:rock,point:rock.pos});
   return JSON.stringify({total:bed.length,barren:bed.every(e=>e.ore===0),cracked:rock.dead,drops:loose()-count})
  })()`));
  assert.ok(result.total>0&&result.barren&&result.cracked&&result.drops===0,system+' '+JSON.stringify(result));
 }
});

test('a pilot can shoot a loaded mobile rock in every surveyed mining field and tractor a yield inside the surveyed range',()=>{
 const run=game();
 for(const [system,rows] of Object.entries(surveyedMining)){
  const mined=JSON.parse(run(`(()=>{p=newPilot('free');p.system=${JSON.stringify(system)};p.port=null;spawnLocal();enterFlight();updateEnvironment(0);
   return JSON.stringify(liveMining.map(f=>{
    let rock=null,barren=null;
    for(let j=0;j<400&&!(rock&&barren);j++){
     flight.pos=V.add(f.pos,[61*(j%9)-240,0,47*j%1500-700]);
     if(liveMining.find(g=>insideMining(g,flight.pos))!==f)continue;
     updateFrontierMining(.1);
     rock??=world.find(e=>!e.dead&&e.miningDrifter===f.field&&e.ore);barren??=world.find(e=>!e.dead&&e.miningDrifter===f.field&&!e.ore);
    }
    if(!rock||!barren)return {field:f.field};
    const drifting=world.filter(e=>!e.dead&&e.miningDrifter).length,cells=world.filter(e=>e.miningCell&&!e.dead),loose=world.filter(e=>e.kind==='salvage').length;
    applyProjectileImpact({who:'player',damage:90,ttl:1,vel:[0,0,100]},{entity:barren,point:barren.pos});
    const empty=barren.dead&&world.filter(e=>e.kind==='salvage').length===loose;
    const at=rock.pos.slice(),size=rock.r;
    applyProjectileImpact({who:'player',damage:90,ttl:1,vel:[0,0,100]},{entity:rock,point:at});
    const drops=world.filter(e=>e.kind==='salvage'&&!e.dead&&dist(e.pos,at)<80);
    p.cargo={};
    for(const d of drops){flight.pos=V.add(d.pos,[0,0,-15]);focusId=d.id;collect(true);updateSalvageTractor(2)}
    return {field:f.field,hold:p.cargo,drops:drops.length,gone:rock.dead,empty,drifting,size,cells:cells.length,barrenCells:cells.every(e=>e.ore===0),streams:!!f.cells};
   }))})()`));
  assert.equal(mined.length,rows.length,system);
  for(const [field,,,,good,[low,high],,mobile] of rows){
   const m=mined.find(q=>q.field===field);
   assert.ok(m?.gone,system+' '+field+' has no loaded mobile rock');
   assert.deepEqual(Object.keys(m.hold),[good],field);
   assert.ok(m.hold[good]>=low&&m.hold[good]<=high&&m.drops===m.hold[good],field+' yield '+m.hold[good]);
   assert.ok(m.empty&&m.drifting>0&&m.drifting<=mobile[0]&&m.size>=.45&&m.size<=1.95,field+' mobile rocks '+m.drifting);
   assert.ok(m.barrenCells&&(m.streams?m.cells>50:m.cells===0),field+' static rock '+m.cells);
  }
 }
});
test('mining difficulty sets the share of loaded rocks, the smallest overlapping field governs and old charts carry no new fields',()=>{
 const run=game();run(`p=newPilot('free');p.system='Omega-3';p.port=null;spawnLocal();enterFlight();updateEnvironment(0);
 const share=name=>{const f=liveMining.find(f=>f.field===name),seen=new Set();let loaded=0;
  for(let j=0;j<80;j++){flight.pos=V.add(f.pos,[311*(j%9)-1200,40*(j%5)-80,173*j%2400-1200]);delete flight.miningDrift;world=world.filter(e=>!e.miningDrifter);updateFrontierMining(.1);
   for(const e of world)if(e.miningDrifter&&!seen.has(e.id)){seen.add(e.id);if(e.ore)loaded++}}
  return seen.size/loaded};
 const easy=share('Needlework'),hard=share('Cold Lathe');
 const station=laneRoutePort('Douglas Station'),sootfall=liveMining.find(f=>f.field==='Sootfall');
 flight.pos=V.add(station.pos,[0,0,900]);updateFrontierMining(.1);
 const berth=insideMining(sootfall,station.pos)&&world.filter(e=>e.miningCell).every(e=>dist(e.pos,station.pos)>station.r+e.r+600);
 const lanes=world.filter(e=>e.kind==='lane'),lathe=liveMining.find(f=>f.field==='Cold Lathe'),onward=e=>lanes.find(n=>n.laneRoute===e.laneRoute&&n.gridIndex===e.gridIndex+1&&insideMining(lathe,n.pos));
 const ring=lanes.find(e=>insideMining(lathe,e.pos)&&onward(e)),next=onward(ring);
 flight.pos=V.mix(ring.pos,next.pos,.5);updateFrontierMining(.1);
 const corridor=world.filter(e=>e.miningCell).every(e=>segmentGap(ring.pos,next.pos,e.pos)>=300+e.r),beside=world.filter(e=>e.miningCell).length;
 p.system='Tau-29';spawnLocal();enterFlight();updateEnvironment(0);
 const pocket=liveMining.find(f=>f.field==='Oxygen pocket 2'),outer=liveMining.find(f=>f.field==='Outer oxygen ice');
 flight.pos=pocket.pos.slice();updateFrontierMining(.1);const governs=insideMining(outer,flight.pos)&&flight.miningDrift.site===pocket&&world.filter(e=>e.miningDrifter&&!e.dead).length<=6;
 flight.pos=V.add(outer.pos,[9000,0,0]);updateFrontierMining(.1);const handed=flight.miningDrift.site===outer&&!world.some(e=>!e.dead&&e.miningDrifter==='Oxygen pocket 2');
 flight.pos=[0,60000,0];updateFrontierMining(.1);const left=!flight.miningDrift&&!world.some(e=>!e.dead&&e.miningDrifter);
 p=newPilot('free');p.system='Omega-3';p.port=null;p.riftSurvey=0;spawnLocal();enterFlight();updateEnvironment(0);const old=liveMining.length;
 p=newPilot('free');p.system='Omega-3';p.port=null;p.mission={source:'story',index:0,step:0,n:0,system:'Omega-3',def:{title:'Held',reward:0,steps:[{kind:'scan',count:1,text:'Hold'}]}};setupEnvironment();const story=liveMining.length;`);
 assert.ok(run('easy>1.6&&easy<2.5&&hard>7.5&&hard<13'),run('easy+" "+hard'));
 assert.ok(run('berth&&corridor&&beside>20'),run('berth+" "+corridor+" "+beside'));
 assert.ok(run('governs&&handed&&left'));
 assert.equal(run('old+story'),0);
});


test('the colony sleeper has a navigable drive bell, breached flank and intact pressure hull',()=>{
 const run=game();run(`p.system='Omicron Alpha';p.port=null;spawnLocal();enterFlight();
 const wreck=world.find(e=>e.alborada),axes=V.basis(wreck.yaw,wreck.pitch,wreck.roll);
 const at=(x,y,z)=>mountToWorld([x,y,z],wreck.pos,axes,1);
 const cast=(from,to)=>weaponRayContact(from,V.unit(V.sub(to,from)),wreck,dist(from,to));
 const aft=at(0,0,-645),deck=at(0,0,0),outside=at(200,0,0);
 const nose=cast(aft,at(0,0,560)),port=cast(deck,at(-210,0,0));
 const travel=(a,b)=>{flight.pos=b.slice();sweepFlightSolids(a,b);return dist(flight.pos,b)};
 const drive=travel(aft,deck),breach=travel(deck,outside),wall=travel(deck,at(-210,0,0));
 focusId=wreck.id;flight.pos=aft;scanTarget();const distant=p.alboradaRegister;
 flight.pos=deck;const funds=p.credits;scanTarget();const member=Object.values(p.notebook).find(e=>e.alborada);
 const note=notebookNote(member);p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const restored=world.find(e=>e.alborada),settlement=laneRoutePort('Malta');`);
 assert.ok(run('nose.distance>1100&&nose.distance<1145'));
 assert.ok(run('port.distance>45&&port.distance<110'));
 assert.equal(run('drive'),0);assert.equal(run('breach'),0);assert.ok(run('wall>100'));
 assert.equal(run('distant'),undefined);assert.match(run('note'),/Two columns/);
 assert.ok(run('p.alboradaRegister&&p.credits===funds&&restored.entry===wreck.entry'));
 assert.equal(run('settlement.r'),51000);
});

test('colony debris follows its seeded metal field and legacy pilots retain their current horizon',()=>{
 const run=game();run(`p.system='Omicron Alpha';p.port=null;p.loc={pos:[400,50,-1300]};
 spawnLocal(true);const legacy=laneRoutePort('Malta').r,missing=!world.some(e=>e.alborada);
 spawnLocal(false);enterFlight();const plates=world.filter(e=>e.colonyPlate);
 const piece=plates[0],neighbors=plates.slice(1,7).map(e=>e.spireStone+' '+e.pos.join());
 const haze=environmentAt(alboradaSite);
 (p.spireMined??={})[piece.spireStone]=true;flight.pos=piece.pos.slice();updateFrontierMining(.01);
 const drifting=world.filter(e=>e.miningDrifter==="Alborada debris"&&!e.dead);
 flight.pos=alboradaSite.slice();updateFrontierMining(.01);
 const clear=!world.some(e=>e.miningDrifter&&!e.dead&&dist(e.pos,alboradaSite)<545+e.r);
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const saved=world.filter(e=>e.colonyPlate);`);
 assert.ok(run('legacy<3000&&missing&&p.copperHorizon===1'));
 assert.ok(run('plates.length>100&&new Set(plates.map(e=>e.model)).size>=24&&plates.every(e=>e.ore===0&&e.good==="Scrap Metal")'));
 assert.ok(run('haze.cloudScatter&&haze.density>0&&haze.sensorRange===Infinity&&!haze.labels.length'));
 assert.ok(run('drifting.length>0&&drifting.length<=10&&drifting.every(e=>e.colonyPlate)&&clear'));
 run(`p.mission={source:'story'};placeFrontierMining();flight.pos=V.add(alboradaSite,[900,0,0]);updateFrontierMining(0);
 const storyPieces=world.filter(e=>e.miningDrifter&&!e.dead);`);
 assert.ok(run("liveMining.length===1&&storyPieces.length>0&&storyPieces.length<=10&&storyPieces.every(e=>e.colonyPlate)"));
 assert.ok(run('!saved.some(e=>e.spireStone===piece.spireStone)&&neighbors.every((s,i)=>s===saved[i].spireStone+" "+saved[i].pos.join())'));
});

test('Hollow Dawn has five clear horizons, a working landing ring and four charted jump passages',()=>{
 const run=game();run(`p.system='Omicron Alpha';p.port=null;spawnLocal();enterFlight();
 const worlds=world.filter(e=>e.kind==='planet'),home=laneRoutePort('Malta'),ring=berthFrame(home);
 const clearances=[];
 for(let i=0;i<worlds.length;i++)for(const b of worlds.slice(i+1))clearances.push(dist(worlds[i].pos,b.pos)-worlds[i].r-b.r);
 const portals=world.filter(e=>e.kind==='hole'),wrecks=world.filter(e=>e.kind==='wreck');
 const approach=world.filter(e=>!e.dead&&e.kind!=='planet').every(e=>dist(e.pos,dawnSun.pos)>dawnSun.lethalRadius+e.r);
 const arrivalClear=dist(flight.pos,dawnSun.pos)>dawnSun.atmosphere;
 const coronal=environmentAt([5999,0,0]),outer=environmentAt([6100,0,0]);
 const openings=[ring.mouth,...portals.map(e=>e.pos),...wrecks.map(e=>e.pos)];
 const contact=worlds.filter(e=>e.uninhabited).map(e=>{
  flight.pos=V.add(e.pos,[0,0,-e.r-900]);flight.notebookCheck=0;updateEnvironment(0);updateNotebookSightings();
  const record=p.notebook[JSON.stringify(['planet',[p.system,e.name]])],surface=planetSurfacePath(e,p.system);
  return [e.name,!!record&&notebookModel(record,{sphere:sphereMesh()}).texture===surface,
   Math.round(dist(navigationPoint(e),e.pos)-e.r),!hasFixedBerth(e),notebookNote(record)];
 });`);
 assert.equal(run('worlds.length'),5);assert.ok(run('clearances.every(d=>d>2500)'),JSON.stringify(run('clearances')));
 assert.deepEqual(Array.from(run('ring.mouth')).map(Math.round),[-13794,0,10658]);
 assert.ok(run('arrivalClear&&approach&&coronal.stellarDamage===10000&&!outer.stellarDamage'));
 assert.ok(run('worlds.every(e=>dist(e.pos,dawnSun.pos)-e.r>dawnSun.atmosphere+2500)'));
 assert.equal(run('portals.length'),4);assert.ok(run('openings.every(pt=>worlds.every(w=>dist(w.pos,pt)-w.r>180))'));
 for(const [name,registered,clearance,remote,note] of run('contact')){
  assert.ok(registered,name);assert.equal(clearance,1100,name);assert.ok(remote,name);assert.ok(note.length>85,name);
 }
});

test('a pilot in the older Alborada chart finishes the saved flight before adopting the new world fixes',()=>{
 const run=game();run(`p.system='Omicron Alpha';p.port=null;p.dawnBurialChart=1;p.copperHorizon=1;
 p.loc={pos:[-7511,20,26090]};spawnLocal(true);
 const before=world.filter(e=>e.kind==='planet').length,oldRing=berthFrame(laneRoutePort('Malta')).mouth;
 const position=flight.pos.slice(),jump=laneRoutePort('hole:Omicron Theta');rememberLocation(jump);
 p.port='Alborada Anchorage';spawnLocal(true);
 const next=world.filter(e=>e.kind==='planet').length,after=laneRoutePort('hole:Omicron Theta');
 const saved=p.localDiscoveries[locationKey(after)];`);
 assert.equal(run('before'),1);assert.equal(run('next'),5);
 assert.deepEqual(Array.from(run('position')),[-7511,20,26090]);
 assert.deepEqual(Array.from(run('saved.position')),[29920,0,10442]);
});

test('pilot and merchant plot a tangent when the Hollow Dawn primary lies across their course',()=>{
 const run=game();run(`p.system='Omicron Alpha';spawnLocal();enterFlight();const goal=add('waypoint','Starward chart fix',[11000,0,0],{r:1});
 flight.pos=[-11000,0,0];flight.yaw=Math.PI/2;flight.direction=V.basis(flight.yaw);flight.throttle=0;
 spawnClock=1e8;maneuver('goto',goal);const bearing=V.unit(V.sub(goal.pos,flight.pos));
 const tangent=autopilotObstacle(goal,flight,goal.pos);
 const merchant={pos:flight.pos.slice(),r:8},course=npcSceneryDetour(merchant,goal,bearing,22000);
 const entry=raySphere(merchant.pos,course,dawnSun.pos,dawnSun.lethalRadius);
 let closest=V.len(flight.pos);for(let t=0;t<5500&&flight.auto&&mode==='flight';t++){
  updateFlight(.05);closest=Math.min(closest,V.len(flight.pos));
 }`);
 assert.ok(run('!!tangent&&merchant.orbitalDetour&&entry===null'));
 assert.ok(run('closest>=dawnSun.lethalRadius&&mode==="flight"&&!flight.auto&&dist(flight.pos,goal.pos)<125'),
  JSON.stringify(run('[closest,mode,flight.auto,dist(flight.pos,goal.pos)]')));
});

test('distant software hulls reuse the projected mesh and repaint changed poses, light and fog',()=>{
 const run=game();run(`const r=Object.create(SpaceRenderer.prototype),canvas=document.createElement('canvas');
 canvas.width=240;canvas.height=160;r.canvas=canvas;r.cam={eye:[0,0,0],basis:V.basis()};r.lens=[1,.66];
 let copies=0;r.ctx={drawImage(){copies++}};r.fog={density:0};
 const mesh=Landmarks.alborada(),owner={},geometry={m:mesh,radius:550};
 const o={obj:geometry,owner,pos:[0,0,3000],scale:[1,1,1],basis:V.basis(.89,.2,.09),mode:21,color:'#ffffff'};
 const captured=()=>{r.drawCanvasMesh(o);return r.canvasMeshViews.get(owner).get(geometry)};
 const a=captured();o.pos=[.2,0,3000];const b=captured();
 o.basis=V.basis(.1,.7,.9);const c=captured();r.stellar={pos:[400,0,3000]};const d=captured();
 r.fog={density:.0003,color:'#244366'};const e=captured();`);
 assert.ok(run('copies===5&&a===b&&a!==c&&c!==d&&d!==e'));
});

test('the board assigns all sixty-one retail freight seals to their respective contract types',()=>{
 const run=game();run(`p.rank=8;p.port=world.find(e=>e.kind==='station'&&hasFixedBerth(e)).name;
 const seals=new Set(),labels=new Set(criticalFreight.slice(1).map(([name])=>name));
 for(boardSeed=0;boardSeed<8000&&seals.size<61;boardSeed++){
  for(const offer of jobs()){
   const st=offer.steps[0];if(!st.criticalId)continue;
   if((st.criticalId>=32)!==(offer.kind==='Salvage'))throw Error('Misassigned seal '+st.criticalId);
   if(offer.title!==criticalFreight[st.criticalId][0]||!offer.brief.includes(criticalFreight[st.criticalId][1]))throw Error('Missing dispatch statement');
   seals.add(st.criticalId);
  }
 }`);
 assert.equal(run('labels.size'),61);assert.equal(run('seals.size'),61);
});

test('a bonded archive survives reload and the receiving desk pays once without displacing commercial freight',()=>{
 const run=game(true);run(`const disk=new Map();localStorage.setItem=(k,v)=>disk.set(k,v);localStorage.getItem=k=>disk.get(k)??null;`);takeRecovery(run,3);run(`const st=step(),id=st.criticalId,name=recoveryItem(st),initial=p.credits;
 p.cargo.Water=holdSize();approach();const carrier=actor('carrier');flight.pos=carrier.pos.slice();focusId=carrier.id;scanTarget();
 const scanned=carrier.scanReport.cargo[name];carrier.shield=0;hail();const box=cases()[0];const model=freightCaseMesh(box),hull=box.health;
 if(box.criticalId!==id||model!==Landmarks.criticalCase(id))throw Error('Wrong crate');
 flight.pos=V.add(box.pos,[0,0,-480]);focusId=box.id;scanTarget();pull(box);save();startPilot('free');const manifest=recoveryCargoBody(),entry=Object.values(p.notebook).find(e=>e.criticalId===id);
 const remembered=entry&&entry.source==='Seal inspection'&&validNotebookEntry(entry)&&notebookNote(entry).includes(criticalFreight[id][1]);
 if(!remembered||!step()||p.credits!==initial||state().phase!=='return')throw Error(JSON.stringify({remembered,entry,phase:state()?.phase,step:step()?.kind,credits:p.credits,initial,id,slot:p.slot}));
 mountViewer=()=>{};AudioDeck.unlock=()=>{};dockAt(world.find(e=>e.name===home.name));const desk=freightDeskBody();doAction('recoveryhandoff:deliver');doAction('recoveryhandoff:deliver');`);
 assert.equal(run('hull'),250);assert.equal(run('scanned'),1);
 assert.ok(run('model.p.length>5000&&manifest.includes(name)&&manifest.includes("Bonded locker")&&desk.includes(name)'));
 assert.ok(run('!p.mission&&p.contracts===1&&p.credits===initial+offer.reward&&load()===holdSize()&&p.cargo.Water===holdSize()'));
});

test('the disposal carrier and its ejected blue case retain the same physical seal and damage',()=>{
 const run=game();openDisposal(run,3);run(`const id=step().criticalId,name=disposalItem(step());inspect(carrier);
 const scanned=carrier.scanReport.cargo[name];shootHull(carrier);const funds=p.credits;
 let box=obj();inspect(box);shootCase(box);const left=box.health;rememberDisposal();p=Registry.pilot(JSON.parse(JSON.stringify(p)));buildStage(false);box=obj();
 const restored=box.name===name&&box.criticalId===id&&box.health===left&&freightCaseMesh(box)===Landmarks.criticalCase(id);
 flight.pos=box.pos.slice();focusId=box.id;collect(true);const blocked=!box.dead&&p.credits===funds;
 shootCase(box);shootCase(box);const entry=Object.values(p.notebook).find(e=>e.criticalId===id);`);
 assert.equal(run('scanned'),1);assert.equal(run('left'),150);
 for(const check of ['restored','blocked','!!entry','entry.name===name','!p.mission','p.credits===funds+offer.reward','p.contracts===contracts+1'])assert.ok(run(check),check);
});

test('Silt Sound is a thin navigable dust sheet with stable distant shapes and ten barren moving contacts',()=>{
 const run=game();run(`p.system='Omicron Alpha';spawnLocal();enterFlight();flight.pos=siltSound.pos.slice();
 const zone=hazardZones.find(z=>z.silt),clearance=Math.min(...world.filter(e=>e.kind==='planet').map(e=>dist(e.pos,flight.pos)-e.r));
 updateEnvironment(.1);const first=flight.siltSilhouettes,rocks=world.filter(e=>e.siltStone&&!e.dead),rock=rocks[0],before=rock.pos.slice();
 const near=environmentAt(flight.pos),outside=environmentAt(siltFix(0,1050,0)),vertical=dustColumn(near,[0,1,0]),
 across=dustColumn(near,V.unit(V.sub(siltFix(8000,0,0),siltSound.pos))),reach=Math.max(...rocks.map(e=>dist(e.pos,flight.pos)));
 const surfaces=new Set(rocks.map(e=>e.geologySeed));updateEnvironment(1);
 const moved=dist(before,rock.pos),same=first===flight.siltSilhouettes;
 const pilot=flight.pos.slice(),axis=[0,0,1],start=V.sub(rock.pos,[0,0,12]);
 const crates=world.filter(e=>e.kind==='salvage').length;
 fireBeam(start,axis,{range:24,damage:100,beamLife:.2,beamWidth:.2,color:'#fff'},0);
 const broken=rock.dead&&world.filter(e=>e.kind==='salvage').length===crates;
 flight.pos=V.add(pilot,[401,0,0]);updateEnvironment(.1);const overlap=first.some(e=>flight.siltSilhouettes.includes(e));
 flight.pos=siltFix(0,3700,0);updateEnvironment(.1);`);
 assert.ok(run('zone&&clearance>5500&&near.labels.includes("Silt Sound · dust field")&&!outside.labels.includes("Silt Sound · dust field")'));
 assert.ok(run('Math.abs(vertical-1000)<1e-6&&Math.abs(across-8000)<1e-6'));
 assert.ok(run('reach<=500&&rocks.length===10&&surfaces.size===10&&moved>0&&moved<=15&&same&&overlap&&broken'));
 assert.ok(run('!flight.siltDrift&&!world.some(e=>e.siltStone)&&zoneDepth(zone,siltFix(0,0,6001))===0&&zoneDepth(zone,siltFix(7990,0,0))>0'));
});

test('Castaway scouts and Guild hunters meet in Silt Sound with their own fittings and saved ammunition',()=>{
 const run=game();run(`p.system='Omicron Alpha';spawnLocal();enterFlight();flight.pos=siltSound.pos.slice();
 p.rep={'Outcasts':12,'Bounty Hunters Guild':5};Math.random=()=>.21;
 updateSiltPatrol(19);const quiet=!world.some(e=>e.siltRole);updateSiltPatrol(1);
 const scout=world.find(e=>e.siltRole==='scout');const hunterRoll=[.59,.38,.21];
 Math.random=()=>hunterRoll.shift()??.21;updateSiltPatrol(20);
 const hunters=world.filter(e=>e.siltRole==='hunter'),hunter=hunters[0],scoutMounts=npcWeaponMounts(scout),hunterMounts=npcWeaponMounts(hunter);
 if(hunters.length!==2||scoutMounts.some(m=>!U.guns[m.index])||hunterMounts.some(m=>!U.guns[m.index]))throw Error('Missing retail fittings');
 const friendly=!isHostile(scout)&&!isHostile(hunter),opposed=npcOpponent(scout)?.siltRole==='hunter';
 scout.pos=V.add(flight.pos,[100,0,0]);scout.yaw=0;scout.pitch=0;scout.roll=0;
 hunter.pos=V.add(scout.pos,[0,0,-95]);hunters[1].pos=V.add(scout.pos,[0,0,900]);scout.mineDelay=0;
 layPatrolMine(scout,1,siltFleets[scout.siltRole].mine);const mine=world.find(e=>e.siltMine),deployed=mine?.siltMine==='gavel'&&mine.ownerId===scout.id;
 scout.health-=37;scout.shield=58;hunter.dead=true;scout.missileStock=14;scout.cmStock=6;
 saveSiltPatrol();p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);
 const restored=world.find(e=>e.siltRole==='scout'),remaining=world.filter(e=>e.siltRole==='hunter');
 const savedMine=world.find(e=>e.siltMine);flight.pos=V.add(restored.pos,[0,0,-75]);scanShip(restored);const bins=restored.scanReport.magazines;
 flight.cruise=true;restored.fire=0;restored.yaw=0;restored.pitch=0;restored.roll=0;
 flight.pos=V.add(restored.pos,[0,0,-2400]);fireCombatSalvo(restored,flight.pos,null,.016);
 const afterAft=restored.disruptorStock;flight.pos=V.add(restored.pos,[0,0,2400]);fireCombatSalvo(restored,flight.pos,null,.016);
 const shot=bolts.find(b=>b.source===restored.id&&b.disrupt);`);
 assert.ok(run('quiet&&friendly&&opposed&&deployed'));
 assert.ok(run('U.ships[scout.hullIndex].registry==="Sabre"&&U.ships[hunter.hullIndex].registry==="Hammerhead"&&U.secondaries[scout.launcherIndex].registry==="Catapult"'));
 assert.ok(run('scoutMounts.length===6&&hunterMounts.length===7&&U.guns[scoutMounts[0].index].registry==="Wyrm Type 2"&&U.guns[hunterMounts[0].index].registry==="Reaver Mk II"'));
 assert.ok(run('remaining.length===1&&restored.mineStock===19&&restored.missileStock===14&&restored.cmStock===6&&restored.shield===58&&restored.health===scout.health&&savedMine.ownerId===restored.id'));
 assert.ok(run('afterAft===5&&restored.disruptorStock===4&&shot.missileModel&&shot.missileIndex===restored.disruptorIndex&&shot.motor===568.888916&&shot.burn===.9375&&shot.ttl===4.6875&&Math.abs(shot.speed-V.len(V.add(restored.vel||[0,0,0],V.mul(V.unit(V.sub(shot.vel,restored.vel||[0,0,0])),266.700012))))<1e-6&&secondarySpeed(U.secondaries[restored.disruptorIndex])===800'));
 assert.ok(run('bins.includes("6 × Spangle")&&bins.includes("14 ×")&&bins.includes("19 × Gavel")&&bins.includes("5 × Red Needle")'));
});

test('the ten Rift-11 wrecks retain their own stores, empty hulls and the legacy prototype credit',()=>{
 const run=game(true);run(`p=newPilot('free');p.system='Omega-11';p.port='Solarius Station';
 p.discovered={'Omega-11/Derelict prospecting vessel':true};spawnLocal();enterFlight();
 const hulls=world.filter(e=>e.outerWreck&&e.kind==='wreck');
 const layouts=hulls.map(w=>dawnManifest(w).map(l=>[l.index===undefined?l.name:U.guns[l.index].registry,l.count]));
 const empty=hulls.filter(w=>!w.burialWeapon);
 const hunter=hulls[0],company=hulls[4];openDawnStores(company,company.pos);
 const boxes=world.filter(e=>e.outerWreck&&e.kind==='salvage');
 collectDawnStore(boxes.find(e=>e.lotKind==='freight'));save();
 const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('free');
 const restored=world.filter(e=>e.kind==='salvage'&&e.outerWreck);
 const positions=hulls.every((e,i)=>dist(e.pos,furnacePoint(furnaceWrecks[i].pos))===0);
 const hunterRack=world.find(e=>e.name==='Glass Dividend');openDawnStores(hunterRack,hunterRack.pos);
 const partial=world.find(e=>e.kind==='salvage'&&e.burialSerial===1&&e.lotKind==='freight');
 p.cargo.Water=holdSize()-load()-3;collectDawnStore(partial);save();
 let again=JSON.stringify(p);readStore=()=>JSON.parse(again);startPilot('free');`);
 assert.equal(run('hulls.length'),10);assert.equal(run('empty.length'),6);assert.ok(run('positions'));
 assert.equal(run('JSON.stringify(layouts.filter(row=>row.length))'),JSON.stringify([
  [['GOLDEN BLADE',1],['Gunslinger Mk I Turret',1],['Diamonds',20],['Null Letter warheads',10]],
  [['Flashpoint',2],['Diamonds',1]],[['Salamanca 1',2],['Angelito Mk I Turret',1],['Diamonds',20]],
  [['Natterturn',2],['Natter Turret',1],['Diamonds',20]]
 ]));
 assert.ok(run("p.cargo.Diamonds===4&&restored.length===1&&restored[0].burialGun!==undefined&&world.some(e=>e.kind==='salvage'&&e.name==='Diamonds × 17')"));
 const old=game();old(`p=newPilot('free');p.system='Omega-11';p.port=null;p.loc={pos:[850,120,-900]};spawnLocal(true)`);
 assert.ok(old("!chartedFurnace()&&world.some(e=>e.name==='Derelict prospecting vessel')"));
});

// Retail chart fixes and loadouts for the native wreck tables. Each wreck row is the pinned
// chart's pos and rotate. Guns list the retail hardpoint class and refire delay of the model
// the registry item stands for, and whether it is a turret (retail turret muzzle speed 700, or
// the fourth entry where the retail turret is faster). ship is the hull the auditing pilot flies,
// fields lists the hazard labels a retail fix lies in, and needs is the survey flag of the chart.
const nativeWreckSpecs={
 'Omega-5':{offset:[7687,50,-9965],base:'Cadiz Base',
  fields:Array.from({length:27},(_,i)=>[0,3,7,8,9,13,14,23].includes(i)?['Silent Front · minefield']:[]),
  ports:[['Cadiz Base',-7861,0,10585],['Ronneburg Base',11560,0,-4979],['hole:Omega-3',-9094,0,-15706],['hole:Cambridge',-15991,0,8815],
   ['hole:Omega-41',-1324,0,17110],['hole:Omega-11',17622,0,-4038],['hole:Omega-7',-6082,0,-16123]],
  wrecks:[[1335,0,-4994,0,0,0],[3959,0,564,0,0,0],[6605,0,1941,0,0,0],[7340,0,-924,0,0,0],[9565,0,3222,0,0,0],[7688,300,3298,70,0,0],
   [3959,0,3428,0,0,0],[10864,0,5936,0,0,0],[-2853,0,4881,0,0,0],[-4224,0,-2205,0,0,0],[2732,0,2222,0,0,0],[3356,-200,7067,30,0,50],
   [468,0,5408,0,0,0],[8049,0,10459,0,0,0],[6099,600,14077,30,0,10],[4511,0,7368,50,30,0],[7089,0,7015,0,0,0],[6075,200,4564,40,0,20],
   [4557,0,1425,0,0,0],[1857,300,4070,80,0,0],[3388,0,9616,0,0,0],[1492,0,4528,60,-10,10],[630,-400,525,25,9,4],[2989,0,-2113,0,0,0],
   [5044,-200,236,20,0,30],[7149,0,4779,0,0,90],[8936,0,5543,0,0,0]],
  hulls:'CCCCCCCCSSSSSSSSCCCCSSSSSSS'.replace(/C/g,'Centurion,').replace(/S/g,'Stiletto,').split(',').slice(0,27),
  loot:{1:[['Salamanca 1',2],['Angelito Mk I Turret',1]],6:[['Angelito Mk I',2],['Angelito Mk II Turret',1]],
   10:[['Natter',2],['Roter Blitz Turret',1]],13:[['Natterturn',2],['Natter Turret',1]]},
  guns:{'Salamanca 1':[8,.25,false],'Angelito Mk I Turret':[5,.25,true],'Angelito Mk I':[5,.25,false],'Angelito Mk II Turret':[7,.25,true],
   'Natter':[5,.17,false],'Roter Blitz Turret':[7,.17,true],'Natterturn':[8,.17,false],'Natter Turret':[5,.17,true]}},
 'Omega-41':{offset:[-10913,50,-5422],base:'Freeport 5',
  ports:[['Freeport 5',10739,0,6042],['Leon Base',-7599,0,14227],['hole:Omicron Theta',17057,0,-4618],['hole:Omega-11',-3712,0,-16723],
   ['hole:Omicron Gamma',10814,0,13879],['hole:Omega-5',-17089,0,1242]],
  wrecks:[[-13446,100,-7547,-20,30,20],[-115,-100,-6826,40,-60,30]],hulls:['Sabre','Clydesdale'],
  fields:[['Stellar Grave fragments · radiation','Western minefield · minefield'],['Stellar Grave fragments · radiation','Stellar Grave fragments · asteroid field']],
  loot:{0:[['ARCHANGEL',2],['Null Letter warheads',10]],1:[['Heavy Starbeam',2],['Flashpoint Turret',4],['Diamonds',20]]},
  guns:{'ARCHANGEL':[10,.5,false],'Heavy Starbeam':[3,.12,false],'Flashpoint Turret':[7,.12,true]}},
 'Sigma-17':{offset:[12200,50,13028],base:'Atka Research Station',ship:'Humpback',
  ports:[['Atka Research Station',-12374,0,-12408],['hole:Omicron Theta',15733,0,14439],['hole:Sigma-19',-9401,0,-21261],['hole:Sigma-13',-22441,0,-10245],['gate:Sigma-19',7528,0,-31099]],
  wrecks:[[20785,0,-2621,40,0,20],[13065,0,16750,143,10,57]],hulls:['Rhino','Hammerhead'],
  loot:{0:[['Heavy Starbeam',2],['Adv. Starbeam Turret',5],['Alien Organisms',20]],1:[['BLUE BLAZE',2],['Gunslinger Mk I Turret',1],['Null Letter warheads',10]]},
  guns:{'Heavy Starbeam':[3,.12,false],'Adv. Starbeam Turret':[3,.12,true],'BLUE BLAZE':[10,.5,false],'Gunslinger Mk I Turret':[2,.12,true,750]}},
 'Sigma-19':{offset:[-460,50,-16392],base:'Luxury Liner Laniakea',ship:'Humpback',anchor:['Luxury Liner Laniakea',286,0,17012],
  ports:[['hole:Sigma-17',22587,0,26793],['hole:Omicron Beta',5653,0,-19754],['hole:Sigma-13',-22453,0,10793],['hole:Honshu',-25702,0,-1184],
   ['gate:Honshu',-30940,0,-18182],['gate:Sigma-17',11790,0,31322]],
  fields:[['Hiryu Cloud · nebula','Hiryu Cloud · sensor interference'],['Donryu Cloud · nebula','Donryu Cloud · sensor interference','Donryu Cloud · radiation'],['Gikka dust field · asteroid field']],
  wrecks:[[-15952,200,-21049,45,0,30],[8672,0,-24758,40,35,-30],[20803,0,20244,30,0,30]],hulls:['Stiletto','Falcon','Centurion'],
  loot:{0:[['Wyrm Type 1',2],['Dragoon Type 1 Turret',1],['Cardamine',20]],1:[['Sunblast B',2],['Skyblast A Turret',1]],2:[['Angelito Mk II',2],['Angelito Mk I Turret',1],['Artifacts',20]]},
  guns:{'Wyrm Type 1':[8,.33,false],'Dragoon Type 1 Turret':[4,.25,true,701.799988],'Sunblast B':[7,.12,false],'Skyblast A Turret':[8,.12,true],
   'Angelito Mk II':[6,.25,false],'Angelito Mk I Turret':[5,.25,true]}},
 'Tau-23':{offset:[0,0,0],base:'Java Station',ship:'Humpback',ports:[],needs:'verdantSurvey',anchor:['Java Station',320,0,-15700],
  fields:[['Verdant basalt barrier · radiation','Verdant mine bank 1 · minefield'],['Verdant basalt barrier · radiation']],
  wrecks:[[7302,-1000,10479,45,0,50],[21340,0,22673,30,0,20]],hulls:['Barracuda','Train'],
  loot:{0:[['Winchester Mk II',2],['Gunslinger Mk I Turret',1],['Yellowjacket',1],['Yellowjacket disruptor round',5],['Mooring mine dropper',1],['Mooring mine',5],['Spangle dispenser',1],['Spangle decoy',20]],1:[['Beryllium',4],['Beryllium',6],['Beryllium',3],['Beryllium',2]]},
  guns:{'Winchester Mk II':[7,.12,false],'Gunslinger Mk I Turret':[2,.12,true,750]}},
 'Tau-31':{offset:[0,0,0],base:'Holman Outpost',ship:'Humpback',ports:[],needs:'cedarSurvey',anchor:['Holman Outpost',16112,0,24540],
  fields:[['Cedar ice shelf · ice'],['Cedar ice shelf · ice']],
  wrecks:[[-2591,0,-15716,30,0,20],[-10213,0,-28016,30,30,20]],hulls:['Rhino','Hawk'],
  loot:{0:[['Heavy Starbeam',2],['Adv. Starbeam Turret',5],['Construction Machinery',20]],1:[['Suncannon B',2],['Spangle dispenser',1],['Spangle decoy',20]]},
  guns:{'Heavy Starbeam':[3,.12,false],'Adv. Starbeam Turret':[3,.12,true],'Suncannon B':[6,.17,false]}},
 'Stuttgart':{offset:[41203,50,37199],base:'Freiburg Station',ship:'Humpback',anchor:['Freiburg Station',-41377,0,-36579],
  ports:[['hole:Omega-11',-34280,0,59175],['hole:Dresden',75983,0,-8068],
   ['gate:Omega-7',-91864,0,-12508],['gate:Omega-11',-33739,0,89085],['gate:New Berlin',74606,0,-57610]],
  wrecks:[[-28557,500,42245,30,45,50],[-27468,2000,40234,20,60,40],[62235,-1000,11231,30,45,70],[-51484,0,52389,-56,61,118],[77324,0,-19531,20,0,30]],
  hulls:['Banshee','Banshee','Armored Transport','Stiletto','Transport'],
  loot:{0:[['StealthBlade Mk II',2]],1:[['Stealthblade Mk I',2]],2:[['Starbeam Turret',6],['Luxury Consumer Goods',10]],
   3:[['Natter',2],['Natter Turret',1],['Light Arms',20]],4:[['Luxury Food',20]]},
  guns:{'StealthBlade Mk II':[7,.17,false],'Stealthblade Mk I':[6,.17,false],'Starbeam Turret':[1,.12,true],'Natter':[5,.17,false],'Natter Turret':[5,.17,true]}},
 'Dresden':{offset:[19458,50,-18863],base:'Leipzig Station',ship:'Humpback',anchor:['Leipzig Station',-19632,0,19483],
  ports:[['hole:New Berlin',-13996,0,-29868],['hole:Omega-11',-32019,0,-5900],['hole:Stuttgart',-19726,0,-27448],['hole:Frankfurt',36455,0,-1101],
   ['gate:New Berlin',8017,0,-37622],['Bautzen Station',20474,0,-6301]],
  wrecks:[[-6314,0,-31379,20,0,10]],hulls:['Humpback'],
  loot:{0:[['Adv. Starbeam',2],['Adv. Starbeam Turret',4],['Diamonds',20]]},
  guns:{'Adv. Starbeam':[2,.12,false],'Adv. Starbeam Turret':[3,.12,true]}},
 'Magellan':{offset:[0,0,0],base:'Freeport 4',ship:'Humpback',ports:[],needs:'wayfarerSurvey',anchor:['Freeport 4',6366,0,3462],
  fields:[['Lantern ice field · ice','Local signal loss · sensor interference']],
  wrecks:[[-25659,3000,38036,0,0,0]],hulls:['Transport'],loot:{0:[['Gate/Lane Parts',13]]},guns:{}},
 'Cortez':{fields:[['Local signal loss · sensor interference','Longnight Bank · ice field']],offset:[-3092,50,-23138],base:'Montezuma Base',ship:'Humpback',anchor:['Montezuma Base',2918,0,23758],
  ports:[['hole:Magellan',8809,0,29755],['hole:California',33437,0,13384],
   ['gate:Manchester',-38047,0,73],['gate:California',35272,0,-1056]],
  wrecks:[[-27337,-2000,9704,10,0,20]],hulls:['Armored Transport'],
  loot:{0:[['Starbeam Turret',6],['Gold',10]]},guns:{'Starbeam Turret':[1,.12,true]}}
};
function nativeWreckAudit(system){
 const spec=nativeWreckSpecs[system],run=game(true);
 run(`const spec=${JSON.stringify(spec)},system=${JSON.stringify(system)},rad=Math.PI/180,at=q=>V.add(q,spec.offset);
 p=newPilot('free');if(spec.ship)p.ship=U.ships.findIndex(h=>h.registry===spec.ship);p.system=system;p.port=spec.base;spawnLocal();enterFlight();
 const hulls=world.filter(e=>e.outerWreck&&e.kind==='wreck'),table=frontierSurveys[system];
 const fixes=hulls.map((w,i)=>{
  const row=spec.wrecks[i],angles=row.slice(3),solar=system==='Omega-5'||system==='Omega-41';
  // The independent axis audit checks the original solar rotation for both Rift systems.
  const expected=solar?solarWreckAttitude(angles):angles.map(a=>a*rad);
  return dist(w.pos,at(row.slice(0,3)))<1e-9&&[w.pitch,w.yaw,w.roll].every((a,j)=>Math.abs(a-expected[j])<1e-12);
 });
 const ports=spec.ports.map(([name,x,y,z])=>{const e=laneRoutePort(name);return !!e&&dist(e.pos,at([x,y,z]))<1e-9});
 // Every wreck keeps its retail offset from every listed base and fold, so also from the nearest.
 const bearings=hulls.every((w,i)=>spec.ports.every(([name,x,y,z])=>dist(V.sub(w.pos,laneRoutePort(name).pos),V.sub(spec.wrecks[i].slice(0,3),[x,y,z]))<1e-9));
 const models=hulls.map(w=>Models.names[w.model]);
 // The established berth anchors the retail coordinates of these wrecks.
 const anchored=!!spec.anchor&&dist(laneRoutePort(spec.anchor[0]).pos,at(spec.anchor.slice(1)))<1e-9&&
  hulls.every((w,i)=>dist(V.sub(w.pos,laneRoutePort(spec.anchor[0]).pos),V.sub(spec.wrecks[i].slice(0,3),spec.anchor.slice(1)))<1e-9);
 const bodies=world.filter(e=>['station','planet','hole','gate','rock','hazard','lane'].includes(e.kind));
 const clear=hulls.map(w=>{const air=environmentAt(w.pos);
  return bodies.every(e=>dist(e.pos,w.pos)>e.r+w.r+(e.kind==='hole'||e.kind==='gate'?2000:100))&&hulls.every(o=>o===w||dist(o.pos,w.pos)>o.r+w.r+100)&&
   !air.stellarDamage&&(spec.fields?air.labels.join('|')===spec.fields[w.burialSerial-1].join('|'):air.radiation===0&&air.labels.length===0)});
 const layouts=hulls.map(w=>dawnManifest(w).map(l=>[l.index===undefined?l.name:U.guns[l.index].registry,l.count]));
 const shown=hulls.flatMap(w=>dawnManifest(w).filter(l=>l.index!==undefined).map(l=>U.guns[l.index]));
 const stats=Object.entries(spec.guns).map(([registry,[tier,refire,turret]])=>{const g=U.guns.find(g=>g.registry===registry);
  return !!g&&g.tier===tier&&Math.abs(g.rate-1/refire)<.01&&!!g.turret===turret&&(!turret||g.projectileSpeed===(spec.guns[registry][3]||700))&&g.name!==registry&&g.price>0});
 const tabled=shown.every(g=>spec.guns[g.registry])&&shown.length>0;
 const names=table.map(s=>s.name),elsewhere=Object.entries(frontierSurveys).filter(([key])=>key!==system).flatMap(([,rows])=>rows.map(s=>s.name));
 const written=table.every(s=>s.rumor&&s.note&&!elsewhere.includes(s.name))&&new Set(names).size===names.length&&new Set(table.map(s=>s.note)).size===names.length&&new Set(table.map(s=>s.rumor)).size===names.length;
 barIndex=0;const lead=discoveryRumor()===table[0].rumor;
 const loaded=hulls.filter(w=>w.burialWeapon),empty=hulls.filter(w=>!w.burialWeapon);
 const sealed=loaded.every(w=>!w.salvaged)&&!world.some(e=>e.kind==='salvage'&&e.outerWreck);
 for(const w of loaded){openDawnStores(w,w.pos);for(const pod of world.filter(e=>e.kind==='salvage'&&e.outerWreck&&e.burialSerial===w.burialSerial))collectDawnStore(pod)}
 const want={};for(const row of Object.values(spec.loot))for(const [name,count] of row)want[name]=(want[name]||0)+count;
 const aboard=name=>{
  const gun=U.guns.findIndex(g=>g.registry===name);
  if(gun>=0)return inventoryCounts()[gun]||0;
  if(U.goods.some(g=>g.name===name))return p.cargo[name]||0;
  if(name==='Null Letter warheads')return p.nullRounds||0;
  const item=[...cartridges.values()].find(i=>i.name===name||i.spec.name===name);
  if(item.name===name)return roundsAboard(item);
  if(item.type==='launcher')return p.launcherOwned.filter(id=>id===item.index).length;
  return Number(!!p.hardwareOwned?.[item.type]?.includes(item.spec.id))+(p.hardwareSpares?.[item.spec.id]||0);
 };
 const recovered=Object.entries(want).every(([name,count])=>aboard(name)===count)&&loaded.every(w=>w.salvaged&&p.discovered[w.entry]);
 const logged=empty.map(w=>{flight.pos=V.add(w.pos,[0,0,-60]);updateEnvironment(0);flight.notebookCheck=0;updateDiscoveries();openDawnStores(w,w.pos);
  const entry=p.notebook[JSON.stringify(['wreck',[system,w.name]])];
  return !!entry&&notebookNote(entry)===table[w.burialSerial-1].note&&!!p.localDiscoveries[locationKey(w)]&&!graveState(w)&&!w.burialWeapon});
 for(const w of loaded){flight.pos=V.add(w.pos,[0,0,-60]);updateEnvironment(0);flight.notebookCheck=0;updateDiscoveries()}
 const noted=loaded.every(w=>notebookNote(p.notebook[JSON.stringify(['wreck',[system,w.name]])])===table[w.burialSerial-1].note);
 const charted=hulls.every(w=>dist(p.localDiscoveries[locationKey(w)].position,w.pos)===0);
 // Field stones seeded around the pilot leave every hull standing clear.
 const uncrowded=hulls.every(w=>!world.some(e=>(e.kind==='rock'||e.kind==='hazard')&&!e.dead&&dist(e.pos,w.pos)<e.r+w.r));
 const quiet=!table.some(s=>s.rumor===discoveryRumor());
 save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('free');
 const again=world.filter(e=>e.outerWreck&&e.kind==='wreck');
 for(const w of again)openDawnStores(w,w.pos);
 const once=again.length===hulls.length&&again.every((w,i)=>dist(w.pos,hulls[i].pos)===0&&w.salvaged)&&!world.some(e=>e.kind==='salvage'&&e.outerWreck)&&
  Object.entries(want).every(([name,count])=>aboard(name)===count);`);
 return {spec,run};
}
function nativeWreckGates(system,base,count){
 const story=game();story(`p=newPilot('free');p.slot='classic';p.chapter=12;p.system=${JSON.stringify(system)};p.port=${JSON.stringify(base)};spawnLocal();
 const early=world.filter(e=>e.outerWreck).length;p.chapter=13;spawnLocal();const late=world.filter(e=>e.outerWreck&&e.kind==='wreck').length;`);
 assert.equal(story('early'),0);assert.equal(story('late'),count);
 const old=game();old(`p=newPilot('free');p.system=${JSON.stringify(system)};p.port=null;p.loc={pos:[850,120,-900]};spawnLocal(true);
 const adrift=world.filter(e=>e.outerWreck).length,oldChart=!chartedOuterWrecks()&&world.filter(e=>e.kind==='hole').every(e=>V.len(e.pos)<3000);
 spawnLocal(false,{e:{kind:'hole',portalIndex:0},previous:sys().links[0],axis:[0,0,1]});enterFlight();
 const arrived=world.filter(e=>e.outerWreck&&e.kind==='wreck').length,fold=laneRoutePort('hole:'+sys().links[0]);
 const offset=V.sub(flight.pos,fold.pos),axes=V.basis(fold.yaw,fold.pitch,fold.roll);
 const atFold=fold.holeChart&&p.jumpHoleSurveys?.[p.system]
  ?Math.abs(Math.hypot(V.dot(offset,axes[0]),V.dot(offset,axes[1]))-500)<1e-6&&Math.abs(V.dot(offset,axes[2])+350)<1e-6
  :V.len(offset)<600;`);
 assert.equal(old('adrift'),0);assert.ok(old('oldChart&&atFold'));assert.equal(old('arrived'),count);
 const job=game();job(`p=newPilot('free');p.system=${JSON.stringify(system)};p.port=${JSON.stringify(base)};
 p.mission={source:'job',index:0,step:0,n:0,system:p.system,def:{title:'Test sweep',reward:1000,steps:[{kind:'scan',count:3,text:'Scan three'}]}};spawnLocal();
 const held=world.filter(e=>e.outerWreck).length;p.mission=null;spawnLocal();const released=world.filter(e=>e.outerWreck&&e.kind==='wreck').length;`);
 assert.equal(job('held'),0);assert.equal(job('released'),count);
}

test('the twenty-seven Rift-5 wrecks keep their chart fixes, four sealed racks and twenty-three logged hulls',()=>{
 const {spec,run}=nativeWreckAudit('Omega-5');
 assert.equal(run('hulls.length'),27);assert.equal(run('empty.length'),23);
 assert.deepEqual(Array.from(run('fixes')),Array(27).fill(true));assert.deepEqual(Array.from(run('ports')),Array(7).fill(true));assert.ok(run('bearings'));
 assert.deepEqual(Array.from(run('models')),spec.hulls);
 assert.deepEqual(Array.from(run('clear')),Array(27).fill(true));
 assert.equal(run('JSON.stringify(Object.fromEntries(layouts.map((row,i)=>[i,row]).filter(([,row])=>row.length)))'),JSON.stringify(spec.loot));
 assert.deepEqual(Array.from(run('stats')),Array(8).fill(true));assert.ok(run('tabled&&written&&lead&&sealed'));
 assert.ok(run('recovered'));assert.deepEqual(Array.from(run('logged')),Array(23).fill(true));assert.ok(run('noted&&charted&&quiet'));
 assert.ok(run('once'));
 nativeWreckGates('Omega-5','Cadiz Base',27);
});

test('the two Rift-41 wrecks keep their chart fixes, the unmarked guns, ten warheads and twenty diamonds',()=>{
 const {spec,run}=nativeWreckAudit('Omega-41');
 assert.equal(run('hulls.length'),2);assert.equal(run('empty.length'),0);
 assert.deepEqual(Array.from(run('fixes')),[true,true]);assert.deepEqual(Array.from(run('ports')),Array(6).fill(true));assert.ok(run('bearings'));
 assert.deepEqual(Array.from(run('models')),spec.hulls);
 assert.deepEqual(Array.from(run('clear')),[true,true]);
 assert.equal(run('JSON.stringify(Object.fromEntries(layouts.map((row,i)=>[i,row])))'),JSON.stringify(spec.loot));
 assert.deepEqual(Array.from(run('stats')),Array(3).fill(true));assert.ok(run('tabled&&written&&lead&&sealed'));
 assert.ok(run('recovered&&noted&&charted&&quiet'));assert.ok(run('once'));
 nativeWreckGates('Omega-41','Freeport 5',2);
});

// A wreck survey keeps the established ports. The separate post-campaign hole
// survey places its listed mouths in the same retail frame as the wrecks.
function fixedWreckGates(system,count){
 const spec=nativeWreckSpecs[system],start=`p.system=${JSON.stringify(system)};p.port=${JSON.stringify(spec.base)};`;
 const fixes=`JSON.stringify(world.filter(e=>['station','hole','gate','planet'].includes(e.kind)).map(e=>[e.kind==='hole'||e.kind==='gate'?e.kind+':'+e.destination:e.name,e.pos]))`;
 const story=game();story(`p=newPilot('free');p.slot='classic';p.chapter=12;${start}spawnLocal();
 const early=world.filter(e=>e.outerWreck).length,before=${fixes};p.chapter=13;spawnLocal();
 const late=world.filter(e=>e.outerWreck&&e.kind==='wreck').length,after=${fixes};`);
 assert.equal(story('early'),0);assert.equal(story('late'),count);
 const surveyed=new Map(spec.ports.map(([key,...raw])=>[key,raw.map((v,i)=>v+spec.offset[i])]));
 const before=JSON.parse(story('before')),after=JSON.parse(story('after'));
 if(system==='Sigma-19'||system==='Stuttgart'){
  // The expanded ports, moons and solar bodies are checked against their own
  // charts. The original passages and the established wreck datum stay fixed.
  const shared=rows=>rows.filter(([key])=>surveyed.has(key)||key===spec.base);
  assert.deepEqual(shared(after),shared(before).map(([key,pos])=>[key,surveyed.get(key)??pos]));
  assert.equal(after.length-before.length,system==='Stuttgart'?2:20);
 }else assert.deepEqual(after,before.map(([key,old])=>[key,surveyed.get(key)??old]));
 const old=game();old(`p=newPilot('free');p.system=${JSON.stringify(system)};p.port=null;p.loc={pos:[850,120,-900]};spawnLocal(true);
 const adrift=world.filter(e=>e.outerWreck).length;p.port=${JSON.stringify(spec.base)};p.loc=null;spawnLocal();
 const docked=world.filter(e=>e.outerWreck&&e.kind==='wreck').length;`);
 assert.equal(old('adrift'),0);assert.equal(old('docked'),count);
 const job=game();job(`p=newPilot('free');${start}
 p.mission={source:'job',index:0,step:0,n:0,system:p.system,def:{title:'Test sweep',reward:1000,steps:[{kind:'scan',count:3,text:'Scan three'}]}};spawnLocal();
 const held=world.filter(e=>e.outerWreck&&e.kind==='wreck').length;`);
 assert.equal(job('held'),count);
 if(!spec.needs)return;
 const shut=game();shut(`p=newPilot('free');delete p[${JSON.stringify(spec.needs)}];${start}spawnLocal();
 const closed=world.filter(e=>e.outerWreck).length,uncharted=!chartedOuterWrecks();p[${JSON.stringify(spec.needs)}]=1;spawnLocal();
 const opened=world.filter(e=>e.outerWreck&&e.kind==='wreck').length;`);
 assert.equal(shut('closed'),0);assert.ok(shut('uncharted'));assert.equal(shut('opened'),count);
}
function nativeWreckChecks(system,count,gunModels){
 const {spec,run}=nativeWreckAudit(system);
 assert.equal(run('hulls.length'),count);assert.equal(run('empty.length'),0);
 assert.deepEqual(Array.from(run('fixes')),Array(count).fill(true));
 assert.deepEqual(Array.from(run('ports')),Array(spec.ports.length).fill(true));assert.ok(run('bearings'));
 assert.deepEqual(Array.from(run('models')),spec.hulls);
 assert.deepEqual(Array.from(run('clear')),Array(count).fill(true));
 assert.equal(run('JSON.stringify(Object.fromEntries(layouts.map((row,i)=>[i,row])))'),JSON.stringify(spec.loot));
 assert.equal(Object.keys(spec.guns).length,gunModels);assert.deepEqual(Array.from(run('stats')),Array(gunModels).fill(true));
 assert.ok(run('shown.every(g=>spec.guns[g.registry])'));assert.ok(run('written&&lead&&sealed'));
 assert.ok(run('recovered&&noted&&charted&&quiet&&uncrowded'));assert.ok(run('once'));
 return run;
}

test('forward guns and turrets use the hull and field yields of their individual munitions',()=>{
 const run=game();
 for(const [name,hull,field] of [
  ['Justice Mk I',16.299999,0],['Lavablade Mk I',97.800003,0],['Stunpulse',4.6,153],
  ['Wyrm Type 2',652,0],['Justice Mk I Turret',16.299999,0],['Borroco Turret',13.2,395.299988],
  ['Magma Hammer Turret',242.399994,0],['Rell’s Rebuttal',37.400002,0]
 ]){
  const gun=run('U.guns.find(g=>g.registry==='+JSON.stringify(name)+')');
  assert.ok(Math.abs(gun.damage-hull*.15)<1e-6,name);
  assert.ok(Math.abs(gun.shieldDamage-(field+hull/2)*.15)<1e-6,name);
 }
});

test('a regional heavy fighter carries the armour and shield technology of its own ship package',()=>{
 const run=game();
 const target=run(`(()=>{
  p.system='Omicron Alpha';spawnLocal();
  const hull=U.ships.find(h=>h.registry==='Titan'),kit=ShieldMarkets.kit(hull);
  const raider=makeEnemy([0,0,420],false,0,{model:hull.model});
  return [raider.health,raider.maxHealth,raider.shield,raider.shieldType,Math.round(kit.shieldPoints),kit.technology];
 })()`);
 assert.deepEqual(Array.from(target.slice(0,4)),[1890,1890,target[4],target[5]]);
});

test('incoming original gun rounds remove the matching physical armour from the player hull',()=>{
 const run=game();const result=run(`(()=>{
  const index=U.guns.findIndex(g=>g.registry==='Justice Mk I'),gun=U.guns[index];
  const hit=()=>applyProjectileImpact({who:'enemy',ttl:1,weaponIndex:index,weaponKind:gun.kind,damage:gun.damage,shieldDamage:gun.shieldDamage},{player:true,point:flight.pos});
  const results=[];
  for(const name of ['Starflier','Titan']){
   p.ship=U.ships.findIndex(s=>s.registry===name);p.shield=0;p.hull=maxHull();const initial=p.hull;
   hit();const damaged=p.hull,lost=(initial-damaged)/initial;
   p.shield=70;hit();results.push([lost,70-p.shield,p.hull===damaged]);
  }
  return results;
 })()`);
 const [light,heavy]=result;
 assert.ok(Math.abs(light[0]/heavy[0]-12600/1100)<1e-8);
 assert.ok(light[1]>0&&heavy[1]>0&&light[2]&&heavy[2]);
});

test('Pilot regulates high-demand fits while light loads, NPCs and Ace pay the rated cost',()=>{
 const run=game();
 run(`const hull=n=>U.ships.find(s=>s.registry===n),weapon=n=>U.guns.find(g=>g.registry===n);
 const starter=hull('Starflier'),heavy=hull('Eagle'),refit=hull('Waylark Surveyor'),justice=weapon('Justice Mk I');
 const proto=weapon('PROMETHEUS'),turret=weapon('Justice Mk I Turret');
 const takeShot=(shipName,gunName)=>{
  p.ship=U.ships.indexOf(hull(shipName));const id=U.guns.indexOf(weapon(gunName));
  p.mounts=[id];p.turretMounts=[];p.weaponStandby={};p.gun=id;flight.energy=100;flight.gunTimers=[];
  firePrimary();return 100-flight.energy;
 };
 prefs.difficulty='Ace';
 const ratedEarly=takeShot('Starflier','Justice Mk I');
 prefs.difficulty='Pilot';
 const early=takeShot('Starflier','Justice Mk I'),later=takeShot('Eagle','Justice Mk I'),wreck=takeShot('Eagle','PROMETHEUS');
 const npc=makeEnemy([0,0,0]);Object.assign(npc,{model:heavy.model,gunIndex:U.guns.indexOf(proto),gunSlots:1,turretSlots:0,yaw:0,pitch:0});
 fireNpcGuns(npc,[0,0,1],null);const npcCost=100-npc.weaponBank.energy;
 npc.weaponBank.energy=15;npc.weaponBank.recharge=99;advanceNpcWeapons(npc,1);
 const restored=npc.weaponBank.energy;
 const metrics=Codex.metrics('gun',justice,heavy),rated=U.guns.filter(g=>!g.npcOnly&&g.powerUsage!=null);`);
 assert.equal(run('rated.length'),144+15+2+78+1);
 assert.ok(run('weapon("Nomad Laser D10").npcOnly&&weapon("Nomad Laser D10").powerUsage===0'));
 assert.ok(run('Math.abs(ratedEarly-.509)<1e-9&&early>.386&&early<.388&&Math.abs(later-5.09*100/10400)<1e-9'));
 assert.ok(run('Math.abs(wreck-pilotGunPowerPercent(proto,heavy))<1e-9&&wreck>0&&wreck<npcCost'));
 assert.ok(run('Math.abs(npcCost-146.699997*100/10400)<1e-9&&restored===25'));
 assert.ok(run('reactorRechargePercent(starter)===9.5&&reactorRechargePercent(heavy)===10&&reactorRechargePercent(refit)===9.5'));
 assert.ok(run('turret.powerUsage>0&&gunPowerPercent(turret,heavy)<gunPowerPercent(turret,starter)&&weapon("Nomad Energy Cannon").powerUsage===0'));
 assert.ok(run('metrics.some(m=>m.label==="Reactor draw"&&m.value==="0.05% / shot")'));
});

test('forward guns use their ammunition flight time and wreck prototypes keep their individual yields and saved slots',()=>{
 const run=game();
 for(const [registry,interval,speed,life] of [
  ['Justice Mk I',.12,750,.8],['Drake Type A',.25,550,1],['Luger Type B',.33,700,1],
  ['Luger Type C',.33,700,1],['Adv. Eliminator',.33,700,1],['Masterthief 2',.25,700,1],
  ['Salamanca 1',.25,600,1],['Wyrm Type 1',.33,700,1],
 ]){
  const gun=run('U.guns.find(g=>g.registry==='+JSON.stringify(registry)+')');
  assert.deepEqual([gun.rate,gun.projectileSpeed,gun.range],[1/interval,speed,speed*life],registry);
 }
 const prototypes=run("U.guns.slice(144,159)");
 assert.equal(prototypes[0].registry,'ARCHANGEL');assert.equal(prototypes[14].registry,'WILDFIRE');
 for(const gun of prototypes){
  const rapid=['JADE','PROMETHEUS','SILVER FIRE'].includes(gun.registry);
  assert.equal(gun.rate,rapid?1/.33:2,gun.registry);
  assert.equal(gun.projectileSpeed,600.299988);assert.equal(gun.range,600.299988*1.166);
  assert.equal(gun.shieldDamage,gun.damage/2);assert.equal(gun.price,115660);
 }
 assert.equal(prototypes[3].damage,1173.599976*.15);assert.equal(prototypes[11].energy,146.699997*.1);
 assert.ok(prototypes[2].damage===prototypes[14].damage&&prototypes[2].energy>prototypes[14].energy);
 assert.equal(run("U.guns[159].registry"),'Nomad Energy Blaster');
});

test('Haven Seven leaves thirteen separately scannable structural remains on the Veil-17 chart',()=>{
 const run=game();
 const result=run(`(()=>{
  p=newPilot('free');p.system='Sigma-17';p.port='Atka Research Station';spawnLocal();enterFlight();
  const field=world.filter(e=>e.havenSection),known=[],underBound=[],solid=[];
  let message;const announce=notify;notify=text=>{message=text};
  for(const e of field){
   const mesh=havenMesh(e),row=havenSection(e),axes=V.basis(e.yaw,e.pitch,e.roll);
   const vertex=mesh.p.slice(0,3),a=mesh.p.slice(3,6),b=mesh.p.slice(6,9);
   const centre=V.mul(V.add(vertex,V.add(a,b)),1/3);
   const normal=V.unit(V.cross(V.sub(a,vertex),V.sub(b,vertex)));
   const aim=mountToWorld(centre,e.pos,axes,1),worldNormal=worldWeaponAxis(normal,axes);
   const from=V.add(aim,V.mul(worldNormal,120)),hit=weaponRayContact(from,V.mul(worldNormal,-1),e,122);
   solid.push(!!hit&&hit.distance<=120.001);
   let far=0;for(let j=0;j<mesh.p.length;j+=3)far=Math.max(far,Math.hypot(mesh.p[j],mesh.p[j+1],mesh.p[j+2]));
   underBound.push(far<=e.r);
   flight.pos=V.add(e.pos,[0,0,310]);focusId=e.id;message=null;scanTarget();
   const entry=p.notebook[JSON.stringify(['wreck',[p.system,e.name]])];
   known.push(dist(e.pos,nativeWreckPoint(p.system,row[2]))<.0001&&entry?.havenSection===e.havenSection&&
    typeof message==='string'&&message.length>40&&message===row[4]&&notebookNote(entry)===message&&
    notebookModel(entry,renderer).mesh===mesh&&!!p.localDiscoveries[locationKey(e)]);
  }
  notify=announce;
  const distinct=new Set(field.map(e=>havenMesh(e))).size;
  p=JSON.parse(JSON.stringify(p));spawnLocal(true);
  const restored=world.filter(e=>e.havenSection).length;
  delete p.havenSurvey;p.port=null;p.loc={pos:[0,0,0]};spawnLocal(true);
  const oldFlight=world.some(e=>e.havenSection);spawnLocal(false);
  return {count:field.length,distinct,known,underBound,solid,restored,oldFlight,afterReturn:world.filter(e=>e.havenSection).length};
 })()`);
 assert.equal(result.count,13);assert.equal(result.distinct,13);
 for(const key of ['known','underBound','solid'])assert.ok(result[key].every(Boolean),key+' '+JSON.stringify(result[key]));
 assert.equal(result.restored,13);assert.equal(result.oldFlight,false);assert.equal(result.afterReturn,13);
});

test('the two Veil-17 wrecks keep their chart fixes, five freighter turrets, twenty flasks and the blue prototype pair',()=>{
 const run=nativeWreckChecks('Sigma-17',2,4);
 // Retail special_gun08: refire_delay = 0.500000.
 assert.ok(run("U.guns.find(g=>g.registry==='BLUE BLAZE').rate===2"));
 nativeWreckGates('Sigma-17','Atka Research Station',2);
});

test('the three Veil-19 wrecks keep their chart fixes from the liner, with Nightbloom, artifacts and three paired racks',()=>{
 const run=nativeWreckChecks('Sigma-19',3,6);assert.ok(run('anchored'));
 // Retail fc_ou_gun01_mark04: refire_delay = 0.330000.
 assert.ok(run("U.guns.find(g=>g.registry==='Wyrm Type 1').rate===1/.33"));
 fixedWreckGates('Sigma-19',3);
});

test('the two Drift-23 wrecks keep their chart fixes in the mine bank and release the train’s four beryllium pods',()=>{
 const run=nativeWreckChecks('Tau-23',2,2);assert.ok(run('anchored'));
 assert.ok(run("p.cargo.Beryllium===15&&Object.values(p.outerWreckStores['Tau-23'][2].bays).every(n=>n===0)"));
 fixedWreckGates('Tau-23',2);
});

test('the two Drift-31 wrecks keep their chart fixes in the ice shelf with twenty crates of machinery and the escort’s pair',()=>{
 const run=nativeWreckChecks('Tau-31',2,3);assert.ok(run('anchored'));
 fixedWreckGates('Tau-31',2);
});

test('the five Copperfield wrecks keep their chart fixes from Cedar Rest with two patrol pairs, six turrets and three cargoes',()=>{
 const run=nativeWreckChecks('Stuttgart',5,5);assert.ok(run('anchored'));
 fixedWreckGates('Stuttgart',5);
});

test('the Ashenwald freighter keeps its chart fix from Copper Rest with four turrets and twenty diamonds',()=>{
 const run=nativeWreckChecks('Dresden',1,2);assert.ok(run('anchored'));
 fixedWreckGates('Dresden',1);
});

test('the Wayfarer transport keeps its chart fix three kilometres over the plane with thirteen cases of lane parts',()=>{
 const run=nativeWreckChecks('Magellan',1,0);assert.ok(run('anchored'));
 fixedWreckGates('Magellan',1);
});

test('a previously emptied Drift hunter exposes only its new racks, preserving partial magazines and spare launchers across saves',()=>{
 for(const oldLedger of [true,false]){
  const run=game(true);
  run(`p=newPilot('free');p.system='Tau-23';p.port='Java Station';p.discovered={'Tau-23/Deep Pocket':true};
   if(${oldLedger})p.outerWreckStores={'Tau-23':{1:{open:true,claimed:3}}};
   const idx=U.secondaries.findIndex(g=>g.registry==='Wasp'),round=cartridges.get('launcher/'+idx);
   p.secondary=idx;p.launcherOwned=[idx];p.missiles=48;spawnLocal();enterFlight();
   const pods=()=>world.filter(e=>e.outerWreck&&e.burialSerial===1&&e.kind==='salvage'&&!e.dead);
   const source=()=>world.find(e=>e.name==='Deep Pocket');
   const slots=pods().map(e=>e.burialSlot),positions=new Set(pods().map(e=>String(e.pos))).size;
   for(const e of pods())collectDawnStore(e);
   const before=[roundsAboard(round),graveState(source()).roundsLeft[3],p.launcherOwned.length,source().salvaged,pods().length];
   save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('free');
   const after=[pods()[0].burialSlot,pods()[0].name];
   p.missiles=45;collectDawnStore(pods()[0]);spawnLocal();
   const end=[p.missiles,pods().length,source().salvaged,p.launcherOwned.length];`);
  assert.deepEqual(Array.from(run('slots')),[2,3,4,5,6,7]);assert.equal(run('positions'),6);
  assert.deepEqual(Array.from(run('before')),[50,3,2,false,1]);
  assert.deepEqual(Array.from(run('after')),[3,'Yellowjacket disruptor round × 3']);
  assert.deepEqual(Array.from(run('end')),[48,0,true,2]);
 }
});

test('selling a recovered spare launcher preserves the mounted copy and its magazine',()=>{
 const run=game(true);
 run(`const index=U.secondaries.findIndex(g=>g.registry==='Wasp'),spare=U.secondaries[index];
  mode='station';p.port='Java Station';p.credits=0;p.secondary=index;p.missiles=5;p.launcherOwned=[index,index];
  counter.type='launcher';counter.stock='hold';counter.selected.launcher=index;refreshCounter=()=>{};
  const worth=pilotWorth(),shown=ownership('launcher');checkout('sellware','');const paid=p.credits;
  checkout('sellware','');`);
 assert.equal(run('shown.length'),1);
 assert.equal(run('paid'),run('Math.floor(spare.price*.6)'));assert.equal(run('p.credits'),run('paid'));
 assert.equal(run('p.launcherOwned.length'),1);assert.equal(run('p.secondary'),run('index'));
 assert.equal(run('p.missiles'),5);assert.equal(run('pilotWorth()'),run('worth'));
});

test('the Solstice armoured transport keeps its chart fix from Juniper Anchor with six turrets and ten bars of gold',()=>{
 const run=nativeWreckChecks('Cortez',1,1);assert.ok(run('anchored'));
 assert.equal(run('environmentAt(hulls[0].pos).radiation'),0);
 fixedWreckGates('Cortez',1);
});
