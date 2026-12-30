import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

// The ports of a system at the chapter of an ordinary first visit.
const tour=`
 mountViewer=()=>{};renderPortVista=()=>{};
 const firstChapter=[0,0,1,4,5,7,8,10,13,13,13];
 const route=U.systems.map(s=>s.name).sort((a,b)=>regionalFitSteps.get(a)-regionalFitSteps.get(b));
 const mid=list=>[...list].sort((a,b)=>a-b)[list.length>>1];
 const refit=fit=>fit.hull.price+fit.weapon.price+(fit.hull.mounts-1)*fit.standard.price;
 function visit(name){
  const step=regionalFitSteps.get(name);
  p=newPilot('classic');Object.assign(p,{system:name,chapter:firstChapter[step],rank:40,pardonGranted:true,dispatchRevision:1});
  delete p.storyWork;for(const faction of campaignGroupNames)p.rep[faction]=Math.max(0,factionStanding(faction));
  localProfile=Regions.profile(name);world=[];return step;
 }
 function ports(){return [...new Set([...(sys().ports||[]).map(q=>q.name),...campaignPortRecords().filter(q=>q.system===p.system).map(q=>q.name)])]}
 function postings(list,visits=4){
  const found=[];
  for(const port of ports()){
   p.port=port;spawnLocal();p.port=port;
   for(let i=0;i<visits;i++){p.dispatchVisit=p.contracts=i;found.push(...list().filter(j=>j.system===p.system).map(job=>({port,job})))}
  }
  return found;
 }
 function sign({port,job}){
  p.port=port;p.mission={source:'job',system:p.system,step:0,n:0,def:job,employer:job.employer,bounty:{sites:job.steps[0].kind==='bounty'?bountyLayout(job):null,ships:{},leg:0}};
 }
 const seconds=(e,fit)=>e.health/fit.armorDps+e.shield/fit.shieldDps;`;

test('a terminal fight takes the planned ship as long in the home systems as on the frontier',()=>{
 const {run}=game();run(tour);
 run(`const flights=[],strikes=[];
 for(const name of route){
  const step=visit(name),fit=patrolBenchmark(name);let ships=0,platforms=0;
  for(const post of postings(terminalJobs,2)){
   const {job}=post,st=job.steps[0];if(job.terminalType==='ships'?ships>5:job.terminalType!=='installation'||platforms>3)continue;
   sign(post);world=world.filter(e=>!e.mission);spawnBountyWing(st,p.mission.bounty);
   const wing=world.filter(e=>e.bountySlot!=null);
   if(job.terminalType==='ships'){ships++;flights.push(...wing.map(e=>[step,name,seconds(e,fit)]))}
   else{platforms++;strikes.push([job.difficultyLevel,name,seconds(wing[0],fit),!!job.patrolCall?.mail])}
   world=world.filter(e=>!e.mission);p.mission=null;
  }
 }`);
 const flights=run('flights'),strikes=run('strikes');
 assert.ok(flights.length>300&&strikes.length>30,flights.length+' ships, '+strikes.length+' platforms');
 for(const [step,name,time] of flights)assert.ok(time>2.6&&time<5,'step '+step+' '+name+' '+time.toFixed(1)+' s');
 for(const [level,name,time,mail] of strikes)if(!mail)assert.ok(time>5.9&&time<29,'level '+level+' '+name+' '+time.toFixed(1)+' s');
 // A harder posting is a tougher emplacement.
 const of=(lo,hi)=>strikes.filter(s=>!s[3]&&s[0]>=lo&&s[0]<hi).map(s=>s[2]);
 assert.ok(Math.max(...of(8,12))<Math.min(...of(17,99)));
});

test('orders signed before the regional refit keep the ships and platform they were posted with',()=>{
 const {run}=game();run(tour);
 run(`function both(name,type){
  visit(name);const post=postings(terminalJobs,8).find(q=>q.job.terminalType===type),fresh=post.job;
  const old=JSON.parse(JSON.stringify(fresh));delete old.regionalFit;delete old.steps[0].fortified;
  return [old,fresh].map(job=>{world=world.filter(e=>!e.mission);entityId=9000;sign({port:post.port,job});
   spawnBountyWing(job.steps[0],p.mission.bounty);const e=world.find(q=>q.bountySlot===0);return e.health+e.shield});
 }`);
 const [oldShip,ship]=run("both('Omicron Gamma','ships')"),[oldPlatform,platform]=run("both('Omicron Gamma','installation')");
 assert.ok(ship>1.5*oldShip,oldShip+' to '+ship);assert.ok(platform>10*oldPlatform,oldPlatform+' to '+platform);
});

test('pay rises with the route and no single posting buys the ship its region expects',()=>{
 const {run}=game();run(tour);
 run(`const pay=[],boards=[],trials=[];
 for(const name of route){
  const step=visit(name),found=postings(terminalJobs),cost=refit(patrolBenchmark(name));
  if(found.length)pay.push([step,name,mid(found.map(q=>q.job.reward)),Math.max(...found.map(q=>q.job.reward)),cost]);
  const combat=postings(jobs,6).filter(q=>['Bounty','Escort','Salvage'].includes(q.job.kind)).map(q=>q.job.reward);
  if(combat.length)boards.push([step,name,mid(combat)]);
  trials.push(...postings(jobs,6).filter(q=>q.job.kind==='Time trial').map(q=>[name,q.job.reward,q.job.steps[0].allowance]));
 }`);
 const pay=run('pay'),boards=run('boards'),mean=(rows,step)=>{const v=rows.filter(r=>r[0]===step).map(r=>r[2]);return v.reduce((a,b)=>a+b,0)/v.length};
 for(let step=2;step<=10;step++)assert.ok(mean(boards,step)>mean(boards,step-1),'board, step '+step);
 // Nobody shoots at a racer, so a trial's retainer stays below a bounty.
 for(const [name,reward,purse] of run('trials'))assert.ok(reward-purse<=Math.min(...boards.filter(r=>r[1]===name).map(r=>r[2])),name+' trial '+reward);
 // The Edge systems reached along with Bretonia's core post as well as its outer ones.
 for(let step=2;step<=9;step++)assert.ok(mean(pay,step)>.9*mean(pay,step-1),'step '+step+' '+mean(pay,step-1)+' to '+mean(pay,step));
 for(let step=3;step<=9;step++)assert.ok(mean(pay,step)>1.3*mean(pay,step-2),'step '+step);
 for(const [step,name,middle,most,cost] of pay)if(step>3){
  assert.ok(most<cost,name+' pays '+most+' toward '+cost);
  assert.ok(cost/middle<=10,name+' needs '+(cost/middle).toFixed(1)+' ordinary jobs');
 }
 // The board is the steadier desk. It never outbids the terminal's bounties by much.
 for(let step=4;step<=9;step++)assert.ok(mean(boards,step)<1.1*mean(pay,step)&&mean(boards,step)>.25*mean(pay,step),'step '+step+' board '+mean(boards,step)+' terminal '+mean(pay,step));
});

test('wings between the first gate and the Edge hold back, and fast fields meet heavier guns',()=>{
 const {run}=game();run(tour);
 run(`const times=route.map(name=>{const step=visit(name),fit=patrolBenchmark(name),donor=shipyardFrame(fit.hull);
  // Some guns rate a hull apart from a field, in the yard's own hull units.
  const plate=donor.retailHull?donor.hull/donor.retailHull:.15;
  const sweep=Array.from({length:6},(_,i)=>{entityId=9000+i;return makeEnemy([0,0,400])}).map(e=>{const mounts=npcWeaponMounts(e),gain=pilotDamageGain()*pilotIncomingFireScale({who:'enemy'});
   const drain=field=>mounts.reduce((sum,m)=>{const g=U.guns[m.index];return sum+gain*g.rate*npcSalvoDamage(e,g,mounts.length)*(field?(g.shieldDamage||g.damage)/g.damage:g.munitionHull>0?g.munitionHull/g.damage*plate:1)},0);
   return fit.shield/drain(true)+fit.hull.hull/drain(false)});
  return [step,name,Math.min(...sweep),Math.max(...sweep)]});`);
 // One ship alone presses harder, and keeps to its wing's pace once it has had one.
 run(`visit('Dublin');const only=makeEnemy([0,0,400]),g=U.guns[npcWeaponMounts(only)[0].index],hit=()=>npcSalvoDamage(only,g,1);
 const single=hit(),mate=makeEnemy([0,0,500]),paired=hit();mate.dead=true;const widowed=hit();`);
 assert.ok(run('single')>2*run('paired'));assert.equal(run('widowed'),run('paired'));
 for(const [step,name,least,most] of run('times')){
  if(step===5)assert.ok(least>=15.9,name+' '+least.toFixed(1)+' s');
  if(step>1&&step<5)assert.ok(least>=27.9,name+' '+least.toFixed(1)+' s');
  if(step>6)assert.ok(least>=7.5&&most<16,name+' '+least.toFixed(1)+' to '+most.toFixed(1)+' s');
 }
});

test('a raider bounty follows the region and a contract’s own targets keep the flat fee',()=>{
 const {run}=game();run(tour);
 run(`const fees=route.map(name=>{const step=visit(name);const e=makeEnemy([0,0,400]);e.ambientRaider=true;
  const before=p.credits;hurt(e,1e6,1e6,'laser');return [step,name,p.credits-before,85+p.chapter*12]});
  visit('Omicron Gamma');p.mission={source:'job',def:{steps:[{kind:'escort'}]},step:0,system:p.system};
  const convoy=raiderBounty(makeEnemy([0,0,400],true)),stray=raiderBounty(makeEnemy([0,0,400]));`);
 const fees=run('fees');
 for(const [step,name,paid,flat] of fees)assert.ok(step===1?paid===flat:paid>=flat,name+' '+paid);
 for(let i=1;i<fees.length;i++)assert.ok(fees[i][2]>=fees[i-1][2],fees[i].join(' '));
 assert.equal(run('convoy'),241);assert.equal(run('stray'),1928);
});

test('raiders leave guns a pilot of that stage can recover and mount',()=>{
 const {run}=game();run(tour);
 // Net worth on arrival, after the story pay and the earnings Kade waits for.
 run(`const arrival=[0,10000,21500,44000,60000,107000,150000,215000,300000,400000,500000];
 const finds=route.map(name=>{
  const step=visit(name),fit=patrolBenchmark(name),classes=[];
  for(let i=0;i<12;i++){entityId=9000+i;const e=makeEnemy([0,0,400]);
   for(const {index} of npcWeaponMounts(e))if(weaponDropChance(U.guns[index],1,arrival[step]+1)>0)classes.push(U.guns[index].tier)}
  return [step,name,classes.length?Math.max(...classes):0,fit.hull.weaponClass];
 });`);
 for(const [step,name,best,fits] of run('finds')){
  // The scouts of the outer Omicrons and Unknown Gamma carry Choir guns. Those stay rare.
  assert.ok(best>0,name+' leaves nothing');
  assert.ok(best>=step-3||best>=5,name+' leaves class '+best+' at most');
  assert.ok(best===10||best<=fits+1,name+' leaves class '+best+' for a class '+fits+' ship');
 }
});

test('story pay and the waits between chapters cover the ship each chapter plans for',()=>{
 const {run}=game();run(tour);
 run(`const medians=[];for(const name of route){const step=visit(name),found=postings(terminalJobs,3).map(q=>q.job.reward);if(found.length)(medians[step]??=[]).push(mid(found))}
 p=newPilot('classic');let worth=pilotWorth(),spent=0;const owned=new Set();
 const ledger=ClassicStory.map((c,i)=>{
  const wait=careerEarnings[i]||0,step=storyFitSteps[i],fit=progressionFits[step-1];
  const jobsNeeded=wait/mid(medians[step]||medians[step-1]);
  worth+=wait;const affordable=worth-spent-(owned.has(step)?0:refit(fit));
  // A trade-in returns .62 of a hull and .6 of a gun.
  if(!owned.has(step)){owned.add(step);spent+=.4*refit(fit)}
  worth+=c.reward;return [c.number,step,affordable,jobsNeeded];
 });`);
 for(const [number,step,spare,jobsNeeded] of run('ledger')){
  assert.ok(spare>=0,'chapter '+number+' step '+step+' is short by '+-spare);
  assert.ok(jobsNeeded<=5,'chapter '+number+' waits for '+jobsNeeded.toFixed(1)+' jobs');
 }
});

test('a new patrol posts at most three to a flight in every region, and an old order keeps its numbers',()=>{
 const {run}=game();run(tour);
 run(`const patrols=[];
 for(const name of route){
  const step=visit(name);
  for(const {job} of postings(terminalJobs))if(job.terminalType==='ships'){
   const st=job.steps[0],late=st.terminalLateFlight?.count||0;
   patrols.push([step,name,st.wing,st.reserve,late,st.terminalTargets.length]);
  }
 }
 visit('Colorado');const post=postings(terminalJobs,8).find(q=>q.job.terminalType==='ships'&&q.job.steps[0].wing===3),model=post.job.steps[0].terminalTargets[0].model;
 const old=JSON.parse(JSON.stringify(post.job));
 old.steps[0].wing=7;old.steps[0].terminalTargets=Array.from({length:7+old.steps[0].reserve},(_,i)=>({enemyName:'Signed '+i,model}));
 sign({port:post.port,job:old});world=world.filter(e=>!e.mission);spawnBountyWing(old.steps[0],p.mission.bounty,'first');
 const flown=world.filter(e=>e.bountySlot!=null).length;`);
 const patrols=run('patrols');
 assert.ok(patrols.filter(q=>q[0]<4).length>80&&patrols.filter(q=>q[0]>3).length>80);
 for(const [step,name,wing,reserve,late,targets] of patrols){
  assert.ok(wing<=3&&reserve<=3&&late<=2,name+' '+[wing,reserve,late]);
  // The radio and the contact list read these same counts.
  assert.equal(targets,wing+reserve+late,name);
 }
 assert.equal(run('flown'),7);
});

test('the gun lead follows a turning contract fighter as it does a raider, and a story fight keeps the straight one',()=>{
 const {run}=game();run(tour);
 run(`visit('Colorado');p.port=null;mode='flight';flight.pos=[0,0,0];
 const foe=makeEnemy([0,0,200],true,0);focusId=foe.id;
 function bend(){
  const v=100,a=2/30;foe.pos=[0,0,200];foe.vel=[v,0,0];
  observeFighterTurn(foe,[v*Math.cos(a),0,-v*Math.sin(a)],1/30);
  return dist(aimSolution(foe,600,flight.pos,false),intercept(foe,600,flight.pos));
 }
 p.mission=null;const free=bend();
 p.mission={source:'job'};const unmarked=bend();foe.bountyLeg=0;const contract=bend();
 p.mission={source:'story'};const story=bend();p.mission=null;`);
 assert.ok(run('free')>8);assert.ok(Math.abs(run('contract')-run('free'))<1e-6);
 assert.equal(run('story'),0);assert.equal(run('unmarked'),0);
});

test('a terminal job pays for the fight it asks for, and a signed fee is untouched',()=>{
 const {run}=game();run(tour);
 run(`const pay={};
 for(const name of route){visit(name);for(const {job} of postings(terminalJobs,2))(pay[job.terminalType]??=[]).push([name,job.reward,terminalReward(job.difficulty)])}
 visit('Omicron Gamma');const strike=postings(terminalJobs,8).find(q=>q.job.terminalType==='installation').job;
 const signed={...JSON.parse(JSON.stringify(strike)),reward:145000};
 p.mission={source:'job',system:p.system,step:0,n:0,def:signed};save();p=JSON.parse(JSON.stringify(p));const kept=p.mission.def.reward;p.mission=null;`);
 const pay=run('pay'),share={ships:1.2,installation:.5,leader:.65,return:.85,recover:.7,destroy:.85};
 assert.deepEqual(Object.keys(pay).sort(),Object.keys(share).sort());
 // Both fees are rounded, to 500 cr above 10,000 and 1,000 above 50,000.
 for(const [type,rows] of Object.entries(pay))for(const [name,reward,full] of rows)
  assert.ok(Math.abs(reward-full*share[type])<=(full>40000?1000:500),type+' '+name+' '+reward+' of '+full);
 assert.ok(Math.max(...pay.installation.map(r=>r[1]))<=.45*Math.max(...pay.ships.map(r=>r[1])));
 assert.equal(run('kept'),145000);
});
