import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function enter(){
 const {run}=game();
 run(`arrive('New Tokyo');
 const rackAt=key=>world.find(e=>e.hoshinDepot&&e.depotKey===key),boxes=()=>world.filter(e=>e.coldStoreCase!=null&&!e.dead);
 const hitBay=(key,slot,hp,who='player')=>{
  const d=rackAt(key),point=coldStorePodPosition(d,slot),shot={who,damage:retailGunDamage(hp).damage};
  const hit=projectileImpact(shot,V.add(point,[0,-65,0]),V.add(point,[0,3,0]));
  if(hit)resolveProjectileContact(shot,hit);return [hit?.entity?.depotKey,hit?.mount?.slot]
 };
 const reloadDepot=()=>{save();startPilot(p.slot)};
 const scanRack=key=>{const d=rackAt(key);flight.pos=V.add(d.pos,[0,-80,0]);focusId=d.id;keyFlight('KeyO',{});return Object.values(p.notebook).find(e=>e.name===d.name)};
 `);
 return run;
}

test('all eight public racks occupy the surveyed fixes and expose 32 separate fitted targets',()=>{
 const run=enter();
 const fixtures=[
  ['alloy',32613,-13302,'High-Temperature Alloy','green',13],['copper',32741,-13427,'Copper','drab',21],
  ['fuel',32741,-13175,'H-Fuel','white',16],['optronics',32864,-13302,'Optronics','grey',13],
  ['waste',900,-50715,'Toxic Waste','yellow',13],['scrapSouth',901,-50588,'Scrap Metal','drab',112],
  ['scrapNorth',902,-50463,'Scrap Metal','drab',112],['basic',902,-50337,'Basic Alloy','green',31]
 ];
 for(const [key,x,z,good,paint,count] of fixtures){
  assert.equal(run(`(()=>{const d=rackAt('${key}'),site=hoshinDepotSite(d),before=d.bays.join();if(before!=='4000,4000,4000,4000')return false;
   const scan=scanRack('${key}');if(!notebookNote(scan).includes(${JSON.stringify(good)})||scan.naritaMask!==15||notebookModel(scan,{}).mesh!==Landmarks.coldStore(hoshinDepotMesh(15,site.paint)))return false;
   return dist(d.pos,[${x},0,${z}])<1e-7&&site.paint==='${paint}'&&site.units===${count}&&site.good===${JSON.stringify(good)}&&
    d.faction===${JSON.stringify(x<1000?'Samura Industries':'Kusari State Police')}&&[0,1,2,3].every(slot=>hitBay('${key}',slot,1).join()==='${key},'+slot)
  })()`),true,key);
 }
 assert.equal(run('boxes().length'),0);
});
test('depot goods use their own crate sizes and casing health, with stable shared case IDs',()=>{
 const run=enter();
 const layouts={alloy:[13],copper:[21],fuel:[16],optronics:[13],waste:[5,5,3],scrapSouth:[30,30,30,22],scrapNorth:[30,30,30,22],basic:[30,1]};
 for(const [key,expected] of Object.entries(layouts)){
  const actual=run(`(()=>{const first=boxes().length;hitBay('${key}',1,4000);return boxes().slice(first).map(e=>[e.amount,e.blastHitPoints])})()`);
  assert.deepEqual(JSON.parse(JSON.stringify(actual)),expected.map(count=>[count,key==='waste'?25:250]));
 }
 run(`const wasteCase=boxes().find(e=>e.good==='Toxic Waste');hitColdStoreCase(wasteCase,25);
 const live=()=>boxes().map(e=>[e.coldStoreCase,e.good,e.amount,e.blastHitPoints]),old=JSON.stringify(live());reloadDepot();`);
 assert.equal(run('JSON.stringify(live())===old'),true);
});
test('two nearby scrap racks and a partial focused tractor pull survive Continue independently',()=>{
 const run=enter();
 run(`hitBay('scrapNorth',2,4000);hitBay('scrapSouth',3,4000);hitBay('waste',0,4000,'npc');
 const chosen=boxes()[6],selectedLot=chosen.coldStoreCase;
 p.cargo={Water:holdSize()-3};flight.pos=V.add(chosen.pos,[2,-200,3]);focusId=chosen.id;
 keyFlight('KeyB',{shiftKey:true});updateSalvageTractor(.18);
 const pullBefore=chosen.tractor.haul,pointBefore=chosen.pos.slice();reloadDepot();`);
 assert.equal(run('target()?.coldStoreCase===selectedLot&&target().tractor.haul===pullBefore&&dist(target().pos,pointBefore)===0'),true);
 run("updateSalvageTractor(2);reloadDepot();const ns=scanRack('scrapNorth'),ss=scanRack('scrapSouth');");
 assert.equal(run("p.cargo['Scrap Metal']===3&&boxes().find(e=>e.coldStoreCase===selectedLot).amount===27&&boxes().length===8"),true);
 assert.equal(run("ns.naritaMask===11&&ss.naritaMask===7&&ns.name!==ss.name&&notebookModel(ns,{}).key!==notebookModel(ss,{}).key"),true);
 assert.equal(run("rackAt('waste').bays[0]===0&&!boxes().some(e=>e.good==='Toxic Waste')"),true);
 run("arrive('Honshu');arrive('New Tokyo')");
 assert.equal(run("boxes().length===0&&rackAt('scrapNorth').bays.every(n=>n===4000)&&locationKnown(rackAt('scrapSouth'))&&p.cargo['Scrap Metal']===3"),true);
});
test('a saved original Narita visit resumes its own bay and pull before gaining nearby stores',()=>{
 const run=enter();
 run(`hitBay('alloy',0,4000);const box=boxes()[0];flight.pos=V.add(box.pos,[0,-150,0]);focusId=box.id;
 keyFlight('KeyB',{shiftKey:true});updateSalvageTractor(.2);const left=box.tractor.haul;
 delete p.naritaDepot.racks;delete p.naritaDepot.cases[0].depotKey;reloadDepot();`);
 assert.equal(run("world.filter(e=>e.hoshinDepot).length===1&&target().good===naritaGood&&target().tractor.haul===left&&rackAt('alloy').bays[0]===0"),true);
 run("p.port='Narita Outpost';spawnLocal(true)");
 assert.equal(run("world.filter(e=>e.hoshinDepot).length===8&&boxes().length===1&&rackAt('alloy').bays[0]===0"),true);
});
