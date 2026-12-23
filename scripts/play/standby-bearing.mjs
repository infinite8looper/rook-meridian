// A damaged city-supply-0 pilot resumes on backup power. Stage a new hit
// for each bearing so the real blackout and restoration timers can run.
import assert from 'node:assert/strict';

export default async function standbyBearingCheck(play){
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("mode==='flight'&&innerSphereActive()");
 await play.waitFor("!projectorIntegrity()&&projectorOnline()&&flight.view==='cockpit'&&!!projectorSample");
 const portrait=await play.evaluate('innerWidth<innerHeight');
 const scope=portrait?"document.querySelector('.console-bearing canvas')":"document.querySelector('#sensortarget .bearing-repeater')";
 for(const aft of [false,true]){
  const name=await play.stage(aft=>{
   const e=world.find(q=>!q.dead&&sensorVisible(q)&&
    V.dot(V.unit(V.sub(pilotSightFix(q),flight.pos)),flight.direction[2])*(aft?-1:1)>.1);
   if(!e)return null;
   focusId=e.id;
   p.projectorIntegrity=.01;damageProjector(.1);
   return e.name;
  },aft);
  assert.ok(name);
  await play.waitFor(scope+"?.title.includes('"+(aft?'aft':'forward')+"')",2500);
  await play.waitFor('backupSightPower()===1&&projectorLayer&&!projectorLayer.hidden&&!projectorSample',2000);
  play.note(name+' · '+await play.evaluate(scope+'.title'));
  assert.ok(await play.evaluate('projectorLayer.parentNode===ui&&Number(getComputedStyle(projectorLayer).zIndex)>(parseInt(getComputedStyle(ui.deck.stage).zIndex)||0)'));
  assert.ok(await play.evaluate(scope+".checkVisibility({visibilityProperty:true})"));
  await play.shot(aft?'behind':'ahead');
  await play.waitFor("projectorOnline()&&!projectorIgnition()&&!!projectorSample&&!" + scope,5000);
 }
 if(portrait){
  await play.stage(()=>{p.projectorIntegrity=.01;damageProjector(.1)});
  await play.waitFor(scope);
  await play.clickSelector('.console-bearing');
  await play.waitFor("flight.consolePage==='Target'");
  return play.assertNoErrors();
 }
 await play.stage(()=>{p.projectorIntegrity=.01;damageProjector(.1)});
 await play.waitFor(scope);
 await play.tap('F5');
 await play.waitFor("flight.view!=='cockpit'&&!"+scope);
 await play.tap('F5');
 await play.waitFor("flight.view==='cockpit'&&!!"+scope);
 play.assertNoErrors();
}
