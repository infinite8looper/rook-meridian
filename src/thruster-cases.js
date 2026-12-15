'use strict';

const emptyThruster={id:'empty',name:'Empty thruster socket',drain:0,recharge:10,speed:0};
const thrusterModel=id=>Hardware.thruster.find(spec=>spec.id===id);
function thrusterCaseHP(spec){
 return spec===emptyThruster?0:1000*2**((spec.jacket||1)-1);
}
function pilotThrusterLocker(){
 if(p.thrusterLocker){
  const locker=p.thrusterLocker;
  // A legacy workshop model can be suspended by exchanging for a lighter hull.
  // Keep the model in the locker and preserve the original standard fallback.
  if(hardwareSpec('thruster').id==='standard'&&!locker.cases.some(c=>c.id==='standard')){
   locker.cases.push({key:locker.next++,id:'standard',wear:0});
   if(!p.hardwareOwned.thruster.includes('standard'))p.hardwareOwned.thruster.push('standard');
  }
  return locker;
 }
 // Stable keys keep mount, sale and repair actions tied to the same physical unit.
 const locker=p.thrusterLocker={next:1,cases:[]},owned=(p.hardwareOwned??={}).thruster??=[];
 const current=hardwareSpec('thruster'),selected=p.hardware?.thruster;
 for(const id of [selected,current.id])if(thrusterModel(id)&&!owned.includes(id))owned.push(id);
 for(const id of new Set(owned)){
  if(!thrusterModel(id))continue;
  // 'standard' is also an older mine and countermeasure spare key.
  const extras=id==='standard'?0:p.hardwareSpares?.[id]||0;
  if(extras)delete p.hardwareSpares[id];
  for(let i=0;i<=extras;i++)locker.cases.push({key:locker.next++,id,wear:0});
 }
 return locker;
}
function fittedPilotThruster(){
 const spec=hardwareSpec('thruster');
 if(spec===emptyThruster)return null;
 const locker=pilotThrusterLocker();
 return locker.cases.find(c=>c.id===spec.id&&c.key===locker.selected)||locker.cases.find(c=>c.id===spec.id)||null;
}
function thrusterRepairCost(c){
 if(!c?.wear)return 0;
 return Math.max(1,Math.trunc(Math.fround(Math.trunc(thrusterModel(c.id).price*.3)*c.wear)));
}
function thrusterResale(c){
 return Math.max(0,Math.floor(thrusterModel(c.id).price*.6)-thrusterRepairCost(c));
}
function thrusterCaseLabel(c){
 return Math.floor(100*(1-c.wear))+'% integrity';
}
function removeThrusterCase(c){
 const locker=pilotThrusterLocker();
 if(fittedPilotThruster()===c){(p.hardware??={}).thruster=emptyThruster.id;delete locker.selected}
 locker.cases=locker.cases.filter(q=>q!==c);
 if(!locker.cases.some(q=>q.id===c.id))p.hardwareOwned.thruster=p.hardwareOwned.thruster.filter(id=>id!==c.id);
}
function wearPilotThruster(fraction){
 const c=fittedPilotThruster();
 if(!c||fraction<=0)return;
 if(fraction>=1-c.wear){
  removeThrusterCase(c);flight.boost=false;
  notify(thrusterModel(c.id).name+' destroyed · auxiliary thrust offline');
 }else c.wear+=fraction;
}
function mountPilotThruster(c){
 const spec=thrusterModel(c.id);
 if(!hardwareFits(spec))return false;
 const locker=pilotThrusterLocker();
 locker.selected=c.key;(p.hardware??={}).thruster=c.id;log('Installed · '+spec.name);save();return true;
}
function buyPilotThruster(spec,mount){
 if(mode!=='station'||!spec||!localHardwareOffer('thruster',spec)||!hardwareFits(spec))return false;
 const restriction=marketRestriction('thruster',spec);
 if(restriction){notify(restriction);return false}
 const locker=pilotThrusterLocker();
 if(p.credits<spec.price||!spec.price&&locker.cases.some(c=>c.id===spec.id))return false;
 const c={key:locker.next++,id:spec.id,wear:0};locker.cases.push(c);payServiceDesk(spec.price,spec.name);
 if(!p.hardwareOwned.thruster.includes(c.id))p.hardwareOwned.thruster.push(c.id);
 if(mount)return mountPilotThruster(c);
 log('Stowed · '+spec.name);save();return true;
}
function fitPilotThruster(id,fromLocker){
 const spec=thrusterModel(id);if(!spec)return false;
 const c=pilotThrusterLocker().cases.find(c=>c.id===id);
 if(c)return fittedPilotThruster()?.id===id||mountPilotThruster(c);
 return !fromLocker&&buyPilotThruster(spec,true);
}
function servicePilotThruster(command,key){
 if(mode!=='station')return false;
 if(command==='buy')return buyPilotThruster(thrusterModel(key),false);
 const c=pilotThrusterLocker().cases.find(c=>c.key===Number(key));
 if(!c)return false;
 const installed=fittedPilotThruster()===c;
 if(command==='mount')return !installed&&mountPilotThruster(c);
 if(command==='remove'&&installed){
  (p.hardware??={}).thruster=emptyThruster.id;delete p.thrusterLocker.selected;
 }else if(command==='repair'){
  const cost=thrusterRepairCost(c);if(!cost||p.credits<cost)return false;
  payServiceDesk(cost,'Repair · '+thrusterModel(c.id).name,'repairs');c.wear=0;
 }else if(command==='sell'&&!installed){
  p.credits+=thrusterResale(c);removeThrusterCase(c);
 }else return false;
 save();return true;
}
function thrusterCaseRows(spec=null,service=false){
 const fitted=fittedPilotThruster(),rows=[];
 for(const c of pilotThrusterLocker().cases){
  if(spec&&spec.id!==c.id||service&&!c.wear)continue;
  const model=thrusterModel(c.id),here=fitted===c,cost=thrusterRepairCost(c);
  let actions='';
  if(service)actions=button('Repair · '+num(cost)+' cr','thruster:repair/'+c.key,'smallBtn','',p.credits<cost);
  else if(spec){
   actions=button(here?'Unmount':'Mount','thruster:'+(here?'remove':'mount')+'/'+c.key,'smallBtn','',!here&&!hardwareFits(model));
   if(!here)actions+=button('Sell · '+num(thrusterResale(c))+' cr','thruster:sell/'+c.key,'smallBtn');
  }
  rows.push('<div class="equiprow"><span>'+esc(model.name+' · case '+c.key+' · '+(here?'Mounted':'Locker')+' · '+thrusterCaseLabel(c))+'</span>'+actions+'</div>');
 }
 return (service&&rows.length?'<h2>Thruster repairs</h2>':'')+rows.join('');
}
