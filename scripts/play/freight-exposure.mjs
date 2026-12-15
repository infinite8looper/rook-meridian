// Compare two ordinary Hoshin routes without placing enemies, changing their
// inventories or forcing loot rolls. Keep the starter ship on Best path.
import assert from 'node:assert/strict';
import {game} from './seed-chapter.mjs';

const seeds=process.argv.length>2?process.argv.slice(2).map(Number):[1,2,3];
for(const seed of seeds){
 assert.ok(Number.isSafeInteger(seed),'Pass integer seeds, e.g. 1 2 3');
 for(const port of ['Yokohama Shipyard','Roppongi Station']){
  const {run}=game();
  const result=run(`Math.random=seeded('freight-risk-${seed}');
   mountViewer=()=>{};renderPortVista=()=>{};
   p=newPilot('free');arrive('New Tokyo');p.port='Shinagawa Station';
   p.credits=12000;p.visited=[p.system];spawnLocal();stationPage('market');
   const fuel=U.goods.findIndex(g=>g.name==='H-Fuel'),yard='${port}',act=doAction;
   const startingCash=p.credits;
   if(!tradeCommodity(fuel,4,false))throw Error('Purchase failed');
   launch();finishApproach();
   act('cargo');act('tradebid:cargo'+fuel);
   act('tradebid:pin'+encodeURIComponent(JSON.stringify([p.system,yard])));
   act('back');act('log');act('tradebid:locate');
   if(getE(chart.selected)?.name!==yard)throw Error('No route to '+yard);
   act('lanedock:'+chart.selected);
   const start=simTime,nearby=new Set(),cases=new Set(),hull=p.hull;
   let minShield=p.shield,closest=Infinity,first=null;
   for(let tick=0;tick<2600&&mode==='flight';tick++){
    updateFlight(.05);minShield=Math.min(minShield,p.shield);
    for(const e of world){
     if(e.dead||e.docked)continue;
     if(e.kind==='enemy'&&isHostile(e)){
      const d=dist(e.pos,flight.pos);closest=Math.min(closest,d);
      if(d<2000){nearby.add(e.id);first??=simTime-start}
     }
     if(looseFreight(e)&&!freightPullBlock(e))cases.add(e.id);
    }
   }
   const elapsed=simTime-start;
   if(mode==='approach')finishApproach();
   const landed=mode==='station'&&p.port===yard;
   const sold=landed&&tradeCommodity(fuel,p.cargo['H-Fuel'],true);
   JSON.stringify({seed:${seed},route:DisplayNames.text(yard),seconds:Math.round(elapsed),landed,
    hostilesWithin2km:nearby.size,firstSeconds:first===null?null:+first.toFixed(2),
    closestMetres:Number.isFinite(closest)?Math.round(closest):null,
    minShield:+minShield.toFixed(2),maxShield:maxShield(),hullLoss:+(hull-p.hull).toFixed(2),
    availableCanisters:cases.size,tradeNet:sold?p.credits-startingCash:null,mode})`,120000);
  console.log(result);
 }
}
