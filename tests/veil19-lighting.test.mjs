import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Veil-19’s translated sources retain the retail colour, reach and six directional graph knots',()=>{
 const {run}=game();
 const positions=[[0,0,0],[40609,0,-16312],[-25703,0,17309],[500,0,17868]];
 const colors=[[145,230,230],[16,152,78],[75,157,239],[131,193,226]];
 const ranges=[40000,48000,50000,3800];
 for(let i=0;i<4;i++){
  const samples=JSON.parse(run(`JSON.stringify((()=>{
   const source=veil19Lighting.sources[${i}],origin=nativeWreckPoint('Sigma-19',${JSON.stringify(positions[i])});
   return {pos:source.pos,origin,range:source.range,values:[0,.1,.2,.4,.6,.8,.99999,1,1.1].map(f=>{
    const ray=veil19Lighting.sample(V.add(origin,[0,${ranges[i]}*f,0])).rays[${i}];return [ray.axis,ray.rgb]
   })}
  })())`));
  assert.deepEqual(samples.pos,samples.origin);assert.equal(samples.range,ranges[i]);
  const weights=i===3?[1,1,1,1,1,1,1,0,0]:[1,.98,.96,.84,.64,.36,.000018,0,0];
  for(const [j,[axis,rgb]] of samples.values.entries()){
   assert.ok(Math.abs(axis[1]+(j?1:0))<1e-12&&axis[0]===0&&axis[2]===0);
   assert.ok(rgb.every((value,k)=>Math.abs(value-colors[i][k]/255*weights[j])<1e-8));
  }
 }
 const ambient=Array.from(run('veil19Lighting.sample(veil19Point([80000,0,0])).ambient'));
 assert.deepEqual(ambient,[20/255,30/255,60/255]);
 assert.deepEqual(Array.from(run('veil19Lighting.sample(veil19Point([5711,0,-26948])).ambient')),[40/255,80/255,65/255]);
});

test('the four-ray sector and two-ray tunnel blend preserve irradiance in all directions without exceeding the shader budget',()=>{
 const {run}=game();
 const stats=run(`(()=>{
  const at=veil19Point([800,50,17000]),basis=V.basis(.37,.18,-.21),w=.37;
  const sector=veil19Lighting.sample(at),passage=passageShipLighting(null,basis,1,true).sample(at);
  const mixed=passageShipLighting(veil19Lighting,basis,w,true).sample(at);
  const irradiance=(lit,n)=>lit.ambient.map((a,i)=>lit.rays.reduce((value,r)=>value+r.rgb[i]*Math.max(0,V.dot(n,r.axis)),a));
  const errors=[];
  for(const n of [...basis,...basis.map(v=>V.mul(v,-1)),...sector.rays.map(r=>r.axis)]){
   const expected=V.mix(irradiance(sector,n),irradiance(passage,n),w);
   const actual=irradiance(mixed,n);errors.push(...actual.map((v,i)=>Math.abs(v-expected[i])));
  }
  return [mixed.rays.length,maxSystemLightRays,Math.max(...errors)];
 })()`);
 assert.equal(stats[0],6);assert.ok(stats[0]<=stats[1]);assert.ok(stats[2]<1e-10);
});

test('the fallback planetary terminator includes the third and fourth coloured rays',()=>{
 const {run}=game();
 const measured=JSON.parse(run(`JSON.stringify((()=>{
  const center=[0,0,0],face=[0,0,-1],back=[0,0,1];
  const rays=[{axis:back,rgb:[1,0,0]},{axis:back,rgb:[.4,.4,0]},{axis:face,rgb:[0,.25,0]},{axis:face,rgb:[0,0,.75]}];
  let pixel;const tile={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(image){pixel=Array.from(image.data.slice((48*96+48)*4,(48*96+48)*4+3))}};
  const r={canvas:{width:300,height:200},lens:[.8,.5333],cam:lookAt([0,0,-9500],center),orbitalLightTile:{getContext:()=>tile},ctx:{save(){},restore(){},drawImage(){}}};
  paintOrbitalLightMap(r,{pos:center,scale:[2000,2000,2000],lights:{ambient:[.1,.1,.1],rays}},[114,64,186,136]);
  return pixel;
 })())`));
 for(const [i,expected] of [26,89,217].entries())assert.ok(Math.abs(measured[i]-expected)<=1);
});

test('coincident rays combine exactly; independently directed overflow keeps average diffuse energy',()=>{
 const {run}=game();
 const flags=run(`(()=>{
  const ray=(axis,rgb)=>({axis,rgb}),a=[1,0,0],b=[0,0,-1],ambient=[.25,0,0];
  const input={ambient,rays:[ray(a,[1,0,0]),ray(a,[0,1,0]),ray(b,[0,0,.5]),ray(b,[0,0,.5]),ray(a,[0,0,1]),ray(b,[0,0,0]),ray([0,0,0],[1,1,1])]};
  const merged=fitSystemLights(input);
  const fan={ambient,rays:Array.from({length:7},(_,i)=>ray(V.unit([i-3,1,0]),[.1*(i+1),0,0]))},limited=fitSystemLights(fan);
  const energy=s=>s.ambient[0]+s.rays.reduce((n,r)=>n+r.rgb[0]/4,0);
  return [merged.rays.length,JSON.stringify(merged.rays[0].rgb),JSON.stringify(merged.rays[1].rgb),
   input.rays[0].rgb[1],limited.rays.length,Math.abs(energy(limited)-energy(fan))<1e-10,fitSystemLights(limited)===limited];
 })()`);
 assert.deepEqual([...flags],[2,'[1,1,1]','[0,0,1]',0,6,true,true]);
});

test('the surface apron samples its physical landing site and converts incident rays to local up',()=>{
 const {run}=game();
 const error=run(`(()=>{
  const body={pos:veil19Point([65000,0,17000]),r:65000,landingRing:veil19Point([-2000,0,17000])};
  const up=[-1,0,0],right=[0,1,0],forward=[0,0,1];
  const at=V.add(body.pos,V.mul(up,body.r)),local=[12,20,60],worldPoint=mountToWorld(local,at,[right,up,forward],1);
  const surface=veil19SurfaceLighting(body).sample(local),physical=veil19Lighting.sample(worldPoint);
  return Math.max(...surface.rays.flatMap((ray,i)=>[
   ...ray.rgb.map((c,k)=>Math.abs(c-physical.rays[i].rgb[k])),
   ...ray.axis.map((c,k)=>Math.abs(c-V.dot(physical.rays[i].axis,[right,up,forward][k])))
  ]));
 })()`);
 assert.ok(error<1e-12);
});
