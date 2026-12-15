// Rehearse both halves at the controls. Only the opening station and
// standing are staged. Pilot, courier, patrols and flight damage stay live.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';
const [dir,from='slate',choice='lamps',seed='post',repeat]=process.argv.slice(2);
assert.ok(dir&&(!repeat||repeat==='repeat')&&['slate','brass'].includes(from)&&['lamps','keys'].includes(choice),
 'node scripts/play/box-27.mjs output-directory [slate|brass] [lamps|keys] [seed] [repeat]');
mkdirSync(dir,{recursive:true});
const {run}=game();
run(`mountViewer=renderPortVista=renderWorld=overlayFlight=resizeOverlay=()=>{};
 Math.random=seeded(${JSON.stringify(seed)});
 const origin=${from==='slate'?0:1},office=letterOffices[origin];
 arrive(office.system);p.rep['Red Hessians']=80;p.rep['Independent Miners Guild']=65;
 dockAt(laneRoutePort(office.port));
 const job=()=>p.box27,lead=()=>letterShip(letterStop()),dt=.05;
 let time=0,hits=0;
 const priorImpact=resolveHullImpact;
 resolveHullImpact=(...args)=>{hits++;return priorImpact(...args)};
 const report=()=>JSON.stringify([Math.round(time),p.system,mode,job()?.phase,job()?.plan,job()?.booking,
  lead()?.name,lead()?.npcPort?.phase,transit?.passagePhase,p.port?null:transit?pendingCourier():flight.autoMode,p.hull,hits,p.credits,p.cargo]);
 function next(done){
  for(let j=0;j<200;j++){
   if(done())return true;
   time+=dt;gameClock+=dt;
   if(mode==='station')updatePortDeparture(dt);
   else if(mode==='approach')approachFrame(dt);
   else if(mode==='flight')updateFlight(dt);
   else throw Error(report());
  }
 }`);
function record(label){
 const before=run('report()');
 console.log(label,before);
 const pilot=JSON.parse(run('save();localStorage.getItem(slotKey(p.slot))'));
 writeFileSync(join(dir,label+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}),{flag:'wx'});
 run("doAction('slot:'+p.slot)");
 assert.equal(run('report()'),before,label);
}
function waitFor(goal){
 for(let i=0;i<29;i++)if(run('next(()=>'+goal+')',120000))return;
 assert.fail(goal+' '+run('report()'));
}
function press(key){
 assert.ok(run('ui.innerHTML.includes('+JSON.stringify('data-action="'+key+'"')+')'),key+' '+run('report()'));
 run('doAction('+JSON.stringify(key)+')');
}
record('counter');
press('dock:bar');
press('box27:ask');
for(const trip of repeat?['out','back','again']:['out','back']){
 if(run("lastPortTab!=='bar'"))press('dock:bar');
 press('box27:book');
 record(trip+'-booked');
 press('launch');
 waitFor("mode==='flight'&&lead()&&!lead().npcPort&&canScanShip(lead())");
 record(trip+'-release');
 run("doAction('log')");
 press('box27:scan');
 press('contactwing:'+run('lead().id'));
 waitFor("transit?.passagePhase==='out'");
 record(trip+'-crossing');
 assert.ok(run("!lead()&&pendingLetter(letterStop()).home.name===job().watch.name"));
 waitFor("!transit&&lead()&&canScanShip(lead())");
 assert.ok(run("flight.autoMode==='formation'&&getE(flight.auto)===lead()"));
 run("doAction('log')");
 press('box27:scan');
 run("doAction('back')");
 record(trip+'-inbound');
 waitFor(trip==='again'?"job().waiting[letterStop()]":"['receipt','install'].includes(job().phase)");
 record(trip+'-berth');
 run("doAction('log')");
 press('box27:dock');
 waitFor("mode==='station'");
 record(trip+'-landing');
 press('dock:bar');
 if(trip==='out'){
  press('box27:listen');
  press('box27:'+choice);
  press('box27:buy');
  assert.equal(run('letterLoad(job()).due'),0);
  record('packed');
 }else if(trip==='again'){
  const cash=run('p.credits'),parcels=run("p.cargo['Luxury Consumer Goods']||0");
  assert.ok(run('job().waiting[letterStop()].seal>job().openedAt'));
  press('box27:claim');
  record('collected');
  assert.ok(run("job().phase==='open'&&!job().waiting[letterStop()]"));
  assert.equal(run('p.credits'),cash+(choice==='lamps'?900:0));
  assert.equal(run("p.cargo['Luxury Consumer Goods']||0"),parcels+(choice==='keys'?1:0));
 }else{
  press('box27:install');
  assert.ok(run("job().phase==='open'&&job().proof.to!==job().reply.to&&letterStop()===origin"));
  record('settled');
 }
}
assert.equal(run('hits'),0);
