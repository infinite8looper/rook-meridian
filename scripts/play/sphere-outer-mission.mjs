// Fly the four Chapter Thirteen generator pits through the normal Chrome input handlers.
// Run from any directory. The gate combat is complete in the staged pilot's prior system.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {startServer,startChrome,Tab} from '../menu-walk/browser.mjs';
import {giveShip} from './staging.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const {values}=parseArgs({options:{
 route:{type:'string',default:'direct'},renderer:{type:'string',default:'webgl'},
 seed:{type:'string'},out:{type:'string'},help:{type:'boolean'}
}});
if(values.help){
 console.log('node scripts/play/sphere-outer-mission.mjs --route direct|high --renderer webgl|canvas [--seed name] [--out directory]');
 process.exit(0);
}
assert.ok(['direct','high'].includes(values.route),'Choose --route direct or high');
assert.ok(['webgl','canvas'].includes(values.renderer),'Choose --renderer webgl or canvas');
const out=values.out||path.join(root,'dist/review/sphere-outer-mission',values.renderer+'-'+values.route);
await mkdir(out,{recursive:true});

function prepareGatePilot(seed){
 if(seed)Math.random=seeded(seed);
 p=newPilot('classic');
 Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:null,juniperSurvey:1,juniperFerryChart:1,folioMounted:true,
  mission:{source:'story',index:12,step:5,n:0,system:'Omicron Minor',sortieChart:1,evacRevision:1,sphereRevision:1}});
 stationFerry(p.system);spawnLocal();enterFlight();
 expeditionState().phase='open';AudioDeck.setVoice(false);
 return {hull:U.ships.findIndex(s=>s.registry==='Anubis'),gun:U.guns.findIndex(g=>g.registry==="Death's Hand Mk II")};
}
function outfitAtGate(){
 p.credits=100000;
 for(const k of ['armor','shield','reactor','drive'])for(let n=0;n<5;n++)equipAction('upgrade',k);
 p.secondary=U.secondaries.findIndex(s=>s.registry==='Starkiller');
 if(!p.launcherOwned.includes(p.secondary))p.launcherOwned.push(p.secondary);
 p.hardware.mine='standard';p.mines=p.missiles=50;p.bats=p.bots=ship().repairCapacity;
 enterFlight();const gate=evacGate();focusId=gate.id;flight.pos=V.add(gate.pos,[0,0,60]);
 flight.vel=[0,0,0];flight.speed=flight.throttle=0;
 return {ship:ship().name,gun:gun().name,mounts:p.mounts.length,launcher:U.secondaries[p.secondary].name,
  mine:hardwareSpec('mine').name,shield:hardwareSpec('shield').name,upgrades:{...p.up},
  hull:p.hull,charge:p.shield,batteries:p.bats,canisters:p.bots,mines:p.mines,torpedoes:p.missiles};
}

// This controller lives inside the browser so each steering decision reads a single physics state.
// It returns the required keyboard events to the CDP driver and never writes to the pilot or world.
function routeController(route){
 const dt=1/120,order=[0,1,3,2],changes=[],volleys=[],incoming=[],targetCounts=[],keyCounts={};
 const arrival=flight.pos.slice();
 let ticks=0,travel=0,minimumHull=p.hull,minimumShield=p.shield,maxAmbient=0,maxGuard=0;
 let leg=0,phase=route==='high'?'ceiling':'approach',phaseStart=0,lastPack=-1,nextSelection=0;
 let held=[],pending=false;
 const now=()=>ticks*dt;
 const receipt=()=>({seconds:+now().toFixed(3),phase,generator:order[leg]==null?null:order[leg]+1,
  xyz:flight.pos.map(n=>+n.toFixed(3)),metres:Math.round(travel),hull:p.hull,shield:p.shield,batteries:p.bats,
  nanobots:p.bots,mines:p.mines,torpedoes:p.missiles,hulls:outerFeeds.map((_,i)=>expeditionShip('feed'+i)?.health??0),
  ambient:maxAmbient,guards:maxGuard,allies:expeditionShips().filter(e=>!e.expeditionFoe).length,
  mission:expeditionLeg(),missionPhase:expeditionState().phase,mode});
 const change=next=>{phase=next;phaseStart=now();changes.push(receipt())};
 const lastVolley=new Map(),emit=launchBolt,resolve=resolveProjectileContact;
 launchBolt=function(pos,vel,shot){
  const value=emit(pos,vel,shot),e=getE(shot?.source),watch=e?.weaponBank?.targetWatch;
  if(e?.expeditionFoe&&watch&&now()-(lastVolley.get(e.expeditionRole)??-1)>=.45){
   const ships=expeditionShips(),alternatives=ships.filter(a=>!a.expeditionFoe&&!a.docked&&dist(e.pos,a.pos)<5000);
   volleys.push({at:now(),shooter:e.expeditionRole,formation:e.outerRaid!=null?'ambient'+e.outerRaid:'guard'+e.outerGuard,
    slot:e.passSlot,target:shot.victim==null?'pilot':getE(shot.victim)?.expeditionRole||null,watched:watch.role,
    range:dist(e.pos,flight.pos),alternatives:alternatives.map(a=>a.expeditionRole),
    pilotLocks:ships.filter(a=>a.weaponBank?.targetWatch?.role==='pilot').length});
   lastVolley.set(e.expeditionRole,now());
  }
  return value;
 };
 resolveProjectileContact=function(shot,hit){
  const hull=p.hull,shield=p.shield,value=resolve(shot,hit);
  if(hit.player&&(p.hull<hull||p.shield<shield))incoming.push({at:now(),source:getE(shot.source)?.name,
   hull:hull-p.hull,shield:shield-p.shield});
  return value;
 };
 function advance(){
  const previous=flight.pos;
  // Aiming uses the renderer's live cockpit/chase camera between photograph frames.
  if(ticks%6===0)renderer.cam=flightCamera(6*dt);
  updateFlight(dt);ticks++;
  if(outerSphereActive())travel+=dist(flight.pos,previous);
  minimumHull=Math.min(minimumHull,p.hull);minimumShield=Math.min(minimumShield,p.shield);
  if(ticks%120===0){
   const fighters=world.filter(e=>!e.dead&&(e.outerGuard!=null||e.outerRaid!=null));
   const locks=fighters.filter(e=>e.weaponBank?.targetWatch?.role==='pilot');
   maxAmbient=Math.max(maxAmbient,fighters.filter(e=>e.outerRaid!=null).length);
   maxGuard=Math.max(maxGuard,fighters.filter(e=>e.outerGuard!=null).length);
   const friends=expeditionShips().filter(e=>!e.expeditionFoe&&!e.docked);
   targetCounts.push({at:now(),fighters:fighters.length,pilot:locks.length,
    withAlternative:locks.filter(e=>friends.some(a=>dist(e.pos,a.pos)<5000)).length});
  }
 }
 function commands(){
  const hold=[],tap=[];let select=null;
  if(leg<order.length&&!expeditionShip('feed'+order[leg])){
   const role='feed'+order[leg];
   if(!expeditionState().lost.includes(role))throw Error('Missing generator without a destruction receipt: '+role);
   changes.push({...receipt(),event:'generator destroyed',role});leg++;change(leg===order.length?'airlock':'approach');
  }
  if(phase==='airlock'){
   const state=expeditionState(),r=state.outerFlight;
   if(state.phase==='cross'&&!r.dockRequested&&!r.lock&&now()>=nextSelection){
    tap.push('KeyN','F3');nextSelection=now()+1;
   }
  }else{
   const targetIx=order[leg],generator=expeditionShip('feed'+targetIx),[gx,,gz]=generator.pos;
   const x=650*Math.sign(gx),z=760*Math.sign(gz),fire=phase==='fire';
   const destinations={ceiling:[0,8500,0],descent:[0,130,0],approach:[x,leg?-45:280,z],lip:[x,-133,z],fire:generator.pos};
   const radii={ceiling:160,descent:150,approach:120,lip:35};
   const point=destinations[phase],d=dist(point,flight.pos);
   const basis=V.basis(flight.yaw,flight.pitch,flight.roll-(flight.controlBank||0));
   const [yaw,pitch]=pilotAimError(basis,V.sub(point,flight.pos)),error=Math.hypot(yaw,pitch),tol=fire?.012:.018;
   if(yaw>tol)hold.push('ArrowRight');if(yaw< -tol)hold.push('ArrowLeft');
   if(pitch>tol)hold.push('ArrowUp');if(pitch< -tol)hold.push('ArrowDown');
   const cruise=['ceiling','descent','approach'].includes(phase),cruising=flight.cruise||flight.charge>0;
   if(cruise&&d>1350&&error<.23&&!cruising||cruising&&(!cruise||d<800||error>.48))tap.push('KeyC');
   const speed=fire?0:Math.min(ship().speed,d*.8)*(error>.9?0:error>.4?.3:1);
   const throttle=speed/(ship().speed*(1+p.up.drive*.13));
   if(flight.throttle<throttle-.02)hold.push('KeyW');if(flight.throttle>throttle+.02)hold.push('KeyS');
   if(fire){
    const t=now()-phaseStart;hold.push(t%3.6<1.8?'KeyD':'KeyA');
    hold.push(flight.pos[1]<-180?'KeyI':flight.pos[1]>-85?'KeyK':(t+.3)%2.7<1.35?'KeyI':'KeyK');
    if(error<.15)hold.push('KeyJ');
    const threat=route==='direct'||world.some(e=>e.expeditionFoe&&!e.structure&&dist(e.pos,flight.pos)<320);
    if(ticks%120===0&&p.mines&&threat)tap.push('KeyH');
    if(target()?.id!==generator.id&&now()>=nextSelection){select=generator.id;nextSelection=now()+1}
    if(error<.07&&d>490&&target()?.id===generator.id&&flight.missileCD<=0&&p.missiles)tap.push('KeyQ');
   }else if(d<radii[phase])change({ceiling:'descent',descent:'approach',approach:'lip',lip:'fire'}[phase]);
  }
  if(now()>lastPack+.2){
   if(p.hull<maxHull()*.77&&p.bots){tap.push('KeyG');lastPack=now()}
   else if(p.shield<maxShield()*.53&&p.bats){tap.push('KeyF');lastPack=now()}
  }
  const down=hold.filter(k=>!held.includes(k)),up=held.filter(k=>!hold.includes(k));held=hold;
  for(const k of [...down,...tap])keyCounts[k]=(keyCounts[k]||0)+1;
  return {down,up,tap,select};
 }
 return {
  poll(){
   // Each browser-dispatched key takes effect before its corresponding 120 Hz physics step.
   if(pending){advance();pending=false}
   for(let n=0;n<120;n++){
    if(mode!=='flight'||!outerSphereActive()||now()>420)return {done:true,state:receipt()};
    const input=commands();
    if(input.down.length||input.up.length||input.tap.length||input.select!=null){
     pending=true;return {input,phase,leg,state:ticks%600===0?receipt():null};
    }
    advance();
   }
   return {state:receipt()};
  },
  report(){return {arrival,finish:receipt(),minimumHull,minimumShield,keyCounts,changes,volleys,targetCounts,incoming}}
 };
}

async function fly(tab){
 await tab.send('Runtime.enable');await tab.send('Page.enable');
 await tab.send('Emulation.setDeviceMetricsOverride',{width:1000,height:680,deviceScaleFactor:1,mobile:false});
 const disableClock="const normalRAF=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='gameLoop'?0:normalRAF(f);";
 const software="const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k.includes('webgl')?null:get.call(this,k,...args)};";
 await tab.send('Page.addScriptToEvaluateOnNewDocument',{source:disableClock+(values.renderer==='canvas'?software:'')});
 await tab.send('Page.navigate',{url:server.url});
 await tab.waitFor("typeof renderer!=='undefined'&&renderer",30000);
 assert.equal(await tab.evaluate('!!renderer.gl'),values.renderer==='webgl');
 console.log('Staging the completed gate fight');
 const ids=await tab.call(prepareGatePilot,values.seed||null);
 await giveShip({stage:(fn,...args)=>tab.call(fn,...args)},ids.hull,{gun:ids.gun});
 const fit=await tab.call(outfitAtGate);console.log('Departure fit',fit);
 await tab.key('F3');
 const arrival=await tab.call(()=>{
  for(let i=0;i<2500&&p.system==='Omicron Minor'&&mode==='flight';i++)updateFlight(1/120);
  return {system:p.system,role:expeditionLeg(),hulls:outerFeeds.map((_,i)=>expeditionShip('feed'+i)?.health)};
 });
 assert.equal(arrival.role,'sphereBarrier');assert.deepEqual(arrival.hulls,[7500,7500,7500,7500]);
 await tab.evaluate('window.outerTest=('+routeController.toString()+')('+JSON.stringify(values.route)+');true');
 const photo=async label=>{
  await tab.evaluate('renderFlightFrame(.016);updateHUD()');
  await tab.screenshot(path.join(out,label+'.png'),writeFile);
 };
 const keyEvent=(code,type)=>tab.send('Input.dispatchKeyEvent',{type,code,key:code.startsWith('Key')?code.slice(3).toLowerCase():code});
 const tap=async code=>{await keyEvent(code,'keyDown');await keyEvent(code,'keyUp')};
 const cycleLimit=await tab.evaluate('world.length+80');
 await photo('arrival');
 let lastPhase='',lastLogged=-5;
 try{
  for(;;){
   const item=await tab.evaluate('outerTest.poll()');
   if(item.state&&item.state.seconds>=lastLogged+5){lastLogged=item.state.seconds;console.log(JSON.stringify(item.state))}
   if(item.done)break;
   if(!item.input)continue;
   const phase=item.leg+'-'+item.phase;
   if(phase!==lastPhase){lastPhase=phase;await photo(phase)}
   const {up,down,tap:commands,select}=item.input;
   for(const code of up)await keyEvent(code,'keyUp');
   for(const code of down)await keyEvent(code,'keyDown');
   if(select!=null){
    for(let n=0;n<cycleLimit&&await tab.evaluate('target()?.id')!==select;n++)await tap('KeyT');
   }
   for(const code of commands)await tap(code);
  }
 }finally{
  const evidence=await tab.evaluate('outerTest.report()');
  await writeFile(path.join(out,'flight.json'),JSON.stringify({route:values.route,renderer:values.renderer,
   seed:values.seed||null,fit,arrival,...evidence,browserErrors:tab.exceptions},null,2)+'\n');
 }
 const kills=await tab.evaluate("outerTest.report().changes.filter(e=>e.event==='generator destroyed').map(e=>e.role)");
 assert.deepEqual(kills,['feed0','feed1','feed3','feed2']);
 const final=await tab.evaluate('outerTest.report().finish');
 assert.equal(final.mission,'sphereCity',JSON.stringify(final));assert.equal(final.mode,'flight');
 assert.ok(final.hull>0&&final.guards===12);assert.deepEqual(tab.exceptions,[]);
 await photo('entered-city');console.log(JSON.stringify(final));
}

const server=await startServer(root,19760);
let browser;
try{
 browser=await startChrome(19785,process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
 const tab=await Tab.open(browser.endpoint,120000);
 try{await fly(tab)}finally{await tab.close()}
}finally{try{await browser?.close()}finally{await server.close()}}
