// AMBER_PILOT is a folio-sound.json checkpoint from the Chapter 12 bench.
import assert from 'node:assert/strict';

export default async function folioSound(play){
 const read=play.evaluate,click=name=>play.clickSelector('[data-action="lair:'+name+'"]');
 await play.loadSave(process.env.AMBER_PILOT);
 if(await read("lastPortTab!=='lair'"))await play.clickSelector('[data-action="dock:lair"]');
 await play.waitFor("lastPortTab==='lair'&&lairLine('lab')==='sound'");
 await play.wait(850);await play.shot('reader');
 // Measure the halo beside each mark, clear of the bright dots on the arcs.
 const lit=(x,y)=>`(()=>{
  const c=document.querySelector('.folio-light');
  if(!c)return false;
  const s=Math.max(c.width/800,c.height/450);
  const data=c.getContext('2d').getImageData(c.width/2+(${x}-400)*s,c.height/2+(${y}-225)*s,1,1).data;
  return data[3]>85;
 })()`;
 const first=lit(344,234),second=lit(469,199),cell=lit(401,309);
 await click('sound');
 for(const [check,label] of [[first,'first'],[second,'second'],[cell,'answer']]){
  await play.waitFor(check,1800);
  await play.shot(label);
 }
 await play.wait(1920);
 assert.equal(await read(cell),false);
 await click('listen');await play.waitFor(first,1500);
 assert.equal(await read("lairLine('lab')"),'lit');
 await click('next');await play.waitFor("lairLine('lab')==='net'");
}
