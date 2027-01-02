// The walk: every screen is staged by script and then opened and operated with real pointer,
// key and (emulated) gamepad input. Each screen lists the captures it makes, in order.
const HOME_PLANET='Manhattan',STATION='Newark Station',BASE='Buffalo Base',HARDWARE_PORT='Rochester Base';
const q=JSON.stringify;
const toast=text=>'document.querySelector("#toast").classList.contains("show")&&document.querySelector("#toast").textContent.includes('+q(text)+')';

async function tab(t,id){await t.w.click({action:'dock:'+id,css:'.tabs button'});await t.w.wait('mode==="station"&&lastPortTab==='+q(id),4000,'the '+id+' tab')}
// Keyboard only: Tab into the page, arrow to a control, Enter. Reports when focus is dropped.
async function keyOpen(t,spec,done,label){
 const w=t.w;
 if(!await w.focus())await w.key('Tab');
 const presses=await w.arrowTo(spec);
 await w.key('Enter');
 if(done)await w.wait(done,4000,label||done);
 await w.frames(2);
 if(!await w.focus())t.note('Keyboard focus is dropped to the page body after Enter on '+q(spec)+' ('+presses+' arrow presses to reach it); the next arrow key starts again from the first control');
 return presses;
}
const keyTab=(t,id)=>keyOpen(t,{action:'dock:'+id,css:'.tabs button'},'mode==="station"&&lastPortTab==='+q(id),'the '+id+' tab by keyboard');
async function expect(t,expression,label){if(!await t.w.js('!!('+expression+')'))throw Error('Expected '+label)}
async function chartNode(t,name){
 const at=await t.w.js(`(()=>{const c=document.querySelector('#chart'),r=c.getBoundingClientRect(),n=projectedNodes.find(n=>n.e.name===${q(name)});return n?[r.left+n.pt[0],r.top+n.pt[1],r.left,r.top,r.right,r.bottom]:null})()`);
 if(!at)throw Error('The chart does not draw '+name);
 if(at[0]<at[2]||at[1]<at[3]||at[0]>at[4]||at[1]>at[5])throw Error(name+' is drawn outside the chart canvas');
 await t.w.tab.clickAt(at[0],at[1]);await t.w.frames(3);
}
const docked=(port,credits=9000,pilot={})=>({port,credits,pilot});
const flying=(extra={})=>({near:STATION,range:520,target:true,view:'chase',...extra});
const bigBank={ship:32,gun:0,mounts:[0,2,164,167],turretMounts:[188,188,192,280,280],gunOwned:[0,2,164,167,188,192,280],gunStock:{0:1,2:1,164:1,167:1,188:2,192:1,280:2}};

export const screens=[
{name:'home',about:'Home screen, campaign (save slot) cards and the About dialog',
 shots:['home','home-kb','campaigns','campaigns-kb','about'],
 async run(t){
  const w=t.w;await w.js('p=null;stack.length=0;showHome();true');await w.frames(3);
  await t.shot('home');
  await w.key('Tab');await w.arrowTo({action:'slot:free'});await t.shot('home-kb');
  await w.click({action:'campaigns'});await w.wait('page==="campaigns"');await t.shot('campaigns');
  await w.key('Escape');await w.wait('mode==="home"',3000,'Escape to leave the campaign page');
  await keyOpen(t,{action:'campaigns'},'page==="campaigns"');await w.arrowTo({action:'slot:register'});await t.shot('campaigns-kb');
  await w.key('Escape');await w.wait('mode==="home"');
  await w.click({action:'about'});await w.wait('!!document.querySelector("#aboutDialog[open]")');await t.shot('about');
  await w.key('Escape');await w.frames(3);
  if(await w.js('!!document.querySelector("#aboutDialog[open]")')){t.note('Escape does not close the About dialog');await w.click('#closeAbout')}
 }},
{name:'saves',about:'Saved pilots: name a checkpoint while docked, list, load and delete controls',
 shots:['saves-empty','saves','saves-kb'],
 async run(t){
  const w=t.w;await t.stage(docked(HOME_PLANET));
  await w.click({action:'pause'});await w.wait('page==="pause"');await w.click({action:'saves'});await w.wait('page==="saves"');
  await t.shot('saves-empty');
  await w.click('#saveName');await w.tab.type('Walk checkpoint');await w.click({action:'savepilot'});
  await w.wait('namedPilotSaves().length===1',3000,'a named checkpoint');await t.shot('saves');
  if(!await w.focus())await w.key('Tab');
  await w.arrowTo({actionPrefix:'loadpilot:'});await t.shot('saves-kb');
  await w.key('Escape');await w.wait('page==="pause"',3000,'Escape back to the pause page');
 }},
{name:'hub',about:'Docked concourse at a planet, a station and a faction base',
 shots:['hub-planet','hub-planet-kb','hub-escape-kb','hub-station','hub-base','hub-base-dispatch','hub-base-dealer','hub-base-equipment'],
 async run(t){
  const w=t.w;await t.stage(docked(HOME_PLANET));await t.shot('hub-planet');
  await w.key('Tab');await w.arrowTo({action:'service'});await t.shot('hub-planet-kb');
  await w.key('Escape');await w.wait('page==="pause"',3000,'Escape on the concourse to open the flight menu');await t.shot('hub-escape-kb');
  await t.stage(docked(STATION));await t.shot('hub-station');
  await t.stage(docked(BASE));await t.shot('hub-base');
  await tab(t,'dispatch');await expect(t,'jobs().every(j=>contractRestriction(j))','every contract at the base to be locked by standing');await t.shot('hub-base-dispatch');
  await tab(t,'ships');
  const locked=await w.js('dealerStock("ship").find(i=>/standing/.test(marketRestriction("ship",U.ships[i])))??null');
  if(locked==null)t.note('No standing-locked hull at '+BASE);else await w.click({action:'pickware:'+locked});
  await t.shot('hub-base-dealer');
  await tab(t,'outfit');await t.shot('hub-base-equipment');
 }},
{name:'market',about:'Commodity market: quotes, lot size, a purchase and a sale',
 shots:['market','market-quote','market-bought','market-hold','market-sold','market-kb'],
 async run(t){
  const w=t.w;await t.stage(docked(HOME_PLANET,6500));await tab(t,'market');await t.shot('market');
  const good=await w.js('(()=>{const i=dealerStock("goods").find(i=>U.goods[i].name==="Pharmaceuticals")??dealerStock("goods")[1];return [i,U.goods[i].name]})()');
  await w.click({action:'pickware:'+good[0]});await w.click({action:'lot:1'});await w.click({action:'lot:1'});
  await expect(t,'counter.qty===3','the lot size to read 3');await t.shot('market-quote');
  await w.click({action:'transact'});await expect(t,'p.cargo['+q(good[1])+']===3&&p.credits<6500','three units bought');await t.shot('market-bought');
  await w.click({action:'stock:hold'});await w.click({action:'pickware:'+good[0]});await t.shot('market-hold');
  await w.click({action:'lot:max'});await w.click({action:'transact'});await expect(t,'!p.cargo['+q(good[1])+']','the cargo to be sold');await t.shot('market-sold');
  await t.stage(docked(HOME_PLANET,6500));await keyTab(t,'market');
  if(!await w.focus())await w.key('Tab');
  await w.arrowTo({action:'transact'});await t.shot('market-kb');
  const before=await w.js('p.credits');await w.key('Enter');await expect(t,'p.credits<'+before,'Enter on Buy to spend credits');
 }},
{name:'dealer',about:'Ship dealer: stock, an affordable hull, hulls locked by credits, rank and standing, and a trade-in',
 shots:['dealer','dealer-affordable','dealer-locked-credits','dealer-locked-rank','dealer-locked-standing','dealer-traded','dealer-inventory','dealer-kb'],
 async run(t){
  const w=t.w;await t.stage(docked(HOME_PLANET,9000));await tab(t,'ships');await t.shot('dealer');
  const pick=await w.js(`(()=>{const s=dealerStock('ship'),r=i=>marketRestriction('ship',U.ships[i]);return {rank:pilotRank(),
   ok:s.find(i=>i!==p.ship&&!r(i)&&shipCost(i)<=p.credits&&shipCost(i)>0)??null,credits:s.find(i=>!r(i)&&shipCost(i)>p.credits)??null,
   rankLock:s.find(i=>/rank/.test(r(i)))??null,standing:s.find(i=>/standing/.test(r(i)))??null}})()`);
  for(const [key,shot] of [['ok','dealer-affordable'],['credits','dealer-locked-credits'],['rankLock','dealer-locked-rank']]){
   if(pick[key]==null)throw Error('No '+key+' hull in the '+HOME_PLANET+' showroom for a rank '+pick.rank+' pilot');
   await w.click({action:'pickware:'+pick[key]});
   if(key!=='ok')await expect(t,'ui.querySelector("[data-action=transact]").disabled','the trade button to be disabled for a '+key+' lock');
   await t.shot(shot);
  }
  // A richer pilot outranks the rank locks, which leaves the hulls held back by standing alone.
  await t.stage(docked(HOME_PLANET,60000));await tab(t,'ships');
  const standing=await w.js('dealerStock("ship").find(i=>/standing/.test(marketRestriction("ship",U.ships[i])))??null');
  if(standing==null)throw Error('No standing-locked hull in the '+HOME_PLANET+' showroom');
  await w.click({action:'pickware:'+standing});await expect(t,'ui.querySelector("[data-action=transact]").disabled','the trade button to be disabled for a standing lock');await t.shot('dealer-locked-standing');
  await t.stage(docked(HOME_PLANET,9000));await tab(t,'ships');
  await w.click({action:'pickware:'+pick.ok});await w.click({action:'transact'});
  await expect(t,'p.ship==='+pick.ok+'&&p.credits<9000','the hull to be traded');await t.shot('dealer-traded');
  await w.click({action:'stock:hold'});await t.shot('dealer-inventory');
  await t.stage(docked(HOME_PLANET,9000));await keyTab(t,'ships');
  await keyOpen(t,{action:'pickware:'+pick.ok},'counter.selected.ship==='+pick.ok);
  if(!await w.focus())await w.key('Tab');
  await w.arrowTo({action:'transact'});await t.shot('dealer-kb');
 }},
{name:'equipment',about:'Equipment dealer: guns, a locked gun, buy, mount, unmount, launchers, ammunition and ship hardware',
 shots:['equip-guns','equip-gun-locked','equip-gun-bought','equip-gun-mounted','equip-gun-unmounted','equip-inventory','equip-launchers','equip-ammo','equip-hardware','equip-hardware-locked','equip-kb'],
 async run(t){
  const w=t.w;await t.stage(docked(HOME_PLANET,9000));await tab(t,'outfit');await t.shot('equip-guns');
  const pick=await w.js(`(()=>{const s=dealerStock('gun'),r=i=>marketRestriction('gun',U.guns[i]);return {locked:s.find(i=>r(i))??null,
   buy:s.find(i=>i!==0&&!r(i)&&!U.guns[i].turret&&U.guns[i].tier<=ship().weaponClass&&Math.max(160,U.guns[i].price)<=p.credits)??null}})()`);
  if(pick.locked==null)t.note('No requirement-locked gun at '+HOME_PLANET);else{await w.click({action:'pickware:'+pick.locked});await expect(t,'ui.querySelector("[data-action=transact]").disabled','the buy button to be disabled for a locked gun');}
  await t.shot('equip-gun-locked');
  await w.click({action:'pickware:'+pick.buy});await w.click({action:'transact'});
  await expect(t,'p.gunOwned.includes('+pick.buy+')','the gun to be in the locker');await t.shot('equip-gun-bought');
  await w.click({action:'fit:add'});await expect(t,'p.mounts.includes('+pick.buy+')','the gun to be mounted');await t.shot('equip-gun-mounted');
  await w.click({action:'unfit'});await expect(t,'!p.mounts.includes('+pick.buy+')','the gun to be unmounted');await t.shot('equip-gun-unmounted');
  await w.click({action:'stock:hold'});await t.shot('equip-inventory');
  await w.click({action:'armtab:secondary'});await t.shot('equip-launchers');
  await w.click({action:'armtab:ammo'});await t.shot('equip-ammo');
  await w.click({action:'armtab:hardware'});await t.shot('equip-hardware');
  await t.stage(docked(HARDWARE_PORT,9000));await tab(t,'outfit');await w.click({action:'armtab:hardware'});
  const hw=await w.js(`(()=>{for(const type of Object.keys(hardwareSections)){const o=Hardware[type].find(o=>(o.family||o.jacket||o.cartridge)&&localHardwareOffer(type,o)&&marketRestriction(type,o));if(o)return [type,o.id]}return null})()`);
  if(!hw)throw Error('No requirement-locked ship hardware at '+HARDWARE_PORT);
  await w.click({action:'hardwaresection:'+hw[0]});await w.click({action:'inspecthardware:'+hw[1]});
  await expect(t,'ui.querySelector("[data-action^=\\"hardware:\\"]")?.disabled','the fit button to be disabled for locked hardware');
  await t.shot('equip-hardware-locked');
  await t.stage(docked(HOME_PLANET,9000));await keyTab(t,'outfit');
  await keyOpen(t,{action:'armtab:hardware'},'armTab==="hardware"');
  if(!await w.focus())await w.key('Tab');
  await w.arrowTo({actionPrefix:'inspecthardware:',nth:1});await t.shot('equip-kb');
 }},
{name:'service',about:'Service bay with a damaged ship: weapon repair, hull repair, upgrades and supplies',
 shots:['service-hub','service-bay','service-gun-repaired','service-hull-repaired','service-upgraded','service-kb'],
 async run(t){
  const w=t.w,hurt=docked(HOME_PLANET,9000,{hull:37,projectorIntegrity:.45,gunWear:{0:[12]}});
  await t.stage(hurt);await expect(t,'!!__walk.find({action:"service",css:".tabs button"})','a Repairs tab for a damaged ship');await t.shot('service-hub');
  await w.click({action:'service',css:'.tabs button'});await w.wait('lastPortTab==="outfit"&&armTab==="upgrades"');await t.shot('service-bay');
  if(await w.exists({actionPrefix:'repairgun:'})){await w.click({actionPrefix:'repairgun:'});await expect(t,'!(p.gunWear?.[0]?.[0]>0)','the gun to be repaired')}else t.note('The service bay lists no weapon repair row for a worn gun');
  await t.shot('service-gun-repaired');
  await w.click({action:'supply:repair'});await expect(t,'p.hull>=maxHull()-.1','the hull to be repaired');await t.shot('service-hull-repaired');
  await w.click({action:'upgrade:armor'});await expect(t,'p.up.armor===1','armor plating level 1');await t.shot('service-upgraded');
  await t.stage(hurt);await w.key('Tab');
  await keyOpen(t,{action:'service',css:'.tabs button'},'lastPortTab==="outfit"&&armTab==="upgrades"');
  if(!await w.focus())await w.key('Tab');
  await w.arrowTo({action:'supply:repair'});await t.shot('service-kb');
 }},
{name:'cargo',about:'Cargo manifest docked and in flight, with a jettison',
 shots:['cargo-docked','cargo-flight','cargo-jettisoned','cargo-kb'],
 async run(t){
  const w=t.w,hold={cargo:{Water:4,Boron:3,Pharmaceuticals:2}};
  await t.stage(docked(HOME_PLANET,9000,hold));await w.click({action:'pause'});await w.wait('page==="pause"');await w.click({action:'cargo'});await w.wait('page==="cargo"');
  await expect(t,'[...ui.querySelectorAll("[data-action^=\\"jettison:\\"]")].every(b=>b.disabled)','jettison to be disabled while docked');await t.shot('cargo-docked');
  await t.stage(flying({pilot:hold}));
  await w.click({action:'console:Helm'});await w.click({action:'console:Ship'});await w.click({action:'flightcmd:cargo'});await w.wait('page==="cargo"',3000,'the cargo manifest from the flight console');
  await t.shot('cargo-flight');
  await w.click({actionPrefix:'jettison:'});await expect(t,'load()===8&&world.some(e=>e.kind==="salvage")','one unit jettisoned into space');await t.shot('cargo-jettisoned');
  await w.key('Escape');await w.wait('mode==="flight"',3000,'Escape back to flight');
  await w.key('F1');await w.wait('page==="pause"');await keyOpen(t,{action:'cargo'},'page==="cargo"');
  if(!await w.focus())await w.key('Tab');
  await w.arrowTo({actionPrefix:'jettison:',nth:1});await t.shot('cargo-kb');
 }},
{name:'dispatch',about:'Dispatch board: a rank-locked contract, a cross-system contract accepted, its route on the chart',
 shots:['dispatch','dispatch-chain','dispatch-accepted','dispatch-route','dispatch-kb'],
 async run(t){
  const w=t.w;await t.stage(docked(HOME_PLANET,6500));await tab(t,'dispatch');
  for(let i=0;i<10&&!await w.js('jobs().some(j=>/rank/.test(contractRestriction(j)))');i++)await w.click({action:'refreshjobs'});
  await expect(t,'jobs().some(j=>/rank/.test(contractRestriction(j)))','a rank-locked contract on the board');
  await w.reach({actionPrefix:'job:',enabled:false});await t.shot('dispatch');
  const chain='jobs().findIndex(j=>!contractRestriction(j)&&new Set(j.steps.map(s=>s.system)).size>1)';
  for(let i=0;i<14&&await w.js(chain)<0;i++)await w.click({action:'refreshjobs'});
  const index=await w.js(chain);if(index<0)throw Error('No cross-system contract offered in 14 refreshes');
  const far=await w.js('jobs()['+index+'].steps.map(s=>s.system).find(n=>n!==p.system)');
  await w.reach({action:'job:'+index});await t.shot('dispatch-chain');
  await w.click({action:'job:'+index});await w.wait('p.mission?.source==="job"',4000,'the contract to be accepted');await w.sleep(700);
  const state=await w.state();t.note('Accepting a contract goes straight to '+state.mode+(state.mode==='station'?'':' (the launch sequence starts; there is no docked confirmation screen)'));
  await t.shot('dispatch-accepted');
  if(state.mode==='approach'){await w.key('Enter');await w.wait('mode==="flight"',6000,'Enter to skip the launch sequence')}
  if(await w.js('mode')==='station')await w.click({action:'map'});else await w.key('KeyM');
  await w.wait('page==="map"',4000,'the chart');await w.frames(4);
  await expect(t,'chartedPath(p.system,'+q(far)+').length>1','a charted route to '+far);
  if(await w.js('mapChoice')!==far)await chartNode(t,far);
  await t.shot('dispatch-route');
  await t.stage(docked(HOME_PLANET,6500));await keyTab(t,'dispatch');
  if(!await w.focus())await w.key('Tab');
  await w.arrowTo({actionPrefix:'job:',enabled:true});await t.shot('dispatch-kb');
 }},
{name:'bar',about:'Bar: rumors, a round, the reputation broker and the survey broker',
 shots:['bar','bar-rumor','bar-round','bar-broker','bar-broker-settled','bar-survey','bar-survey-bought','bar-kb'],
 async run(t){
  const w=t.w,pilot={rep:{'Liberty Rogues':-62,'Junkers':-18}};
  await t.stage(docked(HOME_PLANET,9000,pilot));await tab(t,'bar');await t.shot('bar');
  await w.click({action:'rumor'});await expect(t,'barIndex===1','another rumor');await t.shot('bar-rumor');
  await w.click({action:'round'});await expect(t,'p.credits===8910','90 credits spent on a round');await t.shot('bar-round');
  await w.hover({actionPrefix:'reconcile:'});await t.shot('bar-broker');
  const faction=await w.js('decodeURIComponent(__walk.find({actionPrefix:"reconcile:",enabled:true}).dataset.action.slice(10))');
  await w.click({actionPrefix:'reconcile:',enabled:true});await expect(t,'factionStanding('+q(faction)+')===0','standing with '+faction+' settled to 0');await t.shot('bar-broker-settled');
  await w.hover({actionPrefix:'buychart:'});await t.shot('bar-survey');
  const system=await w.js('decodeURIComponent(__walk.find({actionPrefix:"buychart:",enabled:true}).dataset.action.slice(9))');
  await w.click({actionPrefix:'buychart:',enabled:true});await expect(t,'!!p.charted?.['+q(system)+']','the '+system+' survey to be bought');
  await w.reach({css:'h3',text:'Survey broker'});await t.shot('bar-survey-bought');
  await t.stage(docked(HOME_PLANET,9000,pilot));await keyTab(t,'bar');
  if(!await w.focus())await w.key('Tab');
  await w.arrowTo({actionPrefix:'reconcile:'});await t.shot('bar-kb');
 }},
{name:'news',about:'Port news: headlines, a report and a clipping filed',
 shots:['news','news-read','news-clipped','news-kb'],
 async run(t){
  const w=t.w;await t.stage(docked(HOME_PLANET));await tab(t,'news');await t.shot('news');
  const n=await w.count({actionPrefix:'readnews:'});
  await w.click({actionPrefix:'readnews:',nth:n>1?1:0});await t.shot('news-read');
  await w.click({actionPrefix:'clipnews:'});await expect(t,'p.newsClips?.length===1','a clipping to be filed');await t.shot('news-clipped');
  await t.stage(docked(HOME_PLANET));await keyTab(t,'news');
  if(!await w.focus())await w.key('Tab');
  await w.arrowTo({actionPrefix:'clipnews:'});await t.shot('news-kb');
 }},
{name:'log',about:'Pilot log: record, reputation standings, discovery archive and flight history',
 shots:['log','log-reputation','log-archive','log-history','log-kb'],
 async run(t){
  const w=t.w;
  await t.stage(docked(HOME_PLANET,9000,{rep:{'Liberty Rogues':-62,'Junkers':-18,'Liberty Navy':44,'Interspace Commerce':12},visited:['New York','California','Texas'],kills:7,contracts:3}));
  await w.js('changeReputation("Liberty Police, Inc.",6,"Bounty paid");changeReputation("Junkers",-8,"Unprovoked attack");log("Bought 3 × Pharmaceuticals · 360 cr");log("Surveyed · Texas jump hole");true');
  await w.click({action:'log'});await w.wait('page==="log"');await t.shot('log');
  await w.reach({css:'.panelmain .equiprow',text:'Rivals:',nth:1});await t.shot('log-reputation');
  if(!await w.js('[...ui.querySelectorAll(".panelmain *")].some(e=>/Unprovoked attack|Bounty paid/.test(e.textContent))'))t.note('The pilot log lists standings only: the recorded reputation events (p.reputationEvents, with reasons) are not shown anywhere and there is nothing to expand');
  await w.reach({css:'.panelmain h2',text:'Discovery archive'});await t.shot('log-archive');
  await w.reach({css:'.panelmain h2',text:'Flight history'});await t.shot('log-history');
  await w.key('Tab');await w.arrowTo({action:'notebook'});await t.shot('log-kb');
 }},
{name:'notebook',about:'Rook’s notebook (the field notebook): entries, groups and the model viewer',
 shots:['notebook','notebook-entry','notebook-group','notebook-kb'],
 async run(t){
  const w=t.w;await t.stage(docked(HOME_PLANET));
  await tab(t,'ships');await tab(t,'market');await tab(t,'concourse');
  await w.click({action:'log'});await w.wait('page==="log"');await w.click({action:'notebook'});await w.wait('page==="notebook"');await w.sleep(400);await t.shot('notebook');
  await w.click({actionPrefix:'bookentry:',nth:1});await w.sleep(300);await t.shot('notebook-entry');
  await w.click({actionPrefix:'bookgroup:',last:true});await w.sleep(300);await t.shot('notebook-group');
  await w.key('Escape');await w.wait('page==="log"',3000,'Escape from the notebook to the log');
  await keyOpen(t,{action:'notebook'},'page==="notebook"');
  if(!await w.focus())await w.key('Tab');
  await keyOpen(t,{action:'bookgroup:all'},'notebookGroup==="all"');
  if(!await w.focus())await w.key('Tab');
  await w.arrowTo({actionPrefix:'bookentry:',nth:2});await w.key('Enter');await w.frames(3);await t.shot('notebook-kb');
 }},
{name:'chart-sector',about:'Sector chart: an unsurveyed system, the directory, plotting and clearing a course',
 shots:['chart-sector','chart-sector-unsurveyed','chart-sector-directory','chart-sector-plotted','chart-sector-cleared','chart-sector-kb'],
 async run(t){
  const w=t.w;await t.stage(docked(HOME_PLANET));
  await w.click({action:'map'});await w.wait('page==="map"');await w.frames(4);await t.shot('chart-sector');
  await chartNode(t,'Colorado');await expect(t,'mapChoice==="Colorado"&&!systemSurveyed("Colorado")','Colorado selected and unsurveyed');await t.shot('chart-sector-unsurveyed');
  await w.click('.navside summary');await w.wait('chart.listOpen&&!!__walk.find({action:"navsystem:Texas"})',4000,'the system directory to open');await w.click({action:'navsystem:Texas'});await expect(t,'mapChoice==="Texas"','Texas chosen from the directory');await w.frames(3);await t.shot('chart-sector-directory');
  await w.click({action:'route'});await w.wait('routeEnd==="Texas"&&mode==="station"',3000,'a course to Texas and a return to the dock');
  await w.click({action:'map'});await w.wait('page==="map"');await w.frames(4);await t.shot('chart-sector-plotted');
  await w.click({action:'clearroute'});await expect(t,'routeEnd===null','the course to be cleared');await w.frames(3);await t.shot('chart-sector-cleared');
  await w.key('Escape');await w.wait('mode==="station"',3000,'Escape from the chart to the dock');
  await w.key('Tab');await keyOpen(t,{action:'map'},'page==="map"');
  if(!await w.focus())await w.key('Tab');
  await w.arrowTo({action:'navzoom:+'});await w.key('Enter');await w.frames(3);await t.shot('chart-sector-kb');
  await w.click('#chartBases summary');await w.click({actionPrefix:'navbase:'});
  await w.wait("page==='notebook'&&['station','planet'].includes(notebookGroup)",5000,'the discovered base notebook entry');
  await w.key('Escape');await w.wait("page==='map'");await w.click({action:'navship'});
  await w.wait("chart.level==='local'&&mapChoice===p.system",4000,'the pilot location on the local chart');
 }},
{name:'chart-local',about:'Local chart in flight: markers, filters, hidden wrecks, a waypoint, best path and clear course',
 shots:['chart-local','chart-local-transit','chart-local-directory','chart-local-waypoint','chart-local-course','chart-local-cleared','chart-local-kb'],
 async run(t){
  const w=t.w;await t.stage(flying());
  await w.key('KeyM');await w.wait('page==="map"',3000,'M to open the chart');await w.click({action:'navlevel:local'});await w.frames(4);
  const hidden=await w.js('world.filter(e=>discoveryContact(e)&&!e.dead&&!chartContactVisible(e)).map(e=>e.name)');
  t.note('Undiscovered contacts left off the local chart: '+(hidden.join(', ')||'none'));
  await t.shot('chart-local');
  await w.click({action:'navlabels'});await expect(t,"!chart.labels&&__walk.find({action:'navlabels'}).getAttribute('aria-pressed')==='false'",'chart labels hidden');
  await w.key('Enter');await expect(t,"chart.labels&&__walk.find({action:'navlabels'}).getAttribute('aria-pressed')==='true'",'chart labels restored from the keyboard');
  await w.click({action:'navfilter:transit'});await w.frames(3);await t.shot('chart-local-transit');
  await w.click({action:'navfilter:all'});await w.click('.navside summary');await w.wait('chart.listOpen&&!!__walk.find({css:".navlist button",text:"Cobalt Reach Station"})',4000,'the contact directory to open');await w.click({css:'.navlist button',text:'Cobalt Reach Station'});await w.frames(3);await t.shot('chart-local-directory');
  await w.click({action:'waypointplace'});
  const spot=await w.js('(()=>{const r=document.querySelector("#chart").getBoundingClientRect();return [r.left+r.width*.3,r.top+r.height*.36]})()');
  await w.tab.clickAt(spot[0],spot[1]);await w.frames(3);await expect(t,'world.some(e=>e.kind==="waypoint")','a waypoint on the chart');await t.shot('chart-local-waypoint');
  await w.click({css:'.navlist button',text:'Cobalt Reach Station'});await w.click({actionPrefix:'localcourse:'});await w.wait('mode==="flight"&&!!flight.localCourse',3000,'a plotted local course');
  await w.key('KeyM');await w.wait('page==="map"');await w.frames(4);await t.shot('chart-local-course');
  await w.click({action:'clearroute'});await expect(t,'!flight.localCourse','the local course to be cleared');await w.frames(3);await t.shot('chart-local-cleared');
  if(!await w.focus())await w.key('Tab');
  await keyOpen(t,{action:'navfilter:ports'},'chart.filter==="ports"');
  if(!await w.focus())await w.key('Tab');
  await w.arrowTo({action:'navship'});await t.shot('chart-local-kb');
 }},
{name:'discovery',about:'Discovery feedback: a wreck coming into sensor range, an artifact archived, a wreck salvaged and an empty wreck',
 shots:['discovery-range','discovery-toast','discovery-archive','wreck-salvaged','wreck-empty','wreck-empty-readout','chart-local-discovered'],
 async run(t){
  const w=t.w;
  await t.stage({near:'Flintlock',range:1500,view:'chase'});
  await expect(t,'!locationKnown(world.find(e=>e.name==="Flintlock"))','Flintlock to start undiscovered');
  await t.stage({near:'Flintlock',range:700,view:'chase',pilot:{}});
  await w.wait('locationKnown(world.find(e=>e.name==="Flintlock"))',4000,'Flintlock to be discovered inside sensor range');await w.frames(4);
  if(!await w.js('document.querySelector("#toast").classList.contains("show")'))t.note('Discovering a wreck or jump hole by flying into sensor range shows no toast or HUD message; it only adds “Surveyed · name” to the flight history');
  await t.shot('discovery-range');
  await t.stage({near:'Uncharted signal · Meridian Lens',range:40,view:'chase',target:true});
  await w.key('KeyB');await w.wait(toast('Discovery archived'),3000,'the discovery toast');await t.shot('discovery-toast');
  await w.key('F1');await w.wait('page==="pause"');await w.click({action:'log'});await w.reach({css:'.panelmain h2',text:'Discovery archive'});await t.shot('discovery-archive');
  await t.stage({near:'Flintlock',range:40,view:'chase',target:true});
  await w.key('KeyB');await w.wait(toast('Tractored'),3000,'the salvage toast');await t.shot('wreck-salvaged');
  await w.sleep(2800);await w.key('KeyB');await w.wait(toast('No salvage'),3000,'the empty tractor toast');await t.shot('wreck-empty');
  await w.sleep(2800);await w.key('KeyE');await w.wait(toast('Wreck already salvaged'),3000,'the empty wreck readout');await t.shot('wreck-empty-readout');
  await w.sleep(2700);await w.key('KeyM');await w.wait('page==="map"');await w.click({action:'navlevel:local'});await w.frames(4);
  await chartNode(t,'Flintlock');await t.shot('chart-local-discovered');
 }},
{name:'hud',about:'Flight HUD in cockpit and chase view against a bright planet and dark space, with the cockpit instrument pages',
 shots:['hud-cockpit-planet','hud-cockpit-dark','hud-cockpit-orders','hud-cockpit-weapons','hud-cockpit-console','hud-chase-planet','hud-chase-dark','hud-chase-toast'],
 async run(t){
  const w=t.w,pilot={...bigBank,cargo:{Water:4}},hull=.61;
  await t.stage({near:STATION,range:520,face:'planet',view:'cockpit',target:true,pilot,hull});await w.sleep(700);await t.shot('hud-cockpit-planet');
  await t.stage({near:STATION,range:520,face:'dark',view:'cockpit',target:true,pilot,hull});await w.sleep(700);await t.shot('hud-cockpit-dark');
  await w.click({action:'deckpage:orders'});await w.sleep(300);await t.shot('hud-cockpit-orders');
  await w.click({action:'deckpage:weapons'});await w.click({action:'weaponpanel'});await expect(t,'flight.weaponPanel','the cockpit weapon bank to open');await w.sleep(300);await t.shot('hud-cockpit-weapons');
  await w.click({action:'console:Helm'});await w.sleep(300);await t.shot('hud-cockpit-console');
  await t.stage({near:STATION,range:520,face:'planet',view:'cockpit',target:true,pilot,hull});
  await w.key('F5');await expect(t,'flight.view==="chase"','F5 to switch to the chase view');await w.sleep(900);await t.shot('hud-chase-planet');
  await t.stage({near:STATION,range:520,face:'dark',view:'chase',target:true,pilot,hull});await w.sleep(700);await t.shot('hud-chase-dark');
  await t.stage({near:STATION,range:520,face:'planet',view:'chase',target:true,pilot,hull});await w.key('KeyZ');await w.wait(toast('Engines cut'),3000,'a flight toast');await t.shot('hud-chase-toast');
 }},
{name:'weapon-bank',about:'Weapon-bank panel with nine hardpoints: opened, scrolled, focused, toggled by keys',
 shots:['weapon-bank-closed','weapon-bank-open','weapon-bank-scrolled','weapon-bank-focused','weapon-bank-keys','weapon-bank-standby','weapon-bank-kb','weapon-bank-cockpit'],
 async run(t){
  const w=t.w;await t.stage(flying({pilot:bigBank}));
  await expect(t,'weaponMounts().length===9','nine fitted hardpoints');await t.shot('weapon-bank-closed');
  await w.click({action:'weaponpanel'});await expect(t,'flight.weaponPanel','the weapon bank to open');await t.shot('weapon-bank-open');
  const list=await w.js('(()=>{const e=document.querySelector(".weapon-list"),r=e.getBoundingClientRect(),g=document.querySelector(".gear").getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,scrolls:e.scrollHeight>e.clientHeight+1,overflow:getComputedStyle(e).overflowY,gear:[g.top,g.bottom],inner:innerHeight}})()');
  if(!list.scrolls)t.note('The nine-row weapon list does not scroll (overflow-y '+list.overflow+'); the panel spans '+Math.round(list.gear[0])+'–'+Math.round(list.gear[1])+' px of '+list.inner);
  await w.tab.wheel(list.x,list.y,400);await w.frames(3);await t.shot('weapon-bank-scrolled');
  await w.click({action:'weapon:t4'});await expect(t,'p.weaponStandby?.t4===true','Turret 5 to go to standby');
  if(!await w.focus())t.note('Clicking a weapon row leaves no focused control (the panel is re-rendered)');
  await t.shot('weapon-bank-focused');
  await w.key('Digit1',{shift:true});await w.key('Digit'+(await w.js('ship().mounts')+2),{shift:true});await expect(t,'p.weaponStandby["0"]===true&&p.weaponStandby.t1===true','Shift+1 and the next turret number to toggle Gun 1 and Turret 2');await t.shot('weapon-bank-keys');
  await w.click({action:'weaponall:off'});await expect(t,'weaponMounts().every(m=>!weaponEnabled(m.key))','every hardpoint on standby');await t.shot('weapon-bank-standby');
  await w.click({action:'weaponall:on'});
  await w.js('document.activeElement?.blur?.();true');await w.key('Tab');await w.key('Tab');
  const focus=await w.focus();
  t.note(focus?'Tab in flight focused '+focus.label:'Tab cannot move focus into the weapon bank in flight: the game takes Tab for the afterburner and has no key that focuses the panel; rows are reached by mouse or toggled blind with 1–9 and Shift+1–9');
  await t.shot('weapon-bank-kb');
  await w.key('F5');await expect(t,'flight.view==="cockpit"','F5 to switch to the cockpit');await w.sleep(600);
  await w.click({action:'deckpage:weapons'});
  if(!await w.js('!!flight.weaponPanel'))await w.click({action:'weaponpanel'});
  await w.sleep(300);
  const deck=await w.js('(()=>{const e=document.querySelector(".weapon-list");if(!e)return null;const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()');
  if(deck){await w.tab.wheel(deck.x,deck.y,200);await w.frames(3)}
  await t.shot('weapon-bank-cockpit');
 }},
{name:'target',about:'Target readout, schematic, contacts list and target status',
 shots:['target-panel','target-schematic','target-status','target-status-plan','contacts','contacts-ships','contacts-kb','target-ship'],
 async run(t){
  const w=t.w;await t.stage(flying());await w.key('KeyT');await w.frames(4);await expect(t,'!!target()','T to select a contact');await t.shot('target-panel');
  await w.click({action:'hudschematic'});await expect(t,'flight.showSchematic','the schematic to open');await w.sleep(300);await t.shot('target-schematic');
  await w.click({actionPrefix:'status:'});await w.wait('page==="targetstatus"');await w.sleep(300);await t.shot('target-status');
  await w.click({action:'statusview:Plan'});await w.sleep(300);await t.shot('target-status-plan');
  await w.key('Escape');await w.wait('mode==="flight"',3000,'Escape from target status to flight');
  await w.key('KeyL');await w.wait('page==="contacts"');await t.shot('contacts');
  await w.click({action:'contactband:Ships'});await w.click({actionPrefix:'contact:',nth:1});await t.shot('contacts-ships');
  if(!await w.focus())await w.key('Tab');
  await w.arrowTo({actionPrefix:'contact:',nth:2});await w.key('Enter');await w.frames(2);await t.shot('contacts-kb');
  await w.click({actionPrefix:'lock:'});await w.wait('mode==="flight"');await w.sleep(400);await t.shot('target-ship');
 }},
{name:'console',about:'Flight console pages in the chase view',
 shots:['console-helm','console-combat','console-nav','console-ship','console-mounts','console-returns','console-target'],
 async run(t){
  const w=t.w;await t.stage(flying({pilot:bigBank}));
  await w.click({action:'console:Helm'});await t.shot('console-helm');
  for(const name of ['Combat','Nav','Ship','Mounts']){await w.click({action:'console:'+name});await expect(t,'flight.consolePage==='+q(name),'the '+name+' console page');await t.shot('console-'+name.toLowerCase())}
  await w.click({action:'console:Ship'});await w.click({action:'console:Returns'});await w.sleep(400);await t.shot('console-returns');
  await w.click({action:'console:Target',css:'.return-tools button'});await w.sleep(400);await t.shot('console-target');
 }},
{name:'pause',about:'Pause menu, options and the controls help (flight manual)',
 shots:['pause','pause-kb','options','options-changed','options-kb','manual','manual-bindings','manual-kb'],
 async run(t){
  const w=t.w;await t.stage(flying());await w.key('F1');await w.wait('page==="pause"',3000,'F1 to pause');await t.shot('pause');
  await w.key('Tab');await w.arrowTo({action:'options'});await t.shot('pause-kb');
  await w.key('Enter');await w.wait('page==="options"',3000,'Enter on Options');await t.shot('options');
  await w.click({action:'option:difficulty'});await expect(t,'prefs.difficulty==="Ace"','difficulty to change');await t.shot('options-changed');
  await w.click({action:'option:difficulty'});await w.click({action:'option:difficulty'});
  if(!await w.focus())await w.key('Tab');
  await keyOpen(t,{action:'option:invert'},'prefs.invert===true');
  if(!await w.focus())await w.key('Tab');
  await w.arrowTo({action:'option:invert'});await t.shot('options-kb');await w.key('Enter');await expect(t,'prefs.invert===false','invert pitch back off');
  await w.key('Escape');await w.wait('page==="pause"',3000,'Escape from options');
  await w.click({action:'manual'});await w.wait('page==="manual"');await t.shot('manual');
  await w.reach({css:'.manual h2',text:'Flight computer'});await t.shot('manual-bindings');
  await w.key('Tab');await w.arrowTo({action:'about'});await t.shot('manual-kb');
  await w.key('Escape');await w.key('Escape');await w.wait('mode==="flight"',3000,'Escape twice back to flight');
 }},
{name:'denied',about:'Faction services in flight: docking refused at a hostile base',
 shots:['dock-denied'],
 async run(t){
  const w=t.w;await t.stage({near:BASE,range:420,target:true,view:'chase'});
  await w.key('F3');
  try{await w.wait(toast('clearance denied'),9000,'the docking refusal')}catch(error){t.note('F3 at a hostile base did not show “clearance denied” within 9 s (toast: '+await w.js('document.querySelector("#toast").textContent')+')')}
  await t.shot('dock-denied');
 }},
{name:'gamepad',about:'Emulated standard gamepad: menus by d-pad, A and B; flight pages; the weapon bank',
 shots:['pad-home','pad-hub','pad-market','pad-market-bought','pad-pause','pad-options','pad-flight-contacts','pad-flight-map','pad-weapon-bank'],
 async run(t){
  const w=t.w;
  try{
   await w.js('p=null;stack.length=0;showHome();true');await w.padConnect();
   await expect(t,'document.querySelector("#inputstatus").textContent.includes("CONTROLLER")','the home screen to report a controller');
   await w.pad('down');await t.shot('pad-home');
   await t.stage(docked(HOME_PLANET,6500));await w.frames(3);
   await w.padTo({action:'dock:market',css:'.tabs button'});await t.shot('pad-hub');
   await w.pad('a');await w.wait('lastPortTab==="market"',3000,'A to open the market');await w.frames(3);
   const focus=await w.focus();if(!focus)t.note('Gamepad: no control is focused after opening the market with A');
   await t.shot('pad-market');
   await w.padTo({action:'transact'});await w.pad('a');await expect(t,'p.credits<6500','A on Buy to spend credits');await w.frames(3);await t.shot('pad-market-bought');
   await w.pad('b');await w.wait('lastPortTab==="concourse"',3000,'B back to the concourse');
   await w.pad('b');await w.wait('page==="pause"',3000,'B on the concourse to open the flight menu');await w.frames(3);await t.shot('pad-pause');
   await w.padTo({action:'options'});await w.pad('a');await w.wait('page==="options"');await w.frames(3);
   await w.padTo({action:'option:assist'});await w.pad('a');await expect(t,'prefs.assist===false','A to toggle aim assistance');await w.frames(3);await t.shot('pad-options');
   await w.pad('a');
   await t.stage(flying({pilot:bigBank}));await w.frames(3);
   await w.pad('right');await w.wait('page==="contacts"',3000,'d-pad right to open contacts');await w.frames(3);await t.shot('pad-flight-contacts');
   await w.pad('b');await w.wait('mode==="flight"',3000,'B back to flight');
   await w.pad('share');await w.wait('page==="map"',3000,'Share to open the chart');await w.frames(4);await t.shot('pad-flight-map');
   await w.pad('b');await w.wait('mode==="flight"');
   t.note('The game polls navigator.getGamepads ('+await w.js('__walk.padCalls')+' calls so far on this page); menus take d-pad or left stick, A (choose) and B or Options (back)');
   const opened=[];
   for(const name of ['a','b','x','y','r1','l3','up','down','left']){
    await w.js('flight.weaponPanel=false;p.weaponStandby={};true');
    await w.pad(name);
    const state=await w.js('({mode,panel:!!flight.weaponPanel,standby:Object.keys(p.weaponStandby||{}).length,focus:!!document.activeElement?.closest?.("#weaponbank")})');
    if(state.mode!=='flight'){await w.js('if(mode!=="flight"){stack.length=0;enterFlight(true,true)}true');await w.frames(2)}
    if(state.panel||state.standby||state.focus)opened.push(name);
   }
   for(const held of ['l1']){await w.pad('x',{with:held});if(await w.js('!!flight.weaponPanel'))opened.push(held+'+x')}
   t.note(opened.length?'Gamepad buttons that reached the weapon bank: '+opened.join(', '):'Gamepad: no button or L1 chord opens, focuses or toggles the weapon-bank panel in flight; individual hardpoints cannot be armed or put on standby from a controller');
   await w.js('if(mode!=="flight"){stack.length=0;enterFlight(true,true)}flight.throttle=0;flight.vel=[0,0,0];true');await w.frames(3);await t.shot('pad-weapon-bank');
  }finally{
   await w.js('if(typeof flight==="object"&&flight){flight.auto=null}__walk.padConnect(false);true').catch(()=>{});await w.frames(4).catch(()=>{});
   await w.js('padActive=false;prefs.assist=true;cfg();true').catch(()=>{});
  }
 }},
{name:'chart-mining',about:'Chart a mining run into the East Dallas debris and plot its approach',
 shots:['chart-mining','chart-mining-waypoint','chart-mining-arrival'],
 async run(t){
  const w=t.w;await t.stage(docked(HOME_PLANET));
  await tab(t,'bar');await w.click({action:'buychart:Texas'});
  await expect(t,"p.charted.Texas",'the purchased Texas survey');
  await w.js("arrive('Texas');true");await w.frames(3);
  await w.key('KeyM');await w.wait("page==='map'");await w.click({action:'navlevel:local'});
  await w.click({action:'navmining'});
  await expect(t,"chart.mining&&knownMiningFields().filter(f=>f.good==='Scrap Metal').length===6",'six active Texas scrap fields');
  await t.shot('chart-mining');await w.click({action:'waypointplace'});await w.frames(3);
  const at=await w.js(`(()=>{
   const r=document.querySelector('#chart').getBoundingClientRect(),f=chartMiningFields().find(f=>f.field.startsWith('East Dallas'));
   const scale=chartPixelsPerMetre(r.width,r.height);
   return [r.left+r.width/2+chart.offset[0]+f.pos[0]*scale,r.top+r.height/2+chart.offset[1]-f.pos[2]*scale];
  })()`);
  await w.tab.clickAt(...at);await w.frames(3);
  await expect(t,"getE(chart.selected)?.kind==='waypoint'&&insideMining(liveMining.find(f=>f.field.startsWith('East Dallas')),getE(chart.selected).pos)",'a waypoint inside East Dallas');
  await t.shot('chart-mining-waypoint');
  await w.click({actionPrefix:'localcourse:'});await w.wait("mode==='flight'&&!!flight.localCourse");
  await expect(t,"flight.localCourse.destination===chart.selected",'the course to the marked mining field');
  for(let batch=0;batch<48;batch++){
   const approaching=await w.js("(()=>{for(let i=0;i<250&&mode==='flight'&&flight.localCourse;i++)updateFlight(.04);return !!flight.localCourse&&mode==='flight'})()");
   if(!approaching)break;
  }
  await expect(t,"mode==='flight'&&!flight.localCourse&&insideMining(liveMining.find(f=>f.field.startsWith('East Dallas')),flight.pos)&&world.some(e=>e.texasDrifter&&!e.dead)",'arrival amongst the drifting East Dallas wreckage');
  await w.frames(4);await t.shot('chart-mining-arrival');
 }},
{name:'chart-patrol',about:'Discover one Texas patrol corridor in flight, reload, filter by reputation, then buy the complete survey',
 shots:['chart-patrol-segment','chart-patrol-survey'],
 async run(t){
  const w=t.w;await t.stage(flying());
  await w.js(`arrive('Texas');const line=activePatrolRoutes()[0].legs[0],axis=V.unit(V.sub(line[1],line[0])),side=[axis[2],0,-axis[0]];
   flight.pos=V.add(V.mix(...line,.2),V.mul(side,765));flight.yaw=Math.atan2(-side[0],-side[2]);flight.roll=flight.pitch=0;
   flight.speed=flight.throttle=0;flight.vel=[0,0,0];flight.mouseFlight=false;true`);
  await expect(t,"!knownPatrolSegments().length",'a blank sheet outside the surveyed corridor');
  await w.key('KeyW',{hold:700});await w.wait("knownPatrolSegments().length===1",8000,'throttle into a Guild corridor');
  await w.js("save();startPilot('free');true");
  await w.key('KeyM');await w.wait("page==='map'");await w.click({action:'navlevel:local'});await w.click({action:'navpatrol'});
  await expect(t,"document.querySelector('#chartAffiliationStatus').textContent==='1 neutral of 1 surveyed patrol segment'",'only the flown segment after reload');
  await t.shot('chart-patrol-segment');
  await w.js("p.rep['Bounty Hunters Guild']=-60;true");
  await keyOpen(t,{action:'navaffiliation:hostile'},"chart.affiliationBand==='hostile'");
  await expect(t,"document.querySelector('#chartAffiliationStatus').textContent.startsWith('1 hostile')",'the hostile threshold');
  await w.click({action:'navmining'});await expect(t,"chart.mining&&!chart.patrol",'switch back to the mining map');
  await t.stage(docked(HOME_PLANET));await tab(t,'bar');await w.click({action:'buychart:Texas'});
  await w.js("arrive('Texas');true");await w.key('KeyM');await w.wait("page==='map'");await w.click({action:'navlevel:local'});
  await w.click({action:'navpatrol'});await w.click({action:'navaffiliation:neutral'});
  await expect(t,"document.querySelector('#chartAffiliationStatus').textContent==='54 neutral of 54 surveyed patrol segments'",'the broker’s 54 physical corridors');
  await t.shot('chart-patrol-survey');
 }},
{name:'chart-political',about:'Discover the North Dallas population under engine power and inspect the paid Texas political survey',
 shots:['chart-political-field','chart-political-survey'],
 async run(t){
  const w=t.w;await t.stage(flying());await w.js(`arrive('Texas');const north=texasPoliticalZones.find(z=>z.key.includes('North_Dallas'));
   flight.pos=V.add(north.pos,[0,10020,0]);flight.vel=[0,0,0];flight.throttle=flight.speed=flight.roll=flight.pitch=0;
   p.rep['Liberty Rogues']=90;p.rep['Bounty Hunters Guild']=90;p.rep.Junkers=0;true`);
  await expect(t,"!knownPoliticalZones().some(z=>z.key.includes('North_Dallas'))",'the undiscovered volume above its upper limit');
  await w.key('KeyK',{hold:1400});await w.wait("knownPoliticalZones().some(z=>z.key.includes('North_Dallas'))",8000,'descent into the population');
  await w.js("save();startPilot('free');true");await w.key('KeyM');await w.wait("page==='map'");await w.click({action:'navlevel:local'});
  await w.click({action:'navpolitical'});await keyOpen(t,{action:'navaffiliation:friendly'},"chart.affiliationBand==='friendly'");
  await expect(t,"chart.political&&document.querySelector('#chartAffiliationStatus').textContent.startsWith('1 friendly')&&!knownPatrolSegments().length",'one friendly field and no visit to a patrol corridor');
  await t.shot('chart-political-field');await w.click({action:'navpatrol'});
  await expect(t,"chart.patrol&&!chart.political&&chart.affiliationBand==='friendly'",'retain affiliation when changing layers');
  await t.stage(docked(HOME_PLANET));await tab(t,'bar');await w.click({action:'buychart:Texas'});await w.js("arrive('Texas');true");
  await w.key('KeyM');await w.wait("page==='map'");await w.click({action:'navlevel:local'});await w.click({action:'navpolitical'});
  await w.click({action:'navaffiliation:neutral'});await expect(t,"knownPoliticalZones().length===23&&chart.political&&!chart.mining&&!chart.patrol",'the complete 23-area political survey');
  await t.shot('chart-political-survey');
 }},
{name:'texas-passage-tip',about:'Buy the Hudson hole fix from the Beaumont scout, reopen the pilot and fly the passage',
 shots:['texas-passage-offer','texas-passage-chart','texas-passage-crossing'],
 async run(t){
  const w=t.w;
  const berth={system:'Texas',port:'Beaumont Base',credits:2600},pilot={visited:['Texas'],charted:{},knownPassages:{}};
  await t.stage({...berth,pilot:{...pilot,rep:{Junkers:0,'Liberty Rogues':0}}});await tab(t,'bar');
  await expect(t,"!document.querySelector('[data-action^=buyfix]')",'no passage price quoted to a neutral pilot');
  await t.stage({...berth,pilot:{...pilot,rep:{Junkers:20,'Liberty Rogues':40}}});
  await tab(t,'bar');
  await expect(t,"!locationKnown(world.find(e=>e.kind==='hole'&&e.destination==='Hudson'))",'the unknown Hudson aperture');
  for(let i=0;i<4;i++)await w.click({action:'rumor'});
  const sale={action:'buyfix:li0404_rogues_002_m'};
  await w.arrowTo(sale);await w.frames(2);await t.shot('texas-passage-offer');await w.key('Enter');
  await expect(t,"p.credits===100&&!barCoordinateOffers().length&&!p.charted?.Texas",'a single 2,500-credit fix purchase');
  await w.click({action:'pause'});await w.click({action:'home'});await w.wait("mode==='home'");await w.click({action:'slot:free'});
  await w.wait("mode==='station'&&p.port==='Beaumont Base'");await w.click({action:'map'});await w.click({action:'navlevel:local'});
  const name=await w.js("world.find(e=>e.kind==='hole'&&e.destination==='Hudson').name");
  await chartNode(t,name);
  await expect(t,"getE(chart.selected)?.kind==='hole'&&getE(chart.selected)?.destination==='Hudson'&&!locationKnown(world.find(e=>e.kind==='hole'&&e.destination==='California'))",'only the purchased local aperture');
  await t.shot('texas-passage-chart');await w.click({actionPrefix:'chartgoto:'});
  await w.click({action:'launch'});await w.wait("mode==='flight'&&!flight.sequence",15000,'clear the port');
  await expect(t,"target()?.kind==='hole'&&target().destination==='Hudson'",'the purchased aperture selected after launch');
  await w.key('KeyM');await w.wait("page==='map'");await w.click({actionPrefix:'localcourse:'});
  await w.wait("mode==='flight'&&!!flight.localCourse",3500,'engage the hole’s selected best path');
  for(let batch=0;batch<105;batch++){
   const approach=await w.js("(()=>{for(let i=0;i<200&&mode==='flight'&&flight.localCourse;i++)updateFlight(.04);return mode==='flight'&&!!flight.localCourse})()");
   if(!approach)break;
  }
  await expect(t,"mode==='flight'&&target()?.kind==='hole'&&target().destination==='Hudson'&&dist(flight.pos,target().pos)<1000",'complete the approach to the hole');
  if(await w.js("flight.view==='cockpit'"))await w.key('F5');
  await w.frames(3);await t.shot('texas-passage-crossing');await w.key('F3');
  for(let batch=0;batch<10;batch++){
   if(await w.js("(()=>{for(let i=0;i<200&&mode==='flight'&&p.system==='Texas';i++)updateFlight(.04);return p.system==='Hudson'})()"))break;
  }
  await expect(t,"mode==='flight'&&p.system==='Hudson'&&p.visited.includes('Hudson')",'emerge in Hudson through the bought aperture');
 }},
{name:'texas-wreck-tip',about:'Follow purchased salvage coordinates from the battleship bar to the missing lane tender',
 shots:['texas-wreck-offer','texas-wreck-inspection'],
 async run(t){
  const w=t.w;
  await t.stage({system:'Texas',port:'Battleship Atchafalaya',credits:8000,pilot:{visited:['Texas'],bots:10,rep:{'Bounty Hunters Guild':60}}});
  await tab(t,'bar');const sale={action:'buyfix:li0403_bounty_001_m/wreck'};
  await w.arrowTo(sale);await t.shot('texas-wreck-offer');await w.key('Enter');
  await expect(t,"p.credits===0&&!p.charted?.Texas&&!Object.values(p.notebook).some(e=>e.name==='Switch Tender')",'a paid single wreck bearing before visual identification');
  await w.click({action:'pause'});await w.click({action:'home'});await w.wait("mode==='home'");await w.click({action:'slot:free'});
  await w.wait("mode==='station'");await w.click({action:'log'});await w.click({action:'notebook'});
  await expect(t,"!Object.values(p.notebook).some(e=>e.name==='Switch Tender')",'the notebook still awaits a firsthand sighting after reload');
  await w.key('Escape');await w.key('Escape');await w.wait("mode==='station'");
  await w.click({action:'map'});await w.click({action:'navlevel:local'});await chartNode(t,'Switch Tender');
  await w.click({actionPrefix:'chartgoto:'});await w.click({action:'launch'});await w.wait("mode==='flight'&&!flight.sequence",15000,'clear the battleship');
  await expect(t,"target()?.name==='Switch Tender'",'the purchased wreck as launch target');
  await w.key('KeyM');await w.wait("page==='map'");await w.click({actionPrefix:'localcourse:'});
  await w.wait("mode==='flight'&&!!flight.localCourse",3500,'engage the wreck approach');
  for(let batch=0;batch<150;batch++){
   const flightState=await w.js("(()=>{for(let i=0;i<200&&mode==='flight'&&flight.localCourse;i++)updateFlight(.04);return {underway:mode==='flight'&&!!flight.localCourse,needsRepair:p.hull<65&&p.bots>0}})()");
   if(!flightState.underway)break;
   if(flightState.needsRepair)await w.key('KeyG');
  }
  const arrival=await w.js("(()=>{const wreck=world.find(e=>e.name==='Switch Tender'&&e.kind==='wreck');return {range:Math.round(dist(flight.pos,wreck.pos)),underway:!!flight.localCourse,lock:target()?.name,seen:Object.values(p.notebook).some(e=>e.type==='wreck'&&e.name===wreck.name),hull:p.hull}})()");
  if(arrival.underway||arrival.hull<=0||arrival.range>=1000||arrival.lock!=='Switch Tender'||!arrival.seen)throw Error('Failed wreck approach '+JSON.stringify(arrival));
  t.note('Visually identified the tender at '+arrival.range+' m');
  await w.frames(3);await t.shot('texas-wreck-inspection');
 }},

{name:'texas-base-report',about:'Buy a remote shipyard report at the Houston commodity counter and read it from the chart',
 shots:['texas-trader-contact','texas-shipyard-report'],
 async run(t){
  const w=t.w,offer={action:'buybaseinfo:li0401_republican_001_m/Oder Shipyard'};
  await t.stage({system:'Texas',port:'Houston',credits:1600,pilot:{visited:['Texas'],rep:{'Republican Shipping':20}}});
  await tab(t,'bar');await expect(t,"!document.querySelector('[data-action*=li0401_republican_001_m]')",'the shipyard contact works at the commodity counter');
  await tab(t,'market');await w.arrowTo(offer);await t.shot('texas-trader-contact');await w.key('Enter');
  await expect(t,"p.credits===100&&!p.visited.includes('New Berlin')&&knownSystems().has('New Berlin')",'one purchased remote base');
  await w.click({action:'pause'});await w.click({action:'home'});await w.wait("mode==='home'");await w.click({action:'slot:free'});
  await w.wait("mode==='station'");await w.click({action:'map'});await w.click('#chartBases summary');
  const key=encodeURIComponent(JSON.stringify(['station',['New Berlin','Oder Shipyard']]));
  await w.click({action:'navbase:'+key});await w.wait("page==='notebook'");
  await expect(t,"p.notebook[notebookChoice]?.marketReport&&!p.notebook[notebookChoice]?.landed",'read the purchased shipyard report from the navigation directory');
  await w.click({css:'section[aria-label="Base market report"] summary',text:'Commodity exchange'});
  const prices=await w.js("(()=>{const table=document.querySelector('article.product section details[open] tbody');if(!table)return false;const system=systemByName('New Berlin'),stock=Regions.dealer(system,'Oder Shipyard').goods;return table.rows.length===stock.length&&stock.every((i,j)=>{const q=quoteAt(U.goods[i],system,'Oder Shipyard'),cells=table.rows[j].cells;return cells[1].textContent===num(q.buy)&&cells[2].textContent===num(q.sell)})})()");
  if(!prices)throw Error('The purchased commodity table differs from the destination counter');
  await t.shot('texas-shipyard-report');
 }},

{name:'mission-broadcast-pause',about:'Pause Ward’s departure flyby, resume the same shot, then return to the pilot’s view',
 shots:['mission-broadcast-controls'],
 async run(t){
  const w=t.w,touch=Math.min(w.width,w.height)<=600;
  await w.tab.send('Emulation.setTouchEmulationEnabled',{enabled:touch});
  const press=async selector=>{
   if(!touch)return w.click(selector);
   const at=await w.reach(selector),[x,y]=at.hit;
   await w.tab.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   await w.tab.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  try{
   await w.js(`p=newPilot('classic');Object.assign(p,{chapter:1,port:'Manhattan',ashbyClearance:true,
    mission:{source:'story',index:1,step:ClassicStory[1].steps.findIndex(s=>s.kind==='crossing'),system:homeSys,n:0,ashbyRevision:3}});
    spawnLocal();launch();finishApproach();flight.view=${q(w.canvas?'chase':'cockpit')};`);
   await w.wait("departureCameraActive()&&p.mission.outbound.age>.5&&ui.dataset.broadcast==='true'");
   await t.shot('mission-broadcast-controls');
   const pause='.flight-broadcast [data-action="pause"]';
   if(touch){
    await expect(t,"Array.from(document.querySelectorAll('.flight-broadcast button')).every(b=>b.offsetWidth>=44&&b.offsetHeight>=44)",'both broadcast controls to be at least 44 pixels on a touch screen');
    await press(pause);
   }else{
    await w.key('Tab');await w.key('Tab');
    await expect(t,"document.activeElement.matches('.flight-broadcast [data-action=pause]')",'Tab to reach the visible Pause control');
    await w.key('Space');
   }
   await w.wait("page==='pause'&&mode==='menu'");
   const shot="JSON.stringify([p.mission.outbound.age,flight.pos,flight.auto,flightCamera(0).eye])";
   const paused=await w.js(shot),age=await w.js('p.mission.outbound.age');
   await w.frames(8);
   if(await w.js(shot)!==paused)throw Error('The mission or its camera advanced while paused');
   await press('[data-action="back"].primary');
   await w.wait("mode==='flight'&&departureCameraActive()&&p.mission.outbound.age>"+age);
   await w.key('F1');await w.wait("page==='pause'&&mode==='menu'");await press('[data-action="back"].primary');
   await press('.flight-broadcast [data-action="resumeflightview"]');
   await w.wait("mode==='flight'&&!departureCameraActive()&&p.mission.outbound.manualCamera");
  }finally{await w.tab.send('Emulation.setTouchEmulationEnabled',{enabled:false})}
 }},

];
