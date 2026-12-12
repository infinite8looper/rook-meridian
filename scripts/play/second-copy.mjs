// Docked story review. --fly also runs the travel legs. Every decision goes
// through the visible control, including the campaign picker on cold reload.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {giveShip} from './staging.mjs';
import {startChrome,startServer,Tab} from '../menu-walk/browser.mjs';

const {values:{build,out,fly}}=parseArgs({options:{fly:{type:'boolean'},build:{type:'string',default:'dist'},out:{type:'string',default:'dist/review/second-copy'}}});
const version=(await readFile(path.join(build,'index.html'),'utf8')).match(/rook-meridian\.js\?v=([a-f0-9]+)/)?.[1];
assert.ok(version,'Use a compiled game build');
await mkdir(out,{recursive:true});
const server=await startServer(path.resolve(build),35963);
let chrome;
try{
 chrome=await startChrome(server.port+1,process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
 for(const [width,height,both] of [[1366,768,true],[390,844,false]]){
  const tab=await Tab.open(chrome.endpoint,30000),history=[];
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  const ev=s=>tab.evaluate(s);
  const waitHome=()=>tab.waitFor("document.readyState==='complete'&&typeof mode!=='undefined'&&mode==='home'",20000);
  await tab.send('Page.navigate',{url:server.url});await waitHome();
  async function click(action){
   const point=await ev(`(async()=>{
    const b=document.querySelector('[data-action="${action}"]');
    if(!b||b.disabled)return;
    b.scrollIntoView({block:'center',behavior:'instant'});
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const {left,top,width,height}=b.getBoundingClientRect(),x=left+width/2,y=top+height/2;
    if(!b.contains(document.elementFromPoint(x,y)))return;
    return [x,y];
   })()`);
   assert.ok(point,'Unreachable button '+action+' at '+width);
   await tab.clickAt(...point);
   history.push([action,await ev('[p?.port,p?.secondCopy?.step,lastPortTab]')]);
  }
  const snapshot=async name=>{
   const card=await ev(`document.querySelector('.green-copy')?.getBoundingClientRect().right`);
   if(card)assert.ok(card<=width+1,'card overflow');
   const shot=await tab.send('Page.captureScreenshot',{format:'png'});
   await writeFile(path.join(out,width+'-'+name+'.png'),Buffer.from(shot.data,'base64'));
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
   await click('dock:bar');
  };
  const send=async id=>{await click('copydesk:'+id);if(!['yard','far','near'].includes(id))assert.equal(await ev('p.secondCopy.letters.at(-1).key'),id)};
  await ev(`p=newPilot('classic');Object.assign(p,{chapter:13,pardonGranted:true,orderContact:${both},
    passageArrival:'${both?'both':'leader'}',passageStatement:'${both?'read':'listen'}',wardReply:'iona',mission:null})`);
  await ev("p.visited=['New York','California']; Math.random=seeded('second copy review');spawnLocal()");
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
  await writeFile(path.join(out,width+'-actions.json'),JSON.stringify({version,width,height,staged:fly?'Pilot history, Eagle and initial berth. Accelerated simulation between inputs.':'Pilot history and docked arrivals',history},null,2));
  console.log(width,history.length,'actions and reload passed');
 }
}finally{await chrome?.close();await server.close()}
