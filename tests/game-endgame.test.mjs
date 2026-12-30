import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

const enterLair=`p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:null,mission:{source:'story',index:11,step:1,n:0,system:'Omicron Beta',lairRevision:1}});spawnLocal();enterFlight();`;
test('Night Ferry remembers the repair-counter story, a dealer visit and the accepted flight briefing',()=>{
 const run=game(true);run(`mountViewer=()=>{};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:11,rank:19,system:'New York',port:ferryName});stationFerry(p.system);spawnLocal();stationPage('bar');
 const until=key=>{for(let i=0;i<30&&lairLine(lairRoom())!==key;i++)lairAction('next');return lairLine(lairRoom())};
 const reopen=()=>{startPilot('classic');stationPage('bar')};stationPage('wardVisit')`);
 assert.equal(run("until('messSlip')"),'messSlip');
 assert.match(run("ui.innerHTML"),/ward-print/);
 assert.doesNotMatch(run("ui.innerHTML+wardOrderLog()"),/Guarantee|E\. Ward|Stay by the door/);
 run("lairAction('next')");
 assert.match(run("ui.innerHTML"),/Turn the work order over/);
 assert.equal(run("until('messSignature')"),'messSignature');assert.equal(run('storyBackdrop'),'night-ferry-guarantee');
 assert.match(run("ui.innerHTML"),/ward-turn.*Guarantee/s);
 assert.doesNotMatch(run('wardOrderLog()'),/One of us/);
 run('reopen()');assert.equal(run("lairLine('visit')"),'messSignature');
 assert.doesNotMatch(run("ui.innerHTML"),/ward-turn/);
 assert.match(run("ui.innerHTML"),/Ellis Ward’s signature/);
 run("while(lairRoom()==='visit')lairAction('next');stationPage('lair');until('offer');lairAction('later')");assert.equal(run('lastPortTab'),'outfit');assert.ok(run("!p.mission&&p.port===ferryName"));
 run("reopen()");assert.equal(run("lairLine('offer')"),'messRefit');
 run("lairAction('next');reopen()");
 assert.equal(run("lairLine('offer')"),'messUnpaid');
 assert.match(run('ui.innerHTML'),/Tell me again where you want me to put that cradle/);
 assert.doesNotMatch(run('ui.innerHTML'),/clerk got paid/);
 run("lairAction('next')");assert.equal(run("lairLine('offer')"),'messTerms');
 run("until('offer');lairAction('sign');until('messSize');reopen()");assert.equal(run("lairLine('offer')"),'messSize');assert.equal(run('p.mission.step'),0);
 assert.match(run('wardOrderLog()'),/Stay by the door\. One of us/);
 assert.doesNotMatch(run('wardOrderLog()'),/Paid to the clerk/);
 run("until('aboard');lairAction('next');startPilot('classic')");assert.ok(run("p.system==='Omicron Beta'&&p.port===ferryName&&p.mission.step===1&&!p.lairDeferred"));
 run("p.mission=null;p.lairBookmark='source'");assert.equal(run("lairLine('offer')"),'messTerms');
});
test('Ward keeps the actual carrier charges, independent of sales, failed transactions and owned kit',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:11,rank:19,ship:56,system:'New York',port:ferryName,credits:100000,
  wardOrder:{guarantee:true},lairDeferred:true});stationFerry(p.system);spawnLocal();stationPage('outfit');
 const id='launcher/0',price=cartridges.get(id).price,initial=p.credits;
 const ok=tradeRounds(id,2);const same=tradeRounds(id,2);
 const charge=()=>p.wardOrder.charges.reduce((n,l)=>n+l.paid,0);
 const first=charge(),refund=tradeRounds(id,1,true),bad=tradeRounds(id,10000);
 `);
 assert.ok(run('ok&&same&&refund&&!bad&&first===price*4&&p.credits===initial-price*3&&charge()===first&&p.lairServicePaid'));
 assert.equal(run('p.wardOrder.charges.length'),1);
 assert.match(run('wardOrderLog()'),/2 lots/);
 run(`p.hardware={shield:emptyShield.id};const pkg=Hardware.shield.find(s=>!shieldInstallRestriction(s,true));
 const shieldBought=installShield(pkg.id,true),now=charge();
 p.hardware.shield=emptyShield.id;const fromLocker=installShield(pkg.id,false);
 p.port='Manhattan';payServiceDesk(123,'Not aboard Night Ferry');`);
 assert.ok(run("shieldBought&&fromLocker&&now===first+pkg.price&&charge()===now"));
 assert.doesNotMatch(run('wardOrderLog()'),/Not aboard/);
 for(const [key,phrase] of [['warn',/bait/],['crew',/daughter/],['iona',/each end/]]){
  run("p.wardReply='"+key+"'");
  assert.match(run('wardOrderLog()'),phrase);
 }
 run("p.wardOrder.charges.push({item:'<unsafe>',paid:5});p.chapter=ClassicStory.length;p.mission=null");
 assert.match(run('wardOrderLog()'),/&lt;unsafe&gt;/);
 assert.equal(run("p.slot='free';wardOrderLog()"),'');
});
test('the old slip survives another dealer visit without charging twice or inventing legacy purchases',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:11,rank:19,system:'New York',port:ferryName,lairBookmark:'messDebt',credits:5000});
 stationFerry(p.system);spawnLocal();const resume=()=>{save();startPilot('classic');stationPage('bar')};resume()`);
 assert.equal(run('wardOrderLog()'),'');
 run("delete p.messRevision;p.lairDeferred=true;p.lairBookmark='messRefit';resume()");
 assert.match(run('wardOrderLog()'),/E\. Ward/);
 assert.doesNotMatch(run('wardOrderLog()'),/Paid to the clerk|One of us/);
 run(`stationPage('outfit');equipAction('upgrade','armor');resume();
 const advance=()=>lairAction('next');advance();advance();advance();lairAction('later');
 resume();advance();`);
 assert.equal(run("lairLine('offer')"),'messUnpaid');
 run("advance();advance();lairAction('sign');for(let i=0;i<15&&p.mission.step===0;i++)advance();startPilot('classic')");
 assert.ok(run('p.mission.clerkPaid&&p.wardOrder.condition&&p.credits===4100&&p.wardOrder.charges.length===1'));
 assert.match(run("ui.innerHTML"),/Your receipt’s under the clip/);
 assert.match(run("wardOrderLog()"),/Paid to the clerk.*900 cr/s);
 run("delete p.wardOrder;save();startPilot('classic')");
 assert.match(run("wardOrderLog()"),/One of us/);
 assert.doesNotMatch(run("wardOrderLog()"),/Paid to the clerk/);
});
test('a paid visit keeps the original reply across Continue and resets on another visit or departure',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:11,rank:19,system:'New York',port:ferryName,lairBookmark:'offer'});
 stationFerry(p.system);spawnLocal();stationPage('bar');
 const reopen=()=>{save();startPilot('classic');stationPage('bar')};
 const advance=()=>lairAction('next');
 lairAction('later');p.credits=0;p.gunWear={[p.gun]:[gunConditionScale(p.gun)*.77]};
 const worn=serviceBody();repairGun(p.gun,0);`);
 assert.ok(run("!p.lairServicePaid&&worn.includes('Lowest fitted integrity')&&worn.includes('23%')&&worn.includes('No hull work')"));
 assert.ok(run("p.credits=10000;repairGun(p.gun,0)&&p.lairServicePaid&&!weakestFitting()"));
 run('reopen();advance()');
 assert.equal(run("lairLine('offer')"),'messReturn');
 assert.match(run('ui.innerHTML'),/clerk got paid/);
 // Legacy saves can carry the paid bookmark with no payment flag.
 run('delete p.lairServicePaid;reopen();advance()');
 assert.equal(run("lairLine('offer')"),'messTerms');
 run("advance();p.lairServicePaid=true;lairAction('later')");
 assert.ok(run("p.lairDeferred&&!('lairServicePaid' in p)"));
 run(`equipAction('upgrade','armor');reopen();advance();advance();advance();lairAction('sign');
 for(let i=0;i<15&&p.mission.step===0;i++)advance();
 startPilot('classic');`);
 assert.ok(run("p.mission.step===1&&!p.lairDeferred&&!('lairServicePaid' in p)"));
 assert.match(run('ui.innerHTML'),/Your receipt’s under the clip/);
});
test('the closed vent intercepts from both sides and the open shaft admits a ship',()=>{
 const run=game();run(enterLair+`cellPhase('feeds');const down=[0,-1,0],up=[0,1,0];`);
 assert.equal(run('lairSurface(lairOffset([0,300,0]),down,100).distance'),86);
 assert.equal(run('lairSurface(lairOffset([0,184,0]),up,100).distance'),30);
 run("cellPhase('core')");assert.equal(run('lairSurface(lairOffset([0,300,0]),down,350)'),null);
 run('const from=lairOffset([900,-30,0]),to=lairOffset([0,-30,0]);flight.pos=to;flight.vel=[-600,0,0];sweepLairHull(from,to)');
 assert.ok(run('flight.pos[0]>lairCenter[0]+450 && flight.vel.every(Number.isFinite)'));
});
test('charted recovery flight holds the original carrier and wing fixes, cloaks and hands off at the three bearings',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);`+
 enterLair.replace('lairRevision:1','lairRevision:1,lairChart:1')+`
 const tick=dt=>{updateLairFlight(dt);updateRadio(dt)};
 const carrier=laneRoutePort(ferryName),kade=expeditionShip('kade'),ward=expeditionShip('ward'),pos=kade.pos.slice();
 flight.pos=V.add(cellDrop(),[0,110,190]);radio=null;tick(4.99);moveLairShip(kade,1);`);
 assert.equal(run('dist(pos,kade.pos)'),0);assert.equal(run('lairState().plasmaWatch.calls.length'),0);
 assert.ok(run('dist(carrier.pos,cellDrop())<.01&&carrier.pos[1]-lairCenter[1]===9663&&dist(cellPortal().pos,lairCenter)>12000'));
 run('tick(.02);tick(13);moveLairShip(kade,.1)');assert.equal(run('dist(pos,kade.pos)'),0);
 run('tick(1.1);moveLairShip(kade,.5)');assert.ok(run('dist(pos,kade.pos)>1&&carrierDropFeedAvailable()&&!carrierDropCameraActive()'));
 run(`for(let i=0;i<100&&lairState().plasmaWatch.foldAt==null;i++)tick(.5);
 tick(2);const fraction=ferryCloakPlane(carrier).fraction,remaining=lairState().timeLeft;save();startPilot('classic')`);
 assert.ok(run('fraction>0&&fraction<1&&Math.abs(ferryCloakPlane(laneRoutePort(ferryName)).fraction-fraction)<1e-6&&remaining===lairState().timeLeft'));
 run('tick(4);flight.pos=lairOffset([0,8501,0]);tick(.1)');assert.ok(run("p.mission.ferryClear&&!laneRoutePort(ferryName)&&!lairState().plasmaWatch.calls.includes('dropEcho')"));
 run("flight.pos=lairOffset([0,8499,0]);tick(.1);flight.pos=lairOffset([0,5999,0]);tick(.1)");
 assert.ok(run("['dropEcho','shadow'].every(k=>lairState().plasmaWatch.calls.includes(k))"));
 run("flight.cruise=true;flight.pos=lairOffset([0,2701,0]);tick(.1)");assert.equal(run('lairState().plasmaWatch.contactAt'),undefined);
 run("flight.pos=lairOffset([0,2699,0]);tick(.1);for(let i=0;i<200&&lairState().phase==='approach';i++)tick(.5)");
 assert.ok(run("!flight.cruise&&lairState().phase==='feeds'&&lairFoes('feed').length===3&&lairState().timeLeft<550"));
});
test('the plasma shell wakes by proximity, calls reserves by sector and restores surviving hardware',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);`+
  enterLair.replace('lairRevision:1','lairRevision:1,lairChart:1')+`
  const guards=()=>expeditionShips().filter(e=>e.plasmaGuard),battery=()=>expeditionShip('shellPlatform6');
  const s=lairState(),r=s.plasmaWatch,first=guards()[0],health=first.health;hurt(first,1e5);
  const field=hazardZones[0];`);
 assert.deepEqual([...run("['U','D','S'].map(key=>guards().filter(e=>e.plasmaGuard===key).length)")],[9,9,12]);
 assert.equal(run("expeditionShips().filter(e=>e.plasmaBattery).length"),12);
 assert.ok(run("first.health===health&&!sensorVisible(first)&&!isHostile(battery())"));
 assert.ok(run("field.r===50000&&passageVisibility(field,lairCenter)===7000&&passageVisibility(field,cellDrop())===3000"));
 run("r.foldAt=0;cellPhase('approach');r.clock=28;r.contactAt=26;r.heard.push('pulse','dropTop');flight.pos=lairOffset([0,4000,0]);updatePlasmaApproach(s,.1)");
 assert.ok(run("s.phase==='approach'&&r.revealAt==null&&!isHostile(battery())"));
 run("flight.pos=lairOffset([0,2600,0]);updatePlasmaApproach(s,1.1);r.clock+=3;guards().forEach(e=>movePlasmaDefense(e,s,.05));");
 assert.ok(run("s.phase==='feeds'&&lairSealActive()&&lairSealActive(true)&&isHostile(battery())&&isHostile(first)&&first.cloak===0"));
 run("const role=first.expeditionRole;hurt(first,1e5);const crown=()=>hurt(guards().find(e=>e.plasmaGuard==='U'),1e5);crown();const early=r.reserves?.U||0;crown();crown();const reinforcement=expeditionShip('shell-U-reserve0-0');");
 assert.ok(run("early===0&&r.reserves.U===1&&!r.reserves.D&&!r.reserves.S&&reinforcement.plasmaGunboat&&guards().filter(e=>e.plasmaReserve).length===3"));
 run("reinforcement.health-=99;battery().batteryReload=[.25,1.2];battery().batteries=[[1,0,0],[0,0,1]];save();startPilot('classic')");
 assert.ok(run("!expeditionShip(role)&&guards().filter(e=>e.plasmaReserve).length===3&&expeditionShip('shell-U-reserve0-0').health===1551&&battery().batteryReload[1]===1.2&&battery().batteries[0][0]===1"));
 run("lairFoes('feed').forEach(e=>hurt(e,1e5));updateLairFlight(.05);updateLairFlight(5.1)");
 assert.ok(run("lairState().phase==='climb'&&!lairSealActive()&&lairSealActive(true)"));
 run("updateLairFlight(10)");assert.equal(run("lairSealActive(true)"),false);
});
test('the plate shows the way over the rim while the aperture closes, whoever is firing',()=>{
 const run=game(true);
 run(enterLair.replace('lairRevision:1','lairRevision:1,lairChart:1')+`
  const s=lairState(),r=s.plasmaWatch;r.foldAt=0;r.clock=28;r.contactAt=26;r.heard.push('pulse','dropTop');s.phase='approach';
  flight.pos=lairOffset([0,2600,0]);updatePlasmaApproach(s,1.1);r.clock+=3;
  const guard=expeditionShips().find(e=>e.plasmaGuard);for(const e of expeditionShips())if(e.plasmaGuard)movePlasmaDefense(e,s,.05);
  const plate=()=>{flight.auto=flight.autoMode=null;flight.lastHit=simTime;guard.pos=V.add(flight.pos,[0,300,0]);const a=currentTask()?.action;return a?a.verb+' '+a.object:''};
  focusId=guard.id;`);
 // While the generators stand, a fighter on our tail is worth turning on.
 assert.match(run('plate()'),/Track|Fire on|Closing on/);
 run("lairFoes('feed').forEach(e=>hurt(e,1e5));updateLairFlight(.05);updateLairFlight(5.1)");
 assert.equal(run('s.phase'),'climb');
 run('focusId=guard.id');
 assert.match(run('plate()'),/Open space above the rim/);
 run('focusId=obj().id');
 assert.match(run('plate()'),/Open space above the rim/);
 // The same clock is still running on the way back to the passage.
 run("s.phase='open';selectExpedition();focusId=guard.id");
 assert.match(run('plate()'),/Select.*passage/i);
});
test('the pilot log can play recorded and buffered radio calls after loading an older pilot',()=>{
 const run=game(true);run(`p=newPilot('classic');delete p.transmissions;let played;AudioDeck.unlock=()=>{};AudioDeck.speak=(line,speaker)=>{played=[speaker,line]};
 const [speaker,line]=lairTalk.coreSignal;say(line,speaker,2);say(line,speaker,2);
 const runbook={calls:['coreCount','coreLight'],heard:[]};fileShellCalls(runbook,k=>k==='coreCount');
 openPage('log');const link=ui.innerHTML.includes('Radio recordings');doAction('recorder');const screen=ui.innerHTML;
 doAction('playcomm:1');`);
 assert.ok(run("link&&page==='recorder'&&p.transmissions.length===2&&runbook.calls[0]==='coreLight'&&runbook.filed[0]==='coreCount'&&runbook.heard.length===0"));
 assert.ok(run("screen.includes('Two clicks')&&played[1]===lairTalk.coreCount[1]"));
});
test('surveyed airlocks separate the radiation chamber from its guards and preserve interior saves and retries',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);`+
  enterLair.replace('lairRevision:1','lairRevision:1,lairChart:1')+`
  const tick=(t)=>{for(let i=0;i<Math.ceil(t*10);i++)updateLairFlight(.1)};
  let s=lairState(),r=s.plasmaWatch;Object.assign(r,{clock:150,foldAt:40,contactAt:105,revealAt:115,shieldsDown:131});
  p.mission.ferryClear=true;s.lost.push('feed0','feed1','feed2');cellPhase('lip');flight.pos=lairObjective().pos.slice();
  tick(1.5);save();startPilot('classic');const clock=lairState().plasmaWatch.lock.age;tick(4.2);s=lairState();r=s.plasmaWatch;`);
 assert.ok(run("clock>1&&inLairCore()&&s.phase==='passage'&&!!s.coreCheckpoint&&!expeditionShips().length&&!world.some(e=>e.cellPortal||e.lairCell)&&dist(flight.pos,[20,31,1286])<1"));
 assert.ok(run("Math.abs(environmentAt([0,0,0]).sensorRange-1500)<.01&&environmentAt([0,0,0]).radiation>0&&coreSurface([0,0,0],[1,0,0],500)&&coreSurface([0,0,1000],[0,0,-1],1500)&&!coreSurface([433,0,530],[0,0,-1],250)"));
 run("flight.pos=[0,0,-249];tick(.1)");assert.equal(run("s.phase"),'passage');
 run("flight.pos=[0,0,-251];tick(.1);const cell=lairObjective();flight.pos=V.add(coreCell,[0,0,1505]);interact(cell);save();startPilot('classic')");
 assert.ok(run("inLairCore()&&!p.cellCustody&&world.filter(e=>e.lairCell).length===1&&dist(lairObjective().pos,coreCell)===0"));
 run("mode='dead';respawn();s=lairState();r=s.plasmaWatch;");assert.ok(run("mode==='flight'&&s.phase==='passage'&&dist(flight.pos,[20,31,1286])<1&&!world.some(e=>e.lairCell)"));
 run("flight.pos=V.add(coreCell,[0,0,50]);tick(.1);interact(lairObjective());updateSalvageTractor(1.1);save();startPilot('classic');s=lairState();r=s.plasmaWatch");
 assert.ok(run("inLairCore()&&s.phase==='coreExit'&&p.cellCustody==='Rook'&&!world.some(e=>e.lairCell&&!e.dead)&&lairObjective().name==='Lower airlock'"));
 run("flight.pos=V.add(coreOutlet,[0,0,90]);tick(3.4);save();startPilot('classic');tick(2.5);");
 assert.ok(run("!inLairCore()&&lairState().phase==='keel'&&cellPortal()&&!!expeditionShip('kade')&&flight.pos[1]<lairCenter[1]-350&&p.mission.cellTaken&&lairState().timeLeft<594"));
 assert.equal(run("expeditionShips().filter(e=>e.plasmaReturn).length"),30);
 run("tick(16);s=lairState();r=s.plasmaWatch;flight.pos=V.add(cellPortal().pos,[0,0,-7950]);tick(.1)");
 assert.ok(run("s.phase==='open'&&r.interceptors===2&&expeditionShips().filter(e=>e.plasmaGuard==='J').length===10"));
 run("flight.pos=V.add(cellPortal().pos,[0,0,-4950]);tick(.1);save();startPilot('classic');s=lairState();r=s.plasmaWatch");
 assert.ok(run("r.interceptors===4&&expeditionShips().filter(e=>e.plasmaGuard==='J').length===20&&expeditionShips().filter(e=>e.plasmaGunboat&&e.plasmaGuard==='J').length===4"));
 run("flight.pos=plasmaPoint(-970,0,10819);tick(.1);const left=s.timeLeft;tick(2)");assert.ok(run("r.dockOrder&&r.apertureHeld&&s.timeLeft===left"));
});
test('Juniper recovery tracks the five surveyed formations, timed decloaks, von Kessel’s guns and the landing ring',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:11,juniperSurvey:1,system:'Omicron Minor',port:null,cellCustody:'Rook',
 mission:{source:'story',index:11,step:2,n:0,system:'Omicron Minor',lairRevision:1,lairChart:1,colonyWing:1}});
 spawnLocal();enterFlight();let s=lairState(),r=s.colonyRescue;const wing=g=>colonyFoes().filter(e=>e.colonyWatch===g);
 const tick=dt=>{updateLairFlight(dt);for(const e of colonyFoes())moveColonyRescue(e,lairState(),.01);updateRadio(dt)};
 flight.pos=cellPortal().pos.slice();`);
 assert.ok(run("colonyFoes().length===25&&colonyFoes().filter(e=>e.capital).length===5&&!colonyFoes().some(isHostile)&&dist(cellPortal().pos,laneRoutePort('Toledo').pos)>16000"));
 assert.ok(run("regionArt()==='plasma'&&environmentAt(flight.pos).sensorRange===1500&&environmentAt(laneRoutePort('Toledo').pos).sensorRange===19500"));
 run("updateJuniperRocks();const rock=world.find(e=>e.juniperCell),stoneKey=rock.spireStone;p.spireMined={[stoneKey]:true};flight.pos=laneRoutePort('Toledo').pos.slice();updateJuniperRocks();");
 assert.ok(run("!world.some(e=>e.juniperCell)&&juniperStoneExcluded(juniperPass.center,100)"));
 run("flight.pos=cellPortal().pos.slice();updateJuniperRocks();");
 assert.ok(run("world.some(e=>e.juniperCell)&&!world.some(e=>e.spireStone===stoneKey||e.juniperCell&&juniperStoneExcluded(e.pos,e.r))"));
 run("tick(1.1);tick(3);const q=wing(0)[1];hurt(q,1e5);tick(25);");
 assert.ok(run("wing(0).length===4&&!expeditionShip('otto')&&!wing(1).some(isHostile)"));
 run("tick(1);tick(3);for(const e of wing(0).filter(e=>!e.capital))hurt(e,1e5);tick(.1)");
 assert.ok(run("s.phase==='relief'&&expeditionShip('otto')&&r.revealed[2]!=null&&r.revealed[4]==null&&wing(1).every(isHostile)"));
 run("const heavy=wing(0)[0],key=heavy.expeditionRole,hp=heavy.health,shot={source:expeditionShip('otto').id};applyKesselHit(heavy,shot);applyKesselHit(heavy,shot);save();startPilot('classic');s=lairState();r=s.colonyRescue;");
 assert.ok(run("r.strikes[key]===2&&expeditionShip(key).health===hp"));
 run("applyKesselHit(expeditionShip(key),{source:expeditionShip('otto').id});tick(2.1);const fighter=wing(1).find(e=>!e.capital);applyKesselHit(fighter,{source:expeditionShip('otto').id});");
 assert.ok(run("!expeditionShip(key)&&fighter.dead&&r.strikes[fighter.expeditionRole]===1"));
 run("tick(33);tick(3);for(const e of colonyFoes().slice())hurt(e,1e5);tick(.1);");
 assert.ok(run("s.phase==='homeward'&&lairObjective().name==='Toledo'&&Object.keys(r.revealed).length===5"));
 run("flight.pos=laneRoutePort('Toledo').landingRing.slice();tick(.1)");
 assert.ok(run("r.landing&&s.phase==='berth'&&dist(cellBerth().landingRing,juniperFix(1500,0,-2191))<.01"));
 run(`const planet=cellBerth(),b=berthFrame(planet),kade=expeditionShip('kade');
 kade.pos=V.add(navigationPoint(planet),V.mul(b.axis,420));kade.vel=[0,0,0];
 for(let i=0;i<2400&&!kade.docked;i++)moveColonyRescue(kade,s,.05);
 const before=p.credits;mountViewer=()=>{};dockAt(planet);`);
 assert.ok(run("kade.docked&&kade.npcPort.holdDocked&&p.credits===before+10000&&p.cellCustody==='Juniper receiving'&&lairRoom()==='pad'"));
});
test('the folding passage timer, carrier and feed target survive reload and reset together on expiry',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);`+enterLair);
 run("cellPhase('approach');updateLairFlight(.5);const pos=lairState().carrierPos.slice();save();startPilot('classic')");
 assert.equal(run('lairState().timeLeft'),599.5);assert.equal(run('dist(pos,world.find(e=>e.cellCarrier).pos)'),0);
 run("cellPhase('feeds');const first=lairObjective();flight.pos=lairFeedPosition(1);const stable=lairObjective()===first;hurt(first,1e5);const next=lairObjective();");
 assert.ok(run('stable&&next!==first&&!!next.lairFeed'));
 run("p.cellCustody='Rook';p.mission.cellTaken=true;lairState().timeLeft=.25;updateLairFlight(.5)");
 assert.ok(run("lairState().timeLeft===600&&lairState().phase==='start'&&!p.cellCustody&&!p.mission.cellTaken&&world.filter(e=>e.cellCarrier&&!e.dead).length===1"));
});
test('prototype cell contracts preserve generators, escape progress, cargo and the original commission',()=>{
 for(const [stage,count,phase] of [[0,2,'feeds'],[1,0,'core'],[2,2,'open'],[3,2,'relief']]){
  const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:null,mission:{source:'story',index:11,step:${stage},n:${count},system:'Omicron Beta'}});const saved=JSON.stringify(p);localStorage.getItem=()=>saved;startPilot('classic')`);
  assert.equal(run('lairState().phase'),phase);assert.equal(run('p.mission.legacyReward'),21400);
  if(stage===0)assert.equal(run("lairFoes('feed').length"),1);
  if(stage===2)assert.equal(run('dist(flight.pos,V.mix(lairOffset([0,414,0]),cellHole,.5))'),0);
  if(stage>=2)assert.equal(run('p.cellCustody'),'Rook');
  if(stage===3)assert.ok(run("p.system==='Omicron Minor'&&lairFoes('pursuer').length===3"));
 }
});
test('a large mesh remains visible when its origin passes behind the camera',()=>{
 const run=game();run(`const r=Object.create(SpaceRenderer.prototype);r.cache=new Map();r.faces=[];r.lens=[1,1];r.cam={eye:[0,0,0],basis:V.basis()};
 const shape={p:[-40,0,45,40,0,45,0,20,45]};r.mesh('wall',shape,[0,0,-10]);r.mesh('wall',shape,[0,0,-100]);`);
 assert.equal(run('r.faces.length'),1);assert.equal(run('r.faces[0].pos[2]'),-10);
});

test('the lab sounds on the switch or replay, never on a redraw or invalid action',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Minor',port:'Toledo',lairReading:'print',juniperSurvey:1,
  mission:{source:'story',index:11,step:4,system:'Omicron Minor',lairRevision:1,lairLine:'sound'}});
  const heard=[];sound=(name,detail)=>{if(name==='folio-reader')heard.push(detail.pairOnly)};
  spawnLocal();stationPage('lair');lairAction('next');lairAction('listen')`);
 assert.equal(run('heard.length'),0);
 run("lairAction('sound');showLairRoom();lairAction('sound')");
 assert.equal(run("lairLine('lab')"),'lit');
 assert.equal(run('JSON.stringify(heard)'),'[false]');
 run("lairAction('listen');lairAction('next');lairAction('listen')");
 assert.equal(run('JSON.stringify(heard)'),'[false,false]');
});
test('Juniper’s requisition preserves the evidence, dealer reoffer and clearance across reloads',()=>{
 for(const reading of ['print','tape']){
  const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
   p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Minor',port:'Toledo',lairReading:'${reading}',folioAwake:true,juniperSurvey:1});
   mountViewer=()=>{};spawnLocal();stationPage('evac');
   const advance=key=>{for(let i=0;i<30&&evacuationLine('offer')!==key;i++)evacuationAction('next')};
   const heard=[];sound=(name,detail)=>{if(name==='folio-reader')heard.push(detail.pairOnly)};
   evacuationAction('next');showEvacuationRoom();evacuationAction('listen');`);
  assert.equal(run("evacuationLine('offer')"),reading==='print'?'benchPhoto':'benchTape');
  assert.equal(run('JSON.stringify(heard)'),reading==='print'?'[]':'[true,true]');
  run("advance('counter');save();startPilot('classic');stationPage('market')");
  assert.ok(run("lastPortTab==='evac'&&evacuationLine('offer')==='counter'&&storyBackdrop==='juniper-requisition'"));
  run("advance('hull');evacuationAction('later');");
  assert.ok(run("lastPortTab==='ships'&&!p.mission&&U.ships[counter.selected.ship].registry==='Anubis'&&dealerStock('ship').some(i=>U.ships[i].registry==='Anubis'&&hullListPrice(i)===1100)"));
  run("startPilot('classic');launch();");
  assert.ok(run("mode==='station'&&evacuationLine('offer')==='secondLook'"));
  run("advance('hull');evacuationAction('sign');advance('docket');evacuationAction('next');startPilot('classic');stationPage('evac')");
  assert.ok(run("evacuationLine('offer')==='padWind'&&storyBackdrop==='juniper-kite'&&['The Order','Liberty Navy','Liberty Security Force'].every(f=>factionStanding(f)===60)"));
  run("advance('launch');evacuationAction('next');");
  assert.ok(run("p.mission.step===1&&!p.evacDeferred&&expeditionLeg()==='juniperDefense'"));
 }
});
const startEvacuationLeg=idx=>`p=newPilot('classic');Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:null,folioAwake:true,cellCustody:'Rook',mission:{source:'story',index:12,step:${idx},n:0,system:'Omicron Minor',evacRevision:1}});stationFerry(p.system);spawnLocal();enterFlight();`;
test('Juniper survey lighter joins the relief pair, takes the stern bay and restores its approach',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
  p=newPilot('classic');Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:null,juniperSurvey:1,juniperFerryChart:1,
   mission:{source:'story',index:12,step:3,n:0,system:'Omicron Minor',liftChart:1,evacRevision:1}});
  stationFerry(p.system);spawnLocal();enterFlight();let s=expeditionState(),r=s.liftRun,lighter=expeditionShip('lighter'),ferry=laneRoutePort(ferryName);
  const refresh=()=>{startPilot('classic');s=expeditionState();r=s.liftRun;lighter=expeditionShip('lighter');ferry=laneRoutePort(ferryName)};
  const advance=dt=>{worldClock+=dt;moveLiftShip(lighter,s,dt);updateEvacuationFlight(dt);updateRadio(dt)};
  flight.pos=V.add(lighter.pos,[301,0,0]);updateEvacuationFlight(.1);`);
 assert.ok(run("lighter.model===Models.shipIndex('Armored Transport')&&expeditionShip('escort6-0').model===Models.shipIndex('Anubis')&&!sensorVisible(expeditionShip('raid1-1'))&&s.phase==='start'&&expeditionHostiles().length===10&&expeditionShips().filter(e=>e.liftWing!=null).length===14&&holdEvacuation(ferry)"));
 run("flight.pos=V.add(lighter.pos,[299,0,0]);updateEvacuationFlight(.1);const slate=expeditionShip('escort6-0'),kade=expeditionShip('kade');kade.pos=V.add(slate.pos,[1499,0,0]);lighter.health=400;updateEvacuationFlight(.1);");
 assert.ok(run("s.phase==='run'&&r.relief&&lighter.health===lighter.maxHealth&&r.calls.includes('pikaCount')&&dist(ferry.pos,juniperFix(25289,0,-20155))<.1"));
 run("let t=0,middle=false,bay=false;for(;t<600&&!s.lightDocked;t+=.2){flight.pos=V.add(lighter.pos,[50,55,-95]);advance(.2);if(!middle&&t>16||!bay&&lighter.npcPort?.phase==='approach'){if(t>16&&!middle)middle=true;else bay=true;const pos=lighter.pos.slice(),open=shutterOpening(ferry),speed=lighter.cruise;save();worldClock+=30;refresh();if(!lighter||dist(pos,lighter.pos)>.01||Math.abs(open-shutterOpening(ferry))>.001||!!lighter.cruise!==!!speed)throw Error('Lost transport or shutter state')}}");
 assert.ok(run("s.phase==='berth'&&s.lightDocked&&middle&&bay&&r.arrival"),run("JSON.stringify({t,phase:s.phase,arr:r.arrival,pos:lighter?.pos,at:ferry.pos,frame:navigationPoint(ferry),visit:lighter?.npcPort?.phase,bay})"));
 run("respawn();s=expeditionState();r=s.liftRun;");assert.ok(run("s.phase==='run'&&r.arrival&&!s.lightDocked&&!s.liftCheckpoint.mission.expeditionState.liftCheckpoint"));
});
test('the gate sortie carries four pairs to a masked capital and grants passage with fighters still alive',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
  p=newPilot('classic');Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:null,juniperSurvey:1,juniperFerryChart:1,
  mission:{source:'story',index:12,step:5,n:0,system:'Omicron Minor',sortieChart:1,evacRevision:1}});stationFerry(p.system);spawnLocal();enterFlight();
  let s=expeditionState(),r=s.gateSortie,gate=evacGate();const leader=expeditionShip('orrel'),at=d=>{flight.pos=V.add(gate.pos,[0,0,d])};
  flight.pos=V.add(leader.pos,[321,0,0]);updateEvacuationFlight(.1);`);
 assert.ok(run("s.phase==='start'&&expeditionShips().length===12&&gate.choirGate"));
 run("flight.pos=V.add(leader.pos,[319,0,0]);updateEvacuationFlight(.1);updateEvacuationFlight(15);const after15=r.calls.concat(r.heard);updateEvacuationFlight(10);at(6501);updateEvacuationFlight(.1);");
 assert.ok(run("s.phase==='approach'&&after15.includes('gateBearing')&&!after15.includes('gateStake')&&r.calls.includes('gateStake')&&!expeditionShip('gateCapital')"));
 run("at(6499);updateEvacuationFlight(.1);let cap=expeditionShip('gateCapital');hurt(cap,1e5);");
 assert.ok(run("!sensorVisible(cap)&&cap.health===cap.maxHealth&&expeditionHostiles().length===1&&!expeditionCrossing(gate)"));
 run("at(2499);updateEvacuationFlight(.1);updateEvacuationFlight(2.2);moveSortieShip(cap,s,.1);hurt(cap,1250,1250);const hp=cap.health;save();startPilot('classic');s=expeditionState();r=s.gateSortie;gate=evacGate();cap=expeditionShip('gateCapital');");
 assert.ok(run("r.marked&&sortieObjective(s)===cap&&s.phase==='guard'&&cap.health===hp&&expeditionHostiles().length===7"));
 run("hurt(cap,1e5);updateEvacuationFlight(.05);");
 assert.ok(run("expeditionCrossing(gate)&&s.phase==='open'&&expeditionHostiles().length===6"));
 run("const b=V.basis(gate.yaw,gate.pitch,gate.roll),surface=mountToWorld([0,1.40,0],gate.pos,b,gate.scale),ray=k=>V.sub(k,V.mul(b[2],500));");
 assert.ok(run("!transitFrameContact(gate,ray(gate.pos),b[2],1000)&&!!transitFrameContact(gate,ray(surface),b[2],1000)"));
 run("observeContact(gate,'Pilot scan');respawn();");assert.ok(run("expeditionState().phase==='start'&&!expeditionShip('gateCapital')"));
});
test('nine separate armored transport turrets sit on the hull and track an attacking fighter',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{system:'Omicron Minor',port:null,chapter:12,juniperSurvey:1,juniperFerryChart:1,
  mission:{source:'story',index:12,step:3,system:'Omicron Minor',n:0,liftChart:1,evacRevision:1}});stationFerry(p.system);spawnLocal();enterFlight();
  const lighter=expeditionShip('lighter'),mounts=npcWeaponMounts(lighter),b=V.basis(lighter.yaw,lighter.pitch,lighter.roll);
  const seats=mounts.map(m=>npcSocket(lighter,m,b).anchor);const targetShip=expeditionShip('raid2-1');targetShip.pos=V.add(lighter.pos,[20,220,190]);
  const dir=V.unit(V.sub(targetShip.pos,lighter.pos));for(let i=0;i<80;i++){advanceNpcWeapons(lighter,.05);updateNpcEquipment(lighter,dir,.05,targetShip);fireNpcGuns(lighter,dir,targetShip,true,targetShip.pos,.05)}`);
 assert.ok(run("mounts.length===9&&mounts.every(m=>m.turret&&U.guns[m.index].tier===3)&&seats.every((a,i)=>seats.every((b,j)=>i===j||dist(a,b)>.3))"));
 assert.ok(run("Object.keys(lighter.mountAim).length===9&&bolts.some(b=>b.source===lighter.id&&b.mount.startsWith('t'))"));
});
test('Juniper orbital wings replace their own losses until the recall and restore the flagship attack',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
  p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Minor',port:null,juniperSurvey:1,
   mission:{source:'story',index:12,step:1,n:0,system:'Omicron Minor',orbitChart:1,evacRevision:1}});
  spawnLocal();enterFlight();const advance=n=>{for(let i=0;i<n;i++){const s=expeditionState();for(const e of expeditionShips())moveRidgeShip(e,s,.5);updateEvacuationFlight(.5);updateRadio(.5)}};
  let s=expeditionState(),r=s.ridgeFlight;const patrol=g=>expeditionShips().filter(q=>q.ridgePatrol===g);
  const h=surveyFormation(ridgeAttacks[0],ridgeHeading,juniperFix);const first=patrol(0)[0];
  if(dist(first.pos,h.position([-25,0,0]))>.001)throw Error('Incorrect launch formation');
  advance(8);for(const e of patrol(0))hurt(e,1e5);advance(1);`);
 assert.ok(run("expeditionHostiles().length===12&&r.waves.join(',')==='1,0,0,0'&&patrol(0).every(e=>e.cloak>.98)"));
 run("advance(4);const hurtShip=patrol(1)[0];hurt(hurtShip,50);const hp=hurtShip.health;save();startPilot('classic');s=expeditionState();r=s.ridgeFlight;");
 assert.ok(run("patrol(1)[0].health===hp&&r.waves[0]===1&&!!s.ridgeCheckpoint"));
 run("advance(135);const cap=expeditionShip('flagship'),ward=expeditionShip('ward');ward.pos=V.add(cap.pos,[0,100,100]);advance(2);hurt(cap,1e5,1e5,'kinetic',false);");
 assert.ok(run("r.heavyAt>=r.leadAt+15&&r.underGuns&&cap.health===cap.maxHealth*.9"));
 run("hurt(cap,cap.maxHealth*.5,1e5);advance(1);const before=cap.health;hurt(cap,1e5,1e5,'kinetic',false);");
 assert.ok(run("cap.health===before&&[...r.calls,...r.heard].includes('wound')"));
 run("hurt(cap,1e5);advance(1);const second=expeditionShip('secondHeavy');save();startPilot('classic');s=expeditionState();r=s.ridgeFlight;advance(78);");
 assert.ok(run("s.phase==='reinforcement'&&!!expeditionShip('secondHeavy')"));
 run("advance(3);const waves=r.waves.slice();for(const e of patrol(0))hurt(e,1e5);advance(5);flight.pos=laneRoutePort('Toledo').landingRing.slice();advance(1)");
 assert.ok(run("s.phase==='berth'&&waves.join()===r.waves.join()&&r.calls.concat(r.heard).includes('ridgeFirst')"));
 run("respawn();");assert.ok(run("expeditionState().phase==='start'&&expeditionState().ridgeFlight.waves.every(n=>!n)"));
});
test('the Choir ship keeps its hull material and gun clipping plane from first light to full reveal',()=>{
 const run=game();run(`const q={kind:'enemy',expeditionRole:'flagship',evacHeavy:true,model:39,pos:[21,7,40],vel:[0,0,0],scale:44,yaw:.72,pitch:.2,roll:-.12,health:3900,maxHealth:3900,cloak:.55};
  const b=V.basis(q.yaw,q.pitch,q.roll),calls=[],rr={mesh:(...args)=>calls.push(args),beam(){},glow(){}};
  drawChoirLaunchVessel(q,rr,b,5);const half=calls.splice(0);q.cloak=0;drawChoirLaunchVessel(q,rr,b,5);const solid=calls.splice(0);
  const small={...q,gunboat:true};drawChoirLaunchVessel(small,rr,b,5);const patrol=calls.splice(0);
  q.health=1900;q.gunIndex=6;q.fire=0;q.batteryReload=[0,0];q.batteries=[b[2],b[2]];
  updateDefenseBattery(q,{pos:V.add(q.pos,V.mul(b[2],480)),vel:[0,0,0]},1);`);
 assert.ok(run("half.length===5&&solid.length===5&&half[0][1]===solid[0][1]&&half.every((a,i)=>a[5]===solid[i][5]&&a[7]===solid[i][7])"));
 assert.ok(run("half.slice(1).every(a=>a[9].axis===b[2]&&a[9].cut===half[0][9])&&solid.every(a=>a[9]==null)"));
 assert.ok(run("patrol[0][1]===vesselHullMesh(small)&&patrol[0][1]!==solid[0][1]&&q.batteryReload[0]===0&&q.batteryReload[1]>0"));
});
test('Night Ferry gun bearings sit on the hull and a fighter fits below its engines',()=>{
 const run=game();
 run(`const ferry={kind:'station',name:ferryName,carrier:true,model:37,pos:[92,-24,108],scale:43,yaw:.7,pitch:-.18,roll:.23};
  const mesh=shipMesh(ferry.model),basis=V.basis(ferry.yaw,ferry.pitch,ferry.roll),berth=berthFrame(ferry);
  const bearingGap=i=>{
   const {anchor}=defenseMount(ferry,i),start=V.add(anchor,V.mul(basis[1],3));
   return orientedMeshContact(mesh,ferry.pos,basis,ferry.scale,start,V.mul(basis[1],-1),5)?.distance;
  };
  const corridor=V.sub(berth.inside,berth.exit),lane=V.unit(corridor);
  const clear=(x,y)=>!orientedMeshContact(mesh,ferry.pos,basis,ferry.scale,
   mountToWorld([x,y,0],berth.exit,berth.basis,1),lane,V.len(corridor));`);
 for(const i of [0,1])assert.ok(Math.abs(run('bearingGap('+i+')')-3)<.001);
 for(const [x,y] of [[0,0],[-4,0],[4,0],[0,2],[0,-2]])assert.ok(run(`clear(${x},${y})`));
});
test('a single cloak plane cuts a rotated turret and a reversed hangar in ship coordinates',()=>{
 const run=game();
 const distances=run(`const r=Object.create(SpaceRenderer.prototype);Object.assign(r,{cache:new Map(),faces:[],lens:[1,1],cam:{eye:[0,0,-40],basis:V.basis()}});
 const origin=[1,2,8],axis=V.unit([.36,-.21,1]),cut={origin,axis,scale:43};
 const mesh={p:[-2,-1,-2,1,1,3,0,3,-1]},results=[];
 for(const b of [V.basis(Math.PI,0,0),V.basis(1.2,-.4,.26)]){
  const pos=[1.7,2.1,8.3],scale=4;r.mesh('fixture',mesh,pos,scale,b,0,'#ffffff',null,0,cut);const face=r.faces.at(-1);
  for(let k=0;k<mesh.p.length;k+=3){
   const point=mesh.p.slice(k,k+3),world=mountToWorld(point,pos,b,scale);
   results.push([V.dot(point,face.revealAxis)-face.revealZ,V.dot(V.sub(world,origin),axis)/cut.scale]);
  }
 }results`);
 for(const [local,world] of distances)assert.ok(Math.abs(local-world)<1e-9);
 assert.ok(distances.some(([d])=>d>0)&&distances.some(([d])=>d<0));
});
test('the Choir launch ship uses its shell and mounted guns for physical contact',()=>{
 const run=game();run(startEvacuationLeg(1)+`evacPhase('capital');const e=expeditionShip('flagship');e.yaw=.62;e.pitch=.2;e.roll=-.12;
 const basis=V.basis(e.yaw,e.pitch,e.roll),cast=(x,z)=>{const start=mountToWorld([x,4,z],e.pos,basis,e.scale);return entityRayHit(start,V.mul(basis[1],-1),e)};`);
 assert.ok(run('cast(0,0)>0'));assert.equal(run('cast(0,2.95)'),null);assert.ok(run('cast(1.45,1.18)>0'));
 run(`const from=mountToWorld([0,3.2,0],e.pos,basis,e.scale);
  flight.pos=e.pos.slice();flight.direction=basis;const moving=movingVesselHit(e,from,flight.pos,[0,0,0]);`);
 assert.ok(run('moving?.time>0&&moving.time<1&&isFlightVessel(e)'));
 run(`const victim={pos:mountToWorld([2,2,3],e.pos,basis,e.scale),id:-18};e.fire=0;updateDefenseBattery(e,victim,1.2);const fired=defenseBatteryPose(e,0);`);
 assert.ok(run('dist(fired.breech,fired.anchor)>1&&V.dot(fired.axis,V.unit(V.sub(victim.pos,fired.anchor)))>.98'));
 run('simTime+=.4');assert.ok(run('dist(defenseBatteryPose(e,0).breech,fired.anchor)<.001'));
});
test('the second capital ship can remain alive while the pilot breaks off and fits the core',()=>{
 const run=game();run(startEvacuationLeg(1)+`evacPhase('reinforcement');updateEvacuationFlight(11);const port=evacBerth();`);
 assert.ok(run("!!expeditionShip('secondHeavy')&&port.name==='Toledo'"));
 run(`mountViewer=()=>{};p.lairReading='tape';dockAt(port);showEvacuationRoom();for(let i=0;i<48&&evacuationLine('pad')!=='confirm';i++)evacuationAction('next');evacuationAction('next');`);
 assert.equal(run("evacuationLine('pad')"),'confirm');assert.equal(run('!!p.folioMounted'),false);
 run("const catches=[];sound=name=>catches.push(name);evacuationAction('secure');evacuationAction('secure')");
 assert.ok(run("p.cellCustody==='Rook'&&p.folioMounted&&evacuationLine('pad')==='fasten'"));
 assert.equal(run("catches.filter(n=>n==='folio-latch').length"),1);
});
test('an evacuation retry restores the scientists and they must physically dock before the pilot',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);`+startEvacuationLeg(3)+`const start=expeditionShip('lighter').pos.slice();flight.pos=V.add(start,[0,40,0]);updateEvacuationFlight(.1);moveEvacuationShip(expeditionShip('lighter'),15);hurt(expeditionShip('lighter'),1e6);`);
 assert.ok(run("dist(start,expeditionShip('lighter').pos)<1&&expeditionState().phase==='run'&&!evacBerth()"));
 run(`const ferry=laneRoutePort(ferryName),axis=V.basis(ferry.yaw,0)[2],entry=V.sub(V.add(ferry.pos,[0,10,0]),V.mul(axis,ferry.r+225));const lighter=expeditionShip('lighter');lighter.pos=entry;moveEvacuationShip(lighter,.1);save();startPilot('classic');`);
 assert.ok(run("expeditionState().finalApproach&&!expeditionState().lightDocked&&dist(expeditionShip('lighter').pos,entry)<1&&!evacBerth()"));
 run(`for(let j=0;j<100&&!expeditionState().lightDocked;j++)moveEvacuationShip(expeditionShip('lighter'),1);updateEvacuationFlight(.1);save();startPilot('classic');`);
 assert.ok(run("evacBerth().name===ferryName&&!expeditionShip('lighter')"));
});
test('prototype finale saves preserve the escorted distance, hull damage and remaining shield generators',()=>{
 for(const [old,next] of [[0,1],[1,3],[2,6],[3,7],[4,7]]){
  const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,mission:{source:'story',index:12,step:${old},n:${old===2?2:0},system:'Omicron Major',escortState:{health:75,progress:8}}});const snap=JSON.stringify(p);localStorage.getItem=()=>snap;startPilot('classic');`);
  assert.equal(run('p.mission.step'),next);assert.equal(run('p.mission.legacyReward'),30000);
  if(old===1)assert.ok(run("expeditionShip('lighter').health===475&&dist(flight.pos,evacuationFerry)>24000&&dist(flight.pos,evacuationFerry)<36000"));
  if(old===2)assert.equal(run("world.filter(e=>e.spherePart==='sphereGenerator'&&!e.dead).length"),2);
  if(old===4)assert.equal(run("expeditionState().phase"),"commit");
 }
});

const spherePilot=idx=>`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,cellCustody:'Rook',mission:{source:'story',index:12,step:${idx},n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1}});spawnLocal();enterFlight();`;
test('the gate escort reaches the ochre moon before four squadrons break over the closed airlock',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{source:'story',index:12,step:6,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,sphereWing:{orrel:{health:912},kade:{health:812},ward:{health:720},otto:{health:740},'sortie2-1':{health:210,missileStock:1}}}});
 const saved=new Map();localStorage.setItem=(k,v)=>saved.set(k,v);localStorage.getItem=k=>saved.get(k)||null;spawnLocal();enterFlight();updateSphereFlight(.1);
 const outerShot=(x,z)=>projectileImpact({who:'player'},[x,600,z],[x,-600,z])?.entity.spherePart;`);
 assert.equal(run('outerSphereActive()&&!sphereObjective()&&!world.some(e=>e.spherePart==="sphereCity")'),true);
 assert.equal(run("Math.abs(expeditionShip('sortie2-1').health/expeditionShip('sortie2-1').maxHealth-210/680)<1e-9&&!expeditionShip('sortie2-0')&&expeditionShip('sortie2-1').missileStock===1"),true);
 assert.equal(run('outerShot(0,0)'),'outerDome');assert.equal(run('outerShot(760,550)'),'sphereShell');
 run('flight.pos=[0,-600,0];sweepSphereFlight([0,600,0])');assert.ok(run('flight.pos[1]>55'));
 run("flight.pos=[0,19000,0];updateSphereFlight(.1)");assert.ok(run('dist(flight.pos,outerGateFix)<300&&!!expeditionState().outerCheckpoint'));
 run("expeditionShip('ward').pos=V.add(outerMoonFix,[0,0,2001]);updateSphereFlight(.1)");
 assert.equal(run('expeditionHostiles().filter(e=>e.outerGuard!=null).length'),0);
 run("expeditionShip('ward').pos=V.add(outerMoonFix,[0,0,1999]);updateSphereFlight(.1)");
 assert.equal(run('expeditionHostiles().filter(e=>e.outerGuard!=null).length'),12);
 run("expeditionShip('kade').pos=[0,3499,0];updateSphereFlight(.1);expeditionState().outerFlight.heard.push('outerAssign');updateSphereFlight(.1);save();startPilot('classic')");
 assert.equal(run("expeditionState().phase==='feeds'&&sphereObjective().feedIndex!=null&&!pilotControlState('goto',sphereObjective(),'manual').available"),true);
 run("const ward=expeditionShip('ward');ward.health=110;hurt(expeditionShip('feed2'),1e5);updateSphereFlight(.1);hurt(expeditionShip('feed0'),1e5);updateSphereFlight(.1)");
 assert.equal(run('ward.health>=ward.maxHealth*.75'),true);
 run("hurt(expeditionShip('feed1'),1e5);hurt(expeditionShip('feed3'),1e5);updateSphereFlight(.1);updateSphereFlight(4.89)");
 assert.equal(run('outerShot(0,0)'),'outerDome');run('updateSphereFlight(.11)');assert.equal(run('outerShot(0,0)'),'outerAirlock');
 run("flight.pos=[42,310,34];flight.pitch=.4;const lock=world.find(e=>e.spherePart==='outerAirlock');focusId=lock.id;pilotCommand('dock');updateFlight(3.4);save();const pos=flight.pos.slice();startPilot('classic');");
 assert.ok(run("expeditionState().outerFlight.lock.age>=3.4&&dist(pos,flight.pos)<.01&&flight.pitch< -1.45"));
 assert.equal(run('outerShot(0,0)'),undefined);
 run("for(let i=0;i<100&&expeditionLeg()==='sphereBarrier';i++)updateFlight(.05)");
 assert.ok(run("expeditionLeg()==='sphereCity'&&p.mission.sphereWing['sortie2-1']&&!p.mission.sphereWing['sortie2-0']"));
});

test('the entrance shield blocks the pilot and shots until all four live generators go down',()=>{
 const run=game(true);run(`const saved=new Map();localStorage.getItem=k=>saved.get(k)||null;localStorage.setItem=(k,v)=>saved.set(k,v);`+spherePilot(6)+`
 const shot=(x,z)=>projectileImpact({who:'player'},[x,0,-700],[x,0,z])?.entity.spherePart;
 flight.pos=[0,0,510];sweepSphereFlight([0,0,-650]);`);
 assert.equal(run('shot(0,600)'),'sphereSeal');assert.equal(run('shot(700,600)'),'sphereShell');assert.ok(run('flight.pos[2]<120'));
 run("flight.pos=sphereObjective().pos.slice();updateSphereFlight(.1);for(const i of [2,0,3])hurt(expeditionShip('feed'+i),1e5);updateSphereFlight(.1);save();startPilot('classic')");
 assert.equal(run("!!expeditionShip('feed1')&&!expeditionShip('feed2')&&shot(0,600)==='sphereSeal'"),true);
 run("hurt(expeditionShip('feed1'),1e5);updateSphereFlight(.1)");
 assert.equal(run('shot(0,600)'),undefined);assert.equal(run('shot(700,600)'),'sphereShell');
 run("flight.pos=[0,0,-500];sweepSphereFlight([0,0,510]);updateSphereFlight(.01)");assert.equal(run('p.mission.step'),6);
 run("flight.pos=[0,0,510];sweepSphereFlight([0,0,-500]);updateSphereFlight(.01)");assert.equal(run('p.mission.step'),7);
});
test('inner mantle fragments retain their fractured surfaces outside the three charted clearings',()=>{
 const run=game(true);
 run(spherePilot(7).replace('sphereRevision:1','sphereRevision:1,insideWall:true,sphereWing:{}')+`
 const rocks=()=>world.filter(e=>e.mantleCell),at=[-25000,0,4300];
 flight.pos=at;updateEnvironment(0);
 const first=rocks()[0],second=rocks()[1],surface=asteroidMesh(first),signature=second.geologySeed;
 const origin=V.add(first.pos,[0,0,-100]);
 const sliver=entityRayHit(origin,[0,0,1],first);
 const drift=flight.mantleDrift[0],before=drift.pos.slice();updateInnerDebris(.1);`);
 assert.ok(run("rocks().length>800&&new Set(rocks().map(e=>e.geologySeed)).size===rocks().length&&[5,15,30,45].every(r=>rocks().some(e=>e.r===r))"));
 assert.ok(run("surface.p.length>2000&&sliver!=null&&asteroidTemplate(first)===Landmarks.mantleFragment(first.model)"));
 assert.ok(run("flight.mantleDrift.length===10&&dist(before,drift.pos)>0&&flight.mantleDrift.every(q=>V.len(q.vel)<=10&&Math.abs(q.spin)<=2)"));
 run("p.spireMined={[first.spireStone]:true};flight.pos=innerCity.slice();updateInnerDebris(.1)");
 assert.ok(run("rocks().length===0&&!flight.mantleDrift"));
 run("flight.pos=innerSun.pos.slice();updateInnerDebris(.1)");
 assert.equal(run("rocks().length"),0);
 run("flight.pos=innerInlet.slice();updateInnerDebris(.1)");
 assert.ok(run("rocks().length>0&&rocks().every(e=>!innerDebrisExcluded(e.pos,e.r))&&!flight.mantleDrift"));
 run("flight.pos=at;updateInnerDebris(.1)");
 assert.ok(run("!rocks().some(e=>e.spireStone===first.spireStone)&&rocks().some(e=>e.geologySeed===signature)"));
});
test('the surveyed inner city has five independent supplies and three eight-gun platforms per district',()=>{
 const run=game(true);
 run(`const saved=new Map();localStorage.setItem=(k,v)=>saved.set(k,v);localStorage.getItem=k=>saved.get(k)||null;`+spherePilot(7).replace('sphereRevision:1','sphereRevision:1,insideWall:true,sphereWing:{kade:{health:710},ward:{health:601},"sortie2-0":{health:90}}')+`
 const supply=i=>expeditionShip('crystal'+i),r=expeditionState().innerFlight;
 const tick=dt=>{updateSphereFlight(dt);updateRadio(dt)};
 updateSphereFlight(1);const emplacement=expeditionShip('cityGun0');`);
 assert.ok(run("!!expeditionState().innerCheckpoint&&expeditionShips().filter(q=>q.innerCrystal!=null).length===5&&expeditionShips().filter(q=>q.cityGun!=null).length===15"));
 assert.ok(run("dist(flight.pos,innerCity)>19000&&dist(innerInlet,flight.pos)<600&&Math.abs(expeditionShip('sortie2-0').health/expeditionShip('sortie2-0').maxHealth-90/680)<1e-9&&!expeditionShip('sortie2-1')"));
 assert.equal(run('defenseGunCount(emplacement)'),8);
 assert.equal(run('new Set(Array.from({length:8},(_,i)=>defenseBatteryPose(emplacement,i).anchor.join(","))).size'),8);
 assert.equal(run("environmentAt(innerSun.pos).stellarDamage"),10000);
 run('for(let i=0;i<100&&!r.bearing;i++)tick(1)');
 assert.ok(run("r.bearing&&innerObjective(expeditionState()).spherePart==='sphereCity'"));
 run("flight.pos=V.add(innerCity,[0,8500,0]);tick(.1);tick(59.8)");
 assert.ok(run('r.near!=null&&!r.city&&!r.marked'));
 run('tick(.3);flight.pos=V.add(innerCity,[0,7700,0]);tick(.1)');
 assert.ok(run('r.marked&&r.city'));
 run("hurt(supply(4),1e6);tick(.1);save();startPilot('classic');");
 assert.ok(run("expeditionState().innerFlight.first&&!supply(4)&&supply(1)&&world.some(q=>q.spherePart==='cityField')"));
 run("hurt(supply(1),1e6);tick(.1)");
 assert.ok(run("expeditionState().phase==='commit'&&!world.some(e=>e.spherePart==='cityField')&&expeditionHostiles().filter(q=>q.innerCrystal!=null).length===3"));
 run("for(let i=0;i<500&&expeditionLeg()==='sphereCity';i++)tick(1)");
 assert.ok(run("p.port==='Manhattan'&&evacuationRoom()==='home'&&p.cellCustody==='Hypergate'"));
});
test('any two city crystals disable the field and the installed core must reach the lock',()=>{
 const run=game(true);run(`const saved=new Map();localStorage.getItem=k=>saved.get(k)||null;localStorage.setItem=(k,v)=>saved.set(k,v);`+spherePilot(7)+`flight.pos=sphereObjective().pos.slice();updateSphereFlight(.1);hurt(expeditionShip('feed3'),1e5);updateSphereFlight(.1);save();startPilot('classic');`);
 assert.ok(run("!!world.find(e=>e.spherePart==='cityField')&&!expeditionShip('feed3')&&!!expeditionShip('feed0')"));
 run("hurt(expeditionShip('feed1'),1e5);updateSphereFlight(.1)");assert.ok(run("expeditionState().phase==='commit'&&!world.some(e=>e.spherePart==='cityField')&&p.folioMounted"));
 run("flight.pos=sphereLock.slice();updateSphereFlight(.1);save();startPilot('classic')");assert.ok(run("expeditionState().phase==='stream'&&!p.folioMounted&&p.cellCustody==='Hypergate'"));
});
test('the pardon changes the post-campaign markets on bar entry and pays the new contract once on leaving',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);mountViewer=()=>{};
 p=newPilot('classic');p.chapter=12;p.system='Omicron Minor';p.port='Toledo';spawnLocal();startMission('story',12,{signed:true});
 if(p.mission?.evacRevision!==2)throw Error('Final flight contract was not signed');
 Object.assign(p,{system:'New York',port:'Manhattan',havenWarrant:true});Object.assign(p.mission,{step:8,system:p.system,evacLine:'bulletin'});
 p.rep['The Order']=83;p.rep['Liberty Navy']=-90;p.rep['Gateway Shipping']=-60;
 const before=p.credits,aboard=p.ship;spawnLocal();showEvacuationRoom();evacuationAction('next');`);
 assert.ok(run("evacuationLine('home')==='pardon'&&!p.pardonGranted&&p.credits===before&&p.rep['Liberty Navy']===-90"));
 run("evacuationAction('next');save();startPilot('classic');showEvacuationRoom()");
 assert.ok(run("evacuationLine('home')==='toast'&&p.solitaryStar&&!p.havenWarrant&&p.rep['The Order']===83&&p.credits===before"));
 assert.ok(run("hearthPardonStandings.every(([value,names])=>names.every(name=>U.factions.includes(name)&&p.rep[name]===value))"));
 assert.ok(run("p.rep['Liberty Navy']===91&&p.rep['Gateway Shipping']===0&&p.rep['Blood Dragons']===65&&p.rep['Red Hessians']===-65"));
 run("for(let i=0;i<30&&p.mission;i++)evacuationAction(evacuationLine('home')==='terms'?'later':'next');evacuationAction('next');save();startPilot('classic');");
 assert.ok(run("p.credits===before+20000&&p.ship===aboard&&!p.mission&&p.chapter===13&&p.port==='Manhattan'&&p.rep['Liberty Police, Inc.']===65"));
});
test('the private offer resumes at the selected reply and the reunion pays once before free flight',()=>{
 for(const choice of ['keep','later']){
  const run=game(true);run(`const saved=new Map();localStorage.getItem=k=>saved.get(k)||null;localStorage.setItem=(k,v)=>saved.set(k,v);mountViewer=()=>{};`+spherePilot(7)+`p.system='New York';p.port='Manhattan';p.mission.step=8;spawnLocal();showEvacuationRoom();const before=p.credits;
  while(evacuationLine('home')!=='terms')evacuationAction('next');evacuationAction('next');`);
  assert.equal(run("evacuationLine('home')"),'terms');
  run(`evacuationAction('${choice}');save();startPilot('classic');showEvacuationRoom();`);assert.equal(run("evacuationLine('home')"),choice);
  run("for(let i=0;i<15&&p.mission;i++)evacuationAction('next');evacuationAction('next');save();startPilot('classic');");
  assert.ok(run("p.pardonGranted&&p.solitaryStar&&p.chapter===13&&p.port==='Manhattan'&&!p.mission&&p.credits-before===30000"));
  assert.equal(run('p.orderContact'),choice==='keep');
 }
});

test('the mess decision shows the actual surviving bank and reserves, then reflects the dealer visit',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:11,rank:19,system:'New York',port:ferryName,lairBookmark:'offer',
  ship:U.ships.findIndex(h=>h.name==='Lintel'),mounts:[0,null,0,0],bats:0,bots:11});
 stationFerry(p.system);spawnLocal();stationPage('lair')`);
 assert.match(run('ui.innerHTML'),/Lintel · Guns 3\/4 · Batteries 0\/22 · Nanobots 11\/22 · Check Guns and Repairs/);
 run("lairAction('later');p.mounts[1]=0;p.bats=p.bots=22;p.hull=maxHull();stationPage('lair')");
 assert.doesNotMatch(run('ui.innerHTML'),/Guns 4\/4/);
 run("for(let i=0;i<8&&lairLine('offer')!=='offer';i++)lairAction('next')");
 assert.match(run('ui.innerHTML'),/Guns 4\/4 · Batteries 22\/22 · Nanobots 22\/22/);
 assert.doesNotMatch(run('ui.innerHTML'),/Check Guns|Check Repairs/);
});

test('a hostile Vigil still receives the pilot at Juniper for Orrel’s final briefing alone',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Minor',port:null,rank:21,juniperSurvey:1});
  p.rep['The Order']=-100;spawnLocal();enterFlight();const beacon=laneRoutePort('Toledo')`);
 assert.equal(run('portOwner(beacon)'),'The Order');
 assert.equal(run('checkDocking(beacon)'),true);
 assert.equal(run("p.rep['The Order']"),-100);
 assert.equal(run("p.chapter=13;dockingAllowed(beacon)"),false);
 assert.equal(run("p.chapter=12;p.mission={source:'job'};dockingAllowed(beacon)"),false);
 assert.equal(run("p.mission=null;p.slot='free';dockingAllowed(beacon)"),false);
});

test('returning to Juniper restores Orrel’s mark both on arrival and on rebuilding the stage',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Minor',port:null,juniperSurvey:1,evacCourse:true});
  routeEnd=null;spawnLocal();enterFlight()`);
 assert.equal(run('obj()?.name'),'Toledo');
 assert.equal(run('objectiveId=null;buildStage(false);obj()?.name'),'Toledo');
});

test('reaching Night Ferry alone preserves the escort order and the last safe checkpoint',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:null,juniperSurvey:1,juniperFerryChart:1,
  mission:{source:'story',index:12,step:3,n:0,system:'Omicron Minor',liftChart:1,evacRevision:1}});
  stationFerry(p.system);spawnLocal();enterFlight();
  const s=expeditionState(),r=s.liftRun,lighter=expeditionShip('lighter'),ferry=laneRoutePort(ferryName);
  flight.pos=V.add(lighter.pos,[100,0,0]);updateEvacuationFlight(.1);
  const before=s.liftCheckpoint;
  flight.pos=V.add(ferry.pos,[800,0,0]);moveLiftShip(lighter,s,.1);updateEvacuationFlight(.1)`);
 assert.ok(run('before&&s.liftCheckpoint===before&&!r.arrival&&r.waitForEscort'));
 assert.match(run("evacuationOrders()[0]"),/350 m/);
 assert.ok(run('r.arrival=true;updateEvacuationFlight(.1);!r.arrival&&s.liftCheckpoint===before'));
 assert.ok(run("lighter.pos=V.add(flight.pos,[120,0,0]);moveLiftShip(lighter,s,.1);updateEvacuationFlight(.1);r.arrival&&s.liftCheckpoint!==before"));
});
