// Set up a fresh pilot in each surface berth. Use the actual slot and Launch
// buttons, then observe the unskipped lift through return of manual control.
import assert from 'node:assert/strict';
export default async function surfaceLaunch(play){
 const read=play.evaluate;
 for(const [port,key] of [['Stuttgart','quay'],['Baden-Baden','resort']]){
  const pilot=await read("newPilot('free')");
  await play.loadSave({...pilot,system:'Stuttgart',port,copperfieldSurvey:1,copperfieldBerths:1});
  assert.ok(await read('hasCopperfieldLanding(dockVista.port)'),port);
  await play.waitFor("!!dockVista?.camera.atmosphere",12000);
  await play.clickSelector('[data-action="launch"]');
  await play.waitFor("mode==='approach'&&flight.sequence?.surfaceAge!=null",18000);
  const duration=await read('surfacePadDuration(flight.sequence)');
  const check=async tag=>{
   const sample=await read(`[mode,flight.view,flight.sequence?.surfaceAge,flight.sequence?.t,
    simTime-flight.projectorLaunchAt,projectorIgnition()?.labels,projectorLayer?.isConnected,
    projectorLayer?.hidden,document.querySelector('#transitionCover')?.style.opacity,overlay.style.display]`);
   play.note(JSON.stringify(sample));
   assert.equal(sample[1],'cockpit');
   assert.deepEqual(sample.slice(6),[true,false,'0','block']);
   await play.shot(key+'-'+tag);
  };
  for(const [time,tag] of [[.08,'seat'],[.75,'power'],[1.34,'lift'],[3.1,'raster'],[5.35,'climb'],[duration-1.84,'cloud']]){
   await play.waitFor('flight.sequence.surfaceAge>='+time,15000);
   await check(tag);
  }
  await play.waitFor("flight.sequence?.surfaceAge==null&&flight.sequence?.t>.4",10000);
  assert.ok(await read('projectorIgnition()===null'));
  assert.ok(await read('flight.sequence.launchDelay===0&&shutterOpening(flight.sequence.port)===1&&flight.speed>35&&V.dot(flight.vel,flight.direction[2])>35'));
  await check('ring');
  await play.waitFor("mode==='flight'",15000);await play.wait(450);
  await check('flight');
 }
 play.assertNoErrors();
}
