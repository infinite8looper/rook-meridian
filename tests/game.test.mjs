import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function game(){
 const nodes=new Map(),noop=()=>{},pen=new Proxy({},{get:()=>noop,set:()=>true});
 function node(){return {style:{setProperty:noop},classList:{add:noop,remove:noop,contains:()=>false},innerHTML:'',textContent:'',clientWidth:1280,clientHeight:800,width:1280,height:800,isConnected:true,addEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>node(),querySelectorAll:()=>[],getContext:()=>pen,remove:noop};}
 const document={baseURI:'http://localhost/',querySelector:s=>{if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)},querySelectorAll:()=>[],getElementById:s=>document.querySelector('#'+s),documentElement:node(),body:node(),createElement:()=>node(),addEventListener:noop,hidden:false};
 const context=vm.createContext({console,URL,document,localStorage:{getItem:()=>null,setItem:noop},navigator:{getGamepads:()=>[]},Image:class{complete=false},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,devicePixelRatio:1});
 const html=fs.readFileSync('index.html','utf8');
 for(const [,path] of html.matchAll(/<script src="([^"]+)"/g)){
  let code=fs.readFileSync(path,'utf8');if(path.endsWith('/input.js'))code=code.slice(0,code.indexOf('try{renderer=new SpaceRenderer'));
  vm.runInContext(code,context,{filename:path});
 }
 const run=code=>vm.runInContext(code,context);
 run(`AudioDeck={setSystem(){},speak(){},cue(){},stopVoice(){},setVolume(){},setMusic(){},setVoice(){}};
 showHUD=()=>{};updateHUD=()=>{};notify=()=>{};save=()=>{};
 p=newPilot('free');spawnLocal();enterFlight();
 renderer={cam:{eye:[0,5,-15],basis:V.basis(),fov:1.05},lens:[1,.6],canvas:{},project(q){return {x:.5+q[0]/2000,y:.5-q[1]/2000,z:q[2]+15}},cache:new Map(),begin(c){this.cam=c},mesh(){},glow(){},card(){throw Error('World billboard used')},finish(){}};`);
 return run;
}
const finite='flight.pos.every(Number.isFinite)&&flight.vel.every(Number.isFinite)&&Number.isFinite(flight.speed)';
test('keyboard-only flight remains finite across 30/60/144 Hz',()=>{for(const hz of [30,60,144]){const run=game();run(`keys.add('KeyW');for(let i=0;i<${hz*10};i++)updateFlight(1/${hz});`);assert.equal(run(finite),true);assert.ok(run('flight.speed')>50);}});
test('every system can spawn and simulate',()=>{const run=game();assert.equal(run(`systems.every(s=>{p.system=s.name;p.mission=null;spawnLocal();for(let i=0;i<10;i++)updateFlight(1/120);return ${finite}})`),true);});
test('docking begins exactly at current position and camera, completes once',()=>{const run=game();run(`let port=world.find(e=>e.kind==='station');flight.pos=V.add(port.pos,[0,0,-fieldRange(port)+1]);flight.yaw=.2;flight.cam=[1,2,3];let initial=flight.pos.slice(),calls=0;stationTransition('dock',port,()=>{calls++;mode='station'});approachFrame(0);`);assert.ok(run('dist(initial,flight.pos)')<1e-10);assert.equal(run('renderer.cam.eye.join()'),'0,5,-15');run('for(let i=0;i<300;i++)approachFrame(1/60);finishApproach();');assert.equal(run('calls'),1);assert.equal(run('mode'),'station');assert.equal(run(finite),true);});
test('launch and skipped launch do not reposition at handoff',()=>{for(const skip of [true,false]){const run=game();run(`let port=world.find(e=>e.kind==='station');p.port=port.name;mode='station';let endpoint;stationTransition('launch',port,()=>{endpoint=flight.pos.slice();finishLaunch()});`);run(skip?'finishApproach()':'for(let i=0;i<240;i++)approachFrame(1/60)');assert.equal(run('mode'),'flight');assert.ok(run('dist(endpoint,flight.pos)')<1e-10);assert.equal(run('p.port'),null);assert.ok(run('V.dot(flight.direction[2],V.sub(flight.pos,port.pos))')>0);}});
test('autopilot docks without continuing a flight physics step after transition',()=>{const run=game();run(`let port=world.find(e=>e.kind==='station');maneuver('dock',port);for(let i=0;i<120*60&&mode==='flight';i++)updateFlight(1/120)`);assert.equal(run('mode'),'approach');assert.equal(run(finite),true);});
test('world never substitutes portraits for meshes',()=>{const run=game();run(`Art.image=()=>({width:512,height:512});for(const z of [-10000,-1000,-100,0,1000])renderWorld({eye:[0,20,z],basis:V.basis(),fov:1.05});`);});
test('cruise suppresses both primary and secondary weapons',()=>{const run=game();run(`let e=makeEnemy(forwardPoint(100));focusId=e.id;flight.cruise=true;let ammo=p.missiles;firePrimary();secondary()`);assert.equal(run('bolts.length'),0);assert.equal(run('p.missiles===ammo'),true);});
test('pause releases analog motion and fire',()=>{const run=game();run(`Object.assign(stick,{strafe:1,lift:-1,x:.8,y:.7,throttle:1,fire:true,boost:true});releaseInputs()`);assert.equal(run('Object.values(stick).some(v=>typeof v==="number"&&v!==0)'),false);assert.equal(run('stick.fire||stick.boost'),false);});
test('all eight contract types generate coherent objectives',()=>{const run=game();assert.equal(run(`(()=>{p.port=world[0].name;let kinds=new Set();for(boardSeed=0;boardSeed<100;boardSeed++)for(const job of jobs()){if(!job.title||!job.brief||!job.steps.length||!job.steps.every(s=>s.kind&&s.text))return false;kinds.add(job.kind)}return kinds.size===8})()`),true);});
test('accepting a dockside contract launches through the departure sequence',()=>{const run=game();run(`p.port=world[0].name;mode='station';startMission('job',0,jobs()[0]);`);assert.equal(run('mode'),'approach');assert.equal(run('flight.sequence.kind'),'launch');run('finishApproach()');assert.equal(run('mode'),'flight');assert.equal(run('p.port'),null);});
test('expansion stock is available and old alien weapon identities are preserved',()=>{const run=game();assert.ok(run('dealerStock("ship").some(i=>U.ships[i].expansion)'));assert.ok(run('dealerStock("gun").some(i=>U.guns[i].expansion)'));run(`let alien=makeEnemy(forwardPoint(100),true,0,{enemyName:'Nomad fighter'});`);assert.equal(run('U.guns[alien.gunIndex].kind'),'nomad');});
test('trade lane can be disengaged without teleporting',()=>{const run=game();run(`let lane=world.find(e=>e.kind==='lane');transitStart(lane);updateTransit(1);let before=flight.pos.slice();manualFlight()`);assert.equal(run('transit'),null);assert.ok(run('dist(before,flight.pos)')<1e-10);assert.equal(run(finite),true);});
test('solid bodies do not intersect in generated systems',()=>{const run=game();assert.equal(run(`systems.every(s=>{p.system=s.name;spawnLocal();const solids=world.filter(e=>['planet','station','rock'].includes(e.kind));return solids.every((e,i)=>solids.slice(i+1).every(o=>dist(e.pos,o.pos)>=e.r+o.r))})`),true);});
test('display aliases keep canonical navigation and saves intact',()=>{const run=game();assert.equal(run('DisplayNames.text("New York / Liberty")'),'Meridian / Concord');assert.equal(run('p.system'),'New York');assert.equal(run('systemPath("New York","California").length>1'),true);});
test('cursor movement alone does not steer; left drag does',()=>{const run=game();run(`mouse.inside=true;mouse.x=.8;let initialYaw=flight.yaw;updateFlight(.1)`);assert.equal(run('flight.yaw'),run('initialYaw'));run('mouse.steer=true;updateFlight(.1)');assert.notEqual(run('flight.yaw'),run('initialYaw'));});
test('survey contract requires all three scans before its return objective',()=>{const run=game();run(`p.mission={source:'job',index:0,step:0,n:0,system:p.system,def:{title:'Test sweep',reward:1000,steps:[{kind:'scan',count:3,text:'Scan three'},{kind:'dock',targetName:world[0].name,text:'Return'}]}};buildStage(false);for(let i=0;i<2;i++){flight.pos=obj().pos.slice();interact(obj())}`);assert.equal(run('p.mission.step'),0);assert.equal(run('p.mission.n'),2);run('flight.pos=obj().pos.slice();interact(obj())');assert.equal(run('p.mission.step'),1);assert.equal(run('obj().kind'),'station');});
