// Prints what each system sends against the ship planned for a first visit, and
// what its boards and terminals pay, as two Markdown tables. Nothing is flown.
// node scripts/play/regional-survey.mjs > survey.md
// Seconds are uninterrupted neutral hits: "to down one" by the planned bank on
// one raider, "to lose ours" by one raider's guns on the planned ship. Gun value
// is the expected resale of the guns one raider leaves, for a pilot whose net
// worth no longer limits the drop. Regular fights are far longer. Fly them with
// regional-duels.mjs and contract-fights.mjs.
import {game} from './seed-chapter.mjs';
const {run}=game();
run(`
 mountViewer=()=>{};renderPortVista=()=>{};
 const firstChapter=[0,0,1,4,5,7,8,10,13,13,13];
 const mid=list=>list.length?[...list].sort((a,b)=>a-b)[(list.length-1)>>1]:null;
 const span=list=>list.length?[Math.min(...list),mid(list),Math.max(...list)]:null;
 function survey(name){
  const step=regionalFitSteps.get(name),fit=patrolBenchmark(name);
  p=newPilot('classic');Object.assign(p,{system:name,chapter:firstChapter[step],rank:40,pardonGranted:true,dispatchRevision:1});
  delete p.storyWork;for(const faction of campaignGroupNames)p.rep[faction]=Math.max(0,factionStanding(faction));
  localProfile=Regions.profile(name);world=[];Math.random=seeded('survey '+name);
  const gain=pilotDamageGain()*pilotIncomingFireScale({who:'enemy'}),raiders=[];
  for(let i=0;i<24;i++){
   entityId=9000+i;const e=makeEnemy([0,0,400]),mounts=npcWeaponMounts(e);
   const lose=()=>{const drain=field=>mounts.reduce((sum,m)=>{const g=U.guns[m.index];return sum+gain*g.rate*npcSalvoDamage(e,g,mounts.length)*(field?(g.shieldDamage||g.damage)/g.damage:1)},0);
    return fit.shield/drain(true)+fit.hull.hull/drain(false)};
   const wing=lose();e.ambientRaider=true;const alone=lose();
   const loot=mounts.reduce((sum,m)=>{const g=U.guns[m.index];return g.npcOnly?sum:sum+g.price*.6*(g.kind==='nomad'?.1:g.kind==='prototype'?.25:.08)},0);
   raiders.push({model:hullForModel(e.model)?.name||Models.names[e.model],health:e.health,shield:e.shield,down:e.health/fit.armorDps+e.shield/fit.shieldDps,wing,alone,loot,guns:mounts.length,tier:Math.max(...mounts.map(m=>U.guns[m.index].tier)),fee:raiderBounty(e)});
  }
  const board={},terminal=[];
  for(const port of new Set([...(sys().ports||[]).map(q=>q.name),...campaignPortRecords().filter(q=>q.system===name).map(q=>q.name)])){
   p.port=port;spawnLocal();p.port=port;
   for(let i=0;i<8;i++){p.dispatchVisit=p.contracts=i;
    for(const job of jobs())(board[job.kind]??=[]).push(job.reward);
    for(const job of terminalJobs()){const st=job.steps[0];terminal.push({type:job.terminalType,level:job.difficultyLevel,reward:job.reward,foes:st.kind==='bounty'?st.wing+st.reserve:null})}
   }
  }
  return {name,step,security:localProfile.security,ship:fit.hull.name,refit:fit.hull.price+fit.weapon.price+(fit.hull.mounts-1)*fit.standard.price,
   repair:fit.hull.hull*2,raiders,board,terminal};
 }`);
const systems=JSON.parse(run('JSON.stringify(U.systems.map(s=>survey(s.name)))')).sort((a,b)=>a.step-b.step||b.security-a.security);
const mid=list=>list.length?[...list].sort((a,b)=>a-b)[(list.length-1)>>1]:NaN,n=(v,d=0)=>Number.isFinite(v)?Number(v.toFixed(d)).toLocaleString('en-US'):'—';
const span=list=>list.length?n(Math.min(...list))+' / '+n(mid(list))+' / '+n(Math.max(...list)):'—';
const table=(head,rows)=>['|'+head.join('|')+'|','|'+head.map(()=>'-').join('|')+'|',...rows.map(r=>'|'+r.join('|')+'|')].join('\n');
console.log('## Raiders and patrols\n\n'+table(['Step','System','Security','Planned ship','Raider hulls','Hull','Shield','Guns','Best class','s to down one','s to lose ours, wing','alone','Bounty','Gun value'],systems.map(s=>{
 const of=key=>s.raiders.map(r=>r[key]);
 return [s.step,s.name,s.security,s.ship,[...new Set(of('model'))].join(', '),n(mid(of('health'))),n(mid(of('shield'))),n(mid(of('guns'))),n(mid(of('tier'))),n(mid(of('down')),1),n(mid(of('wing')),1),n(mid(of('alone')),1),n(mid(of('fee'))),n(of('loot').reduce((a,b)=>a+b,0)/24)];
})));
const combat=['Bounty','Escort','Salvage'],heavy=['Installation strike','Assassination','Prisoner recovery','Contraband destruction','Border interdiction'],calm=['Courier','Survey','Recon sweep','Time trial'];
console.log('\n## Contracts\n\nLow / middle / high.\n\n'+table(['Step','System','Planned ship and guns, cr','Full hull repair, cr','Terminal level','Terminal pay','Flight targets','Board: bounty, escort, salvage','Board: warrants, strikes','Board: other'],systems.map(s=>{
 const kinds=list=>span(list.flatMap(k=>s.board[k]||[]));
 return [s.step,s.name,n(s.refit),n(s.repair),span(s.terminal.map(j=>j.level)),span(s.terminal.map(j=>j.reward)),span(s.terminal.filter(j=>j.type==='ships').map(j=>j.foes)),kinds(combat),kinds(heavy),kinds(calm)];
})));
