// Record moving set pieces from the real game at a steady frame interval.
// The page clock is replaced after boot, so the game's own loop advances one
// frame per capture and a slow machine cannot drop or stretch movement. Run
// the same reel on two builds to compare them frame for frame.
//
//   REEL=haven node scripts/play-driver.mjs --scenario scripts/play/motion-reel.mjs \
//     --width 1280 --height 720 --max-seconds 900 --output <dir>
//
// REEL       one name below, or several separated by commas
// REEL_FPS   frames per second of game time (default 15)
// LANE                 start of a lane's name; otherwise the shortest in SYSTEM
// REEL_FROM, REEL_TO   limit the haven film to these seconds
// Writes <reel>.mp4, <reel>-sheet.jpg and <reel>.json (telemetry per frame).
import {readFile} from 'node:fs/promises';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';

const fps=Number(process.env.REEL_FPS||15);
export const name='motion-reel';

async function takeClock(play){
 await play.evaluate(`(()=>{
  if(window.__step)return true;
  const raf=requestAnimationFrame.bind(window);
  const clock=performance.now.bind(performance);let now=clock(),queue=[],id=0;
  // Work with a time budget still needs a clock which moves within a frame.
  let frame=clock();performance.now=()=>now+Math.min(40,clock()-frame);
  window.requestAnimationFrame=f=>{queue.push(f);return ++id};
  window.__step=ms=>new Promise(done=>raf(()=>{
   now+=ms;const calls=queue,from=frame=clock();queue=[];for(const f of calls)f(now);window.__cost=clock()-from;
   raf(()=>done(true));
  }));
  // Repeatable traffic, debris and flashes.
  Math.random=seeded('motion reel');
  return true;
 })()`);
 await play.wait(120);
}
// Advance without capturing, for warm-up and textures.
async function settle(play,seconds){
 for(let t=0;t<seconds;t+=1/30)await play.evaluate('__step(1000/30)');
}
const telemetry=`(()=>{
 const row={t:simTime,mode};
 if(flight){row.pos=flight.pos;row.vel=flight.vel;row.angles=[flight.yaw,flight.pitch,flight.roll];row.seq=flight.sequence?.t;row.lane=!!(transit||warp)}
 if(renderer?.cam)row.eye=renderer.cam.eye,row.look=renderer.cam.basis[2];
 row.ships=world.filter(e=>isFlightVessel(e)&&!e.dead&&flight&&dist(e.pos,flight.pos)<2500).slice(0,24).map(e=>[e.id,e.name,e.pos,[e.yaw,e.pitch,e.roll]]);
 return row;
})()`;

async function record(play,reel,{seconds=20,until,each}){
 const file=join(play.output,reel+'.mp4'),rows=[];
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-',
  '-c:v','libx264','-crf','20','-pix_fmt','yuv420p','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2',file],{stdio:['pipe','inherit','inherit']});
 const count=Math.round(seconds*fps);
 for(let i=0;i<count;i++){
  if(each)await play.evaluate(`(${each})(${i/fps},${i});true`);
  await play.evaluate(`__step(${1000/fps})`);
  const jpeg=await play.frame();
  if(!ff.stdin.write(jpeg))await once(ff.stdin,'drain');
  // Script time of the frame, for comparing two builds on one machine.
  const cost=await play.evaluate('__cost');
  rows.push({...await play.evaluate(telemetry),cost:+cost.toFixed(2)});
  if(until&&i>fps&&await play.evaluate(until))break;
 }
 ff.stdin.end();await once(ff,'close');
 const cols=5,every=Math.max(1,Math.ceil(rows.length/30));
 execFileSync('ffmpeg',['-y','-loglevel','error','-i',file,'-vf',`select=not(mod(n\\,${every})),scale=400:225,tile=${cols}x6`,'-frames:v','1',join(play.output,reel+'-sheet.jpg')]);
 writeFileSync(join(play.output,reel+'.json'),JSON.stringify({fps,rows}));
 play.note(reel+' '+rows.length+' frames, sheet every '+(every/fps).toFixed(2)+' s');
}

const pilotAt=(port,extra='')=>`(()=>{
 p=newPilot('free');const home=Object.entries(U.systems).find(([,s])=>JSON.stringify(s).includes(${JSON.stringify('"'+port+'"')}))?.[0];
 if(home)p.system=home;spawnLocal();${extra}
 return p.system})()`;
// Dock from a normal holding position, then leave the same berth.
async function portVisit(play,reel,system,port,view='chase'){
 await play.evaluate(`p=newPilot('free');p.system=${JSON.stringify(system)};spawnLocal();enterFlight();
  (()=>{const e=world.find(e=>e.name===${JSON.stringify(port)});if(!e)throw Error('No port; have '+world.filter(e=>['station','planet'].includes(e.kind)).map(e=>e.name));
  const b=hasFixedBerth(e)?berthFrame(e):null,axis=b?b.axis:V.unit([.4,.2,-1]);
  const from=V.add(b?b.exit:e.pos,V.add(V.mul(axis,b?220:e.r+500),V.mul(V.basis(Math.atan2(axis[0],axis[2]))[0],90)));
  flight.pos=from;const d=V.unit(V.sub(e.pos,from));flight.yaw=Math.atan2(d[0],d[2]);flight.pitch=Math.asin(d[1]);flight.direction=V.basis(flight.yaw,flight.pitch);
  flight.view='${view}';flight.vel=[0,0,0];flight.speed=flight.throttle=0;focusId=e.id;
  // Rebel ports refuse a free pilot. Give this one a welcome.
  for(const k of [e.faction,e.owner])if(k)p.rep[k]=60;if(isGasRefinery(e)){const fit=U.ships.findIndex(s=>veil19MinerAdmits(e,s.mooring));if(fit>=0)p.ship=fit}window.__port=e})();true`);
 await settle(play,3);
 await play.evaluate("stationTransition('dock',__port,()=>{window.__docked=true;p.port=__port.name;dockAt(__port)});true");
 await record(play,reel+'-dock',{seconds:45,until:"!!window.__docked"});
 await play.evaluate('window.__docked=false;true');
 await settle(play,2);
 await record(play,reel+'-room',{seconds:5});
 await play.evaluate('launch();true');
 await record(play,reel+'-launch',{seconds:28,until:"mode==='flight'&&!flight.sequence&&(window.__after=(window.__after||0)+1)>60"});
 await play.evaluate('window.__after=0;true');
}

const reels={
 async haven(play){
  const from=Number(process.env.REEL_FROM||0),to=Number(process.env.REEL_TO||69);
  await play.evaluate(`p=newPilot('classic');p.havenOpening={at:${from}};spawnLocal();prepareHaven();true`);
  await play.waitFor('prepareHaven()',20000);
  await play.evaluate('beginHavenOpening();true');
  await record(play,'haven',{seconds:to-from,until:'!p.havenOpening'});
 },
 // Lose a fighter, a freighter and a gunboat that are under way, seen from
 // an ordinary fighting distance with the instruments folded away.
 async kill(play){
  await play.evaluate(`p=newPilot('free');spawnLocal();enterFlight();document.head.insertAdjacentHTML('beforeend','<style>#ui,#overlay{opacity:0!important}</style>');true`);
  await settle(play,2);
  for(const [tag,model,scale,range,capital] of [['fighter',5,2.3,46,false],['freighter',49,7,120,false],['warship',30,14,330,true]]){
   await play.evaluate(`(()=>{
    flight.view='chase';flight.pos=[9000,4000,9000];flight.yaw=flight.pitch=flight.roll=0;flight.direction=V.basis(0,0);flight.vel=[0,0,0];flight.speed=flight.throttle=0;
    const e=makeEnemy([0,0,0],false,0);
    Object.assign(e,{model:${model},scale:${scale},capital:${capital}});
    window.__prey=e;world.push(e);world=[...new Set(world)];return true})()`);
   await settle(play,1);
   await record(play,'kill-'+tag,{seconds:9,each:`(t)=>{const e=__prey,v=[${tag==='fighter'?26:tag==='freighter'?16:9},0,${tag==='warship'?2:5}];
    if(!e.dead){e.vel=v;e.yaw=Math.atan2(v[0],v[2]);e.pitch=e.roll=0;
     e.pos=V.add([8991-${range}*.1,4006+${range}*.02,9000+${range}],V.mul(v,t))}
    if(t>1&&!e.dead)destroyShip(e,false)}`});
  }
 },
 // Take a trade lane from a standing start and ride it to the far ring.
 async lane(play){
  await play.evaluate(`p=newPilot('free');p.system='${process.env.SYSTEM||'New York'}';spawnLocal();enterFlight();(()=>{
   const e=world.filter(e=>e.kind==='lane'&&getE(e.mate)&&e.name.startsWith(${JSON.stringify(process.env.LANE||'')})).sort((a,b)=>dist(getE(a.mate).pos,a.pos)-dist(getE(b.mate).pos,b.pos))[0],m=getE(e.mate);
   const axis=V.unit(V.sub(m.pos,e.pos)),b=V.basis(Math.atan2(axis[0],axis[2]),Math.asin(axis[1]));
   flight.pos=mountToWorld([46,18,-230],e.pos,b,1);flight.yaw=Math.atan2(axis[0],axis[2])-.2;flight.pitch=Math.asin(axis[1]);flight.direction=V.basis(flight.yaw,flight.pitch);
   flight.view=prefs.pilotView='${process.env.VIEW||'chase'}';flight.vel=[0,0,0];flight.speed=flight.throttle=0;focusId=e.id;window.__lane=e})();true`);
  await settle(play,2);
  await play.evaluate('interact(__lane);true');
  await record(play,'lane',{seconds:34,until:"window.__rode&&!transit&&(window.__out=(window.__out||0)+1)>150",each:"()=>{if(transit)window.__rode=true;else if(!window.__rode&&!flight.auto)interact(__lane)}"});
 },
 async gate(play){
  await play.evaluate(`p=newPilot('free');p.system='${process.env.SYSTEM||'New York'}';spawnLocal();enterFlight();(()=>{
   const e=world.find(e=>e.kind==='${process.env.KIND||'gate'}');if(!e)throw Error('No such exit');
   const axis=V.unit(V.sub([0,0,0],e.pos)),side=V.basis(Math.atan2(axis[0],axis[2]))[0];
   flight.pos=V.add(e.pos,V.add(V.mul(axis,e.r+520),V.mul(side,120)));const d=V.unit(V.sub(e.pos,flight.pos));
   flight.yaw=Math.atan2(d[0],d[2]);flight.pitch=Math.asin(d[1]);flight.direction=V.basis(flight.yaw,flight.pitch);
   flight.view=prefs.pilotView='${process.env.VIEW||'chase'}';flight.vel=[0,0,0];flight.speed=flight.throttle=0;focusId=e.id;window.__gate=e;window.__home=p.system})();true`);
  await settle(play,2);
  await play.evaluate('interact(__gate);true');
  await record(play,'gate',{seconds:45,until:"p.system!==__home&&!transit&&!warp&&(window.__out=(window.__out||0)+1)>90"});
 },
 // Two real followers hold their slots on the pilot through a start, turns
 // both ways, a climb and a stop. Seen from outside the formation.
 async wing(play){
  await play.evaluate(`p=newPilot('free');spawnLocal();enterFlight();(()=>{
   flight.pos=[9000,6000,9000];flight.yaw=flight.pitch=flight.roll=0;flight.direction=V.basis(0,0);flight.vel=[0,0,0];flight.speed=flight.throttle=0;flight.view='chase';
   const slots=[[-48,6,-52],[52,12,-64]],route=updateNpcRoute;
   const lead=world.find(e=>e.kind==='traffic'&&!e.docked&&!e.npcPort&&!isHostile(e));
   window.__wing=slots.map((slot,i)=>({...lead,id:9e6+i,name:'Wing '+(i+1),model:[5,1][i],scale:2.3,r:8,capital:false,reelSlot:slot,pos:V.add(flight.pos,slot),vel:[0,0,0],yaw:0,pitch:0,roll:0}));
   world=world.filter(e=>dist(e.pos,flight.pos)>4000||e.kind!=='enemy').concat(__wing);
   world=[...new Set(world)];
   updateNpcRoute=(e,dt,port)=>{if(!e.reelSlot)return route(e,dt,port);followWingSlot(e,dt,e.reelSlot);return true};
   chaseCam=()=>{const b=V.basis(flight.yaw*.6,0);return lookAt(V.add(flight.pos,V.add(V.mul(b[2],-120),V.add(V.mul(b[0],14),[0,24,0]))),V.add(flight.pos,V.mul(b[2],-20)),.9,[0,1,0])}})();true`);
  await settle(play,1);
  await record(play,'wing',{seconds:26,each:`(t)=>{flight.throttle=t<1?0:t<21?.9:0;Object.assign(stick,{x:t>4&&t<8?.7:t>10&&t<15?-.8:0,y:t>15&&t<18?.5:0})}`});
 },
 // Fly in formation on a convoy from the port traffic.
 async convoy(play){
  await play.evaluate(`p=newPilot('free');p.system='${process.env.SYSTEM||'New York'}';spawnLocal();enterFlight();(()=>{
   const e=world.find(e=>e.kind==='traffic'&&/convoy|freight/i.test(e.name)&&!e.docked)||world.find(e=>e.kind==='traffic'&&!e.docked);
   flight.pos=V.add(e.pos,[110,25,-160]);flight.yaw=e.yaw||0;flight.pitch=0;flight.direction=V.basis(flight.yaw,0);flight.vel=(e.vel||[0,0,0]).slice();flight.view='chase';
   flight.auto=e.id;flight.autoMode='formation';focusId=e.id})();true`);
  await settle(play,1);
  await record(play,'convoy',{seconds:28});
 },
 // The Hearth arrival: boat landing, apron and its vehicles.
 async apron(play){
  await play.evaluate(`p=newPilot('classic');spawnLocal();beginHearthArrival();true`);
  await settle(play,2);
  await record(play,'apron',{seconds:+(process.env.REEL_TO||60),until:'!cinema?.chapter.hearthArrival'});
 },
 // Stand off a busy port and let its traffic come and go.
 async traffic(play){
  await play.evaluate(`document.head.insertAdjacentHTML('beforeend','<style>#ui,#overlay,canvas.projector{opacity:0!important}</style>');p=newPilot('free');p.system='${process.env.SYSTEM||'New York'}';spawnLocal();enterFlight();(()=>{
   const e=world.find(e=>e.name==='${process.env.PORT||'Newark Station'}'),b=berthFrame(e),side=V.basis(Math.atan2(b.axis[0],b.axis[2]))[0];
   window.__eye=V.add(b.exit,V.add(V.mul(b.axis,150),V.add(V.mul(side,190),[0,70,0])));window.__port=e;window.__at=b.exit;
   flight.pos=V.add(window.__eye,[0,900,0]);flight.vel=[0,0,0];flight.speed=flight.throttle=0;flight.view='chase'})();
   const chase=chaseCam;chaseCam=dt=>window.__follow?.pos&&!__follow.dead?lookAt(V.add(__follow.pos,window.__off||[40,18,-60]),__follow.pos,.8):lookAt(__eye,__at,.9);true`);
  await settle(play,Number(process.env.WARM||4));
  await record(play,'traffic-port',{seconds:24});
  // Then ride beside three ships under way, heaviest turns first.
  for(let i=0;i<3;i++){
   await play.evaluate(`(()=>{const near=world.filter(e=>isFlightVessel(e)&&!window.__seen?.has(e.id)&&e.model!=null).sort((a,b)=>dist(a.pos,__port.pos)-dist(b.pos,__port.pos));
    window.__seen??=new Set();const e=near[0];__seen.add(e.id);window.__follow=e;const r=e.scale*6;window.__off=[r*1.6,r*.7,-r*1.3];flight.pos=V.add(e.pos,[0,700,0]);return e.name})()`);
   await record(play,'traffic-ship-'+(i+1),{seconds:14,each:'()=>{flight.pos=V.add(__follow.pos,[0,700,0]);flight.vel=[0,0,0]}'});
  }
 },
 // Draw a loose crate aboard, then graze a rock at walking pace.
 async cargo(play){
  await play.evaluate(`p=newPilot('free');p.system='New York';spawnLocal();enterFlight();flight.view=prefs.pilotView='${process.env.VIEW||'chase'}';
   flight.pos=[9000,4000,9000];flight.yaw=flight.pitch=flight.roll=0;flight.direction=V.basis(0,0);flight.vel=[0,0,0];flight.speed=flight.throttle=0;
   add('salvage','Loose cargo',[9024,4010,9090],{good:'Food Rations',r:3,scale:2,vel:[0,0,0],mass:1});true`);
  await settle(play,2);
  await play.evaluate('collect();true');
  await record(play,'cargo',{seconds:9});
  await play.evaluate(`(()=>{const e=world.filter(e=>e.kind==='asteroid').sort((a,b)=>a.r-b.r)[0]||world.find(e=>e.fieldRock);
   flight.pos=V.add(e.pos,[e.r*.55,0,-e.r-70]);flight.yaw=flight.pitch=flight.roll=0;flight.direction=V.basis(0,0);flight.cam=null;flight.throttle=.9;flight.speed=60;flight.vel=[0,0,60]})();true`);
  await record(play,'collide',{seconds:7});
 },
 // The seat press, the stone stage or the tool tin: SHOP=lantern|beckford|tobin.
 async shop(play){
  const room=process.env.SHOP||'lantern';
  await play.evaluate(await readFile(new URL('../previews/workshop-visit.js',import.meta.url),'utf8')+';true');
  await play.evaluate(`document.head.insertAdjacentHTML('beforeend','<style>#ui,#overlay{opacity:0!important}</style>');workshopVisitBegin('${room}');true`);
  await settle(play,2);
  const seconds=await play.evaluate(`workshopVisits['${room}'].seconds`);
  await record(play,'shop-'+room,{seconds,each:`(t,i)=>workshopVisitInput('${room}',i,${fps})`});
 },
 // The Kiln strike on the Foundry freight depot, from its torpedo run.
 async depot(play){
  await play.evaluate(`p=newPilot('classic');spawnLocal();enterFlight();
   p.mission={source:'story',index:0,step:12,n:0,system:p.system,foundryRevision:5};buildStage(false);(()=>{
   const s=p.mission.assault,r=s.rally,center=patrolAnchor(step());
   flight.pos=obj().pos.slice();r.heard=3;r.age=36;updateDepotAssault(.01);r.wings.scoutBreak=true;updateDepotAssault(.01);
   flight.pos=V.add(center,[0,0,-800]);updateDepotAssault(.01);
   for(const slot of [0,1])hurt(world.find(e=>e.depotSlot===slot),1e6);
   updateDepotAssault(.01);updateDepotAssault(7.01);window.__rally=r;window.__hold=setInterval(()=>{flight.hull=flight.shield=1e4;for(const e of world)if(e.depotFlight!==undefined)e.health=e.maxHealth||e.health},50)})();true`);
  await settle(play,2);
  // Run to the torpedo launch without recording.
  for(let i=0;i<50&&!await play.evaluate('__rally.salvoAt!=null');i++)await settle(play,1);
  // A hit on the pilot returns the view to the cockpit. Keep this one outside.
  await play.evaluate('{const active=depotCameraActive;depotCameraActive=()=>{__rally.manualCamera=false;return active()}}true');
  await record(play,'depot',{seconds:60,each:'()=>{flight.pos=V.add(patrolAnchor(step()),[640,180,-780]);flight.vel=[0,0,0];flight.speed=flight.throttle=0;flight.hull=flight.shield=1e4;for(const e of world)if(e.depotFlight!==undefined)e.health=e.maxHealth||e.health}',
   until:"__rally.blastAt!=null&&__rally.age-__rally.blastAt>7"});
 }
};
for(const [reel,system,port] of (process.env.PORTS||'').split(';').filter(Boolean).map(x=>x.split(':')))
 reels[reel]=play=>portVisit(play,reel,system,port,process.env.VIEW||'chase');

export default async function motionReel(play){
 await play.waitFor("mode==='home'",30000);
 await takeClock(play);
 for(const reel of (process.env.REEL||'haven').split(',')){
  if(!reels[reel])throw Error('Unknown reel '+reel+'. Choose from '+Object.keys(reels));
  await reels[reel](play);
 }
 play.assertNoErrors();
}
