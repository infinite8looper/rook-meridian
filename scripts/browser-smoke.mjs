/* Run against a dedicated Chrome --headless=new --remote-debugging-port=9226
   profile and a local preview on port 8080. Uses Node 22's built-in WebSocket. */
import assert from 'node:assert/strict';
const endpoint=process.env.ROOK_CDP_URL||'http://127.0.0.1:9226';
const url=process.env.ROOK_PREVIEW_URL||'http://127.0.0.1:8080';
const page=await(await fetch(endpoint+'/json/new?'+encodeURIComponent('about:blank'),{method:'PUT'})).json();
const ws=new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
let id=0;const pending=new Map(),exceptions=[];
ws.onmessage=event=>{const message=JSON.parse(event.data);if(message.id){const job=pending.get(message.id);if(!job)return;pending.delete(message.id);clearTimeout(job.timeout);message.error?job.reject(message.error):job.resolve(message.result)}else if(message.method==='Runtime.exceptionThrown')exceptions.push(message.params.exceptionDetails)};
const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;const timeout=setTimeout(()=>{pending.delete(n);reject(Error('CDP timeout: '+method))},10000);pending.set(n,{resolve,reject,timeout});ws.send(JSON.stringify({id:n,method,params}))});
const evaluate=async expression=>{const result=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});assert.ok(!result.exceptionDetails,JSON.stringify(result.exceptionDetails));return result.result.value};
try{
 await send('Runtime.enable');await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});await send('Page.enable');
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url});
 for(let i=0;i<80;i++){if(await evaluate('document.readyState==="complete"&&typeof showHome==="function"'))break;await new Promise(r=>setTimeout(r,100));}
 const layout=await evaluate(`({rules:document.styleSheets[0].cssRules.length,width:document.querySelector('#game').getBoundingClientRect().width,height:document.querySelector('#game').getBoundingClientRect().height,overflow:getComputedStyle(document.body).overflow})`);
 assert.ok(layout.rules>100,'Game stylesheet did not parse');assert.equal(layout.width,1440);assert.equal(layout.height,900);assert.equal(layout.overflow,'hidden');
 await evaluate(`p=newPilot('free');spawnLocal();enterFlight();flight.throttle=0;flight.vel=[0,0,0]`);
 await new Promise(r=>setTimeout(r,500));
 const flightState=await evaluate(`({mode,width:space.width,height:space.height,webgl:!!renderer.gl})`);
 assert.equal(flightState.mode,'flight');assert.equal(flightState.width,1440);assert.equal(flightState.height,900);assert.equal(flightState.webgl,true);
 await evaluate(`let smokePort=world.find(e=>e.kind==='station');flight.pos=V.add(smokePort.pos,[0,0,-fieldRange(smokePort)+1]);maneuver('dock',smokePort)`);
 assert.equal(await evaluate('mode'),'approach');
 for(let i=0;i<90;i++){if(await evaluate('mode==="station"'))break;await new Promise(r=>setTimeout(r,100));}
 assert.equal(await evaluate('mode'),'station');await evaluate(`stationPage('ships')`);
 assert.equal(await evaluate('lastPortTab'),'ships');assert.deepEqual(exceptions,[]);
 console.log('Chrome smoke passed: parsed CSS, full viewport, WebGL flight, timed docking, ship dealer, no uncaught exceptions.');
}finally{await fetch(endpoint+'/json/close/'+page.id);ws.close();}
