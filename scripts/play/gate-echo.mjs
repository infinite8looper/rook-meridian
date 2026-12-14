// AMBER_PILOT is a sortie-marked export at the home gate. Fly through
// the first imprint, then either hold position or leave the second.
import assert from 'node:assert/strict';

export default async function gateEcho(play){
 const read=play.evaluate,move=process.env.ECHO_HOLD!=='1';
 await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await read("expeditionState().gateSortie?.marked&&!!expeditionShip('gateCapital')"));
 await play.tap('KeyN');await play.tap('F2');
 const state="expeditionState().gateSortie",echo=state+'.echo';
 const sample=async name=>{
  const value=await read(`(()=>{
   const r=${state};
   return {clock:r.clock,origin:r.echo.origin,due:r.echo.due,reading:gateEchoReading(),
    hull:p.hull,shield:p.shield,drift:dist(flight.pos,r.echo.origin),speed:flight.speed,
    camera:flight.view,order:evacuationOrders()[1]};
  })()`);
  play.note(name+' '+JSON.stringify(value));
  await play.shot(name);return value;
 };
 await play.waitFor('!!gateEchoReading()',24000);
 const first=await sample('imprint');
 await play.waitFor('gateEchoReading()?.clear',5000);
 const clear=await sample('crossing');
 assert.deepEqual(first.origin,clear.origin);
 await play.waitFor('gateEchoReading()&&'+echo+'.due>'+first.due,13000);
 const warning=await sample('return');
 assert.ok(!warning.reading.clear&&warning.order.includes('MOVE'));
 if(move)await play.keyDown('KeyD');
 try{
  await play.waitFor('gateEchoReading()?.left<1.15',6500);
  const last=await sample('countdown');
  assert.equal(last.reading.clear,move);
  assert.deepEqual(last.origin,warning.origin);
  await play.waitFor(echo+'.settled',2500);
  const after=await sample('settled');
  assert.equal(after.reading,null);
  if(move)assert.equal(after.hull,warning.hull);
  else assert.ok(after.shield<warning.shield*.25||after.hull<warning.hull);
 }finally{if(move)await play.keyUp('KeyD')}
 play.assertNoErrors();
}
