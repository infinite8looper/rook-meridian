// Static file server, headless Chrome and a Chrome DevTools Protocol session for
// scripts/menu-walk.mjs. Every protocol call has a timeout. Nothing here clicks through the DOM:
// navigation goes through Input.dispatchMouseEvent and Input.dispatchKeyEvent.
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';

export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// Every protocol and wait timeout is multiplied by this (menu-walk --timeout-scale), for a loaded machine.
export const patience={scale:1};
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.mp4':'video/mp4'};

// Serves `root` (the game) and, under /__walk/, `extra` (the capture folder, for contact sheets).
export async function startServer(root,port,extra){
 const server=createServer(async(req,res)=>{
  try{
   let name=decodeURIComponent(new URL(req.url,'http://x').pathname),base=root;
   if(extra&&name.startsWith('/__walk/')){base=extra;name=name.slice(7)}
   if(name.endsWith('/'))name+='index.html';
   const file=path.join(base,path.normalize(name));
   if(!file.startsWith(base)){res.writeHead(403).end();return}
   const info=await stat(file);if(!info.isFile())throw Error('not a file');
   res.writeHead(200,{'content-type':types[path.extname(file).toLowerCase()]||'application/octet-stream','content-length':info.size,'cache-control':'no-store'});
   createReadStream(file).pipe(res);
  }catch{res.writeHead(404).end('Not found')}
 });
 for(let n=port;n<port+40;n++){
  const ok=await new Promise(resolve=>{server.once('error',()=>resolve(false));server.listen(n,'127.0.0.1',()=>resolve(true))});
  if(ok)return {port:n,url:'http://127.0.0.1:'+n,close:()=>new Promise(r=>{server.closeAllConnections?.();server.close(()=>r())})};
  server.removeAllListeners('error');
 }
 throw Error('No free port for the file server near '+port);
}

async function fetchJson(url,options,ms=4000){
 const response=await fetch(url,{...options,signal:AbortSignal.timeout(ms)});
 if(!response.ok)throw Error(url+' answered '+response.status);
 return response.json();
}
async function portFree(port){
 try{await fetch('http://127.0.0.1:'+port+'/json/version',{signal:AbortSignal.timeout(600)});return false}catch{return true}
}

export async function startChrome(port,binary){
 while(!await portFree(port))port++;
 const profile=await mkdtemp(path.join(tmpdir(),'rook-menu-walk-'));
 const child=spawn(binary,['--headless=new','--remote-debugging-port='+port,'--user-data-dir='+profile,'--no-first-run','--no-default-browser-check','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--autoplay-policy=no-user-gesture-required','--mute-audio','--hide-scrollbars=false','--window-size=1920,1080','about:blank'],{stdio:'ignore'});
 let dead=false;child.once('exit',()=>{dead=true});
 const endpoint='http://127.0.0.1:'+port;
 const close=async()=>{
  if(!dead){child.kill('SIGTERM');for(let i=0;i<30&&!dead;i++)await sleep(100);if(!dead)child.kill('SIGKILL')}
  await rm(profile,{recursive:true,force:true,maxRetries:3}).catch(()=>{});
 };
 try{
  for(let i=0;i<80;i++){
   if(dead)throw Error('Chrome exited before its debugging port opened');
   try{await fetchJson(endpoint+'/json/version',{},800);return {endpoint,port,close}}catch{await sleep(150)}
  }
  throw Error('Chrome debugging port '+port+' did not open');
 }catch(error){await close();throw error}
}

const keyTable={
 Tab:[9,'Tab'],Enter:[13,'Enter','\r'],Escape:[27,'Escape'],Space:[32,' ',' '],
 ArrowLeft:[37,'ArrowLeft'],ArrowUp:[38,'ArrowUp'],ArrowRight:[39,'ArrowRight'],ArrowDown:[40,'ArrowDown'],
 Slash:[191,'/','/'],Backslash:[220,'\\','\\'],BracketRight:[221,']',']'],Backquote:[192,'`','`'],
};
for(let i=1;i<=12;i++)keyTable['F'+i]=[111+i,'F'+i];
for(let i=0;i<=9;i++)keyTable['Digit'+i]=[48+i,String(i),String(i)];
for(const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')keyTable['Key'+c]=[c.charCodeAt(0),c.toLowerCase(),c.toLowerCase()];

export class Tab{
 static async open(endpoint,timeout=10000){
  const target=await fetchJson(endpoint+'/json/new?'+encodeURIComponent('about:blank'),{method:'PUT'});
  const tab=new Tab(endpoint,target,timeout);
  tab.ws=new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('CDP socket timeout')),timeout);tab.ws.onopen=()=>{clearTimeout(t);resolve()};tab.ws.onerror=()=>{clearTimeout(t);reject(Error('CDP socket error'))}});
  tab.ws.onmessage=event=>tab.receive(JSON.parse(event.data));
  tab.ws.onclose=()=>{for(const job of tab.pending.values()){clearTimeout(job.timer);job.reject(Error('CDP socket closed'))}tab.pending.clear()};
  return tab;
 }
 constructor(endpoint,target,timeout){this.endpoint=endpoint;this.target=target;this.timeout=timeout;this.id=0;this.pending=new Map();this.exceptions=[];this.consoleErrors=[];this.mouse={x:0,y:0}}
 receive(message){
  if(message.id){const job=this.pending.get(message.id);if(!job)return;this.pending.delete(message.id);clearTimeout(job.timer);message.error?job.reject(Error(job.method+': '+message.error.message)):job.resolve(message.result);return}
  if(message.method==='Runtime.exceptionThrown'){const d=message.params.exceptionDetails;this.exceptions.push((d.exception?.description||d.text||'exception')+' @'+(d.url||'')+':'+d.lineNumber)}
  else if(message.method==='Runtime.consoleAPICalled'&&message.params.type==='error')this.consoleErrors.push(message.params.args.map(a=>a.value??a.description??a.type).join(' '));
  else if(message.method==='Log.entryAdded'&&message.params.entry.level==='error')this.consoleErrors.push(message.params.entry.text+' '+(message.params.entry.url||''));
 }
 send(method,params={},timeout=this.timeout){
  return new Promise((resolve,reject)=>{
   const n=++this.id,timer=setTimeout(()=>{this.pending.delete(n);reject(Error('CDP timeout: '+method))},timeout*patience.scale);
   this.pending.set(n,{resolve,reject,timer,method});
   try{this.ws.send(JSON.stringify({id:n,method,params}))}catch(error){clearTimeout(timer);this.pending.delete(n);reject(error)}
  });
 }
 async evaluate(expression,timeout){
  const result=await this.send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},timeout);
  if(result.exceptionDetails)throw Error('Page script failed: '+(result.exceptionDetails.exception?.description||result.exceptionDetails.text).split('\n').slice(0,3).join(' | '));
  return result.result.value;
 }
 // Run a function source in the page with JSON arguments.
 call(fn,...args){return this.evaluate('('+fn.toString()+')('+args.map(a=>JSON.stringify(a)).join(',')+')')}
 async waitFor(expression,ms=6000,label=expression){
  const end=Date.now()+ms*patience.scale;
  for(;;){const value=await this.evaluate(expression);if(value)return value;if(Date.now()>end)throw Error('Timed out waiting for '+label);await sleep(60)}
 }
 async frames(n=2){await this.evaluate('new Promise(r=>{let n='+n+';const f=()=>--n<=0?r(true):requestAnimationFrame(f);requestAnimationFrame(f)})',8000)}
 async moveMouse(x,y){this.mouse={x,y};await this.send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y,button:'none',buttons:0,pointerType:'mouse'})}
 async clickAt(x,y,{button='left',count=1}={}){
  const mask=button==='right'?2:1;
  await this.moveMouse(x,y);
  for(let i=1;i<=count;i++){
   await this.send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button,buttons:mask,clickCount:i,pointerType:'mouse'});
   await this.send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button,buttons:0,clickCount:i,pointerType:'mouse'});
  }
 }
 async drag(x0,y0,x1,y1,steps=8){
  await this.moveMouse(x0,y0);
  await this.send('Input.dispatchMouseEvent',{type:'mousePressed',x:x0,y:y0,button:'left',buttons:1,clickCount:1,pointerType:'mouse'});
  for(let i=1;i<=steps;i++)await this.send('Input.dispatchMouseEvent',{type:'mouseMoved',x:x0+(x1-x0)*i/steps,y:y0+(y1-y0)*i/steps,button:'left',buttons:1,pointerType:'mouse'});
  await this.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:x1,y:y1,button:'left',buttons:0,clickCount:1,pointerType:'mouse'});
  this.mouse={x:x1,y:y1};
 }
 async wheel(x,y,deltaY,deltaX=0){await this.send('Input.dispatchMouseEvent',{type:'mouseWheel',x,y,deltaX,deltaY,button:'none',buttons:0,pointerType:'mouse'});await sleep(90)}
 async key(code,{shift=false,hold=0}={}){
  const entry=keyTable[code];if(!entry)throw Error('Unknown key '+code);
  const [vk,key,text]=entry,modifiers=shift?8:0;
  const base={code,key:shift&&key.length===1?key.toUpperCase():key,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk,modifiers};
  await this.send('Input.dispatchKeyEvent',{type:text?'keyDown':'rawKeyDown',...base,...(text?{text:shift?text.toUpperCase():text,unmodifiedText:text}:{})});
  if(hold)await sleep(hold);
  await this.send('Input.dispatchKeyEvent',{type:'keyUp',...base});
 }
 async type(text){await this.send('Input.insertText',{text})}
 async screenshot(file,writeFile){
  const shot=await this.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false},20000);
  await writeFile(file,Buffer.from(shot.data,'base64'));
 }
 async close(){
  try{this.ws.close()}catch{}
  try{await fetchJson(this.endpoint+'/json/close/'+this.target.id,{},3000)}catch{}
 }
}
