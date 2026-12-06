'use strict';

const asterCobaltCenter=asterPoint([-34427,0,21888]);
const asterXenoFit={hull:'Hawk',frame:3300,armor:1.601613,shield:2884,type:'Molecular',guns:[['Tarantula',3],['Adv. Scorpion',1]],mines:20};
const asterXenoGoods=['Cobalt','Consumer Goods','Diamonds','Engine Components','Food Rations','H-Fuel','High-Temperature Alloy','Luxury Consumer Goods','Luxury Food','MOX','Niobium','Optical Chips','Optronics','Oxygen','Pharmaceuticals','Light Arms','Silver','Super Alloy','Superconductors','Gate/Lane Parts','Water'];

const asterCobaltPocket={center:asterCobaltCenter,radius:7000,port:'Nome Base',hole:'Colorado',inbound:'Nome Base',
 clock:'cobaltWait',relief:'cobaltRelief',battle:6,goods:asterXenoGoods,freight:'cobaltGood',create:createAsterXeno,
 encounters:[['cobalt-scout',.07],['cobalt-guard',.30],['cobalt-trader',.63]]};
function insideAsterCobalt(pos){return dist(pos,asterCobaltCenter)<=7000}
function createAsterXeno(role,slot,group,pos){
 const e=fitSaffronFighter('pirate','Xenos',pos,slot,asterXenoFit);
 const job=role==='cobalt-guard'?'watch':role==='cobalt-scout'?'scout':'trader';
 return Object.assign(e,{asterCobalt:true,asterTrade:role,asterSlot:slot,asterGroup:group,asterSerial:4*group+slot,
  pirateSlot:'aster/'+(4*group+slot),raidGroup:'aster/'+group,pilotLevel:role==='cobalt-guard'&&slot?8:9,
  name:'Cobalt Anchor '+job+' '+(group+1)+'–'+(slot+1)});
}
