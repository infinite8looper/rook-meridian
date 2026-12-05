#!/usr/bin/env node
// Play a short gun fight against an unshielded cruiser in a real headless Chrome
// and check where the shots land. The script serves the repository, starts Chrome,
// begins a free pilot through the real menu, stages a hostile cruiser broadside
// ahead (the game's own makeEnemy), points the ship at three places on it in turn
// (hull centre, the tip of its tallest fin, and a gap beside the hull that lies
// inside its old collision sphere) and fires the primary guns with real right
// mouse button events while the game's own frame loop runs. For every shot it
// records the line it was launched on, whether that line meets the drawn hull
// (the game's ray-against-mesh routine, at launch), and whether the shot was in
// fact stopped at the ship. A screenshot is saved per aim point.
//
//   node scripts/play-hull-fight.mjs --output <dir> [--canvas] [--port 8331] [--cdp 8332]
// Both ports must be free. Chrome and the server are killed on exit.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const args=process.argv.slice(2),value=(name,fallback)=>args.includes(name)?args[args.indexOf(name)+1]:fallback;
const output=path.resolve(value('--output','.')),port=Number(value('--port',8331)),cdp=Number(value('--cdp',8332)),canvas=args.includes('--canvas');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const chrome=process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
fs.mkdirSync(output,{recursive:true});
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'rook-fight-'));
const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{cwd:root,stdio:'ignore'});
const browser=spawn(chrome,['--headless=new','--remote-debugging-port='+cdp,'--user-data-dir='+profile,'--no-first-run','--mute-audio','--window-size=1440,900','--enable-unsafe-swiftshader','about:blank'],{stdio:'ignore'});
const stop=()=>{try{browser.kill('SIGKILL')}catch{}try{server.kill('SIGKILL')}catch{}try{fs.rmSync(profile,{recursive:true,force:true})}catch{}};
process.on('exit',stop);process.on('SIGINT',()=>process.exit(130));process.on('SIGTERM',()=>process.exit(143));
const deadline=setTimeout(()=>{console.error('play-hull-fight: timed out');process.exit(2)},8*60*1000);
const wait=ms=>new Promise(r=>setTimeout(r,ms));

let page=null;
for(let i=0;i<120&&!page;i++){try{page=await(await fetch(`http://127.0.0.1:${cdp}/json/new?about:blank`,{method:'PUT'})).json()}catch{await wait(500)}}
assert.ok(page,'Chrome did not open its debugging port');
const ws=new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
let id=0;const pending=new Map();
ws.onmessage=event=>{const m=JSON.parse(event.data);if(!m.id)return;const job=pending.get(m.id);if(!job)return;pending.delete(m.id);clearTimeout(job.timeout);m.error?job.reject(Error(JSON.stringify(m.error))):job.resolve(m.result)};
const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id,timeout=setTimeout(()=>{pending.delete(n);reject(Error('CDP timeout: '+method))},90000);pending.set(n,{resolve,reject,timeout});ws.send(JSON.stringify({id:n,method,params}))});
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});assert.ok(!r.exceptionDetails,JSON.stringify(r.exceptionDetails));return r.result.value};
const shot=async name=>{const {data}=await send('Page.captureScreenshot',{format:'png'});const file=path.join(output,name);fs.writeFileSync(file,Buffer.from(data,'base64'));return file};

await send('Runtime.enable');await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
if(canvas)await send('Page.addScriptToEvaluateOnNewDocument',{source:`const originalContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:originalContext.call(this,type,...args)}`});
await send('Page.addScriptToEvaluateOnNewDocument',{source:"Object.defineProperty(window,'localStorage',{get:()=>sessionStorage})"});
await send('Page.navigate',{url:`http://127.0.0.1:${port}/`});
for(let i=0;i<240;i++){if(await evaluate('document.readyState==="complete"&&typeof showHome==="function"'))break;await wait(250)}
await evaluate(`ui.querySelector('[data-action="slot:free"]').click()`);
for(let i=0;i<120;i++){if(await evaluate('mode')==='flight')break;await wait(250)}
assert.equal(await evaluate('mode'),'flight');

// Open space two and a half kilometres above the start, no other traffic, one cruiser.
const staged=await evaluate(`(()=>{
 flight.pos=V.add(flight.pos,[0,2500,0]);flight.vel=[0,0,0];flight.throttle=0;flight.auto=null;spawnClock=1e9;
 world=world.filter(e=>!isFlightVessel(e));focusId=null;
 const c=makeEnemy(forwardPoint(150),true,0,{text:'Destroy the cruiser'});
 c.shield=0;c.health=c.maxHealth=100000;c.yaw=flight.yaw+Math.PI/2;c.pitch=0;c.roll=0;c.fire=1e9;window.fight={c,shots:[],seen:new Set()};
 const tree=contactTree(vesselHullMesh(c)),mesh=vesselHullMesh(c);let top=[0,-Infinity,0];
 for(let i=0;i<mesh.p.length;i+=3)if(mesh.p[i+1]>top[1])top=[mesh.p[i],mesh.p[i+1],mesh.p[i+2]];
 const midY=(tree.lo[1]+tree.hi[1])/2;
 // Local aim points in hull units: centre of the hull, just under its highest point, and above the hull inside the old sphere.
 fight.points={centre:[0,midY,0],finTip:[top[0],top[1]-.05,top[2]],gap:[0,tree.hi[1]+(c.r/c.scale-tree.hi[1])*.45,tree.lo[2]*.5]};
 fight.aim=name=>{const b=V.basis(c.yaw,c.pitch,c.roll),target=mountToWorld(fight.points[name],c.pos,b,c.scale),d=V.unit(V.sub(target,flight.pos));
  flight.yaw=Math.atan2(d[0],d[2]);flight.pitch=Math.asin(d[1]);flight.roll=0;flight.direction=V.basis(flight.yaw,flight.pitch,0);flight.vel=[0,0,0];flight.throttle=0;flight.energy=100;flight.gunTimers=[];p.hull=ship().hull;
  return {target,range:dist(target,flight.pos),insideOldSphere:dist(target,c.pos)<c.r}};
 // Called from the page's own animation frames: note each new player shot once.
 fight.watch=name=>{for(const b of bolts){if(b.who!=='player'||fight.seen.has(b))continue;fight.seen.add(b);
   const axis=V.unit(b.vel),hull=vesselSurfaceContact?vesselSurfaceContact(c,b.pos,axis,900):null;
   fight.shots.push({name,b,from:b.pos.slice(),axis,end:b.endpoint?.slice(),meetsHull:!!hull,hullAt:hull?.distance??null,sphereAt:raySphere(b.pos,axis,c.pos,c.r)})}};
 return {r:c.r,scale:c.scale,model:c.model,name:c.name,half:[tree.hi[0]*c.scale,tree.hi[1]*c.scale,tree.hi[2]*c.scale],webgl:!!renderer.gl,points:fight.points,guns:(p.mounts||[p.gun]).map(i=>U.guns[i]?.name)};
})()`);
const report={staged,canvas,aims:[]};
const centre={x:720,y:450};
const mouse=(type,button,buttons)=>send('Input.dispatchMouseEvent',{type,button,buttons,x:centre.x,y:centre.y,pointerType:'mouse',clickCount:type==='mouseMoved'?0:1});
for(const name of ['centre','finTip','gap']){
 const before=await evaluate(`(()=>{fight.c.health=fight.c.maxHealth;const a=fight.aim(${JSON.stringify(name)});fight.current=${JSON.stringify(name)};
  if(!fight.loop){fight.loop=true;const tick=()=>{if(fight.current)fight.watch(fight.current);requestAnimationFrame(tick)};requestAnimationFrame(tick)}
  return {...a,health:fight.c.health,shots:fight.shots.length}})()`);
 await mouse('mouseMoved','none',0);await mouse('mousePressed','right',2);
 // Keep the nose on the aim point while the trigger is held, as a pilot would.
 for(let i=0;i<6;i++){await wait(120);await evaluate(`fight.aim(${JSON.stringify(name)});0`)}
 const file=await shot(`hull-fight-${canvas?'canvas-':''}${name}.png`);
 await mouse('mouseReleased','right',0);
 await wait(1500);
 const after=await evaluate(`(()=>{fight.current=null;const mine=fight.shots.filter(s=>s.name===${JSON.stringify(name)});
  return {health:fight.c.health,fired:mine.length,
   shots:mine.map(s=>({meetsHull:s.meetsHull,hullAt:s.hullAt&&+s.hullAt.toFixed(1),oldSphereAt:s.sphereAt===null?null:+s.sphereAt.toFixed(1),
    stoppedAt:s.b.age>=s.b.ttl&&s.end&&dist(s.b.pos,s.end)>1?+dist(s.b.pos,s.from).toFixed(1):null}))}})()`);
 const agree=after.shots.filter(s=>s.meetsHull===(s.stoppedAt!==null)).length;
 report.aims.push({name,target:before,capture:file,fired:after.fired,metHull:after.shots.filter(s=>s.meetsHull).length,stopped:after.shots.filter(s=>s.stoppedAt!==null).length,
  wouldHaveHitOldSphere:after.shots.filter(s=>s.oldSphereAt!==null).length,agree,hullLost:+(before.health-after.health).toFixed(1),shots:after.shots.slice(0,8)});
}
fs.writeFileSync(path.join(output,`hull-fight${canvas?'-canvas':''}.json`),JSON.stringify(report,null,1));
console.log(JSON.stringify(report.aims.map(a=>({aim:a.name,fired:a.fired,metHull:a.metHull,stopped:a.stopped,oldSphere:a.wouldHaveHitOldSphere,agree:a.agree,hullLost:a.hullLost,capture:a.capture}))));
clearTimeout(deadline);ws.close();
const wrong=report.aims.filter(a=>a.fired===0||a.agree!==a.fired);
process.exit(wrong.length?1:0);
