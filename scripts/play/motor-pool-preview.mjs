// Install only into an isolated compiled build. Keep its original script,
// production actor loader, cameras, renderer, action and contact solver.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

function viewer(){
 const get=id=>document.getElementById('take-'+id);
 const state=get('state'),label=get('clock'),slider=get('time'),play=get('play');
 const report=error=>{state.textContent=error.message||String(error);play.disabled=true};
 let startTime,frames=0,longest=0,gapAt;
 let previous,playing=true,age=0,view='bench',dirty=true;
 const duration=()=>view==='fitter'?12:6;
 function resetMeter(){
  startTime=previous=undefined;longest=0;
  gapAt=undefined;
  get('gap').disabled=true;
  get('gap').textContent='Measuring…';
  get('rate').textContent='';
 }
 function setPlaying(on){
  if(on){
   if(age>=duration())age=0;
   resetMeter();
  }
  if(!on&&gapAt==null)get('gap').textContent='No sample';
  dirty=true;playing=on;play.textContent=playing?'Pause':'Play';
 }
 function seek(time){
  age=Math.max(0,Math.min(duration(),time));
  setPlaying(false);
 }
 function step(n){
  seek((Math.round(age*60)+n)/60);
 }
 const fitted=new Map();
 function showCast(){
  const visible=['rook',view==='clerk'?'clerk':'kade','fitter'];
  const names=visible.map(role=>role[0].toUpperCase()+role.slice(1)+' '+String(fitted.get(role)).padStart(2,'0'));
  state.textContent=[renderer.gl?(renderer.castRig?'WebGL · GPU poses':'WebGL · CPU poses'):'Software',...names].join(' · ');
 }
 function choose(value){
  resetMeter();dirty=true;view=value;
  p.hearthConcern=view==='clerk'?null:'lonner';
  p.recruitment.bayView=view==='clerk'||view==='fitter'?'bench':view;
  for(const b of get('buttons').querySelectorAll('button'))b.setAttribute('aria-pressed',b.value===view);
  if(fitted.size)showCast();
  slider.max=duration();age=Math.min(age,duration());
  if(!playing)get('gap').textContent='No sample';
 }
 function frame(now){
  try{
   if(!playing&&!dirty){previous=now;requestAnimationFrame(frame);return}
   if(playing){
    if(startTime==null){startTime=now;frames=0}
    else{
     frames++;
     if(now-previous>longest){
      longest=now-previous;
      gapAt=age;
      get('gap').disabled=false;
      get('gap').textContent=Math.round(longest)+' ms at '+age.toFixed(2)+' s';
     }
    }
    if(now-startTime>=500){
     get('rate').textContent=Math.round(1000*frames/(now-startTime))+' fps';
     startTime=now;frames=0;
    }
   }
   dirty=false;
   if(playing&&previous!=null)age=Math.min(duration(),age+Math.min(.18,(now-previous)/1000)*Number(get('speed').value));
   previous=now;
   if(playing&&age>=duration())setPlaying(false);
   slider.value=age;
   label.textContent=age.toFixed(2)+' s';
   // Keep the last paused frame shareable without changing browser history.
   get('frame').hidden=playing;
   if(!playing)get('frame').href='?view='+view+'&t='+age.toFixed(6);
   motorPoolVisit.clock=view==='fitter'?age:Math.max(0,4.2+age);
   motorPoolVisit.age=age;
   renderer.canvasDrawn=false;
   renderMotorPool(0);
   requestAnimationFrame(frame);
  }catch(e){report(e)}
 }
 async function start(){
  // The first invocation from input.js still completes. It can schedule
  // no further menu updates after this local take owns the frame loop.
  gameLoop=()=>{};
  p=newPilot('classic');spawnLocal();
  p.recruitment={room:'outfit',outfit:hearthMeetings.outfit.length,bayView:'bench'};
  choose('bench');
  const party=motorPoolParty;
  motorPoolParty=(record,v)=>{
   const room=party(record,v);
   if(view==='fitter')room.camera=lookAt(V.add(room.battery,[-1.04,1.71,1.73]),V.add(room.battery,[.96,1.08,0]),.767);
   room.camera.closeupDetail=true;
   if(view==='fitter')room.camera.inspectFitter=true;
   for(const actor of room.cast)actor.eye=room.camera.eye;
   return room;
  };
  const actors=await motorCast.preload();
  if(actors?.length!==4||actors.some(a=>!a?.mesh?.study))throw Error('Cast download incomplete. Reload this review.');
  if(renderer.presentingStory){
   await hearthSeated.preload();
   if(!hearthSeated.ready())throw Error('Missing seated wardrobe');
  }
  showMotorPool('Kade',hearthConcerns.lonner.returnLine);
  for(const actor of actors)fitted.set(actor.meta.role,actor.meta.revision);
  showCast();
  const buttons=Array.from(get('buttons').querySelectorAll('button'));
  for(const b of buttons)b.onclick=()=>choose(b.value);
  if(window.location?.search){
   const query=new URLSearchParams(window.location.search),time=Number(query.get('t'));
   const button=buttons.find(b=>b.value===query.get('view'));
   if(button)choose(button.value);
   if(query.has('t')&&Number.isFinite(time))seek(time);
  }
  document.addEventListener('keydown',event=>{
   if(event.key===' '&&event.target===document.body){event.preventDefault();setPlaying(!playing)}
   if(!event.metaKey&&!event.ctrlKey&&!event.altKey){
    if(event.key===',')step(-1);
    if(event.key==='.')step(1);
   }
  });
  window.addEventListener('resize',()=>{dirty=true});
  slider.oninput=()=>seek(Number(slider.value));
  get('restart').onclick=()=>{age=0;setPlaying(true)};
  get('gap').onclick=()=>{if(gapAt!=null)seek(gapAt)};
  get('back').onclick=()=>step(-1);
  get('forward').onclick=()=>step(1);
  play.onclick=()=>setPlaying(!playing);
  requestAnimationFrame(frame);
 }
 start().catch(report);
}
export function installPreview(root){
 const file=join(root,'index.html'),html=readFileSync(file,'utf8');
 if(!html.includes('src/rook-meridian.js?v=')||!existsSync(join(root,'assets/cast/rook-17.bin')))throw Error('Use a new compiled motor pool build');
 const controls=`<style>
 #game>:not(#space){display:none!important}#take-tools{position:fixed;z-index:20000;inset:auto 0 0;display:grid;gap:7px;background:linear-gradient(transparent,#040f1bef 18%);padding:32px 3vw 12px;color:#ccdeea;font:14px system-ui;user-select:none}
 #take-tools div{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
 #take-tools button,#take-tools select{font:inherit;cursor:pointer;min-height:30px;padding:3px 10px;background:#102538;color:#dae7ec;border:1px solid #47627c;border-radius:4px}
 #take-tools [aria-pressed=true]{border-color:#f2be85;color:#ffcf8e;background:#352a20}
 #take-tools a{color:#8fcee9}#take-state{margin-left:auto}
 #take-time{flex:1;accent-color:#fbbe6a;touch-action:auto}#take-tools output{font-variant-numeric:tabular-nums}
 #take-clock{min-width:54px}#take-rate{min-width:48px}#take-gap{min-width:126px;color:#adc8d7}
 </style><aside id="take-tools"><div id="take-buttons">
 <button value="bench">Handover</button><button value="pair">Portraits</button><button value="tag">Hands</button>
 <button value="airframe">Berth</button><button value="gun">Writ</button><button value="clerk">Clerk</button><button value="fitter">Fitter</button>
 <span id="take-state">Loading dressed cast…</span></div>
 <div><button id="take-play">Pause</button><button id="take-restart">Replay</button>
 <button id="take-back" title="Back one frame (comma)">−1 frame</button><button id="take-forward" title="Forward one frame (period)">+1 frame</button>
 <select id="take-speed" aria-label="Playback speed"><option value="1">1×</option><option value=".5">½×</option><option value=".25">¼×</option></select>
 <input id="take-time" aria-label="Time" type="range" min="0" max="6" step=".01" value="0"><output id="take-clock"></output><output id="take-rate" title="Playback callbacks per second"></output>
 <button id="take-gap" disabled title="Pause just before the longest gap in playback">Measuring…</button>
 <a id="take-frame" hidden target="_blank" title="Open this paused view or copy the link for feedback">Frame ↗</a>
 <a href="http://127.0.0.1:9220/#bench" target="_blank">Compare &amp; pin ↗</a></div></aside>`;
 const memory=`<script>const pilotMemory=new Map();
 Object.defineProperty(window,'localStorage',{value:{getItem:k=>pilotMemory.get(k)??null,setItem:(k,v)=>pilotMemory.set(k,String(v)),removeItem:k=>pilotMemory.delete(k)}});
 window.addEventListener('DOMContentLoaded',${viewer.toString()});</script>`;
 writeFileSync(join(root,'motor-pool.html'),html.replace('<head>','<head>'+memory).replace('</body>',controls+'</body>'));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)installPreview(resolve(process.argv[2]));
