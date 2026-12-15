import fs from 'node:fs';
import vm from 'node:vm';
import {afterEach} from 'node:test';
import {setImmediate as nextTurn} from 'node:timers/promises';

// Release VM realms held until the end of the current event-loop turn, so
// the next pilot can start without carrying the previous worlds in memory.
afterEach(()=>nextTurn());

// Parse the shipped scripts once. Every pilot still gets its own browser globals and storage.
const html=fs.readFileSync('index.html','utf8');
const gameScripts=Array.from(html.matchAll(/<script src="([^"]+)"/g),([,path])=>{
 let code=fs.readFileSync(path,'utf8');
 if(path.endsWith('/input.js'))code=code.slice(0,code.indexOf('try{renderer=new SpaceRenderer'));
 return new vm.Script(code,{filename:path});
});

export function game(withSaving=false,preferences=null){
 const nodes=new Map(),noop=()=>{},pen=new Proxy({},{get:(_,key)=>key==='createLinearGradient'||key==='createRadialGradient'?()=>({addColorStop:noop}):noop,set:()=>true});
 function node(){return {style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,contains:()=>false},innerHTML:'',textContent:'',clientWidth:1280,clientHeight:800,width:1280,height:800,isConnected:true,addEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>node(),querySelectorAll:()=>[],getContext:()=>pen,remove:noop};}
 const document={baseURI:'http://localhost/',querySelector:s=>{if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)},querySelectorAll:()=>[],getElementById:s=>document.querySelector('#'+s),documentElement:node(),body:node(),createElement:()=>node(),addEventListener:noop,hidden:false};
 const context=vm.createContext({console,URL,document,innerWidth:document.documentElement.clientWidth,innerHeight:document.documentElement.clientHeight,localStorage:{getItem:key=>key==='sirius.prefs.3'&&preferences?JSON.stringify(preferences):null,setItem:noop},navigator:{getGamepads:()=>[]},Image:class{complete=false},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,devicePixelRatio:1});
 for(const script of gameScripts)script.runInContext(context);
 const run=code=>vm.runInContext(code,context);
 run(`AudioDeck={setSystem(){},speak(){},cue(){},stopVoice(){},playConversation(){},stopConversation(){},setVolume(){},setMusic(){},setVoice(){},setVoiceFallback(){},isSpeaking(){return false}};
 showHUD=()=>{};updateHUD=()=>{};notify=()=>{};${withSaving?"":"save=()=>{};"}
 p=newPilot('free');spawnLocal();enterFlight();
 renderer={cam:{eye:[0,5,-15],basis:V.basis(),fov:1.05},lens:[1,.6],canvas:{},project(q){return {x:.5+q[0]/2000,y:.5-q[1]/2000,z:q[2]+15}},cache:new Map(),begin(c){this.cam=c},mesh(){},beam(){},glow(){},card(path,pos,width,angle,flip,intensity,additive){if(path===gammaHalo&&additive===true)return;
 if(/^vent-smoke[/][012]$/.test(path))return;
 if(/^golden-dust[/][012]$/.test(path)&&p?.mission?.goldenVisit?.room==='canyon'&&additive===false)return;
 if(!['0','1','2','3','core'].some(i=>path==='art/aster-cloud-'+i+'.webp'))throw Error('Unexpected world billboard '+path)},finish(){}};`);
 return run;
}
export const finite='flight.pos.every(Number.isFinite)&&flight.vel.every(Number.isFinite)&&Number.isFinite(flight.speed)';
