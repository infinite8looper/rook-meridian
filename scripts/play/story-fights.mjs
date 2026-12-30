// Fly the story's fights with the mouse pilot from manual-pilot.mjs, using the
// ship and guns the chapter is budgeted for (storyFitSteps), a full shield and
// a full charge. Nothing is written to a pilot save.
//
//   node scripts/play/story-fights.mjs --capture=<file outside the repository>
//   node scripts/play/story-fights.mjs --fights=<file> --pilot=typical --runs=8
//   node scripts/play/story-fights.mjs saved-in-flight.json --runs=8
//
// --capture follows the campaign walkthrough of seed-chapter.mjs (about four
// minutes) and keeps the pilot record the first time each step and phase has a
// hostile ship within 4 km. The walkthrough moves the pilot and removes ships
// outright, so these are plausible openings and not the end of a flown approach.
// A fight is won when its step or phase moves on, or no hostile ship within
// 5 km has been left for four seconds. --only=2.8 selects a chapter index and
// step, or give a whole key. --below=1 flies one planned ship earlier. --bank and --hz work as in regional-duels.mjs. --json lists
// every run. --starter, --pause and --first are as there. --decoys drops one each
// time the order plate asks for it.
//
// --collect=DIR,DIR reads flown pilot saves instead, and with --capture=FILE keeps
// one per step and phase: of the six newest, the one that opens on the most
// hostile ships. Each saved pilot costs about 60 MB
// until the process ends, so give it one chapter at a time (--only=8.).
// --campaign=register captures the second campaign. --battle flies on through
// later phases of the same step, so a wave that comes with the next phase counts,
// and calls it won after eight quiet seconds. --supplies carries the ship's full
// repair stock and spends it late, as a person does: a battery with the shield
// under 30% and nanobots with the hull under 60%. --passes=450 makes runs of that
// many metres at capital ships instead of circling them. --breakoff=5 flies straight out for
// three seconds after five of circling without a hit. --approach skips the flying between fights: with
// nobody hostile about, the pilot is put 900 m short of the objective, and the save
// may be from before the fight. --clip leaves out the
// contact of one hull with another, which takes most of the time beside a station,
// so ships can pass through it, and any rock or passing ship over 6 km away. Shots
// still strike. --json then lists every enemy
// met, with its guns and its arrival time, the friends lost and the stock used.
import fs from 'node:fs';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {repoRoot,walkthroughSource} from './seed-chapter.mjs';
import {manualGame,starterCode,pilotGrades,summarize,summaryHeader} from './manual-pilot.mjs';

const {values,positionals}=parseArgs({allowPositionals:true,options:{capture:{type:'string'},campaign:{type:'string',default:'classic'},collect:{type:'string'},battle:{type:'boolean'},supplies:{type:'boolean'},below:{type:'string',default:'0'},passes:{type:'string'},clip:{type:'boolean'},approach:{type:'boolean'},breakoff:{type:'string'},decoys:{type:'boolean',default:false},fights:{type:'string'},pilot:{type:'string',default:'typical'},
 runs:{type:'string',default:'8'},hz:{type:'string',default:'30'},limit:{type:'string',default:'240'},bank:{type:'string',default:'mixed'},only:{type:'string'},starter:{type:'boolean'},pause:{type:'string',default:'0'},first:{type:'string',default:'0'},json:{type:'boolean'}}});
const phaseCode=`
function fightPhase(){
 const m=p.mission;if(!m)return '';
 return [m.expeditionState?.leg,m.expeditionState?.phase,...['outlaw','bellFlight','sunwardFlight','assault','defense','hunt','customs','patrol','incident','escape','custody','passage'].map(k=>m[k]?.phase&&k+'='+m[k].phase)].filter(Boolean).join('/');
}
const fightKey=()=>p.mission?p.mission.index+'.'+p.mission.step+' '+step()?.kind+' '+fightPhase():'';
const fightFoes=range=>world.filter(e=>e.kind==='enemy'&&!e.dead&&!e.structure&&isHostile(e)&&dist(e.pos,flight.pos)<range);`;
function collectFights(roots,out){
 const kept=new Map();
 const visit=file=>{
  const stat=fs.statSync(file);
  if(stat.isDirectory()){for(const name of fs.readdirSync(file))if(name!=='node_modules')try{visit(path.join(file,name))}catch(error){if(!['EACCES','EPERM','ENOENT','ELOOP'].includes(error.code))throw error}return}
  if(!file.endsWith('.json')||stat.size<15000||stat.size>900000)return;
  let pilot;try{const read=JSON.parse(fs.readFileSync(file,'utf8'));pilot=read.pilot??read}catch{return}
  const m=pilot.mission;
  if(m?.source!=='story'||pilot.port||pilot.slot!==values.campaign)return;
  const phases=Object.entries(m).filter(([,v])=>v&&typeof v==='object'&&typeof v.phase==='string').map(([k,v])=>k+'='+v.phase).sort().join('/');
  const key=m.index+'.'+m.step+' '+phases;
  if(values.only&&!key.startsWith(values.only))return;
  if(!kept.has(key))kept.set(key,[]);kept.get(key).push({file,at:stat.mtimeMs});
 };
 for(const root of roots)visit(root);
 const saves={};
 for(const [key,rows] of [...kept].sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true}))){
  let best=null;
  for(const row of rows.sort((a,b)=>b.at-a.at).slice(0,6)){
   try{
    const read=JSON.parse(fs.readFileSync(row.file,'utf8'));row.pilot=read.pilot??read;
    const {run}=manualGame({storage:new Map([['sirius.pilot.3.'+values.campaign,JSON.stringify(row.pilot)]]),startFree:false});
    const seen=JSON.parse(run(phaseCode+`mountViewer=renderPortVista=()=>{};ui.querySelector=()=>null;startPilot('${values.campaign}');
     var foes=mode==='flight'?fightFoes(5000):[];JSON.stringify({key:fightKey(),foes:foes.length,names:[...new Set(foes.map(e=>e.name))],range:Math.round(Math.min(...foes.map(e=>dist(e.pos,flight.pos)))),hull:p.hull/maxHull()})`));
    if((seen.foes||values.approach)&&(!best||seen.foes>best.foes))best={...seen,file:row.file,pilot:row.pilot};
   }catch(error){console.error(key+'\t'+row.file+'\t'+error.message)}
  }
  if(!best)continue;
  saves[key]=best;console.log([key,best.foes,best.range+' m',best.names.join(', ')].join('\t'));
 }
 fs.writeFileSync(out,JSON.stringify(saves));
}
if(values.capture){
 const out=path.resolve(values.capture);
 if(out.startsWith(repoRoot+path.sep))throw Error('Write captured fights outside the repository');
 if(values.collect){collectFights(values.collect.split(','),out);process.exit(0)}
 const {run}=manualGame();
 run(phaseCode+`
 var fightSaves={},savingFight=false,lookedKey='',lookedAt=-1;
 function keepFight(){
  if(savingFight||mode!=='flight'||p.mission?.source!=='story'||warp||transit)return;
  // Look at once on a new phase, then once a second until a ship turns up.
  const key=fightKey();
  if(fightSaves[key]||key===lookedKey&&Math.abs(simTime-lookedAt)<1)return;
  lookedKey=key;lookedAt=simTime;
  const foes=fightFoes(4000);if(!foes.length)return;
  savingFight=true;save();savingFight=false;
  fightSaves[key]={foes:foes.length,names:[...new Set(foes.map(e=>e.name))],range:Math.round(Math.min(...foes.map(e=>dist(e.pos,flight.pos)))),pilot:JSON.parse(localStorage.getItem(slotKey('${values.campaign}')))};
 }
 {const update=updateLocalWorld;updateLocalWorld=function(...args){keepFight();return update.apply(this,args)}}`);
 const body=walkthroughSource(values.campaign).body,mark='if(++guard>300)';
 if(body.split(mark).length!==2)throw Error('Walkthrough loop has changed');
 run(body.replace(mark,()=>'keepFight();'+mark),3600000);
 const saves=JSON.parse(run('JSON.stringify(fightSaves)'));
 fs.writeFileSync(out,JSON.stringify(saves));
 for(const [key,f] of Object.entries(saves))console.log([key,f.foes,f.range+' m',f.names.join(', ')].join('\t'));
 process.exit(0);
}
const runs=Number(values.runs),hz=Number(values.hz),limit=Number(values.limit);
if(!values.fights&&!positionals.length||!Object.hasOwn(pilotGrades,values.pilot)||!(runs>=1)||!(hz>=10&&hz<=240)||!(limit>0)||!['standard','mixed','full'].includes(values.bank))
 throw Error('Expected --capture=FILE, or --fights=FILE --pilot=steady|typical|loose --runs --hz --limit --bank=standard|mixed|full --decoys');
const saves=values.fights?JSON.parse(fs.readFileSync(values.fights,'utf8')):{};
for(const file of positionals){
 const input=JSON.parse(fs.readFileSync(file,'utf8')),pilot=input.pilot??input,m=pilot.mission;
 if(!['classic','register'].includes(pilot.slot)||m?.source!=='story')throw Error('Expected a story save in flight: '+file);
 saves[[m.index+'.'+m.step,m.expeditionState?.leg,m.expeditionState?.phase,path.basename(file,'.json')].filter(Boolean).join(' ')]={pilot};
}
// The enemies met, by first sight, and the friends lost.
const rosterCode=`
const met=new Map(),friends=new Map();
function gunLine(e){
 const mounts=npcWeaponMounts(e),guns={};let field=0,armor=0;
 for(const m of mounts){
  const g=m.spec||U.guns[m.index];if(!g)continue;
  guns[g.name]=(guns[g.name]||0)+1;
  const hit=(m.spec?g.damage:npcSalvoDamage(e,g,mounts.length))*(g.rate||0)*pilotDamageGain()*pilotIncomingFireScale({who:'enemy'});
  armor+=hit;field+=hit*(g.shieldDamage||g.damage)/g.damage;
 }
 return {guns,field,armor};
}
function takeRoster(clock){
 for(const e of world){
  if(e.dead||dist(e.pos,flight.pos)>6000)continue;
  if(e.kind==='enemy'&&!met.has(e.id)&&isHostile(e))met.set(e.id,{e,name:e.name,model:e.model,hull:Math.round(e.health),shield:Math.round(e.shield||0),structure:!!e.structure,capital:!!e.capital,at:Math.round(clock),...gunLine(e)});
  else if(e.mission&&e.kind!=='enemy'&&e.maxHealth>0&&['traffic','escort'].includes(e.kind)&&!friends.has(e.id))friends.set(e.id,{e,name:e.name,model:e.model,hull:Math.round(e.health),shield:Math.round(e.shield||0)});
 }
}`;
function fly(key,i){
 const slot=saves[key].pilot.slot;
 const {run}=manualGame({storage:new Map([['sirius.pilot.3.'+slot,JSON.stringify(saves[key].pilot)]]),startFree:false});
 return {fight:key,run:i,...JSON.parse(run(phaseCode+rosterCode+`
  mountViewer=renderPortVista=()=>{};ui.querySelector=()=>null;
  Math.random=seeded('story ${i}');startPilot('${slot}');renderer.cam=null;
  const plan=expectedCombatFit({mission:true}),fit=progressionFits[Math.max(0,progressionFits.indexOf(plan)-${Number(values.below)})];${values.starter?starterCode:`fitBenchmark(fit,'${values.bank}');`}shieldHitPause=${Number(values.pause)};
  p.hull=maxHull();p.shield=maxShield();flight.energy=100;if(${!!values.supplies})p.bots=p.bats=ship().repairCapacity;
  const begin=fightKey(),opening=fightFoes(5000),pilot=manualPilot('${i}',${JSON.stringify({...pilotGrades[values.pilot],decoys:values.decoys,supplies:values.supplies,passes:Number(values.passes)||0,breakoff:Number(values.breakoff)||0})},${hz});
  const battle=${!!values.battle},stage=()=>battle?p.mission?.index+'.'+p.mission?.step:fightKey(),first=stage(),calm=battle?8:4,chapter=p.chapter,stock=[p.bats,p.bots];
  if(${!!values.clip}){
   sweepHullMesh=()=>null;
   // Rocks, wreckage and passing traffic beyond gun range of the whole battle.
   world=world.filter(e=>e.mission||e.kind==='enemy'||!['rock','traffic','salvage'].includes(e.kind)||dist(e.pos,flight.pos)<6000);
  }
  let quiet=0,hops=0;
  while(mode==='flight'&&p.hull>0&&stage()===first&&quiet<calm&&pilot.stats.seconds<${limit}){
   takeRoster(pilot.stats.seconds);pilot.fly();quiet=fightFoes(5000).length?0:quiet+1/${hz};
   if(${!!values.approach}&&hops<12&&(quiet>=3||!hops&&!met.size)){
    const goal=obj();hops++;quiet=0;
    if(goal&&dist(goal.pos,flight.pos)>1000)flight.pos=V.add(goal.pos,V.mul(V.unit(V.sub(flight.pos,goal.pos)),900));
   }
  }
  const s=pilot.stats,lost=mode==='dead'||p.hull<=0||!p.mission&&p.chapter===chapter;
  JSON.stringify({begin,end:fightKey(),mode,foes:opening.length,killed:opening.filter(e=>e.dead).length,left:fightFoes(5000).length,
   outcome:lost?'lost':mode!=='flight'||stage()!==first||quiet>=calm?'won':'timeout',seconds:s.seconds,shield:100*s.lowShield/maxShield(),hull:100*p.hull/maxHull(),ship:ship().name,
   enemies:[...met.values()].map(({e,...row})=>({...row,dead:!!e.dead})),friends:[...friends.values()].map(({e,...row})=>({...row,dead:!!e.dead||e.health<=0,left:Math.round(e.health)})),batteries:stock[0]-p.bats,nanobots:stock[1]-p.bots,
   cut:100*s.cuts/Math.max(1,s.firing),decoys:s.decoys,longestCut:s.longestCut,energy:s.lowEnergy,shots:s.shots,hit:100*s.hits/Math.max(1,s.shots),missed:100*s.dry/Math.max(1,s.spells)})`,600000))};
}
if(!values.json)console.log(summaryHeader);
for(const key of Object.keys(saves).filter(k=>!values.only||k===values.only||k.startsWith(values.only+' '))){
 const rows=Array.from({length:runs},(_,i)=>fly(key,i+Number(values.first)));
 if(values.json)for(const row of rows)console.log(JSON.stringify(row));else console.log(summarize(key,rows));
}
