// Start with a real export at the Copper Reach canteen. A pilot who kept
// the three clocks sends the sketch. The other keeps Strider's pencil.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
export default async function thirdEyelet(play){
 const read=play.evaluate,touch=process.env.EYELET_TOUCH==='1';
 const act=async code=>{
  const point=await read(`(()=>{
   const b=document.querySelector('[data-action="${code}"]');if(!b||b.disabled)return;
   b.scrollIntoView({block:'center',behavior:'instant'});
   const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
   return b.contains(document.elementFromPoint(x,y))?[x,y]:null;
  })()`);
  if(!point)await play.shot('blocked');
  assert.ok(point,'Cannot reach '+code);
  if(touch)await play.touch(...point);else await play.click(...point);
  await play.wait(285);
 };
 const store=async name=>{
  const pilot=await read("JSON.parse(localStorage.getItem(slotKey('classic')))");
  await writeFile(join(play.output,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 };
 const line=async (action,key)=>{
  await act('captain:'+action);
  const clock='(()=>{const [speaker,text]=eyeletLines["'+key+'"];return AudioDeck.recordedTime(VoiceBank.key(text,speaker))})()';
  await play.waitFor(clock+'>.05',4500);
  play.note(JSON.stringify([key,await read(clock)]));
 };
 const checkPaper=async name=>{
  await play.shot(name);
  const controls=await read(`[...document.querySelectorAll('.hearth-dialogue button')].map(b=>{
   const {left,top,right,bottom}=b.getBoundingClientRect();
   return left>=0&&right<=innerWidth&&top>=0&&bottom<=innerHeight&&
     b.contains(document.elementFromPoint((left+right)/2,(top+bottom)/2));
  })`);
  assert.equal(controls.length,name==='paper'?9:2);
  assert.ok(controls.every(Boolean),'clipped control on '+name);
 };
 await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await read('atCaptainTable()&&!p.eyelet'));
 const send=await read('!!p.greyfinTrace');
 const answer=send?(await read("p.weighHouse?.sent==='fare'")?'fare':'send'):'pocket';
 const account=await read('[p.weighHouse,p.rellStatement,p.passageStatement,!!p.mission.firstShot]');
 const [bill]=account;
 const recalled=answer==='fare'&&bill.collected?'stub':
  answer==='send'&&bill?.post?({supper:'spoon',return:'rubbing'}[bill.ticket]||answer):answer;
 if(!await read("lastPortTab==='captain'"))await act('captain:open');
 for(let i=0;i<6&&!await read("!!document.querySelector('[data-action=\"captain:shoes\"]')");i++){
  const clock=await read("p.mission.captainLine===1&&p.greyfinTrace&&!p.greyfinTrace.signed?p.greyfinTrace.readings.indexOf('−11:00'):-1");
  if(clock>=0)await act('captain:clock-'+clock);
  await act('captain:next');
 }
 await store('question');await play.shot('question');
 await line('shoes','ask');await line('next','family');await line('next','mark');
 await checkPaper('paper');
 await act('captain:hole-L3');await act('captain:hole-R1');
 await play.shot('hint');await store('hint');
 assert.equal(await read('p.mission.missedEyelet'),'R1');
 await act('dock:concourse');await act('captain:open');
 assert.ok(await read("p.mission.eyeletLine==='mark'&&!!document.querySelector('.lace-leather .missed')"));
 await line('hole-R3','proof');await checkPaper('choice');
 await line(send?'send':'pocket',recalled);
 await store('memory');await play.shot('memory');
 if(recalled!==answer){
  await play.waitFor("!AudioDeck.isSpeaking()",15000);
  await play.loadSave(play.output+'/memory.json');
  assert.equal(await read('p.mission.eyeletLine'),recalled);
  assert.ok(await read("ui.textContent.includes(eyeletLines[p.mission.eyeletLine][1])"));
 }
 await line('next',send?'promise':'quiet');await play.shot('answer');
 await act('captain:next');
 assert.ok(await read("captainSequence()[p.mission.captainLine]==='brief'"));
 await act('captain:next');await act(send?'captain:duty':'captain:freedom');
 for(let i=0;i<4;i++)await act('captain:next');
 assert.equal(await read("p.eyelet.choice"),answer);
 assert.deepEqual(await read('[p.weighHouse,p.rellStatement,p.passageStatement,!!p.mission.firstShot]'),account);
 assert.equal(await read("p.striderReply"),send?'duty':'freedom');
 assert.equal(await read("step().kind"),'cruiserRun');
 await store('course');await play.shot('course');
 play.assertNoErrors();
}
