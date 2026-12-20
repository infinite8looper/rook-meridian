// Depth-buffered opaque geometry for the Canvas receiving-deck camera.
// A single wall can run behind the ship and in front of its far wing at the same time.
// Vertices with the same joint influence share one matrix in software playback.
class DeckJointSkin {
 constructor(mesh){
  this.rest=mesh;this.p=Float32Array.from(mesh.p);this.n=Float32Array.from(mesh.n);
  // A single hand pose uses the same position and normal deltas as the GPU.
  if(mesh.poseShape){
   this.bands=[];
   this.speech=Array.from({length:mesh.p.length/3},(_,i)=>i*3);
   return;
  }
  const bands=new Map();
  for(let i=0;i<mesh.p.length;i+=3){
   const y=mesh.p[i+1],z=mesh.p[i+2];
   if(mesh.shoulderSleeve){
    const t=clamp((y-shoulderStart)/(shoulderEnd-shoulderStart),0,1);
    if(t===0)continue;
    const key=t===1?'seam':y;
    if(!bands.has(key))bands.set(key,{weight:t*t*(3-2*t),gy:6*t*(1-t)/(shoulderEnd-shoulderStart),gz:0,indices:[]});
    bands.get(key).indices.push(i);continue;
   }
   if(y>=jawHeight||(mesh.faceFit&&mesh.e[i/3]===-10))continue;
   const f=clamp((z-jawBack)/(jawFront-jawBack),0,1);
   const roof=jawHeight+(chinHeight-jawHeight)*f*f*(3-2*f),span=roof-collarHeight;
   const t=clamp((y-collarHeight)/span,0,1);if(t===1)continue;
   const dz=(chinHeight-jawHeight)*6*f*(1-f)/(jawFront-jawBack),dy=-6*t*(1-t)/span;
   const key=t===0?'base':y+'/'+z;
   if(!bands.has(key))bands.set(key,{weight:1-t*t*(3-2*t),gy:dy,gz:-t*dz*dy,indices:[]});
   bands.get(key).indices.push(i);
  }
  this.bands=Array.from(bands.values());
  if(mesh.speechShape){
   this.speech=[];
   for(let j=0;j<mesh.speechShape.length;j+=6){
    if(mesh.speechShape.slice(j,j+6).some(v=>v!==0))this.speech.push(j/2);
   }
  }else if(mesh.speechSeam){
   this.lip=[];
   for(let i=0;i<mesh.p.length;i+=3){
    const w=crewJawWeight(mesh.p[i],mesh.p[i+1],mesh.p[i+2],mesh.e[i/3]);
    if(w>0)this.lip.push([i,w]);
   }
  }
 }
 pose(rotation,jaw=0,performance=null){
  if(!performance&&!this.usedPerformance&&this.previous&&this.lastJaw===jaw&&rotation.every((v,i)=>v===this.previous[i]))return this;
  if(this.lastJaw&&this.lip)for(const [i] of this.lip){
   this.p[i+1]=this.rest.p[i+1];this.p[i+2]=this.rest.p[i+2];
  }
  if(this.usedPerformance)for(const a of this.facePose.active){
   const i=a/2;
   for(let k=0;k<3;k++){this.p[i+k]=this.rest.p[i+k];this.n[i+k]=this.rest.n[i+k]}
  }
  if(this.lastJaw&&this.speech&&!this.usedPerformance)for(const i of this.speech)for(let k=0;k<3;k++){
   this.p[i+k]=this.rest.p[i+k];this.n[i+k]=this.rest.n[i+k];
  }
  this.previous=rotation.slice();
  for(const {weight,gy,gz,indices} of this.bands){
   const qx=rotation[0]*weight,qy=rotation[1]*weight,qz=rotation[2]*weight,qw=1+(rotation[3]-1)*weight;
   const k=2/(qx*qx+qy*qy+qz*qz+qw*qw);
   const xx=1-k*(qy*qy+qz*qz),xy=k*(qx*qy-qw*qz),xz=k*(qx*qz+qw*qy);
   const yx=k*(qx*qy+qw*qz),yy=1-k*(qx*qx+qz*qz),yz=k*(qy*qz-qw*qx);
   const zx=k*(qx*qz-qw*qy),zy=k*(qy*qz+qw*qx),zz=1-k*(qx*qx+qy*qy);
   const wx=k*rotation[0],wy=k*rotation[1],wz=k*rotation[2];
   const points=this.rest.p,normals=this.rest.n;
   for(const i of indices){
    const x=points[i],y=points[i+1],z=points[i+2];
    this.p[i]=xx*x+xy*y+xz*z;this.p[i+1]=yx*x+yy*y+yz*z;this.p[i+2]=zx*x+zy*y+zz*z;
    // Cofactor of the height-dependent bend, then the ring rotation.
    const dx=wy*z-wz*y,dy=wz*x-wx*z,dz=wx*y-wy*x;
    const det=1+gy*dy+gz*dz,dot=dx*normals[i]+dy*normals[i+1]+dz*normals[i+2];
    const nx=det*normals[i],ny=det*normals[i+1]-gy*dot,nz=det*normals[i+2]-gz*dot;
    const inv=1/Math.sqrt(nx*nx+ny*ny+nz*nz||1);
    this.n[i]=(xx*nx+xy*ny+xz*nz)*inv;this.n[i+1]=(yx*nx+yy*ny+yz*nz)*inv;this.n[i+2]=(zx*nx+zy*ny+zz*nz)*inv;
   }
  }
  if(performance){
   this.facePose??=new SenetFacePose(this.rest);
   const delta=this.facePose.sample(performance);
   for(const a of this.facePose.active){
    const i=a/2;
    for(let k=0;k<3;k++){this.p[i+k]+=delta[a+k];this.n[i+k]+=delta[a+3+k]}
    const length=Math.hypot(this.n[i],this.n[i+1],this.n[i+2])||1;
    for(let k=0;k<3;k++)this.n[i+k]/=length;
   }
  }else if(jaw&&this.speech){
   const d=this.rest.poseShape||this.rest.speechShape;
   for(const i of this.speech){
    const a=i*2;
    for(let k=0;k<3;k++){this.p[i+k]+=jaw*d[a+k];this.n[i+k]+=jaw*d[a+3+k]}
    const length=Math.hypot(this.n[i],this.n[i+1],this.n[i+2])||1;
    for(let k=0;k<3;k++)this.n[i+k]/=length;
   }
  }
  if(jaw&&this.lip)for(const [i,w] of this.lip){
   this.p[i+1]-=.012*jaw*w;this.p[i+2]-=.003*jaw*w;
  }
  this.usedPerformance=!!performance;this.lastJaw=jaw;return this;
 }
}
// Nearby fittings often fill the entire camera while the far side of the
// hangar is still submitted. Test small contiguous parts before lighting
// their vertices. Bounds enclose every pose of the articulated neck.
const deckBlockSize=64*9;
function deckBlockBounds(positions,flexible,sleeve=false){
 const blocks=[];
 for(let at=0;at<positions.length;at+=deckBlockSize){
  let xmin=Infinity,ymin=Infinity,zmin=Infinity,xmax=-Infinity,ymax=-Infinity,zmax=-Infinity;
  const end=Math.min(positions.length,at+deckBlockSize);
  for(let i=at;i<end;i+=3){
   const x=positions[i],y=positions[i+1],z=positions[i+2];
   if(flexible&&(sleeve?y>shoulderStart:y<jawHeight)){
    const r=Math.hypot(x,y,z);
    xmin=Math.min(xmin,-r);ymin=Math.min(ymin,-r);zmin=Math.min(zmin,-r);
    xmax=Math.max(xmax,r);ymax=Math.max(ymax,r);zmax=Math.max(zmax,r);
   }else{
    xmin=Math.min(xmin,x);ymin=Math.min(ymin,y);zmin=Math.min(zmin,z);
    xmax=Math.max(xmax,x);ymax=Math.max(ymax,y);zmax=Math.max(zmax,z);
   }
  }
  blocks.push([(xmin+xmax)/2,(ymin+ymax)/2,(zmin+zmax)/2,(xmax-xmin)/2,(ymax-ymin)/2,(zmax-zmin)/2]);
 }
 return blocks;
}
function deckClipPlanes(matrix,offset,lensX,lensY,near){
 const [x,y,z]=matrix,planes=[];
 function plane(a,b,c,d){planes.push([a,b,c,d,Math.abs(a),Math.abs(b),Math.abs(c)])}
 plane(...z,offset[2]-near);
 for(const sign of [-1,1]){
  plane(z[0]*lensX+sign*x[0],z[1]*lensX+sign*x[1],z[2]*lensX+sign*x[2],offset[2]*lensX+sign*offset[0]);
  plane(z[0]*lensY+sign*y[0],z[1]*lensY+sign*y[1],z[2]*lensY+sign*y[2],offset[2]*lensY+sign*offset[1]);
 }
 return planes;
}
function outsideDeckView(box,planes){
 for(const p of planes){
  if(p[3]+p[0]*box[0]+p[1]*box[1]+p[2]*box[2]+p[4]*box[3]+p[5]*box[4]+p[6]*box[5]<-.00001)return true;
 }
 return false;
}
// Many hair and clothing triangles cross the pixel grid without covering a
// sample. Match triangle()'s half-open spans before shading three vertices.
function deckSpanVisible(r,a,b,c){
 if(a[1]/a[2]<b[1]/b[2])[a,b]=[b,a];
 if(b[1]/b[2]<c[1]/c[2])[b,c]=[c,b];
 if(a[1]/a[2]<b[1]/b[2])[a,b]=[b,a];
 const {width:w,height:h,sx,sy,depth}=r;
 const za=1/a[2],zb=1/b[2],zc=1/c[2],nearest=Math.max(za,zb,zc);
 const ax=w*.5+sx*a[0]*za,bx=w*.5+sx*b[0]*zb,cx=w*.5+sx*c[0]*zc;
 const ay=h*.5-sy*a[1]*za,by=h*.5-sy*b[1]*zb,cy=h*.5-sy*c[1]*zc;
 const slope=(cx-ax)/(cy-ay),upper=by!==ay?(bx-ax)/(by-ay):0,lower=cy!==by?(cx-bx)/(cy-by):0;
 const last=Math.min(h,Math.ceil(cy-.5));
 for(let y=Math.max(0,Math.ceil(ay-.5));y<last;y++){
  const row=y+.5-ay,edge=ax+row*slope,other=y+.5<by?ax+row*upper:bx+(y+.5-by)*lower;
  const left=Math.max(0,Math.ceil(Math.min(edge,other)-.5)),right=Math.min(w,Math.ceil(Math.max(edge,other)-.5));
  for(let x=left;x<right;x++)if(depth[y*w+x]<=nearest+1e-6)return true;
 }
 return false;
}
// One seamless enamel grain for the software depth buffer. A different
// patch follows each ship, without allocating an image per hull or frame.
let caseEnamelLevels;
function caseEnamel(){
 if(caseEnamelLevels)return caseEnamelLevels;
 const levels=[],size=256;
 let seed=7741;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const grain=new Float32Array(size*size).fill(120);
 for(const [nx,ny,amount] of [[8,8,25],[64,8,24],[32,32,25],[128,128,27],[256,256,26]]){
  const knots=Float32Array.from({length:nx*ny},()=>amount*(random()-.5));
  for(let y=0;y<size;y++){
   const v=y*ny/size,j=Math.floor(v),a=j*nx,b=(j+1)%ny*nx,f=v-j;
   for(let x=0;x<size;x++){
    const u=x*nx/size,i=Math.floor(u),k=(i+1)%nx,t=u-i;
    grain[y*size+x]+=(1-f)*((1-t)*knots[a+i]+t*knots[a+k])+f*((1-t)*knots[b+i]+t*knots[b+k]);
   }
  }
 }
 // The metal sampler only reads the first channel of each texel.
 for(let w=size;w>=1;w>>=1){
  const pixels=new Uint8ClampedArray(w*w*4),prior=levels.at(-1)?.pixels;
  for(let i=0;i<w*w;i++){
   if(prior){
    const j=8*(i+Math.floor(i/w)*w);
    pixels[i*4]=(prior[j]+prior[j+4]+prior[j+8*w]+prior[j+8*w+4])*.25;
   }else pixels[i*4]=grain[i];
  }
  levels.push({w,h:w,pixels});
 }
 return caseEnamelLevels=levels;
}
class DeckRaster {
 // A flat-lit plate has just 256 possible shades of grain. Use the same
 // clamped byte conversion as ImageData, then copy all four bytes together.
 // The two views share native byte order even on big-endian machines.
 plateColors(pixels,light,red,green,blue){
  if(!this.shades){
   this.shades=new Uint8ClampedArray(256*4);
   this.plate=new Uint32Array(this.shades.buffer);
  }
  if(this.plateTarget!==pixels){
   this.plateTarget=pixels;
   this.rgba=new Uint32Array(pixels.buffer,pixels.byteOffset,pixels.length/4);
  }
  const shades=this.shades;
  for(let i=0;i<256;i++){
   const value=light*(.52+i/255*1.12),at=i*4;
   shades[at]=red*value;shades[at+1]=green*value;shades[at+2]=blue*value;shades[at+3]=255;
  }
  return this.plate;
 }
 constructor(width,height){
  this.width=width;this.height=height;
  this.tile=orbitalTile(width,height);this.ctx=this.tile.getContext('2d');
  this.frame=this.ctx.createImageData(width,height);
  this.depth=new Float32Array(width*height);
  this.materials=new WeakMap();this.joints=new WeakMap();this.blocks=new WeakMap();
  this.vertices=Array.from({length:3},()=>new Float64Array(9));
 }
 texture(image){
  if(!image)return null;
  let levels=this.materials.get(image);if(levels)return levels;
  // The close-up resolves the individual threads and mineral grains.
  const maxSide=/\/(senet-skin|senet-garment-materials|senet-sleeve-twill|motor-rook-17|motor-kade-19|greyhaven-wet-stone|greyhaven-jamb-enamel)\.webp$/.test(image.currentSrc||'')?2048:1024;
  levels=[];const ratio=Math.min(1,maxSide/Math.max(image.width,image.height));
  let w=Math.max(1,Math.round(image.width*ratio)),h=Math.max(1,Math.round(image.height*ratio));
  let source=image;
  while(true){
   const tile=orbitalTile(w,h),ctx=tile.getContext('2d',{willReadFrequently:true});
   ctx.drawImage(source,0,0,w,h);levels.push({w,h,pixels:ctx.getImageData(0,0,w,h).data});
   if(Math.min(w,h)<=4)break;
   source=tile;w=Math.max(1,w>>1);h=Math.max(1,h>>1);
  }
  this.materials.set(image,levels);return levels;
 }
 // Reuse a single opaque room at a fixed viewpoint. Compare the live mesh and
 // decoded atlas references too, so a late texture or revised shadow redraws it.
 fixedRoom(renderer){
  const cam=renderer.cam,count=cam.fixedRoomCount;
  if(!count)return null;
  const faces=renderer.faces.slice(0,count);
  const key=[this.sx,this.sy,...cam.eye,...cam.basis.flat(),...(cam.workLamps||[]).flat()];
  for(const f of faces){
   if(!f.obj||f.rotation||!(f.mode===17||f.mode===27))return null;
   const m=f.obj.m;
   key.push(m,f.mode,...f.pos,...f.scale,...f.basis.flat(),f.deckLight,f.deckLight?.revision,
     m.uv||m.canvasTileScale?Art.image(m.surfaceAtlas||f.texture):null);
  }
  const last=this.roomFrame;
  if(last&&key.length===last.key.length&&key.every((v,i)=>v===last.key[i])){
   this.depth.set(last.depth);this.frame.data.set(last.pixels);
  }else{
   this.depth.fill(0);this.frame.data.fill(0);
   faces.sort((a,b)=>a.proj.z-b.proj.z);
   for(const face of faces)this.mesh(face,cam);
   const depth=last?.depth||new Float32Array(this.depth.length),pixels=last?.pixels||new Uint8ClampedArray(this.frame.data.length);
   depth.set(this.depth);pixels.set(this.frame.data);
   this.roomFrame={key,depth,pixels};
  }
  return new Set(faces);
 }
 draw(renderer){
  this.workLights=!!renderer.cam.workLamps;
  this.closeupDetail=renderer.cam.closeupDetail;
  this.sx=this.width/(2*renderer.lens[0]);this.sy=this.height/(2*renderer.lens[1]);
  const fixed=this.fixedRoom(renderer);
  if(!fixed){this.roomFrame=null;this.depth.fill(0);this.frame.data.fill(0)}
  // Draw nearby opaque surfaces first. The existing depth test can skip
  // hidden wall and deck pixels before their lighting and texture lookups.
  renderer.faces.sort((a,b)=>a.proj.z-b.proj.z);
  for(const obj of renderer.faces)if(obj.obj&&obj.mode!==25&&!fixed?.has(obj))this.mesh(obj,renderer.cam);
  // A pressure dome contributes a single outward reflection over its rooms.
  // Composite distant shells first and retain opaque depth for their fittings.
  for(let i=renderer.faces.length-1;i>=0;i--){
   const obj=renderer.faces[i];if(obj.mode===25)this.mesh(obj,renderer.cam);
  }
  this.ctx.putImageData(this.frame,0,0);
  renderer.ctx.drawImage(this.tile,0,0,renderer.canvas.width,renderer.canvas.height);
  for(const face of renderer.faces)if(face.jet)drawCanvasDriveJet(renderer,face.jet,this);
 }
 // A single opaque installation in the flight scene. Keep the projection
 // centred on the full viewport, but transfer only its conservative bounds.
 drawSolid(renderer,obj,light,haze,extent,offset,assembly=null,sun=null){
  const {width:w,height:h,ctx}=this;
  this.sx=w/(2*renderer.lens[0]);this.sy=h/(2*renderer.lens[1]);
  const kx=renderer.canvas.width/w,ky=renderer.canvas.height/h;
  let x=0,y=0,right=w,bottom=h;
  if(Number.isFinite(extent)){
   const cx=w*.5+this.sx*offset[0]/offset[2],cy=h*.5-this.sy*offset[1]/offset[2];
   x=Math.max(0,Math.floor(cx-extent/kx)-1);right=Math.min(w,Math.ceil(cx+extent/kx)+1);
   y=Math.max(0,Math.floor(cy-extent/ky)-1);bottom=Math.min(h,Math.ceil(cy+extent/ky)+1);
  }
  if(right<=x||bottom<=y)return;
  const width=right-x,height=bottom-y;
  this.depth.fill(0,w*y,w*bottom);this.frame.data.fill(0,4*w*y,4*w*bottom);
  this.mesh(obj,renderer.cam,light);
  if(assembly)for(const part of assembly)if(part!==obj)
   this.mesh(part,renderer.cam,part.basis.map((axis,i)=>V.dot(axis,sun)/part.scale[i]));
  ctx.putImageData(this.frame,0,0,x,y,width,height);
  if(haze){
   ctx.save();ctx.globalCompositeOperation='source-atop';ctx.fillStyle=haze;
   ctx.fillRect(x,y,width,height);ctx.restore();
  }
  renderer.ctx.drawImage(this.tile,x,y,width,height,x*kx,y*ky,width*kx,height*ky);
 }
 // The browser submits one indexed surface per actor. The software
 // scan converter expects face corners in order and a flat base tint.
 castCorners(actor){
  const {castIndex,p,n,c}=actor,count=castIndex.length;
  const m=actor.expanded??={p:new Float32Array(3*count),n:new Float32Array(3*count),
   c:new Float32Array(3*count),e:new Float32Array(count),openCloth:true};
  if(m.revision===actor.castRevision)return m;
  if(actor.uv&&!m.paint)m.paint=new Float32Array(3*count);
  for(let i=0,j=0;i<count;i++,j+=3){
   const a=castIndex[i]*3;
   m.p[j]=p[a];m.p[j+1]=p[a+1];m.p[j+2]=p[a+2];
   m.n[j]=n[a];m.n[j+1]=n[a+1];m.n[j+2]=n[a+2];
   if(!m.revision){
    m.c[j]=c[a];m.c[j+1]=c[a+1];m.c[j+2]=c[a+2];
    if(m.paint){
     const k=castIndex[i];
     m.paint[j]=actor.uv[2*k];m.paint[j+1]=actor.uv[2*k+1];m.paint[j+2]=-actor.e[k];
    }
   }
  }
  m.revision=actor.castRevision;
  this.blocks.delete(m);
  return m;
 }
 mesh(obj,camera,sun=null){
  const mesh=obj.obj.m.castIndex?this.castCorners(obj.obj.m):obj.obj.m,{c,e,uv,surfaceAtlas}=mesh,{basis,scale,mode}=obj;
  this.castDetail=mesh.paint?this.texture(Art.image(obj.obj.m.surfaceAtlas)):null;
  this.eyes=obj.eyes;this.fittedEyes=!!mesh.speechShape;
  let shape=mesh;
  if(obj.rotation||mesh.poseShape){
   if(!this.joints.has(mesh))this.joints.set(mesh,new DeckJointSkin(mesh));
   shape=this.joints.get(mesh).pose(obj.rotation||[0,0,0,1],obj.jaw,obj.performance);
  }
  const {p,n}=shape;
  const relative=V.sub(obj.pos,camera.eye),off=camera.basis.map(axis=>V.dot(axis,relative));
  const matrix=camera.basis.map(axis=>basis.map((b,i)=>V.dot(axis,b)*scale[i]));
  const key=sun||basis.map((axis,i)=>V.dot(axis,[-.49,.73,-.47])/scale[i]);
  const fill=basis.map((axis,i)=>V.dot(axis,[.75,.24,.61])/scale[i]);
  const sky=basis.map((axis,i)=>axis[1]/scale[i]);
  const lamps=camera.workLamps?.map(point=>[...basis.map(axis=>V.dot(V.sub(point,obj.pos),axis)),point[3]??1]);
  const invScale=scale.map(v=>1/v),frustum=this.castDetail?(this.paintVertices??=Array.from({length:3},()=>new Float64Array(12))):this.vertices,near=.15;
  const material=uv?this.texture(Art.image(surfaceAtlas||obj.texture)):null;
  const plated=mode===17&&mesh.canvasTileScale&&mesh.surfaceAtlas;
  const cloth=mode===11,metal=mode===0||mode===5||mode===7||mode===9||!!plated;
  const detail=cloth||metal||mode===12?this.texture(Art.image(cloth?obj.texture:plated||obj.texture||'art/material-hull.webp')):null;
  const [rx,ry,rz]=matrix,actor=mode===11||mode===24;
  const glass=mode===25;
  const enamel=mode===0&&mesh.caseFaces?caseEnamel():null;
  const collar=mesh.choirCollar&&obj.signal;
  const phase=collar?2*collar[0]:0;
  const localEye=mesh.closedSolids||collar||glass||actor&&lamps?.[2]?.[3]>0?basis.map((axis,i)=>-V.dot(axis,relative)/scale[i]):null;
  const planes=p.length>=deckBlockSize?deckClipPlanes(matrix,off,this.width/(2*this.sx),this.height/(2*this.sy),near):null;
  let blocks=null;
  if(planes&&!mesh.poseShape){
   if(!this.blocks.has(mesh))this.blocks.set(mesh,deckBlockBounds(mesh.p,!!obj.rotation,mesh.shoulderSleeve));
   blocks=this.blocks.get(mesh);
  }
  for(let i=0;i<p.length;i+=9){
   if(blocks&&i%deckBlockSize===0&&outsideDeckView(blocks[i/deckBlockSize],planes)){
    i+=deckBlockSize-9;continue;
   }
   // Cull the back wall of each solid tile before shading the floor
   // visible above it. Open fabric, glass and interior shells stay two-sided.
   if(localEye&&n[i]*(localEye[0]-p[i])+n[i+1]*(localEye[1]-p[i+1])+n[i+2]*(localEye[2]-p[i+2])<0)continue;
   let behind=0;
   for(let v=0;v<3;v++){
    const j=i+v*3,x=p[j],y=p[j+1],z=p[j+2],q=frustum[v];
    q[0]=off[0]+rx[0]*x+rx[1]*y+rx[2]*z;
    q[1]=off[1]+ry[0]*x+ry[1]*y+ry[2]*z;
    q[2]=off[2]+rz[0]*x+rz[1]*y+rz[2]*z;
    if(q[2]<near)behind++;
   }
   if(behind===3)continue;
   if(!behind){
    // Hair, garment seams and distant rivets often fall between two sample
    // centres. Use the scan converter's exact half-open coverage before
    // evaluating either work lamp. A subpixel edge crossing a sample survives.
    const [a,b,c]=frustum,za=1/a[2],zb=1/b[2],zc=1/c[2];
    const offsetY=this.height*.5-.5;
    const ay=Math.ceil(offsetY-this.sy*a[1]*za),by=Math.ceil(offsetY-this.sy*b[1]*zb),cy=Math.ceil(offsetY-this.sy*c[1]*zc);
    if(Math.max(ay,by,cy)<=Math.max(0,Math.min(ay,by,cy))||Math.min(ay,by,cy)>=this.height)continue;
    const offsetX=this.width*.5-.5;
    const ax=Math.ceil(offsetX+this.sx*a[0]*za),bx=Math.ceil(offsetX+this.sx*b[0]*zb),cx=Math.ceil(offsetX+this.sx*c[0]*zc);
    if(Math.max(ax,bx,cx)<=Math.max(0,Math.min(ax,bx,cx))||Math.min(ax,bx,cx)>=this.width)continue;
    if(actor&&!deckSpanVisible(this,a,b,c))continue;
   }
   const mapped=uv?.[2*i/3]>=0;
   let floor=mode===5&&Math.max(p[i+1],p[i+4],p[i+7])<.07?obj.deckLight:null;
   if(obj.deckLight?.world&&(mode===0||mode===17&&Math.abs(p[i+1]-.9785)<.003))floor=obj.deckLight;
   if(mode===27&&obj.deckLight&&n[i+1]>.35&&Math.abs(p[i+1]-(obj.deckLight.planeY??.820))<.0045)floor=obj.deckLight;
   if(mode===26&&obj.deckLight&&n[i+1]>.35){
     const height=p[i+1]+2.2;
     if(height>.49&&height<.526||height>.778&&height<.782||height>1.078&&height<1.084)floor=obj.deckLight;
   }
   const glazing=mode===0&&(e[i/3]===-1||e[i/3]===-1.25);
   const pod=enamel&&mesh.caseFaces[i/9];
   const grain=!mapped&&!glazing&&e[i/3]<=0&&(metal||mode===12||cloth&&e[i/3]<0)?pod?enamel:detail:null;
   // Project in local coordinates so the plate and twill grain follow moving parts.
   const vertical=Math.abs(n[i+1])>.55,side=!vertical&&Math.abs(n[i])>.55;
   const repeat=plated?mesh.canvasTileScale:(cloth?2.4:mode===12?1.34:mode===5?.13:mode===9?.043:.92)*(mesh.materialScale||1);
   const gloss=actor&&e[i/3]<-7.9&&lamps?.[2]?.[3]>0
    ? mesh.faceFit&&uv?.[2*i/3]>.819&&uv?.[2*i/3+1]>.51&&uv?.[2*i/3+1]<.70?128:e[i/3]<-9.5?56:e[i/3]<-8.5?40:24 : 0;
   for(let v=0;v<3;v++){
    const j=i+v*3,x=p[j],y=p[j+1],z=p[j+2],q=frustum[v],k=j/3;
    q[3]=grain?(side?z:x)*repeat:uv?.[2*k]??-1;
    q[4]=grain?(vertical?z:y)*repeat:uv?.[2*k+1]??0;
    if(pod){
     q[3]=1.77*(side?z:x)+(obj.finish?.[0]||0)/127;
     q[4]=1.77*(vertical?z:y)+(obj.finish?.[1]||0)/127;
    }
    const nx=n[j],ny=n[j+1],nz=n[j+2];
    const norm=1/(Math.sqrt((nx*invScale[0])**2+(ny*invScale[1])**2+(nz*invScale[2])**2)||1);
    const diffuse=Math.max(0,(nx*key[0]+ny*key[1]+nz*key[2])*norm);
    const bounce=Math.max(0,(nx*fill[0]+ny*fill[1]+nz*fill[2])*norm);
    const ambient=.47+.08*(nx*sky[0]+ny*sky[1]+nz*sky[2])*norm;
    q[5]=(sun ? .38+.82*diffuse : ambient+diffuse*(actor?.58:.65)+bounce*.24)+Math.max(0,e[k]||0);
    if(glazing&&localEye){
     const vx=localEye[0]-x,vy=localEye[1]-y,vz=localEye[2]-z;
     const facing=clamp((nx*vx+ny*vy+nz*vz)/(Math.sqrt(vx*vx+vy*vy+vz*vz)||1),0,1);
     q[5]+=.20+.70*(1-facing)**3;
    }
    if(collar){
     // Follow the same three travelling crests as the world-space glow
     // sprites and the hardware shader. Only the lamps need the wave.
     if(e[k]>0){
      const wave=.5+.5*Math.cos(3*Math.atan2(y,x)-phase);
      q[5]+=.24+1.55*wave**3+1.8*collar[1];
     }else{
      const vx=localEye[0]-x,vy=localEye[1]-y,vz=localEye[2]-z;
      const facing=clamp((nx*vx+ny*vy+nz*vz)/(Math.sqrt(vx*vx+vy*vy+vz*vz)||1),0,1);
      q[5]+=.13+.18*bounce+.35*(1-facing)**3;
     }
    }
    if(mode===38){
     // The viewing lamp travels with the notebook camera.
     const u=(nx*rx[0]+ny*rx[1]+nz*rx[2])*norm;
     const v=(nx*ry[0]+ny*ry[1]+nz*ry[2])*norm;
     const w=-(nx*rz[0]+ny*rz[1]+nz*rz[2])*norm;
     const level=.64+.43*Math.max(0,.44*w+.68*v-.58*u)+.10*v;
     const inside=nx*x+nz*z<-.2||y<-.8&&ny>.5;
     q[5]=level*(inside?.35+.65*clamp((y+.86)/1.78,0,1):1)+.28*Math.max(0,.82*w+.45*v-.35*u)**36;
    }
    if(lamps){
     q[5]*=.76;q[8]=0;
     for(const lamp of lamps){
      const lx=lamp[0]-x*scale[0],ly=lamp[1]-y*scale[1],lz=lamp[2]-z*scale[2],d2=lx*lx+ly*ly+lz*lz;
      const cosine=(lx*nx*invScale[0]+ly*ny*invScale[1]+lz*nz*invScale[2])*norm/Math.sqrt(d2||1);
      q[8]+=Math.max(0,cosine)*1.5*lamp[3]/(1+(mode===27?.55:.030)*d2);
     }
    }
    if(gloss){
     const lamp=lamps[2],vx=(localEye[0]-x)*scale[0],vy=(localEye[1]-y)*scale[1],vz=(localEye[2]-z)*scale[2];
     const lx=lamp[0]-x*scale[0],ly=lamp[1]-y*scale[1],lz=lamp[2]-z*scale[2];
     const v=1/(Math.sqrt(vx*vx+vy*vy+vz*vz)||1),l=1/(Math.sqrt(lx*lx+ly*ly+lz*lz)||1);
     const hx=vx*v+lx*l,hy=vy*v+ly*l,hz=vz*v+lz*l;
     q[6]=clamp(norm*(nx*invScale[0]*hx+ny*invScale[1]*hy+nz*invScale[2]*hz)/(Math.sqrt(hx*hx+hy*hy+hz*hz)||1),0,1);
    }
    if(actor&&camera.enclosedWorkroom){q[5]*=.74;q[8]*=.48}
    if(mode===27){
     q[5]=.27+.15*Math.max(0,bounce)+Math.max(0,e[k])*1.45;
     if(camera.wetYardTime!=null){
      const X=obj.pos[0]+basis[0][0]*x*scale[0]+basis[1][0]*y*scale[1]+basis[2][0]*z*scale[2];
      const Z=obj.pos[2]+basis[0][2]*x*scale[0]+basis[1][2]*y*scale[1]+basis[2][2]*z*scale[2];
      const outside=smoothStep(clamp(Math.max(-3.98-X,-2.55-Z)/.27,0,1));
      q[5]+=outside*(.38+.25*Math.max(ny,0));q[8]*=1-outside;
     }
    }
    if(mode===30){q[5]=1;q[8]=0}
    if(mode===26){
     // The software path shades the same six fixed pendants at vertices.
     // Daylight enters from the window along the positive X wall.
     q[5]=.38+.15*clamp((x+5)*.10,0,1)*(.6+.4*Math.max(0,nx))+Math.max(0,e[k])*1.15;
     q[8]=0;
     for(const lz of [-4.03,-.22,4.06])for(const lx of [-1.34,3]){
      const dx=lx-x,dy=.84-y,dz=lz-z,d2=dx*dx+dy*dy+dz*dz;
      const light=Math.max(0,(nx*dx+ny*dy+nz*dz)/Math.sqrt(d2||1));
      q[8]+=(.045+.40*light)/(1+.46*d2);
     }
     if(e[k]===-4||e[k]===-5){
      const ex=localEye[0]-x,ey=localEye[1]-y,ez=localEye[2]-z,length=Math.hypot(ex,ey,ez)||1;
      const nd=2*(nx*ex+ny*ey+nz*ez)/length,ry=ny*nd-ey/length,rx=nx*nd-ex/length,rz=nz*nd-ez/length;
      q[8]+=.42*Math.max(0,1-Math.abs(ry-.35))**9;
      if(rx>.025){
       const s=(4.82-x)/rx,windowY=y+s*ry,windowZ=z+s*rz,bay=((windowZ+6.99)%7+7)%7-3.5;
       if(windowY>-1.34&&windowY<1.20&&Math.abs(windowZ)<6.94&&Math.abs(bay)<3.06&&Math.abs(bay)>.038)q[5]+=.48;
      }
     }
    }
    // These indexed actors use sampled vertex colours instead of UVs.
    // Carry RGB in the otherwise unused texel and floor coordinates,
    // including the corners created by near-plane clipping.
    if(obj.obj.m.castIndex){
     q[3]=c[j];q[4]=c[j+1];q[6]=c[j+2];q[7]=0;
     q[8]*=.66;
     if(this.castDetail){q[9]=mesh.paint[j];q[10]=mesh.paint[j+1];q[11]=mesh.paint[j+2]}
    }
    if(floor?.world){
     q[6]=(obj.pos[0]-floor.x0+basis[0][0]*x+basis[2][0]*z)*floor.density;
     q[7]=(obj.pos[2]-floor.z0+basis[0][2]*x+basis[2][2]*z)*floor.density;
    }else if(floor){q[6]=(x-floor.x0)*floor.density;q[7]=(z-floor.z0)*floor.density}
   }
   const levels=mapped?material:grain;
   const wetWalk=mode===27&&!!floor?.lamps&&camera.wetYardTime!=null;
   const polished=floor&&mapped&&(wetWalk||uv[2*i/3]>.5);
   let opacity=1;
   if(glass){
    const toward=V.unit([localEye[0]-p[i],localEye[1]-p[i+1],localEye[2]-p[i+2]]);
    const facing=clamp(toward[0]*n[i]+toward[1]*n[i+1]+toward[2]*n[i+2],0,1);
    opacity=e[i/3]<-1.5?.44+.33*(1-facing)**3:.16+.57*(1-facing)**3;
   }
   const tag=obj.finish&&mesh.wearFaces?.[i/9];
   const tone=tag?hullFinishTones[hullPlateTone(tag,obj.finish)]:null;
   if(!behind){this.triangle(...frustum,c,i,levels,!!grain,floor,polished,opacity,wetWalk,gloss,tone,!!obj.obj.m.castIndex);continue}
   // Clip every interpolant before projection, including texture coordinates.
   const clip=[];
   for(let v=0;v<3;v++){
    const a=frustum[v],b=frustum[(v+1)%3];
    if(a[2]>=near)clip.push(a);
    if((a[2]>=near)!==(b[2]>=near)){
     const t=(near-a[2])/(b[2]-a[2]);
     clip.push(a.map((value,k)=>value+(b[k]-value)*t));
    }
   }
   for(let v=2;v<clip.length;v++)this.triangle(clip[0],clip[v-1],clip[v],c,i,levels,!!grain,floor,polished,opacity,wetWalk,gloss,tone,!!obj.obj.m.castIndex);
  }
 }
 triangle(a,b,c,colors,at,levels,grain=false,floor=null,polished=false,opacity=1,wetWalk=false,gloss=0,tone=null,vertexPaint=false){
  // Sort in projected Y (screen Y grows downward). The upper and lower spans
  // share one long edge and the same reciprocal-depth and material planes.
  if(a[1]/a[2]<b[1]/b[2])[a,b]=[b,a];
  if(b[1]/b[2]<c[1]/c[2])[b,c]=[c,b];
  if(a[1]/a[2]<b[1]/b[2])[a,b]=[b,a];
  const {width:w,height:h,sx,sy,depth}=this,pixels=this.frame.data;
  const za=1/a[2],zb=1/b[2],zc=1/c[2];
  const ax=w*.5+sx*a[0]*za,bx=w*.5+sx*b[0]*zb,cx=w*.5+sx*c[0]*zc;
  const ay=h*.5-sy*a[1]*za,by=h*.5-sy*b[1]*zb,cy=h*.5-sy*c[1]*zc;
  if(cy<=.5||ay>=h-.5||Math.max(ax,bx,cx)<.5||Math.min(ax,bx,cx)>=w-.5)return;
  const dxB=bx-ax,dyB=by-ay,dxC=cx-ax,dyC=cy-ay,area=dxB*dyC-dyB*dxC;
  if(Math.abs(area)<.0001)return;
  const inv=1/area;
  const dx=(v0,v1,v2)=>((v1-v0)*dyC-(v2-v0)*dyB)*inv;
  const dy=(v0,v1,v2)=>(dxB*(v2-v0)-dxC*(v1-v0))*inv;
  const dzX=dx(za,zb,zc),dzY=dy(za,zb,zc),la=a[5]*za,lb=b[5]*zb,lc=c[5]*zc;
  const dlX=dx(la,lb,lc),dlY=dy(la,lb,lc);
  const work=this.workLights,wa=work?a[8]*za:0,wb=work?b[8]*zb:0,wc=work?c[8]*zc:0;
  const dwX=work?dx(wa,wb,wc):0,dwY=work?dy(wa,wb,wc):0;
  const ua=a[3]*za,va=a[4]*za;
  let duX=0,duY=0,dvX=0,dvY=0,map=null,magnified=false;
  if(levels){
   const first=levels[0],texels=Math.abs((b[3]-a[3])*(c[4]-a[4])-(c[3]-a[3])*(b[4]-a[4]))*first.w*first.h;
   const lod=Math.min(levels.length-1,Math.max(0,Math.round(.5*Math.log2(Math.max(1,texels/Math.abs(area))))));
   map=levels[lod];
   magnified=this.closeupDetail&&!grain&&texels<Math.abs(area);
  }
  if(levels||vertexPaint){
   duX=dx(ua,b[3]*zb,c[3]*zc);duY=dy(ua,b[3]*zb,c[3]*zc);
   dvX=dx(va,b[4]*zb,c[4]*zc);dvY=dy(va,b[4]*zb,c[4]*zc);
  }
  let fa=0,ga=0,dfX=0,dfY=0,dgX=0,dgY=0;
  if(floor||gloss||vertexPaint){
   fa=a[6]*za;ga=a[7]*za;
   dfX=dx(fa,b[6]*zb,c[6]*zc);dfY=dy(fa,b[6]*zb,c[6]*zc);
   dgX=dx(ga,b[7]*zb,c[7]*zc);dgY=dy(ga,b[7]*zb,c[7]*zc);
  }
  let dye=null,tu,tv,tw,tuX,tuY,tvX,tvY,twX,twY;
  if(vertexPaint&&this.castDetail&&(a[11]>0||b[11]>0||c[11]>0)){
   const maps=this.castDetail,first=maps[0];
   const size=Math.abs((b[9]-a[9])*(c[10]-a[10])-(c[9]-a[9])*(b[10]-a[10]))*first.w*first.h;
   const level=Math.round(.5*Math.log2(Math.max(1,size/Math.abs(area))));
   dye=maps[Math.min(level,maps.length-1)];
   tu=a[9]*za;tv=a[10]*za;tw=a[11]*za;
   tuX=dx(tu,b[9]*zb,c[9]*zc);tuY=dy(tu,b[9]*zb,c[9]*zc);
   tvX=dx(tv,b[10]*zb,c[10]*zc);tvY=dy(tv,b[10]*zb,c[10]*zc);
   twX=dx(tw,b[11]*zb,c[11]*zc);twY=dy(tw,b[11]*zb,c[11]*zc);
  }
  const shineR=wetWalk?.95:.38,shineG=wetWalk?.61:.23,shineB=wetWalk?.29:.09;
  const red=255*colors[at]*(tone?.[0]??1),green=255*colors[at+1]*(tone?.[1]??1),blue=255*colors[at+2]*(tone?.[2]??1);
  const slope=dxC/dyC,upper=dyB?dxB/dyB:0,lower=cy!==by?(cx-bx)/(cy-by):0;
  const last=Math.min(h,Math.ceil(cy-.5));
  // Most pixels on a nearby ship are opaque painted metal. Keep its
  // perspective-correct repeat and depth test in a short inner loop.
  // The other path also handles glass, faces, floor shadows and deck lamps.
  const plainMetal=map&&grain&&!work&&!floor&&!gloss&&opacity===1;
  const palette=plainMetal&&Math.abs(area)>4096&&a[5]===b[5]&&a[5]===c[5]
   ?this.plateColors(pixels,a[5],red,green,blue):null;
  for(let y=Math.max(0,Math.ceil(ay-.5));y<last;y++){
   const row=y+.5-ay,edge=ax+row*slope,other=y+.5<by?ax+row*upper:bx+(y+.5-by)*lower;
   const left=Math.max(0,Math.ceil(Math.min(edge,other)-.5)),right=Math.min(w,Math.ceil(Math.max(edge,other)-.5));
   const col=left+.5-ax;
   let z=za+row*dzY+col*dzX,lum=la+row*dlY+col*dlX;
   let u=ua+row*duY+col*duX,v=va+row*dvY+col*dvX;
   if(plainMetal){
    const tex=map.pixels,tw=map.w,th=map.h;
    if(palette){
     const rgba=this.rgba;
     for(let idx=y*w+left,end=y*w+right;idx<end;idx++,z+=dzX,u+=duX,v+=dvX){
      if(z<=depth[idx])continue;
      depth[idx]=z;
      const invZ=1/z,tu=u*invZ,tv=v*invZ;
      const tx=Math.floor((tu-Math.floor(tu))*tw),ty=Math.floor((tv-Math.floor(tv))*th);
      rgba[idx]=palette[tex[(ty*tw+tx)*4]];
     }
     continue;
    }
    for(let idx=y*w+left,end=y*w+right;idx<end;idx++,z+=dzX,lum+=dlX,u+=duX,v+=dvX){
     if(z<=depth[idx])continue;
     depth[idx]=z;
     const invZ=1/z,tu=u*invZ,tv=v*invZ;
     const tx=Math.floor((tu-Math.floor(tu))*tw),ty=Math.floor((tv-Math.floor(tv))*th);
     const value=lum*invZ*(.52+tex[(ty*tw+tx)*4]/255*1.12),at=idx*4;
     pixels[at]=red*value;pixels[at+1]=green*value;pixels[at+2]=blue*value;pixels[at+3]=255;
    }
    continue;
   }
   const floorU=fa+row*dfY+col*dfX,floorV=ga+row*dgY+col*dgX;
   for(let x=left,idx=y*w+left;x<right;x++,idx++,z+=dzX,lum+=dlX,u+=duX,v+=dvX){
    if(z<=depth[idx])continue;
    const at=idx*4,invZ=1/z;let light=lum*invZ,shine=0,visibility=1;
    if(opacity<1){
     const under=pixels[at+3]/255*(1-opacity),alpha=under+opacity;
     pixels[at]=(red*light*opacity+pixels[at]*under)/alpha;
     pixels[at+1]=(green*light*opacity+pixels[at+1]*under)/alpha;
     pixels[at+2]=(blue*light*opacity+pixels[at+2]*under)/alpha;
     pixels[at+3]=255*alpha;continue;
    }
    depth[idx]=z;
    if(floor){
     const fx=(floorU+(x-left)*dfX)*invZ-.5,fy=(floorV+(x-left)*dgX)*invZ-.5,tx=Math.floor(fx),ty=Math.floor(fy);
     if(tx>=0&&tx+1<floor.w&&ty>=0&&ty+1<floor.h){
      const i=ty*floor.w+tx,values=floor.pixels,u=fx-tx,v=fy-ty;
      const lower=values[i]+u*(values[i+1]-values[i]),upper=values[i+floor.w]+u*(values[i+floor.w+1]-values[i+floor.w]);
      const shadow=(lower+v*(upper-lower))/255;
      light*=shadow;
      if(floor.world)visibility=shadow;
      if(polished&&floor.lamps){
       const lamp=floor.lamps,a=lamp[i]+u*(lamp[i+1]-lamp[i]),b=lamp[i+floor.w]+u*(lamp[i+floor.w+1]-lamp[i+floor.w]);
       shine=shadow*(a+v*(b-a));
      }
     }
    }
    if(vertexPaint){
     const gain=255*invZ*light;
     pixels[at]=u*gain;pixels[at+1]=v*gain;pixels[at+2]=(floorU+(x-left)*dfX)*gain;
     if(dye){
      const col=x+.5-ax,weight=(tw+row*twY+col*twX)*invZ;
      const U=clamp((tu+row*tuY+col*tuX)*invZ*dye.w-.5,0,dye.w-1);
      const V=clamp((tv+row*tvY+col*tvX)*invZ*dye.h-.5,0,dye.h-1);
      const X=Math.floor(U),Y=Math.floor(V),fx=U-X,fy=V-Y,p=dye.pixels;
      const A=4*(Y*dye.w+X),B=A+(X+1<dye.w?4:0),C=A+(Y+1<dye.h?4*dye.w:0),D=C+B-A;
      for(let k=0;k<3;k++){
       const top=p[A+k]+fx*(p[B+k]-p[A+k]),bottom=p[C+k]+fx*(p[D+k]-p[C+k]);
       pixels[at+k]*=1+weight*((top+fy*(bottom-top))/128-1);
      }
     }
    }else if(map&&grain){
     const tu=u*invZ,tv=v*invZ,tx=Math.floor((tu-Math.floor(tu))*map.w),ty=Math.floor((tv-Math.floor(tv))*map.h);
     const matLight=light*(.52+map.pixels[(ty*map.w+tx)*4]/255*1.12);
     pixels[at]=red*matLight;pixels[at+1]=green*matLight;pixels[at+2]=blue*matLight;
    }else if(map){
     let su=u*invZ,sv=v*invZ;
     if(this.fittedEyes&&su>.819&&sv>.51&&sv<.70){
      const shade=(Math.floor(sv*map.h)*map.w+Math.floor(su*map.w))*4+3;
      light*=map.pixels[shade]/255;
      if(this.eyes){
       const side=su<.905?1:-1,[x,y]=this.eyes;
       su-=.14*(.0487*x-.0512*side*y);sv-=.14*(-.1194*side*x-.1141*y);
      }
     }else if(this.eyes&&!this.fittedEyes&&sv>.19&&sv<.24){
      const px=su*2-Math.floor(su*2),side=px<.5?-1:1,x=(px-(side<0?.432:.561))/.034;
      const y=(sv*2*.346/.279-(su<.5?.521:.512)+side*.004*x)/.022;
      const mask=1-smoothStep(clamp((x*x+y*y-.35)/.65,0,1));
      su-=this.eyes[0]*.5*mask;sv-=this.eyes[1]*.5*.279/.346*mask;
     }
     const tx=Math.max(0,Math.min(map.w-1,Math.floor(su*map.w))),ty=Math.max(0,Math.min(map.h-1,Math.floor(sv*map.h)));
     const source=(ty*map.w+tx)*4;
     if(shine)shine*=wetWalk?map.pixels[source+3]/255:Math.max(.12,Math.min(1,4*map.pixels[source]/255-.38));
     if(magnified){
      // Sample between texel centres at close range, with clamped edges.
      const U=Math.max(0,Math.min(map.w-1,su*map.w-.5)),V=Math.max(0,Math.min(map.h-1,sv*map.h-.5));
      const X=Math.floor(U),Y=Math.floor(V),fx=U-X,fy=V-Y;
      const A=4*(Y*map.w+X),B=A+(X+1<map.w?4:0),C=A+(Y+1<map.h?4*map.w:0),D=C+(B-A);
      const p=map.pixels;
      for(let ch=0;ch<3;ch++){
       const upper=p[A+ch]+fx*(p[B+ch]-p[A+ch]),lower=p[C+ch]+fx*(p[D+ch]-p[C+ch]);
       pixels[at+ch]=(upper+fy*(lower-upper))*light+shine*(ch===0?shineR:ch===1?shineG:shineB);
      }
     }else{
      pixels[at]=map.pixels[source]*light+shineR*shine;pixels[at+1]=map.pixels[source+1]*light+shineG*shine;pixels[at+2]=map.pixels[source+2]*light+shineB*shine;
     }
    }else{
     pixels[at]=red*light;pixels[at+1]=green*light;pixels[at+2]=blue*light;
    }
    if(work){
     const local=visibility*(wa+row*dwY+(x+.5-ax)*dwX)*invZ/Math.max(.15,light);
     pixels[at]*=1+local;pixels[at+1]*=1+.79*local;pixels[at+2]*=1+.52*local;
    }
    if(gloss){
     const half=(floorU+(x-left)*dfX)*invZ;
     const highlight=(gloss===128?273:gloss===56?105:gloss===40?36:32)*clamp(half,0,1)**gloss;
     pixels[at]+=highlight;pixels[at+1]+=.86*highlight;pixels[at+2]+=.71*highlight;
    }
    pixels[at+3]=255;
   }
  }
 }
}
