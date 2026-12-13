import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function pilot(system){
 const {run}=game();
 run(`arrive('${system}');mountViewer=()=>{};renderer.card=()=>{};
 const rig=()=>world.find(surveyedOreMoor),fit=size=>p.ship=U.ships.findIndex(h=>h.mooring===size);
 const pose=size=>oreTransferPose(rig(),size);
 const hardware=()=>{
  const parts=[];
  visitOreTransfer(rig(),{mesh:(key,build,pos,scale,axes)=>parts.push({key,mesh:build(),pos,axes})},V.basis(rig().yaw));
  return parts;
 };
 const fixture=name=>hardware().find(q=>q.key===name);
 const restore=()=>{save();startPilot('free')};
 const seat=(craft,dir,hull)=>{
  const {seat,length}=freightSocket(hull);
  return mountToWorld(V.add(seat,[0,0,length]),craft.pos,dir,1);
 };`);
 return run;
}
test('Kestrel tank cradles and segmented collar clear the medium freight lock at full extension',()=>{
 const run=pilot('Edinburgh');
 run(`p.ship=U.ships.findIndex(h=>h.registry==='Kestrel Expedition');
 const hull=shipMesh(ship().model),socket=freightSocket(ship()),nose=Landmarks.freightCoupler(socket.length);
 const points=Array.from({length:nose.p.length/3},(_,i)=>nose.p.slice(3*i,3*i+3));
 const outer=contactTree(nose).hi[2];
 p.rep[rig().faction]=0;flight.pos=berthFrame(rig()).exit;focusId=rig().id;keyFlight('F3',{});
 approachFrame(flight.sequence.berthRoute.duration);
 const probe=seat(flight,flight.direction,ship());`);
 // Each tank has 22 weathered jacket panels and two protected livery strips.
 assert.ok(run(`ship().mooring==='medium'&&hull.wearPanelCount>=6*22&&hull.runningLights.length===2&&
   Math.abs(socket.reach-6.655)<1e-5&&Math.abs(outer-socket.length-.04)<1e-5&&
   nose.n.every(Number.isFinite)&&points.every(([x,y,z])=>Math.hypot(x,y)<=1.22001&&z>=-.18001)`));
 assert.ok(run(`dist(probe,fixture('ore transfer head medium').pos)<1e-5&&pose('large').lift===0`));
 run('approachFrame(freightLatchTime/2)');
 assert.ok(run('Math.abs(pose("medium").lock-.5)<1e-5&&dist(probe,seat(flight,flight.direction,ship()))<1e-5'));
});
test('the upper feed is continuous and physical from the pumping cassette to the head during a saved approach',()=>{
 const run=pilot('Edinburgh');
 run(`fit('large');p.rep[rig().faction]=0;flight.pos=berthFrame(rig()).exit;focusId=rig().id;keyFlight('F3',{});
 const head=()=>fixture('ore transfer head large').pos;
 const contact=()=>{const b=berthFrame(rig());return berthSurface(rig(),V.add(b.mouth,V.mul(b.axis,10)),V.mul(b.axis,-1),11)};
 const clear=contact()==null;
 approachFrame(flight.sequence.berthRoute.duration-5.5);const held=head(),height=pose('large').lift;restore();`);
 assert.ok(run(`clear&&height===.5&&dist(held,head())<1e-6&&pose('large').lock===0`));
 assert.ok(run(`const chain=hardware().filter(q=>q.key==='ore feed hose'),base=fixture('ore manifold false').pos;
 const stub=chain.at(-1).pos[1]-base[1];
 chain.length>6&&chain.every((q,i)=>!i||Math.abs(dist(q.pos,chain[i-1].pos)-8)<1e-6)&&stub>8&&stub<=16`));
 run(`approachFrame(5.5);const arrival=flight.pos.slice(),probe=seat(flight,flight.direction,ship());
 const pre=pose('large');approachFrame(freightLatchTime/2);`);
 assert.ok(run(`pre.lock===0&&pre.lift===1&&dist(probe,head())<1e-5&&dist(flight.pos,arrival)<1e-6&&
  Math.abs(pose('large').lock-.5)<1e-6&&contact()&&Math.abs(contact().distance-10.04)<1e-4`));
 run(`approachFrame(.5);doAction('dock:moorWindow');doAction('dock:collarWindow');`);
 assert.ok(run(`lastPortTab==='collarWindow'&&dist(walkerTransferCamera(rig()).eye,probe)<20&&
  pose('large').lock===1&&pose('medium').lock===0&&hardware().filter(q=>q.key==='ore locking shoe'&&
  Math.abs(dist(q.pos,head())-Math.hypot(.75,1.1))<.001).length===6`));
 run(`doAction('launch');approachFrame(freightLatchTime);const unmated=pose('large'),still=dist(flight.pos,arrival);
 approachFrame(3.5);const reeling=head();restore();`);
 assert.ok(run(`unmated.lock===0&&unmated.lift===1&&still<.001&&dist(reeling,head())<1e-6&&
  Math.abs(pose('large').lift-.5)<1e-6&&contact()==null`));
 assert.ok(run("approachFrame(5);mode==='flight'&&pose('large').lift===0"));
});
test('regional haulers expose their bow probe and wait for their own locking stroke before trading',()=>{
 const run=pilot('Tau-31');
 run(`fit('large');const route=cedarFreightSurvey.routes[1],port=rig(),bay=berthFrame(port,{...ship(),mooring:'medium'});
 p.saffronPatrols={system:p.system,next:1,wait:{}};
 let e=createSaffronPatroller(route,route.fleet,0,0,0,2,false,bay.exit.slice());
 e.cedarHaul={job:'transport',from:'Holman Outpost',to:port.name,final:true};e.cargo={};e.vel=[0,0,0];e.patrolLeg=2;flight.pos=V.add(e.pos,[1600,0,0]);
 queueNpcBerth(e,port,true);updateNpcPort(e,.05);
 const old=savedNpcBerth(e);old.duration=old.berthRoute.duration;restoreNpcBerth(e,port,old);
 updateNpcPort(e,e.npcPort.berthRoute.duration+freightLatchTime/2-e.npcPort.age);
 const couplers=[];
 visitNpcEquipment(e,{mesh:(key,build,pos,scale,basis)=>{if(key.startsWith('bow coupler'))couplers.push({pos,basis})}});`);
 assert.ok(run(`couplers.length===1&&e.npcPort.phase==='approach'&&Math.abs(pose('medium').lock-.5)<1e-6&&
  pose('large').lift===0&&dist(mountToWorld([0,0,freightSocket(e).length],couplers[0].pos,couplers[0].basis,1),bay.mouth)<1e-5`));
 assert.ok(run(`updateNpcPort(e,.5);const locked=e.npcPort.phase==='docked'&&pose('medium').lock===1;
 updateNpcPort(e,32);updateNpcPort(e,freightLatchTime);locked&&e.npcPort.phase==='launch'&&pose('medium').lock===0&&dist(e.pos,berthFrame(port,e).inside)<1e-6`));
});
test('a lower claim train can load under an independently locked upper freighter',()=>{
 const run=pilot('Omega-7');
 run(`fit('large');p.port=rig().name;stationPage('market');
 p.claimTraffic={next:1,wait:{}};const train=createClaimTrain(0,0,0,rig().pos.slice(),true);
 const frame=claimFreightFrame(rig(),0,train);train.pos=frame.exit.slice();beginClaimTransfer(train,rig(),0);
 advanceClaimTransfer(train,rig(),train.claimVisit.duration);`);
 assert.ok(run(`pose('large').lock===1&&pose('medium').lock===1&&
 dist(seat(train,V.basis(train.yaw,train.pitch,train.roll),train),frame.mouth)<.001`));
 assert.ok(run(`advanceClaimTransfer(train,rig(),8);advanceClaimTransfer(train,rig(),10);advanceClaimTransfer(train,rig(),freightLatchTime);
 pose('large').lock===1&&pose('medium').lock===0&&dist(train.pos,frame.inside)<.001`));
});
