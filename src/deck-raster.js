// Depth-buffered opaque geometry for the Canvas receiving-deck camera.
// A single wall can run behind the ship and in front of its far wing at the same time.
// A collar ring shares one rotation across all of its vertices. Store its
// indices once so software playback only updates the moving part of the skin.
class DeckNeckSkin {
 constructor(mesh){
  this.rest=mesh;this.p=Float32Array.from(mesh.p);this.n=Float32Array.from(mesh.n);
  this.rings=new Map();
  for(let i=0;i<mesh.p.length;i+=3){
   const y=mesh.p[i+1];if(y>=jawHeight)continue;
   if(!this.rings.has(y))this.rings.set(y,[]);
   this.rings.get(y).push(i);
  }
 }
 pose(rotation){
  if(this.previous&&rotation.every((v,i)=>v===this.previous[i]))return this;
  this.previous=rotation.slice();
  for(const [y,indices] of this.rings){
   const t=clamp((y-collarHeight)/(jawHeight-collarHeight),0,1),weight=1-t*t*(3-2*t);
   const qx=rotation[0]*weight,qy=rotation[1]*weight,qz=rotation[2]*weight,qw=1+(rotation[3]-1)*weight;
   const k=2/(qx*qx+qy*qy+qz*qz+qw*qw);
   const xx=1-k*(qy*qy+qz*qz),xy=k*(qx*qy-qw*qz),xz=k*(qx*qz+qw*qy);
   const yx=k*(qx*qy+qw*qz),yy=1-k*(qx*qx+qz*qz),yz=k*(qy*qz-qw*qx);
   const zx=k*(qx*qz-qw*qy),zy=k*(qy*qz+qw*qx),zz=1-k*(qx*qx+qy*qy);
   for(const [from,to] of [[this.rest.p,this.p],[this.rest.n,this.n]])for(const i of indices){
    const px=from[i],py=from[i+1],pz=from[i+2];
    to[i]=xx*px+xy*py+xz*pz;to[i+1]=yx*px+yy*py+yz*pz;to[i+2]=zx*px+zy*py+zz*pz;
   }
  }
  return this;
 }
}
class DeckRaster {
 constructor(width,height){
  this.width=width;this.height=height;
  this.tile=orbitalTile(width,height);this.ctx=this.tile.getContext('2d');
  this.frame=this.ctx.createImageData(width,height);
  this.depth=new Float32Array(width*height);
  this.materials=new WeakMap();this.necks=new WeakMap();
  this.vertices=Array.from({length:3},()=>new Float64Array(8));
 }
 texture(image){
  if(!image)return null;
  let levels=this.materials.get(image);if(levels)return levels;
  levels=[];const ratio=Math.min(1,1024/Math.max(image.width,image.height));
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
 draw(renderer){
  this.depth.fill(0);this.frame.data.fill(0);
  this.sx=this.width/(2*renderer.lens[0]);this.sy=this.height/(2*renderer.lens[1]);
  for(const obj of renderer.faces)this.mesh(obj,renderer.cam);
  this.ctx.putImageData(this.frame,0,0);
  renderer.ctx.drawImage(this.tile,0,0,renderer.canvas.width,renderer.canvas.height);
 }
 mesh(obj,camera){
  const mesh=obj.obj.m,{c,e,uv,surfaceAtlas}=mesh,{basis,scale,mode}=obj;
  let shape=mesh;
  if(obj.neck){
   if(!this.necks.has(mesh))this.necks.set(mesh,new DeckNeckSkin(mesh));
   shape=this.necks.get(mesh).pose(obj.neck);
  }
  const {p,n}=shape;
  const relative=V.sub(obj.pos,camera.eye),off=camera.basis.map(axis=>V.dot(axis,relative));
  const matrix=camera.basis.map(axis=>basis.map((b,i)=>V.dot(axis,b)*scale[i]));
  const key=basis.map((axis,i)=>V.dot(axis,[-.49,.73,-.47])/scale[i]);
  const fill=basis.map((axis,i)=>V.dot(axis,[.75,.24,.61])/scale[i]);
  const sky=basis.map((axis,i)=>axis[1]/scale[i]);
  const invScale=scale.map(v=>1/v),frustum=this.vertices,near=.15;
  const material=uv?this.texture(Art.image(surfaceAtlas||obj.texture)):null;
  const cloth=mode===11,metal=mode===0||mode===5||mode===7||mode===9;
  const detail=cloth||metal?this.texture(Art.image(cloth?obj.texture:obj.texture||'art/material-hull.webp')):null;
  const [rx,ry,rz]=matrix,actor=mode===11||mode===24;
  for(let i=0;i<p.length;i+=9){
   const mapped=uv?.[2*i/3]>=0;
   const floor=mode===5&&Math.max(p[i+1],p[i+4],p[i+7])<.07?obj.deckLight:null;
   const grain=!mapped&&e[i/3]<=0&&(metal||cloth&&e[i/3]<0)?detail:null;
   // Project in local coordinates so the plate and twill grain follow moving parts.
   const vertical=Math.abs(n[i+1])>.55,side=!vertical&&Math.abs(n[i])>.55;
   const repeat=cloth?2.4:mode===5?.13:mode===9?.043:.92;
   let behind=0;
   for(let v=0;v<3;v++){
    const j=i+v*3,x=p[j],y=p[j+1],z=p[j+2],q=frustum[v],k=j/3;
    q[0]=off[0]+rx[0]*x+rx[1]*y+rx[2]*z;
    q[1]=off[1]+ry[0]*x+ry[1]*y+ry[2]*z;
    q[2]=off[2]+rz[0]*x+rz[1]*y+rz[2]*z;
    if(q[2]<near)behind++;
    q[3]=grain?(side?z:x)*repeat:uv?.[2*k]??-1;
    q[4]=grain?(vertical?z:y)*repeat:uv?.[2*k+1]??0;
    const nx=n[j],ny=n[j+1],nz=n[j+2];
    const norm=1/(Math.sqrt((nx*invScale[0])**2+(ny*invScale[1])**2+(nz*invScale[2])**2)||1);
    const diffuse=Math.max(0,(nx*key[0]+ny*key[1]+nz*key[2])*norm);
    const bounce=Math.max(0,(nx*fill[0]+ny*fill[1]+nz*fill[2])*norm);
    const ambient=.47+.08*(nx*sky[0]+ny*sky[1]+nz*sky[2])*norm;
    q[5]=ambient+diffuse*(actor?.58:.65)+bounce*.24+Math.max(0,e[k]||0);
    if(floor){q[6]=(x-floor.x0)*floor.density;q[7]=(z-floor.z0)*floor.density}
   }
   if(behind===3)continue;
   const levels=mapped?material:grain;
   if(!behind){this.triangle(...frustum,c,i,levels,!!grain,floor);continue}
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
   for(let v=2;v<clip.length;v++)this.triangle(clip[0],clip[v-1],clip[v],c,i,levels,!!grain,floor);
  }
 }
 triangle(a,b,c,colors,at,levels,grain=false,floor=null){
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
  const ua=a[3]*za,va=a[4]*za;
  let duX=0,duY=0,dvX=0,dvY=0,map=null;
  if(levels){
   const first=levels[0],texels=Math.abs((b[3]-a[3])*(c[4]-a[4])-(c[3]-a[3])*(b[4]-a[4]))*first.w*first.h;
   const lod=Math.min(levels.length-1,Math.max(0,Math.round(.5*Math.log2(Math.max(1,texels/Math.abs(area))))));
   map=levels[lod];
   duX=dx(ua,b[3]*zb,c[3]*zc);duY=dy(ua,b[3]*zb,c[3]*zc);
   dvX=dx(va,b[4]*zb,c[4]*zc);dvY=dy(va,b[4]*zb,c[4]*zc);
  }
  let fa=0,ga=0,dfX=0,dfY=0,dgX=0,dgY=0;
  if(floor){
   fa=a[6]*za;ga=a[7]*za;
   dfX=dx(fa,b[6]*zb,c[6]*zc);dfY=dy(fa,b[6]*zb,c[6]*zc);
   dgX=dx(ga,b[7]*zb,c[7]*zc);dgY=dy(ga,b[7]*zb,c[7]*zc);
  }
  const red=255*colors[at],green=255*colors[at+1],blue=255*colors[at+2];
  const slope=dxC/dyC,upper=dyB?dxB/dyB:0,lower=cy!==by?(cx-bx)/(cy-by):0;
  const last=Math.min(h,Math.ceil(cy-.5));
  for(let y=Math.max(0,Math.ceil(ay-.5));y<last;y++){
   const row=y+.5-ay,edge=ax+row*slope,other=y+.5<by?ax+row*upper:bx+(y+.5-by)*lower;
   const left=Math.max(0,Math.ceil(Math.min(edge,other)-.5)),right=Math.min(w,Math.ceil(Math.max(edge,other)-.5));
   const col=left+.5-ax;
   let z=za+row*dzY+col*dzX,lum=la+row*dlY+col*dlX;
   let u=ua+row*duY+col*duX,v=va+row*dvY+col*dvX;
   const floorU=fa+row*dfY+col*dfX,floorV=ga+row*dgY+col*dgX;
   for(let x=left,idx=y*w+left;x<right;x++,idx++,z+=dzX,lum+=dlX,u+=duX,v+=dvX){
    if(z<=depth[idx])continue;
    depth[idx]=z;const at=idx*4;let light=lum/z;
    if(floor){
     const fx=(floorU+(x-left)*dfX)/z-.5,fy=(floorV+(x-left)*dgX)/z-.5,tx=Math.floor(fx),ty=Math.floor(fy);
     if(tx>=0&&tx+1<floor.w&&ty>=0&&ty+1<floor.h){
      const i=ty*floor.w+tx,values=floor.pixels,u=fx-tx,v=fy-ty;
      const lower=values[i]+u*(values[i+1]-values[i]),upper=values[i+floor.w]+u*(values[i+floor.w+1]-values[i+floor.w]);
      light*=(lower+v*(upper-lower))/255;
     }
    }
    if(map&&grain){
     const tu=u/z,tv=v/z,tx=Math.floor((tu-Math.floor(tu))*map.w),ty=Math.floor((tv-Math.floor(tv))*map.h);
     const matLight=light*(.52+map.pixels[(ty*map.w+tx)*4]/255*1.12);
     pixels[at]=red*matLight;pixels[at+1]=green*matLight;pixels[at+2]=blue*matLight;
    }else if(map){
     const tx=Math.max(0,Math.min(map.w-1,Math.floor(u/z*map.w))),ty=Math.max(0,Math.min(map.h-1,Math.floor(v/z*map.h)));
     const source=(ty*map.w+tx)*4;
     pixels[at]=map.pixels[source]*light;pixels[at+1]=map.pixels[source+1]*light;pixels[at+2]=map.pixels[source+2]*light;
    }else{
     pixels[at]=red*light;pixels[at+1]=green*light;pixels[at+2]=blue*light;
    }
    pixels[at+3]=255;
   }
  }
 }
}
