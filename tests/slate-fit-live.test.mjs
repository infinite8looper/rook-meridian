import test from 'node:test';
import assert from 'node:assert/strict';
import {slateStage} from '../scripts/play/slate-fit-stage.mjs';
import {assembly} from '../scripts/play/slate-fit-marks.mjs';

function transform(m,x,y,z){
 const [a,b,c]=m.basis,s=m.scale;
 if(typeof s==='number'){x*=s;y*=s;z*=s}
 else{x*=s[0];y*=s[1];z*=s[2]}
 return [0,1,2].map(i=>m.pos[i]+x*a[i]+y*b[i]+z*c[i]);
}
// Intersect +Z from the handle with the actual triangle skin of the cap.
// Only collect triangles that could meet the extended glove at the valve.
function shell(m){
 const {p}=m.build(),faces=[];
 const point=i=>transform(m,p[i],p[i+1],p[i+2]);
 for(let i=0;i<p.length;i+=9){
  const a=point(i),b=point(i+3),c=point(i+6);
  if(Math.min(a[2],b[2],c[2])>m.pos[2]-1.3)continue;
  const x=b[0]-a[0],y=b[1]-a[1],u=c[0]-a[0],v=c[1]-a[1],det=x*v-y*u;
  if(Math.abs(det)<1e-10)continue;
  faces.push({a,x,y,u,v,det,b:b[2]-a[2],c:c[2]-a[2]});
 }
 return (x,y)=>{
  let z=Infinity;
  for(const f of faces){
   const dx=x-f.a[0],dy=y-f.a[1],s=(dx*f.v-dy*f.u)/f.det;
   if(s<0||s>1)continue;
   const t=(dy*f.x-dx*f.y)/f.det;
   if(t>=0&&s+t<=1)z=Math.min(z,f.a[2]+s*f.b+t*f.c);
  }
  return z;
 };
}

test('the mounted bar clears the sealed pod, and four new tread profiles retain the rolling radius',()=>{
 const {render}=slateStage({draw:false}),scene=render(6);
 const cart=scene.meshes.find(m=>m.key==='custody-cart');
 assert.ok(assembly(scene).barVsPodMm>94);
 const {grip}=cart.build();
 assert.ok(Math.abs(grip.x-.313)<1e-8&&Math.abs(grip.z+1.592)<1e-8);
 const wheels=scene.meshes.filter(m=>m.key==='custody-wheel');
 assert.equal(wheels.length,4);
 for(const wheel of wheels){
  const {p}=wheel.build();
  let floor=1,radius=0;
  for(let i=0;i<p.length;i+=3){
   floor=Math.min(floor,transform(wheel,p[i],p[i+1],p[i+2])[1]);
   radius=Math.max(radius,Math.hypot(p[i+1],p[i+2]));
  }
  assert.ok(Math.abs(radius-.23)<1e-8&&Math.abs(floor+.01)<.001);
 }
});

test('the live medic stays clear of the rail, takes the valve and regrips the trolley at the saved deck times',()=>{
 const stage=slateStage({draw:false}),scene=stage.render(6);
 const cart=scene.meshes.find(m=>m.key==='custody-cart'),bar=cart.build().grip;
 const cap=shell(scene.meshes.find(m=>m.key==='rescue-pod'));
 const call=stage.run('renderDeckCrew'),medic=stage.run('custodyFormation[0]');
 const check=stage.run('custodyPressureCheck'),pose=stage.run('custodyDeckPose');
 const parts=[],vertices=new Map();
 for(const m of scene.meshes){
  if(!m.key.startsWith('custody-forearm-medic')&&m.key!=='custody-glove-knuckle')continue;
  if(vertices.has(m.key))continue;
  const {p}=m.build(),points=new Map();
  for(let i=0;i<p.length;i+=3){
   const v=[p[i],p[i+1],p[i+2]];
   points.set(v.join(','),v);
  }
  vertices.set(m.key,[...points.values()]);
 }
 stage.run('renderer').mesh=(key,build,pos,scale,basis)=>{
  if(vertices.has(key))parts.push({key,pos,scale,basis});
 };
 let nearest=1,farthest=0,wheel=0,pod=1;
 // Moving coordinates keep the same fore-aft origin as the six-second
 // frame while the legs, shoulder, elbow, wrist and fingers move normally.
 for(let i=0;i<=19.25*60;i++){
  const t=i/60,pressure=check(t);
  parts.length=0;
  call(medic,cart.pos,pose(t).walk,t,pressure);
  assert.equal(parts.length,17);
  const grips=[1,1];
  for(const part of parts){
   const side=part.key.endsWith('-1')?0:1;
   for(const v of vertices.get(part.key)){
    const [x,y,z]=transform(part,...v);
    const gap=Math.hypot(y-cart.pos[1]-bar.y,z-cart.pos[2]-bar.z)-bar.radius;
    grips[side]=Math.min(grips[side],gap);
    if(z>cart.pos[2]-1.445)pod=Math.min(pod,cap(x,y)-z);
   }
   if(part.key==='custody-forearm-medic1'&&pressure.reach===1){
    const hand=transform(part,0,-.295,0);
    wheel=Math.max(wheel,Math.hypot(...hand.map((v,k)=>v-cart.pos[k]-pressure.grip[k])));
   }
  }
  nearest=Math.min(nearest,...grips);
  farthest=Math.max(farthest,grips[0],pressure.reach===0?grips[1]:0);
 }
 const result={nearest,farthest,wheel,pod};
 assert.ok(nearest>=0&&farthest<.005&&wheel<1e-6&&pod>.01,JSON.stringify(result));
});

test('every Slate crew segment and all 15 working glove phalanges retain rest lengths through the handoff',t=>{
 const stage=slateStage({draw:false}),run=stage.run;
 const pose=run('custodyDeckPose'),check=run('custodyPressureCheck'),draw=run('renderDeckCrew');
 const formation=run('custodyFormation'),rest=run('valveFingers');
 const eps=1e-10,worst={basis:0,attachment:0,spine:0,clavicle:0,upperArm:0,forearm:0,palm:0,thigh:0,shin:0,thumb:0,finger:0};
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 const measure=(name,p,q,expected=0)=>worst[name]=Math.max(worst[name],Math.abs(distance(p,q)-expected));
 const segment=(name,part,length,next,unit=length)=>{
  const end=transform(part,0,-unit,0);
  measure(name,part.pos,end,length);
  if(next){measure(name,part.pos,next,length);measure('attachment',end,next)}
  return end;
 };
 let parts,boots,glove;
 run('renderer').mesh=(key,build,pos,scale,basis)=>{
  const part={pos,scale,basis};
  if(key.startsWith('custody-boot-'))boots.push(part);
  else if(key==='custody-glove-knuckle')glove.push(part);
  else parts[key]=part;
  for(let a=0;a<3;a++)for(let b=a;b<3;b++){
   const u=basis[a],v=basis[b];
   const product=u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
   worst.basis=Math.max(worst.basis,Math.abs(product-Number(a===b)));
  }
  if(key!=='custody-glove-knuckle'&&scale!==1)throw Error('Unexpected scale on '+key);
 };
 // Sample the whole deck interval, including its final held pose. Use
 // both sides of each live rig, with the actual moving cart transform.
 for(let frame=0;frame<=19.25*60;frame++){
  const time=frame/60,{z,walk}=pose(time),pressure=check(time);
  for(const actor of formation){
   parts={};boots=[];glove=[];
   draw(actor,[0,-.01,z],walk,time,pressure);
   const part=(k,side='')=>parts['custody-'+k+'-'+actor.role+side];
   const body=part('uniform'),head=part('head');
   const neck=transform(body,0,1.392,0),waist=transform(body,0,.88,0);
   measure('attachment',neck,head.pos);
   measure('spine',waist,head.pos,.512);
   assert.equal(boots.length,2);
   for(const side of [-1,1]){
    const upper=part('sleeve',side),lower=part('forearm',side);
    measure('attachment',upper.pos,transform(body,side*.211,1.319,0));
    measure('clavicle',upper.pos,transform(body,0,1.319,0),.211);
    segment('upperArm',upper,.295,lower.pos);
    const wrist=segment('forearm',lower,.245);
    measure('palm',wrist,transform(lower,0,-.295,0),.05);
    segment('thigh',part('thigh',side),.405,part('shin',side).pos);
    segment('shin',part('shin',side),.405,boots[+(side>0)].pos);
   }
   if(actor.role!=='medic'){assert.equal(glove.length,0);continue}
   assert.equal(glove.length,15);
   for(let digit=0;digit<5;digit++){
    const root=digit===4?[-.028,-.265,.013]:[(digit-1.5)*.017,-.293,.026];
    measure('attachment',glove[3*digit].pos,transform(part('forearm',1),...root));
    for(let j=0;j<3;j++){
     const i=3*digit+j;
     segment(digit===4?'thumb':'finger',glove[i],rest[digit][j],j===2?null:glove[i+1].pos,1);
     assert.equal(glove[i].scale[1],rest[digit][j]);
    }
   }
  }
 }
 t.diagnostic(JSON.stringify(worst));
 for(const error of Object.values(worst))assert.ok(error<eps,JSON.stringify(worst));
});
