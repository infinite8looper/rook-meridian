// Follow a completed pilot from Hearth to the medical launch. Each export
// is a copy of the current pilot at the controls, never a relocated ship.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

export default async function wardTransfer(play){
 const read=play.evaluate;
 const click=async action=>{
  const selector='[data-action="'+action+'"]';
  await play.waitFor('!!document.querySelector('+JSON.stringify(selector)+')',3500);
  await play.clickSelector(selector);await play.wait(320);
 };
 async function checkpoint(name){
  const pilot=await read("(()=>{save();return JSON.parse(localStorage.getItem(slotKey(p.slot)))})()");
  await writeFile(join(play.output,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
  await play.shot(name);
 }
 async function log(){
  if(await read("mode==='flight'"))await play.tap('Escape');
  await click('log');
  await play.waitFor("page==='log'");
 }
 async function targetButton(action){
  const portrait=await read("innerWidth<innerHeight");
  const selector=(portrait?'.console-sensor':'.sensor-primary')+'[data-action="'+action+'"]:enabled';
  if(!portrait&&await read("ui.dataset.targetFolded==='true'"))await play.clickSelector('.target-switch');
  await play.waitFor('!!document.querySelector('+JSON.stringify(selector)+')',8000);
  if(!portrait&&!await read("document.querySelector('.sensor-primary').offsetWidth"))await click('deckpage:target');
  await play.shot(action);
  const hit=await read(`(()=>{
   const b=document.querySelector(${JSON.stringify(selector)}),r=b.getBoundingClientRect();
   return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('[data-action]')?.dataset.action;
  })()`);
  assert.equal(hit,action);
  await play.clickSelector(selector);
  await play.wait(100);
  play.note(await read("JSON.stringify([focusId,target()?.name,flight.auto,flight.autoMode,mode])"));
 }
 const helm=process.env.WARD_HELM==='1';
 await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await read("p.chapter===13&&!p.mission&&p.folioStudy.source==='tape'&&p.slot==='classic'"));
 play.note(await read("JSON.stringify([p.system,p.port,p.orderContact,p.credits,p.ridgePass?.coupled,p.wardPost])"));
 if(await read("p.system==='New York'&&!p.artifacts[wardSpool.id]")){
  await log();await click('wardTransfer');await play.shot('chart');
  assert.ok(await read("mapChoice==='Alaska'&&chart.level==='sector'"));
  await click('route');
  assert.equal(await read('routeEnd'),'Alaska');
  await play.tap('Escape');await play.waitFor("mode==='station'");
  await click('launch');await play.waitFor("mode==='flight'",60000);
  await checkpoint('depart');
  play.note(await read("JSON.stringify([target()?.name,routeTarget()?.name,focusId,routeEnd])"));
  assert.ok(await read("target()?.destination==='Alaska'"));
  if(process.env.WARD_LANES==='1'){
   const gate=await read('target().id');
   await play.tap('KeyM');await play.waitFor("page==='map'");
   await click('navlevel:local');
   if(!await read("!!ui.querySelector('[data-action=\"lanedock:"+gate+"\"]')")){
    if(!await read("document.querySelector('#chartDirectory').open"))await play.clickSelector('#chartDirectory summary');
    await click('navcontact:'+gate);
   }
   await play.shot('lanes');await click('lanedock:'+gate);
  }else await play.tap('F3');
  await play.wait(850);
  for(let i=0;i<65;i++){
   const a=await read("[mode,p.system,flight.autoMode,Math.round(p.hull),target()?.name,target()&&Math.round(dist(flight.pos,target().pos))]");
   play.note(JSON.stringify(a));
   if(a[1]==='Alaska')break;
   assert.ok(await read("mode==='flight'||mode==='approach'||!!transit||!!warp"),'Interrupted '+a);
   assert.ok(await read("mode!=='flight'||flight.auto!=null||!!flight.localCourse||!!transit||!!warp"),'Helm released before crossing');
   await play.wait(7000);
  }
  await play.waitFor("p.system==='Alaska'&&mode==='flight'&&!transit&&!warp",30000);
  await checkpoint('crossing');
 }
 if(!await read("!!p.artifacts[wardSpool.id]")){
  assert.equal(await read("p.system"),'Alaska');
  if(helm||await read("dist(flight.pos,wardSpool.pos)>1000")){
   await log();await click('wardTransfer');await play.shot('fix');
   const id=await read("chartSelectedContact()?.id");
   assert.ok(id&&await read("!!chartSelectedContact()?.waypointKey"));
   await click('goto:'+id);await play.wait(850);
   let inbound=false;
   for(let i=0;i<180;i++){
    const a=await read("[mode,flight.auto,Math.round(p.hull),Math.round(dist(flight.pos,wardSpool.pos)),Math.round(flight.speed),flight.cruise,flight.trafficHold]");
    play.note(JSON.stringify(a));
    if(a[1]==null)break;
    if(!inbound&&a[3]<15000){await checkpoint('inbound');inbound=true}
    assert.equal(a[0],'flight');await play.wait(4500);
   }
   await checkpoint('search');
  }
  assert.ok(await read("dist(flight.pos,wardSpool.pos)<1000"));
  const wreck=await read("world.find(e=>!e.dead&&e.artifact===wardSpool.id)?.id");
  assert.ok(wreck);
  if(helm)await targetButton('wardfollow');
  else{
   await play.tap('KeyL');await click('contact:'+wreck);await play.shot('signal');
   await click('goto:'+wreck);
  }
  await play.waitFor("mode==='flight'&&target()?.artifact===wardSpool.id&&dist(flight.pos,target().pos)<=fieldRange(target())",30000);
  if(helm)await targetButton('tractortarget');
  else await play.tap('KeyE');
  await play.wait(280);await play.shot('beam');
  await play.waitFor("!!p.artifacts[wardSpool.id]",18000);
  assert.equal(await read('p.cargo[wardSpool.name]'),1);
  await checkpoint('aboard');
 }
 if(await read("mode==='station'&&!!ui.querySelector('[data-action=\"wardroll:inbox\"]')")){
  await play.shot('inbox');await click('wardroll:inbox');
  await play.waitFor("page==='notebook'&&p.wardPost.read");
  await play.shot('received');
 }else{
  await log();await click('wardroll:open');
 }
 await play.waitFor("counter.view?.key===wardSpool.id");
 assert.equal(await read("document.querySelectorAll('#ward-roll nav button').length"),6);
 await play.shot('entry');
 if(!await read('!!p.wardPost')){
  await click('wardroll:5');await play.shot('winding');await play.wait(940);
  assert.ok(await read("document.querySelector('#ward-roll article').innerText.includes('Two knocks')"));
  await play.shot('six');
  const via=process.env.WARD_POST||'laundry';
  await click('wardroll:'+via);await play.shot('post');
  assert.equal(await read('p.wardPost?.to'),via);
 }
 if(!await read("!!p.wardPost.reply")){
  await play.tap('Escape');await play.wait(300);
  for(let i=0;i<4&&await read("mode==='menu'");i++){await play.tap('Escape');await play.wait(280)}
  await play.waitFor("mode==='flight'");
  await checkpoint('sent');
  if(process.env.WARD_LAND==='1'){
   const id=await read("world.find(e=>e.kind==='planet'&&canRouteToBerth(e))?.id");
   assert.ok(id);
   await play.tap('KeyM');await play.waitFor("page==='map'");
   await click('navlevel:local');
   if(!await read("document.querySelector('#chartDirectory').open"))await play.clickSelector('#chartDirectory summary');
   await click('navcontact:'+id);await play.shot('harbor');
   await click('lanedock:'+id);
   await play.waitFor("mode==='flight'");
   for(let i=0;i<90;i++){
    const a=await read("[mode,flight.auto,Math.round(p.hull),Math.round(dist(flight.pos,world.find(e=>e.kind==='planet').pos)),Math.round(flight.speed)]");
    play.note(JSON.stringify(a));
    if(a[0]!=='flight')break;
    await play.wait(4000);
   }
   await play.waitFor("mode==='station'&&!!p.wardPost.reply",60000);
   await checkpoint('reply');
   await click('wardroll:inbox');
   await play.waitFor("page==='notebook'&&p.wardPost.read");
   await play.shot('received');
  }
 }
 if(await read("!!p.wardPost.reply")){
  assert.ok(await read("p.wardPost.reply===p.port&&wardBed()===5"));
  await click('wardroll:5');
  await read("document.querySelector('#ward-roll aside').scrollIntoView({block:'end'});true");
  assert.ok(await read("document.querySelector('#ward-roll aside').innerText.includes(p.wardPost.to==='laundry'?'my brother':'six corrections')"));
  await play.shot('letter');
  const sender=await read("p.wardPost.to==='laundry'?'Hettie March':'President Ivers'");
  const version=await read("p.wardPost.to==='laundry'?'steam':p.folioStudy.guided?'ask':'found'");
  assert.ok(await read("wardLetter('outgoing')===wardLetters."+version));
  assert.equal(await read("wardLetter('reply')[0]"),sender);
  const playing=side=>"AudioDeck.recordedTime(VoiceBank.key(...wardLetter('"+side+"').slice().reverse()))";
  await click('wardroll:outgoing');
  await play.waitFor(playing('outgoing')+">.25");
  await click('wardroll:reply');
  await play.waitFor(playing('reply')+">.25");
  assert.ok(await read(playing('outgoing')+"==null"));
  await play.shot('listening');
  await click('wardroll:reply');
  await play.waitFor("!wardPlaying&&!AudioDeck.isSpeaking()");
  await click('wardroll:reply');
  await play.waitFor(playing('reply')+">.25");
  await play.tap('Escape');
  await play.waitFor("!wardPlaying&&!AudioDeck.isSpeaking()");
  play.note('Recorded correspondence '+version+' / '+sender);
 }
 play.assertNoErrors();
}
