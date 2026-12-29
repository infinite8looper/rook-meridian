'use strict';

// Fixed instruments don't depend on a particular canopy, the selected
// dashboard tab or the state of the holographic projector.
const stripChannels=['Hull','Shield','Throttle','Power'];
function flightStrip(){
 return '<section class="flight-strip" aria-label="Flight instruments">'+
  button('Ship','inspectship:self','strip-scope','Inspect your ship')+
  stripChannels.map(name=>'<span><small>'+name+'</small><b></b></span>').join('')+
  button('Target','inspectship:target','strip-scope','Inspect selected contact')+
  // Esc pauses at a keyboard. The seat's own pause switch is too small to touch.
  (navigator.maxTouchPoints>0?button('Ⅱ','pause','strip-scope strip-pause','Pause'):'')+'</section>';
}
function instrumentText(channel,value){
 if(channel==='shield'){
  if(shieldCaseOffline())return 'FAIL';
  if(p.shieldRecovery>0)return Math.ceil(p.shieldRecovery)+'s';
 }
 return value+'%';
}
function updateFlightStrip(){
 const strip=ui.querySelector('.flight-strip');
 if(!strip?.children?.length)return;
 const readings=[p.hull/maxHull(),p.shield/Math.max(1,maxShield()),flight.throttle,flight.energy/100];
 for(const [i,reading] of readings.entries()){
  const channel=strip.children[i+1],value=Math.ceil(100*clamp(reading,0,1));
  const label=instrumentText(stripChannels[i].toLowerCase(),value);
  if(channel.valueNow===value&&channel.lastLabel===label)continue;
  channel.valueNow=value;channel.lastLabel=label;
  channel.querySelector('b').textContent=label;
  channel.style.setProperty('--reading',value+'%');
  channel.classList.toggle('critical',i!==2&&value<=20);
 }
 const e=target(),available=mode==='flight'&&!flightBroadcastName();
 strip.firstElementChild.disabled=!available;
 strip.children[stripChannels.length+1].disabled=!available||!sensorVisible(e);
 const pause=strip.children[stripChannels.length+2];
 if(pause)pause.disabled=!available;
 // Port control flies from the same seat. The gauges stay where they were.
 strip.dataset.canopy=String(flight.view==='cockpit'&&!lookingBack()&&!flightBroadcastName());
 const reader=ui.querySelector('.ship-reader');
 if(!reader)return;
 const subject=reader.subject;
 if(!available||subject!==flight&&(subject!==e||!sensorVisible(e)||subject.dead||subject.docked)){
  closeSchematic();return;
 }
 if(subject!==flight&&reader.signal!==fittingSignal(subject)){showSchematic(subject,reader.pose());return}
 reader.refresh();
}
function closeSchematic(){
 const reader=ui.querySelector('.ship-reader');
 if(reader){reader.querySelector('canvas')?.remove();reader.remove()}
}
function rotateScope(surface,rotate,click){
 let press;
 surface.style.touchAction='none';
 surface.addEventListener('pointerdown',ev=>{
  // Closing the reader mid-drag detaches the shared canvas. Chrome then
  // reports the lost capture to the document, never to this surface.
  if(press&&!surface.hasPointerCapture(press.id))press=null;
  if(press||ev.button!==0)return;
  ev.preventDefault();ev.stopPropagation();
  surface.setPointerCapture(ev.pointerId);
  press={id:ev.pointerId,x:ev.clientX,y:ev.clientY};
 });
 surface.addEventListener('pointermove',ev=>{
  if(press?.id!==ev.pointerId)return;
  if(!(ev.buttons&1)){press=null;return}
  const dx=ev.clientX-press.x,dy=ev.clientY-press.y;
  if(!press.drag&&Math.hypot(dx,dy)<4)return;
  press.drag=true;press.x=ev.clientX;press.y=ev.clientY;
  rotate(dx,dy);
 });
 surface.addEventListener('pointerup',ev=>{
  if(press?.id!==ev.pointerId)return;
  const drag=press.drag;press=null;
  if(!drag)click(ev);
 });
 // Chrome can revoke a mouse capture just after the press. The held button
 // still turns the model until it is released.
 surface.addEventListener('lostpointercapture',ev=>{if(press?.id===ev.pointerId&&!(ev.pointerType==='mouse'&&ev.buttons&1))press=null});
}
function bindSchematicPlot(plot,e,projection){
 const canvas=plot.querySelector('canvas');
 if(!canvas.addEventListener)return;
 if(plot.contact!==e||plot.projection!==projection){
  plot.contact=e;plot.projection=projection;plot.rotation=null;
  plot.yaw=-.6;plot.pitch=.59;
 }
 if(plot.rotatable)return;
 plot.rotatable=true;
 canvas.title='Drag to rotate · click to inspect systems';
 rotateScope(canvas,(dx,dy)=>{
  plot.rotation=V.basis(plot.yaw-=dx*.013,plot.pitch+=dy*.013);
  if(plot.rotating)return;
  plot.rotating=requestAnimationFrame(()=>{
   plot.rotating=0;
   if(plot.isConnected&&sensorVisible(plot.contact))paintTargetStatus(plot,plot.contact,plot.projection,schematicMounts(plot.contact));
  });
 },()=>showSchematic(plot.contact));
}
function installedSystems(fittings){
 return fittings.map(({label,mount,anchor},i)=>{
  const key=mount?.key||label;
  const type=({'Shield generator':'shield','Thruster':'thruster','Mine dropper':'mine','Countermeasure dispenser':'countermeasure'})[label];
  const launcher=key==='launcher',spec=type?hardwareSpec(type):mount?(launcher?U.secondaries:U.guns)[mount.index]:null;
  return {key,label,anchor,spec,type,mount,launcher,number:i+1,name:spec?.name||label};
 });
}
function schematicReadings(e,m){
 const own=e===flight;
 if(!m){
  if(own)return [['Hull',Math.ceil(p.hull)+' / '+maxHull()],['Shield',Math.ceil(p.shield)+' / '+maxShield()],
   ['Speed',pilotSpeedReading()+' m/s'],['Boost',Math.round(flight.thruster)+'%'],['Guns fitted',weaponMounts().length]];
  return [['Range',displayDistance(dist(flight.pos,pilotSightFix(e)))],['Hull',e.maxHealth?Math.ceil(e.health/e.maxHealth*100)+'%':'Unknown'],
   ['Shield',e.maxShield?Math.ceil(100*e.shield/e.maxShield)+'%':'—']];
 }
 const spec=m.spec||(!m.dispenser&&m.key!=='shield'&&(m.launcher?U.secondaries:U.guns)[m.index])||{};
 const rows=[],add=(key,value,unit='')=>{if(Number.isFinite(value))rows.push([key,Math.round(value*100)/100+unit])};
 if(!own){
  const live=targetFittingRows(e).find(r=>r.key===m.key);
  add('Integrity',live?.integrity,'%');
 }else if(m.type==='thruster'){
  add('Reserve',flight.thruster,'%');add('Speed factor',spec.speed,'×');
  add('Drain',spec.drain,'/s');add('Recharge',spec.recharge,'/s');
  add('Integrity',weaponIntegrity(fittedPilotThruster()?.wear||0),'%');
 }else if(m.type==='shield'){
  add('Charge',p.shield);add('Capacity',maxShield());add('Recovery',spec.regen*100,'%/s');
  rows.push(['Field',spec.technology]);
 }else if(m.mount&&!m.launcher){
  rows.push(['Bank',weaponEnabled(m.key)?'Enabled':'Disabled']);
  add('Integrity',weaponIntegrity(gunSocketWear(m.mount),gunConditionScale(m.mount.index)),'%');
 }
 if(own)add('Rounds',m.launcher?p.missiles:m.type==='mine'?p.mines:m.type==='countermeasure'?p.cm:null);
 add('Hull damage',spec.damage);add('Shield damage',spec.shieldDamage);add('Range',spec.range,' m');
 add('Radius',spec.blast??spec.radius,' m');add('Rate',spec.rate,'/s');
 if(own&&m.mount&&!m.launcher)add('Power per shot',pilotGunPowerPercent(spec,ship()),'%');
 else add('Energy per shot',spec.energy);
 add('Shot speed',spec.projectileSpeed??spec.muzzle,' m/s');
 add('Seeker range',spec.seekerRange,' m');add('Reload',spec.refire,' s');
 return rows;
}
// Cache the submitted triangles in hull coordinates. Rotation then needs
// only three dot products per vertex, without another flight scene build.
function scopePainter(canvas,geometry){
 const {faces,minX,maxX,minY,maxY}=geometry;
 let lo=Infinity,hi=-Infinity;
 for(const {tri} of faces)for(const v of tri){lo=Math.min(lo,v[2]);hi=Math.max(hi,v[2])}
 const centre=faces.length?[(minX+maxX)/2,(minY+maxY)/2,(lo+hi)/2]:[0,0,0];
 let radius=.01;
 for(const face of faces){
  for(const v of face.tri){
   for(let i=0;i<3;i++)v[i]-=centre[i];
   radius=Math.max(radius,V.len(v));
  }
  face.normal=V.unit(V.cross(V.sub(face.tri[1],face.tri[0]),V.sub(face.tri[2],face.tri[0])));
 }
 const gl=renderer.gl&&canvas.getContext('webgl',{alpha:true,antialias:true});
 let draw;
 if(gl){
  if(canvas.scopeBuffer){
   gl.deleteBuffer(canvas.scopeBuffer);gl.deleteProgram(canvas.scopeProgram);
  }
  const program=canvas.scopeProgram=gl.createProgram();
  for(const [type,source] of [
   [gl.VERTEX_SHADER,'attribute vec3 point,normal; uniform mat3 axes; uniform vec2 scale; varying vec3 n; void main(){vec3 p=point*axes; gl_Position=vec4(p.xy*scale,p.z,1.); n=normal*axes;}'],
   [gl.FRAGMENT_SHADER,'precision mediump float; varying vec3 n; void main(){float l=abs(dot(n,vec3(-.4,.75,-.52))); vec3 metal=mix(vec3(.035,.14,.18),vec3(.65,.91,.93),l*l); gl_FragColor=vec4(metal+vec3(.05,.22,.27)*pow(1.-min(1.,abs(n.z)),3.),1.);}']
  ]){
   const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);gl.useProgram(program);
  const data=new Float32Array(faces.length*18);let i=0;
  for(const f of faces)for(const p of f.tri){for(const x of p)data[i++]=x/radius;for(const x of f.normal)data[i++]=x}
  const buffer=canvas.scopeBuffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  for(const [name,offset] of [['point',0],['normal',12]]){
   const loc=gl.getAttribLocation(program,name);
   gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,offset);
  }
  gl.enable(gl.DEPTH_TEST);
  draw=(axes,scale)=>{
   gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniformMatrix3fv(gl.getUniformLocation(program,'axes'),false,axes.flat());
   gl.uniform2f(gl.getUniformLocation(program,'scale'),scale*2/canvas.clientWidth,scale*2/canvas.clientHeight);
   gl.drawArrays(gl.TRIANGLES,0,data.length/6);
  };
 }else{
  const g=canvas.getContext('2d');
  draw=(axes,scale)=>{
   g.setTransform(canvas.width/canvas.clientWidth,0,0,canvas.height/canvas.clientHeight,0,0);
   g.clearRect(0,0,canvas.clientWidth,canvas.clientHeight);
   const project=p=>[canvas.clientWidth/2+V.dot(p,axes[0])*scale/radius,canvas.clientHeight/2-V.dot(p,axes[1])*scale/radius];
   for(const f of faces)f.depth=V.dot(f.tri[0],axes[2]);
   faces.sort((a,b)=>b.depth-a.depth);
   for(const f of faces){
    const [a,b,c]=f.tri;
    g.fillStyle='hsl(185 38% '+(15+60*Math.abs(V.dot(f.normal,axes[1])))+'%)';
    g.beginPath();g.moveTo(...project(a));g.lineTo(...project(b));g.lineTo(...project(c));g.closePath();g.fill();
   }
  };
 }
 return axes=>{
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,devicePixelRatio||1);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  }
  const scale=Math.min(w,h)*.45;
  draw(axes,scale);
  return pos=>{
   const delta=V.sub(pos,centre);
   return [w/2+V.dot(delta,axes[0])*scale/radius,h/2-V.dot(delta,axes[1])*scale/radius];
  };
 };
}

// Reuse the context across inspections, including when a contact disappears.
let scopeCanvas;
function showSchematic(e,previous,initialKey){
 if(!e||e!==flight&&!sensorVisible(e))return;
 const own=e===flight,items=[];
 closeSchematic();
 if(!previous){
  resetFlightPointer();
  if(document.activeElement?.closest?.('.flight-strip,.status-plot,.flight-console'))document.activeElement.blur();
 }
 const host=document.createElement('section');
 host.className='ship-reader';host.subject=e;host.signal=!own&&fittingSignal(e);
 host.setAttribute('aria-label','Ship schematic');
 const frame=statusGeometry(e,V.basis(),items);
 const parts=own?installedSystems(items):schematicMounts(e);
 for(const m of parts)m.point=frame.project(m.anchor);
 const name=own?ship().name:e.name;
 host.innerHTML='<header><span><small>'+(own?'Your ship':'Sensor contact')+'</small><b>'+esc(DisplayNames.text(name))+'</b></span>'+
  '<button type="button" class="scope-reset">Reset view</button><button type="button" class="scope-close">Close</button></header>'+
  '<div class="scope-view"><svg aria-hidden="true"></svg><small>'+(frame.faces.length?'Drag to rotate · Select a system':'No hull geometry in range')+'</small></div>'+
  '<aside><div class="scope-keys"></div><div class="scope-info"></div></aside>';
 const view=host.querySelector('.scope-view'),legend=host.querySelector('.scope-keys'),info=host.querySelector('.scope-info');
 const svg=view.querySelector('svg');
 if(scopeCanvas&&scopeCanvas.gameGL!==!!renderer.gl)scopeCanvas=null;
 const canvas=scopeCanvas??=document.createElement('canvas');
 canvas.gameGL=!!renderer.gl;
 canvas.tabIndex=0;canvas.setAttribute('aria-label','Rotate ship with arrow keys or drag');
 view.prepend(canvas);
 const pins=[],rows=[];
 let yaw=previous?.yaw??-.67,pitch=previous?.pitch??-.55,active=null,dirty=true,stamp='',lastSize='';
 let wanted=previous?.key??initialKey;
 host.pose=()=>({yaw,pitch,key:wanted});
 const select=m=>{
  active=m;wanted=m?.key;
  for(const [i,row] of rows.entries()){
   const selected=(parts[i]||null)===m;
   row.setAttribute('aria-pressed',String(selected));
   pins[i]?.key.setAttribute('aria-pressed',String(selected));
  }
  stamp='';host.refresh();if(host.isConnected)paint();
 };
 const key=(parent,title,fn)=>{
  const b=document.createElement('button');b.type='button';b.textContent=title;
  b.addEventListener('click',fn);parent.appendChild(b);return b;
 };
 for(const part of parts){
  const pin=key(view,part.number,()=>select(part));
  pin.className='scope-pin';pin.title=part.label+' · '+part.name;
  pin.setAttribute('aria-label',pin.title);
  const line=document.createElementNS('http://www.w3.org/2000/svg','line');
  svg.appendChild(line);
  pins.push({key:pin,line,part});
  rows.push(key(legend,part.number+'  '+part.label,()=>select(part)));
 }
 rows.push(key(legend,'Hull',()=>select(null)));
 const draw=scopePainter(canvas,frame);
 function paint(){
  if(!host.isConnected||!canvas.clientWidth)return;
  const project=draw(V.basis(yaw,pitch));
  const w=view.clientWidth,h=view.clientHeight-24;
  for(const pin of pins)[pin.x,pin.y]=project(pin.part.point);
  for(const left of [true,false]){
   const side=pins.filter(p=>(p.x<w/2)===left).sort((a,b)=>a.y-b.y);
   side.forEach(({key,line,x,y,part},i)=>{
    const endX=left?19:w-19,endY=(i+.5)*h/side.length;
    key.style.left=endX+'px';key.style.top=endY+'px';
    key.hidden=side.length*25>h&&part!==active;
    line.style.display=key.hidden?'none':'';
    line.style.stroke=part===active?'#ffd184':'';
    line.style.strokeWidth=part===active?2:1;
    for(const [attr,val] of Object.entries({x1:x,y1:y,x2:endX,y2:endY}))line.setAttribute(attr,val);
   });
  }
  dirty=false;
 }
 function spin(x,y){
  yaw-=x*.013;pitch+=y*.013;
  if(!dirty){dirty=true;requestAnimationFrame(paint)}
 }
 host.rotate=spin;
 host.pick=ev=>{
  const rect=canvas.getBoundingClientRect();
  let nearest=null,range=24;
  for(const {x,y,part} of pins){
   const d=Math.hypot(x-ev.clientX+rect.left,y-ev.clientY+rect.top);
   if(d<range){nearest=part;range=d}
  }
  select(nearest);
 };
 if(!canvas.bound){
  canvas.bound=true;
  canvas.addEventListener('webglcontextlost',()=>{
   if(scopeCanvas!==canvas)return;
   scopeCanvas=null;
   const reader=canvas.closest('.ship-reader');
   if(reader)showSchematic(reader.subject,reader.pose());
  });
  rotateScope(canvas,(x,y)=>canvas.closest('.ship-reader')?.rotate(x,y),ev=>canvas.closest('.ship-reader')?.pick(ev));
  canvas.addEventListener('keydown',ev=>{
   const dir={ArrowUp:[0,-9],ArrowDown:[0,9],ArrowLeft:[-9,0],ArrowRight:[9,0]}[ev.code];
   if(dir){ev.stopPropagation();ev.preventDefault();canvas.closest('.ship-reader')?.rotate(...dir)}
  });
 }
 host.refresh=()=>{
  const rect=canvas.clientWidth+'x'+canvas.clientHeight;
  if(rect!==lastSize){lastSize=rect;paint()}
  const data=schematicReadings(e,active),signature=JSON.stringify([active?.key,data,e.trackedGun]);
  if(stamp===signature)return;
  stamp=signature;
  info.innerHTML='<b>'+esc(DisplayNames.text(active?.name||name))+'</b>'+
   data.map(([k,v])=>'<div><span>'+esc(k)+'</span><strong>'+esc(String(v))+'</strong></div>').join('');
  if(!own&&active&&mode==='flight'){
   const live=targetFittingRows(e).find(m=>m.key===active.key);
   if(live&&live.integrity!==0&&e.trackedGun!==active.key)
    key(info,'Track '+active.label,()=>{if(e===target()&&sensorVisible(e)){selectTargetFitting(e,active);closeSchematic()}});
  }
 };
 host.querySelector('.scope-close').onclick=closeSchematic;
 host.querySelector('.scope-reset').onclick=()=>{yaw=-.67;pitch=-.55;paint()};
 host.addEventListener('click',ev=>ev.stopPropagation());
 host.addEventListener('pointerdown',ev=>ev.stopPropagation());
 host.addEventListener('wheel',ev=>ev.stopPropagation());
 ui.appendChild(host);
 const restore=parts.find(part=>part.key===wanted);
 select(restore||null);
 // Hide readings beyond fitting range, remember the requested socket.
 if(!restore&&!host.signal)wanted=previous?.key;
}
