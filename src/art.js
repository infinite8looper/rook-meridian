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
 image(path){if(!path||this.faults.has(path))return null;if(path.startsWith('paper/greyfin-')){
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
 }if(path==='paper/haven-log')return this.havenLog??=havenLogPaper();if(path==='paper/kez-ticket')return this.kezPaper??=kezTicketPaper();if(path.startsWith('veil19-cloud/'))return veil19ExteriorImage(path);if(path==='hole-tunnel/loading')return holeTunnelLoadingImage();if(path.startsWith('hole-activation/'))return holeActivationImage(path);if(path.startsWith('hole-cloud/'))return holeCloudImage(path);if(path.startsWith('golden-dust/'))return this.ventSmoke(Number(path.slice(-1)),true);if(path.startsWith('vent-smoke/'))return this.ventSmoke(Number(path.slice(-1)));let img=this.images.get(path);if(!img){trimOrbitalCache(this.images,path,(_,key)=>this.readyAt.delete(key));if(worldMaps.has(path)){img=generatedWorldImage(path,worldMaps.get(path));this.images.set(path,img);return null}img=new Image();img.decoding='async';img.onload=()=>this.readyAt.set(path,Date.now());img.onerror=()=>this.faults.add(path);img.src=this.url(path);this.images.set(path,img)}if(!img.complete||!img.naturalWidth)return null;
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
function renderDetonations(r,events=eventsFX){
 for(const f of events){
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
  for(const [i,v] of f.vents.entries()){
   const age=f.age-v.delay;if(age<0)continue;const t=age/v.span,size=f.size,axis=v.axis;
   const offset=(i?.24:0)+.29*(1-Math.exp(-age*2.8)),pt=V.add(f.pos,V.mul(axis,size*offset));
   if(t<1){
    const strength=(1-t)**1.65,rad=size*(i?.62:1.5)*(.18+.82*(1-Math.exp(-5*t)));
    if(Art.image('art/fx-detonation.webp'))r.card('art/fx-detonation.webp',pt,rad,v.twist+t*.13,i%2?-1:1,strength,true);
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
 for(let f of eventsFX){if(f.type==='detonation'||f.type==='emp')continue;const p=renderer.project(f.pos),t=f.age/f.ttl;if(p.z<1||t>1)continue;const s=clamp(f.size*h/(renderer.lens[1]*p.z)*(.5+Math.sin(Math.min(1,t*1.3)*Math.PI*.52)),12,h*.65);let im=Art.glow(f.type==='shield'?'#6eeaff':'#ff883d');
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
 const heading=((f.yaw*180/Math.PI)%360+360)%360,top=f.view==='cockpit'?Math.max(76,h*(compact?.205:.19)):76,span=compact?Math.min(w*.32,175):Math.min(w*(.22-.075*lean),260);
 // Reserve the same moving sight lines for bearing and formation captions.
 if(occupied){
  for(const y of [top-20,top,top+18])occupied.push({x:tapeX,y,half:y===top-20?54:span+12});
  if(!compact&&f.view==='cockpit')for(const x of [cx-span,cx+span])occupied.push({x,y:h*.55,half:f.engineKill?66:48});
 }
 g.save();g.strokeStyle='#9ddfd5b0';g.fillStyle='#b9eee5';g.lineWidth=1;g.font='600 11px ui-monospace,monospace';g.textAlign='center';g.shadowColor='#031218';g.shadowBlur=3;
 g.beginPath();g.moveTo(tapeX-span,top);g.lineTo(tapeX+span,top);g.stroke();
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
  g.font='600 12px ui-monospace,monospace';
  projectedText(g,(drift?'AXIAL ':'SPD ')+pilotSpeedReading(f)+' m/s',cx-span,h*.55);
  if(drift)g.fillStyle='#ffcf8e';
  projectedText(g,drift?'DRIFT '+drift:'THR '+Math.round(f.throttle*100)+'%',cx+span,h*.55);
 }
 g.restore();
}

// Paint the pitch ladder after placing all other ink. A rolling scale
// must yield to a name or a sight without steering its caption around.
function drawPitchLadder(w,h,g,occupied){
 if(w<720||flight.view!=='cockpit'||lookingBack())return;
 const bank=flight.roll-(flight.controlBank||0)*.5,c=Math.cos(bank),s=Math.sin(bank);
 const cx=w/2,cy=h*.46,pitch=flight.pitch*180/Math.PI;
 g.save();g.translate(cx,cy);g.rotate(bank);
 g.strokeStyle='#9ddfd5b0';g.fillStyle='#b9eee5';g.lineWidth=1;
 g.font='600 11px ui-monospace,monospace';g.textAlign='center';g.shadowColor='#031218';g.shadowBlur=3;
 for(let degrees=-90;degrees<=90;degrees+=10){
  const y=(pitch-degrees)*h/95;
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
