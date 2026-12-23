'use strict';
function localHoleVariant(system,destination){
 return passage(system,destination)?.holeEffects?.[system]||'standard';
}
// Field geometry stays in the gate's coordinate frame as the pilot banks or flies past.
function gateFieldState(e,t){
 const engaged=transit?.e===e,charging=engaged?smoothStep(clamp(transit.age/Math.max(.45,transit.align),0,1)):0;
 const npcCharge=clamp(((e.chargedUntil||0)-t)/.6,0,1);
 const basis=V.basis(e.yaw,e.pitch,e.roll);
 const field={pos:e.pos,basis,radius:e.scale*(e.choirGate?1.22:e.kind==='hole'?2.7:e.kind==='lane'?1.45:1.94),
  kind:e.choirGate?'hypergate':e.kind,phase:t+e.id*.731,charge:Math.max(charging,npcCharge),offline:e.kind==='lane'&&laneOffline(e)};
 if(e.kind==='hole'){
  field.holeActivationAge=holeActivationAge(e,t);
  field.holeVariant=localHoleVariant(e.system||p?.system,e.destination);
  // The FX socket on the phantom hull sits on its approach side, with local Y and Z reversed.
  field.pos=mountToWorld([-1.1679,-.438,-58.2482],e.pos,basis,e.scale/25);
  field.basis=[basis[0],V.mul(basis[1],-1),V.mul(basis[2],-1)];
 }
 return field;
}
// The cloud originates outside the passage. At the hold point its wisps
// have already passed the windshield, leaving the actual opening invisible.
// Tie the inner flow to the transit plane and keep the distant cloud intact.
const holeLight={
 standard:[.35,.53,1],light:[.72,.78,1],red:[1,.21,.18],orange:[1,.58,.14],green:[.36,1,.47]
};
function renderHoleEye(r,e,f){
 if(!r.field)return;
 const offset=V.sub(e.pos,r.cam.eye),range=V.len(offset)/e.scale;
 if(range>=54)return;
 const axis=Math.abs(V.dot(offset,f.basis[2]))/e.scale;
 const fade=smoothStep(clamp((axis-.28)/.77,0,1))*(1-smoothStep(clamp((range-22)/32,0,1)));
 if(fade<=0)return;
 r.field({kind:'holeEye',pos:e.pos,basis:f.basis,radius:e.scale*(2.46+.31*f.charge),
  phase:f.phase,charge:fade*(.75+.25*f.charge),tint:holeLight[f.holeVariant]||holeLight.standard});
}
function renderGateField(e,r,t){
 if(e.kind==='ring'||dist(r.cam.eye,e.pos)>e.scale*790)return;
 const field=gateFieldState(e,t);
 if(field.offline)return;
 if(e.kind==='hole'){
  renderHoleEye(r,e,field);
  renderHoleCloud(r,e,field);
  if(r.gl||r.faces)renderHoleActivation(r,e,field);
  return;
 }
 r.field?.(field);
 if(e.choirGate){
  const light={mode:7,signal:[field.phase,field.charge,0,1]};
  const simple=dist(e.pos,r.cam.eye)>e.scale*42;
  r.mesh(simple?'choir-jump-shell':'choir-jump-frame',()=>Models.choirGate(simple),e.pos,e.scale,field.basis,light,'#ffffff','art/material-choir.webp');
  const side=V.dot(V.sub(r.cam.eye,e.pos),field.basis[2])<0?-1:1;
  for(let k=0;k<24;k++){
   const a=Math.PI/2+k*Math.PI/12,radius=1.29+.10*Math.cos(3*(a-Math.PI/2)),wave=.5+.5*Math.cos(field.phase*2-3*a);
   const crest=Math.sin(k*Math.PI/8)**4;
   const ring=mountToWorld([radius*Math.cos(a),radius*Math.sin(a),side*(.24+.44*crest)*.62],e.pos,field.basis,e.scale);
   r.glow(ring,'#9ae7b6',e.scale*(.024+.083*wave**3+.065*field.charge));
  }
  return;
 }
 if(e.kind==='gate'){
  r.mesh('gate-rotor',Models.gateRotor,e.pos,e.scale,gateRotorBasis(e,field));
 }
 if(e.kind==='lane'){
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,z=(field.phase*1.34%1-.5)*1.19;
   const at=mountToWorld([1.40*Math.cos(a),1.40*Math.sin(a),z],e.pos,field.basis,e.scale);
   r.glow(at,'#92eed8',e.scale*.10);
  }
  return;
 }
 const b=field.basis,col=e.kind==='lane'?'#76dbc9':'#7cbcf9',pulse=field.phase*(e.kind==='lane'?1.45:.65);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,flash=(.5+.5*Math.cos(pulse*2-a))**5;
  const local=(z,angle,reach)=>[Math.cos(angle)*reach,Math.sin(angle)*reach,z];
  for(const side of [-1,1]){
   const extent=1.91-field.charge*.09;
   const foot=mountToWorld(local(.22*side,a,extent),e.pos,b,e.scale),tip=mountToWorld(local(.32*side,a+.11,extent-.055),e.pos,b,e.scale);
   r.beam(foot,tip,col,e.scale*(.009+.008*flash));r.glow(tip,col,e.scale*(.03+.12*flash));
  }
 }
}
function drawCanvasAirlockRim(r,f){
 const ctx=r.ctx,{width,height}=r.canvas;
 // The camera may be metres from the rim. Project every segment in the
 // plane of the hatch and clip the light to the physical opening in the sill.
 function trace(points){
  const depths=points.map(p=>V.dot(V.sub(p,r.cam.eye),r.cam.basis[2]));
  const visible=depths.some(z=>z<.21)?r.clipFace(points,depths,.21):points;
  for(let i=0;i<visible.length;i++){
   const q=r.project(visible[i]);
   if(i)ctx.lineTo(q.x*width,q.y*height);else ctx.moveTo(q.x*width,q.y*height);
  }
  if(visible.length)ctx.closePath();
 }
 ctx.save();
 if(r.cam.eye[1]>f.sill[0][1]){
  ctx.beginPath();trace(f.sill);ctx.clip();
 }
 ctx.globalCompositeOperation='screen';ctx.globalAlpha=f.charge;
 const stops=[[.48,'#000000'],[.55,'#080701'],[.61,'#181403'],[.66,'#372d05'],[.70,'#65530b'],[.73,'#a38416'],
  [.75,'#e7bb26'],[.77,'#d7b323'],[.79,'#977a14'],[.82,'#65530b'],[.85,'#372d05'],[.89,'#181403'],[.94,'#080701'],[.98,'#000000']];
 const point=(a,rad)=>{
  const wave=.009*Math.sin(10*a-f.phase*1.3)+.007*Math.cos(3*a+f.phase*.64);
  return [f.pos[0]+Math.cos(a)*(rad+wave)*f.radius,f.pos[1],f.pos[2]+Math.sin(a)*(rad+wave)*f.radius];
 };
 const screen=p=>{const q=r.project(p);return [q.x*width,q.y*height,q.z]};
 // Each sector interpolates continuously in screen space along its normal.
 // Its inner and outer edge keep their own perspective and move as the eye descends.
 for(let i=0;i<80;i++){
  const a=i*Math.PI/40,b=(i+1)*Math.PI/40,mid=(a+b)/2;
  const inner=point(mid,.48),outer=point(mid,.98),start=screen(inner),end=screen(outer);
  if(start[2]<=.21&&end[2]<=.21)continue;
  const left=screen(point(a,.76)),right=screen(point(b,.76));
  const tangent=[right[0]-left[0],right[1]-left[1]],length=Math.hypot(...tangent);
  if(length<1e-6)continue;
  const normal=[-tangent[1]/length,tangent[0]/length],span=(end[0]-start[0])*normal[0]+(end[1]-start[1])*normal[1];
  if(Math.abs(span)<.01)continue;
  const gradient=ctx.createLinearGradient(start[0],start[1],start[0]+span*normal[0],start[1]+span*normal[1]);
  for(const [rad,color] of stops){
   const q=screen(point(mid,rad)),distance=(q[0]-start[0])*normal[0]+(q[1]-start[1])*normal[1];
   gradient.addColorStop(clamp(distance/span,0,1),color);
  }
  ctx.beginPath();trace([point(a,.48),point(a,.98),point(b,.98),point(b,.48)]);
  ctx.fillStyle=gradient;ctx.fill();
 }
 ctx.restore();
}
// A circle seen obliquely projects to an ellipse whose centre is *not*
// the projected gate centre. Work along the direction of increasing depth.
// Its two endpoints give one diameter. The conjugate radius starts where
// perspective puts the midpoint, at local coordinate -depthSwing / depth.
function choirAperture(r,f,depth){
 const {width:w,height:h}=r.canvas,forward=r.cam.basis[2];
 const dx=V.dot(forward,f.basis[0]),dy=V.dot(forward,f.basis[1]);
 const angle=Math.atan2(dy,dx),c=Math.cos(angle),s=Math.sin(angle);
 const point=(x,y)=>mountToWorld([x*c-y*s,x*s+y*c,0],f.pos,f.basis,f.radius);
 const swing=f.radius*Math.hypot(dx,dy);
 const clearance=depth-swing,transition=.25*f.radius;
 let edge,fill;
 if(clearance<transition){
  // The projected diameter tends to infinity as the near rim reaches
  // the eye. Clip the real boundary, then let the cloud fill it smoothly.
  const ring=Array.from({length:96},(_,i)=>point(Math.cos(i*Math.PI/48),Math.sin(i*Math.PI/48)));
  edge=r.clipFace(ring,ring.map(p=>V.dot(V.sub(p,r.cam.eye),forward)),.21).map(p=>r.project(p));
  if(edge.length<3)return null;
  // The second axis has constant depth. Keep its direction and the
  // handedness of each approach as the texture opens out around the eye.
  const tangent=V.add(V.mul(f.basis[0],-s),V.mul(f.basis[1],c));
  const tx=V.dot(tangent,r.cam.basis[0]),ty=-V.dot(tangent,r.cam.basis[1]);
  const radius=Math.hypot(w,h),side=V.dot(V.sub(r.cam.eye,f.pos),f.basis[2])<0?-1:1;
  fill=[ty*radius*side,-tx*radius*side,tx*radius,ty*radius,w/2,h/2];
  if(clearance<=.21)return {edge,angle,transform:fill};
 }
 const a=r.project(point(-1,0)),b=r.project(point(1,0)),u=-swing/depth;
 const side=r.project(point(u,Math.sqrt(1-u*u)));
 const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
 const transform=[(b.x-x)*w,(b.y-y)*h,(side.x-x)*w,(side.y-y)*h,x*w,y*h];
 if(fill){
  const weight=smoothStep((clearance-.21)/(transition-.21));
  for(let i=0;i<6;i++)transform[i]=fill[i]+weight*(transform[i]-fill[i]);
 }
 return {edge,angle,transform};
}
function drawCanvasField(r,f){
 if(f.kind==='airlockRim'){drawCanvasAirlockRim(r,f);return}
 const ctx=r.ctx,w=r.canvas.width,h=r.canvas.height,center=r.project(f.pos);
 if(f.kind==='hypergate'||f.kind==='gate'){
  const aperture=choirAperture(r,f,center.z);
  if(!aperture)return;
  ctx.save();
  if(aperture.edge){
   ctx.beginPath();
   for(const p of aperture.edge)ctx.lineTo(p.x*w,p.y*h);
   ctx.closePath();ctx.clip();
  }
  ctx.setTransform(...aperture.transform);
  if(aperture.angle)ctx.rotate(-aperture.angle);
 }else{
  if(center.z<.2)return;
  const axis=k=>r.project(V.add(f.pos,V.mul(f.basis[k],f.radius)));
  const x=axis(0),y=axis(1);if(x.z<.2||y.z<.2)return;
  ctx.save();ctx.setTransform((x.x-center.x)*w,(x.y-center.y)*h,(y.x-center.x)*w,(y.y-center.y)*h,center.x*w,center.y*h);
 }
 if(f.kind==='holeEye'){
  const tint='rgb('+f.tint.map(c=>Math.round(c*255)).join(',')+')';
  const glow=ctx.createRadialGradient(0,0,0,0,0,1);
  for(const [at,color] of [[0,'#060516e0'],[.32,'#101132b0'],[.45,tint],[.5,'#5772ac73'],[.77,'#32296122'],[1,'#0000']])glow.addColorStop(at,color);
  ctx.globalAlpha=f.charge*.78;ctx.fillStyle=glow;ctx.fillRect(-1,-1,2,2);
  ctx.globalCompositeOperation='screen';
  for(let k=0;k<22;k++){
   ctx.beginPath();
   for(let j=0;j<=36;j++){
    const q=j/36,a=k*2.4+q*2.9+f.phase*.32,rad=.38+q*q*(.32+.18*Math.cos(k))+.034*Math.sin(3*a+f.phase);
    ctx.lineTo(rad*Math.cos(a),rad*Math.sin(a));
   }
   ctx.strokeStyle=k%4?tint:'#fff';ctx.lineWidth=.004+.006*(k%3);ctx.globalAlpha=f.charge*(.12+.1*Math.sin(f.phase+k));ctx.stroke();
  }
  ctx.restore();return;
 }
 if(f.kind==='folioCorona'){
  ctx.globalCompositeOperation='screen';
  const glow=ctx.createRadialGradient(0,0,0,0,0,1);
  for(const [at,color] of [[0,'#000'],[.46,'#08031a'],[.72,'#201044'],[.83,'#4d3d79'],[1,'#000']])glow.addColorStop(at,color);
  ctx.fillStyle=glow;ctx.globalAlpha=f.charge;ctx.fillRect(-1,-1,2,2);
  ctx.strokeStyle='#ce94ff';ctx.lineWidth=.005;ctx.globalAlpha=.63*f.charge;
  for(let j=0;j<3;j++){
   ctx.beginPath();
   for(let i=0;i<=128;i++){
    const a=i*Math.PI/64,t=f.phase;
    const rad=.86+.008*Math.sin(5*a-.6*t)+.005*Math.sin(9*a+.82*t);
    const x=rad*Math.cos(a),y=rad*Math.sin(a);
    const h=j===0?y:.42*y+.35+.054*Math.sin(4*a+.67*t);
    const tilt=j===0?0:j===1?-.4:1.12;
    ctx.lineTo(x*Math.cos(tilt)-h*Math.sin(tilt),x*Math.sin(tilt)+h*Math.cos(tilt));
   }
   ctx.stroke();
  }
  ctx.restore();return;
 }
 if(f.kind==='cityDischarge'){
  ctx.globalCompositeOperation='screen';
  const exposure=.4+.6*f.charge;
  const cloud=ctx.createRadialGradient(0,0,0,0,0,1);
  for(const [stop,color] of [[0,'#fbfff6'],[.08,'#b1ffe6'],[.2,'#31896e'],[.43,'#123c30'],[.57,'#275749'],[.61,'#143d30'],[1,'#000']])cloud.addColorStop(stop,color);
  ctx.globalAlpha=exposure;ctx.fillStyle=cloud;ctx.fillRect(-1,-1,2,2);
  for(let i=0;i<2;i++){
   ctx.save();ctx.rotate(i*Math.PI/2);ctx.scale(1,.043);ctx.fillStyle=cloud;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  ctx.restore();return;
 }
 if(f.kind==='gate'){
  // Keep the blue rim inside the real projected aperture, even when
  // approaching broadside from a trade lane. The middle stays translucent.
  ctx.beginPath();ctx.arc(0,0,.962,0,2*Math.PI);ctx.clip();
  const fog=ctx.createRadialGradient(0,0,0,0,0,1);
  for(const [at,color] of [[0,'#0218202d'],[.56,'#06223068'],[.83,'#03758e84'],[.95,'#022f4930']])fog.addColorStop(at,color);
  ctx.fillStyle=fog;ctx.fillRect(-1,-1,2,2);
  ctx.globalCompositeOperation='screen';
  for(let k=0;k<8;k++){
   ctx.beginPath();
   for(let j=0;j<=56;j++){
    const u=j/56,a=k*Math.PI/4+u*2.83+f.phase*.17;
    const radius=.855-.48*u*u+.038*Math.sin(4*a+f.phase*.73)+.018*Math.sin(9*a-f.phase*.84+k);
    ctx.lineTo(radius*Math.cos(a),radius*Math.sin(a));
   }
   ctx.strokeStyle='#5feaf9';ctx.lineWidth=.022;ctx.globalAlpha=.064+.063*f.charge;ctx.stroke();
   ctx.strokeStyle='#99fff5';ctx.lineWidth=.004;ctx.globalAlpha=.19+.15*f.charge;ctx.stroke();
  }
  ctx.restore();return;
 }
 if(f.kind==='hypergate'){
  // Keep the tunnel material inside the bore. The entry charge turns the
  // flow faster without washing out the collar or the departing wing.
  const disc=canvasTransitCloud();
  if(disc){
   ctx.save();ctx.beginPath();ctx.arc(0,0,.975,0,2*Math.PI);ctx.clip();
   ctx.rotate(f.phase*.18+f.charge*.37);
   ctx.globalAlpha=Art.opacity('art/transit-filaments.webp')*(.64+.30*f.charge);
   ctx.drawImage(disc,-1,-1,2,2);ctx.restore();
  }
  // Two currents wind round the lip, gathering into a narrow hot seam
  // when the pilot commits. Keep the centre dark enough to see escorts.
  ctx.save();ctx.globalCompositeOperation='screen';
  for(let k=0;k<5;k++){
   const turn=f.phase*(k%2?-.36:.26)+k*1.73;
   ctx.beginPath();
   for(let j=0;j<=96;j++){
    const a=turn+j*Math.PI/48;
    const radius=.77+.024*k+.043*Math.sin(3*a-turn*4)+.019*Math.sin(7*a+turn*2);
    ctx.lineTo(radius*Math.cos(a),radius*Math.sin(a));
   }
   ctx.strokeStyle=k%2?'#65c6ff':'#78ffd9';
   ctx.lineWidth=.048;ctx.globalAlpha=.045+.055*f.charge;ctx.stroke();
   ctx.lineWidth=.006+.004*f.charge;ctx.globalAlpha=.22+.18*f.charge;ctx.stroke();
  }
  ctx.restore();
 }
 ctx.globalCompositeOperation='screen';
 const hue=f.kind==='hypergate'?199:f.kind==='lane'?173:209;
 const grad=ctx.createRadialGradient(0,0,0,0,0,1);
 for(const [at,alpha] of [[0,.07],[.35,.015],[.69,.1],[.87,.34],[1,0]])grad.addColorStop(at,'hsla('+hue+',76%,64%,'+alpha*(.65+f.charge*.7)+')');
 ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);
 for(let k=0;k<14;k++){const a=k*.449+f.phase*.17;
  ctx.beginPath();for(let j=0;j<29;j++){const q=j/28,rad=.18+q*.76,angle=a+q*.85+.06*Math.sin(q*14+f.phase);
   const px=rad*Math.cos(angle),py=rad*Math.sin(angle);if(j)ctx.lineTo(px,py);else ctx.moveTo(px,py)}
  ctx.lineWidth=.004+.004*f.charge;ctx.strokeStyle='hsla('+hue+',80%,74%,'+(.18+.14*Math.cos(k+f.phase))+')';ctx.stroke();
 }
 ctx.restore();
}

function gateCrossingFraction(from,to,gate){
 const a=V.dot(V.sub(from,gate.pos),gate.gateAxis),b=V.dot(V.sub(to,gate.pos),gate.gateAxis);
 return a<0&&b>=0?-a/(b-a):null;
}
function gateRotorBasis(e,field){
 const angle=field.phase*.12+field.charge*field.charge*1.4;
 return V.basis(e.yaw,e.pitch,(e.roll||0)+angle);
}
function navigationFrameMesh(e){return twinLaneRelay(e)?Landmarks.texasRelay():e.choirGate?Models.choirGate():e.constructionFrame?Landmarks.constructionCoil(e.constructionStage):e.sparIndex!==undefined?Landmarks.brokenOreCoil(e.brokenVariant,e.sleeve):e.channelLamp?Landmarks.channelBeacon():e.kind==='lane'?Models.tradeLane():Models.gate();}
function transitFrameRadius(e){
 return surveyedBuiltGate(e)?e.r:e.scale*(e.choirGate?3.15:e.kind==='lane'?2.22:2.7);
}
function transitFrameContact(e,from,axis,limit=Infinity){
 const lane=e.kind==='lane',bound=transitFrameRadius(e);
 if(volleyBounds&&!volleyBounds.has(e))rememberVolleyHull(e,bound);
 const entry=raySphere(from,axis,e.pos,bound);if(entry===null||entry>limit)return null;
 if(surveyedBuiltGate(e))return builtGateContact(e,(mesh,pos,basis,scale)=>orientedMeshContact(mesh,pos,basis,scale,from,axis,limit));
 const basis=V.basis(e.yaw,e.pitch,e.roll);
 const frame=orientedMeshContact(navigationFrameMesh(e),e.pos,basis,e.scale,from,axis,limit);
 if(lane||e.kind==='ring'||e.oreAid||e.choirGate)return frame;
 const rotor=gateRotorBasis(e,gateFieldState(e,worldClock));
 return orientedMeshContact(Models.gateRotor(),e.pos,rotor,e.scale,from,axis,frame?.distance??limit)||frame;
}
function transitPilotContact(e,sweep){
 if(surveyedBuiltGate(e))return builtGateContact(e,sweep.mesh);
 const basis=V.basis(e.yaw,e.pitch,e.roll);
 // Courier rings display a static gate frame, without a powered rotor.
 if(e.kind==='lane'||e.kind==='ring'||e.oreAid||e.choirGate)return sweep.mesh(navigationFrameMesh(e),e.pos,basis,e.scale);
 const frame=sweep.mesh(Models.gate(),e.pos,basis,e.scale);
 const rotor=sweep.mesh(Models.gateRotor(),e.pos,gateRotorBasis(e,gateFieldState(e,worldClock)),e.scale);
 return rotor&&(!frame||rotor.distance<frame.distance)?rotor:frame;
}
