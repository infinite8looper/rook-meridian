// Developer-only starts in a disposable build. Never called by build.mjs.
// Each page gets an in-memory pilot store before any gameplay code runs.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {builtGameFingerprint} from '../previews/build-fingerprint.mjs';
import {captureParts} from '../previews/parts.mjs';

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
     doAction('slot:'+pilot.slot);
     if(action)for(const step of [action].flat())doAction(step);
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
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 await reviewStarts(process.argv[2],JSON.parse(await readFile(process.argv[3],'utf8')));
}
