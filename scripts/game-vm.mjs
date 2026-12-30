#!/usr/bin/env node
// Load the shipped game scripts into a Node vm the same way the test harness
// `game()` in tests/helpers/legacy-game.mjs does: the real code runs, only the DOM, audio
// and the draw surface are stubbed. Used by the collision audit and timing scripts.
//
//   import {game} from './game-vm.mjs';  const run=game();  run('flight.pos')
//   node scripts/game-vm.mjs path/to/expression.js   (prints the JSON result)
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// GAME_ROOT points the loader at another checkout (for before/after comparisons).
const root=process.env.GAME_ROOT?path.resolve(process.env.GAME_ROOT):path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
// Inserted into both pilot VMs, where the active system owns the set
// of cloud maps. The first view through a launch door can see them.
export function cloudCard(path,pos,width,angle,flip,intensity,additive){
 if(path===gammaHalo&&additive===true)return;
 // The berth camera can see the Undaunted burning during the relief watch.
 if(path==='art/fx-detonation.webp'&&additive===true&&width>=2.5&&width<=2.5+.53&&
    world.some(e=>!e.dead&&e.burnEpoch!==undefined&&(e.defenseRole==='guard'||e.paleRepairRole==='guard')))return;
 // Ship vents and the Golden Anchor canyon each use three procedural textures.
 if(/^vent-smoke[/][012]$/.test(path))return;
 if(/^golden-dust[/][012]$/.test(path)&&p?.mission?.goldenVisit?.room==='canyon'&&additive===false)return;
 if(!hazardZones.some(zone=>zone.banks&&['0','1','2','3','core'].some(i=>
  path===(zone.bankArt?zone.bankArt+i:'art/aster-cloud-'+i+'.webp'))))
  throw Error('Unexpected world billboard '+path);
}

let gameScripts=null;
function scripts(){
 if(gameScripts)return gameScripts;
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 gameScripts=Array.from(html.matchAll(/<script src="([^"]+)"/g),([,file])=>{
  let code=fs.readFileSync(path.join(root,file),'utf8');
  if(file.endsWith('/input.js'))code=code.slice(0,code.indexOf('try{renderer=new SpaceRenderer'));
  return new vm.Script(code,{filename:path.join(root,file)});
 });
 return gameScripts;
}
export function game(){
 const nodes=new Map(),noop=()=>{},pen=new Proxy({},{get:()=>noop,set:()=>true});
 function node(){return {dataset:{},style:{setProperty:noop},classList:{add:noop,remove:noop,contains:()=>false},innerHTML:'',textContent:'',clientWidth:1280,clientHeight:800,width:1280,height:800,isConnected:true,addEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>node(),querySelectorAll:()=>[],getContext:()=>pen,remove:noop};}
 const document={baseURI:'http://localhost/',querySelector:s=>{if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)},querySelectorAll:()=>[],getElementById:s=>document.querySelector('#'+s),documentElement:node(),body:node(),createElement:()=>node(),addEventListener:noop,hidden:false};
 const context=vm.createContext({console,URL,document,performance,localStorage:{getItem:()=>null,setItem:noop},navigator:{getGamepads:()=>[]},Image:class{complete=false},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,devicePixelRatio:1});
 for(const script of scripts())script.runInContext(context);
 const run=code=>vm.runInContext(code,context);
 run(`AudioDeck={setSystem(){},speak(){},cue(){},stopVoice(){},playConversation(){},stopConversation(){},setVolume(){},setMusic(){},setVoice(){},setVoiceFallback(){},isSpeaking(){return false}};
 showHUD=()=>{};updateHUD=()=>{};notify=()=>{};save=()=>{};
 p=newPilot('free');spawnLocal();enterFlight();
 renderer={cam:{eye:[0,5,-15],basis:V.basis(),fov:1.05},lens:[1,.6],canvas:{},project(q){return {x:.5+q[0]/2000,y:.5-q[1]/2000,z:q[2]+15}},cache:new Map(),begin(c){this.cam=c},mesh(){},beam(){},glow(){},card:${cloudCard},finish(){}};`);
 run.context=context;
 return run;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)&&process.argv[2]){
 const run=game();
 console.log(JSON.stringify(run(fs.readFileSync(process.argv[2],'utf8')),null,1));
}
