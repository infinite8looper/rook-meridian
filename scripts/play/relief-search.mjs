// Set AMBER_PILOT to an earned pilot with crew mail at this port, or an
// intermediate checkpoint. This exercises the real nav console and tractor.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {paperControl} from './kez-ticket.mjs';

export default async function reliefSearch(play){
 const read=play.evaluate,press=paperControl(play);
 await play.loadSave(process.env.AMBER_PILOT);
 const snapshot=async label=>{
  const frame=await play.shot(label);
  const pilot=await read('JSON.parse(localStorage.getItem(slotKey(p.slot)))');
  await writeFile(frame.replace(/\.png$/,'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 };
 const control=async action=>{
  const sel='[data-action="'+action+'"]';
  await play.waitFor('!!document.querySelector('+JSON.stringify(sel)+')?.offsetWidth',5000);
  await play.clickSelector(sel);await play.wait(350);
 };
 const desk=async()=>{
  if(await read("lastPortTab!=='bar'"))await press('dock:bar');
  await read("document.querySelector('.search-desk').scrollIntoView({block:'center',behavior:'instant'});true");
  await play.wait(450);
 };
 if(!await read('!!p.reliefSearch')){
  await desk();await snapshot('offer');await press('reliefsearch:take');await snapshot('accepted');
 }
 const prior=await read('[p.reliefSearch,p.contracts,p.credits]');
 assert.ok(prior[0],"No active search");
 const recorded=await read('(()=>{const s=p.reliefSearch;return reliefReceipts()[s.letter].fixes?.[s.number]||null})()');
 if(recorded){
  const gap=Math.hypot(...recorded.map((v,i)=>v-prior[0].origin[i]));
  play.note(prior[0].name+' · first bearing '+gap.toFixed(1)+' m from recorded loss');
 }
 // Some sites must move away from solid terrain. Only require an exact
 // recorder match when replaying a known unobstructed pilot.
 if(process.env.EXACT_SEARCH_FIX==='1')assert.deepEqual(prior[0].origin,recorded);
 if(process.env.TRACE_SEARCH_LEGS==='1')await read(`(()=>{
  // Observe the actual turns and braking, independent of the planner's
  // straight segments. Include rocks streamed in after departure.
  const hull=pilotModelRadius(),legs=window.searchLegTrace={};
  function trace(){
   const phase=p.reliefSearch?.phase;
   if(!phase||phase==='home')return;
   if(mode==='flight'&&!flight.sequence&&!warp&&!transit&&(phase==='cross'||phase==='pod')){
    const leg=legs[phase]??={frames:0,gap:Infinity};
    leg.frames++;
    for(const e of world){
     if(e.dead||!['station','planet','rock'].includes(e.kind))continue;
     const gap=dist(flight.pos,e.pos)-e.r-hull;
     if(gap<leg.gap)Object.assign(leg,{gap,closest:e.spireStone||e.name});
    }
   }
   requestAnimationFrame(trace);
  }
  trace();return true;
 })()`);
 if(await read("mode==='station'&&p.reliefSearch.phase!=='home'"))await press('launch');
 for(const phase of ['origin','cross','pod','home']){
  if(!await read("p.reliefSearch.phase==='"+phase+"'&&mode!=='station'"))continue;
  await play.waitFor("mode==='flight'&&!transit&&!warp&&!flight.sequence",60000);
  await control('console:Helm');await control('console:Nav');
  await play.shot(phase+'-nav');await control('reliefsearch:plot');
  if(phase!=='home')assert.ok(await read(`(()=>{
   const e=target(),s=p.reliefSearch;
   return s.phase==='pod'&&e?.reliefFix==='capsule'&&inTractorRange(e)||
    e?.reliefFix===s.phase&&dist(e.pos,s[s.phase])<.01;
  })()`),'Nav must select the recorded search marker or its nearby capsule');
  for(let n=0;n<180;n++){
   const state=await read("[mode,p.reliefSearch.phase,flight.autoMode,target()?.name,Math.round(dist(flight.pos,target()?.pos||flight.pos)),Math.round(V.len(flight.vel)),p.reliefSearch.listen,world.some(e=>e.reliefFix==='capsule'&&!e.dead&&inTractorRange(e))]");
   if(n%5===0)play.note(JSON.stringify(state));
   if(state[1]!==phase||state[0]==='station')break;
   if(n===3)await play.shot(phase+'-flying');
   if(phase==='pod'&&state[7]){
    await play.shot('contact');await play.tap('KeyB');await play.wait(850);await play.shot('beam');
   }
   await play.wait(1450);
  }
  assert.ok(await read(phase==='home'?"mode==='station'&&searchAtHome(p.reliefSearch)":"p.reliefSearch.phase!=='"+phase+"'"),phase);
  await snapshot(phase+'-done');
 }
 if(process.env.TRACE_SEARCH_LEGS==='1'){
  const legs=await read('window.searchLegTrace');
  play.note('Search legs · hull clearance in metres '+JSON.stringify(legs));
  for(const phase of ['cross','pod'])assert.ok(legs[phase]?.frames>1&&legs[phase].gap>0,phase+' clearance');
 }
 await desk();await play.shot('handover');await press('reliefsearch:handover');
 assert.deepEqual(await read('[!!p.reliefSearch,p.contracts,p.credits]'),[false,prior[1],prior[2]]);
 const note=await read('reliefReceipts()['+prior[0].letter+']');
 assert.ok(prior[0].number?note.returned.includes(prior[0].number):note.drill);
 await snapshot('filed');play.assertNoErrors();
}
