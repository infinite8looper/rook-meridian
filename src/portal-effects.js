'use strict';
// Field geometry stays in the gate's coordinate frame as the pilot banks or flies past.
function gateFieldState(e,t){
 const engaged=transit?.e===e,charging=engaged?smoothStep(clamp(transit.age/Math.max(.45,transit.align),0,1)):0;
 const npcCharge=clamp(((e.chargedUntil||0)-t)/.6,0,1);
 return {pos:e.pos,basis:V.basis(e.yaw,e.pitch,e.roll),radius:e.scale*(e.choirGate?1.22:e.kind==='hole'?2.7:e.kind==='lane'?1.45:1.94),
  kind:e.choirGate?'hypergate':e.kind,phase:t+e.id*.731,charge:Math.max(charging,npcCharge),offline:e.kind==='lane'&&laneOffline(e)};
}
function renderGateField(e,r,t){
 if(e.kind==='ring'||dist(r.cam.eye,e.pos)>e.scale*790)return;
 const field=gateFieldState(e,t);
 if(field.offline)return;
 if(e.kind==='hole')field.basis=lookAt(e.pos,r.cam.eye).basis;
 r.field?.(field);
 if(e.kind==='hole')return;
 if(e.choirGate){
  r.mesh('choir-jump-frame',Models.choirGate,e.pos,e.scale,field.basis,7,'#ffffff','art/material-choir.webp');
  for(let k=0;k<24;k++){
   const a=Math.PI/2+k*Math.PI/12,radius=1.29+.10*Math.cos(3*(a-Math.PI/2)),wave=.5+.5*Math.cos(field.phase*2-k*Math.PI/4);
   const ring=mountToWorld([radius*Math.cos(a),radius*Math.sin(a),.13],e.pos,field.basis,e.scale);
   r.glow(ring,'#9ae7b6',e.scale*(.012+.035*wave+.05*field.charge));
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
function drawCanvasField(r,f){
 const ctx=r.ctx,w=r.canvas.width,h=r.canvas.height,center=r.project(f.pos);
 if(center.z<.2)return;
 const axis=k=>r.project(V.add(f.pos,V.mul(f.basis[k],f.radius)));
 const x=axis(0),y=axis(1);if(x.z<.2||y.z<.2)return;
 ctx.save();ctx.setTransform((x.x-center.x)*w,(x.y-center.y)*h,(y.x-center.x)*w,(y.y-center.y)*h,center.x*w,center.y*h);
 if(f.kind==='folioCorona'){
  ctx.globalCompositeOperation='screen';
  const glow=ctx.createRadialGradient(0,0,0,0,0,1);
  for(const [at,color] of [[0,'#000'],[.46,'#08031a'],[.72,'#201044'],[.83,'#4d3d79'],[1,'#000']])glow.addColorStop(at,color);
  ctx.fillStyle=glow;ctx.globalAlpha=f.charge;ctx.fillRect(-1,-1,2,2);
  for(let j=0;j<18;j++){
   const angle=j*2.39996+f.phase*.11,rad=.72+.09*Math.sin(angle*3+f.phase*.4);
   ctx.save();ctx.rotate(angle);ctx.translate(rad,0);ctx.scale(.12,.25);ctx.fillStyle=glow;ctx.fillRect(-1,-1,2,2);ctx.restore();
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
 if(f.kind==='hole'){
  const shade=ctx.createRadialGradient(0,0,.05,0,0,.94);
  shade.addColorStop(0,'rgba(4,2,13,.78)');shade.addColorStop(.6,'rgba(22,9,38,.45)');shade.addColorStop(1,'transparent');
  ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);
 }
 ctx.globalCompositeOperation='screen';
 const hue=f.kind==='hypergate'?155:f.kind==='hole'?263:f.kind==='lane'?173:209;
 const grad=ctx.createRadialGradient(0,0,0,0,0,1);
 for(const [at,alpha] of [[0,.07],[.35,.015],[.69,.1],[.87,.34],[1,0]])grad.addColorStop(at,'hsla('+hue+',76%,64%,'+alpha*(.65+f.charge*.7)+')');
 ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);
 for(let k=0;k<14;k++){const a=k*.449+f.phase*.17;
  ctx.beginPath();for(let j=0;j<29;j++){const q=j/28,rad=.18+q*.76,angle=a+q*(f.kind==='hole'?3.8:.85)+.06*Math.sin(q*14+f.phase);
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
function navigationFrameMesh(e){return e.texasRing?Landmarks.texasRelay():e.choirGate?Models.choirGate():e.constructionFrame?Landmarks.constructionCoil(e.constructionStage):e.sparIndex!==undefined?Landmarks.brokenOreCoil(e.brokenVariant):e.channelLamp?Landmarks.channelBeacon():e.kind==='lane'?Models.tradeLane():Models.gate();}
function transitFrameContact(e,from,axis,limit=Infinity){
 const lane=e.kind==='lane',bound=e.scale*(e.choirGate?3.15:lane?2.22:2.7);
 const entry=raySphere(from,axis,e.pos,bound);if(entry===null||entry>limit)return null;
 const basis=V.basis(e.yaw,e.pitch,e.roll);
 const frame=orientedMeshContact(navigationFrameMesh(e),e.pos,basis,e.scale,from,axis,limit);
 if(lane||e.oreAid||e.choirGate)return frame;
 const rotor=gateRotorBasis(e,gateFieldState(e,worldClock));
 return orientedMeshContact(Models.gateRotor(),e.pos,rotor,e.scale,from,axis,frame?.distance??limit)||frame;
}
function transitPilotContact(e,sweep){
 const basis=V.basis(e.yaw,e.pitch,e.roll);
 if(e.kind==='lane'||e.oreAid||e.choirGate)return sweep.mesh(navigationFrameMesh(e),e.pos,basis,e.scale);
 const frame=sweep.mesh(Models.gate(),e.pos,basis,e.scale);
 const rotor=sweep.mesh(Models.gateRotor(),e.pos,gateRotorBasis(e,gateFieldState(e,worldClock)),e.scale);
 return rotor&&(!frame||rotor.distance<frame.distance)?rotor:frame;
}
