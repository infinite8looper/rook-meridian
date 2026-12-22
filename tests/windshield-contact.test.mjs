import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function flightWithPod(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:1,system:'Colorado',redMesaSurvey:1,brasswaterSurvey:1,
   mission:{source:'story',index:1,step:3,n:0,system:'Colorado',ashbyRevision:8,
    hunt:{phase:'chase',time:0,chaseTime:0,leg:0,navy:true,ships:{},down:['guard0','guard1','guard2','guard3']}}});
  spawnLocal();enterFlight();const prisoner=huntShip('ashby');prisoner.cruiseDisabled=1;flyAshby(prisoner,.05);
  prisoner.shield=0;hurt(prisoner,prisoner.maxHealth);const pod=obj(),escort=add('traffic','Recovery tender',V.add(pod.pos,[150,0,200]),{model:0,r:8,health:150});
  flight.pos=V.sub(pod.pos,[45,20,300]);focusId=escort.id;pilotCommand('wing');
  ui.getBoundingClientRect=()=>({left:0,top:0,width:1280,height:800});
  renderer.project=pos=>pos===pod.pos?{x:.62,y:.41,z:300}:{x:.1,y:.1,z:-2};
  const onPod={clientX:.62*1280,clientY:.41*800},empty={clientX:120,clientY:80};`);
 return run;
}

test('large cockpit displays keep the shell, its glass and the contact picker in register',()=>{
 const run=flightWithPod();
 run(`const plate={width:2800,height:1600,left:-1420,top:-815,roll:.07};
  const ink=projectorLayout(2560,1440,plate);
  flight.view='cockpit';overlay.clientWidth=2560;overlay.clientHeight=1440;pod.r=1;
  renderer.lens=[1,1]`);
 assert.equal(run('ink.h'),900);
 assert.ok(run('ink.frame.width/ink.w===plate.width/2560&&ink.frame.top/ink.h===plate.top/1440&&ink.frame.roll===plate.roll'));
 assert.equal(run('projectorLayout(390,844,plate)'),null);
 assert.equal(run('projectorLayout(1440,900,plate)'),null);
 assert.equal(run('projectorScale(3840,2160)*2160'),900);
 assert.ok(run('pickUnderPointer(.62+30/2560,.41,true)===pod'));
 assert.equal(run('pickUnderPointer(.62+40/2560,.41,true)'),null);
 assert.equal(run("flight.view='chase';pickUnderPointer(.62+30/2560,.41,true)"),null);
});

test('picking a prisoner on the windshield preserves the escort maneuver and fires no shot',()=>{
 const run=flightWithPod();
 run(`touchShot={x:0,y:0,expires:simTime+.4};consoleCommand('pickcontact');
  const armed=flight.pickingContact&&!touchShot&&consoleMarkup('').includes('cancelpick');
  queueTouchShot(empty);const missed=flight.pickingContact&&target()===escort&&!touchShot;
  queueTouchShot(onPod);const picked=target()===pod&&!flight.pickingContact&&!touchShot;
  const shots=bolts.filter(b=>b.who==='player').length;`);
 assert.deepEqual(Array.from(run("[armed,missed,picked,flight.auto===escort.id,flight.autoMode]")),[true,true,true,true,"formation"]);
 run('updateFlight(1/120)');
 assert.ok(run("pod.health===37.5&&bolts.filter(b=>b.who==='player').length===shots"));
 run('queueTouchShot(onPod)');
 assert.ok(run('!!touchShot'));
});

test('canceling the pick or leaving flight restores the ordinary trigger tap',()=>{
 const run=flightWithPod();
 run("consoleCommand('pickcontact');consoleCommand('cancelpick');const canceled=!flight.pickingContact&&target()===escort&&!touchShot;queueTouchShot(onPod)");
 assert.ok(run('canceled&&!!touchShot'));
 run("consoleCommand('pickcontact');releaseInputs()");
 assert.ok(run("!flight.pickingContact&&!touchShot&&consoleMarkup('').includes('console:Helm')"));
});

test('the cockpit fits each lock axis to the live hull and keeps a readable marker near the eye',()=>{
 const {run}=game();
 run(`const freighter={kind:'traffic',pos:[0,0,100],id:2001};
  renderer.cam={eye:[0,0,0],basis:V.basis()};renderer.lens=[1,1];renderer.project=SpaceRenderer.prototype.project;
  const mesh={p:[-2,1,-9,2,-1,-9,-2,-1,9,2,1,9]};
  const pose=(yaw,roll=0)=>{
   const shape={mesh,scale:[1,1,1],basis:V.basis(yaw,0,roll)};
   renderer.projectorContacts=new Map([[freighter,shape]]);
   const result=shipLockExtent(freighter,400,300,800,600,47);
   if(projectedHullRows(freighter,shape)!==shape.rows)throw Error('Duplicated hull projection');
   return result;
  };
  const endOn=pose(0),broadside=pose(Math.PI/2),rolled=pose(0,Math.PI/2)`);
 assert.ok(run('broadside[0]>2*endOn[0]&&broadside[1]<13&&rolled[1]>endOn[1]'));
 assert.ok(run('freighter.pos[2]=5;pose(0).every(n=>n===47)'));
 assert.ok(run("freighter.kind='station';shipLockExtent(freighter,400,300,800,600,28).every(n=>n===28)"));
 assert.ok(run("freighter.kind='escort';renderer.projectorContacts=null;shipLockExtent(freighter,400,300,800,600,17).every(n=>n===17)"));
});

test('the tracked ship leaves no old wire or duplicate caption in a slow scan',()=>{
 const {run}=game();
 run(`flight.pos=[0,0,0];renderer.cam={eye:flight.pos,basis:V.basis()};renderer.lens=[1,1];renderer.project=SpaceRenderer.prototype.project;
  const mail=add('traffic','Packet',[0,0,200],{mission:true,r:10,model:7,scale:4});
  world=[mail];focusId=mail.id;objectiveId=null;
  const names=new Set([mail.id]);
  const shape=()=>({mesh:{p:[0,0,-1,1,0,1,0,1,1]},basis:V.basis(),radius:10,scale:[4,4,4]});
  renderer.projectorContacts=new Map([[mail,shape()]]);
  const trace=pass=>{
   const strokes=[],labels=[];
   const g=new Proxy({moveTo(x,y){strokes.push(x)},fillText(text){labels.push(text)}},{get(o,k){return o[k]??(()=>{})}});
   drawProjectorContacts(g,800,600,()=>1,{contact:q=>[q.x*800,q.y*600]},g,names,null,pass);
   return {strokes,labels};
  };
  const picked=projectorTrackedHull(names),scan=trace({omit:picked}),first=trace({only:picked});
  mail.pos[0]=20;renderer.projectorContacts.set(mail,shape());const next=trace({only:picked})`);
 assert.ok(run('picked===mail&&projectorTrackedHull(new Set())===null'));
 assert.ok(run('!scan.strokes.length&&!scan.labels.length&&first.strokes.length&&!first.labels.length'));
 assert.ok(run('next.strokes[0]>first.strokes[0]+30&&!next.labels.length'));
 run("world.push({kind:'planet',id:700003,pos:[10,0,100],r:30,name:'Intervening moon'})");
 assert.ok(run('trace({only:picked}).strokes.length===0'));
 assert.ok(run('focusId=null;projectorTrackedHull(names)===null'));
});

test('the first sweep fits one visible hull at a time and stamps the same captions without wire strokes',()=>{
 const {run}=game();
 run(`flight.pos=[0,0,0];renderer.cam={eye:flight.pos,basis:V.basis()};renderer.lens=[1,1];renderer.project=SpaceRenderer.prototype.project;
 const fleet=[[-50,0,-200],[0,20,200],[40,-50,200]].map((pos,i)=>add('traffic','Packet '+i,pos,{mission:true,r:10,model:7,scale:4}));
 world=fleet;focusId=fleet[1].id;objectiveId=null;
 const shapes=fleet.map(()=>({mesh:{p:[0,0,-1,1,0,1,0,1,1]},basis:V.basis(),radius:10,scale:[4,4,4]}));
 renderer.projectorContacts=new Map(fleet.map((e,i)=>[e,shapes[i]]));
 const prepared=()=>shapes.map(s=>Number(projectorHullSections.has(s.mesh))).join('');
 const shot=captionsOnly=>{
  const text=[],lines=[],make=log=>new Proxy({
   measureText:()=>({width:85}),fillText:value=>text.push(value),stroke:()=>log.push('stroke'),strokeRect:()=>log.push('rect')
  },{get:(o,k)=>o[k]??(()=>{})});
  drawProjectorContacts(make(lines),800,600,()=>1,{contact:q=>[q.x*800,q.y*600]},make([]),new Set(),null,{captionsOnly});
  return [text.join('|'),lines.length];
 };
 prepareNextProjectorHull(800,600)`);
 assert.equal(run('prepared()'),'010');
 assert.equal(run('prepareNextProjectorHull(800,600);prepared()'),'011');
 assert.ok(run('shapes.every(s=>!s.rows)'));
 run('const labels=shot(true),complete=shot(false)');
 assert.match(run('labels[0]'),/Packet 1/);
 assert.ok(run('labels[0]===complete[0]&&!labels[1]&&complete[1]>0'));
});

test('an idle race frame keeps its contour but yields the caption to the live course or a manual lock',()=>{
 const {run}=game();
 run(`flight.pos=[0,0,0];renderer.cam={eye:flight.pos,basis:V.basis()};renderer.lens=[1,1];
  renderer.project=SpaceRenderer.prototype.project;
  const other=add('ring','Other circuit',[0,0,450],{r:60,scale:60,wagerGate:1});
  world=[other];objectiveId=focusId=null;
  const scanGate=()=>{
   const labels=[];let segments=0;
   const g=new Proxy({lineTo(){segments++},fillText(text){labels.push(text)},measureText(){return {width:120}}},
    {get(o,k){return o[k]??(()=>{})}});
   drawProjectorContacts(g,800,600,()=>1,{contact:q=>[q.x*800,q.y*600]},g,new Set());
   return {segments,labels};
  };
  const idleGate=scanGate();focusId=other.id;const chosenGate=scanGate();
  focusId=null;wagerFrameSignal=()=>'next';const upcomingGate=scanGate();`);
 assert.ok(run('idleGate.segments>30&&!idleGate.labels.length'));
 assert.ok(run("chosenGate.labels.length===1&&upcomingGate.labels.length===1&&chosenGate.labels[0].includes('Other circuit')"));
});
