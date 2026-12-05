// Play driver for the docked screens and in-flight panels.
//
//   node scripts/menu-walk.mjs [--sizes 1920x1080,1366x768,1024x640,800x600] [--canvas]
//                              [--only <screen[,screen]>] [--output <dir>] [--list] [--merge]
//                              [--timeout-scale 1]
//                              [--port 8137] [--cdp-port 9337]
//
// It starts its own file server and its own headless Chrome (a throwaway profile), and stops both
// on exit. localStorage is redirected to sessionStorage, so no saved pilot is read or written.
// Game state is staged by script (a pilot, a port, credits, damage); every screen is then opened
// and operated with real input through the Chrome DevTools Protocol: Input.dispatchMouseEvent at
// the element's measured position, Input.dispatchKeyEvent, and a standard gamepad that the page
// reports from navigator.getGamepads. --canvas hides WebGL so the Canvas 2D renderer runs.
//
// Output, under --output (default menu-walk-output/, never committed):
//   <size>/<nn>-<capture>.png   one picture per capture and window size
//   sheets/<capture>.png        the sizes side by side
//   metrics.json                per capture: boxes outside the window, clipped text, horizontal
//                               scrollbars, controls under 24 px, intersecting flight panels,
//                               type and colour samples (headings, body, buttons, focused
//                               control), page exceptions, console errors and driver notes
//   summary.md                  captures × sizes with the flag counts
// --merge keeps the results already in <output>/metrics.json and replaces only the screens and
// sizes run now (to repeat one screen without repeating the walk).
// --timeout-scale multiplies every protocol, wait and per-screen timeout; raise it on a busy machine.
// The exit code is 1 when a screen could not be driven or the page threw; metric flags alone
// leave it 0. Screens and their captures are defined in scripts/menu-walk/screens.mjs.
import {mkdir,writeFile,readFile,rm,access} from 'node:fs/promises';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {fileURLToPath} from 'node:url';
import {startServer,startChrome,Tab,sleep,patience} from './menu-walk/browser.mjs';
import {Walker} from './menu-walk/walker.mjs';
import {screens} from './menu-walk/screens.mjs';

const {values}=parseArgs({options:{sizes:{type:'string',default:'1920x1080,1366x768,1024x640,800x600'},canvas:{type:'boolean'},only:{type:'string'},output:{type:'string',default:'menu-walk-output'},list:{type:'boolean'},merge:{type:'boolean'},'timeout-scale':{type:'string',default:'1'},port:{type:'string',default:'8137'},'cdp-port':{type:'string',default:'9337'},chrome:{type:'string',default:process.env.ROOK_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}}});
const order=screens.flatMap(s=>s.shots),number=name=>String(order.indexOf(name)+1).padStart(3,'0');
if(new Set(order).size!==order.length)throw Error('Duplicate capture name in scripts/menu-walk/screens.mjs');
if(values.list){for(const s of screens)console.log(s.name.padEnd(14)+s.about+'\n'+' '.repeat(14)+s.shots.join(', '));process.exit(0)}
const wanted=values.only?values.only.split(',').map(s=>s.trim()).filter(Boolean):null;
for(const name of wanted||[])if(!screens.some(s=>s.name===name))throw Error('Unknown screen '+name+'. Use --list.');
const chosen=screens.filter(s=>!wanted||wanted.includes(s.name));
const sizes=values.sizes.split(',').map(text=>{const m=/^(\d+)x(\d+)$/.exec(text.trim());if(!m)throw Error('Bad size '+text);return {label:m[1]+'x'+m[2],width:+m[1],height:+m[2]}});
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),output=path.resolve(values.output);
patience.scale=Number(values['timeout-scale']);if(!(patience.scale>0))throw Error('Bad --timeout-scale');
const screenLimit=600000*patience.scale;

const results={renderer:values.canvas?'canvas':'webgl',started:new Date().toISOString(),sizes:sizes.map(s=>s.label),captures:{},screens:{},driverErrors:[]};
if(values.merge){
 try{
  const old=JSON.parse(await readFile(path.join(output,'metrics.json'),'utf8'));
  if(old.renderer!==results.renderer)throw Error('it holds a '+old.renderer+' walk');
  const redo=key=>{const [name,size]=key.split('@');return sizes.some(s=>s.label===size)&&chosen.some(s=>s.name===name||s.shots.includes(name))};
  for(const [key,value] of Object.entries(old.captures))if(!redo(key))results.captures[key]=value;
  for(const [key,value] of Object.entries(old.screens))if(!redo(key))results.screens[key]=value;
  results.sizes=[...new Set([...old.sizes,...results.sizes])];results.started=old.started;
 }catch(error){throw Error('--merge needs an earlier walk in '+output+': '+error.message)}
}
let server,chrome,walker,stopping=false;
async function shutdown(){
 if(stopping)return;stopping=true;
 await walker?.close().catch(()=>{});await chrome?.close().catch(()=>{});await server?.close().catch(()=>{});
}
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{await shutdown();process.exit(130)});

const flagNames=[['out','outsideViewport'],['clip','clippedText'],['hscroll','horizontalScroll'],['small','smallControls'],['overlap','overlaps'],['exc','exceptions'],['err','consoleErrors']];
// Overlaps are counted where panel content crosses; box-only intersections stay in metrics.json.
const flagCount=(c,key)=>key==='overlaps'?c.overlaps.filter(o=>o.content).length:c[key].length;
const flagText=c=>flagNames.filter(([,key])=>flagCount(c,key)).map(([short,key])=>short+' '+flagCount(c,key)).join(' · ');
async function runScreen(screen,size){
 const key=screen.name+'@'+size.label,record=results.screens[key]={screen:screen.name,size:size.label,status:'ok',captured:[]};
 const t={w:walker,size,note:text=>walker.note(text),
  stage:async options=>{const state=await walker.js('__walk.stage('+JSON.stringify(options)+')');await walker.frames(4);return state},
  shot:async name=>{
   if(!screen.shots.includes(name))throw Error('Capture '+name+' is not declared by screen '+screen.name);
   // Keyboard and gamepad pictures are judged for their focus ring, so take the pointer's hover highlight away.
   if(/-kb$|^pad-/.test(name)){await walker.tab.moveMouse(2,size.height-2);await walker.frames(2)}
   const file=path.join(output,size.label,number(name)+'-'+name+'.png'),metrics=await walker.capture(file);
   results.captures[name+'@'+size.label]={capture:name,screen:screen.name,size:size.label,file:path.relative(output,file),...metrics};record.captured.push(name);
  }};
 let timer;
 try{
  await Promise.race([screen.run(t),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Screen took longer than '+screenLimit/1000+' s')),screenLimit)})]);
  const missing=screen.shots.filter(name=>!record.captured.includes(name));
  if(missing.length)throw Error('Screen ended without captures: '+missing.join(', '));
  await rm(path.join(output,size.label,'failed',screen.name+'.png'),{force:true});
 }catch(error){
  if(stopping)return record;
  record.status='failed';record.error=String(error.message||error);record.notes=walker.notes.splice(0);
  record.exceptions=walker.tab.exceptions.splice(0);record.consoleErrors=walker.tab.consoleErrors.splice(0);
  console.log('  FAILED '+key+' · '+record.error);
  try{const file=path.join(output,size.label,'failed',screen.name+'.png');await mkdir(path.dirname(file),{recursive:true});await walker.tab.screenshot(file,writeFile);record.failureShot=path.relative(output,file)}catch{}
  // Start the next screen from a clean page; replace the tab if the page no longer answers.
  try{await walker.reload()}catch{await walker.close().catch(()=>{});walker=await Walker.open(chrome.endpoint,server.url+'/index.html',{...size,canvas:values.canvas})}
 }finally{clearTimeout(timer)}
 return record;
}

async function contactSheets(){
 const names=order.filter(name=>chosen.some(s=>s.shots.includes(name))&&results.sizes.some(label=>results.captures[name+'@'+label]));
 if(!names.length)return;
 const dir=path.join(output,'sheets');await mkdir(dir,{recursive:true});
 const tab=await Tab.open(chrome.endpoint);
 try{
  await tab.send('Page.enable');await tab.send('Runtime.enable');
  const all=results.sizes.map(label=>{const [w,h]=label.split('x').map(Number);return {label,width:w,height:h}});
  const column=Math.min(960,Math.max(...all.map(s=>s.width))),gap=16;
  const width=all.length*column+(all.length+1)*gap,height=Math.max(...all.map(s=>Math.round(column*s.height/s.width)))+86;
  await tab.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  const page=path.join(dir,'_sheet.html');
  for(const name of names){
   const cells=all.map(s=>{const c=results.captures[name+'@'+s.label],r=results.screens[screens.find(x=>x.shots.includes(name)).name+'@'+s.label];
    const flags=c?flagText(c):'';
    return '<figure><figcaption><b>'+s.label+'</b> '+(c?'':'<i>not captured'+(r?.status==='failed'?' · screen failed':'')+'</i>')+'<small>'+flags+'</small></figcaption>'+(c?'<img src="/__walk/'+encodeURI(c.file)+'">':'<div class="none"></div>')+'</figure>'}).join('');
   await writeFile(page,'<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#11161b;color:#e8eef0;font:15px/1.3 ui-monospace,Menlo,monospace}h1{font-size:19px;margin:10px '+gap+'px 6px}main{display:flex;gap:'+gap+'px;padding:0 '+gap+'px;align-items:flex-start}figure{margin:0;width:'+column+'px}figcaption{height:26px}small{color:#ffb65c;margin-left:10px}i{color:#ff7d6e}img{display:block;width:100%;outline:1px solid #3c4a52}.none{height:200px;outline:1px dashed #5a3a3a}</style><h1>'+number(name)+' '+name+' · '+results.renderer+'</h1><main>'+cells+'</main>');
   await tab.send('Page.navigate',{url:server.url+'/__walk/sheets/_sheet.html?'+encodeURIComponent(name)});
   await tab.waitFor('document.readyState==="complete"&&[...document.images].every(i=>i.complete&&i.naturalWidth>0)',15000,'the contact sheet images for '+name);
   await tab.screenshot(path.join(dir,name+'.png'),writeFile);
  }
  await rm(page,{force:true});
 }finally{await tab.close()}
}

function summary(){
 const cell=c=>{
  if(!c)return '—';
  return flagText(c)||'ok';
 };
 const lines=['# Menu walk · '+results.renderer,'','Started '+results.started+'. Sizes: '+results.sizes.join(', ')+'.','',
  'Cell legend: `out` text or controls outside the window, `clip` text cut by its box, `hscroll` horizontal scrollbars, `small` controls under 24 px, `overlap` flight panels whose text or controls cross (box-only intersections are in metrics.json), `exc` page exceptions, `err` console errors. `—` means not captured.','',
  '|Capture|Screen|'+results.sizes.join('|')+'|','|-|-|'+results.sizes.map(()=>'-').join('|')+'|'];
 for(const name of order){
  const screen=screens.find(s=>s.shots.includes(name));if(!results.sizes.some(s=>results.screens[screen.name+'@'+s]))continue;
  lines.push('|'+number(name)+' '+name+'|'+screen.name+'|'+results.sizes.map(s=>cell(results.captures[name+'@'+s])).join('|')+'|');
 }
 const failed=Object.values(results.screens).filter(r=>r.status==='failed');
 lines.push('','## Screens that could not be driven','');
 lines.push(...(failed.length?failed.map(r=>'- '+r.screen+' at '+r.size+': '+r.error+(r.failureShot?' (`'+r.failureShot+'`)':'')):['None.']));
 const exceptions=new Map(),errors=new Map(),notes=new Map();
 const add=(map,text,where)=>map.set(text,[...(map.get(text)||[]),where]);
 for(const c of Object.values(results.captures)){for(const e of c.exceptions)add(exceptions,e,c.capture+'@'+c.size);for(const e of c.consoleErrors)add(errors,e,c.capture+'@'+c.size);for(const n of c.notes)add(notes,n,c.capture+'@'+c.size)}
 for(const r of failed){for(const e of r.exceptions||[])add(exceptions,e,r.screen+'@'+r.size);for(const e of r.consoleErrors||[])add(errors,e,r.screen+'@'+r.size);for(const n of r.notes||[])add(notes,n,r.screen+'@'+r.size)}
 const section=(title,map)=>{lines.push('','## '+title,'');lines.push(...(map.size?[...map].map(([text,where])=>'- '+text.replace(/\s+/g,' ').slice(0,400)+' · '+where.length+'× (first: '+where[0]+')'):['None.']))};
 section('Page exceptions',exceptions);section('Console errors',errors);section('Driver notes',notes);
 results.totals={captures:Object.keys(results.captures).length,failedScreens:failed.length,exceptions:[...exceptions.values()].flat().length,consoleErrors:[...errors.values()].flat().length};
 return lines.join('\n')+'\n';
}

let code=0;
try{
 await access(values.chrome);
 await mkdir(output,{recursive:true});
 server=await startServer(root,Number(values.port),output);
 chrome=await startChrome(Number(values['cdp-port']),values.chrome);
 console.log('Menu walk · '+results.renderer+' · '+chosen.length+' screens · '+sizes.map(s=>s.label).join(', ')+' · '+server.url+' · '+chrome.endpoint);
 for(const size of sizes){
  console.log(size.label);
  walker=await Walker.open(chrome.endpoint,server.url+'/index.html',{...size,canvas:values.canvas});
  const actual=await walker.js('renderer.gl?"webgl":"canvas"');
  if(actual!==results.renderer)throw Error('Asked for the '+results.renderer+' renderer but the game started '+actual);
  for(const screen of chosen){
   const began=Date.now(),record=await runScreen(screen,size);
   if(record.status==='ok')console.log('  '+screen.name.padEnd(14)+record.captured.length+' captures · '+((Date.now()-began)/1000).toFixed(1)+' s');
  }
  await walker.close();walker=null;await sleep(150);
 }
 await contactSheets();
}catch(error){
 code=1;results.driverErrors.push(String(error.stack||error));console.error('Driver error: '+(error.stack||error));
}finally{
 try{
  const text=summary();
  await mkdir(output,{recursive:true});await writeFile(path.join(output,'summary.md'),text);await writeFile(path.join(output,'metrics.json'),JSON.stringify(results,null,1)+'\n');
  const t=results.totals;console.log(t.captures+' captures · '+t.failedScreens+' failed screens · '+t.exceptions+' page exceptions · '+t.consoleErrors+' console errors · '+path.join(output,'summary.md'));
  if(t.failedScreens||t.exceptions)code=1;
 }catch(error){code=1;console.error('Could not write the report: '+error.message)}
 await shutdown();
}
process.exit(code);
