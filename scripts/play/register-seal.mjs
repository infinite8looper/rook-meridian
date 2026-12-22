// Continue the same pilot from Second Shift. The only purchase available
// here is an optional refill of the starter launcher's twelve spent rounds.
import assert from 'node:assert/strict';
import {readFileSync,statSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {game} from './seed-chapter.mjs';

function pilot(continuous=false){
 mountViewer=renderPortVista=renderBerthView=()=>{};
 Math.random=seeded('Vale / 3');
 const cells=()=>world.filter(e=>!e.dead&&Number.isInteger(e.sealCell)).sort((a,b)=>a.sealCell-b.sealCell);
 const mark=()=>world.find(e=>!e.dead&&e.claimWreck);
 // A valid scan can still leave enough speed to plough through the
 // casing while reeling in the evidence. Check contact even if a shield
 // absorbs all damage. Keep the game's impact response intact.
 const resolveImpact=resolveHullImpact;
 resolveHullImpact=function(from,axis,hit){
  resolveImpact(from,axis,hit);
  if(!hit.point)return;
  const body=world.find(e=>!e.dead&&(e.claimWreck||e.sealCell!=null)&&dist(hit.point,e.pos)<e.r+1);
  if(body)throw Error('Recovery collision with '+body.name+' during '+step()?.kind);
 };
 const dt=1/30;
 const events=[],names=new Set(),cues=[];
 let elapsed=0,paid=0,order,pairedPulse=0;
 AudioDeck.cue=name=>{if(name==='sealReturn'&&mode==='flight')pairedPulse++};
 function state(){
  const beams=[];
  drawSalvageTractor({beam(a,b,color,width,opt){
   if(Number.isInteger(opt?.loot?.sealCell))beams.push([opt.loot.sealCell,a,b]);
  }});
  const wreck=mark();
  return {mode,system:p.system,port:p.port,chapter:p.chapter,kind:step()?.kind,count:p.mission?.n,
   credits:p.credits,missiles:p.missiles,hull:p.hull,shield:p.shield,bots:p.bots,bats:p.bats,kills:p.kills,
   pose:p.port?null:[flight.pos,flight.yaw,flight.pitch,flight.roll],
   objective:obj()?.name,wreck:wreck&&[wreck.pos,wreck.yaw,wreck.pitch],
   elapsed:p.mission?.sealSite?.elapsed,spin:wreck&&wreck.roll,read:wreck?.readSeal,
   rotations:cells().map(e=>[e.sealCell,e.yaw,e.pitch,e.roll]),
   cells:cells().map(e=>({id:e.sealCell,name:e.name,pos:e.pos,pull:e.tractor,attached:!!flight.tractorTargets?.has(e)})),
   beams:beams.sort((a,b)=>a[0]-b[0])};
 }
 function load(json){
  localStorage.setItem(slotKey('register'),json);startPilot('register');
 }
 function event(label){
  const e=obj();
  events.push({label,seconds:+elapsed.toFixed(2),system:DisplayNames.text(p.system),
   objective:DisplayNames.text(p.port||e?.name),range:e&&!p.port?Math.round(dist(flight.pos,e.pos)):undefined,
   kind:step()?.kind,hull:Math.floor(p.hull),shield:Math.floor(p.shield),credits:p.credits,missiles:p.missiles});
 }
 function checkpoint(name,reload=false){
  if(names.has(name))return;
  names.add(name);event(name);save();
  const json=localStorage.getItem(slotKey('register'));
  exportStage(name,json,JSON.stringify(state()));
  if(reload&&!continuous){load(json);event('resume '+name)}
 }
 function launch(json,reverse,restock){
  load(json);
  if(mode!=='station'||p.slot!=='register'||p.chapter!==2||p.mission||
   p.port!==Story[1].steps.at(-1).targetName||p.missiles!==0)throw Error('Expected the empty-launcher 2-dispatch.json pilot');
  order=reverse?[1,0]:[0,1];
  event('Second Shift paid');
  if(restock){
   const before=p.credits;
   doAction('service');
   for(let i=0;i<3;i++)doAction('supply:missiles');
   paid=before-p.credits;
   if(paid<=0||p.missiles!==12)throw Error('Could not restock');
   event('Restocked');
   if(!continuous){save();startPilot('register')}
  }
  accept();
 }
 function accept(){
  if(valeDispatch()?.title!==Story[p.chapter].title)throw Error('Missing dispatch at '+p.port);
  doAction('dock:dispatch');
  if(!ui.innerHTML.includes('data-action="acceptstory"'))throw Error('No accept button at '+p.port);
  doAction('acceptstory');
 }
 function recover(){
  const n=p.mission.n;
  if(n===0)checkpoint('salvage');else checkpoint('one',true);
  const cell=cells().find(e=>e.sealCell===order[n]);
  if(!cell)throw Error('Missing memory cell '+order[n]+' / '+JSON.stringify(state()));
  if(!cell.tractor){
   if(!inTractorRange(cell))throw Error('Cell beyond reach '+cell.name);
   if(target()!==cell){
    keyFlight('KeyL',{});doAction('contactband:Loot');
    if(!ui.innerHTML.includes('data-action="contact:'+cell.id+'"'))throw Error('Missing from Loot '+cell.name);
    doAction('contact:'+cell.id);
    if(navChoice!==cell.id||!contactSummary(cell).includes('data-action="lock:'+cell.id+'"'))throw Error('No target action');
    doAction('lock:'+cell.id);
    event('Target only');
   }
   if(target()!==cell)throw Error('Cannot lock '+cell.name);
   const key='start-'+n;
   if(names.has(key))throw Error('Lost tether on '+cell.name);
   names.add(key);
   keyFlight('KeyB',{shiftKey:true});event('Tractor '+cell.name);
   if(!cell.tractor)throw Error('No tether on '+cell.name);
   return;
  }
  if(!n&&cell.tractor.haul===null&&cell.tractor.reach>0)checkpoint('extend',true);
  if(cell.tractor.haul>0&&cell.tractor.haul<.65)checkpoint(n?'second':'tow',true);
 }
 function tick(){
  if(mode==='cine'){
   if(!cinema)throw Error('Stuck after briefing');
   cues.push(cinema.number);advanceScene();return;
  }
  if(mode==='approach'){approachFrame(dt);elapsed+=dt;return}
  if(mode==='station'){
   if(flight.portRequest){updatePortDeparture(dt);elapsed+=dt;return}
   if(p.chapter!==3||p.mission||p.port!==Story[2].steps.at(-1).targetName)throw Error('Unexpected berth '+p.port);
   checkpoint('dispatch',true);accept();return;
  }
  if(mode!=='flight')throw Error('Unexpected '+mode+' / '+JSON.stringify(events.slice(-3)));
  if(p.chapter===3){
   if(p.mission?.index!==3||step()?.kind!=='scan'||!valeHelmControl())throw Error('Could not leave for The Bidder');
   checkpoint('bid');return;
  }
  const local=p.system===p.mission.system,kind=step().kind;
  if(!local)checkpoint('launch');
  else if(kind==='salvage')recover();
  else{
   checkpoint(kind);
   if(kind==='scan'&&flight.speed>0&&dist(flight.pos,obj().pos)<245)checkpoint('approach',true);
  }
  if(!transit&&!warp&&kind!=='salvage'){
   const next=valeHelmControl();
   if(next){event(next.label);doAction(next.action)}
  }
  if(mode==='flight'){
   const stepTime=!local ? .1 : kind==='salvage' ? 1/120 : dt;
   updateFlight(stepTime);elapsed+=stepTime;
  }
 }
 function run(){
  for(let i=0;i<12000&&!names.has('bid');i++)tick();
  if(!names.has('bid'))throw Error('Stalled '+JSON.stringify(events.slice(-5)));
  return JSON.stringify({events,paid,order,cues,pairedPulse,continuous,next:valeHelmControl()?.label});
 }
 return {launch,run,state,load};
}
// Load each exported pilot into an otherwise empty game. Compare the live
// tether as drawn, the cargo itself and the tractor queue separately.
function restored(json){
 const {run,context}=game({startFree:false});
 context.data=json;
 run('const test=('+pilot.toString()+')();test.load(data)');
 return run;
}
function snapshot(run){return JSON.parse(run('JSON.stringify(test.state())'))}
function verifyState(name,{json,state}){
 const run=restored(json);
 assert.deepEqual(snapshot(run),state,'Changed on restore at '+name);
 // Let a restored live beam complete unaided. Do not let a fresh Orders
 // click hide a stale target, an extra pickup or a detached tractor.
 if(state.beams.length){
  const attached=state.cells.filter(e=>e.attached);
  assert.equal(attached.length,1);
  assert.equal(state.objective,attached[0].name,'Orders lost the attached cell at '+name);
  assert.equal(state.beams[0][0],attached[0].id,'Wrong cell illuminated at '+name);
  run('for(let i=0;i<180;i++)updateFlight(1/120)');
  const end=snapshot(run);
  assert.equal(end.beams.length,0);
  assert.equal(end.credits,state.credits);
  assert.deepEqual(end.cells.map(e=>e.id),state.cells.filter(e=>!e.pull).map(e=>e.id));
  assert.equal(end.kind,state.count?'dock':'salvage');
  if(!state.count)assert.equal(end.count,1);
 }
 return {name,kind:state.kind,count:state.count,cells:state.cells.map(e=>e.id),beams:state.beams.length};
}

// B should get both cells in one input. Reload both while the filaments
// extend and again on the return stroke, without pressing B a second time.
function bothCells(json){
 const run=restored(json),before=snapshot(run);
 run("keyFlight('KeyB',{})");
 const phases=[];
 for(let i=1;i<=240;i++){
  run('updateFlight(1/120)');
  if(i!==1&&i!==70)continue;
  const state=snapshot(run);
  assert.equal(state.beams.length,2);
  assert.deepEqual(state.beams.map(b=>b[0]),[0,1]);
  assert.ok(state.cells.every(e=>e.attached&&(i===1?e.pull?.haul===null:e.pull?.haul>0)));
  run("save();startPilot('register')");
  assert.deepEqual(snapshot(run),state,'Paired tethers changed at frame '+i);
  phases.push({frame:i,beams:state.beams.length});
 }
 const end=snapshot(run);
 assert.equal(end.kind,'dock');
 assert.equal(end.cells.length,0);
 assert.equal(end.beams.length,0);
 assert.equal(end.credits,before.credits);
 return phases;
}
// Use only Orders for this branch, beginning before the marker scan.
// Unidentified fragments must not yield a cell to the area tractor.
function ordersOnly(json){
 const run=restored(json);
 run("keyFlight('KeyB',{})");
 const before=snapshot(run);
 assert.equal(before.kind,'scan');
 assert.equal(before.cells.length,2);
 assert.ok(before.cells.every(e=>!e.attached&&!e.pull));
 const labels=JSON.parse(run(`(()=>{
  const labels=[];
  for(let i=0;i<600&&step()?.kind!=='dock';i++){
   const action=valeHelmControl();
   if(action){labels.push({kind:step()?.kind,key:action.key,label:action.label});doAction(action.action)}
   updateFlight(1/60);
  }
  return JSON.stringify(labels);
 })()`));
 const after=snapshot(run);
 assert.equal(after.kind,'dock');
 assert.equal(after.cells.length,0);
 assert.equal(after.credits,before.credits);
 assert.equal(labels.filter(e=>e.kind==='salvage'&&e.key==='KeyE').length,2);
 return labels.map(e=>e.label);
}
export function flySeal({from,restock=false,reverse=false,continuous=false,out}){
 if(out)assert.ok(statSync(out).isDirectory(),'Expected a directory for exported pilots');
 const data=readFileSync(from,'utf8');
 const spoken=[],{run,context}=game({spoken,startFree:false}),checkpoints=new Map();
 context.exportStage=(name,json,state)=>checkpoints.set(name,{json,state:JSON.parse(state)});
 context.data=data;
 run('const test=('+pilot.toString()+')('+continuous+');test.launch(data,'+reverse+','+restock+')');
 const report=JSON.parse(run('test.run()',180000));
 const point=name=>{
  assert.ok(checkpoints.has(name),'Missing '+name+' checkpoint');
  return checkpoints.get(name).state;
 };
 const {order}=report,wreck=point('scan').wreck,salvage=point('salvage'),receipt=point('dispatch');
 assert.ok(wreck,'Missing wreck marker');
 for(const name of ['approach','salvage','tow','one','second','dock'])assert.deepEqual(point(name).wreck,wreck,name+' wreck moved');
 assert.equal(report.pairedPulse,1);
 assert.ok(!point('approach').read&&salvage.read&&point('dock').read);
 assert.notEqual(point('scan').spin,salvage.spin);
 assert.deepEqual(point('approach').cells.map(e=>e.pos),salvage.cells.map(e=>e.pos));
 assert.deepEqual(salvage.cells.map(e=>e.id),[0,1]);
 assert.notEqual(salvage.cells[0].name,salvage.cells[1].name);
 assert.equal(point('extend').cells[order[0]].pull.haul,null);
 assert.equal(point('extend').beams[0][0],order[0]);
 assert.equal(point('tow').beams.length,1);
 assert.equal(point('tow').beams[0][0],order[0]);
 assert.ok(point('tow').cells[order[0]].pull.haul>0);
 assert.equal(point('one').count,1);
 assert.deepEqual(point('one').cells,[salvage.cells[order[1]]]);
 assert.equal(point('one').objective,salvage.cells[order[1]].name);
 assert.equal(point('second').beams[0][0],order[1]);
 assert.equal(point('dock').cells.length,0);
 assert.equal(point('dock').beams.length,0);
 assert.equal(report.paid,restock?300:0);
 assert.equal(receipt.missiles,restock?12:0);
 assert.equal(receipt.kills,point('launch').kills);
 assert.equal(receipt.credits,report.events[0].credits-report.paid+run('Story[2].reward'));
 assert.equal(point('bid').credits,receipt.credits);
 assert.deepEqual(report.cues,[3,3,3,3,3,3,4,4,4]);
 const bank=run('VoiceBank'),[chapter,next]=run('Story.slice(2,4)');
 const orders=chapter.steps.map(step=>{
  const [speaker,line]=step.radio.split(' — ');
  return {speaker,line};
 });
 report.voices=[...chapter.scenes,...orders,...chapter.outro,...next.scenes].map(({speaker,line})=>{
  const clip=bank.clips[bank.key(line,speaker)];
  return {speaker,line,recorded:!!clip&&statSync(clip,{throwIfNoEntry:false})?.size>0,
   reached:spoken.some(cue=>cue.speaker===speaker&&cue.line===line)};
 });
 for(const cue of report.voices)assert.ok(cue.recorded&&cue.reached,'Missing recording or call for '+cue.line);
 report.restores=Array.from(checkpoints,([name,point])=>verifyState(name,point));
 report.orders=ordersOnly(checkpoints.get('approach').json);
 report.paired=bothCells(checkpoints.get('salvage').json);
 if(out)for(const [name,{json}] of checkpoints)writeFileSync(join(out,'3-'+name+'.json'),json,{flag:'wx'});
 return report;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const {values,positionals}=parseArgs({options:{from:{type:'string'},reverse:{type:'boolean'},restock:{type:'boolean'},continuous:{type:'boolean'}},allowPositionals:true});
 assert.ok(values.from&&positionals.length<=1,'Use --from=2-dispatch.json [--reverse] [--restock] [--continuous] [directory]');
 console.log(JSON.stringify(flySeal({...values,out:positionals[0]}),null,2));
}
