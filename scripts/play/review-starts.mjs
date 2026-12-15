// Developer-only starts in a disposable build. Never called by build.mjs.
// Each page gets an in-memory pilot store before any gameplay code runs.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {builtGameFingerprint} from '../previews/build-fingerprint.mjs';
import {captureParts} from '../previews/parts.mjs';

// Runs inside the game page. Freight moor cameras draw the world directly
// and have no painted station window or dockVista.
export function reviewDrawPhase(){
 if(mode==='approach')return flight.sequence?.kind||'approach';
 if(mode!=='station')return mode==='flight'?'flight':null;
 const rig=dockedWalkerRig();
 if(rig){
  const visit=world.find(e=>!e.dead&&e.npcPort?.port===rig.id&&['approach','launch'].includes(e.npcPort.phase));
  return visit?'rail '+visit.npcPort.phase:'rail';
 }
 return dockVista?(flight.portRequest?.kind==='launch'?'queue':'bay'):null;
}

// Separate first-time DOM work from the rail. Only the private mount
// diagnostic forces style and layout, after the finished frame. Never
// compare its total with a normal launch without accounting for that read.
export function reviewMountProfile(now){
 let active=false,started,done=false,actionAt;
 const rows=[];
 // Count only a launch released inside the action itself. Queue time
 // is intentional and an idle gallery can be up to one redraw old.
 const action=doAction;
 doAction=function(name,...args){
  if(done||name!=='launch'||actionAt!=null)return action.call(this,name,...args);
  actionAt=now();
  try{return action.call(this,name,...args)}finally{actionAt=undefined}
 };
 function record(name,fn){
  return function(...args){
   if(!active)return fn.apply(this,args);
   const start=now(),result=fn.apply(this,args);
   rows.push([name,now()-start]);
   return result;
  };
 }
 const mount=showHUD;
 showHUD=function(...args){
  if(!done&&flight.sequence?.kind==='launch'&&flight.sequence.surfaceAge==null){
   active=true;started=now();
  }
  const result=mount.apply(this,args);
  if(active)rows.push(['Mount HUD',now()-started]);
  return result;
 };
 setBackdrop=record('Backdrop',setBackdrop);
 maneuverStrip=record('Strip markup',maneuverStrip);
 updateHUD=record('Update HUD',updateHUD);
 updateManeuverStrip=record('Strip',updateManeuverStrip);
 updateTargetPanel=record('Target',updateTargetPanel);
 updateFlightPanelControls=record('Panel keys',updateFlightPanelControls);
 updateWeaponHUD=record('Equipment',updateWeaponHUD);
 updateFlightConsole=record('Console keys',updateFlightConsole);
 const proto=SpaceRenderer.prototype;
 chaseCam=record('Camera',chaseCam);
 proto.resize=record('Scene size',proto.resize);
 renderWorld=record('World',renderWorld);
 resizeOverlay=record('Overlay size',resizeOverlay);
 installDeck=record('Panel markup',installDeck);
 cockpitHardware=record('Switches',cockpitHardware);
 cockpitConsole=record('Console',cockpitConsole);
 drawDeckDisplays=record('Panels',drawDeckDisplays);
 overlayFlight=record('Instruments',overlayFlight);
 const rail=renderBerthView;
 renderBerthView=function(...args){
  if(!active)return rail.apply(this,args);
  const start=now(),result=rail.apply(this,args);
  const painted=now(),direct=actionAt;
  rows.push(['Rail',painted-start],['First view',painted-started]);
  if(direct!=null)rows.push(['Action to draw',painted-direct]);
  queueMicrotask(()=>{
   const style=now();
   getComputedStyle(ui).display;
   const layout=now();
   ui.getBoundingClientRect();
   const ready=now();
   rows.push(['Pending style',layout-style],['Pending layout',ready-layout]);
   if(direct!=null)rows.push(['Action through layout',ready-direct]);
  });
  active=false;done=true;
  return result;
 };
 return ()=>rows.filter(([,ms])=>ms>=.15).map(([name,ms])=>'\n'+name+' '+ms.toFixed(2)+' ms').join('');
}

// Optional, local-only timings for the first seconds after a pilot loads.
// A parent draw includes its children. Never add the readings together.
export function reviewDepartureProfile(now){
 const samples=new Map(),origin=now();
 let frame=null,slowest=null;
 function measure(name,fn,describe){
  return function(...args){
   if(name==='World')frame=new Map();
   const start=now(),out=fn.apply(this,args),end=now(),duration=end-start;
   if(frame&&(name==='Contact'||name==='New mesh'||name==='Texture')){
    const key=name==='Contact'?args[0].kind:name;
    const total=frame.get(key)||{count:0,ms:0};
    total.count++;total.ms+=duration;frame.set(key,total);
   }
   if(duration>1.5&&duration>(samples.get(name)?.duration||0)){
    samples.set(name,{duration,at:end-origin,detail:describe?.(args[0])});
    if(name==='World')slowest=frame;
   }
   if(name==='World')frame=null;
   return out;
  };
 }
 updateFlight=measure('Flight step',updateFlight);
 renderWorld=measure('World',renderWorld);
 drawContact=measure('Contact',drawContact,e=>e.name||e.kind);
 const proto=SpaceRenderer.prototype;
 proto.begin=measure('Sky pass',proto.begin);
 proto.finish=measure('Effects',proto.finish);
 const mesh=proto.mesh;
 const prepare=measure('New mesh',mesh,key=>typeof key==='string'?key:'instance');
 proto.mesh=function(key,...rest){
  return (this.cache.has(key)?mesh:prepare).call(this,key,...rest);
 };
 drawHangarInterior=measure('Deck',drawHangarInterior);
 drawHangarShadow=measure('Shadow',drawHangarShadow);
 getHangarRenderer=measure('Bay renderer',getHangarRenderer);
 openPortVista=measure('Open bay',openPortVista);
 prepareGalleryTraffic=measure('Bay traffic',prepareGalleryTraffic);
 parkedLayout=measure('Parking',parkedLayout);
 prepareArrivalDeck=measure('Prepare bay',prepareArrivalDeck);
 finishApproach=measure('Handoff',finishApproach);
 const bayUpload=measure('Bay upload',proto.tex,path=>path.split('/').pop());
 projectorMask=measure('Projector',projectorMask);
 coatedCanopy=measure('Canopy',coatedCanopy);
 windshieldMask=measure('Glass',windshieldMask);
 joinSkySeam=measure('Sky',joinSkySeam);
 stationTransition=measure('Clearance',stationTransition);
 approachFrame=measure('Rail',approachFrame);
 overlayFlight=measure('Instruments',overlayFlight);
 drawFlightSymbology=measure('Glass labels',drawFlightSymbology);
 windshieldInk=measure('Label canvas',windshieldInk);
 exposeWindshield=measure('Glass composite',exposeWindshield);
 drawProjectorContacts=measure('Hidden returns',drawProjectorContacts);
 rasterProjectorInk=measure('Scan reveal',rasterProjectorInk);
 const wire=hullWireSections;
 const newSections=measure('Contour',wire,mesh=>Math.round(mesh.p.length/9)+' triangles');
 hullWireSections=function(mesh){
  return (projectorHullSections.has(mesh)?wire:newSections)(mesh);
 };
 paintPilot=measure('Seat',paintPilot);
 drawCockpitProjector=measure('Hologram',drawCockpitProjector);
 drawDeckDisplays=measure('Panels',drawDeckDisplays);
 installDeck=measure('Panel markup',installDeck);
 cockpitConsole=measure('Console',cockpitConsole);
 deckPage=measure('Panel tab',deckPage);
 cockpitHardware=measure('Fittings',cockpitHardware);
 resizeOverlay=measure('Overlay size',resizeOverlay);
 showHUD=measure('Mount HUD',showHUD);
 updateHUD=measure('Update HUD',updateHUD);
 const tex=SpaceRenderer.prototype.tex;
 const upload=measure('Texture',tex,path=>path.split('/').pop());
 SpaceRenderer.prototype.tex=function(path){
  return (!path||this.images.has(path)?tex:this.showroom?bayUpload:upload).call(this,path);
 };
 return ()=>[...samples].map(([name,{duration,at,detail}])=>
  '\n'+name+' '+duration.toFixed(1)+' ms at '+(at/1000).toFixed(2)+' s'+(detail?' · '+detail.slice(0,28):'')).join('')+
  [...slowest||[]].sort((a,b)=>b[1].ms-a[1].ms).filter(([,v])=>v.ms>1.5)
   .map(([key,v])=>'\nPeak world · '+key+' × '+v.count+' · '+v.ms.toFixed(1)+' ms').join('');
}

// Injected only in private reviews. Count at most one completed world draw
// per browser callback, even when a scene renders several passes.
export function reviewFrameMeter(renderer,document,requestFrame,phase=()=> 'play',timing){
 const label=document.createElement('span');
 label.style.cssText='position:fixed;top:max(6px,env(safe-area-inset-top));right:max(6px,env(safe-area-inset-right));z-index:2147483647;pointer-events:none;background:#04151eed;color:#b9faf1;font:12px monospace;padding:5px 8px';
 label.style.whiteSpace='pre-line';
 document.body.append(label);
 const finish=renderer.finish;
 let drew=false,start,last,lastDraw,frames=0,draws=0,worst=0;
 let first,peak,peakAt,peakPhase,previous,launchPeak,dockPeak,handoffPeak;
 renderer.finish=function(...args){
  const result=finish.apply(this,args);
  drew=true;
  return result;
 };
 function reset(){
  last=start=lastDraw=undefined;frames=draws=worst=0;drew=false;
  first=previous=undefined;peak=launchPeak=dockPeak=handoffPeak=0;
  label.textContent='Measuring frame timing…';
 }
 function sample(now){
  // A callback queued during a synchronous pilot restore can be stamped
  // before the click. Compare completed callbacks on the monotonic clock.
  if(timing)now=timing.now();
  const stage=phase();
  if(!document.hidden&&stage){
   first??=now;
   if(last!=null){
    frames++;
    if(drew)draws++;
    const gap=now-(lastDraw??first);
    worst=Math.max(worst,gap);
    if(stage==='launch'||previous==='launch')launchPeak=Math.max(launchPeak,gap);
    if(stage==='dock')dockPeak=Math.max(dockPeak,gap);
    if(previous==='dock'&&stage==='bay')handoffPeak=Math.max(handoffPeak,gap);
    if(gap>peak){
     peak=gap;peakAt=(now-first)/1000;
     peakPhase=previous===stage?stage:previous+' → '+stage;
    }
   }
   previous=stage;
   if(drew)lastDraw=now;
   last=now;start??=now;
   const elapsed=now-start;
   if(elapsed>=1000){
    const rate=count=>Math.round(count*1000/elapsed);
    label.textContent=rate(draws)+' draws/s · '+rate(frames)+' ticks/s · '+Math.round(worst)+' ms max gap'+
     '\n'+(renderer.gl?'WebGL':'Canvas')+' · peak '+Math.round(peak)+' ms at '+peakAt.toFixed(1)+' s · '+peakPhase+
     (timing?'\nPilot setup '+Math.round(timing.setup)+' ms'+
      (dockPeak?' · approach '+Math.round(dockPeak)+' ms':'')+
      (handoffPeak?' · arrival '+Math.round(handoffPeak)+' ms':'')+
      (launchPeak?' · launch peak '+Math.round(launchPeak)+' ms':''):'')+(timing?.profile?.()||'');
    start=now;frames=draws=worst=0;
   }
  }else if(last!=null)reset();
  drew=false;
  requestFrame(sample);
 }
 reset();
 document.addEventListener('visibilitychange',reset);
 requestFrame(sample);
}

// A private build without recordings is also useful. When recordings
// accompany the game, check the media and every input the player loads.
async function verifyCaptures(directory,digest,gameHash){
 const file=join(directory,'previews/captures.json');
 const text=await readFile(file,'utf8').catch(e=>{if(e.code!=='ENOENT')throw e});
 if(text===undefined)return;
 const receipt=JSON.parse(text);
 if(receipt.bundleSha256!==digest||receipt.gameSha256!==gameHash)
  throw Error('This game or its assets changed after recording. Generate a fresh playable capture.');
 const allowed=new Set(Object.values(captureParts).flatMap(part=>part.files));
 const files=Object.entries(receipt.files);
 if(!files.length)throw Error('Empty capture receipt.');
 for(const [name,expected] of files){
  if(!allowed.has(name))throw Error('Unknown recording in capture receipt: '+name);
  const hash=createHash('sha256').update(await readFile(join(directory,name))).digest('hex');
  if(hash!==expected)throw Error('Capture hash mismatch: '+name);
 }
}

export async function reviewStarts(directory,examples){
 const template=await readFile(join(directory,'index.html'),'utf8');
 const script=template.match(/<script src="src\/rook-meridian\.js\?v=([a-f0-9]{16})"/);
 if(!script||!examples.length)throw Error('Use a compiled private build and a list of review flights.');
 const version=script[1];
 const digest=createHash('sha256').update(await readFile(join(directory,'src/rook-meridian.js'))).digest();
 if(!digest.toString('hex').startsWith(version))throw Error('Rebuild the game. The review index and game script are from different builds.');
 const gameHash=await builtGameFingerprint(directory);
 await verifyCaptures(directory,digest.toString('hex'),gameHash);
 // A local server can be refreshed while a pilot chooser is still in cache.
 // Load precisely the code named by the review, or ask for a reload.
 let pinned=template.replace(script[0],script[0]+' integrity="sha256-'+digest.toString('base64')+'"');
 // A cockpit layout change can leave the entire JS bundle unchanged.
 // Give each local stylesheet its own cache key and integrity check.
 for(const [tag,file] of template.matchAll(/<link rel="stylesheet" href="(src\/[\w.-]+\.css)">/g)){
  const hash=createHash('sha256').update(await readFile(join(directory,file))).digest();
  pinned=pinned.replace(tag,'<link rel="stylesheet" href="'+file+'?v='+hash.toString('hex').slice(0,16)+
   '" integrity="sha256-'+hash.toString('base64')+'">');
 }
 const starts=[];
 const ids=new Set();
 for(const {title,note,file,action,id} of examples){
  if(action!=null&&![action].flat().every(step=>typeof step==='string'&&step.length))
   throw Error('Expected a menu action or sequence of menu actions for '+title);
  const {pilot}=JSON.parse(await readFile(file,'utf8'));
  if(typeof title!=='string'||typeof note!=='string'||!['classic','free','register'].includes(pilot?.slot))throw Error('Expected an exported review pilot for '+title);
  if(id!==undefined){
   if(typeof id!=='string'||!/^[a-z][a-z0-9-]*$/.test(id)||ids.has(id))throw Error('Expected a unique review link for '+title);
   ids.add(id);
  }
  starts.push({title,note,pilot,action,id});
 }
 const data=JSON.stringify(starts).replaceAll('<','\\u003c');
 const init=`<script>
 (()=>{
  if(!['127.0.0.1','localhost','[::1]'].includes(location.hostname))throw Error("Local review only");
  const memory=new Map();
  Object.defineProperty(window,'localStorage',{value:{
   getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,String(value)),removeItem:key=>memory.delete(key)
  }});
  document.addEventListener('DOMContentLoaded',()=>{
   const menu=document.querySelector('#rehearse'),focus=new URLSearchParams(location.search).get('start');
   if(typeof validPilotRecord!=='function'||[...document.querySelectorAll('link[rel="stylesheet"][integrity]')].some(link=>!link.sheet)){
    menu.querySelector('h1').textContent='Refresh the review';
    menu.querySelector('p').textContent='The game for this review could not load. Reload to get the latest build.';
    menu.showModal();return;
   }
   let selected;
   for(const {title,note,pilot,action,id} of ${data}){
    const b=document.createElement('button'),line=document.createElement('span');
    b.textContent=title;line.textContent=note;b.append(line);menu.querySelector('nav').append(b);
    if(id&&focus===id)selected=b;
    b.onclick=()=>{
     if(!validPilotRecord(pilot))throw Error('Incompatible review pilot');
     localStorage.setItem(slotKey(pilot.slot),JSON.stringify(pilot));
     menu.remove();
     const before=performance.now();
     doAction('slot:'+pilot.slot);
     const options=new URLSearchParams(location.search),now=()=>performance.now();
     const timed=options.get('timing')==='1';
     // An empty berth can release the ship synchronously from a review action.
     const mount=timed&&options.get('profile')==='mount'?(${reviewMountProfile})(now):null;
     if(action)for(const step of [action].flat())doAction(step);
     if(timed){
      const setup=performance.now()-before;
      const profile=mount||(options.get('profile')==='1'?(${reviewDepartureProfile})(now):null);
      (${reviewFrameMeter})(renderer,document,requestAnimationFrame,${reviewDrawPhase},
       {now,setup,profile});
     }
    };
   }
   menu.showModal();
   if(selected){
    document.title=selected.firstChild.textContent+' · Review ${version}';
    selected.focus();
    selected.scrollIntoView({block:'center'});
    selected.setAttribute('aria-current','true');
   }
  });
 })();
 </script>`;
 const menu=`<style>
 #rehearse{color:#e6f0ef;background:linear-gradient(125deg,#132c37fa,#07141afc);border:1px solid #567478;width:min(680px,95vw);padding:clamp(15px,3vw,34px);margin:auto;box-shadow:0 30px 130px #000c;max-height:92dvh;overflow:auto;border-radius:6px}
 #rehearse::backdrop{background:#040e16ad;backdrop-filter:blur(6px)}
 #rehearse h1{font-size:clamp(24px,5vw,38px);margin:.25em 0}
 #rehearse nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(228px,100%),1fr));gap:10px;margin:18px 0}
 #rehearse button{text-align:left;display:block;padding:15px;font:600 17px system-ui;color:#ffdb9b;background:#18323b;border:1px solid #3d6772;white-space:normal}
 #rehearse button:hover,#rehearse button:focus-visible,#rehearse button[aria-current]{border-color:#edc17e;background:#254450}
 #rehearse button[aria-current]{box-shadow:inset 4px 0 #edc17e}
 #rehearse span,#rehearse p{display:block;color:#c9dadd;font:14px/1.45 system-ui;margin:6px 0 0}
 #rehearse small{font:12px monospace;color:#efa}
 </style><dialog id="rehearse"><small>PRIVATE REVIEW &nbsp; / &nbsp; BUILD ${version} &nbsp; / &nbsp; GAME ${gameHash.slice(0,12)}</small><h1>Choose a starting point</h1>
 <p>Try a scene with a temporary pilot. Reload this page to start again. Your saved games stay separate.</p><nav></nav>
 <p>For feedback, name the starting point and the moment you want changed.</p></dialog>`;
 await writeFile(join(directory,'review-starts.html'),pinned.replace('</head>',()=>init+'</head>').replace('</body>',()=>menu+'</body>'));
 // Resize a single live review so a mid-flight layout check preserves the
 // pilot and simulation. The inner chooser owns the private save store.
 await writeFile(join(directory,'review-landscape.html'),landscapeReview(gameHash));
}

function landscapeReview(hash){
 const sizes=[[667,275],[667,375],[844,390]];
 const keys=sizes.map(([w,h])=>`<button type="button" data-size="${w},${h}">${w} × ${h}</button>`).join(' ');
 return `<!doctype html><html lang="en"><meta charset="utf-8">
 <meta name="viewport" content="width=device-width,initial-scale=1">
 <title>Rook Meridian · Landscape review</title>
 <style>
 body{margin:4vh auto;width:min(96vw,880px);background:#07141a;color:#deeeee;font:16px/1.5 system-ui}
 small{color:#f4c985;font:600 13px monospace;letter-spacing:.12em}
 h1{font-size:26px;margin:.35em 0}
 nav{display:flex;gap:8px;flex-wrap:wrap}
 button,a{font:600 15px system-ui;padding:12px;border-radius:4px;color:#b2f2ed;background:#102939;border:1px solid #497288}
 button[aria-pressed=true]{color:#ffd19f;border-color:#e7af73;background:#254450}
 iframe{display:block;margin:22px 0;border:1px solid #527676}
 </style>
 <small>INFINITE8LOOPER STUDIOS · PRIVATE REVIEW</small>
 <h1>Landscape review</h1>
 <p>Choose a temporary pilot, then change the screen size during play. The shortest view leaves room for browser bars. This desktop check uses your mouse. Try touch and tilt on a phone.</p>
 <nav aria-label="Screen size">${keys}<a>Open full size</a></nav>
 <iframe title="Rook Meridian" allowfullscreen></iframe>
 <p>Reload to choose another pilot. Your normal saves stay separate.</p>
 <script>
 const frame=document.querySelector('iframe'),buttons=document.querySelectorAll('button');
 for(const b of buttons)b.onclick=()=>{
  [frame.width,frame.height]=b.dataset.size.split(',');
  for(const key of buttons)key.setAttribute('aria-pressed',String(key===b));
 };
 buttons[0].click();
 const query=new URLSearchParams(location.search);
 query.set('game','${hash.slice(0,12)}');
 frame.src=document.querySelector('a').href='review-starts.html?'+query;
 </script></html>`;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 await reviewStarts(process.argv[2],JSON.parse(await readFile(process.argv[3],'utf8')));
}
