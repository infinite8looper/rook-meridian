// AMBER_PILOT is a sortie-marked export at the home gate. Fly through
// the first imprint, then either hold position or leave the second.
import assert from 'node:assert/strict';

export default async function gateEcho(play){
 const read=play.evaluate,move=process.env.ECHO_HOLD!=='1';
 const touch=process.env.ROOK_TOUCH==='1',closed=touch&&process.env.ECHO_CLOSED==='1';
 const steering=process.env.ECHO_LEFT==='1'?'KeyA':'KeyD';
 const press=async (code,hold=false)=>{
  const button=await play.stage(action=>{
   const target=document.querySelector('.flight-console [data-action="'+action+'"]');
   if(!target||target.disabled)return null;
   const {left,top,width,height}=target.getBoundingClientRect();
   const x=left+width/2,y=top+height/2;
   return {x,y,width,height,hit:target.contains(document.elementFromPoint(x,y))};
  },code);
  play.note(code+' '+JSON.stringify(button));
  if(!button?.hit)await play.shot('blocked');
  assert.ok(button?.hit,code+' is unreachable');
  assert.ok(button.width>=44&&button.height>=44,code+' too small for touch');
  if(hold)await play.touchDown(button.x,button.y);
  else{await play.touch(button.x,button.y);await play.wait(180)}
 };
 await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await read("expeditionState().gateSortie?.marked&&!!expeditionShip('gateCapital')"));
 if(touch){
  assert.ok(await read('navigator.maxTouchPoints>0'));
  for(const code of ['console:Helm','console:Nav','flightcmd:KeyN','flightcmd:F2',closed?'console:close':'console:Helm'])
   await press(code);
  await read(`(()=>{
   const project=projectedText,stats=window.echoChecks={visible:0,paired:0,bad:0};
   projectedText=function(g,text,...args){
    if(text.startsWith('ECHO ')&&gateEchoReading()?.text===text){
     stats.visible++;
     const meter=document.querySelector('.lateral-display'),echo=gateEchoReading();
     if(meter){
      stats.paired++;
      if(meter.firstElementChild.textContent!=='ECHO · '+echo.time||
         meter.lastElementChild.textContent!==echo.action)stats.bad++;
     }
    }
    return project(g,text,...args);
   };
   return true;
  })()`);
 }else{await play.tap('KeyN');await play.tap('F2')}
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
 if(closed)await play.waitFor("document.querySelector('.console-open.echo-helm')!==null",900);
 const warning=await sample('return');
 assert.ok(!warning.reading.clear&&warning.order.includes('MOVE'));
 if(closed)await press('console:Helm');
 if(touch){
  assert.ok(await read(`(()=>{
   const [left,right]=[...document.querySelectorAll('.console-lateral button')].map(el=>el.getBoundingClientRect());
   const meter=document.querySelector('.lateral-display').getBoundingClientRect();
   return left.right<meter.left+3&&meter.right<right.left+3&&Math.min(left.height,right.height)>=44;
  })()`));
 }
 if(move){
  if(touch)await press('flighthold:'+steering,true);
  else await play.keyDown(steering);
 }
 try{
  await play.waitFor('gateEchoReading()?.left<1.15',6500);
  const last=await sample('countdown');
  assert.equal(last.reading.clear,move);
  assert.deepEqual(last.origin,warning.origin);
  await play.waitFor(echo+'.settled',2500);
  const after=await sample('settled');
  assert.equal(after.reading,null);
  if(touch){
   const checks=await read('echoChecks');
   play.note('Glass and helm '+JSON.stringify(checks));
   assert.ok(checks.visible>30&&checks.paired>20&&!checks.bad);
   assert.equal(await read('consoleHeld("'+steering+'")&&!mouse.fire&&!mouse.steer'),move);
   assert.ok(await read("document.querySelector('.lateral-display').dataset.state==='drift'"));
  }
  if(move)assert.equal(after.hull,warning.hull);
  else assert.ok(after.shield<warning.shield*.25||after.hull<warning.hull);
 }finally{
  if(move&&touch){
   await play.touchUp();
   await play.waitFor("!pilotHeld('KeyD')&&!pilotHeld('KeyA')&&!mouse.fire&&!mouse.steer",1500);
  }else if(move)await play.keyUp(steering)
 }
 play.assertNoErrors();
}
