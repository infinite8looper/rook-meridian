'use strict';
// Shorelines, fixed hulls and quays are registered in the source painting's
// coordinates. A boat and its wake can query the very same water boundary.
const portWaterSurveys={
 industrial:{horizon:148,near:275,sun:.882,
  shore:[[65,200],[119,199],[221,187],[227,201],[289,202],[301,197],[302,186],[423,179],[527,176],[575,174],[576,181],[612,180],[615,172],[676,167],[678,172],[704,172],[710,166],[772,165],[775,183],[846,186],[867,180],[875,164],[887,162],[888,166],[906,166],[909,161],[977,162],[978,169],[1012,170],[1016,175],[1040,176],[1040,219],[970,219],[966,228],[949,229],[935,261],[923,278],[795,279],[792,278],[780,277],[780,285],[678,285],[670,281],[450,265],[443,274],[399,275],[392,269],[327,268],[320,262],[296,260],[283,253],[214,247],[211,250],[155,246],[153,238],[70,235]],
  holes:[[[94,184],[99,184],[99,237],[94,237]],[[341,265],[354,264],[357,279],[340,279]],[[371,266],[388,266],[387,279],[371,279]]]},
 'ember-rest':{horizon:278,near:518,sun:.953,
  shore:[[0,343],[43,342],[83,338],[133,336],[201,331],[246,327],[246,322],[284,320],[318,316],[320,308],[342,307],[345,316],[352,315],[354,308],[365,308],[365,315],[371,315],[372,308],[401,309],[403,317],[412,317],[413,309],[431,310],[433,319],[494,319],[505,315],[521,317],[554,319],[672,321],[697,318],[704,320],[778,320],[786,316],[786,288],[823,286],[873,284],[960,282],[960,540],[0,540]]},
 capital:{horizon:74,near:111,sun:.43},terran:{horizon:88,near:133,sun:.39},ocean:{horizon:104,near:222,sun:.69}
};
function portWaterPolygon(profile){
 const survey=profile.waterSurvey;
 return survey?.shore||profile.regions.find(region=>region[0]==='water')?.[1];
}
function portWaterContains(profile,x,y){
 const outline=portWaterPolygon(profile);if(!outline)return false;
 function inside(points){
  let hit=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
   const [a,b]=points[i],[c,d]=points[j];
   if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
  }
  return hit;
 }
 return inside(outline)&&!(profile.waterSurvey?.holes||[]).some(inside);
}
function preparePortWater(base,profile,seed){
 const points=portWaterPolygon(profile),survey=profile.waterSurvey;if(!points||!survey)return null;
 const [pw,ph]=profile.size,sx=base.width/pw,sy=base.height/ph;
 const x=Math.max(0,Math.floor(Math.min(...points.map(p=>p[0]))*sx)-1);
 const y=Math.max(0,Math.floor(Math.min(...points.map(p=>p[1]))*sy)-1);
 const width=Math.min(base.width-x,Math.ceil(Math.max(...points.map(p=>p[0]))*sx)-x+2);
 const height=Math.min(base.height-y,Math.ceil(Math.max(...points.map(p=>p[1]))*sy)-y+2);
 const mask=motionCanvas(width,height),ink=mask.getContext('2d');
 ink.setTransform(sx,0,0,sy,-x,-y);ink.beginPath();
 for(const polygon of [points,...survey.holes||[]]){
  polygon.forEach(([a,b],i)=>{if(i)ink.lineTo(a,b);else ink.moveTo(a,b)});ink.closePath();
 }
 ink.fill('evenodd');
 // Sample the photograph at native resolution. Interpolate the wave field on
 // a coarser grid; this keeps the water sharp without per-texel trigonometry.
 const sheet=motionCanvas(width,height),ctx=sheet.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(base,x,y,width,height,0,0,width,height);
 const source=ctx.getImageData(0,0,width,height).data,frame=ctx.createImageData(width,height);
 const alpha=ink.getImageData(0,0,width,height).data,rows=[],edge=new Uint8Array(width*height);
 for(let row=0;row<height;row++){
  let left=width,right=0;
  for(let col=0;col<width;col++){
   const i=row*width+col,a=alpha[4*i+3];frame.data[4*i+3]=a;
   if(!a)continue;
   left=Math.min(col,left);right=col+1;
   // Do not refract a bollard or pier into the water at a cutout.
   const gutter=Math.ceil(5*sx),up=Math.ceil(4*sy);
   const open=col>=gutter&&col<width-gutter&&row>=up&&row<height-up&&
    alpha[4*(i-gutter)+3]&&alpha[4*(i+gutter)+3]&&alpha[4*(i-up*width)+3]&&alpha[4*(i+up*width)+3];
   edge[i]=open?255:0;
  }
  rows.push([left,right]);
 }
 return {x,y,width,height,mask,sheet,pixelSheet:sheet,ctx,source,frame,edge,rows,sx,sy,pw,survey,phase:seeded(seed+'/swell')()*6.28};
}
// Perspective projection onto a level water plane. The same travelling wave
// has smaller crests and travels fewer screen pixels as it approaches the horizon.
function portWaterWave(x,y,time,survey,center,phase,field){
 const depth=clamp((y-survey.horizon)/(survey.near-survey.horizon),.09,1.5);
 const across=(x-center)/depth,ahead=96/depth;
 const a=.039*across+.113*ahead+time*1.54+phase;
 const b=-.064*across+.165*ahead+time*1.91-phase;
 const c=.139*across+.245*ahead+time*2.56+phase*.4;
 const d=.018*across-.069*ahead+time*.98;
 const swell=Math.sin(a)+.57*Math.sin(b)+.32*Math.sin(d);
 const slope=Math.cos(a)*.53+Math.cos(b)*.33+Math.cos(c)*.28;
 field[0]=depth*(2.9*Math.sin(b)+1.15*Math.cos(c)+.65*Math.sin(d));
 field[1]=depth*(2.7*swell+.53*Math.sin(c));
 field[2]=slope*smoothStep(clamp((depth-.09)/.16,0,1));
}
function paintPortWaterPixels(w,time){
 const {source,frame,width,height,sx,sy,survey,edge}=w,dest=frame.data;
 const center=w.pw*.5,step=Math.max(3,Math.round(sx*4)),first=[0,0,0],next=[0,0,0];
 for(let row=0;row<height;row++){
  const [start,end]=w.rows[row],y=(w.y+row)/sy;
  if(start>=end)continue;
  portWaterWave((w.x+start)/sx,y,time,survey,center,w.phase,first);
  for(let col=start;col<end;col+=step){
   const count=Math.min(step,end-col),referenceX=(w.x+col)/sx;
   portWaterWave(referenceX+count/sx,y,time,survey,center,w.phase,next);
   const sun=Math.max(0,1-Math.abs(referenceX/w.pw-survey.sun)*5.5);
   for(let j=0;j<count;j++){
    const pixel=row*width+col+j,i=pixel*4;
    if(!dest[i+3])continue;
    const f=j/count,dx=(first[0]+(next[0]-first[0])*f)*sx,dy=(first[1]+(next[1]-first[1])*f)*sy;
    const px=edge[pixel]?clamp(col+j+dx,0,width-1.001):Math.min(col+j,width-1.001);
    const py=edge[pixel]?clamp(row+dy,0,height-1.001):Math.min(row,height-1.001);
    const ix=Math.floor(px),iy=Math.floor(py),u=px-ix,v=py-iy,k=4*(iy*width+ix),below=k+4*width;
    const slope=first[2]+(next[2]-first[2])*f;
    const gain=1+.19*slope,crest=Math.max(0,slope-.47);
    const glint=crest*crest*(23+66*sun);
    for(let ch=0;ch<3;ch++){
     const near=source[k+ch]+(source[k+4+ch]-source[k+ch])*u;
     const far=source[below+ch]+(source[below+4+ch]-source[below+ch])*u;
     dest[i+ch]=(near+(far-near)*v)*gain+glint*(ch===2?.74:1);
    }
   }
   first[0]=next[0];first[1]=next[1];first[2]=next[2];
  }
 }
 w.ctx.putImageData(frame,0,0);
}
// Render the same optical model directly at the painting resolution on a GPU.
// Only the active water region owns textures; switching ports reuses the pass.
let portWaterGPU;
function openPortWaterGPU(){
 const canvas=motionCanvas(1,1);
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false,premultipliedAlpha:false});
 if(!gl)return null;
 const program=gl.createProgram();
 const sources=[
  'attribute vec2 position;varying vec2 uv;void main(){uv=vec2(.5+.5*position.x,.5-.5*position.y);gl_Position=vec4(position,0.,1.);}',
  `precision highp float;
   varying vec2 uv;uniform sampler2D photo,mask;uniform vec2 size,origin,scale;
   uniform float center,horizon,nearWater,sun,phase,time;
   void main(){
    float alpha=texture2D(mask,uv).a;if(alpha==0.){gl_FragColor=vec4(0.);return;}
    vec2 pos=(origin+uv*size)/scale;
    float depth=clamp((pos.y-horizon)/(nearWater-horizon),.09,1.5);
    float x=(pos.x-center)/depth,z=96./depth;
    float a=.039*x+.113*z+time*1.54+phase,b=-.064*x+.165*z+time*1.91-phase;
    float c=.139*x+.245*z+time*2.56+phase*.4,d=.018*x-.069*z+time*.98;
    float swell=sin(a)+.57*sin(b)+.32*sin(d);
    float slope=(.53*cos(a)+.33*cos(b)+.28*cos(c))*smoothstep(.09,.25,depth);
    vec2 bend=depth*scale/size*vec2(2.9*sin(b)+1.15*cos(c)+.65*sin(d),2.7*swell+.53*sin(c));
    vec2 at=clamp(uv+bend,.5/size,1.-.5/size);
    float wet=texture2D(mask,at).a;
    vec3 color=texture2D(photo,mix(uv,at,wet)).rgb;
    float light=max(0.,1.-abs(pos.x/(2.*center)-sun)*5.5),crest=max(0.,slope-.47);
    float glint=crest*crest*(23.+66.*light)/255.;
    gl_FragColor=vec4(color*(1.+.19*slope)+glint*vec3(1.,1.,.74),alpha);
   }`
 ];
 for(let i=0;i<2;i++){
  const shader=gl.createShader(i?gl.FRAGMENT_SHADER:gl.VERTEX_SHADER);
  gl.shaderSource(shader,sources[i]);gl.compileShader(shader);gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return null}
 gl.useProgram(program);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const pos=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
 const uniforms={};
 for(const name of ['photo','mask','size','origin','scale','center','horizon','nearWater','sun','phase','time'])uniforms[name]=gl.getUniformLocation(program,name);
 const textures=['photo','mask'].map((name,i)=>{
  const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.uniform1i(uniforms[name],i);return tex;
 });
 canvas.addEventListener('webglcontextlost',()=>{portWaterGPU=null});
 return {canvas,gl,uniforms,textures};
}
function paintPortWater(w,time){
 if(renderer?.gl&&portWaterGPU===undefined)portWaterGPU=openPortWaterGPU();
 const pass=renderer?.gl&&portWaterGPU;
 if(!pass){w.sheet=w.pixelSheet;paintPortWaterPixels(w,time);return}
 const {gl,canvas,uniforms:u}=pass;
 if(pass.scene!==w){
  canvas.width=w.width;canvas.height=w.height;
  gl.viewport(0,0,w.width,w.height);
  // The CPU fallback also writes its sheet, so use the immutable source pixels.
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,pass.textures[0]);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w.width,w.height,0,gl.RGBA,gl.UNSIGNED_BYTE,w.source);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,pass.textures[1]);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,w.mask);
  gl.uniform2f(u.size,w.width,w.height);gl.uniform2f(u.origin,w.x,w.y);gl.uniform2f(u.scale,w.sx,w.sy);
  gl.uniform1f(u.center,w.pw*.5);gl.uniform1f(u.horizon,w.survey.horizon);gl.uniform1f(u.nearWater,w.survey.near);
  gl.uniform1f(u.sun,w.survey.sun);gl.uniform1f(u.phase,w.phase);pass.scene=w;
 }
 gl.uniform1f(u.time,time);gl.drawArrays(gl.TRIANGLES,0,3);w.sheet=canvas;
}
