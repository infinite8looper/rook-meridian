// Every distinct order of the story campaign, saved where a pilot first reads it.
// tests/task-phases.json.br holds one save for each: the chapter, the step, the
// order and the pilot's file. Used by tests/task-phases-*.test.mjs.
//   node scripts/play/task-phases.mjs            print the plate for each saved order
//   node scripts/play/task-phases.mjs record     play the campaign again and rewrite the file
//   node scripts/play/task-phases.mjs fill [f]   only the second half: add what the file lacks, from f as well
// The walkthrough settles some flights without flying them. Those are flown by the
// pilot in task-follow.mjs, and an order recorded earlier stays while the game still gives it.
// Recording takes about ten minutes. Do it after adding or rewording story steps.
import fs from 'node:fs';
import zlib from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {game,walkthroughSource} from './seed-chapter.mjs';
import {follower,followStory} from './task-follow.mjs';

const file=new URL('../../tests/task-phases.json.br',import.meta.url);
const read=from=>JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(from)));
export const phases=()=>read(file);

// Open one save and read the plate, as a pilot who presses Continue sees it.
export function phaseReader(){
 const {run,context,updateFlightHud}=game({startFree:false});context.refreshHud=updateFlightHud;
 run(`mountViewer=()=>{};var notices=[];notify=t=>{notices.push(DisplayNames.text(String(t)))};
  var openSave=json=>{localStorage.setItem(slotKey('classic'),json);notices=[];startPilot('classic');if(mode==='flight')updateFlight(.05)};
  var readPlate=()=>{
   if(mode!=='flight')return {mode};
   refreshHud();if(flightBroadcastName())return {scene:flightBroadcastName()};
   const D=x=>DisplayNames.text(x||''),t=currentTask(),o=flight.order||{},c=t&&taskControl(t.action,'keyboard');
   return {order:D(o.text),hint:D(o.hint),goal:D(t?.goal),state:t?.state,verb:t?.action.verb||'',object:D(t?.action.object),command:t?.action.command||'',cap:c?.cap||'',press:c?.press||'',progress:D(t?.progress),unresolved:!t||!!t.unresolved};
  };
  var helmSign=()=>JSON.stringify([mode,p.system,focusId,flight.auto,flight.autoMode,!!flight.sequence,!!transit,!!warp,flight.dockingWait,!!heldDockOrder(),flight.rearLook,world.filter(e=>e.tractor).length,!!p.mission?.expeditionState?.outerFlight?.lock,p.mission?.step]);
  // Press what the plate says. Something must change, or a message must say why not.
  var pressPlate=()=>{
   const r=readPlate();if(r.state!=='act'||!r.press)return r;
   const before=helmSign();notices=[];doAction(r.press);if(mode==='flight')refreshHud();
   if(helmSign()===before&&!notices.length)r.silent=true;
   return r;
  };`);
 return {run,context,open(row){context.savedPilot=row.save;run('openSave(savedPilot)');return JSON.parse(run('JSON.stringify(pressPlate())'))}};
}
const orderKey=(ch,step,text)=>[ch-1,step-1,text.replace(/[0-9][0-9.,]*/g,'8')].join('/');
// Save the pilot's file the first time each order is on the plate. A missile takes
// the plate over, so a save made with one inbound gives way to the next clear one.
function watchOrders(run,rows,seen){
 const context=run('globalThis');
 const chased=new Map();
 context.keepPhase=(json,key,inbound)=>{
  const row=JSON.parse(json);
  if(chased.has(key))Object.assign(chased.get(key),row);else rows.push(row);
  if(inbound)chased.set(key,row);else chased.delete(key);
 };
 context.freshPhase=(key,inbound)=>inbound?!seen.has(key)&&!chased.has(key):!seen.has(key)&&!!seen.add(key);
 run(`{let busy=false,last='',n=0;
  const look=()=>{
   if(busy||mode!=='flight'||!p?.mission)return;busy=true;
   try{
    const s=p.mission.expeditionState,quick=[p.chapter,p.mission.step,s?.phase,flight.order?.text].join('|');
    if(quick===last&&++n%6)return;last=quick;
    refreshHud();if(flightBroadcastName())return;
    const text=DisplayNames.text(flight.order?.text||'');
    const key=[p.chapter,p.mission.step,text.replace(/[0-9][0-9.,]*/g,'8')].join('/'),inbound=!!homingMissile();
    if(!freshPhase(key,inbound))return;
    save();keepPhase(JSON.stringify({ch:p.chapter+1,step:p.mission.step+1,text,save:localStorage.getItem(slotKey(p.slot))}),key,inbound);
   }finally{busy=false}
  };
  {const shipped=updateRadio;updateRadio=function(){const r=shipped.apply(this,arguments);look();return r}}
  {const shipped=updateFlight;updateFlight=function(){const r=shipped.apply(this,arguments);look();return r}}}`);
}
function record(){
 const {run,context,updateFlightHud}=game(),rows=[],seen=new Set();context.refreshHud=updateFlightHud;
 watchOrders(run,rows,seen);
 run(walkthroughSource('classic').body,3600000);
 return rows;
}
function fill(rows,earlier){
 const seen=new Set(rows.map(r=>orderKey(r.ch,r.step,r.text))),{open}=phaseReader();
 for(const row of earlier){
  const text=open(row).order,key=text&&orderKey(row.ch,row.step,text);
  if(key&&!seen.has(key)){seen.add(key);rows.push({...row,text})}
 }
 const run=follower();watchOrders(run,rows,seen);
 const story=JSON.parse(run("p=newPilot('classic');JSON.stringify(allStory().map(d=>d.steps.map(s=>s.kind)))"));
 story.forEach((kinds,c)=>kinds.forEach((kind,s)=>{
  if(kind==='dock'||rows.some(r=>r.ch===c+1&&r.step===s+1))return;
  const leg=followStory(run,'classic',c,s,{seconds:400});console.log((c+1)+'.'+(s+1)+' flown · '+leg.end+' · '+leg.seconds+' s');
 }));
 rows.sort((a,b)=>a.ch-b.ch||a.step-b.step);
 fs.writeFileSync(file,pack(rows));
 console.log(rows.length+' orders recorded');
}
export function pack(rows){
 const {BROTLI_PARAM_LGWIN,BROTLI_PARAM_QUALITY}=zlib.constants;
 return zlib.brotliCompressSync(Buffer.from(JSON.stringify(rows)),{params:{[BROTLI_PARAM_LGWIN]:24,[BROTLI_PARAM_QUALITY]:9}});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const earlier=process.argv[3];
 if(process.argv[2]==='record'){const before=phases();fill(record(),before)}
 else if(process.argv[2]==='fill')fill(phases(),earlier?read(earlier):[]);
 else{const {open}=phaseReader();for(const row of phases()){const r=open(row);console.log([row.ch+'/'+row.step,r.order||r.scene||r.mode,r.state+' '+r.verb+' '+r.object+' ['+r.cap+'] '+r.progress,r.hint,r.unresolved?'UNRESOLVED':'',r.silent?'SILENT':''].join(' | '))}}
}
