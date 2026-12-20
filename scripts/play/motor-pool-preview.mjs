// Install only into an isolated compiled build. Keep its original script,
// production actor loader, cameras, renderer, action and contact solver.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

function viewer(){
 const get=id=>document.getElementById('take-'+id);
 const state=get('state'),label=get('clock'),slider=get('time'),play=get('play');
 const report=error=>{state.textContent=error.message||String(error);play.disabled=true};
 let startTime,frames=0;
 let previous,playing=true,age=0,view='bench',dirty=true;
 const duration=()=>view==='fitter'?12:4.8;
 function toggle(){
  if(age>=duration())age=0;
  startTime=undefined;dirty=true;playing=!playing;play.textContent=playing?'Pause':'Play';
 }
 const fitted=new Map();
 function showCast(){
  const visible=['rook',view==='clerk'?'clerk':'kade','fitter'];
  const names=visible.map(role=>role[0].toUpperCase()+role.slice(1)+' '+String(fitted.get(role)).padStart(2,'0'));
  state.textContent=[renderer.gl?(renderer.castRig?'WebGL · GPU poses':'WebGL · CPU poses'):'Software',...names].join(' · ');
 }
 function choose(value){
  startTime=undefined;dirty=true;view=value;
  p.hearthConcern=view==='clerk'?null:'lonner';
  p.recruitment.bayView=view==='clerk'||view==='fitter'?'bench':view;
  for(const b of get('buttons').querySelectorAll('button'))b.setAttribute('aria-pressed',b.value===view);
  if(fitted.size)showCast();
  slider.max=duration();age=Math.min(age,duration());
 }
 function frame(now){
  try{
   if(!playing&&!dirty){previous=now;requestAnimationFrame(frame);return}
   if(playing){
    if(startTime==null){startTime=now;frames=0}
    else frames++;
    if(now-startTime>=500){
     get('rate').textContent=Math.round(1000*frames/(now-startTime))+' fps';
     startTime=now;frames=0;
    }
   }
   dirty=false;
   if(playing&&previous!=null)age=Math.min(duration(),age+Math.min(.18,(now-previous)/1000)*Number(get('speed').value));
   previous=now;
   if(playing&&age>=duration())toggle();
   slider.value=age;
   label.textContent=age.toFixed(2)+' s';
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
  // While the review loads there is no running simulation to save.
  document.addEventListener('keydown',event=>{
   if(event.key===' '&&event.target===document.body){event.preventDefault();toggle()}
  });
  const party=motorPoolParty;
  motorPoolParty=(record,v)=>{
   const room=party(record,v);
   if(view==='fitter')room.camera=lookAt(V.add(room.battery,[-1.04,1.71,1.73]),V.add(room.battery,[.96,1.08,0]),.767);
   room.camera.closeupDetail=true;
   for(const actor of room.cast)actor.eye=room.camera.eye;
   return room;
  };
  const actors=await motorCast.preload();
  if(actors?.length!==4||actors.some(a=>!a?.mesh?.study))throw Error('Cast download incomplete. Reload this review.');
  showMotorPool('Kade',hearthConcerns.lonner.returnLine);
  for(const actor of actors)fitted.set(actor.meta.role,actor.meta.revision);
  showCast();
  for(const b of get('buttons').querySelectorAll('button'))b.onclick=()=>choose(b.value);
  window.addEventListener('resize',()=>{dirty=true});
  slider.oninput=()=>{dirty=true;age=Number(slider.value);if(playing)toggle()};
  get('restart').onclick=()=>{age=0;if(!playing)toggle()};
  play.onclick=toggle;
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
 #take-time{flex:1;accent-color:#fbbe6a;touch-action:auto}#take-clock{min-width:62px;font-variant-numeric:tabular-nums}
 </style><aside id="take-tools"><div id="take-buttons">
 <button value="bench">Handover</button><button value="pair">Portraits</button><button value="tag">Hands</button>
 <button value="airframe">Berth</button><button value="gun">Writ</button><button value="clerk">Clerk</button><button value="fitter">Fitter</button>
 <span id="take-state">Loading dressed cast…</span></div>
 <div><button id="take-play">Pause</button><button id="take-restart">Replay</button>
 <select id="take-speed" aria-label="Playback speed"><option value="1">1×</option><option value=".5">½×</option><option value=".25">¼×</option></select>
 <input id="take-time" aria-label="Time" type="range" min="0" max="4.8" step=".01" value="0"><output id="take-clock"></output><output id="take-rate" title="Measured display frames per second"></output>
 <a href="http://127.0.0.1:9220/#bench" target="_blank">Compare &amp; pin ↗</a></div></aside>`;
 const memory=`<script>const pilotMemory=new Map();
 Object.defineProperty(window,'localStorage',{value:{getItem:k=>pilotMemory.get(k)??null,setItem:(k,v)=>pilotMemory.set(k,String(v)),removeItem:k=>pilotMemory.delete(k)}});
 window.addEventListener('DOMContentLoaded',${viewer.toString()});</script>`;
 writeFileSync(join(root,'motor-pool.html'),html.replace('<head>','<head>'+memory).replace('</body>',controls+'</body>'));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)installPreview(resolve(process.argv[2]));
