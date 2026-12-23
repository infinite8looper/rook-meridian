'use strict';

// The centre, last red tick and full-scale tick were measured on cedar-frost.
// The pointer and the brass retaining screw sit in front of the ivory dial.
function cedarPressurePose(t){
 const travel=smoothStep(clamp((t-.42)/2.28,0,1)),impact=Math.max(0,t-2.7);
 return {
  angle:-.15-3.61*travel+.072*Math.exp(-10*impact)*Math.abs(Math.sin(29*impact)),
  ice:smoothStep(clamp((t-.62)/4.18,0,1)),
  lamp:.5+.5*Math.cos(4.4*t)
 };
}
function cedarPressureMesh(){
 const points=[];
 function triangle(a,b,c,id){
  const n=V.unit(V.cross(V.sub(b,a),V.sub(c,a)));
  for(const p of [a,b,c])points.push(...p,...n,id);
 }
 function face(a,b,c,d,id){
  triangle(a,b,c,id);triangle(a,c,d,id);
 }
 face([0,0,-10],[1672,0,-10],[1672,941,-10],[0,941,-10],-1);
 // Folded ridge on the needle. Its upper edge catches the caged light.
 for(const side of [-1,1]){
  const a=[-6,4.5*side,3],b=[102,1.2*side,3];
  face(a,b,[102,0,4],[-6,0,6],0);
  face(a,[-6,4.5*side,1],[102,1.2*side,1],b,0);
 }
 const polar=(i,r,z)=>[r*Math.cos(i*Math.PI/24),r*Math.sin(i*Math.PI/24),z];
 for(let i=0;i<48;i++){
  face(polar(i,11.5,4),polar(i+1,11.5,4),polar(i+1,8,10),polar(i,8,10),1);
  triangle([0,0,10],polar(i,8,10),polar(i+1,8,10),1);
 }
 return new Float32Array(points);
}

function cedarPressureProgram(gl){
 return linkCedarProgram(gl,`
  attribute vec3 point,normal;
  attribute float part;
  uniform vec2 axis;
  varying vec2 xy;
  varying vec3 n;
  varying float group;
  void main(){
   group=part;
   mat2 turn=mat2(axis.x,axis.y,-axis.y,axis.x);
   vec2 p=point.xy;
   n=normal;
   if(part==0.){
    p=turn*p;
    n.xy=turn*n.xy;
    if(n.z<0.)n=-n;
   }
   xy=part<0.?p:p+vec2(1463.,485.);
   gl_Position=vec4(xy/vec2(836.,-470.5)+vec2(-1.,1.),-.03*point.z,1.);
  }`,`
  precision highp float;
  uniform sampler2D room,original;
  uniform vec2 axis;
  uniform float seconds,ice,lamp;
  varying vec2 xy;
  varying vec3 n;
  varying float group;
  float hash(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p){
   vec2 a=floor(p),d=fract(p);
   d=d*d*(3.-2.*d);
   return mix(mix(hash(a),hash(a+vec2(1.,0.)),d.x),
              mix(hash(a+vec2(0.,1.)),hash(a+1.),d.x),d.y);
  }
  vec3 glass(vec3 base,vec2 uv,float radius){
   // Ice nucleates at the steel rim, the gallery rail and the desk.
   // Both registered plates use the same coordinates throughout the shot.
   vec3 frozen=texture2D(original,uv).rgb;
   if(ice>=1.)return frozen;
   float rail=abs(xy.y-237.+.00036*(xy.x-683.)*(xy.x-683.));
   float desk=length(max(abs(xy-vec2(501.,495.))-vec2(170.,6.),0.));
   float source=min(1.-radius,min(rail,desk)/535.);
   float grains=.18*noise(.017*xy)+.11*noise(.067*xy)+.06*noise(.32*xy);
   float front=ice-(.04+.84*source+grains);
   float coat=smoothstep(-.04,.11,front);
   // Vanishing airborne crystals advect toward the release on the right.
   vec2 wind=xy*vec2(.005,.015)-seconds*vec2(2.2,-.29);
   float mist=noise(wind)*noise(2.4*wind+seconds*.72);
   float cold=ice*(1.-ice);
   vec3 rim=vec3(.62,.83,1.)*(cold*(.54*mist+.29*max(0.,1.-abs(front)*21.)));
   return mix(base,frozen,coat)+rim;
  }
  void main(){
   vec2 uv=xy/vec2(1672.,941.);
   vec2 offset=xy-vec2(1463.,485.);
   vec3 col=texture2D(room,uv).rgb;
   if(group<0.){
    float r=length((xy-vec2(598.,439.))/vec2(512.,550.));
    if(r<1.)col=mix(col,glass(col,uv,r),1.-smoothstep(.968,1.,r));
    vec2 q=offset-vec2(-2.,5.);
    float shadow=length(q-axis*clamp(dot(q,axis),0.,101.));
    col*=1.-.47*(1.-smoothstep(0.,7.,shadow));
    // Red stop on the last graduation remains fixed under the pointer.
    if(offset.x<0.&&offset.y>30.&&offset.y<61.)
     col=mix(col,vec3(.56,.095,.039),.85*(1.-smoothstep(2.,4.,abs(length(offset)-100.))));
    float glow=length((xy-vec2(1490.,108.))/vec2(130.,164.));
    col*=1.-(1.-lamp)*vec3(.48,.64,.71)*(1.-smoothstep(.22,1.38,glow));
    col+=vec3(.12,.061,.015)*lamp*(1.-smoothstep(.29,2.3,glow));
   }else{
    float lit=max(0.,dot(n,normalize(vec3(.23,-.84,.54))));
    col=group<.5?vec3(.71,.078,.031):vec3(.51,.30,.15);
    col*=.42+.99*lit;
    if(group>.5&&abs(offset.x-.61*offset.y)<1.4&&length(offset)<6.5)col*=.29;
   }
   gl_FragColor=vec4(col,1.);
  }`);
}

let cedarPressureViewer=null;
function showCedarPressure(key){
 const camera=backdrop.querySelector('.story-camera');
 if(!camera?.isConnected)return;
 camera.dataset.cue=key;
 if(camera.dataset.inspect)return;
 camera.dataset.inspect='pressure';
 if(!globalThis.requestAnimationFrame||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
  camera.dataset.pose='still';return;
 }
 const voice=VoiceBank.key(archTalk.gauge[1],archTalk.gauge[0]);
 let previous,time=key==='gauge'?0:5;
 function frame(now){
  if(!camera.isConnected||storyBackdrop!=='cedar-frost')return;
  if(!cedarPressureViewer){
   const room=Art.image('art/cedar-vent.webp'),original=Art.image('art/cedar-frost.webp');
   if(!room||!original){
    if(!Art.faults.has('art/cedar-vent.webp')&&!Art.faults.has('art/cedar-frost.webp'))requestAnimationFrame(frame);
    return;
   }
   cedarPressureViewer=cedarRenderer(room,original,cedarPressureMesh,cedarPressureProgram,()=>{cedarPressureViewer=null});
   if(!cedarPressureViewer){camera.dataset.pose='still';return}
   const {loc}=cedarPressureViewer;
   cedarPressureViewer.uniforms=['axis','ice','lamp','seconds'].map(loc);
  }
  const {canvas,gl,fit,paint,uniforms}=cedarPressureViewer;
  const [axis,ice,lamp,seconds]=uniforms;
  if(canvas.parentElement!==camera)camera.appendChild(canvas);
  const w=camera.clientWidth,h=camera.clientHeight;
  const track=camera.dataset.cue==='gauge'?AudioDeck.recordedTime(voice):null;
  const dt=(now-(previous??now))*.001;
  previous=now;
  // Continue without replay on a new line, skipped audio or muted voice.
  time=track!=null&&time<4.8?Math.max(time,track):time+dt;
  if(w&&h){
   fit(w,h,true);
   const pose=cedarPressurePose(time);
   gl.uniform2f(axis,Math.cos(pose.angle),Math.sin(pose.angle));
   gl.uniform1f(ice,pose.ice);gl.uniform1f(lamp,pose.lamp);gl.uniform1f(seconds,time);
   paint();
   const state=pose.ice===1?'frozen':'venting';
   if(camera.dataset.pose!==state)camera.dataset.pose=state;
  }
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
