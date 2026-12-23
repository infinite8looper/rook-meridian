// A freighter, two legitimate trades and the Broken Oath introduction.
// Set AMBER_PILOT to a previous checkpoint to continue with the same ledger.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {paperControl} from './kez-ticket.mjs';

export const name='amber-route';
export default async function amberRoute(play){
 const {pilot}=JSON.parse(await readFile(process.env.AMBER_PILOT,'utf8'));
 assert.ok(pilot.slot==='classic'&&pilot.chapter===13&&pilot.pardonGranted&&!pilot.mission);
 const read=play.evaluate,press=paperControl(play);
 const click=async action=>{
  if(process.env.TAP)return press(action);
  const selector='[data-action="'+action+'"]';
  await play.waitFor('!!document.querySelector('+JSON.stringify(selector)+')',5000);
  await play.clickSelector(selector);await play.wait(450);
 };
 const checkpoint=async label=>{
  const file=await play.shot(label);
  const pilot=JSON.parse(await read("localStorage.getItem(slotKey('classic'))"));
  await writeFile(file.replace(/\.png$/,'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
  play.note(JSON.stringify([label,pilot.credits,pilot.system,pilot.port,pilot.rep['Liberty Rogues']]));
 };
 const ready=()=>play.waitFor("mode==='flight'&&!transit&&!warp&&!flight.sequence",45000);
 const go=async(name,gate=false)=>{
  if(await read("mode==='station'"))await click('launch');
  await ready();
  const system=await read('p.system');
  const contact=gate?(gate==='hole'?"e.kind==='hole'&&e.destination":"e.kind==='gate'&&e.destination"):"e.name";
  const id=await read('world.find(e=>'+contact+'==='+JSON.stringify(name)+')?.id');
  assert.ok(id,'No contact for '+name);
  const label=system+'-to-'+name;
  const directory=async open=>{
   if(await read("document.querySelector('#chartDirectory').open")!==open){
    if(process.env.TAP){
     const [x,y,hit]=await read(`(()=>{
      const s=document.querySelector('#chartDirectory summary');
      s.scrollIntoView({block:'nearest',behavior:'instant'});
      const r=s.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      return [x,y,s.contains(document.elementFromPoint(x,y))];
     })()`);
     assert.ok(hit,'Cannot reach the chart directory');await play.touch(x,y);
    }else await play.clickSelector('#chartDirectory summary');
    await play.wait(300);
   }
  };
  const route=async suffix=>{
   if(process.env.TAP){
    if(!await read('flight.consolePage'))await click('console:Helm');
    await click('console:Ship');await click('flightcmd:KeyM');
   }else await play.tap('KeyM');
   await play.waitFor("page==='map'");
   if(process.env.AMBER_MAP_ONLY){
    await click('navlevel:sector');await play.shot(label+'-sector');
   }
   await click('navlevel:local');
   if(process.env.TAP)await play.shot(label+'-map');
   if(process.env.TURN_MAP){
    const [x,y]=await read("(()=>{const r=document.querySelector('#chart').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()");
    const before=await read('[chart.selected,chart.offset]');
    await play.touchDown(x,y);await play.touchMove(x+46,y-17);
    await play.waitFor("!!document.querySelector('#chart').style.transform");
    await play.phoneScreen(play.height,play.width);
    await play.waitFor('turningPhone');await play.touchUp();
    await play.phoneScreen(play.width,play.height,true);
    await play.waitFor('!turningPhone');await play.wait(300);
    await play.shot(label+'-turned');
    assert.deepEqual(await read('[chart.selected,chart.offset]'),before);
    assert.equal(await read("document.querySelector('#chart').style.transform"),'');
    await play.touchDrag(x,y,x+40,y+11);
    await play.waitFor('Math.abs(chart.offset[0]-40)<1');
    await click('navzoom:reset');
    const labelPoint=await read(`(()=>{
     const node=projectedNodes.find(n=>n.e.id===${id}),b=node.labelBox;
     const frame=document.querySelector('#chart').getBoundingClientRect();
     return b&&[frame.left+(b[0]+b[2])/2,frame.top+(b[1]+b[3])/2];
    })()`);
    assert.ok(labelPoint,'Missing destination label');
    await play.touch(...labelPoint);
    await play.waitFor('chart.selected==='+id);
   }
   await directory(true);await click('navcontact:'+id);await directory(false);
   await play.shot(label+suffix);
   if(process.env.AMBER_MAP_ONLY){
    const missing=await read(`[...ui.querySelectorAll('.chartTools button,.chartlegend button,.navside>h2,.navside>.actions button')].filter(e=>{
     const r=e.getBoundingClientRect(),x=r.x+r.width/2;
     return (e.matches('button')&&(r.width<44||r.height<44))||
      ![r.top+2,r.bottom-2].every(y=>e.contains(document.elementFromPoint(x,y)));
    }).map(e=>e.dataset.action||e.textContent)`);
    assert.deepEqual(missing,[]);
   }
   await click('lanedock:'+id);
   await play.waitFor("mode==='flight'");
  };
  await route('-chart');
  if(process.env.AMBER_MAP_ONLY)return;
  if(process.env.AMBER_MAIL&&system==='New York'&&name==='Texas'){
   const choice=process.env.AMBER_MAIL;
   assert.ok(['crew','quiet'].includes(choice));
   await play.waitFor("p.swimSchool?.mail==='new'",90000);
   const course=await read("[flight.auto,flight.autoMode,flight.localCourse?.destination??null]");
   assert.ok(course[0]&&(course[2]??course[0])===id);
   const range=await read("dist(flight.pos,getE(flight.auto).pos)");
   await play.shot('mail-call');
   await click('console:Helm');await click('console:Nav');await click('console:School');
   await play.shot('question');await click('swim:'+choice);
   assert.equal(await read('p.swimSchool.mail'),choice);
   await checkpoint('reply');await click('console:close');
   assert.deepEqual(await read("[flight.auto,flight.autoMode,flight.localCourse?.destination??null]"),course);
   assert.ok(await read("dist(flight.pos,getE(flight.auto).pos)")<range);
   if(process.env.AMBER_MAIL_ONLY==='1')return;
  }
  let released=0;
  for(let t=0;t<155;t++){
   const s=await read(`[mode,p.system,p.port,Math.round(p.hull),flight.autoMode,target()?.name,target()?Math.round(dist(flight.pos,target().pos)):null,
    transit?.lane?'lane':transit?'transit':flight.auto?'steering':flight.sequence||warp?'sequence':'manual',Math.round(flight.speed),
    getE(${id})?Math.round(dist(flight.pos,getE(${id}).pos)):null]`);
   if(!(t%2))play.note(JSON.stringify(s));
   if(gate&&s[1]!==system){assert.equal(s[1],name);await ready();await checkpoint(label+'-crossed');return}
   if(s[0]==='station'){assert.equal(s[2],name);await play.wait(1400);await checkpoint(label+'-berth');return}
   assert.ok(['flight','approach'].includes(s[0]),'Flight interrupted '+s);
   if(s[0]==='flight'&&s[7]==='manual'&&t>0){
    await play.shot(label+'-released-'+(++released));
    play.note(await read('JSON.stringify({last:p.transmissions?.slice(-2),radio:radio?.text,course:flight.localCourse,position:flight.pos})'));
    assert.ok(released<=2&&process.env.AMBER_REPLOT==='1','Course ended before arrival at '+name);
    await route('-replotted-'+released);
   }
   if(t===4)await play.shot(label+'-en-route');
   await play.wait(5000);
  }
  assert.fail('No arrival at '+name);
 };
 const trade=async(good,selling,price,label,count=219)=>{
  const i=await read("U.goods.findIndex(g=>g.name==="+JSON.stringify(good)+")");
  const start=await read('p.credits');
  await click('dock:market');await click(selling?'stock:hold':'stock:dealer');
  await click('pickware:'+i);await click('lot:max');
  assert.equal(await read('counter.qty'),count);
  await play.shot(label+'-price');await click('transact');
  assert.equal(await read('p.credits'),start+(selling?1:-1)*count*price);
  assert.equal(await read('load()'),selling?0:count);
  await checkpoint(label);
 };
 await play.loadSave(pilot);
 if(process.env.AMBER_RETURN==='pell'){
  // Buy the two surveys in order. The second appears only once the
  // broker has covered the adjacent system. Resume from any crossing.
  if(!await read("chartedPath(p.system,'Omicron Theta').length")){
   await press('dock:bar');
   for(const system of ['Sigma-17','Omicron Theta']){
    const name=JSON.stringify(system);
    if(await read("chartedPath(p.system,"+name+").length"))continue;
    if(await read("!!document.querySelector('.quiet-survey:not([open])')"))await play.clickSelector('.quiet-survey summary');
    const cost=await read("p.credits-chartPrice("+name+")");
    await press('buychart:'+encodeURIComponent(system));
    assert.equal(await read('p.credits'),cost);
    await checkpoint(system+'-survey');
   }
  }
  const itinerary=await read(`chartedPath(p.system,'Omicron Theta').map((stop,i,path)=>[stop,
   i&&PassageDetails[passageKey(path[i-1],stop)].physical==='hole'?'hole':true])`);
  assert.ok(itinerary.length);
  for(const [stop,kind] of itinerary.slice(1)){
   await go(stop,kind);
   if(process.env.AMBER_MAP_ONLY||stop===process.env.AMBER_UNTIL){play.assertNoErrors();return}
  }
  if(!await read("p.port==='Freeport 9'"))await go('Freeport 9');
  await press('dock:bar');await press('talkresident:ew0401_fix_bartender');await press('glass:ask');
  assert.ok(await read("ordersAtBar()&&orderStage()==='offer'"));
  await checkpoint('pell');play.assertNoErrors();return;
 }
 // A pardoned pilot may never have met the siblings. Start at Hearth
 // or resume a crossing receipt and earn the Cedar survey independently.
 if(process.env.AMBER_RETURN==='cedar'){
  const path=['New York','Colorado','Kepler'],i=path.indexOf(pilot.system);
  assert.ok(i>=0);
  for(const dest of path.slice(i+1))await go(dest,true);
  if(!await read("p.port==='Ames Research Station'"))await go('Ames Research Station');
  assert.deepEqual(await read('[p.yardSlip,p.credits,p.cargo]'),[pilot.yardSlip,pilot.credits,pilot.cargo]);
  await checkpoint('cedar-survey');play.assertNoErrors();return;
 }
 if(process.env.AMBER_COAT){
  const {borrowedCoat}=await import('./borrowed-coat.mjs');
  return borrowedCoat({play,click,read,checkpoint,go});
 }
 if(['min','dev','nel'].includes(process.env.AMBER_RETURN)){
  const id=process.env.AMBER_RETURN;
  const {visitAnchorEmployer}=await import('./anchor-contract.mjs');
  assert.equal(pilot.residentHistory?.Curacao?.[id]?.missionResult,'success');
  if(pilot.port!=='Curacao')await go('Curacao');
  return visitAnchorEmployer(play,id);
 }
 if(process.env.AMBER_RETURN==='padra'){
  const {visitPadra}=await import('./sable-contract.mjs');
  assert.equal(pilot.residentHistory?.['Padua Base']?.pad?.missionResult,'success');
  if(pilot.port!=='Padua Base')await go('Padua Base');
  return visitPadra(play);
 }
 if(process.env.AMBER_RETURN==='cylinder'){
  const {nightCylinder}=await import('./night-cylinder.mjs');
  if(await read("cylinderState()?.stage==='carry'")&&process.env.CYLINDER_FLY==='1'){
   if(await read("p.system==='Kepler'"))await go('Galileo','hole');
   if(!await read("p.port==='Padua Base'"))await go('Padua Base');
  }
  return nightCylinder({play,read,click,checkpoint});
 }
 if(process.env.AMBER_KNOCK){
  const {throughFloor}=await import('./through-the-floor.mjs');
  return throughFloor({play,click,read,checkpoint,go});
 }
 // Return to the siblings' parts counter on the same earned history. Leave
 // the hold and credits alone so this receipt can start Orla's survey.
 if(process.env.AMBER_RETURN==='siblings'){
  assert.ok(pilot.sornCall?.done&&pilot.sornCall.reply);
  assert.ok(['Galileo','Kepler'].includes(pilot.system));
  if(pilot.system==='Galileo')await go('Kepler','hole');
  if(!await read("p.port==='Ames Research Station'"))await go('Ames Research Station');
  assert.deepEqual(await read('[p.sornCall,p.yardSlip,p.credits,p.cargo]'),
   [pilot.sornCall,pilot.yardSlip,pilot.credits,pilot.cargo]);
  await checkpoint('cedar-family');
  play.assertNoErrors();return;
 }
 // AMBER_RETURN=aster starts at Sable Anchor or resumes any return receipt.
 // The night lesson can change how many engine components the pilot can buy.
 if(process.env.AMBER_RETURN==='aster'){
  const started=Date.now(),path=['Kepler','Colorado','New York','Magellan'];
  const at=port=>read('p.port==='+JSON.stringify(port));
  const count=()=>read("p.cargo['Engine Components']||0");
  assert.ok(!pilot.swimSchool||pilot.swimSchool.crossed,'Finish the pool lesson before reporting back');
  if(pilot.system==='Galileo'){
   assert.ok(await at('Padua Base'));
   if(!pilot.charted?.Kepler&&!pilot.visited.includes('Kepler')){
    const before=await read('p.credits');
    await click('dock:bar');
    await read(`document.querySelector('[data-action="buychart:Kepler"]').scrollIntoView({block:'center'})`);
    await play.wait(250);await play.shot('aster-quote');
    await click('buychart:Kepler');
    assert.equal(await read('p.credits'),before-700);
    assert.ok(await read("p.charted.Kepler&&locationKnown(world.find(e=>e.kind==='hole'&&e.destination==='Kepler'))"));
    await checkpoint('aster-survey');
   }
   await go('Kepler','hole');
  }
  if(await read("p.system==='Kepler'")&&!await count()){
   if(!await at('Ames Research Station'))await go('Ames Research Station');
   const units=await read("Math.min(holdSize()-load(),Math.floor(p.credits/525))");
   assert.ok(units>0);
   await trade('Engine Components',false,525,'components',units);
  }
  const index=path.indexOf(await read('p.system'));
  assert.ok(index>=0,'Off the return route through Aster');
  for(const system of path.slice(index+1)){
   assert.ok(await count());
   await go(system,true);
   // For a timed run, reserve eleven minutes for Red Mesa, Meridian and
   // Wayfarer. The crossing save is itself a valid AMBER_PILOT.
   if(system==='Colorado'&&process.env.AMBER_TIMED==='1'&&Date.now()-started>540000){
    play.note('Resume from Kepler-to-Colorado-crossed.json');
    play.assertNoErrors();return;
   }
  }
  if(!await at('Freeport 4'))await go('Freeport 4');
  const units=await count();
  if(units)await trade('Engine Components',true,1350,'returned',units);
  const balance=await read('p.credits');
  if(pilot.swimSchool&&!pilot.swimSchool.told){
   await click('dock:bar');await play.shot('ora-question');await click('swim:tell');
   assert.ok(await read('p.swimSchool.told'));
   await checkpoint('ora-reply');
  }
  await click('pause');await click('home');await click('campaigns');await click('slot:classic');
  assert.ok(await at('Freeport 4'));
  assert.equal(await read('p.credits'),balance);
  assert.equal(await count(),0);
  if(pilot.swimSchool){
   await click('dock:bar');
   const response=pilot.swimSchool.class==='night'?'second lesson':'very small letters';
   assert.ok(await read('p.swimSchool.told&&ui.innerText.includes('+JSON.stringify(response)+')'));
  }
  await checkpoint('slate-return');play.assertNoErrors();return;
 }
 // Each passage checkpoint keeps its actual freight. The cargo distinguishes
 // the two directions at Meridian and Cinder Reach after a Continue.
 if(process.env.AMBER_ONWARD==='1'){
  const lesson=process.env.AMBER_LESSON;
  if(lesson)assert.ok(['night','open'].includes(lesson));
  assert.ok(await read("ship().name==='Kestrel Expedition'&&ship().mooring==='medium'"));
  assert.equal(await read("factionStanding('Liberty Rogues')"),60);
  const at=place=>read('p.port==='+JSON.stringify(place));
  const carrying=good=>read('(p.cargo['+JSON.stringify(good)+']||0)>0');
  if(process.env.AMBER_MAIL_ONLY==='1'){
   assert.ok(process.env.AMBER_MAIL&&pilot.system==='New York'&&await carrying('Water'));
   await go('Texas',true);play.assertNoErrors();return;
  }
  const via=async(path,port)=>{
   const i=path.indexOf(await read('p.system'));
   assert.ok(i!==-1,'Off the route to '+port);
   for(const next of path.slice(i+1))await go(next,true);
   if(!await at(port))await go(port);
  };
  if(lesson&&await at('Freeport 4')&&!pilot.swimSchool){
   await click('dock:bar');await play.shot('ora');await click('swim:address');
   await checkpoint('water-run');
   await click('log');await play.shot('school-log');await click('back');
  }
  if(await at('Freeport 4')&&!await carrying('Water'))await trade('Water',false,18,'slate-water');
  if(await carrying('Water')){
   await via(['Magellan','New York','Texas','Hudson'],'Dawson Base');
   await trade('Water',true,120,'indigo');
  }
  if(lesson&&await at('Dawson Base')&&!await read('p.swimSchool?.class')){
   await click('dock:bar');await play.shot('instructor');
   await click('swim:'+lesson);await checkpoint('booked');
  }
  if(await at('Dawson Base')&&!await carrying('Diamonds'))await trade('Diamonds',false,704,'diamonds',68);
  if(await carrying('Diamonds')){
   await via(['Hudson','Texas','New York'],'Manhattan');
   await trade('Diamonds',true,990,'hearth',68);
  }
  if(await at('Manhattan')&&!await carrying('Consumer Goods'))await trade('Consumer Goods',false,66,'goods');
  if(await carrying('Consumer Goods')){
   await via(['New York','Colorado','Galileo'],'Padua Base');
   await trade('Consumer Goods',true,198,'sable');
  }
  if(lesson){
   await click('dock:bar');await play.shot('relay');
   if(await read("!!document.querySelector('.manual-reel:not([open])')"))await play.clickSelector('.manual-reel summary');
   while(await read("swimDesk()==='line'")){
    const i=await read('p.swimSchool.stroke');
    const tugs=parseInt(await read('document.querySelector(".swim-relay b").textContent'));
    if(!i){await click('swim:0/0');await play.shot('retry')}
    await click('swim:'+i+'/'+(tugs-2));
    assert.equal(await read('p.swimSchool.stroke'),i+1);
    if(i===2){
     await checkpoint('midway');await click('pause');await click('home');await click('campaigns');await click('slot:classic');await click('dock:bar');
     assert.equal(await read('p.swimSchool.stroke'),3);
    }
   }
   assert.equal(await read('swimDesk()'),'finish');await checkpoint('first-length');
  }
  await click('pause');await click('home');await click('campaigns');await click('slot:classic');
  assert.ok(await at('Padua Base'));
  const shared=await read("p.swimSchool?.mail==='crew'");
  assert.equal(await read('p.credits'),96365-(lesson==='night'?(shared?60:120):0));
  assert.equal(await read("factionStanding('Liberty Rogues')"),60);
  await checkpoint('lens-reach');play.assertNoErrors();return;
 }
 if(pilot.port==='Manhattan'){
  if(await read("ship().name==='Lintel'")){
   assert.equal(await read('p.credits'),72707);
   await click('dock:ships');await click('pickware:42');await play.shot('kestrel');
   await click('transact');await play.shot('trade-in');await click('exchangecomplete');
   assert.equal(await read('p.credits'),72707);
   await checkpoint('freighter');
  }
  assert.ok(await read("holdSize()===219&&ship().mooring==='medium'"));
  if(!await read('load()'))await trade('Water',false,15,'water');
 }
 if(await read("p.system==='New York'")){
  if(await read('p.cargo.Water')&&!await read("p.port==='Fort Bush'"))await go('Fort Bush');
  if(await read("p.port==='Fort Bush'")){
   if(await read('p.cargo.Water'))await trade('Water',true,21,'juniper');
   if(!await read('load()'))await trade('Mining Machinery',false,300,'machines');
  }
  assert.equal(await read('p.credits'),8321);
  await go('Magellan',true);
 }
 assert.equal(await read('p.system'),'Magellan');
 if(!await read('p.port'))await go('Freeport 4');
 assert.equal(await read('p.port'),'Freeport 4');
 if(await read("p.cargo['Mining Machinery']"))await trade('Mining Machinery',true,650,'slate');
 if(await read("factionStanding('Liberty Rogues')")<60){
  assert.equal(await read('p.credits'),150671);
  await click('dock:bar');
  const broker='reconcile:Liberty%20Rogues';
  const summary='details:has([data-action="'+broker+'"]) summary';
  await play.clickSelector(summary);await play.wait(300);
  await read(`document.querySelector('[data-action="${broker}"]').scrollIntoView({block:'center'})`);
  await play.wait(250);await play.shot('broker');
  await click(broker);await checkpoint('introduction');
 }
 await click('pause');await click('home');await click('campaigns');await click('slot:classic');
 assert.equal(await read('p.credits'),25671);
 assert.equal(await read("factionStanding('Liberty Rogues')"),60);
 await checkpoint('friendly');play.assertNoErrors();
}
