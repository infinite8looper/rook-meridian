// Engine-neutral phone survey. It uses only the shared driver interface
// (evaluate / tap / swipe / touches / rotate / screenshot / viewport / close), so the same
// stages run in Chrome emulation, iOS Simulator Safari and Android emulator Chrome.
//   node scripts/phone/survey.mjs --driver <module> --output <dir> [--only <stage|group,...>]
//        [--canvas] [--orientation portrait|landscape] [--list] [--<driver option> <value>]
// Each stage runs once in portrait and once in landscape on a freshly loaded page. It writes one
// PNG per shot and orientation, and survey.json with the measurements of every shot.
// The driver is handed {canvas, ...unknown options}: Canvas fallback is the driver's business.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {setTimeout as wait} from 'node:timers/promises';
import {scenes} from '../previews/scenes.mjs';
import {stages} from './stages.mjs';

const here=path.dirname(fileURLToPath(import.meta.url));
const args={};
for(let i=2;i<process.argv.length;i++){
 const key=process.argv[i];if(!key.startsWith('--'))throw Error('Unexpected argument '+key);
 const next=process.argv[i+1];
 if(next===undefined||next.startsWith('--'))args[key.slice(2)]=true;else{args[key.slice(2)]=next;i++}
}
const only=typeof args.only==='string'?args.only.split(','):null;
const chosen=stages.filter(s=>!only||only.includes(s.id)||only.includes(s.group));
if(args.list){for(const s of stages)console.log(s.group.padEnd(10)+' '+s.id);process.exit(0)}
if(only)for(const name of only)if(!stages.some(s=>s.id===name||s.group===name))throw Error('Unknown stage or group '+name);
if(typeof args.driver!=='string'||typeof args.output!=='string')throw Error('Usage: survey.mjs --driver <module> --output <dir> [--only <stage,...>] [--canvas]');
const orientations=args.orientation?[args.orientation]:['portrait','landscape'];
const output=path.resolve(args.output);
await mkdir(output,{recursive:true});

// Everything below this function runs in the game page. It may not use anything from Node.
function pageLibrary(){
 const S=globalThis.__survey={errors:[],text:[],frozen:false};
 addEventListener('error',e=>S.errors.push('error: '+(e.message||e.type)+(e.filename?' '+e.filename.split('/').pop()+':'+e.lineno:'')));
 addEventListener('unhandledrejection',e=>S.errors.push('rejection: '+(e.reason?.stack||e.reason)));
 const consoleError=console.error.bind(console);
 console.error=(...a)=>{S.errors.push('console.error: '+a.map(v=>v?.stack||String(v)).join(' '));consoleError(...a)};
 S.raf=globalThis.requestAnimationFrame.bind(globalThis);
 // A frozen page draws only what a recipe paints, as scripts/render-previews.mjs does.
 globalThis.requestAnimationFrame=callback=>S.frozen&&typeof gameLoop==='function'&&callback===gameLoop?0:S.raf(callback);
 S.freeze=()=>{S.frozen=true};
 S.thaw=()=>{if(S.frozen){S.frozen=false;S.raf(gameLoop)}};
 // Text painted on a canvas is invisible to the DOM. Record its size in CSS px where the
 // canvas is on screen; text on an offscreen raster is reported in raster px only.
 const fill=CanvasRenderingContext2D.prototype.fillText;
 CanvasRenderingContext2D.prototype.fillText=function(text,...rest){
  try{
   const size=parseFloat(/(\d+(\.\d+)?)px/.exec(this.font)?.[1]),m=this.getTransform(),canvas=this.canvas;
   const scale=Math.sqrt(Math.abs(m.a*m.d-m.b*m.c));
   if(size&&String(text).trim()&&this.globalAlpha>.05){
    const live=canvas.isConnected,box=live?canvas.getBoundingClientRect():null;
    const css=live&&canvas.width?box.width/canvas.width:1;
    if(S.text.length<4000)S.text.push({px:size*scale*css,text:String(text).slice(0,32),screen:!!live});
   }
  }catch{}
  return fill.call(this,text,...rest);
 };
 const label=el=>String(el.dataset?.action||el.getAttribute('aria-label')||el.title||el.textContent||el.id||el.className||el.tagName).trim().replace(/\s+/g,' ').slice(0,48);
 const round=v=>Math.round(v*10)/10;
 const box=r=>({x:round(r.left),y:round(r.top),w:round(r.width),h:round(r.height)});
 function shown(el,cache){
  if(cache.has(el))return cache.get(el);
  let ok=el.getClientRects().length>0&&getComputedStyle(el).visibility==='visible';
  for(let n=el;ok&&n&&n.nodeType===1;n=n.parentElement)if(Number(getComputedStyle(n).opacity)<.05)ok=false;
  cache.set(el,ok);return ok;
 }
 function scaleOf(el,cache){
  if(!el||el.nodeType!==1)return 1;
  if(cache.has(el))return cache.get(el);
  const cs=getComputedStyle(el);let own=1;
  if(cs.transform&&cs.transform!=='none'){const m=new DOMMatrix(cs.transform);own=Math.sqrt(Math.abs(m.a*m.d-m.b*m.c))}
  if(cs.zoom&&Number(cs.zoom)>0)own*=Number(cs.zoom);
  const v=own*scaleOf(el.parentElement,cache);cache.set(el,v);return v;
 }
 // The part of a control that survives its clipping ancestors, and whether scrolling reveals the rest.
 function visibleBox(el,r){
  let left=r.left,top=r.top,right=r.right,bottom=r.bottom,scroll=false;
  for(let n=el.parentElement;n&&n!==document.documentElement;n=n.parentElement){
   const cs=getComputedStyle(n),ox=cs.overflowX,oy=cs.overflowY;
   if(ox==='visible'&&oy==='visible')continue;
   const c=n.getBoundingClientRect();
   const sx=/auto|scroll/.test(ox)&&n.scrollWidth>n.clientWidth+1,sy=/auto|scroll/.test(oy)&&n.scrollHeight>n.clientHeight+1;
   if(ox!=='visible'){if(sx&&(left<c.left-1||right>c.right+1))scroll=true;left=Math.max(left,c.left);right=Math.min(right,c.right)}
   if(oy!=='visible'){if(sy&&(top<c.top-1||bottom>c.bottom+1))scroll=true;top=Math.max(top,c.top);bottom=Math.min(bottom,c.bottom)}
  }
  return {left,top,right,bottom,scroll};
 }
 S.measure=()=>{
  const vw=innerWidth,vh=innerHeight,seen=new Map(),scales=new Map();
  const nodes=[...document.querySelectorAll('button,a[href],input,select,textarea,summary,[role="button"],[data-action]')].filter(el=>shown(el,seen));
  const controls=nodes.map(el=>{
   const r=el.getBoundingClientRect(),v=visibleBox(el,r);
   const inView={left:Math.max(v.left,0),top:Math.max(v.top,0),right:Math.min(v.right,vw),bottom:Math.min(v.bottom,vh)};
   const hidden=inView.right-inView.left<1||inView.bottom-inView.top<1;
   let reach=false,over=null;
   if(!hidden)for(const [fx,fy] of [[.5,.5],[.3,.3],[.7,.3],[.3,.7],[.7,.7]]){
    const hit=document.elementFromPoint(inView.left+(inView.right-inView.left)*fx,inView.top+(inView.bottom-inView.top)*fy);
    if(hit&&(hit===el||el.contains(hit)||hit.closest('label')?.control===el)){reach=true;break}
    over??=hit&&label(hit);
   }
   const lost=Math.max(0,v.left-r.left)+Math.max(0,r.right-v.right)+Math.max(0,v.top-r.top)+Math.max(0,r.bottom-v.bottom);
   const outside=Math.max(0,-r.left)+Math.max(0,r.right-vw)+Math.max(0,-r.top)+Math.max(0,r.bottom-vh);
   return {el,r,label:label(el),disabled:!!el.disabled||el.getAttribute('aria-disabled')==='true',reach,over,hidden,scroll:v.scroll,lost,outside};
  });
  const offscreen=[],clipped=[],covered=[],overlaps=[],small=[];
  for(const c of controls){
   if(c.scroll)continue;
   if(c.outside>1.5)offscreen.push({label:c.label,...box(c.r),outsidePx:round(c.outside)});
   else if(c.lost>1.5)clipped.push({label:c.label,...box(c.r),clippedPx:round(c.lost)});
   else if(!c.reach&&!c.hidden)covered.push({label:c.label,...box(c.r),under:c.over});
  }
  const live=controls.filter(c=>c.reach&&!c.hidden);
  for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){
   const a=live[i],b=live[j];if(a.el.contains(b.el)||b.el.contains(a.el))continue;
   const w=Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left),h=Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top);
   if(w>2&&h>2&&overlaps.length<40)overlaps.push({a:a.label,b:b.label,w:round(w),h:round(h)});
  }
  let smallest=null;
  for(const c of live){
   if(c.disabled)continue;
   const px=Math.min(c.r.width,c.r.height);
   if(!smallest||px<smallest.px)smallest={px:round(px),label:c.label,w:round(c.r.width),h:round(c.r.height)};
   if(px<43.5)small.push({label:c.label,w:round(c.r.width),h:round(c.r.height)});
  }
  const fonts=[],walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  for(let node=walker.nextNode();node;node=walker.nextNode()){
   const el=node.parentElement,text=node.nodeValue.trim();
   if(!text||!el||/^(SCRIPT|STYLE|NOSCRIPT|OPTION)$/.test(el.tagName)||!shown(el,seen))continue;
   const range=document.createRange();range.selectNodeContents(node);const r=range.getBoundingClientRect();
   if(r.width<1||r.height<1||r.right<0||r.bottom<0||r.left>vw||r.top>vh)continue;
   const hit=document.elementFromPoint(Math.min(vw-1,Math.max(0,r.left+r.width/2)),Math.min(vh-1,Math.max(0,r.top+r.height/2)));
   fonts.push({px:round(parseFloat(getComputedStyle(el).fontSize)*scaleOf(el,scales)),text:text.slice(0,32),covered:!(hit&&(hit===el||el.contains(hit)||hit.contains(el)))});
  }
  const visible=fonts.filter(f=>!f.covered).sort((a,b)=>a.px-b.px);
  const tiny=[],sizes=new Set();
  for(const f of visible)if(f.px<11.95&&!sizes.has(f.px+f.text)&&tiny.length<24){sizes.add(f.px+f.text);tiny.push({px:f.px,text:f.text})}
  const painted=S.text.filter(t=>t.screen).sort((a,b)=>a.px-b.px),raster=S.text.filter(t=>!t.screen).sort((a,b)=>a.px-b.px);
  const game=typeof renderer!=='undefined'&&renderer;
  const result={
   viewport:{width:vw,height:vh,dpr:devicePixelRatio,orientation:vw>vh?'landscape':'portrait',layoutWidth:document.documentElement.scrollWidth,layoutHeight:document.documentElement.scrollHeight},
   renderer:game?(game.gl?'WebGL':'Canvas'):'none',
   state:{mode:typeof mode==='undefined'?null:mode,page:typeof page==='undefined'?null:page,view:typeof flight==='undefined'?null:flight?.view??null},
   controls:{count:controls.length,offscreen,clipped,covered,overlaps,smallestTarget:smallest,under44:small.slice(0,40),under44Count:small.length},
   fonts:{smallestPx:visible[0]?.px??null,smallestText:visible[0]?.text??null,under12:tiny,under12Count:visible.filter(f=>f.px<11.95).length},
   canvasText:{smallestOnScreenPx:painted[0]?round(painted[0].px):null,smallestOnScreenText:painted[0]?.text??null,
    under9OnScreen:[...new Set(painted.filter(t=>t.px<9).map(t=>round(t.px)+' '+t.text))].slice(0,16),
    smallestRasterPx:raster[0]?round(raster[0].px):null,smallestRasterText:raster[0]?.text??null},
   consoleErrors:S.errors.splice(0)
  };
  S.text.length=0;return result;
 };
 // Where a finger should land on a control, and whether the control is really under it.
 S.point=(selector,index=0,scroll=true)=>{
  const all=[...document.querySelectorAll(selector)].filter(el=>el.getClientRects().length),el=all[index];
  if(!el)return null;
  let r=el.getBoundingClientRect();
  // Scroll only where a finger could: inside a panel that really scrolls. scrollIntoView on
  // anything else would drag the clipped game stage itself out of place.
  if(scroll&&visibleBox(el,r).scroll){
   for(let n=el.parentElement;n&&n!==document.documentElement;n=n.parentElement){
    const cs=getComputedStyle(n),c=n.getBoundingClientRect();
    if(/auto|scroll/.test(cs.overflowY)&&n.scrollHeight>n.clientHeight+1)n.scrollTop+=r.top+r.height/2-(c.top+c.height/2);
    if(/auto|scroll/.test(cs.overflowX)&&n.scrollWidth>n.clientWidth+1)n.scrollLeft+=r.left+r.width/2-(c.left+c.width/2);
    r=el.getBoundingClientRect();
   }
  }
  const x=r.left+r.width/2,y=r.top+r.height/2,hit=document.elementFromPoint(x,y);
  return {x,y,w:round(r.width),h:round(r.height),hit:!!hit&&(hit===el||el.contains(hit)),over:hit?label(hit):null,label:label(el),disabled:!!el.disabled};
 };
 S.scroller=()=>{
  let best=null;
  for(const el of document.querySelectorAll('#ui,#ui *')){
   if(el.scrollHeight<=el.clientHeight+4||!/auto|scroll/.test(getComputedStyle(el).overflowY)||!el.getClientRects().length)continue;
   if(!best||el.clientHeight*el.clientWidth>best.clientHeight*best.clientWidth)best=el;
  }
  return best;
 };
 S.scrollEnd=()=>{const el=S.scroller();if(!el)return false;el.scrollTop=el.scrollHeight;return true};
 // Frame pacing as the page sees it: requestAnimationFrame intervals until `done()` or the limit.
 S.pace=(done,limitMs)=>new Promise(resolve=>{
  const start=performance.now(),gaps=[];let last=start;
  const frame=now=>{
   gaps.push(now-last);last=now;
   if(done()||now-start>limitMs){
    gaps.shift();gaps.sort((a,b)=>a-b);
    const at=q=>gaps.length?round(gaps[Math.min(gaps.length-1,Math.floor(gaps.length*q))]):null;
    resolve({wallMs:round(now-start),frames:gaps.length,medianMs:at(.5),p95Ms:at(.95),maxMs:at(1),over100Ms:gaps.filter(g=>g>100).length,finished:done()});
   }else S.raf(frame);
  };
  S.raf(frame);
 });
 return true;
}

const sources={};
async function source(name){return sources[name]??=await readFile(path.join(here,'../previews',name),'utf8')}
const modulePath=/[\\/]/.test(args.driver)||args.driver.endsWith('.mjs')?path.resolve(args.driver):path.join(here,args.driver+'.mjs');
const driverModule=await import(pathToFileURL(modulePath).href);
const factory=driverModule.default||driverModule.createDriver;
const driverOptions={...args,canvas:!!args.canvas};
for(const key of ['driver','output','only','list','orientation'])delete driverOptions[key];
const driver=await factory(driverOptions);
const report={driver:driver.name,declaredInputTrust:driver.inputTrust||driverModule.inputTrust||null,canvasRequested:!!args.canvas,started:new Date().toISOString(),
 note:'Emulated phone: evidence for layout, touch handling and engine behaviour. Frame times are not phone performance.',stages:[]};

const ev=expression=>driver.evaluate(expression);
// Statements, for drivers that wrap the script in a function body.
const run=body=>ev('(async()=>{'+body+'})()');
async function ready(){
 for(let i=0;i<400;i++){
  try{if(await ev("document.readyState==='complete'&&typeof renderer!=='undefined'&&!!renderer&&typeof showHome==='function'&&typeof mode!=='undefined'"))return}catch{}
  await wait(150);
 }
 throw Error('The game did not start');
}
async function reload(){
 try{await ev('(()=>{try{sessionStorage.clear()}catch{}setTimeout(()=>location.reload(),0);return true})()')}catch{}
 await wait(400);
 for(let i=0;i<400;i++){
  try{if(await ev("typeof __survey==='undefined'&&document.readyState==='complete'"))break}catch{}
  await wait(150);
 }
 await ready();
}
async function install(){
 // A survey never writes over a pilot kept in this browser: saves go to the tab's session store.
 await ev("(()=>{try{Object.defineProperty(window,'localStorage',{value:sessionStorage,configurable:true})}catch{}return true})()");
 await ev('('+pageLibrary.toString()+')()');
}

function context(record,stage,orientation){
 const prefix=stage.id,ctx={
  driver,ev,run,wait,orientation,scenes,record,
  check(name,value){record.checks[name]=value;return value},
  async shot(name){
   const file=prefix+(name?'--'+name:'')+'-'+orientation+'.png';
   await wait(120);
   let measured;
   try{measured=await ev('__survey.measure()')}catch(error){measured={error:String(error.message||error)}}
   const extra=await driver.consoleErrors?.();
   if(extra?.length)(measured.consoleErrors??=[]).push(...extra);
   await driver.screenshot(path.join(output,file));
   record.shots.push({name:name||'',file,...measured});
   return measured;
  },
  // Shot at rest, then again at the end of the longest scrolling panel when there is one.
  async scrollShots(name){
   await ctx.shot(name);
   if(await ev('__survey.scrollEnd()')){await wait(150);await ctx.shot((name?name+'-':'')+'end')}
  },
  async point(selector,index=0){return ev('__survey.point('+JSON.stringify(selector)+','+index+')')},
  // A real touch on a control. `optional` controls may be absent in one orientation.
  async tap(selector,{index=0,optional=false,settle=250}={}){
   const at=await ctx.point(selector,index);
   if(!at){if(optional){record.taps.push({selector,missing:true});return false}throw Error('No visible control '+selector)}
   record.taps.push({selector,label:at.label,w:at.w,h:at.h,hit:at.hit,...(at.hit?{}:{over:at.over})});
   if(!at.hit&&optional)return false;
   if(!at.hit)throw Error('Control '+selector+' is covered by '+at.over+' at '+Math.round(at.x)+','+Math.round(at.y));
   if(at.disabled)throw Error('Control '+selector+' is disabled');
   await driver.tap(at.x,at.y);await wait(settle);return true;
  },
  async until(expression,ms=8000,step=100){
   for(const end=Date.now()+ms;Date.now()<end;){if(await ev(expression))return true;await wait(step)}
   return false;
  },
  freeze:()=>ev('(__survey.freeze(),true)'),
  thaw:()=>ev('(__survey.thaw(),true)'),
  // Stage a named recipe from scripts/previews/scenes.mjs exactly as the preview capture does.
  async recipe(name){
   const scene=scenes[name];if(!scene)throw Error('Unknown preview recipe '+name);
   await ctx.freeze();await wait(80);
   await ev('(()=>{let seed=2026;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);return true})()');
   for(const file of ['frostline.js','documentation.js','custody.js','cockpit.js','setup.js'])await ev('((0,eval)('+JSON.stringify(await source(file))+'),true)');
   await ev('preparePreview('+JSON.stringify({...scene,viewport:undefined})+').then(()=>true)');
   await wait(150);
  }
 };
 return ctx;
}

const started=Date.now();
try{
 await ready();
 report.userAgent=await ev('navigator.userAgent');
 report.maxTouchPoints=await ev('navigator.maxTouchPoints');
 for(const stage of chosen)for(const orientation of orientations){
  const record={stage:stage.id,group:stage.group,item:stage.item,orientation,ok:false,shots:[],taps:[],checks:{}};
  report.stages.push(record);
  const began=Date.now();
  try{
   await reload();await driver.rotate(orientation);await wait(250);await install();
   record.viewport=await driver.viewport();
   record.graphics=await ev(`(()=>{const gl=renderer.gl;if(!gl)return 'Canvas';
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    return gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER)})()`);
   await stage.run(context(record,stage,orientation));
   record.ok=true;
  }catch(error){
   record.error=String(error?.message||error).slice(0,600);
   try{await driver.screenshot(path.join(output,stage.id+'--FAILED-'+orientation+'.png'))}catch{}
  }
  record.seconds=Math.round((Date.now()-began)/100)/10;
  console.log((record.ok?'ok   ':'FAIL ')+stage.id+' '+orientation+' '+record.seconds+'s'+(record.error?'  '+record.error.split('\n')[0]:''));
  await writeFile(path.join(output,'survey.json'),JSON.stringify(report,null,1));
 }
}finally{
 report.seconds=Math.round((Date.now()-started)/1000);
 await writeFile(path.join(output,'survey.json'),JSON.stringify(report,null,1));
 await driver.close();
}
const failed=report.stages.filter(s=>!s.ok);
console.log(report.stages.length-failed.length+' of '+report.stages.length+' stage runs completed; '+report.stages.reduce((n,s)=>n+s.shots.length,0)+' shots in '+output);
process.exit(failed.length?1:0);
