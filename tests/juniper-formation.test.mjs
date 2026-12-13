import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Slate’s count stays separate from Alpha’s order and Otto signs only after he replies',()=>{
 const {run}=game();
 const board=key=>run("ferryWatchBoard('"+key+"')");
 assert.equal(board('board').split('<i></i>').length,7);
 assert.doesNotMatch(board('board'),/Launch order|evac:flip|Bomber/);
 assert.match(board('alpha'),/evac:flip/);
 assert.match(board('ask'),/awaiting reply/);
 assert.doesNotMatch(board('ask'),/signed on/);
 assert.match(board('answer'),/signed on/);
});

test('the escort holds a moving quarter, charging alongside the lighter before cruise',()=>{
 const {run}=game();
 run(`world=[];hazardZones=[];flight.pos=[-32,18,-86];updateEnvironment(0);
 const lighter=add('traffic','Survey lighter',[0,0,0],{r:19,scale:8,evacTransport:true,mission:true,
  yaw:0,pitch:0,vel:[0,0,78],cruiseCharge:.1});
 Object.assign(flight,{yaw:0,pitch:0,roll:0,direction:V.basis(0,0),vel:[0,0,78],speed:78,auto:lighter.id,autoMode:'formation'});
 updateFlight(1/60);`);
 assert.ok(run('flight.charge>0&&flight.auto===lighter.id&&V.dot(flight.direction[2],[0,0,1])>.999'));
 run(`lighter.cruiseCharge=0;lighter.cruise=false;updateFlight(1/60)`);
 assert.ok(run('!flight.charge&&!flight.cruise'));
});

test('the lighter skirts fragments on either side without turning back into the escort',()=>{
 const {run}=game();
 run(`world=[];const lighter={evacTransport:true,pos:[0,0,0],r:19};
 const rock=add('rock','Glass',[60,0,175],{r:45});
 const course=x=>{rock.pos[0]=x;return npcSceneryDetour(lighter,{},[0,0,1],800)}`);
 assert.ok(run('course(60)[0]<0&&course(-60)[0]>0&&course(60)[2]>.75&&course(-60)[2]>.75&&!course(105)'));
});

test('Slate’s pair of lamps marks the stern on approach and the fittings stay clear of the landing path',()=>{
 const {run}=game();
 run(`const port={id:99,name:ferryName,kind:'station',carrier:true,scale:80,r:180,pos:[315,44,831],yaw:1,pitch:.1,roll:.5};
 const bay=berthFrame(port),lamps=[],drawn=[];
 const sample=d=>renderBerth(port,{
  cam:{eye:V.add(bay.mouth,V.mul(bay.axis,d))},
  mesh:key=>drawn.push(key),
  glow:(pos,c)=>{if(c==='#fff9e5')lamps.push(pos)}
 },0);
 sample(700);`);
 assert.ok(run("lamps.length===2&&Math.abs(dist(...lamps)-24*bay.scale)<.01&&!drawn.includes('night-ferry-stern')"));
 run("sample(-5);const relief=Landmarks.sternFittings()");
 assert.ok(run("lamps.length===2&&drawn.includes('night-ferry-stern')&&relief===Landmarks.sternFittings()"));
 assert.ok(run(`relief.p.every(Number.isFinite)&&relief.n.every(Number.isFinite)&&
  !orientedMeshContact(relief,[0,0,0],V.basis(),1,[0,0,10],[0,0,-1],40)`));
});
