'use strict';

// Millimetre-scale fittings measured on the 1672 × 941 Onda reference.
// +Y is down the chain. +Z points toward Rook. All lengths below are in
// image pixels in the rest plane, with the suspension point as origin.
const cedarTagPin=[704,385],cedarTagEye=115;
const cedarTagHoles=[[0,115,12],[-29,394,6],[-2,374,6],[26,394,6]];
function cedarTagMesh(){
 const vertices=[],tau=2*Math.PI;
 // Groups: distant room, fixed binding, swinging links, tag, enamel.
 const vertex=(p,n,group)=>vertices.push(...p,...n,group);
 function patch(a,b,c,d,group){
  for(const v of [a,b,c,a,c,d])vertex(v[0],v[1],group);
 }
 function torus(center,u,v,rx,ry,gauge,group,steps=36){
  u=V.unit(u);
  const w=V.cross(u,v);
  function ring(i){
   const angle=tau*i/steps,c=Math.cos(angle),s=Math.sin(angle);
   const radial=V.unit(V.add(V.mul(u,c/rx),V.mul(v,s/ry)));
   const axis=V.add(center,V.add(V.mul(u,c*rx),V.mul(v,s*ry)));
   return Array.from({length:10},(_,j)=>{
    const a=tau*j/10,n=V.add(V.mul(radial,Math.cos(a)),V.mul(w,Math.sin(a)));
    return [V.add(axis,V.mul(n,gauge)),n];
   });
  }
  let before=ring(0);
  for(let i=1;i<=steps;i++){
   const after=ring(i);
   for(let j=0;j<10;j++){
    const k=(j+1)%10;patch(before[j],before[k],after[k],after[j],group);
   }
   before=after;
  }
 }
 const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
 const wall=([x,y])=>[[x-704,y-385,-400],Z];
 patch(wall([0,0]),wall([1672,0]),wall([1672,941]),wall([0,941]),-1);
 // Two wraps pass behind the wheel. Clip their back arcs against the
 // wheel in the fragment shader. The free links alternate their planes.
 for(const dx of [-6,6])torus([dx,-30,0],[.48,0,.877],Y,35,35,4.2,0);
 torus([0,19,0],X,Y,13,21,3.65,1);
 torus([0,51,0],[.36,0,.933],Y,12,19.5,3.5,1);
 torus([0,77,0],X,Y,10.7,14,3.4,1);
 torus([0,99,0],Z,Y,12.5,19.5,3.5,1);
 // An octagonal stamped channel bends over the ceramic face.
 const outline=[[-36,87],[36,87],[84,139],[84,443],[61,468],[-63,468],[-86,443],[-86,139]];
 function loop(inset,z){
  return outline.map(([x,y])=>[x-Math.sign(x)*inset,y+(y<200?1:-1)*inset,z]);
 }
 function strip(a,b,group){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length;
   const n=V.unit(V.cross(V.sub(a[j],a[i]),V.sub(b[i],a[i])));
   patch([a[i],n],[a[j],n],[b[j],n],[b[i],n],group);
  }
 }
 const back=loop(0,-5),lip=loop(0,3),top=loop(3,6),edge=loop(6,6),face=loop(8,4);
 strip(back,lip,2);strip(lip,top,2);strip(top,edge,2);strip(edge,face,2);
 for(const [side,normal] of [[face,Z],[back,[0,0,-1]]]){
  for(let i=1;i<side.length-1;i++)for(const p of [side[0],side[i],side[i+1]])vertex(p,normal,3);
 }
 for(const [x,y,r] of cedarTagHoles){
  const bore=z=>Array.from({length:40},(_,i)=>[x+r*Math.cos(i*tau/40),y+r*Math.sin(i*tau/40),z]);
  strip(bore(4),bore(-5),2);
  if(y===cedarTagEye)torus([x,y,5],X,Y,16.4,16.4,4.3,2,56);
 }
 return new Float32Array(vertices);
}

// The short chain moves with the tag's weight. The tag can also twist
// about the eye, but the upper link stays attached to the handwheel.
function cedarTagPose(t,focus,lamp){
 const swing=.062*Math.exp(-.65*t)*Math.sin(8.2*t)+.0035*Math.sin(3.7*t);
 const twist=.19*Math.exp(-.41*t)*Math.sin(4.85*t+.52)+.036*Math.sin(2.1*t)-.09*focus;
 const tilt=.036*Math.exp(-.6*t)*Math.cos(6*t)-.024*focus;
 const light=lamp<0?0:smoothStep(clamp(lamp/.65,0,1))*(1-smoothStep(clamp((lamp-2.3)/1.4,0,1)));
 return {swing,twist,tilt,light};
}

function cedarTagProgram(gl){
 const pin=cedarTagPin.join('.,')+'.';
 const vertex=`
  attribute vec3 point,normal;
  attribute float part;
  uniform vec3 angles;
  uniform vec4 camera;
  varying vec3 local,N;
  varying float group;
  mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
  void main(){
   local=point;N=normal;group=part;
   vec3 p=point;
   if(part>1.5){
    p.y-=${cedarTagEye}.;
    p.xz=rot(angles.y)*p.xz;
    p.yz=rot(angles.z)*p.yz;
    N.xz=rot(angles.y)*N.xz;
    N.yz=rot(angles.z)*N.yz;
    p.y+=${cedarTagEye}.;
   }
   if(part>.5){
    p.xy=rot(angles.x)*p.xy;
    N.xy=rot(angles.x)*N.xy;
   }
   float w=part<0.?1.:1.-p.z/1780.;
   vec2 xy=p.xy+(vec2(${pin})-camera.xy)*w;
   gl_Position=vec4(xy*camera.zw,-p.z*.001,w);
  }`;
 const fragment=`
  precision highp float;
  varying vec3 local,N;
  varying float group;
  uniform sampler2D room,original;
  uniform vec2 torch;
  uniform float swing;
  void main(){
   vec2 p=local.xy;
   vec2 uv=(p+vec2(${pin}))/vec2(1672.,941.);
   float beam=1.-smoothstep(20.,316.,length((p-vec2(torch.x,235.))*vec2(1.,.76)));
   float light=torch.y*beam;
   vec3 n=normalize(N);
   vec3 col;
   if(group<-.5){
    col=texture2D(room,uv).rgb;
    // Contact shadows below the binding and the hanging chain.
    float wrap=length((p-vec2(-5.,-27.))*vec2(1.3,1.));
    float cable=length(vec2(p.x+15.+p.y*swing,max(0.,abs(p.y-66.)-42.)));
    col*=1.-.53*(1.-smoothstep(13.,42.,wrap))-.36*(1.-smoothstep(0.,23.,cable));
    col+=light*vec3(.103,.084,.048);
   }else if(group>2.5){
    ${cedarTagHoles.map(([x,y,r])=>'if(distance(p,vec2('+x+'.,'+y+'.))<'+r+'.)discard;').join('\n    ')}
    col=texture2D(original,uv).rgb;
    // Only the gold leaf and crazed glaze respond strongly to the lamp.
    float gold=smoothstep(.21,.42,col.r-col.b);
    float streak=1.-smoothstep(1.,36.,abs(p.x+p.y*.16+350.*n.x-25.));
    col=col*(.98+.065*n.x)+vec3(.96,.83,.62)*(.035+.14*gold)*streak;
    col=mix(col,vec3(1.,.968,.91),light*(.27+.16*gold));
   }else{
    if(group<.5&&local.z<0.&&p.y<-.6)discard;
    vec3 v=reflect(vec3(0.,0.,-1.),n);
    float top=pow(max(0.,dot(v,normalize(vec3(.25,-.79,.6)))),8.);
    float strip=pow(max(0.,1.-abs(v.x-.53)),14.);
    float warm=pow(max(0.,1.-abs(v.y+.44)),11.);
    float window=pow(max(0.,1.-abs(v.x+.66)),9.);
    float d=max(0.,dot(n,normalize(vec3(.44,-.69,.52))));
    vec3 alloy=group<1.5?vec3(.73,.32,.114):vec3(.64,.396,.21);
    col=alloy*(.13+.56*d)+vec3(1.,.7,.37)*(top+.82*strip+.62*warm)+vec3(.53,.61,.72)*.61*window;
    col+=vec3(.34,.26,.15)*light;
    col*=.975+.025*sin(p.x*.41+sin(p.y*.73)+sin(p.x*.17));
    if(group>1.5&&local.z<3.)col*=.47;
   }
   gl_FragColor=vec4(col,1.);
  }`;
 return linkCedarProgram(gl,vertex,fragment);
}
function linkCedarProgram(gl,vertex,fragment){
 const program=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,src);gl.compileShader(shader);
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return null}
 return program;
}

// Cache the small prop renderer across visits. The UI keeps the original
// full painting underneath while loading, on context loss and for print.
let cedarTagViewer=null;
function cedarRenderer(room,original,mesh,compile,onLoss){
 const canvas=document.createElement('canvas');
 canvas.className='cedar-inspection';canvas.setAttribute('aria-hidden','true');
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true});
 if(!gl)return null;
 const program=compile(gl);
 if(!program)return null;
 gl.useProgram(program);
 gl.enable(gl.DEPTH_TEST);gl.clearColor(.020,.063,.094,1);
 const vertices=mesh(),buffer=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
 for(const [key,n,offset] of [['point',3,0],['normal',3,12],['part',1,24]]){
  const index=gl.getAttribLocation(program,key);
  gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,n,gl.FLOAT,false,28,offset);
 }
 const loc=id=>gl.getUniformLocation(program,id);
 for(const [slot,id,img] of [[0,'room',room],[1,'original',original]]){
  gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);gl.uniform1i(loc(id),slot);
 }
 canvas.addEventListener('webglcontextlost',()=>{canvas.remove();onLoss()});
 function fit(w,h,contain=false){
  const ratio=Math.min(devicePixelRatio||1,2560/w,1512/h,3);
  const cols=Math.round(w*ratio),rows=Math.round(h*ratio);
  if(canvas.width!==cols||canvas.height!==rows){
   canvas.width=cols;canvas.height=rows;
   const view=Math.min(cols,Math.round(rows*1672/941));
   const height=contain?Math.min(rows,Math.round(cols*941/1672)):rows;
   gl.viewport(Math.floor((cols-view)*.5),Math.floor((rows-height)*.5),view,height);
  }
 }
 function paint(){
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLES,0,vertices.length/7);
 }
 return {canvas,gl,loc,fit,paint};
}
function makeCedarTagViewer(room,original){
 const viewer=cedarRenderer(room,original,cedarTagMesh,cedarTagProgram,()=>{cedarTagViewer=null});
 if(!viewer)return null;
 const {canvas,gl,loc,fit,paint}=viewer;
 const eye=loc('camera'),angles=loc('angles'),torch=loc('torch'),turn=loc('swing');
 function draw(w,h,focus,t,lamp){
  fit(w,h);
  const {swing,twist,tilt,light}=cedarTagPose(t,focus,lamp);
  const width=Math.min(1672,941*w/h),height=941;
  const start=Math.min(836,620+width*.13);
  const zoom=1+.36*focus;
  const x=start+(704-start)*focus,y=470.5+101*focus;
  gl.uniform4f(eye,x,y,2*zoom/width,-2*zoom/height);
  gl.uniform3f(angles,swing,twist,tilt);
  gl.uniform2f(torch,105-146*smoothStep(clamp(lamp/1.28,0,1)),light);
  gl.uniform1f(turn,swing);
  paint();
 }
 return {canvas,draw};
}
function showCedarTag(key){
 const camera=backdrop.querySelector('.story-camera');
 if(!camera?.isConnected)return;
 camera.dataset.cue=key;
 if(camera.dataset.inspect)return;
 camera.dataset.inspect='tag';
 // The camera keeps a high-resolution still for reduced motion, no
 // WebGL, or a lost context. Frame by height in a narrow phone panel.
 camera.style.backgroundSize='auto 100%';
 camera.style.backgroundPosition='42% center';
 if(!globalThis.requestAnimationFrame||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
  camera.dataset.pose='still';return;
 }
 let first,previous,focus=0,lastKey,litAt;
 function frame(now){
  if(!camera.isConnected||storyBackdrop!=='cedar-valve-mark')return;
  const cue=camera.dataset.cue;
  if(!cedarTagViewer){
   const room=Art.image('art/cedar-valve-bare.webp'),original=Art.image('art/cedar-valve-mark.webp');
   if(!room||!original){
    if(!Art.faults.has('art/cedar-valve-bare.webp')&&!Art.faults.has('art/cedar-valve-mark.webp'))requestAnimationFrame(frame);
    return;
   }
   cedarTagViewer=makeCedarTagViewer(room,original);
   if(!cedarTagViewer){camera.dataset.pose='still';return}
  }
  const {canvas,draw}=cedarTagViewer;
  if(canvas.parentElement!==camera)camera.appendChild(canvas);
  const w=camera.clientWidth,h=camera.clientHeight;
  if(w&&h){
   first??=now;
   const dt=Math.min(80,now-(previous??now))/1000;
   previous=now;
   if(cue!==lastKey){
    if(cue==='cedarPhotograph')litAt=now;
    lastKey=cue;
   }
   const close=cue==='cedarMark';
   focus=clamp(focus+(close?1:-1)*dt/1.68,0,1);
   const pose=focus===1?'detail':focus===0?'wide':'travel';
   if(camera.dataset.pose!==pose)camera.dataset.pose=pose;
   draw(w,h,smoothStep(focus),(now-first)/1000,litAt==null?-1:(now-litAt)/1000);
  }
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
