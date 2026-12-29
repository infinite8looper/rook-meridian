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

test('the survey lighter chooses a steady passage past several pieces of glass before braking range',()=>{
 const {run}=game();
 run(`world=[];
 const lighter={pos:[0,0,0],vel:[0,0,180],r:19},north=[0,0,1];
 const field=[[0,0,580,60],[155,0,680,90],[-120,40,830,100]].map(([x,y,z,r])=>
  add('rock','Glass',[x,y,z],{r,juniperCell:'cell'}));
 const pick=()=>liftGlassCourse(lighter,north,9000),course=pick();
 const coast=V.mul(lighter.vel,.42);`);
 assert.ok(run('course[2]>.85&&course[2]<1&&Math.abs(V.len(course)-1)<1e-8'));
 assert.ok(run('field.every(e=>raySphere(coast,course,e.pos,e.r+lighter.r+64)===null)'));
 assert.ok(run('lighter.pos[2]+=10;pick()===course'));
 assert.ok(run('liftGlassCourse(lighter,north,300)===north'));
 assert.ok(run('field.forEach(e=>e.dead=true);lighter.pos[2]+=40;pick()===north'));
});
test('an obstructed survey does not disable the near-field helm or the escort wait',()=>{
 const {run}=game();
 run(`world=[];p.system='Omicron Minor';p.juniperSurvey=1;
 const state={phase:'run',liftRun:{relief:true}};
 p.mission={expeditionState:state};
 const lighter=add('traffic','Survey lighter',[0,0,0],{r:19,scale:8,evacTransport:true,
  yaw:0,pitch:0,vel:[0,0,78],cruise:true});
 const obstacle=add('rock','Glass',[55,0,100],{r:60,juniperCell:'cell'});
 const port=add('station',ferryName,[0,0,4000],{r:120,carrier:true,scale:80,yaw:Math.PI});
 flight.pos=[0,0,-980];moveLiftShip(lighter,state,1/30);`);
 assert.ok(run('state.liftRun.waitForEscort&&lighter.cruiseDisabled>0&&!lighter.cruise&&lighter.vel[0]<0'));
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

test('Juniper glass stays around Quill when the pilot breaks away and rejoins',()=>{
 const {run}=game();
 run(`world=[];p.system='Omicron Minor';p.juniperSurvey=1;
 const pos=[28566,-1844,16102],rock='Juniper glass/71,-5,40/4';
 const s={phase:'run',liftRun:{glassSurvey:true},ships:{}};
 p.mission={expeditionState:s};
 flight.pos=V.add(pos,[-3900,0,0]);
 const lighter=add('traffic','Survey lighter',V.add(pos,[0,0,410]),{expeditionRole:'lighter',evacTransport:true,r:19});
 const stones=()=>world.filter(e=>e.juniperCell),findRock=()=>stones().find(e=>e.spireStone===rock);
 updateJuniperRocks();const first=findRock()`);
 assert.ok(run('first&&dist(first.pos,flight.pos)>3500'));
 assert.ok(run('flight.pos=pos;updateJuniperRocks();findRock()===first&&new Set(stones().map(e=>e.spireStone)).size===stones().length'));
 assert.ok(run('lighter.pos=flight.pos=V.add(pos,[5000,0,0]);updateJuniperRocks();!findRock()'));
});

test('an old save with a fragment streamed into Quill’s hull recovers in place',()=>{
 const {run}=game();
 run(`world=[];p.system='Omicron Minor';p.juniperSurvey=1;
 const pos=[28566.114,-1843.638,16102.327],rock='Juniper glass/71,-5,40/4';
 const state={phase:'run',liftRun:{relief:true},ships:{lighter:{pos}}};
 p.mission={expeditionState:state};
 flight.pos=[28511,-1768,16096];updateJuniperRocks();
 const lighter=add('traffic','Survey lighter',pos.slice(),{expeditionRole:'lighter',evacTransport:true,r:19,scale:8,
  model:Models.shipIndex('Armored Transport'),yaw:.833,pitch:-.829,vel:[0,0,0],mission:true});
 const ferry=add('station',ferryName,[42078,-1800,5357],{r:152.76,carrier:true,scale:80});
 updateJuniperRocks();`);
 assert.ok(run('!world.some(e=>e.spireStone===rock)&&world.some(e=>e.juniperCell&&dist(e.pos,pos)<170)'));
 assert.ok(run('for(let i=0;i<60;i++)moveLiftShip(lighter,state,1/30);dist(lighter.pos,pos)>25'));
});
