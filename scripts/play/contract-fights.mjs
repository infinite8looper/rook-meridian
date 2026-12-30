// Signs real postings at a port's terminal and board, then flies the fights with
// the pointer pilot in manual-pilot.mjs and the planned ship for that system.
// node scripts/play/contract-fights.mjs --runs=4 --pilot=typical Dublin Dresden
// --board takes the board's fighter bounties instead of the terminal's jobs.
// --pilot=track holds J and flies with Track instead of the pointer, and looks
// for the next contact every --reaction seconds. It aims far better than a hand.
// --close fights inside the range of half the bank, as in regional-duels.mjs.
// --kind=ships|installation|leader|return|recover|destroy takes one type of terminal job.
// The last four are flown through their own scans, holds and tractor pickups, at
// 5 s a reading, and only the ships the order needs are hunted.
// --all covers every system with work of that kind. --json prints one run a line.
// Traffic, patrols and rocks are cleared away. Travel is not flown. When the next contact is over 1,400 m away the ship is
// put 1,200 m from it, and the distance goes into the reported travel time.
import {parseArgs} from 'node:util';
import {manualGame,pilotGrades,quantile} from './manual-pilot.mjs';

const {values,positionals}=parseArgs({allowPositionals:true,options:{
 runs:{type:'string',default:'4'},first:{type:'string',default:'0'},pilot:{type:'string',default:'typical'},hz:{type:'string',default:'30'},
 limit:{type:'string',default:'600'},close:{type:'boolean'},reaction:{type:'string',default:'1.5'},board:{type:'boolean'},all:{type:'boolean'},json:{type:'boolean'},kind:{type:'string'}
}});
const track=values.pilot==='track',grade=track?pilotGrades.typical:pilotGrades[values.pilot];
if(!grade)throw Error('Expected --pilot=track|steady|typical|loose');
const runs=Number(values.runs),first=Number(values.first);
if(!values.all&&!positionals.length)throw Error('Name one or more systems, or use --all');
// The chapter a pilot is in on the first visit to each planned refit step.
const setup=`
 mountViewer=()=>{};renderPortVista=()=>{};
 const firstChapter=[0,0,1,4,5,7,8,10,13,13,13];
 function visit(system){
  p=newPilot('classic');const step=regionalFitSteps.get(system);
  Object.assign(p,{system,chapter:firstChapter[step],rank:40,pardonGranted:true,dispatchRevision:1,credits:0});
  delete p.storyWork;for(const name of campaignGroupNames)p.rep[name]=Math.max(0,factionStanding(name));
  localProfile=Regions.profile(system);
 }
 const portsOf=()=>[...new Set([...(sys().ports||[]).map(q=>q.name),...campaignPortRecords().filter(q=>q.system===p.system).map(q=>q.name)])];
 const wanted=job=>job.system===p.system&&${values.board?"job.kind==='Bounty'":JSON.stringify(values.kind?[values.kind]:['ships','installation'])+'.includes(job.terminalType)'};
 function postings(roll){
  const found=[],ports=portsOf();
  // Start at a random port and stop at the first with suitable work.
  for(let n=ports.length,k=Math.floor(roll()*n);n&&!found.length;n--,k=(k+1)%ports.length){
   const port=ports[k];
   p.port=port;spawnLocal();p.port=port;
   for(let i=0;i<6;i++){p.dispatchVisit=p.contracts=i;
    for(const job of ${values.board?'jobs()':'terminalJobs()'})if(wanted(job))found.push({port,visit:i,job});}
  }
  return found;
 }`;
function fight(system,i){
 const {run}=manualGame();
 run(setup);
 return JSON.parse(run(`(()=>{
  visit(${JSON.stringify(system)});const roll=seeded('posting ${system} ${i}'),list=postings(roll);if(!list.length)return 'null';
  const {port,visit:at,job}=list[Math.floor(roll()*list.length)];
  p.port=port;p.dispatchVisit=p.contracts=at;spawnLocal();p.port=port;
  Math.random=seeded('contract ${i}');
  startMission('job',0,job);
  const fit=patrolBenchmark(p.system);fitBenchmark(fit);
  p.hull=maxHull();p.shield=maxShield();p.port=null;p.loc=null;mode='flight';flight.sequence=null;renderer.cam=null;
  if(!p.mission)throw Error('Could not sign '+job.title);
  const pursuit=step().kind!=='bounty';let failed='';
  const fail=failContract;failContract=function(reason){failed=reason;return fail.apply(this,arguments)};
  if(!pursuit){p.mission.bounty??={sites:bountyLayout(job)};bountyFlight(step());p.mission.bounty.sites??=bountyLayout(job)}
  world=world.filter(e=>e.mission||['planet','station','gate','lane'].includes(e.kind));spawnClock=Infinity;
  const pilot=manualPilot('${i}',${JSON.stringify({...grade,bank:!!values.close})},${values.hz}),m=p.mission,seen=new Set();if(${track}){mouse.steer=false;mouse.fire=false}
  const watch={frames:0,none:0,far:0,dry:0,moves:0,ranges:[],downs:[],log:[]};let next=0;
  let frame=0,travel=0,most=0,kills=p.kills,credits=p.credits,shield=maxShield(),low=shield;
  const clear=()=>p.mission!==m||m.terminalClosing;
  function approach(goal){
   const gap=dist(flight.pos,goal);if(gap<1400)return;
   watch.moves++;
   travel+=(gap-1200)/300;
   const away=V.unit(V.sub(flight.pos,goal));flight.pos=V.add(goal,V.mul(away,1200));
   const nose=V.unit(V.sub(goal,flight.pos));flight.yaw=Math.atan2(nose[0],nose[2]);flight.pitch=Math.asin(nose[1]);flight.roll=0;
   flight.direction=V.basis(flight.yaw,flight.pitch,0);flight.cruise=false;flight.charge=0;flight.auto=null;
  }
  // The unarmed parts of a warrant, arrest, recovery or disposal, by the game's
  // own handlers. Returns true once nothing is left to fight or pick up.
  let readings=0,opened=false;
  function read(e,work){approach(e.pos);flight.pos=V.mix(flight.pos,e.pos,.75);readings+=5;work()}
  function chase(){
   const st=step(),s=m.warrant||m.arrest||m.disposal||m.recovery;
   if(!opened){opened=true;if(!world.some(e=>e.mission))buildStage(false)}
   if(st.kind==='dock'){
    const home=world.find(e=>e.name===job.issuer&&e.kind==='station')||world.find(hasFixedBerth);
    travel+=job.issuer&&home?dist(flight.pos,home.pos)/300:0;return true;
   }
   const at=role=>world.find(e=>!e.dead&&role(e)),pod=at(e=>e.arrestPod&&!e.stowed||e.recoveryCase!==undefined);
   const loose=at(e=>e.disposalCase!==undefined);
   if(loose){readings+=5;damageDisposalCase(loose,1e4,true);return clear()}
   if(pod){
    if(!pod.tractor){flight.auto=null;flight.pos=V.add(pod.pos,[0,0,-40]);focusId=pod.id;collect(true)}
    return false;
   }
   const phase=s?.phase;
   if(phase==='lead')read(at(e=>e.warrantRole==='lead'||e.arrestLead||e.arrestRole==='watch'),()=>{const e=at(q=>q.warrantRole==='lead'||q.arrestLead||q.arrestRole==='watch');m.warrant?readWarrantLead(e,warrantCases[st.variant].action):readArrestLead(e,e.arrestLead?'scan':'hail')});
   else if(phase==='log')read(at(e=>e.recoveryLog),()=>readRecoveryLog(at(e=>e.recoveryLog)));
   else if(phase==='travel'||phase==='trail'||phase==='intercept'&&(m.disposal||!at(e=>e.recoveryRole)))approach(s.sites[1]);
   else if(phase==='outbound')approach(s.sites[0]);
   // All the readings come before the next frame, so the trigger stays cold.
   else while(s?.phase==='inspect'){const e=at(q=>q.warrantRole==='wing'&&!s.scans.includes(q.warrantSlot));read(e,()=>{e.scanReport??={cargo:{}};scanWarrantShip(e)})}
   for(const e of world)if(e.kind==='enemy'&&!e.dead&&e.mission){seen.add(e.id);if(!e.freightTruce){p.rep[e.faction]=-100;e.aggressed=true}}
   most=Math.max(most,world.filter(e=>e.kind==='enemy'&&!e.dead&&e.mission&&!e.freightTruce).length);
   const prey=at(e=>e.warrantRole==='wing'&&e.warrantSlot===s?.marked&&s.phase!=='inspect'||e.arrestRole==='subject'&&!s.vacated||e.recoveryRole==='carrier'||e.disposalRole&&e.disposalRole===s?.owner)
    ||nearest(world.filter(e=>e.disposalRole&&!e.dead));
   if(prey){if(focusId!==prey.id)focusId=prey.id;approach(prey.pos)}
   return false;
  }
  while(!clear()&&p.hull>0&&mode==='flight'&&pilot.stats.seconds<${Number(values.limit)}){
   const s=m.bounty;
   if(pursuit){if(chase())break}
   else if(!s?.active){
    if(!s?.sites)throw Error('No contact sector for '+job.title);
    approach(s.sites[step().leg]);flight.pos=V.mix(flight.pos,s.sites[step().leg],.2);updateBounty(1/30);
   }else{
    const foes=world.filter(e=>e.bountyLeg===step().leg&&!e.dead);
    for(const e of foes){seen.add(e.bountyRegistry);p.rep[e.faction]=-100;e.aggressed=true}
    most=Math.max(most,foes.length);
    const close=nearest(foes);if(close)approach(close.pos);
   }
   if(${track}){
    if(frame++%Math.round(${values.hz}*${Number(values.reaction)})===0){
     if(!target()||!isHostile(target()))keyFlight('KeyR',{});
     if(target()&&isHostile(target())&&(flight.auto!==focusId||flight.autoMode!=='track'))keyFlight('F2',{});
    }
    keys.add('KeyJ');updateFlight(1/${values.hz});pilot.stats.seconds+=1/${values.hz};pilot.stats.lowShield=Math.min(pilot.stats.lowShield,p.shield);
   }else pilot.fly();
   const e=target(),gap=e&&!e.dead&&isHostile(e)?dist(flight.pos,e.pos):null;
   watch.frames++;if(gap==null)watch.none++;else{if(gap>Math.max(...p.mounts.map(i=>U.guns[i].range)))watch.far++;watch.ranges.push(gap)}
   if(flight.energy<12)watch.dry++;
   while(p.kills-kills>watch.downs.length)watch.downs.push(Math.round(pilot.stats.seconds));
   if(pilot.stats.seconds>=next){next+=20;watch.log.push([Math.round(pilot.stats.seconds),gap&&Math.round(gap),e?.kind+' '+(e?.enemyName||e?.name),Math.round(flight.speed||V.len(flight.vel)),world.filter(q=>q.kind==='enemy'&&!q.dead).length,Math.round(p.shield),Math.round(p.hull),pilot.stats.shots,pilot.stats.hits,Math.round(e?.health||0)].join('/'))}
  }
  const s=pilot.stats;
  return JSON.stringify({system:p.system,step:regionalFitSteps.get(p.system),run:${i},port,kind:job.terminalType||job.kind,title:job.title,level:job.difficultyLevel??null,reward:job.reward,allies:!!job.steps[0].terminalSupport,
   foes:seen.size,most,outcome:p.hull<=0||mode==='dead'?'lost':failed?'failed':clear()||pursuit&&step()?.kind==='dock'?'won':'timeout',failed,seconds:s.seconds+readings,travel,shield:100*s.lowShield/maxShield(),hull:100*Math.max(0,p.hull)/maxHull(),repair:Math.max(0,p.hull<=0?250:supplies().repair[1]),
   watch:{none:watch.none/watch.frames,far:watch.far/watch.frames,dry:watch.dry/watch.frames,moves:watch.moves,range:watch.ranges.sort((a,b)=>a-b)[watch.ranges.length>>1],downs:watch.downs,log:watch.log},guns:p.mounts.map(i=>U.guns[i].name+' '+U.guns[i].range).join(),
   kills:p.kills-kills,hit:100*s.hits/Math.max(1,s.shots)});
 })()`,900000));
}
const names=values.all?manualGame().run('U.systems.map(s=>s.name)'):positionals;
if(!values.json)console.log(['step','system','n','won','lost','level','foes','pay','fight s','travel s','shield low','hull','repair','net cr/min'].join('\t'));
for(const system of names){
 const rows=[];
 for(let i=first;i<first+runs;i++){const row=fight(system,i);if(!row)break;rows.push(row);if(values.json)console.log(JSON.stringify(row))}
 if(values.json||!rows.length)continue;
 const mid=key=>quantile(rows.map(r=>r[key]),.5),count=o=>rows.filter(r=>r.outcome===o).length;
 const net=rows.reduce((s,r)=>s+(r.outcome==='won'?r.reward:0)-r.repair,0)/rows.reduce((s,r)=>s+r.seconds+r.travel,0)*60;
 console.log([rows[0].step,system,rows.length,count('won'),count('lost'),mid('level'),mid('foes'),mid('reward'),Math.round(mid('seconds')),Math.round(mid('travel')),
  Math.round(mid('shield')),Math.round(mid('hull')),Math.round(mid('repair')),Math.round(net)].join('\t'));
}
