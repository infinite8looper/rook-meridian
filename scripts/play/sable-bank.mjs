// Keep one actual Veil contact through a bank, the sill and the return.
// Mouse steering stays held while the second button is pressed and released.
import assert from 'node:assert/strict';

export default async function sableBank(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 await play.clickSelector('[data-action="launch"]');
 await play.waitFor("flight.sequence?.kind==='launch'",15000);
 await play.waitFor("mode==='flight'&&!flight.sequence",20000);
 const q=await read(`[...renderer.projectorContacts.keys()].filter(e=>e.kind==='rock')
  .map(e=>({id:e.id,...renderer.project(e.pos)}))
  .filter(e=>e.z>0&&e.x>.28&&e.x<.72&&e.y>.2&&e.y<.51)
  .sort((a,b)=>a.z-b.z)[0]`);
 assert.ok(q,'No forward fragment through the glass');
 const [w,h]=await read('[innerWidth,innerHeight]');
 const sample=async (name,fire=false)=>{
  const state=await read(`({id:focusId,point:renderer.project(target().pos),bank:flight.controlBank,
   rise:cockpitOptics(innerWidth,innerHeight,{aft:false}).rise,
   label:projectorSample.glass.split(',').includes(String(focusId)),steer:mouse.steer,
   fire:mouse.fire,shots:bolts.filter(b=>b.who==='player').length})`);
  play.note(JSON.stringify({name,...state}));
  assert.equal(state.id,q.id);
  assert.ok(state.label&&state.steer&&state.point.z>0);
  const error=await read(`(()=>{
   const point=renderer.project(target().pos),opt=cockpitOptics(innerWidth,innerHeight,{aft:false});
   const [x,y]=opt.contact(point);
   return Math.hypot(x-innerWidth*point.x,y-innerHeight*point.y);
  })()`);
  assert.ok(error<1,'projected contact moved '+error+' px off the glass bearing during '+name);
  assert.equal(state.fire,fire);
  if(fire)assert.ok(state.shots>0);
  await play.shot(name);
  return state;
 };
 await play.mouseMove(q.x*w,q.y*h);await play.mouseDown('left');
 await play.waitFor('focusId==='+q.id,1200);
 await play.mouseMove(w*.75,h*.12,{steps:9,ms:140});
 await play.mouseDown('right');
 await play.waitFor('mouse.fire&&bolts.some(b=>b.who==="player")&&renderer.project(target().pos).y>.46',1200,16);
 const turn=await sample('turn',true);
 await play.mouseUp('right');
 await play.waitFor('renderer.project(target().pos).y>.60',1200,16);
 await play.mouseMove(w*.50,h*.50);
 await play.wait(process.env.BANK_TURN==='1'?950:130);
 const sill=await sample('sill');
 assert.ok(sill.point.y>.55);
 // Drag down onto the hardware. The stick should still steer there.
 await play.mouseMove(w*.24,h*.9,{steps:6,ms:100});
 await play.waitFor('renderer.project(target().pos).y<.42',1400,16);
 const back=await sample('return');
 assert.ok(turn.bank*back.bank<0);
 assert.ok(turn.rise*back.rise<0&&Math.max(Math.abs(turn.rise),Math.abs(back.rise))<=.002);
 await play.mouseUp('left');
 await play.waitFor('!mouse.steer&&!mouse.fire');
 play.assertNoErrors();
}
