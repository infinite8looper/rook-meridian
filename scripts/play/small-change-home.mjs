// Start at Kade's table with the real account.json from willow-scales.
// No relocation. Carry a market lot back through the ordinary Sunward gate.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {paperControl} from './kez-ticket.mjs';

export default async function changeHome(play){
 const read=play.evaluate,press=paperControl(play);
 const {pilot}=JSON.parse(await readFile(process.env.AMBER_PILOT,'utf8'));
 const {sent,ticket,disclosure}=pilot.weighHouse,fare=sent==='fare';
 const back=!!(fare?pilot.weighHouse.collected:pilot.weighHouse.post);
 const system=back?'California':'New York',berth=back?'California Minor':'Manhattan';
 assert.ok(fare||ticket);
 const checkRecord=async()=>{
  const s=await read('p.weighHouse');
  assert.equal(s.sent,sent);assert.equal(s.ticket,ticket);assert.equal(s.disclosure,disclosure);
  assert.equal(!!s.collected,fare);assert.equal(!!s.post,!fare);
  assert.deepEqual(await read('p.rellStatement'),pilot.rellStatement);
 };
 const save=async name=>{
  await play.shot(name);
  const pilot=await read("JSON.parse(localStorage.getItem(slotKey('classic')))");
  await writeFile(play.output+'/'+name+'.json',JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
  return pilot;
 };
 const ready=()=>play.waitFor("mode==='flight'&&!transit&&!warp&&!flight.sequence",40000);
 const viaLog=async id=>{
  const before=await read('[objectiveId,flight.auto,routeEnd]');
  await press('console:Helm');await press('console:Ship');await press('flightcmd:log');
  const at=await read(`(()=>{
   const summary=document.querySelector('.night-lighter summary');
   if(!summary)return;
   summary.scrollIntoView({block:'center',behavior:'instant'});
   const b=summary.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2];
  })()`);
  assert.ok(at);
  if(process.env.TAP)await play.touch(...at);else await play.click(...at);
  await play.wait(300);
  await play.shot('address-'+id);await press('weigh:mail');
  assert.equal(await read('chartSelectedContact()?.id'),id);
  assert.deepEqual(await read('[objectiveId,flight.auto,routeEnd]'),before);
 };
 const fly=async (port,gate=false)=>{
  if(await read("mode==='station'"))await press('launch');
  await ready();
  const id=await read('laneRoutePort('+JSON.stringify(gate?'gate:'+system:berth)+')?.id');
  assert.ok(id);
  if(process.env.VIA_HELM){
   const before=await read('[objectiveId,flight.auto,routeEnd]');
   await press('console:Helm');await press('console:Nav');
   await play.shot(port+'-address');await press('weigh:helm-'+id);
   assert.equal(await read('chartSelectedContact()?.id'),id);
   assert.deepEqual(await read('[objectiveId,flight.auto,routeEnd]'),before);
  }else if(process.env.VIA_LOG)await viaLog(id);
  else{
   await play.tap('KeyM');
   await play.waitFor("page==='map'");
   if(!await read("chart.level==='local'"))await press('navlevel:local');
   const directory=async open=>{
    if(await read("document.querySelector('#chartDirectory').open")!==open){
     await play.clickSelector('#chartDirectory summary');await play.wait(250);
    }
   };
   await directory(true);await press('navcontact:'+id);await directory(false);
  }
  await play.shot(port+'-chart');
  await press('lanedock:'+id);
  for(let i=0;i<145;i++){
   await play.wait(1600);
   const row=await read(`[mode,p.system,p.port,flight.autoMode,!!flight.localCourse,!!transit,!!warp,!!flight.sequence,target()?.name,Math.round(flight.speed),getE(${id})?Math.round(dist(flight.pos,getE(${id}).pos)):null,p.hull]`);
   if(i%5===0)play.note(JSON.stringify(row));
   assert.notEqual(row[0],'dead');
   if(gate&&row[1]===system){await ready();await save(back?'copper-gate':'home-gate');return}
   if(!gate&&row[0]==='station'){assert.equal(row[2],berth);await save(port);return}
   if(row[0]==='flight'&&!row.slice(3,8).some(Boolean)&&i>2){
    await play.shot(port+'-lost');throw Error('Course lost '+row);
   }
  }
  throw Error('No arrival at '+port);
 };
 await play.loadSave(pilot);
 if(back){
  if(pilot.system==='New York')await fly('meridian',true);
  if(!await read('p.port'))await fly('copper');
  await press('dock:bar');await press('acceptstory');
  if(!await read("lastPortTab==='warning'"))await press('warning:open');
  await save('reoffer');
  assert.ok(await read("p.mission.canteenPhase==='reoffer'&&!p.willardBookmark"));
  await checkRecord();
  await press('warning:next');
  assert.equal(await read('p.mission.canteenPhase'),'offer');
  await press('warning:accept');await save('signed');
  assert.equal(await read('p.mission.canteenPhase'),'accepted');
  await checkRecord();
  play.assertNoErrors();return;
 }
 if(!pilot.willardBookmark){
  await press('dock:bar');await press('warning:open');
  for(let i=0;i<15&&!await read("document.querySelector('[data-action=\"warning:decline\"]')!==null");i++)await press('warning:next');
  await press('warning:decline');await press('warning:next');
  assert.ok(await read("!p.mission&&p.willardBookmark.phase==='reoffer'"));
  await save('held');
 }
 if(await read("p.port==='California Minor'&&!load()")){
  await press('dock:market');await press('stock:dealer');
  const goods=await read("dealerStock('goods').map(i=>[i,U.goods[i].name,counterQuote(U.goods[i]).buy])");play.note(JSON.stringify(goods));
  const first=goods.filter(([,name,cost])=>!name.includes('Artifact')&&cost>0).sort((a,b)=>a[2]-b[2])[0];
  const before=await read('p.credits');
  await press('pickware:'+first[0]);await press('transact');
  assert.equal(await read('p.credits'),before-first[2]);
  await play.loadSave(await save('market'));
 }
 if(await read("p.system==='California'"))await fly('sunward',true);
 if(!await read('p.port'))await fly('hearth');
 assert.equal(await read('p.weighHouse.ticket'),ticket);
 if(await read('load()>0')){
  await press('dock:market');await press('stock:hold');
  const i=await read('U.goods.findIndex(g=>p.cargo[g.name]>0)');
  await press('pickware:'+i);
  const next=await read('p.credits+counterQuote(U.goods['+i+']).sell');
  await press('transact');assert.equal(await read('p.credits'),next);
  await save('sold');
 }
 await press('dock:bar');await save('letter');
 await press(fare?'weigh:stub':'brass:post');await save('home');
 assert.equal(await read('p.willardBookmark.phase'),'reoffer');
 await checkRecord();
 play.assertNoErrors();
}
