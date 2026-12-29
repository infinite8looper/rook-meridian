// Cold profile, real start button. Delay the sky so a local disk does not
// conceal the first frames a player sees on a slower connection.
import assert from 'node:assert/strict';
export default async function havenLaunch(play){
 await play.waitFor("mode==='home'");
 await play.stage(()=>{
  const tex=renderer.tex.bind(renderer);
  let first;
  renderer.tex=path=>{
   if(path==='art/sky-haven.webp'&&performance.now()-(first??=performance.now())<2400)return null;
   return tex(path);
  };
 });
 await play.clickSelector('[data-action="campaigns"]');
 await play.clickSelector('[data-action="slot:classic"]');
 await play.waitFor('cinema?.chapter.haven');
 await play.shot('cold');
 await play.wait(950);
 await play.shot('waiting');
 assert.ok(await play.evaluate("havenElapsed()===0&&!!ui.querySelector('.haven-leader')"));
 for(const t of [.1,3,7,11,13.8,15.4,16,16.5,17,17.5,18,19,20,21,22.5,24,26,28,30,32,36,40.5,42,44,49,55,60,66]){
  await play.waitFor('havenElapsed()>='+t,15000);
  await play.shot('flight-'+Math.round(t*10).toString().padStart(3,'0'));
 }
 await play.waitFor('cinema?.chapter.hearthArrival');
 assert.ok(await play.evaluate('!p.havenOpening'));
}
