// Stage station rooms and scenes and capture how each names the next step.
//   node scripts/play-driver.mjs --scenario scripts/play/port-tour.mjs --output /tmp/ports
export const name='port-tour';
const at=(slot,chapter,step,tab)=>`p=newPilot('${slot}');{const s=allStory()[${chapter}].steps[${step}];Object.assign(p,{chapter:${chapter},system:s.system||allStory()[${chapter}].system,mission:{source:'story',index:${chapter},step:${step},n:0,system:s.system||allStory()[${chapter}].system}});p.port=s.targetName||s.port||'Hearth';spawnLocal();p.port=world.find(e=>['station','planet'].includes(e.kind)&&e.mission)?.name||obj()?.name||world.find(e=>e.kind==='planet').name;mode='station';stationPage('${tab}')}`;
const stops={
 free:"p=newPilot('free');spawnLocal();p.port=world.find(e=>e.kind==='planet').name;stationPage('concourse')",
 dispatch:"p=newPilot('free');spawnLocal();p.port=world.find(e=>e.kind==='planet').name;stationPage('dispatch')",
 bar:"p=newPilot('free');spawnLocal();p.port=world.find(e=>e.kind==='planet').name;stationPage('bar')",
 arrive:at('classic',2,0,'concourse'),
 pub:at('classic',2,0,'bar'),
 leave:at('classic',2,1,'concourse'),
 register:at('register',1,1,'concourse'),
 scene:"p=newPilot('classic');startMission('story',0)",
 offer:"p=newPilot('classic');p.chapter=1;spawnLocal();p.port=world.find(e=>e.kind==='planet').name;stationPage('concourse')"
};
export default async function portTour(play){
 await play.freeFlight();
 for(const key of process.env.TOUR?.split(',')||Object.keys(stops)){
  try{await play.evaluate(stops[key]+';true')}catch(e){play.note(key+' '+String(e).slice(0,200));continue}
  await play.evaluate(`document.querySelector('#ui').dataset.taskTouch='${process.env.ROOK_TOUCH==='1'}';true`);
  await play.wait(1200);
  play.note(key+' '+JSON.stringify(await play.evaluate(`({mode,page,tab:lastPortTab,port:p.port,guide:document.querySelector('.port-order')?.innerText,primary:[...document.querySelectorAll('.primary')].filter(b=>b.offsetParent).map(b=>b.innerText)})`)));
  await play.shot(key);
  // Enter must do what the header says when the page has no button of its own.
  if(['free','leave'].includes(key)&&!process.env.ROOK_TOUCH){
   await play.tap('Enter');
   await play.waitFor(key==='free'?"lastPortTab==='dispatch'":"mode!=='station'",6000);
  }
 }
 play.assertNoErrors();
}
