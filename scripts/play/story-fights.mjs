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
// step. --bank and --hz work as in regional-duels.mjs. --json lists
// every run. --starter, --pause and --first are as there. --decoys drops one each
// time the order plate asks for it.
import fs from 'node:fs';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {repoRoot,walkthroughSource} from './seed-chapter.mjs';
import {manualGame,starterCode,pilotGrades,summarize,summaryHeader} from './manual-pilot.mjs';

const {values,positionals}=parseArgs({allowPositionals:true,options:{capture:{type:'string'},decoys:{type:'boolean',default:false},fights:{type:'string'},pilot:{type:'string',default:'typical'},
 runs:{type:'string',default:'8'},hz:{type:'string',default:'30'},limit:{type:'string',default:'240'},bank:{type:'string',default:'mixed'},only:{type:'string'},starter:{type:'boolean'},pause:{type:'string',default:'0'},first:{type:'string',default:'0'},json:{type:'boolean'}}});
const phaseCode=`
function fightPhase(){
 const m=p.mission;if(!m)return '';
 return [m.expeditionState?.leg,m.expeditionState?.phase,...['outlaw','bellFlight','sunwardFlight','assault','defense','hunt','customs','patrol','incident','escape','custody','passage'].map(k=>m[k]?.phase&&k+'='+m[k].phase)].filter(Boolean).join('/');
}
const fightKey=()=>p.mission?p.mission.index+'.'+p.mission.step+' '+step()?.kind+' '+fightPhase():'';
const fightFoes=range=>world.filter(e=>e.kind==='enemy'&&!e.dead&&!e.structure&&isHostile(e)&&dist(e.pos,flight.pos)<range);`;
if(values.capture){
 const out=path.resolve(values.capture);
 if(out.startsWith(repoRoot+path.sep))throw Error('Write captured fights outside the repository');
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
  fightSaves[key]={foes:foes.length,names:[...new Set(foes.map(e=>e.name))],range:Math.round(Math.min(...foes.map(e=>dist(e.pos,flight.pos)))),pilot:JSON.parse(localStorage.getItem(slotKey('classic')))};
 }
 {const update=updateLocalWorld;updateLocalWorld=function(...args){keepFight();return update.apply(this,args)}}`);
 const body=walkthroughSource().body,mark='if(++guard>300)';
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
 if(pilot.slot!=='classic'||m?.source!=='story')throw Error('Expected a story save in flight: '+file);
 saves[[m.index+'.'+m.step,m.expeditionState?.leg,m.expeditionState?.phase,path.basename(file,'.json')].filter(Boolean).join(' ')]={pilot};
}
function fly(key,i){
 const {run}=manualGame({storage:new Map([['sirius.pilot.3.classic',JSON.stringify(saves[key].pilot)]]),startFree:false});
 return {fight:key,run:i,...JSON.parse(run(phaseCode+`
  mountViewer=renderPortVista=()=>{};ui.querySelector=()=>null;
  Math.random=seeded('story ${i}');startPilot('classic');renderer.cam=null;
  const fit=expectedCombatFit({mission:true});${values.starter?starterCode:`fitBenchmark(fit,'${values.bank}');`}shieldHitPause=${Number(values.pause)};
  p.hull=maxHull();p.shield=maxShield();flight.energy=100;
  const begin=fightKey(),opening=fightFoes(5000),pilot=manualPilot('${i}',${JSON.stringify({...pilotGrades[values.pilot],decoys:values.decoys})},${hz});
  let quiet=0;
  while(mode==='flight'&&p.hull>0&&fightKey()===begin&&quiet<4&&pilot.stats.seconds<${limit}){
   pilot.fly();quiet=fightFoes(5000).length?0:quiet+1/${hz};
  }
  const s=pilot.stats,lost=mode==='dead'||p.hull<=0||!p.mission;
  JSON.stringify({begin,end:fightKey(),mode,foes:opening.length,killed:opening.filter(e=>e.dead).length,left:fightFoes(5000).length,
   outcome:lost?'lost':mode!=='flight'||fightKey()!==begin||quiet>=4?'won':'timeout',seconds:s.seconds,shield:100*s.lowShield/maxShield(),hull:100*p.hull/maxHull(),ship:ship().name,
   cut:100*s.cuts/Math.max(1,s.firing),decoys:s.decoys,longestCut:s.longestCut,energy:s.lowEnergy,shots:s.shots,hit:100*s.hits/Math.max(1,s.shots),missed:100*s.dry/Math.max(1,s.spells)})`,600000))};
}
if(!values.json)console.log(summaryHeader);
for(const key of Object.keys(saves).filter(k=>!values.only||k.startsWith(values.only+' '))){
 const rows=Array.from({length:runs},(_,i)=>fly(key,i+Number(values.first)));
 if(values.json)for(const row of rows)console.log(JSON.stringify(row));else console.log(summarize(key,rows));
}
