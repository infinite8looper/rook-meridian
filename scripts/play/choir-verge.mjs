// Stage a single Free Flight checkpoint at the inbound Hollow Dusk passage
// with a known onward bearing. All flight from Continue uses the live controls.
import {game} from './seed-chapter.mjs';
import assert from 'node:assert/strict';
export const name='choir-verge';
export default async function choirVerge(play){
 const {run}=game();
 const pilot=JSON.parse(run(`arrive('Sigma-19');
  finishPortalTransit({e:laneRoutePort('hole:Omicron Beta'),axis:[1,0,0]});
  rememberLocation(laneRoutePort('hole:Omicron Minor'),'Surveyed');save();
  localStorage.getItem(slotKey('free'))`));
 const read=play.evaluate;
 const click=async action=>{await play.clickSelector('[data-action="'+action+'"]');await play.wait(410)};
 await play.loadSave(pilot);
 const route=async (key,tag)=>{
  const id=await read('laneRoutePort('+JSON.stringify(key)+').id');
  await play.tap('KeyM');await play.waitFor("page==='map'");await click('navlevel:local');
  const open="document.querySelector('#chartDirectory').open";
  if(!await read(open)){await play.clickSelector('#chartDirectory summary');await play.wait(300)}
  await click('navcontact:'+id);
  if(await read(open)){await play.clickSelector('#chartDirectory summary');await play.wait(300)}
  await play.shot(tag+'-chart');
  await click('lanedock:'+id);
  await play.waitFor("mode==='flight'&&flight.autoMode==='dock'");
 };
 const check=async (done)=>{
  for(let n=0;n<90;n++){
   if(await read(done))return;
   const status=await read('[mode,p.system,p.hull,flight.autoMode,target()?.name,target()&&Math.round(dist(flight.pos,target().pos))]');
   if(!(n%3))play.note(JSON.stringify(status));
   assert.ok(['flight','approach'].includes(status[0])&&status[2]>0);
   await play.wait(4000);
  }
  assert.fail('Did not reach '+done);
 };
 await route('hole:Omicron Minor','dusk');
 await check("p.system==='Omicron Minor'&&!transit&&!warp&&mode==='flight'");
 await play.shot('arrival');
 const geometry=await read(`[chartedJuniper(),laneRoutePort('Toledo').r,!!laneRoutePort('Toledo').landingRing,
  hazardZones.includes(juniperBank),!!laneRoutePort(ferryName),!!p.mission]`);
 assert.deepEqual(geometry,[1,2000,true,true,false,false]);
 await route('Toledo','juniper');
 await play.wait(8200);
 await play.tap('F1');await click('home');await click('slot:free');
 await play.waitFor("mode==='flight'");
 await play.shot('continued');
 assert.ok(await read("flight.autoMode==='dock'&&getE(flight.auto)===laneRoutePort('Toledo')"));
 await check("mode==='station'");
 assert.equal(await read('p.port'),'Toledo');
 await play.wait(1000);await play.shot('juniper');play.assertNoErrors();
}
