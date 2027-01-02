#!/usr/bin/env node
// Set up every documentation clip in the game VM, without recording it. A
// recorder setup that no longer matches the game then fails here in seconds,
// and not after hours of captures.
//
//   node scripts/previews/preflight.mjs                     every scene
//   node scripts/previews/preflight.mjs --only carrier-mess,bell-survey
//   node scripts/previews/preflight.mjs --shard 1/2 --output /tmp/one.jsonl
//
// Each scene prints one line: ok, needs browser, or the error, with its time.
// --output keeps one JSON record per scene, written as soon as it is known.
// "needs browser" means the setup got as far as reading page layout or markup
// that the VM lacks. It is not a pass: record it with generate-previews --only.
import {appendFileSync,existsSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {parseArgs} from 'node:util';
import vm from 'node:vm';
import {parsePage,select,textOf} from './markup.mjs';
import {game} from '../game-vm.mjs';
import {scenes} from './scenes.mjs';

const here=file=>fileURLToPath(new URL('./'+file,import.meta.url));
// The same files, in the same order, as render-previews.mjs loads for a scene.
export function setupFiles(scene){
 return [scene.visit&&'workshop-visit.js',scene.hearthBar&&'bar-visit.js',scene.boothVisit&&'booth-visit.js',scene.barTalk&&'bar-talks.js',scene.kind==='naturalPassage'&&'natural-passage.js',
  scene.kind==='documentation'&&'documentation.js',scene.kind==='custody'&&'custody.js',
  ['cockpit','projectorLaunch'].includes(scene.kind)&&'cockpit.js','setup.js'].filter(Boolean);
}
// Only the browser's own fonts, images, layout and drawing are absent here.
// Saves go to memory, and the camera projects points as the real renderer does.
// Recorder files read the markup the game wrote; a click goes through the
// game's own action handler. Anything the VM cannot answer about the page
// stops the scene as "needs browser", so it can never pass by accident.
const saveSource=readFileSync(new URL('../../src/simulation.js',import.meta.url),'utf8').match(/^function save\(.*$/m)[0];
const standIns=`
 {const kept=new Map();localStorage.getItem=key=>kept.get(key)??null;localStorage.setItem=(key,value)=>kept.set(key,String(value));
  localStorage.removeItem=key=>kept.delete(key)}
 save=(${saveSource});
 Object.assign(AudioDeck,{unlock(){},tick(){}});
 Art.images.clear();loadFlightArt=()=>{};document.fonts={ready:Promise.resolve()};document.getAnimations=()=>[];
 Image.prototype.decode=async()=>{};setTimeout=callback=>callback();
 backdrop.style.backgroundImage='';renderer.card=()=>{};
 globalThis.innerWidth=ui.clientWidth;globalThis.innerHeight=ui.clientHeight;
 renderer.project=SpaceRenderer.prototype.project;
 renderer.begin=function(camera){
  this.cam=camera;for(const list of ['cards','faces','fields','jets','particles','rays'])this[list]=[];
  const vertical=Math.tan(camera.fov/2),horizontal=vertical*ui.clientWidth/ui.clientHeight,limit=camera.maxHorizontalLens;
  this.lens=horizontal>limit?[limit,limit*ui.clientHeight/ui.clientWidth]:[horizontal,vertical];
 };
 // A canvas accepts every stroke. It has no pixels to give back.
 globalThis.blankCanvas=(canvas=>{
  const drawing=new Proxy({},{set:()=>true,get:(_,key)=>/^create\\w*Gradient$/.test(key)?()=>({addColorStop(){}}):
   key==='measureText'?()=>({width:0}):key==='getImageData'?()=>{throw Object.assign(Error('needs browser: canvas pixels'),{needsBrowser:true})}:()=>{}});
  canvas.getContext=type=>/webgl/.test(type)?null:drawing;
  canvas.getBoundingClientRect=()=>{throw Object.assign(Error('needs browser: page layout'),{needsBrowser:true})};return canvas;
 });
 {const create=document.createElement;document.createElement=tag=>blankCanvas(create(tag));
  const find=document.querySelector;document.querySelector=selector=>{const node=find(selector);return node.getBoundingClientRect?node:blankCanvas(node)}}
 // A live room waits for its models and paintings. Install the models from
 // the game's own files, and count a painting as decoded if its file is here.
 previewRoom=async(name,preload,ready)=>{
  const roles=new Set(),story=new Set(),ask=motorCast.preload,askStory=storyCast.preload,askSeated=hearthSeated.preload;let seated=false;
  motorCast.preload=list=>{for(const role of list)roles.add(role)};
  storyCast.preload=role=>{Art.cache(storyCast.atlas(role));story.add(role)};hearthSeated.preload=()=>{seated=true};
  try{preload()}finally{motorCast.preload=ask;storyCast.preload=askStory;hearthSeated.preload=askSeated}
  for(const role of roles)if(!motorCast.has(role))motorCast.install(role,assetBytes(motorCast.path(role)));
  for(const role of story)if(!storyCast.get(role))storyCast.install(role,unpackedAsset(storyCast.path(role)));
  if(seated&&!hearthSeated.ready())hearthSeated.install(unpackedAsset(hearthSeated.path),bytes=>new TextDecoder().decode(bytes));
  for(const image of Art.images.values())if(image.src&&assetBytes(image.src))Object.assign(image,{complete:true,naturalWidth:image.naturalWidth||1672,naturalHeight:image.naturalHeight||941});
  if(!ready())throw Error(name+' did not finish loading');
 };
 // Nothing is drawn, but the last camera still answers where a point sits on
 // the screen, as a setup that aims with the mouse needs.
 renderWorld=camera=>{if(camera?.basis&&camera.eye)renderer.begin(camera)};
 renderFlightFrame=dt=>renderWorld(flightCamera(dt));`;
function readPage(run){
 const needs=what=>{throw Object.assign(Error('needs browser: '+what),{needsBrowser:true})};
 // The recorder asks from its own files; the game keeps the plain stand-ins.
 const fromRecorder=()=>/scripts\/previews\/(?!preflight|markup)/.test(new Error().stack.split('\n')[3]||'');
 const wrap=node=>new Proxy({
  tagName:node.tag.toUpperCase(),textContent:textOf(node),title:node.attributes.title||'',value:node.attributes.value??'',
  disabled:node.attributes.disabled!==undefined,style:{},
  dataset:Object.fromEntries(Object.entries(node.attributes).filter(([key])=>key.startsWith('data-'))
   .map(([key,value])=>[key.slice(5).replace(/-(\w)/g,(_,letter)=>letter.toUpperCase()),value])),
  classList:{contains:name=>(node.attributes.class||'').split(/\s+/).includes(name)},
  getAttribute:key=>node.attributes[key]??null,hasAttribute:key=>node.attributes[key]!==undefined,
  querySelector:selector=>first(node,selector),querySelectorAll:selector=>select(node,selector).map(wrap),
  scrollIntoView(){},decode:async()=>{},
  click(){
   if(node.attributes.disabled!==undefined)return;
   if(node.tag==='summary')return; // The browser folds these itself.
   if(!node.attributes['data-action'])needs('click on '+node.tag+'.'+(node.attributes.class||''));
   run.context.doActionFromPage(node.attributes['data-action']);
  }
 },{get:(target,key)=>key in target||typeof key==='symbol'||key==='then'?target[key]:needs('reading '+String(key)+' of '+node.tag)});
 const first=(root,selector)=>{const [found]=select(root,selector);return found?wrap(found):needs('no '+selector+' in the markup')};
 run.context.dispatchEvent=()=>needs('a window event');
 for(const name of ['Event','DeviceMotionEvent'])run.context[name]=class{constructor(){needs('a window event')}};
 run.context.hideViewer=seat=>{
  let view;
  Object.defineProperty(seat,'view',{configurable:true,enumerable:true,get:()=>view??(fromRecorder()?needs('the model viewer'):view),set:to=>{view=to}});
 };
 // The model viewer mounts on a real canvas. The game sees none, as in tests.
 run('mountViewer=()=>{hideViewer(counter)}');
 run('globalThis.doActionFromPage=action=>doAction(action)');
 // The instrument deck is built from laid out elements, which the VM has not.
 let deck=run('ui.deck');
 Object.defineProperty(run('ui'),'deck',{get:()=>deck??(fromRecorder()?needs('the instrument deck'):deck),set:built=>{deck=built}});
 // Lists the game edits row by row need real elements.
 const standIn=(node,selector)=>{
  const inner=node.querySelector;
  node.querySelector=part=>standIn(inner(part),selector+' '+part);
  return Object.defineProperty(run.context.blankCanvas(Object.assign(node,{focus(){}})),'children',{configurable:true,get:()=>needs('rows of '+selector)});
 };
 for(const name of ['ui','backdrop']){
  const layer=run(name),one=layer.querySelector,many=layer.querySelectorAll;
  // The game also fills parts of a page after writing it. Keep those parts
  // until the page itself is rewritten, and read them along with it.
  let page=layer.innerHTML,parts=new Map();
  const current=()=>{if(layer.innerHTML!==page){page=layer.innerHTML;parts=new Map()}return parts};
  const markup=()=>parsePage([...current().values()].map(node=>node.innerHTML).concat(page).join('\n'));
  layer.insertAdjacentHTML=(where,html)=>current().set({},{innerHTML:html});
  let words=layer.textContent;
  Object.defineProperty(layer,'textContent',{get:()=>fromRecorder()?textOf(markup()):words,set:text=>{words=text}});
  Object.defineProperty(layer,'innerText',{get:()=>textOf(markup())});
  const names=()=>new Set((layer.className||'').split(/\s+/).filter(Boolean)),wear=set=>{layer.className=[...set].join(' ')};
  layer.classList={contains:name=>names().has(name),add:(...list)=>wear(new Set([...names(),...list])),
   remove:(...list)=>wear([...names()].filter(name=>!list.includes(name))),
   toggle(name,on=!names().has(name)){this[on?'add':'remove'](name);return on}};
  layer.querySelector=selector=>{
   if(fromRecorder())return first(markup(),selector);
   const known=current();
   if(!known.has(selector))known.set(selector,standIn(one(selector),selector));
   return known.get(selector);
  };
  layer.querySelectorAll=selector=>fromRecorder()?select(markup(),selector).map(wrap):many(selector);
 }
}

// Start a game and set the scene up in it, ready for its first frame.
// A test may change the loaded game first, with a script run before the setup.
export async function prepareScene(scene,before=''){
 const run=game();
 run('{let seed=2026;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}');
 for(const file of setupFiles(scene))vm.runInContext(readFileSync(here(file),'utf8'),run.context,{filename:here(file)});
 const root=new URL('../../',import.meta.url);
 run.context.assetBytes=file=>{const at=new URL(file,root);return readFileSync(existsSync(at)?at:new URL('assets/'+file,root))};
 run.context.unpackedAsset=file=>new Uint8Array(gunzipSync(run.context.assetBytes(file)));run.context.TextDecoder??=TextDecoder;
 run(standIns);readPage(run);
 // Any conversation may cut to a painted plate.
 run('renderer.storyFrame=SpaceRenderer.prototype.storyFrame');
 // The generic VM uses the old hall composition. These previews check
 // the live cast, so use the same scene branch and rig as the browser.
 if(scene.hearthArrival!=null||scene.hearthBar||scene.barTalk||scene.boothVisit)
  run('Object.assign(renderer,{presentingStory:true,castRig:true})');
 if(before)run(before);
 await run('preparePreview('+JSON.stringify(scene)+')');
 return run;
}
export async function preflight(name,scene=scenes[name]){
 const started=performance.now();
 const result={name,kind:scene.kind,state:'ok'};
 try{await prepareScene(scene)}catch(error){
  result.state=error?.needsBrowser?'needs browser':'error';
  result.error=String(error?.message??error);
  result.at=String(error?.stack||'').split('\n').filter(line=>/^\s+at /.test(line)&&!line.includes('preflight')).slice(0,4)
   .map(line=>line.trim().replace(/\(?(?:file:\/\/)?\/[^ ]*\/((?:src|scripts)\/)/,'($1'));
 }
 result.seconds=Number(((performance.now()-started)/1000).toFixed(1));
 return result;
}

async function main(){
 const {values}=parseArgs({options:{only:{type:'string'},shard:{type:'string'},output:{type:'string'}}});
 let names=values.only?.split(',')??Object.keys(scenes);
 for(const name of names)if(!Object.hasOwn(scenes,name))throw Error('Unknown preview '+name);
 if(values.shard){
  const [index,count]=values.shard.split('/').map(Number);
  if(!(Number.isInteger(index)&&Number.isInteger(count)&&index>=1&&index<=count))throw Error('Use --shard 1/2, 2/2 and so on');
  names=names.filter((_,i)=>i%count===index-1);
 }
 if(values.output)writeFileSync(values.output,'');
 const counts={ok:0,'needs browser':0,error:0};
 for(const name of names){
  const result=await preflight(name);
  counts[result.state]++;
  if(values.output)appendFileSync(values.output,JSON.stringify(result)+'\n');
  console.log([name,result.state==='ok'?'ok':result.state==='error'?'ERROR '+result.error:result.error,result.seconds+'s'].join('  '));
 }
 console.log(names.length+' scenes: '+counts.ok+' ok, '+counts['needs browser']+' need a browser, '+counts.error+' failed');
 if(counts.error)process.exitCode=1;
}
if(process.argv[1]===fileURLToPath(import.meta.url))await main();
