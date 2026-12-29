// ROOK_REGISTER_FINISH=/path/to/checkpoints/last.json node scripts/play-driver.mjs \
//   --scenario scripts/play/register-home.mjs --max-seconds 900 --output /tmp/register-home
// Use a completed Register pilot who has not yet signed the receipt.
import assert from 'node:assert/strict';

export const name='register-home';
export default async function(play){
 const {evaluate,loadSave,clickSelector,waitFor,wait,tap,shot,note}=play;
 const click=key=>clickSelector('[data-action="'+key+'"]');
 const saved=()=>evaluate('JSON.parse(localStorage.getItem(slotKey("register")))');
 const atHome="mode==='station'&&valeRoundHome()";
 if(!process.env.ROOK_REGISTER_FINISH)throw Error('Set ROOK_REGISTER_FINISH to the completed pilot file');
 await loadSave(process.env.ROOK_REGISTER_FINISH);
 if(await evaluate(atHome)){
  note('Replaying the receipt from a completed crossing.');
  return signCopies(play,await saved());
 }
 assert.ok(await evaluate("valeRoundAvailable()&&p.port==='Juneau Shipyard'&&!valeRoundMemory()&&!p.mission"));
 await click('dock:dispatch');
 await waitFor("ui.innerText.includes('Twenty-eight claims reopened')&&p.prisonSurvey&&p.zone21Survey");
 await shot('hearing');
 await click('valeround:plot');
 await waitFor("p.valeCourse&&routeEnd==='New York'");
 await loadSave(await saved());
 assert.ok(await evaluate("routeEnd==='New York'&&p.launchTarget===routeTarget().name"));
 await click('launch');
 await waitFor("mode==='flight'&&!flight.sequence",65000);
 let leg='',next=0,report=0;
 while(!await evaluate(atHome)){
  const state=await evaluate(`({mode,system:p.system,port:p.port,
   wait:!!(flight?.sequence||transit||warp||flight?.dockingWait),
   auto:flight?.auto,focus:target()?.name,course:routeTarget()?.name,health:p.hull})`);
  if(state.mode==='dead'||state.port)throw Error('Interrupted crossing '+JSON.stringify(state));
  if(!state.wait&&state.mode==='flight'){
   if(Date.now()>report){note(JSON.stringify(state));report=Date.now()+30000}
   if(state.system!==leg){
    leg=state.system;
    await shot('return-'+leg);
    if(leg==='New York')assert.equal(state.focus,'Manhattan');
   }
   if(state.auto==null&&Date.now()>next){
    assert.equal(state.focus,state.system==='New York'?'Manhattan':state.course);
    await tap('F3');next=Date.now()+3000;
   }
  }
  await wait(500);
 }
 await wait(500);
 await signCopies(play,await saved());
}
async function signCopies(play,arrival){
 const {evaluate,loadSave,clickSelector,waitFor,shot}=play;
 const click=key=>clickSelector('[data-action="'+key+'"]');
 const ready=()=>waitFor("ui.querySelector('.vale-table img')?.naturalWidth>0");
 assert.ok(await evaluate('valeRoundAvailable()&&!valeRoundMemory()&&!p.mission'));
 for(const choice of ['give','keep']){
  await loadSave(arrival);
  await click('dock:bar');
  await waitFor("ui.innerText.includes('SECOND SHIFT')");
  await ready();
  await shot('unsigned-'+choice);
  await click('valeround:'+choice);
  await waitFor("p.valeRound==='"+choice+"'");
  await loadSave(await evaluate('JSON.parse(localStorage.getItem(slotKey("register")))'));
  await click('dock:bar');
  await ready();
  assert.ok(await evaluate("p.valeRound==='"+choice+"'&&ui.innerText.includes(valeRoundMemory())&&!ui.querySelector('[data-action^=\"valeround:\"]')"));
  await shot('signed-'+choice);
 }
 play.assertNoErrors();
}
