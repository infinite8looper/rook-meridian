// Start at the Wick Sound comparison with Kez's half-ticket, or at
// Bellwether's request for evidence. Use the actual clock and local save.
import assert from 'node:assert/strict';
export default async function review(play){
 const read=play.evaluate;
 const press=paperControl(play);
 await play.loadSave(process.env.AMBER_PILOT);
 function fitted(){
  return read(`(()=>{
   const v=counter.view.mesh.p;
   let x0=1,x1=0,y0=1,y1=0;
   for(let i=0;i<v.length;i+=3){
    const {x,y}=modelRenderer.project(v.slice(i,i+3));
    x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
   }
   return x0>0&&y0>0&&x1<1&&y1<1&&Math.max(x1-x0,y1-y0)>.55;
  })()`);
 }
 if(process.env.BOOK){
  await press('log');await press('notebook');await press('bookgroup:artifact');
  const i=await read("notebookRows.findIndex(([,e])=>e.id==='kez-ticket')");
  assert.ok(i>=0);await press('bookentry:'+i);
  await play.waitFor("counter.view?.key==='kez-ticket'");
  await play.wait(350);assert.ok(await fitted());await play.shot('book');
  await press('ticket:turn');await play.waitFor('!counter.view.turn&&p.havenStone.readStamp');
  assert.ok(await fitted());await play.shot('stamp');
  assert.match(await read("document.querySelector('#ticket-note').textContent"),/31 April/);
  play.assertNoErrors();return;
 }
 const mine=await read("lastPortTab==='bell'");
 const position=await read("[p.mission.step,p.mission.quillLine,p.mission.bellLine]");
 await play.shot('before');
 await press('ticket:open');
 await play.waitFor("counter.view?.key==='kez-ticket'&&p.mission.ticketSide==='front'");
 await play.wait(350);await play.shot('front');assert.ok(await fitted());
 await press('ticket:turn');
 await play.waitFor("!counter.view.turn&&p.havenStone.readStamp&&Math.cos(counter.heading)<-.95",3000);
 await play.shot('back');assert.ok(await fitted());
 const saved=await read("JSON.parse(localStorage.getItem(slotKey(p.slot)))");
 assert.equal(saved.mission.ticketSide,'back');
 assert.ok(saved.havenStone.readStamp);
 await play.loadSave(saved);
 await play.waitFor("counter.view?.key==='kez-ticket'&&Math.cos(counter.heading)<-.95");
 await play.shot('restored');
 assert.match(await read("document.querySelector('#ticket-note').textContent"),/31 April/);
 await press('ticket:turn');await play.waitFor('!counter.view.turn&&Math.cos(counter.heading)>.95');
 await press('ticket:close');
 assert.deepEqual(await read("[p.mission.step,p.mission.quillLine,p.mission.bellLine]"),position);
 assert.ok(await read("!p.mission.ticketSide&&Object.values(p.notebook).filter(e=>e.id==='kez-ticket').length===1"));
 if(mine){
  await press('bell:receipt');
  assert.equal(await read("p.quillProof"),'receipt');
  assert.ok(await read("counter.view?.key==='kez-ticket'&&Math.cos(counter.heading)<-.95&&!counter.spin"));
 }else{
  assert.ok(await read("p.mission.wickVisit.compare&&counter.view.key.includes('kez-stone')"));
  await press('expedition:window');
  assert.ok(await read("!p.mission.wickVisit.compare&&p.mission.quillLine===5"));
 }
 await play.shot('after');play.assertNoErrors();
}

export function paperControl(play){
 const read=play.evaluate;
 return async function press(action,scope=''){
  const css=(scope?scope+' ':'')+'[data-action="'+action+'"]';
  const el='document.querySelector('+JSON.stringify(css)+')';
  await play.waitFor('!!'+el+'?.offsetWidth',4000);
  await read(el+'.scrollIntoView({block:"nearest",behavior:"instant"});true');
  await play.wait(110);
  const [x,y,hit]=await read(`(()=>{const b=${el},r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
   return [x,y,b.contains(document.elementFromPoint(x,y))]})()`);
  assert.ok(hit,'Obstructed '+action+' '+[x,y]);
  if(process.env.TAP)await play.touch(x,y);else await play.click(x,y);
  await play.wait(210);
 }
}
