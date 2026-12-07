// Start at the cleared outer airlock, fly the interior and launch from Hearth after settlement.
// node scripts/play/sphere-city-mission.mjs --renderer webgl|canvas [--seed name] [--out directory]
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {startServer,startChrome,Tab} from '../menu-walk/browser.mjs';
import {giveShip,giveAmmo} from './staging.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const {values}=parseArgs({options:{renderer:{type:'string',default:'webgl'},seed:{type:'string',default:'city-campaign'},out:{type:'string'},help:{type:'boolean'}}});
if(values.help){console.log('node scripts/play/sphere-city-mission.mjs --renderer webgl|canvas [--seed name] [--out directory]');process.exit(0)}
assert.ok(['webgl','canvas'].includes(values.renderer));
const out=values.out||path.join(root,'dist/review/sphere-city-mission',values.renderer);
await mkdir(out,{recursive:true});

function clearedAirlock(seed){
 Math.random=seeded(seed);
 p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Minor',port:'Toledo',rank:20});
 spawnLocal();startMission('story',12,{signed:true});Object.assign(p,{system:'Omicron Major',port:null,folioMounted:true,cellCustody:'Rook'});
 const wing=Object.fromEntries(sortiePairs.flatMap((_,g)=>[0,1].map(i=>['sortie'+g+'-'+i,{}])));
 Object.assign(p.mission,{step:6,system:p.system,sphereRevision:1,evacRevision:1,sphereWing:wing});delete p.mission.evacLine;
 const s=expeditionState();s.phase='cross';s.aligned=true;s.lost=['feed0','feed1','feed2','feed3'];
 Object.assign(s.outerFlight,{cutAt:0,disabled:4,clock:180});
 spawnLocal();enterFlight();AudioDeck.setVoice(false);
 return {ship:U.ships.findIndex(h=>h.registry==='Anubis'),gun:U.guns.findIndex(g=>g.registry==="Death's Hand Mk II"),
  launcher:U.secondaries.findIndex(e=>e.registry==='Starkiller')};
}
function readyToEnter(){
 p.credits=100000;
 for(const item of ['armor','shield','reactor','drive'])for(let n=0;n<5;n++)equipAction('upgrade',item);
 enterFlight();flight.pos=[0,310,0];flight.throttle=flight.speed=0;flight.vel=[0,0,0];
 focusId=world.find(e=>e.spherePart==='outerAirlock').id;
 return {ship:ship().name,guns:p.mounts.map(i=>U.guns[i].registry),torpedo:U.secondaries[p.secondary].registry,
  hull:p.hull,shield:p.shield,upgrades:{...p.up},batteries:p.bats,nanobots:p.bots,torpedoes:p.missiles,mines:p.mines,difficulty:prefs.difficulty};
}

// Browser-side observer and helm. All pilot movement, firing and repairs are dispatched as real keys.
function cityHelm(){
 const dt=1/120,order=[3,2],events=[],counts={},platformShots={},pilotHits={},film=[],minimum={hull:p.hull,shield:p.shield};
 let held=[],ticks=0,pending=false,leg=0,stage='approach',stageStamp=0,travel=0,fighters=0,nextPack=0,nextSelect=0;
 const clock=()=>ticks*dt,shipRole=i=>expeditionShip('crystal'+i);
 const state=()=>p.mission?.expeditionState;
 const summarize=()=>({seconds:+clock().toFixed(3),stage,mode,phase:state()?.phase||null,system:p.system,port:p.port,
  xyz:flight.pos.map(n=>+n.toFixed(2)),metres:Math.round(travel),hull:p.hull,shield:p.shield,torpedoes:p.missiles,
  batteries:p.bats,nanobots:p.bots,mines:p.mines,fighters,lost:state()?.lost?.filter(k=>/^crystal/.test(k))||[],
  field:world.some(e=>e.spherePart==='cityField'),crystals:innerCrystals.map((_,i)=>shipRole(i)?.health??0)});
 const setStage=value=>{stage=value;stageStamp=clock();events.push(summarize())};
 const emit=launchBolt,impact=resolveProjectileContact;
 launchBolt=function(pos,vel,shot){const result=emit(pos,vel,shot),e=getE(shot?.source);
  if(e?.cityGun!=null)platformShots[e.expeditionRole]=(platformShots[e.expeditionRole]||0)+1;return result};
 resolveProjectileContact=function(shot,contact){const oldHull=p.hull,oldShield=p.shield,e=getE(shot.source),result=impact(shot,contact);
  if(contact.player&&(oldHull>p.hull||oldShield>p.shield)){const role=e?.expeditionRole||'other';pilotHits[role]=(pilotHits[role]||0)+1}
  return result};
 events.push(summarize());
 function advance(){
  const pos=flight.pos.slice(),combat=innerSphereActive()&&!activeSphereFilm();
  if(combat&&ticks%6===0)renderer.cam=flightCamera(6*dt);
  updateFlight(dt);ticks++;
  if(combat&&mode==='flight')travel+=dist(pos,flight.pos);
  minimum.hull=Math.min(minimum.hull,p.hull);minimum.shield=Math.min(minimum.shield,p.shield);
  if(ticks%120===0)fighters=Math.max(fighters,world.filter(e=>!e.dead&&e.innerRaid!=null).length);
 }
 function commands(){
  const keys=[],tap=[];let select=null;
  if(leg<order.length&&!shipRole(order[leg])){
   const role='crystal'+order[leg];if(!state()?.lost.includes(role))throw Error('Lost contact without a destruction receipt: '+role);
   events.push({...summarize(),event:'destroyed',role});leg++;setStage(leg===order.length?'await-film':'approach');
  }
  if(leg<order.length){
   const core=shipRole(order[leg]),fire=stage==='attack',destination=fire?core.pos:V.add(core.pos,[-260,480,-220]);
   const delta=V.sub(destination,flight.pos),d=V.len(delta),basis=V.basis(flight.yaw,flight.pitch,flight.roll-(flight.controlBank||0));
   const [yaw,pitch]=pilotAimError(basis,delta),error=Math.hypot(yaw,pitch),tolerance=fire?.012:.018;
   if(yaw>tolerance)keys.push('ArrowRight');if(yaw< -tolerance)keys.push('ArrowLeft');
   if(pitch>tolerance)keys.push('ArrowUp');if(pitch< -tolerance)keys.push('ArrowDown');
   const cruising=flight.cruise||flight.charge>0;
   if(!fire&&d>1600&&error<.23&&!cruising||cruising&&(fire||d<850||error>.5))tap.push('KeyC');
   const speed=fire?0:Math.min(ship().speed,d*.78)*(error>.9?0:error>.4?.3:1);
   const throttle=speed/(ship().speed*(1+p.up.drive*.13));
   if(flight.throttle<throttle-.02)keys.push('KeyW');if(flight.throttle>throttle+.02)keys.push('KeyS');
   if(fire){
    const elapsed=clock()-stageStamp;keys.push(elapsed%3.6<1.8?'KeyD':'KeyA');
    if(error<.15)keys.push('KeyJ');
    if(target()?.id!==core.id&&clock()>=nextSelect){select=core.id;nextSelect=clock()+1}
    if(error<.075&&d>490&&target()?.id===core.id&&flight.missileCD<=0&&p.missiles)tap.push('KeyQ');
    if(ticks%120===0&&p.mines&&world.some(e=>e.innerRaid!=null&&dist(e.pos,flight.pos)<500))tap.push('KeyH');
   }else if(d<55)setStage('attack');
  }
  if(clock()>=nextPack){
   if(p.hull<maxHull()*.77&&p.bots){tap.push('KeyG');nextPack=clock()+.2}
   else if(p.shield<maxShield()*.53&&p.bats){tap.push('KeyF');nextPack=clock()+.2}
  }
  const down=keys.filter(k=>!held.includes(k)),up=held.filter(k=>!keys.includes(k));held=keys;
  for(const key of [...down,...tap])counts[key]=(counts[key]||0)+1;
  return {up,down,tap,select};
 }
 return {poll(){
  if(pending){advance();pending=false}
  for(let i=0;i<120;i++){
   if(mode!=='flight'||clock()>420)return {done:true,summary:summarize()};
   const director=activeSphereFilm();
   if(director){
    if(stage!=='film'){setStage('film');return {photo:'portal-film'}}
    const shot=sphereFilmCamera(director.age).shot;
    if(shot!==film.at(-1)?.shot){
     film.push({shot,age:director.age,seconds:clock(),custody:p.cellCustody});
     if(film.length===9)return {photo:'last-camera'};
    }
   }
   const n=events.length,input=commands();
   if(input.up.length||input.down.length||input.tap.length||input.select!=null){pending=true;return {input,photo:n!==events.length?leg+'-'+stage:null}}
   if(n!==events.length)return {photo:leg+'-'+stage};
   advance();
  }
  return {summary:summarize()};
 },report(){return {events,finish:summarize(),film,minimum,counts,platformShots,pilotHits}}};
}

async function clickAction(tab,action){
 const point=await tab.call(action=>{
  const control=document.querySelector('[data-action="'+action+'"]');if(!control)return null;
  control.scrollIntoView({block:'center'});const r=control.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];
 },action);
 assert.ok(point,'Missing action '+action);await tab.clickAt(...point);
}
async function flight(tab){
 await tab.send('Runtime.enable');await tab.send('Page.enable');
 await tab.send('Emulation.setDeviceMetricsOverride',{width:1000,height:680,deviceScaleFactor:1,mobile:false});
 const clock="const normalRAF=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='gameLoop'?0:normalRAF(f);";
 const canvas="const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k.includes('webgl')?null:get.call(this,k,...args)};";
 await tab.send('Page.addScriptToEvaluateOnNewDocument',{source:clock+(values.renderer==='canvas'?canvas:'')});
 await tab.send('Page.navigate',{url:server.url});await tab.waitFor("typeof renderer!=='undefined'&&renderer");
 assert.equal(await tab.evaluate('!!renderer.gl'),values.renderer==='webgl');
 const ids=await tab.call(clearedAirlock,values.seed),staging={stage:(fn,...args)=>tab.call(fn,...args)};
 await giveShip(staging,ids.ship,{gun:ids.gun});await giveAmmo(staging,{secondary:ids.launcher,mine:'standard',missiles:50,mines:50,bots:29,bats:29});
 const fit=await tab.call(readyToEnter);
 await tab.key('F3');
 const arrival=await tab.evaluate("for(let n=0;n<1800&&outerSphereActive()&&mode==='flight';n++)updateFlight(1/120);({interior:innerSphereActive(),xyz:flight.pos.slice(),hulls:innerCrystals.map((_,i)=>expeditionShip('crystal'+i)?.health),turrets:world.filter(e=>e.cityGun!=null).length,wing:expeditionShips().filter(e=>!e.expeditionFoe).length})");
 assert.ok(arrival.interior&&arrival.turrets===15&&arrival.wing===12,JSON.stringify(arrival));assert.deepEqual(arrival.hulls,Array(5).fill(11250));
 const photo=async label=>{if(await tab.evaluate("mode==='flight'"))await tab.evaluate('renderFlightFrame(.016);updateHUD()');
  await tab.screenshot(path.join(out,label+'.png'),writeFile)};
 const press=(code,type)=>tab.send('Input.dispatchKeyEvent',{type,code,key:code.startsWith('Key')?code.slice(3).toLowerCase():code});
 await tab.evaluate('window.cityTest=('+cityHelm.toString()+')();true');await photo('entry');
 const report={renderer:values.renderer,seed:values.seed,fit,arrival,home:[]};
 let stamp=-10;
 try{
  for(;;){
   const item=await tab.evaluate('cityTest.poll()');
   if(item.summary&&item.summary.seconds>=stamp+10){console.log(JSON.stringify(item.summary));stamp=item.summary.seconds}
   if(item.photo)await photo(item.photo);if(item.done)break;if(!item.input)continue;
   const {up,down,tap,select}=item.input;
   for(const k of up)await press(k,'keyUp');for(const k of down)await press(k,'keyDown');
   if(select!=null){
    const limit=await tab.evaluate('world.length+1');
    for(let i=0;i<limit&&await tab.evaluate('target()?.id')!==select;i++)await tab.key('KeyT');
   }
   for(const k of tap)await tab.key(k);
  }
  Object.assign(report,await tab.evaluate('cityTest.report()'));
  assert.deepEqual(report.events.filter(e=>e.event==='destroyed').map(e=>e.role),['crystal3','crystal2']);
  assert.equal(report.finish.mode,'station',JSON.stringify(report.finish));assert.equal(report.finish.port,'Manhattan');
  const filmStart=report.events.find(e=>e.stage==='film');
  assert.ok(filmStart&&Math.abs(report.finish.seconds-filmStart.seconds-86.5)<.02);
  assert.equal(report.film.length,9);assert.ok(Object.keys(report.platformShots).length);
  const credits=await tab.evaluate('p.credits');await photo('hearth-bulletin');
  while(await tab.evaluate("evacuationRoom()==='home'&&lastPortTab==='evac'")){
   const line=await tab.evaluate("evacuationLine('home')");assert.ok(!report.home.includes(line),'Repeated homecoming line '+line);
   report.home.push(line);await clickAction(tab,line==='terms'?'evac:keep':'evac:next');
  }
  report.settlement=await tab.evaluate("({port:p.port,chapter:p.chapter,mission:p.mission,credits:p.credits,custody:p.cellCustody})");
  assert.equal(report.settlement.credits-credits,20000);assert.equal(report.settlement.mission,null);assert.equal(report.settlement.custody,'Hypergate');
  assert.equal(report.settlement.chapter,13);
  await clickAction(tab,'launch');
  report.free=await tab.call(()=>{
   for(let i=0;i<1200&&mode!=='flight';i++){
    if(mode==='approach')approachFrame(.05);
    else if(mode==='station'&&flight.portRequest)updatePortDeparture(.05);
    else break;
   }
   return {mode,system:p.system,hull:p.hull,port:p.port,sequence:flight.sequence?.kind||null,mission:p.mission};
  });
  assert.ok(report.free.mode==='flight'&&!report.free.port&&!report.free.sequence&&report.free.hull>0,JSON.stringify(report.free));
  assert.equal(report.free.system,'New York');assert.equal(report.free.mission,null);
  const before=await tab.evaluate('flight.pos.slice()');
  await press('ArrowRight','keyDown');await press('KeyW','keyDown');
  try{await tab.evaluate('for(let i=0;i<120;i++)updateFlight(1/120)')}
  finally{await press('ArrowRight','keyUp');await press('KeyW','keyUp')}
  report.free.metresUnderControl=await tab.call(pos=>dist(pos,flight.pos),before);
  assert.ok(report.free.metresUnderControl>35);
  await photo('free-flight');assert.deepEqual(tab.exceptions,[]);console.log('Free flight',report.free);
 }finally{
  if(!report.finish)Object.assign(report,await tab.evaluate('cityTest.report()'));
  report.browserErrors=tab.exceptions;
  await writeFile(path.join(out,'flight.json'),JSON.stringify(report,null,2)+'\n');
 }
}
const server=await startServer(root,19940);let browser;
try{
 browser=await startChrome(19946,process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
 const tab=await Tab.open(browser.endpoint,90000);try{await flight(tab)}finally{await tab.close()}
}finally{try{await browser?.close()}finally{await server.close()}}
