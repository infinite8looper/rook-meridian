/* Remote-control agent for scripts/phone/serve.mjs. It is served only to a page
   opened with ?phone-remote=1 and is never part of the shipped game.
   It evaluates expressions sent by the driver in the page's global scope,
   reports errors and console output, and keeps a short record of the input
   events the page really received (with isTrusted) so a driver can prove
   which of its touches were real. */
(()=>{
 'use strict';
 if(window.__phone)return;
 const client=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
 const pending=[],events=[];
 let watch=null,flushing=false;
 const plain=value=>{
  if(value instanceof Error)return value.stack||value.message;
  if(typeof value==='string')return value;
  try{return JSON.stringify(value)}catch{return String(value)}
 };
 const post=(path,payload)=>fetch('/__phone/'+path,{method:'POST',headers:{'content-type':'application/json'},
  body:JSON.stringify({client,...payload}),keepalive:true});
 const flush=()=>{
  if(flushing||!pending.length)return;
  flushing=true;const entries=pending.splice(0);
  post('log',{entries}).catch(()=>{}).finally(()=>{flushing=false;if(pending.length)setTimeout(flush,200)});
 };
 const log=(level,text)=>{pending.push({level,text:String(text).slice(0,4000),t:Math.round(performance.now())});setTimeout(flush,50)};
 addEventListener('error',e=>{
  if(e.target&&e.target!==window&&(e.target.src||e.target.href)){log('resource','failed to load '+(e.target.src||e.target.href));return}
  log('error',(e.message||'error')+' @ '+(e.filename||'')+':'+(e.lineno||0)+':'+(e.colno||0)+(e.error?.stack?'\n'+e.error.stack:''));
 },true);
 addEventListener('unhandledrejection',e=>log('rejection',plain(e.reason)));
 for(const level of ['error','warn']){
  const original=console[level];
  console[level]=function(...args){log(level,args.map(plain).join(' '));return original.apply(this,args)};
 }
 // Every input event the page receives, newest last, read by the driver.
 const record=e=>{
  const touch=e.changedTouches?.[0],entry={type:e.type,trusted:e.isTrusted,t:Math.round(performance.now()),
   x:Math.round((touch||e).clientX*10)/10,y:Math.round((touch||e).clientY*10)/10,
   id:e.pointerId??touch?.identifier??null,pointerType:e.pointerType||null,
   touches:e.touches?e.touches.length:undefined,
   target:(e.target?.tagName||'').toLowerCase()+(e.target?.id?'#'+e.target.id:'')+(e.target?.dataset?.action?'[data-action='+e.target.dataset.action+']':'')};
  if(watch){
   // After the page's own listeners have run for this event.
   const expression=watch;
   Promise.resolve().then(()=>{try{entry.watch=(0,eval)(expression)}catch(error){entry.watch='watch error: '+error.message}});
  }
  events.push(entry);if(events.length>600)events.splice(0,events.length-600);
 };
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel','touchstart','touchmove','touchend','touchcancel',
  'click','dblclick','contextmenu','gesturestart','gestureend','selectstart'])
  addEventListener(type,record,{capture:true,passive:true});

 /* Synthesized touch input: the untrusted fallback. Pointer capture on a
    made-up pointer id throws NotFoundError in every engine, so while a
    synthetic pointer is down those three methods accept its id; real pointers
    still reach the native methods. */
 const synthetic=new Map(),native={set:Element.prototype.setPointerCapture,has:Element.prototype.hasPointerCapture,
  release:Element.prototype.releasePointerCapture};
 Element.prototype.setPointerCapture=function(id){
  const pointer=synthetic.get(id);if(!pointer)return native.set.call(this,id);
  pointer.capture=this;
 };
 Element.prototype.hasPointerCapture=function(id){
  const pointer=synthetic.get(id);return pointer?pointer.capture===this:native.has.call(this,id);
 };
 Element.prototype.releasePointerCapture=function(id){
  const pointer=synthetic.get(id);if(!pointer)return native.release.call(this,id);
  if(pointer.capture===this){pointer.capture=null;this.dispatchEvent(new PointerEvent('lostpointercapture',{pointerId:id,pointerType:'touch',bubbles:true}))}
 };
 function synthTouches(list){
  const out=[];
  for(const {id,x,y,phase} of list){
   const pointerId=1000+Number(id);let pointer=synthetic.get(pointerId);
   const type=phase==='start'?'pointerdown':phase==='move'?'pointermove':phase==='cancel'?'pointercancel':'pointerup';
   if(type==='pointerdown'){pointer={capture:null,x,y,target:null};synthetic.set(pointerId,pointer)}
   if(!pointer)continue;
   const under=document.elementFromPoint(x,y)||document.documentElement,target=pointer.capture||under;
   const down=type==='pointerdown'||type==='pointermove';
   const init={pointerId,pointerType:'touch',isPrimary:synthetic.keys().next().value===pointerId,clientX:x,clientY:y,screenX:x,screenY:y,
    button:type==='pointermove'?-1:0,buttons:down?1:0,width:40,height:40,pressure:down?.5:0,
    movementX:x-pointer.x,movementY:y-pointer.y,bubbles:true,cancelable:true,composed:true,view:window};
   const event=new PointerEvent(type,init);target.dispatchEvent(event);
   out.push({type,target:(target.tagName||'').toLowerCase(),prevented:event.defaultPrevented});
   if(type==='pointerdown')pointer.target=under;
   pointer.x=x;pointer.y=y;
   if(type==='pointerup'||type==='pointercancel'){
    const captured=pointer.capture;synthetic.delete(pointerId);
    if(captured)captured.dispatchEvent(new PointerEvent('lostpointercapture',{pointerId,pointerType:'touch',bubbles:true}));
    // A touch that ends on the element it began on is a click.
    if(type==='pointerup'&&pointer.target&&(pointer.target===under||pointer.target.contains(under)))
     under.dispatchEvent(new MouseEvent('click',{clientX:x,clientY:y,bubbles:true,cancelable:true,composed:true,view:window}));
   }
  }
  return out;
 }
 /* Swallow one whole tap before the game sees it and report where it landed
    in client coordinates: the driver uses it to map page points to screen
    points (Safari's toolbars and the notch shift the page). */
 function calibrate(wait=4000){
  const types=['pointerdown','pointermove','pointerup','pointercancel','touchstart','touchmove','touchend','touchcancel',
   'mousedown','mousemove','mouseup','click','selectstart'];
  return new Promise((resolve,reject)=>{
   let point=null,timer=setTimeout(()=>finish(Error('no calibration touch reached the page')),wait);
   const swallow=e=>{
    e.stopImmediatePropagation();if(e.cancelable&&e.type!=='touchstart'&&e.type!=='touchend')e.preventDefault();
    if(e.type==='pointerdown')point={x:e.clientX,y:e.clientY,trusted:e.isTrusted,pointerType:e.pointerType};
    if(e.type==='click'||e.type==='pointercancel')finish();
    else if(e.type==='pointerup'){clearTimeout(timer);timer=setTimeout(finish,500)}
   };
   const finish=error=>{
    clearTimeout(timer);for(const type of types)removeEventListener(type,swallow,true);
    error||!point?reject(error||Error('calibration touch had no pointerdown')):resolve(point);
   };
   for(const type of types)addEventListener(type,swallow,{capture:true,passive:false});
  });
 }
 /* Load milestones: ?phone-marks={"name":"expression"} records performance.now()
    the first time each expression is true (polled every frame and every 8 ms),
    so cold-load timing needs no change to the game. */
 const marks={},spec=(()=>{try{return JSON.parse(new URLSearchParams(location.search).get('phone-marks')||'{}')}catch{return {}}})();
 const names=Object.keys(spec);
 if(names.length){
  const check=()=>{
   for(const name of names)if(!(name in marks)){try{if((0,eval)(spec[name]))marks[name]=Math.round(performance.now()*10)/10}catch{}}
   return names.every(name=>name in marks);
  };
  const timer=setInterval(()=>{if(check())clearInterval(timer)},8);
  const frame=()=>{if(!check())requestAnimationFrame(frame)};requestAnimationFrame(frame);
 }
 window.__phone={client,events,synthTouches,calibrate,marks,
  watch(expression){watch=expression||null;return true},
  mark(){return events.length},
  since(mark){return events.slice(mark||0)},
  log};

 async function loop(){
  for(;;){
   let job=null;
   try{
    const response=await fetch('/__phone/poll?client='+client+'&href='+encodeURIComponent(location.href),{cache:'no-store'});
    job=await response.json();
   }catch{await new Promise(done=>setTimeout(done,400));continue}
   if(!job)continue;
   let message;
   try{
    const value=await (0,eval)(job.expression);
    message={id:job.id,ok:true,value:value===undefined?null:JSON.parse(JSON.stringify(value))};
   }catch(error){message={id:job.id,ok:false,error:error?.stack||String(error)}}
   try{await post('result',message)}catch{}
  }
 }
 loop();
})();
