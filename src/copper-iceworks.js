'use strict';

// The northern works, in metres in the landing ring basis. Looking down
// the entry axis, +X is left, +Y is up and +Z is altitude above the pad.
// The surface must stay under the ring as the atlas and cloud layer drift.
function hasCopperWorks(port){
 return port.kind==='planet'&&port.name==='California Minor'&&port.landingRing&&port.r===2500;
}
function copperWorksOrigin(port,b){return V.add(port.pos,V.mul(b.axis,port.r))}
const copperPadX=32;
const copperStacks=[[154,17,28],[144,26,24],[-99,11,29],[-109,19,23],[105,57,21]];
function buildCopperWorks(compact,{mesh,box,tube,quad,tri,grow,shade}){
 let m=mesh();
 const rand=grow(270488);
 const steel='#485867',cream='#cbc7b6',dark='#182738',rail='#91b7bf',rust='#ac5433',hot='#ffb852',cold='#99efff';
 const block=(x,y,z,w,d,h,c,e=0)=>box(m,[x,y,z],[w,d,h],c,e);
 const beam=(a,b,r,c,e=0,n=compact?4:7)=>tube(m,a,b,r,r,c,n,e);
 const disk=(x,y,z,r,h,c,e=0,n=r<1?6:r<7?(compact?10:18):compact?16:32)=>beam([x,y,z],[x,y,z+h],r,c,e,n);
 const shell=(x,y)=>Math.sqrt(2500**2-x*x-y*y)-2500;
 // Sample perpendicular to the melt channel. Pair both water edges and
 // vary the density towards the broken, almost vertical shelf faces.
 const bands=[-415,-330,-285,-246,-218,-191,-163,-141,-118,-92,-64,-49,-32,-19,-14,-11,-8,0,9,12,15,20,27,33,45,59,71,88,110,137,175,208,240,275,330];
 let prev;
 const rows=compact?68:183;
 // Share a fraction of the face normal at each sampled ice vertex.
 // Keep the cut banks crisp and do not round the water into the bank.
 const snow=new Map();
 function shelfFace(a,b,c,color,water){
  const first=m.n.length;
  tri(m,a,b,c,color,water?.19:0);
  if(water||m.n.length===first)return;
  for(const [k,point] of [a,b,c].entries()){
   if(!snow.has(point))snow.set(point,[]);
   snow.get(point).push(first+3*k);
  }
 }
 for(let i=0;i<=rows;i++){
  const x=-355+i*840/rows,channel=194-.65*x+11*Math.cos(.049*x)+4*Math.sin(.092*x);
  const strip=bands.map(v=>{
   const u=Math.abs(v),a=x+(rand()-.5)*Math.min(4,u*.23);
   const y=channel+v*(.96+.097*Math.sin(x*.066)+.051*Math.cos(x*.19))+(rand()-.5)*Math.min(5,u*.13);
   const rim=Math.min(1,(415-Math.hypot(a,y))/58);
   const water=u<=12;
   const ridge=(.6+rand()*.55)*(6+Math.sin(a*.07+y*.06)*3.6+1.3*Math.cos(y*.26-a*.22));
   const high=water?1.4+rand()*.08:4+ridge*(u<35?1.44:v>0?1.66:.87);
   const city=Math.max(0,Math.min(1,(Math.hypot((a-25)*.77,y)-115)/51));
   const z=shell(a,y)+(water?high:2.1+(high-2.1)*city)-Math.max(0,1-rim)*14;
   return [a,y,z];
  });
  if(prev)for(let j=1;j<strip.length;j++){
   const v=(bands[j-1]+bands[j])*.5;
   const a=prev[j-1],b=strip[j-1],c=strip[j],d=prev[j];
   if([a,b,c,d].every(q=>Math.hypot(q[0],q[1])>398))continue;
   const water=Math.abs(v)<12;
   const paint=water?(Math.abs(v)>8?'#197083':'#074053'):Math.abs(v)<15?'#275171':'#78a2bd';
   const value=water?.8+.32*rand():.88+.19*rand();
   shelfFace(a,b,c,shade(paint,value),water);
   shelfFace(a,c,d,shade(paint,value*(.94+.11*rand())),water);
   if(!compact&&Math.abs(v)<15&&Math.abs(v)>12&&rand()>.39)
    beam(...(v<0?[d,c]:[a,b]),.12+rand()*.46,'#cdfbff',.22,4);
  }
  prev=strip;
 }
 // Keep the ice relief map away from the metal roofs. Each component
 // also contributes to the full-resolution collision mesh below.
 for(const ids of snow.values()){
  const avg=V.unit(ids.reduce((n,i)=>V.add(n,m.n.slice(i,i+3)),[0,0,0]));
  for(const i of ids){
   const face=m.n.slice(i,i+3);
   if(V.dot(face,avg)<.44)continue;
   const n=V.unit(V.mix(face,avg,.76));
   m.n[i]=n[0];m.n[i+1]=n[1];m.n[i+2]=n[2];
  }
 }
 const shelf=m;
 m=mesh();
 // Raised rock-fill paths and retaining walls join the seed houses to
 // the exchange. Warm lights identify service roads, blue is for flight.
 function apron(x,y,w,d,z=4){
  const bottom=shell(Math.abs(x)+w/2,Math.abs(y)+d/2)-1;
  block(x,y,(bottom+z)/2,w,d,z-bottom,'#3b5364');
  block(x,y,z,w-.95,d-.95,.33,'#374454');
  for(let k=0;k<6;k++)block(x-w*.39+w*k*.151,y,z+.19,.22,d-2,.07,'#708390');
  for(const side of [-1,1]){
   block(x,y+side*(d*.5-.65),z+.35,w-.55,.9,.71,steel);
   block(x+side*(w*.5-.65),y,z+.35,.9,d-.75,.65,rail);
  }
 }
 apron(32,0,94,69);apron(32,-96,31,129,3.75);
 for(const side of [-1,1])apron(32+side*96,11,108,72);
 const px=copperPadX;
 // Insulated walkways between the hydroponic bays and boiler houses.
 for(const [x,y,w,d] of [[6,45,15,31],[129,-28,15,23],[-95,-28,13,23]]){
  apron(x,y,w,d,3.8);
  for(const s of [-1,1])beam([x+s*4,y-d*.5,5],[x+s*4,y+d*.5,5],.85,rust);
 }
 for(let j=0;j<10;j++)for(const sign of [-1,1]){
  const x=px+sign*(37+j*9);
  block(x,-20,4.5,8.6,5,.35,'#1f2b37');
  for(const dy of [-2,2])block(x,-20+dy,4.8,8.5,.37,.34,steel);
  if(j%2===0)block(x,-18,5.1,2.1,.5,.3,hot,1);
 }
 for(const [r,z,c] of [[31,4,dark],[29.9,4.31,steel],[26,4.62,rust],[25,4.93,dark],[23.9,5.24,'#465864']])
  disk(px,0,z,r,.29,c,0,compact?32:72);
 for(let i=0;i<36;i++){
  const a=i*Math.PI/18;
  const polar=(r,t,z)=>[px+r*Math.cos(t),r*Math.sin(t),z];
  for(const radius of [12,22.6,28.1]){
   const c=radius===28.1?hot:radius===12?rail:'#c3c2ab';
   const top=radius===28.1?4.64:5.56;
   quad(m,polar(radius,a,top),polar(radius+.31,a,top),polar(radius+.31,a+.137,top),polar(radius,a+.137,top),c,radius===28.1?.96:.34);
  }
 }
 for(const side of [-1,1]){
  block(px+side*5.5,0,5.56,6,.22,.04,cream);
  block(px,5.5*side,5.56,.22,6,.04,cream);
  block(px+side*9,-94,4.14,.55,125,.42,steel);
  for(let i=0;i<16;i++)block(px+side*7.6,-33-i*7.8,4.2,.95,4.2,.36,cold,1.4);
 }
 // Barrel vaults run along local X. Ribs follow the actual cylindrical
 // skin and the end walls stop at the spring line.
 function vault(x,y,length,r,glass){
  const base=glass?9:16,segments=compact?6:12;
  block(x-3.5,y-3,4.32,length+10,r*2+8,.22,'#141c29');
  block(x,y,(4+base)/2,length,r*2,base-4,glass?steel:dark);
  for(const s of [-1,1]){
   block(x+s*(length/2+.2),y,base-.95,.4,r*2.2,2,rail);
   for(let i=-2;i<=2;i++)block(x+s*(length/2+.4),y+i*r*.34,base-2.7,.53,r*.25,1.6,glass?hot:cold,.65);
  }
  const arc=(u,t,dr=0)=>[x+u,y+(r+dr)*Math.cos(t),base+(r+dr)*Math.sin(t)];
  for(let j=0;j<segments;j++){
   const a=j*Math.PI/segments,b=(j+1)*Math.PI/segments;
   const paint=glass?(j%3?'#c98730':'#937038'):y>30?'#30435a':'#aa4f2d';
   const c=shade(paint,.84+.16*Math.sin(a)+.08*rand());
   const half=length/2;
   quad(m,arc(-half,a),arc(-half,b),arc(half,b),arc(half,a),c,glass?.27+.055*Math.sin(a):.05);
   for(const s of [-1,1])tri(m,[x+s*half,y,base],arc(s*half,a),arc(s*half,b),glass?'#ffd25f':steel,glass?.63:0,[x,y,base]);
   const ribs=compact?4:glass?9:13;
   for(let i=0;i<=ribs;i++){
    const u=length*(i/ribs-.5);
    const outside=i===0||i===ribs;
    if(!outside&&!glass&&compact&&i%2)continue;
    quad(m,arc(u-.22,a,.13),arc(u-.22,b,.13),arc(u+.22,b,.13),arc(u+.22,a,.13),outside?cream:dark);
   }
   if(glass){
    // Alternate bright seed trays and dark irrigation headers between
    // the mullions. Brighter panels have a thinner line of condensation.
    for(let k=0;k<9;k++){
     const u=length*(k/9-.5),v=u+length/9,glint=(k+2*j)%5===0;
     const top=glint?.63:.86;
     const w=a+.13*(b-a),t=a+top*(b-a);
     quad(m,arc(u+.37,w,.055),arc(u+.37,t,.055),arc(v-.37,t,.055),arc(v-.37,w,.055),glint?'#9e975d':'#ffcf71',glint?.15:.28+.24*rand());
    }
    const strip=.018;
    quad(m,arc(-half,a,.17),arc(-half,a+strip,.17),arc(half,a+strip,.17),arc(half,a,.17),steel);
   }
   if(j%2===0&&!compact)beam(arc(-half,a,.16),arc(half,a,.16),.085,steel,0,4);
  }
  if(glass)for(const sign of [-1,1]){
   block(x,y+r*sign,6.65,length,.6,1.74,dark);
   for(let j=0;j<18;j++){
    const u=x+length*((j+.5)/18-.5);
    block(u,y+(r+.42)*sign,6.5,length/21,.32,1.75,j%3?hot:'#884321',j%3?.62:.22);
    block(u-1.7,y+sign*(r+.24),7.7,.3,.41,6,rail);
   }
  }
  if(!glass)for(const sign of [-1,1]){
   block(x,y+sign*(r+.13),8,length,.32,3.8,steel);
   for(let i=0;i<12;i++)block(x+length*((i+.5)/12-.5),y+sign*(r+.38),8,length*.055,.27,2.3,i%5?hot:dark,i%5?.78:0);
  }
 }
 for(const [x,y] of [[12,86],[131,-58],[-98,-58],[-113,89]] ){
  apron(x,y,80,57);
  for(let k=-1;k<=1;k++)vault(x,y+k*16,65,6.4,true);
 }
 function duct(path,r,c){
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i];
   beam(a,b,r,c);
   if(!compact){
    const length=V.len(V.sub(a,b));
    for(let t=2;t<length-1;t+=8)beam(V.mix(a,b,t/length),V.mix(a,b,(t+.52)/length),r*1.21,cream);
   }
  }
 }
 for(const sign of [-1,1]){
  const x=32+sign*96;
  vault(x,5,47,10.4,false);
  vault(x,33,56,9.8,false);
  for(const [offset,c] of [[-2.1,steel],[1.8,rust]]){
   duct([[x,offset,13],[x-30*sign,offset,13],[x-37*sign,offset,7.2],[px+30*sign,offset,7.2]],1.61,c);
   duct([[x+15*sign,-4+offset,12],[x+32*sign,-4+offset,12],[x+41*sign,-12+offset,7],[x+41*sign,-56,7]],1.25,c);
  }
  for(let i=0;i<4;i++){
   const u=x-sign*34,v=11+i*8;
   disk(u,v,4,3.6,7,steel);
   disk(u,v,11,3.2,.6,cream);
   disk(u,v,11.6,2.55,.25,dark);
  }
  for(const y of [-22,22]){
   const u=px+sign*29;
   block(u,y,7,7,8,6,dark);
   block(u,y,10,8,8,.5,cream);
   block(u,y,9,7.2,8.2,1.3,hot,.85);
   beam([u,y,10],[u,y,15],.23,rail);
  }
 }
 // The service walk and the outbound floodlight trestle give the pilot
 // fixed ground references while the berth pivots onto the launch axis.
 for(const [x,y,span] of [[20,43,42],[32,-77,31]]){
  for(const sign of [-1,1]){
   const u=x+sign*span;
   block(u,y,2,12,12,13,dark);
   block(u,y,9,11,10,2,rust);
   for(const v of [-3,3]){
    beam([u+v,y,8],[u+v,y,29],.56,steel);
    beam([u-v,y,9],[u+v,y,27],.31,cream);
   }
   block(u,y,27,9,5,3,dark);
   block(u,y-Math.sign(y)*2.53,27,7,.24,1.3,cream,.89);
   beam([u,y,27],[u,y,36],.19,rail);
   disk(u,y,36,.46,.66,hot,1.4);
  }
  for(const h of [16,20])block(x,y,h,span*2,1.45,.58,steel);
  const n=compact?9:15;
  for(let i=0;i<n;i++){
   const a=x-span+2*i*span/n,b=x-span+2*(i+1)*span/n;
   beam([a,y,i%2?20:16],[b,y,i%2?16:20],.25,rail,0,4);
   if(i%2)block(a,y,15.5,2,1.3,.6,i%3?hot:cold,1);
  }
 }
 // Pressure vessels and manifold galleries surround the heat exchangers.
 for(const [x,y] of [[72,72],[-50,75],[194,-37],[-154,-38]]){
  apron(x,y,38,39,4.7);
  block(x,y-4,9,24,22,8,steel);
  block(x,y-4,13,26,23,1.4,dark);
  for(const s of [-1,1]){
   block(x+8*s,y-4,14,6,19,1.4,rust);
   disk(x+9*s,y+11,5,5.1,13,rail);
   disk(x+9*s,y+11,18,4.6,1,cream);
   block(x+8*s,y-15.6,9,6,.4,2,hot,1);
  }
  for(let j=-2;j<=2;j++)block(x,y+j*3-4,14.35,6,1.9,.7,steel);
 }
 for(const [x,y,h] of copperStacks){
  disk(x,y,-3,5.4,h-5,dark);
  disk(x,y,4,3.9,h-4,steel);
  for(const dz of [0,3,h*.43])disk(x,y,h-dz,4.19,.97,dz?rust:cream);
  disk(x,y,h+.99,3.1,.1,dark);
  beam([x-3.97,y,5],[x-3.97,y,h],.46,rust);
 }
 // Pipes follow the shelf out across the melt channel on trussed spans.
 for(const [x,y,dx,dy] of [[170,-9,158,-24],[76,43,84,127],[-118,-4,-128,-71]]){
  const start=[x,y,8],end=[x+dx,y+dy,shell(x+dx,y+dy)+20];
  const [tx,ty,tz]=end;
  block(tx,ty,tz-10,18,19,24,steel);
  block(tx,ty,tz+2,21,22,1.5,dark);
  for(const a of [-1,1])for(const b of [-1,1]){
   beam([tx+8*a,ty+8*b,tz+2],[tx+5*a,ty+5*b,tz+30],1,steel);
   beam([tx+8*a,ty+8*b,tz+2],[tx-5*a,ty+5*b,tz+30],.54,rail);
   disk(tx+5*a,ty+5*b,tz+30,1,1.8,hot,1.4);
  }
  block(tx,ty,tz+28,13,13,1.5,rust);
  const angle=Math.atan2(dy,dx),n=[-Math.sin(angle),Math.cos(angle),0];
  const at=(k,w,h)=>V.add(V.add(V.mix(start,end,k/12),V.mul(n,w)),[0,0,h]);
  for(let j=0;j<=12;j++){
   const v=at(j,0,0);
   if(j%3===0)beam([v[0],v[1],shell(v[0],v[1])-1],v,2.35,steel);
   if(j===12)break;
   for(const s of [-1,1]){
    beam(at(j,s*2,0),at(j+1,s*2,0),1.43,s>0?rust:steel);
    beam(at(j,s*3.3,-4),at(j+1,s*3.3,-4),.62,dark);
    beam(at(j,s*3.3,j%2?-4:0),at(j+1,s*3.3,j%2?0:-4),.44,cream);
   }
  }
 }
 m.materialScale=.68;shelf.materialScale=.041;
 m.canvasDepth=shelf.canvasDepth=true;
 const site={shelf,plant:m,canvasDepth:true};
 for(const key of ['p','n','c','e'])site[key]=shelf[key].concat(m[key]);
 if(!compact)shelf.siteShadow=m.siteShadow=copperShadow(site);
 return site;
}
function drawCopperWorks(port,b,r,t){
 const center=copperWorksOrigin(port,b),range=dist(r.cam.eye,center);
 if(range>6400||V.dot(V.sub(r.cam.eye,center),b.axis)<-35)return;
 const compact=!r.gl||range>2600;
 const place=(x,y,z)=>mountToWorld([x,y,z],center,b.basis,1);
 const site=Landmarks.copperWorks(compact);
 r.mesh('copper-shelf-'+compact,()=>site.shelf,center,1,b.basis,{mode:3,siteTime:t},'#ffffff','art/orbital-ice.webp');
 r.mesh('copper-iceworks-'+compact,()=>site.plant,center,1,b.basis,0);
 if(range>1950)return;
 for(const [x,y] of [[20,43],[32,-77]])for(const s of [-1,1]){
  const u=x+s*(y>0?42:31);
  r.glow(place(u,y,36.5),'#ff7146',.85+2.3*Math.max(0,Math.sin(t*3.4))**8);
  r.glow(place(u,y-Math.sign(y)*3,27),'#ffde96',2.6);
 }
 for(const sign of [-1,1]){
  for(let j=0;j<16;j++){
   const phase=(t*9+j+16)%16;
   r.glow(place(copperPadX+sign*7.6,-33-j*7.8,4.6),coldRunwayTint,1.3+5*Math.exp(-phase*phase*.56));
  }
  for(const y of [-22,22])r.glow(place(copperPadX+sign*29,y,15),'#ffb453',1.4+3*Math.max(0,Math.cos(t*3))**6);
 }
 for(const [k,[x,y,h]] of copperStacks.entries()){
  const tick=t*6+k*.51;
  for(let i=Math.floor(tick);i>tick-22;i--){
   const u=(tick-i)/22,phase=i*2.39996+k;
   const puff=place(x-40*u*u+5*u*Math.sin(phase),y+u*(23+5*Math.cos(phase)),h+2+u*(37-17*u));
   r.card('vent-smoke/'+((i%3+3)%3),puff,6+24*u,phase+u*.85,k%2?1:-1,.65*(1-u)**1.45*Math.min(1,u*17));
  }
 }
}
const coldRunwayTint='#8cdfff';

// The tug takes the ship after the ring brakes it to rest. Pad to ring
// and ring to pad are the same lift, with a half turn in the hangar.
// Both ends have zero velocity. The return arc starts over the blue lead-in.
function prepareCopperLift(s,b){
 const dock=s.kind==='dock',hull=shipMesh(ship().model);
 let keel=0;
 for(let i=1;i<hull.p.length;i+=3)keel=Math.max(keel,-hull.p[i]*pilotHullScale);
 const lift=s.iceLift={frame:b,origin:copperWorksOrigin(s.port,b),seconds:6.8,
  deck:5.62+keel+.84,height:dist(s.port.pos,b.inside)-s.port.r,ringTime:s.duration};
 s.duration+=lift.seconds;
 if(!dock)copperLiftPose(s,0);
}
function copperLiftPose(s,age){
 const {frame,origin,seconds,deck,height}=s.iceLift,dock=s.kind==='dock';
 const u=clamp((dock?s.iceLift.ringTime+seconds-age:age)/seconds,0,1);
 const a=smoothStep(u),v=6*u*(1-u)*(dock?-1:1)/seconds;
 const at=mountToWorld([copperPadX*(1-a),-54*a*(1-a),deck+(height-deck)*a],origin,frame.basis,1);
 const vel=mountToWorld([-copperPadX,-54*(1-2*a),height-deck],[0,0,0],frame.basis,v);
 // A downward-facing bow pitches up onto the pad. Preserve its actual
 // heading at the vertical pole, where atan2 would be indeterminate.
 const sign=dock?-1:1,axis=frame.axis;
 const yaw=Math.atan2(sign*axis[0],sign*axis[2]);
 const pitch=-sign*Math.PI*.5*(1-smoothStep(clamp((u-.07)/.76,0,1)));
 const speed=V.len(vel);
 Object.assign(flight,{pos:at,vel,yaw,pitch,roll:0,direction:V.basis(yaw,pitch,0),speed,throttle:clamp(speed/ship().speed,0,1)});
}

// A fixed installation can project its own roofs, towers and ridgelines
// once into the sun's view. Store metres above the reference plane in a
// single byte. The detail field spans the works and both bridgeheads.
function copperShadow(site){
 const size=1024,depth=new Uint8Array(size*size);
 const {p}=site;
 for(let i=0;i<p.length;i+=9){
  const a=p[i+2],b=p[i+5],c=p[i+8];
  const x=511.5+2*(p[i]-.31*a),y=511.5+2*(p[i+1]-a);
  const bx=511.5+2*(p[i+3]-.31*b)-x,by=511.5+2*(p[i+4]-b)-y;
  const cx=511.5+2*(p[i+6]-.31*c)-x,cy=511.5+2*(p[i+7]-c)-y;
  const det=bx*cy-by*cx;
  if(Math.abs(det)<1e-6)continue;
  const x0=Math.max(0,Math.ceil(x+Math.min(0,bx,cx))),x1=Math.min(1023,Math.floor(x+Math.max(0,bx,cx)));
  const y0=Math.max(0,Math.ceil(y+Math.min(0,by,cy))),y1=Math.min(1023,Math.floor(y+Math.max(0,by,cy)));
  for(let v=y0;v<=y1;v++)for(let u=x0;u<=x1;u++){
   const s=((u-x)*cy-(v-y)*cx)/det,t=((v-y)*bx-(u-x)*by)/det;
   if(s<0||t<0||s+t>1)continue;
   const z=128+2*(a+s*(b-a)+t*(c-a)),k=v*size+u;
   if(z>depth[k])depth[k]=Math.min(255,z+.5);
  }
 }
 return {size,depth};
}

// The seed vaults occupy a pocket of warm air below the ring. Fade by
// actual altitude, including when flying over the works without docking.
function copperSurfaceAir(eye,local){
 const port=laneRoutePort('California Minor');
 if(!port||!hasCopperWorks(port))return local;
 const delta=V.sub(eye,port.pos),altitude=V.len(delta)-port.r;
 if(altitude>184||dist(eye,port.landingRing)>855)return local;
 const weight=smoothStep(clamp((184-altitude)/172,0,1))*smoothStep(clamp((855-dist(eye,port.landingRing))/370,0,1));
 return {...local,density:weight*.0023,skyFogPath:2070,color:'#a5c0d2',surfaceUp:V.unit(delta)};
}
