import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function pilot(){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:4,rank:8,system:'Leeds',port:'Leeds',
   credits:38505,greyhavenSurvey:1,tobinGift:true,hullRegistry:1797940715275});
 p.visited.push(p.system);spawnLocal();beginStoryInterval();stationPage('dispatch')`);
 return run;
}

test('Els offers optional work against the live dispatch threshold, even after repairs',()=>{
 const run=pilot();
 assert.match(run('dispatchBody()'),/Grow your net worth by 10,000 cr[\s\S]*elsbrief[\s\S]*4,800 cr/);
 run("const opening=p.credits;doAction('elsbrief')");
 assert.ok(run("!p.mission&&p.credits===opening&&ui.innerHTML.includes('Three seconds to noon')"));
 run("p.credits-=170;stationPage('dispatch')");
 assert.match(run('dispatchBody()'),/Grow your net worth by 10,170 cr/);
 run("p.noonCopy={filed:false};p.credits+=4800");
 assert.match(run('dispatchBody()'),/Grow your net worth by 5,370 cr/);
 assert.doesNotMatch(run('dispatchBody()'),/elsbrief/);
 run('p.credits+=5370');
 assert.doesNotMatch(run('dispatchBody()'),/Grow your net worth/);
});

test('a running scan is registered to the receiver, shows real progress and drops on lost lock',()=>{
 const run=pilot();
 run(`doAction('job:0');finishApproach();
 const site=obj();focusId=flight.auto=site.id;flight.autoMode='goto';`);
 assert.match(run('surveyOrders().join()'),/Closing on/);
 assert.doesNotMatch(run('surveyOrders().join()'),/F2/);
 run('flight.pos=V.add(site.pos,[0,0,350])');
 assert.match(run('surveyOrders()[0]'),/^Scan /);
 run(`scanTarget();updateFieldSurvey(2.5);
 const arcs=[],ctx={save(){},restore(){},scale(){},rotate(){},translate(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fill(){},arc(...a){arcs.push(a)}};
 surveyScanDial(ctx,300,200,55,flight.surveySample)`);
 assert.equal(run('arcs.find(a=>a[2]===55&&a[3]===0)[4]'),Math.PI);
 assert.match(run('surveyOrders()[0]'),/^50%/);
 run('flight.pos=V.add(site.pos,[0,0,421]);updateFieldSurvey(.05)');
 assert.ok(run('!flight.surveySample&&!p.mission.fieldSurvey.readings[site.surveySite]'));
});

test('the emergency mark can appear only in the short interval before the backup boots',()=>{
 const run=pilot();
 run("mode='flight';flight.projectorLaunchAt=simTime;p.projectorIntegrity=.02");
 assert.equal(run('backupSightPower()'),0);
 run("damageProjector(.1);simTime+=.27");
 assert.equal(run('backupSightPower()'),0);
 run("simTime+=.08");
 assert.ok(run('backupSightPower()>0&&backupSightPower()<1'));
 run("simTime+=.33;damageProjector(.16)");
 assert.ok(run('!projectorOnline()&&backupSightPower()===1'));
 run('simTime+=1');
 assert.ok(run('projectorOnline()&&backupSightPower()===0'));
});

test('the shell keeps the contact but never redraws a bright tether over the instruments',()=>{
 const run=pilot();
 run(`const seen=[],links=[],ink={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){links.push(1)},stroke(){},arc(){seen.push(1)},setLineDash(){}};
 const origin=[0,0,0],box={pos:[0,0,50],tractor:{haul:.8}};
 flight.tractorTargets=new Set([box]);
 renderer.clipBeam=q=>q;renderer.project=q=>({x:q[2],y:0,z:1});
 const trace=shell=>projectTractorLinks(ink,{contact:q=>[q.x,q.y]},r=>r.beam(origin,box.pos,tractorColor,5,{loot:box}),shell);
 trace(true)`);
 assert.ok(run('links.length===0&&seen.length===4'));
 run('trace(false)');
 assert.ok(run('links.length>0'));
});

test('the foil, hatch, braces and tracking dish all fit inside the shared ray bound',()=>{
 const run=pilot();
 run(`const parts=[];for(const surveySite of ['north','source','standard']){
  visitSurveyHardware({surveySite,yaw:0,pitch:.14,scale:6,pos:[0,0,0]},(key,build,pos,size,basis)=>{
   const m=build();
   if(!m.p.length||m.p.length!==m.n.length||!m.n.every(Number.isFinite))throw Error(key);
   for(let i=0;i<m.p.length;i+=3)if(V.len(mountToWorld(m.p.slice(i,i+3),pos,basis,size))>21)throw Error(key);
   parts.push(key);
  });
 }`);
 assert.equal(run('parts.length'),6);
});
