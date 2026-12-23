'use strict';

// Orthographic insert measured on the 1672 × 941 Brass Spire table.
// Positive Z towards the lens. Groups 1–2 are the reels, 3–6 the guides.
const archAxles=[[601,291,208],[1080,290,208],[493,510,29],[1194,506,29],[705,536,14],[980,536,14]];
function archRecorderMesh(){
 const data=[],tau=2*Math.PI;
 function quad(a,b,c,d,part){
  for(const v of [a,b,c,a,c,d])data.push(...v,part);
 }
 const plane=(x,y)=>[x,y,0,0,0,1];
 quad(plane(0,0),plane(1672,0),plane(1672,941),plane(0,941),0);
 for(const [i,[x,y,r]] of archAxles.entries()){
  function rim(angle,radius,z,lean=0){
   const c=Math.cos(angle),s=Math.sin(angle);
   return [x+c*radius,y+s*radius,z,c*Math.sin(lean),s*Math.sin(lean),Math.cos(lean)];
  }
  function band(a,b,profile){
   let l,r;
   for(const p of profile){
    const u=rim(a,...p),v=rim(b,...p);
    if(l)quad(l,r,v,u,i+1);
    l=u;r=v;
   }
  }
  if(i>1){
   for(let k=0;k<64;k++)band(k*tau/64,(k+1)*tau/64,[[0,1],[r-2,1],[r,0,1]]);
   continue;
  }
  // Three rounded sector punches with turned lips. The tape lies below
  // the flange. Keep the spindle screw and its brass seat on the axle.
  function punch(j){
   const theta=j*Math.PI/180;
   const d=Math.max(0,Math.abs(j)-28)/8;
   const bevel=1-Math.sqrt(Math.max(0,1-d*d));
   return [69/Math.cos(theta*.42)+20*bevel,173-25*bevel];
  }
  for(let k=0;k<3;k++){
   const angle=j=>-tau/4+k*tau/3+j*Math.PI/180;
   for(let j=-60;j<60;j++){
    const a=angle(j),b=angle(j+1);
    band(a,b,[[0,3],[r-1,3],[r,2,1]]);
    band(a,b,[[0,14],[47,14],[52,11,1]]);
    if(j< -36||j>=36)band(a,b,[[49,10],[202,10],[205,9,.7],[r,4,1.3]]);
    else{
     function edge(t){
      const [lo,hi]=punch(t),a=angle(t);
      return [[49,10],[lo-2,10],[lo,8,1],[lo,4,1.5],
       [hi,4,-1.5],[hi,8,-1],[hi+2,10],[202,10],[205,9,.7],[r,4,1.3]].map(p=>rim(a,...p));
     }
     const u=edge(j),v=edge(j+1);
     for(let s=0;s<9;s++)if(s!==3)quad(u[s],v[s],v[s+1],u[s+1],i+1);
    }
   }
  }
 }
 return new Float32Array(data);
}

function archRecorderProgram(gl){
 return linkCedarProgram(gl,`
  attribute vec3 point,normal;
  attribute float part;
  uniform vec2 angles;
  uniform float travel;
  varying vec3 local,N;
  varying vec2 screen;
  varying float group;
  void main(){
   local=point;group=part;screen=point.xy;N=normal;
   if(part>.5){
    vec3 hub=${archAxles.map(([x,y,r],i)=>'part<'+(i+1)+'.5?vec3('+x+'.,'+y+'.,'+r+'.):').join('')}vec3(0.);
    float a=part<1.5?angles.x:part<2.5?angles.y:-travel/hub.z;
    mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));
    screen=hub.xy+R*(point.xy-hub.xy);
    N.xy=R*normal.xy;
   }
   gl_Position=vec4(screen.x/836.-1.,1.-screen.y/470.5,-.01*point.z,1.);
  }`,`
  precision highp float;
  uniform sampler2D room;
  uniform vec2 radii;
  uniform float lamp;
  varying vec3 local,N;
  varying vec2 screen;
  varying float group;
  float grain(vec2 uv){return fract(52.982*fract(dot(uv,vec2(.06711,.005837))))-.5;}
  void main(){
   vec3 color=texture2D(room,local.xy/vec2(1672.,941.)).rgb;
   if(group<.5){
    vec2 d=(screen-vec2(908.,671.))/30.;
    color+=lamp*vec3(1.,.48,.095)*(.32*exp(-dot(d,d))+.78*exp(-6.*dot(d,d)));
   }else if(group<2.5&&local.z<10.5){
    vec2 hub=group<1.5?vec2(601.,291.):vec2(1080.,290.);
    vec2 v=screen-hub;
    float r=length(v);
    vec2 dir=v/max(.01,r);
    float hair=grain(vec2(floor(2.*r),0.));
    float worn=grain(floor(local.xy));
    // Fixed raking light. Only the finish and rims travel with the drum.
    float key=pow(max(0.,dot(dir,vec2(-.84,-.543))),9.);
    float sky=pow(max(0.,dot(dir,vec2(.79,-.613))),12.);
    float fill=pow(max(0.,dot(dir,vec2(.71,.704))),14.);
    if(local.z<3.5){
     float spool=group<1.5?radii.x:radii.y;
     float ring=.82+.48*hair+.085*worn+.17*sin(2.3*r);
     color=vec3(.29,.144,.091)*ring+vec3(.23,.15,.115)*fill;
     color*=1.-.72*smoothstep(spool-1.,spool+1.,r);
     float slice=abs(mod(atan(local.x-hub.x,hub.y-local.y)+1.0472,2.0944)-1.0472);
     float edge=min((.625-slice)*r,min(r-69.,173.-r));
     color*=.28+.72*smoothstep(0.,16.,edge);
    }else{
     float scratch=grain(vec2(floor(r),floor(atan(local.y-hub.y,local.x-hub.x)*5.)));
     color=vec3(.57,.417,.34)+vec3(.48,.386,.28)*key+vec3(.13,.178,.27)*sky+vec3(.34,.268,.20)*fill;
     color+=.078*hair+.093*worn+.059*scratch+.022*sin(r*1.9);
     color+=.18*exp(-abs(r-198.))-.17*exp(-abs(r-196.));
     color*=.73+.27*smoothstep(50.,68.,r);
     float edge=dot(normalize(N),vec3(-.69,-.69,.22));
     color=color*clamp(N.z+.49*edge,.08,1.)+vec3(.82,.67,.51)*pow(max(0.,edge),4.);
    }
   }
   gl_FragColor=vec4(color,1.);
  }`);
}

// The area of the two tape packs stays constant. Both reels pay the same
// length across the head but turn at different speeds as the pack transfers.
function archTapePose(fraction,count){
 const big=191,small=155,delta=big**2-small**2;
 const left=Math.sqrt(big**2-delta*fraction),right=Math.sqrt(small**2+delta*fraction);
 // One revolution per typical six-second call at the mean pack radius.
 const turns=count*2*Math.PI/(big-small);
 return {left,right,a:(left-big)*turns,b:(small-right)*turns,travel:delta*turns*fraction/2};
}
let archPlayback=null,archRecorderViewer=null;
function operateArchRecorder(key,action){
 const t=archPlayback;
 if(t?.key!==key||!t.camera.isConnected)return;
 const [actor,line]=archTalk[key];
 if(action==='hold'){
  if(t.paused||t.finished)return;
  t.offset=AudioDeck.recordedTime(t.voice)??t.offset;
  t.paused=true;
  AudioDeck.stopVoice();
 }else{
  if(!t.paused)t.offset=0;
  t.finished=t.paused=false;
  AudioDeck.speak(line,actor,t.offset);
 }
}

function archTapeDisplay(ctx,t,ratio){
 ctx.clearRect(0,0,440,114);
 const amber='#ffba66',aqua='#8cf2d4';
 ctx.shadowBlur=7;ctx.shadowColor='#fb6e20';
 ctx.font='bold 29px monospace';ctx.fillStyle=amber;
 const status=t.paused?'HOLD':t.finished?'END':t.active?'PLAY':'TEXT';
 ctx.fillText(status+'  '+String(t.index+1).padStart(2,'0')+' / '+String(t.count).padStart(2,'0'),11,35);
 ctx.fillText(t.offset.toFixed(1).padStart(4,'0')+'s',337,35);
 ctx.shadowColor='#20c9a5';ctx.shadowBlur=4;
 for(let i=0;i<96;i++){
  const h=t.strip?Math.round(29*Math.max(t.strip.levels[2*i],t.strip.levels[2*i+1])):0;
  ctx.fillStyle=i/96<ratio?amber:aqua;
  ctx.fillRect(12+i*4.35,75-h,2.8,h*2+2);
 }
 ctx.shadowBlur=0;ctx.fillStyle='#1b0a0038';
 for(let y=0;y<114;y+=3)ctx.fillRect(0,y,440,1);
}

function showArchRecorder(key,index,count){
 const camera=backdrop.querySelector('.story-camera');
 if(!camera?.isConnected||!camera.getBoundingClientRect||!globalThis.requestAnimationFrame)return;
 const [actor,line]=archTalk[key],voice=VoiceBank.key(line,actor);
 const t=archPlayback={camera,voice,key,index,count,offset:0,paused:false,finished:false};
 AudioDeck.voiceStrip(voice).then(strip=>{t.strip=strip});
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const glass=camera.querySelector('.tape-glass')||document.createElement('canvas');
 glass.width=440;glass.height=114;glass.className='tape-glass';
 glass.setAttribute('aria-hidden','true');camera.appendChild(glass);
 const ctx=glass.getContext('2d');
 const keys=document.createElement('div');
 keys.className='tape-controls';
 keys.innerHTML=[['previous',index?'Previous transmission':'Restart first transmission'],
  ['play','Play or resume'],['hold','Pause recording'],['next',index+1<count?'Next transmission':'Close the flight log']]
  .map(([action,title])=>button('', 'arch:'+action,'tape-key',title)).join('');
 ui.appendChild(keys);
 let prev='',lastSize='',noGl=reduced;
 function frame(){
  if(t!==archPlayback||!camera.isConnected||!keys.isConnected||storyBackdrop!=='arch-recorder')return;
  const clock=AudioDeck.recordedTime(voice);
  if(clock!=null){t.offset=clock;t.active=true}
  else if(t.active&&!t.paused){
   t.finished=true;t.active=false;
   if(t.strip)t.offset=t.strip.seconds;
  }
  const rect=camera.getBoundingClientRect(),{width:w,height:h}=rect;
  const size=[rect.x,rect.y,w,h,devicePixelRatio].join();
  const resize=lastSize!==size;
  if(resize){
   lastSize=size;
   const s=Math.min(w/1672,h/941),x=(w-s*1672)/2,y=(h-s*941)/2;
   glass.style.cssText='left:'+(x+s*402)+'px;top:'+(y+s*624)+'px;width:'+s*440+'px;height:'+s*114+'px';
   keys.style.cssText='left:'+(rect.x+x+1129*s)+'px;top:'+(rect.y+y+669*s)+'px;width:'+313*s+'px;height:'+Math.max(36,84*s)+'px';
  }
  const ratio=t.strip?Math.min(1,t.offset/t.strip.seconds):0;
  const state=[t.paused,t.active,t.finished,!!t.strip,Math.floor(t.offset*30)].join();
  if(state!==prev||resize){
   if(ctx)archTapeDisplay(ctx,t,ratio);
   keys.children[1].setAttribute('aria-pressed',String(t.active&&!t.paused));
   keys.children[2].setAttribute('aria-pressed',String(t.paused));
   if(!noGl&&!archRecorderViewer){
    const room=Art.image('art/arch-recorder.webp');
    if(room){
     archRecorderViewer=cedarRenderer(room,room,archRecorderMesh,archRecorderProgram,()=>{archRecorderViewer=null});
     if(archRecorderViewer)archRecorderViewer.u=['angles','radii','travel','lamp'].map(archRecorderViewer.loc);
     else noGl=true;
    }
   }
   if(!noGl&&archRecorderViewer){
    const {canvas,gl,u,fit,paint}=archRecorderViewer;
    if(canvas.parentElement!==camera)camera.insertBefore(canvas,glass);
    fit(w,h,true);
    const pose=archTapePose((index+ratio)/count,count);
    gl.uniform2f(u[0],pose.a,pose.b);gl.uniform2f(u[1],pose.left,pose.right);
    gl.uniform1f(u[2],pose.travel);
    const level=t.strip?.levels[Math.floor(ratio*192)]||0;
    gl.uniform1f(u[3],t.active&&!t.paused ? .54+level*.54 : 0);
    paint();
   }
   if(noGl||archRecorderViewer)prev=state;
  }
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
