// Take a real pilot from the civilian channel through the weigh house and back to the canteen.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
export default async function willowScales(play){
 const read=play.evaluate,touch=process.env.WILLOW_TOUCH==='1';
 const act=async code=>{
  const selector=code.startsWith(".")?code:'[data-action="'+code+'"]';
  const point=await read(`(()=>{
   const b=document.querySelector(${JSON.stringify(selector)});if(!b||b.disabled)return;
   b.scrollIntoView({block:'center',behavior:'instant'});
   const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
   return b.contains(document.elementFromPoint(x,y))?[x,y]:null;
  })()`);
  if(!point)await play.shot('blocked');
  assert.ok(point,'Cannot reach '+code);
  if(touch)await play.touch(...point);else await play.click(...point);
  await play.wait(275);
 };
 const store=async name=>{
  const pilot=await read("JSON.parse(localStorage.getItem(slotKey('classic')))");
  await writeFile(join(play.output,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 };
 const nav=async code=>{
  if(!await read('flight.consolePage'))await act('console:Helm');
  if(!await read("flight.consolePage==='Nav'"))await act('console:Nav');
  await act('flightcmd:'+code);
 };
 const dock=async port=>{
  const id=await read('laneRoutePort('+JSON.stringify(port)+').id');
  assert.equal(await read('chartSelectedContact()?.id'),id);
  await act('localcourse:'+id);
  await play.waitFor('flight.auto=== '+id+'&&!transit',180000);
  await play.waitFor('!flight.auto&&target()?.id==='+id,110000);
  await nav('F3');
  await play.waitFor("mode==='station'&&p.port==="+JSON.stringify(port),65000);
  await store(port==='Los Angeles'?'market':'canteen');
  await act('dock:bar');
 };
 const line=async (code,key)=>{
  await act(code);
  const clock='(()=>{const [speaker,text]=willowVoices["'+key+'"];return AudioDeck.recordedTime(VoiceBank.key(text,speaker))})()';
  await play.waitFor(clock+'>.05',4200);
  play.note(JSON.stringify([code,key,await read(clock)]));
 };
 await play.loadSave(process.env.AMBER_PILOT);
 const live=await read("p.sunwardWitness==='saved'");
 assert.ok(await read("p.system==='California'&&step()?.willardMeeting==='moon'"));
 if(!await read('p.port')){
  await act('console:Helm');await act('console:Ship');await act('flightcmd:log');
  await act('.night-lighter summary');await play.shot('address');
  await act('weigh:chart');await play.shot('willow');
  assert.equal(await read('obj()?.name'),'California Minor');
  await dock('Los Angeles');
 }else await act('dock:bar');
 if(await read("p.port==='Los Angeles'")){
  if(!await read("p.weighHouse?.sent")){
   if(!await read('p.weighHouse')){
    await line('weigh:listen',live?'live':'packet');
    await line('weigh:open',live?'rescue':'dent');await play.shot('scales');
   }
   await act('weigh:inspect');
   await play.waitFor("counter.view?.key==='haven-cup'",5000);
   await play.wait(450);await play.shot('cup');
   for(let i=0;i<10;i++)await act('orbit:left');
   await play.shot('exchange-mark');
   await act('back');await play.waitFor("mode==='station'&&lastPortTab==='bar'");
   if(process.env.WILLOW_CUP)return;
   if(!await read('p.weighHouse.counted')){
    await line('weigh:'+(live?'sister':'brother'),live?'sister':'brother');
    const permit=await read('willowPermit()');
    await line('weigh:'+permit,permit);
    if(permit==='held')await line('weigh:number','number');
    await line('weigh:ward','ward');await act('weigh:5');
    await line('weigh:cups','cups');await act('weigh:7');await play.shot('exchange');
    assert.ok(await read("p.weighHouse.ward&&p.weighHouse.cups&&p.weighHouse.tried===7&&document.querySelector('.willow-roll').scrollWidth<=document.querySelector('.willow-roll').clientWidth+1"));
    await line('weigh:6','counted');await play.shot('counted');await store('counted');
   }
   await line('weigh:fare','fare');await store('ticket');
  }
  await act('launch');await play.waitFor("mode==='flight'&&!flight.sequence",40000);
  assert.equal(await read('obj()?.name'),'California Minor');
  await nav('KeyN');await act('console:Ship');await act('flightcmd:KeyM');
  if(!await read("chart.level==='local'"))await act('navlevel:local');
  await dock('California Minor');
 }
 await act('warning:open');
 if(live)await line('warning:next','landed');else await act('warning:next');
 await play.shot('bench');
 const privateTicket=await read("p.weighHouse?.sent==='desk'&&p.weighHouse.ticket");
 if(privateTicket){
  assert.ok(await read("!document.querySelector('[data-action=\"warning:count\"]')"));
 }else{
  await line(live?'warning:count':'warning:private',live?'tally':'kept');
  if(live)await line('warning:next','protect');
 }
 await act('warning:next');await play.shot('receiver');
 await act(live?'warning:withhold':'warning:next');
 assert.equal(await read('p.rellStatement.signed'),!live);
 assert.equal(await read('p.weighHouse.disclosure||null'),privateTicket?null:live?'count':'private');
 if(privateTicket)assert.equal(await read('p.weighHouse.ticket'),privateTicket);
 await store('account');
}
