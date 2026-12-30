'use strict';
// Index zero is displayed rank one. Both opening PTough entries resolve to
// rank one in the original loader. Rook's two additional ranks continue the
// original multiplayer extension rule of one eighth beyond the last threshold.
const rankThresholds=[
 0,13750,17228,20845,25396,30475,36576,43891,52183,58967,66632,74156,
 88245,105206,114780,125225,136620,149154,177493,211397,245220,285906,
 328791,378331,433189,495823,565734,646965,738187,842492,961283,1096101,
 1250652,1425449,1626438,1853394,2112870,2409599
];
for(let rank=39;rank<=40;rank++){
 const previous=rankThresholds.at(-1);
 rankThresholds.push(previous+Math.floor(previous/8));
}
const deliveryCommissions={
 8:{receipt:'folioCommission',amount:10000,zero:'Meridian Folio recovered',place:'Brass Spire',goods:'the Folio delivery'},
 9:{receipt:'kesselCommission',amount:10000,place:'Night Ferry',goods:'the signed construction plans'}
};
// An old completion line records the entire commission, including advances.
// Snapshot the log before adding a correction: it only keeps fifty entries.
function restoreDeliveryCommissions(){
 const entries=p.log?.slice()||[];
 for(const [index,account] of Object.entries(deliveryCommissions)){
  if(p.chapter<=Number(index)||p[account.receipt]!=null)continue;
  const prefix='Completed · '+ClassicStory[index].title+' · ';
  const record=entries.find(line=>typeof line==='string'&&line.startsWith(prefix));if(!record)continue;
  const label=record.slice(prefix.length),cash=/^(\d{1,3}(?:,\d{3})+|\d+) cr$/.exec(label);
  if(!cash&&label!==account.zero)continue;
  const paid=cash?Number(cash[1].replaceAll(',','')):0;
  if(!Number.isSafeInteger(paid))continue;
  p[account.receipt]=Math.max(paid,account.amount);
  if(paid<account.amount){
   const outstanding=account.amount-paid;
   p.credits+=outstanding;log(account.place+' · '+num(outstanding)+' cr received for '+account.goods+'.');
  }
 }
}
function pilotWorth(){let value=p.credits+hullAllowance();const stock=gunInventory();for(const [id,count] of Object.entries(stock)){
  const resale=Math.floor((U.guns[id]?.price||0)*.6);value+=resale*count;
  if(U.guns[id]&&p.gunWear?.[id])for(const damage of p.gunWear[id])if(damage>0)value-=Math.min(resale,gunRepairCost(id,damage));
 }
 for(const copy of (p.launcherOwned||[]).keys())value+=launcherResale(copy);
 for(const c of pilotThrusterLocker().cases)value+=thrusterResale(c);
 for(const c of p.shieldCases?.paid||[])value-=shieldRepairCost(c);
 for(const [type,ids] of Object.entries(p.hardwareOwned||{}))if(type!=='thruster')for(const id of new Set(ids))value+=Math.floor((Hardware[type]?.find(o=>o.id===id)?.price||0)*.6);
 for(const [id,count] of Object.entries(p.hardwareSpares||{}))value+=count*Math.floor(((Hardware.mine.find(o=>o.id===id)||Hardware.countermeasure.find(o=>o.id===id)||Hardware.shield.find(o=>o.id===id))?.price||0)*.6);
 for(const item of cartridges.values())value+=roundsAboard(item)*item.price;
 for(const [name,count] of Object.entries(p.cargo))value+=(U.goods.find(g=>g.name===name)?.base||0)*.6*count;
 for(const [id,level] of Object.entries(p.up))value+=(upgrades[id]?.[2]||0)*level*(level+1)/2*.6;
 for(const k of ['bots','bats'])value+=(p[k]||0)*repairSupplyPrice[k];
 return Math.floor(value)}
// Net-worth increases between original story assignments, measured after payment.
// Chapters with a direct handoff have no independent earnings requirement.
const careerRanks=[1,2,4,6,8,10,12,13,15,17,17,17,17];
const careerEarnings=[0,3500,5200,7000,10000,16000,0,36000,30000];
function beginStoryInterval(){
 if(p.slot!=='classic')return;
 if(p.chapter>=careerRanks.length){delete p.storyWork;p.rank=Math.max(p.rank||1,18);pilotRank();return}
 const gain=careerEarnings[p.chapter]||0;
 p.storyWork={chapter:p.chapter,target:gain?pilotWorth()+gain:null};
 p.rank=Math.max(p.rank||1,careerRanks[p.chapter]);
}
function currentStoryWork(){
 return p?.slot==='classic'&&p.storyWork?.chapter===p.chapter?p.storyWork:null;
}
// A ship, gun or shield is worth less the moment it is bought. Take that loss
// off the sum the story waits for, so a refit never costs extra contracts.
function refitKeepsTarget(before){
 const work=currentStoryWork(),loss=before-pilotWorth();
 if(loss>0&&work?.target!=null&&!work.earned)work.target-=loss;
}
// Between chapters the story waits for a sum, so that sum is the current task.
function earningGoal(){
 const work=currentStoryWork(),gap=!p?.mission&&work?.target!=null&&!work.earned?work.target-pilotWorth():0;
 return gap>0?'Earn '+num(gap)+' cr more in net worth for the next call':null;
}
function updateStoryRank(work,worth){
 const base=careerRanks[p.chapter];
 if(work.target!=null&&!work.earned&&!p.mission&&worth>=work.target){
  work.earned=true;
  if(p.chapter===5&&mode==='flight'&&!p.port&&!p.hollisCalled&&!p.wagerCourse&&!p.wagerDispatch){
   beginWagerCall(false);
  }
  log('Independent flight complete · pilot rank '+(base+1)+' dispatch unlocked.');
  if(mode==='flight'||mode==='station')notify('New dispatch available · pilot rank '+(base+1),4500);
 }
 p.rank=Math.max(p.rank||1,base+(work.earned?1:0));
 return p.rank;
}
function belowDispatchRank(rank){
 const work=currentStoryWork();
 if(work?.target!=null){updateStoryRank(work,pilotWorth());return !work.earned}
 return pilotRank()<rank;
}
function pilotRank(){
 const worth=pilotWorth(),work=currentStoryWork();
 if(work)return updateStoryRank(work,worth);
 let rank=1;
 while(rank<rankThresholds.length&&worth>=rankThresholds[rank])rank++;
 // Older pilots already flying these intervals keep their original unlock terms.
 if(p.slot==='classic'){
  if(p.chapter>=13)rank=Math.max(rank,18);
  else if(p.chapter>=3)rank=Math.max(rank,6);
  if(p.chapter===7&&Number.isFinite(p.hasumiWorth)&&worth>=p.hasumiWorth+14000)rank=Math.max(rank,14);
  if(p.chapter===8&&Number.isFinite(p.yardWorth)&&worth>=p.yardWorth+18000)rank=Math.max(rank,16);
 }
 p.rank=Math.max(p.rank||1,rank);
 return p.rank;
}
function marketRequirements(type,item){
 if(type==='gun'){const required=GunMarkets.requirements(item);if(required)return required}
 if(type==='launcher'||type==='ammo'){const required=LauncherMarkets.requirements(item,type==='ammo');if(required)return required}
 if(item?.cartridge&&item.rank)return {rank:item.rank,standing:item.standing};
 if(type==='shield'&&item.frame&&item.rank)return {rank:item.rank,standing:-100};
 if(type==='thruster'&&item.jacket)return {rank:item.rank,standing:-100};
 const rank=type==='ship'&&Regions.hullMarketRank(item);
 if(rank)return {rank,standing:-100};
 const tier=item?.weaponClass||item?.tier||1;
 return {rank:Math.max(1,1+(tier-3)*2),standing:tier>=7?25:tier>=5?0:-30};
}
function marketRestriction(type,item){if(type==='goods')return '';const req=marketRequirements(type,item),faction=portOwner(p.port),rank=pilotRank(),standing=factionStanding(faction);if(rank<req.rank)return 'Pilot rank '+req.rank+' required (current '+rank+')';if(standing<req.standing)return faction+' standing '+req.standing+' required (current '+standing+')';return ''}
function marketRequirementText(type,item){const req=marketRequirements(type,item);return 'Requires pilot rank '+req.rank+(req.standing>-100?' · '+portOwner(p.port)+' standing '+req.standing:'')}
function contractRestriction(job,ignoreHold=false){
 if(job.barPatron)return residentMissionRestriction(job);
 if(pilotRank()<(job.rankRequired||1))return 'Pilot rank '+job.rankRequired+' required';
 const faction=job.employer||portOwner(p.port),standing=factionStanding(faction);
 if(p.arrivalStandings||job.terminal){
  if(standing<=-20)return faction+' requires standing above −20';
 }else if(standing<0)return 'Neutral standing with '+faction+' required';
 if(!ignoreHold&&job.chairPayroll&&load()>=holdSize())return 'Reserve one cargo unit for the sealed weighbill.';
 if(!ignoreHold&&recoveryShortage(job))return job.tideBoard?'Reserve one cargo unit for the timing recorder.':'Reserve '+job.steps[0].units+' free cargo spaces before accepting.';
 return '';
}
function progressionSummary(){
 const rank=pilotRank(),work=currentStoryWork(),worth=pilotWorth();
 let next='maximum rank';
 if(rank<rankThresholds.length)next=num(Math.max(1,rankThresholds[rank]-worth))+' cr in net worth to rank '+(rank+1)+' (at '+num(rankThresholds[rank])+' cr)';
 if(work)next=work.target!=null&&!work.earned?num(Math.max(0,work.target-worth))+' cr in net worth to the next dispatch':'next rank by story assignment';
 return 'Pilot rank '+rank+' · net worth '+num(worth)+' cr · '+next;
}
