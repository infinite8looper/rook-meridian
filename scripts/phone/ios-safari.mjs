/* Drive the real game in Mobile Safari inside the iOS Simulator.

     import {iosSafari} from './ios-safari.mjs';
     const phone=await iosSafari({device:'iPhone 17',port:8471});
     await phone.evaluate('mode');  await phone.tap(120,340);  await phone.close();

   How it works
   - Page scripting: scripts/phone/serve.mjs serves the worktree and, for
     /?phone-remote=1 only, injects scripts/phone/agent.js, which long-polls
     the server for expressions. The shipped files are not modified.
   - Touch: scripts/phone/ios-runner is an XCUITest bundle that plays real
     system touches on com.apple.mobilesafari, so the page gets TRUSTED pointer
     and touch events (event.isTrusted === true), including several fingers at
     once. `input:'synth'` switches tap/swipe/touches to PointerEvents made by
     the agent (isTrusted === false), for comparison.
     Known limit (iOS 26.5): a finger that joins a gesture late also gives the
     page one stray zero-length trusted tap at its start point near the start
     of the gesture, before its real touch. Fingers that all go down at t=0
     are clean. Only one gesture can play at a time.
   - Rotation: XCUIDevice orientation through the same runner.
   - Screenshots: `xcrun simctl io screenshot` (already upright in landscape).

   This is a simulator on Mac hardware: evidence for WebKit layout, touch
   handling and permission flows, not for frame rate or thermal behaviour.

   Requires Xcode with an iOS simulator runtime. The first start builds the
   runner (about a minute) into `work` (a temp folder, never the repo).

   One device per port: the server has one page channel and one runner
   channel. If a phone server is already listening on the port the driver
   attaches to it (and to a runner already polling it) instead of starting its
   own, so a long session can keep `node scripts/phone/serve.mjs` and the
   runner alive between scripts; close() then stops only what it started.
   Not handled: Safari's first-run tip bubble on a new simulator (it covers
   the lower right of a portrait page until dismissed by hand or by a tap on
   its close button), and `input:'synth'` has not been exercised end to end. */
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {startServer} from './serve.mjs';

const here=fileURLToPath(new URL('.',import.meta.url));
const sleep=ms=>new Promise(done=>setTimeout(done,ms));

/* Run a command with closed stdin and a timeout; resolves with its output. */
function run(command,args,{timeout=60000,allowFailure=false}={}){
 return new Promise((done,fail)=>{
  const child=spawn(command,args,{stdio:['ignore','pipe','pipe']});
  let out='',err='';child.stdout.on('data',data=>out+=data);child.stderr.on('data',data=>err+=data);
  const timer=setTimeout(()=>{child.kill('SIGKILL');fail(Error(command+' '+args.join(' ')+' timed out after '+timeout+' ms'))},timeout);
  child.on('error',error=>{clearTimeout(timer);fail(error)});
  child.on('close',code=>{clearTimeout(timer);
   code===0||allowFailure?done(out+(allowFailure?err:'')):fail(Error(command+' '+args.join(' ')+' exited '+code+': '+(err||out).slice(-600)))});
 });
}

async function findDevice(wanted){
 const list=JSON.parse(await run('xcrun',['simctl','list','devices','available','-j']));
 const all=Object.entries(list.devices).filter(([runtime])=>/iOS/.test(runtime)).flatMap(([,devices])=>devices);
 const device=all.find(d=>d.udid===wanted)||all.find(d=>d.name===wanted);
 if(!device)throw Error('no available iOS simulator named '+wanted+' (have: '+all.map(d=>d.name).join(', ')+')');
 return device;
}

export async function iosSafari({device='iPhone 17',port=8471,root=resolve(here,'../..'),work=join(tmpdir(),'rook-phone-ios'),
 input='native',cache=false,log=()=>{}}={}){
 const started={server:false,boot:false,runner:null};
 const sim=await findDevice(device),udid=sim.udid;
 await mkdir(work,{recursive:true});

 // The server: ours, or one already listening on the port (same protocol over HTTP).
 let link;
 try{
  const server=await startServer({port,root,cache});started.server=true;
  link={evaluate:server.evaluate,runner:server.runner,status:async()=>({clients:server.clients(),runnerSeen:server.runnerSeen()}),
   logs:async(since=0)=>server.logs.slice(since),forget:async()=>server.forget(),close:server.close};
 }catch(error){
  if(error.code!=='EADDRINUSE')throw error;
  const base='http://localhost:'+port+'/__phone/';
  const post=async(path,body,timeout)=>{
   const reply=await(await fetch(base+path,{method:'POST',body:JSON.stringify({...body,timeout}),signal:AbortSignal.timeout(timeout+5000)})).json();
   if(!reply.ok)throw Error(reply.error);return reply.value;
  };
  link={evaluate:(expression,timeout=15000)=>post('eval',{expression},timeout),runner:(command,timeout=30000)=>post('runner',{command},timeout),
   status:async()=>(await fetch(base+'status')).json(),logs:async(since=0)=>(await fetch(base+'logs?since='+since)).json(),
   forget:async()=>{},close:async()=>{}};
  log('using the phone server already on port '+port);
 }

 if(sim.state!=='Booted'){
  log('booting '+sim.name);
  await run('xcrun',['simctl','boot',udid],{allowFailure:true});started.boot=true;
 }
 await run('xcrun',['simctl','bootstatus',udid],{timeout:240000});

 // The native touch runner: an XCUITest that stays alive and polls the server.
 const trust={evaluate:'not input',tap:null,swipe:null,touches:null,rotate:'device orientation (XCUIDevice), no page event involved'};
 async function runnerAlive(){return Date.now()-(await link.status()).runnerSeen<25000}
 async function startRunner(){
  if(await runnerAlive()){log('native runner already connected');return}
  const args=['test','-project',join(here,'ios-runner','PhoneRunner.xcodeproj'),'-scheme','PhoneRunner',
   '-destination','id='+udid,'-derivedDataPath',join(work,'derived')];
  log('building and starting the native touch runner');
  const child=spawn('xcodebuild',args,{stdio:['ignore','pipe','pipe'],env:{...process.env,TEST_RUNNER_PHONE_PORT:String(port)}});
  let tail='';const keep=data=>{tail=(tail+data).slice(-4000)};child.stdout.on('data',keep);child.stderr.on('data',keep);
  let exited=null;child.on('close',code=>{exited=code});
  started.runner=child;
  for(let i=0;i<360;i++){
   if(await runnerAlive())return;
   if(exited!==null)throw Error('xcodebuild exited '+exited+' before the runner connected:\n'+tail);
   await sleep(500);
  }
  child.kill('SIGKILL');throw Error('the native runner did not connect within 3 minutes:\n'+tail);
 }
 if(input==='native')await startRunner();

 let offset=null;                       // page client point + offset = screen point
 const evaluate=(expression,timeout=15000)=>link.evaluate(expression,timeout);
 const native=(command,timeout=30000)=>link.runner(command,timeout);

 async function waitForPage(test,timeout=30000){
  const until=Date.now()+timeout;let last;
  while(Date.now()<until){
   try{if(await evaluate(test,4000))return true}catch(error){last=error}
   await sleep(200);
  }
  throw Error('page did not reach: '+test+(last?' ('+last.message+')':''));
 }
 /* Open the game. `fresh` quits Safari first (new process, no memory cache;
    the server sends no-store unless cache:true, so every file is fetched). */
 async function open(path='/?phone-remote=1',{fresh=false,ready='document.readyState==="complete"&&typeof showHome==="function"'}={}){
  const url=/^https?:/.test(path)?path:'http://localhost:'+port+path;
  if(!/[?&]phone-remote/.test(url))throw Error('the page needs ?phone-remote=1 to be driven');
  if(fresh)await run('xcrun',['simctl','terminate',udid,'com.apple.mobilesafari'],{allowFailure:true});
  const before=(await link.status()).clients.find(c=>c.current)?.client;
  offset=null;
  let reused=false;
  if(!fresh&&before){
   // Stay in the same tab when one is already connected.
   try{await evaluate('setTimeout(()=>location.replace('+JSON.stringify(url)+'),30),true',3000);reused=true}catch{}
  }
  if(!reused)await run('xcrun',['simctl','openurl',udid,url]);
  const until=Date.now()+40000;
  for(;;){
   const now=(await link.status()).clients.find(c=>c.current)?.client;
   if(now&&now!==before)break;
   if(Date.now()>until)throw Error('Safari did not load '+url);
   await sleep(150);
  }
  if(ready)await waitForPage(ready);
  return url;
 }

 /* Learn where the page sits on the screen from one swallowed real tap. */
 async function calibrate(){
  const frame=await native({op:'frame'}),size=frame.window||frame.web;
  if(!size)throw Error('Safari has no window: '+JSON.stringify(frame));
  const point={x:Math.round(size.width/2),y:Math.round(size.height/2)};
  for(let attempt=0;attempt<3;attempt++){
   const waiting=evaluate('__phone.calibrate(5000)',9000).catch(error=>error);
   await sleep(250);
   await native({op:'tap',...point});
   const hit=await waiting;
   if(!(hit instanceof Error)){
    const scale=await evaluate('visualViewport.scale');
    if(Math.abs(scale-1)>.001)throw Error('the page is zoomed ('+scale+'): touch mapping assumes scale 1');
    offset={x:point.x-hit.x,y:point.y-hit.y,screen:{width:size.width,height:size.height}};
    return offset;
   }
   // Something of Safari's own is in the way (first-run tip, permission sheet).
   log('calibration tap did not reach the page: '+hit.message);
   const alert=await native({op:'alert',wait:0});
   if(alert)throw Error('a system alert is covering the page: '+JSON.stringify(alert));
   for(const label of ['Close','Dismiss','Not Now','Continue'])if(await native({op:'press',label,wait:0}))break;
   await sleep(600);
  }
  throw Error('could not calibrate: real taps do not reach the page');
 }
 const toScreen=async(x,y)=>{const o=offset||await calibrate();return {x:x+o.x,y:y+o.y}};
 const note=(kind,events,type)=>{
  const mine=events.filter(e=>e.type===type);
  if(mine.length)trust[kind]=mine.every(e=>e.trusted)?'trusted':mine.some(e=>e.trusted)?'mixed':'synthesized';
 };
 /* Play finger paths ([[{x,y,t}]], page px, seconds) as one real gesture.
    `probes` ([{at,expression}]) are evaluated in the page while fingers are down. */
 async function gesture(paths,{probes=[],kind='touches'}={}){
  let results=[],mark;
  if(input==='synth'){
   mark=await evaluate('__phone.mark()');
   const steps=paths.flatMap((points,id)=>points.map((p,i)=>({id,x:p.x,y:p.y,t:p.t,phase:i===0?'start':i===points.length-1?'end':'move'})))
    .sort((a,b)=>a.t-b.t||(a.phase==='end')-(b.phase==='end'));
   const begun=Date.now(),queue=[...probes].sort((a,b)=>a.at-b.at);
   for(const step of steps){
    while(queue.length&&queue[0].at<=step.t){const probe=queue.shift();results.push({at:probe.at,value:await evaluate(probe.expression)})}
    const wait=step.t*1000-(Date.now()-begun);if(wait>0)await sleep(wait);
    await evaluate('__phone.synthTouches('+JSON.stringify([step])+')');
   }
  }else{
   const screen=[];
   for(const points of paths){const path=[];for(const p of points)path.push({...(await toScreen(p.x,p.y)),t:p.t});screen.push(path)}
   const length=Math.max(...paths.map(points=>points.at(-1).t));
   mark=await evaluate('__phone.mark()');
   const begun=Date.now(),playing=native({op:'gesture',paths:screen},length*1000+30000);
   results=await Promise.all(probes.map(async probe=>{
    await sleep(Math.max(0,probe.at*1000-(Date.now()-begun)));
    return {at:probe.at,value:await evaluate(probe.expression).catch(error=>'probe failed: '+error.message)};
   }));
   await playing;
  }
  await sleep(120);
  const events=await evaluate('__phone.since('+mark+')');
  note(kind,events,'pointerdown');
  return {events,probes:results};
 }
 const line=(x1,y1,x2,y2,ms,from=0,steps=Math.max(2,Math.round(ms/40)))=>
  Array.from({length:steps+1},(_,i)=>({x:x1+(x2-x1)*i/steps,y:y1+(y2-y1)*i/steps,t:from+ms/1000*i/steps}));

 let held=null;                         // touches() calls collected until every finger is up
 const phone={
  name:'ios-safari',
  device:{name:sim.name,udid},
  input,trust,
  evaluate,open,gesture,calibrate,
  /* One finger tap at a page point. Returns the events the page received. */
  async tap(x,y){
   const {events}=await gesture([[{x,y,t:0},{x,y,t:.08}]],{kind:'tap'});
   await sleep(250);                    // Safari sends click after touchend
   return events;
  },
  async swipe(x1,y1,x2,y2,ms=400){return (await gesture([line(x1,y1,x2,y2,ms)],{kind:'swipe'})).events},
  /* Interface shared with the other drivers: [{id,x,y,phase:'start'|'move'|'end'}].
     Real iOS touches cannot be sent one phase at a time (XCTest plays a whole
     gesture), so native mode collects the calls with their real timing and
     plays the gesture when the last finger lifts; the return value then holds
     the page's events. To read game state while fingers are down use
     gesture(paths,{probes}) or evaluate('__phone.watch("<expression>")'),
     which samples the expression after every input event. */
  async touches(list){
   if(input==='synth'){
    const mark=await evaluate('__phone.mark()');
    await evaluate('__phone.synthTouches('+JSON.stringify(list)+')');
    const events=await evaluate('__phone.since('+mark+')');note('touches',events,'pointerdown');
    return {played:true,events};
   }
   held||={begun:Date.now(),last:0,paths:new Map(),open:0};
   const t=Math.max(held.last+.05,(Date.now()-held.begun)/1000);held.last=t;
   for(const {id,x,y,phase} of list){
    if(phase==='start'){held.paths.set(id,{points:[{x,y,t}],done:false});held.open++;continue}
    const path=held.paths.get(id);if(!path||path.done)throw Error('touch '+id+' is not down');
    path.points.push({x,y,t});
    if(phase==='end'||phase==='cancel'){path.done=true;held.open--}
   }
   if(held.open>0)return {played:false,buffered:[...held.paths.values()].reduce((n,p)=>n+p.points.length,0)};
   const paths=[...held.paths.values()].map(p=>p.points.length>1?p.points:[p.points[0],{...p.points[0],t:p.points[0].t+.08}]);
   held=null;
   return {played:true,...await gesture(paths)};
  },
  async rotate(orientation){
   if(!/^(portrait|landscape|landscapeRight)$/.test(orientation))throw Error('rotate: portrait or landscape');
   if(input!=='native')await startRunner();
   await native({op:'rotate',orientation});offset=null;
   const wide=orientation!=='portrait';
   await waitForPage('(innerWidth>innerHeight)==='+wide,8000);
   await sleep(900);                    // Safari animates its toolbars after the turn
   return phone.viewport();
  },
  /* PNG of the whole simulated screen, Safari's own bars included. */
  async screenshot(path){
   await run('xcrun',['simctl','io',udid,'screenshot','--type=png',path],{timeout:30000});
   return path;
  },
  async viewport(){
   const page=await evaluate(`({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,
    orientation:innerWidth>innerHeight?'landscape':'portrait',
    visual:{width:visualViewport.width,height:visualViewport.height,scale:visualViewport.scale,top:visualViewport.offsetTop},
    screen:{width:screen.width,height:screen.height}})`);
   return {...page,offset};
  },
  /* Read (and optionally press a button of) a Safari or system alert. */
  alert:(button,wait=3)=>native({op:'alert',button,wait},wait*1000+20000),
  native,
  /* Page errors, unhandled rejections, console.error/warn and failed loads. */
  logs:since=>link.logs(since),
  async close({shutdown=started.boot}={}){
   if(started.runner){
    await native({op:'quit'},5000).catch(()=>{});
    await sleep(300);started.runner.kill('SIGTERM');
   }
   if(started.server)await link.close();
   if(shutdown)await run('xcrun',['simctl','shutdown',udid],{allowFailure:true});
  }
 };
 return phone;
}

export default iosSafari;

/* node scripts/phone/ios-safari.mjs [--device "iPhone 17"] [--port 8471] [--out dir]
   A short self-check: load, tap Free flight with a real touch, rotate, screenshot. */
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const option=(name,fallback)=>{const at=process.argv.indexOf('--'+name);return at>0?process.argv[at+1]:fallback};
 const out=resolve(option('out',join(tmpdir(),'rook-phone-ios','check')));await mkdir(out,{recursive:true});
 const phone=await iosSafari({device:option('device','iPhone 17'),port:Number(option('port',8471)),log:console.log});
 try{
  await phone.open();
  console.log('viewport',JSON.stringify(await phone.viewport()));
  const spot=await phone.evaluate(`(()=>{const r=ui.querySelector('[data-action="slot:free"]').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`);
  await phone.tap(...spot);
  console.log('mode after a real tap on Free flight:',await phone.evaluate('mode'),'· tap events',phone.trust.tap);
  await phone.screenshot(join(out,'portrait.png'));
  console.log('landscape',JSON.stringify(await phone.rotate('landscape')));
  await phone.screenshot(join(out,'landscape.png'));
  await phone.rotate('portrait');
  console.log('page log',JSON.stringify(await phone.logs()));
  console.log('screenshots in',out);
 }finally{await phone.close()}
}
