'use strict';
// Coordinates on the 1024-wide study of the existing 1560 × 878 terrace painting.
// Each polygon stops short of the boats, posts, handrails, coat and pump castings.
const juniperWaterSurfaces=[
 {kind:'spill',paths:[
  [[979,108],[1023,91],[1023,116],[968,139],[972,119]],
  [[812,133],[875,118],[881,121],[878,135],[811,148]],
  [[772,156],[885,136],[882,149],[807,167],[792,170]],
  [[807,170],[846,160],[836,180],[812,187],[797,178]],
  [[856,160],[881,155],[886,164],[859,169]],
  [[758,132],[772,121],[779,120],[771,147],[762,154]]]},
 {kind:'harbor',paths:[
  [[0,251],[226,244],[228,262],[197,277],[128,269],[48,255],[44,268],[0,275]],
  [[0,280],[43,269],[47,279],[35,303],[0,311]],
  [[0,349],[80,344],[188,353],[188,363],[2,430]],
  [[0,457],[39,441],[37,517],[0,543]],
  [[64,435],[166,397],[165,439],[65,492]],
  [[66,512],[151,464],[149,472],[67,531]]]},
 {kind:'runoff',paths:[
  [[470,346],[554,345],[553,354],[473,356]],
  [[457,362],[554,357],[554,370],[464,376]],
  [[462,386],[546,377],[548,388],[459,397]],
  [[464,410],[548,397],[545,408],[459,423]],
  [[463,434],[541,416],[540,426],[461,444]],
  [[452,452],[538,435],[537,441],[453,462]],
  [[478,498],[550,481],[552,492],[480,508]]]}
];
// Each stream begins at a photographed lip and lands on the next course.
// The shaded length and broken highlights accelerate downward together.
const juniperSpillLips=[
 [[765,129],[773,123],-3,24],[[779,123],[782,122],-3,25],
 [[818,135],[875,120],-6,16],[[779,155],[880,140],-7,18],
 [[815,169],[838,164],-6,17],[[981,110],[1022,93],-7,22]
];
// Two falls down the front of the casting. At this depth a 1 m fall spans
// about 108 study pixels. Keep the lip behind the tools and stop at the bench leg.
function pumpDrips(){
 const rng=seeded('Juniper Rest / bearing drain'),drops=[];
 for(const [x,count] of [[741,4],[753,5],[768,8],[778,5]]){
  for(let i=0;i<count;i++){
   const u=x+rng()*3-1.5,top=310+(u-733)*.12,sill=416+(u-733)*.15;
   drops.push({x:u,top,bottom:sill,drift:-rng()*2,delay:rng(),period:.68+rng()*.54,r:.44+rng()*.48});
   if(i%2===0)drops.push({x:u-2,top:sill+2,bottom:sill+30,drift:-1-rng()*3,delay:rng(),period:.59+rng()*.7,r:.36+rng()*.34});
  }
 }
 return drops;
}
function pumpDropPosition(d,seconds){
 const gravity=1060,fall=Math.sqrt(2*(d.bottom-d.top)/gravity);
 const age=(seconds+d.delay)%d.period;
 const t=Math.min(age,fall);
 return {x:d.x+d.drift*t/fall,y:Math.min(d.bottom,d.top+gravity*t*t/2),
  length:.45+gravity*t*.014,impact:age-fall};
}
function drawPumpDrips(patch,t){
 const {g,ratio,left,top,detail,el}=patch;
 g.clearRect(0,0,el.width,el.height);g.save();
 g.setTransform(ratio,0,0,ratio,-left*ratio,-top*ratio);
 g.lineCap='round';
 for(const d of detail){
  const {x,y,length,impact}=pumpDropPosition(d,t);
  if(impact<0){
   g.lineWidth=d.r*2;g.strokeStyle='rgba(44,37,26,.55)';
   g.beginPath();g.moveTo(x+.45,y-length);g.lineTo(x+.45,y);g.stroke();
   g.lineWidth=d.r*1.4;g.strokeStyle='rgba(248,250,227,.86)';
   g.beginPath();g.moveTo(x,y-length*.8);g.lineTo(x,y);g.stroke();
  }else if(impact<.24){
   const u=impact/.24;
   g.globalAlpha=(1-u)*.83;
   g.lineWidth=.85;g.strokeStyle='#fcf5dd';g.fillStyle='#fff9ed';
   g.beginPath();g.ellipse(x,y,.65+u*8,.28+u*1.55,.14,0,Math.PI*2);g.stroke();
   for(const dx of [-7,4,8]){
    const v=u*(1+Math.abs(dx)*.055);
    if(v>=1)continue;
    g.beginPath();g.arc(x+dx*v,y-4*v*(1-v)*d.r*(12-Math.abs(dx)),d.r*.88,0,Math.PI*2);g.fill();
   }
   g.globalAlpha=1;
  }
 }
 g.restore();
}
function terraceWaterDetail(surface){
 const rng=seeded('Juniper Rest water / '+surface.kind);
 if(surface.kind==='spill'){
  const streams=[];
  for(const [a,b,drift,depth] of juniperSpillLips){
   for(let x=a[0];x<=b[0];x+=1.4+rng()*2.9){
    const along=(x-a[0])/(b[0]-a[0]),y=a[1]+(b[1]-a[1])*along;
    streams.push({x,y,drift:drift*(.7+.6*rng()),depth:depth*(.86+.25*rng()),age:rng(),rate:1.15+rng()*.65,width:.45+rng()*1.3});
   }
  }
  return streams;
 }
 const glints=[];
 for(const [index,poly] of surface.paths.entries()){
  const xs=poly.map(pt=>pt[0]),ys=poly.map(pt=>pt[1]);
  const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
  for(let i=0;i<w*h/(surface.kind==='harbor'?68:28);i++)
   glints.push({x:x+rng()*w,y:y+rng()*h,size:1+rng()*(surface.kind==='harbor'?5:3),rate:.38+.45*rng(),age:rng(),group:index});
 }
 return glints;
}
function drawTerraceHighlights(patch,t){
 const {g,kind,left,top,ratio,mask,detail}=patch;
 g.save();g.setTransform(ratio,0,0,ratio,-left*ratio,-top*ratio);g.clip(mask);g.lineCap='round';
 if(kind==='spill'){
  for(const s of detail){
   const age=(s.age+t*s.rate)%1,head=age*age,tail=Math.max(0,head-.29);
   g.strokeStyle='rgba(238,250,244,'+(.17+.49*Math.sin(Math.PI*age))+')';g.lineWidth=s.width;
   g.beginPath();g.moveTo(s.x+s.drift*tail,s.y+s.depth*tail);g.lineTo(s.x+s.drift*head,s.y+s.depth*head);g.stroke();
   const burst=(age+.10)%1,cx=s.x+s.drift,cy=s.y+s.depth;
   if(burst<.32){
    const u=burst/.32;
    g.fillStyle='rgba(224,250,246,'+(1-u)*.69+')';
    g.beginPath();g.ellipse(cx-3*u,cy-10*u*(1-u),s.width*(1.5+u),.6+s.width*.27,0,0,Math.PI*2);g.fill();
   }
  }
 }else{
  const sea=kind==='harbor';
  for(const s of detail){
   const age=(s.age+t*s.rate)%1,life=Math.sin(Math.PI*age);
   const x=s.x+(age-.5)*(sea?10:5),y=s.y+age*(sea?2:2.8);
   const warmth=sea?.04:Math.exp(-Math.pow((x-505)/23,2));
   g.strokeStyle='rgba(244,'+Math.round(247-37*warmth)+','+Math.round(235-81*warmth)+','+(sea?.42:.56)*life*life+')';
   g.lineWidth=(sea?.55:.72)+.46*life;
   g.beginPath();g.moveTo(x-s.size*life,y+.32);g.quadraticCurveTo(x,y-.5,x+s.size*life,y);g.stroke();
  }
 }
 g.restore();
}
function terraceWaterPatch(surface,image){
 const points=surface.paths.flat(),left=Math.floor(Math.min(...points.map(p=>p[0]))),top=Math.floor(Math.min(...points.map(p=>p[1])));
 const width=Math.ceil(Math.max(...points.map(p=>p[0])))-left+1,height=Math.ceil(Math.max(...points.map(p=>p[1])))-top+1;
 const el=document.createElement('canvas'),g=el.getContext('2d',{willReadFrequently:true});
 const ratio=image.naturalWidth/1024,sourceHeight=image.naturalHeight/ratio;
 el.width=Math.ceil(width*ratio);el.height=Math.ceil(height*ratio);
 el.style.cssText='position:absolute;left:'+left/1024*100+'%;top:'+top/sourceHeight*100+'%;width:'+el.width/image.naturalWidth*100+'%;height:'+el.height/image.naturalHeight*100+'%';
 if(surface.kind==='drips')return {el,g,kind:surface.kind,ratio,left,top,width,height,detail:pumpDrips()};
 g.setTransform(ratio,0,0,ratio,-left*ratio,-top*ratio);
 const mask=new Path2D();
 for(const polygon of surface.paths){mask.moveTo(...polygon[0]);for(const pt of polygon.slice(1))mask.lineTo(...pt);mask.closePath()}
 g.fill(mask);const frame=g.getImageData(0,0,el.width,el.height);g.resetTransform();
 g.clearRect(0,0,el.width,el.height);
 g.drawImage(image,-left*ratio,-top*ratio);const photo=g.getImageData(0,0,el.width,el.height).data;
 const spans=[];
 for(let y=0;y<el.height;y++){
  let start=-1;
  for(let x=0;x<=el.width;x++){
   const visible=x<el.width&&frame.data[(y*el.width+x)*4+3]>0;
   if(visible&&start<0)start=x;
   if(!visible&&start>=0){spans.push([y,start,x]);start=-1}
  }
 }
 return {el,g,kind:surface.kind,frame,photo,spans,ratio,left,top,width,height,mask,detail:terraceWaterDetail(surface)};
}
const terraceWaterProfiles={
 spill:{row:.29,col:.048,speed:7.8,swell:3.1,dx:.58,dy:3.25,gain:.115},
 harbor:{row:.28,col:.022,speed:2.2,swell:.83,dx:2.8,dy:1.50,gain:.071},
 runoff:{row:.45,col:.022,speed:2.9,swell:.83,dx:1.3,dy:.70,gain:.068}
};
function paintTerraceWater(patch,t){
 const {el,g,kind,frame,photo,spans,ratio,left,top}=patch;
 const w=el.width,h=el.height,profile=terraceWaterProfiles[kind];
 for(const [row,start,end] of spans){
  const y=top+row/ratio;
  for(let x=start;x<end;){
   // Compute a wave for a short stretch of each scan line rather than resampling a whole viewport.
   const stop=Math.min(end,x+8),u=left+(x+stop)*.5/ratio;
   const wave=Math.sin(y*profile.row+u*profile.col-t*profile.speed);
   const swell=Math.sin(y*.09-u*.052-t*profile.swell);
   const dx=ratio*profile.dx*(wave+.30*swell),dy=ratio*profile.dy*wave;
   const sy=clamp(row+dy,0,h-1),j=Math.floor(sy),fy=sy-j;
   const gain=1+profile.gain*(wave+.20*swell);
   for(;x<stop;x++){
    const sx=clamp(x+dx,0,w-1),ix=Math.floor(sx),fx=sx-ix;
    const a=(j*w+ix)*4,b=a+(ix<w-1?4:0),stride=j<h-1?4*w:0,d=(row*w+x)*4;
    for(let k=0;k<3;k++){
     const hi=photo[a+k]+(photo[b+k]-photo[a+k])*fx,lo=photo[a+stride+k]+(photo[b+stride+k]-photo[a+stride+k])*fx;
     frame.data[d+k]=(hi+(lo-hi)*fy)*gain;
    }
   }
  }
 }
 g.putImageData(frame,0,0);
}
function openTerraceWater(camera,shade){
 openPaintedRoomMotion(camera,'juniper-pump',shade,drawTerraceWater);
}
function drawTerraceWater(s,dt){
 s.t+=dt;const frame=Math.floor(s.t*32);if(s.frame===frame)return;
 const image=Art.image('art/juniper-pump.webp');if(!image)return;s.frame=frame;
 if(!s.patches){
  const drips={kind:'drips',paths:[[[725,307],[782,455]]]};
  s.patches=[...juniperWaterSurfaces,drips].map(surface=>terraceWaterPatch(surface,image));
  for(const patch of s.patches)s.el.appendChild(patch.el);
 }
 const w=s.camera.clientWidth,h=s.camera.clientHeight,ratio=Math.max(w/image.naturalWidth,h/image.naturalHeight);
 if(w!==s.w||h!==s.h){
  const fullWidth=ratio*image.naturalWidth,fullHeight=ratio*image.naturalHeight;
  s.el.style.width=fullWidth+'px';s.el.style.height=fullHeight+'px';
  const scale=fullWidth/1024,left=(fullWidth-w)/(2*scale),top=(fullHeight-h)/(2*scale);
  s.visible=s.patches.filter(p=>p.left+p.width>left&&p.left<left+w/scale&&p.top+p.height>top&&p.top<top+h/scale);
  s.w=w;s.h=h;
 }
 const refraction=Math.floor(frame/2);
 for(const patch of s.visible){
  if(patch.kind==='drips'){drawPumpDrips(patch,frame/32);continue}
  if(patch.lastRefraction===refraction)continue;
  patch.lastRefraction=refraction;paintTerraceWater(patch,refraction/16);drawTerraceHighlights(patch,refraction/16);
 }
}
