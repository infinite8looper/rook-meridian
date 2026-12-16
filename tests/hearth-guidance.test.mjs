import assert from 'node:assert/strict';
import test from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Olin keeps each finger on its support as he wipes and pauses',()=>{
 const script=fileURLToPath(new URL('../scripts/play/counter-contact.mjs',import.meta.url));
 execFileSync(process.execPath,[script,'--check']);
});

function open(storage){
 const {run,context,updateFlightHud}=game({storage,startFree:false});
 context.refreshOrders=updateFlightHud;
 run("mountViewer=()=>{};renderPortVista=()=>{};showHome();doAction('campaigns');doAction('slot:classic')");
 return run;
}
const screen=run=>run("DisplayNames.text(ui.innerHTML.replace(/<[^>]*>/g,' '))");
function skip(run){
 run("doAction('skip');if(mode==='cine')doAction('skip')");
 assert.equal(run("p.recruitment?.barPlace"),'entrance');
}

test('Haven survivors have a next step before signing up, through detours and a cold resume',()=>{
 const storage=new Map(),run=open(storage);
 skip(run);
 assert.match(screen(run),/Ask the bartender/);
 assert.match(screen(run),/Silas Lonner/);
 assert.doesNotMatch(screen(run),/Kade/);
 run("doAction('pause')");
 assert.match(screen(run),/Ask the bartender/);
 run("doAction('log')");
 assert.match(screen(run),/Dr Ilyan/);
 assert.match(screen(run),/Ask the bartender/);
 run("stationPage('outfit')");
 assert.match(screen(run),/Go to the bar/);
 run("doAction('dock:bar');doAction('hearth:next')");
 assert.match(screen(run),/Walk to Kade’s table/);
 run("doAction('hearth:next');doAction('hearth:residents')");
 assert.match(screen(run),/Return to the arrivals bar/);
 run("doAction('hearth:residents-back')");
 const cold=open(storage);
 assert.match(screen(cold),/Sit with Kade/);
 cold("doAction('hearth:next');doAction('hearth:window')");
 assert.match(screen(cold),/Tell Kade about Silas/);
 cold("doAction('hearth:skip');doAction('hearth:ship')");
 assert.match(screen(cold),/Follow Kade to Equipment/);
});

test('skipping both discussions still explains the loan and the advertised controls reach Ward',()=>{
 const storage=new Map(),run=open(storage);
 skip(run);
 run("doAction('hearth:skip')");
 assert.match(screen(run),/missing freight/);
 run("doAction('hearth:lonner')");
 assert.match(screen(run),/Meet her at Equipment/);
 run("doAction('dock:outfit');doAction('hearth:view-gun')");
 assert.match(screen(run),/optional/);
 run("doAction('hearth:skip');doAction('hearth:next')");
 assert.match(screen(run),/escort three freighters with Ellis Ward/);
 run("doAction('hearth:accept')");
 assert.match(screen(run),/Launch to meet Ellis Ward above Hearth/);
 const fly=open(storage);
 assert.match(screen(fly),/Launch to meet Ellis Ward above Hearth/);
 fly("doAction('launch')");
 assert.equal(fly('initialPortDisplay()'),'orders');
 fly("finishApproach()");
 assert.match(fly('wardBrief()'),/Objective .*Go To .*240 m/);
 fly("missionTarget();pilotCommand('goto')");
 assert.equal(fly("getE(flight.auto)?.isarGuide"),true);
 assert.match(fly('wardBrief()'),/Closing on Ward/);
 fly("for(let i=0;i<800&&!p.mission.meeting?.met;i++)updateFlight(.05)");
 assert.equal(fly('p.mission.meeting?.met'),true);
 assert.equal(fly('radio.priority'),0);
 assert.match(fly('wardBrief()'),/Formation/);
 fly("pilotCommand('wing')");
 assert.match(fly('wardBrief()'),/On Ward’s wing/);
 fly("for(let i=0;i<650&&step()?.kind==='meet';i++)updateFlight(.05)");
 assert.equal(fly("step().kind"),'incident');
 assert.ok(fly(`['greeting','reception','escort'].every(key=>
  p.transmissions?.some((_,i)=>recorderEntry(i)?.join('\\n')===isarControlCalls[key].join('\\n')))`));
 assert.equal(fly("obj()?.isarRole"),'cruiser');
 // On Ward's wing the approach can complete in the same tick.
 assert.match(fly("isarHint({phase:'approach'})"),/720 m/);
 if(fly("p.mission.isar.phase==='approach'")){
   fly("missionTarget();pilotCommand('goto');for(let i=0;i<1500&&p.mission.isar.phase==='approach';i++)updateFlight(.05)");
 }
 assert.equal(fly("p.mission.isar.phase"),'arrival');
 assert.match(fly("assignmentText()"),/Wait/);
 assert.match(fly("isarHint({phase:'search',time:19.3})"),/10 s/);
 assert.match(fly("isarHint({phase:'lane'})"),/Dock/);
});

test('both rooms share the apron clock and the doctor looks up before turning',()=>{
 const run=open(new Map());
 skip(run);
 run("renderHearthBar(4);doAction('dock:outfit');renderMotorPool(3)");
 assert.equal(run("hearthApronTime({motorPool:true,age:motorPoolVisit.clock})"),7);
 run("doAction('dock:bar');renderHearthBar(2)");
 assert.equal(run("hearthApronTime({age:hearthBarVisit.clock})"),9);
 assert.ok(run('hearthAfterAdmission(7.15).eyeTravel>hearthAfterAdmission(7.15).lookTravel'));
 assert.ok(run('hearthAfterAdmission(8.6).chestTurn<0&&hearthAfterAdmission(17.8).chestTurn>0'));
 assert.ok(run("portAtmospheres.capital.waterSurvey&&portAtmospheres.capital.windows.length>0"));
});
test('both spoken questions drive the correct jaw, then hand the booth back to Kade',()=>{
 for(const choice of ['lonner','ship']){
  const run=open(new Map());
  skip(run);
  run(`doAction('hearth:skip');
    let takes,which=0,at=.45;
    AudioDeck.playConversation=(_,lines)=>{takes=lines};
    AudioDeck.recordedTime=key=>takes&&which<takes.length&&key===VoiceBank.key(takes[which].line,takes[which].speaker)?at:null;
    doAction('hearth:${choice}');`);
  assert.equal(run('takes.length'),2);
  assert.ok(run("takes.every(t=>hearthSpeech[VoiceBank.key(t.line,t.speaker)]&&VoiceBank.clips[VoiceBank.key(t.line,t.speaker)])"));
  assert.equal(run('hearthBarVisit.speaker'),'Elias Rook');
  assert.equal(run('hearthBarVisit.line'),run('hearthConcerns[p.hearthConcern].ask'));
  run("renderHearthBar(.22)");
  assert.equal(run('hearthBarVisit.lineAge'),.45);
  run("which=1;at=.14;renderHearthBar(.08)");
  assert.equal(run('hearthBarVisit.speaker'),'Kade');
  assert.equal(run('hearthBarVisit.line'),run('hearthConcerns[p.hearthConcern].answer'));
  assert.equal(run('hearthBarVisit.lineAge'),.14);
  run("doAction('dock:outfit');doAction('dock:bar')");
  assert.equal(run('hearthBarVisit.exchange'),undefined);
 }
});

test('the controller speaks clearance under the local port’s name',()=>{
 for(const kind of ['station','planet']){
  const spoken=[],{run}=game({spoken});
  run("const port=world.find(e=>e.kind==='"+kind+"');stationTransition('dock',port,()=>{})");
  assert.equal(run('radio.speaker'),run('port.name'));
  assert.equal(spoken.at(-1).speaker,'Lane control');
  assert.equal(spoken.at(-1).line,run('VoiceBank.clearance[port.kind]'));
  assert.ok(run("VoiceBank.clips[VoiceBank.key(radio.line,'Lane control')]"));
 }
});

for(const choice of ['lonner','ship'])test('the offer stays open after leaving Equipment and the log remembers the hospital · '+choice,()=>{
 const storage=new Map(),run=open(storage);
 skip(run);
 assert.match(screen(run),/last table.*admissions door/);
 run("doAction('hearth:skip');doAction('hearth:"+choice+"')");
 if(choice==='lonner')assert.match(screen(run),/hospital calls/);
 run("doAction('dock:outfit');doAction('hearth:skip')");
 assert.match(run('hearthBrief()'),/Ask to see the assignment/);
 assert.doesNotMatch(run('hearthBrief()'),/Accept/);
 run("doAction('hearth:next');doAction('dock:bar')");
 const cold=open(storage);
 assert.match(screen(cold),/escort job is still open/);
 cold("doAction('pause');doAction('log')");
 assert.match(screen(cold),/No ship assigned/);
 assert.match(screen(cold),/Dr Ilyan.*cargo/);
 cold("stationPage('outfit');doAction('hearth:accept');doAction('pause');doAction('log')");
 assert.match(screen(cold),/Pilot record\s+Waylark/);
 assert.match(screen(cold),/hospital can reach me through Ward’s convoy roster/);
 assert.match(screen(cold),/Dr Ilyan/);
 assert.doesNotMatch(screen(cold),/No ship assigned/);
});

test('Orders carries a new pilot from Hearth to the first convoy formation, with Isar combat losses supplied',()=>{
 const run=open(new Map());
 skip(run);
 run(`Math.random=seeded('ward departure');
 doAction('hearth:skip');doAction('hearth:ship');doAction('dock:outfit');doAction('hearth:skip');
 doAction('hearth:next');doAction('hearth:accept');doAction('launch');finishApproach();
 focusId=null;
 const taps=[];let staleWardTap;
 for(let i=0;i<330&&mode==='flight'&&p.mission?.convoy?.phase!=='ride';i++){
  refreshOrders();
  const tap=$('#pump-helm');
  if(!tap.hidden){
   const label=tap.textContent,action=tap.dataset.action;
   taps.push(label);
   if(label==='Go To Ward')staleWardTap=action;
   if(staleWardTap&&label!=='Go To Ward')doAction(staleWardTap);
   doAction(action);doAction(action);
  }
  for(let j=0;j<20&&mode==='flight';j++){
   if(p.mission?.isar?.phase==='combat'){
    for(const ship of world.filter(e=>e.isarFoe&&!e.dead))hurt(ship,1e6);
   }
   updateFlight(.05);
  }
 }`);
 assert.match(run("taps.join('|')"),/^Select Ellis Ward.*Go To Ward\|Join Ward’s formation.*Dock with convoy lane.*Join USV Alder$/);
 assert.equal(run("p.mission?.convoy?.phase"),'ride');
});

test('the arrivals host uses his own recording and gestures on its clock',()=>{
 const run=open(new Map());
 skip(run);
 run(`doAction('hearth:next');
 const [host,greeting]=hearthMeetings.bar[0],marrKey=VoiceBank.key(greeting,host);
 const hostAt=time=>hearthBarParty('counter',5,host,greeting,time,5).cast.find(a=>a.role==='bartender');`);
 assert.match(screen(run),/Olin Marr · Bartender/);
 assert.equal(run('hearthBarVisit.speaker'),'Olin Marr');
 assert.equal(run("VoiceBank.profile(host).id"),'Olin Marr');
 assert.ok(run("VoiceBank.clips[marrKey]&&!VoiceBank.clips[VoiceBank.key(greeting,'Bartender')]"));
 assert.ok(run(`(()=>{
   const visits=[hearthMeetings.bar[0],warningRooms.bar[0],warningRooms.bar[2],warningRooms.bar[4],sphereTalk.toast];
   const paths=visits.map(([speaker,line])=>VoiceBank.clips[VoiceBank.key(line,speaker)]);
   return visits.every(([speaker])=>speaker===host)&&paths.every(Boolean)&&new Set(paths).size===5&&VoiceBank.profile('Bartender').id!==host;
 })()`));
 assert.ok(run('hearthSpeech[marrKey].seconds>9.6&&hostAt(.38).jaw>0&&hostAt(2.2).jaw===0&&hostAt(11).jaw===0'));
 assert.ok(run('hostAt(.9).lookFrom[2]>20&&hostAt(3.35).lookFrom[1]<1.12&&hostAt(3.35).lookTravel===0&&hostAt(6).lookTravel===1'));
 assert.ok(run(`['sleeve','forearm'].every(part=>[-1,1].every(side=>{
   const m=Landmarks.hearthSleeve(part,'bartender',side);
   if(!m.p.every(Number.isFinite)||!m.n.every(Number.isFinite)||m.p.length!==m.n.length)return false;
   for(let i=0;i<m.p.length/3;i+=3){
    const mapped=[0,1,2].filter(j=>m.uv[2*(i+j)]!=null);
    if(mapped.length!==0&&mapped.length!==3)return false;
   }
   return true;
 }))`));
});

test('the aisle camera clears Rook and finishes facing through the last window',()=>{
 const run=open(new Map());
 assert.ok(run(`(()=>{
   for(let i=0;i<=168;i++){
     const {camera,cast}=hearthBarParty('aisle',i/24,'','',0);
     const [x,,z]=cast[0].pos;
     if(Math.hypot(camera.eye[0]-x,camera.eye[2]-z)<.38)return false;
   }
   const {eye,basis}=hearthBarParty('aisle',7,'','',0).camera;
   const atWindow=V.add(eye,V.mul(basis[2],(-12.48-eye[0])/basis[2][0]));
   return atWindow[2]>19.1&&atWindow[2]<21.91&&atWindow[1]>.81;
 })()`));
});

test('bar glass and metal stay rounded and each shelf carries its own contact shadows',()=>{
 const run=open(new Map());
 skip(run);
 run(`const barMesh=Landmarks.hearthBarRoom(),lighting=hearthBarFurnitureLight(hearthBarParty('counter',5,'','',0));
 const shadowAt=(x,z)=>{
   const u=Math.floor((x-hearthBarOrigin[0]-lighting.x0)*lighting.density);
   const v=Math.floor((z-hearthBarOrigin[2]-lighting.z0)*lighting.density);
   return lighting.lamps[v*lighting.w+u];
 };`);
 assert.ok(run(`barMesh.p.every(Number.isFinite)&&barMesh.n.length===barMesh.p.length&&barMesh.n.every(Number.isFinite)`));
 assert.ok(run(`hearthBarShelves.every((y,level)=>{
   const stock=[];
   stockHearthShelf(level,(x,height,z)=>stock.push([x,height,z]));
   return stock.length>0&&stock.every(([x,height,z])=>height===y&&shadowAt(-19.51+(x+21.54)*.5+level*.47,z)<150);
 })`));
 assert.ok(run(`hearthBarShelves.every((y,level)=>{
   const bottles=[];
   stockHearthShelf(level,(x,height,z,h,r,type,reserve)=>bottles.push({x,z,r,reserve}));
   return bottles.some(b=>b.reserve)&&bottles.every(({x,z,r},i)=>
    bottles.slice(i+1).every(b=>Math.hypot(b.x-x,b.z-z)>(b.r+r)*1.04)&&
    hearthBarRisers.every(pipe=>Math.hypot(pipe-z,-21.808-x)>r*1.05+.061));
 })`));
 assert.ok(run(`(()=>{
   const tile=(y,z)=>lighting.base[Math.floor((z-9.1)*40)*lighting.w+Math.floor((1.9+(y-.74)*.82)*40)];
   return tile(1.37,12.87)<80&&tile(1.45,15.01)<160&&tile(3.18,16.15)===255;
 })()`));
 assert.ok(run('shadowAt(-17.56,14.59)<100&&shadowAt(-16.44,14.59)===255'));
 // Look for the lit glass at both rack lights and three booth lamps.
 // Check the nearest drink has a raised meniscus and a handle on the
 // aisle side, with the cup sitting inside the edge of the table.
 assert.ok(run(`(()=>{
   const rack=new Set(),lamps=new Set(),drink=new Set();
   let handle=false;
   for(let i=0;i<barMesh.e.length;i++){
     const material=barMesh.e[i];if(material> -4)continue;
     const x=barMesh.p[3*i]+hearthBarOrigin[0],y=barMesh.p[3*i+1]+hearthBarOrigin[1],z=barMesh.p[3*i+2]+hearthBarOrigin[2];
     if(material===-7)rack.add([13.94,16.99].find(center=>Math.hypot(x+21.135,z-center)<.068));
     if(material===-8)lamps.add([11.48,15.28,19.55].find(center=>Math.hypot(x+13.86,z-center)<.113));
     if(Math.abs(x+14.59)>.13||Math.abs(z-19.78)>.13)continue;
     if(material===-9)drink.add(Math.round(y*1000));
     if(material===-4&&z>19.87&&z<20&&y>.83&&y<.89)handle=true;
   }
   return rack.size===2&&!rack.has(undefined)&&lamps.size===3&&!lamps.has(undefined)&&drink.has(897)&&drink.has(899)&&handle;
 })()`));
 // Every side normal on the long part of the boiler should radiate
 // from its axis. The end plates and raised fittings are separate parts.
 assert.ok(run(`(()=>{
   let seen=0;
   for(let i=0;i<barMesh.p.length;i+=3){
     const x=barMesh.p[i]+hearthBarOrigin[0]+21.5,y=barMesh.p[i+1]+hearthBarOrigin[1]-1.51;
     if(Math.abs(Math.hypot(x,y)-.175)>.00001||Math.abs(barMesh.n[i+2])>.001||barMesh.e[i/3]!==-4)continue;
     if(Math.abs(Math.abs(barMesh.p[i+2]+hearthBarOrigin[2]-12.87)-.47)>.00001)continue;
     if(x*barMesh.n[i]+y*barMesh.n[i+1]<.17499)return false;
     seen++;
   }
   return seen>=84;
 })()`));
 assert.ok(run(`[-1,1].every(s=>{
   const wrist=Landmarks.hearthSleeve('forearm','bartender',s).wrist;
   const hand=Landmarks.restingCrewHand(s,true);
   return hand!==Landmarks.restingCrewHand(s)&&[wrist,hand].every(m=>m.uv.length===m.p.length*2/3&&
     m.uv.every((v,i)=>i%2?v>0&&v<.5:v>.5&&v<1));
 })`));
});
