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
   const toast=document.querySelector('#toast'),notice=toast.getBoundingClientRect();
   const covered=toast.classList.contains('show')&&getComputedStyle(toast).visibility==='visible'&&
    notice.right>panel.left&&notice.bottom>panel.top&&notice.top<panel.bottom;
   const space=ui.querySelector('.tele').getBoundingClientRect().top-innerHeight/2;
   return {points,covered,space,tag:projectorSample.glass.split(',').includes(String(focusId))};
  });
  play.note(JSON.stringify(row));
  if(key==='map')await play.shot('aft');
  assert.ok(row.points.every(p=>p.clear)&&!row.covered&&row.tag);
  if(play.height>=844)assert.ok(row.space>=50,'Readouts crowd the lower bracket');
  await play.touch(...row.points.find(p=>p.key===key).point);
  await play.waitFor("mode==='menu'&&page==="+JSON.stringify(key),4000);
  await play.keyUp('KeyV');
  if(key==='pause')break;
  await play.tap('Backspace');
  await play.waitFor("mode==='flight'");
 }
 play.assertNoErrors();
}
