// Launch from the Sable freight collar. Hold V to inspect the target,
// then use real touch input on the utility row above it.
import assert from 'node:assert/strict';

export default async function sableAft(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 await play.clickSelector('[data-action="launch"]');
 await play.waitFor("flight.sequence?.kind==='launch'",15000);
 await play.waitFor("mode==='flight'&&!flight.sequence",20000);
 for(const key of ['map','contacts','pause']){
  await play.keyDown('KeyV');
  await play.waitFor("ui.hasAttribute('data-aft')&&projectorSample?.aft");
  await play.wait(350);
  const row=await play.stage(()=>{
   const panel=ui.querySelector('.targetpanel').getBoundingClientRect();
   const buttons=[...ui.querySelectorAll('.hudtop .util button')].filter(b=>b.offsetWidth);
   const points=buttons.map(b=>{
    const {x,y,width,height,bottom}=b.getBoundingClientRect();
    const point=[x+width/2,y+height/2];
    return {key:b.dataset.action,point,clear:bottom<panel.top&&b.contains(document.elementFromPoint(...point))};
   });
   const covered=[...document.querySelectorAll('#toast.show,#ui>.comms:not(.hidden)')].some(el=>{
    const notice=el.getBoundingClientRect();
    return getComputedStyle(el).visibility==='visible'&&notice.right>panel.left&&
     notice.left<panel.right&&notice.bottom>panel.top&&notice.top<panel.bottom;
   });
   // On a tall phone the readouts sit below the lock, in landscape
   // they flank it. Test both axes, including after Backspace folds them.
   const space=Math.min(...['.tele','.gear'].map(selector=>{
    const r=ui.querySelector(selector).getBoundingClientRect();
    return Math.max(r.top-innerHeight/2,innerWidth/2-r.right,r.left-innerWidth/2);
   }));
   const strip=ui.querySelector('.maneuvers').getBoundingClientRect();
   const modes=strip.left>=0&&strip.right<=innerWidth;
   return {points,covered,space,modes,tag:projectorSample.glass.split(',').includes(String(focusId))};
  });
  play.note(JSON.stringify(row));
  if(key==='map')await play.shot('aft');
  if(key==='contacts')await play.shot('after-map');
  assert.ok(row.points.every(p=>p.clear)&&!row.covered&&row.tag);
  assert.ok(row.space>=50&&row.modes,'Readouts crowd the lock or the mode strip leaves the screen');
  await play.touch(...row.points.find(p=>p.key===key).point);
  await play.waitFor("mode==='menu'&&page==="+JSON.stringify(key),4000);
  await play.keyUp('KeyV');
  if(key==='pause')break;
  await play.tap('Backspace');
  await play.waitFor("mode==='flight'");
 }
 play.assertNoErrors();
}
