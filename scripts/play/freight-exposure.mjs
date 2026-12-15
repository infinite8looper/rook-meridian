// Compare two ordinary Hoshin routes without placing enemies, changing their
// inventories or forcing loot rolls. Use --direct to bypass the lanes and
// --resume=62 to compare a Continue in the middle of the longer flight.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game,portableFormat} from './seed-chapter.mjs';

const args=process.argv.slice(2),direct=args.includes('--direct');
const resume=Number(args.find(s=>s.startsWith('--resume='))?.slice(9)??0);
assert.ok(Number.isSafeInteger(resume)&&resume>=0,'Resume time must be in whole seconds');
const folder=args.find(s=>s.startsWith('--pilots='))?.slice(9);
if(folder){
 assert.ok(resume>0,'Choose the snapshot time with --resume=SECONDS');
 mkdirSync(folder,{recursive:true});
}
const ids=args.filter(s=>s!=='--direct'&&!s.startsWith('--resume=')&&!s.startsWith('--pilots='));
const seeds=ids.length?ids.map(Number):[1,2,3];
for(const seed of seeds){
 assert.ok(Number.isSafeInteger(seed),'Pass integer seeds, e.g. 1 2 3');
 for(const port of ['Yokohama Shipyard','Roppongi Station']){
  const {run}=game();
  const result=run(`Math.random=seeded('freight-risk-${seed}');
   mountViewer=()=>{};renderPortVista=()=>{};
   p=newPilot('free');p.hullRegistry=${seed};arrive('New Tokyo');p.port='Shinagawa Station';
   p.credits=12000;p.visited=[p.system];spawnLocal();stationPage('market');
   const fuel=U.goods.findIndex(g=>g.name==='H-Fuel'),yard='${port}',act=doAction;
   const startingCash=p.credits;
   if(!tradeCommodity(fuel,4,false))throw Error('Purchase failed');
   launch();finishApproach();
   act('cargo');act('tradebid:cargo'+fuel);
   act('tradebid:pin'+encodeURIComponent(JSON.stringify([p.system,yard])));
   act('back');act('log');act('tradebid:locate');
   if(getE(chart.selected)?.name!==yard)throw Error('No route to '+yard);
   act('${direct?'contactdock':'lanedock'}:'+chart.selected);
   const start=simTime,nearby=new Set(),cases=new Set(),hull=p.hull;
   let minShield=p.shield,closest=Infinity,first=null,checkpoint=null;
   const pursuit=()=>JSON.stringify([savedRaiderClock(),world.filter(e=>e.ambientRaider&&!e.dead)
    .map(e=>JSON.stringify([e.pirateSlot,e.model,e.pos,e.health,e.shield])).sort()]);
   for(let tick=0;tick<${direct?5200:2600}&&mode==='flight';tick++){
    updateFlight(.05);minShield=Math.min(minShield,p.shield);
    if(tick+1===${resume*20}&&mode==='flight'){
     save();const before=pursuit();checkpoint=localStorage.getItem(slotKey('free'));startPilot('free');
     if(pursuit()!==before)throw Error('Continue changed the watch or active pursuit');
    }
    for(const e of world){
     if(e.dead||e.docked)continue;
     if(e.kind==='enemy'&&isHostile(e)){
      const d=dist(e.pos,flight.pos);closest=Math.min(closest,d);
      if(d<2000){nearby.add(e);first??=simTime-start}
     }
     if(looseFreight(e)&&!freightPullBlock(e))cases.add(e.id);
    }
   }
   const elapsed=simTime-start;
   if(mode==='approach')finishApproach();
   const landed=mode==='station'&&p.port===yard;
   const sold=landed&&tradeCommodity(fuel,p.cargo['H-Fuel'],true);
   JSON.stringify({seed:${seed},route:DisplayNames.text(yard),seconds:Math.round(elapsed),landed,
    direct:${direct},resumed:!!checkpoint,hostilesWithin2km:new Set([...nearby].map(e=>e.pirateSlot||e.id)).size,firstSeconds:first===null?null:+first.toFixed(2),
    closestMetres:Number.isFinite(closest)?Math.round(closest):null,
    minShield:+minShield.toFixed(2),maxShield:maxShield(),hullLoss:+(hull-p.hull).toFixed(2),
    availableCanisters:cases.size,tradeNet:sold?p.credits-startingCash:null,mode})`,120000);
  if(folder&&JSON.parse(result).resumed){
   const pilot=JSON.parse(run('checkpoint'));
   const name=(port==='Yokohama Shipyard'?'brass':'amber')+'-'+seed+'-'+resume+(direct?'-direct':'')+'.json';
   writeFileSync(join(folder,name),JSON.stringify({format:portableFormat,pilot})+'\n',{flag:'wx'});
  }
  console.log(result);
 }
}
