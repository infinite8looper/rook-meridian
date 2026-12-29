// Low-resolution vector returns from the current flight camera. Reuse the
// exterior mesh's actual vertices and pose without sampling its materials.
'use strict';
const projectorHullSections=new WeakMap();
const hullSectionX=Float64Array.from({length:8},(_,i)=>Math.cos(i*Math.PI/4));
const hullSectionY=Float64Array.from({length:8},(_,i)=>Math.sin(i*Math.PI/4));
function hullWireSections(mesh){
 if(projectorHullSections.has(mesh))return projectorHullSections.get(mesh);
 const vertices=mesh.p,outer=new Float64Array(48).fill(-Infinity),indices=new Uint32Array(48);
 let min=Infinity,max=-Infinity;
 for(let i=2;i<vertices.length;i+=3){min=Math.min(min,vertices[i]);max=Math.max(max,vertices[i]);}
 // Keep the first furthest vertex in each direction. Construct points only
 // for the final silhouette, once all the ribs of the hull have been seen.
 const span=Math.max(.0001,max-min);
 for(let i=0;i<vertices.length;i+=3){
  const x=vertices[i],y=vertices[i+1],z=vertices[i+2];
  const row=8*Math.min(5,Math.floor(6*(z-min)/span));
  for(let j=0;j<8;j++){
   const dot=x*hullSectionX[j]+y*hullSectionY[j];
   if(dot>outer[row+j]){outer[row+j]=dot;indices[row+j]=i}
  }
 }
 const rings=[];
 for(let row=0;row<48;row+=8){
  if(outer[row]===-Infinity)continue;
  const ring=[];
  for(let j=0;j<8;j++){
   const i=indices[row+j];ring.push([vertices[i],vertices[i+1],vertices[i+2]]);
  }
  rings.push(ring);
 }
 projectorHullSections.set(mesh,rings);return rings;
}
// Renderer shapes live for one frame. Reuse the same transformed sections
// for the lock on the glass and for the portions hidden behind the pillars.
function projectedHullRows(e,shape){
 if(shape.rows)return shape.rows;
 return shape.rows=hullWireSections(shape.mesh).map(section=>section.map(point=>
  mountToWorld((shape.geology?cleavedRockPoint(point,shape.geology):point).map((n,i)=>n*shape.scale[i]),e.pos,shape.basis,1)));
}
// The physical filament disappears behind the instrument coaming. Trace its
// current length on the same shell as the cargo outline. The pulses travel
// outward until capture, then toward the ship while the cargo comes aboard.
// The physical filament lives in the world. Its moving optical trace ends at
// the window gasket. Only the contact rings continue across hidden cargo.
function tractorBraid(g,a,b,hauling,height){
 if(!a||!b)return;
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
 if(len<6)return;
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const amp=clamp(height*.004,1.8,5),phase=reduced?0:(hauling?-1:1)*simTime*10;
 g.save();g.translate(...a);g.rotate(Math.atan2(dy,dx));
 g.setLineDash([]);g.lineWidth=1.05;g.strokeStyle='#beb4ff';g.shadowColor='#7655ff';g.shadowBlur=2;
 // The projected socket may be kilometres off screen near the eye plane.
 // Bound both the work and wavelength in display space.
 const span=Math.min(len,height*3),segments=clamp(Math.ceil(span/6),4,120);
 for(const side of [-1,1]){
  g.beginPath();g.moveTo(0,0);
  for(let i=1;i<=segments;i++){
   const d=span*i/segments;
   g.lineTo(d,side*amp*Math.min(1,d/16,(len-d)/16)*Math.sin(phase+d*.085));
  }
  g.stroke();
 }
 g.restore();
}
function drawTractorLock(g,x,y,r,haul){
 g.save();g.translate(x,y);
 const gap=haul==null?6:0;
 g.lineWidth=1.6;g.strokeStyle='#eedaff';g.shadowColor='#8d65ff';g.shadowBlur=5;
 for(let i=0;i<4;i++){
  g.rotate(Math.PI/2);
  g.beginPath();g.arc(0,0,r,.35,1.22);g.stroke();
  g.beginPath();g.moveTo(r+gap-4,0);g.lineTo(r+gap+4,4);g.lineTo(r+gap+4,-4);
  g.closePath();g.stroke();
 }
 g.restore();
}
function projectTractorLinks(g,optics,draw=drawSalvageTractor,shell=false){
 if(!flight.tractorTargets?.size&&!p.policeWatch?.order?.tow)return;
 g.save();
 draw({beam(from,to,color,width,{loot,pull=loot.tractor}){
  const line=renderer.clipBeam({from,to});if(!line)return;
  const start=renderer.project(line.from),end=renderer.project(line.to);
  const hauling=pull.haul!=null;
  if(!shell){
   const a=optics.contact(end),b=optics.contact(start);
   if(!a||!b)return;
   g.beginPath();g.moveTo(...a);g.lineTo(...b);
   g.setLineDash([]);g.strokeStyle=color;g.lineWidth=6;g.globalAlpha=.21;g.stroke();
   g.lineWidth=1.1;g.globalAlpha=.88;g.stroke();
   g.strokeStyle='#eeffff';g.lineWidth=2;g.setLineDash([5,24]);
   g.lineDashOffset=(hauling?-1:1)*(simTime*110%29);g.stroke();
   if(optics.height)tractorBraid(g,a,b,hauling,optics.height);
  }
  if(hauling&&end.z>.2&&(!optics.height||loot!==target()||shell)){
   const center=optics.contact(end);if(!center)return;
   g.strokeStyle='#e0d2ff';
   g.setLineDash([]);g.lineWidth=1.8;
   for(let i=0;i<4;i++){
    const a=i*Math.PI/2+simTime*2;
    g.beginPath();g.arc(center[0],center[1],12+6*pull.haul,a,a+.92);g.stroke();
   }
  }
 }});
 g.restore();
}
// The supports, towers and moving service heads of one berth share a
// single callout. Still trace every contour and retain a selected part.
function projectorSlip(e){
 if(e?.kind!=='kesselFrame')return;
 return e.forgeSlip||(e.forgeSocket?Number(e.forgeSocket.slice(9))+1:undefined);
}
// A tracked hull must cross the coaming on the very same frame as its
// brackets. Only peel it out of the slower scan if the glass owns its
// caption, so the remaining labels are still laid out together.
function projectorTrackedHull(printed){
 const e=target();
 if(!e||!printed?.has(e.id)||!renderer.projectorContacts?.has(e))return null;
 return ['traffic','escort','enemy','racer','salvage','wreck','rock','mine'].includes(e.kind)?e:null;
}
// Fit a single visible silhouette per frame while the grid charges. Cache
// the local ribs only. The ship's pose is taken from the current draw.
function prepareNextProjectorHull(w,h){
 if(!renderer.projectorContacts)return;
 for(const [e,shape] of renderer.projectorContacts){
  if(projectorHullSections.has(shape.mesh)||!sensorVisible(e)||
   ['planet','gate','lane','ring','hole'].includes(e.kind))continue;
  const q=renderer.project(e.pos),r=shape.radius;
  const extent=r*h/(2*renderer.lens[1]*Math.max(1,q.z));
  if(extent<4||q.z+r<1||q.z>r&&(Math.abs(q.x-.5)*w>w/2+extent*1.5||Math.abs(q.y-.5)*h>h/2+extent*1.5))continue;
  hullWireSections(shape.mesh);return;
 }
}
// Keep the lock legible in both the canopy and projector passes. Only
// discard an incidental rock caption when the selected hull actually
// crosses the sightline. Open space between hull sections still counts.
function rockBehindLock(rock,lock,eye){
 if(!lock||!eye||!isFlightVessel(lock)||!(lock.scale>0)||lock.model==null)return false;
 const ray=V.sub(rock.pos,eye),range=V.len(ray);
 if(range<=rock.r)return false;
 return !!vesselSurfaceContact(lock,eye,V.mul(ray,1/range),range-rock.r);
}
// The retreat and its individual guard ships all broadcast through
// the cloud. Resolve the separate emplacements within scanner range,
// or immediately on lock or orders. Leave the sensor list untouched.
function distantCedarGuard(e,priority){
 return !priority&&(e.cedarDefense||e.archFeed!=null)&&dist(e.pos,flight.pos)>shipContactRange+(e.r||0);
}
function drawProjectorContacts(g,w,h,coverage,optics,labels=g,printed,signal,pass){
 const ink=!pass?.captionsOnly;
 // Only the local aircraft and harbor beacon share the pad camera.
 if(flight.sequence?.surfaceAge!=null){
  if(!signal||!ink)return;
  g.save();g.strokeStyle='#a6e6d3';g.globalAlpha=.68;
  const trace=row=>{
   g.beginPath();let drawing=false;
   for(const point of row){
    const p=optics.contact(point);
    if(!p){drawing=false;continue}
    g[drawing?'lineTo':'moveTo'](...p);drawing=true;
   }
   g.stroke();
  };
  for(const row of signal.rings)trace([...row,row[0]]);
  for(let i=0;i<8;i+=2)trace(signal.rings.map(row=>row[i]));
  g.restore();return;
 }
 const eye=renderer.cam.eye,selected=target(),candidates=[];
 const slips=new Map(),patrols=[],lenses=[],focusedSlip=projectorSlip(selected);
 const globes=world.filter(e=>e.kind==='planet'&&!e.dead);
 const project=pos=>{
  return optics.contact(renderer.project(pos));
 };
 let anchors=[],collar=null,collarPrinted=false;
 function path(points){
  if(ink)g.beginPath();let previous=false;
  for(const point of points){
   const q=point&&project(point);
   if(!q||q[0]<-w||q[0]>2*w||q[1]<-h||q[1]>2*h){previous=false;continue}
   const [x,y]=q;
   if(!pass?.only&&anchors.length<24&&x>8&&x<w-8&&y>14&&y<h-12&&coverage(x,y)>.9&&
      anchors.every(p=>Math.abs(x-p[0])+Math.abs(y-p[1])>26))anchors.push(q);
   if(ink)g[previous?'lineTo':'moveTo'](x,y);previous=true;
  }
  if(ink)g.stroke();
 }
 function circle(center,u,v,r,n=64){
  return Array.from({length:n+1},(_,i)=>{
   const a=2*Math.PI*i/n;return V.add(center,V.add(V.mul(u,r*Math.cos(a)),V.mul(v,r*Math.sin(a))));
  });
 }
 for(const e of pass?.only?[pass.only]:world){
  if(e===pass?.omit||!sensorVisible(e))continue;
  if(!ink&&printed?.has(e.id)&&e.digQuarter==null&&e.wagerSurveyGate===undefined&&
   e.wagerGate===undefined&&e.trialGate===undefined)continue;
  const shape=renderer.projectorContacts?.get(e);
  const planet=e.kind==='planet',ring=['gate','ring','lane','hole'].includes(e.kind);
  const radius=planet?e.r:shape?.radius||e.r||1;
  const q=renderer.project(e.pos),apparent=radius*h/(2*renderer.lens[1]*Math.max(1,q.z));
  if(q.z+radius<1||q.z>radius&&(Math.abs(q.x-.5)*w>w/2+apparent*1.5||Math.abs(q.y-.5)*h>h/2+apparent*1.5))continue;
  const marked=missionMarked(e),primary=e===selected||e.id===objectiveId||marked;
  if(apparent<2&&!primary||distantCedarGuard(e,primary))continue;
  if(globes.some(body=>body!==e&&segmentGap(eye,e.pos,body.pos)<body.r-radius))continue;
  const band=contactDisposition(e);
  const timing=e.wagerSurveyGate!==undefined||e.wagerGate!==undefined||e.trialGate!==undefined;
  const frame=timing&&wagerFrameSignal(e),preview=frame==='next';
  const masked=primary&&(maskedByPlate(e)||maskedByCityField(e));
  const color=masked?'#ffbd68':preview?'#76dfff':marked?'#e4c98f':band==='Hostile'?'#ec9785':primary?'#e4c98f':band==='Friendly'?'#98c8b2':planet?'#aed9ef':'#82d0ff';
  g.strokeStyle=color;g.globalAlpha=(primary||preview) ? .85 : .68;
  anchors=[];
  if(planet){
   const delta=V.sub(eye,e.pos),distance=V.len(delta);if(distance<=radius)continue;
   const front=V.mul(delta,1/distance),basis=lookAt([0,0,0],front).basis;
   const depth=radius*radius/distance;
   path(circle(V.add(e.pos,V.mul(front,depth)),basis[0],basis[1],Math.sqrt(radius*radius-depth*depth),96));
   g.globalAlpha=.35;
   const axes=shape?.basis||V.basis(e.spin||0);
   const surface=(lon,lat)=>{
    const r=Math.cos(lat),n=mountToWorld([r*Math.sin(lon),Math.sin(lat),r*Math.cos(lon)],[0,0,0],axes,1);
    return V.dot(n,front)>radius/distance?V.add(e.pos,V.mul(n,radius)):null;
   };
   for(let i=0;i<12;i++)path(Array.from({length:49},(_,k)=>surface(i*Math.PI/6,(k/48-.5)*Math.PI)));
   for(let j=-2;j<=2;j++)path(Array.from({length:97},(_,k)=>surface(k*Math.PI/48,j*Math.PI/6)));
  }else if(ring&&e.choirGate){
   const axes=shape?.basis||V.basis(e.yaw,e.pitch,e.roll);
   for(const row of Models.choirGate(true).choirWire)
    path(row.map(point=>mountToWorld(point,e.pos,axes,e.scale)));
  }else if(ring){
   const axes=shape?.basis||V.basis(e.yaw,e.pitch,e.roll),lane=e.kind==='lane';
   // Match the timing casting and walkway where they cross a window edge.
   const inner=e.kind==='hole'?radius:e.scale*(timing?1.005:lane?1.46:1.9);
   const depth=timing?e.scale*.044:inner*(lane?.37:.14);
   const front=circle(V.add(e.pos,V.mul(axes[2],depth)),axes[0],axes[1],inner);
   const back=circle(V.sub(e.pos,V.mul(axes[2],depth)),axes[0],axes[1],timing?e.scale*1.129:inner*1.07);
   if(preview){
    for(let i=0;i<64;i+=8)path(front.slice(i,i+5));
   }else path(front);
   path(back);for(let i=0;i<64;i+=8)path([front[i],back[i]]);
   // The lower lens can pass behind the sill on a short landscape phone.
   // Share the hardware's mount points and the projector's normal mask.
   if(frame==='active')visitQuayLamps(e,eye,(_,basis,glass)=>{
    g.strokeStyle='#fffdeb';
    path(circle(glass,basis[0],basis[1],e.scale*.043,16));
    path(circle(glass,basis[0],basis[1],e.scale*.022,12));
    const centre=project(glass);
    if(centre&&coverage(...centre)>.9)lenses.push({x:centre[0],y:centre[1],r:Math.max(5,apparent*.05)});
   });
  }else if(shape&&apparent>=4){
   const rings=projectedHullRows(e,shape);
   for(const row of rings)path([...row,row[0]]);
   for(let i=0;i<8;i+=2)path(rings.map(row=>row[i]));
  }else if(q.z>0){
   const projected=optics.contact(q);if(!projected)continue;const [x,y]=projected;if(ink)g.strokeRect(x-2,y-2,4,4);
   if(coverage(x,y)>.9)anchors.push([x,y]);
  }
  const joined=e.digQuarter!=null&&!fracturedDigCollar(e);
  if(joined&&printed?.has(e.id))collarPrinted=true;
  if(!anchors.length||printed?.has(e.id))continue;
  // Keep the physical wire for every obstruction. Only name the active
  // and preview gates or a pilot's explicit lock. The neighboring circuit
  // also crosses the scope on the back turn and during the ore flight.
  if(timing&&!primary&&frame==='idle')continue;
  // A resolved fragment can slip from the glass onto a pillar or the
  // console. Keep the same range cue there, after navigational contacts.
  if(e.kind==='rock'&&!primary){
   if(!shape||apparent<6||q.z<1||q.z>1600||rockBehindLock(e,selected,eye))continue;
   candidates.push({anchors,color:'#c3e4ea',text:'Rock',rank:3,range:dist(flight.pos,e.pos),rock:true});
   continue;
  }
  const slip=projectorSlip(e),range=dist(flight.pos,pilotSightFix(e));
  if(slip&&!primary){
   if(slip===focusedSlip||range>1200)continue;
   const current=slips.get(slip);
   if(!current||range<current.range)slips.set(slip,{anchors,color,text:'Fitting slip '+slip,rank:2,range});
   continue;
  }
  // The distant city fills a whole quadrant. Leave the returns intact,
  // but wait for a close pass, a lock or Kade's marks to name equipment.
  if(!primary&&(e.cityGun!=null||e.innerCrystal!=null)&&range>6000)continue;
  const row={anchors,color,text:DisplayNames.text(pilotSightName(e)),rank:e===selected?-2:e.id===objectiveId?-1:primary||preview?0:band==='Hostile'?1:2,range,
   masked,battery:e.cityGun!=null&&!primary};
  // Four separate meshes share a landing fix. Keep every contour but give
  // the intact collar one caption, anchored to any available quadrant.
  if(joined){
   if(!collar)collar=row;
   else if(row.rank<collar.rank){row.anchors.push(...collar.anchors);collar=row}
   else collar.anchors.push(...anchors);
   continue;
  }
  if(e.digQuarter!=null)row.text='Collar fragment '+(e.digQuarter+1);
  if(!primary&&(e.innerRaid!=null||e.outerRaid!=null)){
   const group=e.innerRaid??e.outerRaid,axis=V.unit(V.sub(e.pos,eye));
   // A split flight on opposite sides of the cockpit needs two bearings.
   const wing=patrols.find(p=>p.group===group&&V.dot(p.axis,axis)>.94);
   if(!wing)patrols.push({group,axis,nearest:row,count:1});
   else{wing.count++;if(row.range<wing.nearest.range)wing.nearest=row}
  }else candidates.push(row);
 }
 // Beams and secondary captions belong to the wide scan only.
 if(pass?.only)return;
 if(collar&&!collarPrinted)candidates.push(collar);
 for(const {group,nearest,count} of patrols){
  if(count>1)nearest.text='Choir patrol '+(group+1)+' ×'+count;
  candidates.push(nearest);
 }
 candidates.push(...slips.values());
 if(ink){
  g.globalAlpha=.65;g.strokeStyle='#c9bc9d';
  for(const ray of renderer.rays||[])if(!ray.filament)path([ray.from,ray.to]);
  for(const bolt of bolts)path([bolt.pos,V.sub(bolt.pos,V.mul(bolt.vel,.025))]);
  projectTractorLinks(g,optics,drawSalvageTractor,true);
 }
 g.globalAlpha=1;g=labels;
 g.globalAlpha=.98;g.font='600 12px ui-monospace, monospace';g.textBaseline='middle';g.textAlign='left';
 const placed=[];
 let batteries=0,rockSlots=w<720?1:2;
 for(const {anchors,color,text,range,rank,battery,rock,masked} of candidates.sort((a,b)=>a.rank-b.rank||a.range-b.range)){
  // The emplacements ring the city. Keep every return on the shell,
  // but only print the nearest pair alongside any selected platform.
  if(battery&&batteries>=2)continue;
  if(rock&&!rockSlots)continue;
  const label=text+(masked?'  MASKED  ':'  ')+displayDistance(range),width=g.measureText(label).width;
  // Try both flanks of every visible contour before extending a leader.
  // Reserve long leaders for the selected contact and mission markers.
  const rows=rank<=0?[-9,10,-27,27,-49,49,-76,76,-106,106,-138,138,-170,170]:rank===1||rock?[-9,10,-27,27,-49,49]:[-9,10,-27,27];
  search:for(const dy of rows)for(const [x,y] of anchors)for(const dx of [9,-width-9]){
   const left=x+dx,cy=y+dy;
   if(left<4||left+width>w-4||cy<7||cy>h-7)continue;
   if(lenses.some(p=>Math.abs(p.y-cy)<p.r+9&&left<p.x+p.r+4&&left+width>p.x-p.r-4))continue;
   if(placed.some(p=>Math.abs(p.y-cy)<15&&left<p.right+4&&left+width>p.left-4))continue;
   if(overOrderPlate(left,left+width,cy))continue;
   if(![left,left+width*.25,left+width*.5,left+width*.75,left+width].every(u=>coverage(u,cy-7,true)>.9&&coverage(u,cy+7,true)>.9))continue;
   // The character row follows the local tangent of the coated shell.
   const u=2*(left+width/2)/w-1,v=2*cy/h-1;
   g.save();g.translate(left+width/2,cy);g.rotate(-.043*u*v);
   // Rivets and running lights behind the type need a wider dark edge
   // than clear glass. Leave the space between words transparent.
   g.scale(1-.085*Math.min(1,u*u),1);g.fillStyle=color;g.textAlign='center';projectedText(g,label,0,0,4.2);g.restore();
   g.strokeStyle=color;g.beginPath();g.moveTo(x,y);g.lineTo(dx>0?left-2:left+width+2,cy);g.stroke();
   if(battery)batteries++;
   if(rock)rockSlots--;
   placed.push({left,right:left+width,y:cy});break search;
  }
  if(placed.length>=8)break;
 }
 g.globalAlpha=1;
}
