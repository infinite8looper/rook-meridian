'use strict';
// Row 33 of the fitted head crosses the seam between the lips, in head coordinates.
const crewLipY=1.335+.346*29/90-1.392;
// Heights on the fitted Hearth skull, shared by the sockets, eye
// shader and admission band sightline. The donor centre is .144 m.
const boothEyeHeight={rook:.1454,kade:.154,bartender:.15};
const boothEyeDepth={rook:.0855,kade:.107};
function crewJawWeight(x,y,z,edge){
 if(y>crewLipY+.001||Math.abs(y-crewLipY)<.001&&edge!==-3)return 0;
 return smoothStep(clamp((z-.053)/.042,0,1))*(1-smoothStep(clamp((Math.abs(x)-.018)/.032,0,1)))*
   smoothStep(clamp((y+.012)/.062,0,1));
}
const rgb=h=>{const n=parseInt(String(h).replace('#',''),16);return [n>>16&255,n>>8&255,n&255].map(x=>x/255)};
// A material map can cover selected faces of a mesh alongside its normal paint and metal.
function mapSurfaceTriangles(mesh,start,end,map){
 mesh.uv??=[];
 for(let i=start;i<end;i+=9){
  const center=[0,1,2].map(k=>(mesh.p[i+k]+mesh.p[i+k+3]+mesh.p[i+k+6])/3);
  const uv=[i,i+3,i+6].map(j=>map(mesh.p[j],mesh.p[j+1],mesh.p[j+2],center));
  if(uv.every(Boolean))for(let k=0;k<3;k++){
   const at=(i/3+k)*2;mesh.uv[at]=uv[k][0];mesh.uv[at+1]=uv[k][1];
  }
 }
}
function atlasQuarter(panel,u,v){
 return [((panel%2)+clamp(u,.004,.996))*.5,(Math.floor(panel/2)+clamp(v,.004,.996))*.5];
}
function sphereMesh(lon=44,lat=26){
 const p=[],n=[],c=[],e=[];
 const vert=(i,j)=>{const a=i/lon*Math.PI*2,b=j/lat*Math.PI-Math.PI/2; return [Math.cos(b)*Math.sin(a),Math.sin(b),Math.cos(a)*Math.cos(b)]};
 for(let i=0;i<lon;i++)for(let j=0;j<lat;j++)for(let [x,y] of [[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]]){let a=vert(x,y);p.push(...a);n.push(...a);c.push(.8,.85,.9);e.push(0)}
 return {p,n,c,e}
}
// Heights are local to the crew's neck pivot. Both renderers keep the skin
// at the collar with the torso and apply the full head turn above the jaw.
// Start the twist low in the fitted pilots’ necks. A short blend
// near the hinge folds the skin on the inside of Rook’s turn.
const boothCollar=-.065;
const collarHeight=-.006,jawHeight=.072,chinHeight=.008,jawBack=.013,jawFront=.075;
const shoulderStart=-.095,shoulderEnd=.030;
const commonGL=`
precision highp float;
uniform vec3 eye,vr,vu,vf; uniform vec2 lens;
vec4 projectRelative(vec3 rel){float d=dot(rel,vf);return vec4(dot(rel,vr)/lens.x,dot(rel,vu)/lens.y,d-0.3,d);}
vec4 project(vec3 w){return projectRelative(w-eye);}
`;
// Subtract in JavaScript double precision before packing the GPU streams.
// A centimetre-wide nozzle or beam can share a float with its centre out in
// the outer systems. World coordinates remain available to simulation and Canvas.
function relativeVertexBuffer(vertices,stride,eye){
 const packed=new Float32Array(vertices);
 for(let i=0;i<packed.length;i+=stride){
  packed[i]=vertices[i]-eye[0];packed[i+1]=vertices[i+1]-eye[1];packed[i+2]=vertices[i+2]-eye[2];
 }
 return packed;
}
// Canvas has no triplanar ice material. These are the GPU ice terms for a mesh
// without mapped coordinates: albedo is .33 + 1.22 times the mean of
// art/orbital-ice.webp (.613, .692, .754), and ambient is the shader's blue
// sky term (.08, .105, .15) at display gamma, scaled to the Canvas floor of .38.
const canvasIce=Object.freeze({albedo:Object.freeze([1.078,1.174,1.250]),ambient:Object.freeze([.329,.373,.438])});
// A turn changes the screen position of a distant structure much faster than
// it changes the view of its surfaces. For a vertex v in the unit bounding
// sphere, the pixel offset from the projected centre is (x.v,y.v)/(1+z.v).
function canvasFootprint(matrix,offset,sx,sy,radius){
 const k=radius/offset[2],z=V.mul(matrix[2],k);
 const row=(i,f)=>matrix[i].map((a,j)=>f*(k*a-z[j]*offset[i]/offset[2]));
 return {x:row(0,sx),y:row(1,-sy),z};
}
function canvasReprojection(old,next){
 const {x,y,z}=old,xx=V.dot(x,x),xy=V.dot(x,y),yy=V.dot(y,y),det=xx*yy-xy*xy;
 if(!(det>1e-8))return null;
 // Fit each new row to the old pair. Reject a change of viewpoint that
 // would expose depth or require too much magnification of the old pixels.
 function fit(row){
  const u=V.dot(row,x),v=V.dot(row,y);
  return [(u*yy-v*xy)/det,(v*xx-u*xy)/det];
 }
 const [a,c]=fit(next.x),[b,d]=fit(next.y);
 if(a*d-b*c<=0||Math.hypot(a-1,b,c,d-1)>.24)return null;
 const residual=(row,u,v)=>Math.hypot(...row.map((n,i)=>n-u*x[i]-v*y[i]));
 const error=Math.hypot(residual(next.x,a,c),residual(next.y,b,d));
 // Bound both the numerator residual and the change in perspective
 // division over the entire sphere, including the near edge.
 const near=1-V.len(next.z),prior=1-V.len(z);
 if(near<=0||prior<=0)return null;
 const size=Math.hypot(...next.x,...next.y);
 const drift=(error+size*V.len(V.sub(next.z,z))/near)/prior;
 return drift<.36?[a,b,c,d]:null;
}
function paintCanvasPicture(ctx,[image,x,y,,transform]){
 if(!transform){ctx.drawImage(image,x,y);return}
 ctx.save();
 ctx.transform(...transform);
 ctx.drawImage(image,x,y);
 ctx.restore();
}
// Smooth vertex normals describe reflected light. Visibility at a grazing angle
// depends on the triangle plane, otherwise alternating faces vanish on a limb.
const canvasFacingCache=new WeakMap();
function canvasFacingNormals(mesh){
 if(canvasFacingCache.has(mesh))return canvasFacingCache.get(mesh);
 const {p,n}=mesh;
 let faces=null;
 for(let i=0;i<p.length;i+=9){
  if(n[i]===n[i+3]&&n[i]===n[i+6]&&n[i+1]===n[i+4]&&n[i+1]===n[i+7]&&n[i+2]===n[i+5]&&n[i+2]===n[i+8])continue;
  if(!faces){
   faces=new Float32Array(p.length/3);
   for(let j=0;j<p.length;j+=9){const k=j/3;faces[k]=n[j];faces[k+1]=n[j+1];faces[k+2]=n[j+2]}
  }
  const ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2];
  const bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2];
  const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
  if(x===0&&y===0&&z===0)continue;
  // Some mesh authors specify the visible side with normals of opposite
  // handedness to the winding. Keep that side when replacing the smooth normal.
  const alignment=x*(n[i]+n[i+3]+n[i+6])+y*(n[i+1]+n[i+4]+n[i+7])+z*(n[i+2]+n[i+5]+n[i+8]);
  const sign=alignment<0?-1:1,k=i/3;
  faces[k]=sign*x;faces[k+1]=sign*y;faces[k+2]=sign*z;
 }
 canvasFacingCache.set(mesh,faces);return faces;
}
// Scratch storage for the Canvas painter, shared by every mesh and grown to the
// largest one drawn. xy holds up to five clipped corners for each triangle.
const canvasFaces={xy:new Float64Array(0),first:new Int32Array(0),size:new Uint8Array(0),depth:new Float64Array(0),bits:null,ink:new Int32Array(0),
 textureAt:new Int32Array(0),lightInk:new Int32Array(0),shade:new Float64Array(0),part:new Uint16Array(0),order:new Int32Array(0),spare:new Int32Array(0),styles:[],bins:new Int32Array(256),
 low:new Uint8Array(new Uint32Array([1]).buffer)[0]===1?0:1};
function growCanvasFaces(count){
 const f=canvasFaces,room=Math.max(256,Math.ceil(count*1.25));
 f.xy=new Float64Array(room*10);f.first=new Int32Array(room);f.size=new Uint8Array(room);f.depth=new Float64Array(room);f.bits=new Uint32Array(f.depth.buffer);
 f.ink=new Int32Array(room);f.textureAt=new Int32Array(room);f.lightInk=new Int32Array(room);f.part=new Uint16Array(room);f.shade=new Float64Array(room);f.order=new Int32Array(room);f.spare=new Int32Array(room);
}
const canvasHex=Array.from({length:256},(_,i)=>(i<16?'0':'')+i.toString(16));
const canvasInk=colour=>'#'+canvasHex[colour>>16]+canvasHex[colour>>8&255]+canvasHex[colour&255];
// Busy ports can have several complete trains and their fittings in view.
// For opaque, untextured metal entirely in front of the near plane the
// painter can submit straight triangles without the clipping, atlas, lamp
// and reflection machinery. Keep the same painter order and subpixel grid.
function projectCanvasMetal(o,facing,stride,eye,matrix,offset,light,sx,sy,w,h,tile,sampled,slot,fog,visibility,total,at){
 const {p,n,c,e,wearFaces}=o.obj.m,{scale,finish}=o;
 const {xy,first,size,depth,shade,ink,textureAt,lightInk,part}=canvasFaces;
 const [[m00,m01,m02],[m10,m11,m12],[m20,m21,m22]]=matrix;
 const [ox,oy,oz]=offset,[ex,ey,ez]=eye,[lx,ly,lz]=light;
 const {min,max,round,hypot}=Math;
 for(let i=0,j=0;i<p.length;i+=9,j+=stride){
  const ax=p[i],ay=p[i+1],az=p[i+2];
  if(facing[j]*(ex-ax)+facing[j+1]*(ey-ay)+facing[j+2]*(ez-az)<0)continue;
  const bx=p[i+3],by=p[i+4],bz=p[i+5],cx=p[i+6],cy=p[i+7],cz=p[i+8];
  const za=oz+m20*ax+m21*ay+m22*az,zb=oz+m20*bx+m21*by+m22*bz,zc=oz+m20*cx+m21*cy+m22*cz;
  const x0=w*.5+(ox+m00*ax+m01*ay+m02*az)*sx/za,y0=h*.5-(oy+m10*ax+m11*ay+m12*az)*sy/za;
  const x1=w*.5+(ox+m00*bx+m01*by+m02*bz)*sx/zb,y1=h*.5-(oy+m10*bx+m11*by+m12*bz)*sy/zb;
  const x2=w*.5+(ox+m00*cx+m01*cy+m02*cz)*sx/zc,y2=h*.5-(oy+m10*cx+m11*cy+m12*cz)*sy/zc;
  if(!tile){
   if(max(x0,x1,x2)<0||min(x0,x1,x2)>w||max(y0,y1,y2)<0||min(y0,y1,y2)>h)continue;
  }else if(sampled&&total>=32&&CanvasPatches.missesSamples(min(x0,x1,x2),max(x0,x1,x2),min(y0,y1,y2),max(y0,y1,y2)))continue;
  const nx=n[i],ny=n[i+1],nz=n[i+2],length=hypot(nx/scale[0],ny/scale[1],nz/scale[2])||1;
  const value=.38+.82*max(0,(nx*lx+ny*ly+nz*lz)/length)+max(0,e[i/3]||0);
  const tag=finish&&wearFaces?.[i/9],tone=tag?hullFinishTones[hullPlateTone(tag,finish)]:null;
  let r=min(1,max(0,c[i]*(tone?tone[0]:1)*value));
  let g=min(1,max(0,c[i+1]*(tone?tone[1]:1)*value));
  let blue=min(1,max(0,c[i+2]*(tone?tone[2]:1)*value));
  if(fog){
   r=fog[0]+(r-fog[0])*visibility;
   g=fog[1]+(g-fog[1])*visibility;
   blue=fog[2]+(blue-fog[2])*visibility;
  }
  xy[at]=x0;xy[at+1]=y0;xy[at+2]=x1;xy[at+3]=y1;xy[at+4]=x2;xy[at+5]=y2;
  first[total]=at;size[total]=3;depth[total]=(za+zb+zc)/3;shade[total]=value;
  textureAt[total]=lightInk[total]=-1;part[total]=slot;
  ink[total]=round(r*255)<<16|round(g*255)<<8|round(blue*255);
  at+=6;total++;
 }
 return total;
}
// Far-to-near order of the first count records: the same order as a stable
// sort((a,b)=>b.depth-a.depth). Positive doubles order as their bit patterns,
// so a byte-wise radix pass per differing byte replaces the comparisons.
function sortCanvasFaces(count,positive){
 const f=canvasFaces,depth=f.depth;let order=f.order;
 if(!positive){
  // Not expected after near clipping: keep the comparison sort's own answer.
  const sorted=Array.from({length:count},(_,i)=>i).sort((a,b)=>depth[b]-depth[a]);
  for(let i=0;i<count;i++)order[i]=sorted[i];
  return order;
 }
 if(count<=24){
  for(let i=0;i<count;i++){const d=depth[i];let j=i-1;while(j>=0&&depth[order[j]]<d){order[j+1]=order[j];j--}order[j+1]=i}
  return order;
 }
 for(let i=0;i<count;i++)order[i]=i;
 const bits=f.bits,bins=f.bins;let spare=f.spare;
 for(let byte=0;byte<8;byte++){
  const word=byte<4?f.low:1-f.low,shift=8*(byte&3);
  bins.fill(0);
  for(let i=0;i<count;i++)bins[255-(bits[2*i+word]>>>shift&255)]++;
  if(bins[255-(bits[word]>>>shift&255)]===count)continue;
  let sum=0;for(let b=0;b<256;b++){const size=bins[b];bins[b]=sum;sum+=size}
  for(let i=0;i<count;i++){const t=order[i];spare[bins[255-(bits[2*t+word]>>>shift&255)]++]=t}
  const swap=order;order=spare;spare=swap;
 }
 return order;
}
// At a fixed heading a point at depth z moves by (dz*x - dx*f)/(z-dz)
// along a screen axis measured from the centre. Half the largest possible
// inverse depth minimises the worst error over the whole visible wall.
// Always start from the last real painting, never a resampled copy.
function canvasWallView(old,view){
 if(!old||old.mesh!==view.mesh||old.material!==view.material||old.key!==view.key||
    Math.abs(old.visibility-view.visibility)>.0015)return null;
 const {w,h,sx,sy,offset}=view;
 const dx=old.offset[0]-offset[0],dy=old.offset[1]-offset[1],dz=old.offset[2]-offset[2];
 const x=dz*w*.5,y=dz*h*.5,tx=sx*dx,ty=sy*dy;
 // The new frustum must stay inside the previous one, including the
 // nearest spires. Retreat and strafe would expose unpainted borders.
 if(dz<0||Math.abs(tx)>x||Math.abs(ty)>y||old.nearest<=dz)return null;
 const k=.5/(old.nearest-dz);
 if(Math.hypot(x+Math.abs(tx),y+Math.abs(ty))*k>.45)return null;
 return [-(x+tx)*k,(ty-y)*k,w*(1+dz*k),h*(1+dz*k)];
}

// The Canvas orbital backdrop samples the same world rays as the WebGL sky shader.
// Interpolate short scanline spans except at the poles, where longitude is singular.
function projectCanvasPanorama(source,sw,sh,output,w,h,basis,lens){
 const [right,up,forward]=basis,dx=2*lens[0]/w,dy=2*lens[1]/h;
 const latitude=sh/Math.PI,longitude=sw/(2*Math.PI),polarLimit=(Math.abs(dx)*32)**2;
 // Interpolate packed red/blue and green separately; the panorama is opaque.
 const mix=(a,b,t)=>{
  const rb=a&0xff00ff,g=a&0xff00;
  return ((rb+((((b&0xff00ff)-rb)*t)>>8))&0xff00ff)|((g+((((b&0xff00)-g)*t)>>8))&0xff00);
 };
 for(let y=0;y<h;y++){
  const ny=(h-1-2*y)*dy*.5,centerX=forward[0]+up[0]*ny,centerY=forward[1]+up[1]*ny,centerZ=forward[2]+up[2]*ny;
  let nx=(1-w)*dx*.5,rx=centerX+right[0]*nx,ry=centerY+right[1]*nx,rz=centerZ+right[2]*nx;
  let horizontal=rx*rx+rz*rz;
  let u=(Math.atan2(rx,rz)+Math.PI)*longitude-.5,v=(Math.PI/2-Math.atan2(ry,Math.sqrt(horizontal)))*latitude-.5;
  let dest=y*w;
  for(let x=0;x<w;){
   const n=Math.min(horizontal<polarLimit?1:8,w-x);
   nx=(2*(x+n)+1-w)*dx*.5;rx=centerX+right[0]*nx;ry=centerY+right[1]*nx;rz=centerZ+right[2]*nx;horizontal=rx*rx+rz*rz;
   const nextU=(Math.atan2(rx,rz)+Math.PI)*longitude-.5,nextV=(Math.PI/2-Math.atan2(ry,Math.sqrt(horizontal)))*latitude-.5;
   let span=nextU-u;
   if(span>sw*.5)span-=sw;else if(span< -sw*.5)span+=sw;
   const du=span/n,dv=(nextV-v)/n;
   for(let j=0;j<n;j++,u+=du,v+=dv){
    const wrapped=u<0?u+sw:u>=sw?u-sw:u,clamped=v<0?0:v>sh-1?sh-1:v;
    const ix=Math.floor(wrapped),iy=Math.floor(clamped),ix1=ix+1===sw?0:ix+1;
    const row=iy*sw,row1=iy+1===sh?row:row+sw,fx=(wrapped-ix)*256|0,fy=(clamped-iy)*256|0;
    const top=mix(source[row+ix],source[row+ix1],fx),bottom=mix(source[row1+ix],source[row1+ix1],fx);
    output[dest++]=0xff000000|mix(top,bottom,fy);
   }
   u=nextU;v=nextV;x+=n;
  }
 }
}

// Four sector lights and two ship reflections can overlap during a jump.
const maxSystemLightRays=6;
function fitSystemLights(sample){
 if(!sample||sample.rays.length<=maxSystemLightRays)return sample;
 const rays=[];
 for(const ray of sample.rays){
  if(!ray.rgb.some(Boolean)||!ray.axis.some(Boolean))continue;
  const same=rays.find(r=>r.axis.every((v,i)=>v===ray.axis[i]));
  if(same)same.rgb=V.add(same.rgb,ray.rgb);
  else rays.push({axis:ray.axis,rgb:ray.rgb});
 }
 if(rays.length<=maxSystemLightRays)return {...sample,rays};
 // Beyond the budget, keep the brightest highlights. A Lambertian source
 // averaged over all surface normals contributes one quarter of its RGB.
 const luminance=ray=>.2126*ray.rgb[0]+.7152*ray.rgb[1]+.0722*ray.rgb[2];
 rays.sort((a,b)=>luminance(b)-luminance(a));
 const ambient=sample.ambient.slice();
 for(const ray of rays.splice(maxSystemLightRays))
  for(let k=0;k<3;k++)ambient[k]+=.25*ray.rgb[k];
 return {...sample,ambient,rays};
}
// A WebGL surface cannot also supply a 2D context. Keep the original
// canvas for the restore event and let its owner move the temporary
// surface between pages as usual. Controls belong to the UI above it.
function watchDisplay(initial,install){
 if(!initial.gl)return;
 const {canvas,showroom}=initial;
 let fallback;
 canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  if(fallback)return;
  const replacement=canvas.cloneNode(false);
  fallback=new SpaceRenderer(replacement,showroom,true);
  fallback.showroom=showroom;
  canvas.replaceWith(replacement);
  install(fallback);
 });
 canvas.addEventListener('webglcontextrestored',()=>{
  if(!fallback)return;
  // All programs, buffers and textures need rebuilding, even when the
  // browser returns the original WebGLRenderingContext object.
  let fresh;
  try{fresh=new SpaceRenderer(canvas,showroom)}
  catch(error){console.warn('Continuing in Canvas mode',error);return}
  if(!fresh.gl||fresh.gl.isContextLost())return;
  fresh.showroom=showroom;
  canvas.style.cssText=fallback.canvas.style.cssText;
  fallback.canvas.replaceWith(canvas);
  fallback=null;
  install(fresh);
 });
}
class SpaceRenderer{
 constructor(canvas,alpha=false,software=false){
  const options={alpha,antialias:true,powerPreference:'high-performance'};
  this.canvas=canvas;this.gl=software?null:canvas.getContext('webgl',options)||canvas.getContext('experimental-webgl',options);
  this.cache=new Map();this.images=new Map();this.sphere=sphereMesh();this.cam={eye:[0,0,-10],basis:V.basis(),fov:1.02};this.lens=[1,1];
  if(!this.gl){
   // Keep the projected terrain tiles and the frame readback on the same
   // software raster path when the browser cannot provide a WebGL context.
   this.ctx=canvas.getContext('2d',{willReadFrequently:true});return;
  }
  const gl=this.gl;
  // Surface-light maps pack two bytes per sample, including odd-width decks.
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  this.anisotropicFilter=gl.getExtension('EXT_texture_filter_anisotropic');
  if(this.anisotropicFilter)this.surfaceAnisotropy=Math.min(4,gl.getParameter(this.anisotropicFilter.MAX_TEXTURE_MAX_ANISOTROPY_EXT));
  this.planetGradients=!!(gl.getExtension('OES_standard_derivatives')&&gl.getExtension('EXT_shader_texture_lod'));
  const planetSampling=this.planetGradients?`vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x=fract(dx.x+.5)-.5;dy.x=fract(dy.x+.5)-.5;return texture2DGradEXT(source,uv,dx,dy);`:`return texture2D(source,uv);`;
  const program=(vs,fs)=>{const shaders=[gl.VERTEX_SHADER,gl.FRAGMENT_SHADER].map((t,i)=>{let s=gl.createShader(t); gl.shaderSource(s,i?fs:vs);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s});let p=gl.createProgram();shaders.forEach(s=>gl.attachShader(p,s));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p};
  // Use the regional sky's painted dust as the local cloud field. Both
  // surfaces and empty space converge to the same color along a sightline.
  const cloudLight=gloamingGL+`
  uniform sampler2D interstellarMap;uniform float interstellarMix,cloudScatter,skyFogPath,orbitalColumn;uniform vec4 clearPocket,sheetEye;uniform mat3 sheet;
  float cloudPath(vec3 ray,float distanceToHull){
    if(sheetEye.w>0.){
      vec3 v=sheet*ray;
      float a=dot(v,v),b=dot(sheetEye.xyz,v);
      float exitAt=(sqrt(max(0.,b*b+a*(1.-dot(sheetEye.xyz,sheetEye.xyz))))-b)/a;
      return min(distanceToHull,max(0.,exitAt));
    }
    if(clearPocket.w<=0.)return distanceToHull;
    float along=dot(clearPocket.xyz,ray),disc=along*along+clearPocket.w*clearPocket.w-dot(clearPocket.xyz,clearPocket.xyz);
    if(disc<=0.)return distanceToHull;
    float halfChord=sqrt(disc),entry=max(0.,along-halfChord),exitAt=min(distanceToHull,along+halfChord);
    return distanceToHull-max(0.,exitAt-entry);
  }
  vec3 nebulaLight(vec3 color,vec3 dir){
    if(interstellarMix<=0.)return color;
    vec3 weights=pow(abs(dir),vec3(6.));weights/=max(.001,weights.x+weights.y+weights.z);
    vec3 p=dir*2.8+vec3(.47,-.56,.83)+.09*sin(dir.yzx*11.);
    float filaments=dot(weights,vec3(texture2D(interstellarMap,p.zy).r,texture2D(interstellarMap,p.xz).r,texture2D(interstellarMap,p.xy).r));
    float density=smoothstep(.014,.22,dot(color,vec3(.23,.59,.18)));
    return color*(1.+(filaments-.5)*1.9*density*interstellarMix);
  }
  uniform vec3 surfaceUp;
  vec3 cloudLight(sampler2D atlas, vec3 dir, vec3 observer, vec3 tint,float sight){
    if(dot(surfaceUp,surfaceUp)>.5){
      float height=max(0.,dot(dir,surfaceUp));
      float falloff=exp(-3.35*height);
      float sun=pow(max(0.,dot(dir,normalize(vec3(-.52,.68,-.49)))),12.);
      return mix(vec3(.18,.34,.51),tint,falloff)+vec3(.26,.19,.09)*sun;
    }
    if(sheetEye.w>0.)return tint*(.84+.12*dir.y);
    vec3 q=normalize(dir+sin(observer*.00028)*.14);
    vec2 uv=vec2(.5+atan(q.x,q.z)/6.283185,.5-asin(clamp(q.y,-1.,1.))/3.14159);
    vec3 dust=texture2D(atlas,uv).rgb;
    float light=dot(dust,vec3(.26,.54,.20));
    if(cloudScatter>.5){
      // Coloured light scattered through a dense gas bank has broad gradients.
      // Blend the distant sky and every hull on the same sightline toward that light.
      float bank=.5+.24*sin(dot(q,vec3(2.3,3.1,2.6)))+.16*sin(dot(q,vec3(-4.2,2.1,.7))+.55);
      vec3 ambient=tint*(.40+.47*bank+.19*light)+dust*vec3(.035,.045,.065);
      return shelfAir.x>0.||shelfLightning.x>0.?shelfCloud(ambient,dir,observer,sight):ambient;
    }
    return nebulaLight(tint*(.28+1.85*light)+dust*vec3(.48,.44,.37),dir);
  }`;
  const hazeColour=index=>'vec3('+orbitalHazeColours[index].map(channel=>channel.toFixed(2)).join(',')+')';
  // Leave space for the camera and the other scene uniforms. Some
  // WebGL 1 drivers reject dynamic uniform indexing even when there is
  // enough storage. Link the ordinary scene shader if that happens.
  const sceneProgram=(vs,fs)=>{
   if(gl.getParameter?.(gl.MAX_VERTEX_UNIFORM_VECTORS)>=512){
    try{
     const linked=program('#define CAST_RIG 1\n'+vs,fs);
     this.castRig=true;
     return linked;
    }catch(error){
     if(!(error instanceof Error))throw error;
     console.warn('Using CPU character poses',error);
    }
   }
   return program(vs,fs);
  };
  this.geo=sceneProgram(commonGL+`
  attribute vec3 aP,aN,aC,aSpeech,aSpeechN,aPanel; attribute float aE; attribute vec2 aUV; varying vec2 surfaceUV; varying vec3 portraitUV; uniform float portraitFit; uniform mat3 orient; uniform vec3 relativePos,scale; varying vec3 normal,col,loc,fromEye,localN; varying float em;
  uniform vec2 hullFinish;uniform vec3 jawLine[3];uniform vec4 fault,grain,jointRotation,cuffPlane,cuffEdge;uniform float rockVein,jawOpen,sleeveJoint,fittedSpeech;
  #ifdef CAST_RIG
  uniform vec4 castRows[402],castControls;
  // The fitted cast owns the two speech attributes only during these
  // draws. Position and normal share an affine blend in rest space.
  void castPose(inout vec3 point,inout vec3 n){
   // The integer part names the finish. Signed sub-half-metre finger
   // offsets share the attribute so the rig still fits WebGL 1.
   float f=floor(aSpeechN.z+.5);
   if(aP.y>1.32){
    point.y-=dot(aSpeechN.xy,castControls.zw);
    // The first joint is numbered one. Its preceding two rows carry
    // the timed facial controls. Match deform() in motor-cast.js.
    if(castRows[2].x>0.){
     vec4 act=castRows[0],lips=castRows[1];
     vec4 face=castRows[2];
     float d=castControls.w*aSpeechN.y;
     point.z+=d*(aP.y-face.y-.5*d)*face.z;
     point.yz+=vec2(.0045,.003)*(face.w*4.*(aSpeechN.z-f));
     float lip=aPanel.z;
     bool upper=aP.y>1.609;
     if(upper){
      // The brow rises on one field and knits on the other.
      point.y+=aPanel.y*act.y-.0036*lip*(face.x-2.);
      point.x-=sign(aP.x-lips.w)*.0022*lip*(face.x-2.);
     }else{
      point.x+=aPanel.x*(act.x+.62*act.z-.35*act.w)-(aP.x-lips.w)*abs(lip)*act.w*.22;
      point.y+=aPanel.y*act.x-lip*lips.x*.001+max(0.,lip)*lips.z*.002-min(0.,lip)*lips.y*.003;
      point.z+=abs(lip)*(.005*act.w-.002*act.x)+min(0.,lip)*lips.y*.002-castControls.z*aSpeechN.x*.31;
     }
    }
   }
   else point+=vec3(aSpeechN.xy,aSpeechN.z-f)*castControls.y;
   int i=int(aSpeech.x)*3,j=int(aSpeech.y)*3;
   vec4 x=mix(castRows[i],castRows[j],aSpeech.z);
   vec4 y=mix(castRows[i+1],castRows[j+1],aSpeech.z);
   vec4 z=mix(castRows[i+2],castRows[j+2],aSpeech.z);
   vec4 v=vec4(point,1.);
   point=vec3(dot(x,v),dot(y,v),dot(z,v));
   // Light the locks as one head of hair. Each lock's own round side makes rope.
   if(f==1.)n=normalize(mix(n,normalize(aP-vec3(0.,1.64,.01)),.5));
   n=normalize(vec3(dot(x.xyz,n),dot(y.xyz,n),dot(z.xyz,n)));
   vec3 wn=orient*n,view=-relativePos-orient*point;
   // castControls.x is the width of a pixel one metre away. A lock thinner
   // than the sample grid breaks into flecks. Give each fibre enough width
   // to stay continuous and light the blurred lock from its visible side.
   float footprint=min(.005,castControls.x*length(view));
   view=normalize(view);
   if(f==1.){
    point+=n*.36*footprint;
    float blur=smoothstep(.0005,.0024,footprint);
    wn=normalize(wn*(dot(wn,view)<0.?1.-2.*blur:1.)+view*.85*blur);
    n=wn*orient;
   }
   float facing=min(1.,abs(dot(view,wn)));
   float day=max(0.,dot(wn,vec3(-.802,.54,-.257)));
   float edge=(1.-facing)*(1.-facing)*day*(f==1.?.06:f==2.?.33:.28);
   float shine=max(0.,dot(wn,normalize(view+vec3(.488,.814,-.315))));
   float gloss=pow(shine,f==3.?64.:f==4.?24.:16.)*(f==3.?.38:f==4.?.108:f==1.?.035:f==2.?.052:.026);
   bool portrait=f==2.&&aP.y>=1.32;
   float light=(portrait?1.22:f==2.?.765:.91)+.22*day;
   float fill=portrait?.061*sqrt(facing):0.;
   col=aC*light+fill*vec3(.82,.95,1.08)+edge*vec3(.79,.96,1.26)+gloss*vec3(1.,.89,.8);
   if(castRows[2].z>0.&&aP.y>1.32){
    float shade=1.-.41*clamp(-aSpeechN.y*14.,0.,1.);
    float grazing=max(0.,dot(wn,vec3(-.435,.51,-.742)));
    float warm=f==1.?grazing*(.055+.29*(1.-facing)*(1.-facing)):f==2.?.058*shade*(.54+grazing):0.;
    float glint=0.;
    if(aSpeech.x==66.||aSpeech.x==67.)
     glint=.52*pow(max(0.,dot(wn,normalize(view+vec3(0.,.195,0.)))),164.);
    col=col*shade+vec3(1.,.64,.36)*warm+vec3(1.,.9,.76)*glint;
   }
  }
  #endif
  void main(){
   vec3 point=aP,n=aN;col=aC;surfaceUV=aUV;
   if(aE== -15.&&portraitFit==6.&&fittedSpeech>.5){
    col.r=mix(1.,aC.r,smoothstep(.55,1.,jawOpen));
   }
   portraitUV=vec3(0.);
   if(portraitFit>2.5&&aE== -14.){
    // boothJawLight in crew-tailoring.js, evaluated before interpolation.
    float d2=1.;
    for(int i=0;i<2;i++){
     vec3 u=(aP-jawLine[i])*vec3(1.,1.,.68);
     vec3 v=(jawLine[i+1]-jawLine[i])*vec3(1.,1.,.68);
     vec3 diff=u-v*clamp(dot(u,v)/max(.000001,dot(v,v)),0.,1.);
     d2=min(d2,dot(diff,diff));
    }
    // aPanel.z holds the light at rest for throat skin only.
    portraitUV=vec3(aPanel.xy,-(.60+.40*smoothstep(.006,.052,sqrt(d2)))/max(.60,aPanel.z));
   }else if(portraitFit>2.5){
    // Small swatches from the actual leather, patrol canvas and ceramic.
    // Each wraps the local sleeve at a constant physical weave density.
    portraitUV=vec3(aPanel.xy,portraitFit+.375*aPanel.z);
   }else if(portraitFit>.5&&aUV.x>=0.&&aE> -6.5){
    // Textured skin uses its colour slot for the fixed portrait UVs
    // and blend weight. Restore the untextured skin fallback here.
    portraitUV=aC;
    col=vec3(portraitFit<1.5?.74:.639,.486,.384);
   }else if(portraitFit>.5&&aUV.x>=0.&&aE== -10.){
    // The hair colour slot carries the direction of each lock.
    bool rook=portraitFit<1.5;
    vec3 q=rook?mat3(-538.,259.,-.352,7.,-934.,-.141,825.,177.,-.229)*aP
              :mat3(-758.,-228.,.280,-42.,-927.,-.176,-661.,320.,-.309)*aP;
    vec2 px=((rook?vec2(-325.,-59.5):vec2(430.,-32.5))+q.xy)/(1.+q.z)+vec2(836.,470.5);
    float weight;
    vec2 center=rook?vec2(474.,217.):vec2(1268.,219.);
    vec2 uv=(px-center)/(rook?vec2(151.,107.):vec2(141.,91.));
    px=center+(px-center)*.975;
    // Gently contract the crest toward the part so the window
    // beyond the curl cannot stick to a turning head.
    float arc=max(0.,232.-px.y);
    if(rook){
     float left=353.+.0064*arc*arc;
     px.x+=1.36*max(0.,left-px.x);
     float crest=122.+.0035*(px.x-484.)*(px.x-484.)-18.*smoothstep(575.,603.,px.x);
     px.y+=1.20*max(0.,crest-px.y);
    }else{
     px.y+=.18*max(0.,187.-px.y);
     float slope=max(0.,265.-px.y);
     float tip=max(0.,172.-px.y);
     float left=1127.+.0069*slope*slope+.019*tip*tip;
     float right=1383.-.0069*arc*arc;
     px.x+=1.32*max(0.,left-px.x)-1.42*max(0.,px.x-right);
     px.y+=1.29*max(0.,143.+.0019*(px.x-1270.)*(px.x-1270.)-px.y);
    }
    weight=(1.-smoothstep(.81,1.18,length(uv)))*
      smoothstep(-.04,.025,dot(aP,rook?vec3(.8,0.,.6):vec3(-.6,0.,.8)));
    // Do not pull a single projected texel down a foreshortened lock.
    if(rook&&aUV.x>.82&&aUV.y>.914){
     float axial=abs(dot(2.*aC-1.,vec3(.80,.32,.51)));
     float crest=smoothstep(545.,595.,px.x)*smoothstep(0.,38.,237.-px.y);
     float inside=smoothstep(137.,149.,px.y-.23*max(0.,px.x-565.))*(1.-smoothstep(619.,628.,px.x));
     weight=mix(weight,1.,.94*crest*inside*smoothstep(-.04,.002,dot(aP,vec3(.8,0.,.6))));
     weight*=1.-crest*(1.-inside);
     weight*=1.-(.45-.30*crest)*smoothstep(.87,.996,axial);
     weight*=1.-smoothstep(187.,214.,px.y)*smoothstep(519.,532.,px.x)*(1.-smoothstep(592.,610.,px.x));
    }else if(!rook){
     float rim=(1.-smoothstep(1142.,1182.,px.x))*smoothstep(0.,.051,dot(aP,vec3(-.6,0.,.8)));
     weight=mix(weight,1.,.84*rim);
    }
    // The painted light only describes the conversation angle. As a
    // head turns, fall back to the fibres and their moving highlights.
    vec3 axis=rook?vec3(.795,.318,.516):vec3(-.613,.384,.693);
    float matchView=dot(normalize(-relativePos*orient),axis);
    portraitUV=vec3(px/vec2(1672.,941.),weight*smoothstep(.64,.985,matchView));
   }
   if(aE<=-16.&&hullFinish.x>0.){
    float tag=-16.-aE,roll=mod(floor(tag*.5)*hullFinish.x+hullFinish.y,127.);
    roll=mod(roll*roll,127.);
    int tone=mod(tag,2.)>.5&&roll<47.?(roll<25.?5:4):roll<13.?1:roll<25.?2:roll<35.?3:0;
    ${hullFinishTones.slice(1).map((v,i)=>'if(tone=='+(i+1)+')col*=vec3('+v.map(x=>x.toFixed(3)).join(',')+');').join(' ')}
   }
   // The loose ends at the nape belong to the skull, even below the jaw.
   bool hairTip=fittedSpeech>.5&&(aE== -10.||(portraitFit<0.&&aE== -5.5));
   if(jointRotation.w>0.&&!hairTip&&(sleeveJoint>.5?aP.y>${shoulderStart}:aP.y<${jawHeight})){
    // The jaw descends towards the chin. The lips and the projecting chin
    // must stay on the skull even at the height of the back of the collar.
    float f=clamp((aP.z-${jawBack})/${jawFront-jawBack},0.,1.);
    float roof=mix(${jawHeight},${chinHeight},f*f*(3.-2.*f));
    float base=abs(portraitFit)>.5&&portraitFit<2.5?${boothCollar}:${collarHeight};
    float span=roof-base;
    float t=clamp((aP.y-base)/span,0.,1.);
    float weight=1.-t*t*(3.-2.*t);
    // The rotation changes along the neck. Carry the lighting normal with
    // both surface tangents as the head turns over the fixed collar.
    float roofSlope=${(chinHeight-jawHeight)*6/(jawFront-jawBack)}*f*(1.-f);
    vec3 gradient=(-6.*t*(1.-t)/span)*vec3(0.,1.,-t*roofSlope);
    if(sleeveJoint>.5){
     t=clamp((aP.y-(${shoulderStart}))/${shoulderEnd-shoulderStart},0.,1.);
     weight=t*t*(3.-2.*t);
     gradient=vec3(0.,6.*t*(1.-t)/${shoulderEnd-shoulderStart},0.);
    }
    vec4 blend=mix(vec4(0.,0.,0.,1.),jointRotation,weight);
    vec4 q=normalize(blend);
    vec3 flex=cross(jointRotation.xyz,aP)*(2./dot(blend,blend));
    n=normalize((1.+dot(gradient,flex))*n-dot(flex,n)*gradient);
    point+=2.*cross(q.xyz,cross(q.xyz,point)+q.w*point);
    n+=2.*cross(q.xyz,cross(q.xyz,n)+q.w*n);
   }
   if(dot(cuffPlane.xyz,cuffPlane.xyz)>.5){
    // Ease the underside into contact over 14 mm. The derivative
    // of the rounded transition also rotates the fabric normals.
    vec3 up=cuffPlane.xyz;
    float h=dot(point,up)-cuffPlane.w;
    if(h<.014){
     float t=clamp(h/.014,0.,1.);
     float edge=clamp(1.+(dot(point,cuffEdge.xyz)-cuffEdge.w)/.046,0.,1.);
     float contact=edge*edge*(3.-2.*edge);
     float lift=mix(.0002,.014,t*t*(3.-2.*t))-.014*t*t*(1.-t)-h;
     float slope=t*((6.*.0138/.014)*(1.-t)+3.*t-2.);
     vec3 gradient=up*(slope-1.)*contact+cuffEdge.xyz*(lift*6.*edge*(1.-edge)/.046);
     point+=up*lift*contact;
     n=normalize(max(.02,1.+dot(gradient,up))*n-dot(n,up)*gradient);
    }
   }
   if(jawOpen>0.&&fittedSpeech>.5){
    point+=jawOpen*aSpeech;n+=jawOpen*aSpeechN;
    if(portraitFit>5.5){
     // gripArc in crew-tailoring.js
     float arc=mix(.17,.26,smoothstep(-.022,0.,aP.x))*smoothstep(.095,.167,aP.z);
     float bow=4.*jawOpen*(1.-jawOpen)*arc;
     point.yz+=bow*vec2(aSpeech.z,-aSpeech.y);
     n.yz+=bow*vec2(aSpeechN.z,-aSpeechN.y);
    }
    n=normalize(n);
   }else if(jawOpen>0.&&aP.y<${crewLipY+.001}&&(abs(aP.y-${crewLipY})>.001||aE== -3.)){
    float weight=smoothstep(.053,.095,aP.z)*(1.-smoothstep(.018,.050,abs(aP.x)))*smoothstep(-.012,.05,aP.y);
    point.yz-=vec2(.012,.003)*jawOpen*weight;
   }
   if(fault.w>0.){
    float d=dot(point,fault.xyz)-fault.w;
    point=(point-.73*max(0.,d)*fault.xyz)*grain.xyz;
    if(d>0.)n+=fault.xyz*dot(n,fault.xyz)*(.73/.27);
    n=normalize(n/grain.xyz);
    float bed=cos(15.*d+2.*sin(aP.y*4.+grain.w)+grain.w);
    col=aC*(.89+.13*bed)+pow(max(0.,bed),6.)*rockVein+(d>0.?.035:0.);
   }
   #ifdef CAST_RIG
   if(castControls.x>0.)castPose(point,n);
   #endif
   vec3 relative=relativePos+orient*(point*scale);localN=n;normal=normalize(orient*(n/scale));em=aE<=-16.?0.:aE;loc=point;fromEye=-relative;gl_Position=projectRelative(relative);
  }`,
  (this.planetGradients?'#extension GL_OES_standard_derivatives : enable\n#extension GL_EXT_shader_texture_lod : enable\n':'')+`precision highp float;varying vec2 surfaceUV;varying vec3 portraitUV;varying vec3 normal,col,loc,fromEye,localN;varying float em; uniform int mode;uniform vec3 tint;uniform sampler2D tex,envTex,relief,surfaceAtlas;uniform float atlasReady;uniform float hasTex,hasRelief,fogDensity;uniform vec4 deckLightUV;uniform vec4 revealPlane;uniform vec3 fogColor,sceneLight;uniform vec4 systemAmbient;uniform float cloudReflection,jumpHull;uniform int starCount;uniform vec3 starRay[${maxSystemLightRays}],starRGB[${maxSystemLightRays}];uniform float roomLight;uniform mat3 orient;
  uniform vec4 bellSkips;
  uniform float portraitFit;
  uniform vec3 scale;
  uniform vec2 caseFinish;
  uniform vec4 blastLight;
  uniform float siteShadow;
  float siteShade(vec3 point){
    vec2 uv=.5+(point.xy-point.z*vec2(.31,1.))/512.;
    vec2 edge=abs(uv-.5);
    float fade=1.-smoothstep(.46,.495,max(edge.x,edge.y));
    vec2 dx=vec2(.0006,0.),dy=dx.yx;
    float z=(point.z*2.+129.)/255.;
    vec4 top=vec4(texture2D(surfaceAtlas,uv+dx).r,texture2D(surfaceAtlas,uv-dx).r,
                  texture2D(surfaceAtlas,uv+dy).r,texture2D(surfaceAtlas,uv-dy).r);
    return fade*dot(smoothstep(vec4(.001),vec4(.009),top-z),vec4(.25));
  }
  uniform vec4 harbourChart;
  uniform vec4 azureWake;uniform float surveySurface,meshDissolve;uniform vec3 eye;uniform vec2 pupilShift;uniform float fittedSpeech,sleeveJoint;uniform float enclosedWorkroom,workSurfaceY,wetYardTime;uniform vec4 workLamps[3],localLamp[4],localLampColor[4];uniform float materialScale;uniform vec4 stellarOffset,choirLight;uniform sampler2D weatherMap,cloudShell;uniform float cloudCover,cloudPhase,cloudBlend;uniform int surfaceType;uniform float surfaceRadius,weatherPhase,weatherReady;
  ${cloudLight}
  uniform vec4 shellSignal,fault,shellScar;
  ${refineryFinishGL}
  vec4 sphereSample(sampler2D source,vec2 uv){${planetSampling}}
  vec3 orbitalTile(sampler2D map,vec3 p,vec3 w){
    return texture2D(map,p.zy).rgb*w.x+texture2D(map,p.xz).rgb*w.y+texture2D(map,p.xy).rgb*w.z;
  }
  vec4 firstOrbitSample(vec2 uv,float layer){
    return sphereSample(surfaceAtlas,vec2(uv.x,(clamp(uv.y,.5/32.,1.-.5/32.)+layer)*.5));
  }
  vec3 lowOrbit(vec3 base,vec3 l,float closeness,vec3 sun){
    vec3 w=pow(abs(l),vec3(7.));w/=w.x+w.y+w.z;
    // Keep local ridges and cloud cells in flight metres as the globe grows.
    float repeats=max(10.,surfaceRadius/1050.);
    vec3 drift=vec3(.22,.07,-.15)*weatherPhase,texPos=l*repeats;
    if(surfaceType==4){texPos.y*=3.4;texPos+=drift;}
    vec3 field=orbitalTile(relief,texPos,w),fine=orbitalTile(relief,texPos*3.17+vec3(1.7,.59,-2.82),w);
    vec3 terrain=mix(field,fine,.23);float lum=dot(terrain,vec3(.25,.60,.15));
    vec3 painted=base*(.54+1.05*lum)+terrain*.18;
    if(surfaceType==0){
     float sea=smoothstep(-.012,.065,base.b-base.g);
     vec3 water=base*(.90+.18*lum);
     painted=mix(base*(.65+.67*lum)+terrain*.11,water,sea);
     float deck=smoothstep(.37,.85,min(base.r,min(base.g,base.b)));
     // Broad fronts break into smaller, faster scud in low orbit. Sample
     // the same world coordinates for every camera, including patrol feeds.
     vec3 cumulus=orbitalTile(weatherMap,l*12.+drift,w);
     vec3 scud=orbitalTile(weatherMap,l*48.+drift*3.4,w);
     vec3 weights=vec3(.25,.6,.15);
     float cover=dot(mix(cumulus,scud,.29),weights);
     float clouds=smoothstep(.52,.83,cover+.09*deck);
     float lightness=.54+.38*dot(scud,weights);
     painted=mix(painted,vec3(.91,.95,1.)*lightness,weatherReady*clouds*(.64+.28*deck));
    }else if(surfaceType==3||surfaceType==2||surfaceType==1||surfaceType==6){
     vec3 localSun=vec3(dot(orient[0],sun),dot(orient[1],sun),dot(orient[2],sun));
     vec3 slope=localSun-l*dot(l,localSun);
     float sunward=dot(orbitalTile(relief,texPos+slope*.022,w),vec3(.25,.60,.15));
     float ridge=clamp((dot(field,vec3(.25,.60,.15))-sunward)*2.3,-.27,.27);
     if(surfaceType==3)painted=base*(.52+1.30*lum);
     painted*=1.+ridge;
    }
    else if(surfaceType==4){painted=base*(.63+.68*lum);}
    return mix(base,painted,closeness*hasRelief);
  }
  uniform bool outerPlate;
  uniform float wallTime,wallCharge;
  uniform vec4 wallFeeds;
  uniform float canyonPad,cityTime,wickAlarm,paneTime,boothLight,lateLamp,pressLoad,tinPart;
  vec3 detail(vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(5.));w/=max(.001,w.x+w.y+w.z);return texture2D(tex,fract(p.zy)).rgb*w.x+texture2D(tex,fract(p.xz)).rgb*w.y+texture2D(tex,fract(p.xy)).rgb*w.z;}
  vec3 systemDiffuse(vec3 n){
   vec3 diffuse=vec3(0.);
   for(int i=0;i<${maxSystemLightRays};i++){if(i>=starCount)break;diffuse+=starRGB[i]*max(0.,dot(n,starRay[i]));}
   return diffuse;
  }
  // Sample a continuous solid so the cut face and the bed share the same
  // mineral deposits. Interpolate adjacent lattice planes in one vector.
  float mantleNoise(vec3 p){
   vec3 i=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   vec4 corner=dot(i,vec3(1.,37.,137.))+vec4(0.,1.,37.,38.);
   vec4 a=fract(corner*.1031),b=fract((corner+137.)*.1031);
   a*=a+33.33;b*=b+33.33;
   vec4 h=mix(fract(a*(a+a)),fract(b*(b+b)),f.z);
   vec2 v=mix(h.xz,h.yw,f.x);
   return mix(v.x,v.y,f.y);
  }
  float caseGrain(vec2 p){
   vec2 f=fract(p),i=floor(p);
   f=f*f*(3.-2.*f);
   vec4 x=fract((i.x+vec4(0.,1.,0.,1.))*.1031);
   vec4 y=fract((i.y+vec4(0.,0.,1.,1.))*.11369);
   vec4 a=fract((x+y+19.19)*(x*y+7.13));
   return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y);
  }
  vec3 portraitEye(bool pilot,bool marr,float eyeY){
   float orbit=loc.y-eyeY;
   // The curved surface seen between the lids is lateral to the
   // globe centre in the three-quarter shot. Fit each limbus to
   // that opening, retaining the gaze offset through a head turn.
   vec2 center=vec2(sign(loc.x)*(pilot?.042:marr?.039:.040),eyeY);
   float drop=pilot?0.:max(0.,-pupilShift.y);
   float travel=(pilot?.014:.016)*sin(pupilShift.x)*cos(pupilShift.y);
   vec2 pupil=(loc.xy-center-vec2(travel,.008*pupilShift.y-.0075*drop))/.0078;
   float r=length(pupil);
   float lid=smoothstep(-.002,.004,.004-orbit-.012*drop);
   float a=atan(pupil.y,pupil.x+.00001);
   float fibres=.94+.13*sin(39.*a+r*4.)*sin(23.*a-r);
   vec3 eyeColor=marr?vec3(.354,.218,.131):pilot?vec3(.267,.294,.329):vec3(.302,.169,.086);
   eyeColor*=fibres*(1.-.32*clamp(pupil.y,-1.,1.));
   eyeColor*=(.10+.90*smoothstep(.32,.44,r))*(1.-.76*smoothstep(.69,.98,r));
   float side=smoothstep(.004,.018,abs(loc.x-center.x));
   vec3 white=(marr?vec3(.55,.48,.43):vec3(.40,.310,.282))*(1.-(marr?.53:.74)*side)*(.58+.42*smoothstep(0.,.004,.003-orbit));
   vec3 globe=mix(eyeColor,white,smoothstep(.84,1.13,r));
   // Small lamp reflection and a broader streak of cold window
   // light on the cornea. Fade both as the upper lid comes down.
   vec2 reflection=pupil-vec2(pilot?.27:-.27,.20);
   float glint=(marr?.88:.60)*(1.-smoothstep(0.,marr?.215:.18,length(reflection)));
   float pane=1.-smoothstep(.05,.19,length((pupil+vec2(.05,.18))*vec2(.26,1.)));
   float waterline=smoothstep(-.007,-.002,orbit);
   float hood=1.-.27*smoothstep(0.,.29,drop);
   return globe*(.23+.77*lid)*(.61+.39*waterline)*(marr?.91:pilot?.81:.73)*hood+lid*(vec3(.655,.592,.522)*glint*hood*hood+vec3(.036,.060,.085)*pane);
  }
  void main(){vec3 nn=normalize(normal);vec3 view=normalize(fromEye);vec3 light=normalize(sceneLight);float nd=dot(nn,light);vec3 result;
   if(mode==41){
     // The ward desk is photographed from above, looking along +Z.
     // Keep the lamp falloff and the case shadow fixed in desk space.
     vec2 v=loc.xy;
     float grain=caseGrain((v+.46*loc.zz)*251.)-.5;
     float dust=caseGrain(v*43.);
     float brushed=sin(497.*v.y+4.*dust+2.*grain);
     vec3 ray=vec3(3.66,1.43,-1.07)-loc;
     float warm=2.55/(1.+.55*dot(ray,ray));
     float cool=.25+.67*smoothstep(1.3,4.85,-v.x);
     float foam=step(-.10,loc.z)*step(loc.z,-.015)*step(abs(v.x),2.63);
     vec3 n=normalize(nn+.052*vec3(grain,.36*brushed,grain));
     vec3 key=normalize(ray);
     float diffuse=max(0.,dot(n,key));
     float glint=pow(max(0.,dot(reflect(-key,n),view)),24.);
     float rim=pow(1.-clamp(dot(n,view),0.,1.),3.);
     float shade=1.-.55*step(.58,loc.z)*(1.-smoothstep(.01,.43,abs(v.x+.14)-2.72))*
       smoothstep(-2.18,-1.76,v.y);
     vec3 paint=col*(.93+grain*(.09+foam*.43)+.1*dust+.017*brushed);
     vec3 fill=vec3(.47,.69,1.)*cool+vec3(.48,.40,.33);
     vec3 lamp=vec3(1.,.68,.32)*warm;
     result=paint*(fill+lamp*(.42+.68*diffuse))*shade+
       (.16*rim+glint*lamp*.48)*(1.-foam)+em*col;
   }else if(mode==40||mode==42){
     // Spun brass, blue enamel and worn leather under the counter lamps.
     // The instrument turns under the window, the fine scoring turns with it.
     vec3 xdir=normalize(cross(vec3(0.,1.,0.),view));
     vec3 ydir=cross(view,xdir);
     vec3 key=normalize(.6*view+.8*ydir-.72*xdir);
     // The tug's claims reader reuses the brushed metal and reflected
     // window light, without the hand instrument's grip and shell masks.
     float shell=mode==42?1.:step(.25,loc.y)*step(abs(loc.x),.91);
     float grip=mode==42?.76:step(.95,abs(loc.x))*(1.-step(1.56,abs(loc.x)));
     float grain=caseGrain((loc.xy+loc.zy*.57)*134.)-.5;
     float brushed=sin(592.*loc.y+1.5*grain)*shell;
     vec3 n=normalize(nn+vec3(.007*grain,.004*brushed,.012*grain));
     vec3 ray=reflect(-view,n);
     vec3 v=vec3(dot(ray,xdir),dot(ray,ydir),dot(ray,view));
     float edge=pow(1.-clamp(dot(view,n),0.,1.),3.);
     float lamp=pow(max(0.,dot(ray,key)),34.);
     float skylight=exp(-26.*pow(abs(v.x+.59),2.)-6.*pow(abs(v.y-.28),2.))*smoothstep(-.45,.25,v.z);
     float strip=exp(-90.*pow(abs(v.y-.49),2.))*smoothstep(-.35,.45,v.x);
     float grime=.78+.22*smoothstep(.25,.32,loc.y);
     float gloss=1.-.89*grip;
     result=col*grime*(.52+.53*max(0.,dot(key,n))+.16*grain+.023*brushed)+
       gloss*(vec3(.44,.69,.83)*(skylight+.42*strip)+
       (.38*edge+1.31*lamp)*sqrt(col)*vec3(1.,.94,.8));
     if(mode==42){
       vec2 bench=loc.xy+vec2(.34,.74)*loc.z;
       float old=.48*caseGrain(bench*14.)+.28*caseGrain(bench*42.)+.24*caseGrain(bench*107.);
       float chip=smoothstep(.692,.742,old);
       float scuff=caseGrain(bench*vec2(28.,212.));
       vec3 bare=vec3(.27,.215,.18)*(.86+grain+.23*brushed);
       result=mix(result*(.92+.18*scuff),bare,chip*.88);
       vec3 lampOffset=loc-vec3(-3.55,2.60,.21);
       result*=vec3(.95,.91,.90)+vec3(1.2,.68,.19)/(1.+.75*dot(lampOffset,lampOffset));
       result+=em*col*.74;
     }
   }else if(mode==38){
     // Galley enamel. The inspection lamp and tall window stay beside
     // the viewer. The flecks and the dark interior turn with the cup.
     vec3 up=vec3(0.,1.,0.);
     vec3 right=normalize(cross(up,view));
     vec3 high=cross(view,right);
     vec3 key=normalize(.58*view+.89*high-.76*right);
     vec3 ray=reflect(-view,nn);
     float edge=pow(1.-clamp(dot(view,nn),0.,1.),4.);
     float wall=dot(nn,vec3(loc.x,0.,loc.z));
     float inside=1.-smoothstep(-.7,-.1,wall);
     float shade=mix(1.,.34+.66*smoothstep(-.86,.92,loc.y),inside);
     if(loc.y<-.8&&nn.y>.5&&length(loc.xz)<.75)shade*=.53;
     float window=pow(max(0.,dot(normalize(vec3(-.87,.28,.48)),
       vec3(dot(ray,right),.36*dot(ray,high),dot(ray,view)))),16.);
     float glint=pow(max(0.,dot(ray,key)),68.);
     float fleck=fract(52.982*fract(dot(floor(loc*124.),vec3(.06711,.00584,.01343))))-.5;
     float bare=step(.78,loc.y)+step(loc.y,-.865)+step(1.,abs(loc.x));
     float gloss=em>0.?.17:bare>.5?1.:.54;
     vec3 paint=col*(.64+.43*max(0.,dot(nn,key))+.10*dot(nn,high)+.036*fleck);
     vec3 highlight=vec3(.65,.86,1.)*(window*.58+edge*.36)+vec3(1.,.87,.65)*glint;
     result=shade*(paint+gloss*highlight);
   }else if(mode==39){
     // Taut blue linen. A bench lamp moves with the observer so the
     // binding on the underside is as legible as the upper rib tape.
     float lamp=max(0.,dot(nn,normalize(view+vec3(.34,.29,.15))));
     vec3 weave=sin(loc*vec3(541.,227.,689.));
     float thread=.035*weave.x*weave.z+.028*weave.y;
     result=col*(.52+.55*lamp+thread)+vec3(.07,.13,.17)*pow(1.-lamp,3.);
   }else if(mode==35){
     // The grooves turn with the lathe axis of each pay token. The two
     // soft boxes stay still as the reader turns the ring under them.
     vec3 cell=floor(loc*232.);
     float grain=fract(52.982*fract(dot(cell,vec3(.06711,.00584,.01343))))-.5;
     vec2 delta=loc.xy-vec2(0.,em-3.);
     float radius=length(delta);
     float lathe=em>1.?sin(radius*295.+.42*sin(delta.x*17.)):0.;
     float tarnish=em>1.?smoothstep(.82,.925,radius)*(1.-smoothstep(.925,.952,radius)):0.;
     vec3 axis=normalize(vec3(delta,0.)+vec3(.00001));
     vec3 metalN=normalize(nn+axis*lathe*.016+vec3(.041,-.018,.036)*grain);
     vec3 key=normalize(vec3(.26,.65,.72)),fill=normalize(vec3(-.95,.3,-.35));
     vec3 ray=reflect(-view,metalN);
     float warm=pow(max(0.,dot(ray,key)),9.);
     float cold=pow(max(0.,dot(ray,fill)),16.);
     float edge=pow(1.-abs(clamp(dot(metalN,view),-1.,1.)),3.);
     float occlusion=em>1.&&abs(loc.z)<.87?.67:1.;
     result=col*occlusion*(.38+.58*max(0.,dot(metalN,key))+.31*grain+.072*lathe);
     result=mix(result,vec3(.13,.24,.18),tarnish*(.5+.7*grain));
     result+=sqrt(col)*(vec3(1.,.79,.45)*warm+vec3(.5,.8,1.25)*cold+vec3(.26,.32,.39)*edge);
   }else if(mode==33||mode==36){
     // Paper fibres and the crease in a folded field copy stay fixed to the sheet.
     vec2 page=loc.xy;
     float fold=page.x+.018*sin(4.*page.y);
     float fibre=sin(181.*page.y+1.4*sin(53.*page.x))+sin(167.*page.x+sin(71.*page.y));
     float crease=(mode==33?.11:.035)*sin(54.*fold)*exp(-abs(fold)*17.);
     vec2 cell=floor(page*vec2(142.,207.));
     float fleck=fract(52.982*fract(dot(cell,vec2(.06711,.00584))));
     float edge=min(2.2-abs(page.x),1.29-abs(page.y));
     float scorch=1.-smoothstep(.68,.98,length(page-vec2(-2.2,1.29))+.036*fleck);
     float diffuse=.75+.24*abs(dot(nn,view))+.035*page.y+.012*fibre+crease+.105*(fleck-.5);
     diffuse*=1.-.21*exp(-max(0.,edge)*19.)-(mode==33&&atlasReady==0. ? .53*scorch : 0.);
     if(mode==36){
      float eye=length(page-vec2(1.86,.94));
      diffuse*=1.-.17*exp(-abs(eye-.22)*40.)-.085*smoothstep(1.93,2.2,abs(page.x));
      if(eye<.18)diffuse+=.33*pow(abs(dot(nn,normalize(view+vec3(-.7,.6,.45)))),12.);
     }
     vec3 paper=col;
     if(atlasReady>0.&&surfaceUV.x>=0.)paper=texture2D(surfaceAtlas,surfaceUV).rgb;
     result=paper*diffuse+vec3(.052,.033,.015)*pow(max(0.,dot(view,normalize(vec3(-.37,.32,1.)))),9.);
   }else if(mode==32){
     // At the locks the ship's own inspection light is the only direct
     // source. The short falloff keeps the far side of the wheel in shadow.
     float reach=1./(1.+dot(fromEye,fromEye)*.000012);
     float facing=max(0.,dot(nn,view));
     vec3 incident=vec3(.22,.31,.37)+vec3(1.9,1.62,1.36)*reach*(.18+.82*facing);
     vec3 glint=vec3(0.);
     for(int i=0;i<4;i++){
      vec3 delta=localLamp[i].xyz+fromEye;float d2=dot(delta,delta);
      if(d2<localLamp[i].w*localLamp[i].w){
       vec3 ray=delta*inversesqrt(max(.001,d2));
       vec3 source=localLampColor[i].rgb/(1.+localLampColor[i].w*d2);
       float scatter=max(0.,dot(nn,ray));
       incident+=source*(.22+2.75*scatter);
       glint+=source*scatter*pow(max(0.,dot(reflect(-ray,nn),view)),18.);
      }
     }
     vec3 material=detail(loc*.009,normalize(localN));
     vec3 finish=mix(material,detail(loc*.049,normalize(localN)),.2);
     result=col*(.32+2.15*finish)*incident+glint*(.12+.56*material)+col*max(0.,em);
   }else if(mode==1){
     if(systemAmbient.a>0.){
      // Relief samples one tangent direction. Combine the lights which reach this face.
      vec3 weights=vec3(.2126,.7152,.0722);
      vec3 ray=vec3(0.);
      for(int i=0;i<${maxSystemLightRays};i++){if(i>=starCount)break;ray+=starRay[i]*dot(starRGB[i],weights)*max(0.,dot(nn,starRay[i]));}
      light=ray/max(.000001,length(ray));nd=dot(nn,light);
     }else if(stellarOffset.w>0.){light=normalize(stellarOffset.xyz+fromEye);nd=dot(nn,light);}
     vec3 l=normalize(loc);vec2 uv=vec2(atan(l.x,l.z)/6.283185+.5,.5-asin(clamp(l.y,-1.,1.))/3.14159);vec3 coarse=atlasReady>0.?firstOrbitSample(uv,0.).rgb:tint;vec3 base=mix(coarse,sphereSample(tex,uv).rgb,hasTex);float nearSurface=1.-smoothstep(.18,1.9,length(fromEye)/max(surfaceRadius,1.));
     if(surfaceType!=7&&nearSurface>0.&&hasRelief>0.)base=lowOrbit(base,l,nearSurface,light);
     if(cloudCover>0.){
       vec2 wind=vec2(cloudPhase+.014*sin(6.283185*cloudPhase+uv.y*11.),0.);
       vec2 cloudUV=uv+wind;
       vec4 clouds=sphereSample(cloudShell,cloudUV);
       float shadow=sphereSample(cloudShell,cloudUV+vec2(.002,.001)).a;
       if(atlasReady>0.&&cloudBlend<1.){
        clouds=mix(firstOrbitSample(cloudUV,1.),clouds,cloudBlend);
        shadow=mix(firstOrbitSample(cloudUV+vec2(.002,.001),1.).a,shadow,cloudBlend);
       }
       base=mix(base*(1.-.24*shadow*cloudCover),clouds.rgb,clouds.a*cloudCover);
     }
     float rim=pow(1.-clamp(dot(nn,view),0.,1.),3.0);
     vec3 haze=${hazeColour(0)};
     if(surfaceType==6){
      haze=vec3(0.);
      vec3 localSun=vec3(dot(orient[0],light),dot(orient[1],light),dot(orient[2],light));
      vec3 along=normalize(l+.0031*localSun),back=normalize(l-.0031*localSun);
      vec2 aUV=vec2(atan(along.x,along.z)/6.283185+.5,.5-asin(clamp(along.y,-1.,1.))/3.14159);
      vec2 bUV=vec2(atan(back.x,back.z)/6.283185+.5,.5-asin(clamp(back.y,-1.,1.))/3.14159);
      float ridge=dot(sphereSample(tex,bUV).rgb-sphereSample(tex,aUV).rgb,vec3(.25,.59,.16));
      nd=clamp(nd+ridge*.95*hasTex,-1.,1.);
     }
     if(surfaceType==1)haze=${hazeColour(1)};
     if(surfaceType==2)haze=${hazeColour(2)};
     if(surfaceType==3)haze=${hazeColour(3)};
     if(surfaceType==4)haze=mix(${hazeColour(4)},base,.38);
     vec3 cityLight=vec3(0.);
     if(surfaceType==5){
       haze=${hazeColour(5)};
       vec3 weights=pow(abs(l),vec3(6.));weights/=weights.x+weights.y+weights.z;
       vec3 air=orbitalTile(weatherMap,l*6.+vec3(.18,.07,-.08)*weatherPhase,weights);
       float cloud=smoothstep(.43,.79,dot(air,vec3(.25,.60,.15)))*weatherReady;
       float town=smoothstep(.07,.24,base.r-base.b)*smoothstep(.17,.55,base.g);
       vec2 grid=uv*vec2(1280.,640.);
       float road=pow(max(abs(cos(grid.x*2.7+grid.y*.22)),abs(cos(grid.y*3.5-grid.x*.35))),24.);
       float lit=town*(.15+.85*road)*(.58+.42*sin(grid.y*.16+sin(grid.x*.07)));
       // Ashwick picks out the soot above the foundries. Advect two
       // depths through the same triplanar domain without longitude seams.
       vec3 wind=weatherPhase*vec3(.13,.034,-.07);
       vec3 shear=vec3(.062*sin(l.y*46.+2.*air.r),.011*air.g,.054*cos(l.y*45.+2.*air.b));
       vec3 dust=orbitalTile(weatherMap,15.*l+air*.16+wind+shear,weights);
       vec3 high=orbitalTile(weatherMap,47.*l+vec3(.43,1.3,-.7)+.34*dust+wind*2.1,weights);
       float bank=smoothstep(.46,.74,dot(.51*air+.32*dust+.17*high,vec3(.24,.6,.16)))*weatherReady;
       float top=dot(high,vec3(.27,.58,.15));
       base*=mix(1.,.66+.64*top,weatherReady);
       base=mix(base,vec3(.57,.49,.38),cloud*.18);
       base=mix(base,vec3(.90,.67,.49)*(.53+.69*top),bank*.73);
       cityLight=vec3(.88,.53,.22)*lit*(1.-cloud*.65);
       result=base*(.22+.89*max(0.,nd))+haze*rim*.46+cityLight*(1.-smoothstep(-.46,.22,nd));
     }else result=base*(.11+.99*max(0.,nd))+haze*rim*(.25+.75*max(nd,0.));
     if(systemAmbient.a>0.){
      vec3 irradiance=systemAmbient.rgb+systemDiffuse(nn);
      result=base*irradiance+haze*rim*irradiance*.65;
      // District lighting follows local dusk even under multiple suns.
      result+=cityLight*(1.-smoothstep(.07,.36,dot(irradiance,vec3(.25,.6,.15))));
     }
     if(surfaceType==5){
      float incidence=clamp(dot(nn,view),0.,1.);
      float glow=exp(-incidence*23.);
      float scatter=.29+.71*smoothstep(-.38,.35,nd);
      float silver=smoothstep(.07,.41,base.g)*nearSurface;
      result*=vec3(.61,.86,1.05);
      result+=silver*vec3(.07,.065,.06)*scatter;
      result+=vec3(1.,.65,.32)*scatter*(.16*rim+.79*glow);
     }
     if(surfaceType==0){
      // The grazing path through a temperate atmosphere is far longer
      // than the path straight down. Retain the night side at the terminator.
      float air=nearSurface*smoothstep(-.24,.36,nd);
      result=mix(result,vec3(.30,.59,.85),air*rim*.57);
      result+=air*rim*rim*vec3(.14,.33,.43);
     }
     if(surfaceType==7&&l.y>.78&&hasRelief>0.){
       // The harbour sun is below the local horizon. Short, blue scattered
       // light reaches the cloud deck while the low roads are still lit.
       vec2 xy=l.xz*surfaceRadius,dc=xy-harbourChart.xy;
       vec2 cell=vec2(-dc.x,dc.y-.23*dc.x)/harbourChart.zw;
       float seaRadius=length(l.xz);
       float influence=hasRelief*(1.-smoothstep(.27,.60,seaRadius));
       vec2 sampleUV=clamp(cell+.5,0.,1.);
       vec3 ferry=texture2D(relief,sampleUV).rgb;
       float edge=1.-smoothstep(.484,.50,max(abs(cell.x),abs(cell.y)));
       float water=smoothstep(.0,.14,ferry.b-ferry.g);
       float iridescence=weatherReady*texture2D(weatherMap,xy/947.+vec2(.002,-.012)*weatherPhase).b;
       float shelves=smoothstep(.07,.31,ferry.g);
       vec3 ocean=vec3(.017,.088,.175)*(.67+.65*iridescence)+vec3(.012,.022,.024)*shelves;
       vec3 shore=mix(ocean,ferry*vec3(.79,.90,.97),edge);
       shore=mix(shore,ocean,.62*water*(1.-shelves));
       float beacon=smoothstep(.40,.78,ferry.r)*smoothstep(.06,.46,ferry.r-ferry.b);
       float wink=.88+.12*sin(weatherPhase*187.+dot(xy,vec2(.124,-.127)));
       shore+=edge*beacon*vec3(.57,.29,.064)*wink;
       // Intersect the sightline with two weather layers upwind of
       // the ridge. Ground shadows use the same moving pattern.
       vec3 toEye=view*orient;
       vec2 slip=toEye.xz/max(.14,dot(l,toEye));
       vec2 wind=vec2(.21,-.067)*weatherPhase;
       vec2 bank=xy+slip*max(0.,201.-(length(loc)-1.)*surfaceRadius);
       vec3 billow=texture2D(weatherMap,bank/3140.+wind).rgb;
       float tuft=texture2D(weatherMap,(xy+slip*258.)/498.+1.49*wind).g;
       float lee=texture2D(weatherMap,(xy+vec2(-80.,37.))/3140.+wind).g;
       float ridge=exp(-pow(abs((bank.y-harbourChart.y-.28*(bank.x-harbourChart.x))/248.),2.));
       float dens=smoothstep(.71,.96,.79*billow.g+.21*tuft+.155*ridge);
       shore*=1.-.36*smoothstep(.65,.91,lee);
       vec3 cloud=vec3(.82,.90,1.)*(.04+.12*tuft+.76*billow.r);
       shore=mix(shore,cloud,dens*(.72+.22*ridge)*weatherReady);
       float glance=clamp(dot(nn,view),0.,1.);
       float air=exp(-glance*6.8),limb=exp(-glance*38.);
       shore=mix(shore,vec3(.108,.35,.64),air*1.15)+limb*vec3(.24,.42,.64);
       result=mix(result,shore,influence);
     }
   }
   else if(mode==13){
    float grazing=step(.1,tint.r-tint.b);
    vec3 lamp=normalize(mix(vec3(.10,1.,.65),vec3(-.95,.05,.46),grazing));
    vec3 fine=detail(loc*5.5+vec3(.41,.23,.09),nn);
    float occlusion=clamp(-em,0.,1.);
    float edge=max(0.,dot(nn,lamp));
    vec3 paint=surfaceUV.x>=0.&&atlasReady>0.?texture2D(surfaceAtlas,surfaceUV).rgb:col;
    float rake=mix(.58,.29,grazing)+edge*mix(1.,1.56,grazing);
    result=paint*rake*(1.-occlusion*mix(.72,.96,grazing));
    if(hasTex>0.)result*=.95+.14*fine;
    result*=mix(vec3(1.),vec3(1.13,1.01,.89),grazing);
   }
   else if(mode==12){
    // Large bedding planes cross several metres. Fine fractures keep their own scale.
    vec3 p=loc*materialScale+vec3(.14*sin(loc.z*.32),.11*sin(loc.x*.72+loc.z*.51),0.);
    vec3 grain=detail(p*1.34,nn),bedding=detail(p*.32+vec3(.37,.09,.62),nn);
    vec3 stone=mix(grain,bedding,.41);
    float range=length(fromEye);
    vec3 sun=normalize(vec3(-2.,1.,1.25));
    float high=dot(grain,vec3(.34,.49,.17));
    float stoneSlope=dot(grain-detail(p*1.34+sun*.033,nn),vec3(.34,.49,.17))*hasTex;
    float sky=.38+.24*nn.y+.67*max(0.,dot(nn,sun)+.62*stoneSlope);
    vec3 surface=mix(col*.72,mix(stone,col,.23),hasTex)*sky;
    // A common bed plane ties together adjacent stacks. The iron-rich
    // lips and shale cuts survive the transition from sun to cool shade.
    vec3 seamPos=loc*materialScale;
    float level=seamPos.y+.037*sin(seamPos.x*1.15+seamPos.z*.72)
                  +.018*sin(seamPos.z*2.71)+.063*(bedding.r-.49)+.023*(grain.r-.48);
    float beds=level*38.+1.99*sin(8.3*level)+1.43*cos(17.*level)+.5*cos(4.*seamPos.z+seamPos.x);
    float ledges=pow(.5+.5*cos(beds),10.);
    float lip=pow(.5+.5*cos(beds-.95),6.);
    float split=seamPos.x*7.2+seamPos.z*9.3+16.*bedding.g+grain.r*4.+4.*cos(seamPos.z*4.);
    float fissure=pow(.5+.5*cos(split),21.);
    float wall=(1.-smoothstep(.58,.97,nn.y))*(1.-smoothstep(220.,810.,range));
    surface*=1.+wall*(.18*lip-.28*ledges-.18*fissure+.12*cos(7.8*level));
    float grit=detail(seamPos*vec3(1.6,2.7,1.9),nn).r-.5;
    surface*=1.+grit*.78*(1.-smoothstep(330.,850.,range))*hasTex;
    surface*=vec3(1.08,.88,.87);
    surface+=vec3(.043,.033,.049)*(1.-max(0.,dot(nn,sun)));
    // A pale seam of silt meanders along the bed, with a narrow bank of
    // damp red gravel. Only the terrain reaches these local elevations.
    if(materialScale>.9 && loc.y<-.32){
     float channel=abs(loc.x-1.3*sin(loc.z/9.)-.91*sin(loc.z*.57)-.46*sin(loc.z*1.53)+.6*(high-.4));
     float silt=1.-smoothstep(.18,.25,channel);
     surface*=1.-.21*(1.-smoothstep(.27,.46,channel));
     surface+=vec3(.27,.20,.135)*silt*max(0.,nn.y);
    }
    if(hasRelief>.5){
     vec2 uv=deckLightUV.xy+(loc.xz-loc.y*sun.xz/sun.y)*deckLightUV.zw;
     if(all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))){
      float blocker=texture2D(relief,uv).r*12.75-2.;
      float shadow=smoothstep(.055,.21,blocker-loc.y);
      surface*=mix(vec3(1.),vec3(.53,.58,.74),shadow);
     }
    }
    float haze=(1.-exp(-.00164*range))*(.79+.13*exp(-abs(loc.y)*.59));
    result=mix(surface,mix(vec3(.98,.68,.53),vec3(.68,.47,.48),smoothstep(200.,1330.,range)),haze);
   }
   else if(mode==2){result=tint;}
   else if(mode==11||mode==24){
    // Garment coordinates turn with each limb. Mipmapped twill stays steady under motion.
    float key=max(dot(nn,normalize(vec3(-.57,.65,-.52))),0.);
    float fill=max(dot(nn,normalize(vec3(.62,.34,.55))),0.);
    float rim=pow(1.-max(0.,dot(nn,view)),3.);
    // A silhouette catches light. The inside of a sleeve, seen from behind
    // through an open armhole, does not.
    if(mode==24)rim*=smoothstep(-.42,-.12,dot(nn,view));
    float fabric=1.;
    if(mode==11&&em<-.5&&hasTex>0.){
     vec3 w=abs(normalize(localN));w*=w;w/=max(.001,w.x+w.y+w.z);
     vec3 uv=loc*2.4;
     float yarn=dot(w,vec3(texture2D(tex,uv.zy).r,texture2D(tex,uv.xz).r,texture2D(tex,uv.xy).r));
     fabric=.66+1.02*yarn;
    }
    float bounce=.5+.5*nn.y;
    vec2 atlas=surfaceUV;
    float lidShade=1.;
    if(fittedSpeech>.5&&atlas.x>.819&&atlas.y>.51&&atlas.y<.70){
     lidShade=texture2D(tex,atlas).a;
     // The two eyeball UV islands are mirrored and tilted. This Jacobian is
     // measured at each pupil on the fitted mesh; lids and cheeks stay still.
     float side=atlas.x<.905?1.:-1.;
     atlas-=.14*vec2(.0487*pupilShift.x-.0512*side*pupilShift.y,
                    -.1194*side*pupilShift.x-.1141*pupilShift.y);
    }else if(fittedSpeech<.5&&(pupilShift.x!=0.||pupilShift.y!=0.)&&atlas.y<.24&&atlas.y>.19){
     vec2 patch=vec2(fract(atlas.x*2.),atlas.y*2.*.346/.279);
     float side=patch.x<.5?-1.:1.,x=(patch.x-(side<0.?.432:.561))/.034;
     float y=(patch.y-(atlas.x<.5?.521:.512)+side*.004*x)/.022;
     float mask=1.-smoothstep(.35,1.,x*x+y*y);
     atlas-=pupilShift*vec2(.5,.5*.279/.346)*mask;
    }
    vec3 garment=(mode==24&&surfaceUV.x>=0.&&hasTex>0.)?texture2D(tex,atlas).rgb:col;
    // The fitted cast stores pigment detail relative to the interpolated
    // base colour. A missing map or a faded seam leaves that colour intact.
    if(mode==24&&atlasReady>.5&&em<0.&&surfaceUV.x>=0.){
     vec3 dye=texture2D(surfaceAtlas,surfaceUV).rgb*(255./128.);
     garment*=mix(vec3(1.),dye,clamp(-em,0.,1.));
    }
    garment*=lidShade;
    result=garment*fabric*(vec3(.30,.36,.41)+vec3(.12,.14,.16)*bounce+vec3(.80,.69,.55)*key+.24*fill);
    // The lip and cheek occlude the crown and tongue. Their interior
    // surfaces cannot catch the exterior silhouette light on the coat.
    if(em> -6.9||em< -7.1)result+=vec3(.12,.15,.17)*rim*(.48+.52*bounce);
    result*=mix(1.,.66,enclosedWorkroom);
    if(workLamps[0].w>0.){
     for(int i=0;i<3;i++){
      if(workLamps[i].w<=0.)continue;
      vec3 delta=workLamps[i].xyz+fromEye;
      float lambert=max(dot(nn,normalize(delta)),0.);
      vec3 lampColor=mix(vec3(.86,.72,.57),i!=1?vec3(.91,.70,.51):vec3(.59,.69,.87),enclosedWorkroom);
      if(portraitFit==2.&&em> -6.5){
       float side=smoothstep(.020,.076,loc.x)*smoothstep(0.,.046,.177-loc.y);
       lampColor*=1.-.57*side;
       float sheltered=smoothstep(.012,.023,loc.x)*smoothstep(.053,.079,loc.z)*
         (1.-smoothstep(.085,.124,loc.y));
       lampColor*=1.-.86*sheltered;
      }
      if(portraitFit==1.&&em==0.&&i==2){
       float bridge=smoothstep(0.,.028,.024-loc.x)*smoothstep(.030,.091,loc.z)*
         smoothstep(.080,.123,loc.y)*smoothstep(0.,.038,.198-loc.y);
       lampColor*=1.-.84*bridge;
      }
      result+=garment*lampColor*(.23+.78*lambert)*workLamps[i].w/(1.+mix(.11,.55,enclosedWorkroom)*dot(delta,delta));
      // Reflection from the caged practical changes with the skin normal and
      // camera. A lacquered cornea has a much tighter lobe than hide or skin.
      if(i==2&&em< -7.9){
       bool cornea=fittedSpeech>.5&&surfaceUV.x>.819&&surfaceUV.y>.51&&surfaceUV.y<.70;
       float halfCos=max(0.,dot(nn,normalize(view+normalize(delta))));
       // Wet canvas scatters the amber light along ridges of the
       // sleeve. Keep the falloff in world space as the arm bends.
       bool hide=em< -11.5&&em> -12.5;
       bool collar=em< -13.5&&em> -14.5;
       bool twill=(em< -10.5&&em> -11.5)||collar;
       if(em< -12.5&&em> -13.5){
        // Dark brass picks up the bright workshop strip along the
        // cylinder and the cold yard at the opposite end of the arc.
        vec3 ray=reflect(-view,nn);
        float strip=pow(max(0.,1.-abs(ray.y-.42)),12.);
        result*=.44+.39*abs(ray.y);
        result+=strip*vec3(.70,.51,.29)+vec3(.26,.32,.42)*pow(max(ray.y,0.),8.);
        // A worn roller reflects the long cold window between the lamps.
        float window=pow(max(0.,1.-abs(ray.y+.18)),16.);
        result+=vec3(.30,.36,.45)*window;
       }
       if(hide){
        // Oiled leather is darkest where the lamp grazes its grain.
        // Catch the worn edges with a narrow, broken reflection.
        vec3 nap=garment-texture2D(tex,atlas,2.).rgb;
        float glint=smoothstep(-.024,.055,nap.r);
        vec3 worn=texture2D(tex,vec2(.52,.52)+.083*fract(loc.xy*13.+loc.z*vec2(4.,9.))).rgb;
        vec3 grain=worn-texture2D(tex,vec2(.52,.52)+.083*fract(loc.xy*13.+loc.z*vec2(4.,9.)),2.).rgb;
        result=result*vec3(.74,.64,.58)+nap*.8+grain*.95;
        result+=vec3(.37,.26,.16)*glint*pow(halfCos,16.);
       }
       bool lock=em< -9.5&&em> -10.5&&fittedSpeech>.5;
       if(lock){
        // Warm backlight on the damp locks and a colder reflection of
        // the doorway. Break up the highlights with the strand texture.
        float edge=pow(1.-clamp(abs(dot(nn,view)),0.,1.),2.);
        float brass=max(0.,dot(nn,normalize(delta)));
        float sky=max(0.,dot(nn,normalize(vec3(.48,.81,-.32))));
        // Break up the continuous rim along each coil. The damp
        // patches stay in the local frame through the head turn.
        float bead=sin(dot(loc,vec3(471.,239.,-328.)))*sin(dot(loc,vec3(253.,-576.,181.)));
        float rain=(.26+.74*smoothstep(.055,.155,garment.r))*(.41+2.66*smoothstep(.14,.73,bead));
        result*=vec3(.94,.79,.68);
        result+=vec3(.83,.41,.128)*rain*pow(brass,3.);
        float scatter=edge*sqrt(edge);
        result+=vec3(.76,.38,.104)*scatter*brass*rain;
        result+=rain*edge*(vec3(1.32,.73,.30)*brass+vec3(.17,.22,.28)*sky);
        result+=rain*vec3(.34,.36,.43)*pow(max(0.,dot(nn,normalize(view+vec3(.48,.81,-.32)))),96.);
       }
       if(cornea){
        result+=garment*.34*lidShade;
       }else if(em> -8.1&&em< -7.9&&fittedSpeech>.5){
        // The skin receives warm reflected light from the timber jamb.
        // Keep the cast shadow under the jaw and the pores in the atlas.
        vec3 fine=garment-texture2D(tex,atlas,1.75).rgb;
        float warmth=smoothstep(.06,.38,garment.r);
        float wrap=max(0.,dot(nn,normalize(delta)+view*.35));
        result+=fine*.34+warmth*garment*vec3(.19,.069,.016)*(.39+.82*wrap);
        result+=vec3(.33,.22,.147)*warmth*pow(halfCos,82.);
       }
       if(twill){
        float wrap=max(0.,dot(nn,normalize(delta)+.28*view));
        // Recover short threads from the next coarser weave samples.
        // Both samples recede with distance. Unmapped beads keep
        // their own material and catch the lamp separately.
        vec3 relief=garment-texture2D(tex,atlas,2.).rgb;
        if(surfaceUV.x>=0.)result+=relief*.91;
        result=result*vec3(1.16,1.01,.89)+garment*vec3(1.08,.83,.63)*wrap*workLamps[i].w;
        result*=.68+.35*smoothstep(-.35,.48,dot(nn,normalize(delta)));
        result+=garment*vec3(.34,.23,.15)*max(0.,dot(nn,view));
        // Diffuse spill from the grey yard keeps thread detail readable
        // on the shadow side without lifting the untextured metal studs.
        if(surfaceUV.x>=0.)result+=garment*vec3(.047,.066,.078);
        if(collar){
         // Light falls away inside the folded stand under the jaw. Its
         // own UV strip keeps the fine threads fixed through the turn.
         float cavity=smoothstep(1.33,1.38,loc.y)+.32*smoothstep(-.035,.04,loc.z);
         result*=vec3(.96,.85,.76)*clamp(1.-.32*cavity,.55,1.);
         result+=relief*1.24;
        }
       }
       bool grip=em< -14.9&&em> -15.1;
       float gloss=cornea?1.6:twill?.19:lock?.30:grip?.116:em< -9.5?.62:em< -8.5?.21:.19;
       float hardness=cornea?128.:twill?22.:grip?17.:em< -9.5?56.:em< -8.5?40.:24.;
       result+=vec3(1.,.86,.71)*gloss*pow(halfCos,hardness)*workLamps[i].w/(1.+.55*dot(delta,delta));
      }
     }
    }
    if(boothLight>0.){
     // Keep the faces legible in spill from the table, but let the
     // lower sleeves and the underside of the hands fall into shade.
     vec3 lamp=workLamps[2].xyz+fromEye;
     float facing=max(0.,dot(nn,normalize(lamp)));
     float under=smoothstep(.03,.070,.072-lamp.y);
     vec3 key=normalize(workLamps[0].xyz+fromEye);
     float edge=pow(1.-clamp(dot(nn,view),0.,1.),2.);
     vec3 bounce=garment*vec3(.24,.106,.033)*facing/(1.+3.*dot(lamp,lamp));
     vec3 kicker=vec3(.69,.342,.126)*edge*max(0.,dot(nn,key));
     vec3 cold=vec3(.138,.204,.325)*edge*max(0.,dot(nn,normalize(workLamps[1].xyz+fromEye)));
     vec3 shade=result*vec3(.90,.82,.76)+bounce+kicker+cold;
     vec3 high=normalize(vec3(-.52,.72,.46));
     shade+=garment*vec3(.202,.129,.083)*max(0.,dot(nn,high));
     // The teeth and tongue are sheltered from the backlight, even when
     // seen edge-on through the slit between the lips.
     if(em== -7.5)shade=col*.86;
     if(fittedSpeech>.5&&em== -7.){
      float reach=smoothstep(.086,.111,loc.z);
      float exposed=smoothstep(.26,.84,abs(dot(nn,view)));
      shade=(result*vec3(1.07,.99,.94)+bounce*.27)*(.39+.61*exposed)*(.55+.55*reach);
     }
     if(fittedSpeech>.5&&portraitUV.z<2.5&&em> -6.5&&atlas.x>=0.){
      // Work in face coordinates. The lids keep their occlusion while
      // the iris and its darker limbus turn independently under them.
      bool iris=surfaceUV.x>.819&&surfaceUV.y>.51&&surfaceUV.y<.70;
      bool pilot=col.r>.7;
      float eyeY=pilot?${boothEyeHeight.rook}:${boothEyeHeight.kade};
      float orbit=loc.y-eyeY;
      vec2 skin=loc.xy+vec2(.58,-.39)*loc.z;
      if(iris){
       shade=portraitEye(pilot,false,eyeY);
      }else{
       float pore=caseGrain(skin*875.)-.5;
       float spot=caseGrain(skin.yx*380.)-.5;
       float beard=(1.-smoothstep(.06,.114,loc.y))*smoothstep(.04,.082,loc.z);
       float arch=.165-.004*sin(95.*abs(loc.x));
       float brow=1.-smoothstep(.002,.007,abs(loc.y-arch));
       brow*=smoothstep(.012,.023,abs(loc.x))*(1.-smoothstep(.047,.068,abs(loc.x)))*smoothstep(.069,.097,loc.z);
       float cheek=exp(-340.*dot(loc.xy-vec2(sign(loc.x)*.054,.112),loc.xy-vec2(sign(loc.x)*.054,.112)));
       vec3 skinLight=garment*vec3(.30,.22,.19)*(.42+.58*nn.y);
       shade=shade*vec3(.87,.94,.98)+.67*skinLight;
       shade*=1.+pore*(pilot?.096+.127*beard:.074)+.096*spot;
       // Fill the lower face with light scattered back off the table.
       float front=smoothstep(.025,.095,loc.z);
       float soft=front*smoothstep(.004,.063,loc.y)*(1.-smoothstep(.134,.152,loc.y));
       shade+=vec3(.035,.007,.003)*cheek+vec3(.078,.049,.031)*soft;
       // Keep the lower rim in shadow as the eye turns under the lid.
       float span=1.-smoothstep(.012,.022,abs(abs(loc.x)-.037));
       float lidEdge=1.-smoothstep(.001,.004,abs(orbit+.004));
       float line=.0042-.0016*pow(clamp(abs(abs(loc.x)-.038)/.016,0.,1.),2.);
       float along=abs(surfaceUV.y-.5)-.050;
       float roots=.445+28.*along*along;
       float lashes=(1.-smoothstep(.010,.020,abs(along)))*(1.-smoothstep(.00055,.00415,abs(surfaceUV.x-roots)));
       float cover=span*front*(1.-smoothstep(.006,.013,abs(orbit)));
       vec3 shadow=mix(shade,vec3(.386,.228,.168),.34);
       shadow*=1.-.16*lidEdge-.52*lashes;
       shade=mix(shade,shadow,cover);
       float corner=(1.-smoothstep(.010,.020,abs(along)))*(1.-smoothstep(.10,.65,localN.z));
       shade*=1.-.70*corner*smoothstep(.080,.087,loc.z)*smoothstep(.431,.44,surfaceUV.x)*(1.-smoothstep(.464,.47,surfaceUV.x));
       // Her far brow moves with the skin texture during an expression.
       // Keep a second dark arch from staying behind on the forehead.
       float farBrow=pilot?0.:smoothstep(-.005,.018,loc.x);
       shade*=1.-brow*(pilot?.45:.52)*(1.-farBrow);
       // Fine crease above the upper lid, with the lower lid catching
       // a trace of the warm table light on the side facing the lamp.
       float fold=1.-smoothstep(.0006,.0028,abs(orbit-line-.0043));
       if(pilot)shade*=1.-.23*cover*fold;
       else{
        float crease=surfaceUV.x-roots;
        float ridge=1.-smoothstep(0.,.005,abs(crease+.007));
        float upper=1.-smoothstep(0.,.005,abs(crease+.016));
        shade*=1.+front*(1.-smoothstep(.010,.020,abs(along)))*(.21*ridge-.33*upper);
       }
       shade+=cover*lidEdge*vec3(.046,.021,.015);
       float underJaw=1.-smoothstep(.001,.043,loc.y);
       shade+=vec3(.084,.046,.036)*underJaw*(1.-front);
       if(pilot)shade+=vec3(.054,.031,.021)*front*(1.-smoothstep(.030,.069,loc.y));
       else{
        float window=smoothstep(.029,.053,loc.x)*smoothstep(.033,.062,loc.y)*
          (1.-smoothstep(.142,.176,loc.y))*smoothstep(.053,.072,loc.z);
        shade+=window*(1.-smoothstep(0.,.41,abs(dot(nn,view))))*vec3(.43,.25,.13);
       }
       shade*=mix(vec3(1.),vec3(.88,.79,.76),underJaw);
       float warm=pow(max(0.,dot(nn,normalize(view+high))),34.);
       shade+=vec3(.09,.049,.034)*warm*(.74+.27*pore);
       // The skin unwrap runs from the philtrum across the inside of
       // the lips and back out over the chin. Keep the colour, crease
       // and moist lower edge on that strip as the mouth opens.
       float across=abs(surfaceUV.y-.50);
       float edgeLip=surfaceUV.x-.614;
       float centre=1.-smoothstep(.010,.038,across);
       float depthLip=abs(edgeLip)+.006*(1.-centre);
       float lip=(1.-smoothstep(.020,.025,depthLip))*
         (1.-smoothstep(.028,.042,across))*smoothstep(.075,.099,loc.z);
       float lowerLip=smoothstep(.002,.013,edgeLip);
       float seam=1.-smoothstep(.004,.011,abs(edgeLip));
       vec3 colour=pilot?vec3(.404,.172,.151):vec3(.439,.183,.177);
       vec3 tissue=colour*(.65+.22*lowerLip+.21*max(0.,nn.y)+.10*pore);
       tissue+=vec3(.077,.067,.071)*centre*lowerLip;
       tissue*=1.-.66*seam;
       float wet=1.-smoothstep(.001,.004,abs(edgeLip-.016));
       tissue+=vec3(.18,.13,.109)*wet*centre*smoothstep(.04,.46,pore);
       if(pilot){
        float ridge=smoothstep(.004,.019,-edgeLip);
        float under=1.-smoothstep(0.,.013,abs(edgeLip-.010));
        tissue+=vec3(.067,.049,.034)*ridge;
        tissue*=1.-.21*under;
       }
       shade=mix(shade,tissue,lip*(.58+.25*centre));
       if(!pilot){
        float corner=smoothstep(.015,.027,abs(loc.x))*(1.-smoothstep(.011,.025,abs(edgeLip)))*
          (1.-smoothstep(.036,.054,across));
        shade*=1.-.35*corner;
        float farFold=smoothstep(.012,.029,loc.x)*(1.-smoothstep(.007,.019,abs(surfaceUV.x-.422)));
        shade*=1.-.10*farFold;
       }
       if(surfaceUV.x>.819&&surfaceUV.y>.70&&surfaceUV.y<.90)shade*=vec3(.37,.30,.30);
       if(pilot){
        float sideburn=smoothstep(.053,.097,-loc.x)*smoothstep(.081,.174,loc.y);
        shade*=1.-.43*sideburn;
        float cut=loc.x-.07+(loc.y-.108)*.35;
        float line=1.-smoothstep(.0005,.0025,abs(cut+.0008*spot));
        line*=(1.-smoothstep(.008,.018,abs(loc.y-.108)))*smoothstep(.033,.067,loc.z);
        shade*=1.-vec3(.33,.53,.61)*line;
       }
      }
     }
     if(fittedSpeech>.5&&em== -10.){
      // Broad areas fall into shadow between waves. Thin strands pick up
      // the amber backlight, with a second cool lobe towards the skylight.
      float fibre=caseGrain(atlas*vec2(155.,1720.));
      float band=caseGrain(atlas*vec2(29.,104.));
      float sheen=pow(max(0.,dot(nn,normalize(view+high))),14.);
      float halo=pow(max(0.,dot(nn,key)),2.)*edge;
      float sideLight=pow(max(0.,dot(nn,normalize(vec3(.61,.56,.55)))),2.);
      float filament=smoothstep(.42,.81,fibre)*(.27+.73*band);
      vec3 base=min(garment,vec3(.36,.25,.18))*vec3(.58,.50,.46)*(.34+band*.47+fibre*.58);
      shade=base*(.53+max(0.,dot(nn,high)))+(.23+.77*fibre)*(
        vec3(.29,.22,.17)*sheen*band+vec3(1.,.49,.157)*halo+cold);
      shade+=vec3(.61,.332,.125)*filament*sideLight*(.60+1.60*edge);
      // Warm grazing light breaks along the raised outer strands.
      float glancing=pow(1.-clamp(abs(dot(nn,view)),0.,1.),2.);
      float comb=caseGrain(loc.xy*vec2(363.,657.)+loc.z*vec2(535.,211.));
      shade+=vec3(.56,.30,.124)*glancing*max(0.,nn.z)*(.31+.69*comb);
      // Fibres share the comb direction along each strand's UV strip.
      float strand=caseGrain(atlas*vec2(24.,2680.));
      float lift=smoothstep(.09,.18,loc.y)*smoothstep(-.035,.036,loc.z);
      shade+=vec3(.32,.226,.133)*lift*pow(strand,3.)*(.41+sheen+.88*edge);
      if(portraitFit==1.&&surfaceUV.x>.82&&surfaceUV.y>.914){
       vec3 tangent=normalize(orient*(2.*col-1.));
       float along=dot(tangent,normalize(view+high));
       float crest=pow(max(0.,1.-along*along),28.);
       shade+=vec3(.19,.14,.095)*crest*(.25+.75*strand)*(.45+.55*sheen);
      }
      shade*=vec3(.86,.84,.90);
     }
     // Carry the practical along the crests of Rook’s bent leather sleeves.
     if(em== -12.&&fittedSpeech<.5&&surfaceUV.x>=0.){
      vec3 relief=garment-texture2D(tex,atlas,2.4).rgb;
      float facingLamp=max(0.,dot(nn,key));
      float ridge=pow(max(0.,dot(nn,normalize(view+key))),9.);
      float nick=caseGrain(loc.xy*495.+loc.z*vec2(180.,264.));
      shade=shade*vec3(.91,.98,1.10)+relief*.85+
       vec3(.87,.43,.174)*(.27+.94*nick)*(ridge*.41+edge*facingLamp);
     }
     if(em< -14.9&&em> -15.1){
      // The same grain and warm bounce bridge the two skinned pieces.
      vec2 skin=loc.xy+vec2(.53,-.83)*loc.z;
      float pores=caseGrain(skin*1050.)-.5;
      float marks=caseGrain((skin.yx+vec2(-.31,.28))*290.)-.5;
      float ridge=pow(max(0.,dot(nn,normalize(view+vec3(-.6,.73,.28)))),12.);
      shade=mix(shade,vec3(.54,.30,.19)*(.52+.52*max(0.,nn.y)),.44);
      shade*=1.+.13*pores+.104*marks;
      shade+=vec3(.165,.111,.062)*ridge*(.9+pores);
      vec2 palm=loc.zx+loc.y*vec2(.48,.67);
      float vein=caseGrain(palm*vec2(82.,249.));
      float back=smoothstep(-.08,.64,localN.y);
      shade+=vec3(.095,.061,.038)*back*(.6+.53*vein);
      // Only Kade's resting hands are inside a cuff shadow. Rook's
      // exposed wrist runs along negative Y in the forearm frame.
      bool arm=portraitUV.z>6.5;
      if(fittedSpeech<.5&&!arm){
       // The cuff and the overlapping palm interrupt the amber edge.
       float knuckle=exp(-pow(abs(loc.z-.095)/.018,2.));
       float sleeve=smoothstep(-.004,.053,loc.z);
       float down=smoothstep(-.70,.78,nn.y);
       shade*=mix(vec3(.49,.40,.36),vec3(1.03,1.02,.99),sleeve)*(.64+.36*down);
       // Cool window fill over the dorsum. Lower surfaces pick up
       // progressively less light as they settle onto the wood.
       float height=(eye-fromEye).y-.780;
       float ambient=smoothstep(.000,.021,height);
       vec3 flesh=vec3(.592,.419,.342)*(.45+.61*down)*(.95+.06*pores+.045*marks);
       // Keep the spaces between fingers dark. Broad light from the
       // pane rolls over the tendons and narrows on the knuckles.
       vec3 window=normalize(view+vec3(-.30,.85,-.31));
       float tendon=pow(max(0.,dot(nn,window)),7.+knuckle*11.);
       float valley=1.-smoothstep(.10,.67,dot(nn,view));
       shade=mix(shade,flesh,.54*sleeve);
       shade+=vec3(.11,.083,.074)*tendon*(.86+.23*vein);
       shade*=1.-valley*.31*smoothstep(.054,.11,loc.z);
       shade+=vec3(.034,.016,.014)*knuckle;
       shade*=mix(vec3(.56,.44,.41),vec3(1.),ambient);
       shade+=vec3(.025,.043,.062)*ridge*ambient;
      }else{
       float table=smoothstep(-.90,.23,nn.y);
       float hair=caseGrain(vec2(skin.x*1420.,skin.y*707.));
       shade*=.78+.22*table;
       shade*=vec3(1.,.96,.93)*(.96+.09*hair);
       if(arm)shade+=vec3(.046,.027,.015)*table;
       else shade+=vec3(.079,.045,.029)*ridge*smoothstep(.035,.09,loc.z);
      }
     }
     if(portraitUV.z<0.){
      float grain=caseGrain(loc.xy*1100.)-.5;
      float shadow=smoothstep(1.205,1.283,loc.y)*(1.-smoothstep(1.309,1.39,loc.y));
      vec3 throat=mix(vec3(.32,.164,.108),texture2D(relief,portraitUV.xy).rgb,hasRelief);
      float jawShade=-portraitUV.z;
      shade=throat*(.82+.34*shadow+.19*grain+.22*max(0.,dot(nn,key)))*jawShade;
     }
     if(portraitUV.z>5.5){
      if(em== -15.&&hasRelief>0.){
       vec3 detail=texture2D(relief,portraitUV.xy).rgb;
       float coverage=clamp(fract(portraitUV.z)/.375,0.,1.);
       vec3 ink=detail*(.86+.32*max(0.,dot(nn,high)))+.18*(cold+kicker);
       shade=mix(shade,ink,coverage*.79);
       if(portraitUV.z>6.5){
        // Follow the turned leather edge, including its twist. Apply
        // the contact shadow to the skin after blending the artwork.
        float a=atan(loc.z+.004,loc.x+.00001);
        float lip=-.071+.007*(sin(2.*a-.7)+.34*sin(5.*a+.5))+.005*cos(a+.167);
        float contact=smoothstep(-.004,.035,lip-loc.y);
        shade*=mix(vec3(.48,.39,.32),vec3(1.),contact);
        shade*=1.-.26*smoothstep(.218,.232,-loc.y);
       }else if(fittedSpeech<.5){
        // Contact light is baked on the pair of crossed hands. Apply
        // it after the skin detail so the print cannot fill the shadow.
        float cuff=.64+.36*smoothstep(-.004,.053,loc.z);
        shade*=col.r*(.5+.5*col.r)*cuff;
       }else shade*=col.r;
       if(portraitUV.z<6.5&&col.g>0.){
        // The curved nail carries a soft highlight from the window.
        float bed=smoothstep(.28,.68,col.g);
        float gloss=pow(max(0.,dot(nn,normalize(view+vec3(-.30,.85,-.31)))),22.);
        float edge=smoothstep(.22,.80,col.b);
        shade*=mix(vec3(1.),vec3(1.08,1.14,1.16),bed);
        shade+=vec3(.14,.114,.099)*col.r*(bed*gloss+.46*edge);
       }
      }
     }else if(portraitUV.z>2.5&&hasRelief>0.){
      vec3 detail=texture2D(relief,portraitUV.xy).rgb;
      vec3 normalLight=normalize(vec3(.38,.62,.78));
      float falloff=clamp(.55+.41*dot(nn,normalLight)+.18*nn.y,.24,1.);
      float nick=caseGrain(loc.xy*764.+loc.z*vec2(483.,332.));
      float shine=pow(max(0.,dot(nn,normalize(view+normalLight))),16.);
      float rimLight=pow(max(0.,1.-abs(dot(nn,view))),2.)*max(0.,nn.z);
      bool plate=portraitUV.z>4.5,leather=portraitUV.z<3.5;
      float coverage=clamp(fract(portraitUV.z)/.375,0.,1.);
      vec3 cloth=mix(shade,detail*(.75+.54*falloff),coverage*(plate?.83:.79));
      cloth+=vec3(.88,.45,.17)*rimLight*(.14+.62*nick);
      cloth+=vec3(.26,.23,.24)*shine*(.12+.68*nick);
      if(leather){
       cloth+=vec3(.22,.116,.061)*smoothstep(.76,.96,nick)*falloff;
       if(em== -4.)cloth=detail*(.74+.38*falloff)+.09*cloth+vec3(.063,.035,.019)*shine;
      }
      if(plate&&surfaceUV.x>=0.){
       // Weathering on the curved ceramic follows the plate, with
       // small dark chips and a slightly lighter edge where paint lifts.
       vec2 shell=loc.xy+vec2(.54,.37)*loc.z;
       float wear=caseGrain(shell*387.)+.35*caseGrain(shell*191.);
       float chip=smoothstep(1.10,1.22,wear);
       cloth*=1.-.59*chip;
       cloth+=vec3(.084,.067,.058)*smoothstep(1.01,1.11,wear)*(1.-chip);
      }
      // Cuff binding follows the wrist instead of sampling exposed
      // skin at the end of the painted sleeve.
      if(!leather&&!plate&&sleeveJoint<.5&&loc.y<-.194){
       float cuff=1.-smoothstep(-.215,-.194,loc.y);
       float rib=.5+.5*cos(64.*atan(loc.z,loc.x+.00001));
       float piping=1.-smoothstep(.0004,.0017,abs(loc.y+.237));
       vec3 dye=vec3(.094,.091,.128)*(.61+.37*nick+.37*falloff+.14*rib);
       cloth=mix(cloth,dye+.057*piping+.12*cloth,cuff);
      }
      // The standing collar has a dark serge lining, shaded by the head.
      if(!leather&&!plate&&loc.y>1.355){
       float lining=smoothstep(1.355,1.402,loc.y);
       vec3 serge=vec3(.078,.065,.082)*(.7+.41*nick+.43*falloff);
       cloth=mix(cloth,serge+.24*cloth,lining);
      }
      // The webbing is woven along the shoulder strap. Let the
      // rolled brass catch light separately from the matte binding.
      if(!plate&&em< -4.5&&em> -6.5){
       float rib=.5+.5*cos(2540.*(loc.y-.36*loc.z));
       float fleck=caseGrain(loc.xy*vec2(663.,447.)+loc.z*183.);
       vec3 reflected=reflect(-view,nn);
       float sky=pow(max(0.,1.-abs(reflected.y-.29)),9.);
       if(em> -5.5){
        cloth=col*(.29+.32*falloff+.064*rib+.23*fleck)+vec3(.064,.062,.074)*shine;
        if(!leather)cloth+=vec3(.014,.016,.021)*sky;
       }else{
        cloth=col*(.18+.34*falloff+.18*nick)+vec3(.46,.36,.24)*shine+vec3(.26,.27,.33)*sky;
       }
      }
      shade=mix(shade,cloth,hasRelief);
     }else if(portraitUV.z>0.&&hasRelief>0.){
      vec3 ink=texture2D(relief,portraitUV.xy).rgb;
      // Retain the lamp response and break up the larger waves with
      // the fine colour variation in the illustrated locks.
      vec3 lit=ink*(.82+.25*max(0.,dot(nn,high)))+.22*(kicker+cold);
      bool hair=em< -9.5;
      if(!hair){
       // Keep expression and highlights from live lighting. Let the
       // reverse side and the animated eye islands use the unwrap alone.
       float socket=length((abs(loc.xy)-vec2(.039,col.r>.7?${boothEyeHeight.rook}:${boothEyeHeight.kade}))/vec2(.022,.009));
       float lips=length((loc.xy-vec2(0.,.066))/vec2(.047,.019));
       lit=mix(shade,ink*(.94+.25*max(0.,dot(nn,high)))+.13*(kicker+cold),
         smoothstep(.82,1.25,min(socket,lips)));
      }
      // Let the darker hair bed show through the lit strands.
      // Narrow highlights on the crest, diffuse scatter underneath.
      if(hair)shade=mix(shade,shade*.70+lit*.18,smoothstep(0.,.38,portraitUV.z));
      shade=mix(shade,lit,portraitUV.z*(hair?.91:.81)*hasRelief);
      if(!hair){
       float side=clamp((abs(loc.x)-.021)/.032,0.,1.);
       float cheek=side*smoothstep(.039,.080,loc.y)*(1.-smoothstep(.116,.144,loc.y));
       shade+=vec3(.055,.035,.022)*cheek*smoothstep(.04,.08,loc.z);
      }
     }
     result=mix(result,shade*(.80+.20*under),boothLight);
    }
    // Marr is lit by the counter lamps even when the booth is dark.
    if(portraitFit<0.){
     if(em== -5.5)result=mix(result,garment*vec3(.90,.91,.97),.48);
     else if(em== -7.)result=col*(.39+.47*smoothstep(.079,.108,loc.z));
     else if(surfaceUV.x>.819&&surfaceUV.y>.51&&surfaceUV.y<.70)result=portraitEye(false,true,${boothEyeHeight.bartender});
     else if(surfaceUV.x>.819&&surfaceUV.y>.70&&surfaceUV.y<.90)result*=vec3(.32,.28,.28);
    }
    if(lateLamp>0.){
     // One low table lamp is the only strong light. What it cannot reach
     // falls away, with the wet window cold along the far edges.
     vec3 lamp=workLamps[2].xyz+fromEye,wall=workLamps[0].xyz+fromEye;
     float near=dot(lamp,lamp),lit=max(0.,dot(nn,normalize(lamp))+.34)/1.34;
     float edge=pow(1.-clamp(dot(nn,view),0.,1.),2.);
     vec3 tone=mix(result*vec3(.74,.94,1.16),garment,.68);
     vec3 late=vec3(.150,.150,.172)+vec3(1.02,.59,.29)*lit*workLamps[2].w/(.42+2.2*near);
     late+=vec3(.42,.235,.11)*max(0.,dot(nn,normalize(wall)))*workLamps[0].w/(.6+dot(wall,wall));
     vec3 dim=tone*late+vec3(.070,.115,.185)*edge*(.35+.65*max(0.,nn.x+.35*nn.y));
     dim/=1.+.55*max(0.,max(dim.r,dim.g)-.42);
     result=mix(result,dim,lateLamp);
    }
   }
   else if(mode==5||mode==37){
    vec3 grain=detail(loc*.13,normalize(localN));
    float daylight=.56+.35*max(dot(nn,light),0.);
    float workLight=exp(-.017*dot(loc.xz-vec2(-4.,-2.),loc.xz-vec2(-4.,-2.)));
    vec3 paint=surfaceUV.x>=0.&&atlasReady>0.?texture2D(surfaceAtlas,surfaceUV).rgb:col;
    result=paint*(.88+grain*.25)*daylight*(vec3(.84,.94,1.08)+vec3(.62,.28,.05)*workLight)+col*em;
    if(mode==5&&canyonPad>.5){
     // The ironwork shares the same dusty air as the ledge below it.
     float range=length(fromEye);
     float aerial=.63*(1.-exp(-.0017*range));
     vec3 red=mix(vec3(.98,.68,.53),vec3(.68,.47,.48),smoothstep(200.,1330.,range));
     // Skylight falls away beneath the landing shelf. Pool task light
     // under each fluorescent fitting and let the rear wall recede.
     float shade=smoothstep(1.,13.,loc.z)*(1.-smoothstep(6.,9.,loc.y));
     vec3 delta=vec3(mod(loc.x+26.,6.)-3.,loc.y-3.58,loc.z-21.45);
     float pool=exp(-dot(delta.xz,delta.xz)*.19)*step(-26.,loc.x)*step(loc.x,4.);
     vec3 cool=vec3(.71,.91,1.)*pool*(.36+.68*max(0.,dot(nn,normalize(-delta))))*step(loc.y,3.58);
     result*=mix(vec3(1.12,.98,.86),vec3(.45,.50,.55)+cool,shade*(1.-em));
     result=mix(result,red,aerial);
    }
    if(mode==5&&cityTime>=0.){
     if(loc.x>69.5&&loc.x<72.85&&loc.z>=19.49&&loc.z<46.){
      float sheen=pow(max(0.,dot(nn,normalize(view+vec3(-.3,.84,.41)))),11.);
      float pulse=em>1.45?.22+1.46*pow(.5+.5*cos(cityTime*3.1+.62),8.):1.;
      vec3 quay=paint*vec3(.31,.45,.63)*(.73+.46*nn.y)+col*em*pulse;
      quay+=vec3(.041,.092,.161)*(.59+.4*grain.g+1.55*sheen);
      result=mix(result,quay,boothLight);
     }
     // Wet steel across the lane picks up blue haze. Rectangular lights
     // under the canopy spill onto the closed shutter, fading to the sill.
     if(loc.x>68.9&&loc.x<80.&&loc.z>3.9&&loc.z<19.65&&loc.y>.0){
      vec3 yard=paint*(.72+.36*grain)*vec3(.235,.342,.478)*(.7+.3*nn.y);
      float bulb=mod(loc.z-7.57+1.8,3.6)-1.8;
      float height=5.14-loc.y;
      float spill=exp(-2.8*bulb*bulb/(1.+.66*abs(height))-max(height,0.)*.74);
      yard+=paint*vec3(1.,.63,.25)*spill*smoothstep(-.16,.48,height);
      float lit=em;
      if(em>1.45)lit*=.27+1.66*pow(.5+.5*cos(cityTime*3.1),8.);
      yard+=vec3(.018,.047,.095)+col*lit;
      float bay=smoothstep(6.35,6.69,loc.z)*(1.-smoothstep(19.24,19.65,loc.z));
      float amount=max(bay,smoothstep(6.65,6.85,loc.y))*smoothstep(.0,.58,loc.y);
      result=mix(result,yard,amount*boothLight);
      if(em>1.45)result+=col*(lit-em)*(1.-boothLight);
     }
    }
    if(boothLight>0.){
     // The ward return is inside the arcade roof, away from direct sun.
     // Bounce from the lane fades toward the blind corner behind Rook.
     float returnWall=smoothstep(21.87,22.,loc.z)*(1.-smoothstep(-11.9,-4.,loc.x));
     result*=mix(vec3(1.),vec3(.39,.44,.53),returnWall*boothLight);
    }
    if(mode==37){
     // Cedar's caged lamps are spaced every 3.5 m along the two walls.
     // Shade in room metres so the lobes stay attached as the ship rolls.
     vec2 bay=clamp(floor(loc.xz/3.5+.5)*3.5,vec2(-14.,-7.),vec2(10.5));
     vec3 a=vec3(bay.x,2.51,-9.18)-loc,b=vec3(-12.95,2.51,bay.y)-loc;
     vec3 d=dot(a,a)<dot(b,b)?a:b;
     float falloff=1./(.41+.58*dot(d,d));
     vec3 normalRoom=normalize(localN),incident=normalize(d);
     float diffuse=max(0.,dot(normalRoom,incident));
     vec3 h=normalize(view+orient*incident);
     float spec=pow(max(0.,dot(nn,h)),24.);
     float metal=smoothstep(.43,.64,col.r)*(1.-smoothstep(.08,.24,em));
     vec3 warm=vec3(1.,.56,.24);
     float scuff=.66+.63*grain.r;
     result=paint*scuff*(vec3(.36,.40,.49)+warm*(.21+falloff*(.44+1.32*diffuse)))+col*em;
     result+=warm*(.18+metal)*spec*min(1.,2.7*falloff);
     result+=metal*vec3(.72,.53,.29)*pow(max(0.,reflect(-view,nn).y),12.);
     result+=warm*min(1.,.023/max(.001,dot(d,d)));
    }
    if(loc.y<.07&&hasRelief>.5){
     vec2 sampleUV=deckLightUV.xy+loc.xz*deckLightUV.zw;
     if(all(greaterThanEqual(sampleUV,vec2(0.)))&&all(lessThanEqual(sampleUV,vec2(1.)))){
      vec4 floorLight=texture2D(relief,sampleUV);
      if(surfaceUV.x>.5)result+=vec3(.38,.23,.09)*floorLight.a*clamp(4.*paint.r-.38,.12,1.);
      result*=floorLight.r;
     }
    }
   }
   else if(mode==27){
    // Enclosed instrument room. A cold window and two measured practical
    // lights illuminate metal, enamel and the mineral held on the stage.
    vec3 paint=surfaceUV.x>=0.&&atlasReady>0.?texture2D(surfaceAtlas,surfaceUV).rgb:col;
    float sky=.5+.5*dot(nn,normalize(vec3(-.22,.54,-.81)));
    result=paint*(vec3(.22,.23,.24)+sky*vec3(.17,.20,.25));
    for(int i=0;i<3;i++){
     if(workLamps[i].w<=0.)continue;
     vec3 offset=workLamps[i].xyz+fromEye,ray=normalize(offset);
     float facing=max(dot(nn,ray),0.),shine=pow(max(dot(nn,normalize(ray+view)),0.),38.);
     vec3 tint=i!=1?vec3(1.,.78,.55):vec3(.71,.83,1.);
     result+=tint*(paint*(.12+1.62*facing)+.27*shine*facing)*workLamps[i].w/(1.+.55*dot(offset,offset));
    }
    if(pressLoad>0.){
     // Lantern. Cast iron, worn brass and cold rolled steel see a warm
     // strip light and the much wider blue pressure window. Work in part
     // coordinates so the tooling marks turn with the socket.
     vec3 at=eye-fromEye;
     vec3 bench=(at-vec3(-.54,.82,.067))*1000.;
     vec2 stock=vec2(loc.x+.21*loc.y-.64*loc.z,loc.y+.32*loc.z)*1000.;
     float close=1.-smoothstep(1.25,2.5,length(fromEye));
     // Break up the short repeat of the machining noise on flat panels.
     vec2 grit=stock+vec2(17.3*caseGrain(stock*.079),8.*caseGrain(stock.yx*.163));
     float fine=caseGrain(grit*2.4);
     float pits=caseGrain(grit*.56);
     float rust=caseGrain(stock*.116);
     float scrape=caseGrain(stock*vec2(.11,2.6)+rust);
     vec2 dial=bench.xy-vec2(139.,141.);
     float radius=length(dial);
     if(radius<51.6&&abs(bench.z-115.6)<.12){
      // Red pointer sits above the print and casts a moving penumbra.
      float sweep=(pressLoad-1.5)*4.712389;
      vec2 arm=vec2(sin(sweep),cos(sweep)),shadow=dial+vec2(3.,2.);
      float gap=length(shadow-arm*clamp(dot(shadow,arm),-12.,46.));
      float mask=1.-.30*(1.-smoothstep(.2,3.8,gap));
      mask*=1.-.38*smoothstep(43.,52.,radius);
      float fox=.90+.09*fine+.09*pits-.20*smoothstep(.74,1.,rust);
      result=paint*vec3(1.11,1.,.91)*fox*mask+.055*max(0.,1.-abs(dial.y-.39*dial.x-34.)/14.);
     }else{
      float polish=smoothstep(.28,.68,col.r);
      float scratch=smoothstep(.78,.93,scrape);
      float reliefN=(.093-.059*polish)*close;
      vec3 n=normalize(nn+reliefN*vec3(fine-.5,pits+scrape-1.,rust-.5));
      vec3 ray=reflect(-view,n);
      float hot=pow(max(0.,dot(ray,normalize(vec3(.61,.54,.57)))),19.);
      float cold=pow(max(0.,dot(ray,normalize(vec3(-.36,.70,-.61)))),8.);
      float strip=exp(-abs(ray.x-.59)*24.)+.53*exp(-abs(ray.x+.53)*18.);
      float line=exp(-abs(ray.y-.42)*24.);
      vec3 reflected=vec3(1.,.68,.35)*(.54*strip+hot)+vec3(.45,.69,1.)*(cold+.34*line);
      float wear=.46+.43*fine+.26*pits+.34*scratch;
      float oil=(.68+.32*pits+.26*fine+.22*scratch)*(.78+.31*rust);
      vec3 body=result*(.38+.20*polish)*mix(1.,oil,close);
      body+=reflected*(.14+.54*polish)*wear;
      body+=vec3(.32,.19,.11)*smoothstep(.83,.99,pits)*fine*close;
      // The pressure shoe follows the high point of the seat rail.
      float height=60.-18.*(pressLoad-1.);
      float under=1.-smoothstep(0.,18.,abs(bench.y-height));
      float contact=1.-smoothstep(24.,46.,length(bench.xz));
      float top=smoothstep(102.,110.,bench.y)*(1.-smoothstep(134.,146.,bench.y));
      float post=length(abs(bench.xz)-vec2(61.,76.));
      float corner=1.-smoothstep(14.,27.,post);
      float joint=1.-smoothstep(0.,20.,min(abs(bench.y-31.),abs(bench.y-106.)));
      body*=1.-.46*under*contact-.36*joint*corner;
      body*=1.-.27*top*(1.-smoothstep(19.,40.,length(bench.xz)));
      float underArm=1.-smoothstep(0.,18.,abs(bench.y-107.));
      body*=1.-.53*underArm*(1.-smoothstep(14.,21.,length(bench.xz)));
      body*=.68+.32*smoothstep(-1.,14.,bench.y);
      result=mix(result*.61,body,close);
     }
    }
    if(tinPart>0.){
     // Hammered steel under the pendant, with blue side light from the
     // quay. Tool marks are fixed to stock, including the rotating lid.
     vec2 mm=(abs(localN.y)>.65?loc.xz:abs(localN.x)>.70?loc.zy:loc.xy)*1000.;
     float salt=caseGrain(mm*.083),pit=caseGrain(mm*.42+salt*.77);
     float grain=caseGrain(mm*1.35+pit*.4);
     float scratch=caseGrain(mm*vec2(.14,2.8)+salt*2.);
     float wear=clamp(.30*salt+.31*pit+.39*grain,0.,1.);
     vec3 n=normalize(nn+vec3(grain-.5,.3*(scratch-.5),pit-.5)*.048);
     vec3 ref=reflect(-view,n);
     float edge=pow(1.-abs(clamp(dot(n,view),-1.,1.)),2.);
     float lamp=pow(max(dot(ref,normalize(vec3(.21,.82,-.57))),0.),24.);
     float quay=pow(max(dot(ref,normalize(vec3(-.66,.24,-.57))),0.),8.);
     float line=pow(max(0.,1.-abs(ref.x-.14)),32.);
     float polish=clamp(.28+wear*.78-.54*salt+.32*scratch,0.,1.);
     bool mapped=surfaceUV.x>=0.&&atlasReady>0.;
     bool brass=paint.r>paint.b*1.35;
     bool mat=tinPart==1.&&loc.y<.878;
     bool felt=tinPart==2.&&mapped&&surfaceUV.y>.5;
     vec3 yellow=brass?vec3(1.,.73,.38):vec3(1.,.87,.72);
     float strip=pow(max(0.,1.-abs(ref.z+.53)),17.);
     float skyBar=pow(max(0.,1.-abs(ref.z+.83)),32.);
     float dent=caseGrain(mm*.032);
     float gleam=smoothstep(.42,.73,grain*.23+scratch*.19+pit*.26+.32*dent);
     float low=pow(max(0.,1.-abs(ref.y+.34)),8.);
     vec3 glint=yellow*(lamp*.59+edge*.48+line*.28)+vec3(.31,.50,.74)*quay*.65;
     glint+=yellow*(strip*.29+.17*low+gleam*(.11+line*.47+.51*edge))+
        vec3(.44,.64,.90)*skyBar*.49;
     float fleck=smoothstep(.59,.74,pit*.21+salt*.38+grain*.11+.30*dent);
     vec3 aged=mix(paint,vec3(.48,.24,.08),fleck*.67);
     vec3 metal=aged*(vec3(.24,.22,.21)+max(.0,n.y)*vec3(.59,.44,.33)+.25*abs(n.x));
     metal*=.58+wear*.42+.12*(scratch-.5)+.31*dent;
     metal=mix(metal,metal*vec3(.99,1.12,1.24),brass?.18:.66);
     metal+=glint*(.29*polish+.28)*(.91+.54*edge);
     // Gleam along the little cold-rolled fillets. The wide, flat stock
     // should keep enough contrast to read the rivets at a distance.
     float arc=1.-pow(max(max(abs(localN.x),abs(localN.y)),abs(localN.z)),10.);
     metal+=yellow*arc*pow(max(0.,dot(ref,normalize(vec3(.08,.84,-.54)))),7.)*.75;
     if(tinPart==6.&&mapped){
      result=paint*vec3(1.03,.99,.92)*(.75+.51*wear);
     }else if(tinPart==4.){
      // A cream sheet deep in the box. Keep the figures legible when
      // the light catches the much brighter rolled lip.
      float wall=min(.205-abs(loc.x),.122-abs(loc.z));
      result=paint*vec3(1.18,1.09,.96)*(.71+.29*smoothstep(.0,.061,wall));
     }else if(mat||felt){
      float wood=mat&&loc.y<.875?1.:0.;
      result=paint*(felt?vec3(.65,.53,.52):vec3(.71,.57,.43))*(.79+.43*grain);
      result+=wood*glint*polish*.20;
      if(wood>.5){
       float gold=exp(-30.*abs(loc.x-.423+.018*grain));
       float blue=exp(-14.*abs(loc.x+.121+.022*pit));
       result+=vec3(.82,.41,.115)*gold*(.14+scratch*.52+gleam*.34)+vec3(.11,.19,.32)*blue*grain;
      }
     }else{
      if(tinPart==2.)metal*=.64+.36*smoothstep(.005,.04,loc.y);
      if(tinPart==3.&&loc.y<.141&&abs(loc.z)<.129&&abs(loc.x)<.21)
       metal*=.53+.43*smoothstep(.012,.113,loc.y);
      result=metal;
     }
    }
    if(surveySurface==5.){
     // Golden Anchor. Local coordinates stay in metres for the scale,
     // soft contact patches and matte foam in the open lid.
     vec2 stock=loc.xy+loc.z*vec2(.43,.98);
     float grit=caseGrain(stock*540.);
     float wear=caseGrain(stock*64.);
     float fibre=caseGrain(stock*vec2(18.,720.));
     vec3 ref=reflect(-view,nn);
     float rim=pow(1.-clamp(dot(nn,view),0.,1.),3.);
     float strip=pow(max(dot(ref,normalize(vec3(-.3,.7,-.35))),0.),12.);
     float shine=.04+.56*strip+.27*rim;
     bool foam=loc.x>.524&&loc.x<1.236&&loc.y>1.264&&loc.y<1.806&&loc.z>.394&&loc.z<.422;
     if(foam){
      float lift=clamp((.421-loc.z)*42.,0.,1.);
      result=vec3(.072,.062,.059)+(.18*lift+.062*grit)*vec3(.95,.82,.69);
     }else{
      bool paper=loc.x>-.29&&loc.x<.37&&loc.y>1.06&&loc.y<1.064&&surfaceUV.x>=0.;
      bool top=abs(loc.y-1.012)<.0006&&nn.y>.99;
      if(paper){
       vec3 ink=clamp((paint-vec3(.78,.71,.61))*3.2+vec3(.68,.61,.50),.05,1.);
       result=ink*(.89+.16*max(nn.y,0.));
       // Thin pencil shadow along the paper.
       vec2 d=loc.xz-vec2(-.086,-.287),lead=vec2(.205,.079);
       float gap=length(d-lead*clamp(dot(d,lead)/dot(lead,lead),0.,1.));
       result*=.54+.46*smoothstep(.006,.024,gap);
      }else if(top){
       vec2 p=loc.xz;
       float stove=length(max(abs(p-vec2(-.90,-.12))-vec2(.28,.26),0.));
       float book=length(max(abs(p-vec2(.04,-.15))-vec2(.345,.24),0.));
       float kit=length(max(abs(p-vec2(.94,.03))-vec2(.466,.435),0.));
       float cup=max(length(p-vec2(-.49,-.30))-.069,0.);
       float tags=min(length(max(abs(p-vec2(.536,-.465))-vec2(.066,.038),0.)),
                   min(length(max(abs(p-vec2(.946,-.489))-vec2(.066,.038),0.)),
                       length(max(abs(p-vec2(1.054,-.58))-vec2(.066,.038),0.))));
       float gap=min(min(min(stove,book),min(kit,cup)),4.*tags);
       float ao=.27+.73*(1.-exp(-gap*24.));
       result*=ao*(.59+.36*wear+.23*grit);
      }else{
       result*=.84+.13*grit+.09*fibre+.19*wear;
       if(surfaceUV.x<0.||loc.x<-.6)result+=vec3(1.,.78,.52)*shine*(.40+.23*fibre);
      }
     }
    }
    if(surveySurface==10.){
     float part=floor(em+.5),t=azureWake.x;
     vec2 p=loc.xz;
     float haze=smoothstep(125.,1800.,length(fromEye));
     vec3 sun=normalize(vec3(-.69,.71,-.28));
     float lightness=max(0.,dot(nn,sun));
     if(part==5.){
      // Intersect two wave trains in pier coordinates. Keep the turbulent
      // patch downstream in the water as the hydrofoil runs out of it.
      vec2 a=p+vec2(t*1.23,.54*t),b=vec2(.8*p.x+.6*p.y,.8*p.y-.6*p.x)-vec2(.8*t,.21*t);
      float swell=sin(.37*a.y+.17*a.x+sin(.24*b.x))+.42*sin(b.y*.89+sin(a.x));
      vec3 deep=texture2D(surfaceAtlas,vec2(.003,.503)+.494*abs(fract(a/63.+swell*.003)*2.-1.)).rgb;
      vec3 surface=texture2D(surfaceAtlas,vec2(.003,.503)+.494*abs(fract(b/109.+.012*swell)*2.-1.)).rgb;
      result=mix(deep,surface,.46+.17*swell);
      float ripple=(result.g-.32)*2.3+.32*swell;
      result+=vec3(.27,.25,.24)*pow(1.-abs(view.y),6.);
      vec2 delta=p-azureWake.yz;
      float aft=delta.x-12.,beam=abs(delta.y+.39*ripple);
      float tail=1.-smoothstep(18.,141.,aft);
      float jets=1.-smoothstep(1.,3.+max(0.,aft)*.10,abs(beam-2.21));
      float foam=jets*smoothstep(-3.,7.,aft)*tail;
      float lip=abs(beam-3.-.22*max(0.,aft+21.)-1.16*ripple);
      float wake=(1.-smoothstep(.35,3.4,lip))*smoothstep(-28.,-18.,aft)*tail;
      float spray=caseGrain(p*1.35+vec2(-t*2.,swell));
      float wall=length(max(vec2(abs(p.x)-60.,-p.y),0.));
      float surf=1.-smoothstep(.2,1.56+.9*ripple,wall);
      // Reflections below the hull, low seawall and three approach lamps.
      float pier=1.-smoothstep(56.,62.,abs(p.x+3.*ripple));
      result*=1.-pier*.53*smoothstep(-32.,-3.,p.y+ripple*4.);
      result*=1.-.54*(1.-smoothstep(1.,6.,abs(delta.y+4.+ripple)))*(1.-smoothstep(10.,23.,abs(delta.x)));
      float beamX=abs(p.x-1.86*ripple);
      float streak=1.-smoothstep(.0,1.9,min(beamX,abs(beamX-23.)));
      result+=vec3(.96,.54,.15)*streak*smoothstep(-35.,-8.,p.y)*smoothstep(.18,.89,spray);
      result=mix(result,vec3(.89,.97,1.),clamp(max(max(foam,wake),surf)*(.44+.57*spray+.32*ripple),0.,1.));
     }else{
      bool top=abs(nn.y)>.6;
      vec2 uv=top?p:vec2(abs(nn.x)>.6?loc.z:loc.x,-loc.y);
      float small=caseGrain(uv*4.27),large=caseGrain(uv*.18);
      vec3 skin=col;
      if(part==1.||part==2.){
       bool deck=part==1.&&top&&loc.y>11.9&&loc.y<12.05;
       vec2 corner=deck?vec2(.003):part==1.?vec2(.503,.003):vec2(.503);
       vec2 grid=uv/(deck?35.:part==1.?14.:6.);
       vec2 tile=abs(fract(grid*.5)*2.-1.);
       if(!top&&part==1.)tile.y=loc.y<12.?1.-clamp(loc.y/12.,0.,1.):.08+.57*tile.y;
       skin*=texture2D(surfaceAtlas,corner+.494*tile).rgb;
       if(deck){
        skin*=.97+.17*large;
        float field=caseGrain(uv*.033);
        float wet=smoothstep(.43,.78,field+.14*large+.065*small);
        // Damp concrete is smoother near the wheel tracks. Long
        // specular bands break up the repeated cast panels.
        float track=abs(abs(loc.x)-11.);
        float rubber=(1.-smoothstep(.3,1.2,track))*smoothstep(14.,94.,loc.z);
        skin=mix(skin,vec3(.36,.34,.326),.50+.24*field);
        skin*=.98+.14*field-.16*rubber;
        float rim=pow(clamp(1.-view.y,0.,1.),3.);
        float shade=1.-smoothstep(8.,23.,abs(loc.x-73.+.55*loc.y)+abs(loc.z-84.)*.66);
        skin+=vec3(.32,.4,.51)*wet*rim*.68;
        skin*=1.-.41*shade;
       }
      }
      result=skin*(vec3(.49,.55,.65)+lightness*vec3(.76,.66,.5))*(.84+.23*small+.08*large);
      if(part==3.)result=vec3(.04,.13,.18)+vec3(.17,.24,.29)*abs(reflect(-view,nn).y)+.065*large;
      if(part==4.)result=vec3(1.,.49,.12)*(1.32+.54*pow(.5+.5*sin(t*5.-loc.z*.036),6.));
      if(part==7.)result=skin*(.72+.23*small+.08*large);
     }
     if(part==1.&&loc.y>11.9&&loc.y<12.05&&nn.y>.6){
      vec2 line=vec2(abs(loc.x)-40.,mod(loc.z+2.,26.)-13.);
      float amber=exp(-.45*dot(line,line));
      result+=vec3(1.,.53,.17)*amber;
     }
     result=mix(result,vec3(.56,.72,.82),haze*.56);
    }
    if(surveySurface==9.){
     // The same lamp is in frame on the master and reflected in the
     // key bows on the tighter views. Work in desk coordinates.
     vec2 stock=loc.xz+loc.y*vec2(.62,-.41);
     float nick=caseGrain(stock*.31),grain=caseGrain(stock*.74),wear=caseGrain(stock*.043);
     vec3 n=normalize(nn+.053*vec3(nick-.5,grain-.5,wear-.5));
     vec3 amber=vec3(1.,.67,.32),cold=vec3(.32,.53,1.);
     vec3 ray=normalize(vec3(240.,345.,402.)-loc),windowRay=normalize(vec3(-980.,240.,443.)-loc);
     float facing=max(dot(n,ray),0.);
     float side=max(dot(n,windowRay),0.);
     vec3 reflection=reflect(-view,n);
     float edge=pow(max(0.,1.-abs(dot(view,n))),3.);
     float strip=exp(-22.*abs(reflection.x+.5))+.47*exp(-21.*abs(reflection.y-.23));
     float glint=pow(max(0.,dot(reflection,ray)),24.);
     float sky=pow(max(0.,dot(reflection,windowRay)),8.);
     float cut=exp(-.000002*dot(loc.xz-vec2(100.,150.),loc.xz-vec2(100.,150.)));
     if(em==1.){
      float lamp=exp(-abs(loc.x-244.+nick*28.)*.012);
      float blue=smoothstep(420.,1030.,-loc.x+loc.z*.48);
      float stain=abs(length(loc.xz-vec2(246.,401.))-59.+4.*(wear-.5));
      float ring=1.-smoothstep(.5,4.+6.*nick,stain);
      float scratches=caseGrain(stock*vec2(.076,1.18));
      float polish=smoothstep(.6,.94,.31*nick+.25*wear+.44*scratches);
      result=paint*(vec3(.63,.65,.79)+.46*cut+blue*vec3(-.1,.04,.33))*(.77+.44*scratches-.59*ring)+
       amber*((.05+.58*grain*grain)*lamp+.45*polish)+cold*blue*(.1+nick*.21);
     }else if(em>=2.&&em<=4.){
      vec3 heat=mix(cold,amber,.84);
      float buff=.35+.32*grain+.24*nick+.31*wear;
      float band=pow(max(0.,1.-abs(reflection.z+.76)),8.);
      vec3 spec=heat*(glint*1.12+.32*strip+.54*edge+.31*band)+cold*(.085*strip+.82*sky);
      result=paint*(vec3(.31,.26,.26)+vec3(1.11,.90,.59)*facing+.41*side)*buff;
      result+=spec*(em==3.?.38:.83)*buff+vec3(1.,.85,.67)*pow(glint,4.);
      result*=.61+.39*smoothstep(0.,10.,loc.y);
     }else if(em==5.){
      float gutter=abs(dot(loc.xz+vec2(185.,92.),vec2(.98862,.15043)));
      float crease=.64+.36*smoothstep(0.,32.,gutter);
      result=paint*crease*(vec3(.61,.57,.59)+vec3(.50,.49,.42)*facing+side*vec3(.06,.13,.28));
     }else if(em==6.){
      result=paint*(vec3(.83,.75,.68)+.24*facing)+vec3(.07,.045,.021)*glint;
     }else if(em==7.){
      result=vec3(1.,.64,.28)*(.65+.42*grain+.41*wear);
     }else{
      result=paint*(vec3(.37,.32,.38)+vec3(.86,.63,.45)*facing+side*.26)*(.71+.34*nick+.31*wear);
      result+=vec3(.09,.053,.022)*grain*grain;
     }
    }
    if(hasRelief>.5&&nn.y>.35&&abs(loc.y-workSurfaceY)<.0045){
     vec2 uv=deckLightUV.xy+loc.xz*deckLightUV.zw;
     result*=texture2D(relief,clamp(uv,0.,1.)).r;
    }
    if(surveySurface!=10.&&wetYardTime>=0.){
     vec3 worldAt=eye-fromEye;
     float outside=smoothstep(0.,.27,max(-3.98-worldAt.x,-2.55-worldAt.z));
     // A wet surface reflects more of the overcast at grazing angles.
     // A small dispersing ring perturbs the reflection after each drop.
     float top=smoothstep(.76,.96,nn.y),rainFilm=top*step(worldAt.y,.065);
     vec2 cell=worldAt.xz*3.7;
     float seed=fract(sin(dot(floor(cell),vec2(31.7,71.1)))*4375.9);
     float age=fract(wetYardTime*.85+seed);
     float ring=sin(63.*(length(fract(cell)-.5)-age*.56))*exp(-18.*abs(length(fract(cell)-.5)-age*.56))*(1.-age);
     float fresnel=.07+.53*pow(1.-max(dot(view,nn),0.),3.);
     vec3 yard=paint*(vec3(.58,.66,.73)+vec3(.26,.28,.30)*max(nn.y,0.));
     yard=mix(yard,vec3(.40,.49,.56),clamp(rainFilm*(fresnel+.05*ring),0.,.52));
     if(hasRelief>.5&&rainFilm>0.&&abs(loc.y-workSurfaceY)<.003){
      vec2 uv=deckLightUV.xy+loc.xz*deckLightUV.zw;
      float reflection=texture2D(relief,clamp(uv,0.,1.)).a;
      float wetness=atlasReady>0.?texture2D(surfaceAtlas,surfaceUV).a:0.;
      wetness=clamp(wetness*(1.+.22*ring),0.,1.);
      yard+=vec3(.95,.61,.29)*reflection*wetness;
     }
     yard=mix(yard,vec3(.50,.61,.70),.64*(1.-exp(-.032*length(fromEye))));
     result=mix(result,yard,outside);
    }
    if(surveySurface<9.)result+=paint*max(em,0.)*1.45;
   }
   else if(mode==26){
    // Surfaces in the arrivals bar receive cool apron light through its
    // east windows and warm, local illumination from its six pendants.
    bool mapped=surfaceUV.x>=0.&&atlasReady>0.;
    vec3 paint=mapped?texture2D(surfaceAtlas,surfaceUV).rgb:col;
    mapped=mapped&&em!= -11.; // Separate print sheet, outside the furniture atlas.
    bool wood=mapped&&surfaceUV.x<.5&&surfaceUV.y<.5;
    bool hide=mapped&&surfaceUV.x>.5&&surfaceUV.y<.5;
    bool brass=(mapped&&surfaceUV.x<.5&&surfaceUV.y>.5)||em== -4.;
    bool glass=em== -5.,steel=em== -6.;
    // Suppress sub-pixel pits on distant steel. Evaluate derivatives
    // before material branches so adjacent fragments agree on scale.
    float steelDetail=${this.planetGradients?'1.-smoothstep(.00055,.0018,length(fwidth(loc)))':'1.-smoothstep(1.5,3.5,length(fromEye))'};
    if(hide){
     float creases=caseGrain(loc.zy*vec2(108.,151.));
     paint*=vec3(.53,.59,.63)*(.74+.44*creases);
     nn=normalize(nn+vec3(.016,.084,.059)*(creases-.5));
    }
    // Reserve bottles have deep shoulders. Tinted glass attenuates the
    // interior, leaving grazing highlights to the lights.
    if(glass)paint*=vec3(.39,.42,.37);
    if(em== -11.){
     // Uncoated bottle stock picks up stains at a much coarser scale
     // than the grain of the paper itself.
     vec2 paper=vec2(loc.z-.36*loc.x,loc.y);
     paint*=.82+.18*caseGrain(paper*73.)+.15*caseGrain(paper*615.);
    }
    // The atlas's scuffed brass also supplies pits and polish breakup.
    // Project from solid coordinates so the wear stays put during a walk.
    float patina=.50;
    if((steel||brass||wood)&&atlasReady>0.){
     vec2 grain=vec2(loc.z+.65*loc.x,loc.y+.21*loc.x-.14*loc.z);
     vec2 scratch=fract(grain*(steel?3.3:1.26));
     vec2 sampleAt=.5-abs(scratch-.5);
     patina=texture2D(surfaceAtlas,vec2(.008,.508)+.968*sampleAt).g;
     if(steel||brass){
      paint*=clamp(.52+.97*patina,.44,1.18);
      nn=normalize(nn+vec3(.14,-.095,.055)*(patina-.47));
     }else{
      paint*=vec3(.54,.61,.71);
      nn=normalize(nn+vec3(.071,.008,.046)*(patina-.47));
     }
    }
    vec3 albedo=pow(max(paint,vec3(.001)),vec3(2.2));
    float windowFalloff=clamp((loc.x+5.)*.10,0.,1.);
    vec3 daylight=vec3(.17,.23,.31)*(.29+.71*windowFalloff)*(.6+.4*max(nn.x,0.));
    vec3 linear=albedo*(vec3(.055,.042,.034)+daylight*.64);
    // Linear lights recessed under the actual bottle shelves. Mask the
    // ends and the shelf above, with a narrow warm reflection on glass.
    if(loc.x< -3.4&&abs(loc.z-.19)<4.55){
     float h=loc.y+2.2;
     float level=h<1.85?1.847:2.497;
     vec2 delta=vec2(-4.28-loc.x,level-h);
     float d=length(delta);
     float spill=smoothstep(0.,.09,delta.y)*(1.-smoothstep(.58,.72,delta.y))
        *(1.-smoothstep(4.18,4.45,abs(loc.z-.19)));
     float diffuse=max(0.,dot(nn.xy,delta/max(.001,d)));
     vec3 strip=normalize(vec3(delta,.0001)+d*view);
     float shine=pow(max(dot(nn,strip),0.),glass?54.:22.);
     linear+=vec3(1.,.58,.22)*spill*(albedo*(.09+1.45*diffuse)+shine*(glass?.88:brass?.65:.074))/(1.+3.*d*d);
    }
    // Caged wall lights between the bottle racks, on the customer side
    // of the shelf edge. Keep the warmth local to the lamp and its backing.
    if(loc.x< -1.1){
     vec3 source=vec3(-4.035,-.58,loc.z<-.025?-1.55:1.50);
     vec3 delta=source-loc;
     float d2=dot(delta,delta);
     float lambert=max(0.,dot(nn,normalize(delta)));
     float shine=pow(max(0.,dot(nn,normalize(view+normalize(delta)))),42.);
     linear+=vec3(1.,.45,.13)*(albedo*(.23+lambert)+shine*(brass||steel||glass?.38:.04))*.18/(d2+.029);
     if(mapped&&loc.x< -4.77){
      float y=loc.y+2.2;
      float edge=min(abs(y-1.07),min(abs(y-1.89),abs(y-2.54)));
      linear*=.24+.51*smoothstep(.025,.24,edge);
     }
    }
    float gloss=steel?.58:brass?.65:glass?.38:hide?.036:wood?.105:.084;
    if(steel||brass||wood)gloss*=.18+1.52*patina;
    // Trace the broad reflected window against its actual plane. The
    // mullions and lower reveal interrupt the strip on metal and wet oak.
    vec3 reflected=reflect(-view,nn);
    if(reflected.x>.025){
     vec3 atWindow=loc+reflected*((4.82-loc.x)/reflected.x);
     float bay=mod(atWindow.z+6.99,7.)-3.5;
     float aperture=smoothstep(-1.37,-1.29,atWindow.y)*(1.-smoothstep(1.14,1.23,atWindow.y))
       *(1.-smoothstep(2.98,3.11,abs(bay)))*smoothstep(.018,.058,abs(bay))*(1.-smoothstep(6.91,7.,abs(atWindow.z)));
     float edge=pow(1.-max(0.,dot(nn,view)),4.);
     vec3 sky=vec3(.30,.40,.55)*(.54+.40*clamp(atWindow.y+.75,0.,1.));
     // A sharp reflection on unvarnished beams read as a hole in the roof.
     float varnish=wood&&nn.y>.88&&loc.y<-.9?(.014+.105*edge)*(.36+.94*patina):0.;
     linear+=sky*aperture*(steel||brass?(.20+.36*edge)*(.18+1.52*patina):glass?(.26+.45*edge):varnish);
    }
    for(int j=0;j<3;j++)for(int i=0;i<2;i++){
     vec3 lightAt=vec3(i==0?-1.34:3.,.84,j==0?-4.03:(j==1?-.22:4.06));
     vec3 delta=lightAt-loc,ray=normalize(delta);
     float d2=dot(delta,delta),nd=max(0.,dot(nn,ray));
     float h=max(0.,dot(nn,normalize(ray+view)));
     float spec=gloss*pow(h,brass?75.:wood?48.:28.);
     nd*=.36+.64*smoothstep(.17,.83,ray.y);
     linear+=vec3(1.,.70,.39)*(albedo*(.07+.93*nd)+spec*nd)*1.55/(1.+.66*d2);
    }
    // Spill from the caged reading lamp on the window jamb.
    if(loc.x>1.25&&loc.z>2.9){
     vec3 delta=vec3(4.26,-.85,5.97)-loc;
     float intensity=.22/(.036+dot(delta,delta));
     float direct=max(0.,dot(nn,normalize(delta)));
     float shine=pow(max(0.,dot(nn,normalize(view+normalize(delta)))),38.);
     linear+=vec3(1.,.46,.14)*intensity*(albedo*(.11+direct)+gloss*shine);
    }
    // The smaller, guarded lamp sits higher than the reading lamp.
    if(loc.x>3.55&&abs(loc.z-5.056)<.58){
     vec3 d=vec3(4.228,-.698,5.056)-loc;
     vec3 ray=normalize(d);
     float spec=pow(max(0.,dot(nn,normalize(view+ray))),38.);
     float energy=.062*(1.-smoothstep(.34,.58,length(d)))/(.008+dot(d,d));
     linear+=vec3(1.,.46,.126)*energy*(albedo*(.14+max(0.,dot(nn,ray)))+gloss*spec);
    }
    // The window rack's tube has a narrow pool under its wood hood.
    if(loc.x>3.76&&loc.z>4.95&&loc.y<-.58){
     vec3 source=vec3(4.043,-.636,clamp(loc.z,5.154,5.734));
     vec3 d=source-loc;
     float amount=smoothstep(-1.21,-1.10,loc.y)*(1.-smoothstep(-.65,-.621,loc.y));
     float falloff=.057*amount/(.012+dot(d,d));
     vec3 ray=normalize(d);
     float strip=pow(max(0.,dot(nn,normalize(view+ray))),34.);
     linear+=vec3(1.,.49,.20)*falloff*(albedo*(.28+max(0.,dot(nn,ray)))+strip*gloss);
    }
    // Small oil lamps on the tables warm the leather and the cups.
    if(loc.x>1.25&&loc.y<.05){
     float bay=loc.z< -2.11?-4.01:loc.z<1.92?-.21:4.06;
     // The last lamp sits on the return above the seat back. Trace
     // its reflection to that higher plane, including the rail shadow.
     vec3 delta=(bay>2.?vec3(4.043,-1.043,4.755):vec3(3.24,-1.348,bay))-loc;
     float d2=dot(delta,delta);
     vec3 ray=normalize(delta);
     float h=max(0.,dot(nn,normalize(ray+view)));
     float nd=max(0.,dot(nn,ray));
     float clear=bay>2.&&loc.x<3.88?smoothstep(-1.18,-1.111,loc.y+delta.y*(3.88-loc.x)/delta.x):1.;
     linear+=vec3(1.,.46,.15)*clear*(.092/(.022+d2))*(albedo*(.08+nd)+gloss*pow(h,26.)*nd);
     if(wood&&nn.y>.93&&abs(loc.y+1.42)<.002&&reflected.y>.02){
      // Intersect the reflected sightline with the little hurricane
      // glass. Vary the width and polish with the grain on the table.
      vec2 miss=reflected.xz*(delta.y/reflected.y)-delta.xz;
      vec2 along=reflected.xz/max(.001,length(reflected.xz));
      float spread=.044+.056*length(reflected.xz)/reflected.y;
      // Fine, staggered abrasion along the oak fibres. Blend two directions
      // so the lamp doesn't reveal the square interpolation cells.
      vec2 grain=mat2(.997,.077,-.077,.997)*loc.xz;
      float wear=.62*caseGrain(grain*vec2(55.,358.))+
                 .38*caseGrain((grain.yx+vec2(.17,-.31))*vec2(207.,146.));
      // Broken varnish on the window table. Work in metres so the scratches,
      // water rings and splits between staves stay on the oak during a cut.
      if(bay>2.&&reflected.x>.025){
       vec2 board=loc.xz-vec2(2.76,4.81);
       // Sample the grain at oblique angles to break up square
       // cells in grazing reflections. Keep the long fibres in
       // the same direction as the staves under the polish.
       vec2 skew=mat2(.882,.471,-.471,.882)*board;
       vec2 fine=mat2(.62,-.785,.785,.62)*board;
       wear=.48*caseGrain(fine*184.)+.29*caseGrain(skew*276.)
          +.23*caseGrain(vec2(board.x*297.+board.y*14.,skew.x*47.));
       float warp=.65*caseGrain(skew*vec2(8.,6.))+.35*caseGrain(fine*28.);
       float fibre=caseGrain(vec2(board.x*158.+warp*3.3,board.y*8.+2.*wear));
       float blotch=.53*caseGrain(fine*19.+1.2*warp)+.47*caseGrain(skew*39.);
       float rough=.36*wear+.16*fibre+.21*warp+.27*blotch;
       float openGrain=smoothstep(.59,.79,rough);
       float split=abs(fract(4.1*board.x+.016*(warp-.5)+.24)-.5);
       float joint=1.-smoothstep(.003,.016,split);
       float drag=caseGrain(board*vec2(154.,6.)+vec2(0.,warp));
       float abrasion=smoothstep(.76,.95,drag)*smoothstep(.42,.76,wear);
       float ring=abs(length(board-vec2(-.133,-.211))-.054);
       float mark=(1.-smoothstep(.0004,.0036,ring))*smoothstep(.29,.65,fibre);
       // Wear through the varnish where forearms and cups slide.
       float rubbed=caseGrain(board*vec2(9.,6.)+.42*warp);
       float honey=smoothstep(.21,.79,.57*rubbed+.43*fibre);
       vec3 oak=mix(vec3(.026,.012,.008),vec3(.12,.053,.021),honey);
       linear=mix(linear*vec3(.95,.82,.69),oak,.81)*(.4+.84*rough);
       linear+=vec3(.12,.067,.031)*(openGrain+.41*mark+.59*abrasion);
       // Trace window ribs and the caged lamp in the same directions seen
       // from the camera. A scuffed surface breaks up each long highlight.
       vec3 at=loc+reflected*((4.688-loc.x)/reflected.x);
       float frame=abs(mod(at.z+1.05+.14*(wear-.5),3.04)-1.52);
       float glaze=smoothstep(.04,.24,frame)*smoothstep(-1.37,-1.16,at.y);
       float fresnel=pow(1.-clamp(dot(nn,view),0.,1.),3.);
       float lacquer=.065+.97*smoothstep(.16,.79,rough);
       float crossRay=at.z-5.97-.21*(at.z-loc.z);
       float streak=exp(-45.*crossRay*crossRay-2.8*(at.y+.85)*(at.y+.85));
       // Rolling glints on the worn finish, broken at the scale
       // of pooled varnish rather than every cell of the wood atlas.
       float bloom=smoothstep(.27,.76,.46*blotch+.54*wear);
       vec3 glint=vec3(.029,.046,.092)*glaze+vec3(1.63,.74,.21)*streak;
       glint*=.13+1.65*bloom;
       // The cup blocks the sky and returns a dark, broken reflection.
       vec2 cup=vec2(2.815,4.985)-loc.xz;
       float u=dot(cup,along);
       float width=abs(dot(cup,vec2(-along.y,along.x)))+.026*(wear-.5);
       float depth=u*reflected.y/max(.01,length(reflected.xz));
       float mask=smoothstep(-.02,.01,u)*(1.-smoothstep(.092,.156,depth));
       float metal=1.-smoothstep(.044,.077,width);
       glint=mix(glint,vec3(.008,.006,.005)+vec3(.23,.134,.054)*smoothstep(.035,.069,width),metal*mask);
       linear+=fresnel*lacquer*glint;
       linear*=1.-.34*joint;
      }
      float across=dot(miss,vec2(along.y,-along.x))+.024*(wear-.5);
      vec2 footprint=vec2(across/.066,dot(miss,along)/spread);
      float polish=.07+1.37*smoothstep(.23,.80,wear);
      linear+=vec3(1.,.43,.108)*clear*exp(-1.24*dot(footprint,footprint))*polish;
     }
    }
    // Catch the amber shelf strips in the polished public counter.
    // Trace each light to its mounting plane and broaden with roughness.
    if(wood&&nn.y>.9&&abs(loc.y+1.1195)<.002&&reflected.x<-.05){
     vec3 atShelf=loc+reflected*((-4.28-loc.x)/reflected.x);
     float miss=min(abs(atShelf.y+.353),abs(atShelf.y-.297));
     // Olin stands between the two light sources and the oak.
     float atApron=loc.z+reflected.z*((-2.44-loc.x)/reflected.x);
     float glint=(1.-smoothstep(0.,.108,miss))*smoothstep(.17,.37,abs(atApron-.09));
     linear+=vec3(1.,.50,.18)*glint*glint*gloss*(.25+.43*patina)*(1.-smoothstep(4.18,4.44,abs(atShelf.z-.19)));
     // Reflect the two narrow mantles in the rubbed oak, with Olin
     // interrupting the ray between the worktop and the rack.
     vec3 lamp=loc+reflected*((-4.035-loc.x)/reflected.x);
     float dr=min(abs(lamp.z+1.55),abs(lamp.z-1.50));
     float smear=length(vec2(dr, .49*(lamp.y+.58)));
     float visible=smoothstep(.18,.38,abs(atApron-.09));
     linear+=vec3(1.,.51,.16)*visible*(1.-smoothstep(.035,.25,smear))*patina*.36;
    }
    if(brass||glass||steel){
     float stripe=pow(max(0.,1.-abs(reflected.y-.35)),9.);
     float vertical=pow(max(0.,1.-abs(reflected.z-.28)),19.);
     linear+=(vec3(.50,.32,.14)*stripe*(brass?.61:.35)+vec3(.51,.67,.83)*vertical*(glass?.46:.19))*(glass?1.:.13+1.42*patina);
    }
    // Read the projected shadows out of the aisle strip of the red map.
    // This plane receives all the lights above, including pendant spill.
    if(mapped&&nn.x>.9&&loc.x< -4.775){
     float y=loc.y+2.2;
     float shelfEnd=1.-smoothstep(4.46,4.87,abs(loc.z-.19));
     float seam=min(abs(y-1.08),min(abs(y-1.90),abs(y-2.54)));
     float occlusion=.48+.52*smoothstep(.025,.29,seam);
     if(hasRelief>0.&&y>.74&&y<3.57){
      vec2 uv=deckLightUV.xy+vec2(-.75+(y-.74)*.82,loc.z)*deckLightUV.zw;
      float tileShade=texture2D(relief,uv).r;
      occlusion*=mix(1.,.14+.86*tileShade,smoothstep(.74,.88,y)*(1.-smoothstep(3.31,3.57,y)));
     }
     linear*=mix(.42,.67*occlusion,shelfEnd);
    }
    if(glass){
     // Bright paths run through the shoulder and the heavy foot. Preserve
     // the cooler reflection from the apron on the front of the bottle.
     float edge=pow(1.-clamp(dot(nn,view),0.,1.),3.);
     float curve=abs(nn.y);
     float source=1.-smoothstep(.08,.62,abs(loc.z-(loc.z<-.025?-1.55:1.50)));
     linear=linear*(.27+.70*edge)+vec3(1.,.46,.12)*(.033+source*.24)*(edge+.73*curve);
     if(loc.x>3.76&&loc.z>4.95){
      // Backlight the contents with the strip under the rack hood.
      // The bottle sides, punt and neck concentrate transmitted light.
      float facing=clamp(dot(nn,view),0.,1.);
      float path=1.-smoothstep(.59,.98,facing);
      float heel=exp(-120.*abs(loc.y+1.103));
      float shoulder=smoothstep(.04,.39,curve)*(1.-smoothstep(.62,.97,curve));
      float hot=pow(max(0.,1.-abs(reflected.z+.55)),23.);
      vec3 tint=pow(col,vec3(1.46))*vec3(1.28,.75,.28);
      linear+=tint*(.073+.46*path+.43*shoulder+.85*heel);
      linear+=vec3(1.,.60,.26)*(.48*hot+.37*shoulder)*(.29+.71*path);
      linear+=vec3(.22,.33,.49)*pow(max(0.,1.-abs(reflected.z-.2)),32.);
     }
    }
    // The upper rail cuts the light across the back row. Leave the
    // narrow transmitted glints on the shoulders and the heavy heel.
    if(loc.x>3.81&&loc.x<4.17&&loc.z>5.09&&loc.z<5.80&&loc.y> -1.116&&loc.y<-.58){
     float lit=smoothstep(-1.11,-1.06,loc.y)*(1.-smoothstep(-.79,-.65,loc.y));
     linear*=vec3(.25,.22,.20)*(.55+.45*lit);
     if(em== -11.)linear+=albedo*vec3(.061,.043,.024)*lit;
     if(glass)linear+=vec3(.72,.31,.057)*pow(max(0.,1.-abs(reflected.z+.78)),34.)*lit;
    }
    if(steel){
     // The long mullions and lit shelves break up the dark steel.
     float band=pow(max(0.,1.-abs(reflected.x-.64)),18.);
     float warm=pow(max(0.,1.-abs(reflected.z+.34)),15.);
     // Pitting and darker oxidation collect below the rolled lip.
     // Blend orthogonal projections around the cylinder. A single
     // planar projection stretches into a stripe at the tangent.
     float blend=nn.x*nn.x;
     float stain=mix(caseGrain(loc.xy*91.),caseGrain(loc.zy*91.),blend);
     float spun=caseGrain(vec2(loc.y*401.,(loc.x+loc.z)*19.));
     float darkFoot=smoothstep(.78,.826,loc.y+2.2);
     float pits=mix(caseGrain(loc.xy*312.+stain),caseGrain(loc.zy*312.+stain),blend);
     // Fine abrasion breaks up the broad stains without fragmenting
     // the highlight at playing distance. Distances are in metres.
     vec2 stock=vec2(loc.x+.74*loc.z,loc.y);
     float fleck=mix(caseGrain(loc.xy*993.+pits),caseGrain(loc.zy*993.+pits),blend);
     float scoring=caseGrain(stock*vec2(117.,1283.)+vec2(stain,.42*pits));
     float wear=smoothstep(.18,.86,.15*patina+.32*stain+.32*pits+.21*mix(.5,fleck,steelDetail));
     vec3 iron=mix(vec3(.014,.007,.005),vec3(.102,.074,.059),wear);
     vec3 reflection=vec3(.064,.088,.12)*band+vec3(.105,.041,.014)*warm;
     linear=.13*linear+iron*(.55+.42*max(0.,nn.y))+(.4+.40*wear)*reflection;
     float nick=smoothstep(.69,.91,fleck)*smoothstep(.43,.82,pits);
     float oxide=smoothstep(.68,.89,1.-fleck)*smoothstep(.41,.83,1.-stain);
     linear*=(.37+.63*darkFoot)*(.91+.14*spun)*(.77+.33*pits);
     linear*=1.+steelDetail*(.32*(scoring-.5)-.67*oxide);
     linear+=steelDetail*nick*(vec3(.10,.082,.077)+1.26*reflection);
     // Brushed tin follows the cylindrical wall. Reflect the broad
     // dark aisle between the warm rack and blue pressure glass.
     vec3 ray=reflect(-view,normalize(localN));
     float streak=abs(ray.z-.13+.046*(stain-.5));
     float amber=abs(ray.z+.74+.097*(spun-.5));
     float window=exp(-23.*streak*streak)*smoothstep(.11,.48,ray.x);
     float aisle=.042+.24*smoothstep(.56,.98,abs(ray.z));
     float lip=1.-smoothstep(.003,.014,abs(loc.y+1.304));
     vec3 tint=vec3(.12,.086,.06)*aisle+vec3(.12,.18,.24)*window+
       vec3(.12,.062,.026)*exp(-52.*amber*amber);
     linear=.39*linear+(.42+.82*wear)*tint*(.21+.79*darkFoot)*(1.-.76*lip);
    }
    if(em== -13.){
     // Stem glass suspended in the spill from the night rack. The
     // opposed strips trace the cooler window and the amber tube.
     float edge=pow(1.-clamp(dot(nn,view),0.,1.),2.);
     float amber=pow(max(0.,1.-abs(reflected.z+.64)),21.);
     float sky=pow(max(0.,1.-abs(reflected.z-.36)),18.);
     float rim=1.-smoothstep(.001,.004,abs(loc.y+.762));
     linear=.16*linear+vec3(.034,.021,.013)+vec3(.42,.58,.72)*(.21*edge+.30*sky)
       +vec3(1.,.54,.16)*(.55*amber+.21*rim+.23*abs(nn.y));
    }
    if(em== -9.){
     float grazing=pow(1.-clamp(dot(nn,view),0.,1.),5.);
     float panel=smoothstep(.1,.56,reflected.x);
     // The far lip masks most of the reflected window. Only the
     // raised meniscus catches an uninterrupted strip of light.
     float rim=1.-smoothstep(.60,.98,nn.y);
     linear=vec3(.010,.003,.001)+(.004+grazing*(.036+.28*rim))*mix(vec3(.68,.35,.18),vec3(.54,.70,.86),panel);
    }
    // Glazed oak reflects the pendants through a broken layer of polish.
    if(wood&&nn.y>.89&&abs(loc.y+1.1195)<.002&&reflected.y>.05){
     vec3 lamp=loc+reflected*((.84-loc.y)/reflected.y);
     float dz=min(abs(lamp.z+4.03),min(abs(lamp.z+.22),abs(lamp.z-4.06)));
     float dx=min(abs(lamp.x+1.34),abs(lamp.x-3.));
     float polish=smoothstep(.14,.59,patina);
     float focus=1.-smoothstep(.055,.53,length(vec2(dx*.61,dz)));
     linear+=vec3(1.,.46,.143)*focus*focus*polish*.87;
    }
    if(em== -12.){
     // The pale upper band of the tumbler transmits cool window light.
     // A longer path through the cordial absorbs the blue at the edges.
     float h=loc.y+1.115;
     float edge=pow(1.-clamp(dot(nn,view),0.,1.),3.);
     float rim=smoothstep(.139,.145,h)+1.-smoothstep(.006,.02,h);
     float strip=pow(max(0.,1.-abs(reflected.z+.60)),14.);
     float beer=(1.-smoothstep(.094,.097,h))*smoothstep(.013,.021,h);
     float film=caseGrain(loc.zy*vec2(164.,51.));
     float facing=clamp(dot(view,nn),0.,1.);
     float line=1.-smoothstep(.001,.004,abs(h-.095));
     float vertical=pow(max(0.,1.-abs(reflected.z-.42)),18.);
     float pane=pow(max(0.,1.-abs(reflected.z+.17)),8.);
     float caustic=exp(-130.*abs(h-.021+.004*film));
     vec3 amber=vec3(.50,.114,.008)*(.19+.81*caustic)*(.26+.74*facing);
     vec3 clearGlass=vec3(.013,.023,.036)+vec3(.064,.12,.18)*pane;
     linear=.022*linear+mix(clearGlass,amber,beer)
       +vec3(1.,.48,.10)*(.54*strip+.15*rim+.09*line+.14*caustic)
       +vec3(.36,.48,.61)*(.47*edge+.72*vertical+.12*rim);
     linear*=.72+.39*film;
    }
    if(em== -7.||em== -8.||em== -10.){
     // Diffusing glass wraps a hot core. The rim has a longer path
     // through amber glass. The flutes keep their own moving highlights.
     bool wall=em== -7.;
     bool guard=em== -10.&&loc.z<5.5;
     float height=abs(loc.y+(guard?.698:em== -10.?.858:wall?.58:loc.z>2.?1.043:1.348))/(guard?.055:em== -10.?.093:wall?.108:.057);
     float face=clamp(dot(nn,view),0.,1.);
     float heat=(1.-smoothstep(.10,1.02,height))*smoothstep(.18,.99,face);
     vec3 mantle=mix(vec3(.67,.118,.016),vec3(2.3,1.36,.82),heat);
     float streak=pow(max(0.,1.-abs(reflected.z-.28)),25.);
     if(em== -10.||em== -8.){
      vec2 dust=vec2(loc.z+.31*loc.x,loc.y);
      float film=caseGrain(dust*vec2(97.,22.))*.61+caseGrain(dust*274.)*.39;
      mantle*=vec3(1.,.92,.75)*(.62+.58*film+.20*heat);
      if(em== -8.)mantle*=.29+.71*heat;
     }
     linear=linear*.055+mantle*(wall?1.:.82)+vec3(.48,.54,.62)*streak*(1.-heat);
    }else linear+=albedo*max(0.,em)*3.2;
    float height=loc.y+2.2;
    if(hasRelief>0.&&nn.y>.85){
     float shelf=height<1.5?0.:height<2.3?1.:2.;
     float top=shelf==0.?1.13:shelf==1.?1.94:2.59;
     bool ledge=loc.x< -4.12&&abs(height-top)<.002;
     if((height<.003&&loc.x> -1.18)||ledge){
      vec2 at=loc.xz;
      if(ledge)at.x=-2.41+(loc.x+4.44)*.5+.47*shelf;
      vec2 uv=deckLightUV.xy+at*deckLightUV.zw;
      if(all(greaterThanEqual(uv,vec2(0.)))&&all(lessThanEqual(uv,vec2(1.))))linear*=texture2D(relief,uv).a;
     }
    }
    if(hasRelief>0.&&nn.y>.35&&((height>.49&&height<.526)||(height>.778&&height<.782)||(height>1.078&&height<1.086))){
     vec2 uv=deckLightUV.xy+loc.xz*deckLightUV.zw;
     if(all(greaterThanEqual(uv,vec2(0.)))&&all(lessThanEqual(uv,vec2(1.))))linear*=pow(texture2D(relief,uv).r,2.35);
    }
    result=pow(clamp(linear,0.,1.),vec3(1./2.2));
   }
   else if(mode==25){
    float facing=dot(nn,view);if(facing<=0.)discard;
    vec3 reflection=reflect(-view,nn);
    vec2 skyUV=vec2(atan(reflection.x,reflection.z)/6.283185+.5,.5-asin(clamp(reflection.y,-1.,1.))/3.14159);
    if(em< -1.5){
     // Condensation is anchored to the pressure panes, in metres. Thin
     // runs gather droplets as they descend. They fade on distant panes.
     vec2 p=loc.zy;
     float wet=caseGrain(p*vec2(128.,6.));
     float marks=caseGrain(p*vec2(56.,2.8));
     float closePane=1.-smoothstep(4.8,9.,length(fromEye));
     float haze=.16*marks+.08*wet;
     float trail=0.;
     for(int band=0;band<2;band++){
      vec2 cell=p*(band==0?vec2(24.,5.):vec2(13.,2.))+float(band)*7.37;
      float seed=caseGrain(vec2(floor(cell.x),12.+float(band)));
      cell.y+=paneTime*(.036+.16*seed)+seed*46.;
      float coin=caseGrain(floor(cell));
      vec2 d=fract(cell)-vec2(.17+.66*coin,.23+.47*seed);
      d.x+=.047*(wet-.5);
      float head=1.-smoothstep(.05,.176,length(d*vec2(1.,4.)));
      float tail=(1.-smoothstep(.004,.055,abs(d.x)))*smoothstep(-.02,.04,d.y)*(1.-smoothstep(.05,.28,d.y));
      trail+=smoothstep(.51,.89,coin)*(head+.42*tail);
     }
     // Reflect the actual reading light across the plane and continue
     // its image through the glass as the camera walks up the aisle.
     vec2 lamp=vec2(5.97,-.85)-p+view.zy*(.428/max(.1,facing));
     float flare=1./(1.+102.*dot(lamp,lamp));
     float cage=1.-smoothstep(.043,.078,length(lamp*vec2(1.,.76)));
     vec2 guard=vec2(5.056,-.698)-p+view.zy*(.492/max(.1,facing));
     float scattered=1./(1.+186.*dot(guard,guard));
     result=vec3(.022,.093,.186)+vec3(.15,.22,.28)*haze;
     result+=vec3(1.,.54,.21)*.58*scattered;
     result+=closePane*vec3(.26,.44,.62)*(.66*trail+.09*smoothstep(.61,.85,wet));
     result+=vec3(1.,.49,.16)*(.47*flare+.46*cage);
    }else result=col*.57+.71*texture2D(envTex,skyUV).rgb;
   }
   else if(mode==28){
    vec3 p=normalize(loc);
    float ridges=sin(p.x*47.+8.*sin(p.y*9.+p.z*4.))*cos(p.z*37.-5.*sin(p.x*7.));
    float limb=pow(1.-max(0.,dot(nn,view)),2.);
    vec3 crust=atlasReady>0.?texture2D(surfaceAtlas,surfaceUV).rgb:col;
    result=mix(crust*(.98+.02*ridges),vec3(1.,.94,.82),limb*.7);
   }
   else if(mode==46){
    // A polar brush keeps the tangential grain aligned across segments.
    // Lamp spill is local to the inner edge, including the dark return.
    float r=length(loc.xy);
    float u=atan(loc.x,loc.y)*7.639437;
    vec2 q=vec2(u,r*9.+3.*abs(loc.z));
    float spots=caseGrain(q*7.4),scaleMarks=caseGrain(q*54.);
    float wear=smoothstep(.5,.89,.38*scaleMarks+.62*spots);
    float brushed=caseGrain(vec2(u*38.,(r+abs(loc.z))*690.));
    float fade=1.-smoothstep(320.,860.,length(fromEye));
    vec3 chip=mix(col,vec3(.26,.112,.041),wear*.67*fade);
    float basin=1.-smoothstep(1.075,1.184,r);
    vec3 bulb=tint;
    float direct=.49+.53*max(0.,nd)+.16*max(0.,dot(nn,vec3(-.5,.64,-.56)));
    float gleam=pow(max(0.,dot(normalize(view+light),nn)),19.);
    float grazing=pow(1.-clamp(abs(dot(nn,view)),0.,1.),4.);
    vec3 spec=.22*vec3(.62,.92,.84)*grazing+.48*vec3(1.,.89,.71)*gleam;
    float edge=1.-smoothstep(.0,.029,abs(fract(u)-.5)-.45);
    vec3 paint=chip*direct*(1.+fade*(.22*brushed+.19*scaleMarks-.23));
    result=(paint+spec*(.52+.48*spots))*(1.-.31*edge);
    result+=bulb*(.06+.39*basin+.20*exp(-abs(r-1.086)*66.))*(.46+.54*spots);
    if(em>.1){
     float mask=smoothstep(.02,.11,abs(fract(u*10.)-.5));
     float cells=mix(1.,(.76+.27*brushed)*(.67+.33*mask),fade);
     result=col*(.49+.68*em)*cells+bulb*.16*em;
    }
   }
   else if(mode==45){
    // Rough cast iron with a turned finish on the bronze edges.
    vec2 q=loc.xy+vec2(.17,.43)*loc.z;
    float grit=caseGrain(q*.91),oil=caseGrain(q*.047);
    float copper=smoothstep(.08,.30,col.r-col.b);
    float cut=sin(length(loc.xy)*3.8+.55*grit)*.5+.5;
    float wear=smoothstep(.70,.91,grit*.40+oil*.60);
    vec3 paint=mix(col,vec3(.48,.25,.11),.51*wear);
    if(atlasReady>0.){
     // Sample the unlettered brass strip beneath the stator. Preserve
     // the lathe marks and vary the tarnish around the bolt heads.
     vec2 cell=abs(fract(q/vec2(211.,86.))*2.-1.);
     vec3 patch=texture2D(surfaceAtlas,(vec2(957.,750.)+cell*vec2(104.,39.))/vec2(1672.,941.)).rgb;
     paint*=clamp(.34+1.17*patch.r,.58,1.32);
    }
    vec3 bulb=normalize(vec3(-.39,.68,-.79));
    float diffuse=.32+.79*max(0.,dot(nn,bulb))+.17*max(0.,dot(nn,vec3(.73,.31,-.41)));
    float sheen=pow(max(0.,dot(nn,normalize(view+bulb))),18.+26.*oil);
    vec3 ray=reflect(-view,nn);
    float bar=pow(max(0.,dot(ray,normalize(vec3(.45,.59,-.67)))),43.);
    result=paint*diffuse*(.65+.20*oil+.24*grit+.12*cut);
    result+=vec3(1.,.82,.53)*(.64*sheen+.39*bar)*(.22+.58*copper+.30*grit);
   }
   else if(mode==44){
    // A diffuse inspection lamp reveals slate fractures. Only the inlay
    // returns a sharp reflection as the specimen turns in the hand.
    vec3 face=atlasReady>0.?texture2D(surfaceAtlas,surfaceUV).rgb:col;
    vec3 lamp=normalize(vec3(.38,.70,.82));
    float gold=smoothstep(.08,.31,face.r-face.b)*smoothstep(.29,.64,face.r);
    float gloss=pow(max(0.,dot(nn,normalize(lamp+view))),36.);
    float flash=caseGrain(160.*loc.xy+loc.z*vec2(71.,83.));
    result=face*(.66+.48*max(0.,dot(nn,lamp))+.20*max(0.,dot(view,nn)));
    result+=vec3(1.,.79,.40)*gold*(.09+.54*gloss)+vec3(.11,.12,.13)*flash*flash*gloss;
   }
   else if(mode==43){
    // The customs case carries the fixed light from the hangar. Resolve
    // the two narrow work lights again as the camera passes the brass.
    vec3 paint=atlasReady>0.?texture2D(surfaceAtlas,surfaceUV).rgb:col;
    vec3 ray=reflect(-view,nn);
    float metal=smoothstep(.15,.49,max(paint.r,paint.b));
    float grain=caseGrain(125.*(loc.xy+vec2(.68,-.54)*loc.z));
    float warm=1.-smoothstep(.0,.027,abs(ray.x+.32+.014*loc.x));
    float cool=1.-smoothstep(.0,.019,abs(ray.z-.821-.012*loc.x));
    result=paint+metal*(.36+.64*grain)*(vec3(.175,.106,.052)*warm+vec3(.05,.073,.106)*cool);
   }
   else if(mode==30||(mode==9&&em== -4.&&surfaceUV.x>=0.)){
    // Surveyed exterior scenery carries the overcast illumination measured in the painting.
    result=atlasReady>0.&&surfaceUV.x>=0.?texture2D(surfaceAtlas,surfaceUV).rgb:col;
    // A small negative tag is a contact shadow on the painted surface.
    if(mode==30&&em<0.&&em> -.99)result*=1.+em;
   }
   else if(mode==29){
    float r=length(loc.xz),a=atan(loc.z,loc.x);
    float strands=sin(39.*r+3.*sin(5.*a+7.*r))+.4*sin(109.*r-8.*a);
    result=(atlasReady>0.?texture2D(surfaceAtlas,surfaceUV).rgb:col)*(.98+.02*strands);
   }
   else if(mode==47){
    // Ellipsoidal field. The wavefront rides the same latitude as the
    // luminous ring in the Canvas renderer. Currents close at the pole.
    vec3 pole=normalize(loc/vec3(290.,143.,290.));
    float y=asin(clamp(pole.y,0.,1.)),a=atan(pole.z,pole.x+.0001);
    vec3 normalField=normalize(orient*(pole/vec3(290.,143.,290.)));
    float edge=pow(1.-abs(dot(normalField,view)),2.);
    float lat=abs(y-(.10+1.35*fract(wallTime*.28)));
    float crest=1.-smoothstep(.006,.035,lat);
    float ripple=.5+.5*sin(43.*y-3.1*wallTime+sin(8.*a+1.7*wallTime)*pole.x);
    float ray=pow(.5+.5*cos(40.*a+.8*sin(13.*y+wallTime)),10.)*(1.-smoothstep(.75,1.,pole.y));
    float grid=pow(.5+.5*cos(66.*y),8.);
    float drain=1.-smoothstep(wallCharge*1.3,wallCharge*1.3+.13,pole.y);
    vec3 core=mix(vec3(.027,.062,.11),vec3(.063,.255,.32),wallCharge);
    result=core+vec3(.29,.79,.93)*(crest*.78+edge*.8+.20*ripple+ray*.25+grid*.13)*drain;
    result+=vec3(.77,.47,.17)*smoothstep(.92,1.,cos(12.*a))*(1.-smoothstep(.05,.36,y))*drain;
   }
   else if(mode==15){
    float radius=length(loc.xz);
    float lines=.80+.13*sin(radius*520.)+.07*sin(radius*1220.);
    result=col*lines;
   }
   else {float rock=mode==3||mode==10||mode==14||mode==16||mode==19?1.:0.;float density=mode==23?.066:mode==21?.023:mode==20?.005:mode==18?3.15:mode==19?.17:mode==16?.024:mode==10?.74:(mode==9||mode==17)?.043:mode==8?.0009:mode==6?.009:mode==7?.73:mix(.92,1.65,rock);density*=materialScale;vec3 mat=detail(loc*density,normalize(localN));
    if((mode==3||mode==14)&&fault.w>0.&&hasTex>0.){
     // The ordinary detail map is smaller than a pixel across most of a
     // belt. Anchor the larger mineral seams in the fragment's own fault
     // plane so that the strata continue across faces and turn with it.
     vec3 bed=detail(loc*.19+fault.xyz*.31,normalize(localN));
     float fold=dot(loc,fault.xyz)*10.+fault.w*13.+1.4*sin(dot(loc,vec3(4.,-3.,2.)));
     float phase=fold+5.*(bed.r-.5)+2.*(mat.g-.5);
     float vein=pow(max(0.,cos(phase)),9.);
     float crack=pow(max(0.,cos(phase+.73)),6.);
     mat=mix(mat,bed,.64)*(.78+.63*bed.r-.38*crack)+vein*vec3(.46,.39,.29);
    }
    if(mode==16){
     vec3 vein=detail(loc*.093+vec3(.35,.43,.27),normalize(localN));
     mat=mix(mat,vein,.37);
     if(materialScale<1.&&hasTex>0.){
      vec3 stone=detail(loc*.0035+vec3(.33,.71,.17),normalize(localN));
      float fold=dot(loc,vec3(-.024,.285,.072))+1.7*sin(dot(loc,vec3(.043,-.026,.052)));
      float seam=fold+6.*stone.r+4.*mat.g;
      float edge=pow(max(0.,cos(seam)),7.);
      float cleft=pow(max(0.,cos(seam+.86)),4.);
      mat=mix(mat,stone,.58)*(.48+.93*stone.r-.52*cleft)+edge*vec3(.38,.34,.28);
     }
    }
    if(mode==20){
     vec3 patina=detail(loc*.019+vec3(.46,.13,.75),normalize(localN));
     mat=mix(mat,patina,.32);
    }
    if(mode==19){
     vec3 slate=detail(loc*.041+vec3(.07,.82,.19),normalize(localN));
     float bedding=dot(loc,vec3(.028,.11,-.037))+.8*sin(loc.x*.034)+slate.r;
     float seam=pow(max(0.,cos(5.2*bedding)),12.);
     mat=mix(mat,slate,.31)*(.71+.55*seam);
    }
    if(mode==14){
     vec3 fracture=detail(loc*4.3+vec3(.31,.47,.17),normalize(localN));
     mat=mix(mat,fracture,.53);
    }
    if(mode==10){
     vec3 veins=detail(loc*2.47+vec3(.27,.53,.71),normalize(localN));
     mat=mix(mat,veins,.27);
    }
    if(mode==8){
     vec3 district=detail(loc*.00018+vec3(.37,.42,.63),normalize(localN));
     mat=mix(mat,district,.43)*(.94+.12*cos(loc.x*.00031+sin(loc.z*.0006)));
    }
    vec2 tuv=abs(localN.y)>.55?loc.xz:abs(localN.x)>.55?loc.zy:loc.xy;vec2 uv=fract(tuv*density);
    vec3 surf=texture2D(relief,uv).rgb;float hx=texture2D(relief,fract(uv+vec2(.002,0.))).r-surf.r,hy=texture2D(relief,fract(uv+vec2(0.,.002))).r-surf.r;
    vec3 slope=abs(localN.y)>.55?vec3(hx,0.,hy):abs(localN.x)>.55?vec3(0.,hy,hx):vec3(hx,hy,0.);
    vec3 n2=normalize(nn-orient*slope*hasRelief*2.4);float rough=clamp(mix(.45,.23+surf.g*.59,hasRelief)+rock*.15,.18,.95),ao=mix(1.,.5+.5*surf.b,hasRelief);
    if(mode==10)rough=clamp(rough*.55,.13,.55);
    vec3 albedo=pow(max(col*mix(vec3(1.),.52+mat*.90,hasTex),vec3(.001)),vec3(2.2));
    if(mode==6||mode==7||mode==8)albedo=pow(mix(col,col*(.16+1.9*mat),hasTex),vec3(2.2));
    if(mode==20)albedo=pow(col*(.29+1.75*mat),vec3(2.2));
    if(mode==10)albedo=pow(col*(.33+1.22*mat),vec3(2.2));
    if(mode==14)albedo=pow(col*(.40+1.40*mat),vec3(2.2));
    // Surveyed Wayfarer ice uses enlarged, faulted material templates.
    // Plate seams scatter light into the exposed core. Sediment remains
    // on the outer rind and follows the same local bed as the fragment.
    if(mode==10&&materialScale>1.&&fault.w>0.&&hasTex>0.){
     vec3 grainIce=detail(loc*materialScale*2.9+fault.xyz*.4,normalize(localN));
     float frost=smoothstep(.59,.86,mat.r+.18*(grainIce.g-.56));
     float crack=1.-smoothstep(.46,.67,grainIce.r);
     float strata=24.*loc.y+sin(4.7*loc.z+fault.x*3.)+3.4*mat.r+1.4*grainIce.g;
     float dirt=pow(max(0.,cos(strata)),6.)*(1.-frost);
     float core=smoothstep(.002,.028,em);
     vec3 ice=col*(.23+1.02*mat+.32*grainIce);
     ice=mix(ice,vec3(.34,.28,.21),.54*dirt*(1.-core));
     ice+=vec3(.13,.15,.16)*frost*(1.-core);
     ice*=1.-.38*crack;
     albedo=pow(max(vec3(.001),ice),vec3(2.2));
     rough=mix(.37,.19,core)+.16*dirt;
     n2=normalize(nn+orient*slope*hasRelief*2.1);
     float sheen=pow(max(0.,1.-abs(dot(n2,view))),3.)*(.28+.72*frost);
     albedo+=vec3(.32,.51,.68)*sheen;
    }
    if(mode==17&&materialScale>1.&&em==0.&&hasTex>0.){
     // Recess the exposed joints on the inhabited terraces. The thin
     // glazing and lit windows keep their own reflection and emission.
     float joint=smoothstep(.23,.61,mat.r);
     albedo*=.38+.85*joint;
     ao*=.60+.40*joint;
     rough=mix(.82,rough,joint);
    }
    // The shell atlas holds world-space occlusion, never face paint.
    if(surfaceUV.x>=0.&&atlasReady>0.&&!(mode==8&&outerPlate))albedo=pow(texture2D(surfaceAtlas,surfaceUV).rgb*(.91+.13*mat),vec3(2.2));
    if((surveySurface==12.||surveySurface==14.)&&atlasReady>0.){
     // Natural beds run through all three faces of the cut. Rotate the
     // bedding through the cliff and keep the shadow from the six terraces.
     vec3 q=surveySurface==14.?vec3(loc.x-.28*loc.y,-loc.y,loc.z+130.)/106.:vec3(-loc.x,-loc.y,loc.z+114.)/127.;
     q.y+=.041*sin(3.8*q.x+1.7*q.z)+.013*cos(5.1*q.z);
     vec3 weight=pow(abs(normalize(localN)),vec3(6.));
     weight/=max(.001,weight.x+weight.y+weight.z);
     vec3 uv=q+.54;
     vec3 ore=texture2D(surfaceAtlas,uv.zy).rgb*weight.x+
              texture2D(surfaceAtlas,uv.xz).rgb*weight.y+
              texture2D(surfaceAtlas,uv.xy).rgb*weight.z;
     vec3 fine=q*2.69+.22;
     vec3 grit=texture2D(surfaceAtlas,fine.zy).rgb*weight.x+
               texture2D(surfaceAtlas,fine.xz).rgb*weight.y+
               texture2D(surfaceAtlas,fine.xy).rgb*weight.z;
     float ochre=smoothstep(.03,.17,ore.r-ore.b);
     albedo=pow(max(vec3(.001),ore*(.73+.66*grit+.19*mat)),vec3(2.2));
     rough=.9-.37*ochre;
     n2=normalize(nn+orient*slope*hasRelief*1.45);
    }
    if(surveySurface==11.&&atlasReady>0.){
     // Split slate follows the excavation around the bend. Mirror the
     // projections at their boundaries so that fine seams stay continuous.
     vec3 q=vec3(loc.x,-loc.y,loc.z+113.)/165.+.5;
     q=1.-abs(mod(q,2.)-1.);
     vec3 weight=pow(abs(normalize(localN)),vec3(5.));
     weight/=max(.001,weight.x+weight.y+weight.z);
     vec3 strata=texture2D(surfaceAtlas,q.zy).rgb*weight.x+
                 texture2D(surfaceAtlas,q.xz).rgb*weight.y+
                 texture2D(surfaceAtlas,q.xy).rgb*weight.z;
     float cut=(1.-smoothstep(48.,90.,length(loc.xy)))*smoothstep(-170.,-98.,loc.z);
     strata=mix(vec3(dot(strata,vec3(.28,.57,.15))),strata,.78);
     albedo=pow(strata*(1.-.55*cut)*(.86+.22*mat),vec3(2.2));
     rough=.91;
    }
    // Weathered ceramic armour. Vertex colour carries the flash burns at
    // the cut edges. A matte finish keeps the escaping gas readable.
    if(surveySurface==6.&&surfaceUV.x>=0.){
     if(atlasReady>0.)albedo*=col*vec3(.87,.86,.84);
     rough=max(rough,.73);
    }
    float caseMetal=.18*(1.-rock);
    // Four paired pressure cases. In model space each lid sits .20 above
    // its centre and the lock rods lie .166 either side of the door split.
    // Let the high frequencies die away before a streak is subpixel.
    if(caseFinish.x>0.&&abs(loc.x)>.49&&loc.z> -1.27&&loc.z<1.02&&em==0.){
     float row=floor((loc.z+1.305)/.59);
     float u=loc.z+1.01-.59*row,h=loc.y-.035;
     float range=length(fromEye)/scale.x;
     if(abs(u)<.26&&h>-.208&&h<.222&&range<11.){
      float v=h+clamp(h*14.,-1.,1.)*max(0.,.90-abs(loc.x));
      vec2 seed=caseFinish*.47+vec2(17.*row,37.*sign(loc.x));
      vec2 p=mat2(.8,.6,-.6,.8)*vec2(u,v);
      float broad=caseGrain(p*14.+seed),dust=caseGrain(p*58.+seed.yx);
      float fine=(caseGrain(p*274.+seed)-.5)*(1.-smoothstep(1.5,4.8,range));
      float lock=abs(abs(u)-.166),seal=abs(abs(h)-.071);
      float gutter=min(abs(abs(u)-.214),min(seal,lock));
      float wet=caseGrain(vec2(u,v)*vec2(145.,8.)+seed*.19);
      float trail=wet*(1.-smoothstep(.005,.047,lock))*(1.-smoothstep(-.20,.03,h));
      float worn=(1.-smoothstep(.001,.015,gutter))*smoothstep(.43,.83,dust+fine*.86);
      float stain=smoothstep(.49,.87,broad*.52+dust*.26+fine*.56+trail*.77);
      float weight=(1.-smoothstep(3.5,11.,range))*(1.-smoothstep(.74,.94,min(col.r,min(col.g,col.b))));
      // The large hull tile has conduit runs. Keep its fine relief but
      // let the actual hinges and castings define the edges on these pods.
      vec3 enamel=pow(max(col,vec3(.001)),vec3(2.2));
      vec3 paint=mix(albedo,enamel,.84)*(.68+.35*broad+.18*wet+.40*fine);
      paint=mix(paint,vec3(.069,.034,.021),stain*.84);
      paint=mix(paint,vec3(.33,.25,.17),worn*.69);
      albedo=mix(albedo,paint,weight);
      n2=normalize(mix(n2,nn,weight*.79));
      ao=mix(ao,1.,weight*.72);
      rough=clamp(rough+weight*(stain*.3-worn*.23+.17*fine),.14,.93);
      caseMetal+=.48*worn*weight;
     }
    }
    vec3 serviceLight=vec3(0.);
    if(mode==7&&shellSignal.w<0.){
     // Unfinished five-vane hull. Follow each arm's sweep with a pair
     // of conducting veins. Filter the fine ribs at approach distance.
     float z=loc.z;
     float radius=length(loc.xy);
     float along=sin(5.*atan(loc.y,loc.x+.0001));
     float sweep=.48+.66*smoothstep(.36,1.97,abs(z-.23));
     float arc=radius-sweep;
     float line=abs(abs(arc)-.093-.027*sin(6.*z));
     float pulse=.5+.5*cos(8.*z+3.*shellSignal.x+along);
     float nearHull=1.-smoothstep(360.,1280.,length(fromEye));
     float vein=(1.-smoothstep(.001,.016+.015*(1.-nearHull),line))*smoothstep(.31,.85,along);
     float flutes=sin(74.*z+27.*arc+6.*along)*nearHull;
     float face=clamp(.5+.5*localN.y,0.,1.);
     albedo*=vec3(1.34,1.04,1.62)*(.91+.18*face+.10*flutes);
     caseMetal=.61;
     rough=.31+.053*flutes;
     float charge=.25+.75*shellSignal.y;
     serviceLight=vec3(.39,.13,.83)*charge*((.10+.24*pulse)*vein+.66*em*(.25+pulse));
     serviceLight+=vec3(.015,.012,.041)*face*shellSignal.z;
     // Fluted overlapping plates. Anchor the relief to the actual
     // surface coordinates so the pieces retain the same grain in flight.
     float fold=7.8*z+3.7*arc+1.3*along+.25*mat.r+.19*sin(12.*radius+z*11.);
     float plate=fract(fold),weld=min(plate,1.-plate);
     float visible=${this.planetGradients?'1.-smoothstep(.10,.46,fwidth(fold))':'nearHull'};
     float bevel=(1.-smoothstep(0.,.14,weld))*visible;
     albedo*=mix(vec3(1.),vec3(.65,.72,.78),nearHull)*(1.-.53*bevel);
     albedo+=vec3(.09,.064,.084)*visible*(1.-smoothstep(.012,.084,abs(plate-.155)));
     n2=normalize(n2+.22*orient*vec3(loc.xy*(.35-along),1.)*bevel);
     rough+=.16*bevel;
     if(shellSignal.w< -1.5){
      float hot=shellSignal.y,fade=shellSignal.z;
      vec2 bed=loc.xy+vec2(.49,.77)*z;
      float distortion=caseGrain(bed*9.)*.56+caseGrain(bed*31.)*.27+caseGrain(bed*109.)*.17-.5;
      float root=.5*abs(radius-.33)+.225*abs(z+.43);
      if(shellSignal.w< -2.5)root=.075+.84*(radius-sweep+.04)+.22*abs(z+.45);
      if(shellSignal.w< -3.5)root=.033+.074*abs(z+.41);
      float front=clamp(.045+root+.56*distortion,.012,.998)-fade;
      if(front<=0.)discard;
      float split=1.-smoothstep(.008,.128,front);
      float lip=1.-smoothstep(.001,.038,front);
      albedo*=1.-.75*split;
      serviceLight*=.25*(1.-hot);
      serviceLight+=hot*(vec3(3.,.72,.08)*split*split+vec3(7.,3.7,1.1)*lip);
     }else if(shellScar.w>0.){
      float heat=shellScar.w;
      float d=length(loc-shellScar.xyz)+.024*sin(loc.z*91.+mat.g*3.)+.026*mat.b;
      float charred=1.-smoothstep(.12,.25,d);
      albedo*=1.-.86*charred;
      float core=1.-smoothstep(.04,.13,d);
      float lip=1.-smoothstep(.0,.045,abs(d-.141));
      serviceLight+=vec3(1.,.17,.025)*(lip+.38*charred)*heat+vec3(1.,.69,.21)*core*heat*heat;
     }
    }
    if(mode==7&&shellSignal.w>1.5){
     // Thin nacre on the launch vessel reflects violet at grazing angles.
     // Use the Choir relief as a fine grain so it cannot bury the ribs.
     n2=normalize(mix(nn,n2,.25));
     float film=pow(1.-clamp(dot(n2,view),0.,1.),2.);
     float polish=smoothstep(.25,.65,col.b);
     vec3 pearl=mix(vec3(.88,.93,.98),vec3(1.08,.96,1.18),film);
     albedo=pow(col*pearl*(.65+.79*mat),vec3(2.2));
     caseMetal=.34+.37*polish;
     rough=.47-.21*polish+.12*(mat.r-.5);
     vec3 sky=reflect(-view,n2)*orient;
     float gloss=pow(max(0.,dot(sky,normalize(vec3(-.38,.86,-.48)))),27.);
     float edge=pow(max(0.,dot(sky,normalize(vec3(.3,.5,.87)))),35.);
     float mottling=detail(loc*(1.78*materialScale),normalize(localN)).g;
     float shimmer=clamp(.52+.61*mottling+.32*(mat.r-.5),.36,1.3);
     albedo*=shimmer*shimmer;
     serviceLight=col*em*.40+vec3(.10,.15,.24)*film*polish*.46+albedo*.13;
     serviceLight+=(vec3(.44,.52,.62)*gloss+vec3(.52,.43,.30)*edge)*polish*shimmer;
     if(shellSignal.w>2.5){
      // The capital is more than a kilometre long. Break the broad plates
      // into ridges with a metre-scale pearly grain tied to the hull.
      vec3 grain=detail(loc*.034+vec3(.31,.73,.15),normalize(localN));
      float relief=clamp(1.18+3.3*(mottling-.34)+1.9*(grain.b-.34),.58,1.85);
      albedo*=relief;
      serviceLight*=mix(relief,1.,smoothstep(.10,.45,em));
      vec3 hullN=normalize(localN);
      float glint=pow(max(0.,dot(sky,normalize(vec3(-.46,.82,.36)))),9.);
      float scoring=pow(max(0.,cos(.36*loc.z+4.*grain.r+1.6*mottling)),7.);
      float seam=smoothstep(.14,.38,col.r);
      serviceLight+=albedo*(.086+.14*scoring);
      serviceLight+=vec3(.66,.54,.40)*glint*seam*relief;
      serviceLight+=vec3(.24,.61,.52)*pow(max(0.,-hullN.z),3.)*seam*relief;
      serviceLight+=vec3(.34,.27,.20)*polish*pow(clamp(grain.r*1.45,0.,1.),5.)*film;
     }
    }else if(mode==7&&shellSignal.w>0.){
     // Carved shell. Read the grain in object space so it stays fixed
     // through a bank. Bronze seams polish differently from the plates.
     vec3 vein=detail(loc*2.16,normalize(localN));
     float pore=clamp((vein.r-vein.b)*4.,0.,1.);
     float metal=smoothstep(.035,.18,col.r-col.b);
     caseMetal=mix(.28,.78,metal);
     rough=mix(.52,.24,metal)-.10*pore;
     albedo=pow(col*(.56+.78*mat+.28*vein),vec3(2.2));
     float radius=length(loc.xy);
     float angle=atan(loc.y,loc.x);
     float wave=.5+.5*cos(3.*angle-2.*shellSignal.x);
     float charge=shellSignal.y;
     float moving=wave*wave*wave;
     float lip=exp(-9.*abs(radius-1.29+.1*sin(angle*3.)));
     serviceLight=vec3(.10,.85,.64)*(.022+.18*charge+.08*moving)*lip;
     if(em>0.)serviceLight+=col*(.18+1.55*moving+1.8*charge);
    }
    if(mode==8&&cityTime>=0.){
     // Address the city in metres. The decks and their maintenance lamps
     // follow each gallery, including the undersides seen in the film.
     vec3 bronze=vec3(1.,.53,.21),guide=vec3(.16,.73,.9);
     float radius=length(loc.xz),distanceToDeck=length(fromEye);
     float angle=atan(loc.z,loc.x+.0001);
     bool horizontal=abs(localN.y)>.68;
     float run=horizontal?radius:abs(localN.x)>.64?loc.z:loc.x;
     float along=horizontal?angle*max(120.,floor(radius/64.)*64.):loc.y;
     vec2 face=vec2(run,along);
     vec2 story=face/vec2(58.,30.);
     vec2 plate=abs(fract(story)-.5);
     float id=caseGrain(floor(story)+floor(loc.y/80.));
     float gap=smoothstep(.425,.49,max(plate.x,plate.y));
     float line=1.-smoothstep(.025,.07,abs(plate.y-.38));
     float fine=1.-smoothstep(3600.,15400.,distanceToDeck);
     float shade=.39+.7*id;
     float spot=max(0.,dot(normalize(localN),normalize(vec3(-.93,.72,-.17))));
     albedo=pow(col*(.76+.54*mat),vec3(2.2))*shade*(1.-gap*.58);
     albedo+=vec3(.18,.096,.04)*line*(.24+.5*spot);
     rough=.31+.37*id;
     caseMetal=.45;
     n2=normalize(mix(n2,nn,.82));
     // Each lit room has a distinct clock. Average the mullions into the
     // glass at long range instead of sampling subpixel bars on the move.
     float room=caseGrain(floor(face/vec2(12.,24.)));
     float activeRoom=smoothstep(.24,.34,room)*smoothstep(-.94,-.78,sin(room*213.+cityTime*(.13+.09*id)));
     activeRoom=mix(.34+.42*activeRoom,activeRoom,fine);
     float lightRow=1.-smoothstep(.035,.164-.052*fine,abs(fract(along/24.)-.59));
     float glass=1.-smoothstep(.24,.42,abs(fract(run/12.)-.5));
     float skyline=mix(.22+.37*glass,glass,fine);
     vec3 candle=mix(bronze,vec3(.72,.84,1.),step(.86,room));
     if(em< -5.5){
      // Edge channels on the deep radial aprons. A dark band divides
      // each wall between the long office decks and their cornices.
      float tier=fract(loc.y/86.);
      float rim=1.-smoothstep(.018,.064,abs(tier-.14));
      albedo*=.13+.57*smoothstep(.32,.45,tier);
      albedo+=vec3(.14,.081,.045)*rim;
      serviceLight=candle*lightRow*skyline*activeRoom*.27*step(.34,tier);
     }else if(em< -4.5){
      float track=abs(fract(angle*46.)-.5);
      float crossbar=smoothstep(.055,.14,abs(fract(run/73.)-.5));
      float lamps=(1.-smoothstep(.03,.15,abs(track-.28)))*crossbar;
      serviceLight=candle*lamps*(.068+.52*activeRoom)*skyline;
      albedo*=.42+.54*crossbar;
     }else if(em< -3.5){
      float spindle=abs(fract(run/22.)-.5);
      float slit=1.-smoothstep(.18,.36,spindle);
      serviceLight=bronze*(.009+.41*slit)*(.31+.76*id);
     }else if(em< -2.5){
      float window=abs(fract(radius/32.)-.5);
      float tram=abs(fract(radius/920.-cityTime*.065)-.5);
      serviceLight=guide*((.047+.19*room)*(1.-smoothstep(.18,.31,window))+
       .34*(1.-smoothstep(.02,.061,tram)));
      albedo*=.36;
     }else if(em< -1.5){
      float mullion=abs(fract((radius<219.?angle*21.645:run/17.))-.5);
      serviceLight=candle*(.026+.65*(1.-smoothstep(.18,.34,mullion)))*(.36+.79*activeRoom);
      albedo*=.18;
     }else if(em< -.5){
      albedo*=.31;
      serviceLight=candle*lightRow*skyline*activeRoom*(.095+.62*id)*step(.21,room);
     }else if(em>.3){
      float flash=smoothstep(.84,.99,sin(cityTime*3.1+floor(radius/101.)));
      serviceLight=col*(.13+.44*flash);
     }else{
      serviceLight=candle*lightRow*skyline*activeRoom*.18;
     }
    }
    if(mode==20&&surveySurface==17.&&loc.y<91.){
     // Broad polished emerald facets. Tilt the inclusion bands through
     // the volume so a cut exposes different striations on every side.
     n2=nn;
     float face=dot(localN,vec3(.65,.21,-.54));
     float glint=pow(abs(dot(reflect(-view,n2),normalize(vec3(.81,-.09,.49)))),8.);
     float flaws=abs(fract(dot(loc,vec3(.004,.008,-.013))+face+view.z*.17)-.5);
     float slit=(1.-smoothstep(.0,.025,flaws))*step(.08,face);
     albedo*=.89+.23*flaws;
     rough=.14;caseMetal=.22;
     serviceLight=vec3(.14,.79,.32)*(.0007+.005*face*face+.021*slit+.028*glint);
    }
    if(mode==8&&outerPlate){
     // Use metres for cuts and lamp pitch. The broadest grooves are
     // visible all the way back at the gate. Smaller cuts fade together.
     float radius=length(loc.xz),range=length(fromEye);
     float roof=smoothstep(.91,.99,localN.y);
     float pixel=clamp(${this.planetGradients?'length(fwidth(loc.xz))*.65':'range*.0015'},1.,68.);
     rough=.57;
     albedo*=vec3(.49,.68,.88);
     if(roof>0.){
      vec2 radial=loc.xz/max(1.,radius);
      float turn=atan(loc.z,loc.x+.0001)/6.2831853;
      float ring=(radius-3200.)/1280.;
      // Widen the bays close to the throat, with fewer spokes.
      float sectors=radius<3200.?24.:96.;
      float spoke=turn*sectors+.5*mod(floor(ring),2.);
      vec2 id=vec2(floor(ring),mod(floor(spoke),sectors));
      vec3 seed=fract(id.xyx*vec3(.1031,.1030,.0973));
      seed+=dot(seed,seed.yzx+33.33);
      float plate=fract((seed.x+seed.y)*seed.z);
      vec2 pitch=vec2(1280.,6.2831853*radius/sectors);
      vec2 cell=fract(vec2(ring,spoke));
      vec2 edge=(.5-abs(cell-.5))*pitch;
      float seam=min(edge.x,edge.y);
      float scaleFade=1.-smoothstep(18000.,53000.,range);
      float large=1.-smoothstep(14.,38.+pixel,seam);
      float stepEdge=1.-smoothstep(1.,8.+pixel,abs(seam-42.));
      // Offset sub-panels with a bevel towards the nearer seam.
      vec2 fine=fract(cell*vec2(4.,3.)+vec2(.25*floor(cell.y*3.),0.));
      float gap=min((.5-abs(fine.x-.5))*320.,(.5-abs(fine.y-.5))*pitch.y/3.);
      float fineFade=1.-smoothstep(5200.,17000.,range);
      float cut=1.-smoothstep(.6,3.+.5*pixel,gap);
      float seamShade=1.-.83*large+.50*stepEdge-.47*cut*fineFade;
      vec2 facet=edge.x<edge.y?radial*sign(cell.x-.5):vec2(-radial.y,radial.x)*sign(cell.y-.5);
      vec2 slope2=loc.xz/870000.+facet*(.38*stepEdge+.05*(plate-.5))*scaleFade;
      n2=normalize(mix(n2,orient*normalize(vec3(slope2.x,1.,slope2.y)),roof*.91*smoothstep(3200.,4200.,radius)));
      albedo*=mix(1.,(.48+.98*plate)*seamShade,roof*scaleFade);
      rough=.46+.25*plate;
      float night=texture2D(surfaceAtlas,loc.xz/81920.+.5).r;
      ao*=mix(1.,night,atlasReady);
      albedo*=mix(1.,night,atlasReady);
      // Inspection cars follow the azimuth of one course. All other
      // lights are fixed in material space, including under camera roll.
      float track=edge.x<edge.y?spoke:ring;
      float slots=abs(fract(track*18.)-.5);
      float pitchPx=min(pitch.x,pitch.y)/(18.*pixel);
      float bulb=mix(.39,1.-smoothstep(.07,.32,slots),smoothstep(1.,3.,pitchPx));
      float row=1.-smoothstep(1.,6.+pixel*.65,abs(seam-13.));
      float dash=smoothstep(.37,.45,fract(track*4.+plate));
      vec3 warm=vec3(1.,.36,.045),cool=vec3(.14,.83,1.);
      serviceLight=mix(cool,warm,step(.39,plate))*row*dash*(.26+.76*bulb)*scaleFade*step(.32,plate);
      float train=abs(fract(turn*8.-wallTime*.015+floor(ring)*.37)-.5);
      serviceLight+=warm*(1.-smoothstep(.0,.008,train))*(1.-smoothstep(2.,12.+pixel,edge.x))*scaleFade;
      if(radius<3200.){
       // Same quadrant order as the four feed entities. A dead feed
       // leaves a dark pit and an unpowered run all the way to the door.
       vec2 q=abs(loc.xz);
       float well=distance(q,vec2(1000.));
       float feed=loc.z>0.?(loc.x>0.?wallFeeds.x:wallFeeds.y):(loc.x>0.?wallFeeds.z:wallFeeds.w);
       float pulse=.8+.2*sin(wallTime*2.9+radius*.021);
       float halo=1.-smoothstep(0.,536.,well);
       float lip=1.-smoothstep(4.,18.+pixel,abs(well-467.));
       float line=(1.-smoothstep(8.,23.+pixel,abs(q.x-q.y)))*smoothstep(456.,550.,radius)*(1.-smoothstep(862.,1010.,radius));
       float heat=max(feed-1.,0.);
       vec3 current=mix(cool,warm,heat);
       serviceLight+=min(feed,1.)*current*(halo*halo*.51+lip*.39+line*.39)*pulse;
       serviceLight+=warm*heat*(1.-smoothstep(5.,24.,abs(well-420.*fract(wallTime*.93))));
       float collar=1.-smoothstep(3.,13.+pixel,abs(radius-479.));
       serviceLight+=warm*collar*(.44+.38*step(.36,fract(turn*72.)));
      }
      // A scattering layer on the last course, following the actual
      // curved edge so the sky stays clear above it.
      float horizon=smoothstep(52000.,94000.,radius);
      serviceLight+=vec3(.045,.64,.85)*horizon*horizon*(.36+2.*smoothstep(81000.,93000.,radius));
     }else if(abs(localN.y)<.75){
      float course=abs(fract(loc.y/112.)-.5);
      albedo*=.42+.78*smoothstep(.08,.16,course);
      float slots=fract(dot(loc.xz,vec2(.013,.019)));
      serviceLight=vec3(.99,.44,.09)*(1.-smoothstep(.015,.065,course))*smoothstep(.17,.32,slots)*(1.-smoothstep(9500.,19000.,range));
     }
    }
    if(mode==31){
     vec3 surface,dent;
     refinerySurface(loc,normalize(localN),col,surface,rough,caseMetal,ao,dent);
     n2=normalize(n2+orient*dent);albedo=pow(max(surface,vec3(.001)),vec3(2.2));
    }
    // Fighter glazing has its own smooth loft normals. The plate relief and
    // chipped metal colour belong on the frame around the window.
    if(mode==34){
     // The relief sampler holds the apron shadow map here. Recover
     // fine scratches and an uneven finish from the worn steel tile.
     n2=nn;rough=.58;ao=1.;
     if(atlasReady>0.&&em==0.){
      vec2 worn=vec2(.502,.004)+fract(tuv*9.6)*vec2(.496,.992);
      float grain=texture2D(surfaceAtlas,worn).r;
      rough=clamp(.26+grain*.82,.34,.73);
      albedo*=clamp(.19+grain*2.7,.53,1.38);
     }
    }
    if((surveySurface==1.||surveySurface==3.)&&mode==0&&em==0.){
     // Salted paint and abrasion in the direction of travel on the
     // Sounder and escort. Keep the sampling in hull space across removable plates.
     vec2 coat=vec2(loc.z+.26*loc.x,.83*loc.x+loc.y);
     float salt=caseGrain(coat*16.)*.58+caseGrain(coat*94.)*.42;
     float scores=caseGrain(coat*vec2(31.,520.)+salt*.15);
     float bare=smoothstep(.68,.84,salt*.58+scores*.42);
     float stain=smoothstep(.06,.53,salt);
     float soot=caseGrain(coat*vec2(8.,45.)+salt*.09);
     albedo=mix(albedo*vec3(.77,.78,.84)*(.32+.45*stain+.35*soot+.22*(scores-.5)),vec3(.32,.29,.23),.65*bare);
     rough=mix(.64-.24*salt,.27,bare);
     n2=normalize(n2+orient*vec3(scores-.5,salt-.5,0.)*.12);
    }
    if(mode==0&&em==0.&&(surveySurface==3.||surveySurface==18.||surveySurface==19.)){
     // Brushed alloy under baked enamel. Grain follows the fore-aft
     // direction and the breaks move with the panels, even during a roll.
     vec2 localSheet=vec2(loc.z,.76*loc.x+.91*loc.y);
     float satin=caseGrain(localSheet*vec2(42.,390.));
     float wear=caseGrain(localSheet*vec2(153.,82.));
     float slab=caseGrain(floor(localSheet*vec2(4.,9.)));
     albedo*=mix(.82,1.05,slab)*(.84+.23*satin+.12*wear);
     rough=clamp(.28+.26*rough+.12*(satin-.5),.25,.68);
     caseMetal=.57;
    }
    if(surveySurface==4.&&mode==0&&em==0.){
     // Mainspring's rivet lines follow the skin, not a screen-space
     // projection. Unroll the fuselage and the two motor cowlings;
     // the wing panels use the same swept layout as the actual mesh.
     float span=abs(loc.x);
     bool fin=span<.04&&loc.y>.32&&loc.z<-.48;
     bool wing=span>.63;
     bool pod=span>.23&&loc.z<.26;
     float x=span-(pod?.404:0.);
     float az=atan(loc.y-(pod?.05:.066),x);
     float u=clamp((span-.36)/1.365,0.,1.);
     float v=(loc.z+1.03+.178*u)/(1.763-1.392*u);
     vec2 uv=fin?vec2(loc.z*3.7+loc.y,loc.y*7.2):
       wing?vec2(5.*u,3.*v):vec2((loc.z-1.435)*(pod?4.1:3.15),az*3.81972);
     vec2 panel=floor(uv);
     float grade=fract(sin(dot(panel,vec2(19.26,67.31)))*1873.41);
     vec2 d=abs(fract(uv+.5)-.5);
     float seam=min(d.x,d.y);
     float near=1.-smoothstep(23.,72.,length(fromEye));
     float joint=1.-smoothstep(.004,.037,seam);
     float folded=exp(-abs(seam-.053)*64.);
     float rivet=1.-smoothstep(.018,.047,length(d-vec2(.084,.115)));
     float fleck=caseGrain(uv*6.3);
     float scratches=caseGrain(uv*vec2(9.,47.)+.15*fleck);
     float etch=near*(.40*joint+.61*rivet);
     albedo*=max(.04,.88+near*(.46*(grade-.5)+.22*(fleck-.5)+.085*(scratches-.5))-etch);
     albedo+=near*vec3(.18,.13,.065)*folded;
     rough=mix(.45,.25,grade*.68+.32*fleck);
     caseMetal=.32+.20*grade;
    }
    if(surveySurface==16.&&mode==3){
     // Anchor veins, pockets and grain to the scaled stone in all three
     // dimensions. A seam must follow the face round a broken corner.
     vec3 p=loc*scale/max(max(scale.x,scale.y),scale.z);
     vec3 face=normalize(localN/scale);
     vec3 plates=detail(p*.85+.13*fault.zxy,face);
     vec3 grit=detail(p*4.9+.02*plates,face);
     vec3 sand=detail(p*14.7,face);
     float u=dot(p,vec3(.55,0.,.84));
     float v=dot(p,vec3(.84,0.,-.55));
     vec3 seamPoint=p+fault.xyz*2.4;
     float escarpment=mantleNoise(seamPoint*9.);
     float ash=mantleNoise(seamPoint*24.+plates.r*1.5);
     float chips=mantleNoise(seamPoint*76.+ash);
     float grains=mantleNoise(seamPoint*189.+chips);
     float fold=p.y+.079*sin(10.4*u+v*3.)+.022*plates.r+.008*ash;
     float bed=cos(272.*fold+2.*chips);
     float shale=1.-smoothstep(.021,.079,abs(fold+.04));
     float band=abs(p.y+(.24+.65*fault.x)*u+.15*fault.z-.019+.051*(ash-.5)+.025*(plates.r-.4)+.014*(chips-.5));
     float seam=(1.-smoothstep(.007,.019,band))*smoothstep(-.24,.35,fault.x-.36*fault.z);
     float aggregate=.40*grit.r+.31*sand.r+.14*chips+.15*grains;
     float rust=smoothstep(.57,.84,.65*escarpment+.35*ash+.78*(plates.r-.44)+.21*(chips-.5));
     float ledge=smoothstep(.08,.61,aggregate+.29*(ash-.5)+.24*(escarpment-.5));
     vec3 mineral=mix(vec3(.044,.052,.068),vec3(.149,.071,.036),rust);
     mineral=mix(mineral,vec3(.39,.34,.25),seam*(.56+.44*grains));
     mineral+=shale*(.7+.66*bed)*vec3(.098,.076,.055);
     albedo=mineral*(.25+1.5*mat.g)*(.23+1.56*aggregate)*(.15+.85*ledge);
     vec3 crests=vec3(grit.r-sand.b,.13*shale*bed+grains-.5,chips-.5);
     n2=normalize(n2+orient*crests*.61);
     rough=.89-.52*aggregate;
     ao*=.26+.74*ledge;
    }
    if(surveySurface==2.&&mode==3&&hasTex>0.){
     // A cut exposes short, tilted shale beds. Chips perturb both their
     // colour and the direction of the specular response on fractured lips.
     vec3 flakes=detail(loc*2.7+.043*mat,normalize(localN));
     vec3 fines=detail(loc*9.4+.02*flakes,normalize(localN));
     float silt=.64*flakes.r+.36*fines.g;
     vec2 cut=vec2(loc.x+.67*loc.z,loc.y-.62*loc.z);
     float dent=caseGrain(cut*17.)-.5;
     vec2 fracture=cut*vec2(39.,61.)+vec2(1.71,-1.2)*dent;
     float chip=caseGrain(fracture),grainFace=caseGrain(fracture*3.31+chip);
     float band=dot(loc,fault.xyz)*113.+4.*mat.r+2.4*silt+14.*dent+5.*chip;
     float lip=sin(band);
     float occlusion=smoothstep(-.99,.15,lip);
     float flint=smoothstep(.48,.77,silt+.06*lip);
     vec3 ore=mix(vec3(.51,.57,.62),vec3(1.,.92,.75),flint);
     float ledge=smoothstep(.24,.44,chip+.24*(grainFace-.5));
     albedo*=ore*(.67+.34*occlusion)*(.46+.57*ledge+.34*dent)*(.32+.82*silt+.55*grainFace);
     albedo+=vec3(.09,.052,.021)*smoothstep(.81,1.,lip)*flint;
     rough=.89-.48*flint;
     vec3 face=vec3(flakes.r-fines.g,fines.b-flakes.g,flakes.g-fines.r);
     vec3 lipNormal=vec3(chip-.5,grainFace-.5,dent);
     n2=normalize(n2+orient*(.69*face+.89*lipNormal+fault.xyz*.14*cos(band)));
    }
    if(mode==0&&em<-.5){n2=nn;rough=.085;albedo=pow(max(col,vec3(.001)),vec3(2.2));}
    vec3 refl=reflect(-view,n2);vec2 envUV=vec2(atan(refl.x,refl.z)/6.283185+.5,.5-asin(clamp(refl.y,-1.,1.))/3.14159);vec3 env=pow(texture2D(envTex,envUV).rgb,vec3(2.2));
    if(cloudReflection>0.)env=pow(fogColor,vec3(2.2));
    if(mode==8&&outerPlate)env=mix(env,vec3(.035,.079,.112),.94);
    if(jumpHull>0.)env=mix(env,vec3(.012,.022,.063)+vec3(.38,.59,1.)*pow(max(dot(refl,starRay[0]),0.),18.),jumpHull);
    if(roomLight!=0.){
     vec2 wallUV=vec2(.5+.495*refl.x*sign(roomLight),.5-.49*refl.y);
     vec4 room=texture2D(envTex,wallUV);
     vec3 opening=abs(roomLight)>1.5?vec3(.24,.30,.35):vec3(.013,.024,.041);
     env=mix(opening,pow(room.rgb,vec3(2.2)),room.a);
    }
    if(siteShadow>0.){
     if(mode==3){
      vec2 shelf=loc.xy;
      if(abs(em-.19)<.002){
       // Two advected scales travelling down the angled melt channel.
       vec2 flow=vec2(.046,-.031)*siteShadow;
       vec3 ripple=texture2D(tex,fract(.047*shelf-flow)).rgb;
       float wave=texture2D(tex,fract(.081*shelf-flow*2.24+ripple.r*.067)).g;
       n2=normalize(nn+orient*vec3((wave-.58)*.6,(ripple.g-.56)*.58,0.));
       albedo*=.47+.87*wave;
       rough=.19;
      }else{
       vec3 vein=detail(loc*.014+mat*.016,normalize(localN));
       albedo*=.25+vein.r*1.07;
       n2=normalize(n2+orient*vec3(vein.r-.55,mat.g-.55,0.)*.3);
      }
     }
     float shade=siteShade(loc);
     albedo*=mix(vec3(1.),vec3(.18,.25,.35),shade);
     ao*=1.-shade*.33;
     rough=mix(rough,.86,shade);
    }
    float nl=max(dot(n2,light),0.),nv=max(dot(n2,view),.001),nh=max(dot(n2,normalize(light+view)),0.),vh=max(dot(view,normalize(light+view)),0.);
    float metal=caseMetal,a=rough*rough,a2=a*a,den=nh*nh*(a2-1.)+1.,D=a2/(3.14159*den*den),k=(rough+1.)*(rough+1.)/8.;
    float G=(nv/(nv*(1.-k)+k))*(nl/(nl*(1.-k)+k));vec3 f0=mix(vec3(.04),albedo,metal),F=f0+(1.-f0)*pow(1.-vh,5.);
    vec3 spec=D*G*F/max(.004,4.*nl*nv),diffuse=(1.-F)*(1.-metal)*albedo/3.14159;
    float rim=pow(1.-nv,4.),bounce=max(dot(n2,normalize(vec3(.7,-.1,.3))),0.);
    vec3 linear=(diffuse+spec)*vec3(4.1,3.55,2.85)*nl+albedo*(vec3(.08,.105,.15)+vec3(.055,.085,.12)*bounce)*ao;
    if(systemAmbient.a>0.){
     vec3 sectorLit=linear;
     linear=albedo*systemAmbient.rgb*ao;
     for(int i=0;i<${maxSystemLightRays};i++){
      if(i>=starCount)break;
      vec3 ray=starRay[i],halfVec=normalize(ray+view);
      float incidence=max(dot(n2,ray),0.),gloss=max(dot(n2,halfVec),0.),vh2=max(dot(view,halfVec),0.);
      float den2=gloss*gloss*(a2-1.)+1.,dist2=a2/(3.14159*den2*den2);
      float geom=(nv/(nv*(1.-k)+k))*(incidence/(incidence*(1.-k)+k));
      vec3 fresnel=f0+(1.-f0)*pow(1.-vh2,5.);
      vec3 reflectance=(1.-fresnel)*(1.-metal)*albedo/3.14159+dist2*geom*fresnel/max(.004,4.*incidence*nv);
      float visibility=mode==31?refineryCastShadow(loc,vec3(dot(ray,orient[0]),dot(ray,orient[1]),dot(ray,orient[2]))):1.;
      if(bellSkips.y>0.&&abs(loc.x)>1.4&&loc.y<.1){
       // Project the middle section of the hopper along each sun ray.
       vec2 skip=loc.x<0.?bellSkips.xy:bellSkips.zw;
       vec3 sun=vec3(dot(ray,orient[0]),dot(ray,orient[1]),dot(ray,orient[2]));
       float h=skip.y-.064-loc.y;
       vec2 offset=loc.xz-vec2(sign(loc.x)*1.655,skip.x);
       vec2 edge=abs(offset+sun.xz*h/max(.001,sun.y))-vec2(.103,.082);
       float blur=.006+.13*h;
       if(sun.y>.001)visibility*=smoothstep(-blur,blur,max(edge.x,edge.y));
      }
      linear+=reflectance*starRGB[i]*3.14159*incidence*visibility;
     }
     // Broad indirect light on the unlit side of the escort. Keep the
     // visor out of the diffuse pass and let it reflect the environment.
     if(surveySurface==3.&&em==0.){
      float sky=.58+.42*max(0.,localN.y);
      linear+=albedo*ao*sky*vec3(.128,.11,.098);
     }
     linear=mix(sectorLit,linear,systemAmbient.a);
    }
    if(choirLight.w>=0.&&(mode==0||mode==3||mode==7)){
     // The megastructure is a luminous cavity. Model broad reflected
     // light separately from the direct solar highlight. The violet
     // component follows the moving cell and falls off in world space.
     float stone=mode==3?1.:0.;
     vec3 delta=choirLight.xyz+fromEye;
     float bleed=choirLight.w/(1.+dot(delta,delta)*.0011);
     float wrap=.65+.35*dot(n2,view);
     float back=smoothstep(.16,.97,-dot(view,light));
     float horizon=pow(1.-min(1.,nv),2.8);
     float edge=pow(1.-min(1.,nv),7.);
     float cover=.33+.67*smoothstep(-.28,.22,dot(n2,light));
     vec3 lamp=vec3(1.,.99,.64)*cover;
     vec3 lilac=vec3(.42,.20,.87)*bleed;
     vec3 reflection=vec3(.12,.14,.17)+vec3(.03,.02,.012)*back;
     vec3 coat=albedo*ao*(reflection*wrap+lilac*.068);
     vec3 rail=(lamp*(.21+back*.66)+lilac)*(.13*horizon+edge*1.64);
     float gleam=pow(max(0.,dot(n2,normalize(view+vec3(-.65,.3,.27)))),16.);
     if(surveySurface==16.){
      // The rock faces have a diffuse return. Only chipped edges catch
      // the bright rim. Don't wash the shadowed side in the sky reflection.
      rail*=.56;
      rail+=vec3(1.,.57,.28)*horizon*(.02+.31*back)*cover;
      float slope=max(0.,dot(n2,normalize(light+vec3(.0,.52,.0))));
      linear=linear*.49+albedo*(vec3(.15,.19,.28)+vec3(3.9,2.63,1.54)*pow(slope,3.5));
     }
     linear*=mix(.52,1.,stone);
     if(mode==0&&surveySurface==21.){
      // The polished edges of the gun catch narrow bands of sky.
      // Use the perturbed normal to break the reflection up with wear.
      vec3 reflected=reflect(-view,n2);
      float roll=dot(reflected,normalize(vec3(-.43,.73,.22)));
      float soft=pow(max(0.,roll),7.);
      float line=exp(-46.*abs(roll-.59));
      float metal=smoothstep(.09,.36,max(col.r,col.b));
      vec3 copper=vec3(1.,.696,.374);
      linear+=copper*metal*(.19*soft+.23*line+.13*horizon);
      linear+=albedo*ao*vec3(.21,.124,.06);
     }
     if(mode==0&&(surveySurface==3.||surveySurface==18.||surveySurface==19.||surveySurface==20.)){
      // Broad copper reflection from the underside of the city. A cooler
      // return below the wing keeps the silhouette legible in eclipse.
      vec3 dome=normalize(vec3(-.46,.75,-.48));
      float bounce=max(0.,dot(dome,n2));
      float streak=pow(max(0.,dot(n2,normalize(view+dome))),48.);
      float up=smoothstep(-.23,.52,n2.y);
      vec3 gold=vec3(1.,.70,.43);
      linear+=albedo*ao*(gold*(.082+.39*bounce)+vec3(.06,.108,.19)*(1.-up));
      linear+=gold*(.12+.09*albedo)*streak;
      rail+=gold*.13*horizon;
     }
     if(mode==7&&shellSignal.w>2.5)rail*=.25;
     linear+=coat*(1.-stone*.52)+rail*(.42+ao*.58)+(.004+.075*albedo)*gleam*(.86+bleed);
    }
    if(blastLight.w>0.){
     vec3 toward=blastLight.xyz+fromEye;
     float rangeToFlash=max(.001,length(toward));
     float heat=max(0.,1.-rangeToFlash/blastLight.w);
     float facing=max(0.,dot(n2,toward/rangeToFlash));
     linear+=heat*heat*facing*(albedo+.085)*vec3(5.8,1.9,.34);
    }
    if(mode==34){
     // The survey deck sits in shadow under its pressure shell. Admit
     // starlight down the launch lane and spill the alarm onto the wall.
     vec3 bay=(loc-vec3(1.09,-.0325,.92))*48.;
     float lane=abs(bay.x+7.3);
     float sky=smoothstep(7.,34.,bay.z)*(1.-smoothstep(10.,17.,lane));
     linear*=mix(vec3(.058,.082,.106),vec3(.43,.57,.75),sky);
     env*=.18;
     float foot=exp(-.48*abs(bay.y-.4));
     float strip=exp(-.41*abs(bay.y-5.)-.23*min(abs(bay.z-32.5),abs(abs(bay.x)-28.)));
     linear+=albedo*(vec3(.36,.23,.13)*strip+vec3(.02,.042,.062)*foot);
     vec3 bulb=vec3(abs(lane-13.50),abs(bay.y-5.32)-3.20,bay.z-32.02);
     float flash=1./(1.+dot(bulb,bulb)*.19);
     float hoist=1./(1.+dot(bay-vec3(-10.,5.65,17.),bay-vec3(-10.,5.65,17.))*.12);
     linear+=vec3(1.,.078,.009)*wickAlarm*(2.4*flash+.95*hoist)*(.12+albedo);
    }
    if(mode==8&&outerPlate){
     // Amber glints on the side nearest the ochre sun.
     linear*=mix(vec3(.91,.98,1.),vec3(1.26,.86,.48),smoothstep(.065,.32,linear.r));
    }
    if(mode==8&&cityTime>=0.){
     // Grazing warm key on the fluted piers, reflected cool light in
     // the channels. Preserve the shadow between lamps on adjacent ribs.
     vec3 key=normalize(vec3(-.83,.52,-.5));
     float incidence=max(0.,dot(n2,key));
     float edge=pow(1.-nv,3.);
     float glint=pow(max(0.,dot(n2,normalize(view+key))),26.);
     linear=min(linear,vec3(.81))*.21+albedo*(vec3(.07,.10,.15)+vec3(1.32,1.02,.69)*incidence)+
      vec3(1.,.71,.41)*(glint*.018+edge*(.011+.23*incidence));
    }
    if(mode==20&&surveySurface==17.&&loc.y<91.){
     linear+=vec3(.38,.99,.81)*(.041*rim+.059*pow(max(0.,dot(n2,normalize(view+light))),28.));
    }
    linear+=env*(f0+(1.-f0)*rim)*(.5+.5*(1.-rough))*(1.-rock*.85)+albedo*max(em,0.)*3.+serviceLight;
     // Long specular highlights along the rolled edges of the fairings.
     // Evaluate in ship space so the bands sweep as the gallery orbits.
     if(surveySurface==4.&&mode==0&&em==0.){
      vec3 reflected=refl*orient;
      float top=pow(max(0.,dot(reflected,normalize(vec3(.24,.94,-.47)))),16.);
      float strip=exp(-abs(dot(reflected,normalize(vec3(.28,.95,.18)))-.68)*51.);
      float glint=pow(max(0.,dot(reflected,normalize(vec3(-.68,.60,-.40)))),54.);
      float paint=smoothstep(.07,.48,col.r-col.b);
      linear+=vec3(1.,.78,.49)*(.26*top+.25*strip+.89*glint)*(.31+.69*paint);
     }
    // City material channels also use negative tags. Their light must
    // survive the glass pass used on fighter canopies.
    if(em<-.5&&!(mode==8&&cityTime>=0.)){
     float fresnel=.09+.85*pow(1.-nv,3.);
     vec3 sectorGlass=albedo*(.20+.32*nl)+env*(.20+fresnel)+vec3(.98,.90,.78)*pow(nh,180.)*.78;
     if(systemAmbient.a>0.){
      linear=albedo*(systemAmbient.rgb+systemDiffuse(n2)*.32)+env*(.20+fresnel);
      for(int i=0;i<${maxSystemLightRays};i++){if(i>=starCount)break;linear+=starRGB[i]*pow(max(dot(n2,normalize(starRay[i]+view)),0.),180.)*.78;}
      linear=mix(sectorGlass,linear,systemAmbient.a);
     }else linear=sectorGlass;
     if(surveySurface==4.&&mode==0){
      // Swept laminated windscreen. The reflected bank travels across
      // the bow as the camera rounds the ship. The sill stays behind it.
      vec3 reflected=refl*orient;
      float bank=dot(reflected,normalize(vec3(.25,.88,-.42)));
      float ribbon=exp(-abs(bank-.43)*29.)+.22*exp(-abs(bank-.55)*64.);
      float gleam=pow(max(0.,dot(reflected,normalize(vec3(-.26,.94,-.27)))),58.);
      float sky=.5+.5*refl.y;
      vec3 liner=loc-.066*(view*orient)/max(.23,nv);
      float instruments=exp(-abs(liner.y-.35)*104.)*smoothstep(.10,.20,abs(liner.x));
      linear+=vec3(.008,.024,.047)*sky*sky+env*.52;
      linear+=vec3(.21,.78,.91)*(.32*ribbon+1.27*gleam);
      linear+=vec3(.14,.065,.013)*instruments*step(.54,fract(liner.z*17.));
     }
     if(surveySurface==1.&&mode==0){
      // The bridge lamps sit behind the glass. The near sill occludes
      // the console independently as the pilot flies past Quill.
      vec3 ray=(view*orient)/max(.34,nv);
      vec3 sill=loc-.042*ray,deck=loc-.15*ray;
      float shade=smoothstep(.414,.431,sill.y);
      float lamp=exp(-abs(deck.y-.405)*47.)*smoothstep(.16,.28,fract(deck.z*14.));
      float rail=smoothstep(.025,.044,abs(deck.x));
      linear+=vec3(1.,.44,.123)*shade*rail*(.046+.89*lamp);
     }
     if(surveySurface==3.&&mode==0){
      // Side consoles in Kade's cockpit, behind the near bow of the
      // canopy. The centre remains dark above the flight seat.
      vec3 ray=(view*orient)/max(.29,nv);
      vec3 rail=loc-.039*ray,deck=loc-.104*ray;
      float floorY=.281-.086*max(0.,deck.z-.48);
      float console=exp(-43.*abs(deck.y-floorY))*smoothstep(.048,.135,abs(deck.x));
      float keys=smoothstep(.19,.24,fract(deck.z*28.))*step(.33,fract(deck.x*57.));
      float clear=smoothstep(.265,.318,rail.y);
      linear=linear*vec3(.86,.92,.96)+vec3(.98,.48,.135)*clear*console*(.08+.87*keys);
     }
     if(mode==0&&surveySurface==20.){
      // Smoked pressure glass. The two overhead frames and inner sill
      // stay fixed to the Lintel while the reflected sky moves past.
      vec3 probe=loc-.09*(view*orient)/max(.26,nv);
      float arch=1.-smoothstep(.005,.014,abs(abs(probe.z-.25)-.133));
      float bank=dot(refl,normalize(vec3(-.48,.74,.33)));
      float shine=exp(-abs(bank-.47)*55.);
      float sill=exp(-abs(probe.y-.40)*65.)*smoothstep(.07,.15,abs(probe.x));
      float amber=sill*step(.48,fract(probe.z*31.));
      linear=vec3(.004,.009,.014)+min(linear,vec3(.94))*(.055+.20*fresnel)
       +vec3(.92,.65,.32)*(.034*arch+.21*amber+.19*shine)
       +vec3(.29,.48,.7)*(.006+.13*pow(1.-nv,3.));
     }
     if(mode==0&&(surveySurface==18.||surveySurface==19.||surveySurface==3.)){
      // Two depths of detail below the reflected canopy. Keep the
      // coaming low and the instrument lamps inside their metal sills.
      vec3 v=(view*orient)/max(.25,nv);
      float deckHeight=surveySurface==19.?.381:surveySurface==18.?.211:.285;
      vec3 inside=loc-.11*v;
      float side=smoothstep(.09,.16,abs(inside.x))*(1.-smoothstep(.19,.26,abs(inside.x)));
      float sill=exp(-abs(inside.y-deckHeight)*57.)*side;
      float lamps=smoothstep(.22,.30,fract(inside.z*22.))*(1.-step(.84,fract(inside.z*22.)));
      float reflection=dot(refl,normalize(vec3(-.64,.73,.23)));
      float strip=exp(-abs(reflection-.37)*56.)+.23*exp(-abs(reflection-.43)*36.);
      linear+=vec3(.94,.52,.18)*(.68*sill*lamps+.45*strip)
        +vec3(.28,.49,.76)*.20*pow(1.-nv,2.);
     }
     if(mode==0&&abs(em+1.375)<.01){
      // Sundial's frosted observation deck. Reproject the bulkheads,
      // ceiling lamps and safety rail at separate depths behind the glass.
      vec3 ray=(view*orient)/max(nv,.25);
      vec3 wall=loc-.075*ray;
      float along=(wall.z+2.355)/.12;
      float u=fract(along),y=(wall.y-.0035)/.113;
      float bank=fract(along*.25);
      float recess=smoothstep(.05,.095,bank)*(1.-smoothstep(.86,.94,bank));
      float door=1.-smoothstep(.185,.207,abs(u-.5));
      float frame=1.-smoothstep(.014,.038,abs(abs(u-.5)-.224));
      float wash=.27+.46*recess+.16*door-.16*frame;
      wash*=.38+.68*smoothstep(-.12,.8,y);
      float light=1.-smoothstep(.012,.048,abs(y-.814));
      float spots=smoothstep(.08,.17,u)*(1.-smoothstep(.83,.92,u));
      vec3 room=pow(col,vec3(2.2))*(wash+1.4*light*spots);
      room+=vec3(.67,.33,.13)*spots*light;
      float rail=1.-smoothstep(.001,.002,abs(loc.y-.014*ray.y-.033));
      float sidePost=1.-smoothstep(.01,.026,abs(fract((loc.z-.014*ray.z)/.088)-.5));
      room*=1.-.78*max(rail,sidePost*step(loc.y-.014*ray.y,.033));
      float fade=smoothstep(1.2,5.,length(fromEye)/scale.x);
      linear=.085*linear+mix(room,1.09*pow(col,vec3(2.2)),fade);
    }
    if(mode==0&&abs(em+1.25)<.01){
      // The pressure carrier's repeater panels and rail are behind the
      // glazing. Project both depths in ship space, across adjacent panes.
      vec3 ray=view*orient;
      float depth=1./max(.25,nv);
      vec3 back=loc-ray*(.083*depth),nearRail=loc-ray*(.033*depth);
      float roof=.47-.059*(loc.z-1.04)-.336*max(0.,loc.z-1.55);
      float across=abs(localN.z)>.9?back.x:back.z;
      float bay=floor(across*7.5),station=fract(across*7.5);
      float y=(back.y-roof)*10.+.045*mod(bay,3.);
      float rail=1.-smoothstep(.002,.004,abs(nearRail.y-roof+.077));
      float bar=abs(fract(nearRail.z*3.75+nearRail.x*3.75)-.5);
      rail=max(rail,(1.-smoothstep(.008,.016,bar))*step(nearRail.y,roof-.077));
      float bezel=max(abs(station-.5)*2.6,abs(y+1.)*5.6);
      float panel=1.-smoothstep(.89,1.,bezel);
      float gain=1.-smoothstep(.72,.77,bezel);
      float cell=fract(station*11.);
      float lamps=step(.16,cell)*step(.49,station)*(1.-smoothstep(.013,.025,abs(y+.95)));
      float traces=step(.18,fract(y*22.))*step(.17,cell)*step(station,.45);
      float dial=abs(length(vec2((station-.59)*1.32,y+1.04))-.048);
      float fade=smoothstep(.13,.5,nv)*(1.-smoothstep(1.6,9.,length(fromEye)/scale.x));
      vec3 inside=mix(vec3(.019,.035,.046),vec3(.011,.014,.021),smoothstep(.22,.8,-y));
      inside=mix(inside,vec3(.003,.006,.008),panel);
      vec3 console=mix(vec3(.012,.053,.066),vec3(.055,.032,.018),step(2.,mod(bay,4.)));
      inside+=gain*(console*(.6+traces)+lamps*vec3(.7,.34,.085)+vec3(.12,.32,.32)*(1.-smoothstep(.006,.013,dial)));
      inside=mix(inside,vec3(.004,.008,.012),rail);
      linear+=inside*fade;
     }
    }
    if(mode==22||mode==23){
     // Backscatter from the amber bank and the pilot's close inspection lamp.
     float beam=nv/(1.+dot(fromEye,fromEye)*.00008);
     linear+=albedo*(vec3(.32,.18,.071)+vec3(.90,.96,1.)*beam*1.25);
    }
    if(mode==21){
     // Interior plating receives sky through the engine bell and the split
     // starboard flank. The pilot's inspection lamp falls off in metres.
     float inward=1.-smoothstep(-.35,.28,dot(normalize(vec3(loc.xy,.001)),normalize(localN)));
     float bell=1.-smoothstep(-505.,-305.,loc.z);
     float breach=smoothstep(-30.,89.,loc.x)*smoothstep(-244.,-150.,loc.z)*(1.-smoothstep(108.,220.,loc.z));
     linear*=mix(1.,.24+.48*max(bell,breach),inward);
     float lamp=nv/(1.+dot(fromEye,fromEye)*.00045);
     linear+=albedo*vec3(.85,.95,1.)*lamp*.86;
    }
    if(mode==31&&refineryFinish.y==1.){
     // Two actual amber inspection fixtures above the aft access hatch.
     for(int i=0;i<2;i++){
      vec3 toLamp=vec3(i==0?-8.:8.,25.45,37.5)-loc;
      float light=max(0.,dot(normalize(toLamp),normalize(localN)))/(1.+dot(toLamp,toLamp)*.075);
      linear+=albedo*vec3(2.5,1.35,.55)*light;
     }
    }
    if(mode==16||mode==17||mode==18||mode==19){
     // The two terrace floodlights graze the mineral face above the arrivals cut.
     for(int side=0;side<2;side++){
      vec3 fixture=vec3(side==0?-56.:76.,-17.,-197.)-loc;
      float incidence=max(0.,dot(normalize(localN),normalize(fixture)));
      linear+=albedo*vec3(1.35,1.12,.92)*incidence/(1.+dot(fixture,fixture)*.00016);
     }
     linear+=albedo*vec3(.13,.13,.17);
    }
    // The Badlands quarry receives cold rim light and work lamps from
    // the loading ledges. Coordinates stay on the hull in notebook orbit.
    if(surveySurface==14.||surveySurface==15.){
     vec3 zone=vec3(abs(loc.x),loc.y,loc.z);
     vec3 sodium=vec3(1.,.46,.15),sky=vec3(.63,.66,1.);
     float rim=pow(max(0.,1.-abs(dot(n2,view))),3.);
     float key=max(0.,dot(normalize(localN),normalize(vec3(.38,.71,-.53))));
     if(surveySurface==14.){
      float cut=(1.-smoothstep(58.,98.,length(loc.xy)))*(1.-smoothstep(-90.,-42.,loc.z));
      float beds=dot(loc,vec3(-.5,1.,.22))+5.2*sin(.054*loc.x+.028*loc.z);
      float ledge=smoothstep(-.64,.13,sin(.115*beds+.27*sin(.12*loc.z)));
      linear=(.08*linear+albedo*(vec3(.22,.21,.23)+sky*1.6*key*key))*(.65+.49*ledge);
      linear+=sky*rim*(.034+.68*albedo.b);
      linear*=1.-.81*cut;
      vec3 spill=zone-vec3(68.,23.,-147.);
      linear+=albedo*sodium*3.1/(1.+.012*dot(spill,spill));
     }else if(em==0.){
      vec2 plate=loc.xy+vec2(.54,.79)*loc.z;
      float wear=.55*caseGrain(plate*.83)+.45*caseGrain(plate*5.8);
      linear=(.14*linear+albedo*(.25+key*key*.61*sky))*(.56+.76*wear);
      // Recesses under the platform lips, with a pool under each lamp.
      float deck=zone.y>30.?40.:zone.y>9.?21.:-4.;
      float hatch=zone.x>53.?67.:37.;
      vec3 landing=zone-vec3(hatch,deck+5.,(deck>30.?-149.:deck>0.?-155.:-164.)+1.);
      linear+=albedo*sodium*4.9/(1.+.29*dot(landing,landing));
      vec3 top=zone-vec3(11.,56.,-180.);
      vec3 wash=zone-vec3(5.,16.,-180.);
      vec3 lamp=zone-vec3(49.,5.,-198.);
      vec3 rail=vec3(zone.x-33.,loc.y+8.,mod(loc.z+152.,12.)-6.);
      linear+=albedo*sodium*(2.8/(1.+dot(top,top)*.12)+3.2/(1.+dot(wash,wash)*.12)+1.8/(1.+dot(lamp,lamp)*.12));
      linear+=albedo*vec3(3.4,.08,.03)/(1.+dot(rail,rail)*.31);
     }else if(abs(zone.z+196.)<2.&&abs(zone.x-51.)<11.){
      float room=floor((zone.x-51.)/2.5+.5)*sign(loc.x);
      float watch=sin(room*9.75+cityTime*.13);
      linear*=vec3(1.,.56,.28)*(.16+.84*smoothstep(-.998,-.973,watch));
     }
    }
    if(surveySurface==12.||surveySurface==13.){
     vec3 unitN=normalize(localN);
     float sun=max(dot(unitN,normalize(vec3(.69,.87,-.2))),0.);
     float edge=pow(max(0.,1.-abs(dot(n2,view))),3.);
     vec3 zone=vec3(abs(loc.x),loc.y,loc.z);
     vec3 tungsten=vec3(1.,.52,.24),white=vec3(.72,.87,1.);
     if(surveySurface==12.){
      float depth=(1.-smoothstep(44.,83.,length(loc.xy)))*smoothstep(-173.,-112.,zone.z);
      vec2 shadow=vec2(max(0.,zone.x-90.),zone.y-.31*min(zone.x,90.)+13.);
      float cavity=(1.-smoothstep(8.,36.,length(shadow)))*(1.-smoothstep(-115.,-62.,zone.z));
      linear=.083*linear+albedo*(vec3(.17)+white*sun*sun*1.82);
      linear+=white*(.038+.46*sun)*edge*smoothstep(.016,.14,albedo.g);
      linear*=(1.-.82*depth)*(1.-.72*cavity);
      vec3 glow=zone-vec3(37.,-6.,-171.);
      linear+=albedo*tungsten*2.5/(1.+dot(glow,glow)*.006);
     }else if(em==0.){
      vec2 plate=loc.xy+vec2(.73,.28)*loc.z;
      float oxide=.46*caseGrain(plate*.47)+.29*caseGrain(plate*3.)+.25*caseGrain(plate*12.);
      float ledge=smoothstep(-22.,9.,zone.y-.31*zone.x+8.);
      linear=(linear*.14+albedo*(.14+sun*sun*white))*(.63+.86*oxide)*(.55+.45*ledge);
      linear+=albedo*tungsten*.27*(1.-ledge);
     }else if(zone.x>29.&&zone.x<90.){
      // Socket on one of the three terraces. Glazing and task strip in
      // the same window follow one circuit, including on the port side.
      float row=clamp(floor((zone.x-30.)/20.),0.,2.);
      float bay=floor((zone.x-40.-row*20.)/2.18+.5);
      if(abs(bay)<=4.&&abs(zone.y-4.91-row*7.)<1.8&&abs(zone.z+168.34-row*10.)<.09){
       float socket=(9.*row+bay+5.)*sign(loc.x);
       float shift=sin(socket*47.31+cityTime*(.12+.054*sin(socket*3.7)));
       linear*=vec3(.83,.55,.31)*(.14+.86*smoothstep(-.995,-.976,shift));
      }
     }
     vec3 lamp=zone-vec3(70.,33.,-160.);
     vec3 nearLamp=zone-vec3(38.,23.,-160.);
     linear+=albedo*white*1.8/(1.+dot(lamp,lamp)*.044);
     linear+=albedo*white*2.2/(1.+dot(nearLamp,nearLamp)*.025);
    }
    if(surveySurface==7.){
     // Reflect a grazing key across the ore bed. The cut below the inhabited
     // ledges receives their shadow and the warm spill from the access lamps.
     vec3 light=normalize(vec3(-.68,.79,.42));
     float face=max(0.,dot(n2,light)),edge=pow(max(0.,1.-abs(dot(view,n2))),4.);
     float sunward=smoothstep(30.,112.,loc.y*.72-loc.x*.83);
     float recess=(1.-smoothstep(72.,106.,abs(loc.x)))*(1.-smoothstep(22.,63.,abs(loc.y-6.)))*(1.-smoothstep(-90.,0.,loc.z));
     float grain=smoothstep(.009,.088,albedo.g);
     vec3 tungsten=vec3(1.,.69,.43);
     linear=linear*.24+albedo*(.53+4.5*face*face)*vec3(1.,.92,.88);
     linear+=tungsten*(.15+.85*grain)*edge*face*3.2;
     linear+=sunward*tungsten*(.12+grain)*(.92*edge+.29*face*face*face);
     linear*=1.-.81*recess;
     vec3 lamp=vec3(abs(loc.x)-32.,loc.y+37.,loc.z+105.);
     linear+=albedo*tungsten*4.8/(1.+.051*dot(lamp,lamp));
    }
    if(surveySurface==8.){
     if(surfaceUV.x>=0.){
      // Independent watch cycles. Change the whole cabin at once with
      // a short warm-up, without pulsing the neighbouring windows.
      vec2 cell=floor(surfaceUV*4.);
      float seed=fract(dot(cell,vec2(.37,.69))+step(0.,loc.x)*.47+floor((loc.y+2.)/11.5)*.23);
      float lit=smoothstep(-.96,-.94,sin(seed*118.+cityTime*(.09+.06*seed)));
      linear=albedo*(.15+lit*1.68)+vec3(.008,.012,.015);
     }else if(em<=0.){
      float structure=1.-smoothstep(0.,.82,max(0.,n2.y));
      float shade=1.-.72*structure;
      float floorShade=1.-.59*smoothstep(-118.,-78.,loc.z);
      linear*=floorShade*(shade+.55*max(0.,dot(n2,normalize(vec3(-.49,.75,-.36)))));
      float sill=abs(fract((loc.y-7.6)/11.5+.5)-.5)*11.5;
      float dx=abs(abs(abs(loc.x)-51.)-12.);
      float workLight=exp(-.65*dx-.71*sill-.21*abs(loc.z+122.));
      linear+=albedo*vec3(4.2,2.7,1.4)*workLight;
     }
    }
    if(mode==9){
     // Sky exposure drops behind the gallery lip. Gantry lamps graze the side walls.
     float recess=(1.-smoothstep(-22.,8.,loc.z))*(1.-smoothstep(15.8,18.3,abs(loc.x)))*(1.-smoothstep(9.2,12.,abs(loc.y)));
     linear*=1.-recess*.73;
     float fixture=exp(-.25*abs(abs(loc.x)-15.)-.30*abs(loc.y-1.7));
     linear+=albedo*vec3(.66,.43,.20)*recess*fixture;
    }
    if(mode==6){
     vec3 toCell=vec3(0.,-82.,0.)-loc;
     float chamber=(1.-smoothstep(225.,300.,length(loc.xz)))*(1.-smoothstep(90.,217.,loc.y));
     linear*=mix(1.,.075,chamber);
     float lamp=max(0.,dot(n2,normalize(toCell)))/(1.+dot(toCell,toCell)*.00018);
     linear+=albedo*vec3(.38,.65,.9)*lamp*.68;
     if(shellSignal.w>0. && loc.y>0. && loc.y<245.){
      float reach=length(loc.xz);
      float alignment=dot(loc.xz/max(reach,1.),shellSignal.xy);
      float lobe=smoothstep(.38,.99,alignment);
      float pulse=fract(reach*.0019+shellSignal.z*.31-.18*alignment);
      float front=smoothstep(.27,.49,pulse)*(1.-smoothstep(.49,.58,pulse));
      float power=shellSignal.w*smoothstep(195.,350.,reach)*(.12+.88*lobe);
      // Carry light down the raised veins, then let it fall away on the
      // lip of the well. Leave the dark cell chamber below undisturbed.
      float vein=smoothstep(.075,.54,em);
      linear+=vec3(.24,.93,.84)*power*(vein*(1.2+2.5*front)+front*(.027+.12*em));
     }
    }
    if(bellSkips.y>0.&&abs(loc.x)>1.4&&loc.y<.1){
     // Sky occlusion beneath the load softens as the ram retracts.
     vec2 skip=loc.x<0.?bellSkips.xy:bellSkips.zw;
     vec2 offset=vec2(abs(loc.x)-1.655,loc.z-skip.x);
     float clearance=max(0.,skip.y-.12-loc.y);
     vec2 gap=max(abs(offset)-vec2(.078,.070),vec2(0.));
     linear*=1.-.88*exp(-8.*clearance-55.*dot(gap,gap));
    }
    if(workLamps[0].w>0.){
     for(int i=0;i<3;i++){
      if(workLamps[i].w<=0.)continue;
      vec3 delta=workLamps[i].xyz+fromEye,ray=normalize(delta);
      float diffuse=max(dot(n2,ray),0.),glint=pow(max(dot(n2,normalize(ray+view)),0.),mix(90.,12.,rough));
      linear+=vec3(1.,.79,.52)*(albedo*diffuse+(.045+.14*(1.-rough))*glint*diffuse)*3.2*workLamps[i].w/(1.+.030*dot(delta,delta));
     }
    }
    if(mode==10&&tint.b-tint.r>.1){
     // The survey channel is backlit. Frost collects on shear edges,
     // and blue light passes through the thin lips above each fissure.
     vec3 mineral=detail(loc*materialScale*3.75+fault.xyz,normalize(localN));
     float iceRim=pow(1.-abs(clamp(dot(view,n2),-1.,1.)),3.);
     float edgeLight=pow(max(0.,dot(n2,normalize(vec3(.58,.68,-.41)))),5.);
     float cracks=pow(max(0.,cos(38.*loc.x+loc.z*13.+18.*mineral.b+mat.g*7.)),10.);
     float scatter=.16+.62*mineral.b+.96*cracks;
     float crest=smoothstep(.42,.86,n2.y+.44*mineral.g);
     linear+=albedo*tint*.86+scatter*(tint*(.034+iceRim*1.09+.23*crest)+edgeLight*vec3(.94,.78,.63));
    }
    if(mode==34&&abs(loc.y+.0325)<.0001&&localN.y>.5){
     vec2 uv=deckLightUV.xy+loc.xz*deckLightUV.zw;
     // Mirror the paired roof strips on the flight line. Work in bay
     // metres so the highlights travel with the eye across the apron.
     vec3 ray=refl*orient;
     vec2 floorXZ=(loc.xz-vec2(1.09,.92))*48.;
     vec2 roof=floorXZ+ray.xz*(11.63/max(ray.y,.045));
     float spread=rough*rough*(1.6+1.2*(1.-nv));
     vec2 gap=vec2(max(0.,abs(abs(abs(roof.x)-11.5)-5.5)-2.34),
                   abs(roof.y-8.6*clamp(floor(roof.y/8.6+.5),-4.,4.)));
     vec2 d=gap/(vec2(.24,.42)+spread);
     float gleam=(1.-smoothstep(0.,1.,dot(d,d)*.12))/(1.+dot(d,d));
     float wear=clamp((.79-rough)*2.2,.04,1.);
     linear+=vec3(.32,.235,.18)*gleam*wear*(.45+pow(1.-nv,2.));
     float spill=abs(abs(floorXZ.x+7.3)-13.5);
     linear+=vec3(.32,.017,.004)*wickAlarm*wear*exp(-1.2*spill-.12*abs(floorXZ.y-29.));
     linear*=.09+.91*texture2D(relief,uv).r;
    }
    vec3 mapped=clamp((linear*(2.51*linear+.03))/(linear*(2.43*linear+.59)+.14),0.,1.);result=pow(mapped,vec3(1./2.2));

   }
   if((mode==0||mode==17&&abs(loc.y-.9785)<.003)&&deckLightUV.z>0.){
    vec2 uv=deckLightUV.xy+(orient*loc).xz*deckLightUV.zw;
    if(all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.))))result*=texture2D(weatherMap,uv).r;
   }
   float revealDistance=dot(loc,revealPlane.xyz)-revealPlane.w;
   if(revealDistance<0.)discard;
   if(meshDissolve>0.){
    vec2 a=mod(floor(gl_FragCoord.xy),2.),b=mod(floor(gl_FragCoord.xy*.5),2.);
    float threshold=(4.*(2.*a.x+3.*a.y-4.*a.x*a.y)+2.*b.x+3.*b.y-4.*b.x*b.y+.5)/16.;
    if(threshold<meshDissolve)discard;
   }
   result+=vec3(.30,.67,.94)*(1.-smoothstep(0.,.15,revealDistance));
   if(fogDensity>0.){
    float column=.65*cloudPath(-view,length(fromEye));
    if(mode==1&&orbitalColumn>0.)column=min(column,orbitalColumn);
    if(mode==8&&outerPlate)column*=mix(.62,.08,smoothstep(43000.,91000.,length(loc.xz)));
    if(mode==10&&tint.b-tint.r>.1)column*=.39;
    result=mix(cloudLight(envTex,-view,eye,fogColor,length(fromEye)),result,exp(-fogDensity*column));
   }
   float alpha=mode==25?.16+.57*pow(1.-clamp(dot(nn,view),0.,1.),3.):mode==29?(atlasReady>0.?texture2D(surfaceAtlas,surfaceUV).a:em):mode==15?.12+.42*col.r:1.;
   if(mode==25&&em< -1.5)alpha=.44+.33*pow(1.-clamp(dot(nn,view),0.,1.),3.);
   gl_FragColor=vec4(result,alpha);}`);
  this.sky=program(`attribute vec2 uv;varying vec2 xy;void main(){xy=uv;gl_Position=vec4(uv,1.,1.);}`,
  commonGL+`varying vec2 xy;uniform sampler2D tex,throughSky,districtMap;uniform vec4 plateRect;uniform float backgroundGain,skyExposure,portalRadius,portalZ,portalDown,districtMix,cityHere,cityThrough,atmospheric,stellarRadius,giantPhase,stellarThrough,stellarHaze;uniform vec3 stellarAxis,stellarColor,spaceDust;uniform vec3 tint,fogColor;uniform float hasTex,fogDensity;
  uniform vec3 cloudAxis,industrialLimb;
  uniform float greenwater;uniform vec2 choirClock;
  uniform vec2 skyOverlap;
  ${cloudLight}
  // Use the original texels on both sides of the longitude seam. Match
  // the Canvas panorama's overlap without painting and reading a new sky
  // on the main thread each time we fly into a different region.
  vec3 panorama(sampler2D art,vec2 uv,float overlap){
   float width=1.-overlap;
   uv.x*=width;
   vec3 front=texture2D(art,uv).rgb;
   if(uv.x>=overlap)return front;
   vec3 last=texture2D(art,uv+vec2(width,0.)).rgb;
   return mix(last,front,smoothstep(0.,overlap,uv.x));
  }
  // Noise follows a direction on the stellar sphere. No sliding screen UVs
  // as the chase camera pitches through the corona.
  float choirCells(vec3 p){
   vec3 v=vec3(texture2D(interstellarMap,p.xy).r,texture2D(interstellarMap,p.yz).g,texture2D(interstellarMap,p.zx).b);
   return mix(.5,dot(v,vec3(.46,.32,.22)),choirClock.y);
  }
  vec3 choirStar(vec3 sky,vec3 ray,float radial){
   float edge=radial-1.;
   vec3 haze=vec3(1.,.63,.24)*(.24*exp(-abs(edge)*2.7)+.33*exp(-abs(edge)*14.));
   if(edge>.39)return sky+haze;
   float t=choirClock.x;
   vec3 across=ray-dot(ray,stellarAxis)*stellarAxis;
   vec3 direction=across*inversesqrt(max(dot(across,across),.00000001));
   // The observer sees the near intersection. The extra path at the
   // limb makes narrow convection lanes there appear foreshortened.
   float face=sqrt(max(0.,1.-radial*radial));
   vec3 q=direction*min(radial,1.)-stellarAxis*face;
   vec3 p=q*1.32+vec3(.018,.012,-.014)*t;
   float coarse=choirCells(p);
   float fine=choirCells(p.zxy*2.63+.32*coarse+.031*t);
   float fibrils=choirCells(p.yzx*7.7+.33*fine+.013*t);
   float granulation=choirCells(p*19.+.18*fibrils);
   float energy=coarse*.62+fine*.35+fibrils*.47+granulation*.24;
   vec3 disk=mix(vec3(.65,.32,.06),vec3(1.,.93,.61),smoothstep(.56,1.13,energy));
   float flares=smoothstep(.96,1.22,energy)+.25*smoothstep(.52,.70,fibrils);
   disk+=vec3(.18,.19,.27)*flares+vec3(.045,.06,.079)*face;
   // Tangential curls in the low corona. Carry luminous loops across
   // the limb instead of stacking a second white disk on the sky.
   float w=max(edge,0.);
   vec3 v=direction*2.7+vec3(.016,.025,-.032)*t;
   float arch=choirCells(v+vec3(.75,1.25,.62)*w);
   float flow=choirCells(2.8*v.zxy+vec3(w+arch*.19));
   float curl=choirCells(v.yzx*7.+(arch+flow)*.41+2.*w);
   float arc=exp(-abs(w-.32*max(0.,arch-.27)-.032*flow)*78.);
   float plasma=(.15+arc*1.35+smoothstep(.41,.69,curl))*smoothstep(.26,.64,flow);
   vec3 outside=sky+haze+vec3(1.,.69,.28)*plasma*exp(-w*9.)*(1.-smoothstep(.27,.39,w));
   return mix(disk,outside,smoothstep(-.005,.005,edge))+vec3(.55,.65,.42)*exp(-abs(edge)*76.);
  }
  // Two banks at different inclinations. Sample in direction space so the
  // dust holds still through a banked turn, including over the sky seam.
  vec3 raceCloud(vec3 sky,vec3 d){
   vec3 weights=pow(abs(d),vec3(4.));
   weights/=dot(weights,vec3(1.));
   vec3 p=d*.63+vec3(.64,.33,.71)+.037*sin(d.zxy*9.);
   float tuft=dot(weights,vec3(texture2D(interstellarMap,p.zy).r,texture2D(interstellarMap,p.xz).r,texture2D(interstellarMap,p.xy).r));
   float bank=d.y+.21*d.z+.09*sin(6.*d.z+2.*d.x)+.34*(tuft-.46);
   float green=1.-smoothstep(.03,.51,abs(bank));
   float violet=1.-smoothstep(.02,.26,abs(bank-.32*d.z+.15*sin(5.*d.z)));
   float light=smoothstep(.19,.87,tuft);
   vec3 glow=mix(vec3(.025,.44,.25),vec3(.38,.13,.36),violet*violet);
   vec3 gas=glow*(.14+.86*light)*max(green,.81*violet);
   return sky+(.59*sky+gas)*interstellarMix;
  }
  void main(){vec3 d=normalize(vf+vr*xy.x*lens.x+vu*xy.y*lens.y);vec2 uv=vec2(atan(d.x,d.z)/6.283185+.5,.5-asin(clamp(d.y,-1.,1.))/3.14159);
  if(atmospheric>1.5){
   vec2 plateUV=plateRect.xy+vec2(xy.x+1.,1.-xy.y)*.5*plateRect.zw;
   gl_FragColor=vec4(mix(vec3(.16,.23,.28),texture2D(tex,clamp(plateUV,0.,1.)).rgb,hasTex),1.);return;
  }
  vec3 sky=mix(vec3(.012,.022,.046)+tint*.015,panorama(tex,uv,skyOverlap.x),hasTex);
  if(atmospheric>.5){
   // The low sun sits just over the skyline on the first bend.
   vec2 dawn=vec2(fract(uv.x-.456),clamp(uv.y+.039,.01,.99));
   vec3 air=panorama(tex,dawn,skyOverlap.x);
   vec3 rose=air*vec3(.96,.92,1.02)+vec3(.016,.029,.079);
   rose=mix(rose,vec3(.90,.59,.49),.55*(1.-smoothstep(.005,.19,d.y)));
   rose+=vec3(.17,.18,.11)*smoothstep(.80,.99,air.g);
   gl_FragColor=vec4(mix(sky,rose,hasTex)*backgroundGain,1.);return;
  }
  float city=cityHere;
  bool receiving=false;
  if(portalRadius>0.){
   vec3 ray=portalDown>.5?vec3(d.x,d.z,-d.y):d;
   vec3 origin=portalDown>.5?vec3(eye.x,eye.z,-eye.y):eye;
   if(abs(ray.z)>.000001){
    float depth=(portalZ-origin.z)/ray.z;
    if(depth>0.&&length(origin.xy+ray.xy*depth)<portalRadius){
     receiving=portalDown>.5;
     if(receiving)uv=vec2(atan(ray.x,ray.z)/6.283185+.5,.5-asin(clamp(ray.y,-1.,1.))/3.14159);
     sky=panorama(throughSky,uv,skyOverlap.y);city=cityThrough;
    }
   }
  }
  if(greenwater>.5&&interstellarMix>0.)sky=raceCloud(sky,d);
  if(city<.5)sky=nebulaLight(sky,d)*skyExposure;
  sky+=spaceDust*(.36+.64*pow(max(0.,1.-abs(d.y)),3.));
  if(city*districtMix>0.){
   // The panorama carries the sphere-scale girders. A mipmapped second atlas
   // supplies individual roofs and conduits at flight-camera resolution.
   vec2 tile=uv*vec2(9.,4.);
   vec3 blocks=texture2D(districtMap,tile).rgb;
   vec3 closeBlocks=texture2D(districtMap,vec2(tile.y,-tile.x)*2.1+vec2(.37,.61)).rgb;
   blocks=mix(blocks,closeBlocks,.28);
   float latitude=1.-smoothstep(.39,.5,abs(uv.y-.5));
   float daylight=smoothstep(.01,.22,dot(sky,vec3(.22,.70,.08)));
   sky=mix(sky,sky*(.48+2.*blocks)+blocks*(.11+.13*daylight),districtMix*latitude);
   if(choirClock.x>=0.){
    // Follow the street grid in the atlas. Use the same mip levels as
    // the roofs so that individual windows merge at a distance.
    float pulse=.94+.06*sin(choirClock.x*.76+tile.x*94.+tile.y*81.);
    float lights=smoothstep(.32,.63,closeBlocks.r)*smoothstep(.14,.35,blocks.r);
    sky*=vec3(.41,.41,.47);
    float windows=clamp((blocks.g-.12)*4.,.08,1.);
    sky+=vec3(1.,.57,.19)*pulse*lights*windows*latitude*districtMix*1.38;
   }
  }
  if(city>.5&&(receiving||stellarColor.g>0.))sky=mix(sky,vec3(.80,1.,.77)*dot(sky,vec3(.27,.62,.11)),.54);
  float sun=max(dot(d,normalize(vec3(-.52,.68,-.49))),0.);
  if(stellarRadius==0.)sky+=vec3(1.,.75,.49)*(.18*pow(sun,85.)+1.35*pow(sun,2600.));
  if(!receiving&&fogDensity>0.)sky=mix(cloudLight(tex,d,eye,fogColor,1.e7),sky,exp(-fogDensity*(sheetEye.w>0.?.65*cloudPath(d,1.e7):skyFogPath)));
  if(stellarRadius>0.){
   float radial=length(d-stellarAxis)/stellarRadius;
   vec3 surface=normalize(d-stellarAxis+stellarAxis*stellarRadius*sqrt(max(0.,1.-radial*radial)));
   float granules=texture2D(interstellarMap,surface.xy*.74+surface.yz*.34).r;
   float limb=sqrt(max(0.,1.-radial*radial));
   float core=(1.-smoothstep(.97,1.025,radial))*(.57+.23*limb+.20*granules);
   float glow=exp(-max(0.,radial-.85)*1.85),mist=1.-exp(-fogDensity*900.);
   if(choirClock.x>=0.&&portalDown<.5)sky=choirStar(sky,d,radial);
   else if(giantPhase>=0.){
    // Convection turns slowly across the giant. Its orange limb stays distinct from the corona.
    vec2 st=vec2(atan(surface.x,surface.z)/6.283185+.5+giantPhase,asin(clamp(surface.y,-1.,1.))/3.14159+.5);
    float cells=texture2D(interstellarMap,st*vec2(5.,3.)).r;
    float filaments=texture2D(interstellarMap,st*vec2(13.,8.)+cells*.08).r;
    vec3 disk=mix(vec3(.68,.20,.035),vec3(1.,.67,.25),.32+.35*limb+.22*cells+.10*filaments);
    sky=mix(sky,disk,1.-smoothstep(.98,1.008,radial));
    sky+=vec3(.62,.21,.042)*.38*exp(-abs(radial-1.)*2.4);
   }else if(stellarColor.g>0.){
    vec3 corona=stellarColor*stellarColor;
    // Opt-in low-orbit shots see sunlight through the upper cloud deck.
    // Measure in solar radii so the halo follows the lens and the star.
    if(stellarHaze>0.)sky+=stellarHaze*corona*exp(-.138*radial);
    sky+=(1.-stellarThrough)*(core*mix(stellarColor,vec3(1.),limb*.35)+glow*.30*corona+mist*exp(-radial*.30)*.22*corona);
   }else sky+=core*vec3(.77,.88,1.)+glow*vec3(.10,.19,.39)+mist*exp(-radial*.30)*vec3(.095,.15,.28);
  }
  // Distance to the tangent ray in planet radii. Drawing the outer
  // scattering in the sky leaves nearby wings and stations opaque.
  float along=dot(d,industrialLimb);
  if(along>0.){
   float gap=max(0.,length(industrialLimb-along*d)-1.);
   float height=exp(-gap*156.)*.43+exp(-gap*870.)*.56;
   float dawn=.27+.73*smoothstep(-.38,.35,dot((along*d-industrialLimb)/max(.01,length(along*d-industrialLimb)),stellarAxis));
   sky+=vec3(1.,.64,.31)*height*dawn;
  }
  // Keep the stars and cloud in world space through the Amber dolly.
  // A violet toe preserves colour in shadow as the lens stops down.
  vec3 exposed=sky*backgroundGain;
  if(backgroundGain<1.){
   float incidence=max(0.,dot(d,cloudAxis));
   float bank=.42*pow(incidence,19.)+.69*pow(incidence,105.);
   exposed+=(1.-backgroundGain)*(vec3(.023,.032,.069)+sky*(vec3(-.055,-.037,.038)+bank*vec3(.95,.82,1.1)));
  }
  gl_FragColor=vec4(exposed,1.);}`);
  this.mineInstancing=gl.getExtension('ANGLE_instanced_arrays');
  if(this.mineInstancing)this.mineShader=program(commonGL+`attribute vec3 aP,aN,aC,right,up;attribute vec4 pose;varying vec3 col;
   void main(){mat3 basis=mat3(right,up,cross(right,up));vec3 n=basis*aN;col=aC*(.52+.64*max(0.,dot(n,vec3(-.45,.74,.48))));
    gl_Position=project(pose.xyz+basis*aP*pose.w);}`,`precision mediump float;varying vec3 col;void main(){gl_FragColor=vec4(col,1.);}`);
  this.fx=program(commonGL+`attribute vec3 aP,aC;attribute float aE;varying vec3 col;uniform float px;void main(){gl_Position=projectRelative(aP);gl_PointSize=clamp(aE*px/max(gl_Position.w,.5),1.0,110.0);col=aC;}`,`precision mediump float; varying vec3 col;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float b=exp(-r*r*4.6);gl_FragColor=vec4(col*(.75+1.6*b),b);}`);
  this.ray=program(commonGL+`attribute vec3 aP,aC;attribute float aE;
   varying vec3 col;varying float edge,along,filament,bolt;
   void main(){
    gl_Position=projectRelative(aP);col=aC;filament=step(1.5,aE);edge=aE;along=0.;bolt=step(1.5,-aE);
    // Trail corners use -2 through -5. Interpolate age along a single
    // bolt, never along the individual spans of a continuous beam.
    if(aE< -1.5){edge=aE== -2.||aE== -4.?-1.:1.;along=aE< -3.5?1.:-1.;}
    // Ordinary beam edges use -1/+1. Fitted tractor diamonds use corners 2–5.
    if(filament>.5){edge=aE==3.?1.:aE==5.?-1.:0.;along=aE==2.?-1.:aE==4.?1.:0.;}
   }`,`precision mediump float;varying vec3 col;varying float edge,along,filament,bolt;
   void main(){
    if(filament>.5){
     float light=exp(-69.*edge*edge)*(1.-smoothstep(.73,.96,abs(along)));
     gl_FragColor=vec4(col,light);return;
    }
    if(bolt>.5){
     float t=.5+.5*along;
     float x=abs(edge)/(.47+.53*t);
     float wake=smoothstep(0.,.80,t)*(1.-smoothstep(.92,1.,t));
     float core=exp(-42.*x*x);
     float skirt=exp(-4.*x*x);
     float thread=exp(-480.*pow(abs(x-.58+.18*t),2.))*(1.-t);
     vec3 fringe=mix(col,col.brg,.26);
     gl_FragColor=vec4(mix(fringe,mix(col,vec3(1.),.82*t),core),
       wake*(.34*skirt+.82*core+.38*thread));return;
    }
    float a=pow(max(0.,1.-abs(edge)),1.4)*smoothstep(-1.,-.35,along)*(1.-smoothstep(.82,1.,along));
    gl_FragColor=vec4(mix(col,vec3(1.),pow(a,5.)*.8),a);
   }`);
  this.jetShader=program(commonGL+`attribute vec3 aP,aC;attribute vec4 profile;varying vec3 fuel;varying vec4 packet;
   void main(){gl_Position=projectRelative(aP);fuel=aC;packet=profile;}`,`precision mediump float;varying vec3 fuel;varying vec4 packet;uniform float corePass;
   void main(){
    float d=dot(packet.xy,packet.xy);
    float opacity=packet.z*exp(-4.5*d)*(1.-smoothstep(.7,1.,d));
    gl_FragColor=vec4(fuel,opacity*(corePass>0.?packet.w:1.));
   }`);
  this.jetBuf=gl.createBuffer();
  this.rayBuf=gl.createBuffer();
  this.makeRiftBand=()=>riftBandProgram(program,commonGL);
  this.makeHoleCloudProgram=()=>holeCloudProgram(program,commonGL);
  this.makeRiftBill=()=>riftCardProgram(program,commonGL);
  this.bill=program(commonGL+`attribute vec2 uv;uniform vec3 wp,cardRight,cardUp;uniform vec2 extent,rotation;varying vec2 tc;uniform float flip;
  void main(){vec2 a=uv*extent;vec2 turned=vec2(rotation.x*a.x-rotation.y*a.y,rotation.y*a.x+rotation.x*a.y);gl_Position=projectRelative(wp+cardRight*turned.x+cardUp*turned.y);tc=vec2((uv.x*flip+1.)*.5,(1.-uv.y)*.5);}`,
  `precision mediump float;uniform sampler2D tex;varying vec2 tc;uniform float intensity;
  void main(){
   vec4 c=texture2D(tex,tc);
   float opacity=c.a*clamp(intensity,0.,1.);
   if(opacity<.001)discard;
   gl_FragColor=vec4(c.rgb*max(1.,intensity),opacity);
  }`);
  this.holeWall=program(holeTunnelVertexShader,holeTunnelFragmentShader);this.holeWallBuffer=gl.createBuffer();
  this.tunnel=program(`attribute vec2 uv;varying vec2 point;void main(){point=uv;gl_Position=vec4(uv,1.,1.);}`,
    `precision highp float;varying vec2 point;uniform float phase,opacity,hole,aspect,materialMix;uniform sampler2D tex;
    vec3 mist(vec2 uv){
     vec2 tc=fract(uv)*.92;
     vec3 a=texture2D(tex,tc).rgb;
     if(tc.x<.08)a=mix(texture2D(tex,tc+vec2(.92,0.)).rgb,a,smoothstep(0.,.08,tc.x));
     if(tc.y<.08){
      vec3 b=texture2D(tex,tc+vec2(0.,.92)).rgb;
      if(tc.x<.08)b=mix(texture2D(tex,tc+vec2(.92)).rgb,b,smoothstep(0.,.08,tc.x));
      a=mix(b,a,smoothstep(0.,.08,tc.y));
     }
     return a;
    }
    void main(){
     vec2 p=point*vec2(aspect,1.);
     // A fixed cloud has decreasing eye-space depth as the spacecraft advances.
     float radius=max(.015,length(p)),depth=1./(.12+radius),angle=atan(p.y,p.x)/6.283185+.5;
     float along=depth*.38+phase*.51;
     vec2 uv=vec2(along,angle+along*.095+.014*sin(along*4.));
     vec3 cloud=mist(uv);
     vec3 back=mist(uv*vec2(.61,2.)+vec2(0.,.24));
     vec3 field=(cloud*.81+back*.31)*(.55+.49*smoothstep(0.,.8,radius));
     if(materialMix<1.){
      float thread=.5+.5*cos(31.*uv.x+3.*sin(25.1327*uv.y));
      float veil=.5+.5*cos(25.1327*uv.y+4.*sin(6.2832*uv.x));
      vec3 mistColor=vec3(.033,.062,.12)+vec3(.14,.24,.37)*(pow(thread,5.)*.65+pow(veil,8.)*.34);
      field=mix(mistColor,field,materialMix);
     }
     field=mix(field,field.brg*vec3(1.02,.77,1.13),hole*.67);
     float core=exp(-radius*10.5);vec3 light=mix(vec3(.64,.88,1.),vec3(.85,.70,1.),hole);
     gl_FragColor=vec4(field+light*core*(1.3+.12*cos(phase*4.)),opacity);
    }`);
  this.portal=program(commonGL+`attribute vec2 uv;uniform vec3 center,axisX,axisY;varying vec2 st;
    void main(){st=uv;gl_Position=project(center+uv.x*axisX+uv.y*axisY);}`,
    `precision highp float;varying vec2 st;uniform float phase,charge,kind,hasFilaments;uniform sampler2D filaments;uniform vec3 eyeTint;
    void main(){float r=length(st);if(r>1.)discard;
     float a=atan(st.y,st.x),t=phase;
     if(kind>1.5&&kind<2.5){
      float bend=a+2.8*log(.19+r)-t*.31;
      vec2 uv=vec2(bend/6.283185+.5,1.34*r+t*.086);
      float grain=mix(.34,texture2D(filaments,fract(uv)).g,hasFilaments);
      float warp=.036*sin(3.*a+.72*t)+.019*sin(7.*a-.54*t)+.033*(grain-.35);
      float d=r-.44-warp;
      float thread=pow(.5+.5*sin(17.*bend+5.*sin(3.*bend+t*.67)+grain*7.),5.);
      float knot=.65+.26*cos(2.*bend+.74*t)+.09*sin(a*11.-t);
      float rim=exp(-abs(d)*46.)*knot;
      float spiral=exp(-d*d*13.)*smoothstep(.25,.46,r)*(.08+.34*thread+.52*grain);
      float haze=(1.-smoothstep(.73,1.,r))*charge;
      vec3 emission=eyeTint*(spiral+rim*.76)+vec3(.98,.96,.94)*rim*rim*.61;
      gl_FragColor=vec4(haze*emission,haze*.75*(1.-smoothstep(.04,.5,r)));return;
     }
     if(kind>5.5){
      float rim=.76+.009*sin(10.*a-t*1.3)+.007*cos(3.*a+t*.64);
      float d=r-rim,core=exp(-d*d*1080.),vapor=exp(-d*d*83.);
      float wisps=.5+.5*cos(31.*a+4.*sin(9.*a-t*.71)+11.*d-t*.51);
      vec3 emission=vec3(.96,.77,.17)*core+vec3(.57,.46,.07)*vapor*(.46+.47*wisps);
      gl_FragColor=vec4(emission*(1.-smoothstep(.92,1.,r))*charge,0.);return;
     }
     if(kind>4.5){
      // Front hemisphere, with two tilted magnetic bands. The closest
      // arcs drift at different rates and meet at brighter charge nodes.
      float z=sqrt(max(0.,1.-r*r));
      vec2 drift=st*.58+vec2(.023,-.012)*t;
      float cloud=mix(.4,texture2D(filaments,fract(drift+.14*z)).b,hasFilaments);
      float dust=mix(.31,texture2D(filaments,fract(st*2.4+vec2(.036*t,.17*z))).r,hasFilaments);
      float curl=(.018*sin(5.*a-.6*t)+.011*sin(9.*a+.82*t))*smoothstep(0.,.5,r)+.026*(cloud-.5);
      float limb=r-.86-curl*.46;
      float line=st.y*.69+st.x*.28+.76*z-.68+.084*sin(4.*a+t*.67)*smoothstep(0.,.5,r)+curl;
      float crossLine=st.y*.39-st.x*.66+.81*z-.74+.104*sin(3.*a-t*.58)*smoothstep(0.,.5,r)-curl;
      float nearBand=min(abs(line),abs(crossLine));
      float knot=exp(-16.*(abs(line)+abs(crossLine)));
      float split=abs(nearBand-.024-.011*sin(12.*a+t)-.022*dust);
      float strand=exp(-abs(limb)*154.)+.64*exp(-nearBand*157.)+.19*exp(-split*190.);
      float veil=exp(-abs(limb)*19.)+.68*exp(-nearBand*28.);
      float specks=pow(max(dust,0.),5.)*(.18+veil);
      float veilLight=(.14+.47*cloud+.33*dust)*veil+.12*r*cloud;
      vec3 plasma=vec3(.48,.17,.72)*veilLight+vec3(.82,.60,.98)*(strand*(.24+.63*dust)+.53*specks)+vec3(.97,.73,1.)*knot;
      gl_FragColor=vec4(plasma*charge*(1.-smoothstep(.88,1.,r)),0.);return;
     }
     if(kind>3.5){
      vec2 p=abs(st);float flicker=.95+.05*sin(5.3*t);
      float knots=texture2D(filaments,vec2(fract(a/6.283185+t*.016),fract(r*1.7-t*.045))).g;
      float rim=exp(-abs(r-.58-.018*sin(7.*a+t))*(42.+14.*sin(a*3.)))*(.24+.63*knots);
      float mist=exp(-r*r*6.)*(.15+.28*knots);
      float spike=exp(-p.y*(52.+240.*p.x))*exp(-3.8*p.x)+exp(-p.x*(47.+220.*p.y))*exp(-4.*p.y);
      float core=exp(-r*r*136.)+.68*exp(-r*12.);
      vec3 light=vec3(.15,.86,.56)*(rim+mist)+vec3(.43,1.,.81)*spike+vec3(.97,1.,.93)*core;
      gl_FragColor=vec4(light*flicker*(.4+.6*charge)*(1.-smoothstep(.78,1.,r)),0.);return;
     }
     if(kind<.5){
      // Inward-moving filaments shear against the fixed eight field poles.
      // Light fades at the hub so the aiming sight stays legible in transit.
      float theta=a+2.1*log(.32+r)-.22*t;
      vec2 uv=vec2(theta/6.283185+.5,r*1.24+t*.067);
      float mist=mix(.4,texture2D(filaments,fract(uv)).b,hasFilaments);
      float bend=.038*sin(4.*theta+t*.42)+.019*sin(9.*theta-.79*t)+.043*(mist-.4);
      float d=r-.849-bend;
      float crest=exp(-abs(d)*57.)+.42*exp(-abs(d+.055*sin(5.*theta))*84.);
      float eddies=sin(theta*3.+6.*r+.8*t)+.47*sin(7.*theta-4.*r-.52*t);
      float strand=pow(.5+.5*cos(24.*r+8.*theta+4.8*eddies+mist*4.2+1.65*t),9.);
      float clouds=(.42+.58*mist)*(.38+.62*strand);
      float aperture=smoothstep(.08,.52,r)*(1.-smoothstep(.87,.975,r));
      float haze=aperture*(.32+.82*exp(-d*d*24.));
      float poles=.42+.58*pow(.5+.5*cos(8.*a),4.);
      vec3 light=vec3(.035,.71,.8)*(clouds*haze*.61+crest*poles*.73)+vec3(.37,.78,1.)*crest*crest*.15;
      gl_FragColor=vec4(light*(.71+.61*charge),(.19+.24*aperture)*(1.-smoothstep(.86,.99,r)));return;
     }
     vec3 hue=kind>2.5?vec3(.58,.93,.78):kind>.5?vec3(.09,.69,.6):vec3(.15,.43,.94);
     float swirl=kind>1.5?8.:3.,b=a+swirl*r-.28*t+.14*sin(13.*r-.68*t);
     float warp=.024*sin(5.*a+t*.8)+.012*sin(11.*a-.7*t);
     float rim=exp(-abs(r-.87-warp)*38.)+.58*exp(-abs(r-.96+.3*warp)*86.);
     float ripple=.5+.5*cos(34.*r-2.8*t+2.*sin(3.*b));
     float ribs=pow(.5+.5*cos(13.*b+1.35*sin(5.*b-t)),8.);
     float veil=smoothstep(.03,.42,r)*(1.-smoothstep(.88,1.,r))*(.024+.20*ribs+.09*ripple*ripple);
     float light=(.68+charge*.6)*(rim+veil)+charge*.13*(1.-r);
     vec3 emission=hue*light+vec3(.73,.82,.9)*rim*rim*.23;
     if(kind>1.5){
      vec2 coords=vec2(.35/(.15+r)-t*.07,a/6.283185+.5+r*.62-t*.018);
      vec3 dust=texture2D(filaments,fract(coords)).rgb;
      emission+=hasFilaments*dust.brg*vec3(.87,1.35,1.12)*(.26+.52*rim)*smoothstep(.07,.40,r)*(1.-smoothstep(.70,1.,r));
     }
     float absorb=kind>1.5?.7*(1.-smoothstep(.1,.91,r)):0.;
     gl_FragColor=vec4(emission,absorb);}`);
  this.unit=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.unit);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
  this.quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);this.fxBuf=gl.createBuffer();
  this.locations=new Map();this.white=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.white);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 }
 // Dialogue without an integrated cast uses a single authored frame.
 // Leave the room clock, sound and interaction state with the caller.
 // Headless rig inspectors supply their own mesh collectors.
 get presentingStory(){return true}
 // `move` carries surfaceZoom, surfacePan and surfaceTilt for a slow push.
 storyFrame(file,move){
  this.fog=null;this.spaceDust=null;
  const camera={eye:[0,0,0],basis:V.basis(),fov:1,surfacePan:.5,surfaceTilt:.45,closeupDetail:true,...move};
  // A single illustrated plate has no geometry cost. Keep lettering and
  // painted details at display resolution even on low flight settings.
  this.begin(camera,file,'#273b47',prefs.quality==='native'?'native':1);
  this.finish();
  return true;
 }
 prepareSkyTexture(path){this.prepareTextureBytes(path,'skyJob')}
 // Gate cladding can be the first large upload directly in front of
 // the bay. Its decode must never cancel an unfinished sky or vice versa.
 prepareTextureBytes(path,slot){
  if(this[slot]?.path===path)return;
  this[slot]?.stop();
  if(this.images.has(path))return;
  if(!this.gl||typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'||typeof createImageBitmap==='undefined'){
   Art.cache(path);return;
  }
  let worker,timer;
  const stop=()=>{
   clearTimeout(timer);worker?.terminate();
   if(this[slot]?.stop===stop)this[slot]=null;
  };
  const fallback=()=>{
   if(this[slot]?.stop!==stop)return;
   stop();Art.cache(path);
  };
  this[slot]={path,stop};
  try{
   worker=new Worker(new URL('src/sky-worker.js',document.baseURI));
   worker.onerror=event=>{event.preventDefault();fallback()};
   worker.onmessageerror=fallback;
   worker.onmessage=({data})=>{
    const job=this[slot];
    if(job?.stop!==stop)return;
    if(!(data?.width>0&&data.height>0&&data.pixels?.byteLength===4*data.width*data.height))return fallback();
    clearTimeout(timer);worker.terminate();worker=null;
    job.ready={width:data.width,height:data.height,rgba:new Uint8Array(data.pixels)};
   };
   timer=setTimeout(fallback,1200);
   worker.postMessage({raw:true,url:new URL(Art.url(path),document.baseURI).href});
  }catch{fallback()}
 }
 tex(path){if(!path)return null;if(this.images.has(path))return this.images.get(path);
 // At a busy viewing window, several large maps can finish decoding
 // together. Keep cached maps available, but spread new uploads across
 // draws. A still-loading image must not consume the next upload.
 const budget=this.apronUploads;
 if(budget&&budget.remaining<=0)return null;
 const start=budget&&performance.now();
 const sky=path.startsWith('art/sky-');
 if(path==='art/built-gate-cladding.webp'&&this.gl&&!this.showroom&&!Art.images.has(path)&&!Art.faults.has(path))
  this.prepareTextureBytes(path,'gateJob');
 const pending=sky?this.skyJob:this.gateJob;
 const job=pending?.path===path?pending:null;
 if(job&&!job.ready)return null;
 let img=path==='choir-wall-shadow'?wallShadowMap():job?job.ready:path.endsWith(firstOrbitalSuffix)?firstOrbitalImage(path):sky&&!this.gl?Art.panorama(path):Art.image(path);
 if(!img||!this.gl)return img;
 if(sky&&img.width>1)(this.skyOverlaps??=new Map()).set(path,skyOverlap(img.width)/img.width);
 // Each removable drive cover uses a single quadrant of this 1254px sheet.
 // WebGL 1 needs a power-of-two upload to filter those details at flight distance.
 if(path==='art/hearth-motor-pool-metals.webp'&&(img.width!==1024||img.height!==1024)){
  const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=1024;
  const ctx=sheet.getContext('2d');ctx.imageSmoothingQuality='high';
  ctx.drawImage(img,0,0,sheet.width,sheet.height);img=sheet;
 }
 const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
 if(job){
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,img.width,img.height,0,gl.RGBA,gl.UNSIGNED_BYTE,img.rgba);
  job.stop();
 }else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);const powerOfTwo=(img.width&(img.width-1))===0&&(img.height&(img.height-1))===0;
  const globe=path.includes('planet-')||path.startsWith('art/worlds/');
  if(powerOfTwo&&path==='art/amber-ironstone.webp'){
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
  }
  if(powerOfTwo&&globe)gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
  if(powerOfTwo&&path!=='art/transit-filaments.webp'&&(!globe||this.planetGradients)){if(path==='art/nebula-filaments.webp'||holeTunnelWalls.some(layer=>layer.material===path)){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);}else if(path==='art/sphere-district.webp'||path==='art/badlands-slate.webp'||path==='art/deck-twill.webp'||path.startsWith('art/orbital-')){
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT);
  }gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   if(this.surfaceAnisotropy>1&&(path==='art/planetary-berth-panels.webp'||path==='art/greyhaven-counter-materials.webp'||path==='art/greyhaven-wet-stone.webp'||path==='art/greyhaven-jamb-enamel.webp'||path==='art/senet-garment-materials.webp'||path==='art/senet-sleeve-twill.webp'))
    gl.texParameterf(gl.TEXTURE_2D,this.anisotropicFilter.TEXTURE_MAX_ANISOTROPY_EXT,this.surfaceAnisotropy);
  }trimOrbitalCache(this.images,path,old=>gl.deleteTexture(old));this.images.set(path,t);
  if(budget)budget.remaining-=performance.now()-start;
  return t}
 loc(program,name,attribute=false){
  let cache=this.locations.get(program);
  if(!cache){cache={attributes:new Map(),uniforms:new Map()};this.locations.set(program,cache)}
  const bindings=attribute?cache.attributes:cache.uniforms;
  if(!bindings.has(name))bindings.set(name,attribute?this.gl.getAttribLocation(program,name):this.gl.getUniformLocation(program,name));
  return bindings.get(name);
 }
 attr(p,name,size,stride,off){const gl=this.gl,i=this.loc(p,name,true);if(i<0)return;gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,stride,off)}
 use(p){let gl=this.gl;for(let i=0;i<8;i++)gl.disableVertexAttribArray(i);this.speechInputs=this.panelActive=false;gl.useProgram(p);if(p===this.sky||p===this.geo)bindShelfWeather(this,p);for(let [name,value] of [['eye',this.cam.eye],['vr',this.cam.basis[0]],['vu',this.cam.basis[1]],['vf',this.cam.basis[2]]])gl.uniform3fv(this.loc(p,name),value);gl.uniform2fv(this.loc(p,'lens'),this.lens);gl.uniform3fv(this.loc(p,'sceneLight'),this.stellar?V.unit(V.sub(this.stellar.lightPos||this.stellar.pos,this.cam.eye)):[-.52,.68,-.49]);gl.uniform1f(this.loc(p,'fogDensity'),this.fog?.density||0);gl.uniform1f(this.loc(p,'skyFogPath'),this.fog?.skyFogPath||1200);gl.uniform3fv(this.loc(p,'surfaceUp'),this.fog?.surfaceUp||[0,0,0]);gl.uniform1f(this.loc(p,'cloudScatter'),this.fog?.cloudScatter?1:0);if(this.fog?.sheet){gl.uniformMatrix3fv(this.loc(p,'sheet'),false,this.fog.sheet);gl.uniform4f(this.loc(p,'sheetEye'),...this.fog.sheetEye,1)}else gl.uniform4f(this.loc(p,'sheetEye'),0,0,0,0);gl.uniform4f(this.loc(p,'clearPocket'),...(this.fog?.voidOffset||[0,0,0]),this.fog?.voidRadius||0);gl.uniform3fv(this.loc(p,'fogColor'),rgb(this.fog?.color||'#243b45'))}
 resize(q=1){
  const c=this.canvas,dpr=devicePixelRatio||1;
  this.nativePixels=q==='native';
  this.displayCloseup=q===1&&this.cam.closeupDetail;
  let density;
  if(this.nativePixels||this.displayCloseup){
   if(!this.nativeLimits){
    const gl=this.gl;
    if(gl){
     const viewport=gl.getParameter(gl.MAX_VIEWPORT_DIMS),buffer=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
     if(!viewport&&gl.isContextLost())return;
     this.nativeLimits=[Math.min(buffer,viewport[0]),Math.min(buffer,viewport[1])];
    }else this.nativeLimits=[4096,4096];
   }
   const width=Math.max(1,c.clientWidth),height=Math.max(1,c.clientHeight);
   // Supersample fine seams and railings on small low-DPI service panels.
   const service=this.displayCloseup&&this.gl&&this.cam.serviceInspection;
   const target=service?Math.max(dpr,Math.min(2,Math.sqrt(960000/(width*height)))):dpr;
   density=Math.min(target,this.nativeLimits[0]/width,this.nativeLimits[1]/height);
   // Keep the software close-up's existing pixel budget in either orientation.
   // Native remains available for a full-size lossless frame on this path.
   if(this.displayCloseup&&!this.gl)density=Math.min(density,Math.sqrt(1920*1080/(width*height)));
  }else density=Math.min(dpr,1.8)*q;
  const w=Math.max(1,Math.round(c.clientWidth*density)),h=Math.max(1,Math.round(c.clientHeight*density));
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  const vertical=Math.tan(this.cam.fov/2),horizontal=vertical*w/h;
  // Crop both axes by the same factor when a window limits the view.
  this.lens=horizontal>this.cam.maxHorizontalLens?
   [this.cam.maxHorizontalLens,this.cam.maxHorizontalLens*h/w]:[horizontal,vertical];
 }
 // Prepare only the full-resolution texels. The pilot can still turn,
 // look aft or resize the window while crossing the gate.
 async prepareArrivalSky(path){
  if(this.gl||typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'||typeof createImageBitmap==='undefined'||
     this.arrivalJob?.path===path||this.arrivalSky?.path===path)return;
  this.arrivalJob?.worker.terminate();
  this.arrivalJob=null;
  let worker;
  try{
   const url=file=>new URL(file,document.baseURI).href;
   worker=new Worker(url('src/sky-worker.js'));
   this.arrivalJob={path,worker};
   const finish=data=>{
    worker.terminate();
    if(this.arrivalJob?.worker!==worker)return;
    this.arrivalJob=null;
    if(data?.width>0&&data.height>0&&data.pixels?.byteLength===data.width*data.height*4)
     this.arrivalSky={path,width:data.width,height:data.height,skyPixels:new Uint32Array(data.pixels)};
    else Art.cache(path);
   };
   worker.onerror=event=>{event.preventDefault();finish(null)};
   const clouds='art/nebula-filaments.webp';
   Art.cache(clouds);
   const filaments=Art.images.get(clouds);
   await filaments.decode();
   if(this.arrivalJob?.worker!==worker)return;
   // The worker measures the joined panorama so only it needs the large
   // image. Filter the tiny cloud stamp from the HTML image, exactly as
   // in the ordinary painter. A late stamp belongs to the old flight.
   worker.onmessage=async({data})=>{
    if(this.arrivalJob?.worker!==worker)return;
    if(!data?.stamp){finish(data);return}
    try{
     const stamp=await createImageBitmap(skyCloudStamp(data.width,data.height,filaments));
     if(this.arrivalJob?.worker===worker)worker.postMessage(stamp,[stamp]);
     else stamp.close();
    }catch{finish(null)}
   };
   worker.postMessage(url(Art.url(path)));
  }catch{
   worker?.terminate();
   if(this.arrivalJob?.worker===worker)this.arrivalJob=null;
   Art.cache(path);
  }
 }
 drawCanvasPanorama(image,basis=this.cam.basis){
  const w=this.canvas.width,h=this.canvas.height;
  // No more samples than the original painting supplies at the optical centre.
  // Bound software work on native-density displays independently of the geometry/HUD.
  const scale=Math.min(1,Math.max(image.width/(2*Math.PI),image.height/Math.PI)*2*this.lens[1]/h,Math.sqrt(480000/(w*h)));
  const pw=Math.max(1,Math.round(w*scale)),ph=Math.max(1,Math.round(h*scale));
  this.projectedSkies??=new Map();
  let view=this.projectedSkies.get(image);
  if(!view){
   const pixels=image.skyPixels||new Uint32Array(image.getContext('2d').getImageData(0,0,image.width,image.height).data.buffer);
   const canvas=document.createElement('canvas');
   view={pixels,canvas,ctx:canvas.getContext('2d',{willReadFrequently:true})};
   // Two skies may each have a plain and a detailed source during the
   // aperture's short texture fade. Keep all four until the fade completes.
   if(this.projectedSkies.size>=4)this.projectedSkies.delete(this.projectedSkies.keys().next().value);
   this.projectedSkies.set(image,view);
  }
  const key=[pw,ph,...this.lens,...basis[0],...basis[1],...basis[2]].join();
  if(view.key!==key){
   if(!view.frame||view.canvas.width!==pw||view.canvas.height!==ph){
    view.canvas.width=pw;view.canvas.height=ph;view.frame=view.ctx.createImageData(pw,ph);
    view.output=new Uint32Array(view.frame.data.buffer);
   }
   projectCanvasPanorama(view.pixels,image.width,image.height,view.output,pw,ph,basis,this.lens);
   view.ctx.putImageData(view.frame,0,0);view.key=key;
  }
  this.ctx.drawImage(view.canvas,0,0,w,h);
 }
 // A view through a pressure door shares the camera and depth buffer
 // but receives light from the other side of the threshold.
 setPortalLight(star){
  this.stellar=star;
  const gl=this.gl;
  if(!gl)return;
  const light=star?V.unit(V.sub(star.lightPos||star.pos,this.cam.eye)):[-.52,.68,-.49];
  gl.uniform3fv(this.loc(this.geo,'sceneLight'),light);
  gl.uniform4f(this.loc(this.geo,'choirLight'),0,0,0,star?.choir?0:-1);
 }
 begin(camera,sky,tint,quality=1,portal=null,star=null,skyExposure=1,systemLighting=null,surfaceTime=null){this.systemLighting=systemLighting;this.distantMines=[];this.stellar=star;this.cam=camera;this.resize(quality);this.particles=[];this.cards=[];this.fields=[];this.holeCloudQuads=[];this.holeActivationQuads=[];this.rays=[];this.jets=[];this.ringMeshes=[];let gl=this.gl;
  this.canvasShutters=null;
  this.bankLight=this.fog?.shelfWeather?.key&&!systemLighting?fragmentLighting(this.fog.shelfWeather,!!gl):null;
  const life=camera.atmosphere,clearPlate=this.showroom&&sky===null;
  let image=camera.surfacePan!=null?(life?.canvas||Art.image(sky)):null;
  const photoAspect=image?image.width/image.height:3,screenAspect=this.canvas.width/this.canvas.height;
  const width=Math.min(1,screenAspect/photoAspect)*(camera.surfaceZoom||1),height=width*photoAspect/screenAspect;
  const plate=camera.surfaceRect|| (camera.surfacePan==null?null:[(1-width)*camera.surfacePan,(1-height)*(camera.surfaceTilt??.54),width,height]);
  this.surfacePlateRect=plate;
  // A late worker must never swap skies in the middle of a flight.
  if(this.arrivalJob&&this.arrivalJob.path===sky){this.arrivalJob.worker.terminate();this.arrivalJob=null}
  const prepared=this.arrivalSky;
  if(prepared?.used&&prepared.path!==sky&&!plate){
   this.projectedSkies?.delete(prepared);this.arrivalSky=null;
  }
  if(life&&surfaceTime!==null)animatePortHorizon(life,surfaceTime,life.continuousTraffic&&!gl?plate:null);
  if(life?.skyline)image=life.skyline.works?paintCopperfieldSkyline(life,surfaceTime):paintEmberSkyline(life,surfaceTime);
  let tex;
  if(gl&&life){
   this.horizonTexture??=gl.createTexture();tex=this.horizonTexture;
   gl.bindTexture(gl.TEXTURE_2D,tex);
   if(this.horizonScene!==life||this.horizonImage!==image){
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    this.horizonScene=life;this.horizonImage=image;
   }else if(life.skyline||this.horizonFrame!==life.last){
    const band=!life.skyline&&this.horizonWeather===life.weatherTick&&life.band;
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,band?band.top:0,gl.RGBA,gl.UNSIGNED_BYTE,band?band.strip:image);
   }
   this.horizonFrame=life.last;this.horizonWeather=life.weatherTick;
  }else if(prepared&&prepared.path===sky&&!plate&&!portal&&!camera.greenwater){
   prepared.used=true;tex=prepared;
  }else tex=this.tex(sky);
  const surfaceSky=plate||sky==='art/sky-golden-canyon.webp',other=portal&&this.tex(portal.sky),cityHere=sky==='art/sky-dyson.webp',cityThrough=portal?.sky==='art/sky-dyson.webp';
  const districtPath='art/sphere-district.webp',district=(cityHere||cityThrough)&&this.tex(districtPath);
  const districtMix=district?Art.opacity(districtPath):0;
  const filamentPath='art/nebula-filaments.webp',filaments=!clearPlate&&!surfaceSky&&(!cityHere||portal||star?.choir)&&this.tex(filamentPath);
  const filamentMix=filaments?Art.opacity(filamentPath):0;
  if(!gl){
   const c=this.ctx,w=this.canvas.width,h=this.canvas.height;
   this.orbitalFogSky=null;
   const paint=(image,city,orbital,basis)=>{
    if(image.skyPixels){this.drawCanvasPanorama(image,basis);return}
    // The orbital filament pattern is stationary in panorama coordinates. Bake it
    // once at full resolution instead of soft-light blending it every camera frame.
    let baked=null;
    if(!city&&filamentMix>0){
     this.canvasSkies??=new Map();
     const key=camera.greenwater?'race-cloud':image;
     if(!this.canvasSkies.has(key)){
      const tile=skyCloudStamp(image.width,image.height,filaments);
      const layer=paintSkyClouds(image,tile,camera.greenwater?filaments:null);
      if(this.canvasSkies.size>=2)this.canvasSkies.delete(this.canvasSkies.keys().next().value);
      this.canvasSkies.set(key,layer);
     }
     baked=this.canvasSkies.get(key);
    }
    const heading=Math.atan2(camera.basis[2][0],camera.basis[2][2])/(2*Math.PI)+.5,sw=image.width*.36,sh=sw*h/w,
     cy=clamp(image.height*(.5-Math.asin(clamp(camera.basis[2][1],-1,1))/Math.PI),sh/2,image.height-sh/2);
    const sx=image.width*w/sw,sy=image.height*h/sh,left=w/2-heading*sx,top=(sh/2-cy)*h/sh;
    const panorama=source=>{
     if(orbital){this.drawCanvasPanorama(source,basis);return}
     for(let j=-1;j<2;j++){const x=left+j*sx;if(x<w&&x+sx>0)c.drawImage(source,x,top,sx,sy)}
    };
    if((!baked||filamentMix<1)&&(!city||districtMix<1))panorama(image);
    else this.projectedSkies?.delete(image);
    if(baked){c.save();c.globalAlpha=filamentMix;panorama(baked);c.restore()}
    if(city&&districtMix){
     if(!this.districtPattern){
      const tile=document.createElement('canvas');tile.width=tile.height=district.width*2;
      const tc=tile.getContext('2d');
      for(const dx of [0,1])for(const dy of [0,1]){
       tc.save();tc.translate(dx*tile.width,dy*tile.height);tc.scale(dx?-1:1,dy?-1:1);tc.drawImage(district,0,0);tc.restore();
      }
      this.districtPattern=c.createPattern(tile,'repeat');
     }
     const night=!!(star?.choir||portal?.down);
     if(this.districtSky?.image!==image||this.districtSky.night!==night){
      const layer=document.createElement('canvas');layer.width=image.width;layer.height=image.height;
      const g=layer.getContext('2d',{willReadFrequently:true});
      // Keep the inner sky at night on both sides of the airlock. Bake
      // the grade once in panorama space instead of filtering every frame.
      if(night)g.filter='grayscale(90%) sepia(25%) brightness(42%)';
      g.drawImage(image,0,0);
      if(night)g.filter='grayscale(100%) sepia(74%) contrast(155%) brightness(77%)';
      g.scale(image.width/(9*district.width),image.height/(4*district.height));g.globalAlpha=night?.42:.19;
      g.fillStyle=this.districtPattern;g.fillRect(0,0,9*district.width,4*district.height);
      this.districtSky={image,layer,night};
     }
     c.save();c.globalAlpha=districtMix;panorama(this.districtSky.layer);c.restore();
    }
   };
   if(plate){
    c.fillStyle='#273b47';c.fillRect(0,0,w,h);
    if(image){
     const [u,v,du,dv]=plate,sw=du*image.width,sh=dv*image.height;
     c.drawImage(image,u*image.width,v*image.height,sw,sh,0,0,w,h);
    }
    this.faces=[];return;
   }
   if(clearPlate){c.clearRect(0,0,w,h);this.faces=[];return}
   c.fillStyle='#050b16';c.fillRect(0,0,w,h);if(tex)paint(tex,cityHere,!surfaceSky&&sky.startsWith('art/sky-'));
   if(other){
    const ring=Array.from({length:64},(_,i)=>[portal.radius*Math.cos(i*Math.PI/32),portal.radius*Math.sin(i*Math.PI/32),portal.z]);
    if(portal.down)for(const point of ring)[point[1],point[2]]=[-point[2],point[1]];
    const pts=this.clipFace(ring,ring.map(pt=>this.project(pt).z),.01);
    if(pts.length>=3){c.save();c.beginPath();pts.forEach((pt,i)=>{const v=this.project(pt);if(i)c.lineTo(v.x*w,v.y*h);else c.moveTo(v.x*w,v.y*h)});c.closePath();c.clip();paint(other,cityThrough,portal.sky.startsWith('art/sky-')&&portal.sky!=='art/sky-golden-canyon.webp',portal.down?camera.basis.map(([x,y,z])=>[x,z,-y]):camera.basis);c.restore()}
   }
   if(cityHere&&star?.color&&!star.choir){c.save();c.globalCompositeOperation='color';c.globalAlpha=.40;c.fillStyle=star.color;c.fillRect(0,0,w,h);c.restore()}
   if(skyExposure<1){c.save();c.globalAlpha=1-skyExposure;c.fillStyle="#000";c.fillRect(0,0,w,h);c.restore()}
   if(this.spaceDust){c.save();c.globalCompositeOperation='screen';c.globalAlpha=.65;c.fillStyle=this.spaceDust;c.fillRect(0,0,w,h);c.restore()}
   if(this.fog?.density){
    const path=this.fog.sheet?dustColumn(this.fog,camera.basis[2])*.65:(this.fog.skyFogPath||1200);
    const opacity=1-Math.exp(-this.fog.density*path);
    c.save();c.fillStyle=this.fog.color;
    if(this.fog.surfaceUp){
     // Screen-space height is affine in the unnormalised camera ray.
     const [x,y,z]=camera.basis.map(v=>V.dot(v,this.fog.surfaceUp));
     const dx=2*x*this.lens[0]/w,dy=-2*y*this.lens[1]/h,k=1/Math.max(1e-12,dx*dx+dy*dy);
     if(Math.abs(z)>.995)c.fillStyle=z>0?'#375d86':this.fog.color;
     else{
      const X=w/2-dx*k*z,Y=h/2-dy*k*z;
      const tint=c.createLinearGradient(X,Y,X+dx*k,Y+dy*k);
      tint.addColorStop(0,this.fog.color);tint.addColorStop(.3,'#638aa6');tint.addColorStop(1,'#375d86');
      c.fillStyle=tint;
     }
    }
    c.globalAlpha=opacity*(this.fog.surfaceUp?1:.88)*(1-filamentMix);c.fillRect(0,0,w,h);
    if(filaments&&filamentMix){
     const key=this.fog.color+'/'+!!this.fog.cloudScatter;
     if(this.fogPaint?.key!==key){
      const tile=document.createElement('canvas');tile.width=tile.height=256;
      const g=tile.getContext('2d',{willReadFrequently:true});
      g.fillStyle=this.fog.color;g.fillRect(0,0,256,256);
      g.globalCompositeOperation='soft-light';g.globalAlpha=this.fog.cloudScatter?.12:.54;
      g.drawImage(filaments,0,0,256,256);
      this.fogPaint={key,pattern:c.createPattern(tile,'repeat')};
     }
     const angle=Math.atan2(camera.basis[2][0],camera.basis[2][2]),side=w/2;
     const offsetX=w*(angle/Math.PI+Math.sin(camera.eye[0]*.00028)*.12);
     const offsetY=h*(camera.basis[2][1]*.5+Math.sin(camera.eye[2]*.00028)*.12);
     c.globalAlpha=opacity*.88*filamentMix;
     // One translucent fill. Individually composited tiles leave a hairline
     // of unattenuated sky where two fractional edges share a pixel.
     c.save();
     c.beginPath();c.rect(0,0,w,h);
     c.translate(-offsetX,-offsetY);c.scale(side/256,side/256);
     c.fillStyle=this.fogPaint.pattern;c.fill();
     c.restore();
    }
    if(this.fog.shelfWeather)paintShelfSky(this,c,w,h,opacity);
    c.restore();
   }
   if(camera.backgroundGain<1){
    c.save();c.globalAlpha=1-camera.backgroundGain;c.fillStyle='#040713';c.fillRect(0,0,w,h);c.restore();
   }
   // Keep one pixel-aligned snapshot of the bank before stars and objects.
   // Finite sheets and shelf weather have their own light paths.
   const fog=this.fog;
   if(fog?.density&&!fog.surfaceUp&&!fog.shelfWeather&&!fog.sheet&&fog.orbitalColumn==null)
    this.orbitalFogSky=c.createPattern(this.canvas,'no-repeat');
   if(star&&!star.directional){
    const point=this.project(star.pos);
    if(point.z>0){
     const x=point.x*w,y=point.y*h,radius=Math.min(w*2,star.radius*h/(2*this.lens[1]*point.z));
     if(star.haze>0&&radius>0){
      const halo=c.createRadialGradient(x,y,0,x,y,radius*32);
      const color=rgb(star.color).map(a=>Math.round(255*a*a)).join(',');
      for(const i of [0,1,3,6,10,17,32])
       halo.addColorStop(i/32,'rgba('+color+','+(i===32?0:star.haze*Math.exp(-.138*i))+')');
      c.save();c.globalCompositeOperation='lighter';c.fillStyle=halo;c.fillRect(0,0,w,h);c.restore();
     }
     const light=c.createRadialGradient(x,y,0,x,y,radius*4);
     light.addColorStop(0,star.giant?'#ffbb68':star.color?'#f5fff2':'#f4faff');light.addColorStop(.236,star.color||'#e4efff');
     if(star.neutronStar||star.photosphere){
      // Match the flight shader's exponential halo outside an opaque stellar surface.
      const corona=star.neutronStar?'255,193,100':rgb(star.color).map(v=>Math.round(255*v*v)).join(',');
      for(const fraction of [.25,.32,.43,.56,.75,1]){
       const opacity=.30*Math.exp(-Math.max(0,4*fraction-.85)*1.85);
       light.addColorStop(fraction,'rgba('+corona+','+opacity+')');
      }
     }else if(star.choir){
      light.addColorStop(.25,'#ffce7a');light.addColorStop(.29,'#ff932c92');
      light.addColorStop(.45,'#f8a04032');light.addColorStop(1,'#e6883600');
     }else{
      light.addColorStop(.262,star.color?star.color+'aa':'#aacaf3aa');light.addColorStop(.53,star.color?star.color+'4f':'#7eacf74f');light.addColorStop(1,star.color?star.color+'00':'#619ef000');
     }
     c.save();c.globalAlpha*=1-(this.fog?.veil19Sun?.depth||0);c.fillStyle=light;c.fillRect(x-radius*4,y-radius*4,radius*8,radius*8);c.restore();
     if(star.choir&&radius>0&&x+radius>0&&x-radius<w&&y+radius>0&&y-radius<h){
      c.save();c.translate(x,y);c.scale(radius,radius);
      c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.clip();
      c.fillStyle='#ecae62';c.fillRect(-1,-1,2,2);
      if(filamentMix>0){
       c.globalCompositeOperation='overlay';c.globalAlpha=.85*filamentMix;
       c.rotate(.025*(camera.choirTime??worldClock));
       c.drawImage(filaments,-1,-1,2,2);
      }
      const rim=c.createRadialGradient(0,0,.92,0,0,1);
      rim.addColorStop(0,'#ffffd500');rim.addColorStop(1,'#ffffe7');
      c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle=rim;c.fillRect(-1,-1,2,2);c.restore();
     }
    }
   }
   this.faces=[];return;
  }
  gl.activeTexture(gl.TEXTURE0);gl.depthMask(true);gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);this.use(this.sky);
  gl.uniform4fv(this.loc(this.sky,'plateRect'),plate||[0,0,1,1]);gl.uniform1f(this.loc(this.sky,'atmospheric'),plate?2:surfaceSky?1:0);gl.uniform1f(this.loc(this.sky,'skyExposure'),skyExposure);
  if(camera.industrialLimb||this.industrialLimb){
   gl.uniform3fv(this.loc(this.sky,'industrialLimb'),camera.industrialLimb||[0,0,0]);
   this.industrialLimb=!!camera.industrialLimb;
  }
  gl.uniform1f(this.loc(this.sky,'backgroundGain'),camera.backgroundGain??1);
  gl.uniform2f(this.loc(this.sky,'skyOverlap'),this.skyOverlaps?.get(sky)||0,this.skyOverlaps?.get(portal?.sky)||0);
  if(camera.cloudAxis)gl.uniform3fv(this.loc(this.sky,'cloudAxis'),camera.cloudAxis);
  gl.uniform2f(this.loc(this.sky,'choirClock'),star?.choir||portal?.down?(camera.choirTime??worldClock):-1,filamentMix);
  gl.uniform1f(this.loc(this.sky,'giantPhase'),star?.giant?(worldClock*.00015)%1:-1);
  gl.uniform1f(this.loc(this.sky,'stellarHaze'),star?.haze||0);
  gl.uniform1f(this.loc(this.sky,'stellarThrough'),this.fog?.veil19Sun?.depth||0);
  gl.uniform3fv(this.loc(this.sky,'stellarColor'),star?.color?rgb(star.color):[0,0,0]);
  gl.uniform3fv(this.loc(this.sky,'stellarAxis'),star?V.unit(V.sub(star.pos,camera.eye)):[0,0,1]);
  gl.uniform1f(this.loc(this.sky,'stellarRadius'),star?.directional?-1:star?star.radius/Math.max(star.radius,dist(star.pos,camera.eye)):systemLighting?.unlitSky?-1:0);
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,filaments||this.white);
  gl.uniform1i(this.loc(this.sky,'interstellarMap'),4);gl.uniform1f(this.loc(this.sky,'interstellarMix'),filamentMix);
  gl.uniform1f(this.loc(this.sky,'greenwater'),camera.greenwater?1:0);
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,district||this.white);gl.uniform1i(this.loc(this.sky,'districtMap'),2);
  gl.uniform1f(this.loc(this.sky,'districtMix'),districtMix);gl.uniform1f(this.loc(this.sky,'cityHere'),cityHere?1:0);gl.uniform1f(this.loc(this.sky,'cityThrough'),cityThrough?1:0);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,other||this.white);gl.uniform1i(this.loc(this.sky,'throughSky'),1);
  gl.uniform1f(this.loc(this.sky,'portalRadius'),other?portal.radius:0);gl.uniform1f(this.loc(this.sky,'portalZ'),portal?.z||0);
  gl.uniform1f(this.loc(this.sky,'portalDown'),portal?.down?1:0);
  gl.uniform3fv(this.loc(this.sky,'spaceDust'),this.spaceDust?rgb(this.spaceDust):[0,0,0]);
  gl.activeTexture(gl.TEXTURE0);gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);this.attr(this.sky,'uv',2,0,0);gl.bindTexture(gl.TEXTURE_2D,tex||this.white);gl.uniform1f(this.loc(this.sky,'hasTex'),tex?1:0);gl.uniform3fv(this.loc(this.sky,'tint'),rgb(tint));if(!clearPlate)gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);this.use(this.geo);gl.uniform1i(this.loc(this.geo,'interstellarMap'),4);gl.uniform1f(this.loc(this.geo,'interstellarMix'),filamentMix);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex||this.white);
  if(this.apronProbe){
   this.apronTexture??=gl.createTexture();
   gl.bindTexture(gl.TEXTURE_2D,this.apronTexture);
   if(this.uploadedApron!==this.apronProbe){
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,this.apronProbe.canvas);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    this.uploadedApron=this.apronProbe;
   }
  }else if(this.roomPlate)gl.bindTexture(gl.TEXTURE_2D,this.tex(this.roomPlate)||this.white);
  if(camera.azureWake)gl.uniform4fv(this.loc(this.geo,'azureWake'),camera.azureWake);
  const field=camera.cellLight;
  gl.uniform4f(this.loc(this.geo,'choirLight'),...(field?V.sub(field.pos,camera.eye):[0,0,0]),star?.choir?(field?.charge??0):-1);
  gl.uniform1f(this.loc(this.geo,'roomLight'),this.apronProbe?0:this.roomLight||0);
  if(camera.workLamps||this.hadWorkLamps){
   const lamps=camera.workLamps?.flatMap(point=>[point[0]-camera.eye[0],point[1]-camera.eye[1],point[2]-camera.eye[2],point[3]??1])||[];
   while(lamps.length<12)lamps.push(0,0,0,0);
   gl.uniform1f(this.loc(this.geo,'enclosedWorkroom'),camera.enclosedWorkroom?1:0);
   gl.uniform1f(this.loc(this.geo,'wetYardTime'),camera.wetYardTime??-1);
   gl.uniform1f(this.loc(this.geo,'wickAlarm'),camera.wickAlarm??0);
   gl.uniform1f(this.loc(this.geo,'paneTime'),camera.paneTime??0);
   gl.uniform1f(this.loc(this.geo,'boothLight'),camera.boothLight??0);
   gl.uniform1f(this.loc(this.geo,'lateLamp'),camera.lateLamp??0);
   gl.uniform1f(this.loc(this.geo,'pressLoad'),camera.pressReading==null?0:1+camera.pressReading);
   gl.uniform4fv(this.loc(this.geo,'workLamps[0]'),lamps);this.hadWorkLamps=!!camera.workLamps;
  }
  const flash=camera.blastLight;
  if(flash||this.hadFlash){
   const relative=flash?V.sub(flash.pos,camera.eye):[0,0,0];
   gl.uniform4f(this.loc(this.geo,'blastLight'),...relative,flash?.reach||0);
   this.hadFlash=!!flash;
  }
  gl.uniform1f(this.loc(this.geo,'cloudReflection'),systemLighting?.unlitSky?1:0);
  gl.uniform1i(this.loc(this.geo,'envTex'),1);gl.activeTexture(gl.TEXTURE0)
 }
 project(p){const d=V.sub(p,this.cam.eye),[r,u,f]=this.cam.basis,z=V.dot(d,f);return {x:.5+.5*V.dot(d,r)/(this.lens[0]*Math.max(z,.01)),y:.5-.5*V.dot(d,u)/(this.lens[1]*Math.max(z,.01)),z}}
 clipFace(vertices,depths,cut){
  const result=[];
  for(let i=0;i<vertices.length;i++){
   const j=(i+1)%vertices.length,inside=depths[i]>=cut,next=depths[j]>=cut;
   if(inside)result.push(vertices[i]);
   if(inside!==next)result.push(V.mix(vertices[i],vertices[j],(cut-depths[i])/(depths[j]-depths[i])));
  }
  return result;
 }
 prepareMesh(key,build,meshes=this.cache){
  const gl=this.gl;let obj=meshes.get(key);
  if(!obj){let m=typeof build==='function'?build():build;if(!m||!m.p?.length)return;let radiusSquared=0;
   for(let i=0;i<m.p.length;i+=3)radiusSquared=Math.max(radiusSquared,m.p[i]**2+m.p[i+1]**2+m.p[i+2]**2);
   obj={m,count:m.p.length/3,radius:Math.sqrt(radiusSquared)};if(gl){
    const shape=m.poseShape||m.speechShape||m.castRig?.stream;
    const portrait=m.boothPortrait?canvasBoothPortrait(m,true):null;
    // A posed hand needs both the six morph deltas and three
    // independent reference coordinates. Never overlap these fields.
    const fields=(shape?18:m.uv||m.panelUV?12:10)+(m.panelUV?3:0),data=new Float32Array(obj.count*fields);
    for(let i=0;i<obj.count;i++){
     // A single large hull has hundreds of thousands of vertices. Copy
     // directly into its GPU buffer without three temporary arrays per vertex.
     const at=i*fields,j=i*3;
     data[at]=m.p[j];data[at+1]=m.p[j+1];data[at+2]=m.p[j+2];
     data[at+3]=m.n[j];data[at+4]=m.n[j+1];data[at+5]=m.n[j+2];
     const color=portrait&&j<portrait.length&&m.e[i]>-6.5&&m.uv[2*i]>=0?portrait:m.c;
     data[at+6]=color[j];data[at+7]=color[j+1];data[at+8]=color[j+2];
     const tag=m.wearFaces?.[Math.floor(i/3)];data[at+9]=tag?-16-tag:m.e[i]||0;
     if(shape&&6*i<shape.length)for(let k=0;k<6;k++)data[at+12+k]=shape[i*6+k];
     if(m.panelUV)for(let k=0;k<3;k++)data[at+fields-3+k]=m.panelUV[j+k];
     if(m.uv){data[at+10]=m.uv[2*i]??-1;data[at+11]=m.uv[2*i+1]??0}
    }
    if(m.castIndex){
     if(!m.castRig){obj.castBuffer=data;obj.castRevision=m.castRevision}
     obj.indices=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,obj.indices);
     gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.castShorts||m.castIndex,gl.STATIC_DRAW);
    }
    obj.stride=fields*4;obj.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,obj.buf);gl.bufferData(gl.ARRAY_BUFFER,data,obj.castBuffer?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
   }meshes.set(key,obj)}
  return obj;
 }
 mesh(key,build,pos,scale=1,basis=null,mode=0,color='#ffffff',texture=null,deckLight=null,revealZ=null,paintCenter=null,geology=null){
  const material=typeof mode==='object'?mode:null,rotation=material?.neck||material?.shoulder,eyes=material?.eyes,performance=material?.performance,jaw=performance?1:material?.poseWeight||material?.jaw||0;
  if(material)mode=material.mode;
  if(this.systemLighting?.lamps&&(mode===6||mode===20))mode=32;
  if((mode===15||mode===25||mode===29)&&this.gl&&this.ringMeshes){
   this.ringMeshes.push([key,build,pos,scale,basis,mode]);return;
  }
  if(!Array.isArray(scale))scale=[scale,scale,scale];basis=basis||V.basis();const proj=this.project(pos);
  const gl=this.gl,individual=!gl&&typeof key==='object';
  if(individual){
   const r=1.6*Math.max(...scale);
   if(proj.z < -r||proj.z>r&&(Math.abs(proj.x-.5)>.65+r/proj.z/this.lens[0]||Math.abs(proj.y-.5)>.65+r/proj.z/this.lens[1]))return;
  }
  const meshes=individual?(this.individualMeshes??=new WeakMap()):this.cache;
  const obj=this.prepareMesh(key,build,meshes);
  if(!obj)return;
  if(mode===0&&obj.m.surfaceTexture){mode=7;texture=obj.m.surfaceTexture}
  const rad=obj.radius*Math.max(...scale);
  if(proj.z < -rad|| (proj.z>rad&& (Math.abs(proj.x-.5)> .65+rad/proj.z/this.lens[0]||Math.abs(proj.y-.5)>.65+rad/proj.z/this.lens[1])))return;
  if(this.projectorContact?.pos===pos&&rad>(this.projectorContacts.get(this.projectorContact)?.radius||0)){
   this.projectorContacts.set(this.projectorContact,{mesh:obj.m,basis,scale,radius:rad,geology});
  }
  // Each attached mesh sees the same world-space cloak edge, even on a
  // reversed hangar frame or a turret that is turning independently.
  let revealAxis=null;
  if(revealZ&&typeof revealZ==='object'){
   const plane=revealZ;
   revealAxis=basis.map((axis,i)=>V.dot(axis,plane.axis)*scale[i]/plane.scale);
   revealZ=V.dot(V.sub(plane.origin,pos),plane.axis)/plane.scale;
  }
  const finish=material?.hullFinish;
  const lights=material?.lights||(mode===3&&this.bankLight)||(this.systemLighting&&[0,1,3,7,10,14,31].includes(mode)?fitSystemLights(this.systemLighting.sample(pos,!!gl)):null);
  if(!gl&&mode===37)mode=5;
  const bellSkips=material?.bellSkips;
  if(!gl){this.faces.push({obj,finish,lights,bellSkips,opacity:material?.opacity,owner:this.canvasBody,proj:paintCenter?this.project(paintCenter):proj,pos,scale,basis,mode,color,texture,deckLight,revealZ,revealAxis,rotation,eyes,jaw,performance,cuffPlane:material?.cuffPlane,cuffEdge:material?.cuffEdge,jawLine:material?.jawLine,signal:material?.signal});return}
  const p=this.geo;
  if(bellSkips||this.hadSkips){
   gl.uniform4fv(this.loc(p,'bellSkips'),bellSkips||[0,0,0,0]);this.hadSkips=!!bellSkips;
  }
  if(mode===32){
   const lamps=this.systemLighting;
   for(const [i,lamp] of lamps.lamps.entries()){
    gl.uniform4f(this.loc(p,'localLamp['+i+']'),...V.sub(lamp.pos,this.cam.eye),lamp.range);
    gl.uniform4f(this.loc(p,'localLampColor['+i+']'),...lamps.colors[i],lamp.atten);
   }
  }
  if(mode===47){
   gl.uniform1f(this.loc(p,'wallTime'),material.wallTime);
   gl.uniform1f(this.loc(p,'wallCharge'),material.charge);
  }
  if(mode===31)gl.uniform2fv(this.loc(p,'refineryFinish'),material.refinery);
  if(mode===8){
   gl.uniform1i(this.loc(p,'outerPlate'),key==='sphereShell');
   if(key==='sphereShell'){
    gl.uniform1f(this.loc(p,'wallTime'),material?.wallTime??0);
    gl.uniform4fv(this.loc(p,'wallFeeds'),material?.feeds||[0,0,0,0]);
   }
  }
  if(mode===5)gl.uniform1f(this.loc(p,'canyonPad'),material?.canyonPad?1:0);
  if(mode===8||mode===5||obj.m.verdantWorks||obj.m.amberWorks||obj.m.badlandsWorks){
   gl.uniform1f(this.loc(p,'cityTime'),material?.cityTime??-1);
  }
  if(lights){
   gl.uniform4f(this.loc(p,'systemAmbient'),...lights.ambient,lights.weight??1);
   const count=lights.rays.length;
   const axes=this.starAxes??=new Float32Array(3*maxSystemLightRays),colors=this.starColors??=new Float32Array(3*maxSystemLightRays);
   for(let i=0;i<count;i++){axes.set(lights.rays[i].axis,3*i);colors.set(lights.rays[i].rgb,3*i)}
   gl.uniform3fv(this.loc(p,'starRay[0]'),axes);
   gl.uniform3fv(this.loc(p,'starRGB[0]'),colors);
   if(this.starCount!==count){gl.uniform1i(this.loc(p,'starCount'),count);this.starCount=count}
  }else if(this.systemLightsActive)gl.uniform4f(this.loc(p,'systemAmbient'),0,0,0,0);
  this.systemLightsActive=!!lights;
  const jumpHull=lights?.jumpHull||0;
  if(jumpHull!==(this.jumpHull||0)){gl.uniform1f(this.loc(p,'jumpHull'),jumpHull);this.jumpHull=jumpHull}
  const surveySurface=obj.m.fittedMetal?21:obj.m.lintelHull?20:obj.m.choirCrystal?17:obj.m.choirMantle?16:obj.m.badlandsWorks?15:obj.m.badlandsStone?14:obj.m.amberWorks?13:obj.m.amberStone?12:obj.m.spireStone?11:obj.m.azureQuay?10:obj.m.chartDesk?9:obj.m.verdantStone?7:obj.m.verdantWorks?8:obj.m.sundialHull?6:obj.m.fieldTable?5:obj.m.sounder?1:obj.m.bellRock?2:obj.m.kadeHull?3:obj.m.escortDrive?(obj.m.exhaust.length===3?18:19):obj.m.hollisHull?4:0;
  if(surveySurface!==(this.surveySurface||0)){
   gl.uniform1f(this.loc(p,'surveySurface'),surveySurface);this.surveySurface=surveySurface;
  }
  if(finish||this.hullFinishActive){gl.uniform2f(this.loc(p,'hullFinish'),finish?.[0]||0,finish?.[1]||0);this.hullFinishActive=!!finish}
  const cases=mode===0&&!!obj.m.pressureOutlets;
  if(cases||this.caseFinishActive)gl.uniform2f(this.loc(p,'caseFinish'),cases?(finish?.[0]||1):0,cases?(finish?.[1]||0):0);
  this.caseFinishActive=cases;
  if(rotation||this.flexedJoint){
   gl.uniform4fv(this.loc(p,'jointRotation'),rotation||[0,0,0,0]);this.flexedJoint=!!rotation;
  }
  if(material?.jawLine)gl.uniform3fv(this.loc(p,'jawLine[0]'),material.jawLine);
  if(material?.cuffPlane||this.cuffContact){
   gl.uniform4fv(this.loc(p,'cuffPlane'),material?.cuffPlane||[0,0,0,0]);
   if(material?.cuffPlane)gl.uniform4fv(this.loc(p,'cuffEdge'),material.cuffEdge);
   this.cuffContact=!!material?.cuffPlane;
  }
  const sleeveJoint=!!material?.shoulder;
  if(sleeveJoint!==this.sleeveJoint){gl.uniform1f(this.loc(p,'sleeveJoint'),Number(sleeveJoint));this.sleeveJoint=sleeveJoint}
  if(eyes||this.movingEyes){gl.uniform2fv(this.loc(p,'pupilShift'),eyes||[0,0]);this.movingEyes=!!eyes}
  if(jaw||this.movingJaw){gl.uniform1f(this.loc(p,'jawOpen'),jaw);this.movingJaw=jaw}
  const materialScale=obj.m.materialScale||1;
  if(this.materialScale!==materialScale){gl.uniform1f(this.loc(p,'materialScale'),materialScale);this.materialScale=materialScale}
  geology??=obj.m.rockStrata;
  if(geology){
   gl.uniform4f(this.loc(p,'fault'),...geology.plane,geology.depth);
   gl.uniform4f(this.loc(p,'grain'),...geology.axes,geology.phase);
   gl.uniform1f(this.loc(p,'rockVein'),mode===10?.09:.065);
   this.rockUniform=true;
  }else if(this.rockUniform){gl.uniform4f(this.loc(p,'fault'),0,0,0,0);this.rockUniform=false}
  gl.bindBuffer(gl.ARRAY_BUFFER,obj.buf);
  if(obj.castBuffer&&obj.castRevision!==obj.m.castRevision){
   const {p,n,c}=obj.m,data=obj.castBuffer,step=obj.stride/4;
   for(let i=0,j=0;i<p.length;i+=3,j+=step){
    data[j]=p[i];data[j+1]=p[i+1];data[j+2]=p[i+2];
    data[j+3]=n[i];data[j+4]=n[i+1];data[j+5]=n[i+2];
    data[j+6]=c[i];data[j+7]=c[i+1];data[j+8]=c[i+2];
   }
   gl.bufferSubData(gl.ARRAY_BUFFER,0,data);
   obj.castRevision=obj.m.castRevision;
  }
  this.attr(p,'aP',3,obj.stride,0);this.attr(p,'aN',3,obj.stride,12);this.attr(p,'aC',3,obj.stride,24);this.attr(p,'aE',1,obj.stride,36);
  if(obj.m.panelUV)this.attr(p,'aPanel',3,obj.stride,obj.stride-12);
  else if(this.panelActive)gl.disableVertexAttribArray(this.loc(p,'aPanel',true));
  this.panelActive=!!obj.m.panelUV;
  const rig=obj.m.castRig;
  if(rig){
   gl.uniform4fv(this.loc(p,'castRows[0]'),rig.rows);
   gl.uniform4fv(this.loc(p,'castControls'),rig.controls);
  }else if(this.hadCastRig)gl.uniform4f(this.loc(p,'castControls'),0,0,0,0);
  this.hadCastRig=!!rig;
  const fitted=!!(obj.m.speechShape||obj.m.poseShape);
  if(fitted||this.speechInputs){
   if(performance){
    obj.facePose??=new SenetFacePose(obj.m);
    if(!obj.performanceBuf){
     obj.performanceBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,obj.performanceBuf);
     // Static hair follows the head. Its zero deltas still need valid attribute storage.
     gl.bufferData(gl.ARRAY_BUFFER,obj.count*24,gl.DYNAMIC_DRAW);
    }else gl.bindBuffer(gl.ARRAY_BUFFER,obj.performanceBuf);
    const deltas=obj.facePose.sample(performance);
    if(obj.uploadedFaceRevision!==obj.facePose.revision){
     gl.bufferSubData(gl.ARRAY_BUFFER,0,deltas);
     obj.uploadedFaceRevision=obj.facePose.revision;
    }
   }
   for(const [name,offset] of [['aSpeech',48],['aSpeechN',60]]){
    if(fitted)this.attr(p,name,3,performance?24:obj.stride,performance?offset-48:offset);
    else gl.disableVertexAttribArray(this.loc(p,name,true));
   }
   if(performance)gl.bindBuffer(gl.ARRAY_BUFFER,obj.buf);
   this.speechInputs=fitted;
  }
  if(fitted!==this.fittedSpeech){
   gl.uniform1f(this.loc(p,'fittedSpeech'),Number(fitted));this.fittedSpeech=fitted;
  }
  if(obj.m.uv)this.attr(p,'aUV',2,obj.stride,40);
  else {const uv=this.loc(p,'aUV',true);gl.disableVertexAttribArray(uv);gl.vertexAttrib2f(uv,-1,0)}
  gl.uniformMatrix3fv(this.loc(p,'orient'),false,basis.flat());gl.uniform3fv(this.loc(p,'scale'),scale);gl.uniform3fv(this.loc(p,'relativePos'),V.sub(pos,this.cam.eye));gl.uniform1i(this.loc(p,'mode'),mode);gl.uniform4f(this.loc(p,'revealPlane'),revealAxis?.[0]??0,revealAxis?.[1]??0,revealAxis?.[2]??1,revealZ??-1e10);gl.uniform3fv(this.loc(p,'tint'),rgb(color));const t=this.tex(texture||(mode===0||mode===5||mode===9||mode===17||mode===18||mode===21||mode===22||mode===23?'art/material-hull.webp':mode===3||mode===14||mode===16||mode===19?'art/material-rock.webp':null));gl.bindTexture(gl.TEXTURE_2D,t||this.white);gl.uniform1f(this.loc(p,'hasTex'),t?(mode===1?Art.opacity(texture):1):0);gl.activeTexture(gl.TEXTURE2);
  if(mode===1){
   const star=this.stellar;
   const offset=star&&!star.directional?V.sub(star.lightPos||star.pos,this.cam.eye):null;
   gl.uniform4f(this.loc(p,'stellarOffset'),...(offset||[0,0,0]),offset?1:0);
  }
  if(material?.signal?.[3]<0)gl.uniform4fv(this.loc(p,'shellScar'),material.scar||[0,0,0,0]);
  if(mode===6||mode===7)gl.uniform4fv(this.loc(p,'shellSignal'),material?.signal||(obj.m.choirSections?[0,0,0,2]:obj.m.choirCollar?[0,0,0,1]:[0,0,0,0]));
  const orbital=mode===1?orbitalMaterials[texture]:null;
  const surface=obj.m.boothSurface;
  // The counter uses the same neck blend but its own portrait texture.
  const portraitFit=obj.m.counterPortrait?-1:obj.m.boothPortrait||(surface==='leather'?3:surface==='canvas'?4:surface==='ceramic'?5:surface==='skin'?(obj.m.boothArm?7:6):0);
  if(portraitFit||this.portraitFit){
   gl.uniform1f(this.loc(p,'portraitFit'),portraitFit);this.portraitFit=portraitFit;
  }
  const reliefPath=portraitFit>0?'art/hearth-bar.webp':orbital?orbital[0]:mode===3||mode===10||mode===14||mode===16||mode===19||mode===20?'art/material-rock-surface.webp':mode===0||mode===9||mode===17||mode===18||mode===21||mode===22||mode===23?'art/material-hull-surface.webp':null;
  let rel=this.tex(reliefPath);
  if(mode===27){
   const part=this.cam.tinPose&&obj.m.tinPart;
   gl.uniform1f(this.loc(p,'tinPart'),!part?0:part==='bench'?1:part==='tray'?2:part==='box'?3:part==='receipt'?4:part==='nameplate'?6:5);
  }
  if(mode===12)deckLight=obj.m.sunMap;
  // On the workbench the orbital weather unit is free. Keep the metal
  // relief bound on unit two even when the cast shadows are active.
  const hands=deckLight?.world;
  if(hands)gl.activeTexture(gl.TEXTURE3);
  else if(mode===0||mode===17)gl.uniform4f(this.loc(p,'deckLightUV'),0,0,0,0);
  if((hands||mode===5||mode===37||mode===26||mode===27||mode===12||mode===34)&&deckLight){
   const {w,h,x0,z0,density,pixels,revision}=deckLight;
   const lights=this.surfaceLights??=new Map();
   const layer=deckLight.layer||mode;
   let buffer=lights.get(layer);
   if(!buffer){
    buffer={texture:gl.createTexture()};lights.set(layer,buffer);gl.bindTexture(gl.TEXTURE_2D,buffer.texture);
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
    for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
   }
   if(!hands)rel=buffer.texture;
   if(buffer.map!==deckLight){
    gl.bindTexture(gl.TEXTURE_2D,buffer.texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE_ALPHA,w,h,0,gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE,null);
    buffer.map=deckLight;buffer.revision=null;buffer.channels=new Uint8Array(w*h*2);
   }
   if(buffer.revision!==revision){
    gl.bindTexture(gl.TEXTURE_2D,buffer.texture);
    const packed=buffer.channels;
    for(let i=0;i<pixels.length;i++){packed[2*i]=pixels[i];packed[2*i+1]=deckLight.lamps?.[i]??0}
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE,packed);
    buffer.revision=revision;
   }
   if(mode===27)gl.uniform1f(this.loc(p,'workSurfaceY'),deckLight.planeY??.820);
   if(hands){
    gl.bindTexture(gl.TEXTURE_2D,buffer.texture);gl.uniform1i(this.loc(p,'weatherMap'),3);
    gl.activeTexture(gl.TEXTURE2);
    gl.uniform4f(this.loc(p,'deckLightUV'),(pos[0]-x0)*density/w,(pos[2]-z0)*density/h,density/w,density/h);
   }else gl.uniform4f(this.loc(p,'deckLightUV'),-x0*density/w,-z0*density/h,density/w,density/h);
  }
  gl.bindTexture(gl.TEXTURE_2D,rel||this.white);gl.uniform1i(this.loc(p,'relief'),2);
  gl.uniform1f(this.loc(p,'hasRelief'),rel?(orbital?Art.opacity(reliefPath):1):0);
  if(mode===1){
   gl.uniform1f(this.loc(p,'cloudCover'),0);
   gl.uniform1f(this.loc(p,'orbitalColumn'),this.fog?.orbitalColumn||0);
  }
  let firstLayers;
  if(orbital){
   const cloudBlend=orbital[2]?Art.opacity(orbital[2]):1;
   if(worldMaps.has(texture)&&(Art.opacity(texture)<1||cloudBlend<1))firstLayers=texture+'/layers'+firstOrbitalSuffix;
   const harbour=orbital[0]===azureTopo;
   if(harbour)gl.uniform4fv(this.loc(p,'harbourChart'),azureChart);
   gl.uniform1i(this.loc(p,'surfaceType'),harbour?7:orbital[1]);gl.uniform1f(this.loc(p,'surfaceRadius'),scale[0]);
   gl.uniform1f(this.loc(p,'weatherPhase'),worldClock*.008);
   gl.activeTexture(gl.TEXTURE3);
   const weather=orbital[1]===0||orbital[1]===5?this.tex('art/orbital-weather.webp'):null;
   gl.bindTexture(gl.TEXTURE_2D,weather||this.white);gl.uniform1i(this.loc(p,'weatherMap'),3);
   gl.uniform1f(this.loc(p,'weatherReady'),weather?Art.opacity('art/orbital-weather.webp'):0);
   if(orbital[2]){
    // Texture unit four carries the interstellar dust map throughout the frame.
    gl.activeTexture(gl.TEXTURE5);const clouds=this.tex(orbital[2]);
    gl.bindTexture(gl.TEXTURE_2D,clouds||this.white);gl.uniform1i(this.loc(p,'cloudShell'),5);
    gl.uniform1f(this.loc(p,'cloudPhase'),(worldClock*orbital[4])%1);
    gl.uniform1f(this.loc(p,'cloudBlend'),cloudBlend);
    gl.uniform1f(this.loc(p,'cloudCover'),clouds||firstLayers?orbital[3]:0);
   }
  }
  // The two local meshes share a sun-space depth field. Reuse the atlas
  // unit and leave the texture budget for cockpit glass unchanged.
  const shadow=obj.m.siteShadow;
  if(shadow||this.hadSiteShadow){
   gl.uniform1f(this.loc(p,'siteShadow'),shadow?1+(material?.siteTime||0):0);
   this.hadSiteShadow=!!shadow;
   if(shadow){
    gl.activeTexture(gl.TEXTURE6);
    this.siteTexture??=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,this.siteTexture);
    if(this.boundSite!==shadow){
     const {size,depth}=shadow;
     const format=gl.R8?gl.RED:gl.LUMINANCE;
     gl.texImage2D(gl.TEXTURE_2D,0,gl.R8||format,size,size,0,format,gl.UNSIGNED_BYTE,depth);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
     this.boundSite=shadow;
    }
    gl.uniform1i(this.loc(p,'surfaceAtlas'),6);
   }
  }
  const atlasPath=material?.feeds?'choir-wall-shadow':firstLayers||obj.m.surfaceAtlas;
  if(!atlasPath&&this.hadSurfaceAtlas)gl.uniform1f(this.loc(p,'atlasReady'),0);
  this.hadSurfaceAtlas=!!atlasPath;
  if(atlasPath){
   gl.activeTexture(gl.TEXTURE6);const atlas=this.tex(atlasPath);
   gl.bindTexture(gl.TEXTURE_2D,atlas||this.white);gl.uniform1i(this.loc(p,'surfaceAtlas'),6);
   gl.uniform1f(this.loc(p,'atlasReady'),atlas?1:0);
  }
  gl.activeTexture(gl.TEXTURE0);
  // At astronomical distances both hemispheres can quantize to the same
  // depth. In this +Z camera the outward, visible faces project clockwise.
  const exteriorGlobe=orbital&&dist(this.cam.eye,pos)>scale[0];
  if(exteriorGlobe){gl.enable(gl.CULL_FACE);gl.frontFace(gl.CW)}
  if(obj.indices){
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,obj.indices);
   if(obj.m.castBatches){
    // WebGL 1 has no base-vertex draw. Advance the attribute pointers
    // together, leaving the posed buffer and the index buffer in place.
    let offset=0;
    for(const [base,count] of obj.m.castBatches){
     const at=base*obj.stride;
     this.attr(p,'aP',3,obj.stride,at);this.attr(p,'aN',3,obj.stride,at+12);
     this.attr(p,'aC',3,obj.stride,at+24);this.attr(p,'aE',1,obj.stride,at+36);
     if(obj.m.uv)this.attr(p,'aUV',2,obj.stride,at+40);
     if(rig){
      if(obj.m.panelUV)this.attr(p,'aPanel',3,obj.stride,at+obj.stride-12);
      this.attr(p,'aSpeech',3,obj.stride,at+48);
      this.attr(p,'aSpeechN',3,obj.stride,at+60);
     }
     gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,offset);
     offset+=count*2;
    }
   }else gl.drawElements(gl.TRIANGLES,obj.m.castIndex.length,gl.UNSIGNED_SHORT,0);
  }else gl.drawArrays(gl.TRIANGLES,0,obj.count);
  if(rig){
   gl.disableVertexAttribArray(this.loc(p,'aSpeech',true));
   gl.disableVertexAttribArray(this.loc(p,'aSpeechN',true));
  }
  if(exteriorGlobe){gl.frontFace(gl.CCW);gl.disable(gl.CULL_FACE)}
 }
 glow(p,color,size){this.particles.push(...p,...(typeof color==='string'?rgb(color):color),size)}
 beam(from,to,color,width=.3,tractor=false,emitter=false){
  this.rays??=[];
  if(tractor?.loot){queueTractorStrand(this,from,to,color,tractor.owner,tractor.loot);return}
  const pulse=!!tractor?.pulse;
  // Expand from the aperture over the first half metre, avoiding a
  // rectangular cut at the muzzle in nearby exterior views.
  if(emitter&&dist(from,this.cam.eye)<12&&dist(from,to)>.6){
   const flare=V.mix(from,to,.54/dist(from,to));
   this.rays.push({from,to:flare,color,width,waist:Math.min(.038,width)});
   from=flare;
  }
  this.rays.push({from,to,color,width,tractor:pulse?false:tractor,pulse});
 }
 clipBeam(b){const near=.21,depth=q=>V.dot(V.sub(q,this.cam.eye),this.cam.basis[2]),a=depth(b.from),z=depth(b.to);if(a<near&&z<near)return null;
  let from=b.from,to=b.to;if(a<near)from=V.mix(b.from,b.to,(near-a)/(z-a));else if(z<near)to=V.mix(b.from,b.to,(near-a)/(z-a));return {...b,from,to};
 }
 drawCanvasTractor(b,a,z){
  const c=this.ctx,{width:w,height:h}=this.canvas,density=h/(this.canvas.clientHeight||h);
  const dx=(z.x-a.x)*w,dy=(z.y-a.y)*h,length=Math.hypot(dx,dy);
  if(length<.5*density)return; // The tip and travelling lights still mark a head-on pull.
  const nx=-dy/length,ny=dx/length,focal=h/(2*this.lens[1]);
  const nearWidth=Math.min(18*density,Math.min(w,h)*.025),farWidth=Math.min(nearWidth,2.4*density);
  const start=focal*b.width/a.z,end=focal*b.width/z.z;
  // Projected physical width varies linearly along the screen segment. Keep the
  // two depth transitions so an off-screen clipped emitter cannot erase the taper.
  const cuts=[0,1];
  for(const boundary of [nearWidth,farWidth]){
   const t=(boundary-start)/(end-start);
   if(t>0&&t<1)cuts.push(t);
  }
  const sections=cuts.sort((x,y)=>x-y).map(t=>({
   x:a.x*w+dx*t,y:a.y*h+dy*t,r:Math.max(farWidth,Math.min(nearWidth,start+(end-start)*t))
  }));
  c.save();c.globalCompositeOperation='screen';
  for(const [scale,alpha,color] of [[1,.17,b.color],[.66,.30,b.color],[.35,.53,b.color],[.15,.74,'#fff']]){
   c.fillStyle=color;c.globalAlpha=alpha;c.beginPath();
   for(const [i,s] of sections.entries()){
    const x=s.x+nx*s.r*scale,y=s.y+ny*s.r*scale;
    if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
   }
   for(let i=sections.length-1;i>=0;i--){const s=sections[i];c.lineTo(s.x-nx*s.r*scale,s.y-ny*s.r*scale)}
   c.closePath();c.fill();
  }
  c.restore();
 }
 drawCanvasPulse(b,a,z){
  const c=this.ctx,{width:w,height:h}=this.canvas;
  const x=a.x*w,y=a.y*h,u=z.x*w,v=z.y*h,span=Math.hypot(u-x,v-y);
  if(span<.5)return; // end-on, the tip alone carries the round
  const nx=(y-v)/span,ny=(u-x)/span;
  const radius=d=>clamp(b.width*h/(2*this.lens[1]*d),3.6,Math.max(5,h*.013));
  const tail=radius(a.z)*.47,head=radius(z.z);
  c.save();c.globalCompositeOperation='screen';
  const ramp=c.createLinearGradient(x,y,u,v);
  ramp.addColorStop(0,'transparent');ramp.addColorStop(.8,b.color);
  ramp.addColorStop(.94,'#fff');ramp.addColorStop(1,'transparent');
  c.fillStyle=ramp;
  for(const [scale,alpha] of [[.84,.12],[.48,.25],[.18,.95]]){
   const s=scale*tail,t=scale*head;
   c.globalAlpha=alpha;c.beginPath();c.moveTo(x-nx*s,y-ny*s);c.lineTo(x+nx*s,y+ny*s);
   c.lineTo(u+nx*t,v+ny*t);c.lineTo(u-nx*t,v-ny*t);c.closePath();c.fill();
  }
  c.restore();
 }
 drawBeams(){const gl=this.gl;if(!this.rays?.length)return;const rays=this.rays.map(b=>b.filament?b:this.clipBeam(b)).filter(Boolean);if(!rays.length)return;
  if(!gl){const c=this.ctx;for(const b of rays){const a=this.project(b.from),z=this.project(b.to);
   if(b.tractor){this.drawCanvasTractor(b,a,z);continue}
   if(b.pulse){this.drawCanvasPulse(b,a,z);continue}
   c.save();c.globalCompositeOperation='screen';c.strokeStyle=b.color;
   c.shadowColor=b.color;c.shadowBlur=8;c.lineWidth=Math.max(2,b.width*5);c.beginPath();c.moveTo(a.x*this.canvas.width,a.y*this.canvas.height);c.lineTo(z.x*this.canvas.width,z.y*this.canvas.height);c.stroke();c.restore()}return}
  const data=[];for(const b of rays){
   if(b.filament){
    const quad=tractorQuad(b,this.cam.eye,this.cam.basis[0]),tint=rgb(b.color);
    for(const i of [0,1,2,0,2,3])data.push(...quad[i],...tint,i+2);
    continue;
   }
   const axis=V.unit(V.sub(b.to,b.from)),view=V.unit(V.sub(this.cam.eye,V.mix(b.from,b.to,.5)));let side=V.cross(axis,view);if(V.len(side)<.001)side=this.cam.basis[0];side=V.unit(side);const ends=[b.from,b.to],colors=rgb(b.color),vertices=[];
   for(let i=0;i<2;i++){
    const height=Math.max(.1,this.project(ends[i]).z)*this.lens[1]*2;
    // A passing pulse near the eye must not grow into a solid slab.
    const px=height/this.canvas.height;
    const width=b.pulse?clamp(b.width,3.6*px,Math.max(5*px,height*.013)):Math.max(i===0&&b.waist?b.waist:b.width,2*px);
    // A tapered quad interpolates across its diagonal and pulls the
    // brightest pixels off-axis. Pin the centre of the beam at both ends.
    for(const sign of b.waist?[-1,0,1]:[-1,1])vertices.push([...V.add(ends[i],V.mul(side,width*sign)),...colors,b.pulse?-2-vertices.length:sign]);
   }
   const indices=b.waist?[0,1,3,3,1,4,1,2,4,4,2,5]:[0,1,2,2,1,3];
   for(const i of indices)data.push(...vertices[i]);
  }
  this.use(this.ray);gl.bindBuffer(gl.ARRAY_BUFFER,this.rayBuf);gl.bufferData(gl.ARRAY_BUFFER,relativeVertexBuffer(data,7,this.cam.eye),gl.DYNAMIC_DRAW);this.attr(this.ray,'aP',3,28,0);this.attr(this.ray,'aC',3,28,12);this.attr(this.ray,'aE',1,28,24);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,data.length/7);gl.depthMask(true);gl.disable(gl.BLEND);
 }
 drawJumpSpace(state){
  if(!state||state.opacity<=0)return false;
  if(state.surveyedTunnel||state.ordinaryHole){const frame=holeTunnelFrame(state);
   if(this.gl)drawHoleTunnelGL(this,state,frame);else drawHoleTunnelCanvas(this,state,frame);
   return true;
  }
  if(!this.gl){drawCanvasJumpTunnel(this.ctx,this.canvas.width,this.canvas.height,state);return true;}
  const gl=this.gl,p=this.tunnel,path='art/transit-filaments.webp',tex=this.tex(path);
  this.use(p);gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);this.attr(p,'uv',2,0,0);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex||this.white);
  gl.uniform1f(this.loc(p,'materialMix'),tex?Art.opacity(path):0);gl.uniform1f(this.loc(p,'phase'),state.phase);gl.uniform1f(this.loc(p,'opacity'),state.opacity);
  gl.uniform1f(this.loc(p,'hole'),state.hole?1:0);gl.uniform1f(this.loc(p,'aspect'),this.canvas.width/this.canvas.height);
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);return true;
 }
 beginForeground(){
  // Keep the camera and the background already painted on its canvas.
  this.particles=[];this.rays=[];this.jets=[];this.fields=[];this.cards=[];this.holeCloudQuads=[];this.holeActivationQuads=[];
  if(this.gl)this.use(this.geo);else this.faces=[];
 }
 field(f){
  const proj=this.project(f.pos);if(proj.z< -f.radius)return;
  if(this.gl)this.fields.push(f);else this.faces.push({field:f,proj});
 }
 drawFields(){
  if(!this.fields.length)return;
  const gl=this.gl,p=this.portal;this.use(p);gl.bindBuffer(gl.ARRAY_BUFFER,this.unit);this.attr(p,'uv',2,0,0);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  const material=this.fields.some(f=>f.kind==='gate'||f.kind==='hypergate'||f.kind==='cityDischarge'||f.kind==='folioCorona'||f.kind==='holeEye')?this.tex('art/transit-filaments.webp'):null;
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,material||this.white);
  gl.uniform1f(this.loc(p,'hasFilaments'),material?Art.opacity('art/transit-filaments.webp'):0);
  for(const f of this.fields){
   gl.uniform3fv(this.loc(p,'center'),f.pos);gl.uniform3fv(this.loc(p,'axisX'),V.mul(f.basis[0],f.radius));
   gl.uniform3fv(this.loc(p,'axisY'),V.mul(f.basis[1],f.radius));gl.uniform1f(this.loc(p,'phase'),f.phase);
   if(f.kind==='holeEye')gl.uniform3fv(this.loc(p,'eyeTint'),f.tint);
   gl.uniform1f(this.loc(p,'kind'),f.kind==='airlockRim'?6:f.kind==='folioCorona'?5:f.kind==='cityDischarge'?4:f.kind==='hypergate'?3:f.kind==='holeEye'?2:f.kind==='lane'?1:0);gl.uniform1f(this.loc(p,'charge'),f.charge);
   gl.drawArrays(gl.TRIANGLES,0,6);
  }
  gl.depthMask(true);gl.disable(gl.BLEND);
 }
 card(path,pos,width,angle=0,flip=1,intensity=1,additive=false,axes=null){
  const img=Art.image(path);if(!img)return false;const proj=this.project(pos);if(proj.z>0){const o={card:true,img,path,pos,proj,width,angle,flip,intensity,additive,axes};if(this.gl)this.cards.push(o);else this.faces.push(o)}return true
 }
 canvasMappedMaterial(path){
  const image=Art.image(path);if(!image)return null;
  this.mappedMaterials??=new WeakMap();
  let material=this.mappedMaterials.get(image);if(material)return material;
  // Small projected triangles use filtered albedo. Larger ones use the actual texture.
  const tile=orbitalTile(64,64),g=tile.getContext('2d',{willReadFrequently:true});
  g.drawImage(image,0,0,64,64);
  material={image,samples:g.getImageData(0,0,64,64).data,pattern:this.ctx.createPattern(image,'no-repeat')};
  this.mappedMaterials.set(image,material);return material;
 }
 paintCanvasMaterial(ctx,material,xy,uv,at,brightness,haze,lightInk){
  const dx1=xy[2]-xy[0],dy1=xy[3]-xy[1],dx2=xy[4]-xy[0],dy2=xy[5]-xy[1];
  if(material.levels){
   // Pixel area per tile, including the foreshortening at the horizon.
   const area=(uv[at+2]-uv[at])*(uv[at+5]-uv[at+1])-(uv[at+4]-uv[at])*(uv[at+3]-uv[at+1]);
   if(Math.abs(area)<1e-12)return;
   const pixels=Math.abs((dx1*dy2-dx2*dy1)/area);
   const side=2**clamp(Math.round(.5*Math.log2(pixels)),4,10);
   if(side<material.image.width){
    if(!material.levels[side]){
     // The mip will be sampled on both the main software surface and
     // the wall layer. Keep its immutable bitmap CPU-readable.
     const image=orbitalTile(side,side),g=image.getContext('2d',{willReadFrequently:true});
     g.imageSmoothingQuality='high';g.drawImage(material.image,0,0,side,side);
     material.levels[side]={image,pattern:orbitalTilePattern(ctx,image)};
    }
    material=material.levels[side];
   }
  }
  const {image,pattern}=material;
  const u0=uv[at]*image.width,v0=uv[at+1]*image.height;
  const u1=uv[at+2]*image.width-u0,v1=uv[at+3]*image.height-v0;
  const u2=uv[at+4]*image.width-u0,v2=uv[at+5]*image.height-v0,det=u1*v2-u2*v1;
  if(Math.abs(det)<.0001)return;
  const a=(dx1*v2-dx2*v1)/det,b=(dy1*v2-dy2*v1)/det,c=(dx2*u1-dx1*u2)/det,d=(dy2*u1-dy1*u2)/det;
  pattern.setTransform({a,b,c,d,e:xy[0]-a*u0-c*v0,f:xy[1]-b*u0-d*v0});
  ctx.fillStyle=pattern;ctx.fill();
  if(lightInk>=0){
   ctx.globalCompositeOperation='multiply';ctx.fillStyle='#'+lightInk.toString(16).padStart(6,'0');ctx.fill();ctx.globalCompositeOperation='source-over';
  }else if(brightness<.98){ctx.fillStyle='rgba(0,0,0,'+(1-brightness)+')';ctx.fill()}
  if(haze){ctx.fillStyle=haze;ctx.fill()}
 }
 drawCanvasMesh(o,body=null,assembly=null){
  const {obj,pos,scale,basis}=o,m=obj.m,ctx=this.ctx,w=this.canvas.width,h=this.canvas.height,near=.21;
  const chamber=o.mode===32,plated=(o.mode===7||o.mode===17)&&!!m.canvasTileScale;
  const panels=m.canvasDeckRuns?lensDeckUV(m):m.canvasPanelUV,cliff=o.mode===16&&!!m.canvasTileScale;
  const tiled=chamber||plated||!!panels||cliff,uv=panels||(tiled?coreMaterialUV(m):m.uv);
  const atlas=m.surfaceAtlas||o.texture,base=uv&&atlas?this.canvasMappedMaterial(atlas):null;
  let material=base;
  if(base&&(chamber||panels||cliff))material=base.tiled??={...base,pattern:ctx.createPattern(base.image,'repeat')};
  if(base&&m.canvasRepeat)material=base.courses??={...base,levels:{},pattern:ctx.createPattern(base.image,'repeat')};
  if(base&&plated){
   // A panel projects to roughly 15–40 pixels across the quay. Filter the
   // sheet once so rivets smaller than a pixel do not sparkle during lift.
   if(!base.plating){
    const image=orbitalTile(32,32),g=image.getContext('2d');
    g.imageSmoothingQuality='high';
    g.drawImage(base.image,0,0,32,32);
    base.plating={image,samples:base.samples,pattern:orbitalTilePattern(ctx,image)};
   }
   material=base.plating;
  }
  const lamps=chamber?this.systemLighting.lamps.map((lamp,i)=>{
   const delta=V.sub(lamp.pos,pos);
   return {pos:basis.map(axis=>V.dot(delta,axis)),radius2:lamp.range**2,atten:lamp.atten,color:this.systemLighting.colors[i]};
  }):null;
  // Transform directly from mesh space to camera space. Avoid constructing
  // world-space arrays for every vertex and reject back faces before projection.
  const relative=V.sub(pos,this.cam.eye),eye=basis.map((axis,i)=>-V.dot(relative,axis)/scale[i]);
  const offset=this.cam.basis.map(axis=>V.dot(relative,axis)),matrix=this.cam.basis.map(axis=>basis.map((b,i)=>V.dot(axis,b)*scale[i]));
  const lamp=o.mode===13?(o.color==='#ffffff'?[.1,.83,.54]:[-.90,.05,.44]):this.stellar?V.unit(V.sub(this.stellar.lightPos||this.stellar.pos,pos)):[-.52,.69,-.49];
  const flash=this.cam.blastLight;
  const flashLocal=flash&&o.mode===0?basis.map(axis=>V.dot(axis,V.sub(flash.pos,pos))):null;
  const lighting=o.lights;
  const insideChoir=this.stellar?.choir&&(o.mode===0||o.mode===3||o.mode===7);
  const cell=this.cam.cellLight;
  const bounce=insideChoir&&cell?cell.charge/(1+.0011*dist(cell.pos,pos)**2):0;
  const sourceAxes=lighting?.rays.map(ray=>basis.map((axis,i)=>V.dot(axis,ray.axis)/scale[i]));
  const light=basis.map((axis,i)=>V.dot(axis,lamp)/scale[i]),sx=w/(2*this.lens[0]),sy=h/(2*this.lens[1]);
  const fog=this.fog?.density?rgb(this.fog.color):null;
  let fogDistance=V.len(relative);
  if(fog&&this.fog.shelfWeather&&fogDistance>0){const change=shelfScatter(this.fog.shelfWeather,this.cam.eye,V.mul(relative,1/fogDistance),fogDistance);for(let k=0;k<3;k++)fog[k]=clamp(fog[k]*.65+change[k],0,1)}
  if(fog&&this.fog.sheet&&fogDistance>0)fogDistance=Math.min(fogDistance,dustColumn(this.fog,V.mul(relative,1/fogDistance)));
  if(fog&&this.fog.voidRadius&&fogDistance>0){
   const center=this.fog.voidOffset,along=V.dot(center,relative)/fogDistance;
   const disc=along*along+this.fog.voidRadius**2-V.dot(center,center);
   if(disc>0){const half=Math.sqrt(disc);fogDistance-=Math.max(0,Math.min(fogDistance,along+half)-Math.max(0,along-half))}
  }
  const visibility=fog?Math.exp(-this.fog.density*.65*fogDistance):1;
  const haze=fog&&visibility<.995?'rgba('+fog.map(v=>Math.round(v*255)).join(',')+','+(1-visibility)+')':null;
  // A distant hull can project thousands of triangles onto a handful of
  // pixels. Rasterize the same faces into a small tile and reuse it while
  // the camera-space hull, its lighting and its fog stay subpixel-stable.
  let bound=obj.radius*Math.max(...scale);
  if(assembly)for(const part of assembly)bound=Math.max(bound,dist(part.pos,pos)+part.obj.radius*Math.max(...part.scale));
  const depth=offset[2],focal=Math.max(sx,sy);
  const worldSize=bound/(depth-bound),offAxis=Math.max(Math.abs(offset[0]/depth),Math.abs(offset[1]/depth));
  const extent=depth>bound?worldSize*focal*(1+offAxis):Infinity;
  let wall;
  if(m.canvasSummit!=null&&!body&&!lighting&&material&&o.mode===8&&
     (o.opacity??1)===1&&o.revealZ==null&&eye[1]-m.canvasSummit>2000){
   // Maximum possible descent per unit of camera depth, at a corner
   // of the viewport. No visible piece can be nearer than this bound.
   const descent=(Math.abs(matrix[0][1])*this.lens[0]+Math.abs(matrix[1][1])*this.lens[1]-matrix[2][1])/scale[1]**2;
   if(descent>0){
    const nearest=(eye[1]-m.canvasSummit)/descent;
    const key=[w,h,sx,sy,...matrix.flat(),...light,...(fog||[])].join(',');
    const view={mesh:m,material,offset,nearest,w,h,sx,sy,key,visibility};
    const target=canvasWallView(this.wallView,view);
    // On turns or at cruise speed, draw directly. Only allocate a
    // separate pass when successive frames can actually share it.
    if(canvasWallView(this.lastWallPose,view))wall=view;
    this.lastWallPose=view;
    if(target){ctx.drawImage(this.wallView.image,...target);return false}
   }
  }
  // A long, oblique wall can hide its own glazing when sorted by face
  // centres. Keep the normal scene order and depth-test just this hull.
  if(m.canvasDepth&&extent>=50&&!body&&(!lighting||m.canvasLitHull&&assembly)&&(o.opacity??1)===1&&o.revealZ==null){
   const ratio=Math.min(1,1440/w,900/h),tw=Math.round(w*ratio),th=Math.round(h*ratio);
   if(!this.hullRaster||this.hullRaster.width!==tw||this.hullRaster.height!==th)this.hullRaster=new DeckRaster(tw,th);
   this.hullRaster.drawSolid(this,o,light,haze,extent,offset,assembly,lamp);
   return !!assembly;
  }
  if(assembly)return false;
  let tile=null,left=0,top=0,side=0,views=null,picture=null,viewKey=obj;
  // The second pass of a body only reaches meshes that are painted directly.
  if(body?.phase!==2&&o.mode!==15&&o.revealZ==null&&extent<50&&m.p.length>=540){
   const px=w*.5+sx*offset[0]/depth,py=h*.5-sy*offset[1]/depth;
   // A conservative world cull also admits rocks just outside the pane.
   // Keep the filter footprint and all partly visible silhouettes.
   if(px+extent+3<0||px-extent-3>w||py+extent+3<0||py-extent-3>h)return false;
   const owner=o.owner||obj;this.canvasMeshViews??=new WeakMap();
   views=this.canvasMeshViews.get(owner);
   if(!views){views=new Map();this.canvasMeshViews.set(owner,views)}
   // Four doors share a mesh but face different ways. Give repeated
   // parts of one body independent pictures so they don't evict one
   // another every frame. Depth order can change, so the usual pose,
   // lighting and footprint tests still apply to every slot.
   if(body){
    const counts=body.viewCounts??=new Map(),slot=counts.get(obj)||0;
    counts.set(obj,slot+1);
    if(slot>0&&slot<8){
     const slots=this.canvasViewSlots??=new WeakMap();
     let keys=slots.get(obj);
     if(!keys){keys=[];slots.set(obj,keys)}
     viewKey=keys[slot]??={};
    }
   }
   const factor=obj.radius*focal/depth;
   const shape=matrix.flat().map(v=>v*factor);
   shape.push(extent*offset[0]/depth,extent*offset[1]/depth);
   const direction=V.unit(eye);
   const beam=lighting?[...lighting.rays.flatMap((ray,i)=>[...sourceAxes[i],...ray.rgb]),...lighting.ambient,lighting.weight??1]:basis.map(axis=>V.dot(axis,lamp));
   const tint=o.mode+'/'+o.color+'/'+(fog?this.fog.color:'')+'/'+!!material+'/'+(o.finish||'')+'/'+!!lighting;
   const cached=views.get(viewKey);
   const footprint=canvasFootprint(matrix,offset,sx,sy,obj.radius);
   // Even a tiny target must reveal the correct face as it turns.
   if(cached&&cached.tint===tint&&Math.abs(cached.visibility-visibility)<.004&&
    direction.every((v,i)=>Math.abs(v-cached.direction[i])<.07)&&
    beam.length===cached.beam.length&&beam.every((v,i)=>Math.abs(v-cached.beam[i])<.013)){
    const same=shape.every((v,i)=>Math.abs(v-cached.shape[i])<.21);
    const turn=!same&&ctx.transform&&canvasReprojection(cached.footprint,footprint);
    if(same||turn){
     const entry=turn?[cached.image,cached.dx,cached.dy,depth,[...turn,px,py]]:[cached.image,px+cached.dx,py+cached.dy,depth];
     if(body)body.pictures.push(entry);else paintCanvasPicture(ctx,entry);
     return false;
    }
   }
   const pad=Math.ceil(extent)+2;left=Math.floor(px)-pad;top=Math.floor(py)-pad;side=2*pad+2;
   // The current picture can still be waiting in a joined body's draw
   // list. Take only surfaces retired after their final draw.
   tile=this.retiredTiles?.get(side)?.pop()??orbitalTile(side,side);
   picture={dx:left-px,dy:top-py,visibility,shape,beam,tint,footprint,direction};
  }
  // A mesh that shares its body with others is painted with them: the first
  // pass only settles the cached pictures, the second adds its triangles.
  if(body?.phase===1&&!tile)return true;
  const joined=body&&!tile,slot=joined?body.parts.length:0;
  const tint=o.mode===2?rgb(o.color):null,p=m.p,n=m.n,c=m.c,ring=o.mode===15||o.mode===29,reveal=o.revealZ!=null;
  // One record per visible triangle goes into shared typed arrays. A hull
  // facing the camera would otherwise allocate five arrays and an object per
  // triangle on every frame.
  const planes=ring?null:canvasFacingNormals(m),facing=planes||n,faceStride=planes?3:9;
  const faces=canvasFaces,count=p.length/9;
  if(!joined&&faces.depth.length<count)growCanvasFaces(count);
  const {xy,first,size,depth:depths,ink,textureAt,shade,styles,part}=faces;
  const ox=offset[0],oy=offset[1],oz=offset[2],[m00,m01,m02]=matrix[0],[m10,m11,m12]=matrix[1],[m20,m21,m22]=matrix[2];
  const halfW=w*.5,halfH=h*.5,inspection=(o.mode===22||o.mode===23)?.20+.42/(1+fogDistance*fogDistance*.00008):0;
  // For a distant opaque hull entirely ahead of the near plane the patch
  // renderer samples a fixed grid. Only skip work once the first 32 faces
  // have guaranteed the patch path. Small meshes still use native paths.
  const sampledTile=tile&&!material&&!ring&&depth-bound>near&&typeof ImageData!=='undefined';
  let total=joined?body.total:0,at=joined?body.at:0,positive=joined?body.positive:true;
  if(o.mode===0&&!material&&!lighting&&!reveal&&!o.bellSkips&&!this.apronProbe&&depth-bound>near){
   const end=projectCanvasMetal(o,facing,faceStride,eye,matrix,offset,light,sx,sy,w,h,tile,sampledTile,slot,fog,visibility,total,at);
   at+=6*(end-total);total=end;
  }else for(let i=0,j=0;i<p.length;i+=9,j+=faceStride){
   if(!ring&&facing[j]*(eye[0]-p[i])+facing[j+1]*(eye[1]-p[i+1])+facing[j+2]*(eye[2]-p[i+2])<0)continue;
   const nx=cliff?n[i]+n[i+3]+n[i+6]:n[i],ny=cliff?n[i+1]+n[i+4]+n[i+7]:n[i+1],nz=cliff?n[i+2]+n[i+5]+n[i+8]:n[i+2];
   let x=p[i],y=p[i+1],z=p[i+2];
   const ax=ox+m00*x+m01*y+m02*z,ay=oy+m10*x+m11*y+m12*z,az=oz+m20*x+m21*y+m22*z;
   x=p[i+3];y=p[i+4];z=p[i+5];
   const bx=ox+m00*x+m01*y+m02*z,by=oy+m10*x+m11*y+m12*z,bz=oz+m20*x+m21*y+m22*z;
   x=p[i+6];y=p[i+7];z=p[i+8];
   const cx=ox+m00*x+m01*y+m02*z,cy=oy+m10*x+m11*y+m12*z,cz=oz+m20*x+m21*y+m22*z;
   if(az<near&&bz<near&&cz<near)continue;
   let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,depth=0,points=3,clear;
   if(!reveal&&az>=near&&bz>=near&&cz>=near){
    // Whole triangle ahead of the near plane: project without building a polygon.
    const x0=halfW+ax*sx/az,y0=halfH-ay*sy/az,x1=halfW+bx*sx/bz,y1=halfH-by*sy/bz,x2=halfW+cx*sx/cz,y2=halfH-cy*sy/cz;
    minX=Math.min(x0,x1,x2);maxX=Math.max(x0,x1,x2);minY=Math.min(y0,y1,y2);maxY=Math.max(y0,y1,y2);
    if(sampledTile&&total>=32&&CanvasPatches.missesSamples(minX,maxX,minY,maxY))continue;
    if(!tile&&(maxX<0||minX>w||maxY<0||minY>h))continue;
    xy[at]=x0;xy[at+1]=y0;xy[at+2]=x1;xy[at+3]=y1;xy[at+4]=x2;xy[at+5]=y2;
    depth=(az+bz+cz)/3;clear=az>near+.01&&bz>near+.01&&cz>near+.01;
   }else{
    let polygon=[[ax,ay,az],[bx,by,bz],[cx,cy,cz]];
    if(reveal){
     const cuts=[i,i+3,i+6].map(j=>o.revealAxis?p[j]*o.revealAxis[0]+p[j+1]*o.revealAxis[1]+p[j+2]*o.revealAxis[2]:p[j+2]);
     polygon=this.clipFace(polygon,cuts,o.revealZ);
    }
    if(polygon.length<3)continue;
    if(polygon.some(v=>v[2]<near))polygon=this.clipFace(polygon,polygon.map(v=>v[2]),near);
    points=polygon.length;
    if(points<3)continue;
    for(let k=0;k<points;k++){const v=polygon[k],px=halfW+v[0]*sx/v[2],py=halfH-v[1]*sy/v[2];xy[at+2*k]=px;xy[at+2*k+1]=py;minX=Math.min(minX,px);maxX=Math.max(maxX,px);minY=Math.min(minY,py);maxY=Math.max(maxY,py);depth+=v[2]}
    if(!tile&&(maxX<0||minX>w||maxY<0||minY>h))continue;
    depth/=points;clear=polygon.every(v=>v[2]>near+.01);
   }
   const normalLength=Math.hypot(nx/scale[0],ny/scale[1],nz/scale[2])||1;
   const brightness=ring||o.mode===28?1:.38+inspection+.82*Math.max(0,(nx*light[0]+ny*light[1]+nz*light[2])/normalLength)+Math.max(0,m.e[i/3]||0);
   let redLight=brightness,greenLight=brightness,blueLight=brightness;
   if(o.mode===46){
    const glow=m.e[i/3]||0;
    const d=(nx*light[0]+ny*light[1]+nz*light[2])/normalLength;
    redLight=greenLight=blueLight=glow>.1?.59+.62*glow:.35+.63*Math.max(0,d);
   }else if(o.mode===45){
    const d=(-.39*nx/scale[0]+.68*ny/scale[1]-.79*nz/scale[2])/(1.112*normalLength);
    redLight=greenLight=blueLight=.33+.83*Math.max(0,d);
   }else if(o.mode===44){
    const facet=(.38*nx/scale[0]+.70*ny/scale[1]+.82*nz/scale[2])/(1.143*normalLength);
    redLight=greenLight=blueLight=.76+.56*Math.max(0,facet);
   }else if(lamps){
    const x=(p[i]+p[i+3]+p[i+6])*scale[0]/3,y=(p[i+1]+p[i+4]+p[i+7])*scale[1]/3,z=(p[i+2]+p[i+5]+p[i+8])*scale[2]/3;
    const dx=eye[0]-x,dy=eye[1]-y,dz=eye[2]-z,d2=dx*dx+dy*dy+dz*dz;
    const facing=Math.max(0,(nx*dx+ny*dy+nz*dz)/(normalLength*Math.sqrt(Math.max(.001,d2))));
    const beam=(.18+.82*facing)/(1+d2*.000012),emission=Math.max(0,m.e[i/3]||0);
    redLight=.22+1.9*beam+emission;greenLight=.31+1.62*beam+emission;blueLight=.37+1.36*beam+emission;
    for(const lamp of lamps){
     const dx=lamp.pos[0]-x,dy=lamp.pos[1]-y,dz=lamp.pos[2]-z,d2=dx*dx+dy*dy+dz*dz;
     if(d2>lamp.radius2||d2<1e-8)continue;
     const incidence=Math.max(0,nx*dx/scale[0]+ny*dy/scale[1]+nz*dz/scale[2]);
     const k=(.22+2.75*incidence/(normalLength*Math.sqrt(d2)))/(1+lamp.atten*d2);
     redLight+=lamp.color[0]*k;greenLight+=lamp.color[1]*k;blueLight+=lamp.color[2]*k;
    }
   }else if(lighting){
    const emission=Math.max(0,m.e[i/3]||0);
    redLight=lighting.ambient[0]+emission;greenLight=lighting.ambient[1]+emission;blueLight=lighting.ambient[2]+emission;
    for(let j=0;j<sourceAxes.length;j++){
     const axis=sourceAxes[j],rgb=lighting.rays[j].rgb;
     const diffuse=Math.max(0,(nx*axis[0]+ny*axis[1]+nz*axis[2])/normalLength);
     redLight+=diffuse*rgb[0];greenLight+=diffuse*rgb[1];blueLight+=diffuse*rgb[2];
    }
    if(lighting.weight<1){
     redLight=brightness+(redLight-brightness)*lighting.weight;
     greenLight=brightness+(greenLight-brightness)*lighting.weight;
     blueLight=brightness+(blueLight-brightness)*lighting.weight;
    }
   }
   // The sunset sample is linear irradiance. Convert to display intensity
   // before multiplying the painted metal and keep luminous glass clear.
   if(plated&&lighting){
    redLight=redLight**(1/2.2);greenLight=greenLight**(1/2.2);blueLight=blueLight**(1/2.2);
   }
   if(insideChoir){
    redLight+=.18+.27*bounce;greenLight+=.20+.11*bounce;blueLight+=.24+.40*bounce;
   }
   if(flashLocal){
    const k=blastOnTriangle(flashLocal,flash.reach,p,i,scale,nx,ny,nz);
    redLight+=k*2.3;greenLight+=k*.91;blueLight+=k*.23;
   }
   if(o.bellSkips&&Math.abs(p[i])>1.4&&p[i+1]<.1){
    const k=p[i]<0?0:2;
    const dx=Math.max(0,Math.abs(Math.abs((p[i]+p[i+3]+p[i+6])/3)-1.655)-.078);
    const dz=Math.max(0,Math.abs((p[i+2]+p[i+5]+p[i+8])/3-o.bellSkips[k])-.070);
    const shade=1-.65*Math.exp(-8*Math.max(0,o.bellSkips[k+1]-.12-p[i+1])-55*(dx*dx+dz*dz));
    redLight*=shade;greenLight*=shade;blueLight*=shade;
   }
   let red=clamp((tint?tint[0]:c[i])*redLight,0,1),green=clamp((tint?tint[1]:c[i+1])*greenLight,0,1),blue=clamp((tint?tint[2]:c[i+2])*blueLight,0,1);
   if(this.apronProbe&&o.mode===0&&(m.e[i/3]===-1||m.e[i/3]===-1.25)){
    // Capture the offset only for reflective glass. Capturing the loop
    // counter in either callback creates a scope for every triangle.
    const start=i;
    const localNormal=[0,1,2].map(k=>(n[start+k]+n[start+3+k]+n[start+6+k])/scale[k]);
    const normal=worldWeaponAxis(localNormal,basis);
    const center=[0,1,2].map(k=>scale[k]*(p[start+k]+p[start+3+k]+p[start+6+k])/3);
    const view=V.unit(V.sub(this.cam.eye,mountToWorld(center,pos,basis,1))),nv=clamp(V.dot(view,normal),0,1);
    const ray=V.sub(V.mul(normal,2*nv),view),probe=this.apronProbe;
    const u=Math.atan2(ray[0],ray[2])/(Math.PI*2)+.5,v=.5-Math.asin(clamp(ray[1],-1,1))/Math.PI;
    const at=4*(Math.min(probe.h-1,Math.floor(v*probe.h))*probe.w+Math.floor(u*probe.w)%probe.w);
    const reflectance=.29+.85*(1-nv)**3;
    const glass=(base,k)=>Math.min(1,(base**2.2+reflectance*(probe.pixels[at+k]/255)**2.2)**(1/2.2));
    red=glass(red,0);green=glass(green,1);blue=glass(blue,2);
   }
   if(m.hollisHull&&o.mode===0&&m.e[i/3]===-1&&!this.apronProbe){
    // Canvas has no fragment normal. Use the mean normal of each pane
    // and reflect the actual eye position through it, in hull space.
    const ax=n[i]+n[i+3]+n[i+6],ay=n[i+1]+n[i+4]+n[i+7],az=n[i+2]+n[i+5]+n[i+8];
    const x=eye[0]-(p[i]+p[i+3]+p[i+6])/3;
    const y=eye[1]-(p[i+1]+p[i+4]+p[i+7])/3;
    const z=eye[2]-(p[i+2]+p[i+5]+p[i+8])/3;
    const k=2*(ax*x+ay*y+az*z)/Math.max(.00001,ax*ax+ay*ay+az*az);
    const glint=clamp((-.26*(k*ax-x)+.94*(k*ay-y)-.27*(k*az-z))/(1.013*Math.hypot(x,y,z)||1),0,1)**14;
    red=Math.min(1,.055+red+.27*glint);
    green=Math.min(1,.11+green+.54*glint);
    blue=Math.min(1,.17+blue+.61*glint);
   }
   const tag=o.finish&&m.wearFaces?.[i/9];
   if(tag){
    const tone=hullFinishTones[hullPlateTone(tag,o.finish)];
    red=clamp(c[i]*tone[0]*redLight,0,1);green=clamp(c[i+1]*tone[1]*greenLight,0,1);blue=clamp(c[i+2]*tone[2]*blueLight,0,1);
   }
   if(o.mode===10&&!lighting){const lit=brightness-.38;red=clamp(c[i]*canvasIce.albedo[0]*(canvasIce.ambient[0]+lit),0,1);green=clamp(c[i+1]*canvasIce.albedo[1]*(canvasIce.ambient[1]+lit),0,1);blue=clamp(c[i+2]*canvasIce.albedo[2]*(canvasIce.ambient[2]+lit),0,1)}
   // A barrel has a mapped prefix only. Its lamps and the surrounding
   // habitation decks keep their own colours and emissive values.
   const uvAt=i/3*2,mapped=material&&uvAt+5<uv.length&&(!plated||!m.e[i/3])&&uv[uvAt]>=0&&uv[uvAt+2]>=0&&uv[uvAt+4]>=0;
   let sampledAlpha=1;
   faces.lightInk[total]=-1;
   if(mapped){
    let u=(uv[uvAt]+uv[uvAt+2]+uv[uvAt+4])/3,v=(uv[uvAt+1]+uv[uvAt+3]+uv[uvAt+5])/3;
    if(m.canvasRepeat){u-=Math.floor(u);v-=Math.floor(v)}
    if(tiled){
     u-=Math.floor(u);v-=Math.floor(v);
     if(cliff){
      const gain=2.3/3;
      // Cool fill on the unlit side of the terrace, as in mode 16.
      redLight=(redLight+.038)*gain*(c[i]+c[i+3]+c[i+6]);
      greenLight=(greenLight+.038)*gain*(c[i+1]+c[i+4]+c[i+7]);
      blueLight=(blueLight+.050)*gain*(c[i+2]+c[i+5]+c[i+8]);
     }else{
      const gain=plated?2.2:1.9;
      redLight*=gain*c[i];greenLight*=gain*c[i+1];blueLight*=gain*c[i+2];
     }
    }
    const index=4*(clamp(Math.floor(64*v),0,63)*64+clamp(Math.floor(64*u),0,63));
    red=clamp(material.samples[index]*redLight/255,0,1);green=clamp(material.samples[index+1]*greenLight/255,0,1);blue=clamp(material.samples[index+2]*blueLight/255,0,1);
    sampledAlpha=material.samples[index+3]/255;
    if(lighting||tiled)faces.lightInk[total]=Math.min(255,Math.round(255*redLight))<<16|Math.min(255,Math.round(255*greenLight))<<8|Math.min(255,Math.round(255*blueLight));
   }
   if(o.mode===10&&o.color==='#a5ccff'){
    red=Math.min(1,red+.12*c[i]);green=Math.min(1,green+.22*c[i+1]);blue=Math.min(1,blue+.34*c[i+2]);
   }
   if(o.mode===13&&mapped){
    const cut=-(m.e[i/3]+m.e[i/3+1]+m.e[i/3+2])/3;
    const shade=1-cut*(o.color==='#ffffff'?.72:.96);
    red*=shade;green*=shade;blue*=shade;
   }
   if(o.mode===12){
    // The canyon is a single mesh spanning the whole valley. Evaluate
    // dusk and dust per face so the far wall recedes as the flight turns.
    const range=Math.max(0,depth),far=smoothStep(clamp((range-200)/1130,0,1));
    const veil=(1-Math.exp(-.00164*range))*.88;
    const sun=Math.max(0,(-2*nx+ny+1.25*nz)/(2.56*normalLength*scale[0]));
    const value=.46+.14*ny/(normalLength*scale[1])+.61*sun;
    const iron=.64+(c[i]-.68)*.56;
    red=(iron*value+.055)*(1-veil)+(.98-.30*far)*veil;
    green=(iron*.62*value+.04)*(1-veil)+(.68-.21*far)*veil;
    blue=(iron*.48*value+.06)*(1-veil)+(.53-.05*far)*veil;
   }
   if(fog){
    const transmittance=o.mode===10&&o.color==='#a5ccff'?Math.pow(visibility,.39):o.mode===32?Math.exp(-this.fog.density*.65*Math.max(0,depth)):visibility;
    red=fog[0]+(red-fog[0])*transmittance;green=fog[1]+(green-fog[1])*transmittance;blue=fog[2]+(blue-fog[2])*transmittance;
   }
   red=Math.round(red*255);green=Math.round(green*255);blue=Math.round(blue*255);
   first[total]=at;size[total]=points;depths[total]=depth;shade[total]=brightness;part[total]=slot;
   textureAt[total]=mapped&&visibility>.04&&points===3&&clear&&(maxX-minX)*(maxY-minY)>45?uvAt:-1;
   // A packed colour is only usable for whole channel values; anything else keeps the text form.
   if(ring||!(red>=0&&red<=255&&green>=0&&green<=255&&blue>=0&&blue<=255)){
    const alpha=o.mode===29?(mapped?(textureAt[total]>=0?0:sampledAlpha):(m.e[i/3]+m.e[i/3+1]+m.e[i/3+2])/3):.12+.42*c[i];
    ink[total]=-1;styles[total]=ring?'rgba('+red+','+green+','+blue+','+alpha+')':'rgb('+red+','+green+','+blue+')';
   }
   else ink[total]=red<<16|green<<8|blue;
   if(!(depth>0))positive=false;
   at+=2*points;total++;
  }
  if(joined){
   body.total=total;body.at=at;body.positive=positive;
   const rockTile=cliff&&material&&!haze&&o.texture==='art/material-rock.webp'?
    CanvasPatches.rockTexture(material):null;
   body.parts.push({material,uv,haze,pointFog:chamber&&fog,rockTile});return false;
  }
  if(wall){
   const prev=this.wallView;
   if(prev?.w===w&&prev.h===h)wall.image=prev.image;
   else{
    wall.image=document.createElement('canvas');
    wall.image.width=w;wall.image.height=h;
   }
   // This is a write-only pattern layer. Forcing CPU readback here
   // stalls on each accelerated texture used by the tiled surface.
   const layer=wall.image.getContext('2d');
   layer.clearRect(0,0,w,h);
   this.paintCanvasFaces(layer,total,sortCanvasFaces(total,positive),[{material,uv,haze}],null);
   this.wallView=wall;
   ctx.drawImage(wall.image,0,0);
   return false;
  }
  const paint=tile?tile.getContext('2d',{willReadFrequently:true}):ctx;
  const order=sortCanvasFaces(total,positive);
  // The same four-sample raster works for distant metalwork with opaque
  // face colours. Preserve projected textures and translucent paths.
  let patch=tile&&total>=32&&typeof ImageData!=='undefined';
  if(patch)for(let i=0;i<total;i++)if(size[i]!==3||ink[i]<0||textureAt[i]>=0){patch=false;break}
  if(patch){
   (this.patches??=new CanvasPatches()).paint(paint,order,0,total,left,top,side,side,true);
  }else if(!tile&&o.mode===17&&total>=1500&&typeof ImageData!=='undefined'&&
    (this.patches??=new CanvasPatches()).opaque(paint,order,0,total)===total){
   // Distant trusses can otherwise require thousands of path fills per frame.
   return false;
  }else{
   if(tile){paint.setTransform(1,0,0,1,-left,-top);paint.clearRect(left,top,side,side)}
   this.paintCanvasFaces(paint,total,order,[{material,uv,haze,pointFog:chamber&&fog}],null);
  }
  if(tile){
   picture.image=tile;
   // Two fittings of one body can share a mesh and so a picture slot: a
   // replaced picture may still be waiting in the body's list to be drawn.
   const old=views.get(viewKey);
   if(old){if(body)body.stale.push(old.image);else this.retireCanvasTile(old.image)}
   views.set(viewKey,picture);
   if(body)body.pictures.push([picture.image,left,top,depth]);else ctx.drawImage(picture.image,left,top);
  }
  return false;
 }
 retireCanvasTile(tile){
  // Squares range from 6 to 106 pixels. Limit each size to 24 tiles
  // and 64k pixels, regardless of the number of ships in a formation.
  const pools=this.retiredTiles??=new Map(),side=tile.width;
  if(!pools.has(side))pools.set(side,[]);
  const pool=pools.get(side);
  if(pool.length<24&&(pool.length+1)*side*side<=65536)pool.push(tile);
 }
 paintCanvasFaces(paint,total,order,parts,pictures){
  const {xy,first,size,ink,textureAt,shade,styles,part}=canvasFaces;
  const dense=pictures&&total>3500&&typeof ImageData!=='undefined';
  const cliff=dense&&parts.some(p=>p.rockTile);
  // Consecutive triangles often share a colour: the style is only set when it changes.
  let inked=-1;
  for(let k=0;k<total;k++){
   if(dense&&(!k||size[order[k-1]]===0)){
    const patches=this.patches??=new CanvasPatches();
    const end=cliff?patches.opaque(paint,order,k,total,parts):patches.batch(paint,order,k,total);
    if(end>k){k=end-1;continue}
   }
   const t=order[k],from=first[t],to=from+2*size[t],colour=ink[t];
   if(to===from){
    const picture=pictures[from];
    if(picture.card)this.drawCanvasCard(picture);else paintCanvasPicture(paint,picture);
    continue;
   }
   if(colour<0){paint.fillStyle=styles[t];inked=-1}
   else if(colour!==inked){paint.fillStyle=canvasInk(colour);inked=colour}
   paint.beginPath();paint.moveTo(xy[from],xy[from+1]);for(let j=from+2;j<to;j+=2)paint.lineTo(xy[j],xy[j+1]);paint.closePath();paint.fill();
   if(textureAt[t]>=0){
    const mesh=parts[part[t]],haze=mesh.pointFog?'rgba('+mesh.pointFog.map(v=>Math.round(v*255)).join(',')+','+(1-Math.exp(-this.fog.density*.65*Math.max(0,canvasFaces.depth[t])))+')':mesh.haze;
    this.paintCanvasMaterial(paint,mesh.material,[xy[from],xy[from+1],xy[from+2],xy[from+3],xy[from+4],xy[from+5]],mesh.uv,textureAt[t],shade[t],haze,canvasFaces.lightInk[t]);inked=-1;
   }
  }
 }
 // The hull, fittings and turrets of one body overlap in depth, so no order of
 // whole meshes is right: a gun under a wing is nearer the camera than the
 // hull's centre and yet behind the wing. Their triangles are painted as one
 // far-to-near list. A fitting small enough for a cached picture joins the
 // list as a single item at its own depth.
 drawCanvasBody(members){
  // A transport's fittings must share the door skins' depth test. Drawing
  // the emblem or equipment separately would show the far side through it.
  const hull=members.find(o=>o.obj?.m.canvasAssembly);
  if(hull&&members.every(o=>o.obj&&(!o.lights||hull.obj.m.canvasLitHull&&(o.mode===0||o.mode===7)&&(o.lights.weight??1)===1)&&o.revealZ==null&&(o.opacity??1)===1)
     &&this.drawCanvasMesh(hull,null,members))return;
  const body={phase:1,total:0,at:0,positive:true,pictures:[],parts:[],stale:[]},direct=[];let count=0;
  for(const o of members){
   if(o.card)body.pictures.push(o);
   else if(this.drawCanvasMesh(o,body)){direct.push(o);count+=o.obj.m.p.length/9}
  }
  const faces=canvasFaces,room=count+body.pictures.length;
  if(faces.depth.length<room)growCanvasFaces(room);
  body.phase=2;for(const o of direct)this.drawCanvasMesh(o,body);
  let total=body.total,positive=body.positive;
  for(let i=0;i<body.pictures.length;i++){
   const picture=body.pictures[i],depth=picture.card?picture.proj.z:picture[3];
   faces.first[total]=i;faces.size[total]=0;faces.depth[total]=depth;if(!(depth>0))positive=false;total++;
  }
  this.paintCanvasFaces(this.ctx,total,sortCanvasFaces(total,positive),body.parts,body.pictures);
  for(const image of body.stale)this.retireCanvasTile(image);
 }
 // Meshes queued for one world object and centred inside its largest mesh are
 // painted together, at that mesh's place in the far-to-near order.
 groupCanvasBodies(){
  const bodies=new Map();
  for(const o of this.faces){
   if(!o.owner||(!o.obj&&!o.card)||o.mode===1||o.opacity<1)continue;
   const list=bodies.get(o.owner);if(list)list.push(o);else bodies.set(o.owner,[o]);
  }
  for(const list of bodies.values()){
   if(list.length<2)continue;
   let lead,reach=-1;
   for(const o of list)if(o.obj){const size=o.obj.radius*Math.max(...o.scale);if(size>reach){reach=size;lead=o}}
   if(!lead)continue;
   // A field of rocks or a row of lane rings is one object too, but its
   // meshes stand apart and keep their own places in the order.
   const close=list.filter(o=>o===lead||dist(o.pos,lead.pos)<=reach);
   if(close.length<2)continue;
   for(const o of close){if(o===lead)o.body=close;else o.joined=true}
  }
 }
 drawCanvasCard(o,deck=null){
  if(o.filament){drawCanvasFilament(this,o);return}
  if(o.holeCloud)return paintCanvasHoleCloud(this,o);
  if(o.proj.z<=.15||o.intensity<=0)return;
  const g=this.ctx,w=this.canvas.width,h=this.canvas.height,cx=o.proj.x*w,cy=o.proj.y*h;
  const dw=o.width*h/(2*this.lens[1]*o.proj.z),dh=dw*o.img.height/o.img.width;
  const cs=Math.abs(Math.cos(o.angle)),sn=Math.abs(Math.sin(o.angle)),rx=(dw*cs+dh*sn)*.5,ry=(dh*cs+dw*sn)*.5;
  if(dw<.5||cx+rx<=0||cx-rx>=w||cy+ry<=0||cy-ry>=h)return;
  g.save();
  if(deck){
   const sx=w/deck.width,sy=h/deck.height,front=1/o.proj.z;
   const left=Math.max(0,Math.floor((cx-rx)/sx)),right=Math.min(deck.width,Math.ceil((cx+rx)/sx));
   const top=Math.max(0,Math.floor((cy-ry)/sy)),bottom=Math.min(deck.height,Math.ceil((cy+ry)/sy));
   // Keep smoke visible through a torn truss and behind a nearer pressure
   // wall even when both overlap the same card. Clip its actual pixel rows.
   g.beginPath();
   for(let y=top;y<bottom;y++){
    let start=left;
    for(let x=left;x<=right;x++){
     if(x<right&&deck.depth[y*deck.width+x]<=front)continue;
     if(x>start)g.rect(start*sx,y*sy,(x-start)*sx,sy);
     start=x+1;
    }
   }
   g.clip();
  }
  g.translate(cx,cy);
  if(o.axes){
   const [x,y]=o.axes,[right,up]=this.cam.basis;
   g.transform(V.dot(x,right),-V.dot(x,up),-V.dot(y,right),V.dot(y,up),0,0);
  }
  g.rotate(-o.angle);g.scale(o.flip,1);
  if(o.additive)g.globalCompositeOperation=o.additive==='lighter'?'lighter':'screen';
  g.globalAlpha=clamp(o.intensity,0,1);
  if(o.riftTile!=null){
   const side=o.img.width/8;
   g.drawImage(o.img,(o.riftTile%8)*side,Math.floor(o.riftTile/8)*side,side,side,-dw/2,-dh/2,dw,dh);
  }else g.drawImage(o.img,-dw/2,-dh/2,dw,dh);
  g.restore();
 }
 drawCanvasGlows(opaqueDepth=null){
  if(!this.particles.length)return;
  const w=this.canvas.width,h=this.canvas.height;
  const g=this.ctx;g.save();g.globalCompositeOperation='screen';
  for(let i=0;i<this.particles.length;i+=7){
   const p=this.project(this.particles.slice(i,i+3));if(p.z<=0)continue;
   if(opaqueDepth&&p.x>=0&&p.x<1&&p.y>=0&&p.y<1){
    const at=Math.floor(p.y*opaqueDepth.height)*opaqueDepth.width+Math.floor(p.x*opaqueDepth.width);
    if(opaqueDepth.depth[at]>1/Math.max(.01,p.z-.025))continue;
   }
   const size=clamp(this.particles[i+6]*h/(2*p.z),1.5,160),x=p.x*w-size/2,y=p.y*h-size/2;
   if(x+size<=0||x>=w||y+size<=0||y>=h)continue;
   if(this.canvasShutters){
    // Canvas flight paints glows last. Test the actual leaves drawn this
    // frame so the widening aperture still admits exterior beacons.
    const eye=this.cam.eye,ray=V.sub(this.particles.slice(i,i+3),eye),length=V.len(ray);
    const axis=V.unit(ray);
    if(this.canvasShutters.some(({mesh,pos,basis,scale})=>
      orientedMeshContact(mesh,pos,basis,scale,eye,axis,length-.005)))continue;
   }
   g.drawImage(Art.glow(this.particles.slice(i+3,i+6)),x,y,size,size);
  }
  g.restore();
 }
 finish(opaqueDeck=false){const gl=this.gl;
 if(!gl)this.canvasDrawn=true;
 if(!gl&&opaqueDeck){
  const maxWidth=this.cam.closeupDetail?1920:960,maxHeight=this.cam.closeupDetail?1080:720;
  const ratio=this.cam.closeupDetail&&(this.nativePixels||this.displayCloseup)?1:Math.min(1,maxWidth/this.canvas.width,maxHeight/this.canvas.height);
  const w=Math.max(1,Math.round(this.canvas.width*ratio)),h=Math.max(1,Math.round(this.canvas.height*ratio));
  if(!this.deckRaster||this.deckRaster.width!==w||this.deckRaster.height!==h)this.deckRaster=new DeckRaster(w,h);
  this.deckRaster.draw(this);
  for(let i=this.faces.length-1;i>=0;i--)if(this.faces[i].card)this.drawCanvasCard(this.faces[i],this.deckRaster);
  this.drawCanvasGlows(this.deckRaster);this.drawBeams();return;
 }
 if(!gl){this.faces.sort((a,b)=>b.proj.z-a.proj.z);this.groupCanvasBodies();for(let o of this.faces){if(o.riftBand){paintRiftBandPanel(this,o);continue}if(o.jet){drawCanvasDriveJet(this,o.jet);continue}if(o.field){drawCanvasField(this,o.field);continue}if(o.proj.z<.2&&o.card&&!o.holeCloud)continue;
  if(o.joined)continue;
  if(o.card){this.drawCanvasCard(o);continue}
  if(o.mode===1){drawCanvasGlobe(this,o);continue}
  if(o.opacity<1){this.ctx.save();this.ctx.globalAlpha=o.opacity;this.drawCanvasMesh(o);this.ctx.restore();continue}
  if(o.body)this.drawCanvasBody(o.body);else this.drawCanvasMesh(o)}
  this.drawCanvasGlows();this.drawBeams();return}
  if(this.distantMines?.length)drawDistantFrostlineMines(this);
  if(this.ringMeshes?.length){
   const rings=this.ringMeshes;this.ringMeshes=null;this.use(this.geo);
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   if(rings.length>1)rings.sort((a,b)=>this.project(b[2]).z-this.project(a[2]).z);
   for(const args of rings)this.mesh(...args);
   gl.depthMask(true);gl.disable(gl.BLEND);
  }
  if(this.riftBands?.length)paintRift5Layers(this);
  if(this.riftBatch?.length)paintRiftCardBatch(this);
  this.drawFields();
  if(this.holeCloudQuads?.length)paintHoleCloudQuads(this);
  if(this.holeActivationQuads?.length)paintHoleActivationQuads(this);
  drawDriveJets(this);
  if(this.cards.length){
   const bill=this.bill;this.use(bill);gl.bindBuffer(gl.ARRAY_BUFFER,this.unit);this.attr(bill,'uv',2,0,0);
   gl.enable(gl.BLEND);gl.depthMask(false);let basis=null;
   this.cards.sort((a,b)=>b.proj.z-a.proj.z);
   for(const q of this.cards){
    const texture=this.tex(q.path);if(!texture)continue;
    const axes=q.axes||this.cam.basis;
    if(axes!==basis){gl.uniform3fv(this.loc(bill,'cardRight'),axes[0]);gl.uniform3fv(this.loc(bill,'cardUp'),axes[1]);basis=axes}
    gl.blendFunc(gl.SRC_ALPHA,q.additive?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.uniform3fv(this.loc(bill,'wp'),V.sub(q.pos,this.cam.eye));gl.uniform2fv(this.loc(bill,'extent'),[q.width*.5,q.width*.5*q.img.height/q.img.width]);
    gl.uniform2fv(this.loc(bill,'rotation'),[Math.cos(q.angle),Math.sin(q.angle)]);gl.uniform1f(this.loc(bill,'flip'),q.flip);
    gl.uniform1f(this.loc(bill,'intensity'),q.intensity);gl.drawArrays(gl.TRIANGLES,0,6);
   }
   gl.depthMask(true);gl.disable(gl.BLEND);
  }
  this.drawBeams();
  if(!this.particles.length)return;this.use(this.fx);gl.bindBuffer(gl.ARRAY_BUFFER,this.fxBuf);gl.bufferData(gl.ARRAY_BUFFER,relativeVertexBuffer(this.particles,7,this.cam.eye),gl.DYNAMIC_DRAW);this.attr(this.fx,'aP',3,28,0);this.attr(this.fx,'aC',3,28,12);this.attr(this.fx,'aE',1,28,24);gl.uniform1f(this.loc(this.fx,'px'),this.canvas.height/(2*this.lens[1]));gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);gl.drawArrays(gl.POINTS,0,this.particles.length/7);gl.depthMask(true);gl.disable(gl.BLEND)
 }
 presentCanvasFrame(wait){
  // Some Canvas backends defer rasterizing a dense scene until presentation.
  // Resolve the finished pixels only after repeated stalls between visible frames.
  if(!document.hidden&&wait>160&&wait<3000)this.lateCanvasFrames=(this.lateCanvasFrames||0)+1;
  else this.lateCanvasFrames=0;
  if(this.lateCanvasFrames>=2)this.resolveCanvas=true;
  if(this.resolveCanvas&&!this.canvasReadBlocked){
   try{this.ctx.getImageData(0,0,1,1)}catch(err){
    if(err.name!=='SecurityError')throw err;
    this.canvasReadBlocked=true;
   }
  }
  this.canvasFrameEnd=performance.now();
 }
 clearMeshes(){if(this.gl)for(const v of this.cache.values())if(v.buf)this.gl.deleteBuffer(v.buf);this.cache.clear()}
}
