'use strict';
// Independent pilots and post-campaign careers use the open market rank table.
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
// Net-worth increases between original story assignments, measured after payment.
// Chapters with a direct handoff have no independent earnings requirement.
const careerRanks=[1,2,4,6,8,10,12,13,15,17,18,19,20];
const careerEarnings=[0,3500,5200,7000,10000,16000,0,36000,30000];
function beginStoryInterval(){
 if(p.slot!=='classic')return;
 if(p.chapter>=careerRanks.length){delete p.storyWork;return}
 const gain=careerEarnings[p.chapter]||0;
 p.storyWork={chapter:p.chapter,target:gain?pilotWorth()+gain:null};
 p.rank=Math.max(p.rank||1,careerRanks[p.chapter]);
}
function currentStoryWork(){
 return p?.slot==='classic'&&p.storyWork?.chapter===p.chapter?p.storyWork:null;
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
  if(p.chapter>=3)rank=Math.max(rank,6);
  if(p.chapter===7&&Number.isFinite(p.hasumiWorth)&&worth>=p.hasumiWorth+14000)rank=Math.max(rank,14);
  if(p.chapter===8&&Number.isFinite(p.yardWorth)&&worth>=p.yardWorth+18000)rank=Math.max(rank,16);
 }
 p.rank=Math.max(p.rank||1,rank);
 return p.rank;
}
function marketRequirements(type,item){const tier=item?.weaponClass||item?.tier||1;return {rank:Math.max(1,1+(tier-3)*2),standing:tier>=7?25:tier>=5?0:-30}}
function marketRestriction(type,item){if(type==='goods')return '';const req=marketRequirements(type,item),faction=portOwner(p.port),rank=pilotRank(),standing=factionStanding(faction);if(rank<req.rank)return 'Pilot rank '+req.rank+' required (current '+rank+')';if(standing<req.standing)return faction+' standing '+req.standing+' required (current '+standing+')';return ''}
function marketRequirementText(type,item){const req=marketRequirements(type,item);return 'Requires pilot rank '+req.rank+' · '+portOwner(p.port)+' standing '+req.standing}
function contractRestriction(job){if(pilotRank()<(job.rankRequired||1))return 'Pilot rank '+job.rankRequired+' required';const faction=job.employer||portOwner(p.port);if(factionStanding(faction)<0)return 'Neutral standing with '+faction+' required';return ''}
function progressionSummary(){
 const rank=pilotRank(),work=currentStoryWork(),worth=pilotWorth();
 let next=rank<40?'next rank at '+num(rankThresholds[rank])+' cr':'maximum rank';
 if(work)next=work.target!=null&&!work.earned?num(Math.max(0,work.target-worth))+' cr in net worth to the next dispatch':'next rank by story assignment';
 return 'Pilot rank '+rank+' · net worth '+num(worth)+' cr · '+next;
}
