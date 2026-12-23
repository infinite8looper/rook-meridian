// From valley-pad.json, ridge-hull.json or apron-confirm.json. Exercise
// only the displayed controls and keep the resulting pilots for flight QA.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
export default async function clearance(play){
 const read=play.evaluate,trade=process.env.JUNIPER_TRADE==='1';
 const click=async action=>{
  play.note(action);
  const selector='[data-action="'+action+'"]';
  if(process.env.TAP){
   const point=await read(`(()=>{
    const el=document.querySelector(${JSON.stringify(selector)});
    if(!el)return;
    el.scrollIntoView({block:'nearest'});
    const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    return el.contains(document.elementFromPoint(x,y))?[x,y]:null;
   })()`);
   assert.ok(point,'Unreachable touch target '+action);
   await play.touch(...point);
  }else await play.clickSelector(selector);
  await play.wait(180);
 };
 const record=async name=>{
  const pilot=await read('JSON.parse(localStorage.getItem(slotKey(p.slot)))');
  await writeFile(join(play.output,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 };
 const sheet=async name=>{
  await play.wait(800);
  await play.shot(name);
  assert.ok(await read(`(()=>{
   const r=ui.querySelector('.ridge-slip').getBoundingClientRect();
   return ui.scrollWidth<=ui.clientWidth+1&&r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&
    [...ui.querySelectorAll('.actions button')].every(el=>{
     const b=el.getBoundingClientRect();
     return b.bottom<=innerHeight+1&&el.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2));
    });
  })()`),'Slip or buttons clipped at '+name);
 };
 await play.loadSave(process.env.AMBER_PILOT);
 if(process.env.TAP){await play.touch(1,1);await play.wait(200)}
 const original=await read('p.cradleEngine');
 assert.ok(original,'Use a pilot with a recovery reading');
 if(await read("!!p.ridgePass?.signed&&(evacuationRoom()!=='pad'||p.folioMounted)")){
  await click('log');await play.clickSelector('#ridge-pass summary');
  await read("document.getElementById('ridge-pass').scrollIntoView();true");
  await play.wait(500);await play.shot('receipt');
  assert.ok(await read(`(()=>{
   const order=p.ridgePass,report=document.getElementById('ridge-pass');
   const paid=serviceCharges(order).reduce((sum,line)=>sum+line.paid,0);
   return report.open&&report.innerText.includes(order.number)&&
    (!paid||report.innerText.includes(num(paid)+' cr'))&&report.scrollWidth<=report.clientWidth+1;
  })()`),'Check the clerk’s copy');
 }else if(await read("evacuationRoom()==='pad'")){
  await play.shot('concourse');
  await click('dock:evac');
  assert.equal(await read('lastPortTab'),'evac');
  for(let i=0;i<30&&await read("evacuationLine('pad')!=='confirm'");i++)await click('evac:next');
  await sheet('fitting');await record('fitting');
  assert.ok(await read(`(()=>{
   const box=portMotion.el.getBoundingClientRect();
   return [[787,446],[805,452]].every(([u,v])=>{
    const x=box.left+u*box.width/1120,y=box.top+v*box.height/630;
    return x>0&&x<innerWidth&&y>0&&y<innerHeight&&
     [...ui.querySelectorAll('.ridge-slip,.hearth-dialogue')].every(el=>{
      const r=el.getBoundingClientRect();
      return x<r.left-8||x>r.right+8||y<r.top-8||y>r.bottom+8;
     });
   });
  })()`),'The pass or controls cover the latch lamp');
  const direct=await read('juniperEngine().id===p.cradleEngine.id');
  if(!direct){
   await click('evac:engine');
   assert.ok(await read("!p.folioMounted&&ui.textContent.includes('No match')&&portMotion?.rejected"));
   await play.shot('mismatch');
  }
  await click(direct?'evac:engine':'evac:cradle');
  await play.wait(1300);await play.shot('secured');
  assert.ok(await read("p.folioMounted&&p.cellCustody==='Rook'&&!p.ridgePass.guided"));
  assert.equal(await read('p.ridgePass.direct'),direct);
  await record('secured');
 }else{
  for(let i=0;i<50;i++){
   const [room,tab,key]=await read(`[lairRoom()||evacuationRoom(),lastPortTab,
    lairRoom()?lairLine(lairRoom()):evacuationLine('offer')]`);
   if(room==='offer'&&tab==='evac'&&key==='hull')break;
   if(!room){await play.wait(300);continue}
   const desk=room==='offer'?'evac':'lair';
   const act=({choose:'tape',recorder:await read('p.mission?.readerCue===1')?'file':'cue1',sound:'sound',benchTape:'echo'})[key]||'next';
   await click(tab===desk?desk+':'+act:'dock:'+desk);
  }
  assert.equal(await read("evacuationLine('offer')"),'hull');
  await record('offer');await sheet('offer');
  if(trade){
   await click('evac:later');
   await click('transact');await click('exchangecomplete');
   assert.ok(await read("ship().registry==='Anubis'"));
   await click('dock:concourse');await click('dock:evac');
   await sheet('trade');await record('trade');
   for(let i=0;i<3;i++)await click('evac:next');
   await sheet('return');
  }
  await click('evac:sign');await sheet('signed');
  await click('evac:next');await sheet('seal');await record('seal');
  await click('evac:next');
  assert.ok(await read('p.ridgePass.cleared'));
  assert.equal(await read('p.ridgePass.signed.id===p.cradleEngine.id'),!trade);
  assert.deepEqual(await read('p.cradleEngine'),original);
  await record('cleared');
 }
 play.assertNoErrors();
}
