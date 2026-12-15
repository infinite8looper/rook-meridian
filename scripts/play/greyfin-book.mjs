// Start with the signed letter at Hearth. FLY_MAIL=1 takes the full route.
// Otherwise stage just the two landings for faster notebook input checks.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {paperControl} from './kez-ticket.mjs';

export default async function proof(play){
 const read=play.evaluate,press=paperControl(play),answer=process.env.OPEN_WITH||'home';
 const checkSpread=async side=>{
  if(!process.env.ROOK_PHONE)return;
  const row=await read(`(()=>{
   const shown=b=>{
    const r=b.getBoundingClientRect(),x=r.left+r.width/2;
    return [r.top+4,r.bottom-4].every(y=>b.contains(document.elementFromPoint(x,y)));
   };
   const model=counter.view.el,letter=ui.querySelector('#flyleaf .hearth-letter');
   const keys=[...ui.querySelectorAll('#flyleaf .actions button')];
   return {model:shown(model),page:ui.querySelector('.vlabel').textContent,
    sheet:shown(letter||ui.querySelector('#flyleaf-note')),keys:keys.map(shown)};
  })()`);
  assert.ok(row.model&&row.sheet&&row.page.includes(side),JSON.stringify(row));
  if(row.keys.length)assert.deepEqual(row.keys,[true,true]);
 };
 const save=async name=>{
  const pilot=await read("JSON.parse(localStorage.getItem(slotKey('classic')))");
  await writeFile(play.output+'/'+name+'.json',JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
  return pilot;
 };
 const dock=async name=>{
  const target=JSON.stringify(name);
  assert.ok(await read(`dockingAllowed(laneRoutePort(${target}))`),name+' refused clearance');
  if(process.env.FLY_MAIL){
   const click=id=>play.clickSelector('[data-action="'+id+'"]');
   await click('map');await click('navlevel:local');
   const id=await read('laneRoutePort('+target+').id');
   const directory=()=>read("document.querySelector('#chartDirectory').open");
   if(!await directory())await play.clickSelector('#chartDirectory summary');
   await click('navcontact:'+id);
   if(await directory())await play.clickSelector('#chartDirectory summary');
   await click('chartgoto:'+id);
   assert.equal(await read('p.launchTarget'),name);
   await press('launch');await play.waitFor("mode==='flight'&&!flight.sequence",34000);
   assert.equal(await read('target()?.name'),name);
   await play.tap('F3');
   for(let i=0;i<240;i++){
    const row=await read(`[mode,p.port,Math.round(p.hull),Math.round(dist(flight.pos,laneRoutePort(${target}).pos))]`);
    if(i%4===0)play.note(name+' '+JSON.stringify(row));
    if(row[0]==='station')break;
    assert.ok(['flight','approach'].includes(row[0]),JSON.stringify(row));
    await play.wait(2500);
   }
   assert.equal(await read('p.port'),name);
  }else await read(`enterFlight();dockAt(laneRoutePort(${target}));true`);
  await play.waitFor("mode==='station'&&lastPortTab==='concourse'");
 };
 await play.loadSave(process.env.AMBER_PILOT);
 if(!await read('p.greyfinBook?.first')){
  if(process.env.LETTER)await press('greyfinPost:'+process.env.LETTER);
  assert.ok(await read("!!greyfinMemory()&&!p.greyfinBook"));
  await dock('Rochester Base');await save('envelope');
  await play.shot('delivery');await press('flyleaf:open');
  await play.waitFor("counter.view?.key===greyfinProofId+greyfinEdition()");
  await play.wait(600);await play.shot('ship');
  await checkSpread('Ship');
  if(process.env.TURN_BY_HAND){
   const [x,y]=await read("(()=>{const b=counter.view.el.getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2]})()");
   const drag=process.env.TAP?play.touchDrag:play.drag;
   await drag(x-140,y,x+140,y,{steps:24,ms:700});
  }else await press('flyleaf:turn');
  await play.waitFor('!counter.view.turn&&p.greyfinBook.turned');
  await play.wait(300);await play.shot('home');
  await checkSpread('Home');
  await press('flyleaf:'+answer);
  await play.waitFor(`p.greyfinBook.first==='${answer}'`);
  await play.wait(300);await play.shot('answer');
  await checkSpread(answer==='home'?'Home':'Ship');
  const choice=await save('choice');
  await play.loadSave(choice);
 }else assert.equal(await read('p.port'),'Rochester Base');
 assert.equal(await read('greyfinMail()'),'');
 await dock('Buffalo Base');
 await save('return');await press('flyleaf:open');
 await play.waitFor("p.greyfinBook.finished&&page==='notebook'");
 await play.wait(400);await play.shot('reading');
 assert.ok(await read(`(()=>{
  const letter=document.querySelector('#flyleaf .hearth-letter p'),r=letter.getBoundingClientRect();
  const ink=getComputedStyle(letter).color.match(/[0-9]+/g).slice(0,3).map(Number);
  return letter.textContent.includes(greyfinReading())&&Math.max(...ink)<105&&
   [r.top+3,r.bottom-3].every(y=>letter.contains(document.elementFromPoint(r.left+r.width/2,y)));
 })()`));
 const done=await save('done');
 if(process.env.ROOK_PHONE){
  await play.loadSave(done);
  await press('log');await press('notebook');await press('bookgroup:artifact');
  const i=await read("notebookRows.findIndex(([,e])=>e.id===greyfinProofId)");
  assert.ok(i>=0);
  await press('bookentry:'+i);
  await play.wait(450);await play.shot('reopened');
  await checkSpread(answer==='home'?'Home':'Ship');
  assert.ok(await read("ui.querySelector('#flyleaf').textContent.includes(greyfinReading())"));
 }
 play.assertNoErrors();
}
