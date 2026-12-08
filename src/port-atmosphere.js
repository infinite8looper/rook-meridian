'use strict';
// Coordinates follow the paintings, before the aspect crop or the near apron.
// Polygons protect masts, seawalls, roofs, tree trunks and chimney outlets.
const portAtmospheres={
 'ember-rest':{size:[960,540],regions:[
  ['leaves',[[15,115],[37,97],[65,98],[98,123],[98,156],[75,170],[48,159],[18,150]]],
  ['leaves',[[222,209],[238,194],[263,192],[283,206],[285,222],[254,235],[227,229]]],
  ['leaves',[[0,196],[15,181],[44,190],[53,209],[27,236],[0,234]]]
 ],windows:[[626,142,5,3],[665,143,5,4],[684,143,7,4],[704,143,5,5],[731,153,4,4],[602,174,5,4],[635,175,4,4],[684,179,5,3],[83,249,5,5],[99,249,5,5]],
 boat:{outline:[[713,302],[721,301],[723,296],[731,296],[732,290],[737,290],[737,295],[750,296],[753,303],[764,305],[765,309],[758,313],[723,313],[714,308]],anchor:[739,311],route:[[1003,294],[815,306],[519,328],[-43,352]],scale:.68,period:102}},
 industrial:{size:[1040,347],regions:[
  ['water',[[80,200],[209,190],[216,212],[306,209],[312,190],[528,173],[572,175],[578,190],[615,187],[621,173],[676,172],[680,182],[715,182],[765,179],[777,194],[871,194],[1008,179],[1039,184],[1039,211],[931,234],[920,277],[666,275],[447,252],[245,248],[82,229]]],
  ['smoke',[[222,31],[222,16],[230,6],[243,0],[261,0],[246,17],[231,29]]],
  ['smoke',[[332,30],[330,23],[338,13],[361,0],[392,0],[370,17],[345,24]]],
  ['smoke',[[540,63],[526,61],[527,49],[546,35],[573,15],[604,11],[618,24],[576,48],[554,61]]],
  ['smoke',[[583,72],[579,65],[590,54],[612,41],[639,43],[616,62],[598,72]]]
 ],windows:[[25,68,3,5],[38,80,3,5],[48,80,3,4],[63,82,3,4],[108,90,3,4],[127,89,3,4],[153,103,4,4],[166,103,4,4],[194,102,3,4],[398,101,4,4],[418,102,4,3],[442,167,3,3]],
 boat:{outline:[[691,216],[703,214],[706,204],[714,203],[714,194],[724,191],[730,193],[734,188],[738,188],[739,198],[750,198],[754,205],[767,212],[770,218],[763,224],[750,228],[720,229],[699,224]],anchor:[732,226],route:[[-38,203],[329,202],[707,230],[1080,243]],scale:.96,period:141,steam:true,waterFill:{outline:[[641,214],[680,203],[704,193],[712,182],[716,169],[729,171],[737,158],[760,151],[774,157],[770,168],[752,183],[755,195],[779,208],[785,224],[768,239],[753,250],[712,247],[687,233],[631,227]]}}},
 cloud:{size:[720,240],regions:[['cloud',[[0,0],[110,0],[147,41],[202,71],[227,112],[183,141],[85,143],[0,117]]],['cloud',[[2,158],[59,156],[135,168],[270,213],[329,239],[0,239]]]]},
 ice:{size:[720,240],regions:[],spindrift:[[207,144,103],[404,145,90],[551,180,121]],windows:[[517,140,1.7,1],[531,140,2,1]]},
 desert:{size:[720,240],regions:[],spindrift:[[239,177,115],[415,163,83],[119,194,97]],windows:[[692,137,2,2],[678,146,1.5,2]]},
 capital:{size:[400,133],regions:[['water',[[50,85],[129,84],[203,83],[290,85],[288,101],[255,106],[249,111],[152,110],[136,106],[109,108],[76,104],[51,101]]]],windows:[[27,69,1,1.4],[34,70,1.2,1.3],[57,67,1,1.3],[94,66,1,1],[172,69,1.4,1],[189,73,1,1],[240,71,1.3,1.3],[311,72,1,1]]},
 terran:{size:[400,133],regions:[['water',[[0,101],[33,93],[53,96],[85,96],[115,94],[152,94],[194,93],[227,92],[251,96],[288,93],[330,96],[366,95],[399,99],[399,133],[0,133]]]]},
 ocean:{size:[400,225],regions:[['water',[[0,174],[52,160],[89,153],[135,145],[208,136],[268,125],[316,115],[399,112],[399,225],[0,225]]],['smoke',[[112,99],[107,94],[90,91],[79,85],[82,80],[106,88],[119,95]]]]},
 volcanic:{size:[400,133],regions:[['smoke',[[334,55],[338,42],[343,26],[350,6],[375,0],[399,0],[399,15],[375,29],[355,45],[344,55]]]]}
};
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
 const regions=profile.regions.map(([kind,polygon])=>({...patch(polygon),kind,phase:rand()*6.28}));
 const windows=(profile.windows||[]).map(([x,y,width,height])=>({x:x*sx,y:y*sy,w:width*sx,h:height*sy,phase:rand()*45,period:22+rand()*49,seed:Math.floor(rand()*1e6)}));
 let boat=null,base=image;
 if(profile.boat){
  const b=profile.boat,tile=patch(b.outline),c=tile.ctx;
  c.drawImage(image,-tile.x,-tile.y);c.globalCompositeOperation='destination-in';c.drawImage(tile.mask,0,0);
  boat={...b,tile,phase:rand()};
  if(b.waterFill){
   // Remove the painted wake and tug from their old berth. Neighboring water
   // supplies the clean harbor behind the travelling hull.
   const fill=patch(b.waterFill.outline,3*sx);
   for(let row=0;row<fill.height;row++){
    const y=(fill.y+row)/sy;
    // Above the hull this narrow lane is clear of the moored ferries.
    // Farther down the frame the broad lane is all open water.
    const donor=623-101*smoothStep(clamp((y-173)/24,0,1));
    const span=47+85*smoothStep(clamp((y-176)/22,0,1));
    fill.ctx.drawImage(image,donor*sx,fill.y+row,span*sx,1,0,row,fill.width,1);
   }
   fill.ctx.globalCompositeOperation='destination-in';fill.ctx.drawImage(fill.mask,0,0);
   base=motionCanvas(image.width,image.height);
   const clean=base.getContext('2d');clean.drawImage(image,0,0);clean.drawImage(fill.sheet,fill.x,fill.y);
  }
 }
 let band=null,background=canvas;
 if(boat){
  background=motionCanvas(image.width,image.height);
  const rows=boat.route.map(p=>p[1]),top=Math.max(0,Math.floor((Math.min(...rows)-86)*sy));
  const bottom=Math.min(image.height,Math.ceil((Math.max(...rows)+24)*sy));
  const strip=motionCanvas(image.width,bottom-top);band={top,strip,ctx:strip.getContext('2d')};
 }
 return {base,canvas,g,sx,sy,regions,windows,boat,band,background,spindrift,translucent:profile.translucent,last:-1,weatherTick:-1};
}
function portWindowDarkness(lamp,time){
 const age=time+lamp.phase,cycle=Math.floor(age/lamp.period),t=age-cycle*lamp.period;
 // Each occupied room follows its own irregular schedule, including on replay.
 const schedule=seeded(lamp.seed+'/'+cycle);
 const start=1+schedule()*lamp.period*.55,duration=(.12+schedule()*.22)*lamp.period;
 return clamp(Math.min(t-start,start+duration-t)*3,0,1);
}
function animatePortHorizon(scene,time){
 const tick=Math.floor(time*(scene.boat?24:12)+1e-7);
 if(scene.last===tick)return;
 scene.last=tick;
 const weatherTick=Math.floor(time*12+1e-7);
 if(weatherTick!==scene.weatherTick){
  scene.weatherTick=weatherTick;paintPortWeather(scene,time);
  if(scene.boat)scene.g.drawImage(scene.background,0,0);
 }
 if(scene.band){
  const {ctx,strip,top}=scene.band;
  ctx.drawImage(scene.background,0,top,strip.width,strip.height,0,0,strip.width,strip.height);
  ctx.save();ctx.translate(0,-top);paintHarborVessel(scene,time,ctx);ctx.restore();
  scene.g.drawImage(strip,0,top);
 }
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
   if(kind==='water')dx=.65*Math.sin(yy*.53-t*1.3)+.4*Math.sin(yy*.17+t*.72);
   else if(kind==='leaves')dx=wind*(1.05*Math.sin(t*1.35)+.51*Math.sin(t*2.7+f*4));
   else if(kind==='cloud'){dx=1.9*Math.sin(t*.14+yy*.014);dy=.8*Math.sin(t*.17+yy*.012)}
   else{dx=wind*(1.5*Math.sin(yy*.12+t*.64)+.85*Math.sin(t*.91));dy=wind*1.5*Math.sin(yy*.13+t*.75)}
   const count=Math.min(step,height-row);
   ctx.drawImage(image,x+dx*sx,y+row+dy*sy,width,count,0,row,width,count);
  }
  ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0);
  if(scene.translucent){g.globalCompositeOperation='destination-out';g.drawImage(mask,x,y);g.globalCompositeOperation='source-over'}
  g.drawImage(sheet,x,y);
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
function paintHarborVessel(scene,time,g){
 const {boat:b,sx,sy}=scene;
  const phase=(time/b.period+b.phase)%1;
  if(phase<.39||phase>=.56&&phase<.95){
   const outbound=phase<.39,progress=smoothStep((outbound?phase:phase-.56)/.39),u=outbound?progress:1-progress;
   // A cubic path gives a continuous turn across the harbor. Both ends lie
   // beyond the edge of the painting so vessels can wait at the next quay.
   const weights=[(1-u)**3,3*u*(1-u)**2,3*u*u*(1-u),u**3];
   const coordinate=k=>b.route.reduce((sum,point,i)=>sum+point[k]*weights[i],0);
   const x=coordinate(0)*sx,y=coordinate(1)*sy;
   const size=b.scale*(.75+u*.5),{tile}=b,direction=Math.sign(b.route[3][0]-b.route[0][0])*(outbound?1:-1);
   g.save();g.translate(x,y);g.scale(direction*size,size);
   g.strokeStyle='rgba(226,220,191,.44)';g.lineWidth=sy*.75;g.beginPath();
   g.moveTo(-48*sx,3.4*sy);g.quadraticCurveTo(-26*sx,sy,-10*sx,0);g.stroke();
   const left=tile.x-b.anchor[0]*sx,top=tile.y-b.anchor[1]*sy;
   g.save();g.scale(1,-.24);g.globalAlpha=.21;g.drawImage(tile.sheet,left,top);g.restore();
   g.drawImage(tile.sheet,left,top+Math.sin(time*1.25)*sy*.26);
   if(b.steam){
    for(let i=0;i<6;i++){
     const age=(time*.33+i/6)%1,radius=(1.6+7.2*age)*sx;
     const px=(4-age*13+Math.sin(time*.6+age*3)*age*2)*sx,py=(-37-age*18)*sy;
     const haze=g.createRadialGradient(px,py,0,px,py,radius);
     haze.addColorStop(0,'rgba(198,193,178,'+(.35*(1-age))+')');haze.addColorStop(1,'transparent');
     g.fillStyle=haze;g.fillRect(px-radius,py-radius,2*radius,2*radius);
    }
   }
   g.restore();
  }
}
