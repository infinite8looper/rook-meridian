// Start from a sold.json on the public fare route. EARLIER=1 accepts a
// pre-notebook home.json from the same flight to verify older pilots.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {paperControl} from './kez-ticket.mjs';

export default async function sixthFare(play){
 const read=play.evaluate,press=paperControl(play);
 const save=async name=>{
  const pilot=await read("JSON.parse(localStorage.getItem(slotKey('classic')))");
  await writeFile(play.output+'/'+name+'.json',JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 };
 const inspect=async name=>{
  await play.waitFor("viewingReliefStub()&&!counter.view.turn");
  await play.wait(350);await play.shot(name);
  const rect=await read(`(()=>{
   const box=document.getElementById('modelbox').getBoundingClientRect();
   const v=counter.view.mesh.p,pts=[];
   for(let i=0;i<v.length;i+=3)pts.push(modelRenderer.project(v.slice(i,i+3)));
   const xs=pts.map(q=>q.x),ys=pts.map(q=>q.y);
   return [Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys),box.y,box.bottom,innerHeight];
  })()`);
  play.note(name+' '+JSON.stringify(rect));
  const [l,r,t,b,top,bottom,height]=rect;
  assert.ok(l>0&&r<1&&t>0&&b<1&&Math.max(r-l,b-t)>.55,'Paper clipped or too small');
  assert.ok(top>=0&&bottom<=height,'Notebook clipped the paper viewer');
  assert.ok(await read(`(()=>{
   const r=document.querySelector('[data-action="weigh:turn"]').getBoundingClientRect();
   return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight;
  })()`),'Turn control outside the viewport');
 };
 const fromBook=async()=>{
  await press('log');await press('notebook');await press('bookgroup:artifact');
  const i=await read("notebookRows.findIndex(([,e])=>e.id===reliefStubId)");
  assert.ok(i>=0);await press('bookentry:'+i);
 };
 await play.loadSave(process.env.AMBER_PILOT);
 const snapshot="[p.credits,p.weighHouse.disclosure,p.rellStatement,p.willardBookmark,p.eyelet]";
 const before=await read(snapshot);
 assert.ok(await read("atFareDesk()&&!p.weighHouse.ticket"));
 if(process.env.EARLIER)await fromBook();
 else{
  await press('dock:bar');await play.shot('cup');
  await press('weigh:stub');await play.shot('message');await save('claimed');
  await press('weigh:ticket');
 }
 await inspect('front');
 // A valid mesh can still show a black half if the imprint fills only
 // part of its atlas. Check the stock under all four corners of each side.
 assert.ok(await read(`(()=>{
  const c=Art.image(counter.view.mesh.surfaceAtlas),g=c.getContext('2d');
  return [.1,.9].every(x=>[.05,.45,.55,.95].every(y=>g.getImageData(x*c.width,y*c.height,1,1).data[3]===255));
 })()`));
 await press('weigh:turn');await play.waitFor("!!p.weighHouse.readStub");
 await inspect('pencil');await save('home');
 assert.equal(await read("document.querySelector('#fare-note').textContent"),await read('reliefStubNote()'));
 assert.ok(await read("reliefStubNote().includes(willowVoices.back[1])"));
 await press('weigh:turn');await play.waitFor("!counter.view.turn&&Math.cos(counter.heading)>.8");
 await play.loadSave(play.output+'/home.json');await fromBook();await inspect('resumed');
 assert.ok(await read("p.weighHouse.readStub&&Object.values(p.notebook).filter(e=>e.id===reliefStubId).length===1"));
 assert.deepEqual(await read(snapshot),before);
 play.assertNoErrors();
}
