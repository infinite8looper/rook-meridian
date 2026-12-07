import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function survey(){
 const {run}=game({startFree:false});
 run(`p=newPilot('free');Object.assign(p,{system:'Sigma-19',port:'Luxury Liner Laniakea'});spawnLocal();
 const readCloud=point=>{const env=environmentAt(veil19Point(point));return [env.color,Math.round(Math.log(20)/(.65*env.density)),env.sensorRange,env.radiation,env.shelfWeather?.strength]};
 const cloudRows=hazardZones.filter(z=>z.kind==='nebula');`);
 return run;
}
test('both charts share the translated physical ellipsoids, including the vertical edges',()=>{
 const run=survey();
 assert.equal(run("chartedVeil19Clouds()&&cloudRows.length===2&&!hazardZones.some(z=>z.name==='Amber Reaches')"),true);
 assert.deepEqual([...run('readCloud([-23162,0,-1942])')],['#2864c8',2500,1250,0,1]);
 assert.deepEqual([...run('readCloud([5711,0,-21000])')],['#1e5050',1400,1250,.96,1]);
 assert.equal(run(`veil19Clouds.every(c=>c.axes.every((r,axis)=>[-1,1].every(sign=>{
  const edge=c.center.slice();edge[axis]+=sign*r;
  const outside=veil19RegionAt(veil19Point(edge))===null&&environmentAt(veil19Point(edge)).sensorRange===Infinity;
  edge[axis]-=sign*.01;return outside&&veil19RegionAt(veil19Point(edge))===c.music&&environmentAt(veil19Point(edge)).sensorRange===1250
 })))`),true);
 assert.equal(run("hazardZones.filter(z=>z.veil19&&!z.hiddenChart).length"),2);
 assert.deepEqual([...run("cloudRows.map(z=>z.banks.length)")],[42,21]);
});
test('three optical clearings withdraw puffs, retaining independently specified receiver loss and radiation',()=>{
 const run=survey();
 assert.deepEqual([...run('readCloud([-16412,0,2601])')],['#2864c8',9000,1250,0,0]);
 assert.deepEqual([...run('readCloud([-30957,0,-18238])')],['#2864c8',2500,1250,0,0]);
 assert.deepEqual([...run('readCloud([5926,0,-31467])')],['#1e5050',19500,1250,.96,0]);
 assert.equal(run('readCloud([-16412+3600,0,2601])[1]'),5750);
 assert.deepEqual([...run(`[[-16412,0,2601],[-30957,0,-18238],[5926,0,-31467]].map(pt=>{
  const shell=environmentAt(veil19Point(pt)).veil19Shell;return shell?shell.pocket.r*shell.cloud.shellScale:0
 })`)],[4400,0,7000]);
 assert.equal(run(`(()=>{worldClock=5.75+.375;const fog=environmentAt(veil19Point([-16412,0,2601]));
  return fog.shelfWeather.strength===0&&fog.shelfWeather.background>.34&&shelfScatter(fog.shelfWeather,[0,0,0],[0,0,1]).every(n=>n>0)
 })()`),true);
 assert.ok(Math.abs(run('readCloud([-16412+3600,0,2601])[4]')-.5)<1e-10);
});
test('four-shape puff banks use the surveyed counts, depth bands, drift and distinct lightning intervals',()=>{
 const run=survey();
 for(const [idx,count,radius,layers,min,max] of [[0,20,150,5,5,12],[1,30,100,3,5,9]]){
  assert.equal(run(`(()=>{const z=cloudRows[${idx}],profile=shelfProfiles.get(z.name),samplePos=V.add(z.pos,[0,8000,0]);
   worldClock=0;const a=veil19Weather(z,samplePos,1).weather;worldClock=1;const b=veil19Weather(z,samplePos,1).weather;
   const start=10-profile.offset;worldClock=start;const quiet=veil19Weather(z,samplePos,1).weather;
   const ray=[0,0,1],close=shelfScatter(quiet,samplePos,ray,150),far=shelfScatter(quiet,samplePos,ray,400);
   worldClock=20.5+.25-profile.offset;const red=veil19Weather(z,samplePos,1).weather;
   worldClock=z.veil19.gap+1.5*z.veil19.duration-profile.offset;const back=veil19Weather(z,samplePos,1).weather;
   return z.banks.length>=${layers*min}&&z.banks.length<=${layers*max}&&profile.count===${count}&&profile.radius===${radius}&&
    b.drift-a.drift===2&&close.every(v=>v===0)&&far.some(v=>v!==0)&&red.puff>.99&&back.background>.34
  })()`),true);
 }
});
test('an older airborne visit or active job keeps its geography until a clean arrival and a surveyed pilot resumes',()=>{
 const run=survey();
 run("p.port=null;delete p.veil19CloudSurvey;p.loc={pos:[25,0,2]};spawnLocal(true);");
 assert.equal(run("!chartedVeil19Clouds()&&hazardZones.some(z=>z.name==='Amber Reaches')"),true);
 run("p.mission={source:'job',system:p.system,step:0,def:{steps:[{kind:'dock',target:'Luxury Liner Laniakea',system:p.system}]}};spawnLocal()");
 assert.equal(run("chartedVeil19Clouds()"),false);
 run("p.mission=null;spawnLocal();enterFlight();flight.pos=veil19Point([5711,0,-21000]);save();startPilot('free');");
 assert.equal(run("chartedVeil19Clouds()&&environmentAt(flight.pos).radiation===.96"),true);
});

test('each star contributes a halo and a squared-intensity core as a ship enters either cloud',()=>{
 const run=survey();
 run(`const capture=source=>{
  const eye=veil19Point(source),fog=environmentAt(eye),draws=[];
  drawVeil19Burnthrough({fog,card:(path,pos,width,roll,flip,alpha,blend)=>{
   const star=veil19Suns[Number(path.split('/')[2][0])],q=dist(eye,pos)/dist(eye,star.pos);
   draws.push([Math.round(width/q),alpha,blend]);
  }},{eye});return draws
 }`);
 const read=q=>JSON.parse(run('JSON.stringify(capture('+JSON.stringify(q)+'))'));
 assert.deepEqual(read([-23162,0,-1942]),[[24000,.5,'lighter'],[8000,.25,'lighter'],[40000,.5,'lighter'],[16000,.25,'lighter']]);
 assert.deepEqual(read([5711,0,-21000]),[[18000,.25,'lighter'],[6000,.0625,'lighter'],[30000,.25,'lighter'],[12000,.0625,'lighter']]);
 assert.deepEqual(read([0,10000,0]),[]);
 assert.equal(run(`(()=>{const base=[.2,.3,.4],at=x=>veil19Point([-23162+x,0,-1942]);
  const inside=veil19CloudAmbient(at(0),base),outside=veil19CloudAmbient(at(15000),base),half=veil19CloudAmbient(at(13750),base);
  return outside===base&&inside.every((n,i)=>Math.abs(n-[40,80,65][i]/255)<1e-12&&Math.abs((n+base[i])/2-half[i])<1e-12)
 })()`),true);
});
