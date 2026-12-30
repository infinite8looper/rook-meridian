// Fly to each story step in the shipped flight code, follow whatever the order
// plate says, and record what happens. Used by tests/task-census-*.test.mjs.
// Print every row:  node scripts/play/task-census.mjs [classic|register]
import {pathToFileURL} from 'node:url';
import {game} from './seed-chapter.mjs';

// The mission versions startMission writes for a new pilot in each chapter.
const versions=[{foundryRevision:6},{ashbyRevision:9},{willardRevision:3},{departureRevision:2},{quillRevision:1},{wagerRevision:4},
 {krellRevision:3},{yardRevision:1},{archRevision:1},{kesselRevision:1},{rescueRevision:1},{lairRevision:1},
 {evacRevision:2,sphereRevision:1,orbitChart:1}];

export function pilot(){
 const {run,context,updateFlightHud}=game({startFree:false});context.refreshHud=updateFlightHud;
 run(`var notices=[];notify=t=>{notices.push(String(t))};
  var chapters=${JSON.stringify(versions)};
  var fly=(slot,chapter,step,ticks)=>{
   const story=allStory()[chapter],sys=story.steps[step].system||story.system;
   p=newPilot(slot);Math.random=seeded(slot+chapter+'/'+step);
   Object.assign(p,{chapter,system:sys,port:null,juniperSurvey:chapter>10?1:undefined,
    mission:{source:'story',index:chapter,step,n:0,system:sys,...(slot==='classic'?chapters[chapter]:{})}});
   if(slot==='classic'&&chapter===12){
    Object.assign(p,{folioAwake:true,cellCustody:'Rook'});
    // The lighter launches from the pad, where the crew chart Night Ferry's bay.
    if(step===3){p.juniperFerryChart=1;p.mission.liftChart=1}
    stationFerry(sys);
   }
   // Ward hands over the gate code in the bar, before the wing launches.
   if(slot==='classic'&&chapter===1&&step)p.ashbyClearance=true;
   // Kestrel Four is the pilot rescued on the step before.
   const rescued=story.steps[step].kind==='statement';
   if(rescued)p.mission.step--;
   spawnLocal();enterFlight();updateFlight(.05);
   if(rescued){for(const e of world.filter(e=>e.mission&&isHostile(e)))hurt(e,1e5);for(let i=0;i<600&&p.mission.step<step;i++)updateFlight(.1)}
   return follow({id:slot[0]+(chapter+1)+'/'+(step+1),kind:story.steps[step].kind},ticks);
  };
  var follow=(row,ticks)=>{
   Object.assign(row,{trail:[],problems:[],lines:{}});
   const read=()=>{
    if(mode!=='flight')return null;
    refreshHud();if(flightBroadcastName()){row.scene=flightBroadcastName();return null}
    const t=currentTask();
    if(t)row.lines[JSON.stringify([t.goal,t.state,t.action,t.progress||'']).replace(/[0-9]/g,'8')]=1;
    if(!t)row.problems.push('no task');
    else if(t.unresolved)row.problems.push('no control or contact');
    else if(!t.goal)row.problems.push('no goal');
    // A pilot docks at a port or a ship, never at a gate, a hole, a lane or an order.
    else if(/^Dock (with|at)$/.test(t.action.verb)&&(/^(Enter|Take|Dock|Follow|Reach) /.test(t.action.object)||/\\b(jump gate|hole|passage|lane|relay)$/.test(t.action.object)))row.problems.push('odd wording: '+t.action.verb+' '+t.action.object);
    else if(t.action.command==='map'&&p.system===p.mission?.system)row.problems.push('sent to the map in the right system');
    else if(t.state==='act'&&!taskControl(t.action,'keyboard')?.press)row.problems.push('no control for '+t.action.verb);
    return t;
   };
   const sign=t=>JSON.stringify([mode,p.system,focusId,flight.auto,flight.autoMode,!!flight.sequence,!!transit,!!warp,t&&[t.state,t.action.verb,t.action.command]]);
   let seen=new Set();
   for(let turn=0;turn<5;turn++){
    const t=read();if(!t)break;
    const control=taskControl(t.action,'keyboard'),said=t.action.verb+' '+t.action.object+(control?' ['+control.cap+']':'');
    row.trail.push(said);if(!row.goal){row.goal=t.goal;row.first=said;row.state=t.state}
    if(t.state!=='act'||!control)break;
    if(seen.has(said)){row.problems.push('asked twice: '+said);break}
    seen.add(said);
    const before=sign(t);notices=[];doAction(control.press);
    if(mode==='flight'&&sign(read())===before){row.problems.push('nothing happened: '+said+' · '+notices.join(' / '));break}
   }
   for(let i=0;i<ticks&&mode==='flight'&&!row.problems.length;i++){updateFlight(.1);read()}
   row.problems=[...new Set(row.problems)];row.lines=Object.keys(row.lines);
   return JSON.stringify(row);
  };
  // One posted contract of every kind, launched from the port that posted it.
  var contracts=[],findContracts=()=>{
   const seen=new Set();
   for(const system of ['New York','California','New London','New Tokyo']){
    p=newPilot('free');p.system=system;spawnLocal();
    const ports=world.filter(e=>['planet','station'].includes(e.kind)).slice(0,6).map(e=>e.name);
    for(const port of ports)for(let seed=0;seed<4;seed++){
     p.port=port;boardSeed=seed;
     for(const def of jobs()){const kind=def.steps.map(s=>s.kind).join('+');if(!seen.has(kind)){seen.add(kind);contracts.push({system,port,def})}}
    }
   }
   return contracts.length;
  };
  var flyContract=(n,ticks)=>{
   const {system,port,def}=contracts[n];p=newPilot('free');Object.assign(p,{system,port,rank:20,credits:1e6});spawnLocal();
   startMission('job',0,def);if(!p.mission)throw Error('contract refused: '+notices.at(-1));p.port=null;spawnLocal();enterFlight();updateFlight(.05);
   return follow({id:def.title,kind:def.steps.map(s=>s.kind).join('+')},ticks);
  };`);
 return run;
}
export function contractCensus(ticks=20){
 const run=pilot(),rows=[],count=run('findContracts()');
 for(let n=0;n<count;n++)try{rows.push(JSON.parse(run(`flyContract(${n},${ticks})`)))}
  catch(e){rows.push({id:run(`contracts[${n}].def.title`),trail:[],problems:['staging failed: '+e.stack.split('\n').slice(0,6).join(' ')]})}
 return rows;
}
// The opening of 7.10 never reaches the patrol at the hole, so stage its three
// orders: contacts ahead, the fight, and the crossing once the wing is gone.
export function coastPatrolCensus(ticks=12){
 const stage=(id,setup)=>{
  const run=pilot();run("p=newPilot('classic');fly('classic',6,9,0)");
  run(`{const s=expeditionState(),r=s.coastGuide,hole=krellPortal(),near=()=>{
   flight.pos=V.add(hole.pos,V.mul(V.unit(V.sub(laneRoutePort('Cali Base').pos,hole.pos)),3900));flight.vel=[0,0,0];manualFlight();
   for(const e of expeditionShips())if(!e.expeditionFoe)e.pos=V.add(flight.pos,[60,20,60])};
   r.course=r.called=true;r.calls=[];r.heard=['guide','coastTable','coastLead'];near();updateCoastDeparture(s);${setup}}`);
  return JSON.parse(run(`follow({id:'c7/10 ${id}',kind:'expedition'},${ticks})`));
 };
 const report="r.calls=[];r.heard.push('callBack','coastAnswer');updateCoastDeparture(s);";
 return [stage('contacts',''),stage('fight',report+"for(const e of expeditionHostiles())e.cloak=0;"),
  stage('clear',report+"for(const e of expeditionHostiles().slice())hurt(e,1e5);updateCoastDeparture(s);")];
}
export function census(slot,{from=0,to=99,ticks=12}={}){
 const run=pilot();
 const sizes=JSON.parse(run(`p=newPilot('${slot}');JSON.stringify(allStory().map(d=>d.steps.length))`)),rows=[];
 sizes.forEach((count,chapter)=>{
  if(chapter<from||chapter>=to)return;
  for(let step=0;step<count;step++){
   let row;try{row=JSON.parse(run(`fly('${slot}',${chapter},${step},${ticks})`))}
   catch(e){row={id:slot[0]+(chapter+1)+'/'+(step+1),trail:[],problems:['staging failed: '+e.message+' '+(e.stack.split('\n').find(l=>/src\//.test(l))||'')]}}
   rows.push(row);
  }
 });
 return rows;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 for(const slot of process.argv[2]?[process.argv[2]]:['classic','register','contracts'])
  for(const row of slot==='contracts'?contractCensus():census(slot))console.log([row.id,row.kind,row.goal||row.scene,row.trail.join(' > '),row.problems.length?'PROBLEM '+row.problems.join('; '):''].join(' | '));
