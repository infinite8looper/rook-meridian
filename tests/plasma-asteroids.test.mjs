import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function launch(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};openPortVista=()=>{};p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:ferryName,
 mission:{source:'story',index:11,step:1,system:'Omicron Beta',lairRevision:1,lairChart:1}});
 stationFerry(p.system);spawnLocal();stationPage('concourse');doAction('launch');finishApproach();
 const fixed=()=>world.filter(e=>e.plasmaCube&&!e.dead),loose=()=>world.filter(e=>e.plasmaRock==='chip'&&!e.dead);
 const physicalCamera=()=>chaseCam(0);lairState().manualCamera=true;`);
 return run;
}

test('a lock exit starts in the clear pocket even when the saved fix is still inside the vault',()=>{
 const run=launch();
 run(`world=[];p.loc={pos:coreOutlet.slice()};
  const departure=V.add(plasmaPoint(-1373,-130,-1237),[0,-240,0]);
  setupLairSector(departure);
  const firstCells=flight.plasmaCellKey;
  const initialCount=fixed().length;
  updatePlasmaCells(departure);`);
 assert.ok(run('initialCount===0&&firstCells&&firstCells===flight.plasmaCellKey&&fixed().length===0'));
 assert.ok(run('dist(p.loc.pos,coreOutlet)===0'));
});

test('charted launch restores the same six-rock occupied cells around each of the three surveyed clearings',()=>{
 const run=launch();
 run(`const sources=[[-5773,9663,4274,500],[-969,0,10819,500],[-1441,0,-1406,7000]];
 const flags=sources.map(([x,y,z,r])=>[plasmaRockZone(plasmaPoint(x+r-1,y,z)),plasmaRockZone(plasmaPoint(x+r+1,y,z))]);
 const slots=Array.from(flight.plasmaCells.entries()).filter(([,group])=>group.length);
 const firstSeat=flight.plasmaCells.get('-5800/10200/4200')[0].pos;
 const measured=dist(firstSeat,plasmaPoint(-5672.41714695,10181.87923479,4231.53178516));
 const empty=flight.plasmaCells.get('-5800/9400/3800').length;
 const eligible=Array.from(flight.plasmaCells.keys()).filter(key=>plasmaRockZone(plasmaPoint(...key.split('/').map(Number)))).length;
 const sample=slots[0][1],id=slots[0][0],axes=rift41Cube(id.split('/').map(Number),.5,plasmaCubeAngles);
 const stencilMatches=sample.every((e,i)=>dist(e.pos,mountToWorld(plasmaStencil[i].offset,e.plasmaCube,axes.basis,200))<1e-6);
 const describe=q=>q.map(e=>[e.plasmaRock,e.model,e.pos,e.riftAxes]);
 const original=JSON.stringify(describe(sample));save();startPilot('classic');
 const restored=JSON.stringify(describe(flight.plasmaCells.get(id)))===original;
 const rocks=fixed(),excised=rocks.every(e=>plasmaRockZone(e.plasmaCube)&&e.ore===0&&e.hp===Infinity);
 updatePlasmaCells(plasmaPoint(-1441,0,-1406));const core=fixed().length;
 updatePlasmaCells(plasmaPoint(76000,0,0));const outside=fixed().length;`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(flags)')),[[false,true],[false,true],[false,true]]);
 assert.ok(run('slots.length>45&&slots.length/eligible>.40&&slots.length/eligible<.60&&slots.every(([,g])=>g.length===6)'));
 assert.ok(run("sample.map(e=>e.plasmaRock).join()==='90,60,200,30,90,10'&&measured<1e-6&&empty===0&&stencilMatches&&restored&&excised&&core===0&&outside===0"));
 assert.ok(run("new Set(rocks.map(e=>e.model)).size===9&&rocks.some(e=>Math.abs(e.riftAxes[1][1])<.8)"));
});

test('Ribbed rocks expose thin collision surfaces and moving fragments preserve their flight and contain no ore',()=>{
 const run=launch();
 run(`const stone=fixed().find(e=>e.plasmaRock===200),v=asteroidMesh(stone),bounds=contactTree(v);
 const physical=asteroidTemplate(stone)===plasmaRockSurface(200,stone.model).mesh;
 const at=(x,y,z)=>mountToWorld([x,y,z],stone.pos,stone.riftAxes,1);
 const down=V.mul(stone.riftAxes[1],-1),contact=entityRayHit(at(0,160,0),down,stone);
 const across=stone.riftAxes[0],miss=entityRayHit(at(-160,52,0),across,stone);
 const probe={solids:[stone],craft:flight,radius:16},through=sweepFlightSolids(at(0,160,0),at(0,-130,0),0,probe);
 const above=sweepFlightSolids(at(-165,60,0),at(170,60,0),0,probe);
 flight.pos=plasmaPoint(-5773,9663,6500);flight.cam=null;flight.direction=V.basis();updatePlasmaRocks(0);
 const rows=loose(),center=V.add(physicalCamera().eye,V.mul(physicalCamera().basis[2],105));
 const envelope=rows.every(e=>Math.abs(dist(e.pos,center)-150)<.01&&e.vel.every(v=>Math.abs(v)<=10)&&e.turnAxis.every(n=>Math.abs(n*e.turnRate)<=2));
 updatePlasmaRocks(.1);const rock=loose()[0],pos=rock.pos.slice(),vel=rock.vel.slice(),axes=JSON.stringify(rock.riftAxes);
 save();startPilot('classic');const restoredChip=loose().find(e=>dist(e.pos,pos)<.001&&dist(e.vel,vel)<.001),same=restoredChip&&axes===JSON.stringify(restoredChip.riftAxes);
 const cargo=world.filter(e=>e.kind==='salvage').length;fractureRock(restoredChip,'Copper');const noYield=restoredChip.dead&&world.filter(e=>e.kind==='salvage').length===cargo;`);
 assert.ok(run('physical&&Math.abs((bounds.hi[0]-bounds.lo[0])*stone.r-231.733)<.01'));
 assert.ok(run('contact>100&&contact<159&&miss==null&&through&&!above'));
 assert.ok(run('rows.length===10&&envelope&&same&&noYield'));
});

test('an airborne save from before the field survey retains its original scatter through Continue',()=>{
 const run=launch();
 run(`delete p.mission.plasmaRocks;flight.pos=V.add(cellDrop(),[70,40,90]);save();startPilot('classic');
 const legacy=p.mission.plasmaRocks===0&&world.some(e=>e.name==='Plasma scree'&&e.ore===2)&&fixed().length===0;
 save();startPilot('classic');const again=p.mission.plasmaRocks===0&&!world.some(e=>e.plasmaRock);`);
 assert.ok(run('legacy&&again'));
});

test('fixed rocks fade over the last half-cube and drifting chips fade over the native squared-distance band',()=>{
 const run=launch();
 const result=JSON.parse(run(`JSON.stringify((()=>{
  const cam={eye:[0,0,0],basis:V.basis()},field=d=>plasmaRockOpacity({plasmaCube:[0,0,d]},cam),
   chip=d=>plasmaRockOpacity({pos:[0,0,105+d]},cam);
  const scene={gl:null,systemLighting:{sample:()=>({ambient:[20/255,40/255,30/255],rays:[{axis:[0,1,0],rgb:[1,1,1]}]})}};
  const canvas=plasmaRockLight(scene,cam);
  const linear=plasmaRockLight({...scene,plasmaLightEye:null,gl:true},cam);
  return {fixed:[1200,1300,1400].map(field),chips:[120,150,154].map(chip),canvas,linear};
 })())`));
 assert.deepEqual(result.fixed,[1,.5,0]);assert.equal(result.chips[0],1);assert.equal(result.chips[2],0);
 assert.ok(Math.abs(result.chips[1]-1/7)<1e-10);
 for(const [i,value] of [90*40,110*40,100*50].entries()){
  assert.ok(Math.abs(result.canvas.ambient[i]-value/255**2)<1e-8);
  assert.ok(Math.abs(result.linear.ambient[i]-(value/255**2)**2.2)<1e-8);
 }
});
