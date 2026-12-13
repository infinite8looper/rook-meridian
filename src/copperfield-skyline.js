'use strict';
// The waterfront survey uses 1040 x 347 design pixels. The cooling towers
// are measured at the outlet lips in copperfieldFlues, not at the steam.
function copperfieldSkyline({route,eye}){
 const [x,y,z]=eye,f=route.focal,h=portWaterSurveys.industrial.horizon;
 function plane(depth){
  const distance=depth-z;
  if(distance<=1)return {distance,visible:false};
  const k=depth/distance;
  return {k,dx:520*(1-k)-x*f/distance,dy:h*(1-k)+y*f/distance,distance,visible:true};
 }
 function tower(index,depth,radius){
  const [u,v]=copperfieldFlues[index].mouth;
  const unit=depth/f,center=[(u-520)*unit,route.eye+(h-v)*unit,depth];
  return {index,center,radius:radius*unit,unit,plane:plane(depth)};
 }
 return {works:true,eye,route,rise:y,quay:plane(route.eye*f/(170-h)),shops:plane(298),
  furnaces:plane(685),towers:[tower(2,470,17.5),tower(3,591,13.5)]};
}
function copperfieldRim(tower,level,angle){
 // Hyperbolic shell with a narrow throat below the lip. The same surface
 // carries the steel access rings, maintenance ladders and tracking marks.
 const {radius,center,unit}=tower;
 const r=radius*Math.sqrt(.91+1.28*(level-.23)**2);
 return [center[0]+Math.sin(angle)*r,center[1]-level*69*unit,center[2]-Math.cos(angle)*r];
}
function copperfieldTowerSignal(sky,tower,plate){
 const [u,v,w,h]=plate,rel=V.sub(tower.center,sky.eye);
 if(rel[2]<=tower.radius)return;
 const rings=[0,.06,.12].map(level=>Array.from({length:24},(_,i)=>{
  const point=V.sub(copperfieldRim(tower,level,i*Math.PI/12),sky.eye);
  const [x,y]=harborAirPhoto(sky.route,point);
  return {x:(x/1040-u)/w,y:(y/347-v)/h,z:point[2]};
 }));
 if(rings.flat().some(p=>p.x<.04||p.x>.96||p.y<.13||p.y>.62))return;
 return {rings,outline:[],name:tower.index===2?'West stack':'East stack',fixed:true,range:Math.hypot(...rel)};
}
function harborLandmarkSignal(sky,plate){
 if(!plate)return;
 if(!sky.works)return emberLanternSignal(sky,plate);
 for(const tower of sky.towers){
  const signal=copperfieldTowerSignal(sky,tower,plate);
  if(signal)return signal;
 }
}

function copperfieldBanks(){
 // Trace the roof ridges, upper furnace galleries and pier separately.
 // A straight cut across the steam would pull the sky down with the quay.
 const skyline=`M0 30 L25 32 30 18 36 30 45 19 49 32 67 30 69 0 92 0 94 30
  105 27 109 36 138 38 157 48 168 32 188 37 190 7 194 7 195 32 204 12 215 5 227 12
  227 31 243 24 242 55 252 60 260 66 288 74
  319 76 328 57 328 31 332 31 333 54 336 55 336 30 340 30 340 72
  353 71 355 49 358 47 358 32 363 32 363 45 373 40 387 46 387 74
  409 62 426 43 441 40 453 47 454 79 465 73 469 83 493 85 495 93 508 90 515 112
  566 114 586 108 605 110 609 97 616 102 615 88 Q635 83 652 90 L654 109
  669 105 676 83 678 83 679 99 682 99 682 82 684 82 685 93
  692 93 692 83 694 83 695 96 722 89 731 80 752 80 789 77 797 110 819 104
  871 97 885 148 1040 148 V347 H0 Z`;
 const roof=`M0 49 L9 41 18 48 61 55 75 70 94 72 147 76 173 68 208 87
  215 90 228 99 240 84 259 90 280 94 280 84 303 85 326 90 338 110 371 111
  408 115 431 112 453 121 470 123 470 116 486 124 506 125 512 128 553 131
  557 127 563 129 569 122 578 122 583 129 588 122 597 122 600 129 604 127
  611 127 614 135 627 135 643 144 648 154 691 151 766 157 861 153 875 156 906 154 1040 153 V347 H0 Z`;
 const front=`M0 111 L30 124 44 120 84 120 100 125 123 123 138 137 155 137 160 121
  186 117 217 121 222 125 238 126 289 122 303 126 368 133 386 141 414 139
  416 133 425 125 460 137 487 137 501 146 520 148 531 148 538 154 585 148 610 150
  617 154 627 151 648 154 691 151 766 157 861 153 875 156 906 154 1040 153 V347 H0 Z`;
 // Neighboring buildings share exactly one seam. Clipping only their top
 // edges would duplicate the same hull, boats and reflections at each depth.
 const crane='M224 103 L230 103 237 88 243 87 284 33 292 35 292 90 289 90 289 45 256 101 252 116 250 128 228 128 Z';
 const mills=new Path2D('M0 45L34 49 86 63 168 66 221 69 257 72 283 78 317 82 344 95 384 94 414 103 460 110 486 108 511 126 513 149 0 152 Z');
 return {furnaces:new Path2D(skyline+roof),shops:new Path2D(roof+front),quay:new Path2D(front),
  mills,crane:new Path2D(crane),behind:new Path2D('M0 0H1040V347H0Z'+crane)};
}

// The shops hid the lower storeys of the old rolling mills at apron
// height. Give them a continuous foundation down to the rail yard.
function paintCopperfieldMills(g,scene){
 const {dx,dy,k}=scene.skyline.furnaces,w=scene.works;
 g.save();g.transform(k,0,0,k,dx,dy);
 g.clip(scene.worksLayers.masks.mills);
 g.drawImage(w,w.width*.34,w.height*.654,w.width*.534,w.height*.30,0,44,518,110);
 // Bridge the machinery floors across the recessed loading bay.
 for(const y of [89,96]){
  g.fillStyle='#342b24';g.fillRect(202,y,151,3);
  g.fillStyle='#a68d6d';g.fillRect(202,y+.32,151,.53);
  for(let x=205;x<353;x+=9){
   g.fillStyle='#282523';g.fillRect(x,y-.52,1,4);
   g.fillStyle='#dfba83';g.fillRect(x+.1,y-.32,.34,1.7);
  }
 }
 const soot=g.createLinearGradient(0,85,0,153);
 soot.addColorStop(0,'#1b1a1b22');soot.addColorStop(.8,'#342a2551');soot.addColorStop(1,'#64594e30');
 g.fillStyle=soot;g.fillRect(0,35,519,120);
 g.restore();
}

// Inverse projection from the departing eye onto the factory district.
// The roof survey has a higher viewpoint than the apron. A shared ground
// plane fills every opening between buildings without repeating any street.
function worksGroundSample(sky,y){
 const [x,rise,z]=sky.eye,f=sky.route.focal,h=portWaterSurveys.industrial.horizon;
 const gradient=Math.max(0,y-h)/(sky.route.eye+rise);
 const k=1+gradient*z/f;
 return {k,dx:520*(1-k)-x*gradient,source:h+gradient*63/k};
}
function copperfieldYard(g,scene){
 const {works,skyline:sky}=scene;
 g.drawImage(works,0,0,1040,347);
 const scale=works.height/347;
 for(let y=148;y<347;y++){
  const a=worksGroundSample(sky,y),b=worksGroundSample(sky,y+1);
  if(b.source>=347)break;
  g.drawImage(works,0,a.source*scale,works.width,(b.source-a.source)*scale,a.dx,y,1040*a.k,1.35);
 }
}

// Use the live plume interiors from the original six outlet survey. Soften
// the edges toward the newly exposed cloud bank but seal the outlet itself.
function copperfieldVaporMask(flue,sx,sy){
 const xs=flue.outline.map(p=>p[0]),ys=flue.outline.map(p=>p[1]);
 const x=Math.floor(Math.min(...xs)-5),y=Math.floor(Math.min(...ys)-5);
 const w=Math.ceil(Math.max(...xs)-x+5),h=Math.ceil(Math.max(...ys)-y+5);
 const canvas=motionCanvas(Math.ceil(w*sx),Math.ceil(h*sy)),mask=motionCanvas(canvas.width,canvas.height);
 const g=mask.getContext('2d');
 g.scale(sx,sy);g.translate(-x,-y);
 g.filter='blur('+2.3*sx+'px)';g.beginPath();
 for(const p of flue.outline)g.lineTo(...p);
 g.closePath();g.fill();
 return {canvas,mask,x,y,w,h};
}
function copperfieldSteam(g,scene,i,plane){
 const {canvas,mask,x,y,w,h}=scene.worksLayers.flues[i],{sx,sy}=scene;
 const ink=canvas.getContext('2d');
 ink.globalCompositeOperation='copy';
 ink.drawImage(scene.canvas,x*sx,y*sy,w*sx,h*sy,0,0,canvas.width,canvas.height);
 ink.globalCompositeOperation='destination-in';ink.drawImage(mask,0,0);
 g.save();g.transform(plane.k,0,0,plane.k,plane.dx,plane.dy);
 g.drawImage(canvas,x,y,w,h);g.restore();
}

function paintCoolingTower(g,scene,tower,time){
 const sky=scene.skyline,{eye,route}=sky,{index,plane}=tower;
 if(!plane.visible)return;
 const at=(level,a)=>harborAirPhoto(route,V.sub(copperfieldRim(tower,level,a),eye));
 const bearing=Math.atan2(eye[0]-tower.center[0],tower.center[2]-eye[2]);
 const front=(t,f)=>at(t,bearing+(f-.5)*Math.PI);
 const trace=(t,start,end,n)=>{
  for(let i=0;i<=n;i++)g.lineTo(...front(t,start+(end-start)*i/n));
 };
 const line=(color,width)=>{g.strokeStyle=color;g.lineWidth=width*plane.k;g.stroke()};
 const ring=(level,color,width)=>{g.beginPath();trace(level,0,1,32);line(color,width)};
 const rim=at(0,0);
 if(rim[1]>362)return;
 const above=eye[1]+route.eye>tower.center[1];
 // Carry the flared base into the service yard. The shell stands on an
 // open skirt of crossing struts over the basin, with a steel ring beam.
 const ground=tower.center[1]/(tower.unit*69),skirt=ground-.135;
 g.fillStyle='#2a2625';g.beginPath();trace(ground,0,2,64);g.fill();
 for(let i=0;i<24;i++){
  const u=i/24;
  g.beginPath();g.moveTo(...front(ground,u));g.lineTo(...front(skirt,u+1/48));g.lineTo(...front(ground,u+1/24));
  line('#36312e',1.28);line('#876f55',.42);
 }
 ring(ground,'#282327',2);ring(ground-.012,'#8d7560',.62);
 ring(skirt,'#282426',2.25);ring(skirt,'#b89465',.38);
 if(above){
  g.beginPath();trace(0,0,2,64);g.fillStyle='#242228';g.fill();line('#99836c',.7);
  g.beginPath();trace(.018,1,2,32);line('#4a4140',.8);
 }
 // Lathe the exposed shell in 48 narrow facets. Their varying normals
 // create the grazing light on the wet concrete around the east side.
 const rng=seeded('Copperfield cast panels '+index);
 for(let i=0;i<48;i++){
  const f=i/48,a=bearing+(f-.5)*Math.PI;
  const gray=Math.round(50+19*Math.sin(a)+12*Math.cos(a)+rng()*6);
  g.beginPath();
  for(let j=0;j<=18;j++)g.lineTo(...front(skirt*j/18,f));
  for(let j=18;j>=0;j--)g.lineTo(...front(skirt*j/18,(i+1)/48));
  g.closePath();g.fillStyle='rgb('+gray+','+(gray-4)+','+(gray-5)+')';
  g.fill();line(g.fillStyle,.55);
 }
 // Add the painted formwork grain in small courses fitted to the shell.
 const [x,y]=copperfieldFlues[index].mouth;
 g.save();g.globalAlpha=.46;
 for(let i=0;i<40;i++){
  const a=skirt*i/40,b=skirt*(i+1)/40,[l]=front(a,0),[r]=front(a,1);
  const top=front(a,.5)[1],bottom=front(b,.5)[1],d=index===2?14:10;
  g.drawImage(scene.canvas,(x-d)*scene.sx,(y+3+i%28)*scene.sy,2*d*scene.sx,1.2*scene.sy,l,top,r-l,bottom-top+.25);
 }
 g.restore();
 for(let j=2;j<18;j++)ring(skirt*j/18,'#171b214d',.36);
 for(const u of [.12,.78]){
  const angle=(u-.5)*Math.PI;
  for(const offset of [-.034,.034]){
   g.beginPath();for(let i=0;i<=18;i++)g.lineTo(...at(skirt*i/18,angle+offset));
   line('#221f20',.49);
  }
  for(let i=1;i<35;i++){
   g.beginPath();g.moveTo(...at(skirt*i/35,angle-.034));g.lineTo(...at(skirt*i/35,angle+.034));line('#987b5a',.32);
  }
 }
 ring(.042,'#25242a',1.3);ring(.027,'#b4956d',.4);ring(0,'#372f28',1);
 ring(-.022,'#2e292a',.37);
 for(let i=0;i<=20;i++){
  const a=(i/20-.5)*Math.PI;
  g.beginPath();g.moveTo(...at(0,a));g.lineTo(...at(-.022,a));line('#201c19',.35);
 }
 for(const side of [-1,1]){
  const [u,v]=at(-.023,side*1.1);
  const on=Math.pow(.5+.5*Math.cos(time*3.7+index),7);
  g.fillStyle='rgba(255,124,52,'+(.15+.7*on)+')';g.beginPath();g.arc(u,v,.95*plane.k,0,Math.PI*2);g.fill();
  g.fillStyle='#ffd588';g.fillRect(u-.38,v-.38,.76,.76);
 }
}

function paintCopperfieldSkyline(scene,time){
 const {canvas,skyline:sky,sx,sy}=scene;
 if(sky.rise<=0)return canvas;
 const layers=scene.worksLayers??={output:motionCanvas(canvas.width,canvas.height),
  masks:copperfieldBanks(),flues:copperfieldFlues.map(flue=>copperfieldVaporMask(flue,sx,sy))};
 const g=layers.output.getContext('2d');
 g.setTransform(sx,0,0,sy,0,0);
 copperfieldYard(g,scene);
 paintCopperfieldMills(g,scene);
 function bank(name){
  const {visible,k,dx,dy}=sky[name];
  if(!visible||dy>347)return;
  g.save();g.transform(k,0,0,k,dx,dy);
  if(name!=='quay')g.clip(layers.masks.behind,'evenodd');
  g.save();g.clip(layers.masks[name],'evenodd');g.drawImage(canvas,0,0,1040,347);g.restore();
  if(name==='quay'){
   g.clip(layers.masks.crane);g.drawImage(canvas,0,0,1040,347);
  }
  g.restore();
 }
 bank('furnaces');
 // Two furnace chimneys continue above the top of the horizon painting.
 const {dx,dy,k}=sky.furnaces;
 if(dy>0)for(const x of [70,84]){
  g.drawImage(canvas,x*sx,0,8.5*sx,7*sy,x*k+dx,0,8.5*k,dy+.5);
 }
 for(const i of [0,1,4,5])copperfieldSteam(g,scene,i,sky.furnaces);
 for(let i=1;i>=0;i--){
  const tower=sky.towers[i];
  copperfieldSteam(g,scene,tower.index,tower.plane);
  paintCoolingTower(g,scene,tower,time);
 }
 bank('shops');bank('quay');
 if(sky.rise<7){
  g.globalAlpha=1-smoothStep(sky.rise/7);g.drawImage(canvas,0,0,1040,347);g.globalAlpha=1;
 }
 return layers.output;
}
