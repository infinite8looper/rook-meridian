// Runs in the capture browser before the game's own scripts (menu-walk only).
// It never operates the game: it finds elements, measures the page and stands in for a gamepad.
(()=>{
 'use strict';
 const walk=window.__walk={};
 const controls='button,a[href],input,select,textarea,summary,[role="button"],[tabindex]:not([tabindex="-1"])';
 const shown=el=>{
  if(!el.isConnected)return false;
  if(el.checkVisibility&&!el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))return false;
  const r=el.getBoundingClientRect();return r.width>0&&r.height>0;
 };
 const label=el=>{
  const cls=typeof el.className==='string'&&el.className.trim()?'.'+el.className.trim().split(/\s+/).join('.'):'';
  const text=(el.getAttribute('aria-label')||el.textContent||'').replace(/\s+/g,' ').trim().slice(0,48);
  return el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+cls+(el.dataset?.action?'[action='+el.dataset.action+']':'')+(text?' "'+text+'"':'');
 };
 const box=el=>{const r=el.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]};
 const ownText=el=>[...el.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim());
 const roots=()=>[document.querySelector('#ui'),document.querySelector('#toast'),...document.querySelectorAll('dialog[open]')].filter(Boolean);
 const all=()=>roots().flatMap(root=>[root,...root.querySelectorAll('*')]);

 // spec: a CSS selector, or {css, action, actionPrefix, text, enabled, nth, last}.
 walk.find=spec=>{
  if(typeof spec==='string')spec={css:spec};
  let list=[...document.querySelectorAll(spec.css||(spec.action!=null||spec.actionPrefix!=null?'[data-action]':'button,a[href]'))];
  if(spec.action!=null)list=list.filter(el=>el.dataset.action===spec.action);
  if(spec.actionPrefix!=null)list=list.filter(el=>el.dataset.action?.startsWith(spec.actionPrefix));
  if(spec.text!=null)list=list.filter(el=>el.textContent.replace(/\s+/g,' ').includes(spec.text));
  if(spec.enabled===true)list=list.filter(el=>!el.disabled);
  if(spec.enabled===false)list=list.filter(el=>el.disabled);
  if(!spec.hidden)list=list.filter(shown);
  return spec.last?list[list.length-1]:list[spec.nth||0];
 };
 walk.count=spec=>{let n=0;for(;walk.find({...(typeof spec==='string'?{css:spec}:spec),nth:n});)n++;return n};
 const scroller=el=>{
  for(let a=el.parentElement;a&&a!==document.documentElement;a=a.parentElement){
   const s=getComputedStyle(a);
   if(/auto|scroll/.test(s.overflowY)&&a.scrollHeight>a.clientHeight+1||/auto|scroll/.test(s.overflowX)&&a.scrollWidth>a.clientWidth+1)return a;
  }
  return null;
 };
 // Where to click an element, and how far its scroll container must move first.
 walk.locate=spec=>{
  const el=walk.find(spec);if(!el)return null;
  const r=el.getBoundingClientRect(),host=scroller(el);
  let view={left:0,top:0,right:innerWidth,bottom:innerHeight};
  // The visible window of the element is what every clipping ancestor leaves of it.
  for(let a=el.parentElement;a&&a!==document.documentElement;a=a.parentElement){
   const c=getComputedStyle(a);if(c.overflowX==='visible'&&c.overflowY==='visible')continue;
   const h=a.getBoundingClientRect();
   view={left:Math.max(view.left,h.left),top:Math.max(view.top,h.top),right:Math.min(view.right,h.left+a.clientWidth),bottom:Math.min(view.bottom,h.top+a.clientHeight)};
  }
  const cx=r.left+r.width/2,cy=r.top+r.height/2,margin=Math.min(8,r.height/2);
  let dy=0,dx=0;
  if(r.top<view.top+2)dy=r.top-view.top-margin-12;else if(r.bottom>view.bottom-2)dy=r.bottom-view.bottom+margin+12;
  if(r.left<view.left)dx=r.left-view.left-12;else if(r.right>view.right)dx=r.right-view.right+12;
  const points=[[cx,cy],[r.left+Math.min(12,r.width/3),cy],[r.right-Math.min(12,r.width/3),cy],[cx,r.top+Math.min(6,r.height/3)],[cx,r.bottom-Math.min(6,r.height/3)]];
  let hit=null,cover=null;
  for(const [x,y] of points){
   if(x<0||y<0||x>=innerWidth||y>=innerHeight)continue;
   const top=document.elementFromPoint(x,y);
   if(top&&(top===el||el.contains(top))){hit=[x,y];break}
   cover??=top&&label(top);
  }
  return {label:label(el),rect:box(el),hit,cover,dx,dy,disabled:!!el.disabled,
   host:host?{points:[[.5,.5],[.04,.5],[.96,.5],[.5,.94],[.5,.06],[.04,.94]].map(([u,v])=>{const h=host.getBoundingClientRect(),l=Math.max(view.left,h.left),t=Math.max(view.top,h.top),r=Math.min(view.right,h.right),b=Math.min(view.bottom,h.bottom);return [l+(r-l)*u,t+(b-t)*v]}),top:host.scrollTop+host.scrollLeft/1e4,max:host.scrollHeight-host.clientHeight,label:label(host)}:null};
 };
 walk.scrollTo=spec=>{const el=walk.find(spec);el?.scrollIntoView({block:'center',inline:'nearest'});return !!el};
 walk.focusInfo=()=>{const el=document.activeElement;return el&&el!==document.body?{label:label(el),rect:box(el),visible:el.matches(':focus-visible')}:null};
 walk.buttons=()=>[...document.querySelectorAll('#ui button,#ui a[href],dialog[open] button')].filter(shown).map(el=>(el.disabled?'(disabled) ':'')+label(el));

 const pick=(el,pseudo)=>{
  const s=getComputedStyle(el,pseudo);
  return {fontFamily:s.fontFamily,fontSize:s.fontSize,fontWeight:s.fontWeight,lineHeight:s.lineHeight,letterSpacing:s.letterSpacing,textTransform:s.textTransform,color:s.color,background:s.backgroundColor,backgroundImage:s.backgroundImage==='none'?'none':s.backgroundImage.slice(0,80),opacity:s.opacity,textShadow:s.textShadow,outline:s.outlineStyle==='none'?'none':s.outlineWidth+' '+s.outlineStyle+' '+s.outlineColor+' offset '+s.outlineOffset,boxShadow:s.boxShadow,border:s.borderTopWidth+' '+s.borderTopStyle+' '+s.borderTopColor,borderRadius:s.borderTopLeftRadius};
 };
 walk.metrics=()=>{
  const vw=innerWidth,vh=innerHeight,elements=all().filter(shown),out={viewport:[vw,vh]};
  const scrollAxis=(el,axis)=>{
   for(let a=el.parentElement;a&&a!==document.body;a=a.parentElement){
    const s=getComputedStyle(a);if(/auto|scroll/.test(axis==='x'?s.overflowX:s.overflowY))return true;
   }
   return false;
  };
  // 1. Text or controls whose box leaves the window and cannot be scrolled back.
  const outside=[];
  for(const el of elements){
   if(!(el.matches(controls)||ownText(el)))continue;
   if(outside.some(o=>o.el.contains(el)))continue;
   const r=el.getBoundingClientRect();
   const x=(r.left<-1||r.right>vw+1)&&!scrollAxis(el,'x'),y=(r.top<-1||r.bottom>vh+1)&&!scrollAxis(el,'y');
   if(x||y)outside.push({el,what:label(el),rect:box(el),by:[Math.round(Math.max(0,-r.left,r.right-vw)),Math.round(Math.max(0,-r.top,r.bottom-vh))]});
  }
  out.outsideViewport=outside.map(({el,...rest})=>rest);
  // 2. Text cut by a box that hides its overflow.
  out.clippedText=[];
  for(const el of elements){
   if(roots().includes(el)||!el.textContent.trim()||el.matches('canvas,svg,svg *'))continue;
   const s=getComputedStyle(el),cutX=/hidden|clip/.test(s.overflowX)&&el.scrollWidth>el.clientWidth+1,cutY=/hidden|clip/.test(s.overflowY)&&el.scrollHeight>el.clientHeight+1;
   if(cutX||cutY)out.clippedText.push({what:label(el),rect:box(el),scroll:[el.scrollWidth,el.scrollHeight],client:[el.clientWidth,el.clientHeight],ellipsis:s.textOverflow==='ellipsis'});
  }
  // 3. Horizontal scrollbars.
  out.horizontalScroll=[];
  const doc=document.documentElement;
  if(doc.scrollWidth>vw+1||document.body.scrollWidth>vw+1)out.horizontalScroll.push({what:'document',scroll:Math.max(doc.scrollWidth,document.body.scrollWidth),client:vw});
  for(const el of elements){
   const s=getComputedStyle(el);
   if(/auto|scroll/.test(s.overflowX)&&el.scrollWidth>el.clientWidth+1)out.horizontalScroll.push({what:label(el),scroll:el.scrollWidth,client:el.clientWidth});
  }
  // 4. Small pointer targets.
  out.smallControls=elements.filter(el=>el.matches(controls)&&!el.disabled).map(el=>({el,r:el.getBoundingClientRect()})).filter(({r})=>r.width<24||r.height<24).map(({el})=>({what:label(el),rect:box(el)}));
  // 5. Flight panels that overlap. Panels are the positioned boxes of the flight display that carry text or controls.
  out.overlaps=[];
  const flying=typeof mode==='string'&&['flight','approach'].includes(mode);
  if(flying){
   const panels=elements.filter(el=>{
    if(roots().includes(el))return false;
    const s=getComputedStyle(el),r=el.getBoundingClientRect();
    if(!/absolute|fixed/.test(s.position)||r.width*r.height>vw*vh*.6||r.width<8||r.height<8)return false;
    if(r.right<=0||r.bottom<=0||r.left>=vw||r.top>=vh)return false;
    return !!el.textContent.trim()||!!el.querySelector(controls)||el.matches(controls);
   });
   for(let i=0;i<panels.length;i++)for(let j=i+1;j<panels.length;j++){
    const a=panels[i],b=panels[j];if(a.contains(b)||b.contains(a))continue;
    const p=a.getBoundingClientRect(),q=b.getBoundingClientRect();
    const w=Math.min(p.right,q.right)-Math.max(p.left,q.left),h=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top);
    if(!(w>3&&h>3))continue;
    // `content` is true when text or controls of the two panels really cross, not only their boxes.
    const parts=el=>[el,...el.querySelectorAll('*')].filter(n=>shown(n)&&(ownText(n)||n.matches(controls))).map(n=>n.getBoundingClientRect());
    const A=parts(a),B=parts(b),content=A.some(m=>B.some(n=>Math.min(m.right,n.right)-Math.max(m.left,n.left)>2&&Math.min(m.bottom,n.bottom)-Math.max(m.top,n.top)>2));
    out.overlaps.push({a:label(a),b:label(b),aRect:box(a),bRect:box(b),area:Math.round(w*h),siblings:a.parentElement===b.parentElement,content});
   }
  }
  // 6. Type and colour samples.
  const first=sel=>roots().flatMap(root=>[...root.querySelectorAll(sel)]).find(el=>shown(el)&&el.textContent.trim());
  const type={};
  for(const sel of ['h1','h2','h3','p','.small','.eyebrow','.wealth','#toast'])
   {const el=sel==='#toast'?(shown(document.querySelector('#toast'))&&document.querySelector('#toast').textContent.trim()?document.querySelector('#toast'):null):first(sel);if(el)type[sel]={what:label(el),...pick(el)}}
  const seen=new Set();type.buttons=[];
  for(const el of elements){
   if(!el.matches('button,a[href]'))continue;
   const key=el.tagName+'/'+el.className+(el.disabled?'/disabled':'');
   if(seen.has(key)||seen.size>=16)continue;seen.add(key);
   type.buttons.push({what:label(el),disabled:!!el.disabled,size:box(el).slice(2),...pick(el)});
  }
  const active=document.activeElement;
  if(active&&active!==document.body&&active!==doc)type.focused={what:label(active),focusVisible:active.matches(':focus-visible'),rect:box(active),...pick(active)};
  out.type=type;
  out.state={mode:typeof mode==='string'?mode:null,page:typeof page==='string'?page:null,tab:typeof lastPortTab==='string'&&typeof mode==='string'&&mode==='station'?lastPortTab:null,
   view:typeof flight==='object'&&flight&&flying?flight.view:null,renderer:typeof renderer==='object'&&renderer?(renderer.gl?'webgl':'canvas'):null,title:document.querySelector('#ui h1')?.textContent||null};
  return out;
 };

 // Staging only: a fresh free-flight pilot at a port or in space. Screens are then opened with real input.
 // o: {system, port, credits, hull (fraction), pilot:{...}, near:'contact name', range, target, face:'planet'|'dark', view}
 walk.stage=o=>{
  document.querySelector('#aboutDialog')?.close();
  AudioDeck.stopVoice();stack.length=0;warp=null;radio=null;cinema=null;
  p=Registry.pilot(newPilot('free'));
  Object.assign(p,{system:o.system||'New York',port:o.port||null,credits:o.credits??6500},o.pilot||{});
  routeEnd=null;mapChoice=null;navChoice=null;boardSeed=0;barIndex=0;armTab='guns';gunTier=1;marketBatch=1;
  Object.assign(counter,{stock:'dealer',qty:1,selected:{ship:null,goods:null,gun:null,launcher:null}});
  Object.assign(chart,{level:'sector',zoom:1,offset:[0,0],filter:'all',labels:true,mining:false,patrol:false,political:false,affiliationBand:'neutral',selected:null,query:'',listOpen:false,basesOpen:false,placingWaypoint:false});
  hardwareSection='shield';hardwareInventory='dealer';inspectedHardware=null;notebookGroup='all';notebookChoice='';contactBand='All';statusProjection='Oblique';
  document.querySelector('#toast').classList.remove('show');
  spawnLocal();
  if(o.pilot?.hull==null)p.hull=maxHull()*(o.hull??1);
  if(o.pilot?.shield==null)p.shield=maxShield();
  if(p.port){stationPage('concourse');return {mode,port:p.port}}
  if(o.view)prefs.pilotView=o.view;
  enterFlight();flight.view=o.view||flight.view;flight.throttle=0;flight.vel=[0,0,0];flight.weaponPanel=false;flight.consolePage=null;flight.showSchematic=false;
  const named=o.near&&world.find(e=>e.name===o.near);
  if(o.near&&!named)throw Error('No contact named '+o.near+' in '+p.system);
  if(named){
   const away=V.unit(V.sub(flight.pos,named.pos)),range=(named.r||0)+(o.range??120);
   flight.pos=V.add(named.pos,V.mul(V.len(V.sub(flight.pos,named.pos))>1?away:[0,0,1],range));
  }
  const point=axis=>{axis=V.unit(axis);flight.yaw=Math.atan2(axis[0],axis[2]);flight.pitch=Math.asin(Math.max(-1,Math.min(1,axis[1])));flight.roll=0;flight.direction=V.basis(flight.yaw,flight.pitch);flight.cam=null};
  if(o.face==='planet'){
   // Look a little below the nearest planet's limb, so the lit surface and its haze fill the view.
   const body=world.filter(e=>e.kind==='planet').sort((a,b)=>dist(a.pos,flight.pos)-a.r-(dist(b.pos,flight.pos)-b.r))[0];
   const to=V.sub(body.pos,flight.pos),range=V.len(to),nadir=V.mul(to,1/range),limb=Math.asin(Math.min(1,body.r/range));
   let side=V.sub([0,0,1],V.mul(nadir,V.dot([0,0,1],nadir)));if(V.len(side)<.01)side=[1,0,0];side=V.unit(side);
   const angle=Math.max(0,limb-(o.below??.3));point(V.add(V.mul(nadir,Math.cos(angle)),V.mul(side,Math.sin(angle))));
  }
  else if(o.face==='dark')point(o.axis||[.25,.93,-.27]);
  else if(named)point(V.sub(named.pos,flight.pos));
  if(o.target&&named)focusId=named.id;
  showHUD();updateHUD();
  return {mode,view:flight.view,pos:flight.pos.map(Math.round)};
 };

 // A standard-mapping gamepad the game can poll. Connected only on request.
 const pad={id:'Menu Walk Standard Gamepad (STANDARD GAMEPAD Vendor: 0000 Product: 0000)',index:0,connected:false,mapping:'standard',timestamp:0,axes:[0,0,0,0],
  buttons:Array.from({length:18},()=>({pressed:false,touched:false,value:0}))};
 walk.pad=pad;walk.padCalls=0;
 if(window.__walkGamepad){
  Object.defineProperty(Navigator.prototype,'getGamepads',{configurable:true,value(){walk.padCalls++;return pad.connected?[pad,null,null,null]:[null,null,null,null]}});
 }
 walk.padConnect=on=>{pad.connected=on;pad.timestamp=performance.now();const e=new Event(on?'gamepadconnected':'gamepaddisconnected');e.gamepad=pad;window.dispatchEvent(e);return true};
 walk.padSet=(index,down)=>{pad.buttons[index]={pressed:down,touched:down,value:down?1:0};pad.timestamp=performance.now();return true};
 walk.padAxis=(index,value)=>{pad.axes[index]=value;pad.timestamp=performance.now();return true};
})();
