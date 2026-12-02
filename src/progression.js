'use strict';
// Original progression tuning; exact Freelancer rank/market tables remain to be audited.
const rankThresholds=Array.from({length:40},(_,i)=>i?Math.round(10000*(Math.pow(1.28,i)-1)/.28):0);
function pilotWorth(){let value=p.credits+hullAllowance();const stock=inventoryCounts();for(const [id,count] of Object.entries(stock)){
  const resale=Math.floor((U.guns[id]?.price||0)*.6);value+=resale*count;
  if(U.guns[id]&&p.gunWear?.[id])for(const damage of p.gunWear[id])if(damage>0)value-=Math.min(resale,gunRepairCost(id,damage));
 }
 for(const id of new Set(p.launcherOwned||[]))value+=Math.floor((U.secondaries[id]?.price||0)*.6);
 for(const [type,ids] of Object.entries(p.hardwareOwned||{}))for(const id of new Set(ids))value+=Math.floor((Hardware[type]?.find(o=>o.id===id)?.price||0)*.6);
 for(const [name,count] of Object.entries(p.cargo))value+=(U.goods.find(g=>g.name===name)?.base||0)*.6*count;
 for(const [id,level] of Object.entries(p.up))value+=(upgrades[id]?.[2]||0)*level*(level+1)/2*.6;
 for(const k of ['bots','bats'])value+=(p[k]||0)*repairSupplyPrice[k];
 return Math.floor(value)}
function pilotRank(){const worth=pilotWorth();let rank=1;while(rank<rankThresholds.length&&worth>=rankThresholds[rank])rank++;if(p.slot==='classic'&&p.chapter===7&&Number.isFinite(p.hasumiWorth)&&worth>=p.hasumiWorth+14000)rank=Math.max(rank,14);if(p.slot==='classic'&&p.chapter===8&&Number.isFinite(p.yardWorth)&&worth>=p.yardWorth+18000)rank=Math.max(rank,16);const serviceRank=p.slot==='classic'&&p.chapter>=3?6:1;p.rank=Math.max(p.rank||1,rank,serviceRank);return p.rank}
function marketRequirements(type,item){const tier=item?.weaponClass||item?.tier||1;return {rank:Math.max(1,1+(tier-3)*2),standing:tier>=7?25:tier>=5?0:-30}}
function marketRestriction(type,item){if(type==='goods')return '';const req=marketRequirements(type,item),faction=portOwner(p.port),rank=pilotRank(),standing=factionStanding(faction);if(rank<req.rank)return 'Pilot rank '+req.rank+' required (current '+rank+')';if(standing<req.standing)return faction+' standing '+req.standing+' required (current '+standing+')';return ''}
function marketRequirementText(type,item){const req=marketRequirements(type,item);return 'Requires pilot rank '+req.rank+' · '+portOwner(p.port)+' standing '+req.standing}
function contractRestriction(job){if(pilotRank()<(job.rankRequired||1))return 'Pilot rank '+job.rankRequired+' required';const faction=job.employer||portOwner(p.port);if(factionStanding(faction)<0)return 'Neutral standing with '+faction+' required';return ''}
function progressionSummary(){const rank=pilotRank();return 'Pilot rank '+rank+' · net worth '+num(pilotWorth())+' cr'+(rank<40?' · next rank at '+num(rankThresholds[rank])+' cr':' · maximum rank')}
