#!/usr/bin/env node
// Join the shipped campaign definitions, staged world probes and optional
// Chrome ledger. Never infer human approval from an asset or a ledger row.
import {readFileSync,statSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {parseArgs} from 'node:util';
import {spawnSync} from 'node:child_process';
import {game} from '../game-vm.mjs';

const root=resolve(process.env.GAME_ROOT||fileURLToPath(new URL('../../',import.meta.url)));
const campaigns=['classic','register'];
// Key images for scenes without a common room table. Other rooms are
// discovered from the step itself. Captures and alternate cuts need review.
const plates={
 1:['hearth-landing-rain','hearth-footboard','hearth-admissions','hearth-aisle','hearth-entrance','hearth-counter','hearth-booth','hearth-handover'],
 2:['hearth-counter-dry','hearth-customs-key','hearth-witness','hearth-service-stairs','slate-receiving-deck'],
 3:['sunward-briefing','hearth-apron-warning','hearth-booth-dry'],
 4:['hearth-casualty-roll','hearth-pad-standoff','beckford-lab','lantern-workshop','tobin-workshop'],
 5:['tobin-back-door','tobin-workshop','university-table','university-table-empty','university-docket-empty'],
 6:['hovis','wager-bar','wager-deck','wager-payout','bellwether-mine','tobin-inquiry','quill-reunion']
};

// Both stories start with step:0:0. Older pilots recorded the command line
// but only recent ledgers store the slot explicitly.
function ledgerSlot({slot,argv=[]}={}){
 const flag=argv.findIndex(arg=>arg==='--slot'||arg.startsWith('--slot='));
 const selected=flag===-1?undefined:argv[flag]==='--slot'?argv[flag+1]:argv[flag].slice(7);
 if(flag!==-1&&(!campaigns.includes(selected)||slot&&slot!==selected))throw Error('Invalid or conflicting campaign in browser ledger');
 if(slot!=null&&!campaigns.includes(slot))throw Error('Unknown campaign in browser ledger');
 return slot??selected??'classic';
}

// Only accept the campaign driver's story records. A job, a stopped row
// or a changed order must not fill a gap. Dynamic wording can cause a
// mismatch, so expose it for inspection instead of failing the build.
export function observations(chapter,ledger){
 if(chapter.slot&&chapter.slot!==ledgerSlot(ledger.meta))return;
 const observed=new Set(),changed=new Set(),unfinished=new Set();
 for(const r of [...ledger.rows,...(ledger.openRows||[])]){
  const s=chapter.steps[r.index];
  if(r.type!=='step'||r.key!=='step:'+(chapter.number-1)+':'+r.index||!s)continue;
  if(r.incomplete||r.open)unfinished.add(r.index);
  else if(s.kind!==r.kind||s.order!==r.objective&&!s.phaseOrders?.includes(r.objective))changed.add(r.index);
  else observed.add(r.index);
 }
 return {observed:[...observed],changed:[...changed],unfinished:[...unfinished],
  unobserved:chapter.steps.flatMap((_,i)=>observed.has(i)?[]:[i]),
  anomalies:ledger.anomalies?.length||0,exceptions:ledger.uncaughtExceptions?.length||0,
  started:ledger.meta?.started,skippedScenes:ledger.meta?.skipScenes};
}

// Read the encoded canvas size, without adding a decoder dependency.
// The cover estimate assumes full-bleed art at the review viewport.
function imageSize(file){
 const b=readFileSync(file);
 if(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP'||b.readUInt32LE(4)+8!==b.length)
  throw Error('invalid WebP '+file);
 switch(b.toString('ascii',12,16)){
  case 'VP8X':return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];
  case 'VP8L':return [1+(b.readUInt32LE(21)&16383),1+((b.readUInt32LE(21)>>>14)&16383)];
  case 'VP8 ':return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383];
  default:throw Error('unknown WebP layout '+file);
 }
}

// The standing rigs and the seated pair use different bind meshes.
// Exercise the seated solver and inspect the actual submissions, including
// a sample between two recorded targets. This does not rasterize pixels.
function handover(run,images){
 const seated=run('hearthSeated'),cast=run('motorCast');
 const bytes=readFileSync(join(root,seated.path));
 const take=seated.install(gunzipSync(bytes),h=>new TextDecoder().decode(h));
 const roomAt=run(`(()=>{
  p=newPilot('classic');spawnLocal();p.hearthConcern='lonner';
  const record={outfit:hearthMeetings.outfit.length,bayView:'pair'};
  return age=>{
   const view={age,clock:4.2+age};
   return hearthSeated.stage(motorPoolParty(record,view),record,view);
  };
 })()`);
 const actors=[],samples=[0,114.5,take.frames.length-1];
 for(const role of ['rook','kade']){
  const {mesh,meta}=take.cast[role];
  if(!mesh.surfaceAtlas||!mesh.castIndex.length||mesh.castIndex.length%3||
     mesh.uv.length!==2*meta.vertices||!mesh.uv.every(Number.isFinite))throw Error('invalid seated '+role);
  images.add(mesh.surfaceAtlas);
  actors.push({role,revision:meta.revision,vertices:meta.vertices,triangles:mesh.castIndex.length/3,texture:mesh.surfaceAtlas});
 }
 for(const frame of samples){
  const room=roomAt(frame/60);
  for(const {role,texture} of actors){
   const actor=room.cast.find(a=>a.role===role);
   if(actor?.fitted!==take.cast[role])throw Error('missing seated '+role+' at '+frame);
   let mesh;
   cast.draw(actor,room.age,{castRig:true,mesh(_,build){mesh=build()}});
   if(mesh?.surfaceAtlas!==texture||!mesh.castRig?.rows.every(Number.isFinite)||!mesh.castRig.rows.some(Boolean))
    throw Error('invalid seated pose '+role+' at '+frame);
  }
 }
 return {file:seated.path,frames:take.frames.length,samples,actors};
}

// Check both render paths. The light index is specific to the full model
// and the game rejects it if the study, index bounds or vertex count differs.
function checkStoryCast(run,errors){
 const story=run('storyCast'),light=run('castLight'),list=[];
 for(const role of story.roles){
  try{
   const file=story.path(role),atlas=story.atlas(role),lite=light.file(file);
   const model=story.install(role,gunzipSync(readFileSync(join(root,file))));
   light.install(model,gunzipSync(readFileSync(join(root,lite))));
   const {mesh,xyz,finish}=model;
   if(xyz.length!==finish.length*3||mesh.uv.length!==finish.length*2||
      !xyz.every(Number.isFinite)||!mesh.uv.every(Number.isFinite)||!mesh.castIndex.length||
      !model.light.index.length||model.light.index.length%3)throw Error('invalid geometry');
   const texture=run('key=>Art.url(key)')(atlas);
   if(!texture||!statSync(join(root,texture)).size)throw Error('missing surface '+atlas);
   list.push({role,file,atlas,light:lite,vertices:finish.length,triangles:mesh.castIndex.length/3,lightTriangles:model.light.index.length/3});
  }catch(e){errors.push('story cast '+role+' · '+e.message)}
 }
 return list;
}

export function auditStory({ledger}={}){
 const run=game(),errors=[],chapters=[],cast=run('motorCast'),display=run('DisplayNames.text');
 const pathFor=run('path=>Art.url(path)');
 const roomTables=run('({quillRoom:quillRooms,krellRoom:krellRooms,yardRoom:yardRooms,archRoom:archRooms,kesselRoom:kesselRooms,rescueRoom:presidentialRooms,lairRoom:lairRooms,evacRoom:evacuationRooms})');
 const stage=run(`(slot,index,i,from)=>{
  p=newPilot(slot);p.chapter=index;
  const c=allStory()[index],s=c.steps[i];
  p.system=s.system||c.system;p.port=null;p.loc=null;
  p.mission={source:'story',index,step:i,system:p.system};
  const issues=[];
  if(!systemByName(p.system))issues.push('unknown system '+p.system);
  if(from&&!systemPath(from,p.system).length)issues.push('no system path from '+from+' to '+p.system);
  if(currentDef()!==c||step()?.kind!==s.kind||!step()?.text?.trim())issues.push('missing order');
  if(s.kind==='dock'&&!issues.length){
   spawnLocal();
   const port=campaignDockTarget(s);
   if(!port||!s.targetName||port.name!==s.targetName||!port.pos.every(Number.isFinite))issues.push('unresolved berth '+s.targetName);
  }
  return issues;
 }`);
 // Probe the boundary on a fresh pilot. Real earning and deferred story
 // invitations still require a continuous run from the preceding chapter.
 const interval=run(`index=>{
  p=newPilot('classic');p.chapter=index;mode='station';beginStoryInterval();
  const work=currentStoryWork(),rank=pilotRank();
  if(!work)throw Error('missing dispatch interval');
  if(work.target==null)return {rank,gain:0};
  const gain=work.target-pilotWorth();
  p.credits+=gain-1;
  const locked=belowDispatchRank(rank+1);
  p.credits++;
  const unlocked=!belowDispatchRank(rank+1)&&work.earned;
  if(!(gain>0&&locked&&unlocked))throw Error('dispatch threshold did not hold at '+gain+' cr');
  return {rank,gain};
 }`);
 const clips=run('({line,speaker})=>VoiceBank.clips[VoiceBank.key(line,speaker)]');
 const hull=run('model=>shipMesh(model)');
 const start=run('slot=>{p=newPilot(slot);return {story:allStory(),model:ship().model}}');
 for(const slot of campaigns){
  const {story,model}=start(slot);
  let previous;
  for(const [index,c] of story.entries()){
   const number=index+1,title=display(c.title),images=new Set(),roles=[],models=new Set([model]);
   const issue=msg=>errors.push(slot+' '+number+' '+title+' · '+msg);
   if(c.number!==number||!title.trim()||!c.brief?.trim()||!c.steps.length)issue('missing chapter or briefing');
   let dispatch;
   if(slot==='classic'){
    try{dispatch=interval(index)}catch(e){issue(e.message)}
    for(const art of plates[number]||[])images.add('art/'+art+'.webp');
    if(number===1)roles.push(...Object.keys(cast.revisions));
    if(number===4)roles.push('lookout');
   }else if(slot==='register'&&number===13)images.add('art/hearth-second-shift.webp');
   const steps=c.steps.map((s,i)=>{
    const system=s.system||c.system;
    try{for(const message of stage(slot,index,i,previous))issue('step '+i+' '+message)}
    catch(e){issue('step '+i+' '+e.message)}
    previous=system;
    if(s.model!=null)models.add(s.model);
    const key=Object.keys(s).find(k=>k.endsWith('Room'));
    if(key&&roomTables[key]){
     const art=roomTables[key][s[key]]?.art;
     if(!art)issue('missing '+key+' '+s[key]);
     else images.add('art/'+art+'.webp');
     if(key==='rescueRoom'&&s[key]==='brief'){
      for(const shot of run('Object.values(flightLineCuts)'))images.add('art/night-ferry-'+shot+'.webp');
     }
    }else if(key&&!['refugeRoom','wagerRoom','bellRoom'].includes(key))issue('unmapped '+key);
    // The ledger records the active instruction, including changes on landing.
    const phaseOrders=slot==='classic'&&number===1&&s.kind==='incident'?run('Object.values(isarOrders)'):
     s.willardMeeting?run(`(()=>{
      p.port=step().targetName;
      const first=step().text;
      if(currentDef().steps[p.mission.step].willardMeeting==='moon')return [first];
      p.mission.warningRoom='bar';
      return [first,step().text];
     })()`):undefined;
    return {index:i,kind:s.kind,order:s.text,phaseOrders,displayOrder:display(s.text),system:display(system),berth:s.kind==='dock'?display(s.targetName):undefined,room:key&&s[key]};
   });
   const backgrounds=new Set(images);
   if(slot==='classic'&&number===5){
    images.add('art/pub-rook-1.webp');
    images.add(run("storyCast.atlas('voss')"));
   }
   if(c.scenes.concat(c.outro).some(f=>f.speaker==='Marta Yarrow'))images.add('art/marta-yarrow.webp');
   if(roles.includes('lookout'))images.add('art/lantern-lookout.webp');
   for(const role of roles){
    try{
     const {mesh}=cast.install(role,readFileSync(join(root,cast.path(role))));
     if(!mesh.p.length||!mesh.e.length)issue('empty rig '+role);
     if(mesh.surfaceAtlas)images.add(mesh.surfaceAtlas);
    }catch(e){issue(role+' '+e.message)}
   }
   let seated;
   if(slot==='classic'&&number===1){
    try{seated=handover(run,images)}
    catch(e){issue('seated handover '+e.message)}
   }
   for(const id of models){
    const mesh=hull(id);
    if(!mesh?.p?.length||!mesh.p.every(Number.isFinite))issue('invalid hull '+id);
    if(mesh?.surfaceAtlas)images.add(mesh.surfaceAtlas);
   }
   const artwork=[];
   for(const art of images){
    try{
     const [width,height]=imageSize(join(root,pathFor(art)));
     if(!width||!height)issue('empty '+art);
     const cover=backgrounds.has(art)?Math.max(1440/width,900/height):undefined;
     artwork.push({art,width,height,cover});
    }catch(e){issue(e.message)}
   }
   const cues=[...c.scenes,...c.outro],unmapped=[];
   for(const cue of cues){
    const file=clips(cue);
    if(!file)unmapped.push(display(cue.speaker+' · '+cue.line));
    else if(!statSync(join(root,file),{throwIfNoEntry:false})?.size)issue('missing cue '+file);
   }
   const row={slot,number,title,dispatch,steps,artwork,roles,seated,models:[...models],cues:cues.length,unmapped};
   for(const dir of [ledger??[]].flat()){
    const file=join(dir,'chapter-'+String(number).padStart(2,'0')+'.json');
    if(!existsSync(file))continue;
    const evidence=observations(row,JSON.parse(readFileSync(file,'utf8')));
    if(!evidence)continue;
    if(row.browser)throw Error('Multiple browser ledgers for '+slot+' chapter '+number);
    row.browser=evidence;
   }
   chapters.push(row);
  }
 }
 return {chapters,fittedCast:checkStoryCast(run,errors),errors};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {values}=parseArgs({options:{json:{type:'boolean'},walkthrough:{type:'boolean'},ledger:{type:'string',multiple:true}}});
 for(const dir of values.ledger||[])if(!statSync(dir).isDirectory())throw Error('Pass the driver ledger directory');
 const report=auditStory(values);
 if(values.walkthrough){
  // Run node:test in this child directly. If the time limit is hit there
  // is no isolated worker process left running after the audit exits.
  const test=spawnSync(process.execPath,['tests/game-campaign-walkthrough.test.mjs'],{cwd:root,encoding:'utf8',timeout:3600000});
  report.walkthrough=test.status===0;
  if(!report.walkthrough)report.errors.push(test.error?.message||test.stdout+test.stderr);
 }
 if(values.json)console.log(JSON.stringify(report,null,2));
 else{
  console.log('Slot | Chapter | Dispatch gain (cr) | Orders | Berths | WebPs | Would enlarge at full-screen cover (1440×900) | Fitted roles | Script cues mapped | Browser rows matched');
  for(const c of report.chapters){
   const roles=[...c.roles,...(c.seated?.actors||[]).map(a=>'seated '+a.role)];
   const browser=c.browser;
   console.log([c.slot,c.number+' '+c.title,c.dispatch?.gain??'—',c.steps.length,
    c.steps.filter(s=>s.berth).length,c.artwork.length,c.artwork.filter(a=>a.cover>1).length,
    roles.join(', ')||'—',c.cues?(c.cues-c.unmapped.length)+'/'+c.cues:'—',
    browser?browser.observed.length+'/'+c.steps.length+' ('+browser.anomalies+' anomalies, '+browser.exceptions+' exceptions)':'—'
   ].join(' | '));
  }
  console.log('VM walkthrough',report.walkthrough==null?'not run':report.walkthrough?'passed':'failed');
  console.log('Manual review outstanding for visuals, movement, voice playback, controls, choices, pacing and save continuity.');
  for(const message of report.errors)console.error(message);
 }
 if(report.errors.length)process.exitCode=1;
}
