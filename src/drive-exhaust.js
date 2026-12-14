'use strict';

// The axial section stays fixed to the physical nozzle. Light falls off across
// the jet and downstream. Its length and compression cells follow engine power.
const exhaustStations=[0,.12,.28,.42,.62,.82,1];
const exhaustWidths=[.76,.92,.55,.70,.44,.32,.02];
function exhaustSection(j,i){
 const t=exhaustStations[i];
 return {center:V.add(j.origin,V.mul(j.axis,t*j.length)),width:j.radius*exhaustWidths[i]*(1+.045*Math.sin(j.phase+t*12))};
}
function queueDriveJet(r,origin,axis,radius,power,color,phase,spread=1){
 const length=radius*(2.7+4.7*power)*(1+.027*Math.sin(phase));
 const pos=V.add(origin,V.mul(axis,length*.5)),proj=r.project(pos);
 if(proj.z+length<.2)return;
 const pixels=radius*(r.canvas?.height||720)/(2*(r.lens?.[1]||.6)*Math.max(.2,proj.z));
 if(pixels<.12)return;
 const coverage=Math.min(1,(pixels-.12)/.55);
 const view=V.unit(V.sub(r.cam.eye,pos)),side=V.cross(view,axis);
 const jet={origin,axis,radius:radius*spread,length,core:spread-1,color:V.mul(color,coverage),phase,side:V.len(side)<.0001?r.cam.basis[0]:V.unit(side)};
 if(r.gl)r.jets.push(jet);else r.faces.push({jet,proj});
}
function drawDriveJets(r){
 if(!r.jets?.length)return;
 const gl=r.gl,p=r.jetShader,data=[];
 for(const jet of r.jets){
  let previous;
  for(let i=0;i<exhaustStations.length;i++){
   const {center,width}=exhaustSection(jet,i),t=exhaustStations[i];
   const pair=[-1,1].map(edge=>[...V.add(center,V.mul(jet.side,edge*width)),...jet.color,edge,t,jet.core||0]);
   if(previous)for(const v of [previous[0],previous[1],pair[0],pair[0],previous[1],pair[1]])data.push(...v);
   previous=pair;
  }
 }
 r.use(p);gl.bindBuffer(gl.ARRAY_BUFFER,r.jetBuf);gl.bufferData(gl.ARRAY_BUFFER,relativeVertexBuffer(data,9,r.cam.eye),gl.DYNAMIC_DRAW);
 r.attr(p,'aP',3,36,0);r.attr(p,'aC',3,36,12);r.attr(p,'profile',3,36,24);
 gl.enable(gl.BLEND);gl.depthMask(false);
 if(r.jets.some(j=>j.core>0)){
  gl.uniform1f(r.loc(p,'corePass'),1);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.drawArrays(gl.TRIANGLES,0,data.length/9);gl.uniform1f(r.loc(p,'corePass'),0);
 }
 gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.drawArrays(gl.TRIANGLES,0,data.length/9);
 gl.depthMask(true);gl.disable(gl.BLEND);
}
function drawCanvasDriveJet(r,jet,deck=null){
 const ctx=r.ctx,w=r.canvas.width,h=r.canvas.height;
 const at=point=>{const v=r.project(point);return {x:v.x*w,y:v.y*h,z:v.z}};
 const tip=V.add(jet.origin,V.mul(jet.axis,jet.length));
 const root=at(jet.origin),end=at(tip),near=.25;
 if(root.z<=near&&end.z<=near)return;
 // A long trail can cross the camera. Preserve its visible portion down to the near plane.
 const startT=root.z<near?(near-root.z)/(end.z-root.z):0;
 const endT=end.z<near?(near-root.z)/(end.z-root.z):1;
 const along=t=>at(V.mix(jet.origin,tip,t));
 const a=startT?along(startT):root,b=endT<1?along(endT):end;
 const visible=[];
 for(let i=1;i<exhaustStations.length;i++){
  const from=exhaustStations[i-1],to=exhaustStations[i],lo=Math.max(from,startT),hi=Math.min(to,endT);
  if(hi<=lo)continue;
  const section=t=>{
   const z=t===0?root.z:t===1?end.z:root.z+(end.z-root.z)*t;
   const part=(t-from)/(to-from);
   const width=jet.radius*(exhaustWidths[i-1]*(1-part)+exhaustWidths[i]*part)*(1+.045*Math.sin(jet.phase+t*12));
   return {x:(t-startT)/(endT-startT)*b.z/z,y:width*h/(2*r.lens[1]*z)};
  };
  if(!visible.length)visible.push(section(lo));visible.push(section(hi));
 }
 const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
 if(length<.3)return;
 const rgb=jet.color.map(c=>Math.round(c*255)).join(',');
 ctx.save();
 if(deck){
  // Clip the small exhaust sprite against the hardware, wing and deck at each
  // raster sample. Reciprocal depth varies linearly along the projected jet.
  const sx=w/deck.width,sy=h/deck.height,pad=jet.radius*h/(2*r.lens[1]*Math.min(a.z,b.z))+2;
  const left=Math.max(0,Math.floor((Math.min(a.x,b.x)-pad)/sx)),right=Math.min(deck.width-1,Math.ceil((Math.max(a.x,b.x)+pad)/sx));
  const top=Math.max(0,Math.floor((Math.min(a.y,b.y)-pad)/sy)),bottom=Math.min(deck.height-1,Math.ceil((Math.max(a.y,b.y)+pad)/sy));
  ctx.beginPath();
  for(let row=top;row<=bottom;row++){
   let first=-1;
   for(let col=left;col<=right+1;col++){
    const t=clamp((((col+.5)*sx-a.x)*dx+((row+.5)*sy-a.y)*dy)/(length*length),0,1);
    const visible=col<=right&&deck.depth[row*deck.width+col]<=(1-t)/a.z+t/b.z;
    if(visible&&first<0)first=col;
    if(!visible&&first>=0){ctx.rect(first*sx,row*sy,(col-first)*sx,sy);first=-1}
   }
  }
  ctx.clip();
 }
 ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(dy,dx));
 function ribbon(width){
  ctx.beginPath();
  for(const edge of [1,-1])for(let n=0;n<visible.length;n++){
   const q=visible[edge>0?n:visible.length-1-n],x=q.x*length,y=edge*width*q.y;
   if(edge===1&&!n)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }
  ctx.closePath();ctx.fill();
 }
 if(jet.core){
  // Hot gas in the core can obscure the bright tunnel behind it. Its halo adds light.
  for(let i=0;i<5;i++){
   const grad=ctx.createLinearGradient(0,0,length,0),alpha=jet.core*(.12+.1*i);
   const hot=i>=3?'255,208,220':rgb;
   grad.addColorStop(0,'rgba('+hot+','+alpha*(1-startT)+')');
   grad.addColorStop(1,'rgba('+rgb+','+alpha*(1-endT)+')');
   ctx.fillStyle=grad;ribbon(.97-i*.13);
  }
 }
 ctx.globalCompositeOperation='screen';
 // Narrow, overlapping tapered layers keep the centre luminous and the edge soft.
 for(let layer=0;layer<8;layer++){
  const width=1-layer*.118,opacity=.03+.026*layer;
  const grad=ctx.createLinearGradient(0,0,length,0);
  grad.addColorStop(0,'rgba(240,249,255,'+opacity+')');
  grad.addColorStop(.27,'rgba('+rgb+','+opacity+')');
  grad.addColorStop(1,'rgba('+rgb+','+(opacity*(1-endT))+')');
  ctx.fillStyle=grad;ribbon(width);
 }
 ctx.restore();
}

// A luminous face just inside a pressure carrier's throat. The permanent
// metal underneath stays cold when either engine is isolated.
function pressureDriveLight(canvas=false){
 const m={p:[],n:[],c:[],e:[],materialScale:.006};
 // Cool from a white centre through the copper lining. The small radial
 // notches belong to the liner and therefore rotate with the ship.
 const bands=[[0,1,.97,.91,1.55],[.33,1,.83,.63,1.28],[.57,1,.48,.21,.96],
  [.79,.79,.29,.10,.54],[1,.29,.13,.08,.04]];
 const point=(i,j)=>{
  const a=Math.PI*i/16,[r,red,g,b,em]=bands[j];
  const shade=j>1&&i%2?.75:1;
  m.p.push(r*Math.cos(a),r*Math.sin(a),-.12*(1-r*r));
  m.n.push(0,0,-1);
  // The software rasterizer interpolates illumination but holds the
  // pigment constant per triangle. Interpolate only heat on that path.
  if(canvas){m.c.push(.88,.45,.22);m.e.push(1.6*em*em*shade)}
  else {m.c.push(red,g,b);m.e.push(em*shade)}
 };
 for(let j=1;j<bands.length;j++)for(let i=0;i<32;i++){
  point(i,j);point(i,j-1);point(i+1,j);
  if(j>1){point(i+1,j-1);point(i+1,j);point(i,j-1)}
 }
 return m;
}
function drawDriveCollars(r,mesh,pos,scale,basis,power,portDriveOut=false){
 for(const socket of mesh.exhaust||[]){
  if(!socket.cuff)continue;
  const opening=portDriveOut&&socket.x<0?0:clamp(power/3.5,0,1);
  const radius=scale*socket.cuff,width=radius*(.94+.085*opening);
  const at=mountToWorld([socket.x,socket.y,socket.z+socket.cuff*(.12-.24*opening)],pos,basis,scale);
  r.mesh('engine-petal-cuff',Models.nozzleCuff,at,[width,width,radius],basis);
  if(opening>0&&socket.throat!=null){
   const center=mountToWorld([socket.x,socket.y,socket.throat],pos,basis,scale);
   r.mesh('pressure-drive-light',()=>pressureDriveLight(!r.gl),center,radius*(.48+.17*Math.sqrt(opening)),basis);
  }
 }
}
