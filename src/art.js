'use strict';
const Art={
 images:new Map(),faults:new Set(),readyAt:new Map(),
 url(path){return globalThis.SIRIUS_ART?.[path]||path},
 // A small group of overlapping, softly lit eddies. The live breach rotates
 // and advects three distinct density maps through the existing card renderer.
 ventSmoke(variant,dust=false){
  const key=dust?'dust'+variant:variant;
  this.ventTextures??=[];
  if(this.ventTextures[key])return this.ventTextures[key];
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const g=canvas.getContext('2d');let seed=6271+variant*17;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<70;i++){
   const angle=random()*Math.PI*2,radius=Math.sqrt(random())*38,size=9+random()*15;
   const x=64+Math.cos(angle)*radius,y=64+Math.sin(angle)*radius;
   const light=Math.round(70+(63-y)*.64+random()*28);
   const gradient=g.createRadialGradient(x-size*.15,y-size*.18,0,x,y,size);
   if(dust){
    gradient.addColorStop(0,`rgba(255,${light+111},${light+70},.33)`);
    gradient.addColorStop(.55,`rgba(237,${light+89},${light+51},.18)`);
    gradient.addColorStop(1,'rgba(198,133,104,0)');
   }else{
    gradient.addColorStop(0,`rgba(${light},${light+4},${light+7},.30)`);
    gradient.addColorStop(.55,`rgba(${light-8},${light-4},${light},.17)`);
    gradient.addColorStop(1,`rgba(${light-14},${light-10},${light-6},0)`);
   }
   g.fillStyle=gradient;g.fillRect(x-size,y-size,size*2,size*2);
  }
  this.ventTextures[key]=canvas;return canvas;
 },
 image(path){if(!path||this.faults.has(path))return null;if(path==='wayfarer/grains')return this.meltwater??=wayfarerGrains();if(path.startsWith('paper/copper-receiver/'))return copperReceiverTexture(path);
 if(path==='paper/voss'){
  if(!this.images.has(path)){
   const face=this.image('art/voss-transfer.webp'),back=this.image('art/voss-visitors.webp');
   if(!face||!back)return null;
   const sheet=document.createElement('canvas');sheet.width=1536;sheet.height=1800;
   const g=sheet.getContext('2d');
   g.drawImage(face,0,0,1536,900);g.drawImage(back,0,900,1536,900);
   this.images.set(path,sheet);
  }
  return this.images.get(path);
 }
 if(path==='paper/cobalt-register')return pumpWageTexture();
 if(path.startsWith('paper/ashby-manifest/'))return ashbyManifestTexture(path);
 if(path==='paper/ashby-counter')return this.ashbyBench??=SlateCase.benchTexture('art/ashby-counter.webp');
 if(path.startsWith('paper/foundry/')){
  if(!this.images.has(path)){
   const sheet=FoundryDesk.print(path.slice('paper/foundry/'.length));
   if(sheet)this.images.set(path,sheet);
  }
  return this.images.get(path);
 }if(path==='paper/slate-bench')return this.slateBench??=SlateCase.benchTexture();
 if(path.startsWith('paper/slate-auth/')){
  if(!this.images.has(path))this.images.set(path,slateDisplayTexture(path));
  return this.images.get(path);
 }if(path==='paper/custody-pressure')return custodyPressureTexture();if(path==='paper/infirmary-launch')return infirmaryLaunchTexture();if(path==='paper/acoustic-array')return acousticArrayTexture();if(path==='paper/carbon-analyser')return carbonAnalyserTexture();if(path==='paper/greyhaven-sky')return fareClouds();if(path==='paper/greyhaven-block')return greyhavenBlockTexture();if(path==='paper/night-shift')return nightShiftTexture();if(path==='paper/auction-receipt')return auctionReceiptTexture();if(path==='paper/witness-reader')return witnessReaderTexture();if(path==='paper/claims-desk')return claimsDeskTexture();if(path==='paper/arrival-register')return arrivalRegisterTexture();if(path.startsWith('paper/registry-'))return registryPaper(path==='paper/registry-bond');if(path==='paper/nell-transfer')return wardOrderTexture();if(path.startsWith('paper/greyfin-')){
  if(!this.images.has(path))this.images.set(path,greyfinPaper());
  return this.images.get(path);
 }if(path.startsWith('paper/shoes-')){
  if(!this.images.has(path))this.images.set(path,shoeDrawingPaper(path.slice('paper/shoes-'.length)));
  return this.images.get(path);
 }if(path==='paper/hearth-stock'){
  return this.hearthStock??=hearthBottlePaper();
 }if(path==='paper/relief-hand'){
  return this.couplingPaper??=couplingPaper();
 }if(path==='paper/sixth-fare'){
  return this.reliefPaper??=reliefStubPaper();
 }if(path.startsWith('paper/watch-card-')){
  if(!this.images.has(path))this.images.set(path,watchCardPaper(Number(path.slice(-1))));
  return this.images.get(path);
 }if(path.startsWith('paper/sal-chart-')){
  if(!this.images.has(path))this.images.set(path,salChartPaper(path.endsWith('loft')));
  return this.images.get(path);
 }if(path==='paper/haven-log')return this.havenLog??=havenLogPaper();if(path===patrolBadge.atlas)return this.patrolBadge??=patrolBadge.paper();if(path==='paper/kez-ticket')return this.kezPaper??=kezTicketPaper();if(path.startsWith('veil19-cloud/'))return veil19ExteriorImage(path);if(path==='hole-tunnel/loading')return holeTunnelLoadingImage();if(path.startsWith('hole-activation/'))return holeActivationImage(path);if(path.startsWith('hole-cloud/'))return holeCloudImage(path);if(path.startsWith('deck-streak/'))return deckStreak(path);if(path==='slate-case/steel')return slateCaseSteel();if(path.startsWith('copper-canteen/'))return canteenSheet(path);if(path.startsWith('golden-dust/'))return this.ventSmoke(Number(path.slice(-1)),true);if(path.startsWith('vent-smoke/'))return this.ventSmoke(Number(path.slice(-1)));let img=this.images.get(path);if(!img){trimOrbitalCache(this.images,path,(_,key)=>this.readyAt.delete(key));if(worldMaps.has(path)){img=generatedWorldImage(path,worldMaps.get(path));this.images.set(path,img);return null}img=new Image();img.decoding='async';img.onload=()=>this.readyAt.set(path,Date.now());img.onerror=()=>this.retry(path,img);img.src=this.url(path);this.images.set(path,img)}if(!img.complete||!img.naturalWidth)return null;
 if(path==='art/kade-skin.webp')return this.kadeHeadMaterial(img);
 return path==='art/deck-heads.webp'?this.crewHeadMaterial(img):img},
 // The two cheek islands in Kade’s unwrap end in exposed wedge-shaped
 // seams. Bridge them before filtering so the join cannot return in a
 // smaller mip level or slide across a turning cheek.
 kadeHeadMaterial(img){
  if(this.kadeAtlas?.source===img)return this.kadeAtlas.canvas;
  const {width,height}=img;
  if(width!==1024||height!==1024)return img;
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(img,0,0);
  const image=ctx.getImageData(0,0,width,height);
  this.blendKadeCheeks(image.data);
  ctx.putImageData(image,0,0);this.kadeAtlas={source:img,canvas};return canvas;
 },
 blendKadeCheeks(pixels){
  // Continue the tone between intact strips, with fine variation
  // at skin-pore scale. Stay outside the ears, lips and eye sockets.
  const random=seeded('kade cheek');
  for(const reverse of [false,true]){
   const at=(x,y)=>4*(x+1024*(reverse?1023-y:y));
   for(let x=517;x<740;x++){
    const mask=smoothStep(clamp((x-517)/34,0,1))*smoothStep(clamp((740-x)/23,0,1));
    // Average the boundary colours along the join. Stretching a single
    // pair of texels here leaves long, parallel streaks at grazing angles.
    const lo=[0,0,0],hi=[0,0,0];
    for(let dx=-16;dx<=16;dx++)for(let k=0;k<3;k++){
     lo[k]+=pixels[at(x+dx,337)+k]/33;
     hi[k]+=pixels[at(x+dx,449)+k]/33;
    }
    for(let y=337;y<449;y++){
     const edge=smoothStep(clamp((y-337)/32,0,1))*smoothStep(clamp((449-y)/36,0,1));
     const t=(y-337)/112,j=at(x,y);
     const detail=8*(random()+random()+random()-1.5);
     for(let k=0;k<3;k++){
      const tone=lo[k]*(1-t)+hi[k]*t+detail;
      pixels[j+k]+=mask*edge*(tone-pixels[j+k]);
     }
    }
   }
  }
 },
 crewHeadMaterial(img){
  if(this.headAtlas?.source===img)return this.headAtlas.canvas;
  const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
  const {width:w,height:h}=canvas,halfW=w/2,halfH=h/2;
  // Reserve room below the chin for the throat, keeping all facial landmarks registered.
  ctx.drawImage(img,0,0,w,halfH,0,0,w,halfH*.279/.346);
  const image=ctx.getImageData(0,0,w,h),pixels=image.data;
  // The top swatches unwrap around the skull. Blend the photographed hair into
  // the same nape skin as the moving neck at texel resolution, across UV seams.
  for(let x=0;x<w;x++){
   const role=Math.floor(x/halfW),angle=((x%halfW+.5)/halfW-.5)*Math.PI*2;
   const back=clamp((-Math.cos(angle)-.10)/.90,0,1);
   const front=Math.max(0,Math.cos(angle)),collarLip=1.404-.026*front**3;
   // The folded collar cuts away over the zipper and rises at the nape.
   // Its reflected shadow softens as the neck clears the inner facing.
   const enclosed=smoothStep(clamp((Math.abs(angle)-.13)/.35,0,1));
   const centre=1.402+.064*smoothStep(back)+.008*Math.sin(angle)**2+back*(.002*Math.sin(9*angle)+.0014*Math.sin(17*angle-.3));
   const halfWidth=.007+.014*back,first=Math.max(0,Math.floor((1.681-centre-halfWidth-.003)/.346*halfH));
   for(let y=first;y<halfH;y++){
    const level=1.681-(y+.5)/halfH*.346;
    // Closely spaced short hairs break up the boundary while the underlying
    // pigment gradually changes. The finer variation dies away on bare skin.
    const strand=.0025*Math.sin(112*angle+level*64+1.8*Math.sin(21*angle+level*19));
    const fade=smoothStep(clamp(.5+(centre-level+back*strand)/(2*halfWidth),0,1));
    if(!fade)continue;
    const [u,v]=deckNeckSkinUV(role+2,angle,level),at=(y*w+x)*4,skin=4*(Math.floor(v*h)*w+Math.floor(u*w));
    const aboveLip=Math.max(0,level-collarLip);
    const occlusion=.16*enclosed*Math.exp(-((aboveLip/.018)**2));
    for(let c=0;c<3;c++)pixels[at+c]+=(pixels[skin+c]*(1-occlusion)-pixels[at+c])*fade;
   }
  }
  ctx.putImageData(image,0,0);this.headAtlas={source:img,canvas};return canvas;
 },
 opacity(path,now=Date.now()){if(!this.image(path))return 0;if(!this.readyAt.has(path))this.readyAt.set(path,now);const q=clamp((now-this.readyAt.get(path))/450,0,1);return q*q*(3-2*q)},
 cache(path){this.image(path)},
 // A dropped download is asked for again before the picture is given up.
 retry(path,img){
  const wait=[1000,3000,9000,27000][img.attempts=(img.attempts??-1)+1];
  if(wait)setTimeout(()=>{if(this.images.get(path)===img)img.src=this.url(path)},wait);
  else this.faults.add(path);
 },
 reconnect(){for(const path of this.faults)this.images.delete(path);this.faults.clear()},
 panoramas:new Map(),
 panorama(path,readback=true){
  if(this.panoramas.has(path))return this.panoramas.get(path);
  const img=this.image(path);if(!img)return null;
  const sky=joinSkySeam(img,undefined,readback);
  // WebGL caches the uploaded texture. Retaining its full-size canvas as
  // well ties up another backing store for every sky visited by the pilot.
  if(readback)this.panoramas.set(path,sky);
  return sky;
 },
 glowCache:new Map(),
 glow(color){let key=Array.isArray(color)?color.map(v=>Math.round(255*v)).join(','):color,bitmap=this.glowCache.get(key);if(bitmap)return bitmap;
 let v=typeof color==='string'?rgb(color):color,cs=v.map(i=>Math.round(255*i)).join(',');bitmap=document.createElement('canvas');bitmap.width=bitmap.height=60;let ctx=bitmap.getContext('2d'),g=ctx.createRadialGradient(30,30,0,30,30,30);g.addColorStop(0,'rgba(255,252,239,1)');g.addColorStop(.11,'rgba('+cs+',.97)');g.addColorStop(.29,'rgba('+cs+',.65)');g.addColorStop(.58,'rgba('+cs+',.18)');g.addColorStop(1,'rgba('+cs+',0)');ctx.fillStyle=g;ctx.fillRect(0,0,60,60);this.glowCache.set(key,bitmap);return bitmap},
};
function preloadFlightDeck(hull){
 const fit=cockpitFit(hull);
 Art.cache(fit.path);
 if(p?.port||mode==='home'||mode==='menu')prepareFlightGlass(Art.images.get(fit.path),fit,false,mode==='home');
 const rear='art/cockpit-aft-'+fit.frame+'.webp';
 Art.cache(rear);
 prepareFlightGlass(Art.images.get(rear),fit,true);
}
function loadFlightArt(){
 for(const name of ['cockpit-courier','sky-liberty','material-hull','material-rock','material-hull-surface','material-rock-surface'])Art.cache('art/'+name+'.webp');
 // This callback also runs while the pilot is choosing a save. Compile
 // the shared bay shaders here, away from the moving approach and window.
 if(mode==='home'&&renderer?.gl&&!hangarRenderer){
  warmBayMaterials(getHangarRenderer(),renderer);
  const fit=cockpitFit(ship());
  Art.cache(fit.path);
  prepareFlightGlass(Art.images.get(fit.path),fit,false,true);
 }
 if(!p)return;
 const sky='art/sky-'+regionArt()+'.webp';
 if(renderer?.gl&&renderer.prepareSkyTexture)renderer.prepareSkyTexture(sky);
 else Art.cache(sky);
 prepareDistantMiners();
 preloadFlightDeck(ship());
 if(world.some(body=>body.holeChart||body.builtGate))prefetchHoleTunnel();
 activeWorldArt.clear();
 for(const body of world)if(body.kind==='planet'){
  const path=planetSurfacePath(body,p.system),mat=orbitalMaterials[path];
  activeWorldArt.add(path);if(mat?.[2])activeWorldArt.add(mat[2]);
  if(mat)Art.cache(mat[0]);
  if(body.texture==='dyson')Art.cache('art/disc-volcanic.webp');
 }
 for(const path of activeWorldArt)Art.cache(path);
}
let eventsFX=[];
function effect3D(type,pos,size){
 const blast=type==='detonation',large=size>=80,ttl=blast?(large?4.2:size>45?2.35:1.28):.55;
 const f={type,pos:pos.slice(),size,age:0,ttl,roll:Math.random()*Math.PI*2};
 if(blast){
  const count=large?8:size>45?5:3;
  f.vents=Array.from({length:count},(_,i)=>({axis:V.unit([Math.random()-.5,Math.random()-.5,Math.random()-.5]),
   delay:i?(.10+.6*i/count)*ttl:0,span:(i?.26+.19*Math.random():.69)*ttl,twist:Math.random()*6}));
 }
 eventsFX.push(f);
}
// Anchor a pressure wave to the struck vessel. The field moves with the
// ship while the impulse retains its incoming direction in world space.
function fieldContact(body,point,size,pilot=false){
 const delta=V.sub(point,body.pos),range=V.len(delta);
 // No contact normal for a scripted effect at the center of a hull.
 if(range<.1||!Number.isFinite(range)){
  if(!pilot)effect3D('shield',point,size);
  return;
 }
 // Preserve existing NPC random draws. Pilot hits never used the sim RNG.
 const roll=pilot?Math.atan2(delta[0],delta[2]):Math.random()*Math.PI*2;
 const pole=V.mul(delta,1/range);
 const x=V.unit(V.cross(Math.abs(pole[1])>.95?[1,0,0]:[0,1,0],pole));
 const radius=clamp(range,size*.65,Math.max(size*4,1.35*(body.r||0)));
 const cap={body,pole,x,y:V.cross(pole,x),radius,initial:body.pos.slice()};
 eventsFX.push({type:'shield',pos:point.slice(),age:0,ttl:.55,size,roll,cap});
}
function queueFieldContact(r,f){
 if(!r.jets||f.age>=f.ttl||f.age<0)return;
 const {body,initial,radius,pole}=f.cap;
 // A jump or scene reset must never carry the impact into another system.
 if(dist(initial,body.pos)>radius*3+f.age*(50+V.len(body.vel||[0,0,0])))return;
 const center=body.pos,origin=V.add(center,V.mul(pole,radius));
 const proj=r.project(origin),h=r.canvas?.height||720;
 if(proj.z<=-radius)return;
 const pixels=radius*h/(2*(r.lens?.[1]||.6)*Math.max(.25,proj.z));
 if(pixels<1.5)return;
 const jet={ripple:f,center,eye:r.cam.eye,origin,pixels,core:0};
 if(r.gl)r.jets.push(jet);else r.faces.push({jet,proj});
}
function visitFieldPackets({ripple:f,center,pixels,eye},emit){
 const {x,y,pole,radius}=f.cap,t=f.age/f.ttl;
 const fade=(1-smoothStep(t))*smoothStep(clamp((pixels-1.5)/5,0,1));
 const arc=.03+1.91*t-.5*t*t;
 const line=radius*Math.max(.009,1.22/pixels);
 const view=V.sub(eye,center),distance=V.len(view),toEye=V.unit(view);
 const ratio=radius/Math.max(.001,distance);
 // The wave front travels across the struck cap. A camera inside the
 // field or looking straight into the hit sees the advancing ring.
 const steps=pixels>=32?36:18;
 const tick=Math.PI*2/steps,span=radius*Math.sin(arc);
 const axial=V.dot(pole,toEye);
 const rim=smoothStep(clamp((1-ratio)/.28,0,1))*(1-smoothStep(clamp((Math.abs(axial)-.51)/.45,0,1)));
 const glare=1-.88*rim;
 for(let i=0;i<steps;i++){
  const a=f.roll+i*tick,s=Math.sin(a),c=Math.cos(a);
  const wave=Math.sin(5*a+10*t)+.6*Math.sin(9*a-18*t);
  const angle=arc+.011*wave*Math.min(1,arc*6);
  const side=V.add(V.mul(x,c),V.mul(y,s));
  const normal=V.add(V.mul(pole,Math.cos(angle)),V.mul(side,Math.sin(angle)));
  const pos=V.add(center,V.mul(normal,radius));
  const tangent=V.add(V.mul(x,-s),V.mul(y,c));
  const power=(.71+.29*wave)*fade*glare;
  emit(pos,tangent,line*1.88,Math.max(line,span*tick*1.12),[.17,.83,1],
   power*clamp(span*tick/line,.12,1.35),0,t);
 }
 if(rim<=0)return;
 // At a grazing angle the disturbed film catches light all along the
 // curved silhouette. Solve the tangent circle of this particular eye,
 // then clip it to the part reached by the impulse.
 const side=V.unit(V.cross(toEye,pole)),front=V.cross(side,toEye);
 const k=Math.sqrt(1-ratio*ratio),projection=V.dot(front,pole);
 const extent=Math.acos(clamp((Math.cos(arc+.12)-ratio*axial)/(k*projection),-1,1));
 if(extent<.001)return;
 const bands=steps*2/3;
 const stride=extent*2/bands,half=Math.max(line,radius*k*stride*1.24);
 for(let i=0;i<bands;i++){
  const a=(i+.5)*stride-extent,s=Math.sin(a),c=Math.cos(a);
  const radial=V.add(V.mul(front,c),V.mul(side,s));
  const tangent=V.add(V.mul(front,-s),V.mul(side,c));
  const normal=V.add(V.mul(radial,k),V.mul(toEye,ratio));
  const wave=.57*Math.sin(12*a+13*t+f.roll)+.43*Math.sin(29*a-9*t);
  const power=rim*fade*(.96+.41*wave)*(1-smoothStep(Math.abs(a/extent)**2));
  const pos=V.add(center,V.mul(normal,radius*(1+.008*wave)));
  emit(pos,tangent,line,half,[.27,.96,1],power*1.37,0,t);
  if(i%2===0)emit(V.sub(pos,V.mul(normal,line*(1.3+wave))),tangent,line*8,half*2.3,[.09,.81,1],power*.34,0,t);
 }
}
// A contact flash sheds a fixed fan of fine ejecta. Re-evaluating at a
// given age is independent of draws, camera and the simulation RNG.
const blastSprays=new WeakMap();
function ejectaFor(event){
 let spray=blastSprays.get(event);
 if(spray)return spray;
 const rand=seeded('Hot flakes '+event.roll);
 const axis=event.vents[0].axis;
 spray=Array.from({length:36},(_,i)=>{
  const z=rand()*2-1,a=rand()*Math.PI*2,k=Math.sqrt(1-z*z);
  const dir=[k*Math.cos(a),z,k*Math.sin(a)];
  const ray=V.unit(V.add(dir,V.mul(axis,(i%3-1)*.54)));
  const delay=rand()*.062,life=.23+rand()*.46,velocity=1.4+rand()*5.4;
  return {ray,delay,life,velocity,heat:.4+.6*rand(),scale:.54+rand(),spin:rand()*15};
 });
 blastSprays.set(event,spray);
 return spray;
}
function queueBlastSpray(r,event){
 if(!r.jets||!event.vents.length||event.age>=event.ttl*.76)return;
 const proj=r.project(event.pos);
 if(proj.z<.25)return;
 const px=event.size*(r.canvas?.height||720)/(2*(r.lens?.[1]||.6)*proj.z);
 if(px<4)return;
 const radius=px/(r.canvas?.height||720);
 if(Math.abs(proj.x-.5)>.5+radius*2||Math.abs(proj.y-.5)>.5+radius*2)return;
 const jet={blast:event,origin:event.pos,pixels:px,core:0};
 if(r.gl)r.jets.push(jet);else r.faces.push({jet,proj});
}

function visitBlastPackets({blast:f,pixels},emit){
 const life=f.age/f.ttl;
 const spray=ejectaFor(f),count=6+30*smoothStep(clamp((pixels-4)/94,0,1));
 for(let i=0;i<count;i++){
  const p=spray[i],age=life-p.delay;
  if(age<0||age>=p.life)continue;
  const t=age/p.life;
  // Individual fragments drift ballistically. Fast grains cool first.
  const distance=f.size*(.037+age*p.velocity);
  const center=V.add(f.pos,V.mul(p.ray,distance));
  const hot=smoothStep(Math.min(1,age*90))*((1-t)**1.65)*p.heat;
  const light=hot*Math.min(1,count-i)*smoothStep(Math.min(1,(pixels-4)/12));
  const tint=V.mix([1,.135,.035],[1,.78,.42],hot);
  const radius=f.size*Math.max(.004,1.12/pixels)*p.scale;
  const spark=radius*(i%4===0?2.4:1.24);
  emit(center,p.ray,spark,spark*(1.1+1.5*Math.abs(Math.sin(p.spin+age*23))),tint,
   light*(1.32+.24*Math.cos(age*27+p.spin)),0,t);
  // The cooling film trails back along the same path, never in front.
  const half=Math.min(distance*.51,f.size*(.03+.027*p.velocity)*(1-.52*t));
  emit(V.sub(center,V.mul(p.ray,half*.74)),p.ray,radius*.84,half,
   [1,.32,.08],light*.81,0,t);
 }
}
// Pick the strongest apparent flash once per camera. Give the material
// shader a finite reach and an unsaturated warm falloff on nearby hulls.
function detonationLight(events,eye){
 let best=0,light=null;
 for(const f of events){
  if(f.type!=='detonation')continue;
  const phase=f.age/f.ttl;
  if(phase<0||phase>=.52)continue;
  const fade=1-smoothStep(phase/.52);
  const reach=f.size*1.85*fade;
  const score=reach/Math.max(1,dist(eye,f.pos));
  if(score>best){best=score;light={pos:f.pos,reach}}
 }
 return light;
}
function blastOnTriangle(lamp,reach,p,i,scale,nx,ny,nz){
 const dx=lamp[0]-(p[i]+p[i+3]+p[i+6])*scale[0]/3;
 const dy=lamp[1]-(p[i+1]+p[i+4]+p[i+7])*scale[1]/3;
 const dz=lamp[2]-(p[i+2]+p[i+5]+p[i+8])*scale[2]/3;
 const d=Math.max(.001,Math.hypot(dx,dy,dz));
 if(d>=reach)return 0;
 const x=nx/scale[0],y=ny/scale[1],z=nz/scale[2];
 return (1-d/reach)**2*Math.max(0,(x*dx+y*dy+z*dz)/((Math.hypot(x,y,z)||1)*d));
}
// Two opposing lobes leave the hot center at different speeds. Their
// centers live in world space, so a reverse angle changes the silhouette.
function scatterVapor(r,f,pt,rad,t,strength){
 const path='art/fx-detonation.webp',first=f.vents[0],second=f.vents[1];
 const reach=r.project?.(pt)?.z;
 const pixels=reach>0?rad*(r.canvas?.height||720)/(2*(r.lens?.[1]||.6)*reach):0;
 const weight=second?smoothStep(clamp((pixels-24)/75,0,1))*smoothStep(Math.min(1,7*t)):0;
 r.card(path,pt,rad*(1-.32*weight),first.twist+t*.13,1,strength*(1-.13*weight),true);
 if(weight<=0)return;
 const axis=V.unit(V.add(second.axis,V.mul(first.axis,.54)));
 for(const sign of [-1,1]){
  const v=f.vents[sign===1?1:2]||first;
  const travel=rad*sign*(sign===1?.32:.245)*(.54+.81*t);
  const center=V.add(pt,V.mul(axis,travel));
  const angle=v.twist+sign*t*.42;
  r.card(path,center,rad*(sign===1?.54:.65),angle,sign,.41*strength*weight*(1-.66*t),true);
 }
}
function renderDetonations(r,events=eventsFX){
 for(const f of events){
  if(f.cap){queueFieldContact(r,f);continue}
  if(f.type==='emp'){
   const t=clamp(f.age/f.ttl,0,1),radius=f.size*(.12+.88*Math.sqrt(t));
   r.glow(f.pos,'#b3f2ff',radius*(1-t)*.8);
   for(let i=0;i<3;i++){
    const basis=V.basis(f.roll+i*2.1,i*.8+t*.24),width=.4*(1-t);
    let prev=V.add(f.pos,V.mul(basis[0],radius));
    for(let j=1;j<=32;j++){
     const a=j*Math.PI/16,point=V.add(f.pos,V.add(V.mul(basis[0],radius*Math.cos(a)),V.mul(basis[1],radius*Math.sin(a))));
     r.beam(prev,point,i===1?'#98bafa':'#8ce7ed',width);prev=point;
    }
   }
   continue;
  }
  if(f.type!=='detonation')continue;
  queueBlastSpray(r,f);
  for(const [i,v] of f.vents.entries()){
   const age=f.age-v.delay;if(age<0)continue;const t=age/v.span,size=f.size,axis=v.axis;
   const spread=1-Math.exp(-age*2.8);
   const offset=i?.14+.26*spread:.15*spread,pt=V.add(f.pos,V.mul(axis,size*offset));
   if(t<1){
    const strength=(1-t)**1.65*(i?.72*smoothStep(Math.min(1,t*10)):1.05);
    const rad=size*(i?.68:1.32)*(.18+.82*(1-Math.exp(-5*t)));
    if(Art.image('art/fx-detonation.webp')){
     if(!i)scatterVapor(r,f,pt,rad,t,strength);
     else r.card('art/fx-detonation.webp',pt,rad,v.twist+t*.13,i%2?-1:1,strength,true);
    }
    r.glow(pt,i?'#ffae69':'#ffdfac',size*(i?.40:.86)*strength);
   }
   const fragment=V.add(f.pos,V.mul(axis,size*(.2+age*(.41+.035*i))));
   r.mesh('blast-plate',Landmarks.blastPlate,fragment,size*.023*Math.max(.03,1-f.age/f.ttl),V.basis(v.twist+age*(1+i*.19),age*.8));
   if(t<1.5)r.beam(fragment,V.sub(fragment,V.mul(axis,size*.08*(1-t/1.5))),'#c9885b',.15);
  }
 }
}
function screenEffects(w,h){const g=pen,cx=w*.5,cy=h*.5;
 g.save();g.globalCompositeOperation='screen';
 const sunny=renderer.project(renderer.stellar?.pos||V.add(renderer.cam.eye,V.mul([-.52,.68,-.49],10000)));
 if(!renderer.systemLighting?.unlitSky&&sunny.z>0&&sunny.x>-.22&&sunny.x<1.22&&sunny.y>-.25&&sunny.y<1.25){const sx=sunny.x*w,sy=sunny.y*h,sz=.2*h;g.globalAlpha=.42;g.drawImage(Art.glow('#ffe4b0'),sx-sz,sy-sz,sz*2,sz*2);g.globalAlpha=.12;for(let i=0;i<3;i++){let n=.49+i*.42,x=sx+(cx-sx)*n,y=sy+(cy-sy)*n,r=sz*(i+1)*.25;g.drawImage(Art.glow(i%2?'#a3dfff':'#eb9d62'),x-r,y-r,r*2,r*2)}}
 for(let f of eventsFX){if(f.cap||f.type==='detonation'||f.type==='emp')continue;const p=renderer.project(f.pos),t=f.age/f.ttl;if(p.z<1||t>1)continue;const s=clamp(f.size*h/(renderer.lens[1]*p.z)*(.5+Math.sin(Math.min(1,t*1.3)*Math.PI*.52)),12,h*.65);let im=Art.glow(f.type==='shield'?'#6eeaff':'#ff883d');
 g.save();g.translate(p.x*w,p.y*h);g.rotate(f.roll+t*.09);g.globalAlpha=(1-t)**.64;g.drawImage(im,-s/2,-s/2,s,s);g.strokeStyle=f.type==='shield'?'#95e9fa':'#ddaf72';g.lineWidth=Math.max(1,s*.009);g.globalAlpha=.4*(1-t);g.beginPath();g.ellipse(0,0,s*(.23+.45*t),s*(.13+.25*t),-.29,0,Math.PI*2);g.stroke();g.restore()}
 g.restore()
}

// Put the edge in the same optical pass as the lettering, so interference,
// the glass reflection and the startup raster affect both together.
function projectedText(g,text,x,y,outline=2.7){
 g.save();g.setLineDash([]);g.shadowBlur=0;g.lineJoin='round';g.lineWidth=outline;g.strokeStyle='#06151edb';
 g.strokeText(text,x,y);g.restore();g.fillText(text,x,y);
}

function drawFlightInstruments(w,h,g=pen,occupied){
 const compact=w<720;
 if(lookingBack()||compact&&(w<300||h<435))return;
 const f=flight,cx=w/2,lean=!compact&&f.view==='cockpit'?(f.consoleLean||0):0,tapeX=cx-w*.275*lean;
 const heading=((f.yaw*180/Math.PI)%360+360)%360,top=f.view==='cockpit'?Math.max(76,h*(compact?.205:.19)):rearCompassTop(),span=compact?Math.min(w*.32,175):Math.min(w*(.22-.075*lean),260);
 const driveSpan=w*.24,driveY=h*(h<510?.447:.55);
 if(occupied)reserveRearConsoles(occupied);
 // Reserve the same moving sight lines for bearing and formation captions.
 if(occupied){
  for(const y of [top-20,top,top+18])occupied.push({x:tapeX,y,half:y===top-20?54:span+12});
  if(!compact&&f.view==='cockpit')for(const x of [cx-driveSpan,cx+driveSpan])occupied.push({x,y:driveY,half:f.engineKill?85:64});
 }
 g.save();g.strokeStyle='#9ddfd5b0';g.fillStyle='#b9eee5';g.lineWidth=1;g.font='600 11px ui-monospace,monospace';g.textAlign='center';g.shadowColor='#031218';g.shadowBlur=3;
 g.beginPath();g.moveTo(tapeX-span,top);g.lineTo(tapeX+span,top);g.stroke();
 if(!compact&&f.view==='cockpit'){
  g.beginPath();
  for(let degree=Math.ceil(heading-45);degree<=heading+45;degree++){
   const x=tapeX+(degree-heading)*span/45,tick=degree%5?2:5;
   g.moveTo(x,top-tick);g.lineTo(x,top+tick);
  }
  g.stroke();
 }
 for(let delta=-40;delta<=40;delta+=10){const value=Math.round(heading/10)*10+delta,offset=normAngle((value-heading)*Math.PI/180)*180/Math.PI;if(Math.abs(offset)>45)continue;const x=tapeX+offset/45*span;g.beginPath();g.moveTo(x,top);g.lineTo(x,top+5);g.stroke();if(compact&&value%20)continue;projectedText(g,String((value+360)%360).padStart(3,'0'),x,top+18);}
 g.beginPath();g.moveTo(tapeX-5,top-9);g.lineTo(tapeX,top-3);g.lineTo(tapeX+5,top-9);g.stroke();projectedText(g,(compact?'':f.view==='cockpit'?'COCKPIT  ':'EXTERNAL  ')+String(Math.round(heading)%360).padStart(3,'0')+'°',tapeX,top-20);
 const chart=copiedChannelCourse();
 if(chart!=null){
  const delta=normAngle(chart-f.yaw)*180/Math.PI;
  const x=tapeX+clamp(delta/45,-1,1)*span,dir=delta<0?-1:1;
  // Keep the pencilled figure still while the pilot trims across it.
  const textX=tapeX+(compact?span-27:Math.max(94,span-45));
  const course=String(Math.round(chart*180/Math.PI+360)%360).padStart(3,'0');
  g.save();g.fillStyle=g.strokeStyle='#ffd18a';g.lineWidth=2;
  g.beginPath();
  if(Math.abs(delta)>45){
   g.moveTo(x-dir*6,top-11);g.lineTo(x,top-6);g.lineTo(x-dir*6,top-1);
  }else{
   g.moveTo(x-5,top-7);g.lineTo(x-5,top);g.lineTo(x+5,top);g.lineTo(x+5,top-7);
  }
  g.stroke();projectedText(g,'ONDA '+course+'°',textX,top-20);
  occupied?.push({x:textX,y:top-20,half:37});
  g.restore();
 }
 if(!compact&&f.view==='cockpit'){
  const drift=pilotDriftReading(f);
  const size=clamp(Math.round(w/100),11,15);
  g.font='600 '+size+'px ui-monospace,monospace';
  const chip=(text,x,ink)=>{
   const r=size*.76,b=text.length*size*.31+10;
   g.save();g.translate(x,driveY-size*.35);
   g.beginPath();g.moveTo(-b,0);g.lineTo(6-b,-r);g.lineTo(b-6,-r);
   g.lineTo(b,0);g.lineTo(b-6,r);g.lineTo(6-b,r);g.closePath();
   g.fillStyle='#02192cdb';g.fill();g.strokeStyle=ink;g.stroke();
   g.fillStyle=ink;projectedText(g,text,0,size*.35);g.restore();
  };
  chip((drift?'AXIAL ':'SPD ')+pilotSpeedReading(f)+' m/s',cx-driveSpan,'#d9f8ff');
  chip(drift?'DRIFT '+drift:'THR '+Math.round(f.throttle*100)+'%',cx+driveSpan,drift?'#ffcf8e':'#d9f8ff');
 }
 g.restore();
}

// Paint the pitch ladder after placing all other ink. A rolling scale
// must yield to a name or a sight without steering its caption around.
function drawPitchLadder(w,h,g,occupied,surface=null){
 if(w<720||flight.view!=='cockpit'||lookingBack())return;
 const bank=surface?0:flight.roll-(flight.controlBank||0)*.5,c=Math.cos(bank),s=Math.sin(bank);
 const cx=w/2,cy=h*(surface?.5:.46),pitch=(surface?.pitch??flight.pitch)*180/Math.PI;
 g.save();g.translate(cx,cy);g.rotate(bank);
 g.strokeStyle='#9ddfd5b0';g.fillStyle='#b9eee5';g.lineWidth=1;
 g.font='600 11px ui-monospace,monospace';g.textAlign='center';g.shadowColor='#031218';g.shadowBlur=3;
 for(let degrees=-90;degrees<=90;degrees+=10){
  const delta=pitch-degrees;
  if(surface&&Math.abs(delta)>45)continue;
  const y=surface?Math.tan(delta*Math.PI/180)*h/(2*Math.tan(surface.fov*.5)):delta*h/95;
  if(Math.abs(y)>h*.2)continue;
  const width=degrees===0?90:65,gap=38,reach=width+30;
  const mid=(gap+reach)/2,half=(reach-gap)/2;
  const dx=Math.abs(c)*half+Math.abs(s)*8,dy=Math.abs(s)*half+Math.abs(c)*8;
  g.setLineDash(degrees<0?[5,4]:[]);
  for(const side of [-1,1]){
   // Test each half separately in glass coordinates, including the
   // number beyond the stroke. Only the obstructed half fades out.
   const x0=cx+side*mid*c-y*s,y0=cy+side*mid*s+y*c;
   let room=10;
   for(const box of occupied){
    room=Math.min(room,Math.max(Math.abs(x0-box.x)-dx-box.half,Math.abs(y0-box.y)-dy-(box.clearance||14)));
    if(room<=0)break;
   }
   if(room<=0)continue;
   g.globalAlpha=.7*(1-Math.abs(y)/(h*.3))*smoothStep(room/10);
   g.beginPath();g.moveTo(side*gap,y);g.lineTo(side*width,y);g.stroke();
   projectedText(g,String(degrees),side*(width+17),y+3);
  }
 }
 g.restore();
}

function deckNeckSkinUV(panel,angle,y){
 // Skin beneath the ear in the profile photograph, clear of the collar.
 const height=clamp((y-1.35)/.15,0,1);
 // Follow the photographed throat into the slight hollow below the ear.
 // The diagonal sample keeps skin grain visible across the back of the neck.
 return atlasQuarter(panel,.436+.079*Math.cos(angle)+.019*Math.sin(angle)+.013*height,
   .909-.086*height+.015*Math.sin(angle));
}
