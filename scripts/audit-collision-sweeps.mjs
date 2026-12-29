#!/usr/bin/env node
// Collision sweep audit. Loads the shipped scripts in a vm (scripts/game-vm.mjs, the
// same loading as the test harness), fires real projectiles, beams and the player's
// ship along straight lines at real obstacles with the REAL step functions
// (launchBolt + updateProjectile, fireBeam, updateFlight), and compares each
// outcome with an independent geometric answer: a ray cast, by this script's own
// triangle code, against the meshes the game hands to the renderer for that
// obstacle (captured from renderWorld's draw calls).
//
//   node scripts/audit-collision-sweeps.mjs [--out results.json] [--only name,name]
//        [--skip-hull] [--skip-moving] [--quick] [--full] [--census] [--census-only] [--steps 1/120,1/30]
// --full adds the 1/60 and 1/144 s steps, three more weapon speeds and denser grids.
//
// Outcome classes per line:
//   pass     the drawn geometry is on the line, the simulation registered nothing
//   phantom  nothing drawn is on the line, the simulation registered a hit
//   bubble   a phantom on a ship whose shield is up and whose line crosses the
//            shield sphere (radius e.r plus the player's aim margin): designed
//   error    both agree on a hit; distance between the two hit points
import fs from 'node:fs';
import {game} from './game-vm.mjs';

const args=process.argv.slice(2),flag=name=>args.includes(name);
const value=(name,fallback)=>args.includes(name)?args[args.indexOf(name)+1]:fallback;
const quick=flag('--quick'),full=flag('--full'),only=value('--only',null)?.split(',');

// ---- independent geometry (not the game's code) -------------------------------
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(a[0],a[1],a[2]),unit=a=>mul(a,1/(len(a)||1));
function buildTree(tris){
 // tris: Float64Array of 9 numbers per triangle, any space.
 const count=tris.length/9,order=new Uint32Array(count).map((_,i)=>i),centre=new Float64Array(count*3);
 for(let i=0;i<count;i++)for(let k=0;k<3;k++)centre[i*3+k]=(tris[i*9+k]+tris[i*9+3+k]+tris[i*9+6+k])/3;
 function node(start,end){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=start;i<end;i++){const t=order[i]*9;for(let v=0;v<9;v++){const k=v%3,x=tris[t+v];if(x<lo[k])lo[k]=x;if(x>hi[k])hi[k]=x}}
  if(end-start<=8)return {lo,hi,start,end};
  const size=sub(hi,lo),axis=size.indexOf(Math.max(...size));
  const part=Array.from(order.subarray(start,end)).sort((a,b)=>centre[a*3+axis]-centre[b*3+axis]);
  order.set(part,start);const mid=(start+end)>>1;
  return {lo,hi,children:[node(start,mid),node(mid,end)]};
 }
 return {tris,order,root:count?node(0,count):null};
}
// First intersection of origin + t*axis, 0 <= t <= limit. Two-sided.
function castTree(tree,origin,axis,limit=Infinity){
 if(!tree.root)return null;
 let best=limit,found=false;const {tris,order}=tree;
 const stack=[tree.root];
 while(stack.length){
  const n=stack.pop();let near=0,far=best,miss=false;
  for(let k=0;k<3;k++){
   if(Math.abs(axis[k])<1e-12){if(origin[k]<n.lo[k]-1e-9||origin[k]>n.hi[k]+1e-9){miss=true;break}continue}
   let a=(n.lo[k]-origin[k])/axis[k],b=(n.hi[k]-origin[k])/axis[k];if(a>b){const s=a;a=b;b=s}
   if(a>near)near=a;if(b<far)far=b;if(near>far+1e-9){miss=true;break}
  }
  if(miss)continue;
  if(n.children){stack.push(n.children[0],n.children[1]);continue}
  for(let i=n.start;i<n.end;i++){
   const t=order[i]*9,a=[tris[t],tris[t+1],tris[t+2]],e1=[tris[t+3]-a[0],tris[t+4]-a[1],tris[t+5]-a[2]],e2=[tris[t+6]-a[0],tris[t+7]-a[1],tris[t+8]-a[2]];
   const h=cross(axis,e2),det=dot(e1,h);if(Math.abs(det)<1e-12)continue;
   const s=sub(origin,a),u=dot(s,h)/det;if(u<-1e-9||u>1+1e-9)continue;
   const q=cross(s,e1),v=dot(axis,q)/det;if(v<-1e-9||u+v>1+1e-9)continue;
   const d=dot(e2,q)/det;if(d>=0&&d<=best){best=d;found=true}
  }
 }
 return found?best:null;
}
function raySphereEntry(origin,axis,centre,radius){
 const q=sub(origin,centre),b=dot(q,axis),c=dot(q,q)-radius*radius,d=b*b-c;
 if(d<0)return null;const t=-b-Math.sqrt(d);return t>=0?t:c<=0?0:null;
}
const lineGap=(origin,axis,point)=>{const q=sub(point,origin);return len(sub(q,mul(axis,dot(q,axis))))};

// ---- vm side: harness helpers that call the real game functions ----------------
const helpers=String.raw`
{let seed=1234567;Math.random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
globalThis.audit={
 snapshot(e){const s={};for(const k of Object.keys(e)){const v=e[k];s[k]=v&&typeof v==='object'?(()=>{try{return JSON.parse(JSON.stringify(v))}catch{return v}})():v}return s},
 restore(e,s){for(const k of Object.keys(e))if(!(k in s))delete e[k];for(const k of Object.keys(s)){const v=s[k];e[k]=v&&typeof v==='object'&&!ArrayBuffer.isView(v)?(()=>{try{return JSON.parse(JSON.stringify(v))}catch{return v}})():v}},
 // The triangles the renderer is asked to draw for one entity, in world space.
 capture(e,eye){
  const keep=world,parts=[],real=renderer.mesh;world=[e];eventsFX=[];debris=[];bolts=[];beamShots=[];
  renderer.mesh=function(key,build,pos,scale=1,basis=null,mode=0){
   const mesh=typeof build==='function'?build():build;if(!mesh?.p?.length)return;
   const b=basis||[[1,0,0],[0,1,0],[0,0,1]],p=mesh.p,out=new Float64Array(p.length);
   for(let i=0;i<p.length;i+=3)for(let k=0;k<3;k++)out[i+k]=pos[k]+scale*(b[0][k]*p[i]+b[1][k]*p[i+1]+b[2][k]*p[i+2]);
   parts.push({key:String(typeof key==='object'?'object-key':key),mode,scale,triangles:out});
  };
  try{renderWorld({eye:eye||V.add(e.pos,[0,Math.max(e.r,30)*.4,-Math.max(e.r,30)*3]),basis:V.basis(),fov:1.05})}finally{renderer.mesh=real;world=keep}
  return parts;
 },
 // One projectile per line through the real launch and step functions.
 fire(e,lines,speed,dt,extra,advanceClock){
  const s=this.snapshot(e),out=[],clock=worldClock,sim=simTime,keep=world;
  for(const [o,d,range,phase] of lines){
   this.restore(e,s);world=[e];bolts=[];debris=[];eventsFX=[];worldClock=clock;simTime=sim;
   const start=V.sub(o,V.mul(d,phase*speed*dt)),reach=range+phase*speed*dt;
   launchBolt(start,V.mul(d,speed),Object.assign({ttl:reach/speed,damage:1,shieldDamage:1,weaponKind:'laser',radius:1.55,endpoint:V.add(start,V.mul(d,reach))},extra));
   const b=bolts[0];let n=0,error=null;
   try{while(b.age<b.ttl&&n++<200000){if(advanceClock){worldClock+=dt;simTime+=dt}updateProjectile(b,dt)}}catch(err){error=err.message}
   const travelled=dist(b.pos,start);
   out.push(error?{error}:travelled<reach-1e-6?travelled-phase*speed*dt:null);
  }
  this.restore(e,s);world=keep;bolts=[];debris=[];worldClock=clock;simTime=sim;return out;
 },
 beam(e,lines){
  const s=this.snapshot(e),out=[],keep=world,spec=U.guns.find(g=>g.beam);
  for(const [o,d,range] of lines){
   this.restore(e,s);world=[e];beamShots=[];let error=null;
   try{fireBeam(o,d,Object.assign({},spec,{range,damage:1,shieldDamage:1}),0)}catch(err){error=err.message}
   const shot=beamShots[beamShots.length-1],reach=shot?dist(shot.to,o):range;
   out.push(error?{error}:reach<range-1e-6?reach:null);
  }
  this.restore(e,s);world=keep;beamShots=[];debris=[];return out;
 },
 aim(d){flight.yaw=Math.atan2(d[0],d[2]);flight.pitch=Math.asin(Math.max(-1,Math.min(1,d[1])));flight.roll=0;flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
  if(V.dot(flight.direction[2],d)<.9999)throw Error('audit.aim: forward axis '+flight.direction[2]+' does not match '+d)},
 // World-space triangles of the pilot's hull and fitted equipment at the current pose.
 pilotParts(){
  const parts=[];
  const push=(mesh,pos,scale,basis)=>{const p=mesh.p,out=new Float64Array(p.length);for(let i=0;i<p.length;i+=3)for(let k=0;k<3;k++)out[i+k]=pos[k]+scale*(basis[0][k]*p[i]+basis[1][k]*p[i+1]+basis[2][k]*p[i+2]);parts.push(out)};
  push(shipMesh(ship().model),flight.pos,pilotHullScale,flight.direction);
  visitPlayerEquipment(flight,{fitting(){},mesh(key,build,pos,scale,basis){push(build(),pos,scale,basis)}});
  return parts;
 },
 // Fly the player's ship down each line with the real flight step.
 fly(e,lines,speed,dt){
  const s=this.snapshot(e),out=[],keep=world,clock=worldClock,sim=simTime;
  for(const [o,d,range] of lines){
   this.restore(e,s);world=[e];bolts=[];debris=[];worldClock=clock;simTime=sim;spawnClock=1e9;mode='flight';
   keys.clear();flight.pos=o.slice();this.aim(d);flight.vel=V.mul(d,speed);flight.speed=speed;flight.cruise=true;flight.charge=0;flight.auto=null;flight.engineKill=false;
   flight.lastHit=-10;flight.lastFittingContact=-10;p.hull=ship().hull;p.shield=maxShield();p.cruiseDisabled=0;
   let n=0,contact=null,error=null;const limit=Math.ceil(range/(speed*dt))+2;
   try{
    while(n++<limit){
     const before=flight.pos.slice();updateFlight(dt);
     if(mode!=='flight'){error='mode '+mode;break}
     const along=V.dot(V.sub(flight.pos,o),d),off=V.len(V.sub(V.sub(flight.pos,o),V.mul(d,along)));
     if(off>.05||V.dot(flight.vel,d)<speed*.7||V.dot(V.sub(flight.pos,before),d)<speed*dt*.5){contact=Math.max(0,V.dot(V.sub(flight.pos,o),d));break}
     if(along>=range)break;
    }
   }catch(err){error=err.message}
   out.push(error?{error}:contact);
  }
  this.restore(e,s);world=keep;mode='flight';flight.cruise=false;flight.vel=[0,0,0];return out;
 },
 // Local-space hull and equipment of one vessel, relative to its own pose.
 vesselLocal(e){
  const basis=V.basis(e.yaw,e.pitch,e.roll),parts=[];
  visitVesselSolids(e,(mesh,pos,scale,axes)=>{
   const offset=basis.map(v=>V.dot(V.sub(pos,e.pos),v));
   const frame=axes.map(a=>basis.map(v=>V.dot(a,v)*scale));
   parts.push({p:mesh.p,offset,frame});
  });
  return parts;
 }
};`;

// ---- lines ----------------------------------------------------------------------
function frame(d){const up=Math.abs(d[1])>.9?[1,0,0]:[0,1,0],a=unit(cross(up,d)),b=cross(d,a);return [a,b]}
function gridLines(centre,radius,directions,count,back){
 const lines=[];let serial=0;
 for(const raw of directions){
  const d=unit(raw),[a,b]=frame(d);
  for(let i=0;i<count;i++)for(let j=0;j<count;j++){
   // Irrational offsets keep the grid off symmetry planes and shared edges.
   const u=((i+.5)/count*2-1)*radius+.0137,v=((j+.5)/count*2-1)*radius-.0071;
   const origin=add(add(centre,add(mul(a,u),mul(b,v))),mul(d,-back));
   lines.push([origin,d,back*2,(serial++%7)/7]);
  }
 }
 return lines;
}
function sceneTree(parts){
 let total=0;for(const part of parts)total+=part.triangles.length;
 const all=new Float64Array(total);let at=0;for(const part of parts){all.set(part.triangles,at);at+=part.triangles.length}
 return buildTree(all);
}
function boundRadius(parts,centre){
 let r=0;for(const part of parts){const t=part.triangles;for(let i=0;i<t.length;i+=3)r=Math.max(r,Math.hypot(t[i]-centre[0],t[i+1]-centre[1],t[i+2]-centre[2]))}
 return r;
}

function classify(lines,truths,sims,context){
 const tally={lines:lines.length,shouldHit:0,agreeHit:0,agreeMiss:0,pass:0,phantom:0,bubble:0,errors:0,maxError:0,sumError:0,worst:[]};
 lines.forEach((line,i)=>{
  const truth=truths[i],sim=sims[i];
  if(sim&&typeof sim==='object'){tally.errors++;tally.worst.push({line:i,error:sim.error});return}
  if(truth!==null)tally.shouldHit++;
  if(truth!==null&&sim!==null){tally.agreeHit++;const e=Math.abs(truth-sim);tally.sumError+=e;if(e>tally.maxError)tally.maxError=e;return}
  if(truth===null&&sim===null){tally.agreeMiss++;return}
  if(truth!==null){tally.pass++;if(tally.worst.length<3)tally.worst.push({line:i,pass:true,gap:+lineGap(line[0],line[1],context.centre).toFixed(2)});return}
  if(context.bubble!=null&&lineGap(line[0],line[1],context.centre)<=context.bubble){tally.bubble++;return}
  tally.phantom++;if(tally.worst.length<3)tally.worst.push({line:i,phantom:true,gap:+lineGap(line[0],line[1],context.centre).toFixed(2)});
 });
 tally.meanError=tally.agreeHit?+(tally.sumError/tally.agreeHit).toFixed(3):0;tally.maxError=+tally.maxError.toFixed(3);delete tally.sumError;
 return tally;
}

// ---- run ------------------------------------------------------------------------
const run=game();
run(helpers);
run(`prefs.assist=false`);
// The live loop (gameLoop in src/input.js) clamps a frame to 0.1 s and cuts it into
// flight steps of at most 1/120 s. The larger steps here are what tests and other
// callers can pass to the step functions directly.
const steps=[['1/30',1/30],['1/60',1/60],['1/120',1/120],['1/144',1/144],['0.1 hitch',.1]].filter(([name])=>value('--steps',null)?value('--steps',null).split(',').includes(name):full||!['1/60','1/144'].includes(name));
const weapons=quick?[['gun 600 m/s',600,{}]]:[
 ['gun 420 m/s (slowest)',420,{}],['gun 600 m/s',600,{}],['gun 1050 m/s (fastest)',1050,{}],
 ['missile 250 m/s unguided',250,{missileModel:true,missileKind:'missile',radius:3.6,weaponKind:'explosive'}],
 ['torpedo 165 m/s unguided',165,{missileModel:true,missileKind:'torpedo',radius:3.6,weaponKind:'explosive'}],
 ['disruptor 800 m/s unguided',800,{missileModel:true,missileKind:'disruptor',radius:3.6,weaponKind:'explosive'}],
 ['NPC gun 600 m/s (who enemy)',600,{who:'enemy'}]
].filter(([name])=>full||!/420|missile|disruptor/.test(name));
const facts=run(`({assistDefault:true,loopClamp:.1,loopSubstep:1/120,cruise:565*(1+p.up.drive*.06),fastest:U.ships.map((s,i)=>[i,s.name,s.speed]).sort((a,b)=>b[2]-a[2])[0]})`);
run(`audit.all=world.slice()`);
const obstacles=[
 {name:'Newark Station',label:'station with a berth opening',grid:15},
 {name:'Battleship Platte',label:'moored battleship (station, carrier berth)',grid:15,hull:false},
 {name:'Manhattan → Fort Bush · 1',label:'trade lane ring',grid:17},
 {name:'Alaska jump gate',label:'jump gate (rotor turns)',grid:17,turning:true},
 {name:'Asteroid 1',label:'field rock',grid:15,turning:true},
 {name:'Pittsburgh',label:'planet',grid:7,planet:true},
 {name:'Flintlock',label:'wreck (ship hull)',grid:15},
 {name:'Cresset Relay',label:'wreck with loading arm',grid:15,hull:false},
 {name:'CV Vigilant',label:'anchored gate watch battleship',grid:17,ship:true},
 {name:'Liberty Security Force One',label:'small NPC fighter',grid:21,ship:true},
 {name:'Freight convoy Six',label:'large NPC freighter (r 13)',grid:21,ship:true},
 {name:'Freight convoy Nine',label:'large NPC freighter (r 6)',grid:21,hull:false,ship:true}
].filter(o=>!only||only.some(text=>o.name.includes(text)));
const results={facts,generated:new Date().toISOString(),static:[],hull:[],moving:[]};
const directions=[[0,0,1],[1,0,0],[0,1,0],[.48,.31,.82]];

for(const o of flag('--census-only')?[]:obstacles){
 const found=run(`(()=>{const e=audit.all.find(e=>e.name===${JSON.stringify(o.name)});audit.e=e;return e?{pos:e.pos,r:e.r,scale:e.scale,kind:e.kind,shield:e.shield??null,health:e.health??null,fittings:hasTargetableFittings(e),flight:isFlightVessel(e)}:null})()`);
 if(!found){results.static.push({obstacle:o.name,missing:true});continue}
 const centre=Array.from(found.pos);
 const states=o.ship?[['shield up',`audit.e.shield=${found.shield}`],['shield down','audit.e.shield=0']]:[['',``]];
 for(const [state,prepare] of states){
  run(prepare||'0');
  const parts=o.planet?[]:run('audit.capture(audit.e)');
  const tree=sceneTree(parts),radius=o.planet?found.r:boundRadius(parts,centre);
  const span=Math.max(radius,found.r)*1.12,back=Math.max(radius,found.r)*1.25+40;
  const lines=gridLines(centre,span,o.planet?directions.slice(0,2):directions,quick?Math.min(9,o.grid):full?o.grid:o.grid-4,back);
  const truths=lines.map(([origin,axis,range])=>o.planet?(t=>t!==null&&t<=range?t:null)(raySphereEntry(origin,axis,centre,found.r)):castTree(tree,origin,axis,range));
  const insideSphere=lines.filter(l=>lineGap(l[0],l[1],centre)<=found.r).length;
  const context={centre,bubble:state==='shield up'?found.r+1:null};
  const record={obstacle:o.name,label:o.label,state,kind:found.kind,r:found.r,scale:found.scale,renderRadius:+radius.toFixed(2),
   drawn:parts.map(part=>part.key+' x'+part.triangles.length/9+' mode '+part.mode),lines:lines.length,shouldHit:truths.filter(t=>t!==null).length,linesInsideSphere:insideSphere,rows:[]};
  run(`audit.lines=${JSON.stringify(lines)}`);
  for(const [weapon,speed,extra] of weapons)for(const [stepName,dt] of steps){
   if(o.planet&&speed<400&&dt<1/100)continue; // thousands of steps per line; covered by the other step sizes
   const sims=run(`audit.fire(audit.e,audit.lines,${speed},${dt},${JSON.stringify(extra)},false)`);
   record.rows.push({weapon,step:stepName,...classify(lines,truths,Array.from(sims),context)});
  }
  record.rows.push({weapon:'beam',step:'instant',...classify(lines,truths,Array.from(run('audit.beam(audit.e,audit.lines)')),context)});
  results.static.push(record);
  // The same lines with the world clock running, so the gate rotor and the rock
  // turn while the shot is in flight. Truth: the flight is cut into 1/960 s slices
  // and each slice of the path is cast against the meshes drawn at that instant.
  if(o.turning&&!quick){
   const speed=600,slice=1/960,turning=lines.filter((_,i)=>i%2===0).map(([origin,axis,range])=>[origin,axis,range,0]);
   const clock=run('worldClock'),count=Math.ceil(Math.max(...turning.map(l=>l[2]))/speed/slice),timed=turning.map(()=>null);
   for(let k=0;k<count;k++){
    run(`worldClock=${clock+(k+.5)*slice}`);
    const now=sceneTree(run('audit.capture(audit.e)'));
    turning.forEach(([origin,axis,range],i)=>{
     if(timed[i]!==null||k*slice*speed>=range)return;
     const t=castTree(now,add(origin,mul(axis,k*slice*speed)),axis,Math.min(slice*speed,range-k*slice*speed));
     if(t!==null)timed[i]=k*slice*speed+t;
    });
   }
   run(`worldClock=${clock}`);
   const rate=run(`(()=>{const e=audit.e,a=e.kind==='rock'?asteroidBasis(e):gateRotorBasis(e,gateFieldState(e,worldClock));worldClock+=.1;const b=e.kind==='rock'?asteroidBasis(e):gateRotorBasis(e,gateFieldState(e,worldClock));worldClock-=.1;return Math.max(...a.map((v,i)=>Math.acos(Math.min(1,V.dot(v,b[i])))))/.1})()`);
   const turned={obstacle:o.name,label:o.label+', clock running',state:'turning '+rate.toFixed(3)+' rad/s',kind:found.kind,r:found.r,lines:turning.length,shouldHit:timed.filter(t=>t!==null).length,rows:[]};
   run(`audit.lines=${JSON.stringify(turning)}`);
   for(const [stepName,dt] of steps)turned.rows.push({weapon:'gun 600 m/s',step:stepName,...classify(turning,timed,Array.from(run(`audit.fire(audit.e,audit.lines,${speed},${dt},{},true)`)),context)});
   results.static.push(turned);
   const w=turned.rows.reduce((a,b)=>a.pass+a.phantom>=b.pass+b.phantom?a:b);
   console.error(`${o.name} turning at ${rate.toFixed(3)} rad/s: ${turning.length} lines, should hit ${turned.shouldHit}; worst ${w.step}: pass ${w.pass}, phantom ${w.phantom}, max error ${w.maxError}`);
  }
  const worst=record.rows.reduce((a,b)=>a.pass+a.phantom>=b.pass+b.phantom?a:b);
  console.error(`${o.name} ${state}: ${lines.length} lines, should hit ${record.shouldHit}; worst row ${worst.weapon} @ ${worst.step}: pass ${worst.pass}, phantom ${worst.phantom}, bubble ${worst.bubble}, max error ${worst.maxError}`);

  // The player's ship at cruise through the same obstacle.
  if(!flag('--skip-hull')&&state!=='shield up'&&o.hull!==false){
   run(`p.ship=${facts.fastest[0]};audit.e.shield=audit.e.shield`);
   const pilotRadius=run('pilotModelRadius()');
   const hullLines=gridLines(centre,span+pilotRadius,o.planet?[[0,0,1]]:directions.slice(0,3),full?7:5,back+pilotRadius+20);
   // Vertex rays both ways: hull vertices forward against the obstacle, obstacle
   // vertices backward against the hull. Edge-to-edge first contacts are not found.
   const truthsHull=hullLines.map(([origin,axis,range])=>{
    run(`flight.pos=${JSON.stringify(origin)};audit.aim(${JSON.stringify(axis)})`);
    const hull=Array.from(run('audit.pilotParts()'));let first=null;
    const keep=t=>{if(t!==null&&(first===null||t<first))first=t};
    if(o.planet){for(const part of hull)for(let i=0;i<part.length;i+=3)keep(raySphereEntry([part[i],part[i+1],part[i+2]],axis,centre,found.r));return first!==null&&first<=range?first:null}
    // Every hull vertex and every edge midpoint.
    for(const part of hull)for(let i=0;i<part.length;i+=9)for(let v=0;v<3;v++){
     const a=i+v*3,n=i+((v+1)%3)*3;
     keep(castTree(tree,[part[a],part[a+1],part[a+2]],axis,range));
     keep(castTree(tree,[(part[a]+part[n])/2,(part[a+1]+part[n+1])/2,(part[a+2]+part[n+2])/2],axis,range));
    }
    let total=0;for(const part of hull)total+=part.length;const all=new Float64Array(total);let at=0;for(const part of hull){all.set(part,at);at+=part.length}
    const hullTree=buildTree(all),reverse=mul(axis,-1),t=tree.tris;
    for(let i=0;i<t.length;i+=9)for(let c=0;c<3;c++){
     const a=i+c*3,n=i+((c+1)%3)*3;
     for(const v of [[t[a],t[a+1],t[a+2]],[(t[a]+t[n])/2,(t[a+1]+t[n+1])/2,(t[a+2]+t[n+2])/2]])if(lineGap(origin,axis,v)<=pilotRadius+.5)keep(castTree(hullTree,v,reverse,range));
    }
    return first;
   });
   const record2={obstacle:o.name,label:o.label,kind:found.kind,ship:facts.fastest[1],speed:facts.cruise,lines:hullLines.length,shouldHit:truthsHull.filter(t=>t!==null).length,rows:[]};
   run(`audit.lines=${JSON.stringify(hullLines)}`);
   for(const [stepName,dt] of steps.filter(([name])=>!['1/60','1/144'].includes(name))){
    const sims=run(`audit.fly(audit.e,audit.lines,${facts.cruise},${dt})`);
    record2.rows.push({step:stepName,...classify(hullLines,truthsHull,Array.from(sims),{centre})});
   }
   run('p.ship=0');
   results.hull.push(record2);
   const worst2=record2.rows.reduce((a,b)=>a.pass+a.phantom>=b.pass+b.phantom?a:b);
   console.error(`  hull at ${facts.cruise} m/s: ${hullLines.length} lines, should hit ${record2.shouldHit}; worst ${worst2.step}: pass ${worst2.pass}, phantom ${worst2.phantom}, max error ${worst2.maxError}, errors ${worst2.errors}`);
  }
 }
 if(o.ship)run(`audit.e.shield=${found.shield}`);
}

// ---- moving and turning ships under the full flight step -------------------------
// A hostile fighter attacks the stationary player (it flies and turns under its own
// AI); a second run puts it into its real emergency-cruise escape across the line
// of fire. Shots are launched from fixed points around the fight. Truth: each
// simulation step is cut into 24 slices, the ship's pose is interpolated between
// its recorded start and end pose, and each slice of the shot's path is cast
// against the ship's hull and equipment in the ship's own frame.
function movingRun(label,dt,setup,shots,seconds){
 run(`world=[];bolts=[];debris=[];flight.pos=[0,0,0];flight.vel=[0,0,0];flight.cruise=false;audit.aim([0,0,1]);keys.clear();mode='flight';
  {let seed=987654;Math.random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
  audit.shots={};audit.m=makeEnemy([0,40,420]);${setup};audit.m.shield=0;audit.keepHealth=audit.m.maxHealth`);
 let seed=42;const random=()=>{seed=(seed*1103515245+12345)>>>0;return seed/4294967296};
 const pose=()=>run(`({pos:audit.m.pos.slice(),yaw:audit.m.yaw,pitch:audit.m.pitch||0,roll:audit.m.roll||0,vel:audit.m.vel.slice(),dead:!!audit.m.dead,gone:!world.includes(audit.m)})`);
 const basisAt=q=>Array.from(run(`V.basis(${q.yaw},${q.pitch},${q.roll})`)).map(v=>Array.from(v));
 const trees=new Map();
 const live=[];let fired=0,maxSpeed=0,maxTurn=0,others=0;const reach=run('vesselReach(audit.m)');
 const total=Math.round(seconds/dt),every=Math.max(1,Math.floor(total/shots));
 for(let n=0;n<total;n++){
  const before=pose();if(before.gone||before.dead)break;
  maxSpeed=Math.max(maxSpeed,len(before.vel));
  if(n%every===0){
   // Lead the shot so that it arrives where the ship will be, plus a scatter that
   // covers hull, wing tips and near misses.
   const angle=random()*Math.PI*2,flightTime=.15+random()*.3;
   const aim=add(add(before.pos,mul(before.vel,flightTime)),[(random()-.5)*14,(random()-.5)*8,(random()-.5)*14]);
   const axis=unit([Math.cos(angle),(random()-.5)*.8,Math.sin(angle)]),origin=sub(aim,mul(axis,600*flightTime)),id=fired++;
   run(`launchBolt(${JSON.stringify(origin)},${JSON.stringify(mul(axis,600))},{ttl:1.2,damage:1,shieldDamage:1,weaponKind:'laser',radius:1.55,auditId:${id}});(audit.shots??={})[${id}]=bolts[bolts.length-1]`);
   live.push({id,truth:null,sim:null});
  }
  const boltsBefore=new Map(Array.from(run(`bolts.filter(b=>b.auditId!=null).map(b=>[b.auditId,b.pos.slice(),b.vel.slice(),b.age,b.ttl])`)).map(b=>[b[0],b]));
  run(`spawnClock=1e9;p.hull=ship().hull;p.shield=maxShield();audit.m.shield=0;audit.m.health=audit.keepHealth;updateFlight(${dt})`);
  const after=pose();if(after.gone)break;
  maxTurn=Math.max(maxTurn,Math.abs(after.yaw-before.yaw)/dt);
  const parts=Array.from(run('audit.vesselLocal(audit.m)'));
  const boltsAfter=new Map(Array.from(run(`Object.values(audit.shots||{}).map(b=>[b.auditId,b.pos.slice(),b.age,b.ttl])`)).map(b=>[b[0],b]));
  for(const shot of live){
   if(shot.truth!==null&&shot.sim!==null)continue;
   const b0=boltsBefore.get(shot.id);if(!b0)continue;
   const b1=boltsAfter.get(shot.id),travel=Math.min(dt,b0[4]-b0[3]);
   if(shot.sim===null&&b1&&b1[2]>=b1[3]&&len(sub(b1[1],add(b0[1],mul(b0[2],travel))))>1e-6){
    const basis=basisAt(after),local=basis.map(v=>dot(sub(b1[1],after.pos),v));
    if(len(local)<=reach+6)shot.sim={step:n,local};else{shot.sim={step:n,other:true};others++}
   }
   if(shot.truth===null){
    const slices=24;
    for(let k=0;k<slices&&shot.truth===null;k++){
     const t0=k/slices,t1=(k+1)/slices,tm=(t0+t1)/2;
     const q={pos:add(before.pos,mul(sub(after.pos,before.pos),tm)),yaw:before.yaw+(after.yaw-before.yaw)*tm,pitch:before.pitch+(after.pitch-before.pitch)*tm,roll:before.roll+(after.roll-before.roll)*tm};
     const basis=basisAt(q),from=add(b0[1],mul(b0[2],travel*t0)),to=add(b0[1],mul(b0[2],travel*t1));
     const lf=basis.map(v=>dot(sub(from,q.pos),v)),lt=basis.map(v=>dot(sub(to,q.pos),v)),seg=sub(lt,lf),length=len(seg);
     if(length<1e-9)continue;const axis=mul(seg,1/length);let first=null;
     for(const part of parts){
      // part.frame rows are the part axes (scaled) in ship-local coordinates.
      let tree=trees.get(part.p);
      if(!tree){tree=buildTree(Float64Array.from(part.p));trees.set(part.p,tree)}
      const scale=len(part.frame[0]),axes=part.frame.map(a=>mul(a,1/scale));
      const o2=axes.map(a=>dot(sub(lf,part.offset),a)/scale),d2=axes.map(a=>dot(axis,a));
      const hit=castTree(tree,o2,d2,length/scale);
      if(hit!==null&&(first===null||hit*scale<first))first=hit*scale;
     }
     if(first!==null)shot.truth={step:n,local:add(lf,mul(axis,first))};
    }
   }
  }
 }
 const tally={label,dt,shots:live.length,shouldHit:0,agreeHit:0,pass:0,phantom:0,maxError:0,meanError:0,maxStepGap:0,blocked:0,hitSomethingElse:others,maxSpeed:+maxSpeed.toFixed(1),maxYawRate:+maxTurn.toFixed(2)};
 let sum=0;
 for(const shot of live){
  if(shot.truth)tally.shouldHit++;
  if(shot.sim?.other){if(shot.truth)tally.blocked++;continue}
  if(shot.truth&&shot.sim){tally.agreeHit++;const e=len(sub(shot.truth.local,shot.sim.local));sum+=e;tally.maxError=Math.max(tally.maxError,e);tally.maxStepGap=Math.max(tally.maxStepGap,Math.abs(shot.truth.step-shot.sim.step))}
  else if(shot.truth)tally.pass++;else if(shot.sim)tally.phantom++;
 }
 tally.meanError=tally.agreeHit?+(sum/tally.agreeHit).toFixed(3):0;tally.maxError=+tally.maxError.toFixed(3);
 console.error(`moving: ${label} dt ${dt.toFixed(4)}: shots ${tally.shots}, should hit ${tally.shouldHit}, agree ${tally.agreeHit}, pass ${tally.pass}, phantom ${tally.phantom}, mean error ${tally.meanError}, max error ${tally.maxError}, top speed ${tally.maxSpeed}`);
 return tally;
}
if(!flag('--skip-moving')&&!flag('--census-only')){
 run(`p.system='New York';spawnLocal();enterFlight()`);
 for(const [name,dt] of steps){
  results.moving.push(movingRun('hostile fighter attacking, shield down ('+name+')',dt,'audit.m.retaliating=true',quick?80:full?400:200,quick?8:full?24:12));
  results.moving.push(movingRun('fighter in emergency cruise escape, shield down ('+name+')',dt,'audit.m.fleeing=true;audit.m.cruise=true;audit.m.yaw=1.2;audit.m.vel=V.mul(V.basis(1.2,0)[2],565)',quick?80:full?400:200,quick?4:8));
 }
}

// ---- census: one centre-line shot and one centre-line flight per kind of solid ---
// Every system is spawned; for each distinct class of entity that draws triangles
// (or a planet sphere) on a line through its centre, a gun shot and the player's
// ship at cruise are sent down that line. This finds classes with no contact at all.
if(flag('--census')){
 const classes=new Map();
 const systemNames=Array.from(run('systems.map(s=>s.name)'));
 for(const system of systemNames){
  try{run(`p.system=${JSON.stringify(system)};p.mission=null;spawnLocal();enterFlight();audit.all=world.slice()`)}catch(err){console.error('census: '+system+' '+err.message);continue}
  const list=Array.from(run(`audit.all.map((e,i)=>({i,name:e.name,r:e.r,sign:[e.kind,hasFixedBerth(e)?'berth':'',e.structure?'structure':'',e.capital?'capital':'',e.gasGiant?'gas giant':'',e.uninhabited?'uninhabited':'',
   e.recoveryLog||e.burialSerial?'derelict':'',e.supplyArm?'loading arm':'',isFlightVessel(e)?'flight vessel':'',e.health!=null&&e.shield>0?'shielded':''].filter(Boolean).join(' + ')}))`));
  const seen=new Map();
  for(const item of list){
   if(['salvage','beacon','ring','decoy'].includes(item.sign.split(' ')[0]))continue;
   const count=seen.get(item.sign)||0;if(count>=(quick?1:2))continue;
   run(`audit.e=audit.all[${item.i}]`);
   const centre=Array.from(run('audit.e.pos')),planet=item.sign.startsWith('planet');
   let parts=[];if(!planet){try{parts=run('audit.capture(audit.e)')}catch(err){continue}}
   if(!planet&&!parts.length)continue;
   const tree=sceneTree(parts),radius=planet?item.r:boundRadius(parts,centre);
   let line=null;
   for(const d of [[0,0,1],[1,0,0],[0,1,0],[0,0,-1]]){
    const origin=add(centre,mul(d,-(radius+400))),t=planet?raySphereEntry(origin,d,centre,item.r):castTree(tree,origin,d,2*radius+800);
    if(t!==null){line=[add(origin,mul(d,t-150)),d,320,0];break}
   }
   if(!line)continue;
   seen.set(item.sign,count+1);
   const row=classes.get(item.sign)||{sign:item.sign,tested:0,lines:0,shouldHit:0,shotPass:0,shotPhantom:0,bubble:0,shotError:0,downLines:0,downPass:0,downPhantom:0,downError:0,hullTested:0,hullPass:0,examples:[]};
   row.tested++;
   const bundle=planet?[line]:gridLines(centre,Math.max(radius,item.r)*1.1,[[0,0,1],[1,0,0],[0,1,0]],5,Math.max(radius,item.r)*1.25+40);
   const truths=bundle.map(([origin,axis,range])=>planet?150:castTree(tree,origin,axis,range));
   run(`audit.lines=${JSON.stringify(bundle)}`);
   const shielded=item.sign.includes('shielded');
   const up=classify(bundle,truths,Array.from(run(`audit.fire(audit.e,audit.lines,600,1/120,{},false)`)),{centre,bubble:shielded?item.r+1:null});
   row.lines+=up.lines;row.shouldHit+=up.shouldHit;row.shotPass+=up.pass;row.shotPhantom+=up.phantom;row.bubble+=up.bubble;row.shotError=Math.max(row.shotError,up.maxError);
   if(up.errors)row.examples.push(system+' / '+item.name+': shot threw '+up.worst[0]?.error);
   let down=null;
   if(shielded){
    const shield=run('audit.e.shield');run('audit.e.shield=0');
    down=classify(bundle,truths,Array.from(run(`audit.fire(audit.e,audit.lines,600,1/120,{},false)`)),{centre});
    run(`audit.e.shield=${shield}`);
    row.downLines+=down.lines;row.downPass+=down.pass;row.downPhantom+=down.phantom;row.downError=Math.max(row.downError,down.maxError);
   }
   // A vessel under its own AI flies off the line before the ship arrives, so the
   // centre-line flight is only meaningful for things that hold still.
   let hull='skipped';
   if(!item.sign.includes('flight vessel')){
    run(`audit.lines=${JSON.stringify([line])}`);
    hull=Array.from(run(`audit.fly(audit.e,audit.lines,${facts.cruise},1/60)`))[0];
    if(hull&&typeof hull==='object'){if(row.examples.length<4)row.examples.push(system+' / '+item.name+': flight '+hull.error)}
    else{row.hullTested++;if(hull===null)row.hullPass++}
   }
   if((up.pass||up.phantom||down?.pass||down?.phantom||hull===null)&&row.examples.length<4)row.examples.push(system+' / '+item.name+` (r ${item.r}, drawn radius ${radius.toFixed(1)}`+(up.pass?', shot passes '+up.pass:'')+(up.phantom?', phantom '+up.phantom:'')+(down?.pass?', shield down passes '+down.pass:'')+(down?.phantom?', shield down phantom '+down.phantom:'')+(hull===null?', hull passes':'')+')');
   classes.set(item.sign,row);
  }
  console.error('census: '+system+' done, '+classes.size+' classes');
 }
 results.census=[...classes.values()].sort((a,b)=>a.sign.localeCompare(b.sign));
 run(`p.system='New York';p.mission=null;spawnLocal();enterFlight()`);
}

// ---- report ---------------------------------------------------------------------
const lines=[];
lines.push('| obstacle | state | weapon | step | lines | should hit | pass-through | phantom | shield bubble | mean err m | max err m | errors |','|-|-|-|-|-|-|-|-|-|-|-|-|');
for(const r of results.static)for(const row of r.rows||[])lines.push(`| ${r.obstacle} | ${r.state} | ${row.weapon} | ${row.step} | ${row.lines} | ${row.shouldHit} | ${row.pass} | ${row.phantom} | ${row.bubble} | ${row.meanError} | ${row.maxError} | ${row.errors} |`);
lines.push('','| obstacle | hull step | lines | should hit | pass-through | phantom | mean err m | max err m | errors |','|-|-|-|-|-|-|-|-|-|');
for(const r of results.hull)for(const row of r.rows)lines.push(`| ${r.obstacle} | ${row.step} | ${row.lines} | ${row.shouldHit} | ${row.pass} | ${row.phantom} | ${row.meanError} | ${row.maxError} | ${row.errors} |`);
lines.push('','| moving target | shots | should hit | agree | pass-through | phantom | mean err m | max err m | top speed m/s |','|-|-|-|-|-|-|-|-|-|');
for(const r of results.moving)lines.push(`| ${r.label} | ${r.shots} | ${r.shouldHit} | ${r.agreeHit} | ${r.pass} | ${r.phantom} | ${r.meanError} | ${r.maxError} | ${r.maxSpeed} |`);
if(results.census){
 lines.push('','| class of solid | entities | shot lines | should hit | pass-through | phantom | shield bubble | max err m | shield-down lines | shield-down pass | shield-down phantom | shield-down max err m | hull flights | hull passes through | examples |','|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|');
 for(const r of results.census)lines.push(`| ${r.sign} | ${r.tested} | ${r.lines} | ${r.shouldHit} | ${r.shotPass} | ${r.shotPhantom} | ${r.bubble} | ${r.shotError.toFixed(2)} | ${r.downLines} | ${r.downPass} | ${r.downPhantom} | ${r.downError.toFixed(2)} | ${r.hullTested} | ${r.hullPass} | ${r.examples.join('; ')} |`);
}
const sum=(list,key)=>list.reduce((n,row)=>n+(row[key]||0),0);
const staticRows=results.static.flatMap(r=>r.rows||[]),hullRows=results.hull.flatMap(r=>r.rows);
results.totals={projectile:{pass:sum(staticRows,'pass'),phantom:sum(staticRows,'phantom'),bubble:sum(staticRows,'bubble'),errors:sum(staticRows,'errors'),lines:sum(staticRows,'lines')},
 hull:{pass:sum(hullRows,'pass'),phantom:sum(hullRows,'phantom'),errors:sum(hullRows,'errors'),lines:sum(hullRows,'lines')},
 moving:{pass:sum(results.moving,'pass'),phantom:sum(results.moving,'phantom'),shots:sum(results.moving,'shots')}};
console.log(JSON.stringify(results.totals));
const out=value('--out',null);
if(out){fs.writeFileSync(out,JSON.stringify(results,null,1));fs.writeFileSync(out.replace(/\.json$/,'')+'.md',lines.join('\n')+'\n');console.error('wrote '+out)}
else console.log(lines.join('\n'));
