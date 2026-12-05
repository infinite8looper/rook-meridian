'use strict';

// The axial section stays fixed to the physical nozzle. Light falls off across
// the jet and downstream. Its length and compression cells follow engine power.
const exhaustStations=[0,.12,.28,.42,.62,.82,1];
const exhaustWidths=[.76,.92,.55,.70,.44,.32,.02];
function exhaustSection(j,i){
 const t=exhaustStations[i];
 return {center:V.add(j.origin,V.mul(j.axis,t*j.length)),width:j.radius*exhaustWidths[i]*(1+.045*Math.sin(j.phase+t*12))};
}
function queueDriveJet(r,origin,axis,radius,power,color,phase){
 const length=radius*(2.7+4.7*power)*(1+.027*Math.sin(phase));
 const pos=V.add(origin,V.mul(axis,length*.5)),proj=r.project(pos);
 if(proj.z+length<.2)return;
 const pixels=radius*(r.canvas?.height||720)/(2*(r.lens?.[1]||.6)*Math.max(.2,proj.z));
 if(pixels<.12)return;
 const coverage=Math.min(1,(pixels-.12)/.55);
 const view=V.unit(V.sub(r.cam.eye,pos)),side=V.cross(view,axis);
 const jet={origin,axis,radius,length,color:V.mul(color,coverage),phase,side:V.len(side)<.0001?r.cam.basis[0]:V.unit(side)};
 if(r.gl)r.jets.push(jet);else r.faces.push({jet,proj});
}
function drawDriveJets(r){
 if(!r.jets?.length)return;
 const gl=r.gl,p=r.jetShader,data=[];
 for(const jet of r.jets){
  let previous;
  for(let i=0;i<exhaustStations.length;i++){
   const {center,width}=exhaustSection(jet,i),t=exhaustStations[i];
   const pair=[-1,1].map(edge=>[...V.add(center,V.mul(jet.side,edge*width)),...jet.color,edge,t]);
   if(previous)for(const v of [previous[0],previous[1],pair[0],pair[0],previous[1],pair[1]])data.push(...v);
   previous=pair;
  }
 }
 r.use(p);gl.bindBuffer(gl.ARRAY_BUFFER,r.jetBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);
 r.attr(p,'aP',3,32,0);r.attr(p,'aC',3,32,12);r.attr(p,'profile',2,32,24);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,data.length/8);
 gl.depthMask(true);gl.disable(gl.BLEND);
}
function drawCanvasDriveJet(r,jet,deck=null){
 const ctx=r.ctx,w=r.canvas.width,h=r.canvas.height;
 const at=point=>{const v=r.project(point);return {x:v.x*w,y:v.y*h,z:v.z}};
 const a=at(jet.origin),b=at(V.add(jet.origin,V.mul(jet.axis,jet.length)));
 if(a.z<=.2||b.z<=.2)return;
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
 ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(dy,dx));ctx.globalCompositeOperation='screen';
 // Narrow, overlapping tapered layers keep the centre luminous and the edge soft.
 for(let layer=0;layer<8;layer++){
  const width=1-layer*.118,opacity=.03+.026*layer;
  const grad=ctx.createLinearGradient(0,0,length,0);
  grad.addColorStop(0,'rgba(240,249,255,'+opacity+')');
  grad.addColorStop(.27,'rgba('+rgb+','+opacity+')');
  grad.addColorStop(1,'rgba('+rgb+',0)');
  ctx.fillStyle=grad;ctx.beginPath();
  for(const edge of [1,-1])for(let n=0;n<exhaustStations.length;n++){
   const i=edge>0?n:exhaustStations.length-1-n,q=exhaustSection(jet,i),depth=at(q.center).z;
   const x=exhaustStations[i]*length,y=edge*width*q.width*h/(2*r.lens[1]*depth);
   if(edge===1&&!n)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }
  ctx.closePath();ctx.fill();
 }
 ctx.restore();
}

function drawDriveCollars(r,mesh,pos,scale,basis,power,portDriveOut=false){
 for(const socket of mesh.exhaust||[]){
  if(!socket.cuff)continue;
  const opening=portDriveOut&&socket.x<0?0:clamp(power/3.5,0,1);
  const radius=scale*socket.cuff,width=radius*(.94+.085*opening);
  const at=mountToWorld([socket.x,socket.y,socket.z+socket.cuff*(.12-.24*opening)],pos,basis,scale);
  r.mesh('engine-petal-cuff',Models.nozzleCuff,at,[width,width,radius],basis);
 }
}
