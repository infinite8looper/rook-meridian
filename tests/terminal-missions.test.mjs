import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function terminal(slot='classic',system='New York',port='Manhattan'){
 const g=game();
 g.run(`mountViewer=()=>{};renderPortVista=()=>{};p=newPilot(${JSON.stringify(slot)});
 p.system=${JSON.stringify(system)};p.port=${JSON.stringify(port)};spawnLocal();mode='station';lastPortTab='dispatch';
 function findPosting(test){
  for(let visit=0;visit<220;visit++){
   p.dispatchVisit=visit;const list=terminalJobs(),i=list.findIndex(test);
   if(i!==-1)return {i,job:list[i]};
  }
  throw Error('Missing posting');
 }
 function signPosting(result){doAction('takeposting:'+result.i);finishApproach()}
 `);
 return g;
}

test('single-player stage bounds, 15-bit cosine roll, level and price are independent of wealth and settings',()=>{
 const {run}=terminal();
 for(const [d,expected] of [[0,1800],[.082100,2200],[.205130,3200],[.351000,3900],[.900380,7200],[38.983860,52000],[73.051361,60000]]){
  assert.equal(run('terminalReward(Math.fround('+d+'))'),expected);
 }
 assert.equal(run('JSON.stringify([.01,.0821,.90038,38.98386,99.9].map(terminalDifficultyLevel))'),'[1,1,13,37,43]');
 run(`const plan={minDifficulty:0,maxDifficulty:.112387,roll:()=>0};
 const draw=()=>terminalDifficulty(plan);const lo=draw();p.rank=38;p.credits=99999999;prefs.difficulty='Ace';`);
 assert.equal(run('draw()'),run('lo'));
 const factor=Math.fround(1.3689)**3;
 assert.equal(run('lo'),Math.fround(Math.fround(.112387)/factor));
 run("plan.roll=()=>.5");
 assert.equal(run('draw()'),Math.fround(Math.fround(.112387)-Math.cos(.5*Math.fround(Math.PI/2))*(Math.fround(.112387)-Math.fround(Math.fround(.112387)/factor))));
 run("plan.minDifficulty=3;plan.maxDifficulty=100");assert.equal(run('draw()'),0);
 run("p.chapter=13");assert.ok(run('draw()>20'));
 run("p.chapter=0;p.slot='free'");assert.ok(run('draw()>20'));
});

test('all six terminal objectives use the original eligible source zone, issuer opposition and critical loot types',()=>{
 const {run}=terminal('free');
 run(`const found={};
 for(const [system,port] of [['New York','Manhattan'],['Omicron Gamma','Crete']]){
  p.system=system;p.port=port;p.rep.Corsairs=60;spawnLocal();
  for(p.dispatchVisit=0;p.dispatchVisit<35;p.dispatchVisit++){
   const list=terminalJobs(),zones=new Set(list.map(j=>j.terminalZone.id));
   if(zones.size!==list.length)throw Error('Duplicate objective zone');
   for(const j of list){
    const site=dispatchReachableSites(j.employer).find(q=>q.id===j.terminalZone.id);
    const group=dispatchLocalRivals(site,j.employer);
    if(!site||!(group.length?group:dispatchRivals(j.employer,system)).includes(j.targetFaction))throw Error('Wrong enemy');
    if(j.reward!==terminalReward(j.difficulty,j.terminalType)||j.difficultyLevel!==terminalDifficultyLevel(j.difficulty)||j.rankRequired!==1)throw Error('Wrong offer');
    if(j.steps.some(st=>st.system!==system))throw Error('Wrong objective system');
    if(j.terminalType==='installation'&&(j.difficulty<Math.fround(.351002)||site.type==='field'))throw Error('Invalid installation');
    found[j.terminalType]=j;
   }
  }
 }`);
 assert.equal(run("Object.keys(found).sort().join(' ')"),'destroy installation leader recover return ships');
 assert.ok(run("found.return.steps[0].kind==='boardPrisoner'&&found.return.steps[1].targetName===found.return.issuer"));
 assert.ok(run("found.destroy.steps[0].criticalId>=1&&found.destroy.steps[0].criticalId<=31"));
 assert.ok(run("found.recover.steps.length===1&&found.recover.steps[0].criticalId>=32&&found.recover.steps[0].criticalId<=61"));
 assert.ok(run("found.installation.steps[0].terminalTargets[0].targetType==='platform'&&found.leader.steps[0].commander"));
});

test('delayed employer backup joins the physical battle, fires at a marked enemy and restores surviving seats',()=>{
 const {run}=terminal();
 run(`const signed=findPosting(j=>j.backup&&j.steps[0].terminalSupport.arrivals[0]===1);
 signPosting(signed);const def=p.mission.def,stage=step(),zone=chartJumpHolePoint(def.terminalZone.pos);
 flight.pos=zone.slice();updateBounty(.01);const foe=world.find(e=>!e.dead&&e.bountySlot===0);
 const helper=()=>world.find(e=>!e.dead&&e.terminalSupportSlot===0);
 updateBounty(.999);`);
 assert.ok(run("!helper()&&foe.model===def.terminalFighter.model&&dist(zone,p.mission.bounty.sites[0])===0"));
 run(`updateBounty(.002);const friend=helper();const second=world.find(e=>!e.dead&&e.terminalSupportSlot===1);
 if(second)destroyShip(second,false);
 friend.shield=0;hurt(friend,9,9,"laser",false);const savedHp=friend.health;
 friend.pos=V.add(foe.pos,V.mul(V.unit(terminalFlightOffset([0,0,-1])),125));
 const dir=V.unit(V.sub(foe.pos,friend.pos));
 friend.yaw=Math.atan2(dir[0],dir[2]);friend.pitch=Math.asin(dir[1]);
 friend.fire=0;const shell0=bolts.length;
 for(let i=0;i<25&&!bolts.slice(shell0).some(b=>b.source===friend.id);i++){advanceNpcWeapons(friend,.025);flyTerminalSupport(friend,.025)}
 const sent=bolts.slice(shell0).some(b=>b.source===friend.id&&b.victim===foe.id);
 const pose=friend.pos.slice(),clock=p.mission.bounty.support.elapsed;
 save();doAction('slot:classic');`);
 assert.ok(run("sent&&helper().faction===def.employer&&isFriendly(helper())"));
 assert.ok(run("helper().health===savedHp&&dist(helper().pos,pose)===0&&p.mission.bounty.support.elapsed===clock"));
 assert.ok(run("!second||!world.some(e=>!e.dead&&e.terminalSupportSlot===1)"));
});

test('a fitted weapons platform holds its published coordinates through combat and Continue, then settles at the signed price',()=>{
 const {run}=terminal('free','Omicron Gamma','Crete');
 run(`p.rep.Corsairs=60;const posting=findPosting(j=>j.terminalType==='installation'&&j.terminalZone.id==='zone_Hi02_destroy_vignette_4');
 signPosting(posting);flight.pos=obj().pos.slice();updateBounty(.03);
 const platform=()=>world.find(e=>e.bountySlot===0&&!e.dead),at=platform().pos.slice();
 for(let i=0;i<4;i++)updateLocalWorld(.03);platform().shield=0;hurt(platform(),4,4,"laser",false);
 const damaged=platform().health;
 const watchState=()=>JSON.stringify([platform().batteries,platform().batteryReload,platform().batteryTube]);
 const angles=watchState();save();doAction('slot:free');`);
 assert.ok(run("platform().perimeterWatch&&hasStrikeGeometry(platform())&&platform().batteries.length===4&&angles===watchState()"));
 assert.ok(run("platform().structure&&platform().faction===posting.job.targetFaction&&dist(platform().pos,at)===0&&platform().health===damaged"));
 run(`const globe=world.find(e=>e.name==='Crete'),chartCenter=chartJumpHolePoint(posting.job.terminalZone.pos);
 if(dist(chartCenter,globe.pos)<=globe.r+1500||dist(at,globe.pos)<=globe.r+1000||dist(at,chartCenter)>1000)throw Error('Unplayable encounter fix');
 const ordinary=makeEnemy(V.add(at,[0,0,300]),false,1),ordinaryFee=p.credits;
 ordinary.faction=posting.job.targetFaction;hurt(ordinary,100000,100000,'laser',true);
 if(!ordinary.dead||p.credits!==ordinaryFee+8*(85+p.chapter*12))throw Error('Ordinary reward changed');
 const cash=p.credits,priorKills=p.kills,victim=platform();
 const spec=U.guns.find(g=>g.kind==='laser'&&!g.turret);
 // One starter laser against an emplacement built for a full frontier bank.
 for(let i=0;i<12000&&!victim.dead;i++){
  const from=V.add(victim.pos,[0,0,-80]);launchBolt(from,[0,0,1000],{who:'player',damage:spec.damage,shieldDamage:spec.shieldDamage,weaponKind:spec.kind,weaponIndex:U.guns.indexOf(spec),ttl:1});
  updateProjectile(bolts.at(-1),.12);
 }`);
 assert.ok(run("victim.dead&&p.kills===priorKills+1&&playerEarnedPhantomLoot(victim)"));
 assert.ok(run("p.mission.terminalClosing&&p.credits===cash"));run("updateRadio(5.002)");
 assert.ok(run("!p.mission&&p.credits===cash+posting.job.reward"));
});

test('a terminal platform covers long-range guns and loses the individual barrels struck by the pilot',()=>{
 const {run}=terminal('free','Omicron Gamma','Crete');
 run(`p.rep.Corsairs=60;
 const post=findPosting(j=>j.terminalType==='installation'&&j.terminalZone.id==='zone_Hi02_destroy_vignette_4');
 signPosting(post);flight.pos=obj().pos.slice();updateBounty(.03);
 const base=()=>world.find(e=>e.bountySlot===0&&!e.dead);
 const battery=base(),axes=V.basis(battery.yaw,battery.pitch,battery.roll);
 const testRange=1450;
 flight.pos=V.add(battery.pos,V.mul(axes[2],testRange));flight.vel=[0,0,0];
 const range=battery.perimeterGun.range,stock=U.guns[battery.gunIndex];
 const tubes=()=>npcWeaponMounts(base()),keysBefore=()=>targetFittingRows(base()).map(m=>m.key).join();
 focusId=null;const select=patrolHelmControl();doAction(select.action);`);
 assert.ok(run("select.label==='Select platform'&&target()===battery"));
 run(`const scan=patrolHelmControl();flight.pos=V.add(battery.pos,V.mul(axes[2],2150));
 doAction(scan.action);`);
 assert.ok(run("scan.label==='Scan turrets'&&!battery.scanReport&&!patrolHelmControl()"));
 run("flight.pos=V.add(battery.pos,V.mul(axes[2],testRange));doAction(scan.action)");
 assert.ok(run("flight.showSchematic&&battery.scanReport.weapons.length===4&&!patrolHelmControl()"));
 assert.equal(run('keysBefore()'),'t0,t1,t2,t3');
 assert.ok(run('stock.range<testRange&&testRange<range&&range<2000&&scanWeaponRows(battery).every(w=>w.range===range&&w.rate===stock.rate)'));
 assert.ok(run("bountyOrders()[0]===step().text&&bountyOrders()[1].includes(displayDistance(range))&&post.job.brief.includes(displayDistance(range))"));
 run(`for(let i=0;i<120;i++)updateDefenseBattery(battery,flight,1/30);
 const fired=bolts.filter(b=>b.source===battery.id),poses=schematicMounts(battery);
 const exposed=tubes().find(m=>{
  selectTargetFitting(battery,m);
  const axis=V.unit(V.sub(aimSolution(battery),flight.pos));
  return weaponRayContact(flight.pos,axis,battery,range)?.mount?.key===m.key;
 });
 const aim=V.unit(V.sub(aimSolution(battery),flight.pos)),pin=poses[exposed.slot];
 const paint=()=>{let n=0;drawDefenseBattery(base(),{mesh:k=>{if(k==='cruiser-gun-barrels')n++}},0);return n};`);
 assert.ok(run('fired.length&&fired.every(b=>b.ttl*V.len(b.vel)>testRange)'));
 assert.ok(run('paint()===4&&dist(pin.anchor,defenseMount(battery,exposed.slot).anchor)<.001'));
 run(`const beam={...gun(),range,damage:36,shieldDamage:4,kind:'laser'};
 fireBeam(flight.pos,aim,beam,0);`);
 assert.ok(run('battery.shield>0&&!battery.fittingHealth?.[exposed.key]'));
 run(`battery.shield=0;const before=battery.health;
 fireBeam(flight.pos,aim,beam,0);`);
 assert.ok(run('battery.health===before&&targetFittingRows(battery)[exposed.slot].integrity===50'));
 run(`launchBolt(flight.pos,V.mul(aim,1600),{who:'player',damage:36,weaponKind:'laser',ttl:1});
 updateProjectile(bolts.at(-1),1);`);
 assert.ok(run('!battery.trackedGun&&battery.fittingHealth[exposed.key]===0&&tubes().length===3&&paint()===3'));
 run("save();doAction('slot:free')");
 assert.ok(run("paint()===3&&tubes().length===3&&keysBefore()==='t0,t1,t2,t3'&&bountyOrders()[1].startsWith('3 / 4')"));
 run(`bolts.length=0;for(let i=0;i<120;i++)updateDefenseBattery(base(),flight,1/30);`);
 assert.ok(run('bolts.length&&bolts.every(b=>b.mount!==exposed.key)'));
});

test('fully enclosed sites are omitted before sale and a prior signed flight is lifted to the surface once',()=>{
 const {run}=terminal('free','Omicron Gamma','Crete');
 run(`delete p.gammaOrbitSurvey;spawnLocal();p.rep.Corsairs=60;const source=dispatchObjectiveSites(p.system);
 const covered=source.filter(q=>/zone_Hi02_destroy_vignette_[123]$/.test(q.id));
 if(covered.length!==3||covered.some(q=>terminalSiteFix(q,p.system)))throw Error('Buried local site eligible');
 const job=findPosting(j=>j.terminalType==='installation');signPosting(job);
 flight.pos=obj().pos.slice();updateBounty(.02);save();
 const key=slotKey('free'),old=JSON.parse(localStorage.getItem(key)),before=old.mission.bounty;
 old.mission.def.terminalZone={...covered[0]};delete old.mission.def.terminalZone.operationalPos;
 const inside=chartJumpHolePoint(covered[0].pos);
 before.sites=[inside.slice()];before.ships[0].pos=V.add(inside,[25,0,10]);before.ships[0].health=71;
 old.loc.pos=V.add(inside,[0,30,0]);
 localStorage.setItem(key,JSON.stringify(old));doAction('slot:free');
 const fix=p.mission.bounty.sites[0],shipNow=()=>world.find(e=>!e.dead&&e.bountySlot===0),body=world.find(e=>e.kind==='planet');
 if(dist(fix,body.pos)<=body.r+1000||shipNow().health!==71||dist(shipNow().pos,V.add(fix,[25,0,10]))>.0001)throw Error('Legacy rescue failed');
 if(dist(flight.pos,V.add(fix,[0,30,0]))>.0001)throw Error('Pilot stranded under surface');
 save();doAction('slot:free');
 if(dist(p.mission.bounty.sites[0],fix)>0||shipNow().health!==71)throw Error('Save lifted twice');
 p.system='Omicron Theta';if(covered.some(q=>terminalSiteFix(q,'Omicron Gamma')))throw Error('Remote buried offer');
 `);
});

test('an eligible signed freight target reaches the actual second fix and pays on tractor receipt in space',()=>{
 const {run}=terminal();
 run(`const posting=findPosting(j=>j.terminalType==='recover');signPosting(posting);
 const marker=obj();flight.pos=marker.pos.slice();readRecoveryLog(marker);
 const s=p.mission.recovery,zone=chartJumpHolePoint(posting.job.terminalZone.pos);
 flight.pos=zone.slice();updateRecovery(.05);const carrier=world.find(e=>e.recoveryRole==='carrier'&&!e.dead);
 if(carrier.model!==posting.job.terminalFighter.model||dist(s.sites[1],zone)>1e-7)throw Error('Wrong carrier or site');
 hurt(carrier,1e5,1e5,"laser",false);const pod=world.find(e=>e.recoveryCase===0&&!e.dead);
 flight.pos=V.add(pod.pos,[0,0,220]);focusId=pod.id;const starting=p.credits;
 interact();updateSalvageTractor(.08);save();doAction('slot:classic');
 const restored=world.find(e=>e.recoveryCase===0&&!e.dead);
 `);
 assert.ok(run("restored?.tractor&&restored.criticalId===posting.job.steps[0].criticalId"));
 run("for(let i=0;i<140&&p.mission;i++)updateSalvageTractor(.025)");
 assert.ok(run("p.mission.terminalClosing&&p.credits===starting"));run("updateRadio(5.002)");
 assert.ok(run("!p.mission&&!p.port&&p.credits===starting+posting.job.reward"));
});

test('a single blast can destroy the live capsule and the surrendered tug in that order',()=>{
 const {run}=terminal();
 run(`const signed=findPosting(q=>q.terminalType==='return'&&!q.terminalPassage);signPosting(signed);
 const buoy=obj();flight.pos=buoy.pos.slice();readArrestLead(buoy,'scan');
 flight.pos=p.mission.arrest.sites[1].slice();updateArrest(.02);
 const tug=arrestShip('subject');tug.shield=0;tug.health=1;
 flight.pos=V.add(tug.pos,[0,0,30]);focusId=tug.id;flight.lastHit=simTime;updateArrest(.02);
 const offer=custodyGuide();flight.order={text:offer.title,control:offer.control};
 if(currentTask().action.press!=='custodyhelm:contact/KeyP/'+tug.id)throw Error('Surrender hidden by combat');
 doAction(offer.control.action);
 const pod=obj(),w=U.secondaries.find(s=>s.registry==='Javelin');
 distributeAreaBlast(areaBlastEvent({who:'player',pos:pod.pos,vel:[0,0,1],
   damage:w.damage,shieldDamage:w.shieldDamage,weaponKind:'explosive'},w,pod.pos),
   {entity:pod,point:pod.pos});`);
 assert.ok(run('pod.dead&&tug.dead'));
 assert.match(run('p.mission.terminalClosing.reason'),/pressure/);
});

test('a live capsule takes priority under fire and its loss closes the posting even after Continue',()=>{
 const {run}=terminal();
 run(`const signed=findPosting(q=>q.terminalType==='return'&&!q.terminalPassage);signPosting(signed);
 const cash=p.credits,buoy=obj();
 flight.pos=buoy.pos.slice();readArrestLead(buoy,'scan');
 flight.pos=p.mission.arrest.sites[1].slice();updateArrest(.02);
 hurt(arrestShip('subject'),1e5,1e5,'laser',false);
 const capsule=obj();flight.pos=V.add(capsule.pos,[0,0,300]);
 const threat=add('enemy','Inside escort',V.add(flight.pos,[0,0,150]),{mission:true});
 flight.lastHit=simTime;focusId=threat.id;
 function capsuleAction(){const g=custodyGuide();flight.order={text:g.title,control:g.control};return currentTask().action.press}`);
 assert.equal(run('capsuleAction()'),run("'custodyhelm:pod/KeyN/'+capsule.id"));
 assert.equal(run('focusId=capsule.id;capsuleAction()'),run("'custodyhelm:pod/KeyB/'+capsule.id"));
 run(`damageArrestPod(capsule,1e4);updateFlight(.02);`);
 assert.match(run('p.mission.terminalClosing.reason'),/pressure/);
 run(`save();doAction('slot:classic');for(let i=0;i<110;i++)updateFlight(.05)`);
 assert.ok(run("!p.mission&&p.credits===cash&&mode==='flight'"));
});

test('a signed cross-border arrest follows its actual reciprocal gate, recovers the prisoner and settles after docking at the issuing berth',()=>{
 const {run}=terminal('free','Frankfurt','Fulda Border Station');
 run(`const signed=findPosting(q=>q.terminalType==='return'&&q.terminalPassage);signPosting(signed);
 const posting=signed.job,fee=posting.reward,cash=p.credits,route=posting.terminalPassage;
 function flyPostingGate(entrance){
  const g=obj();
  if(g?.builtGate?.id!==entrance)throw Error('Missing assigned mouth '+entrance+' / '+g?.name);
  flight.pos=builtGatePoint(g,builtGateDockMount);flight.vel=[0,0,0];flight.throttle=flight.speed=0;focusId=g.id;
  keyFlight('F3',{});for(let i=0;i<30&&!transit;i++)updateFlight(1/60);
  if(transit?.passagePhase!=='launch')throw Error('No actual gate launch');
  for(let i=0;i<150&&transit?.passagePhase!=='in';i++)updateTransit(.1);
  if(transit?.passagePhase!=='in')throw Error('No receiving transit');
  updateTransit(3.2);save();doAction('slot:free');
  for(let i=0;i<60&&transit;i++)updateTransit(.1);
 }
 save();doAction('slot:free');flyPostingGate(route.id);
 const signedZone=chartJumpHolePoint(posting.terminalZone.pos),lead=obj();
 if(!lead?.arrestLead)throw Error('No outgoing flight record');
 flight.pos=lead.pos.slice();readArrestLead(lead,'scan');flight.pos=signedZone.slice();updateArrest(.02);
 const shipAtSite=arrestShip('subject');if(shipAtSite.model!==posting.terminalFighter.model||dist(shipAtSite.pos,signedZone)>.01)throw Error('Wrong destination or ship');
 hurt(shipAtSite,1e5,1e5,'laser',false);
 const pod=obj();flight.pos=V.add(pod.pos,[0,0,540]);keyFlight('KeyB',{shiftKey:true});updateSalvageTractor(.6);
 const haul=pod.tractor.haul,pose=pod.pos.slice();save();doAction('slot:free');
 const continued=obj();if(!continued?.terminalPrisoner||continued.tractor.haul!==haul||dist(continued.pos,pose)>0)throw Error('Tow changed on Continue');
 for(let i=0;i<80&&p.mission.step===0;i++)updateSalvageTractor(.02);
 `);
 assert.ok(run("p.mission.step===1&&p.mission.prisoner&&p.credits===cash&&obj().builtGate.id===route.backId"));
 run(`flyPostingGate(route.backId);
 if(p.system!==posting.origin||obj()?.name!==posting.issuer)throw Error('Wrong receiving desk');
 dockAt(obj());if(!p.mission.terminalClosing||arrestDeskReady()||cash!==p.credits)throw Error('Premature or missing landing receipt');
 updateTerminalClosing(5.002);`);
 assert.ok(run("!p.mission&&p.port===posting.issuer&&p.credits===cash+fee"));
});

test('a distant installation acquires no world coordinates at signing and restores the target-system frame once',()=>{
 const {run}=terminal('free','Honshu','Aomori Station');
 run(`const signed=findPosting(j=>j.terminalType==='installation'&&j.system==='Sigma-19');
 signPosting(signed);const targetZone=signed.job.terminalZone;
 if(p.mission.bounty.sites!=null)throw Error('Premature chart transform');
 save();doAction('slot:free');const assigned=obj();
 flight.pos=builtGatePoint(assigned,builtGateDockMount);flight.vel=[0,0,0];flight.throttle=flight.speed=0;
 focusId=assigned.id;keyFlight('F3',{});for(let i=0;i<30&&!transit;i++)updateFlight(1/60);
 for(let i=0;i<180&&transit;i++)updateTransit(.1);
 const location=chartJumpHolePoint(targetZone.pos);
 const firstFix=obj().pos.slice();save();doAction('slot:free');`);
 assert.ok(run("p.system==='Sigma-19'&&obj().bountyFix&&dist(firstFix,location)===0&&dist(obj().pos,location)===0"));
});

test('a signed unassisted second flight joins the last hostile, keeps its formation and survives Continue',()=>{
 const {run}=terminal();
 run(`const picked=findPosting(j=>j.terminalType==='ships'&&j.system===p.system&&!j.backup&&j.steps[0].reserve&&j.steps[0].wing>=2);
 signPosting(picked);flight.pos=obj().pos.slice();updateBounty(.02);
 const st=step(),state=p.mission.bounty,liveSeats=()=>world.filter(e=>!e.dead&&e.bountyLeg===0);
 const first=liveSeats(),zone=state.sites[0],chartSpace=j=>V.sub(chartJumpHolePoint(j),chartJumpHolePoint([0,0,0]));
 const firstWing=first.every((e,i)=>dist(V.sub(e.pos,first[0].pos),terminalFighterSeat(i))<1e-7);
 for(let i=0;i<st.wing-2;i++)destroyShip(first[i],false);`);
 assert.ok(run("firstWing&&liveSeats().length===2&&!state.relief&&V.dot(V.basis(first[0].yaw,0)[2],V.unit(chartSpace([0,0,-1])))>.999999"));
 run(`focusId=first.at(-1).id;destroyShip(first.at(-2),false);
 const escort=liveSeats().find(e=>e.bountySlot===st.wing);
 const arrival=V.sub(escort.pos,zone),sourceX=V.unit(chartSpace([1,0,0]));
 const captureSeats=()=>liveSeats().sort((a,b)=>a.bountySlot-b.bountySlot).map(e=>[e.bountySlot,e.pos,e.vel,e.health,e.faction]);
 const joined=JSON.stringify(captureSeats());`);
 assert.ok(run("state.relief&&liveSeats().length===1+st.reserve&&focusId===first.at(-1).id"));
 assert.ok(run("Math.abs(V.dot(arrival,sourceX))<1e-6&&Math.abs(V.len(arrival)-2625)<1e-7"));
 assert.ok(run("liveSeats().filter(e=>e.bountySlot>=st.wing).every((e,i)=>dist(V.sub(e.pos,escort.pos),terminalFighterSeat(i))<1e-7)"));
 run("save();doAction('slot:classic');");assert.equal(run("JSON.stringify(captureSeats())===joined"),true);
 run("for(const e of liveSeats().filter(e=>e.bountySlot>=st.wing))destroyShip(e,false);save();doAction('slot:classic');");
 assert.ok(run("liveSeats().length===1&&obj()?.id===liveSeats()[0].id&&!p.mission.terminalClosing"));
 run("const payment=p.credits;destroyShip(liveSeats()[0],false);updateRadio(5.01)");
 assert.ok(run("!p.mission&&p.credits===payment+picked.job.reward"));
});

test('pre-upgrade signed wings keep old positions, missing retired slots and the reserve admission threshold',()=>{
 const {run}=terminal();
 run(`const picked=findPosting(j=>j.terminalType==='ships'&&j.system===p.system&&!j.backup&&j.steps[0].reserve);
 signPosting(picked);flight.pos=obj().pos.slice();updateBounty(.02);
 const st=step(),state=p.mission.bounty;
 const firstAt=[...state.sites[0]];const pilotOne=world.find(e=>e.bountySlot===0);pilotOne.pos=firstAt.slice();
 save();const prior=JSON.parse(localStorage.getItem(slotKey('classic')));delete prior.mission.bounty.firstEntry;
 for(let i=1;i<st.wing;i++)prior.mission.bounty.ships[i]={down:true};
 localStorage.setItem(slotKey('classic'),JSON.stringify(prior));doAction('slot:classic');updateBounty(.01);
 const active=()=>world.filter(e=>!e.dead&&e.bountyLeg===0);`);
 assert.ok(run("active().length===1+st.reserve&&dist(active().find(e=>e.bountySlot===0).pos,firstAt)===0"));
 run(`save();const oldRelief=JSON.parse(localStorage.getItem(slotKey('classic')));
 delete oldRelief.mission.bounty.firstEntry;delete oldRelief.mission.bounty.ships[0];
 localStorage.setItem(slotKey('classic'),JSON.stringify(oldRelief));doAction('slot:classic');`);
 assert.ok(run("active().length===st.reserve&&active().every(e=>e.bountySlot>=st.wing)"));
});

test('a large solid inside the entire reserve ring forces the next search radius and clears each fitted seat',()=>{
 const {run}=terminal();
 run(`const posting=findPosting(j=>j.terminalType==='ships'&&j.system===p.system&&!j.backup&&j.steps[0].reserve);
 signPosting(posting);flight.pos=obj().pos.slice();updateBounty(.02);
 const arena=p.mission.bounty,st=step(),center=arena.sites[0],wall=add('rock','Obstructed bearing',center.slice(),{r:3890});
 const original=world.filter(e=>!e.dead&&e.bountySlot!=null);
 for(const e of original.slice(1))destroyShip(e,false);
 const later=world.filter(e=>!e.dead&&e.bountySlot>=st.wing);
 const separation=later.map(e=>dist(e.pos,wall.pos)-wall.r);`);
 assert.ok(run("later.length===st.reserve&&Math.abs(dist(arena.reliefEntry,center)-5250)<1e-7&&Math.min(...separation)>1000"));
 assert.ok(run("V.len(V.sub(terminalFighterSeat(7),terminalFighterSeat(8)))>40"));
});

test('a signed eight-ship Junker roster uses the CSV seats and preserves its eighth pilot through Continue',()=>{
 const {run}=terminal();
 run(`const picked=findPosting(j=>j.terminalType==='ships'&&j.system===p.system&&!j.backup&&j.steps[0].reserve);
 signPosting(picked);const st=step();p.mission.def.targetFaction='Junkers';
 // A portable slot can already promise eight fighters; preserve those names and models.
 st.wing=st.reserve=8;st.terminalTargets=Array.from({length:16},(_,i)=>({enemyName:'Junker '+(i+1),model:31}));
 flight.pos=obj().pos.slice();updateBounty(.02);
 const wing=()=>world.filter(e=>!e.dead&&e.bountySlot!=null).sort((a,b)=>a.bountySlot-b.bountySlot);
 const coordinates=[[0,0,0],[-43,10,0],[26,8,21],[53,-10,52],[-56,-5,50],[-23,15,77],[-15,4,49],[24,5,70]];
 const matches=list=>list.length===8&&list.every((e,i)=>dist(V.sub(e.pos,list[0].pos),V.sub(chartJumpHolePoint(coordinates[i]),chartJumpHolePoint([0,0,0])))<1e-6);
 const firstMatches=matches(wing());
 for(const e of wing().slice(0,7))destroyShip(e,false);
 const reserveMatches=matches(wing().slice(1)),all=wing().map(e=>[e.bountySlot,e.pos,e.yaw,e.name]);
 save();doAction('slot:classic');`);
 assert.ok(run("firstMatches&&reserveMatches&&wing().length===9&&JSON.stringify(wing().map(e=>[e.bountySlot,e.pos,e.yaw,e.name]))===JSON.stringify(all)"));
});

function assistedFlight(firstDelay){
 const g=terminal();
 g.run(`const picked=findPosting(j=>j.terminalType==='ships'&&j.system===p.system&&j.steps[0].reserve&&j.steps[0].terminalSupport?.arrivals[0]===${firstDelay});
 signPosting(picked);flight.pos=obj().pos.slice();updateBounty(.02);
 const st=step(),state=()=>p.mission.bounty,first=()=>world.filter(e=>!e.dead&&e.bountySlot<st.wing);
 const escortSeats=()=>world.filter(e=>!e.dead&&e.terminalSupportSlot!=null).sort((a,b)=>a.terminalSupportSlot-b.terminalSupportSlot);
 const enemies=()=>world.filter(e=>!e.dead&&e.bountyLeg===0);
 const leaveOne=()=>{for(const e of first().slice(1))destroyShip(e,false)};
 const resumePilot=()=>{save();doAction('slot:classic')};`);
 return g;
}
test('patrol orders keep hostile reserves separate from the allied roll',()=>{
 const {run}=assistedFlight(60);
 run("const before=bountyOrders();updateBounty(24)");
 assert.match(run('reliefTelemetry()'),/^Allies · .* in 36 s$/);
 run("updateBounty(36);const joined=bountyOrders()");
 assert.match(run('reliefTelemetry()'),/^Allies · /);
 assert.match(run('before[0]'),/hostiles? · \d+ in reserve/);
 assert.ok(run("joined[1].includes('Allies · '+p.mission.def.patrolCrew.name)&&joined[1].includes('still flying')"));
 assert.doesNotMatch(run('joined[1]'),/in reserve/);
 run('leaveOne();updateBounty(45)');
 assert.ok(run('state().relief'));
 assert.doesNotMatch(run('bountyOrders().join(" ")'),/in reserve/);
});

test('one-second employer group precedes the reserve even after a pre-arrival kill, with an all-dead shortcut',()=>{
 for(const wipe of [false,true]){
  const {run}=assistedFlight(1);
  run("updateBounty(.23);leaveOne()");
  assert.ok(run("!state().relief&&escortSeats().length===0&&first().length===1"));
  run("resumePilot()");
  if(wipe)run("destroyShip(first()[0],false)");
  else{
   run("updateBounty(.769)");assert.ok(run("!state().relief&&escortSeats().length===0"));
   run("updateBounty(.002)");
  }
  assert.ok(run("state().relief&&escortSeats().length===st.terminalSupport.count&&enemies().some(e=>e.bountySlot===st.wing)"));
  assert.equal(run("state().support.joined[0]"),wipe?.23:1);
 }
});
test('three employer flights arm relative to actual reserve arrival and preserve each real timestamp',()=>{
 const {run}=assistedFlight(9);
 run("updateBounty(45);const oldCount=first().length;leaveOne()");
 assert.ok(run("oldCount>=2&&state().reliefAt===45&&!escortSeats().length"));
 run("updateBounty(8.999);resumePilot()");assert.ok(run("!escortSeats().length"));
 run("updateBounty(.002);destroyShip(escortSeats()[0],false);updateBounty(24.998);resumePilot()");
 assert.ok(run("state().support.joined.length===1&&state().support.joined[0]===54&&!escortSeats().some(e=>e.terminalSupportSlot===0)"));
 run("updateBounty(.002);updateBounty(25);resumePilot()");
 assert.ok(run("JSON.stringify(state().support.joined)==='[54,79,104]'&&escortSeats().length===3*st.terminalSupport.count-1"));
});
test('absolute 60-second ally arms one optional hostile flight at +240; clear early or finish the late hostiles',()=>{
 for(const early of [false,true]){
  const {run}=assistedFlight(60);
  run("updateBounty(59.999);resumePilot()");assert.ok(run("!escortSeats().length&&!state().relief"));
  run("updateBounty(.002);const extra=st.terminalLateFlight.count;updateBounty(239.998);resumePilot()");
  assert.ok(run("escortSeats().length===st.terminalSupport.count&&!state().lateArrived"));
  if(early){
   run("leaveOne();for(const e of enemies())destroyShip(e,false)");
   assert.ok(run("p.mission.terminalClosing&&!state().lateArrived"));
  }else{
   run("updateBounty(.002);const last=()=>enemies().filter(e=>e.bountySlot>=st.wing+st.reserve);const ids=last().map(e=>e.bountyRegistry);leaveOne();resumePilot()");
   assert.ok(run("state().lateArrived&&!state().relief&&last().length===extra&&JSON.stringify(last().map(e=>e.bountyRegistry))===JSON.stringify(ids)"));
   run("for(const e of last())destroyShip(e,false)");
   assert.ok(run("state().relief&&enemies().length===st.reserve+1&&!p.mission.terminalClosing"));
   run("for(const e of enemies())destroyShip(e,false)");
   assert.ok(run("p.mission.terminalClosing"));
  }
 }
});

test('an already-issued legacy employer flight retains its casualties and arms its own next group on Continue',()=>{
 const {run}=assistedFlight(9);
 run(`save();const old=JSON.parse(localStorage.getItem(slotKey('classic')));
 const support=old.mission.bounty.support;delete support.joined;delete support.entries;support.elapsed=32.25;
 support.ships[0]={down:true};
 const member=[1234,270,440];if(st.terminalSupport.count>1)support.ships[1]={pos:member,health:71};
 localStorage.setItem(slotKey('classic'),JSON.stringify(old));doAction('slot:classic');`);
 assert.ok(run("!state().relief&&JSON.stringify(state().support.joined)==='[9]'&&!escortSeats().some(e=>e.terminalSupportSlot===0)"));
 assert.ok(run("st.terminalSupport.count===1||dist(escortSeats().find(e=>e.terminalSupportSlot===1).pos,member)===0"));
 run("updateBounty(1.751);resumePilot()");
 assert.ok(run("!state().relief&&JSON.stringify(state().support.joined)==='[9,34]'&&escortSeats().some(e=>e.terminalSupportSlot===st.terminalSupport.count)"));
});

test('every fresh clearing branch draws two groups and retains the four-to-two-to-one support split',()=>{
 const {run}=terminal();
 const rows=JSON.parse(run(`JSON.stringify([.45,.85].map(leaf=>Array.from({length:7},(_,i)=>{
  const dice=[leaf,(i+.5)/7],v=terminalVignette(.1,()=>dice.shift(),'field');return [v.reserve,v.backup];
 })))`));
 assert.deepEqual(rows[0],[[1],[1],[1],[1],[60],[60],[9,34,59]].map(times=>[true,times]));
 assert.ok(rows[1].every(([reserve,times])=>reserve&&times.length===0));
});

test('a pre-upgrade signed single-wave job closes on its original roster without growing a reserve or a late flight',()=>{
 const {run}=assistedFlight(60);
 run(`save();const signed=JSON.parse(localStorage.getItem(slotKey('classic')));
 const stage=signed.mission.def.steps[signed.mission.step];
 stage.reserve=0;stage.terminalTargets.length=stage.wing;delete stage.terminalLateFlight;
 delete signed.mission.bounty.support.joined;delete signed.mission.bounty.support.entries;
 localStorage.setItem(slotKey('classic'),JSON.stringify(signed));doAction('slot:classic');
 updateBounty(301);const old=first().length;
 for(const e of first())destroyShip(e,false);`);
 assert.ok(run("old===stage.wing&&p.mission.terminalClosing&&!state().relief&&!state().lateArrived"));
 run("const starting=p.credits;updateRadio(5.002);");assert.ok(run("!p.mission&&p.credits===starting+picked.job.reward"));
});

for(const support of [false,true])for(const warn of [true,false])test('Pale Reach patrol '+(support?'with cover ':'solo ')+(warn?'warns the ferry before relief':'misses the ferry after relief')+' and keeps its outcome after Continue',()=>{
 const {run}=terminal('classic','California','Willard Research Station');
 run(`p.chapter=3;p.rank=6;p.paleWatch={rescue:'the lab',hulls:{guard:61},copy:'control'};
 const selected=findPosting(j=>j.patrolCall?.ward&&!!j.patrolCrew===${support}),fee=selected.job.reward,initial=p.credits;
 const desk=terminalDeskBody(terminalJobs());
 const zone=bountyLayout(selected.job)[0],berth=contactFix(laneRoutePort(p.port));
 const expected=(dist(zone,berth)/1000).toFixed(1);
 signPosting(selected);flight.pos=obj().pos.slice();updateBounty(.02);
 const living=()=>world.filter(e=>!e.dead&&e.bountyLeg===0);
 const scan=ship=>{flight.pos=V.add(ship.pos,[0,0,800]);focusId=ship.id;scanTarget()};
 const first=living()[0];flight.pos=V.add(first.pos,[0,0,3000]);scanShip(first);
 if(selected.job.patrolCrew)updateBounty(1);`);
 assert.ok(run("desk.includes('Morning Rounds')&&desk.includes(expected+' km')&&!p.mission.bounty.warned"));
 if(warn){
  run('scan(first);scan(first)');
  assert.equal(run('first.scanReport.activity'),'False clearance · Morning Rounds');
  run('save();doAction("slot:classic")');
  assert.ok(run("p.mission.bounty.warned&&bountyOrders()[1].includes('warned')"));
 }
 run(`const initialWing=living();for(const e of initialWing.slice(1))destroyShip(e,false);
  scan(initialWing[0]);`);
 assert.ok(run('p.mission.bounty.relief'));
 assert.equal(run('!!p.mission.bounty.warned'),warn);
 run(`for(const e of living())destroyShip(e,false);updateRadio(5.01);save();doAction("slot:classic")`);
 assert.ok(run("!p.mission&&p.credits===initial+fee&&p.paleWatch.ferry.ship==='Morning Rounds'"));
 assert.equal(run('p.paleWatch.ferry.early'),warn);
 if(support)assert.ok(run("p.lastPatrolCall.ship==='Morning Rounds'&&p.patrolPost.some(n=>n.ship===selected.job.patrolCrew.name)"));
 assert.ok(run('paleWatchLog().includes(p.paleWatch.ferry.line)'));
 assert.equal(run("p.log.filter(x=>x.includes('Sent the correction')).length"),warn?1:0);
 run("p.port='Willard Research Station'");
 assert.ok(run("patrolMail().includes('Morning Rounds')&&!terminalJobs().some(j=>j.patrolCall?.ward)"));
});

test('the Greyhaven board gives different crews their own clearances and measures from the landing ring',()=>{
 const {run}=terminal('classic','Leeds','Leeds');
 run(`p.chapter=4;p.rank=8;p.greyhavenSurvey=1;spawnLocal();
 let offers;
 for(let n=0;n<100;n++){
  p.dispatchVisit=n;offers=terminalJobs();
  if(offers.filter(j=>j.patrolCall).length>=5)break;
 }
 const calls=offers.filter(j=>j.patrolCall).map(j=>j.patrolCall.ship);
 const berth=contactFix(laneRoutePort('Leeds'));`);
 assert.ok(run("calls.length>=5&&new Set(calls).size===calls.length"));
 assert.ok(run("offers.filter(j=>j.patrolFix).every(j=>j.patrolFix.km===(dist(berth,bountyLayout(j)[0])/1000).toFixed(1))"));
});

test('the route on the terminal uses the live intercept lanes and excludes the time spent coupled',()=>{
 const {run}=terminal('classic','Leeds','Leeds');
 run(`p.chapter=4;p.rank=8;p.greyhavenSurvey=1;spawnLocal();
 const posting=findPosting(j=>j.patrolFix&&postingLaneHint(j).includes('2 lane legs'));
 const job=posting.job,preview=postingLaneHint(job);
 const lanes=world.filter(e=>e.kind==='lane');
 const origin=contactFix(laneRoutePort(p.port)),site=bountyLayout(job)[0];
 const path=npcLanePlan({pos:origin},{pos:site}).entries.map(getE);
 const outside=dist(origin,path[0].pos)+dist(getE(path[0].mate).pos,path[1].pos)+dist(getE(path[1].mate).pos,site);
 for(const lane of lanes)lane.convoyJammed=true;`);
 assert.ok(run("preview.includes((outside/1000).toFixed(1)+' km outside')&&preview.includes('Plot intercept')"));
 assert.equal(run("postingLaneHint(job)"),'');
 run("for(const lane of lanes)delete lane.convoyJammed;signPosting(posting);consoleCommand('intercept')");
 assert.ok(run("flight.localCourse.itinerary.join()===path.map(e=>e.id).join()&&flight.auto===path[0].id"));
});

for(const read of [true,false])test('Greyhaven dead letters · '+(read?'send the forwarding list':'lose the archive')+' and settle only once',()=>{
 const {run}=terminal('classic','Leeds','Leeds');
 run(`p.chapter=4;p.rank=8;p.tobinGift=true;
 findPosting(j=>j.terminalType==='installation'&&j.system==='Leeds');
 const original=terminalJobs(),before=p.credits;
 p.noonCopy={post:'deep',stamp:'12:00:21'};
 const offers=terminalJobs(),i=offers.findIndex(j=>j.patrolCall?.mail),job=offers[i];
 const plan=j=>[j.key,j.reward,j.terminalZone,j.steps];
 const note=()=>reportNote({id:'beckford'});
 const platform=()=>world.find(e=>e.bountySlot===0&&!e.dead);
 const resume=()=>{save();doAction('slot:classic')};`);
 assert.ok(run("offers.filter(j=>j.patrolCall?.mail).length===1&&job.patrolFix&&job.title==='Dead letters'"));
 assert.doesNotMatch(run('job.brief'),/individual guns/);
 assert.ok(run("JSON.stringify(original.map(plan))===JSON.stringify(offers.map(plan))"));
 run(`signPosting({i,job});flight.pos=obj().pos.slice();updateBounty(.02);
 const readAt=d=>{flight.pos=V.add(platform().pos,[0,0,d]);focusId=platform().id;scanTarget()};
 readAt(2600);`);
 assert.ok(run("!p.mission.bounty.warned&&bountyOrders()[1].includes('Scan the platform')"));
 run(`const office=t=>{
  const parts=[],lights=[];
  drawContact(platform(),{gl:true,mesh:(id,build,center,scale,basis)=>parts.push({id,m:build(),basis}),
    glow:(at,color)=>lights.push(color)},{eye:flight.pos},t);
  return {parts,lights};
 };
 const first=office(0),second=office(2),capacity=platform().maxHealth;
 platform().health-=33;`);
 assert.ok(run("platform().sortingOffice&&first.parts.map(q=>q.id).join()==='sorting-office,mail-train'"));
 assert.ok(run("first.parts.every(({m},i)=>m===second.parts[i].m&&m.p.every(Number.isFinite)&&m.p.length===m.n.length&&m.p.length===m.c.length)"));
 assert.ok(run("first.parts[0].basis.join()===second.parts[0].basis.join()&&first.parts[1].basis.join()!==second.parts[1].basis.join()"));
 if(read)run('readAt(1200);readAt(1200)');
 run("resume()");
 assert.ok(run("platform().maxHealth===capacity&&platform().health===capacity-33"));
 assert.equal(run("office(3).lights[0]!==first.lights[0]"),read);
 assert.equal(run("!!p.mission.bounty.warned"),read);
 assert.ok(run("!p.noonCopy.mail&&p.credits===before"));
 run("destroyShip(platform(),false);updateRadio(5.01);resume();updateRadio(6)");
 assert.ok(run("!p.mission&&p.credits===before+job.reward&&note().includes('forty cups')&&note().includes(p.noonCopy.mail.line)"));
 assert.equal(run('p.noonCopy.mail.early'),read);
 assert.equal(run("p.log.filter(x=>x.includes('forwarding list to Els')).length"),read?1:0);
 run(`const offices=()=>Object.values(p.notebook).filter(e=>e.sortingOffice);
 recordPilotInventory();recordPilotInventory();
 const entry=offices()[0],belt=[];
 const view=notebookModel(entry,{mesh:(key,build,pos,size,axes)=>belt.push({mesh:build(),pos,size,axes})});
 view.extra();gameClock+=2;view.extra();`);
 assert.ok(run("offices().length===1&&entry.system==='Leeds'&&notebookNote(entry).includes(p.noonCopy.mail.line)"));
 assert.ok(run("view.mesh===Landmarks.sortingOffice()&&belt.every(q=>q.mesh===Landmarks.mailTrain()&&q.pos===view.position&&q.size===view.size)"));
 assert.ok(run("belt[0].axes.join()!==belt[1].axes.join()"));
 run("p.port='Leeds'");
 assert.ok(run("patrolMail().includes('Dead letters')&&!terminalJobs().some(j=>j.patrolCall?.mail)"));
});

test('a signed relief crew carries its callsigns, losses and bar mail across a reload',()=>{
 const {run}=assistedFlight(9);
 run(`const crew=p.mission.def.patrolCrew;
 updateBounty(45);leaveOne();updateBounty(9);updateBounty(25);
 const count=escortSeats().length,one=escortSeats()[0].name;
 damageEscort(escortSeats()[0],1e6);resumePilot();
 const order=bountyOrders()[1],two=escortSeats()[0].name;
 for(const e of enemies())destroyShip(e,false);
 updateRadio(5.002);resumePilot();`);
 assert.ok(run("one===crew.name+' 1'&&two===crew.name+' 2'&&order.includes((count-1)+' of '+count)"));
 assert.ok(run("p.lastPatrolCall.sent===count&&p.lastPatrolCall.lost.join()==='1'&&p.lastPatrolCall.line.includes(crew.missing)"));
 assert.ok(run("!patrolMail()&&(p.port=p.lastPatrolCall.port,patrolMail().includes(one))"));
});

test('relief pilots only appear on the return sheet if they actually launched',()=>{
 for(const when of ['early','safe','missing']){
  const {run}=assistedFlight(60);
  if(when!=='early')run('updateBounty(60)');
  if(when==='missing')run('for(const ship of escortSeats())destroyShip(ship,false)');
  run(`const crew=p.mission.def.patrolCrew;
  while(enemies().length)destroyShip(enemies()[0],false);
  updateRadio(5.002);const note=p.lastPatrolCall`);
  assert.equal(run('note.sent'),when==='early'?0:run('st.terminalSupport.count'));
  assert.equal(run('note.lost.length'),when==='missing'?run('note.sent'):0);
  assert.ok(run("note.line.includes("+(when==='early'?"'rail'":when==='safe'?"crew.safe":"'flight recording'")+")"));
 }
});

test('a relief wingmate can draw pursuit ahead of the lead and requests cover once across saves',()=>{
 const {run}=assistedFlight(9);
 run(`updateBounty(45);leaveOne();updateBounty(9);updateBounty(25);
 const [lead,wing]=escortSeats(),attacker=enemies()[0];
 lead.pos=V.add(attacker.pos,[500,0,0]);wing.pos=V.add(attacker.pos,[100,0,0]);
 const targetAt=range=>patrolCoverTarget(attacker,[lead,wing],range);
 const chosen=targetAt(800)===wing&&!targetAt(90);
 wing.docked=true;const skipped=targetAt(800)===lead;wing.docked=false;
 wing.health=wing.maxHealth*.55;
 const calls=[];notify=text=>calls.push(text);
 flyTerminalSupport(wing,.01);resumePilot();flyTerminalSupport(escortSeats()[1],.01);`);
 assert.ok(run('chosen&&skipped'));
 assert.equal(run("calls.filter(t=>t.includes(wing.name)&&t.includes('Draw their fire')).length"),1);
});

test('the center instrument distinguishes waiting, an intact launch, a damaged wingmate and a lost signal',()=>{
 const {run}=assistedFlight(1);
 assert.match(run('reliefTelemetry()'),/first contact/);
 run('updateBounty(1);const pilot=escortSeats()[0]');
 assert.match(run('reliefTelemetry()'),/Hulls intact/);
 run('pilot.health=pilot.maxHealth*.4');
 assert.equal(run('reliefTelemetry()'),run("pilot.name+' · Cover requested · 40% hull'"));
 run('damageEscort(pilot,1e5);resumePilot()');
 assert.match(run('reliefTelemetry()'),/Lost 1/);
 run('while(enemies().length)destroyShip(enemies()[0],false)');
 assert.equal(run('reliefTelemetry()'),'');
});

test('a later posting leaves prior mail at the right bar, including pilots with one legacy report',()=>{
 const {run}=terminal('classic','Kyushu','Kyushu');
 run(`p.chapter=7;p.metHasumi=true;
 const balance=p.credits,home={type:'planet',system:'Kyushu',name:'Kyushu'};
 p.lastPatrolCall={ship:'Tumbler',line:'Three signed canopies.',system:p.system,port:p.port};
 recordPatrolMail({ship:'Chalk',line:'Students on the deck.',system:'New Tokyo',port:'Shinagawa Station'});
 recordPatrolMail({ship:'Sparrow',line:'Boots by the lock.',system:p.system,port:p.port});
 const desk=()=>stationPage('bar'),file=n=>doAction('patrolmail:'+n);
 file(2);desk();file(0);`);
 assert.ok(run("patrolMail().includes('Boots by the lock')&&!patrolMailArchive(home)"));
 run("file(2);file(2);startPilot('classic');desk()");
 assert.ok(run("patrolMail().includes('Three signed canopies')&&patrolMailArchive(home).includes('Boots by the lock')"));
 run("file(0);file(0);startPilot('classic');desk()");
 assert.match(run('patrolMailArchive(home)'),/<details open><summary>Tumbler<\/summary>.*<details><summary>Sparrow<\/summary>/);
 assert.ok(run("!patrolMail()&&p.credits===balance&&!patrolMailArchive({...home,type:'ship'})"));
 assert.ok(run("patrolMailArchive(home).includes('Three signed canopies')&&!patrolMailArchive(home).includes('Students')"));
 run("p.system='New Tokyo';p.port='Shinagawa Station';spawnLocal();desk()");
 assert.match(run('patrolMail()'),/Students on the deck/);
 run("file(1)");
 assert.ok(run("!patrolMail()&&patrolMailArchive({type:'station',system:p.system,name:p.port}).includes('Students')"));
});

test('Every relief shift has a follow-up and the Tumbler fitter only retires once',()=>{
 const {run}=terminal();
 run(`function shift(index){
   const job={steps:[{wing:3,terminalSupport:{count:2,arrivals:[1]}}]};
   briefPatrolCrew(job,index);return job;
  }
  const visits=Array.from({length:9},(_,i)=>{
   const first=shift(i),{name}=first.patrolCrew;
   recordPatrolMail({ship:name,system:'Kyushu',port:'Kyushu',sent:3,lost:[],filed:i%2===0});
   return [first,shift(i)];
  });`);
 assert.ok(run('visits.every(([first,next])=>first.title===next.title&&first.brief!==next.brief&&first.patrolCrew.safe!==next.patrolCrew.safe&&first.patrolCrew.missing!==next.patrolCrew.missing)'));
 assert.match(run('visits[4][1].brief'),/apprentice/);
 assert.match(run('visits[4][1].patrolCrew.safe'),/pencil/);
 run("recordPatrolMail({ship:'Tumbler',system:'Chugoku',sent:0,lost:[]})");
 assert.match(run('shift(4).brief'),/still on the rail/);
});

test('A missing relief number stays out of a returning crew’s formation, telemetry and mail after reloading',()=>{
 const {run}=assistedFlight(9);
 run(`recordPatrolMail({ship:'Tumbler',port:'Kyushu',system:'Kyushu',sent:3,lost:[1,3]});
 briefPatrolCrew(p.mission.def,4);
 updateBounty(45);leaveOne();updateBounty(9);updateBounty(25);
 const leadName=escortSeats()[0].name,lossPosition=escortSeats()[0].pos.slice();
 damageEscort(escortSeats()[0],1e6);resumePilot();`);
 assert.match(run('p.mission.def.brief'),/Tumbler 1, Tumbler 3/);
 assert.equal(run('leadName'),'Tumbler 2');
 assert.equal(run('escortSeats()[0].name'),'Tumbler 4');
 assert.match(run('reliefTelemetry()'),/Lost 2/);
 run("for(const e of enemies())destroyShip(e,false);updateRadio(5.002);resumePilot()");
 assert.equal(run("p.lastPatrolCall.lost.join()"),'2');
 assert.match(run('p.lastPatrolCall.line'),/Tumbler 2/);
 assert.ok(run("dist(p.lastPatrolCall.fixes[2],lossPosition)===0&&!p.lastPatrolCall.fixes[1]"));
 run("p.port=p.lastPatrolCall.port;stationPage('bar');doAction('reliefsearch:take')");
 assert.equal(run('p.reliefSearch.name'),'Tumbler 2');
 assert.equal(run('dist(p.reliefSearch.origin,lossPosition)'),0);
});

function spireStrike(id){
 const {run}=terminal('classic','Chugoku','Kyoto Base');
 run(`p.chapter=8;p.rank=15;p.rep['Blood Dragons']=65;p.heronSecured=true;spawnLocal();
 const posting=findPosting(j=>j.patrolCall?.spire==='${id}');
 const same=terminalJobs()[posting.i];
 if(same.title!==posting.job.title||same.reward!==posting.job.reward)throw Error('Posting changed on inspection');
 signPosting(posting);
 flight.pos=V.add(obj().pos,[0,0,1200]);updateBounty(.03);
 const base=()=>world.find(q=>q.perimeterWatch&&!q.dead);
 const resume=()=>{save();doAction('slot:classic')};
 const funds=p.credits,finish=()=>{destroyShip(base(),true);updateRadio(5.1);resume()};
 const scan=()=>{focusId=base().id;doAction(patrolHelmControl().action)};`);
 return run;
}

test('the Spire tape pauses outside the buffer and keeps the exact copy position across Continue',()=>{
 const run=spireStrike('copy');
 assert.equal(run('patrolHelmControl().label'),'Scan tape');
 run('scan();updateBounty(4);');
 assert.equal(run('p.mission.bounty.tape'),0);
 run('flight.pos=V.add(base().pos,[0,0,820]);updateBounty(2.4);resume();flight.pos=V.add(base().pos,[0,0,950]);updateBounty(7)');
 assert.equal(run('p.mission.bounty.tape'),2.4);
 assert.match(run('bountyOrders()[1]'),/Return within 900 m · 2.4/);
 run('flight.pos=V.add(base().pos,[0,0,600]);updateBounty(3.6);resume()');
 assert.ok(run("p.mission.bounty.warned&&bountyOrders()[1].includes('complete')"));
 run('finish()');
 assert.ok(run("!p.mission&&p.credits===funds+posting.job.reward&&p.lastPatrolCall.early&&p.lastPatrolCall.spire==='copy'"));
 assert.match(run('p.lastPatrolCall.line'),/rail with his ring/);
 run("p.port='Kyoto Base';p.lastPatrolCall.filed=true;recordPatrolMail({ship:'Second letter'});mode='station'");
 assert.ok(run("!terminalJobs().some(j=>j.patrolCall?.spire==='copy')"));
});

test('the tow pilot can lock an exposed barrel without firing and a stale button cannot retarget',()=>{
 const run=spireStrike('guns');
 run(`scan();
 const find=patrolHelmControl(),e=base(),axes=V.basis(e.yaw,e.pitch,e.roll);
 const shots=beamShots.length;
 focusId=null;doAction(find.action);`);
 assert.ok(run("find.label==='Find exposed gun'&&!e.trackedGun"));
 run(`focusId=e.id;
 for(const axis of axes){
  flight.pos=V.add(e.pos,V.mul(axis,1100));doAction(find.action);if(e.trackedGun)break;
 }
 const ray=V.unit(V.sub(aimSolution(e),flight.pos));`);
 assert.ok(run("!!e.trackedGun&&weaponRayContact(flight.pos,ray,e,1400)?.mount.key===e.trackedGun"));
 assert.ok(run("shots===beamShots.length&&!e.fittingHealth&&!p.mission.bounty.warned"));
});

test('two destroyed guns let the tow cross and one does not, even after a reload',()=>{
 for(const cleared of [false,true]){
  const run=spireStrike('guns');
  run(`const removeGun=()=>{const e=base();e.shield=0;hitNpcFitting(e,npcWeaponMounts(e)[0],100,e.pos,true);updateBounty(.04)};
   scan();removeGun();resume()`);
  assert.match(run('bountyOrders()[1]'),/1 more gun/);
  if(cleared)run('removeGun()');
  run('finish()');
  assert.equal(run('p.lastPatrolCall.early'),cleared);
  assert.equal(run('p.credits-funds'),run('posting.job.reward'));
 }
});

test('the evacuation time can be copied through shields but is lost on hull damage',()=>{
 for(const clean of [true,false]){
  const run=spireStrike('seal');
  if(!clean)run("base().health--;updateBounty(.04);resume()");
  run('scan();resume();finish()');
  assert.equal(run('p.lastPatrolCall.early'),clean);
  assert.match(run('p.lastPatrolCall.line'),clean?/pay envelope/:/statements/);
 }
});

test('the theatre returns after a radio performance, even with the first letter still at another port',()=>{
 const {run}=terminal('classic','Chugoku','Kyoto Base');
 run(`p.chapter=8;p.rank=15;p.rep['Blood Dragons']=87;p.heronSecured=true;spawnLocal();
 const pick=j=>j.patrolCall?.ship==='The Understudy';
 const original=findPosting(pick);
 recordPatrolMail({ship:'The Understudy',early:false,system:'Kyushu',port:'Kyushu',line:'broadcast'});
 recordPatrolMail({ship:'Tumbler',sent:2,lost:[]});
 const repeat=terminalJobs()[original.i];`);
 assert.match(run('original.job.brief'),/matinee/);
 assert.match(run('repeat.brief'),/act one on the radio/);
 assert.ok(run('repeat.reward===original.job.reward&&JSON.stringify(repeat.steps)===JSON.stringify(original.job.steps)'));
 run(`signPosting({i:original.i});save();doAction("slot:classic")`);
 assert.equal(run('p.mission.def.brief'),run('repeat.brief'));
 assert.match(run('p.mission.def.patrolCall.early'),/Forty voices/);
 assert.match(run('p.mission.def.patrolCall.late'),/intercom/);
 assert.ok(run('!p.patrolPost[0].filed'));
});

test('each clearance crew remembers a warning or a turnback and then moves on to local work',()=>{
 const {run}=terminal('classic','Leeds','Leeds');
 run(`p.chapter=4;p.rank=8;p.greyhavenSurvey=1;spawnLocal();
 const seen=new Map();
 for(let v=0;v<120&&seen.size<9;v++){
  p.dispatchVisit=v;
  for(const j of terminalJobs())if(j.patrolCall)seen.set(j.patrolCall.ship,j);
 }`);
 assert.equal(run('seen.size'),9);
 assert.ok(run(`[...seen].every(([ship,job])=>{
  const saved={ship,early:true,filed:true};
  const a=returnClearance(ship,[saved],'West');
  const b=returnClearance(ship,[{...saved,early:false}],'West');
  const c=returnClearance(ship,[saved,saved],'West');
  return a&&b&&a[0]!==b[0]&&a[1]!==job.patrolCall.early&&a[2]!==job.patrolCall.late&&
   c[0].includes('West')&&c[1]!==a[1]&&c[2]!==a[2];
 })`));
});

test('the bar gives visiting pilots the names on the local chart',()=>{
 const {run}=terminal();
 for(const [sys,port] of [['New Tokyo','Slate Landing'],['Kyushu','Copper Landing'],['Honshu','Quiet Landing'],['Hokkaido','Slate Spire'],['Chugoku','Brass Spire'],['Tohoku','Silver Spire']]){
  assert.ok(run('Voices.rumor('+JSON.stringify(sys)+')').includes(port));
 }
 assert.match(run("Voices.rumor('Chugoku',1)"),/Brass Spire/);
});

test('the return to Brass Spire works while the radio is busy and respects other courses',()=>{
 const {run}=terminal('classic','Chugoku','Kyoto Base');
 run(`Object.assign(p,{chapter:8,rank:15,heronSecured:true,brassSpireSurvey:1});beginStoryInterval();
 p.port=null;spawnLocal();enterFlight();radio={time:18};
 const spireButton=()=>ondaIntervalOrders()?.[2];`);
 assert.equal(run("spireButton()"),undefined);
 run("p.credits+=30000;pilotRank();const plotSpire=spireButton().action");
 assert.equal(run("spireButton().label"),'Plot Brass Spire');
 assert.doesNotMatch(run('independentBrief()'),/object Object|Dock and plot/);
 run("routeEnd='Honshu';doAction(plotSpire)");
 assert.ok(run("routeEnd==='Honshu'&&!p.ondaCourse"));
 run("routeEnd=null;doAction(plotSpire);const berthSpire=spireButton().action;focusId=null;doAction(berthSpire)");
 assert.equal(run("spireButton().label"),'Select Brass Spire');
 run("doAction(spireButton().action);doAction(spireButton().action)");
 assert.ok(run("!spireButton()&&(flight.auto===yardPort().id&&flight.autoMode==='dock'||flight.localCourse?.destination===yardPort().id)"));
});
test('Brass Spire directions survive a crossing and expire when Hasumi takes over',()=>{
 const {run}=terminal('classic','Honshu','Yukawa Shipyard');
 run(`Object.assign(p,{chapter:8,rank:16,heronSecured:true});p.port=null;spawnLocal();enterFlight();
 plotOndaReturn();const oldPassage=ondaIntervalOrders()[2].action`);
 assert.equal(run("ondaIntervalOrders()[2].label"),'Take crossing');
 run(`arrive('Chugoku');doAction(oldPassage)`);
 assert.ok(run("!flight.auto&&obj()===yardPort()"));
 run("const oldDock=ondaIntervalOrders()[2].action;delete p.ondaCourse;p.chapter=9;plotKesselMeeting();doAction(oldDock)");
 assert.ok(run("!flight.auto&&kesselIntervalOrders()[2].label==='Dock at Brass Spire'"));
});
for(const slip of ['lend','copy'])test('the last crew letter and Onda’s private table share the bar · '+slip,()=>{
 const {run}=terminal('classic','Chugoku','Kyoto Base');
 run(`Object.assign(p,{chapter:8,rank:15,heronSecured:true,yardSlip:'${slip}'});
 beginStoryInterval();p.credits+=30000;
 recordPatrolMail({ship:'The Understudy',port:p.port,system:p.system,line:'The king forgot his first line.',early:true});
 stationPage('bar')`);
 assert.match(run('ui.innerHTML'),/The king forgot his first line/);
 assert.match(run('ui.innerHTML'),/Speak to Onda in private/);
 run("doAction('patrolmail:0')");
 assert.ok(run("lastPortTab==='bar'&&p.lastPatrolCall.filed&&!ui.innerHTML.includes('patrolmail:')"));
 run("doAction('dock:arch');doAction('arch:next')");
 assert.match(run('ui.innerHTML'),slip==='lend'?/recognized the hand/:/name stayed off the wire/);
 run(`for(let i=0;i<4;i++)doAction('arch:next');
 doAction('arch:later');save();startPilot('classic');stationPage('bar')`);
 assert.ok(run("p.archDeferred&&!p.mission&&lastPortTab==='bar'&&p.lastPatrolCall.filed"));
 run("doAction('dock:arch')");
 assert.match(run('ui.innerHTML'),/Sumi needed the table back/);
 assert.equal(run('storyBackdrop'),'arch-bar-chart');
 run("doAction('arch:next');doAction('arch:next');doAction('arch:sign');stationPage('bar')");
 assert.ok(run("lastPortTab==='arch'&&p.mission?.index===8&&ui.innerHTML.includes('Did you tell Kade')"));
});

for(const copy of [false,true])test('Onda’s reading survives Continue and marks the passage on launch only if copied · '+copy,()=>{
 const {run}=terminal('classic','Chugoku','Kyoto Base');
 run(`Object.assign(p,{chapter:8,rank:16,heronSecured:true,yardSlip:'copy'});spawnLocal();
 stationPage('arch');
 for(let i=0;i<5;i++)archRoomAction('next');
 archRoomAction('sign');for(let i=0;i<3;i++)archRoomAction('next');
 archRoomAction('copy');`);
 assert.ok(run("!p.mission.ondaCopied&&ui.innerHTML.includes('Read the chart')"));
 assert.equal(run('storyBackdrop'),'arch-supper-chart');
 run("archRoomAction('trace');save();startPilot('classic')");
 assert.match(run('ui.innerHTML'),/091° · 15.5 km/);
 assert.equal(run('lastPortTab'),'arch');
 const paper=run('ui.innerHTML');
 assert.equal(paper.match(/class="onda-leaf"/g)?.length,4);
 assert.match(paper,/arch-channel-sheet\.webp/);
 for(const view of ['tower','course','passage'])assert.ok(paper.includes('arch:'+view));
 assert.equal(run('easternChart([[1,2,3],null])'),'');
 if(copy){
  run("archRoomAction('copy');archRoomAction('copy');save();startPilot('classic')");
  assert.ok(run("p.log.filter(l=>l.includes('Copied Onda')).length===1&&!ui.innerHTML.includes('arch:copy')"));
  assert.ok(run("dist(p.notebook[ondaBookKey].ondaChart[1],archPortal().pos)===0"));
  const saved=run("easternChart(p.notebook[ondaBookKey].ondaChart)");
  assert.match(saved,/arch-channel-sheet\.webp/);
  assert.match(saved,/091° · 15.5 km/);
  assert.doesNotMatch(saved,/onda-folds|arch-supper-chart|arch-bar-chart|arch:copy/);
 }
 run("archRoomAction('next');launch();finishApproach();const route=expeditionState()");
 assert.ok(run("!p.mission.ondaSheet&&route.archDeparture.heard.length===0&&!archDepartureReady()"));
 assert.equal(run("archDepartureObjective(route)===archPortal()"),copy);
 assert.equal(run("!!p.notebook[ondaBookKey]?.ondaChart"),copy);
 assert.equal(run("copiedChannelCourse()==null?null:Math.round(copiedChannelCourse()*180/Math.PI)"),copy?91:null);
 run("flight.pos=archPortal().pos.slice()");
 assert.equal(run("copiedChannelCourse()!=null"),copy);
 run("delete route.archDeparture");
 assert.equal(run("copiedChannelCourse()"),null);
});

test('Aki sends a preflight note after signing and recognizes a second Lintel on the flight',()=>{
 const {run}=terminal('classic','Chugoku','Kyoto Base');
 run(`Object.assign(p,{chapter:8,rank:16,heronSecured:true,yardSlip:'copy',credits:100000});spawnLocal();
 stationPage('concourse');`);
 assert.doesNotMatch(run('ui.innerHTML'),/silver-wire/);
 run(`stationPage('arch');for(let i=0;i<5;i++)archRoomAction('next');
 archRoomAction('sign');while(archRoom())archRoomAction('next');`);
 assert.match(run('ui.innerHTML'),/Aki Noda[\s\S]*Keep batteries[\s\S]*Inspect Lintel/);
 run("p.rep[portOwner(p.port)]=40;doAction('silverhull')");
 assert.equal(run("lastPortTab==='ships'&&U.ships[counter.selected.ship].name==='Lintel'&&p.credits===100000"),true);
 run("doAction('transact');doAction('exchangecomplete');save();startPilot('classic')");
 assert.match(run('ui.innerHTML'),/Two Lintels[\s\S]*spanner/);
 assert.doesNotMatch(run('ui.innerHTML'),/Inspect Lintel/);
 assert.equal(run("ship().name==='Lintel'&&expeditionLeg()==='archDeparture'"),true);
});

test('Aki distinguishes missing guns from damaged fittings and routes to the right counter without buying',()=>{
 const {run}=terminal('classic','Chugoku','Kyoto Base');
 run(`Object.assign(p,{chapter:8,rank:16,heronSecured:true,yardSlip:'copy',credits:100000,
  ship:U.ships.findIndex(s=>s.name==='Waylark'),mounts:[0,null,0],gunStock:{0:3},bots:4,bats:0});
 p.hull=maxHull();p.gunWear={0:[gunConditionScale(0)*.25,0,gunConditionScale(0)*.5]};
 spawnLocal();stationPage('arch');for(let i=0;i<5;i++)archRoomAction('next');
 archRoomAction('sign');while(archRoom())archRoomAction('next');
 const loadout=()=>JSON.stringify([p.credits,p.mounts,p.gunStock,p.gunWear,p.bats,p.bots]),before=loadout();`);
 const card=run('silverDepartureNote()');
 assert.match(card,/Forward guns 2 \/ 3/);
 assert.match(card,/Gun mount 2 is empty.*Repairs won’t replace/);
 assert.match(card,/Damage · .*75%/);
 assert.doesNotMatch(card,/50%/); // spare is in the locker
 assert.match(card,/Batteries 0 \/ 10 · Nanobots 4 \/ 10/);
 assert.match(card,/data-action="armtab:guns"/);
 assert.match(card,/data-action="service"/);
 run("doAction('armtab:guns')");
 assert.ok(run("lastPortTab==='outfit'&&armTab==='guns'&&counter.type==='gun'&&loadout()===before"));
 run("doAction('dock:concourse');doAction('service')");
 assert.ok(run("lastPortTab==='outfit'&&armTab==='upgrades'&&loadout()===before"));
 assert.match(run('ui.innerHTML'),/Gun mount 2 is empty/);
 run("doAction('allrepairs:'+serviceRepairPlan().token);save();startPilot('classic')");
 assert.doesNotMatch(run('silverPreflight()'),/Damage ·/);
 assert.match(run('silverPreflight()'),/Gun mount 2 is empty/);
 assert.ok(run('refitBank(0,1)'));
 assert.match(run('silverPreflight()'),/Forward guns 3 \/ 3/);
 assert.doesNotMatch(run('silverPreflight()'),/empty/);
 run("p.mounts=[];p.turretMounts=[0]");
 assert.match(run('silverPreflight()'),/Forward guns 0 \/ 3.*mounts 1, 2, 3 are empty/);
});
