// Use the same earned Founders clearance for every lighting comparison.
// No camera overrides. The race clock runs from the real acknowledgement.
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {writeFlightReview} from './flight-review.mjs';
export default async function review(play){
 const frames=[];
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("p.system==='Dublin' && !!wagerState() && !!renderer.cam");
 const capture=async label=>{
  const state=await play.evaluate('({phase:wagerState().phase,view:flight.view,gl:!!renderer.gl,axis:renderer.cam.basis[2],eye:renderer.cam.eye})');
  play.note(label+' '+JSON.stringify(state));
  frames.push({file:await play.shot(label),label,note:[state.phase,state.gl?'WebGL':'Canvas'].join(' · ')});
  return state;
 };
 if(await play.evaluate("wagerState().phase==='clearance'")){
  await play.waitFor("page==='wagerStart'");
  await play.wait(1500);
  await capture('grid');
  await play.clickSelector('[data-action="wager:start"]');
 }
 await play.waitFor("mode==='flight' && wagerState().phase==='lap'");
 await play.wait(1150);
 assert.equal((await capture('lap')).phase,'lap');
 writeFlightReview(path.dirname(frames[0].file),frames,'Greenwater • Founders’ course',{
  label:'grid',title:'The starting signal',reference:fileURLToPath(new URL('../../assets/art/hovis.webp',import.meta.url))
 });
}
