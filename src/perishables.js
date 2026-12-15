'use strict';
// Provisional balance intervals; original commodity timing still needs an INI audit.
const PERISHABLE_SECONDS={'Luxury Food':100,'Alien Organisms':100,MOX:250};
function cargoAge(age,period){return Number.isFinite(age)&&age>=0?Math.min(age,period):0}
function decayCargo(cargo,ages,dt){
 const losses=[];
 for(const [good,period] of Object.entries(PERISHABLE_SECONDS)){
  const count=Math.max(0,Math.floor(cargo[good]||0));if(!count){delete ages[good];continue;}
  const elapsed=cargoAge(ages[good],period)+dt,lost=Math.min(count,Math.floor((elapsed+1e-8)/period));
  ages[good]=Math.max(0,elapsed-lost*period);if(lost){cargo[good]=count-lost;losses.push([good,lost]);if(!cargo[good])delete ages[good];}
 }
 return losses;
}
function updatePerishables(dt){
 if(mode!=='flight'||p.port||!Number.isFinite(dt)||dt<=0)return;
 p.cargoAge=p.cargoAge&&typeof p.cargoAge==='object'&&!Array.isArray(p.cargoAge)?p.cargoAge:{};
 const lost=decayCargo(p.cargo,p.cargoAge,dt);
 for(const [name,count] of lost){
  recordWatchedLoss(name,count);
  if(!p.cargo[name]&&p.basis)delete p.basis[name];
 }
 if(lost.length){notify('Cargo spoiled · '+lost.map(([good,n])=>n+' × '+good).join(' / '));log('Cargo spoiled · '+lost.map(([good,n])=>n+' × '+good).join(' / '));}
 for(const e of world){if(e.dead||e.docked)continue;
  if(['traffic','enemy'].includes(e.kind)){e.cargoAge=e.cargoAge||{};decayCargo(npcCargo(e),e.cargoAge,dt);}
  if(e.kind!=='salvage'||e.mission||!PERISHABLE_SECONDS[e.good])continue;
  const cargo={[e.good]:e.amount??1},ages={[e.good]:e.cargoAge};decayCargo(cargo,ages,dt);e.amount=cargo[e.good];e.cargoAge=ages[e.good]||0;if(!e.amount)e.dead=true;
 }
}
function perishableInfo(good,age=0){const period=PERISHABLE_SECONDS[good];if(!period)return '';const remaining=Math.max(0,period-cargoAge(age,period));return '<div class="small">'+(period<=100?'Highly perishable':'Perishable')+' · one unit lost per '+period+'s in space · '+Math.ceil(remaining)+'s until next loss'+(p.port?' · paused while docked':'')+'</div><progress aria-label="Cargo freshness" max="'+period+'" value="'+remaining+'"></progress>';}
