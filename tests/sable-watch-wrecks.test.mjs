import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(storage=new Map()){
 const {run}=game({storage});
 run("p=newPilot('free');p.system='New York';p.port=null;spawnLocal();enterFlight();const trio=world.filter(e=>e.sableWatch);");
 return run;
}

test('three Sable Watch wrecks share one hidden hot zone and retain only the root and starboard guns',()=>{
 const run=visit();
 run(`const coords=[[16385,4000,55038],[16316,3500,55142],[16561,3000,55325]],angles=[[-42,-14,21],[-106,17,9],[124,18,-4]];
 const pocket=hazardZones.find(z=>z.name==='Sable Watch radiation pocket'&&z.kind==='radiation'),signal=hazardZones.find(z=>z.name===pocket.name&&z.kind==='sensor interference');
 const first=trio[0],damaged=wreckContactMesh(first),intact=shipMesh(first.model),a=contactTree(damaged),b=contactTree(intact);
 const fits=dawnManifest(first),sockets=fits.map(l=>fixedSocket(first.model,l.mountSlot,false,damaged));
 const matches=trio.every((w,i)=>{const [pitch,yaw,roll]=solarWreckAttitude(angles[i],false);return w.model===6&&w.burialSerial===i+2&&w.name===sableWatchWreckNames[i]&&dist(w.pos,chartJumpHolePoint(coords[i]))<1e-7&&Math.abs(w.pitch-pitch)<1e-9&&Math.abs(w.yaw-yaw-2.43)<1e-8&&Math.abs(w.roll-roll)<1e-9});
 `);
 assert.ok(run('trio.length===3&&matches&&a.lo[0]>b.lo[0]+.7&&Math.abs(a.hi[0]-b.hi[0])<.03&&damaged.exhaust.length===0&&intact.exhaust.length===2'));
 assert.ok(run("fits.length===3&&fits.every((l,i)=>l.count===1&&l.mountSlot===i&&U.guns[l.index].registry==='Justice Mk III')&&sockets.every(s=>s.surface.every(Number.isFinite))"));
 assert.ok(run("environmentAt(trio[1].pos).sensorRange<=shipContactRange*.5&&pocket.sourceDamage===40&&pocket.hiddenChart&&signal.loss===.5&&dist(pocket.pos,chartJumpHolePoint([16310,3500,55141]))<1e-8&&zoneDepth(pocket,pocket.pos)===1&&Math.abs(zoneDepth(pocket,V.add(pocket.pos,[1020,0,0]))-.5)<1e-6&&zoneDepth(pocket,V.add(pocket.pos,[1201,0,0]))===0"));
});

test('opening one patrol hull and taking a single case does not open either wingmate or Stern and survives a cold flight',()=>{
 const storage=new Map(),run=visit(storage);
 run(`const mark=trio[1];damageDawnStores(mark,mark.pos,retailGunDamage(9).damage);const below=!graveState(mark).open;
 damageDawnStores(mark,mark.pos,retailGunDamage(1).damage);const loose=world.filter(e=>e.kind==='salvage'&&e.burialSerial===3);
 collectDawnStore(loose[1]);observeContact(mark);rememberLocation(mark);save();`);
 assert.ok(run("below&&loose.length===3&&graveState(mark).claimed===2&&trio.every(e=>e===mark||!graveState(e))&&!graveState(world.find(e=>e.sternReckoning))"));
 const cold=game({storage}).run;
 cold("mountViewer=()=>{};renderPortVista=()=>{};doAction('slot:free');const saved=world.find(e=>e.sableWatch&&e.burialSerial===3),book=p.notebook[JSON.stringify(['wreck',['New York',saved.name]])];");
 assert.ok(cold("graveState(saved).claimed===2&&book.sableWatch&&book.rackOpen&&wreckSurveySite(book).note.includes('upside down')&&world.filter(e=>e.kind==='salvage'&&e.burialSerial===3).map(e=>e.burialSlot).join(',')==='0,2'"));
});

test('an airborne older chart leaves its hot zone absent until a clean visit and retains existing Stern claims',()=>{
 const {run}=game();
 run("p=newPilot('free');p.port=null;p.loc={pos:[123,400,567]};p.sternReckoningSurvey=1;p.outerWreckStores={'New York':{1:{open:true,claimed:127}}};spawnLocal(true);const old=world.every(e=>!e.sableWatch)&&!hazardZones.some(z=>z.name.startsWith('Sable Watch'));p.port='Trenton Outpost';spawnLocal(true);");
 assert.ok(run("old&&p.sableWatchSurvey===1&&world.filter(e=>e.sableWatch).length===3&&p.outerWreckStores['New York'][1].claimed===127&&!p.outerWreckStores['New York'][2]"));
});
