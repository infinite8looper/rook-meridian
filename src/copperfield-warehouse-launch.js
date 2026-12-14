'use strict';
// Rasterize the small launch at painting resolution. Project the painted surface
// back onto the facets that the original camera could see, even around a bend.
const warehousePhotoScale=2.6;
// Observe older wake parcels from the current eye, never the ship's eye
// at emission. Keep height relative to the water for shadow projection.
function warehouseViewedTrack(time,lift){
 const track=copperfieldLaunchTrack(time);
 if(!lift)return track;
 const {stern}=track,[x,y,z]=harborParallax(lift,track.stern[2]);
 return {...track,stern:[stern[0]-x,stern[1],Math.max(1,stern[2]-z)],elevation:y};
}
function warehouseLaunchPose(time,w){
 return harborLoadedPose(warehouseViewedTrack(time,w.lift),time,w,.7,10.4,1);
}
function harborLoadedPose(track,time,w,back,front,beam){
 const {stern,right,forward,elevation=0}=track,mid=(back+front)*.5;
 if(stern[2]<18||elevation>stern[2]*.48)return null;
 function waterAt(side,along){
  const x=stern[0]+right[0]*side+forward[0]*along,z=stern[2]+right[2]*side+forward[2]*along;
  const u=520+515*x/z,v=148+515*(8+elevation)/z,s=[];
  portWaterWave(u,v,time,w.survey,520,w.phase,s);
  return .025*s[1]+copperfieldWakeElevation(w,u,v);
 }
 const aft=waterAt(0,back),fore=waterAt(0,front),port=waterAt(-beam,mid),starboard=waterAt(beam,mid);
 const fy=(fore-aft)/(front-back),ry=(starboard-port)/(2*beam);
 const head=V.unit([forward[0],fy,forward[2]]),up=V.unit(V.cross(head,[right[0],ry,right[2]]));
 return {elevation,stern:[stern[0],(aft+fore+port+starboard)*.25-mid*fy,stern[2]],axes:[V.cross(up,head),up,head]};
}
function warehouseProjection(mesh,pose,scale,mirror=false){
 return mesh.points.map(([s,h,a])=>{
  if(mirror)s=-s;
  const [r,u,f]=pose.axes,o=pose.stern;
  const x=o[0]+s*r[0]+h*u[0]+a*f[0],y=o[1]+s*r[1]+h*u[1]+a*f[1],z=o[2]+s*r[2]+h*u[2]+a*f[2];
  return [(520+515*x/z)*scale,(148+515*(8+(pose.elevation||0)-y)/z)*scale,z,h,x,y];
 });
}
function warehouseFrameBounds(projected){
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const [x,y] of projected){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}
 const left=Math.floor(minX)-1,top=Math.floor(minY)-1,width=Math.ceil(maxX)-left+2,height=Math.ceil(maxY)-top+2;
 return {left,top,width,height};
}
function warehouseRaster(projected,mesh,bounds,paint){
 const {left,top,width,height}=bounds,depth=new Float32Array(width*height).fill(Infinity);
 for(const face of mesh.faces){
  const ids=face.ids,A=projected[ids[0]];
  for(let j=1;j<ids.length-1;j++){
   const bi=ids[j],ci=ids[j+1],B=projected[bi],C=projected[ci];
   const bx=B[0]-A[0],by=B[1]-A[1],cx=C[0]-A[0],cy=C[1]-A[1],area=bx*cy-cx*by;
   if(area<=.001)continue;
   const x0=Math.floor(Math.min(A[0],B[0],C[0])),x1=Math.ceil(Math.max(A[0],B[0],C[0]));
   const y0=Math.floor(Math.min(A[1],B[1],C[1])),y1=Math.ceil(Math.max(A[1],B[1],C[1]));
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const dx=x+.5-A[0],dy=y+.5-A[1],b=(dx*cy-dy*cx)/area,c=(dy*bx-dx*by)/area,a=1-b-c;
    if(a<0||b<0||c<0||a*A[3]+b*B[3]+c*C[3]<0)continue;
    const i=(y-top)*width+(x-left),z=a*A[2]+b*B[2]+c*C[2];
    if(z>=depth[i])continue;
    depth[i]=z;
    if(paint)paint(i,face,ids[0],bi,ci,a,b,c);
   }
  }
 }
 return {left,top,width,height,depth};
}
function prepareWarehouseLaunch(image){
 const mesh=copperfieldLaunchMesh(),f=V.unit([.865,0,.502]),r=[f[2],0,-f[0]];
 const pose={stern:[14.3038,0,130.3797],axes:[r,[0,1,0],f]};
 return prepareHarborMesh(image,mesh,pose);
}
function prepareHarborMesh(image,mesh,pose){
 const original=warehouseProjection(mesh,pose,warehousePhotoScale),opposite=warehouseProjection(mesh,pose,warehousePhotoScale,true);
 const ref=warehouseRaster(original,mesh,warehouseFrameBounds(original),null),tile=motionCanvas(ref.width,ref.height),ctx=tile.getContext('2d');
 ctx.drawImage(image,-ref.left,-ref.top,1040*warehousePhotoScale,347*warehousePhotoScale);
 const colors=new Map(mesh.faces.map(face=>[face,face.ink.match(/\d+/g).map(Number)]));
 return {mesh,colors,original,opposite,ref,rgba:ctx.getImageData(0,0,ref.width,ref.height).data,sprite:motionCanvas(1,1)};
}
function warehouseLaunchFrame(launch,pose){
 const {mesh,original,opposite,ref,rgba,colors,sprite}=launch,points=warehouseProjection(mesh,pose,warehousePhotoScale);
 const bounds=warehouseFrameBounds(points),{width,height}=bounds;
 if(sprite.width!==width)sprite.width=width;
 if(sprite.height!==height)sprite.height=height;
 const ctx=sprite.getContext('2d'),pixels=ctx.createImageData(width,height),data=pixels.data;
 function paintedPixel(view,ai,bi,ci,a,b,c){
  const A=view[ai],B=view[bi],C=view[ci];
  const x=Math.floor(a*A[0]+b*B[0]+c*C[0])-ref.left,y=Math.floor(a*A[1]+b*B[1]+c*C[1])-ref.top;
  const ri=y*ref.width+x,z=a*A[2]+b*B[2]+c*C[2];
  return x>=0&&x<ref.width&&y>=0&&y<ref.height&&Math.abs(z-ref.depth[ri])<.26?4*ri:-1;
 }
 const frame=warehouseRaster(points,mesh,bounds,(i,face,ai,bi,ci,a,b,c)=>{
  let source=paintedPixel(original,ai,bi,ci,a,b,c),mix=.83;
  if(source<0){
   // The return pass exposes the opposite plated side and the matching row
   // of recessed panes. Borrow their sister panels' brushwork on the same
   // physical section, preserving the port-side lighting in the material.
   source=paintedPixel(opposite,ai,bi,ci,a,b,c);mix=.78;
  }
  const color=colors.get(face),dest=4*i;
  mix=face.paintWeight??mix;
  for(let k=0;k<3;k++)data[dest+k]=source>=0?color[k]*(1-mix)+rgba[source+k]*mix:color[k];
  data[dest+3]=255;
 });
 ctx.putImageData(pixels,0,0);
 return {...frame,points,sprite,elevation:pose.elevation};
}
function drawWarehouseLaunch(g,frame){
 const s=warehousePhotoScale;g.drawImage(frame.sprite,frame.left/s,frame.top/s,frame.width/s,frame.height/s);
}
function warehouseShadow(points,sun,elevation=0){
 const sx=(sun[0]-520)/(148-sun[1]),sz=515/(148-sun[1]),projected=[];
 for(const p of points){
  if(p[3]<0)continue;
  const x=p[4]-p[5]*sx,z=p[2]-p[5]*sz;
  if(z>1)projected.push([520+515*x/z,148+515*(8+elevation)/z]);
 }
 projected.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 function chain(list){
  const rim=[];
  for(const p of list){
   while(rim.length>=2){
    const a=rim.at(-2),b=rim.at(-1);
    if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0]))break;
    rim.pop();
   }
   rim.push(p);
  }
  rim.pop();return rim;
 }
 return chain(projected).concat(chain(projected.reverse()));
}
function warehouseBowPoint(track,side,aft){
 const spread=.14+1.58*Math.sqrt(aft/5.2),along=copperfieldLaunchLength+.20-aft;
 const x=track.stern[0]+side*spread*track.right[0]+along*track.forward[0];
 const z=track.stern[2]+side*spread*track.right[2]+along*track.forward[2];
 return [520+515*x/Math.max(1,z),148+515*(8+(track.elevation||0))/Math.max(1,z)];
}
// The rudder sends propeller wash towards the inside of a turn, pushing
// the stern out. A patch remembers the stern and helm at emission as the
// jet slows and mixes with the surrounding water.
function warehousePropellerPoint(track,age,lateral=0){
 const helm=Math.atan(track.curvature*copperfieldLaunchLength*.60);
 const load=warehousePropellerLoad(track);
 const travel=(1.20+1.8*load)*2.2*(-Math.expm1(-age/2.2));
 const aft=.22+travel*Math.cos(helm),side=lateral+travel*Math.sin(helm);
 const x=track.stern[0]-aft*track.forward[0]+side*track.right[0];
 const z=track.stern[2]-aft*track.forward[2]+side*track.right[2];
 return [520+515*x/Math.max(1,z),148+515*(8+(track.elevation||0))/Math.max(1,z)];
}
function warehousePropellerLoad(track){
 return clamp((track.speed/copperfieldLaunchSpeed)**2+2.4*track.acceleration,.15,1.2);
}
function warehouseShoulderStrength(track,side){
 const sternSlip=-.5*copperfieldLaunchLength*track.curvature*track.speed;
 return (track.speed/copperfieldLaunchSpeed)**2*(1+clamp(side*sternSlip*.45,-.40,.40));
}
function paintWarehousePropeller(g,time,lift){
 const rate=4,last=Math.floor(time*rate);
 for(let k=0;k<32;k++){
  const emitted=(last-k)/rate,age=time-emitted,track=warehouseViewedTrack(emitted,lift);
  const spread=.30+.21*age,load=warehousePropellerLoad(track);
  const fade=-Math.expm1(-age*5)*Math.exp(-age*.48)*smoothStep(clamp(8-age,0,1));
  for(const side of [-1,1]){
   const drift=Math.sin(emitted*3.1+side)*.30,offset=spread*(side*.65+drift);
   const a=warehousePropellerPoint(track,age,offset);
   const b=warehousePropellerPoint(track,age+.35,offset+side*.14);
   g.strokeStyle='rgba(219,215,194,'+(.55*load*fade)+')';
   g.lineWidth=(.55+.12*age)*130/track.stern[2];
   g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();
  }
 }
}
function paintWarehouseBrokenWater(g,time,lift){
 const track=warehouseViewedTrack(time,lift);
 g.save();g.lineCap='round';
 paintWarehousePropeller(g,time,lift);
 for(const side of [-1,1]){
  // A displacement launch moving at harbor speed has a narrow pressure curl
  // at the stem. The bright patches slide aft before they separate.
  for(let k=0;k<11;k++){
   const age=((k+time*1.7)%11+11)%11,aft=.06+age*.44;
   const a=warehouseBowPoint(track,side,aft),b=warehouseBowPoint(track,side,aft+.24+.10*Math.sin(k));
   g.strokeStyle='rgba(225,216,188,'+(.32*(track.speed/copperfieldLaunchSpeed)*Math.sin(Math.PI*age/11)**.7)+')';
   g.lineWidth=.37*130/track.stern[2];g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();
  }
  // Stable emission times leave persistent broken foam along earlier turns.
  const rate=3,latest=Math.floor(time*rate);
  for(let k=0;k<30;k++){
   const emitted=(latest-k)/rate,age=time-emitted,past=warehouseViewedTrack(emitted,lift);
   const a=warehouseWakeBank(past,side,age),b=warehouseWakeBank(warehouseViewedTrack(emitted-.20,lift),side,age+.20);
   const strength=(1-Math.exp(-age*3))*Math.exp(-age*.36)*(.55+.45*Math.sin(emitted*18+side));
   g.strokeStyle='rgba(222,213,187,'+(.36*strength*warehouseShoulderStrength(past,side))+')';
   g.lineWidth=.46*130/past.stern[2];g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();
  }
 }
 g.restore();
}
function paintWarehouseWater(g,frame,w,time){
 paintHarborMeshWater(g,frame,w,time);
 paintWarehouseBrokenWater(g,time,w.lift);
}
function paintHarborMeshWater(g,frame,w,time,roughness=0){
 const s=warehousePhotoScale,{sprite,left,top,width,height,depth}=frame;
 const hull=warehouseShadow(frame.points,w.survey.solarDisc,frame.elevation);
 g.save();g.fillStyle='rgba(26,31,36,.14)';g.beginPath();
 hull.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x,y));g.closePath();g.fill();
 // Each vertical reflection starts at its own wetted section. Small bands
 // move through the underlying wave field independently, including on turns.
 g.globalAlpha=.36;
 for(let x=0;x<width;x+=3){
  let foot=height-1;
  while(foot>=0&&!Number.isFinite(depth[foot*width+x]))foot--;
  if(foot<0)continue;
  const col=(left+x)/s,seam=(top+foot+1)/s,cw=Math.min(3,width-x);
  for(let y=foot;y>=0;y-=4){
   const rows=Math.min(4,y+1),distance=(foot-y)/s,v=seam+distance*.86,field=[];
   portWaterWave(col,v,time,w.survey,520,w.phase,field);
   sampleHarborWake(w,col*w.sx-w.x,v*w.sy-w.y,field);
   const dx=field[0]*Math.min(1,distance*.24)*(1+roughness);
   if(roughness)g.globalAlpha=.34*Math.exp(-distance*roughness/7);
   g.save();g.translate(col+dx,v);g.scale(1,-1);
   g.drawImage(sprite,x,y-rows+1,cw,rows,0,-rows*.86/s,(cw+.2)/s,rows*.86/s);g.restore();
  }
 }
 g.restore();
}
// Sweep short sections of the two shoulders through the shared optical/height
// field. Each section stays on the water where the stern actually emitted it.
function warehouseWakeBank(track,side,age){
 const r=track.right,o=track.stern,spread=side*(.92+.53*age);
 const x=o[0]+r[0]*spread,z=o[2]+r[2]*spread;
 return [520+515*x/Math.max(1,z),148+515*(8+(track.elevation||0))/Math.max(1,z)];
}
function addWarehouseWash(w,time){
 const wake=w.wake,left=w.x/w.sx,top=w.y/w.sy;
 const dx=w.width/(w.sx*wake.width),dy=w.height/(w.sy*wake.height);
 let previous=warehouseViewedTrack(time,w.lift);
 for(let age=.55;age<=12.2;age+=.55){
  const track=warehouseViewedTrack(time-age,w.lift),strength=.63*Math.exp(-age/4.8)*smoothStep(clamp((12.2-age)/2,0,1));
  for(const side of [-1,0,1]){
   const A=side?warehouseWakeBank(previous,side,age-.55):warehousePropellerPoint(previous,age-.55);
   const B=side?warehouseWakeBank(track,side,age):warehousePropellerPoint(track,age);
   const amplitude=side?warehouseShoulderStrength(track,side):-.50*warehousePropellerLoad(track);
   addHarborWashSegment(wake,A,B,age,strength*amplitude,left,top,dx,dy);
  }
  previous=track;
 }
}

function addHarborWashSegment(wake,A,B,age,power,left,top,dx,dy){
 const ax=(A[0]-left)/dx-.5,ay=(A[1]-top)/dy-.5,bx=(B[0]-left)/dx-.5,by=(B[1]-top)/dy-.5;
 const vx=bx-ax,vy=by-ay,len=Math.hypot(vx,vy);
 if(len<.001)return;
 const nx=-vy/len,ny=vx/len,falloff=.79+.028*age;
 for(let y=Math.max(0,Math.floor(Math.min(ay,by)-2));y<=Math.min(wake.height-1,Math.ceil(Math.max(ay,by)+2));y++){
  for(let x=Math.max(0,Math.floor(Math.min(ax,bx)-2));x<=Math.min(wake.width-1,Math.ceil(Math.max(ax,bx)+2));x++){
   const u=((x-ax)*vx+(y-ay)*vy)/(len*len);
   if(u<0||u>=1)continue;
   const v=((x-ax)*nx+(y-ay)*ny)/falloff,crest=power*Math.exp(-v*v);
   const i=y*wake.width+x,slope=-135*v*crest;
   wake.data[2*i]=clamp(wake.data[2*i]+Math.round(nx*slope),0,255);
   wake.data[2*i+1]=clamp(wake.data[2*i+1]+Math.round(ny*slope),0,255);
   if(wake.elevation)wake.elevation[i]+=.095*crest*(1-.6*v*v);
   wake.active=true;
  }
 }
}
