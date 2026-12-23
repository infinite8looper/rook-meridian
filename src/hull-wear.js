'use strict';

// Only exposed, replaceable metal panels in the built-in hull mesh carry a tag.
// The low bit chooses the small chipped corner, the rest identifies its panel.
const hullFinishTones=[
 [1,1,1], [.77,.80,.82], [1.09,1.14,1.17], [.81,.70,.59], [.57,.57,.55], [1.30,1.24,1.14]
];
function hullPlateTone(tag,finish){
 const panel=tag>>1,roll=((panel*finish[0]+finish[1])%127)**2%127;
 if((tag&1)&&roll<47)return roll<25?5:4;
 return roll<13?1:roll<25?2:roll<35?3:0;
}
function hullFinish(seed){
 return [1+seed%126,Math.floor(seed/126)%127];
}
function pilotHullFinish(){
 return hullFinish(hash([p.slot,p.hullRegistry??'original',p.hullSerial||0,p.ship].join('/')));
}
const npcHullFinishes=new WeakMap();
// Senet hands the ship to station control for the darkroom visit.
// Keep the plate pattern from her first flight out of Golden Anchor
// even if we first draw the ship as local traffic or after Continue.
function isDappleMare(e){
 return e.model===10&&(e.expeditionRole==='senet'||e.pastExpeditionRole==='senet'||e.wickVisitor==='senet');
}
// The water carrier keeps its Eisenmark registration when Marta hands
// it off to the local traffic controller at the end of a leg.
function isTinKettle(e){
 return e.model===45&&(e.expeditionRole==='marta'||e.pastExpeditionRole==='marta');
}
function npcHullIdentity(e){
 if(isTinKettle(e))return 'mission/9/Marta Seifert · Tin Kettle';
 if(e.packetHome)return 'packetSlot/'+e.packetHome.slot;
 // The arrival roll can put a different carrier in this slot next visit.
 if(e.driftRun&&e.saffronPatrol)return e.saffronPatrol;
 if(e.cedarHaul?.campus||e.cedarHaul?.mill||e.cedarHaul?.shift)return e.saffronPatrol;
 if(e.cedarHaul?.hollow)return 'hollow/'+e.cedarHaul.hollow;
 if(e.cedarHaul?.beryl)return 'beryl/'+e.cedarHaul.beryl;
 if(e.bountyRegistry)return 'bounty/'+e.bountyRegistry;
 if(e.freightPods)return 'foundry/'+e.name;
 // Pale Reach rebuilds the chapter two convoy as ordinary port traffic.
 // Its berth record retains the role and name, even in older pilot files.
 if(e.paleArrivalRole)return 'mission/2/'+e.name;
 // These keys exist before the first flight frame and survive a sector rebuild.
 const slot=['patrolSlot','asterSerial','haulSlot','packetSlot','shelfSlot','siltSlot','frontierSlot','bountySlot','regionalSlot'].find(key=>e[key]!=null);
 const key=slot?slot+'/'+e[slot]:e.mission?'mission/'+(p.mission?.index??'')+'/'+e.name:e.hullBirth;
 return key??e.id;
}
// The two pilots transfer to local traffic when they surrender. This
// identity is cosmetic and must never grant cloak or combat behaviour.
function vollWingSlot(e){
 if(e.expeditionRole==='defector0'||e.greyhavenSurrender===0)return 0;
 if(e.expeditionRole==='defector1'||e.greyhavenSurrender===1)return 1;
 return null;
}
function hullRegistrySystem(e,system=p.system){
 if(isTinKettle(e))return 'New Berlin';
 if(e.packetHome)return e.packetHome.system;
 if(e.longhand)return 'New London';
 if(e.tern)return 'Tau-29';
 if(e.asterSerial!=null)return 'Kepler';
 return vollWingSlot(e)!=null?'Cambridge':system;
}
function npcHullFinish(e){
 let finish=npcHullFinishes.get(e);
 if(finish)return finish;
 // The same cruisers cross the gate with Rook. Their replacement plates
 // and paint chips must survive both system changes and chapter changes.
 const origin=hullRegistrySystem(e);
 const serial=isDappleMare(e)?'Omega-3/10/mission/4/Senet · Dapple Mare':
  (e.rescueCapital||e.returnCruiser)&&e.model===35&&e.name?.startsWith('CNS ')?e.name:null;
 finish=hullFinish(hash(serial||[origin,e.model,npcHullIdentity(e)].join('/')));
 npcHullFinishes.set(e,finish);
 return finish;
}
