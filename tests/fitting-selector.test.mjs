import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function fly(storage=new Map()){
 const {run}=game({storage});
 run("p=newPilot('free');p.port=null;spawnLocal();enterFlight();");
 return run;
}

test('the live keyboard and console arrows step around an unscanned ship and skip destroyed fittings',()=>{
 const run=fly();
 run(`const enemy=makeEnemy(forwardPoint(130),false,0,{model:7});focusId=enemy.id;
 enemy.launcherIndex=0;const rows=schematicMounts(enemy);const first=rows[0],last=rows.at(-1);`);
 assert.ok(run('rows.length>2&&last.launcher&&!enemy.scanReport'));
 run("keyFlight('Semicolon',{});const aim=aimSolution(enemy,600,flight.pos,true)");
 assert.ok(run("enemy.trackedGun===last.key&&dist(aim,npcLauncherRack(enemy,last.key).pos)<1e-8&&!enemy.scanReport&&mode==='flight'"));
 run("doAction('flightcmd:nextfitting');const firstLabel=targetFittingLabel();enemy.shield=0;hitNpcFitting(enemy,first,npcFittingStrength(first)+10,enemy.pos,true);keyFlight('Quote',{});");
 assert.ok(run("firstLabel===first.label&&enemy.trackedGun!==first.key&&targetFittingLabel()===rows[1].label&&!enemy.scanReport"));
 run("for(const m of rows)enemy.fittingHealth[m.key]=0;delete enemy.trackedGun");
 assert.equal(run('cycleTargetFitting(-1)'),false);
 run("focusId=enemy.id;enemy.dead=true");assert.equal(run('cycleTargetFitting(1)'),false);
});
test('survey bearings withhold a wreck’s fittings until approach; a physical mount and its sight survive a cold Continue',()=>{
 const storage=new Map(),run=fly(storage);
 run(`const wreck=world.find(e=>e.sableWatch);rememberLocation(wreck,'Purchased coordinates');focusId=wreck.id;`);
 assert.equal(run('targetFittingRows(wreck).length'),0);
 run(`flight.pos=V.add(wreck.pos,[0,0,-90]);updateEnvironment(0);updateDiscoveries();
 doAction('flightcmd:nextfitting');doAction('flightcmd:nextfitting');const row=schematicMounts(wreck)[1];
 const tracked=aimSolution(wreck,600,flight.pos,true);save();`);
 assert.equal(run('dist(tracked,row.anchor)<1e-8&&row.key===wreck.trackedGun&&!wreck.scanReport&&targetFittingRows(wreck).length===3'),true);
 const cold=game({storage}).run;cold("doAction('slot:free');const w=target(),prior=p.gunOwned.length;");
 assert.ok(cold("w?.sableWatch&&w.trackedGun===schematicMounts(w)[1].key&&targetFittingLabel()===schematicMounts(w)[1].label"));
 cold("damageDawnStores(w,w.pos,w.wreckFuseDamage);");
 assert.ok(cold("!w.trackedGun&&schematicMounts(w).length===0&&p.gunOwned.length===prior&&world.filter(e=>e.burialSerial===w.burialSerial&&e.kind==='salvage').length===3"));
});
