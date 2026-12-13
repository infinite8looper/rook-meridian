// Use an ice-light checkpoint with a damaged projector. No camera or state staging.
import assert from 'node:assert/strict';
export default async function lanternLamp(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 const query='[data-action="sensorcmd:BracketRight"]';
 await play.waitFor("!!document.querySelector('"+query+"')",4500);
 await play.wait(250);
 const controls=await read(`Array.from(document.querySelectorAll('${query}')).map(b=>{
  const box=b.getBoundingClientRect(),x=box.left+box.width/2,y=box.top+box.height/2;
  const panel=b.closest('.deck-scroll');
  return {x,y,width:box.width,height:box.height,hit:!b.disabled&&b.contains(document.elementFromPoint(x,y)),
   scroll:panel&&[panel.clientHeight,panel.scrollHeight,panel.scrollTop],backup:!!document.querySelector('.bearing-repeater')};
 })`);
 play.note(JSON.stringify(controls));
 await play.shot('signal');
 const tap=controls.find(b=>b.hit);
 assert.ok(tap,'no reachable lamp control with the backup bearing visible');
 if(tap.scroll)assert.equal(tap.scroll[0],tap.scroll[1],'lamp status or range below the glass');
 assert.ok(tap.backup||await read('innerHeight>innerWidth&&!!document.querySelector(".console-bearing")'));
 if(process.env.LAMP_TOUCH)await play.touch(tap.x,tap.y);else await play.click(tap.x,tap.y);
 await play.waitFor('p.lanternAcknowledged>0',2000);
 await play.wait(850);await play.shot('answered');
 assert.ok(await read("p.mission.outlaw.ice.replyAt!=null&&p.lanternAcknowledged===6-(p.lanternMissing?.length||0)"));
 play.assertNoErrors();
}
