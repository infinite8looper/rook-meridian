/* Follow the first assignment at Hearth with real clicks. The story cuts to
   the handover by itself, so its close-up must keep the caption and the
   button that moves the conversation on.
     node scripts/play-driver.mjs --scenario scripts/play/hearth-next-step.mjs --output <dir> [--width 667 --height 375] */
import assert from 'node:assert/strict';
export const name='hearth-next-step';
const seen=selector=>`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e?.offsetParent)return '';
 const r=e.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1?e.textContent.trim():''})()`;

export default async function hearthNextStep(play){
 await play.stage(()=>{p=newPilot('classic');spawnLocal();beginHearthRecruitment();hearthAction('skip');hearthAction('lonner');stationPage('outfit')});
 const next='[data-action="hearth:next"]',caption='.hearth-dialogue>p';
 for(let line=await play.evaluate('hearthMeetings.outfit.length');line;line--)await play.clickSelector(next);
 await play.wait(1500);
 assert.equal(await play.evaluate('p.recruitment.bayView'),'pair');
 await play.shot('handover');
 assert.equal(await play.evaluate(seen(next)),'Ask to see the assignment');
 assert.equal(await play.evaluate(seen(caption)),await play.evaluate('hearthConcerns[p.hearthConcern].returnLine'));
 for(const view of ['airframe','gun','tag']){
  await play.clickSelector(`[data-action="hearth:view-${view}"]`);
  assert.equal(await play.evaluate(seen(next)),'Ask to see the assignment',view);
 }
 await play.shot('key');
 await play.clickSelector(next);
 assert.equal(await play.evaluate(seen('[data-action="hearth:accept"]')),'Accept the convoy assignment');
 await play.clickSelector('[data-action="hearth:accept"]');
 await play.waitFor("!!p.mission&&p.mission.index===0",20000);
}
