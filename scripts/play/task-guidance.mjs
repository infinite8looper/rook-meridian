// Fly a saved Choir gunboat fight with real keys and capture the current task
// in the forward seat, the look-behind seat and the outside view.
//   AMBER_PILOT=save.json node scripts/play-driver.mjs --scenario scripts/play/task-guidance.mjs
// Add ROOK_PHONE=1 --width 667 --height 375 for the landscape touch layout.
export const name='task-guidance';
const state=`({t:+simTime.toFixed(1),phase:p.mission?.expeditionState?.phase,view:flight.view,auto:flight.autoMode,
 target:target()?.name,hostile:!!target()&&isHostile(target()),mark:flight.colonyMark,energy:Math.round(flight.energy),shield:Math.round(p.shield),
 radio:radio?.time>0?radio.speaker:null,orders:document.querySelector('#objectivebox')?.innerText,
 task:typeof currentTask==='function'?currentTask():undefined})`;
export default async function taskGuidance(play){
 const touch=process.env.ROOK_TOUCH==='1';
 // On a phone, follow the order plate with a finger instead of the keyboard.
 const order=async code=>{
  if(!touch)return play.tap(code);
  const at=await play.evaluate(`(()=>{const b=document.querySelector('.order-action');if(!b||b.disabled)return null;
   const r=b.getBoundingClientRect(),x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2);
   return document.elementFromPoint(x,y)?.closest('.order-action')?{x,y}:null})()`);
  if(at)await play.touch(at.x,at.y);
 };
 // Hold J, or hold the plate itself, for as long as it asks for fire.
 const fight=async ms=>{
  if(!touch)return play.wait(ms);
  const at=await play.evaluate(`(()=>{const b=document.querySelector('.order-action');if(b?.dataset.action!=='flighthold:KeyJ')return null;
   const r=b.getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}})()`);
  if(!at)return play.wait(200);
  await play.touchDown(at.x,at.y);
  for(const until=Date.now()+ms;Date.now()<until&&await play.evaluate("document.querySelector('.order-action')?.dataset.action==='flighthold:KeyJ'");)await play.wait(80);
  await play.touchUp();
 };
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("mode==='flight'&&!flight.sequence",30000);
 const tag=async key=>{
  play.note(key+' '+JSON.stringify(await play.evaluate(state)));
  await play.shot(key);
 };
 const views=async key=>{
  await tag(key+'-cockpit');
  // Look back is a latched switch on a phone, so no key press is involved.
  if(touch){
   await play.evaluate('flight.rearLook=true');await play.wait(450);await tag(key+'-behind');
   await play.evaluate('changeView()');await play.wait(450);await tag(key+'-outside');
   await play.evaluate('changeView()');await play.wait(250);return;
  }
  await play.keyDown('KeyV');await play.wait(450);await tag(key+'-behind');await play.keyUp('KeyV');
  await play.tap('F5');await play.wait(450);await tag(key+'-outside');
  await play.waitFor("flight.view!=='cockpit'");
  for(let i=0;i<4&&await play.evaluate("flight.view!=='cockpit'");i++){await play.tap('F5');await play.wait(120)}
  await play.wait(200);
 };
 await play.wait(1500);
 await views('contact');
 // A save from the homeward leg has no fight to fly.
 if(await play.evaluate("['homeward','berth'].includes(p.mission?.expeditionState?.phase)")){
  await order('F3');await play.wait(2500);await tag('landing-cockpit');
  play.assertNoErrors();return;
 }
 await order('KeyN');await play.wait(300);
 await views('selected');
 await order('F2');await play.wait(500);await tag('ready-cockpit');
 if(!touch)await play.keyDown('KeyJ');
 await fight(2500);
 await views('tracking');
 const until=Date.now()+Number(process.env.FIGHT_SECONDS||150)*1000;
 let last='';
 while(Date.now()<until){
  const s=await play.evaluate(state);
  if(s.phase!==last){play.note('phase '+s.phase);if(s.phase!=='fight')await views(s.phase);last=s.phase}
  if(['homeward','berth'].includes(s.phase)||!s.phase)break;
  if(!s.hostile)await order('KeyN');
  if(s.auto!=='track'){await play.wait(200);await order('F2');await play.wait(200)}
  await fight(1500);
 }
 await play.releaseAll();
 if(await play.evaluate("p.mission?.expeditionState?.phase==='homeward'")){
  if(await play.evaluate("target()!==obj()")){await order('KeyN');await play.wait(300)}
  await order('F2');await play.wait(3500);
  await tag('enroute-cockpit');
 }
 play.assertNoErrors();
}
