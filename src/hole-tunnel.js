'use strict';

// The ordinary jump effect selects the Bretonia tunnel in the client effect descriptor.
// Length is in metres. The seed belongs to the entry solar, including after a saved jump.
const holeTunnelWalls=[
 {material:'art/hole-tunnel-outer.webp',size:1.5,alpha:.8,u:0,v:0,du:.1,dv:.07,repeat:10},
 {material:'art/hole-tunnel-inner.webp',size:1,alpha:1,u:.5,v:.33,du:-.2,dv:.1,repeat:15}
];
const holeTunnelAperture='art/hole-tunnel-aperture.webp',holeTunnelWave='art/hole-tunnel-wave.webp',holeTunnelStreak='art/hole-tunnel-streak.webp',holePathLength=20000*8/9;
let currentHoleCurve;
function holeCurve(seed){
 if(currentHoleCurve?.seed===seed)return currentHoleCurve;
 const random=seeded(seed),points=[];
 for(let i=0;i<9;i++){
  const x=(random()-.5)*500,y=(random()-.5)*500;
  points.push([i<3?0:x,i<3?0:y,50+50*random()]);
 }
 return currentHoleCurve={seed,points};
}
function holeCurvePoint(points,fraction){
 const t=clamp(fraction*8,0,8),i=Math.min(7,Math.floor(t)),f=t-i;
 const a=points[Math.max(i-1,0)],b=points[i],c=points[i+1],d=points[Math.min(i+2,8)];
 return b.map((v,k)=>v+.5*f*(c[k]-a[k]+f*(2*a[k]-5*v+4*c[k]-d[k]+f*(3*(v-c[k])+d[k]-a[k]))));
}
function holeTunnelFrame(state){
 const seconds=Math.max(0,state.phase),ramp=Math.min(5,seconds);
 const t=.003*ramp+.5*(.08-.003)/5*ramp*ramp+.08*Math.max(0,seconds-5);
 const {points}=holeCurve(state.tunnelSeed),here=holeCurvePoint(points,t),ahead=holeCurvePoint(points,t+.02);
 // Look down the path. Removing its local tangent keeps the distant bend in view.
 const section=depth=>{
  const f=depth/holePathLength,p=holeCurvePoint(points,t+f);
  return {z:depth,x:p[0]-here[0]-(ahead[0]-here[0])*f/.02,
   y:p[1]-here[1]-(ahead[1]-here[1])*f/.02,r:p[2],f};
 };
 const far=section(.1*holePathLength),sections=[];
 // The bright centre settles between pulses. The two-second expanding fronts
 // cross it independently of the slower variations in wall texture.
 const irisLight=.79+.21*Math.cos(seconds*2.4-.55);
 // Short near intervals keep the software wall mapping smooth on wide/retina screens.
 for(let depth=4;depth<far.z;depth=Math.min(depth*1.19,depth+holePathLength/200))sections.push(section(depth));
 sections.push(far);
 return {sections,far,t,seconds,irisLight,seed:state.tunnelSeed};
}
const holeTunnelSides=24,holeTunnelLens=1.75;
const holeTunnelCircle=Array.from({length:holeTunnelSides+1},(_,i)=>{
 const a=2*Math.PI*(i%holeTunnelSides)/holeTunnelSides;return [Math.cos(a),Math.sin(a)];
});
function holeTunnelWall(frame,layer){
 const u=layer.u+layer.du*frame.seconds,v=layer.v+layer.dv*frame.seconds;
 return frame.sections.map(s=>{
  const f=s.f/.1,r=s.r*layer.size*(1-f);
  return {x:s.x,y:s.y,z:s.z,r,u,v:v+(frame.t+s.f)*layer.repeat,alpha:layer.alpha*(1-f)**3};
 });
}
function holeWallVertices(rings){
 const stride=6,perRing=(holeTunnelSides+1)*2;
 const data=new Float32Array((rings.length-1)*(perRing+2)*stride);
 let at=0;
 const write=(r,i)=>{
  const [dx,dy]=holeTunnelCircle[i];
  data[at++]=r.x+r.r*dx;data[at++]=r.y+r.r*dy;data[at++]=r.z;
  data[at++]=r.u+i/holeTunnelSides;data[at++]=r.v;data[at++]=r.alpha;
 };
 for(let n=rings.length-1;n>0;n--){
  const far=rings[n],near=rings[n-1];
  write(far,0);
  for(let i=0;i<=holeTunnelSides;i++){write(far,i);write(near,i)}
  write(near,holeTunnelSides);
 }
 return data;
}
const holeTunnelVertexShader=`attribute vec3 position;attribute vec2 uv;attribute float fade;
uniform vec2 projection;varying vec2 st;varying float strength;
void main(){st=uv;strength=fade;gl_Position=vec4(position.xy*projection,0.,position.z);}`;
const holeTunnelFragmentShader=`precision mediump float;uniform sampler2D material;uniform float opacity,exposure;
varying vec2 st;varying float strength;
void main(){gl_FragColor=vec4(texture2D(material,st).rgb*exposure,opacity*strength);}`;

function holeTunnelLights(frame){
 const age=frame.seconds;
 const lights=[{path:holeTunnelAperture,span:1.57,angle:.14*age,alpha:.47*frame.irisLight}];
 // A broken shell is born in the aperture, spreads over the moving walls, then dissipates.
 for(let i=0;i<2;i++){
  const cycle=age*.50+i*.5,q=cycle%1;
  lights.push({path:holeTunnelWave,span:1.29+6.6*q*q,angle:2.4*Math.floor(cycle)+i+.23*age,
   alpha:Math.sin(Math.PI*q)**1.3*.97});
 }
 return lights;
}
// Two six-second flare emitters occupy the local plane 185 m down the tunnel.
// They shed lavender and yellow radial sheets at different rates. Every birth is
// keyed to the crossing so reopening an in-flight save reproduces their spread.
function holeTunnelStreaks(frame){
 const cards=[],age=frame.seconds;
 for(const [layer,rate] of [1.992287,.604672].entries()){
  const last=Math.floor(age*rate);
  for(let id=(age<6?-9:Math.ceil((age-6)*rate));id<=last;id++){
   const life=age-Math.max(id,0)/rate;if(life<0||life>=6)continue;
   const random=seeded(frame.seed+'/flare/'+layer+'/'+id),angle=2*Math.PI*random();
   const q=life/6,radius=(20+10*life)/185,scale=2*smoothStep(clamp((q-.09)/.11,0,1));
   const alpha=(.28+.23*Math.sin(Math.PI*q))*(1-smoothStep(clamp((q-.65)/.35,0,1)));
   const width=(12+25*Math.sin(12*q+random()*4)**2)*scale/185;
   cards.push({angle,radius,length:90*scale/185,width,alpha,layer});
  }
 }
 return cards;
}
// A saved pilot can reopen inside the passage before a single image has decoded.
let holeLoadingImage;
function holeTunnelLoadingImage(){
 if(holeLoadingImage)return holeLoadingImage;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const g=canvas.getContext('2d'),fog=g.createRadialGradient(64,64,1,64,64,58);
 for(const [at,color] of [[0,'#effbff'],[.12,'#bacfdd'],[.29,'#6b86a7'],[.48,'#293b59'],[1,'#0e162d']])fog.addColorStop(at,color);
 g.fillStyle=fog;g.fillRect(0,0,128,128);holeLoadingImage=canvas;return canvas;
}
function prefetchHoleTunnel(){
 warmGateVortex();
 Art.cache(holeTunnelAperture);Art.cache(holeTunnelWave);Art.cache(holeTunnelStreak);
 for(const layer of holeTunnelWalls)Art.cache(layer.material);
}

// The launch hardpoint is visible down the gate before the pilot reaches it.
// Its light fronts occupy separate planes, so the cage and pilot can pass between them.
function drawGateLaunchAperture(r,t){
 const rise=smoothStep(clamp(t.age/.22,0,1));
 if(!rise||!r.card)return;
 const axis=t.axis,aperture=t.end;
 r.card(holeTunnelAperture,V.add(aperture,V.mul(axis,44)),152,.14*t.age,1,rise,'lighter');
 for(const [offset,diameter,speed] of [[12,116,.65],[46,88,-.51],[85,74,.73]]){
  const angle=speed*t.age+offset*.38;
  r.card(holeTunnelWave,V.add(aperture,V.mul(axis,offset)),diameter,angle,1,.48*rise,'lighter');
 }
}

function drawHoleTunnelGL(r,state,frame){
 const gl=r.gl,program=r.holeWall,w=r.canvas.width,h=r.canvas.height,aspect=w/h;
 r.use(program);gl.bindBuffer(gl.ARRAY_BUFFER,r.holeWallBuffer);
 r.attr(program,'position',3,24,0);r.attr(program,'uv',2,24,12);r.attr(program,'fade',1,24,20);
 gl.uniform2f(r.loc(program,'projection'),holeTunnelLens/aspect,holeTunnelLens);
 gl.uniform1f(r.loc(program,'opacity'),state.opacity);gl.activeTexture(gl.TEXTURE0);
 gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.depthMask(false);gl.enable(gl.BLEND);
 gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 const draw=(data,texture)=>{
  gl.bindTexture(gl.TEXTURE_2D,texture);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW);
  gl.drawArrays(gl.TRIANGLE_STRIP,0,data.length/6);
 };
 const {far}=frame,cx=far.x/far.z,cy=far.y/far.z;
 const plane=(texture,span,angle,alpha)=>{
  const data=[],c=Math.cos(angle)/span,s=Math.sin(angle)/span;
  for(const y of [-1,1])for(const x of [-1,1]){
   const px=x*aspect/holeTunnelLens,py=y/holeTunnelLens,dx=px-cx,dy=cy-py;
   data.push(px,py,1,.5+c*dx+s*dy,.5-s*dx+c*dy,alpha);
  }
  draw(new Float32Array(data),texture);
 };
 // The outermost texel of the aperture is black, including on ultrawide views.
 gl.uniform1f(r.loc(program,'exposure'),frame.irisLight);
 const backing=r.tex(holeTunnelAperture),ready=Art.opacity(holeTunnelAperture);
 if(ready<1)plane(r.tex('hole-tunnel/loading'),1.57,0,1);
 if(backing)plane(backing,1.57,.14*frame.seconds,ready);
 gl.uniform1f(r.loc(program,'exposure'),1);
 for(const [index,layer] of holeTunnelWalls.entries()){
  const texture=r.tex(layer.material);if(!texture)continue;
  if(index)gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
  gl.uniform1f(r.loc(program,'opacity'),state.opacity*Art.opacity(layer.material));
  draw(holeWallVertices(holeTunnelWall(frame,layer)),texture);
 }
 gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
 gl.uniform1f(r.loc(program,'opacity'),state.opacity);
 for(const light of holeTunnelLights(frame)){
  const texture=r.tex(light.path);if(texture)plane(texture,light.span,light.angle,light.alpha*Art.opacity(light.path));
 }
 const streak=r.tex(holeTunnelStreak);
 if(streak){
  gl.uniform1f(r.loc(program,'opacity'),state.opacity*Art.opacity(holeTunnelStreak));
  const data=[];
  for(const card of holeTunnelStreaks(frame)){
   const c=Math.cos(card.angle),s=Math.sin(card.angle),v=card.layer*.5;
   for(const [u,y] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
    const along=card.radius+u*card.length,across=(y-.5)*card.width;
    data.push(cx+c*along-s*across,cy-s*along-c*across,1,u,v+y*.5,card.alpha);
   }
  }
  gl.bindTexture(gl.TEXTURE_2D,streak);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STREAM_DRAW);
  gl.drawArrays(gl.TRIANGLES,0,data.length/6);
 }
 gl.disable(gl.BLEND);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
}
function drawHoleTunnelCanvas(r,state,frame){
 const g=r.ctx,w=r.canvas.width,h=r.canvas.height,focal=h*.5*holeTunnelLens;
 const {far}=frame,cx=w/2+focal*far.x/far.z,cy=h/2-focal*far.y/far.z;
 g.save();g.globalAlpha=state.opacity;
 g.fillStyle='#000';g.fillRect(0,0,w,h);
 const plane=(path,size,angle,alpha)=>{
  const img=Art.image(path);if(!img)return;
  const span=focal*size;
  g.save();g.translate(cx,cy);g.rotate(angle);g.globalAlpha=state.opacity*alpha;
  g.drawImage(img,-span/2,-span/2,span,span);g.restore();
 };
 const ready=Art.opacity(holeTunnelAperture);
 if(ready<1)plane('hole-tunnel/loading',1.57,0,1);
 plane(holeTunnelAperture,1.57,.14*frame.seconds,ready*frame.irisLight);
 r.holePatterns??=new Map();
 for(const [index,layer] of holeTunnelWalls.entries()){
  const image=Art.image(layer.material);if(!image)continue;
  let pattern=r.holePatterns.get(layer);if(!pattern){pattern=g.createPattern(image,'repeat');r.holePatterns.set(layer,pattern)}
  g.globalCompositeOperation=index?'lighter':'source-over';g.fillStyle=pattern;
  const rings=holeTunnelWall(frame,layer).map(ring=>{
   const scale=focal/ring.z;
   return {...ring,pts:holeTunnelCircle.map(([dx,dy])=>[w/2+scale*(ring.x+ring.r*dx),h/2-scale*(ring.y+ring.r*dy)])};
  });
  const matrix=new DOMMatrix(),opacity=state.opacity*Art.opacity(layer.material);
  for(let n=rings.length-1;n>0;n--){
   const near=rings[n-1],far=rings[n];
   g.globalAlpha=opacity*.5*(near.alpha+far.alpha);
   for(let i=0;i<holeTunnelSides;i++){
    const a=near.pts[i],b=near.pts[i+1],c=far.pts[i+1],d=far.pts[i];
    if(Math.min(a[0],b[0],c[0],d[0])>=w||Math.max(a[0],b[0],c[0],d[0])<0||
       Math.min(a[1],b[1],c[1],d[1])>=h||Math.max(a[1],b[1],c[1],d[1])<0)continue;
    // Fit one local affine texture plane at the centre of a small projected trapezoid.
    const du=image.width/holeTunnelSides,dv=image.height*(far.v-near.v);
    matrix.a=((b[0]-a[0])+(c[0]-d[0]))/(2*du);matrix.b=((b[1]-a[1])+(c[1]-d[1]))/(2*du);
    matrix.c=((d[0]-a[0])+(c[0]-b[0]))/(2*dv);matrix.d=((d[1]-a[1])+(c[1]-b[1]))/(2*dv);
    const u=(near.u+(i+.5)/holeTunnelSides)*image.width,v=(near.v+far.v)*.5*image.height;
    matrix.e=(a[0]+b[0]+c[0]+d[0])*.25-matrix.a*u-matrix.c*v;
    matrix.f=(a[1]+b[1]+c[1]+d[1])*.25-matrix.b*u-matrix.d*v;
    pattern.setTransform(matrix);g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineTo(...c);g.lineTo(...d);g.closePath();g.fill();
   }
  }
 }
 g.globalCompositeOperation='lighter';
 for(const light of holeTunnelLights(frame))plane(light.path,light.span,light.angle,light.alpha*Art.opacity(light.path));
 const streak=Art.image(holeTunnelStreak),streakOpacity=Art.opacity(holeTunnelStreak);
 if(streak)for(const card of holeTunnelStreaks(frame)){
  g.save();g.translate(cx,cy);g.rotate(card.angle);g.globalAlpha=state.opacity*card.alpha*streakOpacity;
  g.drawImage(streak,0,card.layer*streak.height/2,streak.width,streak.height/2,
   focal*card.radius,-focal*card.width/2,focal*card.length,focal*card.width);g.restore();
 }
 g.restore();
}
