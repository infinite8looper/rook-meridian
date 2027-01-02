'use strict';

// A destroyed ship comes apart along its own hull. Pieces keep the velocity
// the ship had, are pushed out from the blast and turn about their own
// centres. Nothing here collides, pays or consumes the simulation's RNG.
const hullPieces=new WeakMap();
const perVertex=[['p',3],['n',3],['c',3],['e',1],['uv',2],['panelUV',3]];

// Divide a mesh between `count` seeds spread over its surface. Large panels
// are split first so a tear follows the structure, not one giant triangle.
function shatterMesh(source,count,seed,options){
 const work=shatterSteps(source,count,seed,options);
 for(;;){const step=work.next();if(step.done)return step.value}
}
// Yields between small batches so a hull under fire can be prepared a
// millisecond at a time, before the frame which needs its pieces.
function* shatterSteps(source,count,seed,{skin=.012,stubs=true}={}){
 const sets=hullPieces.get(source)||new Map();hullPieces.set(source,sets);
 const key=count+'/'+seed;
 if(sets.has(key))return sets.get(key);
 const rand=seeded('breakup '+key),fields=perVertex.filter(([f])=>source[f]?.length);
 // One flat record per vertex: position first, then each other attribute.
 let stride=0;const slots=fields.map(([f,n])=>{const at=stride;stride+=n;return [f,n,at]});
 const slot=Object.fromEntries(slots.map(([f,,at])=>[f,at])),P=source.p;
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<P.length;i++){const k=i%3,x=P[i];if(x<lo[k])lo[k]=x;if(x>hi[k])hi[k]=x}
 const span=dist(lo,hi),edge=(span*.16)**2;
 const tris=[],tags=[];
 const gap=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
 const split=(a,b,c,tag,depth)=>{
  const ab=gap(a,b),bc=gap(b,c),ca=gap(c,a),long=Math.max(ab,bc,ca);
  if(long<=edge||depth>7){tris.push([a,b,c]);tags.push(tag);return}
  if(long!==ab){if(long===bc)split(b,c,a,tag,depth);else split(c,a,b,tag,depth);return}
  const m=new Float32Array(stride);for(let i=0;i<stride;i++)m[i]=(a[i]+b[i])/2;
  split(a,m,c,tag,depth+1);split(m,b,c,tag,depth+1);
 };
 for(let i=0;i<P.length/9;i++){
  const v=[];
  for(let k=0;k<3;k++){
   const row=new Float32Array(stride);
   for(const [f,n,at] of slots)for(let q=0;q<n;q++)row[at+q]=source[f][(i*3+k)*n+q]??(f==='uv'&&!q?-1:0);
   v.push(row);
  }
  split(v[0],v[1],v[2],source.wearFaces?.[i]||0,0);
  if(i%300===299)yield;
 }
 const centres=tris.map(([a,b,c])=>[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,(a[2]+b[2]+c[2])/3]);
 yield;
 // Farthest-point seeds, with a random start, give pieces of unlike sizes
 // without leaving the whole hull attached to one of them.
 const seeds=[centres[Math.floor(rand()*centres.length)]];
 while(seeds.length<Math.min(count,centres.length)){
  let best=null,score=-1;
  for(let i=0;i<90;i++){
   const at=centres[Math.floor(rand()*centres.length)];
   const room=Math.sqrt(Math.min(...seeds.map(s=>gap(s,at))))*(.55+.45*rand());
   if(room>score){score=room;best=at}
  }
  seeds.push(best);
 }
 const pieces=seeds.map(()=>({tris:[],scorch:[],torn:[],sum:[0,0,0],area:0}));
 for(let i=0;i<tris.length;i++){
  const at=centres[i],[a,b,c]=tris[i];let first=Infinity,second=Infinity,owner=0;
  const wave=Math.cos(at[2]*41/span+at[1]*29/span);
  for(let j=0;j<seeds.length;j++){
   const d=Math.sqrt(gap(seeds[j],at))*(1+.10*Math.sin(at[0]*37/span+j*2.1)*wave);
   if(d<first){second=first;first=d;owner=j}else if(d<second)second=d;
  }
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  const area=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2,piece=pieces[owner];
  const clear=clamp((second-first)/(span*.085),0,1);
  piece.tris.push(i);piece.scorch.push(clear);piece.area+=area;
  for(let k=0;k<3;k++)piece.sum[k]+=at[k]*area;
  if(clear<.16)piece.torn.push(at);
  if(i%800===799)yield;
 }
 const result=[],whole=pieces.reduce((n,q)=>n+q.area,0);
 for(const piece of pieces){
  if(!piece.tris.length||!piece.area)continue;
  const center=V.mul(piece.sum,1/piece.area),m={};
  for(const f of ['surfaceTexture','surfaceAtlas','materialScale','choirMantle','choirCrystal'])if(source[f]!=null)m[f]=source[f];
  const ribs=stubs?Math.min(14,Math.floor(piece.torn.length/4)):0;
  const faces=piece.tris.length*(skin?2:1)+ribs*8,verts=faces*3;
  for(const [f,n] of fields)m[f]=new Float32Array(verts*n);
  m.e??=new Float32Array(verts);
  if(source.wearFaces)m.wearFaces=new Array(faces).fill(0);
  let radius=0,at=0;
  const back=[0,2,1],front=[0,1,2];
  for(let q=0;q<piece.tris.length;q++){
   const t=tris[piece.tris[q]],clear=piece.scorch[q],shade=.40+.60*clear;
   for(let inner=0;inner<(skin?2:1);inner++){
    if(m.wearFaces&&!inner)m.wearFaces[at/3]=tags[piece.tris[q]];
    for(const k of inner?back:front){
     const v=t[k],lift=inner?span*skin:0,N=slot.n;
     let r2=0;
     for(let x=0;x<3;x++){
      const d=v[x]-center[x]-v[N+x]*lift;m.p[at*3+x]=d;r2+=d*d;
      m.n[at*3+x]=inner?-v[N+x]:v[N+x];
      m.c[at*3+x]=inner?[.15,.14,.13][x]:v[slot.c+x]*shade;
     }
     radius=Math.max(radius,r2);
     const glow=slot.e==null?0:v[slot.e];
     m.e[at]=inner?0:clear<.5?Math.min(0,glow):glow;
     if(m.uv){m.uv[at*2]=inner?-1:v[slot.uv];m.uv[at*2+1]=inner?0:v[slot.uv+1]}
     if(m.panelUV&&!inner)for(let x=0;x<3;x++)m.panelUV[at*3+x]=v[slot.panelUV+x];
     at++;
    }
   }
   if(q%300===299)yield;
  }
  // Broken frames and pipes stand out past the tear.
  for(let i=0;i<ribs;i++){
   const root=V.sub(piece.torn[Math.floor(rand()*piece.torn.length)],center);
   const out=V.unit(V.add(V.unit(root),[rand()-.5,rand()-.5,rand()-.5]));
   const tip=V.add(root,V.mul(out,span*(.018+.05*rand()))),thick=span*(.0025+.003*rand());
   const side=V.unit(V.cross(out,Math.abs(out[1])>.8?[1,0,0]:[0,1,0])),up=V.cross(out,side);
   const base=V.sub(root,V.mul(out,span*.03)),shade=.16+.14*rand();
   const corner=(a,from)=>V.add(from,V.add(V.mul(side,Math.cos(a)*thick),V.mul(up,Math.sin(a)*thick)));
   for(let k=0;k<4;k++){
    const a=k*Math.PI/2,b=a+Math.PI/2;
    const normal=V.add(V.mul(side,Math.cos(a+Math.PI/4)),V.mul(up,Math.sin(a+Math.PI/4)));
    for(const q of [corner(a,base),corner(b,base),corner(b,tip),corner(a,base),corner(b,tip),corner(a,tip)]){
     m.p.set(q,at*3);m.n.set(normal,at*3);m.c.set([shade,shade*.96,shade*.9],at*3);
     if(m.uv)m.uv[at*2]=-1;
     at++;
    }
   }
  }
  const torn=piece.torn.length?V.sub(piece.torn[Math.floor(rand()*piece.torn.length)],center):[0,0,0];
  result.push({mesh:m,center,radius:Math.sqrt(radius),share:piece.area/whole,torn,serial:result.length});
  yield;
 }
 sets.set(key,result);return result;
}

// Turn a basis about a world axis.
function turnAbout(basis,axis,angle){
 const c=Math.cos(angle),s=Math.sin(angle);
 return basis.map(v=>V.add(V.add(V.mul(v,c),V.mul(V.cross(axis,v),s)),V.mul(axis,V.dot(axis,v)*(1-c))));
}
// Free flight after one shove: the push takes `rise` seconds to build and the
// piece then coasts. `blast` is the centre of the explosion in mesh units.
function pieceMotion(piece,seed,{push,spin,blast=[0,0,0],scatter=.45}){
 const rand=seeded('piece '+seed+'/'+piece.serial);
 const loose=[rand()-.5,rand()-.5,rand()-.5],away=V.sub(piece.center,blast);
 const axis=V.unit(V.add(V.len(away)>1e-6?V.unit(away):V.unit(loose),V.mul(loose,2*scatter)));
 // Small pieces leave faster and tumble faster than the large ones.
 const light=clamp(Math.cbrt(.10/Math.max(.004,piece.share)),.5,2.4);
 return {axis,speed:push*light*(.65+.7*rand()),turn:V.unit(V.cross(axis,V.unit([rand()-.5,rand()-.5,rand()-.5]))),
  rate:spin*light*(.45+.9*rand())};
}
function pieceTravel(age,rise=.16){return age<=0?0:age-rise*(1-Math.exp(-age/rise))}
function piecePose(piece,motion,age,pos,basis,scale,rise){
 const t=pieceTravel(age,rise);
 return {pos:V.add(mountToWorld(piece.center,pos,basis,scale),V.mul(motion.axis,motion.speed*t)),
  basis:motion.turn.some(Number.isNaN)?basis:turnAbout(basis,motion.turn,motion.rate*t)};
}
function drawPiece(r,key,piece,pose,scale,mode=0,opacity=1){
 if(opacity<=.02)return;
 if(r.gl&&opacity<1)r.gl.uniform1f(r.loc(r.geo,'meshDissolve'),1-opacity);
 r.mesh(key,()=>piece.mesh,pose.pos,scale,pose.basis,r.gl||opacity>=1?mode:{mode,opacity});
 if(r.gl&&opacity<1)r.gl.uniform1f(r.loc(r.geo,'meshDissolve'),0);
}

let hullBreaks=[],hullWork=null;
const hullBreakLife=9,hullPieceKeys=[];
function hullBreakPlan(e){
 const model=e.capital&&e.faction==='nomad'?39:e.model,tint=skinFor(e);
 return {model,tint,source:shipMesh(model,tint||undefined),count:e.capital?16:e.scale>4.5?11:8,seed:'hull '+model};
}
// Cut up a hull in the background once it has lost a quarter of its plating.
function prepareHullBreaks(){
 if(!hullWork){
  for(const e of world){
   if(e.hullReady||e.model==null||!(e.health<(e.maxHealth||e.health)*.75)||dist(e.pos,flight.pos)>2200||!isFlightVessel(e))continue;
   e.hullReady=true;
   const q=hullBreakPlan(e);if(!q.source?.p?.length)continue;
   hullWork=shatterSteps(q.source,q.count,q.seed);break;
  }
 }
 if(!hullWork)return;
 const clock=globalThis.performance,until=clock?.now()+1.2;
 do{if(hullWork.next().done){hullWork=null;return}}while(clock?.now()<until);
}
function breakHull(e,size){
 const q=hullBreakPlan(e);
 if(!q.source?.p?.length)return;
 const key='hull-piece-'+q.model+(q.tint||'');
 hullBreaks.push({...q,age:0,key,serial:e.id,finish:npcHullFinish(e),
  pos:e.pos.slice(),vel:(e.vel||[0,0,0]).slice(),basis:V.basis(e.yaw||0,e.pitch||0,e.roll||0),scale:e.scale||1,
  push:size*(e.capital?.15:e.scale>4.5?.2:.3),spin:e.capital?.28:e.scale>4.5?.75:1.9,size});
 // Old wreckage gives way when several ships go at once.
 if(hullBreaks.length>6)hullBreaks.shift();
 const at=hullPieceKeys.indexOf(key);if(at>=0)hullPieceKeys.splice(at,1);
 hullPieceKeys.push(key);
 // Keep the cut hulls of recent losses on the card and release the rest.
 if(hullPieceKeys.length>10){
  const old=hullPieceKeys.shift();
  for(const i of ['whole',...Array(16).keys()]){
   const entry=renderer?.cache?.get(old+'/'+i);if(!entry)continue;
   if(entry.buf)renderer.gl.deleteBuffer(entry.buf);
   renderer.cache.delete(old+'/'+i);
  }
 }
}
// Every kind of ship loss sets `dead` and lights a detonation at the hull.
// Ships which dock, jump or are collected also go `dead`, without the flash.
// A structure which splits into its own modeled parts also sheds loose plating
// from the break. Cut it ahead of time while the structure is still burning.
const platingCount=22,platingSeed='plating';
function preparePlating(source){
 if(!hullWork&&!hullPieces.get(source)?.has(platingCount+'/'+platingSeed))hullWork=shatterSteps(source,platingCount,platingSeed);
}
function scatterPlating(source,e,size){
 hullBreaks.push({source,count:platingCount,seed:platingSeed,age:0,key:'plating-piece',serial:e.id,finish:null,
  pos:e.pos.slice(),vel:(e.vel||[0,0,0]).slice(),basis:V.basis(e.yaw||0,e.pitch||0,e.roll||0),scale:(e.scale||1)*.34,
  push:size*.16,spin:1.1,size:size*.35});
}
function breakLostHulls(){
 for(const e of world){
  if(!e.dead||e.hullBroken||e.model==null||!isFlightVessel({...e,dead:false}))continue;
  const flash=eventsFX.find(f=>f.type==='detonation'&&f.age<.12&&dist(f.pos,e.pos)<Math.max(4,(e.r||0)*.5));
  if(!flash)continue;
  e.hullBroken=true;flash.vel=(e.vel||[0,0,0]).slice();breakHull(e,flash.size);
  for(const q of debris)if(!q.age&&!q.drift&&dist(q.pos,e.pos)<1)q.drift=flash.vel;
 }
}
function updateHullBreaks(dt){
 prepareHullBreaks();
 for(const f of eventsFX)if(f.vel)f.pos=V.add(f.pos,V.mul(f.vel,dt));
 for(const q of debris)if(q.drift)q.pos=V.add(q.pos,V.mul(q.drift,dt));
 for(const b of hullBreaks){b.age+=dt;b.pos=V.add(b.pos,V.mul(b.vel,dt))}
 hullBreaks=hullBreaks.filter(b=>b.age<hullBreakLife);
}
function drawHullBreaks(r){
 const clock=globalThis.performance,until=clock?.now()+5;
 for(const b of hullBreaks){
  // A hull lost to one hit was not cut ahead of time. Share that work over
  // the next few frames, with the whole hull behind the first flash.
  let pieces=hullPieces.get(b.source)?.get(b.count+'/'+b.seed);
  if(!pieces){
   b.work??=shatterSteps(b.source,b.count,b.seed);
   do{const step=b.work.next();if(step.done){pieces=step.value;b.work=null;break}}while(!clock||clock.now()<until||b.age>.25);
   if(!pieces){r.mesh(b.key+'/whole',()=>b.source,b.pos,b.scale,b.basis,b.finish?{mode:0,hullFinish:b.finish}:0);continue}
  }
  const blast=V.mul(V.unit([Math.sin(b.serial*2.4),.3*Math.cos(b.serial),Math.cos(b.serial*1.7)]),pieces[0]?pieces[0].radius*.3:0);
  const opacity=smoothStep(clamp((hullBreakLife-b.age)/2.2,0,1)),heat=Math.exp(-b.age*1.05);
  for(const piece of pieces){
   const motion=(b.motions??=[])[piece.serial]??=pieceMotion(piece,b.serial,{push:b.push,spin:b.spin,blast});
   const pose=piecePose(piece,motion,b.age,b.pos,b.basis,b.scale);
   drawPiece(r,b.key+'/'+piece.serial,piece,pose,b.scale,b.finish?{mode:0,hullFinish:b.finish}:0,opacity);
   if(heat>.03){
    const tear=mountToWorld(piece.torn,pose.pos,pose.basis,b.scale);
    r.glow(tear,piece.serial%3?'#ff7a35':'#ffc27a',b.size*.075*heat*(.8+.2*Math.sin(b.age*23+piece.serial*2)));
   }
  }
 }
}
