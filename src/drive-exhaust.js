'use strict';

// Each packet gets its own birth time, velocity and cone angle. The emitter
// clock is simulation time, so a paused game or second view emits nothing extra.
const driveSeeds=(()=>{
 const samples=[],random=seeded('Meridian exhaust');
 for(let i=0;i<256;i++)samples.push({
  angle:random()*Math.PI*2,radial:Math.sqrt(random()),speed:.76+.45*random(),
  size:.7+.64*random(),light:.68+.62*random(),drift:random()-.5
 });
 return samples;
})();

// Remember the moving socket, not the camera. Gas inherits the vessel's
// velocity at release and keeps its old heading when the helm turns.
function coolingDrives(r,body,time){
 if(!body||!r.jets)return false;
 const wakes=r.driveWakes??=new WeakMap();
 let ports=wakes.get(body);
 if(!ports){ports=[];wakes.set(body,ports)}
 ports.cold=time;
 return ports.some(h=>h.lastBurn>time-.5&&h.lastBurn<=time);
}
function driveWake(r,body,slot,jet){
 const wakes=r.driveWakes??=new WeakMap();
 let ports=wakes.get(body);
 if(!ports){ports=[];wakes.set(body,ports)}
 const history=ports[slot]??=[],last=history.at(-1),time=jet.time;
 const vel=body.vel||[0,0,0],dt=time-(last?.time??time);
 if(last&&(dt<0||dt>.15||dist(last.origin,jet.origin)>jet.radius*16+dt*(V.len(vel)+V.len(last.velocity))))history.length=0;
 while(history.length&&time-history[0].time>.5)history.shift();
 // A ship entering the frame may already be at full power. Only grow the
 // stream from the nozzle when we actually witnessed the cold engine.
 if(!history.length){
  history.cold=ports.cold<=time&&ports.cold>=time-.15?ports.cold:null;
  history.lastBurn=-Infinity;
 }
 if(jet.flux>0)history.lastBurn=time;
 const sample={time,origin:jet.origin,axis:jet.axis,velocity:vel.slice(),length:jet.length,flux:jet.flux,right:jet.right};
 if(history.length&&dt===0)history[history.length-1]=sample;else history.push(sample);
 return history;
}
function queueDriveJet(r,origin,axis,radius,power,color,phase,spread=1,body=null,slot=0,clock=phase/9,right=null,rocket=false){
 const length=radius*(2.7+4.7*power),pos=V.add(origin,V.mul(axis,length*.5)),proj=r.project(pos);
 if(proj.z+length<.2)return;
 const pixels=radius*(r.canvas?.height||720)/(2*(r.lens?.[1]||.6)*Math.max(.2,proj.z));
 if(pixels<.12)return;
 if(r.lens&&proj.z>length*2){
  const span=(length*1.6+radius*4)/(2*(proj.z-length*1.6));
  if(Math.abs(proj.x-.5)>.5+span/r.lens[0]||Math.abs(proj.y-.5)>.5+span/r.lens[1])return;
 }
 const coverage=Math.min(1,(pixels-.12)/.55);
 const salt=Math.round(phase-clock*9+slot*53+(body?.id||0)*17);
 const jet={origin,axis,radius:radius*spread,length,core:spread-1,color,coverage,
  time:clock,salt,pixels,right,rocket,maneuver:!!body?.maneuver,flux:smoothStep(clamp(power/(rocket?4:body?.maneuver?1.6:.12),0,1))};
 if(body&&pixels>=.6&&spread===1)jet.history=driveWake(r,body,slot,jet);
 if(r.gl)r.jets.push(jet);else r.faces.push({jet,proj});
}
function drivePacketSource(jet,age){
 const h=jet.history,when=jet.time-age;
 if(!h)return jet;
 const rise=h.cold==null?1:clamp((when-h.cold)/Math.max(.001,h[0].time-h.cold),0,1);
 if(h.length<2)return rise===1?jet:{...jet,flux:jet.flux*rise};
 // For a ship entering the frame under power, extrapolate its oldest
 // visible velocity until we have a full lifetime of samples.
 let i=h.length-1;
 while(i>1&&h[i-1].time>when)i--;
 const a=h[i-1],b=h[i],t=clamp((when-a.time)/(b.time-a.time),0,1);
 const inherited=s=>V.add(s.origin,V.mul(s.velocity,jet.time-s.time));
 const origin=V.mix(inherited(a),inherited(b),t),offset=V.sub(origin,jet.origin);
 // A lane brake can outrun the dissipating gas. Let it disperse before
 // crossing back through the engine, even during a high-speed release.
 const advance=V.dot(offset,jet.axis);
 if(advance<0)for(let i=0;i<3;i++)origin[i]-=advance*jet.axis[i];
 const plumeLength=a.length+(b.length-a.length)*t;
 const opacity=1-smoothStep(clamp((V.len(offset)/plumeLength-.48)/.76,0,1));
 return {origin,axis:V.unit(V.mix(a.axis,b.axis,t)),length:plumeLength,opacity,
  flux:rise*(a.flux+(b.flux-a.flux)*t),right:a.right&&b.right?V.unit(V.mix(a.right,b.right,t)):null};
}

// The axial flow is continuous close to the nozzle. Further downstream
// its dense core separates into expanding gas and fine, faster streaks.
function visitDrivePackets(jet,emit){
 if(jet.ripple)return visitFieldPackets(jet,emit);
 if(jet.blast)return visitBlastPackets(jet,emit);
 const {radius:r,color,pixels,time,salt,core}=jet;
 const budget=12+52*smoothStep(clamp((pixels-.45)/6,0,1));
 // Short lateral pulses have a tight hot centre and fine outer
 // streaks. Preserve the simulation clock for velocity inheritance.
 const pulse=jet.maneuver,rocket=jet.rocket;
 // A small socket ejects gas through its visible length much faster
 // than a carrier does. Long residence times on a fighter leave isolated
 // puffs far to the side of the nozzle during a hard change of course.
 const small=core||pulse?0:1-smoothStep(clamp((r-.3)/.55,0,1));
 const life=rocket?.078:pulse?.118:.21+.035*Math.min(3,r)-.122*small;
 const throatLife=rocket?.029:pulse?.05:.08547-.036*small;
 const right=jet.right||V.unit(V.cross(Math.abs(jet.axis[1])>.95?[1,0,0]:[0,1,0],jet.axis));
 const up=V.cross(jet.axis,right);
 // Evenly spaced short-lived packets keep the throat incandescent as
 // the slower, irregular outer stream sheds material downstream.
 const hot=V.mix(color,[.94,.98,1],.68);
 for(let i=0;i<8;i++){
  // Keep one packet in the mouth of a rocket. At high magnification
  // the first moving core sample can be a whole radius away from it.
  if(rocket&&i===0){
   emit(V.add(jet.origin,V.mul(jet.axis,.45*r)),jet.axis,r*.94,r*1.66,
    hot,jet.flux*jet.coverage,core,0);
   continue;
  }
  const u=(time/throatLife+salt*.37+i/(rocket?7:8))%1,age=u<0?u+1:u;
  const source=drivePacketSource(jet,age*throatLife);
  const d=age*source.length*(rocket?.55:pulse?.49:.34);
  const center=V.add(source.origin,V.mul(source.axis,d));
  const alpha=source.flux*jet.coverage*Math.min(1,age*9)*(1-age)**2*(source.opacity??1);
  emit(center,source.axis,r*((rocket?.85:pulse?.75:.64)-.22*age),Math.min(d+.2*r,r*.84+source.length*(rocket?.115:pulse?.14:.05)),
   V.mix(hot,color,age),alpha,core,age);
 }
 for(let i=0;i<budget;i++){
  const strand=i%4===2,mist=i%4===3;
  const seed=driveSeeds[(i*41+salt)&255];
  const period=life*(strand?.87:mist?1.15:1)/(i%2?1:seed.speed);
  const cycle=time/period+(i*.61803398875+salt*.38196601125);
  const birth=Math.floor(cycle),age=cycle-birth;
  const packet=driveSeeds[(birth*31+i*47+salt)&255];
  const source=drivePacketSource(jet,age*period);
  const angle=packet.angle+packet.drift*age;
  const cone=rocket?(mist?4.8:strand?3.4:1.55):(mist?2.4:strand?1.3:.85);
  const drift=r*packet.radial*(.45+age*age*cone);
  // Keep the exhaust cone in the nozzle's frame at emission. A vertical
  // climb must not flip the old gas to the other side of the ship.
  const x=source.right||right,y=source.right?V.cross(source.axis,x):up;
  const cross=V.add(V.mul(x,Math.cos(angle)*drift),V.mul(y,Math.sin(angle)*drift));
  const distance=source.length*age*(.86+.14*age)*packet.speed*(strand?1.25:mist?.83:1);
  const center=V.add(source.origin,V.add(cross,V.mul(source.axis,distance)));
  const width=r*packet.size*(pulse?.86:1)*(strand?.075+.075*age:mist?.94+age:.54+.56*age);
  const stretch=rocket?(strand?.215:.135):pulse?(strand?.2:.155):(strand?.055:mist?.095:.115)+small*(strand?.145:.056);
  const half=Math.min(distance+.09*r,width+source.length*packet.size*stretch);
  // A packet follows its birth velocity. Its luminous streak traces the
  // bend along the stream instead of pointing squarely across the wake.
  let tangent=source.axis;
  if((pulse||small)&&source.origin!==jet.origin&&distance>.1*r){
   const offset=V.sub(source.origin,jet.origin);
   const transverse=V.sub(offset,V.mul(source.axis,V.dot(offset,source.axis)));
   tangent=V.unit(V.add(source.axis,V.mul(transverse,Math.min(1.7/distance,1.6/Math.max(.001,V.len(transverse))))));
  }
  const hot=(strand?.8:.94)*Math.exp(-4.2*age);
  const rgb=V.mix(color,[.9,.96,1],hot);
  const fade=smoothStep(Math.min(1,age*18))*Math.pow(1-age,mist?1.3:1.05);
  const alpha=source.flux*jet.coverage*(source.opacity??1)*clamp(budget-i,0,1)*packet.light*fade*(strand?.7:mist?.12:.32)*Math.sqrt(64/budget);
  emit(center,tangent,width,half,rgb,alpha,core,age);
 }
}

function drawDriveJets(r){
 if(!r.jets?.length)return;
 // One upload for the whole flight. Subtract the camera before rounding
 // to float so that distant systems retain sub-centimetre nozzle motion.
 const gl=r.gl,p=r.jetShader,eye=r.cam.eye;
 const capacity=r.jets.length*72*6*10;
 if(!r.jetData||r.jetData.length<capacity)r.jetData=new Float32Array(capacity);
 const data=r.jetData;let cursor=0;
 for(const jet of r.jets)visitDrivePackets(jet,(center,axis,radius,half,color,alpha,core)=>{
  if(alpha<.001)return;
  const view=V.unit(V.sub(r.cam.eye,center)),normal=V.cross(view,axis);
  const sin=V.len(normal),side=sin>.0001?V.mul(normal,1/sin):r.cam.basis[0];
  const length=Math.hypot(half*sin,radius*V.dot(view,axis));
  const down=V.mul(V.cross(side,view),length),across=V.mul(side,radius);
  function corner(x,y){
   for(let i=0;i<3;i++)data[cursor++]=center[i]-eye[i]+across[i]*x+down[i]*y;
   data[cursor++]=color[0];data[cursor++]=color[1];data[cursor++]=color[2];
   data[cursor++]=x;data[cursor++]=y;data[cursor++]=alpha;data[cursor++]=core;
  }
  corner(-1,-1);corner(1,-1);corner(-1,1);corner(-1,1);corner(1,-1);corner(1,1);
 });
 r.use(p);gl.bindBuffer(gl.ARRAY_BUFFER,r.jetBuf);gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,cursor),gl.DYNAMIC_DRAW);
 r.attr(p,'aP',3,40,0);r.attr(p,'aC',3,40,12);r.attr(p,'profile',4,40,24);
 gl.enable(gl.BLEND);gl.depthMask(false);
 if(r.jets.some(j=>j.core>0)){
  gl.uniform1f(r.loc(p,'corePass'),1);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.drawArrays(gl.TRIANGLES,0,cursor/10);gl.uniform1f(r.loc(p,'corePass'),0);
 }
 gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.drawArrays(gl.TRIANGLES,0,cursor/10);
 gl.depthMask(true);gl.disable(gl.BLEND);
}

function drawCanvasDriveJet(r,jet,deck=null){
 const ctx=r.ctx,w=r.canvas.width,h=r.canvas.height;
 const [right,up]=r.cam.basis;
 visitDrivePackets(jet,(center,axis,radius,half,color,alpha,core)=>{
  const p=r.project(center);if(p.z<.25)return;
  const x=p.x*w,y=p.y*h,scale=h/(2*r.lens[1]*p.z);
  const dx=V.dot(axis,right),dy=-V.dot(axis,up),sin=Math.hypot(dx,dy);
  const width=Math.max(.42,radius*scale),length=Math.max(.42,Math.hypot(half*sin,radius*V.dot(r.cam.basis[2],axis))*scale);
  const pad=Math.max(width,length)+1;
  if(x+pad<0||y+pad<0||x-pad>w||y-pad>h||alpha<.001)return;
  ctx.save();
  if(deck){
   // Clip each puff to the same depth samples as the hardware and deck.
   const sx=w/deck.width,sy=h/deck.height;
   const left=Math.max(0,Math.floor((x-pad)/sx)),right=Math.min(deck.width-1,Math.ceil((x+pad)/sx));
   const top=Math.max(0,Math.floor((y-pad)/sy)),bottom=Math.min(deck.height-1,Math.ceil((y+pad)/sy));
   ctx.beginPath();
   for(let row=top;row<=bottom;row++){
    let first=-1;
    for(let col=left;col<=right+1;col++){
     const clear=col<=right&&deck.depth[row*deck.width+col]<=1/p.z;
     if(clear&&first<0)first=col;
     if(!clear&&first>=0){ctx.rect(first*sx,row*sy,(col-first)*sx,sy);first=-1}
    }
   }
   ctx.clip();
  }
  ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));ctx.scale(length,width);
  const rgb=color.map(c=>Math.round(c*255)).join(',');
  const g=ctx.createRadialGradient(0,0,0,0,0,1);
  for(const t of [0,.25,.5,.75,1])g.addColorStop(t,'rgba('+rgb+','+(t===1?0:Math.min(1,alpha*Math.exp(-4.5*t*t)))+')');
  ctx.fillStyle=g;
  if(core){ctx.globalAlpha=core;ctx.fillRect(-1,-1,2,2);ctx.globalAlpha=1}
  ctx.globalCompositeOperation='screen';ctx.fillRect(-1,-1,2,2);
  ctx.restore();
 });
}

// A luminous face just inside a pressure carrier's throat. The permanent
// metal underneath stays cold when either engine is isolated.
function pressureDriveLight(canvas=false,cool=false){
 const m={p:[],n:[],c:[],e:[],materialScale:.006};
 // Cool from a white centre through the copper lining. The small radial
 // notches belong to the liner and therefore rotate with the ship.
 const bands=cool?[[0,.91,.99,1,1.55],[.33,.68,.92,1,1.28],[.57,.31,.73,1,.96],
  [.79,.14,.46,.75,.54],[1,.058,.155,.30,.04]]:[[0,1,.97,.91,1.55],[.33,1,.83,.63,1.28],[.57,1,.48,.21,.96],
  [.79,.79,.29,.10,.54],[1,.29,.13,.08,.04]];
 const point=(i,j)=>{
  const a=Math.PI*i/16,[r,red,g,b,em]=bands[j];
  const shade=j>1&&i%2?.75:1;
  m.p.push(r*Math.cos(a),r*Math.sin(a),-.12*(1-r*r));
  m.n.push(0,0,-1);
  // The software rasterizer interpolates illumination but holds the
  // pigment constant per triangle. Interpolate only heat on that path.
  if(canvas){if(cool)m.c.push(.25,.66,.91);else m.c.push(.88,.45,.22);m.e.push(1.6*em*em*shade)}
  else {m.c.push(red,g,b);m.e.push(em*shade)}
 };
 for(let j=1;j<bands.length;j++)for(let i=0;i<32;i++){
  point(i,j);point(i,j-1);point(i+1,j);
  if(j>1){point(i+1,j-1);point(i+1,j);point(i,j-1)}
 }
 return m;
}
function drawDriveCollars(r,mesh,pos,scale,basis,power,portDriveOut=false,socketPower=null){
 for(const [i,socket] of (mesh.exhaust||[]).entries()){
  if(!socket.cuff&&!socket.liner)continue;
  const thrust=portDriveOut&&socket.x<0?0:socketPower?socketPower(i,mesh.exhaust):power;
  const opening=clamp(thrust/3.5,0,1);
  if(socket.liner){
   if(thrust>0){
    const center=mountToWorld([socket.x,socket.y,socket.throat],pos,basis,scale);
    const size=scale*socket.liner*(.30+.21*Math.sqrt(opening))*smoothStep(Math.min(1,thrust/.12));
    r.mesh(socket.cool?'cool-drive-light':'pressure-drive-light',()=>pressureDriveLight(!r.gl,socket.cool),center,size,basis);
   }
   continue;
  }
  const radius=scale*socket.cuff,width=radius*(.94+.085*opening);
  const at=mountToWorld([socket.x,socket.y,socket.z+socket.cuff*(.12-.24*opening)],pos,basis,scale);
  r.mesh('engine-petal-cuff',Models.nozzleCuff,at,[width,width,radius],basis);
  if(opening>0&&socket.throat!=null){
   const center=mountToWorld([socket.x,socket.y,socket.throat],pos,basis,scale);
   r.mesh(socket.cool?'cool-drive-light':'pressure-drive-light',()=>pressureDriveLight(!r.gl,socket.cool),center,radius*(.48+.17*Math.sqrt(opening))*Math.sqrt(smoothStep(Math.min(1,thrust/.12))),basis);
  }
 }
}
