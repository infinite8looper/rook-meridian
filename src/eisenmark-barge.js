'use strict';
// Eisenmark's open-frame freight lighter. All dimensions in quay metres.
// The fairway bends between the tied-up shipping and the near tug lane.
// The stern crosses the painting's station at 28 seconds in each passage.
function eisenmarkBargeTrack(time){
 const pass=Math.floor((time+8)/92),t=time-pass*92-28;
 const x=78.2-3.4*t;
 // Round both changes of course so the bow doesn't swing at a waypoint.
 const near=(x+32.6)/10,far=(x-111)/10;
 const z=53.25+6.07*(Math.log1p(Math.exp(near))-Math.log1p(Math.exp(far)));
 const slope=.607*(1/(1+Math.exp(-near))-1/(1+Math.exp(-far)));
 const forward=V.unit([-1,0,-slope]),right=[forward[2],0,-forward[0]];
 return {stern:[x,0,z],forward,right,pass};
}
function eisenmarkBargeMesh(){
 const points=[],faces=[];
 function point(x,y,z){points.push([x,y,z]);return points.length-1}
 // Outer spars and the mast project onto water or sky at some angles.
 // Preserve the dark iron on these narrow sections when sampling the art.
 let paintWeight;
 const face=(ids,ink)=>faces.push({ids,paintWeight,ink:'rgb('+ink.join(',')+')'});
 const rust=[80,58,44],iron=[50,43,39],edge=[112,91,70],rail=[58,50,45],shadow=[35,33,32],house=[84,71,55];
 function loft(sections,colors){
  for(let i=1;i<sections.length;i++){
   const a=sections[i-1],b=sections[i];
   for(let j=0;j<a.length;j++){
    const k=(j+1)%a.length;
    face([a[j],a[k],b[k],b[j]],colors[j%colors.length]);
   }
  }
  face(sections[0].slice().reverse(),colors[0]);face(sections.at(-1),colors[0]);
 }
 function beam(x,y,z,w,h,d,ink=rail,rise=0){
  loft([z,z+d].map((a,i)=>{
   const low=y+rise*i;
   return [point(x-w/2,low,a),point(x+w/2,low,a),point(x+w/2,low+h,a),point(x-w/2,low+h,a)];
  }),[shadow,ink,edge,ink]);
 }
 // Two shallow pontoons with a continuous rubbing rail, flared upper
 // plates and a rising foredeck. Leave the gap between the stems open.
 for(const side of [-1,1]){
  const sections=[[0,1.05,1.67],[.45,1.34,1.63],[2,1.4,1.57],[17,1.4,1.57],
   [22,1.37,1.61],[24,1.26,1.73],[25.35,1.1,1.82],[25.8,1.06,1.84]];
  loft(sections.map(([z,r,h])=>[[-r,h],[-r-.06,h-.16],[-r,h-.26],[-r*.91,.3],[-r*.82,-.28],
   [r*.82,-.28],[r*.91,.3],[r,h-.26],[r+.06,h-.16],[r,h]].map(([x,y])=>point(x+side*1.65,y,z))),
   [edge,shadow,rust,iron,shadow,iron,rust,shadow,edge,house]);
  paintWeight=.54;
  for(const a of [1,3,6,9,12,15,18,21,23])beam(side*3,.46,a,.2,1.22,.18,iron);
  for(const a of [.6,24.4]){
   beam(side*2.21,1.62,a,.28,.55,.31);
   beam(side*2.21,2.17,a-.04,.36,.1,.39,shadow);
  }
  // Split rubbing rail, spliced fender lines and recessed rubber rings.
  beam(side*3.08,1.28,1,.13,.12,21.45,shadow);
  for(const a of [2.1,7.6,13.6,20.4]){
   beam(side*3.14,1.05,a,.09,.64,.08,rail);
   const rim=(s,r)=>Array.from({length:12},(_,j)=>{
    const t=j*Math.PI/6;
    return point(side*s,.94+r*Math.cos(t),a+side*r*Math.sin(t));
   });
   const rings=[rim(3.01,.47),rim(3.24,.43),rim(3.24,.21),rim(3.02,.20)];
   for(let i=1;i<rings.length;i++)for(let j=0;j<12;j++){
    const k=(j+1)%12,b=rings[i-1],c=rings[i];
    face([b[j],b[k],c[k],c[j]],i===1&&j<3?edge:shadow);
   }
  }
  // Leave the bridge windows clear. The forward frames step down
  // toward the bow, with a handrail across the last open bay.
  for(let i=0;i<7;i++){
   const z=5.55+i*2.65,h=3.79-i*.045;
   paintWeight=i===0?.25:.54;
   beam(side*2.7,1.55,z,.21,h-1.55,.22,shadow);
   if(side===1)beam(0,h-.17,z,5.61,.17,.22,shadow);
   if(i<4)beam(side*2.7,i%2?h-.18:1.64,z,.11,.12,2.65,iron,i%2?1.82-h:h-1.87);
  }
  paintWeight=.45;
  beam(side*2.7,3.62,5.55,.24,.2,16.12,shadow,-.27);
  beam(side*2.74,2.5,5.55,.1,.09,9.64);
  beam(side*2.74,2.37,21.3,.1,.09,.37);
  beam(side*2.68,1.81,2,.07,.09,21.84,edge);
  for(const a of [4,8,12]){
   paintWeight=.71;
   beam(side*1.17,1.62,a,2.14,1.41,3.83,rust);
   paintWeight=.23;
   for(const offset of [.19,1.86,3.52])beam(side*2.28,1.65,a+offset,.08,1.39,.11,iron);
  }
  paintWeight=undefined;
 }
 beam(0,1.22,.24,5.6,.4,24.12,iron);
 // Wheelhouse, inset warm windows, roof overhang, mast and spreader.
 beam(-.34,1.61,15.24,4.31,1.61,6.8,house);
 const lights=[];
 paintWeight=.57;
 for(const side of [-1,1])for(let j=0;j<5;j++){
  const x=-.34+side*2.17,z=16.05+j*1.25;
  // Deep reveals, two stronger lamps and a shaded pane next to the door.
  beam(x,1.99,z,.12,1.14,1.08,iron);
  const lit=j===1||j===4;
  beam(x+side*.08,2.12,z+.12,.08,.87,.84,j===2?house:lit?[255,195,111]:[178,106,50]);
  beam(x+side*.085,2.6,z+.12,.08,.37,.84,lit?[255,234,152]:[210,147,71]);
  beam(x+side*.13,2.82,z+.12,.04,.04,.84,rail);
  if(lit)lights.push({side,index:point(x+side*.13,2.62,z+.54)});
 }
 for(let j=0;j<4;j++)beam(-1.96+j*1.03,2.23,22.03,.66,.69,.09,[150,104,60]);
 beam(-.34,3.22,15.02,4.76,.2,7.19,iron);
 beam(-.34,3.42,14.97,4.83,.07,7.3,edge);
 paintWeight=.22;
 beam(0,3.48,15.65,.16,2.41,.18);
 beam(0,4.96,15.65,1.55,.09,.16);
 beam(0,5.89,15.65,.24,.16,.22,[208,154,93]);
 beam(-.68,3.48,15.25,.2,.99,.23);
 beam(-.68,4.47,15.25,.28,.11,.29,shadow);
 return {points,faces,lights};
}
function eisenmarkFairway(profile){
 // Only this port clears the outline of the stationary hull from the shore.
 const survey=profile.waterSurvey;
 return {...profile,waterSurvey:{...survey,shortChop:true,shore:survey.shore.filter(([x])=>x<775||x>867)}};
}
function restoreBargeContrast(model){
 // A projected texel is filtered twice (surface atlas and final blit).
 // Restore local contrast once in model space, so the detail follows
 // the plating around the bend without sharpening the moving water.
 const {rgba,ref}=model,source=rgba.slice(),row=4*ref.width;
 for(let i=row+4;i<rgba.length-row-4;i+=4){
  if(!Number.isFinite(ref.depth[i/4]))continue;
  for(let k=i;k<i+3;k++){
   const average=(source[k-row]+source[k+row]+source[k-4]+source[k+4])*.25;
   rgba[k]+=clamp((source[k]-average)*1.3,-28,28);
  }
 }
}
function prepareEisenmarkBarge(image,base,patch,sx,sy){
 const {stern,forward,right}=eisenmarkBargeTrack(28);
 const model=prepareHarborMesh(image,eisenmarkBargeMesh(),{stern,axes:[right,[0,1,0],forward]});
 restoreBargeContrast(model);
 // Restore the strip of open channel behind the painted lighter. The
 // neighbouring wave field supplies unscaled water, including the old
 // reflection and the bright streak running astern toward the sunset.
 const fill=patch([[745,185],[775,180],[779,174],[787,173],[787,164],[811,164],[811,157],[820,157],
  [820,163],[841,163],[841,157],[846,157],[846,163],[856,163],[857,169],[865,170],[868,176],[912,170],[912,178],[867,185],
  [835,190],[829,206],[806,208],[803,195],[777,194]],3.9);
 fill.ctx.drawImage(image,fill.x-245*sx,fill.y+31*sy,fill.width,fill.height,0,0,fill.width,fill.height);
 // The open reach is cooler and darker than the distant side of the
 // channel. Match the haze gradient and light reflected from the sunrise.
 const pixels=fill.ctx.getImageData(0,0,fill.width,fill.height),rgba=pixels.data;
 for(let y=0;y<fill.height;y++)for(let x=0;x<fill.width;x++){
  const u=(x+fill.x)/sx,v=(y+fill.y)/sy,i=4*(y*fill.width+x);
  const haze=1-smoothStep(clamp((v-165)/32,0,1)),glare=smoothStep(clamp((u-828)/90,0,1));
  const light=haze*(.78+.22*clamp((u-775)/50,0,1));
  rgba[i]+=40*light+47*glare;rgba[i+1]+=34*light+32*glare;rgba[i+2]+=31*light+19*glare;
 }
 fill.ctx.putImageData(pixels,0,0);
 fill.ctx.globalCompositeOperation='destination-in';fill.ctx.drawImage(fill.mask,0,0);
 base.getContext('2d').drawImage(fill.sheet,fill.x,fill.y);
 return model;
}
function eisenmarkBargeFrame(model,w,time){
 const track=eisenmarkBargeTrack(time);
 const x=520+515*track.stern[0]/track.stern[2];
 if(x< -60||x>1180)return null;
 const pose=harborLoadedPose(track,time,w,1,24,2.6);
 const frame=warehouseLaunchFrame(model,pose);
 frame.lights=model.mesh.lights.filter(({side})=>side*V.dot(pose.axes[0],pose.stern)<0)
  .map(({index})=>frame.points[index]);
 return frame;
}
// Project each lamp below the water plane. The coloured streak breaks
// up at the same small crests and propeller swirls as the reflected hull.
function eisenmarkLampReflections(g,frame,w,time){
 const field=[];
 g.save();g.globalCompositeOperation='screen';g.fillStyle='#ff9c44';
 for(const [px,py,z,,,h] of frame.lights){
  const col=px/warehousePhotoScale,unit=515/z;
  const mirror=py/warehousePhotoScale+1.76*h*unit;
  for(let j=-12;j<=12;j++){
   const v=mirror+j*unit*.154;
   portWaterWave(col,v,time,w.survey,520,w.phase,field,true);
   sampleHarborWake(w,col*w.sx-w.x,v*w.sy-w.y,field);
   const x=col+.85*field[0],crest=clamp(.4+field[2]*.46+field[3],.08,1);
   const r=unit*(.21+.35*crest);
   g.globalAlpha=.46*crest*(1-Math.abs(j)/13);
   g.fillRect(x-r,v,r*2,.16*unit);
   g.fillRect(x-r*.42,v,r*.84,.11*unit);
  }
 }
 g.restore();
}
function bargeWaterPoint(track,side,along){
 const x=track.stern[0]+side*track.right[0]+along*track.forward[0];
 const z=track.stern[2]+side*track.right[2]+along*track.forward[2];
 return [520+515*x/z,148+4120/z];
}
// Water parcels stay where the hull passed. Each pontoon throws a bow
// shoulder and leaves its own fading propeller stream on the inside.
function eisenmarkBargeWash(w,time,g=null){
 const wake=w.wake,left=w.x/w.sx,top=w.y/w.sy;
 const dx=w.width/(w.sx*wake.width),dy=w.height/(w.sy*wake.height);
 let previous=eisenmarkBargeTrack(time);
 for(let i=1;i<=48;i++){
  const age=i*.25,track=eisenmarkBargeTrack(time-age);
  if(previous.pass!==track.pass)break;
  for(const side of [-1,1])for(const bow of [true,false]){
   const z=bow?25.55:0,r=bow?2.74:1.6,drift=bow?.74:.27;
   const a=bargeWaterPoint(previous,side*(r+drift*(age-.25)),z);
   const b=bargeWaterPoint(track,side*(r+drift*age),z);
   const strength=Math.exp(-age/(bow?3.8:5.1))*clamp(12-age,0,1);
   if(!g)addHarborWashSegment(wake,a,b,age,strength*(bow?.76:-.55),left,top,dx,dy);
   else{
    const fizz=.8+.17*Math.sin((time-age)*9+side);
    g.lineWidth=(bow?.76:1.49)*110/track.stern[2];
    g.strokeStyle='rgba(229,222,207,'+strength*fizz*(bow?.55:.62)+')';
    g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();
   }
  }
  previous=track;
 }
}
function paintEisenmarkFoam(g,time){
 // Birth times are fixed to the quay clock, so a patch of foam sheds
 // from the bow and recedes astern even during a turn or a slow frame.
 const current=eisenmarkBargeTrack(time),tick=Math.floor(time*24);
 if(current.stern[0]>192||current.stern[0]<-96)return;
 g.save();g.fillStyle='#fffbeb';
 for(let i=0;i<192;i++){
  const birth=tick-i,age=time-birth/24,track=eisenmarkBargeTrack(birth/24);
  if(track.pass!==current.pass)break;
  for(const side of [-1,1])for(const bow of [true,false]){
   const wave=birth*31.735+side*4+(bow?0:3);
   const spread=(bow?2.78+.72*age:1.45+.32*age)+(.16+.22*age)*Math.sin(wave);
   const [x,y]=bargeWaterPoint(track,spread*side,bow?25.55:0);
   const scale=105/track.stern[2],fade=1-age/8;
   g.globalAlpha=(bow?.68:1)*fade*fade*(.48+.23*Math.cos(wave*5.2));
   g.beginPath();g.ellipse(x,y+.28*Math.sin(wave*2),scale*(1.1+.4*Math.cos(wave*7)),scale*.39,-.08,0,2*Math.PI);g.fill();
  }
 }
 g.restore();
}
