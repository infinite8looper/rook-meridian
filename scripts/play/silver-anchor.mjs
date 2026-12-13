// Fly a paid round trip with a completed pilot. No scripted arrivals or clock changes.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';

export const name='silver-anchor';
export default async function silverAnchor(play){
 const {pilot,trip}=JSON.parse(await readFile(process.env.WATCH_PILOT,'utf8'));
 assert.ok(pilot.slot==='classic'&&pilot.chapter===13&&pilot.pardonGranted&&!pilot.mission);
 const ending=process.env.WATCH_END||'send';
 assert.ok(['post','send'].includes(ending));
 const returnVisit=['post','send'].includes(pilot.anchorBreakfast);
 const relief=process.env.WATCH_BELL;
 if(relief)assert.ok(returnVisit&&['guest','rook'].includes(relief));
 const read=play.evaluate, initial=(returnVisit&&pilot.port==='Manhattan'&&!pilot.anchorBell?null:trip)||{cash:pilot.credits,oxygen:pilot.cargo.Oxygen||0};
 const click=async action=>{
  const selector='[data-action="'+action+'"]';
  await play.waitFor('!!document.querySelector('+JSON.stringify(selector)+')',5000);
  await play.clickSelector(selector);await play.wait(450);
 };
 const checkpoint=async label=>{
  const file=await play.shot(label);
  const pilot=JSON.parse(await read("localStorage.getItem(slotKey('classic'))"));
  await writeFile(file.replace(/\.png$/,'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot,trip:initial}));
 };
 const ready=()=>play.waitFor("mode==='flight'&&!transit&&!warp&&!flight.sequence",40000);
 const go=async (name,gate=false,wreck=false)=>{
  await ready();
  const system=await read('p.system');
  const id=await read('world.find(e=>'+(gate?"e.kind==='gate'&&e.destination":"e.name")+'==='+JSON.stringify(name)+')?.id');
  assert.ok(id,'No contact for '+name);
  await play.tap('KeyM');await play.waitFor("page==='map'");
  await click('navlevel:local');
  const directory=async open=>{
   if(await read("document.querySelector('#chartDirectory').open")!==open){
    await play.clickSelector('#chartDirectory summary');await play.wait(300);
   }
  };
  await directory(true);await click('navcontact:'+id);await directory(false);
  const label=system+'-to-'+name;
  await play.shot(label+'-chart');
  await click((wreck?'localcourse:':'lanedock:')+id);
  await play.waitFor("mode==='flight'");
  for(let t=0;t<105;t++){
   const s=await read('[mode,p.system,p.port,Math.round(p.hull),flight.autoMode,target()?.name,target()?Math.round(dist(flight.pos,target().pos)):null]');
   if(!(t%2))play.note(JSON.stringify(s));
   if(gate&&s[1]!==system){assert.equal(s[1],name);await ready();await checkpoint(label+'-crossed');return}
   if(s[0]==='station'){assert.equal(s[2],name);await play.wait(1400);await checkpoint(label+'-berth');return}
   assert.ok(['flight','approach'].includes(s[0]),'Flight interrupted '+s);
   if(wreck&&s[5]===name&&s[6]<640)return;
   if(t===4)await play.shot(label+'-en-route');
   await play.wait(5000);
  }
  assert.fail('No arrival at '+name);
 };
 assert.equal(initial.oxygen,0,'Start with no oxygen aboard');
 await play.loadSave(pilot);
 if(!pilot.anchorBreakfast&&!initial.outbound)assert.ok(await read('holdSize()>load()'),'Leave room for the return shipment');
 const linen=await read("U.goods.findIndex(g=>g.name==='Luxury Consumer Goods')");
 const margin=()=>216*(initial.outbound||0);
 const home=async()=>{
  await play.tap('F1');await click('home');await click('campaigns');await click('slot:classic');
 };
 const continueAtBar=async()=>{
  await click('pause');await click('home');await click('campaigns');await click('slot:classic');
 };
 if(!pilot.anchorBreakfast||returnVisit&&!pilot.anchorBell){
  if(pilot.port==='Manhattan'){
   if(returnVisit||process.env.WATCH_SUPPLY==='1'){
    assert.ok(!pilot.cargo['Luxury Consumer Goods']&&!initial.outbound);
    await click('dock:market');await click('pickware:'+linen);await click('lot:max');
    await play.shot('hotel-order');
    assert.equal(await read("ui.innerText.includes('bathrobe')"),!returnVisit);
    await click('transact');
    initial.outbound=await read("p.cargo['Luxury Consumer Goods']");
    assert.ok(initial.outbound>0);
    assert.equal(await read('p.credits'),initial.cash-180*initial.outbound);
   }
   await click('launch');
  }
  if(pilot.system==='New York')await go('California',true);
  if(pilot.system!=='Cortez')await go('Cortez',true);
  if(!pilot.port||pilot.port==='Manhattan')await go('Curacao');
  await click('dock:market');
  if(initial.outbound&&await read("p.cargo['Luxury Consumer Goods']")){
   await click('stock:hold');await click('pickware:'+linen);await click('lot:max');await click('transact');
   assert.ok(await read("!p.cargo['Luxury Consumer Goods']"));
   if(!returnVisit)assert.ok(await read('p.anchorSupplied'));
   assert.equal(await read('p.credits'),initial.cash+margin());
   await play.shot('hotel-delivery');await click('stock:dealer');
  }
  if(returnVisit){
   const line=pilot.anchorBreakfast==='post'?'price of eggs':'charging stand';
   const visit=async()=>{
    await click('dock:bar');
    assert.ok(await read('ui.innerText.includes('+JSON.stringify(line)+')'));
    assert.equal(await read('p.anchorBreakfast'),pilot.anchorBreakfast);
    assert.equal(await read('p.credits'),initial.cash+margin());
   };
   await visit();await checkpoint('dima');
   await continueAtBar();await visit();await play.shot('one-more-place');
   if(!relief){play.assertNoErrors();return}
   await click('talkresident:paz');await play.shot('porter');
   let id='rook';
   if(relief==='guest'){
    await click('anchorbell:asked');
    id=await read("residentVisit().regulars.find(r=>quietCanTalk(residentRoom().byId.get(r.id)))?.id");
    assert.ok(id);
    await click('talkresident:'+id);await play.shot('volunteer');
   }
   await click('anchorbell:'+id);await checkpoint('bell');
   await continueAtBar();
   assert.equal(await read('p.anchorBell'),id);
   assert.ok(await read("ui.innerText.includes('taste like hot')"));
   await play.shot('bell-again');
   await click('residentleave');
  }
 }
 if(await read("p.port==='Curacao'&&(!p.anchorBreakfast||!!anchorRelief())")){
  if(!await read('p.cargo.Oxygen')){
   await click('dock:market');await click('pickware:2');await click('lot:max');await click('transact');
  }
  initial.units=await read('p.cargo.Oxygen');
  assert.ok(initial.units>initial.oxygen);
  assert.equal(await read('p.credits'),initial.cash+margin()-2*initial.units);
  await checkpoint('oxygen');
  if(!returnVisit){
   await click('dock:bar');await play.shot('night-clerk');await click('breakfast:fix');
   assert.equal(await read('p.anchorBreakfast'),'fix');
   assert.ok(await read("p.localDiscoveries[locationKey(breakfastWreck())].bearingOnly"),'Use a pilot who has yet to see the lighter');
   await checkpoint('bearing');
  }
 }
 if(returnVisit&&await read("p.port==='Curacao'"))await click('launch');
 if(await read("p.anchorBreakfast==='fix'")){
  if(await read("mode==='station'"))await click('launch');
  await go('Sinking Fund',false,true);
  const manifest=await read('p.cargo');
  await play.shot('reader');
  if(process.env.WATCH_TOUCH==='1')assert.ok(await read(`(()=>{
   const a=document.querySelector('.deck-notice'),b=document.querySelector('.console-sensor');
   return !!b&&(!a?.textContent||a.getBoundingClientRect().bottom<=b.getBoundingClientRect().top)
  })()`),'Notice covers the scan control');
  if(process.env.WATCH_TOUCH==='1'){
   const button='.console-sensor[data-action="sensorcmd:KeyO"]';
   await play.waitFor(`!!document.querySelector('${button}:enabled')`);
   await play.clickSelector(button);
  }else await play.tap('KeyO');
  await play.waitFor("p.anchorBreakfast==='slip'");
  await checkpoint('slip');
  await home();await ready();
  assert.equal(await read('p.anchorBreakfast'),'slip');
  assert.deepEqual(await read('p.cargo'),manifest);
  assert.ok(await read(`!p.localDiscoveries[locationKey(breakfastWreck())].bearingOnly&&
   !!p.notebook[JSON.stringify(['wreck',['Cortez','Sinking Fund']])]`));
  await play.shot('reloaded');
 }
 if(await read("p.anchorBreakfast==='slip'&&mode==='flight'")){
  await ready();
  await click('console:Helm');await click('console:Nav');await click('console:Cart');
  await play.shot('front');
  await click('breakfast:turn');await play.shot('reverse');
  assert.ok(await read('p.cartRead'));
  await click('console:close');
 }
 if(await read("p.system==='Cortez'"))await go('California',true);
 if(await read("p.system==='California'"))await go('New York',true);
 if(!await read('p.port'))await go('Manhattan');
 await click('dock:bar');await play.shot('ilan');await click('breakfast:'+(returnVisit?'roster':ending));
 if(returnVisit){
  assert.ok(await read("p.anchorTold&&ui.innerText.includes('Sundays')"));
  await play.shot('sundays');
 }
 await click('dock:market');await click('stock:hold');await click('pickware:2');await click('lot:max');await click('transact');
 await checkpoint('sold');
 assert.equal(await read('p.cargo.Oxygen||0'),initial.oxygen);
 assert.ok(await read('p.credits')>initial.cash);
 if(initial.units)assert.equal(await read('p.credits'),initial.cash+margin()+3*initial.units);
 await continueAtBar();
 assert.equal(await read('p.anchorBreakfast'),returnVisit?pilot.anchorBreakfast:ending);
 if(returnVisit)assert.ok(await read("p.anchorTold&&breakfastLog().includes('duty roster')"));
 await click('log');await click('notebook');await click('bookgroup:wreck');
 const entry=await read("notebookRows.findIndex(([,e])=>e.system==='Cortez'&&e.name==='Sinking Fund')");
 assert.ok(entry>=0);
 await click('bookentry:'+entry);
 assert.ok(await read("ui.innerText.includes(breakfastNote())"));
 await play.shot('notebook');
 if(play.width<=760){
  assert.ok(await read("document.querySelector('#modelbox').getBoundingClientRect().top<innerHeight/2"));
  await click('booklist');
  assert.ok(await read("document.activeElement.matches('.catalogItem.active')"));
  await play.shot('back-to-list');await click('bookentry:'+entry);
 }
 play.note('Trade gain '+(await read('p.credits')-initial.cash));
 play.assertNoErrors();
}
