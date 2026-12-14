// A Long Measure departure, ambush or queued jump from the chapter-six driver.
import assert from 'node:assert/strict';
export default async function review(play){
 const read=play.evaluate;
 const press=async selector=>{
  const b='document.querySelector('+JSON.stringify(selector)+')';
  await play.waitFor('!!'+b+'&&'+b+'.offsetWidth>0&&!'+b+'.disabled',3500);
  await read(b+'.scrollIntoView({block:"nearest",behavior:"instant"});true');
  await play.wait(100);
  const [x,y,hit]=await read(`(()=>{const b=${b},r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
   return [x,y,b.contains(document.elementFromPoint(x,y))]})()`);
  assert.ok(hit,'Cannot reach '+selector+' at '+x+','+y);
  if(process.env.TAP)await play.touch(x,y);else await play.click(x,y);
  await play.wait(160);
 };
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor('longMeasureWatch()&&ui.deck?.convoy',5000);
 const openRoster=async()=>{
  if(await read('!!ui.deck.convoy.offsetWidth'))return press('.deck-convoy');
  await press('.console-open');await press('[data-action="console:Nav"]');
  await press('.flight-console [data-action="flightcmd:convoy"]');
 };
 await play.shot('flight');
 const queued=await read('!!flight.gateQueued');
 await openRoster();
 await play.waitFor("flight.sensorBand==='Convoy'&&flight.consolePage==='Returns'");
 await play.shot('roster');
 const rows=await read("Array.from(document.querySelectorAll('.live-returns button'),b=>getE(+b.dataset.action.split(':')[1]).bellRole)");
 const expected=await read("['quill','pike0','pike1','pike2'].filter(role=>sensorVisible(bellShip(role)))");
 assert.deepEqual(rows,expected);
 assert.ok(await read('(()=>{const list=document.querySelector(".live-returns");return list.scrollHeight<=list.clientHeight+1&&list.scrollWidth<=list.clientWidth+1})()'),'Convoy list cropped');
 const previous=await read('[flight.auto,flight.autoMode,objectiveId]');
 const id=await read("bellShip('quill').id");
 await press('[data-action="livereturn:'+id+'"]');
 assert.equal(await read("target()?.id"),id);
 assert.deepEqual(await read('[flight.auto,flight.autoMode,objectiveId]'),previous);
 assert.match(await read('sensorReadout()'),/HULL [0-9]+%/);
 await play.shot('selected');
 if(queued){
  assert.ok(await read("flight.gateQueued&&document.querySelector('[data-action=\"flightcmd:convoywing\"]').disabled"));
 }else{
  await press('[data-action="flightcmd:convoywing"]');
  await play.waitFor("!flight.consolePage&&flight.auto===bellShip('quill').id&&flight.autoMode==='formation'",2000);
  await play.shot('formed');
  await openRoster();
  const release='[data-action="flightcmd:convoywing"][aria-pressed="true"]';
  assert.equal(await read(`document.querySelector('${release}')?.textContent`),'Break away');
  await press(release);
  await play.waitFor("!flight.consolePage&&!flight.auto&&currentManeuver()==='manual'",2000);
  assert.equal(await read("target()?.id"),id);
  await play.shot('released');
 }
 play.assertNoErrors();
}
