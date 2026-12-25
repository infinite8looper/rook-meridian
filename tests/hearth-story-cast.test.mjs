import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/game-vm.mjs';

// Exercise the gameplay entry points and real storyFrame. The VM has no
// browser canvas, so collect the sky and mesh submissions at begin/mesh.
function stage(){
 const run=game();
 run(`p=newPilot('classic');spawnLocal();
   const storyVoices=[],storyMeshes=[],props={};let storyPath;
   AudioDeck.speak=(line,who)=>storyVoices.push(who);
   motorCast.preload=()=>{};
   arrivalActor=()=>{throw Error('Legacy actor in a presented scene')};
   Object.assign(renderer,{
     presentingStory:true,storyFrame:SpaceRenderer.prototype.storyFrame,
     begin(cam,path){this.cam=cam;storyPath=path;storyMeshes.length=0},
     mesh(key,build,position){
       if(typeof key!=='string')return;
       if(/^(arrival head|Hearth ambulance trolley|Hearth rescue blankets)/.test(key))throw Error(key);
       if(key==='motor pool ignition tag'||key==='motor pool floor cart')props[key]=position;
       storyMeshes.push(key);
     }
   });`);
 const shot=(code,path)=>{
   run('storyPath=null;'+code);
   assert.equal(run('storyPath'),'art/'+path+'.webp',code);
   const bytes=readFileSync(run('Art.url(storyPath)'));
   assert.equal(bytes.toString('ascii',8,12),'WEBP');
   return Array.from(run('storyMeshes'));
 };
 return {run,shot};
}

test('arrival cuts and voice use the same running and restored clock',()=>{
 const {run,shot}=stage();
 for(const [t,image] of [[0,'hearth-landing-rain'],[20.99,'hearth-landing-rain'],[21,'hearth-footboard'],
    [43,'hearth-admissions'],[95.99,'hearth-admissions'],[96,'hearth-footboard'],[106,'hearth-aisle']])
   assert.deepEqual(shot('renderHearthArrival('+t+')',image),[]);
 shot('p.hearthArrival={at:80.8};beginHearthArrival();updateHearthArrival(.3)','hearth-admissions');
 assert.equal(run('hearthArrivalElapsed()'),81.1);
 assert.equal(run('storyVoices.at(-1)'),'Sima Ilyan');
 shot('updateHearthArrival(7.95)','hearth-admissions');
 assert.equal(run('storyVoices.at(-1)'),'Elias Rook');
});

test('Marr at the counter, the booth, the ward window and a recorded question stay distinct',()=>{
 const {run,shot}=stage();
 shot('beginHearthRecruitment()','hearth-entrance');
 shot("hearthAction('next')",'hearth-counter');
 assert.equal(run('storyVoices.at(-1)'),'Olin Marr');
 shot("hearthAction('next')",'hearth-entrance');
 shot("hearthAction('next')",'hearth-booth');
 shot("hearthAction('next')",'hearth-booth');
 const ward=shot("hearthAction('window')",'horizon-capital-rain');
 assert.ok(ward.includes('Hearth ward door'));
 assert.ok(!ward.some(key=>key.startsWith('cast ')));
 shot("hearthAction('window')",'hearth-booth');
 shot("hearthAction('skip');AudioDeck.recordedTime=()=>.48;hearthAction('lonner');renderHearthBar(.5)",'hearth-booth');
 assert.equal(run('hearthBarVisit.speaker'),'Elias Rook');
 shot('AudioDeck.recordedTime=()=>null;renderHearthBar(.75)','hearth-booth');
 assert.equal(run('hearthBarVisit.speaker'),'Kade');
 assert.equal(run('p.recruitment.barMoment.clock'),1.25);
});

test('equipment stays inspectable during loading and recovers to the right fitted cast',()=>{
 const {run,shot}=stage(),cast=run('motorCast');
 const loaded=role=>cast.install(role,readFileSync(cast.path(role)));
 const roles=meshes=>meshes.filter(key=>key.startsWith('cast ')).map(key=>key.split(' ')[1]).sort();
 const bay='horizon-capital-rain';
 const clerk=shot("beginHearthRecruitment();motorCast.loading=()=>true;stationPage('outfit')",bay);
 assert.ok(clerk.includes('Hearth west gantry'));
 assert.deepEqual(roles(clerk),[]);
 shot("stationPage('bar');hearthAction('skip');hearthAction('lonner');stationPage('outfit');renderMotorPool(.7)",'hearth-handover');
 assert.equal(run('p.recruitment.bayMoment.age'),.7);
 loaded('rook');loaded('fitter');
 shot("motorCast.loading=()=>false;hearthAction('view-pair')",'hearth-handover');
 for(const view of ['airframe','gun','tag']){
   const meshes=shot("hearthAction('view-"+view+"')",bay);
   assert.ok(meshes.includes('motor pool ignition tag'));
   assert.deepEqual(roles(meshes),[]);
 }
 shot("hearthAction('skip');hearthAction('view-tag')",bay);
 const still=run('JSON.stringify(props)');
 shot('renderMotorPool(2.25)',bay);
 assert.equal(run('JSON.stringify(props)'),still);
 assert.equal(run('p.recruitment.bayMoment.age'),2.25);
 loaded('kade');
 assert.deepEqual(roles(shot("hearthAction('view-pair')",bay)),['fitter','kade','rook']);
 loaded('clerk');
 assert.deepEqual(roles(shot("p.hearthConcern=null;stationPage('outfit')",bay)),['clerk','fitter','rook']);
});
