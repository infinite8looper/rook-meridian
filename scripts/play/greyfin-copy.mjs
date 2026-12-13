// Use letter-open.json from --greyfin-letter, before sending the family reply.
import assert from 'node:assert/strict';

export default async function greyfinCopy(play){
 const read=play.evaluate,answer=process.env.GREYFIN_REPLY||'clock';
 assert.ok(['cap','clock'].includes(answer));
 await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await read("atGreyfinDesk()&&p.greyfinPost==='open'"));
 await play.wait(450);
 await play.shot('letter');
 await play.clickSelector('[data-action="greyfinPost:'+answer+'"]');
 await play.waitFor("!!document.querySelector('.hearth-letter.carbon')");
 await play.wait(450);
 assert.ok(await read(`p.greyfinPost==='${answer}'&&document.querySelector('.hearth-letter.carbon').textContent.includes(greyfinMemory())`));
 await play.shot('copy');
 await play.clickSelector('[data-action="greyfinCopy"]');
 await play.waitFor("page==='log'&&document.querySelector('#greyfin-letter')?.open");
 await play.wait(450);
 assert.ok(await read(`(()=>{
  const letter=document.getElementById('greyfin-letter'),rect=letter.getBoundingClientRect();
  return rect.top>=0&&rect.top<innerHeight&&letter.textContent.includes(greyfinMemory());
 })()`));
 await play.shot('log');
 await play.tap('Escape');
 await play.waitFor("mode==='station'");
 assert.ok(await read("!atGreyfinDesk()&&p.log.filter(line=>line.includes('page for Strider')).length===1"));
}
