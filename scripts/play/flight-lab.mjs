// Build an isolated rehearsal alongside the untouched game entry. No test
// hooks in shipped code. Inputs feed the real simulation and render loop.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export function newSortie(view){
 p=newPilot('free');
 spawnLocal();
 flight.view=view;
 flight.throttle=0;flight.engineKill=true;
 flight.vel=[0,0,0];flight.speed=0;
 enterFlight();
}

export function rehearse(action){
 if(mode!=='flight'||transit||warp)return;
 if(action==='view'){changeView();return}
 if(action==='retrieve'){
  const position=mountToWorld([175,55,1080],flight.pos,flight.direction,1);
  const parcel=add('salvage','Water',position,{r:3,good:'Water',amount:1});
  focusId=parcel.id;collect(true);return;
 }
 if(action==='dart'){
  if(flight.missileCD>0||!p.missiles)return;
  const mark=makeEnemy(mountToWorld([12,12,490],flight.pos,flight.direction,1),false,0);
  focusId=mark.id;secondary();return;
 }
 if(action==='volley'){firePrimary();return}
 if(action==='strafe'){
  // Release D on the first simulation step at or beyond 300 ms.
  if(keys.has('KeyD'))return;
  const step=updateFlight;
  let held=0;
  keys.add('KeyD');
  updateFlight=function(dt){
   step(dt);held+=dt;
   if(held>=.3-1e-8||mode!=='flight'||!keys.has('KeyD')){
    keys.delete('KeyD');updateFlight=step;
   }
  };
 }
}

function controls(){
 if(!window.temporaryFlight)throw Error('Temporary storage unavailable');
 prefs.music=false;prefs.volume=0;prefs.voice=false;cfg();
 newSortie('chase');
 const bar=document.createElement('div');
 bar.style.cssText='position:fixed;z-index:9999;top:50%;right:6px;transform:translateY(-50%);max-height:44vh;overflow:auto;display:grid;justify-items:stretch;gap:3px;padding:3px;background:#07131fd9;color:#ffd69b;white-space:nowrap;font:12px system-ui';
 bar.textContent='Practice · '+(renderer.gl?'WebGL':'Canvas');
 for(const [id,text] of Object.entries({strafe:'D · 0.3s',retrieve:'Tractor',volley:'Fire',dart:'Missile',view:'Camera',reset:'Reset',hide:'Hide'})){
  const b=document.createElement('button');
  b.textContent=text;b.style.cssText='padding:3px 6px;min-height:0;width:auto;font:13px system-ui';
  b.onpointerdown=e=>e.stopPropagation();
  b.onclick=()=>{
   if(id==='reset')location.reload();
   else if(id==='hide')bar.remove();
   else rehearse(id);
   b.blur();
  };
  bar.append(b);
 }
 document.body.append(bar);
}

export function labPage(html){
 if(!html.includes('<head>')||!html.includes('src/rook-meridian.js?'))throw Error('Use a compiled game');
 return html.replace('<head>',`<head><script>
 (()=>{
  if(!['127.0.0.1','localhost','[::1]'].includes(location.hostname))return;
  const store=new Map();
  Object.defineProperty(window,'localStorage',{value:{
   getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k),
   clear:()=>store.clear(),key:i=>[...store.keys()][i]??null,get length(){return store.size}
  }});
  window.temporaryFlight=true;
  ${newSortie}
  ${rehearse}
  document.addEventListener('DOMContentLoaded',${controls});
 })();
 </script>`);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const dest=process.argv[2];
 if(!dest)throw Error('Supply a new private output directory');
 const out=resolve(dest);
 execFileSync(process.execPath,['scripts/build.mjs','--output',out],{stdio:'inherit'});
 writeFileSync(join(out,'practice.html'),labPage(readFileSync(join(out,'index.html'),'utf8')),{flag:'wx'});
}
