'use strict';
function npcCargo(e){
 if(e.cargo)return e.cargo;
 e.cargo={};if(!['enemy','traffic'].includes(e.kind)||e.structure||e.capital||e.patrol)return e.cargo;
 const exports=(localProfile.exports||[]).map(name=>U.goods.find(g=>g.name===name)).filter(g=>g&&!g.artifact),pool=exports.length?exports:U.goods.filter(g=>!g.artifact);
 const seed=hash(p.system+'/'+e.name+'/'+(e.routeLeg||0)),good=pool[seed%pool.length],hull=U.ships[e.model],capacity=hull?.cargo||20;
 if(good)e.cargo[good.name]=Math.min(capacity,e.personality==='merchant'?8+seed%17:1+seed%4);
 return e.cargo;
}
function npcCargoText(e){const entries=Object.entries(npcCargo(e));return entries.length?entries.map(([name,count])=>count+' × '+name).join(', '):'Empty commodity hold'}
function scanShip(e){e.scanned=true;const gun=U.guns[e.gunIndex];say('Cargo: '+npcCargoText(e)+'.'+(gun?' Weapon: '+gun.name+'.':'')+' Shield strength '+Math.ceil(e.shield||0)+'.','Scanner');notify('Scan complete · '+npcCargoText(e),5000)}
function dropNpcCargo(e){if(e.cargoReleased)return;e.cargoReleased=true;let offset=0;for(const [good,count] of Object.entries(npcCargo(e))){if(count<=0)continue;add('salvage',good+' canister',V.add(e.pos,[offset*8,0,0]),{good,amount:count,r:3,scale:2,cargoAge:e.cargoAge?.[good]||0});offset++}e.cargo={}}
function recoverCommodity(e){if(e.dead||!U.goods.some(g=>g.name===e.good))return false;const available=e.amount??1,count=Math.min(available,Math.max(0,holdSize()-load()));if(!count){notify('Cargo hold full');return false}
 if(PERISHABLE_SECONDS[e.good]){p.cargoAge=p.cargoAge||{};p.cargoAge[e.good]=Math.max(p.cargo[e.good]>0?p.cargoAge[e.good]||0:0,e.cargoAge||0)}
 tractorEffect(e);p.cargo[e.good]=(p.cargo[e.good]||0)+count;e.amount=available-count;e.dead=e.amount===0;sound('tractor');notify('Tractored · '+count+' × '+e.good);save();return true;
}
