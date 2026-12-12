// Docked story review. --fly also runs the travel legs. Every decision goes
// through the visible control, including the campaign picker on cold reload.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {giveShip} from './staging.mjs';
import {startChrome,startServer,Tab} from '../menu-walk/browser.mjs';

const {values:{build,out,fly,replacement,watch}}=parseArgs({options:{watch:{type:'boolean'},replacement:{type:'boolean'},fly:{type:'boolean'},build:{type:'string',default:'dist'},out:{type:'string',default:'dist/review/second-copy'}}});
const version=(await readFile(path.join(build,'index.html'),'utf8')).match(/rook-meridian\.js\?v=([a-f0-9]+)/)?.[1];
assert.ok(version,'Use a compiled game build');
assert.ok(!watch||replacement,'Use --watch with --replacement');
await mkdir(out,{recursive:true});
const server=await startServer(path.resolve(build),35963);
// List only frames captured by this run, even if the output folder was used before.
const shots=new Map();
const descriptions={
 rescue:'Foundry rescue beacon',relayed:'The first fix',paired:'The drift line',
 alongside:'Listening at the stern',holding:'Holding at the bow',
 letter:'The letter on Hearth',envelope:'A number left with the barman',signal:'Orrel checks the duty book',
 register:'The civilian register at Waystation Nine',transfer:'The two Larch registrations',
 'wrong-hull':'The older hull',drawer:'The three tallies',short:'The loose freight alone',
 receipt:'The crew’s receipt after a cold Continue',yard:'The family’s request',
 file:'The public correction',seal:'The sealed copy',test:'Instructions at the tow',
 open:'An early release attempt',isolated:'The return lamp on its own',locked:'Both latches tested',answer:'The signed receipt'
};
async function reviewPage(){
 const ordered=Object.keys(descriptions).filter(name=>shots.has(name)).map(name=>[name,shots.get(name)]);
 const links=ordered.map(([name])=>'<a href="#'+name+'">'+descriptions[name]+'</a>').join('');
 const sections=ordered.map(([name,frames])=>'<section id="'+name+'"><h2>'+descriptions[name]+'</h2><div>'+
  frames.map(({width,file})=>'<figure><figcaption>'+(width===1366?'Sable Passage · Both ships arrived · Service route':'Sable Passage · Larch lost · Civilian route')+
   '</figcaption><a href="'+file+'"><img loading="lazy" alt="'+descriptions[name]+' at '+width+' pixels" src="'+file+'"></a></figure>').join('')+
  '</div><a href="#top">All scenes ↑</a></section>').join('');
 await writeFile(path.join(out,'index.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>The Second Copy · Rook Meridian</title>
 <style>
 body{margin:auto;max-width:1540px;padding:3vw;color:#e6f1ef;background:#081319;font:16px/1.55 system-ui}
 h1,h2{line-height:1.15} header,section{padding:1em 0 2em;border-bottom:1px solid #355051}
 p{max-width:75ch} nav{display:flex;flex-wrap:wrap;gap:.4em 1.3em} a{color:#a0dcca}
 div{display:flex;gap:2vw;align-items:flex-start}figure{margin:0;max-width:100%}img{width:auto;max-width:100%;max-height:80vh}
 figcaption{color:#f3bf7f;margin:.4em 0} @media(max-width:780px){div{display:block}}
 </style><header id="top">ROOK MERIDIAN · BUILD ${version}<h1>The Second Copy</h1>
 <p>Chrome captured two pilot histories. ${fly?'The pilot histories and starting equipment were staged. The ship flew the route with accelerated simulation.':'The pilot histories and port arrivals were staged.'} ${replacement?'The first convoy breakup and nearby player position were staged. Each pilot relayed the stern beacon. One also sent the bow fix. Their outcomes differ in Sable Passage.':''} ${watch?'The pilot was repositioned to photograph the tender at each stop. The search ran at normal speed.':''}</p>
 <p>Choose a scene, then open any frame at full resolution. Use the scene title and route when giving feedback.</p>
 <nav>${links}</nav></header>${sections}</html>`);
}
let chrome;
try{
 chrome=await startChrome(server.port+1,process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
 for(const [width,height,both] of [[1366,768,true],[390,844,false]]){
  const tab=await Tab.open(chrome.endpoint,30000),history=[];
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width===390});
  if(width===390)await tab.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  const ev=s=>tab.evaluate(s);
  const waitHome=()=>tab.waitFor("document.readyState==='complete'&&typeof mode!=='undefined'&&mode==='home'",20000);
  await tab.send('Page.navigate',{url:server.url});await waitHome();
  async function click(action){
   const point=await ev(`(async()=>{
    const buttons=[...document.querySelectorAll('[data-action="${action}"]')].filter(el=>el.getClientRects().length);
    const b=buttons.find(el=>el.classList.contains('console-sensor'))||buttons[0];
    if(!b||b.disabled)return;
    b.scrollIntoView({block:'center',behavior:'instant'});
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const {left,top,width,height}=b.getBoundingClientRect(),x=left+width/2,y=top+height/2;
    if(!b.contains(document.elementFromPoint(x,y)))return;
    return [x,y];
   })()`);
   assert.ok(point,'Unreachable button '+action+' at '+width);
   if(width===390){
    const [x,y]=point;
    await tab.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await tab.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else await tab.clickAt(...point);
   if(action==='dock:bar'){
    await tab.waitFor("mode==='station'&&lastPortTab==='bar'&&document.querySelector('.green-copy')!==null",5000);
    await ev(`(async()=>{
     const urls=[...getComputedStyle(backdrop).backgroundImage.matchAll(/url[(]"([^"]+)"[)]/g)];
     await Promise.all(urls.map(([,url])=>{const image=new Image();image.src=url;return image.decode()}));
     await document.fonts.ready;
     await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    })()`);
   }
   history.push([action,await ev('[p?.port,p?.secondCopy?.step,lastPortTab]')]);
  }
  const snapshot=async name=>{
   const file=width+'-'+name+'.png';
   if(!shots.has(name))shots.set(name,[]);
   const frames=shots.get(name);
   if(frames.some(frame=>frame.width===width))return;
   frames.push({width,file});
   const card=await ev(`document.querySelector('.green-copy')?.getBoundingClientRect().right`);
   if(card)assert.ok(card<=width+1,'card overflow');
   const shot=await tab.send('Page.captureScreenshot',{format:'png'});
   await writeFile(path.join(out,file),Buffer.from(shot.data,'base64'));
  };
  const travel=async(system,port)=>{
   const report=()=>ev(`[mode,p.system,p.port,flight.portRequest?.kind||flight.sequence?.kind,target()?.name,Math.round(p.hull),flight.autoMode,flight.speed|0,simTime]`);
   await click('copycourse');
   assert.ok(await ev('p.launchTarget'),'missing launch target');
   await click('launch');
   const start=await ev('simTime');
   for(let i=0;i<40;i++){
    const status=await report();
    if(status[0]==='flight')break;
    if(status[0]==='station'&&!status[3])throw Error('Launch failed '+JSON.stringify(status));
    await ev("for(let j=0;j<60&&mode!=='flight';j++){if(mode==='approach')approachFrame(1/30);else if(mode==='station')updatePortDeparture(1/30)}");
   }
   for(let leg=0;leg<3;leg++){
    // The destination system is loaded midway through a gate passage.
    // Inputs are unavailable until the receiving lock returns control.
    await ev("for(let i=0;i<3600&&mode==='flight'&&transit;i++)updateFlight(1/120)");
    assert.ok(await ev("mode==='flight'&&!transit&&!warp&&!flight.sequence"),'Waiting for flight control');
    const from=await report();console.log('F3',from);
    assert.equal(from[0],'flight');
    assert.ok(await ev(`target()?.name==='${port}'||target()?.destination==='${system}'`),'unexpected target '+JSON.stringify(from));
    await tab.key('F3');
    assert.ok(await ev("!!(flight.auto||transit||flight.sequence||flight.portRequest)"),'Dock order declined at '+from[4]);
    for(let tick=0;tick<80;tick++){
     await ev(`for(let j=0;j<1200&&p.system==='${from[1]}'&&(mode==='flight'||mode==='approach');j++){
      if(mode==='flight')updateFlight(1/120);else approachFrame(1/120);
     }`);
     const state=await report();
     if(state[1]!==from[1]||state[0]==='station')break;
     if(state[0]!=='flight'&&state[0]!=='approach')throw Error('Flight interrupted '+JSON.stringify(state));
     if(tick%10===9)console.log('underway',state);
    }
    const end=await report();history.push(['F3',from,end]);
    if(end[0]==='station'){
     assert.equal(end[2],port);
     console.log('Berthed',port,(end[8]-start).toFixed(2),'flight seconds');
     return;
    }
    assert.notEqual(end[1],from[1],'No transfer '+JSON.stringify(end));
   }
   throw Error('No berth at '+port);
  };
  const visit=async(system,port)=>{
   if(fly&&port!=='Manhattan')await travel(system,port);
   else await ev(`p.system='${system}';p.port='${port}';spawnLocal();stationPage('concourse');save()`);
   // The station becomes interactive before the physical docking fade has
   // lifted. Wait for the real compositor instead of saving a dark frame.
   await tab.waitFor("!document.getElementById('transitionCover')||Number(getComputedStyle(document.getElementById('transitionCover')).opacity)===0",5000);
   await click('dock:bar');
  };
  const send=async id=>{
   const step=await ev("p.secondCopy?.step||'letter'");
   if(!['yard','far'].includes(id)&&Object.hasOwn(descriptions,step))await snapshot(step);
   await click('copydesk:'+id);
   if(!['yard','far','near'].includes(id))assert.equal(await ev('p.secondCopy.letters.at(-1).key'),id);
  };
  if(replacement){
   await ev(`p=newPilot('classic');p.foundryReturnSurvey=1;
    p.mission={source:'story',index:0,step:4,n:0,system:p.system,foundryRevision:6};spawnLocal();enterFlight();
    const trailer=world.find(e=>e.freightSlot===2);
    trailer.vel=[0,0,0];igniteFoundryTransport(trailer);advanceFoundryBreakup(trailer,2.5);
    const stern=world.find(e=>e.foundryPart==='stern');
    flight.yaw=flight.roll=flight.pitch=flight.speed=flight.throttle=0;
    flight.pos=V.sub(stern.pos,V.mul(V.basis(0,0)[2],230));flight.vel=[0,0,0];focusId=stern.id;`);
   await tab.waitFor("document.querySelector('.sensor-primary')?.textContent==='Relay stern fix'",10000);
   if(width===390)await tab.waitFor("document.querySelector('.console-sensor')?.textContent==='Relay stern fix'",5000);
   await snapshot('rescue');
   await click('sensorcmd:KeyO');
   await tab.waitFor("foundryLarchLoss().fixes?.stern&&document.querySelector('.sensor-primary')?.textContent==='Target bow'",5000);
   await snapshot('relayed');
   if(both){
    await click('sensorcmd:KeyO');
    await tab.waitFor("target()?.foundryPart==='bow'&&document.querySelector('.sensor-primary')?.textContent==='Relay bow fix'",5000);
    await click('sensorcmd:KeyO');
    await tab.waitFor("foundryLarchLoss().fixes.bow&&document.querySelector('.sensor-primary')?.textContent==='Drift line sent'",5000);
    await snapshot('paired');
   }
   if(watch){
    await ev(`window.rescueStart=foundryLarchLoss().age;
     window.tender=()=>world.find(e=>e.searchFor==='USV Larch'&&!e.dead);
     window.search=()=>foundryLarchLoss()?.watch`);
    for(const [part,name] of [['stern','alongside'],['bow','holding']]){
     await tab.waitFor("tender()&&search()?.part==='"+part+"'&&search()?.alongside",50000);
     const elapsed=await ev('foundryLarchLoss().age-rescueStart');
     if(part==='bow')await tab.waitFor('search().checked.length===2',10000);
     await ev(`(()=>{
      const e=tender(),section=world.find(x=>x.foundryPart==='${part}');
      const side=V.unit(V.cross([0,1,0],V.sub(e.pos,section.pos)));
      const view=V.unit(V.add(V.mul(side,.52),[0,-.85,0]));
      const mid=V.mix(e.pos,section.pos,.60);
      flight.pos=V.sub(mid,V.mul(view,innerWidth<600?260:185));
      flight.yaw=Math.atan2(view[0],view[2]);flight.pitch=Math.asin(view[1])-.070;
      flight.direction=V.basis(flight.yaw,flight.pitch);
      focusId=e.id;
     })()`);
     console.log(width,part,'alongside',elapsed);
     await tab.waitFor("document.querySelector('.sensor-primary')?.textContent==='Hail rescue boat'",4000);
     if(width===390)await tab.waitFor("document.querySelector('.console-sensor')?.textContent==='Hail rescue boat'",4000);
     await click('sensorcmd:KeyP');
     await tab.waitFor("radio?.speaker===tender().name&&document.querySelector('#comms')?.textContent.includes(radio.line)",4000);
     assert.match(await ev('radio.line'),part==='bow'?/Both sections marked/:/stern section/);
     await ev('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
     await snapshot(name);
    }
    assert.equal(await ev('search().checked.join()'),'stern,bow');
   }
   await ev('window.rescueOrders=foundrySearchOrders()');
  }
  await ev(`p=newPilot('classic');Object.assign(p,{chapter:13,pardonGranted:true,orderContact:${both},
    passageArrival:'${both?'both':'leader'}',passageStatement:'${both?'read':'listen'}',wardReply:'iona',mission:null})`);
  await ev("p.visited=['New York','California']; Math.random=seeded('second copy review');spawnLocal()");
  if(replacement)await ev('p.foundrySearch=rescueOrders');
  if(fly)await giveShip({stage:(fn,...args)=>tab.call(fn,...args)},await ev("U.ships.findIndex(h=>h.registry==='Eagle')"));
  await visit('New York','Manhattan');
  await snapshot('letter');
  if(both)await send('call');
  else{
   await send('envelope');await send('civil');
   await visit('New York','Newark Station');
  }
  await send('permit');
  await visit('California','Willard Research Station');
  if(replacement){
   await snapshot('transfer');await send('oldplate');await snapshot('wrong-hull');await send('newplate');
  }
  await send('short');await send('crew');
  await tab.send('Page.reload');await waitHome();
  await click('campaigns');await click('slot:classic');await click('dock:bar');
  assert.equal(await ev('p.secondCopy.step'),'crew');
  await snapshot('receipt');await send('carry');
  await visit('New York','Pittsburgh');
  await send(both?'file':'seal');await send('test');await send('near');
  await snapshot('open');await send('far');await send('yard');await snapshot('isolated');await send('yard');await snapshot('locked');await send('finish');
  assert.equal(await ev('p.secondCopy.step'),'done');
  assert.equal(await ev("availablePortReports().some(item=>item.id==='green-copy')"),both);
  await snapshot('answer');
  await writeFile(path.join(out,width+'-actions.json'),JSON.stringify({version,width,height,replacement:!!replacement,staged:fly?'Pilot history, Eagle and initial berth. Accelerated simulation between inputs.':'Pilot history and docked arrivals',history},null,2));
  console.log(width,history.length,'actions and reload passed');
 }
 await reviewPage();
}finally{await chrome?.close();await server.close()}
