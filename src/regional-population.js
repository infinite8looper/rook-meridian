'use strict';

// Retail SpacePop retries unavailable encounter families using their remaining weights.
// A successful formation may overshoot the ship limit, including on inbound jumps.
function drawRegionalPopulation(request,state,maxShips,spawn){
 const {zone}=request;
 if(!zone.density||state.battleCount>=zone.battle||state.calmAge!=null&&state.calmAge<zone.relief)return 0;
 const pool=zone.encounters.slice();
 let created=0;
 while(pool.length&&created<maxShips){
  let ticket=Math.random()*pool.reduce((sum,row)=>sum+row[1],0);
  const picked=pool.findIndex(row=>(ticket-=row[1])<=0),index=picked<0?pool.length-1:picked;
  const ships=spawn(request,pool[index],state);
  if(ships)created+=ships;
  else pool.splice(index,1);
 }
 return created;
}

function updateRegionalPopulation(zones,state,clock,dt,draw){
 updateAsterCombat(state,dt,35);
 state[clock]-=dt;
 if(state[clock]>1e-8)return true;
 state[clock]+=3*(1+Math.floor(-state[clock]/3+1e-8));
 const requests=regionalPopulationRequests(zones,flight.pos,V.basis(flight.yaw,flight.pitch,flight.roll));
 for(const request of requests){
  const spare=request.limit-gikkaNearShips(request.pos).length;
  if(spare>0&&Math.random()<spare/request.zone.repop&&draw(request,state))break;
 }
 return true;
}

function fillRegionalArrival(zones,state,pos,draw){
 const requests=regionalPopulationRequests(zones,pos);
 const budget=requests[0]?.budget||0;
 if(!budget)return;
 const rate=requests.reduce((sum,q)=>sum+1/q.zone.repop,0);
 let total=0;
 for(const request of requests){
  request.arrival=true;
  const share=Math.max(1,Math.fround(budget*Math.fround((1/request.zone.repop)/rate)));
  let filled=0;
  while(filled<share){
   updateAsterCombat(state,0,35);
   const count=draw(request,state,Math.floor(share));
   if(!count)break;
   filled+=count;
  }
  total+=filled;
  if(total>=budget)break;
 }
}
