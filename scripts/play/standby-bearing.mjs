// Load an earned, damaged city-supply-0 pilot. Select live returns without
// staging damage, moving the ship or bypassing the cockpit instrumentation.
import assert from 'node:assert/strict';

export default async function standbyBearingCheck(play){
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("mode==='flight'&&innerSphereActive()");
 assert.ok(await play.evaluate("!projectorOnline()&&flight.view==='cockpit'"));
 const portrait=await play.evaluate('innerWidth<innerHeight');
 const scope=portrait?"document.querySelector('.console-bearing canvas')":"document.querySelector('#sensortarget .bearing-repeater')";
 for(const aft of [false,true]){
  const name=await play.stage(aft=>{
   const e=world.find(q=>!q.dead&&sensorVisible(q)&&
    V.dot(V.unit(V.sub(pilotSightFix(q),flight.pos)),flight.direction[2])*(aft?-1:1)>.1);
   if(!e)return null;
   focusId=e.id;
   return e.name;
  },aft);
  assert.ok(name);
  await play.waitFor(scope+"?.title.includes('"+(aft?'aft':'forward')+"')",2500);
  await play.wait(240);
  play.note(name+' · '+await play.evaluate(scope+'.title'));
  assert.ok(await play.evaluate('!projectorSample&&(!projectorLayer||projectorLayer.hidden)'));
  assert.ok(await play.evaluate(scope+".checkVisibility({visibilityProperty:true})"));
  await play.shot(aft?'behind':'ahead');
 }
 if(portrait){
  await play.clickSelector('.console-bearing');
  await play.waitFor("flight.consolePage==='Target'");
  return play.assertNoErrors();
 }
 await play.tap('F5');
 await play.waitFor("flight.view!=='cockpit'&&!"+scope);
 await play.tap('F5');
 await play.waitFor("flight.view==='cockpit'&&!!"+scope);
 play.assertNoErrors();
}
