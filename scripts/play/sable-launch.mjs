// Use a Kestrel pilot docked at Sable Anchor, e.g. the First Water visit.
import assert from 'node:assert/strict';

// Sample actual light from the canopy and check that the cockpit did not
// paint over it. Counting the contact IDs alone misses clipped or dim sights.
export function sightPixels(){
 const totals={bearing:0,reticle:0};
 if(!canopyProjection)return totals;
 const {layer,ink}=canopyProjection,w=layer.width,h=layer.height;
 const aim=aimAt(renderer,gun(),flight.pos);
 const sx=w/(overlay.clientWidth*projectorScale(overlay.clientWidth,overlay.clientHeight));
 const glass=ink.getImageData(0,0,w,h).data;
 const visible=pen.getImageData(0,0,w,h).data;
 for(let i=0;i<glass.length;i+=4){
  if(glass[i+3]<65||visible[i+3]<50||visible[i+1]<105)continue;
  const red=glass[i],green=glass[i+1],blue=glass[i+2];
  if(green>145&&green-red>53&&green-blue>23&&visible[i+1]-visible[i]>32)totals.bearing++;
  if(green>155&&blue>160&&red>140&&
    Math.hypot((i/4)%w-aim.x*w,Math.floor(i/4/w)-aim.y*h)<19*sx)totals.reticle++;
 }
 return totals;
}

// A camera cut during the shutter stroke can fit between two screenshots.
// Observe the painted view throughout each departure, including the handoff.
export function traceLaunch(){
 const data=window.__sableTrace={frames:0,first:null,last:0,issue:null,done:false,stages:[]};
 let axis,origin,previous=0,railAtRest;
 function sample(){
  const s=flight?.sequence,leaving=s?.kind==='launch';
  if(!axis){
   if(!leaving||!s.t){requestAnimationFrame(sample);return}
   axis=V.unit(V.sub(s.end,s.start));origin=s.start.slice();data.first=s.t;data.duration=s.duration;
  }
  const cam=renderer.cam,offset=V.sub(flight.pos,origin),along=V.dot(offset,axis);
  const clear=document.querySelector('#transitionCover');
  const blocked=leaving&&s.port&&s.t<s.launchDelay&&along>.01;
  if(blocked||flight.view!=='cockpit'||lookingBack()||V.dot(cam.basis[2],axis)<.999||
     dist(cam.eye,flight.pos)>12||along<previous-.01||V.len(V.sub(offset,V.mul(axis,along)))>.1||
     clear&&Number(getComputedStyle(clear).opacity)>.01||Number(getComputedStyle(overlay).opacity)<.99){
   data.issue={t:s?.t,along,previous,view:flight.view,facing:V.dot(cam.basis[2],axis),eye:dist(cam.eye,flight.pos)};
   return;
  }
  data.frames++;previous=along;
  if(!leaving){data.done=true;return}
  const optics=cockpitOptics(innerWidth,innerHeight,{aft:false});
  const rail=optics.field(projectorScalePoint(1,0,false))[0];
  railAtRest??=rail;
  const load=data.load??={peak:0,drift:0,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
  if(optics.setback>load.peak){
   load.peak=optics.setback;load.drift=railAtRest-rail;load.t=s.t;
  }
  load.last=optics.setback;
  // Read the live clock on every display frame. Saving a screenshot can take
  // longer than a phase on a busy machine, especially during a screencast.
  const boot=projectorIgnition();
  if(boot){
   // The moving crest can pass between stills. Inspect the emitted light
   // on both rails twice while it travels down the sides of the cockpit.
   if(!load.reduced&&typeof projectorCrownPass==='function'){
    const pass=projectorCrownPass(boot),reads=data.rails??=[];
    if(pass&&pass.index<[32,0,-62][reads.length]){
     const layer=projectorLayer,g=layer.getContext('2d');
     const sample=index=>[-1,1].map(side=>{
      const [x,y]=optics.field(projectorScalePoint(side,index,false));
      const px=Math.round(x*layer.width/innerWidth),py=Math.round(y*layer.height/innerHeight);
      const ink=g.getImageData(px-7,py-7,15,15).data;
      let n=0;
      for(let i=0;i<ink.length;i+=4)if(ink[i]>155&&ink[i+1]>198&&ink[i+3]>175)n++;
      return n;
     });
     // The two crests converge below the switches. Compare the last sample
     // against the already discharged arc, away from the opposite crest.
     const reference=reads.length<2?pass.index-16:-26;
     reads.push({t:s.t,index:pass.index,pixels:sample(pass.index),reference:sample(reference)});
    }
   }
   const values=[boot.focus,boot.minor,boot.labels,boot.wires];
   const phase=values.findIndex(v=>v>0&&v<1);
   if(values.some((v,i)=>i&&v>0&&values[i-1]!==1)){
    data.issue={t:s.t,overlappingScans:values};return;
   }
   if(phase>=0&&data.stages.at(-1)?.phase!==phase)data.stages.push({phase,t:s.t});
  }
  data.last=s.t;requestAnimationFrame(sample);
 }
 requestAnimationFrame(sample);
}
export async function checkTrace(play){
 const trace=await play.evaluate('window.__sableTrace');
 play.note(JSON.stringify({launchTrace:trace}));
 assert.equal(trace.issue,null,'interrupted launch '+JSON.stringify(trace.issue));
 if(!trace.load?.reduced&&process.env.PRE_CROWN!=='1'){
  assert.ok(trace.rails?.length===3&&trace.rails[0].index-trace.rails[1].index>16&&trace.rails[2].index<-62&&
   trace.rails.every(r=>r.pixels.every((count,i)=>count>=r.reference[i]+32)),
   'Missing moving light along a side rail '+JSON.stringify(trace.rails));
 }
 assert.ok(trace.done&&trace.frames>30&&trace.first<.55&&trace.last>trace.duration-.55,'incomplete cockpit observation');
 assert.deepEqual(trace.stages.map(s=>s.phase),[0,1,2,3],'missing, reversed or repeated ignition stage');
 const {peak,drift,last,reduced}=trace.load;
 assert.ok(last===0&&(reduced?peak===0:peak>0&&peak<=.00265&&drift>0),'missing or sustained launch load');
}

// A contact can move between the glass and the slower metal scan. Check
// the actual glyph bounds on both surfaces against the visible instruments,
// independently of the placement algorithm and its cached exclusion boxes.
function watchAftLabels(){
 const seen={frames:0,glass:0,metal:0,gear:0,tele:0,station:0,rock:0,overlap:null};
 const layers={glass:[],metal:[]},restore=[];
 for(const [layer,g] of [['glass',canopyProjection.ink],['metal',projectorReturns.getContext('2d')]]){
  const paint=g.fillText,clear=g.clearRect,lines=layers[layer];
  restore.push(()=>{delete g.fillText;delete g.clearRect});
  g.clearRect=function(...args){lines.length=0;return clear.apply(this,args)};
  g.fillText=function(text,x,y,...args){
   paint.call(this,text,x,y,...args);
   if(!lookingBack())return;
   const m=g.measureText(text),t=g.getTransform(),corners=[];
   const edge=layer==='metal'?2.1:1.35; // half the stroke applied by projectedText
   for(const dx of [-m.actualBoundingBoxLeft-edge,m.actualBoundingBoxRight+edge])
    for(const dy of [-m.actualBoundingBoxAscent-edge,m.actualBoundingBoxDescent+edge])
     corners.push(t.transformPoint({x:x+dx,y:y+dy}));
   const xs=corners.map(p=>p.x*overlay.clientWidth/g.canvas.width);
   const ys=corners.map(p=>p.y*overlay.clientHeight/g.canvas.height);
   lines.push({text,layer,left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)});
  };
 }
 // The metal scan may still be visible when the next frame of glass is drawn.
 // Read the DOM once per frame, including the two independent bottom cards.
 function sample(){
  id=requestAnimationFrame(sample);
  if(!lookingBack()||!layers.glass.length||seen.overlap)return;
  const lines=layers.glass.concat(layers.metal);
  seen.frames++;seen.glass+=layers.glass.length;seen.metal+=layers.metal.length;
  if(lines.some(l=>l.text.includes('Sable Anchor')))seen.station++;
  if(layers.metal.some(l=>l.text.startsWith('Rock ')))seen.rock++;
  const panels=ui.querySelectorAll(':scope > .external-instruments > *, :scope > .gear, :scope > .tele, :scope > .obj, :scope > .maneuvers, :scope > .hudtop button, :scope > .hudtop .hudlocation, :scope > .comms:not(.hidden), :scope > .police-demand:not([hidden])');
  for(const el of panels){
   const r=el.getBoundingClientRect();
   if(!r.width||!r.height||!el.checkVisibility({visibilityProperty:true}))continue;
   if(el.matches('.gear'))seen.gear++;
   if(el.matches('.tele'))seen.tele++;
   const hit=lines.find(l=>l.left<r.right&&l.right>r.left&&l.top<r.bottom&&l.bottom>r.top);
   if(hit){seen.overlap={...hit,card:el.className};return}
  }
 }
 let id=requestAnimationFrame(sample);
 window.__endAftCheck=()=>{
  cancelAnimationFrame(id);for(const reset of restore)reset();
  delete window.__endAftCheck;return seen;
 };
}

export default async function sableLaunch(play,{lookBack=true}={}){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await read("p.port==='Padua Base'&&ship().mooring==='medium'&&projectorIntegrity()===1"));
 await read('('+traceLaunch+')()');
 await play.clickSelector('[data-action="launch"]');
 await play.waitFor("mode==='approach'&&flight.sequence?.kind==='launch'",10000);
 assert.equal(await read("ui.querySelector('.skip-approach').textContent"),'Skip launch');
 for(const [i,t] of [.04,.87,1.87,2.94,4.3,5.7,7.2,8.65].entries()){
  await play.waitFor("flight.sequence==null||flight.sequence.t>="+t,13000);
  const row=await read(`({
   mode,t:flight.sequence?.t,view:flight.view,boot:projectorIgnition(),target:target()?.name,
   forward:V.dot(flight.direction[2],renderer.cam.basis[2]),
   speed:V.dot(flight.vel,flight.direction[2]),
   meter:document.querySelector('#dosimeter').hidden?'':document.querySelector('#dosimeter').textContent,
   expected:radiationReading().loss||chartedFurnace()?'☢ '+radiationReport(radiationReading()):'',
   bank:renderer.fog.shelfWeather?.key,
   transmission:Math.exp(-renderer.fog.density*renderer.fog.skyFogPath),
   lit:!!projectorLayer&&!projectorLayer.hidden&&getComputedStyle(ui).opacity==='1'&&Number(getComputedStyle(projectorLayer).opacity)>=.9&&getComputedStyle(projectorLayer).visibility==='visible',
   cover:document.querySelector('#transitionCover')?.style.opacity,
   tag:projectorSample?.glass.split(',').includes(String(focusId)),tracks:renderer.projectorContacts?.size,
   pixels:(${sightPixels})()
  })`);
  play.note(JSON.stringify(row));
  assert.equal(row.view,'cockpit');
  assert.equal(row.meter,row.expected,'port dosimeter drift at '+t);
  assert.ok(row.forward>.9999&&row.speed>=0&&row.lit&&row.cover==='0');
  assert.equal(row.target,'Padua Base');
  assert.equal(row.bank,'Courier Veil');
  assert.ok(row.transmission>.27&&row.transmission<.38,'unexpected sky fade at '+t);
  if(t<2.4)assert.ok(row.boot?.labels===0&&!row.tag&&row.pixels.bearing===0&&row.pixels.reticle===0);
  if(t>3.75){
   assert.ok(row.tag,'missing bearing tag at '+t);
   assert.ok(row.pixels.bearing>90&&row.pixels.reticle>25,'missing visible bearing or sight at '+t);
  }
  if(i===1)assert.ok(row.boot.focus>0&&row.boot.focus<1&&row.boot.minor===0,
   'Major grid still missed its capture window at '+row.t+'s. Retake without concurrent recordings.');
  if(i===2)assert.ok(row.boot.minor>0&&row.boot.minor<1);
  if(i===1||i===2){
   // Check emitted light independently of the animation clock. The bearing
   // and reticle above live on different canvases from the spherical net.
   const grid=await read(`(()=>{
    const {width:w,height:h}=projectorLayer;
    const pixels=projectorLayer.getContext('2d').getImageData(0,0,w,h).data;
    let lit=0;
    for(let j=3;j<pixels.length;j+=4)if(pixels[j]>40)lit++;
    return lit/(w*h);
   })()`);
   play.note('Grid coverage above alpha 40 at stage '+i+' = '+grid);
   assert.ok(grid>.0001,'No visible projector grid during ignition');
  }
  if(i===3)assert.ok(row.boot.labels>0&&row.boot.wires===0&&row.pixels.bearing>0&&row.pixels.reticle>0);
  if(i===4)assert.ok(row.boot.wires>0&&row.boot.wires<1);
  await play.shot('launch-'+i);
  if(i===0&&await read('innerWidth<innerHeight')){
   await play.waitFor("flight.sequence.t>=.45",2000);
   const start=await read(`(()=>{
    const w=innerWidth,h=innerHeight,frame=pilotPlateFrame(w,h);
    const optics=cockpitOptics(w,h,frame),[x,y]=optics.field(V.mul(optics.source,projectorRadius));
    const lamp=ui.deck.lamps[0].getBoundingClientRect();
    const g=projectorLayer.getContext('2d');
    const light=g.getImageData(Math.round(x*g.canvas.width/w)-4,Math.round(y*g.canvas.height/h)-4,9,9).data;
    return {x,y,t:flight.sequence.t,error:Math.hypot(x-lamp.left-lamp.width/2,y-lamp.top-lamp.height/2),
     peak:Math.max(...light.filter((v,i)=>i%4===3))};
   })()`);
   play.note('NAV starter '+JSON.stringify(start));
   await play.shot('starter');
   assert.ok(start.error<2&&start.peak>90,'The first charge missed the inboard lamp');
  }
 }
 await play.waitFor("mode==='flight'");
 await checkTrace(play);
 const pixels=await read(`(${sightPixels})()`);
 play.note(JSON.stringify({released:pixels}));
 assert.ok(pixels.bearing>90&&pixels.reticle>25,'sights lost at manual handoff');
 // A station transmission temporarily owns the centre display. Verify the
 // console remains usable, then test the instruments when they return.
 if(await read("!!ui.deck.center.querySelector('.comms:not(.hidden)')")){
  assert.ok(await read(`(()=>{
   const button=ui.deck.center.querySelector('.console-open'),r=button.getBoundingClientRect();
   return button.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
  })()`),'Controls blocked by incoming transmission');
  await play.waitFor("!ui.deck.center.querySelector('.comms:not(.hidden)')",12000);
 }
 // Panel and key share a perspective transform. Read local coordinates so
 // even a slight bank does not turn their bounding boxes into a false hit.
 const panel=await read(`(()=>{
  const {center,canvas}=ui.deck,keys=center.querySelector('.flight-console');
  const targets=[...center.querySelectorAll('.deck-instruments button,.console-open')].map(button=>{
   const r=button.getBoundingClientRect();
   return button.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
  });
  return {glass:canvas.offsetHeight,controls:keys.offsetTop,beside:canvas.offsetWidth<=keys.offsetLeft,
   targets,
   keyHeight:keys.offsetHeight,alert:radiationReading().loss};
 })()`);
 play.note(JSON.stringify({panel}));
 assert.ok(panel.glass>0&&panel.keyHeight>0&&(panel.beside||panel.glass<=panel.controls)&&panel.alert>0,
  'Controls cover the radiation reading');
 assert.deepEqual(panel.targets,[true,true,true,true],'An instrument or Controls key is unreachable');
 if(lookBack){
  await read('('+watchAftLabels+')()');
  await play.keyDown('KeyV');await play.wait(600);await play.shot('astern');
  await play.wait(1600);
  const aft=await read('window.__endAftCheck()');
  play.note(JSON.stringify({aft}));
  assert.equal(aft.overlap,null,'aft caption on a card '+JSON.stringify(aft.overlap));
  assert.ok(await read("lookingBack()&&renderer.project(target().pos).z>0"));
  assert.ok(aft.station>0&&aft.frames>=3&&aft.gear===aft.frames&&aft.tele===aft.frames,'missing aft contact or instrument card');
  await play.keyUp('KeyV');
 }else await play.wait(1000);
 await play.wait(550);await play.shot('forward');
 assert.ok(await read("!lookingBack()&&flight.view==='cockpit'"));
 // Request the same berth from behind. Fly the full approach without
 // skipping the alignment, latch or manual flight handoff.
 await play.tap('F3');
 await play.waitFor("mode==='approach'&&flight.sequence?.kind==='dock'",35000);
 assert.equal(await read("ui.querySelector('.skip-approach').textContent"),'Skip docking');
 await play.waitFor("flight.sequence.t>=flight.sequence.berthRoute.duration*.55",30000);
 await play.shot('inbound');
 await play.waitFor("flight.sequence?.t>=flight.sequence?.berthRoute.duration+.15",30000,40);
 assert.ok(await read(`flight.throttle<.001&&berthLatchReading(target())?.closure>0`),
  'dock controller did not idle the drive at the clamp');
 assert.ok(await read(`flight.view==='cockpit'&&getComputedStyle(ui).opacity==='1'&&
  getComputedStyle(overlay).opacity==='1'&&V.dot(renderer.cam.basis[2],flight.direction[2])>.999&&
  dist(renderer.cam.eye,flight.pos)<12&&environment.radiation<.01`),'camera or warning changed at the latch');
 await play.shot('latch');
 await play.waitFor("mode==='station'&&p.port==='Padua Base'",35000);
 assert.equal(await read("p.cobaltBay"),2);
 await play.wait(600);await play.shot('returned');
 if(process.env.RELAUNCH==='1'){
  // The dock controller handed off an aft-facing seat. A fresh departure
  // must neither inherit that view nor advance the previous scan clock.
  await read('('+traceLaunch+')()');
  await play.clickSelector('[data-action="launch"]');
  await play.waitFor("flight.sequence?.kind==='launch'&&flight.sequence.t>.7",15000);
  assert.ok(await read(`flight.view==='cockpit'&&!lookingBack()&&projectorIgnition()?.labels===0&&
    projectorIgnition().focus>0&&projectorIgnition().focus<1&&V.dot(renderer.cam.basis[2],flight.direction[2])>.999&&
    document.querySelector('#transitionCover').style.opacity==='0'`));
  await play.shot('second-grid');
  await play.waitFor("flight.sequence?.t>=4.25",10000);
  const second=await read(`(${sightPixels})()`);
  assert.ok(second.bearing>90&&second.reticle>25,'missing bearing on second launch');
  await play.shot('second-lock');
  await play.waitFor("mode==='flight'");
  await checkTrace(play);
  assert.ok(await read("flight.view==='cockpit'&&!lookingBack()&&V.dot(flight.vel,flight.direction[2])>0"));
 }
 play.assertNoErrors();
}
