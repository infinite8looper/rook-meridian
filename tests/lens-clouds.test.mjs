import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Veil fragments catch a flash from the luminous bank and keep their two steady light directions',()=>{
 const {run}=game();
 run(`const cloud='Courier Veil',at=6.15-shelfProfiles.get(cloud).offset;
  const weather=asterCloudWeather(at,1,cloud),quiet=asterCloudWeather(at+.25,1,cloud);
  const lit=fragmentLighting(weather,true),dim=fragmentLighting(quiet,true),canvas=fragmentLighting(weather,false);`);
 assert.ok(run('lit.rays.length===3&&dim.rays.length===2&&canvas.rays.length===3'));
 assert.ok(run('lit.rays.every(({axis},i)=>Math.abs(V.len(axis)-1)<1e-6&&dist(axis,canvas.rays[i].axis)<1e-6)'));
 assert.ok(run('lit.rays.slice(0,2).every(({axis},i)=>dist(axis,dim.rays[i].axis)<1e-6)'));
 assert.ok(run('lit.rays[2].axis===weather.axis&&lit.rays[2].rgb[1]>0'));
 assert.equal(run('fragmentLighting(asterCloudWeather(at,.4,cloud),true).weight'),.4);
 assert.equal(run('fragmentLighting(asterCloudWeather(at,0,cloud),true)'),null);
 assert.equal(run('fragmentLighting({key:"different bank",strength:1},true)'),null);
});

test('the eye sees the Veil beyond the clear berth without putting local ships in fog or dosing the pilot',()=>{
 const {run}=game();
 run(`arrive('Galileo');
 const berth=lensShelter(lensClouds[1].berth),eye=berth.pos;
 const clear=environmentAt(eye),view=lensViewFog(eye,clear);
 const ray=[1,0,0],samples=[];
 for(let d=0;d<=2700;d+=5){
  const here=V.add(eye,[d,0,0]),fog=lensViewFog(here,environmentAt(here));
  samples.push(Math.exp(-fog.density*(fog.skyFogPath||1200)));
 }`);
 assert.ok(run("!clear.density&&!clear.shelfWeather&&clear.radiation===.0012"));
 assert.ok(run("view.shelfWeather.key==='Courier Veil'&&view.sensorRange===clear.sensorRange"));
 assert.equal(run('orbitalCloudPath(view,ray,320)'),0);
 assert.equal(run('orbitalCloudPath(view,ray,850)'),350);
 assert.ok(run('samples.slice(0,101).every(x=>Math.abs(x-1/3)<1e-6)'));
 assert.ok(run('samples.every((x,i)=>!i||Math.abs(samples[i-1]-x)<.002)'));
 assert.ok(run('lensViewFog(lensPoint(lensClouds[2].center),clear)===clear'));
});

test('each Lens cloud has its charted fog depth, separate weather, barren fragments and berth or fold cuts',()=>{
 const {run}=game();
 run(`arrive('Galileo');const snapshots=[],shelters=[];
 for(const c of lensClouds){
  flight.pos=lensPoint(c.center);updateEnvironment(.1);
  const fog=hazardZones.find(z=>z.asterCloud===c.name),weather=environment.shelfWeather;
  const rock=world.filter(e=>e.miningCell&&!e.dead),drift=world.filter(e=>e.miningDrifter&&!e.dead);
  snapshots.push([fog.visibility,weather.key,environment.density,environment.radiation,environment.sensorRange,
   fog.banks.length,rock.length,drift.length,rock.concat(drift).every(e=>e.ore===0)]);
  for(const [isBerth,cut] of [...c.folds.map(v=>[false,v]),...(c.berth?[[true,c.berth]]:[])]){
   const at=lensShelter(cut);flight.pos=at.pos;updateEnvironment(.1);
   shelters.push({clear:!environment.shelfWeather,radiation:environment.radiation,isBerth,
    empty:!world.some(e=>!e.dead&&(e.miningCell||e.miningDrifter)&&dist(e.pos,at.pos)<at.r+e.r)});
  }
 }
 flight.pos=[-1e5,5e4,8e4];updateEnvironment(.1);
 `);
 const rows=JSON.parse(run('JSON.stringify(snapshots)'));
 for(const [i,[visibility,key,density,dose,sensor,banks,rocks,drift,barren]] of rows.entries()){
  assert.equal(visibility,[1600,2000,2000][i]);assert.equal(key,['Kiln Ash','Courier Veil','Warden Bank'][i]);
  assert.ok(Math.abs(density-Math.log(20)/(.65*visibility))<1e-10);
  assert.equal(dose,.6);assert.ok(Math.abs(sensor-750)<1e-7);
  assert.ok(banks>=9&&banks<=15&&rocks>0&&drift>0&&drift<=20&&barren);
 }
 assert.ok(run('shelters.length===5&&shelters.every(s=>s.clear&&s.empty&&(!s.isBerth||Math.abs(s.radiation-.0012)<1e-8))'));
 assert.ok(run('!world.some(e=>!e.dead&&(e.miningCell||e.miningDrifter))&&!environment.shelfWeather'));
});

test('selecting one Veil fragment keeps the original plural field and cell keys',()=>{
 const {run}=game();
 run(`arrive('Galileo');flight.pos=[22230,52,56451];updateMiningCells();
  const fragments=world.filter(e=>e.miningCell?.startsWith('Courier Veil fragments/'));`);
 assert.ok(run('fragments.length>0'));
 assert.ok(run("fragments.every(e=>e.name==='Courier Veil fragment'&&flight.miningCells.has(e.miningCell))"));
});
