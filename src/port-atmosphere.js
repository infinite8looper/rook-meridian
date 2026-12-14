'use strict';
// Coordinates follow the paintings, before the aspect crop or the near apron.
// Polygons protect masts, seawalls, roofs, tree trunks and chimney outlets.
const portAtmospheres={
 'ember-rest':{size:[960,540],regions:[
  ['leaves',[[15,115],[37,97],[65,98],[98,123],[98,156],[75,170],[48,159],[18,150]]],
  ['leaves',[[222,209],[238,194],[263,192],[283,206],[285,222],[254,235],[227,229]]],
  ['leaves',[[0,196],[15,181],[44,190],[53,209],[27,236],[0,234]]]
 ],windows:[[626,142,5,3],[665,143,5,4],[684,143,7,4],[704,143,5,5],[731,153,4,4],[602,174,5,4],[635,175,4,4],[684,179,5,3],[83,249,5,5],[99,249,5,5]],
 boat:{outline:[[695,307],[708.7,307.2],[718,308.3],[718.3,295],[717.7,294.7],[719,293.4],[721.3,293.1],[721.4,282.2],[722.2,282.2],[722.4,293],[730,292.8],[730.6,285.8],[731.2,285.6],[730.8,292.8],[737.7,292.8],[737.7,289.8],[735.8,288.8],[736,288.1],[737.8,288.7],[738.1,284.6],[738.8,284.8],[739.1,287.2],[743,287.1],[743.3,287.8],[739.4,288.4],[739.5,292.7],[745.8,292.7],[746.3,290.4],[747.4,290.1],[748.9,291.7],[750.7,292.8],[760.6,293.2],[763.5,296],[761.6,296],[766.9,307.3],[768.1,307],[768.7,287.1],[769.4,286.9],[769.4,305.9],[774,305.4],[775.6,308],[778.6,308.4],[778.4,310.9],[776.7,312.3],[775.4,316.5],[773.7,317.3],[770.1,317.6],[732.3,317.3],[709.5,317.1],[701.1,316.5],[698.9,315.2],[697.5,312.6],[695.9,309.7]],
  waterline:[[695,307.6],[696.2,310.7],[698.9,315.2],[701.1,316.5],[709.5,317.1],[732.3,317.3],[770.1,317.6],[773.7,317.3],[775.4,316.5],[776.6,312.8],[778.4,310.6]],
  // The painted stern sits behind a mooring post. Neighboring hull spans
  // supply the hidden metal on the travelling sister ship.
  hiddenPlating:[702.4,707.9,708.6],
  anchor:[740,317.4],stern:[698.9,315.2],bow:[776.6,312.8],route:[[-150,334],[190,341],[650,363],[1090,389]],
  horizon:275,scale:.61,period:104,crossing:.69,bowDirection:1,plane:.29}},
 industrial:{size:[1040,347],regions:copperfieldFlues.map(flue=>['flue',flue.outline,flue]),
 windows:[[25,68,3,5],[38,80,3,5],[48,80,3,4],[63,82,3,4],[108,90,3,4],[127,89,3,4],[153,103,4,4],[166,103,4,4],[194,102,3,4],[398,101,4,4],[418,102,4,3],[442,167,3,3]],
 boat:{outline:[[686,218],[695,214],[701,213],[702,204],[704,202],[705,199],[706,201],[706,204],[711,204],[712,196],[716,193],[721,193],[721,179],[722,177],[723,193],[729,193],[733,194],[735,194],[735,183],[736,181.8],[743,181.8],[744,184],[744,201],[755,204],[755,209],[769,209],[771,213],[769,218],[757,222],[735,226],[715,228.5],[694,226],[688,223]],
  waterline:[[686.5,220],[689,225],[695,226.7],[707,228],[716,228.5],[725,228.1],[735,226.4],[748,224.4],[758,222.6],[766,220.3],[769,217.7]],
  anchor:[729,226.5],stern:[769,217.5],bow:[687,223],route:[[1140,210],[844,216],[232,238],[-114,249]],
  horizon:148,scale:.97,period:130,crossing:.72,bowDirection:-1,plane:.26,stack:[739,182],wakeRefraction:true,bowWave:true,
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
function prepareAtmosphere(image,profile,seed,continuousTraffic=false,quay=null,eisenmark=false){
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
 const regions=profile.regions.filter(([kind])=>kind!=='water').map(([kind,polygon,flue])=>{
  const phase=flue?.phaseKey?seeded(seed+flue.phaseKey)():rand();
  const region={...patch(polygon),kind,phase:phase*6.28};
  if(flue)region.flue=prepareCopperfieldFlue(region,flue,image,sx,sy);
  return region;
 });
 const windows=(profile.windows||[]).map(([x,y,width,height])=>({x:x*sx,y:y*sy,w:width*sx,h:height*sy,phase:rand()*45,period:22+rand()*49,seed:Math.floor(rand()*1e6)}));
 let boat=null,base=image;
 if(profile.boat){
  const b=profile.boat,tile=patch(b.outline),c=tile.ctx;
  c.drawImage(image,-tile.x,-tile.y);
  if(b.hiddenPlating){
   const [left,right,patchX]=b.hiddenPlating,width=(right-left)*sx;
   c.drawImage(image,patchX*sx,tile.y,width,tile.height,left*sx-tile.x,0,width,tile.height);
  }
  c.globalCompositeOperation='destination-in';c.drawImage(tile.mask,0,0);
  boat={...b,tile,mirror:prepareHarborMirror(b,tile,sx,sy),phase:rand()};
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
 let launch=null;
 if(quay&&continuousTraffic&&base!==image){
  // The repair is a feathered, transparent crop of the original 2172 × 724
  // painting. Restore its straight quay edge only once the moving hull is ready.
  base.getContext('2d').drawImage(quay,1116*image.width/2172,333*image.height/724,214*image.width/2172,55*image.height/724);
  const survey=profile.waterSurvey;
  profile={...profile,waterSurvey:{...survey,shore:survey.shore.filter(([x,y])=>!(x===576&&y===181||x===612&&y===180))}};
  launch=prepareWarehouseLaunch(image);
 }
 let barge=null;
 if(eisenmark&&base!==image){
  barge=prepareEisenmarkBarge(image,base,patch,sx,sy);
  profile=eisenmarkFairway(profile);
 }
 const water=preparePortWater(base,profile,seed,continuousTraffic);
 if(barge)water.barge=barge;
 if(launch)water.warehouseLaunch=true;
 if(water&&boat?.wakeRefraction)water.wake=prepareHarborWake(water,boat,continuousTraffic);
 let band=null,background=canvas;
 if(boat){
  background=motionCanvas(image.width,image.height);
  const rows=boat.route.map(p=>p[1]),top=Math.max(0,Math.min(water?.y??Infinity,Math.floor((Math.min(...rows)-112)*sy)));
  const bottom=Math.min(image.height,Math.max(water?water.y+water.height:0,Math.ceil((Math.max(...rows)+48)*sy)));
  const strip=motionCanvas(image.width,bottom-top),wash=motionCanvas(image.width,bottom-top);
  band={top,strip,ctx:strip.getContext('2d'),wash,waterInk:wash.getContext('2d')};
 }
 return {water,launch,base,canvas,g,sx,sy,regions,windows,boat,band,background,spindrift,translucent:profile.translucent,continuousTraffic,last:-1,weatherTick:-1};
}
function portWindowDarkness(lamp,time){
 const age=time+lamp.phase,cycle=Math.floor(age/lamp.period),t=age-cycle*lamp.period;
 // Each occupied room follows its own irregular schedule, including on replay.
 const schedule=seeded(lamp.seed+'/'+cycle);
 const start=1+schedule()*lamp.period*.55,duration=(.12+schedule()*.22)*lamp.period;
 return clamp(Math.min(t-start,start+duration-t)*3,0,1);
}
function animatePortHorizon(scene,time,viewport=null){
 const tick=scene.continuousTraffic?time:Math.floor(time*(scene.boat||scene.water?24:12)+1e-7);
 if(scene.last===tick&&scene.viewX===viewport?.[0]&&scene.viewWidth===viewport?.[2])return;
 scene.last=tick;
 scene.viewX=viewport?.[0];scene.viewWidth=viewport?.[2];
 const weatherTick=Math.floor(time*12+1e-7);
 if(weatherTick!==scene.weatherTick){
  scene.weatherTick=weatherTick;paintPortWeather(scene,weatherTick/12);
  if(scene.boat)scene.g.drawImage(scene.background,0,0);
 }
 if(scene.water)paintPortWater(scene.water,time,viewport);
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
 for(const region of scene.regions){
  const {x,y,width,height,sheet,mask,ctx,kind,phase}=region;
  if(region.flue){paintCopperfieldFlue(region,time);g.drawImage(sheet,x,y);continue}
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
function harborVesselPose(b,time,water){
 const phase=((time/b.period+b.phase)%1+1)%1;
 if(phase>=b.crossing)return null;
 const u=phase/b.crossing,v=1-u,w=[v*v*v,3*v*v*u,3*v*u*u,u*u*u];
 const coord=k=>w.reduce((sum,weight,i)=>sum+weight*b.route[i][k],0);
 const x=coord(0),y=coord(1),size=b.scale*(y-b.horizon)/(b.anchor[1]-b.horizon);
 const slope=b.route.slice(1).reduce((sum,p,i)=>sum+[v*v,2*v*u,u*u][i]*(p[1]-b.route[i][1]),0)/
  b.route.slice(1).reduce((sum,p,i)=>sum+[v*v,2*v*u,u*u][i]*(p[0]-b.route[i][0]),0);
 const p={x,y,size,slope,pitch:0,cos:1,sin:0};
 if(b.lift){
  const {route}=b.lift,profile=portAtmospheres[route.profile];
  const depth=route.focal*route.eye/(y-profile.waterSurvey.horizon);
  const eye=harborParallax(b.lift,depth);
  if(depth-eye[2]<10||eye[1]>(depth-eye[2])*.6)return null;
  const across=(x-profile.size[0]/2)*depth/route.focal;
  [p.x,p.y]=harborAirPhoto(route,V.sub([across,0,depth],eye));
  p.size*=depth/(depth-eye[2]);
 }
 if(water){
  const bow=harborWaterline(b,p,b.bow),stern=harborWaterline(b,p,b.stern),front=[],aft=[];
  portWaterWave(...bow,time,water.survey,water.pw*.5,water.phase,front);
  portWaterWave(...stern,time,water.survey,water.pw*.5,water.phase,aft);
  p.y+=.11*(front[1]+aft[1]);
  p.pitch=clamp((front[1]-aft[1])*.24/(bow[0]-stern[0])+(front[2]+aft[2])*.0012,-.014,.014);
  p.cos=Math.cos(p.pitch);p.sin=Math.sin(p.pitch);
 }
 return p;
}
function harborWaterline(b,pose,point){
 const x=(point[0]-b.anchor[0])*pose.size,y=(point[1]-b.anchor[1])*pose.size;
 return [pose.x+pose.cos*x-pose.sin*y,pose.y+pose.sin*x+pose.cos*y];
}
function harborHullDepth(b,x){
 const line=b.waterline;
 if(x<=line[0][0])return line[0][1];
 for(let j=1;j<line.length;j++){
  const [end,height]=line[j];
  if(x>end)continue;
  const [start,base]=line[j-1];
  return base+(height-base)*(x-start)/(end-start);
 }
 return line[line.length-1][1];
}
// The surveyed channel has no mean current. Measure speed through that water
// in projected hull lengths per second; bobbing at anchor creates no bow wash.
function harborBowContact(b,time,water){
 const pose=harborVesselPose(b,time,water),previous=harborVesselPose(b,time-.125);
 if(!pose||!previous)return null;
 const dir=b.bowDirection,length=Math.abs(b.bow[0]-b.stern[0]);
 const speed=8*(pose.x-previous.x)*dir/(length*pose.size);
 if(speed<=0)return null;
 const [x,y]=harborWaterline(b,pose,b.bow),wave=[0,0,0];
 portWaterWave(x,y,time,water.survey,water.pw*.5,water.phase,wave);
 const pressure=clamp(speed/.20,0,1.35);
 return {pose,x,y,dir,strength:pressure*clamp(.84+.30*wave[2],.45,1.18),run:length*(.11+.18*pressure)};
}
function harborBowShoulder(b,contact,aft){
 const {pose,dir}=contact,along=Math.max(0,aft-1.7);
 const x=contact.x+dir*(1.7-aft)*pose.size;
 const hullX=b.bow[0]-dir*along,keel=harborWaterline(b,pose,[hullX,harborHullDepth(b,hullX)]);
 const axis=contact.y+(x-contact.x)*pose.slope;
 const spread=Math.max(0,keel[1]-axis)+pose.size*b.plane*Math.sqrt(aft)*1.8;
 return {x,axis,spread};
}
// A piece of foam starts beside the shoulder that shed it. Carry a little
// of the vessel's momentum at birth, then let it drift out into the water.
function paintHarborBowFoam(g,b,time,water){
 const rate=4,last=Math.floor(time*rate);
 g.save();g.lineCap='round';
 // Small pieces of the pressure ridge break as incoming crests meet it. Its
 // shape follows the hull, while the patches of white travel along its face.
 const current=harborBowContact(b,time,water);
 if(current){
  const wave=[0,0,0],end=current.run*.82;
  for(let aft=.8;aft<end;aft+=1.5){
   const start=harborBowShoulder(b,current,aft),y=start.axis+start.spread;
   portWaterWave(start.x,y,time,water.survey,water.pw*.5,water.phase,wave);
   const ripple=.5+.5*Math.cos(aft*1.1-time*6+wave[1]*.5);
   const breaking=clamp((.41+.35*wave[2]+.6*ripple)*current.strength-.24,0,.85);
   const alpha=breaking*smoothStep(clamp((end-aft)/(end*.48),0,1));
   if(alpha<.04)continue;
   const next=harborBowShoulder(b,current,aft+1.5);
   g.strokeStyle='rgba(226,226,205,'+alpha+')';g.lineWidth=current.pose.size*(.65+.75*breaking);
   g.beginPath();g.moveTo(start.x,y);g.lineTo(next.x,next.axis+next.spread);g.stroke();
  }
 }
 for(let n=last-10;n<=last;n++){
  const born=n/rate,age=time-born,contact=harborBowContact(b,born,water);
  if(!contact)continue;
  const {pose,dir,strength,run}=contact,size=pose.size;
  const salt=Math.sin(n*7.59),along=run*(.18+.10*salt);
  const shoulder=harborBowShoulder(b,contact,along+1.7);
  const outward=1.4+(2.5+.7*salt)*age,entrained=1-Math.exp(-age*2);
  const x=shoulder.x+dir*size*2.6*entrained;
  const y=shoulder.axis+shoulder.spread+size*(outward*b.plane+.32*Math.sin(age*2.6+n));
  const fade=strength*Math.min(1,age*8)*Math.exp(-age*1.4)*Math.min(1,Math.max(0,2.5-age)*3);
  if(fade<=0)continue;
  const span=size*(1.1+age*2.3)*(.87+.13*salt);
  g.strokeStyle='rgba(225,224,200,'+Math.min(.72,.7*fade)+')';g.lineWidth=size*(.65+.22*entrained);
  g.beginPath();g.moveTo(x,y);
  g.quadraticCurveTo(x-dir*span*.35,y+size*.65,x-dir*span,y+size*(.4+.4*salt));g.stroke();
 }
 g.restore();
}
function prepareHarborMirror(b,tile,sx,sy){
 // Each column turns over where that section of the hull actually meets the
 // water. The high prow and the low belly have different reflection origins.
 const squeeze=.38,top=Math.floor(Math.min(...b.waterline.map(p=>p[1]))*sy)-1;
 const keel=Math.max(...b.waterline.map(p=>p[1]))*sy;
 const height=Math.ceil(keel-top+(keel-tile.y)*squeeze)+2;
 const sheet=motionCanvas(tile.width,height),g=sheet.getContext('2d');
 for(let col=0;col<sheet.width;col++){
  const seam=harborHullDepth(b,(col+tile.x+.5)/sx)*sy,length=seam-tile.y;
  g.setTransform(1,0,0,-squeeze,0,seam-top+squeeze*length);
  g.drawImage(tile.sheet,col,0,1,length,col,0,1,length);
 }
 const mirror={sheet,top:top/sy};
 if(b.wakeRefraction){
  // Leave room outside the painted silhouette for wave-displaced edges.
  // Premultiply once so filtering a thin rail against transparency keeps its color.
  const pad=Math.ceil(8*sx),bottom=Math.ceil(6*sy);
  const surface=motionCanvas(sheet.width+2*pad,sheet.height+bottom),ctx=surface.getContext('2d');
  ctx.drawImage(sheet,pad,0);
  const {width,height}=surface,pixels=ctx.getImageData(0,0,width,height).data;
  for(let i=0;i<pixels.length;i+=4){
   const a=pixels[i+3]/255;
   pixels[i]*=a;pixels[i+1]*=a;pixels[i+2]*=a;
  }
  const seam=Float32Array.from({length:width},(_,col)=>harborHullDepth(b,(tile.x-pad+col+.5)/sx)*sy-top);
  mirror.optics={surface,ctx,pixels,frame:ctx.createImageData(width,height),seam,pad};
 }
 return mirror;
}
// Project the hull away from the painted sun onto the horizontal water. Each
// silhouette point carries the image height of the water directly beneath it.
// Clip rays at the near edge of the water before perspective division: a low
// sun frequently sends an aircraft's whole shadow behind the quay camera.
function harborSolarOutline(vertices,sunX,sunY,horizon,bottom){
 const clipped=[];
 const rays=vertices.map(([x,y,foot])=>{
  const t=Math.max(0,foot-y)/(horizon-sunY);
  return [x-t*sunX,y-t*sunY,1-t];
 });
 let previous=rays.at(-1);
 for(const current of rays){
  const before=bottom*previous[2]-previous[1],after=bottom*current[2]-current[1];
  if((before>=0)!==(after>=0)){
   const t=before/(before-after);
   const w=previous[2]+t*(current[2]-previous[2]);
   clipped.push([(previous[0]+t*(current[0]-previous[0]))/w,bottom]);
  }
  if(after>=0)clipped.push([current[0]/current[2],current[1]/current[2]]);
  previous=current;
 }
 return clipped;
}
function paintHarborCastShadow(g,water,vertices){
 const {solarDisc:[sunX,sunY,radius],horizon}=water.survey,bottom=(water.y+water.height)/water.sy;
 // Sample the center and four edges of the disc. They meet along a grounded
 // hull and separate toward a mast top or a high wing.
 g.save();g.fillStyle='rgba(25,34,44,.037)';
 for(const [dx,dy] of [[0,0],[-1,0],[1,0],[0,-1],[0,1]]){
  const ring=harborSolarOutline(vertices,sunX+dx*radius,sunY+dy*radius,horizon,bottom);
  if(ring.length<3)continue;
  g.beginPath();ring.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x,y));g.closePath();g.fill();
 }
 g.restore();
}
function paintHarborWake(g,b,time,current,water){
 const present=current&&harborWaterline(b,current,b.stern),rate=3.5,now=Math.floor(time*rate);
 g.lineCap='round';
 for(let n=now-50;n<=now;n++){
  const born=n/rate,age=time-born,p=harborVesselPose(b,born,water);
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
function paintHarborHullMirror(g,b,p,t,sx,sy,water){
 const {sheet,top:sourceTop,optics}=b.mirror;
 const {surface,ctx,pixels,frame,seam,pad}=optics,{width,height,data}=frame;
 const left=(b.tile.x-pad)/sx-b.anchor[0],top=sourceTop-b.anchor[1];
 const step=Math.max(1,Math.round(2*sx)),first=[0,0,0],next=[0,0,0];
 // Each destination pixel lies in the pitched reflection, but its waves live
 // on the fixed harbor. Interpolate nearby samples in that receiving surface.
 function sample(col,row,field){
  const dx=(left+(col+.5)/sx)*p.size,dy=(top+(row+.5)/sy)*p.size;
  const x=p.x+p.cos*dx-p.sin*dy,y=p.y+p.sin*dx+p.cos*dy;
  portWaterWave(x,y,t,water.survey,water.pw*.5,water.phase,field);
  sampleHarborWake(water,x*sx-water.x,y*sy-water.y,field);
 }
 for(let row=0;row<height;row++){
  sample(0,row,first);
  for(let start=0;start<width;start+=step){
   const count=Math.min(step,width-start);sample(start+count,row,next);
   for(let j=0;j<count;j++){
    const col=start+j,i=4*(row*width+col),depth=(row+.5-seam[col])/sy;
    if(depth<0){data[i+3]=0;continue}
    const f=j/count,xWave=first[0]+f*(next[0]-first[0]),yWave=first[1]+f*(next[1]-first[1]);
    const slope=first[2]+f*(next[2]-first[2]);
    // A point touching its mirror has no optical separation. Distortion
    // increases away from each column's own curved contact edge.
    const distance=depth*p.size,spread=distance/(distance+4)/p.size;
    const u=col+sx*spread*(p.cos*xWave+p.sin*yWave);
    const v=row+sy*spread*(-p.sin*xWave+p.cos*yWave);
    const ix=Math.floor(u),iy=Math.floor(v);
    if(ix<0||iy<0||ix+1>=width||iy+1>=height){data[i+3]=0;continue}
    const k=4*(iy*width+ix),below=k+4*width,fx=u-ix,fy=v-iy;
    const upperLeft=(1-fx)*(1-fy),upperRight=fx*(1-fy),lowerLeft=(1-fx)*fy,lowerRight=fx*fy;
    const alpha=upperLeft*pixels[k+3]+upperRight*pixels[k+7]+lowerLeft*pixels[below+3]+lowerRight*pixels[below+7];
    if(alpha<1){data[i+3]=0;continue}
    const fade=clamp(1-depth*sy/sheet.height,.12,1);
    data[i+3]=alpha*(.16+.43*fade)*clamp(.73+.43*slope,.18,1);
    for(let ch=0;ch<3;ch++){
     const color=upperLeft*pixels[k+ch]+upperRight*pixels[k+4+ch]+lowerLeft*pixels[below+ch]+lowerRight*pixels[below+4+ch];
     data[i+ch]=color*255/alpha;
    }
   }
   first[0]=next[0];first[1]=next[1];first[2]=next[2];
  }
 }
 ctx.putImageData(frame,0,0);
 g.save();g.translate(p.x,p.y);g.rotate(p.pitch);g.scale(p.size,p.size);
 g.drawImage(surface,left,top,width/sx,height/sy);g.restore();
}
function paintHarborBroadsideMirror(g,b,p,t,sx,sy,water){
 const {tile,mirror}=b,left=tile.x/sx-b.anchor[0],top=mirror.top-b.anchor[1];
 const width=mirror.sheet.width/sx,height=mirror.sheet.height/sy;
 g.save();g.translate(p.x,p.y);g.rotate(p.pitch);g.scale(p.size,p.size);
 const field=[0,0,0],rows=mirror.sheet.height,step=Math.max(1,Math.round(.85*sy));
 for(let row=0;row<rows;row+=step){
  const y=top+row/sy,depth=row/rows;
  if(water)portWaterWave(p.x,p.y+y*p.size,t,water.survey,water.pw*.5,water.phase,field);
  const gain=clamp(.72+.41*field[2]+.16*Math.sin(row*1.9/sy+field[0]),.16,1);
  const drift=(field[0]+.7*field[2])*depth*.72;
  const h=Math.min(step,rows-row);
  g.globalAlpha=(.32-.23*depth)*gain;
  g.drawImage(mirror.sheet,0,row,mirror.sheet.width,h,left+drift,y,width,h/sy);
 }
 g.restore();
}
function paintHarborReflection(g,b,p,t,sx,sy,water){
 if(b.mirror.optics&&water)paintHarborHullMirror(g,b,p,t,sx,sy,water);
 else paintHarborBroadsideMirror(g,b,p,t,sx,sy,water);
 g.strokeStyle='rgba(24,37,37,.36)';g.lineWidth=p.size*.92;g.beginPath();
 b.waterline.forEach((point,i)=>{const [x,y]=harborWaterline(b,p,point);if(i)g.lineTo(x,y+.4*p.size);else g.moveTo(x,y+.4*p.size)});
 g.stroke();
 if(b.bowWave)return;
 const a=harborWaterline(b,p,b.bow),dir=b.bowDirection;
 g.strokeStyle='rgba(226,226,205,.49)';g.lineWidth=.86*p.size;g.beginPath();g.moveTo(a[0]+dir*p.size,a[1]);
 g.quadraticCurveTo(a[0]+dir*p.size,a[1]+2*p.size,a[0]-dir*7*p.size,a[1]+2.5*p.size);g.stroke();
}
function paintHarborVessel(scene,time,g){
 const {boat:b,sx,sy,band}=scene,p=harborVesselPose(b,time,scene.water),ink=band.waterInk;
 ink.clearRect(0,0,band.wash.width,band.wash.height);ink.save();ink.translate(0,-band.top);ink.scale(sx,sy);
 if(scene.water&&scene.pierViews)for(const pier of scene.pierViews)paintPierWater(ink,pier,scene.water,time);
 if(scene.surfaceFlight)paintHarborAircraftOnWater(scene,time,ink);
 const pose=scene.launch&&warehouseLaunchPose(time,scene.water);
 const launch=pose&&warehouseLaunchFrame(scene.launch,pose);
 if(launch)paintWarehouseWater(ink,launch,scene.water,time);
 const gauge=scene.continuousTraffic?copperfieldGaugePose(scene.water,time):null;
 if(gauge)paintCopperfieldGaugeWater(ink,scene.water,gauge,time);
 const w=scene.water,barge=w?.barge&&eisenmarkBargeFrame(w.barge,w,time);
 if(barge){
  paintHarborMeshWater(ink,barge,w,time,1);
  eisenmarkLampReflections(ink,barge,w,time);
 }
 if(w?.barge){eisenmarkBargeWash(w,time,ink);paintEisenmarkFoam(ink,time)}
 if(p&&scene.water){
  const vertices=b.outline.map(([x,y])=>{
   const point=harborWaterline(b,p,[x,y]),foot=harborWaterline(b,p,[x,harborHullDepth(b,x)]);
   return [point[0],point[1],foot[1]];
  });
  paintHarborCastShadow(ink,scene.water,vertices);
 }
 if(p)paintHarborReflection(ink,b,p,time,sx,sy,scene.water);
 if(b.bowWave&&scene.water)paintHarborBowFoam(ink,b,time,scene.water);
 paintHarborWake(ink,b,time,p,scene.water);ink.restore();
 if(scene.water){
  const water=scene.water;ink.save();ink.globalCompositeOperation='destination-in';
  // The mask is a local crop; drawing it directly would leave unpainted
  // pixels beyond that rectangle. A clipping rectangle bounds the final blit.
  ink.drawImage(water.mask,water.x,water.y-band.top);ink.restore();
  g.save();g.beginPath();g.rect(water.x,water.y,water.width,water.height);g.clip();g.drawImage(band.wash,0,band.top);g.restore();
 }else g.drawImage(band.wash,0,band.top);
 if(barge){
  g.save();g.scale(sx,sy);drawWarehouseLaunch(g,barge);g.restore();
  // The bollard and its post also obscure the barge when the tug is absent.
  const x=barge.left*sx/warehousePhotoScale,width=barge.width*sx/warehousePhotoScale;
  for(const part of b.front||[])if(x+width>part.x&&x<part.x+part.width)g.drawImage(part.sheet,part.x,part.y);
 }
 if(scene.pierViews?.length||launch){
  g.save();g.scale(sx,sy);
  // On the outbound leg the cabin passes behind the open lattice.
  // The launch clears the entire pier before crossing its depth plane.
  const depth=launch?pose.stern[2]+5.55*pose.axes[2][2]:-Infinity;
  let painted=false;
  for(const pier of scene.pierViews||[]){
   if(!painted&&depth>pier.range){drawWarehouseLaunch(g,launch);painted=true}
   drawHarborPier(g,pier,false,time);
  }
  if(launch&&!painted)drawWarehouseLaunch(g,launch);
  g.restore();
 }
 if(gauge){
  g.save();g.scale(sx,sy);paintCopperfieldGauge(g,gauge);g.restore();
 }
 if(b.stack)paintCopperfieldTugSteam(g,b,scene.water,time,sx,sy);
 if(!p)return;
 const {tile}=b,x=p.x*sx,y=p.y*sy;
 g.save();g.translate(x,y);g.rotate(p.pitch);g.scale(p.size,p.size);
 g.drawImage(tile.sheet,tile.x-b.anchor[0]*sx,tile.y-b.anchor[1]*sy);
 g.restore();
 // Only near-quay ironwork crosses the boat route. Distant rooflines and
 // vessels stay behind it; the original docked Ember ferry keeps its berth.
 for(const part of b.front||[])if(x+(tile.width+80*sx)*p.size>part.x&&x-tile.width*p.size<part.x+part.width)g.drawImage(part.sheet,part.x,part.y);
}
