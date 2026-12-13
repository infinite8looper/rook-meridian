'use strict';

// A periodic cloud volume shared by WebGL and Canvas. Thirty 150 m puffs
// occupy a tile the volume of the chart's 400 m neighbourhood.
const gloamingTile=640,gloamingSide=32,gloamingStride=gloamingSide+2;
const nebulaVolumes=new Map();
const shelfProfiles=new Map([
 [false,{seed:'Gloaming Shelf clouds',tile:gloamingTile,count:30,radius:150,depths:[205,355],tint:[.16,.17,.083]}],
 [true,{seed:'Saffron Bank clouds',tile:480,count:10,radius:100,depths:[166,274],tint:[.36,.22,.038]}]
]);
// Twenty puffs per 300 m neighbourhood. The two integration points are the
// density-weighted midpoints of the 125–200 m fade and the full 200–300 m band.
for(const [i,name] of ['Denko Cloud','Matsuo Cloud','Kuryo Cloud','Kiln Ash','Courier Veil','Warden Bank'].entries()){
 shelfProfiles.set(name,{seed:name,tile:484,count:20,radius:100,depths:[175,250],offset:[0,1.17,2.31,.61,1.79,2.73][i],tint:[.157,.157,.157],fragments:true});
}
function shelfVolume(key=false){
 if(nebulaVolumes.has(key))return nebulaVolumes.get(key);
 const profile=shelfProfiles.get(key);
 const n=gloamingSide,values=new Uint8Array(n*n*n),rand=seeded(profile.seed);
 const centers=Array.from({length:profile.count},()=>[rand()*n,rand()*n,rand()*n,.6+.4*rand()]);
 const radius=profile.radius*n/profile.tile,mist=new Float64Array(values.length);
 for(const [shape,[cx,cy,cz,gain]] of centers.entries()){
  for(let z=Math.ceil(cz-radius);z<=cz+radius;z++)for(let y=Math.ceil(cy-radius);y<=cy+radius;y++){
   const yz=(y-cy)**2+(z-cz)**2;if(yz>=radius*radius)continue;
   const span=Math.sqrt(radius*radius-yz),row=((z&31)*n+(y&31))*n;
   for(let x=Math.ceil(cx-span);x<=cx+span;x++){
    const q=1-((x-cx)**2+yz)/(radius*radius);
    let density=gain*q*q*(3-2*q);
    if(profile.offset!==undefined){
     // Four different lobed silhouettes. Sample in puff coordinates so the
     // interior structure stays attached to the gas across atlas boundaries.
     const u=(x-cx)/radius,v=(y-cy)/radius,w=(z-cz)/radius,phase=(shape%4)*1.57;
     density*=.83+.27*Math.sin(7*u+3*w+phase)*Math.cos(5*v-2*w-phase)+.16*Math.sin(11*w-4*v+phase);
    }
    mist[row+(x&31)]+=density;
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
 const volume={values,atlas,width,height};nebulaVolumes.set(key,volume);return volume;
}
function shelfDensity(x,y,z,key=false){
 const n=gloamingSide,s=n/shelfProfiles.get(key).tile,values=shelfVolume(key).values;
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
function shelfFlashAxis(t){const a=t*2.399,b=Math.sin(t*1.73)*.72,r=Math.sqrt(1-b*b);return [r*Math.sin(a),b,r*Math.cos(a)]}
function shelfWeather(t,strength,walker=false){
 // Different banks light up successively. The cockpit itself stays dark.
 if(walker){
  const flash=.095*shelfPulse(t,2.55,.55)+.032*shelfPulse(t+.29,2.55,.55);
  const violet=.13*shelfPulse(t,20.5,.5);
  return {walker:true,axis:shelfFlashAxis(Math.floor(t/2.55)+4),power:(flash+violet)*strength,strength,drift:t%480,
   flashColor:violet>flash?[.52,.20,.68]:[1,.59,.045]};
 }
 const cycle=Math.floor(t/.6),axis=shelfFlashAxis(cycle+1);
 const front=.085*shelfPulse(t,.6,.2),back=.032*shelfPulse(t+.27,.9,.2),puff=.11*shelfPulse(t,4.3,.3);
 return {axis,power:(front+back+puff)*strength,strength,drift:t*2%gloamingTile};
}
function asterCloudWeather(t,strength,key){
 const profile=shelfProfiles.get(key),time=t+profile.offset,cycle=Math.floor(time/.5);
 return {key,strength,drift:t%profile.tile,axis:shelfFlashAxis(cycle+profile.offset*9+1),
  power:.33*strength*shelfPulse(time,.5,.3),flashColor:[200/255,1,1],
  background:.065*strength*shelfPulse(time,3,1),puff:.25*strength*shelfPulse(time,2.3,.3)};
}
// The cold upper bank and a warmer reflection off the lower cloud rake
// opposite faces of the stone. Share the directions across both renderers
// and keep the flash in the same part of the sky as the volume pass.
function fragmentLighting(weather,linear){
 const profile=shelfProfiles.get(weather.key);
 if(!profile?.fragments||!(weather.strength>0))return null;
 const {strength,background,power,axis,flashColor}=weather;
 const rays=[
  {axis:V.unit([.56,.78,-.35]),rgb:linear?[.84,1.27,1.86]:[.53,.68,.84]},
  {axis:V.unit([-.29,-.45,.88]),rgb:linear?[1.2,.78,.48]:[.64,.51,.39]}
 ];
 if(power>0)rays.push({axis,rgb:V.mul(flashColor,power*(linear?2.5:1)/strength)});
 const ambient=V.add(linear?[.15,.19,.26]:[.31,.37,.45],V.mul([.588,.627,.667],background/strength));
 return {ambient,rays,weight:strength};
}
const gloamingGL=`
 uniform sampler2D shelfAtlas;
 uniform vec4 shelfFlash;
 uniform vec3 shelfAir;
 uniform vec3 shelfFlashColor;
 uniform vec3 shelfVolumeSize;
 uniform vec3 shelfTint,shelfTintB,shelfBand,shelfBackgroundColor,shelfPuffColor;
 uniform vec3 shelfLightning;
 float shelfSlice(vec2 xy,float z){
  vec2 cell=vec2(mod(z,8.),floor(z/8.));
  return texture2D(shelfAtlas,(cell*34.+xy+1.5)/vec2(272.,136.)).r;
 }
 float shelfSample(vec3 at){
  vec3 cell=fract(at/shelfVolumeSize.x)*32.;
  float z=floor(cell.z);
  return mix(shelfSlice(cell.xy,z),shelfSlice(cell.xy,mod(z+1.,32.)),fract(cell.z));
 }
 vec3 shelfCloud(vec3 tint,vec3 dir,vec3 eye,float sight){
  vec3 origin=eye+vec3(-shelfAir.y,0.,0.);
  vec2 depth=shelfVolumeSize.yz,weights=vec2(.6,.4);
  if(shelfAir.z>.5){
   float ramp=shelfBand.y-shelfBand.x,plateau=shelfBand.z-shelfBand.y;
   float fade=clamp(sight-shelfBand.x,0.,ramp),full=clamp(sight-shelfBand.y,0.,plateau);
   depth=vec2(shelfBand.x+fade*2./3.,shelfBand.y+full*.5);
   weights=vec2(fade*fade/(2.*ramp),full)/(.5*ramp+plateau);
  }
  vec2 layers=weights*vec2(shelfSample(origin+dir*depth.x),shelfSample(origin+dir*depth.y));
  float d=layers.x+layers.y;
  float flash=pow(max(0.,dot(shelfFlash.xyz,dir)),5.)*shelfFlash.w;
  vec3 base=tint+shelfAir.x*((layers.x-.2*weights.x)*shelfTint+(layers.y-.2*weights.y)*shelfTintB);
  vec3 background=shelfLightning.x*shelfBackgroundColor;
  return base+flash*shelfFlashColor*mix(1.,d,shelfAir.z)+mix(d,1.,shelfLightning.z)*background+d*shelfLightning.y*shelfPuffColor;
 }`;
function bindShelfWeather(r,program){
 const gl=r.gl,s=r.fog?.shelfWeather;
 gl.uniform3f(r.loc(program,'shelfAir'),s?.strength||0,s?.drift||0,s?.key?1:0);
 // Every linked sampler needs its own unit even when this field is inactive.
 gl.uniform1i(r.loc(program,'shelfAtlas'),6);
 if(!s){
  gl.uniform3f(r.loc(program,'shelfLightning'),0,0,0);
  if(!r.shelfAtlases&&!r.shelfIdleTexture&&r.white){gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,r.white);gl.activeTexture(gl.TEXTURE0);r.shelfIdleTexture=true}
  return;
 }
 const key=s.key??!!s.walker,profile=shelfProfiles.get(key);
 gl.uniform3f(r.loc(program,'shelfVolumeSize'),profile.tile,...profile.depths);
 gl.uniform3f(r.loc(program,'shelfTint'),...profile.tint);
 gl.uniform3f(r.loc(program,'shelfTintB'),...(profile.tintB||profile.tint));
 gl.uniform3f(r.loc(program,'shelfBand'),...(profile.band||[125,200,300]));
 gl.uniform3f(r.loc(program,'shelfBackgroundColor'),...(profile.background||[.588,.627,.667]));
 gl.uniform3f(r.loc(program,'shelfPuffColor'),...(profile.puffColor||[.98,.98,.98]));
 gl.uniform3f(r.loc(program,'shelfLightning'),s.background||0,s.puff||0,profile.background?1:0);
 gl.uniform4f(r.loc(program,'shelfFlash'),...s.axis,s.power);
 gl.uniform3f(r.loc(program,'shelfFlashColor'),...(s.flashColor||[.66,1,.62]));
 gl.activeTexture(gl.TEXTURE6);
 const atlases=r.shelfAtlases??=new Map();
 if(!atlases.has(key)){
  const v=shelfVolume(key),texture=gl.createTexture();atlases.set(key,texture);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,v.width,v.height,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,v.atlas);
  for(const param of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR);
  for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
 }else gl.bindTexture(gl.TEXTURE_2D,atlases.get(key));
 gl.activeTexture(gl.TEXTURE0);
}
function shelfScatter(s,eye,ray,sight=Infinity){
 const key=s.key??!!s.walker,profile=shelfProfiles.get(key);
 const sample=d=>shelfDensity(eye[0]-s.drift+ray[0]*d,eye[1]+ray[1]*d,eye[2]+ray[2]*d,key);
 let near=.6,far=.4,[nearDepth,farDepth]=profile.depths;
 if(s.key){
  const [start,knee,end]=profile.band||[125,200,300],ramp=knee-start,plateau=end-knee;
  const f=clamp(sight-start,0,ramp),saturated=clamp(sight-knee,0,plateau);
  near=f*f/(2*ramp)/(.5*ramp+plateau);far=saturated/(.5*ramp+plateau);
  nearDepth=start+f*2/3;farDepth=knee+saturated/2;
 }
 const a=sample(nearDepth),b=sample(farDepth),d=near*a+far*b;
 const flash=Math.max(0,V.dot(s.axis,ray))**5*s.power*(s.key?d:1),color=s.flashColor||[.66,1,.62];
 const background=profile.background||[.588,.627,.667],puff=profile.puffColor||[.98,.98,.98];
 return profile.tint.map((v,i)=>s.strength*(near*(a-.2)*v+far*(b-.2)*(profile.tintB||profile.tint)[i])+color[i]*flash+
  (s.key?(profile.background?1:d)*(s.background||0)*background[i]+d*(s.puff||0)*puff[i]:0));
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
