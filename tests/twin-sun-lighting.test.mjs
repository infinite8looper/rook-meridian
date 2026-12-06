import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('each anchored directional light follows all six native knots and interpolates linearly between them',()=>{
 const {run}=game();
 run(`const captures=gammaLighting.sources.map((source,i)=>[0,.1,.2,.3,.4,.5,.6,.7,.8,.9,1,1.1].map(f=>{
  const ray=gammaLighting.sample(V.add(source.pos,[0,source.range*f,0])).rays[i];
  return [ray.rgb.slice(),ray.axis.slice()]}));`);
 const values=[1,.98,.96,.90,.84,.74,.64,.50,.36,.18,0,0];
 for(const [index,color] of [[0,[1,50/255,0]],[1,[0,174/255,50/255]]]){
  for(const [j,amplitude] of values.entries()){
   const [rgb,axis]=run(`captures[${index}][${j}]`);
   assert.ok(Math.max(...rgb.map((v,k)=>Math.abs(v-color[k]*amplitude)))<1e-12);
   assert.deepEqual([...axis],j?[0,-1,0]:[0,0,0]);
  }
 }
 assert.deepEqual([...run('gammaLighting.ambient')],[20/255,60/255,60/255]);
});

test('the receiver position sets independent light directions and range, even when the observer moves',()=>{
 const {run}=game();
 run(`const at=[10000,32000,8700],light=gammaLighting.sample(at);flight.pos=[-58000,3300,-4100];flight.yaw=1.3;
  const same=JSON.stringify(light)===JSON.stringify(gammaLighting.sample(at));
  const separation=V.dot(light.rays[0].axis,light.rays[1].axis);
  const out=gammaLighting.sample([450000,0,0]),companionOnly=gammaLighting.sample([145000,25000,-130000]);
  const moved=gammaLighting.sample([145000,-25000,-130000]);`);
 assert.ok(run('same&&separation<.4&&out.rays.every(ray=>V.len(ray.rgb)===0)'));
 assert.ok(run('V.len(companionOnly.rays[0].rgb)===0&&companionOnly.rays[1].rgb[1]>.60&&V.dot(moved.rays[1].axis,companionOnly.rays[1].axis)===-1'));
});

test('only a charted Gamma flight supplies the rig, and an interior foreground keeps its own light',()=>{
 const {run}=game();
 run(`const camera=()=>({eye:flight.pos.slice(),basis:V.basis(),fov:1});
  renderer.card=()=>{};
  const originalBegin=renderer.begin.bind(renderer);renderer.begin=function(...args){this.systemLighting=args[7]??null;return originalBegin(...args)};
  arrive('Unknown Gamma');renderWorld(camera(),true);
  const flightLit=renderer.systemLighting===gammaLighting;
  let room;renderWorld(camera(),true,r=>{room=r.systemLighting});
  mode='station';renderWorld(camera(),true);const station=renderer.systemLighting;mode='flight';
  delete p.gammaStarSurvey;save();startPilot('free');renderWorld(camera(),true);const old=renderer.systemLighting;
  arrive('Unknown Gamma');arrive('Omicron Gamma');renderWorld(camera(),true);const other=renderer.systemLighting;`);
 assert.ok(run('flightLit&&room===null&&station===null&&old===null&&other===null'));
});

test('the projected planetary light map follows the receiving surface as the camera crosses the globe',()=>{
 const {run}=game();
 run(`const center=[70000,0,0],scale=[2000,2000,2000],lit=gammaLighting.sample(center);
  const channels=[];
  const paint={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(im){channels.push([...im.data.slice((48*96+48)*4,(48*96+48)*4+3)])}};
  const r={canvas:{width:300,height:200},lens:[.8,.5333],orbitalLightTile:{getContext:()=>paint},ctx:{save(){},restore(){},drawImage(){}}};
  function observe(star){const aim=V.unit(V.sub(star.pos,center));r.cam=lookAt(V.add(center,V.mul(aim,9500)),center);paintOrbitalLightMap(r,{pos:center,scale,lights:lit},[114,64,186,136])}
  observe(gammaStars.primary);observe(gammaStars.companion);
  const expect=lit.rays.map(a=>lit.ambient.map((base,k)=>Math.min(255,Math.round(255*(base+lit.rays.reduce((s,b)=>s+Math.max(0,V.dot(a.axis,b.axis))*b.rgb[k],0))))));
  `);
 const colors=run('channels'),expected=run('expect');
 for(let i=0;i<2;i++)for(let k=0;k<3;k++)assert.ok(Math.abs(colors[i][k]-expected[i][k])<=2);
 assert.ok(colors[0][0]>colors[1][0]+80&&colors[1][1]>colors[0][1]+65);
});
