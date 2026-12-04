'use strict';

// A periodic cloud volume shared by WebGL and Canvas. Thirty 150 m puffs
// occupy a tile the volume of the chart's 400 m neighbourhood.
const gloamingTile=640,gloamingSide=32,gloamingStride=gloamingSide+2;
const nebulaVolumes=new Map();
function shelfVolume(walker=false){
 if(nebulaVolumes.has(walker))return nebulaVolumes.get(walker);
 const n=gloamingSide,values=new Uint8Array(n*n*n),rand=seeded(walker?'Saffron Bank clouds':'Gloaming Shelf clouds');
 const centers=Array.from({length:walker?10:30},()=>[rand()*n,rand()*n,rand()*n,.6+.4*rand()]);
 const radius=walker?100*n/480:150*n/gloamingTile,mist=new Float64Array(values.length);
 for(const [cx,cy,cz,gain] of centers){
  for(let z=Math.ceil(cz-radius);z<=cz+radius;z++)for(let y=Math.ceil(cy-radius);y<=cy+radius;y++){
   const yz=(y-cy)**2+(z-cz)**2;if(yz>=radius*radius)continue;
   const span=Math.sqrt(radius*radius-yz),row=((z&31)*n+(y&31))*n;
   for(let x=Math.ceil(cx-span);x<=cx+span;x++){
    const q=1-((x-cx)**2+yz)/(radius*radius);
    mist[row+(x&31)]+=gain*q*q*(3-2*q);
   }
  }
 }
 for(let i=0;i<values.length;i++)values[i]=Math.round(255*(1-Math.exp(-mist[i])));
 // A one-texel gutter around each slice preserves interpolation across seams.
 const stride=gloamingStride,width=stride*8,height=stride*4,atlas=new Uint8Array(width*height);
 for(let z=0;z<n;z++)for(let y=-1;y<=n;y++)for(let x=-1;x<=n;x++){
  const u=(z%8)*stride+x+1,v=Math.floor(z/8)*stride+y+1;
  atlas[v*width+u]=values[(z*n+(y+n)%n)*n+(x+n)%n];
 }
 const volume={values,atlas,width,height};nebulaVolumes.set(walker,volume);return volume;
}
function shelfDensity(x,y,z,walker=false){
 const n=gloamingSide,s=n/(walker?480:gloamingTile),values=shelfVolume(walker).values;
 x*=s;y*=s;z*=s;
 const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),fx=x-ix,fy=y-iy,fz=z-iz;
 function slice(k){
  const row=((k&31)*n+(iy&31))*n,next=((k&31)*n+((iy+1)&31))*n,a=ix&31,b=(ix+1)&31;
  return (1-fy)*(values[row+a]*(1-fx)+values[row+b]*fx)+fy*(values[next+a]*(1-fx)+values[next+b]*fx);
 }
 return (slice(iz)*(1-fz)+slice(iz+1)*fz)/255;
}
function shelfPulse(t,period,length){
 const phase=(t%period)/length;
 return phase<1?Math.sin(Math.PI*phase)**2:0;
}
function shelfWeather(t,strength,walker=false){
 // Different banks light up successively. The cockpit itself stays dark.
 const spread=t=>{const a=t*2.399,b=Math.sin(t*1.73)*.72,r=Math.sqrt(1-b*b);return [r*Math.sin(a),b,r*Math.cos(a)]};
 if(walker){
  const flash=.095*shelfPulse(t,2.55,.55)+.032*shelfPulse(t+.29,2.55,.55);
  const violet=.13*shelfPulse(t,20.5,.5);
  return {walker:true,axis:spread(Math.floor(t/2.55)+4),power:(flash+violet)*strength,strength,drift:t%480,
   flashColor:violet>flash?[.52,.20,.68]:[1,.59,.045]};
 }
 const cycle=Math.floor(t/.6),axis=spread(cycle+1);
 const front=.085*shelfPulse(t,.6,.2),back=.032*shelfPulse(t+.27,.9,.2),puff=.11*shelfPulse(t,4.3,.3);
 return {axis,power:(front+back+puff)*strength,strength,drift:t*2%gloamingTile};
}
const gloamingGL=`
 uniform sampler2D shelfAtlas;
 uniform vec4 shelfFlash;
 uniform vec3 shelfAir;
 uniform vec3 shelfFlashColor;
 float shelfSlice(vec2 xy,float z){
  vec2 cell=vec2(mod(z,8.),floor(z/8.));
  return texture2D(shelfAtlas,(cell*34.+xy+1.5)/vec2(272.,136.)).r;
 }
 float shelfSample(vec3 at){
  vec3 cell=fract(at/mix(640.,480.,shelfAir.z))*32.;
  float z=floor(cell.z);
  return mix(shelfSlice(cell.xy,z),shelfSlice(cell.xy,mod(z+1.,32.)),fract(cell.z));
 }
 vec3 shelfCloud(vec3 tint,vec3 dir,vec3 eye){
  vec3 origin=eye+vec3(-shelfAir.y,0.,0.);
  float d=.60*shelfSample(origin+dir*mix(205.,166.,shelfAir.z))+.40*shelfSample(origin+dir*mix(355.,274.,shelfAir.z));
  float flash=pow(max(0.,dot(shelfFlash.xyz,dir)),5.)*shelfFlash.w;
  return tint+shelfAir.x*(d-.2)*mix(vec3(.16,.17,.083),vec3(.36,.22,.038),shelfAir.z)+flash*shelfFlashColor;
 }`;
function bindShelfWeather(r,program){
 const gl=r.gl,s=r.fog?.shelfWeather;
 gl.uniform3f(r.loc(program,'shelfAir'),s?.strength||0,s?.drift||0,s?.walker?1:0);
 // Every linked sampler needs its own unit even when this field is inactive.
 gl.uniform1i(r.loc(program,'shelfAtlas'),6);
 if(!s){
  if(!r.shelfAtlases&&!r.shelfIdleTexture&&r.white){gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,r.white);gl.activeTexture(gl.TEXTURE0);r.shelfIdleTexture=true}
  return;
 }
 gl.uniform4f(r.loc(program,'shelfFlash'),...s.axis,s.power);
 gl.uniform3f(r.loc(program,'shelfFlashColor'),...(s.flashColor||[.66,1,.62]));
 gl.activeTexture(gl.TEXTURE6);
 const atlases=r.shelfAtlases??=new Map(),key=!!s.walker;
 if(!atlases.has(key)){
  const v=shelfVolume(key),texture=gl.createTexture();atlases.set(key,texture);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,v.width,v.height,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,v.atlas);
  for(const param of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR);
  for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
 }else gl.bindTexture(gl.TEXTURE_2D,atlases.get(key));
 gl.activeTexture(gl.TEXTURE0);
}
function shelfScatter(s,eye,ray){
 const sample=d=>shelfDensity(eye[0]-s.drift+ray[0]*d,eye[1]+ray[1]*d,eye[2]+ray[2]*d,!!s.walker);
 const cloud=s.strength*(.6*sample(s.walker?166:205)+.4*sample(s.walker?274:355)-.2),flash=Math.max(0,V.dot(s.axis,ray))**5*s.power;
 if(s.walker)return [.36*cloud+s.flashColor[0]*flash,.22*cloud+s.flashColor[1]*flash,.038*cloud+s.flashColor[2]*flash];
 return [.16*cloud+.66*flash,.17*cloud+flash,.083*cloud+.62*flash];
}
function paintShelfSky(r,c,w,h,opacity){
 const s=r.fog.shelfWeather,cam=r.cam;
 if(!r.shelfSky){const tile=document.createElement('canvas');tile.width=60;tile.height=36;
  const ctx=tile.getContext('2d');r.shelfSky={tile,ctx,pixels:ctx.createImageData(tile.width,tile.height)}}
 const {tile,ctx,pixels}=r.shelfSky,base=rgb(r.fog.color);
 for(let y=0,i=0;y<tile.height;y++)for(let x=0;x<tile.width;x++,i+=4){
  const u=(2*(x+.5)/tile.width-1)*r.lens[0],v=(1-2*(y+.5)/tile.height)*r.lens[1];
  const ray=V.unit(V.add(cam.basis[2],V.add(V.mul(cam.basis[0],u),V.mul(cam.basis[1],v))));
  const delta=shelfScatter(s,cam.eye,ray);
  for(let k=0;k<3;k++)pixels.data[i+k]=255*(base[k]*.65+delta[k]);
  pixels.data[i+3]=255;
 }
 ctx.putImageData(pixels,0,0);c.globalAlpha=opacity*.83;c.drawImage(tile,0,0,w,h);
}
