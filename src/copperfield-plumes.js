'use strict';
// Registered to the 1040 × 347 harbor plate. Each lower edge follows the
// upper lip of the outlet, including the crowns of the two cooling towers.
const copperfieldFlues=[
 {mouth:[228,27],rise:5.1,drift:3.1,outline:[[227,26],[227,21],[224,16],[225,8],[232,0],[260,0],[250,12],[242,15],[236,17],[233,23],[230,26]]},
 {mouth:[337.5,31.4],rise:5.7,drift:6.8,outline:[[336,30.5],[335,25],[338,18],[345,13],[348,8],[359,2],[359,0],[389,0],[378,9],[369,14],[358,16],[351,22],[344,26],[339,30.5]]},
 {mouth:[540,61.3],rise:7.5,drift:8.5,outline:[[523.5,63],[524,52],[529,45],[535,37],[542,30],[545,21],[556,17],[568,19],[579,12],[595,6],[610,7],[623,14],[622,25],[613,32],[602,32],[590,38],[576,46],[564,54],[556,63],[547,61.4],[537,61],[529,61.5]]},
 {mouth:[587.5,72],rise:5.6,drift:7.1,outline:[[575,73],[575,68],[580,60],[586,52],[599,42],[611,36],[626,36],[640,41],[634,50],[622,53],[614,59],[604,64],[601,72.8],[595,72],[586,71.8],[579,72.1]]},
 // Eastern boiler bank, left of the overhead gantry. The two lower masks
 // stop above the metal caps. They meet in the steam above the pipes.
 {mouth:[692,82.5],rise:4.1,drift:4.8,phaseKey:'east-high',skyColumn:667,
  outline:[[691.1,82.15],[692.2,79.6],[694.5,76.8],[695.8,73.2],[700.2,70.3],[703.9,71.1],[704.8,66.4],[708.1,61.6],[711.7,60.4],[714.6,62.2],[716.3,65.5],[712.4,67.7],[709.6,72.5],[706.4,74.4],[701.5,75.9],[699.7,79],[695.6,80.4],[693.1,82.4]]},
 {mouth:[705.2,87.5],rise:4.5,drift:4.3,phaseKey:'east-low',skyColumn:666,
  outline:[[704.5,87.4],[704.6,84.1],[705.7,81.2],[706.9,78.6],[706.4,74.4],[709.6,72.5],[712.4,67.7],[716.3,65.5],[716.6,61.9],[720.4,62.8],[724.6,60.2],[729.2,56.2],[732.7,54],[734.9,55.4],[732.2,60],[727.4,62.7],[724.2,66.4],[722.3,71.2],[717.8,70.4],[714.4,74.2],[712.4,78.6],[709.4,81.8],[706.2,87.3]]}
];
// A periodic density field is transported with the air. It is sampled at two
// scales so lobes inside a wisp separate as the plume widens downstream.
let copperfieldVaporNoise;
function prepareVaporNoise(){
 if(copperfieldVaporNoise)return copperfieldVaporNoise;
 const rand=seeded('Copperfield vapor'),grid=Float32Array.from({length:128*128},()=>2*rand()-1);
 const noise=new Float32Array(128*128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  for(const cell of [4,8,16,32]){
   const ix=Math.floor(x/cell),iy=Math.floor(y/cell),n=128/cell,
    u=smoothStep(x/cell-ix),v=smoothStep(y/cell-iy),k=128*(iy%n);
   const a=grid[k+ix],b=grid[k+(ix+1)%n],k2=128*((iy+1)%n),c=grid[k2+ix],d=grid[k2+(ix+1)%n];
   noise[y*128+x]+=Math.sqrt(cell)/10*((a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v);
  }
 }
 return copperfieldVaporNoise=noise;
}
function plumeNoise(field,x,y){
 const ix=Math.floor(x),iy=Math.floor(y),a=x-ix,b=y-iy;
 const l=ix&127,r=(ix+1)&127,t=(iy&127)*128,d=((iy+1)&127)*128;
 return (field[t+l]*(1-a)+field[t+r]*a)*(1-b)+(field[d+l]*(1-a)+field[d+r]*a)*b;
}
function prepareCopperfieldFlue(region,flue,image,sx,sy){
 const {ctx,x,y,width:w,height:h}=region;
 ctx.drawImage(image,x,y,w,h,0,0,w,h);
 const photo=ctx.getImageData(0,0,w,h),frame=ctx.createImageData(w,h),rows=[];
 // The mask is read just once. Below the surveyed edge no sample can cross
 // the rim, even where the feather of the ordinary vegetation mask would.
 // Sample unobstructed sky at the same elevation once, to supply the
 // cooler color briefly exposed between billows. Below the lowest clear
 // horizon keep that last sky color instead of pulling the roofs upward.
 let sky,edgeWeight;
 if(flue.skyColumn!==undefined){
  edgeWeight=new Float32Array(w*h);
  const strip=motionCanvas(1,h),g=strip.getContext('2d');
  g.drawImage(image,Math.round(flue.skyColumn*sx),y,1,h,0,0,1,h);
  sky=g.getImageData(0,0,1,h).data;
 }
 const mask=region.mask.getContext('2d').getImageData(0,0,w,h).data;
 for(let j=0;j<h;j++){
  const yy=(y+j+.5)/sy,up=Math.max(0,flue.mouth[1]-yy);
  let first=w,last=-1;
  for(let i=0;i<w;i++){
   const k=(j*w+i)*4;
   if(mask[k+3]>0){
    const xx=(x+i+.5)/sx;
    let inside=false,edgeDistanceSq=Infinity;
    const outline=flue.outline;
    for(let a=outline.length-1,b=0;b<outline.length;a=b++){
     const [x0,y0]=outline[a],[x1,y1]=outline[b];
     if(edgeWeight){
      const dx=x1-x0,dy=y1-y0,lengthSq=dx*dx+dy*dy;
      const u=lengthSq?clamp(((xx-x0)*dx+(yy-y0)*dy)/lengthSq,0,1):0;
      edgeDistanceSq=Math.min(edgeDistanceSq,(xx-x0-u*dx)**2+(yy-y0-u*dy)**2);
     }
     if((y0>yy)!==(y1>yy)&&xx<(x1-x0)*(yy-y0)/(y1-y0)+x0)inside=!inside;
    }
    if(!inside)continue;
    if(edgeWeight)edgeWeight[j*w+i]=smoothStep(clamp(Math.sqrt(edgeDistanceSq)/2.6,0,1));
    frame.data[k+3]=mask[k+3];first=Math.min(first,i);last=i;
   }
  }
  // Flatten the bending streamline before transporting its density. Multiplying
  // the whole quay clock by a row-dependent wind would tear old clouds apart.
  const heightInWind=Math.min(up,24);
  const bend=.77*flue.drift/flue.rise*(heightInWind-heightInWind*heightInWind/48);
  rows.push({first,last,up,yy,bend,skyRow:Math.max(0,Math.min(j,Math.floor(71*sy-y))),grow:Math.min(1,up/15)});
 }
 return {flue,photo:photo.data,frame,rows,sky,edgeWeight,noise:prepareVaporNoise(),sx,sy};
}
function paintCopperfieldFlue(region,time){
 const {flue,photo,frame,rows,sky,edgeWeight,noise,sx,sy}=region.flue,rgba=frame.data,w=region.width,h=region.height;
 const t=time+region.phase,period=3.8,phase=t/period-Math.floor(t/period);
 const other=(phase+.5)%1,blend=Math.abs(2*phase-1);
 for(let j=0;j<h;j++){
  const {first,last,up,yy,bend,grow,skyRow}=rows[j];if(last<first)continue;
  // The outlet issues nearly vertically; the air picks up the crosswind
  // above the lip. Both source samples travel continuously up and right.
  const wind=flue.drift*(.23+.77*Math.min(1,up/24));
  const flow=period*.70*grow,drift=wind*flow*sx,lift=flue.rise*flow*sy;
  const ya=clamp(j+(phase-.5)*lift,0,h-1),yb=clamp(j+(other-.5)*lift,0,h-1);
  const ja=Math.floor(ya),jb=Math.floor(yb),fa=ya-ja,fb=yb-jb;
  const da=(phase-.5)*drift,db=(other-.5)*drift;
  for(let i=first;i<=last;i++){
   const k=4*(j*w+i);if(!rgba[k+3])continue;
   const xa=clamp(i-da,0,w-1),xb=clamp(i-db,0,w-1),ia=Math.floor(xa),ib=Math.floor(xb);
   const ka=4*(ja*w+ia),kb=4*(jb*w+ib);
   const ar=ia===w-1?0:4,br=ib===w-1?0:4,ad=ja===h-1?0:w*4,bd=jb===h-1?0:w*4;
   const ua=xa-ia,ub=xb-ib,xx=(region.x+i+.5)/sx;
   const density=plumeNoise(noise,xx+bend-flue.drift*t,yy+flue.rise*t)+.42*plumeNoise(noise,(xx+bend)*1.7-flue.drift*t*1.8,yy*1.7+flue.rise*t*1.53);
   const warm=clamp((photo[k]-photo[k+2]-4)/46,.05,1);
   const clear=sky?grow*.50*smoothStep(clamp((.12-density)*1.55,0,1)):0;
   for(let c=0;c<3;c++){
    // Fallback to the local paint at the upstream edge instead of pulling
    // dark chimney metal into a pale cloud.
    const a=rgba[ka+3]>100?(photo[ka+c]*(1-ua)+photo[ka+ar+c]*ua)*(1-fa)+(photo[ka+ad+c]*(1-ua)+photo[ka+ad+ar+c]*ua)*fa:photo[k+c];
    const b=rgba[kb+3]>100?(photo[kb+c]*(1-ub)+photo[kb+br+c]*ub)*(1-fb)+(photo[kb+bd+c]*(1-ub)+photo[kb+bd+br+c]*ub)*fb:photo[k+c];
    const steam=a+(b-a)*blend+density*warm*(c===2?20:c===1?29:34);
    if(edgeWeight){
     const mixed=steam+(sky[skyRow*4+c]-steam)*clear;
     rgba[k+c]=photo[k+c]+(mixed-photo[k+c])*edgeWeight[j*w+i];
    }else rgba[k+c]=steam;
   }
  }
 }
 region.ctx.putImageData(frame,0,0);
}
function copperfieldTugPuff(boat,water,birth,now){
 const age=now-birth,pose=harborVesselPose(boat,birth,water);
 if(!pose||age<0||age>=3.5)return null;
 const mouth=harborWaterline(boat,pose,boat.stack),noise=Math.sin(birth*2.37);
 return {x:mouth[0]+pose.size*(1.5*age+1.25*age*age),y:mouth[1]-pose.size*(4.3*age+.24*age*age),
  radius:pose.size*(.8+age*(1.25+.18*noise)),alpha:.28*(1-age/3.5)};
}
function paintCopperfieldTugSteam(g,boat,water,time,sx,sy){
 const last=Math.floor(time*4);
 g.save();g.scale(sx,sy);
 for(let n=last-13;n<=last;n++){
  const p=copperfieldTugPuff(boat,water,n/4,time);if(!p)continue;
  const steam=g.createRadialGradient(p.x,p.y,0,p.x,p.y,p.radius);
  steam.addColorStop(0,'rgba(180,179,164,'+p.alpha+')');steam.addColorStop(1,'transparent');
  g.fillStyle=steam;g.fillRect(p.x-p.radius,p.y-p.radius,p.radius*2,p.radius*2);
 }
 g.restore();
}
