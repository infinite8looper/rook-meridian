// Real frame rate of the opening film, a busy station and a fight, at wall
// clock speed. Add --canvas, or --width 844 --height 390 for a phone. Run it on
// two builds in turn on a quiet machine: load moves the numbers more than most
// changes do.
//   node scripts/play-driver.mjs --scenario scripts/play/frame-rate.mjs --output <dir>
// SCENES=haven,station,fight   STATION=System:Port
import {join} from 'node:path';
import {writeFileSync} from 'node:fs';
export const name='frame-rate';

const meter=`(()=>{
 if(window.__meter)return true;
 const raf=requestAnimationFrame.bind(window),meter=window.__meter={at:[],cost:[]};let last=-1,spent=0;
 window.requestAnimationFrame=f=>raf(t=>{
  if(t!==last){if(last>=0){meter.at.push(t-last);meter.cost.push(spent)}last=t;spent=0}
  const from=performance.now();f(t);spent+=performance.now()-from;
 });
 Math.random=seeded('frame rate');
 return true;
})()`;
const sum=a=>a.reduce((x,y)=>x+y,0),at=(a,q)=>[...a].sort((x,y)=>x-y)[Math.floor((a.length-1)*q)];

const scenes={
 async haven(play){
  await play.evaluate("p=newPilot('classic');p.havenOpening={at:0};spawnLocal();prepareHaven();true");
  await play.waitFor('prepareHaven()',20000);
  await play.evaluate('beginHavenOpening();true');
  return 66;
 },
 async station(play){
  const [system,port]=(process.env.STATION||'New York:Manhattan').split(':');
  await play.evaluate(`p=newPilot('free');p.system=${JSON.stringify(system)};spawnLocal();enterFlight();(()=>{
   const e=world.find(e=>e.name===${JSON.stringify(port)})||world.find(e=>e.kind==='station'),b=hasFixedBerth(e)?berthFrame(e):null,a=b?b.axis:[0,0,-1];
   flight.pos=V.add(b?b.exit:e.pos,V.add(V.mul(a,b?260:e.r+600),[0,40,0]));const d=V.unit(V.sub(e.pos,flight.pos));
   flight.yaw=Math.atan2(d[0],d[2]);flight.pitch=Math.asin(d[1]);flight.view=prefs.pilotView='chase';flight.vel=[0,0,0];flight.speed=flight.throttle=0})();true`);
  return 20;
 },
 async fight(play){
  await play.evaluate(`p=newPilot('free');p.system='New York';spawnLocal();enterFlight();
   flight.view=prefs.pilotView='chase';flight.pos=V.add(flight.pos,[0,2600,0]);flight.hull=flight.shield=1e6;flight.throttle=.5;
   for(let i=0;i<5;i++){const e=makeEnemy(V.add(flight.pos,[Math.sin(i*1.26)*260,Math.cos(i*1.26)*120,420]),false,0);world.push(e)}
   world=[...new Set(world)];window.__loss=setInterval(()=>{const e=world.find(e=>e.kind==='enemy'&&!e.dead);if(e)destroyShip(e,false)},4000);true`);
  return 20;
 }
};
export default async function frameRate(play){
 await play.waitFor("mode==='home'",30000);
 await play.evaluate(meter);
 const out={};
 for(const scene of (process.env.SCENES||'haven,station,fight').split(',')){
  if(!scenes[scene])throw Error('Unknown scene '+scene);
  const seconds=await scenes[scene](play);
  await play.wait(3000);await play.evaluate('__meter.at=[];__meter.cost=[];true');
  await play.wait(seconds*1000-3000);
  const {at:gap,cost}=JSON.parse(await play.evaluate('JSON.stringify(__meter)'));
  out[scene]={fps:+(1000*gap.length/sum(gap)).toFixed(1),median:+at(gap,.5).toFixed(1),slow:+at(gap,.95).toFixed(1),
   script:+(sum(cost)/cost.length).toFixed(1),script95:+at(cost,.95).toFixed(1),over:+(100*gap.filter(x=>x>34).length/gap.length).toFixed(1)};
  play.note(scene+' '+JSON.stringify(out[scene]));
 }
 writeFileSync(join(play.output,'frame-rate.json'),JSON.stringify(out));
 play.assertNoErrors();
}
