// Use a pilot that has seen both support stations during the sounding run.
import assert from 'node:assert/strict';
import {paperControl} from './kez-ticket.mjs';

export default async function inspectYard(play){
 const press=paperControl(play),read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 await press('log');await press('notebook');await press('bookgroup:installation');
 if(await read('counter.spin'))await press('orbit:spin');
 for(const [part,label] of [['Prison pressure works','works'],['Prison laboratory','lab'],['Prison yard cradle','beam']]){
  const i=await read('notebookRows.findIndex(([,e])=>e.veilPart==='+JSON.stringify(part)+')');
  assert.ok(i>=0,part);
  play.note(part+' at bookentry:'+i);
  await press('bookentry:'+i);
  if(label==='works')for(let j=0;j<4;j++)await press('orbit:in');
  await play.wait(340);
  await play.shot(label);
  play.note(JSON.stringify(await read('(()=>{const m=counter.view.mesh;return [counter.heading,counter.tilt,counter.zoom,m.p.length/9,contactTree(m).radius]})()')));
  await press('orbit:right');await press('orbit:right');await play.shot(label+'-turn');
  if(label==='lab'){
   const [x,y]=await read('(()=>{const b=document.querySelector("#modelbox").getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()');
   for(const [angle,tilt,name] of [[Math.PI,0,'far'],[0,0,'near'],[2.19,.22,'']]){
    const [az,el]=await read('[counter.heading,counter.tilt]');
    await play.drag(x,y,x+(angle-az)/.011,y+(tilt-el)/.009);
    await play.wait(300);
    if(name)await play.shot('hatch-'+name);
   }
  }
 }
 play.assertNoErrors();
}
