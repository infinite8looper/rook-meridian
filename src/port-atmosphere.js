'use strict';
// Coordinates follow the paintings, before the aspect crop or the near apron.
// Polygons protect masts, seawalls, roofs, tree trunks and chimney outlets.
const portAtmospheres={
 'ember-rest':{size:[960,540],regions:[
  ['leaves',[[15,115],[37,97],[65,98],[98,123],[98,156],[75,170],[48,159],[18,150]]],
  ['leaves',[[222,209],[238,194],[263,192],[283,206],[285,222],[254,235],[227,229]]],
  ['leaves',[[0,196],[15,181],[44,190],[53,209],[27,236],[0,234]]]
 ],windows:[[626,142,5,3],[665,143,5,4],[684,143,7,4],[704,143,5,5],[731,153,4,4],[602,174,5,4],[635,175,4,4],[684,179,5,3],[83,249,5,5],[99,249,5,5]],
 boat:{outline:[[707,307],[717,306],[718,294],[735,294],[735,288],[739,287],[741,294],[757,294],[762,297],[766,307],[777,309],[773,314],[765,316],[719,316],[708,313]],
  anchor:[740,315],stern:[709,312.8],bow:[775,313],route:[[-150,334],[190,341],[650,363],[1090,389]],
  horizon:275,scale:.61,period:104,crossing:.69,bowDirection:1,plane:.29}},
 industrial:{size:[1040,347],regions:[
  ['smoke',[[222,31],[222,16],[230,6],[243,0],[261,0],[246,17],[231,29]]],
  ['smoke',[[332,30],[330,23],[338,13],[361,0],[392,0],[370,17],[345,24]]],
  ['smoke',[[540,63],[526,61],[527,49],[546,35],[573,15],[604,11],[618,24],[576,48],[554,61]]],
  ['smoke',[[583,72],[579,65],[590,54],[612,41],[639,43],[616,62],[598,72]]]
 ],windows:[[25,68,3,5],[38,80,3,5],[48,80,3,4],[63,82,3,4],[108,90,3,4],[127,89,3,4],[153,103,4,4],[166,103,4,4],[194,102,3,4],[398,101,4,4],[418,102,4,3],[442,167,3,3]],
 boat:{outline:[[686,218],[695,214],[701,213],[702,204],[704,202],[705,199],[706,201],[706,204],[711,204],[712,196],[716,193],[721,193],[721,179],[722,177],[723,193],[729,193],[733,194],[735,194],[735,183],[736,181.8],[743,181.8],[744,184],[744,201],[755,204],[755,209],[769,209],[771,213],[769,218],[757,222],[735,226],[715,228.5],[694,226],[688,223]],
  anchor:[729,226.5],stern:[769,217.5],bow:[687,223],route:[[1140,210],[844,216],[232,238],[-114,249]],
  horizon:148,scale:.97,period:130,crossing:.72,bowDirection:-1,plane:.26,stack:[739,182],
  foreground:[[[0,176],[63,177],[66,224],[80,232],[78,263],[0,261]],[[95,157],[97,157],[97,247],[95,247]],
   [[929,347],[929,272],[936,245],[945,244],[953,240],[960,236],[970,237],[978,239],[985,233],[992,236],[1002,245],[1012,247],[1027,240],[1040,237],[1040,347]],
   [[945,245],[946,223],[949,220],[952,221],[953,244],[950,244],[949.5,223],[948,224],[947.5,245]],
   [[966,236],[967,221],[970,219],[989,220],[992,223],[992,235],[989,235],[988.5,223],[971,222],[970,235]],
   [[1004,247],[1004,225],[1008,220],[1011,219],[1040,219],[1040,222],[1011,222],[1007,225],[1007,247]]],
  waterFill:{outline:[[642,218],[682,207],[704,196],[711,184],[717,173],[732,172],[739,157],[756,150],[770,156],[768,166],[752,182],[754,198],[779,207],[786,227],[767,239],[754,250],[711,248],[688,232],[650,230]]}}},
 cloud:{size:[720,240],regions:[['cloud',[[0,0],[110,0],[147,41],[202,71],[227,112],[183,141],[85,143],[0,117]]],['cloud',[[2,158],[59,156],[135,168],[270,213],[329,239],[0,239]]]]},
 ice:{size:[720,240],regions:[],spindrift:[[207,144,103],[404,145,90],[551,180,121]],windows:[[517,140,1.7,1],[531,140,2,1]]},
 desert:{size:[720,240],regions:[],spindrift:[[239,177,115],[415,163,83],[119,194,97]],windows:[[692,137,2,2],[678,146,1.5,2]]},
 capital:{size:[400,133],regions:[['water',[[50,85],[129,84],[203,83],[290,85],[288,101],[255,106],[249,111],[152,110],[136,106],[109,108],[76,104],[51,101]]]],windows:[[27,69,1,1.4],[34,70,1.2,1.3],[57,67,1,1.3],[94,66,1,1],[172,69,1.4,1],[189,73,1,1],[240,71,1.3,1.3],[311,72,1,1]]},
 terran:{size:[400,133],regions:[['water',[[0,101],[33,93],[53,96],[85,96],[115,94],[152,94],[194,93],[227,92],[251,96],[288,93],[330,96],[366,95],[399,99],[399,133],[0,133]]]]},
 ocean:{size:[400,225],regions:[['water',[[0,174],[52,160],[89,153],[135,145],[208,136],[268,125],[316,115],[399,112],[399,225],[0,225]]],['smoke',[[112,99],[107,94],[90,91],[79,85],[82,80],[106,88],[119,95]]]]},
 volcanic:{size:[400,133],regions:[['smoke',[[334,55],[338,42],[343,26],[350,6],[375,0],[399,0],[399,15],[375,29],[355,45],[344,55]]]]}
};
for(const [kind,survey] of Object.entries(portWaterSurveys))portAtmospheres[kind].waterSurvey=survey;
const apronPlanters={size:[480,270],translucent:true,regions:[
 ['leaves',[[0,147],[9,139],[13,144],[21,138],[20,151],[31,145],[27,155],[33,150],[37,156],[31,166],[0,179]]],
 ['leaves',[[0,174],[7,167],[17,159],[22,163],[27,158],[27,168],[37,164],[43,169],[35,180],[23,189],[0,189]]]
]};
function motionCanvas(w,h){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas;
}
function prepareAtmosphere(image,profile,seed){
 const [w,h]=profile.size,sx=image.width/w,sy=image.height/h,canvas=motionCanvas(image.width,image.height);
 const g=canvas.getContext('2d');g.drawImage(image,0,0);
 function patch(points,feather=1){
  const xy=points.map(([x,y])=>[x*sx,y*sy]);
  const x=Math.max(0,Math.floor(Math.min(...xy.map(p=>p[0])))-3),y=Math.max(0,Math.floor(Math.min(...xy.map(p=>p[1])))-3);
  const width=Math.min(image.width-x,Math.ceil(Math.max(...xy.map(p=>p[0])))-x+4);
  const height=Math.min(image.height-y,Math.ceil(Math.max(...xy.map(p=>p[1])))-y+4);
  const sheet=motionCanvas(width,height),mask=motionCanvas(width,height),ink=mask.getContext('2d');
  ink.filter='blur('+feather+'px)';ink.beginPath();
  xy.forEach(([px,py],i)=>{if(i)ink.lineTo(px-x,py-y);else ink.moveTo(px-x,py-y)});
  ink.closePath();ink.fill();
  return {x,y,width,height,sheet,mask,ctx:sheet.getContext('2d')};
 }
 const rand=seeded(seed);
 const spindrift=(profile.spindrift||[]).map(([x,y,length])=>({x,y,length,offset:rand()*30}));
 const regions=profile.regions.filter(([kind])=>kind!=='water').map(([kind,polygon])=>({...patch(polygon),kind,phase:rand()*6.28}));
 const windows=(profile.windows||[]).map(([x,y,width,height])=>({x:x*sx,y:y*sy,w:width*sx,h:height*sy,phase:rand()*45,period:22+rand()*49,seed:Math.floor(rand()*1e6)}));
 let boat=null,base=image;
 if(profile.boat){
  const b=profile.boat,tile=patch(b.outline),c=tile.ctx;
  c.drawImage(image,-tile.x,-tile.y);c.globalCompositeOperation='destination-in';c.drawImage(tile.mask,0,0);
  const shade=motionCanvas(tile.width,tile.height),shadow=shade.getContext('2d');
  shadow.drawImage(tile.sheet,0,0);shadow.globalCompositeOperation='source-in';shadow.fillStyle='#172529';shadow.fillRect(0,0,tile.width,tile.height);
  boat={...b,tile,shade,phase:rand()};
  if(b.foreground)boat.front=b.foreground.map(poly=>{
   const part=patch(poly,.3*sx);part.ctx.drawImage(image,-part.x,-part.y);
   part.ctx.globalCompositeOperation='destination-in';part.ctx.drawImage(part.mask,0,0);return part;
  });
  if(b.waterFill){
   // Remove the painted wake and tug from their old berth. Neighboring water
   // supplies the clean harbor behind the travelling hull.
   const fill=patch(b.waterFill.outline,3.4*sx);
   // Keep wave crests and the far shoreline at their original pixel scale.
   // A scanline stretched across this patch creates conspicuous rectangular
   // seams as soon as the travelling tug uncovers its old seat.
   for(let row=0;row<fill.height;row++){
    const y=(fill.y+row)/sy,shift=87+54*smoothStep(clamp((y-188)/18,0,1));
    fill.ctx.drawImage(image,fill.x-shift*sx,fill.y+row,fill.width,1,0,row,fill.width,1);
   }
   fill.ctx.globalCompositeOperation='destination-in';fill.ctx.drawImage(fill.mask,0,0);
   base=motionCanvas(image.width,image.height);
   const clean=base.getContext('2d');clean.drawImage(image,0,0);clean.drawImage(fill.sheet,fill.x,fill.y);
  }
 }
 const water=preparePortWater(base,profile,seed);
 let band=null,background=canvas;
 if(boat){
  background=motionCanvas(image.width,image.height);
  const rows=boat.route.map(p=>p[1]),top=Math.max(0,Math.min(water?.y??Infinity,Math.floor((Math.min(...rows)-86)*sy)));
  const bottom=Math.min(image.height,Math.max(water?water.y+water.height:0,Math.ceil((Math.max(...rows)+48)*sy)));
  const strip=motionCanvas(image.width,bottom-top),wash=motionCanvas(image.width,bottom-top);
  band={top,strip,ctx:strip.getContext('2d'),wash,waterInk:wash.getContext('2d')};
 }
 return {water,base,canvas,g,sx,sy,regions,windows,boat,band,background,spindrift,translucent:profile.translucent,last:-1,weatherTick:-1};
}
function portWindowDarkness(lamp,time){
 const age=time+lamp.phase,cycle=Math.floor(age/lamp.period),t=age-cycle*lamp.period;
 // Each occupied room follows its own irregular schedule, including on replay.
 const schedule=seeded(lamp.seed+'/'+cycle);
 const start=1+schedule()*lamp.period*.55,duration=(.12+schedule()*.22)*lamp.period;
 return clamp(Math.min(t-start,start+duration-t)*3,0,1);
}
function animatePortHorizon(scene,time){
 const tick=Math.floor(time*(scene.boat||scene.water?24:12)+1e-7);
 if(scene.last===tick)return;
 scene.last=tick;
 const weatherTick=Math.floor(time*12+1e-7);
 if(weatherTick!==scene.weatherTick){
  scene.weatherTick=weatherTick;paintPortWeather(scene,weatherTick/12);
  if(scene.boat)scene.g.drawImage(scene.background,0,0);
 }
 if(scene.water)paintPortWater(scene.water,time);
 if(scene.band){
  const {ctx,strip,top}=scene.band;
  ctx.drawImage(scene.background,0,top,strip.width,strip.height,0,0,strip.width,strip.height);
  ctx.save();ctx.translate(0,-top);
  if(scene.water)ctx.drawImage(scene.water.sheet,scene.water.x,scene.water.y);
  paintHarborVessel(scene,time,ctx);ctx.restore();
  scene.g.drawImage(strip,0,top);
 }else if(scene.water){scene.g.drawImage(scene.water.sheet,scene.water.x,scene.water.y)}
}
function paintPortWeather(scene,time){
 const {sx,sy,base:image}=scene,g=scene.background.getContext('2d');
 if(!scene.translucent)g.drawImage(image,0,0);
 for(const {x,y,width,height,sheet,mask,ctx,kind,phase} of scene.regions){
  // Each strip is sampled from the original photograph. Stack mouths and the
  // base of each crown stay fixed as the material above them moves.
  ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,width,height);
  if(scene.translucent){g.clearRect(x,y,width,height);g.drawImage(image,x,y,width,height,x,y,width,height)}
  const step=Math.max(1,Math.round(sy*1.2));
  for(let row=0;row<height;row+=step){
   const f=row/height,wind=(1-f)**1.35,yy=(y+row)/sy,t=time+phase;
   let dx,dy=0;
   if(kind==='leaves')dx=wind*(1.05*Math.sin(t*1.35)+.51*Math.sin(t*2.7+f*4));
   else if(kind==='cloud'){dx=1.9*Math.sin(t*.14+yy*.014);dy=.8*Math.sin(t*.17+yy*.012)}
   else{dx=wind*(1.5*Math.sin(yy*.12+t*.64)+.85*Math.sin(t*.91));dy=wind*1.5*Math.sin(yy*.13+t*.75)}
   const count=Math.min(step,height-row);
   ctx.drawImage(image,x+dx*sx,y+row+dy*sy,width,count,0,row,width,count);
  }
  ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0);
  if(scene.translucent){g.globalCompositeOperation='destination-out';g.drawImage(mask,x,y);g.globalCompositeOperation='source-over'}
  g.drawImage(sheet,x,y);
 }
 for(const lamp of scene.water?.lamps||[]){
  const dark=portWindowDarkness(lamp,time);
  if(dark){g.globalAlpha=dark;g.drawImage(lamp.sheet,lamp.x,lamp.y);g.globalAlpha=1}
 }
 for(const lamp of scene.windows){
  const dark=portWindowDarkness(lamp,time);
  if(dark){g.fillStyle='rgba(15,23,29,'+(.78*dark)+')';g.fillRect(lamp.x,lamp.y,lamp.w,lamp.h)}
 }
 for(const {x,y,length,offset} of scene.spindrift){
  const f=((time+offset)%19)/19,drift=Math.sin(Math.PI*f)**2;
  if(drift<.05)continue;
  const cx=(x+length*f)*sx,cy=(y-.8*Math.sin(time*.7+offset))*sy;
  const glow=g.createLinearGradient(cx-16*sx,0,cx+16*sx,0);glow.addColorStop(0,'transparent');
  glow.addColorStop(.6,'rgba(235,224,200,'+.115*drift+')');glow.addColorStop(1,'transparent');
  g.fillStyle=glow;g.beginPath();g.ellipse(cx,cy,16*sx,sy*.65,-.023,0,Math.PI*2);g.fill();
 }
}
// Coordinates below use the source profile. Waterline depth above its horizon
// determines apparent size, including the wake's foreshortened wave fronts.
function harborVesselPose(b,time){
 const phase=((time/b.period+b.phase)%1+1)%1;
 if(phase>=b.crossing)return null;
 const u=phase/b.crossing,v=1-u,w=[v*v*v,3*v*v*u,3*v*u*u,u*u*u];
 const coord=k=>w.reduce((sum,weight,i)=>sum+weight*b.route[i][k],0);
 const x=coord(0),y=coord(1),size=b.scale*(y-b.horizon)/(b.anchor[1]-b.horizon);
 const slope=b.route.slice(1).reduce((sum,p,i)=>sum+[v*v,2*v*u,u*u][i]*(p[1]-b.route[i][1]),0)/
  b.route.slice(1).reduce((sum,p,i)=>sum+[v*v,2*v*u,u*u][i]*(p[0]-b.route[i][0]),0);
 return {x,y,size,slope};
}
function harborWaterline(b,pose,point){
 return [pose.x+(point[0]-b.anchor[0])*pose.size,pose.y+(point[1]-b.anchor[1])*pose.size];
}
function paintHarborWake(g,b,time,current){
 const present=current&&harborWaterline(b,current,b.stern),rate=3.5,now=Math.floor(time*rate);
 g.lineCap='round';
 for(let n=now-50;n<=now;n++){
  const born=n/rate,age=time-born,p=harborVesselPose(b,born);
  if(!p||age<0||age>14)continue;
  const previous=harborVesselPose(b,born-.25);
  if(!previous)continue;
  const stern=harborWaterline(b,p,b.stern),speed=Math.abs(p.x-previous.x)*4;
  const run=age*speed,spread=(2.1*p.size+.30*run),tail=Math.exp(-age/5.2),salt=Math.sin(n*9.47);
  if(present&&b.bowDirection*(stern[0]-present[0])>1)continue;
  for(const side of [-1,1]){
   // A wave packet remains in the water where the stern passed. Its
   // diverging crests age there even during an interval between vessels.
   const ripple=Math.sin(n*2.37+age*1.16+side),edge=side*spread*b.plane;
   const x=stern[0]-b.bowDirection*(age*.48+p.size*(1+.8*salt)),y=stern[1]+edge+p.slope*(x-stern[0]);
   const extent=(1.4+age*.78)*(1+.25*ripple)*p.size;
   g.strokeStyle='rgba(222,229,212,'+(.52*tail*(.7+.3*ripple))+')';g.lineWidth=(.52+.5*tail)*p.size;
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-b.bowDirection*extent*.6,y+side*.46*p.size,x-b.bowDirection*extent,y+side*(.5+.06*age)*p.size);g.stroke();
  }
  if(n%3===0&&age>.8&&age<10){
   // The transverse troughs cross the propeller stream. Most of each crest
   // stays the color of the water, with a short bright edge near the shoulder.
   const breadth=(3.8*p.size+.22*run)*b.plane,central=stern[0]-b.bowDirection*1.5*p.size;
   g.strokeStyle='rgba(38,60,55,'+(.24*tail)+')';g.lineWidth=p.size*(1.1+age*.03);
   g.beginPath();g.moveTo(central,stern[1]-breadth);
   g.quadraticCurveTo(central-b.bowDirection*(2+.22*age)*p.size,stern[1],central,stern[1]+breadth);g.stroke();
  }
  if(age<6){
   // Broken prop wash between the diverging shoulders, concentrated just
   // aft of the hull and progressively entrained in the surface.
   const alpha=.47*Math.exp(-age*.65),radius=p.size*(1.1+.23*age),y=stern[1]+p.size*(.72+salt*(.6+.35*age));
   g.fillStyle='rgba(204,219,202,'+alpha+')';g.beginPath();g.ellipse(stern[0],y,radius*(1.5+.25*salt),radius*.46,0,0,Math.PI*2);g.fill();
  }
 }
}
function paintHarborReflection(g,b,p,t,sx,sy,water){
 const {tile}=b,w=tile.width/sx,h=tile.height/sy,left=p.x+(tile.x/sx-b.anchor[0])*p.size;
 // Sample the hull and wheelhouse as short reflected strips. The broken
 // reflection emerges below the waterline and loses contrast with depth.
 if(water){
  const shadeX=(p.x-water.pw*water.survey.sun)/water.pw*2.1;
  g.save();g.translate(p.x,p.y+p.size);g.scale(p.size,p.size);
  g.transform(1,0,-shadeX,-.42,0,0);g.globalAlpha=.19;
  g.drawImage(b.shade,tile.x/sx-b.anchor[0],tile.y/sy-b.anchor[1],w,h);g.restore();
 }
 const maxRows=Math.ceil(h*.37);
 for(let row=0;row<maxRows;row++){
  const depth=row/maxRows,height=Math.max(.5,1-depth*.5),sourceY=(b.anchor[1]-tile.y/sy-row/.37)*sy;
  if(sourceY<0||sourceY>=tile.height||Math.sin(row*1.9+t*1.35)<-.65)continue;
  const drift=p.size*(.45+2.2*depth)*Math.sin(p.y*.08+row*1.37-t*2.2);
  g.globalAlpha=(1-depth)**1.3*(.22+.08*Math.sin(row*.94+t*1.6));
  g.drawImage(tile.sheet,0,sourceY,tile.width,Math.min(sy*1.7,tile.height-sourceY),left+drift,p.y+row*p.size,w*p.size,height*p.size);
 }
 g.globalAlpha=1;
 const a=harborWaterline(b,p,b.bow),z=harborWaterline(b,p,b.stern);
 g.strokeStyle='rgba(24,37,37,.45)';g.lineWidth=1.6*p.size;g.beginPath();g.moveTo(a[0],a[1]+p.size);
 g.quadraticCurveTo(p.x,p.y+2*p.size,z[0],z[1]+p.size);g.stroke();
 const dir=b.bowDirection;
 g.strokeStyle='rgba(226,226,205,.49)';g.lineWidth=.86*p.size;g.beginPath();g.moveTo(a[0]+dir*p.size,a[1]);
 g.quadraticCurveTo(a[0]+dir*p.size,a[1]+2*p.size,a[0]-dir*7*p.size,a[1]+2.5*p.size);g.stroke();
}
function paintHarborVessel(scene,time,g){
 const {boat:b,sx,sy,band}=scene,p=harborVesselPose(b,time),ink=band.waterInk;
 ink.clearRect(0,0,band.wash.width,band.wash.height);ink.save();ink.translate(0,-band.top);ink.scale(sx,sy);
 if(scene.surfaceFlight&&typeof paintHarborFlightShadow==='function')paintHarborFlightShadow(scene,time,ink);
 if(p)paintHarborReflection(ink,b,p,time,sx,sy,scene.water);
 paintHarborWake(ink,b,time,p);ink.restore();
 if(scene.water){
  const water=scene.water;ink.save();ink.globalCompositeOperation='destination-in';
  // The mask is a local crop; drawing it directly would leave unpainted
  // pixels beyond that rectangle. A clipping rectangle bounds the final blit.
  ink.drawImage(water.mask,water.x,water.y-band.top);ink.restore();
  g.save();g.beginPath();g.rect(water.x,water.y,water.width,water.height);g.clip();g.drawImage(band.wash,0,band.top);g.restore();
 }else g.drawImage(band.wash,0,band.top);
 if(!p)return;
 const {tile}=b,x=p.x*sx,y=p.y*sy;
 let heave=0,pitch=0;
 if(scene.water){
  const w=scene.water,bow=harborWaterline(b,p,b.bow),stern=harborWaterline(b,p,b.stern),f=[0,0,0],a=[0,0,0];
  portWaterWave(...bow,time,w.survey,w.pw*.5,w.phase,f);
  portWaterWave(...stern,time,w.survey,w.pw*.5,w.phase,a);
  // Optical offsets are intentionally attenuated over a rigid displacement
  // hull. Swell under both ends heaves it; their difference pitches the bow.
  heave=.11*(f[1]+a[1]);pitch=clamp((f[1]-a[1])*.24/(bow[0]-stern[0])+(f[2]+a[2])*.0012,-.014,.014);
 }
 g.save();g.translate(x,y+heave*sy);g.rotate(pitch);g.scale(p.size,p.size);
 g.drawImage(tile.sheet,tile.x-b.anchor[0]*sx,tile.y-b.anchor[1]*sy);
 if(b.stack){
  const [cx,cy]=b.stack;
  for(let i=0;i<8;i++){
   const age=(time*.25+i/8)%1,radius=(.9+6.2*age)*sx,px=(cx-b.anchor[0]+age*13)*sx,py=(cy-b.anchor[1]-age*15)*sy;
   const steam=g.createRadialGradient(px,py,0,px,py,radius);steam.addColorStop(0,'rgba(180,179,164,'+(.29*(1-age))+')');steam.addColorStop(1,'transparent');
   g.fillStyle=steam;g.fillRect(px-radius,py-radius,radius*2,radius*2);
  }
 }
 g.restore();
 // Only near-quay ironwork crosses the boat route. Distant rooflines and
 // vessels stay behind it; the original docked Ember ferry keeps its berth.
 for(const part of b.front||[])if(x+tile.width*p.size>part.x&&x-tile.width*p.size<part.x+part.width)g.drawImage(part.sheet,part.x,part.y);
}
