// One game page at one window size, driven with real pointer and key events.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {Tab,sleep} from './browser.mjs';

const helper=await readFile(new URL('./page-helper.js',import.meta.url),'utf8');
export const padButtons={a:0,b:1,x:2,y:3,l1:4,r1:5,l2:6,r2:7,share:8,options:9,l3:10,r3:11,up:12,down:13,left:14,right:15};

export class Walker{
 static async open(endpoint,url,{width,height,canvas=false}){
  const tab=await Tab.open(endpoint),w=new Walker(tab,url,width,height,canvas);
  await tab.send('Runtime.enable');await tab.send('Log.enable');await tab.send('Network.enable');await tab.send('Network.setCacheDisabled',{cacheDisabled:true});await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await tab.send('Emulation.setFocusEmulationEnabled',{enabled:true});
  // The same two overrides scripts/browser-smoke.mjs uses: no WebGL when asked, and no real saves.
  if(canvas)await tab.send('Page.addScriptToEvaluateOnNewDocument',{source:'const originalContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:originalContext.call(this,type,...args)}'});
  await tab.send('Page.addScriptToEvaluateOnNewDocument',{source:"Object.defineProperty(window,'localStorage',{get:()=>sessionStorage})"});
  await tab.send('Page.addScriptToEvaluateOnNewDocument',{source:'window.__walkGamepad=true;'+helper});
  await w.reload();
  return w;
 }
 constructor(tab,url,width,height,canvas){this.tab=tab;this.url=url;this.width=width;this.height=height;this.canvas=canvas;this.notes=[]}
 async reload(){
  await this.tab.send('Page.navigate',{url:this.url});await this.tab.send('Page.bringToFront');
  await this.tab.waitFor('document.readyState==="complete"&&typeof showHome==="function"&&typeof mode==="string"&&!!document.querySelector("#ui .menubtn")',20000,'the home screen');
  await this.tab.evaluate('sessionStorage.clear();prefs.music=false;prefs.voice=false;cfg();true');
 }
 note(text){this.notes.push(text)}
 // Runs a script in the capture page (Runtime.evaluate), for staging and reading game state.
 js(expression,timeout){return this.tab.evaluate(expression,timeout)}
 call(fn,...args){return this.tab.call(fn,...args)}
 // Waits are generous: a loaded machine runs the page's frames slowly.
 wait(expression,ms=6000,label){return this.tab.waitFor(expression,Math.max(ms,15000),label)}
 frames(n){return this.tab.frames(n)}
 sleep(ms){return sleep(ms)}
 locate(spec){return this.tab.evaluate('__walk.locate('+JSON.stringify(spec)+')')}
 exists(spec){return this.tab.evaluate('!!__walk.find('+JSON.stringify(spec)+')')}
 count(spec){return this.tab.evaluate('__walk.count('+JSON.stringify(spec)+')')}
 buttons(){return this.tab.evaluate('__walk.buttons()')}
 state(){return this.tab.evaluate('({mode,page,tab:typeof lastPortTab==="string"?lastPortTab:null})')}
 // Bring an element into view with wheel events over its scroll container, then report where to press.
 async reach(spec){
  let at=await this.locate(spec);
  if(!at)throw Error('No visible element for '+JSON.stringify(spec));
  // Some panels keep the wheel for themselves (the model viewer zooms), so try several points of the scroll container.
  let point=0;
  for(let i=0;i<24&&at.host&&(at.dy||at.dx)&&!at.hit;i++){
   const before=at.host.top,[x,y]=at.host.points[point%at.host.points.length];
   await this.tab.wheel(x,y,at.dy,at.dx);await this.tab.frames(1);
   at=await this.locate(spec);if(!at)throw Error('Element left the page while scrolling: '+JSON.stringify(spec));
   if(at.host&&at.host.top===before&&++point>=at.host.points.length)break;
  }
  if(!at.hit){
   // Last resort, recorded: the control could not be reached with the wheel.
   await this.tab.evaluate('__walk.scrollTo('+JSON.stringify(spec)+')');await this.tab.frames(1);at=await this.locate(spec);
   if(at?.hit)this.note('The mouse wheel could not bring '+at.label+' into view; scrollIntoView was used');
  }
  if(!at?.hit)throw Error('Cannot press '+(at?.label||JSON.stringify(spec))+' at '+JSON.stringify(at?.rect)+(at?.cover?' · covered by '+at.cover:' · outside the window'));
  return at;
 }
 async click(spec,options){
  const at=await this.reach(spec);
  if(at.disabled)this.note('pressed a disabled control: '+at.label);
  await this.tab.clickAt(at.hit[0],at.hit[1],options);await this.tab.frames(2);
  return at;
 }
 async hover(spec){const at=await this.reach(spec);await this.tab.moveMouse(at.hit[0],at.hit[1]);await this.tab.frames(2);return at}
 async key(code,options){await this.tab.key(code,options);await this.tab.frames(1)}
 async keys(code,n,options){for(let i=0;i<n;i++)await this.key(code,options)}
 focus(){return this.tab.evaluate('__walk.focusInfo()')}
 // Arrow through the page's controls until the focused one matches; returns the number of presses.
 async arrowTo(spec,{key='ArrowDown',limit=160}={}){
  const want=JSON.stringify(spec),stuck=new Set();
  let last=null;
  for(let i=0;i<=limit;i++){
   const now=await this.tab.evaluate('(()=>{const a=document.activeElement;return {hit:a===__walk.find('+want+'),id:a&&a!==document.body?(a.__walkId??=Math.random()):null,label:__walk.focusInfo()?.label||null}})()');
   if(now.hit)return i;
   // Where an arrow key leaves focus in place (the model viewer keeps arrows for itself), go on with Tab and say so.
   if(now.id!==null&&now.id===last){
    if(!stuck.has(now.label)){stuck.add(now.label);this.note('Arrow keys do not move focus past '+now.label+'; Tab was needed to go on')}
    await this.key('Tab');last=null;continue;
   }
   last=now.id;await this.key(key);
  }
  throw Error('Keyboard focus never reached '+want+' in '+limit+' presses of '+key);
 }
 async padConnect(){
  await this.tab.evaluate('__walk.padConnect(true)');
  await this.tab.waitFor('padActive===true',3000,'the game to notice the gamepad');await this.tab.frames(3);
 }
 async padDisconnect(){await this.tab.evaluate('__walk.padConnect(false)');await this.tab.frames(4)}
 async pad(name,{with:held}={}){
  const index=padButtons[name];if(index==null)throw Error('Unknown pad button '+name);
  if(held){await this.tab.evaluate('__walk.padSet('+padButtons[held]+',true)');await this.tab.frames(3)}
  await this.tab.evaluate('__walk.padSet('+index+',true)');await this.tab.frames(3);
  await this.tab.evaluate('__walk.padSet('+index+',false)');
  if(held)await this.tab.evaluate('__walk.padSet('+padButtons[held]+',false)');
  await this.tab.frames(3);
 }
 async padTo(spec,{button='down',limit=160}={}){
  const want=JSON.stringify(spec);
  for(let i=0;i<=limit;i++){
   if(await this.tab.evaluate('document.activeElement===__walk.find('+want+')'))return i;
   await this.pad(button);
  }
  throw Error('Gamepad focus never reached '+want+' in '+limit+' presses');
 }
 async capture(file){
  await this.tab.frames(2);
  await mkdir(path.dirname(file),{recursive:true});
  await this.tab.screenshot(file,writeFile);
  const metrics=await this.tab.evaluate('__walk.metrics()');
  metrics.exceptions=this.tab.exceptions.splice(0);metrics.consoleErrors=this.tab.consoleErrors.splice(0);
  metrics.notes=this.notes.splice(0);
  return metrics;
 }
 close(){return this.tab.close()}
}
