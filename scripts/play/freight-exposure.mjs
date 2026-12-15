// Compare Hoshin or --region=rift3 routes without placing enemies, changing their
// inventories or forcing loot rolls. Use --direct to bypass the lanes and
// --resume=62 to compare a Continue in the middle of the longer flight.
// Add --named to use the pause menu and load a labeled pilot instead.
// --defend=stock, --defend=lucent and --defend=sunline use the Combat
// console against the first hostile contact and settle the bill at the yard.
// --reserves calls for batteries and bots in flight and replaces the shortfall.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game,portableFormat} from './seed-chapter.mjs';

const args=process.argv.slice(2),direct=args.includes('--direct');
const regions={
 hoshin:{system:'New Tokyo',origin:'Shinagawa Station',buyers:{brass:'Yokohama Shipyard',amber:'Roppongi Station'}},
 rift3:{system:'Omega-3',origin:'Freeport 1',buyers:{rugen:'Rugen Station',douglas:'Douglas Station'}}
};
const region=args.find(s=>s.startsWith('--region='))?.slice(9)??'hoshin';
assert.ok(Object.hasOwn(regions,region),'Choose hoshin or rift3');
const {system,origin,buyers}=regions[region];
const buyer=args.find(s=>s.startsWith('--buyer='))?.slice(8);
if(buyer!==undefined)assert.ok(Object.hasOwn(buyers,buyer),'Choose '+Object.keys(buyers).join(' or '));
const defend=args.find(s=>s.startsWith('--defend='))?.slice(9);
const fittings={stock:null,lucent:'Tuned Lucent',sunline:'Sunline I'};
if(defend!==undefined)assert.ok(Object.hasOwn(fittings,defend),'Choose stock, lucent or sunline');
const roundTrip=args.includes('--return');
if(roundTrip)assert.ok(defend,'Select --defend for a round trip');
const reserves=args.includes('--reserves');
if(reserves)assert.ok(defend,'Select --defend to use reserves');
const resume=Number(args.find(s=>s.startsWith('--resume='))?.slice(9)??0);
assert.ok(Number.isSafeInteger(resume)&&resume>=0,'Resume time must be in whole seconds');
const named=args.includes('--named');
if(named)assert.ok(resume>0,'Choose a --resume time for the named checkpoint');
const folder=args.find(s=>s.startsWith('--pilots='))?.slice(9);
if(folder){
 assert.ok(resume>0||defend,'Choose a snapshot time or a defense flight');
 mkdirSync(folder,{recursive:true});
}
const ids=args.filter(s=>s!=='--return'&&s!=='--reserves'&&!s.startsWith('--region=')&&!s.startsWith('--buyer=')&&s!=='--named'&&s!=='--direct'&&!s.startsWith('--resume=')&&!s.startsWith('--pilots=')&&!s.startsWith('--defend='));
const seeds=ids.length?ids.map(Number):[1,2,3];
for(const seed of seeds){
 assert.ok(Number.isSafeInteger(seed),'Pass integer seeds, e.g. 1 2 3');
 for(const [id,port] of Object.entries(buyers)){
  if(buyer&&buyer!==id)continue;
  const {run}=game();
  const result=run(`Math.random=seeded('freight-risk-${seed}');
   mountViewer=()=>{};renderPortVista=()=>{};
   p=newPilot('free');p.hullRegistry=${seed};arrive(${JSON.stringify(system)});p.port=${JSON.stringify(origin)};
   p.credits=12000;p.visited=[p.system];spawnLocal();stationPage('market');
   const fuel=U.goods.findIndex(g=>g.name==='H-Fuel'),yard=${JSON.stringify(port)},act=doAction;
   const outfit=${JSON.stringify(fittings[defend]||null)},defend=${!!defend};
   if(outfit){
    const model=U.guns.findIndex(g=>g.name===outfit);
    stationPage('outfit');act('armtab:guns');
    for(let i=0;i<2;i++){act('pickware:'+model);act('transact');act('fit:next')}
    if(p.mounts?.filter(id=>id===model).length!==2)throw Error('Refit failed');
    stationPage('market');
   }
   const startingCash=p.credits;
   if(!tradeCommodity(fuel,4,false))throw Error('Purchase failed');
   launch();finishApproach();
   act('cargo');act('tradebid:cargo'+fuel);
   act('tradebid:pin'+encodeURIComponent(JSON.stringify([p.system,yard])));
   act('back');act('log');act('tradebid:locate');
   if(getE(chart.selected)?.name!==yard)throw Error('No route to '+yard);
   act('${direct?'contactdock':'lanedock'}:'+chart.selected);
   const start=simTime,nearby=new Set(),cases=new Set(),hull=p.hull;
   let minShield=p.shield,closest=Infinity,first=null,checkpoint=null;
   const pursuit=()=>JSON.stringify([savedRaiderClock(),world.filter(e=>e.ambientRaider&&!e.dead)
    .map(e=>JSON.stringify([e.pirateSlot,e.model,e.pos,e.health,e.shield])).sort()]);
   let engaged=null,started=null,reeling=false,returning=false,picked=0;
   function track(e){
    act('contacts');act('contact:'+e.id);act('lock:'+e.id);
    setConsolePage('Combat');
    if(flight.autoMode!=='track')consoleCommand('track');
    if(flight.autoMode!=='track')throw Error('Could not track intercepting ship');
   }
   function defendHold(){
    if(transit||warp||flight.sequence||returning)return;
    if(started===null){
     const foe=world.find(e=>e.kind==='enemy'&&!e.dead&&isHostile(e)&&sensorVisible(e)&&dist(e.pos,flight.pos)<800);
     if(!foe)return;
     engaged=foe;started=simTime;track(foe);
    }
    if(!reeling){
     if(engaged&&!engaged.dead&&target()===engaged&&sensorVisible(engaged)&&simTime-started<120&&dist(engaged.pos,flight.pos)<1800){
      if(!consoleHeld('KeyJ'))beginConsoleHold(1,'KeyJ');
      const cam=renderer.cam=flightCamera(.05),v=Math.tan(cam.fov/2),h=Math.min(v*16/9,cam.maxHorizontalLens||Infinity);
      renderer.lens=[h,h*9/16];renderer.project=SpaceRenderer.prototype.project;
      return;
     }
     setConsolePage('close');manualFlight();reeling=true;
     picked=load();act('flightcmd:KeyB');
    }
    if(flight.tractorTargets?.size)return;
    picked=load()-picked;returning=true;
    if(${direct}){
     act('log');act('tradebid:locate');act('contactdock:'+chart.selected);
    }else{
     setConsolePage('Nav');
     const button=consoleMarkup('Nav').match(/data-action="(flightcmd:buyer[/][0-9]+)"/);
     if(!button)throw Error('No return order for the pinned buyer');
     act(button[1]);
    }
   }
   if(defend)updateFlightConsole=()=>{};
   for(let tick=0;tick<${(direct?5200:2600)+(defend?3600:0)+(region==='rift3'?2600:0)}&&mode==='flight';tick++){
    if(${reserves}&&!transit&&!warp&&!flight.sequence){
     if(p.shield<.25*maxShield()&&p.bats&&!shieldCaseOffline())act('flightcmd:KeyF');
     if(p.hull<.45*maxHull()&&p.bots)act('flightcmd:KeyG');
    }
    if(defend)defendHold();
    if(mode!=='flight')break;
    updateFlight(.05);minShield=Math.min(minShield,p.shield);
    if(tick+1===${resume*20}&&mode==='flight'){
     const before=pursuit();
     if(${named}){
      act('pause');act('saves');$('#saveName').value='Approach to '+DisplayNames.text(yard);act('savepilot');
      const row=namedPilotSaves()[0];
      if(!row||!ui.innerHTML.includes('loadpilot:'+row.id))throw Error('Missing flight checkpoint');
      checkpoint=JSON.stringify(row.pilot);
      act('loadpilot:'+row.id);
      if(mode!=='flight'||stack.length)throw Error('Flight failed to resume');
     }else{
      save();checkpoint=localStorage.getItem(slotKey('free'));startPilot('free');
     }
     if(pursuit()!==before)throw Error('Continue changed the watch or active pursuit');
     if(engaged&&!reeling&&!engaged.dead){
      engaged=world.find(e=>e.pirateSlot&&e.pirateSlot===engaged.pirateSlot);
      if(engaged)track(engaged);
     }
    }
    for(const e of world){
     if(e.dead||e.docked)continue;
     if(e.kind==='enemy'&&isHostile(e)){
      const d=dist(e.pos,flight.pos);closest=Math.min(closest,d);
      if(d<2000){nearby.add(e);first??=simTime-start}
     }
     if(looseFreight(e)&&!freightPullBlock(e))cases.add(e.id);
    }
   }
   const elapsed=simTime-start;
   if(mode==='approach')finishApproach();
   const landed=mode==='station'&&p.port===yard;
   const damage=hull-p.hull;
   let receipts=null,estimate=null;
   if(landed){
    for(const [name,n] of Object.entries(p.cargo)){
     if(n&&!tradeCommodity(U.goods.findIndex(g=>g.name===name),n,true))throw Error('Unsold '+name);
    }
    if(defend){
     stationPage('outfit');act('armtab:upgrades');
     const repair=serviceRepairPlan().total,stores=arrivalReserveOrder()?.total||0;
     const projected=p.credits-startingCash-repair-stores;
     if((repair||stores)&&!ui.innerHTML.includes(tradeSpread(projected)))throw Error('Missing cost preview');
     save();estimate=localStorage.getItem(slotKey(p.slot));
     const orders=serviceBody().matchAll(/data-action="(allrepairs:[^"]+|replaceused:[^"]+)"/g);
     for(const [,order] of orders)act(order);
     if(serviceRepairPlan().total||arrivalReserveOrder()||p.credits-startingCash!==projected)throw Error('Service bill differs from quote');
    }
    const bill=landedFreight(),total=freightTotals(bill);
    receipts={...total,awards:bill.awards,repairs:bill.repairs,stores:bill.stores};
    if(total.net!==p.credits-startingCash)throw Error('Receipt differs from change in balance');
   }
   JSON.stringify({seed:${seed},region:${JSON.stringify(region)},route:DisplayNames.text(yard),seconds:Math.round(elapsed),landed,
    direct:${direct},resumed:!!checkpoint,hostilesWithin2km:new Set([...nearby].map(e=>e.pirateSlot||e.id)).size,firstSeconds:first===null?null:+first.toFixed(2),
    closestMetres:Number.isFinite(closest)?Math.round(closest):null,
    minShield:+minShield.toFixed(2),maxShield:maxShield(),hullLoss:+damage.toFixed(2),
    availableCanisters:cases.size,tradeNet:landed?p.credits-startingCash:null,mode,
    ...(defend?{outfit,fittingCost:12000-startingCash,picked:returning?picked:0,receipts}:{})})`,360000);
  const prefix=id+'-'+seed+(defend?'-'+defend:'')+(reserves?'-reserves':'');
  if(folder&&defend&&JSON.parse(result).landed){
   const quote=JSON.parse(run('estimate'));
   writeFileSync(join(folder,prefix+'-quote.json'),JSON.stringify({format:portableFormat,pilot:quote})+'\n',{flag:'wx'});
   const pilot=JSON.parse(run("save();localStorage.getItem(slotKey('free'))"));
   writeFileSync(join(folder,prefix+'-receipt.json'),JSON.stringify({format:portableFormat,pilot})+'\n',{flag:'wx'});
  }
  if(folder&&JSON.parse(result).resumed){
   const pilot=JSON.parse(run('checkpoint'));
   const name=prefix+'-'+resume+(direct?'-direct':'')+'.json';
   writeFileSync(join(folder,name),JSON.stringify({format:portableFormat,pilot})+'\n',{flag:'wx'});
  }
  console.log(result);
  if(roundTrip&&JSON.parse(result).landed){
   // Fly back empty using the local chart. The previous delivery must be
   // discoverable after an ordinary approach, not by setting the port.
   const home=run(`const homeName=${JSON.stringify(origin)},homeStart=simTime;
    act('launch');finishApproach();act('map');act('lanedock:'+laneRoutePort(homeName).id);
    for(let tick=0;tick<7200&&mode==='flight';tick++)updateFlight(.05);
    if(mode==='approach')finishApproach();
    if(mode!=='station'||p.port!==homeName)throw Error('Return did not land · '+mode+' · '+p.port);
    save();const returned=localStorage.getItem(slotKey(p.slot));act('slot:'+p.slot);
    act('dock:market');act('pickware:'+fuel);act('tradebid:compare');
    for(let i=0;i<3;i++)act('tradebid:lot/price/more');
    if(counter.qty!==4||!ui.innerHTML.includes('Last run · '))throw Error('Missing four-unit return quote');
    JSON.stringify({region:${JSON.stringify(region)},returnTo:DisplayNames.text(homeName),
     seconds:Math.round(simTime-homeStart),lastRun:ui.innerHTML.match(/Last run · [^<]+/)?.[0]})`,360000);
   if(folder)writeFileSync(join(folder,prefix+'-return.json'),JSON.stringify({format:portableFormat,pilot:JSON.parse(run('returned'))})+'\n',{flag:'wx'});
   console.log(home);
  }
 }
}
