'use strict';
// Service lift seen from the wet steps at Hearth. The horizontal sill is
// the survey baseline, 100 ticks to a metre. The two doors run behind the
// front wall on a separate track. Both views use the same fixed sightline.
const HearthLift=(()=>{
 const shut='art/ashby-lift-doors.webp',open='art/ashby-lift.webp';
 const port=259,starboard=577,centre=418,lintel=72,sill=389,focal=800;
 const project=(x,y,z)=>[(x-centre)*z/focal,(235.25-y)*z/focal,z];
 const pi=Math.PI;
 function mesh(part){
  const interior=part==='car',left=part==='left',door=left||part==='right';
  const m={p:[],c:[],e:[],uv:[],n:[],surfaceAtlas:interior?open:shut};
  function face(a,b,c){
   const n=V.unit(V.cross(V.sub(b,a),V.sub(c,a)));
   if(V.dot(n,a)>0)return face(a,c,b);
   for(const q of [a,b,c]){
    m.p.push(...q);m.c.push(.17,.12,.09);m.e.push(0);m.n.push(...n);
    m.uv.push(clamp((centre+focal*q[0]/q[2])/836,0,1),clamp((235.25-focal*q[1]/q[2])/470.5,0,1));
   }
  }
  function net(nx,ny,fn){
   for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
    const a=fn(i/nx,j/ny),b=fn((i+1)/nx,j/ny);
    const c=fn((i+1)/nx,(j+1)/ny),d=fn(i/nx,(j+1)/ny);
    face(a,b,c);face(a,c,d);
   }
  }
  function rect(x1,y1,x2,y2,z){
   net(1,1,(u,v)=>project(x1+u*(x2-x1),y1+v*(y2-y1),z));
  }
  if(interior){
   // The car and its occupants form a single, still lighting study. The
   // walls recess along the depth of the car and meet its rear screen.
   const surround=[[254,65,8.1],[267,79,8.32],[282,98,8.99],[318,128,10.24]];
   for(let i=0;i<3;i++){
    const [x,y,z]=surround[i],[a,b,c]=surround[i+1];
    for(const side of [1,-1]){
     net(8,5,(u,v)=>project(centre+side*(centre-x+(x-a)*u),y+(b-y)*u+(461-2*(y+(b-y)*u))*v,z+(c-z)*u));
     net(8,5,(u,v)=>project(centre+(1-2*u)*(centre-x+(x-a)*v),230.5+side*(230.5-y+(y-b)*v),z+(c-z)*v));
    }
   }
   rect(318,128,518,333,10.24);
  }else if(door){
   const x=left?port-3:centre-.2,x1=left?centre+.2:starboard+3;
   const relief=(u,v)=>project(x+(x1-x)*u,lintel-2+(sill-lintel+4)*v,8-.012*Math.sin(pi*u));
   net(8,6,relief);
   const edge=left?x1:x;
   net(2,2,(u,v)=>project(edge+(left?-4:4)*u,70+321*v,8+.083*u));
   const dx=left?0:144;
   rect(294+dx,310,398+dx,356+1,7.98);
   for(let i=0;i<5;i++){
    const y=317+i*7.5;
    net(2,3,(u,v)=>project(298+dx+95*u,y+4*v,7.976-.025*v));
   }
  }else{
   // The left wall includes the view across the bay. Inward-facing
   // returns at the jambs hide the panels as they retract.
   rect(0,0,port,396,7.85);rect(starboard,0,836,396,7.85);
   rect(port,0,starboard,lintel,7.85);
   rect(port,sill,starboard,396,7.85);
   for(const sign of [-1,1]){
    net(2,6,(u,v)=>project(centre+sign*(159+3*u),71+319*v,7.85+.25*u));
   }
   for(const [x,y,w,h] of [[619,169,20,68],[180,153,32,53],[230,40,371,24],[733,251,63,111]]){
    rect(x,y,x+w,y+h,7.76);
   }
   for(const [x,y,w,h] of [[137,0,14,394],[697,0,11,394],[666,0,6,393],[747,88,11,51],[196,79,9,44],[419,9,9,32]]){
    net(14,5,(u,v)=>project(x-w*Math.cos(u*pi),y+v*h,7.74-w*.01*Math.sin(u*pi)));
   }
   net(4,16,(u,v)=>{
    const y=396+74.5*v;
    return project(u*836,y,7.85*(396-235.25)/(y-235.25));
   });
  }
  return m;
 }
 function travel(t){
  const motion=(start,span)=>smoothStep(clamp((t-start)/span,0,1));
  return motion(.09,1.27)-motion(3.42,1.69);
 }
 function render(cue,dt){
  const r=renderer;
  if(!Art.image(open)||!Art.image(shut))return r.storyFrame(shut);
  const still=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const t=still?2:cue.age,d=travel(t);
  if(!still){
   for(const at of [.09,3.42])if(t>=at&&t-dt<at)sound('ashbyLift');
   for(const at of [1.36,5.11])if(t>=at&&t-dt<at)sound('ashbyStop');
  }
  const aspect=(r.canvas.clientWidth||16)/(r.canvas.clientHeight||9);
  const k=still?0:smoothStep(clamp(t/5.6,0,1));
  const camera=lookAt([0,0,.29+.52*k],[.09*k,clamp((aspect-1.8)*.53,0,.2),8],2*Math.atan(235.25/focal*clamp(1.78/aspect,.838,1)));
  camera.closeupDetail=camera.serviceInspection=true;
  r.fog=null;r.spaceDust=null;r.projectorContacts=null;r.projectorContact=null;r.canvasBody=null;r.riftDetail=null;
  r.begin(camera,null,'#171619',prefs.quality);
  for(const [part,x,depth] of [['car',0,10],['left',-1.64*d,8],['right',1.64*d,8],['wall',0,7.7]]){
   r.mesh('service-lift-'+part,()=>mesh(part),[x,0,0],1,V.basis(),30,'#ffffff',null,null,null,[0,0,depth]);
  }
  r.glow(project(418,27,7.51),'#ffae46',.13+.22*Math.sin(pi*d));
  r.glow(project(628,208,7.68),'#ffab4e',.065+.056*d);
  r.finish(true);
 }
 return {render,mesh,travel,open,shut};
})();
