'use strict';
// Shorelines, fixed hulls and quays are registered in the source painting's
// coordinates. A boat and its wake can query the very same water boundary.
const portWaterSurveys={
 industrial:{horizon:148,near:275,sun:.882,solarDisc:[925.2,104,6],
  // Emitter ellipse in the painting, then the start, end and spread of its reflected streak.
  lamps:[{source:[166,171,4,4],trail:[198,240,8]},{source:[337,170,4,4],trail:[186,242,8]},{source:[453,164,3,4],trail:[181,215,6]}],
  shore:[[65,200],[119,199],[221,187],[227,201],[289,202],[301,197],[302,186],[423,179],[527,176],[575,174],[576,181],[612,180],[615,172],[676,167],[678,172],[704,172],[710,166],[772,165],[775,183],[846,186],[867,180],[875,164],[887,162],[888,166],[906,166],[909,161],[977,162],[978,169],[1012,170],[1016,175],[1040,176],[1040,219],[966,219],[964,228],[955,228],[954,221],[952,219],[947,219],[944,222],[944,243],[935,243],[928,270],[923,278],[795,279],[792,278],[780,277],[780,285],[678,285],[670,281],[450,265],[443,274],[399,275],[392,269],[327,268],[320,262],[296,260],[283,253],[214,247],[211,250],[155,246],[153,238],[70,235]],
  holes:[[[94,184],[99,184],[99,237],[94,237]],[[341,265],[354,264],[357,279],[340,279]],[[371,266],[388,266],[387,279],[371,279]]]},
 'ember-rest':{horizon:278,near:518,sun:.953,solarDisc:[918.4,246.6,11.5],
  lamps:[{source:[503,275,3,4],trail:[320,374,7]},{source:[603,291,9,12],trail:[320,401,13]},{source:[707,270,4,5],trail:[321,378,8]}],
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
// The three color channels of the shore mask store the contributions of up to
// three lamps. Only warm painted crests in each registered reflection receive light.
function prepareQuayLamps(base,survey,seed,sx,sy){
 return (survey.lamps||[]).map(({source,trail},index)=>{
  const [cx,cy,rx,ry]=source,x=Math.floor((cx-rx)*sx),y=Math.floor((cy-ry)*sy);
  const sheet=motionCanvas(Math.ceil(2*rx*sx),Math.ceil(2*ry*sy)),g=sheet.getContext('2d');
  g.drawImage(base,-x,-y);
  const pixels=g.getImageData(0,0,sheet.width,sheet.height),data=pixels.data;
  // Recover the sky or building on each side of the halo, row by row. Only
  // the core of the fixture darkens below its surroundings when it switches.
  const backing=motionCanvas(2,sheet.height),ink=backing.getContext('2d');
  const margin=Math.max(1,Math.round(rx*sx*.45));
  for(let side=0;side<2;side++){
   const sampleX=side?x+sheet.width:x-margin;
   ink.drawImage(base,sampleX,y,margin,sheet.height,side,0,1,sheet.height);
  }
  const backdrop=ink.getImageData(0,0,2,sheet.height).data;
  for(let row=0;row<sheet.height;row++)for(let col=0;col<sheet.width;col++){
   const i=4*(row*sheet.width+col),u=((x+col+.5)/sx-cx)/rx,v=((y+row+.5)/sy-cy)/ry;
   const radius=u*u+v*v,mix=clamp((u+1)*.5,0,1),back=8*row;
   const red=backdrop[back]*(1-mix)+backdrop[back+4]*mix;
   const excess=clamp((data[i]-red-3)/45,0,1),core=clamp(1-6*radius,0,1);
   for(let ch=0;ch<3;ch++){
    const ambient=backdrop[back+ch]*(1-mix)+backdrop[back+4+ch]*mix;
    data[i+ch]=Math.min(data[i+ch],ambient*(1-.38*core));
   }
   data[i+3]=Math.round(255*clamp(2*(1-radius),0,1)*excess);
  }
  g.putImageData(pixels,0,0);
  const rng=seeded(seed+'/quay-lamp/'+index);
  return {x,y,sheet,cx,trail,phase:rng()*45,period:32+rng()*42,seed:Math.floor(rng()*1e6)};
 });
}
// Remove the neutral bright ridges that the painting records at a single
// instant. Keep its water colour, reflected lamps and shoreline. The passing
// wave slopes put those highlights back in their current positions.
function liftPaintedCrests(source,mask,width,height,sy){
 const original=source.slice(),step=Math.max(1,Math.round(4*sy)),stride=4*width*step;
 for(let row=step;row<height-step;row++)for(let col=0;col<width;col++){
  const i=4*(row*width+col);
  if(mask[i+3]!==255||mask[i-stride+3]!==255||mask[i+stride+3]!==255)continue;
  const warmth=Math.max(0,original[i]-original[i+2]);
  const neutral=1-smoothStep(clamp((warmth-8)/20,0,1));
  const middle=original[i+1],above=original[i-stride+1],below=original[i+stride+1];
  const lift=.83*neutral*Math.max(0,middle-(above+below)*.5-3);
  for(let ch=0;ch<3;ch++)source[i+ch]=original[i+ch]-lift;
 }
}
function preparePortWater(base,profile,seed,travellingCrests=false){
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
 const lamps=prepareQuayLamps(base,survey,seed,sx,sy),litColumns=new Uint8Array(width);
 for(const [channel,lamp] of lamps.entries()){
  const [start,end,spread]=lamp.trail;
  litColumns.fill(channel+1,Math.max(0,Math.floor((lamp.cx-spread)*sx)-x-1),Math.min(width,Math.ceil((lamp.cx+spread)*sx)-x+1));
  for(let row=Math.max(0,Math.floor(start*sy)-y);row<Math.min(height,Math.ceil(end*sy)-y);row++){
   const t=((row+y+.5)/sy-start)/(end-start),radius=spread*(.50+.50*t);
   const from=Math.max(0,Math.floor((lamp.cx-radius)*sx)-x),to=Math.min(width,Math.ceil((lamp.cx+radius)*sx)-x);
   for(let col=from;col<to;col++){
    const i=4*(row*width+col);
    if(!alpha[i+3])continue;
    const side=clamp(1-(((col+x+.5)/sx-lamp.cx)/radius)**2,0,1);
    const warm=Math.max(0,source[i]-source[i+2]-9);
    alpha[i+channel]=Math.round(warm*side*(1-smoothStep(clamp((t-.60)/.40,0,1))));
   }
  }
 }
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
 if(travellingCrests)liftPaintedCrests(source,alpha,width,height,sy);
 return {x,y,width,height,mask,sheet,pixelSheet:sheet,ctx,source,frame,edge,rows,lamps,litColumns,lightMask:alpha,dark:new Float32Array(3),sx,sy,pw,survey,travellingCrests,phase:seeded(seed+'/swell')()*6.28};
}
// Perspective projection onto a level water plane. The same travelling wave
// has smaller crests and travels fewer screen pixels as it approaches the horizon.
function portWaterWave(x,y,time,survey,center,phase,field,breakers=false){
 const depth=clamp((y-survey.horizon)/(survey.near-survey.horizon),.09,1.5);
 const across=(x-center)/depth,ahead=96/depth;
 // At Eisenmark long, even crests read as parallel stripes across the
 // channel. Cross the swell with two shorter trains in water space.
 // Keep this field in step with the shader and the hull's four samples.
 const chop=survey.shortChop;
 const u=chop?Math.sin(.086*across-.052*ahead+time*.83+phase):0;
 const v=chop?Math.sin(.131*across+.027*ahead-time*1.22):0;
 const a=.039*across+.113*ahead+time*1.54+phase+1.2*u;
 const b=-.064*across+.165*ahead+time*1.91-phase+v-.55*u;
 const c=.139*across+.245*ahead+time*2.56+phase*.4+.86*v+.63*u;
 const d=.018*across-.069*ahead+time*.98;
 const swell=Math.sin(a)+.57*Math.sin(b)+.32*Math.sin(d);
 const slope=Math.cos(a)*.53+Math.cos(b)*.33+Math.cos(c)*.28;
 field[0]=depth*(2.9*Math.sin(b)+1.15*Math.cos(c)+.65*Math.sin(d));
 field[1]=depth*(2.7*swell+.53*Math.sin(c));
 field[2]=slope*smoothStep(clamp((depth-.09)/.16,0,1));
 if(chop){
  field[0]*=.65;field[1]*=.42;field[2]*=.68+.19*u*v;
 }
 if(breakers){
  // Short wind ripples cross the swell. Only their intersections with a
  // steep face catch a brief broken highlight in the final shading pass.
  field[3]=Math.max(0,.55*Math.cos(2.1*c+.8*Math.sin(a))+.45*Math.sin(2.4*a-1.1*b)-.15);
 }
}
// Surveyed broadside route. At each former stern position the two wake arms
// propagate across the channel. Store the surface slopes for both renderers.
function prepareHarborWake(w,boat,measureHeight=false){
 const width=Math.ceil(w.width/(2*w.sx)),height=Math.ceil(w.height/w.sy);
 const data=new Uint8Array(width*height*2);
 return {boat,width,height,data,elevation:measureHeight?new Float32Array(width*height):null,active:false};
}
function updateHarborWake(w,time){
 const wake=w.wake,{boat,width,height,data}=wake;
 const left=w.x/w.sx,top=w.y/w.sy,cellX=w.width/(w.sx*width),cellY=w.height/(w.sy*height);
 data.fill(128);wake.elevation?.fill(0);wake.active=false;
 let newer=null;
 for(let age=0;age<=14;age+=.5){
  const pose=harborVesselPose(boat,time-age,w);
  if(!pose){newer=null;continue}
  const [x,y]=harborWaterline(boat,pose,boat.stern);
  if(newer){
   const dx=newer.x-x,dy=newer.y-y,speed=2*Math.hypot(dx,dy/boat.plane);
   const start=Math.max(0,Math.ceil((Math.min(x,newer.x)-left)/cellX-.5));
   const end=Math.min(width,Math.ceil((Math.max(x,newer.x)-left)/cellX-.5));
   for(let col=start;col<end;col++){
    const f=(left+(col+.5)*cellX-x)/dx,t=age-.5*f,size=pose.size+(newer.size-pose.size)*f;
    const center=y+f*dy,spread=1.7*size+.30*speed*t,feather=5*size;
    const strength=Math.min(1,speed/(14*size))*Math.min(1,t*1.7)*Math.exp(-t/6.5)*Math.min(1,14-t);
    const radius=(spread+feather)*boat.plane;
    const first=Math.max(0,Math.floor((center-radius-top)/cellY));
    const last=Math.min(height,Math.ceil((center+radius-top)/cellY));
    for(let row=first;row<last;row++){
     const cross=(top+(row+.5)*cellY-center)/boat.plane,edge=(Math.abs(cross)-spread)/feather;
     if(edge>=1)continue;
     const shoulder=Math.exp(-2.5*edge*edge),interior=clamp(-edge,0,1);
     const crest=shoulder*Math.sin(3.2*edge);
     const trough=interior*Math.cos(2.8*t-.049*cross*cross/(size*(spread+size)));
     const i=2*(row*width+col);
     data[i]=128+Math.round(127*strength*boat.bowDirection*(.85*trough+.15*crest));
     data[i+1]=128+Math.round(127*strength*Math.sign(cross)*crest);
     if(wake.elevation){
      // Free-surface displacement in metres. The same diverging shoulder
      // that changes the optical slopes lifts the near side of a float.
      const rim=shoulder*(1-smoothStep(clamp((edge-.65)/.35,0,1)));
      wake.elevation[i/2]=.46*strength*(rim+.40*interior*Math.sin(2.8*t-.049*cross*cross/(size*(spread+size))));
     }
     wake.active=true;
    }
   }
  }
  newer={x,y,size:pose.size};
 }
}
// Bend the two faces of the attached bow wave into the same slope texture as
// the older stern wake. Only visit cells beside the forward part of the hull.
function addHarborBowWave(w,time){
 const {width,height,data,boat}=w.wake,contact=harborBowContact(boat,time,w);
 if(!contact)return;
 const {pose,dir,strength,run}=contact,size=pose.size;
 const left=w.x/w.sx,top=w.y/w.sy,dx=w.width/(w.sx*width),dy=w.height/(w.sy*height);
 const nose=contact.x+dir*1.7*size,end=contact.x-dir*run*size;
 const first=Math.max(0,Math.floor((Math.min(nose,end)-left)/dx));
 const last=Math.min(width,Math.ceil((Math.max(nose,end)-left)/dx));
 for(let col=first;col<last;col++){
  const x=left+(col+.5)*dx,aft=dir*(nose-x)/size;
  if(aft<=0)continue;
  const {axis,spread}=harborBowShoulder(boat,contact,aft);
  const feather=size*(.8+.035*aft);
  const gain=strength*Math.min(1,aft/2)*smoothStep(clamp((run+1.7-aft)/(.65*run),0,1));
  const edge=spread+3*feather;
  const start=Math.max(0,Math.floor((axis-edge-top)/dy)),stop=Math.min(height,Math.ceil((axis+edge-top)/dy));
  for(let row=start;row<stop;row++){
   const cross=top+(row+.5)*dy-axis,u=(Math.abs(cross)-spread)/feather;
   if(Math.abs(u)>=3)continue;
   const slope=gain*2.3*u*Math.exp(-u*u);
   const i=2*(col+row*width);
   data[i]=clamp(data[i]+Math.round(70*dir*slope),0,255);
   data[i+1]=clamp(data[i+1]+Math.round(124*Math.sign(cross)*slope),0,255);
   if(w.wake.elevation)w.wake.elevation[i/2]+=.22*gain*Math.exp(-u*u);
   w.wake.active=true;
  }
 }
}
function sampleHarborWake(w,col,row,field){
 const wake=w.wake;if(!wake?.active)return;
 const x=clamp((col+.5)*wake.width/w.width-.5,0,wake.width-1);
 const y=clamp((row+.5)*wake.height/w.height-.5,0,wake.height-1);
 const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
 const a=2*(ix+wake.width*iy),b=ix+1<wake.width?a+2:a;
 const step=iy+1<wake.height?2*wake.width:0,data=wake.data;
 function slope(i,j){
  const near=data[i]+fx*(data[j]-data[i]),far=data[i+step]+fx*(data[j+step]-data[i+step]);
  return (near+fy*(far-near)-128)/127;
 }
 const along=slope(a,b),across=slope(a+1,b+1);
 field[0]+=2*along;field[1]+=2.8*across;field[2]+=.42*along+.36*across;
}
function paintPortWaterPixels(w,time,viewport){
 const {source,frame,width,height,sx,sy,survey,edge}=w,dest=frame.data;
 const center=w.pw*.5,step=Math.max(3,Math.round(sx*4)),first=[0,0,0],next=[0,0,0];
 // The quay camera shows only a slice of the painting. Keep a filtering
 // margin and the original sampling grid so a pan reveals identical waves.
 const plateWidth=w.pw*sx;
 const left=viewport?Math.max(0,Math.floor(viewport[0]*plateWidth)-w.x-8):0;
 const right=viewport?Math.min(width,Math.ceil((viewport[0]+viewport[2])*plateWidth)-w.x+8):width;
 if(right<=left)return;
 for(let row=0;row<height;row++){
  const [shore,far]=w.rows[row],y=(w.y+row)/sy;
  const start=shore+Math.max(0,Math.floor((left-shore)/step))*step;
  const end=Math.min(far,shore+Math.ceil((right-shore)/step)*step);
  if(start>=end)continue;
  portWaterWave((w.x+start)/sx,y,time,survey,center,w.phase,first,w.travellingCrests);
  if(w.wake)sampleHarborWake(w,start,row,first);
  for(let col=start;col<end;col+=step){
   const count=Math.min(step,end-col),referenceX=(w.x+col)/sx;
   portWaterWave(referenceX+count/sx,y,time,survey,center,w.phase,next,w.travellingCrests);
   if(w.wake)sampleHarborWake(w,col+count,row,next);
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
    const glint=crest*crest*(23+66*sun+(w.travellingCrests?96:0));
    const fleck=w.travellingCrests?175*crest*(first[3]+(next[3]-first[3])*f):0;
    const channel=w.litColumns[ix]-1;
    let removed=0;
    if(channel>=0&&w.dark[channel]){
     const m=w.lightMask,top=k+channel,bottom=below+channel;
     const a=m[top]+(m[top+4]-m[top])*u,b=m[bottom]+(m[bottom+4]-m[bottom])*u;
     removed=w.dark[channel]*(a+(b-a)*v);
    }
    for(let ch=0;ch<3;ch++){
     const near=source[k+ch]+(source[k+4+ch]-source[k+ch])*u;
     const far=source[below+ch]+(source[below+4+ch]-source[below+ch])*u;
     dest[i+ch]=(near+(far-near)*v-removed*(ch===0?.94:ch===1?.55:.03))*gain+glint*(ch===2?.74:1)+fleck;
    }
   }
   first[0]=next[0];first[1]=next[1];first[2]=next[2];
   if(w.travellingCrests)first[3]=next[3];
  }
 }
 w.ctx.putImageData(frame,0,0,left,0,right-left,height);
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
   varying vec2 uv;uniform sampler2D photo,mask,wakeSlopes;uniform bool wakeActive,shortChop;uniform vec2 size,origin,scale;
   uniform vec3 lampDark;uniform float center,horizon,nearWater,sun,phase,time,crestLight;
   void main(){
    float alpha=texture2D(mask,uv).a;if(alpha==0.){gl_FragColor=vec4(0.);return;}
    vec2 pos=(origin+uv*size)/scale;
    float depth=clamp((pos.y-horizon)/(nearWater-horizon),.09,1.5);
    float x=(pos.x-center)/depth,z=96./depth;
    float a=.039*x+.113*z+time*1.54+phase,b=-.064*x+.165*z+time*1.91-phase;
    float c=.139*x+.245*z+time*2.56+phase*.4,d=.018*x-.069*z+time*.98;
    float slopeScale=1.;
    if(shortChop){
     float u=sin(.086*x-.052*z+time*.83+phase),v=sin(.131*x+.027*z-time*1.22);
     a+=1.2*u;b+=v-.55*u;c+=.86*v+.63*u;
     slopeScale=.68+.19*u*v;
    }
    float swell=sin(a)+.57*sin(b)+.32*sin(d);
    float slope=(.53*cos(a)+.33*cos(b)+.28*cos(c))*smoothstep(.09,.25,depth);
    vec2 bend=depth*scale/size*vec2(2.9*sin(b)+1.15*cos(c)+.65*sin(d),2.7*swell+.53*sin(c));
    if(shortChop){bend*=vec2(.65,.42);slope*=slopeScale;}
    if(wakeActive){
     vec2 wake=(255.*texture2D(wakeSlopes,uv).ra-128.)/127.;
     bend+=wake*vec2(2.,2.8)*scale/size;slope+=dot(wake,vec2(.42,.36));
    }
    vec2 at=clamp(uv+bend,.5/size,1.-.5/size);
    float wet=texture2D(mask,at).a;
    vec2 sampleAt=mix(uv,at,wet);
    float removed=dot(texture2D(mask,sampleAt).rgb,lampDark);
    vec3 color=texture2D(photo,sampleAt).rgb-removed*vec3(.94,.55,.03);
    float light=max(0.,1.-abs(pos.x/(2.*center)-sun)*5.5),crest=max(0.,slope-.47);
    float glint=crest*crest*(23.+66.*light+crestLight)/255.;
    float fleck=0.;
    if(crestLight>0.)fleck=175./255.*crest*max(0.,.55*cos(2.1*c+.8*sin(a))+.45*sin(2.4*a-1.1*b)-.15);
    gl_FragColor=vec4(color*(1.+.19*slope)+glint*vec3(1.,1.,.74)+vec3(fleck),alpha);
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
 for(const name of ['photo','mask','wakeSlopes','wakeActive','shortChop','size','origin','scale','center','horizon','nearWater','sun','phase','time','lampDark','crestLight'])uniforms[name]=gl.getUniformLocation(program,name);
 const textures=['photo','mask','wakeSlopes'].map((name,i)=>{
  const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.uniform1i(uniforms[name],i);return tex;
 });
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 canvas.addEventListener('webglcontextlost',()=>{portWaterGPU=null});
 return {canvas,gl,uniforms,textures};
}
function paintPortWater(w,time,viewport){
 if(w.wake){
  updateHarborWake(w,time);
  if(w.wake.boat.bowWave)addHarborBowWave(w,time);
  if(w.warehouseLaunch)addWarehouseWash(w,time);
  if(w.barge)eisenmarkBargeWash(w,time);
 }
 for(let j=0;j<w.lamps.length;j++)w.dark[j]=portWindowDarkness(w.lamps[j],Math.floor(time*12+1e-7)/12);
 if(renderer?.gl&&portWaterGPU===undefined)portWaterGPU=openPortWaterGPU();
 const pass=renderer?.gl&&portWaterGPU;
 if(!pass){w.sheet=w.pixelSheet;paintPortWaterPixels(w,time,viewport);return}
 const {gl,canvas,uniforms:u}=pass;
 if(pass.scene!==w){
  canvas.width=w.width;canvas.height=w.height;
  gl.viewport(0,0,w.width,w.height);
  // The CPU fallback also writes its sheet, so use the immutable source pixels.
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,pass.textures[0]);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w.width,w.height,0,gl.RGBA,gl.UNSIGNED_BYTE,w.source);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,pass.textures[1]);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w.width,w.height,0,gl.RGBA,gl.UNSIGNED_BYTE,w.lightMask);
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,pass.textures[2]);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE_ALPHA,w.wake?.width||1,w.wake?.height||1,0,gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE,null);
  gl.uniform2f(u.size,w.width,w.height);gl.uniform2f(u.origin,w.x,w.y);gl.uniform2f(u.scale,w.sx,w.sy);
  gl.uniform1f(u.center,w.pw*.5);gl.uniform1f(u.horizon,w.survey.horizon);gl.uniform1f(u.nearWater,w.survey.near);
  gl.uniform1f(u.sun,w.survey.sun);gl.uniform1f(u.phase,w.phase);
  gl.uniform1i(u.shortChop,w.survey.shortChop?1:0);
  gl.uniform1f(u.crestLight,w.travellingCrests?96:0);pass.scene=w;
 }
 gl.uniform1i(u.wakeActive,w.wake?.active?1:0);
 if(w.wake?.active){
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,pass.textures[2]);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w.wake.width,w.wake.height,gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE,w.wake.data);
 }
 gl.uniform3fv(u.lampDark,w.dark);gl.uniform1f(u.time,time);gl.drawArrays(gl.TRIANGLES,0,3);w.sheet=canvas;
}
