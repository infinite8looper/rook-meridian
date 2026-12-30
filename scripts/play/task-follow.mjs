// A pilot who knows nothing but the order plate: reads it, does exactly what it
// says, and reads it again. A step he cannot finish has unclear orders.
// Weapons land without aim and hits on Rook are ignored, so only the orders are
// on trial. Long autopilot legs are shortened. Used by tests/task-follow.test.mjs.
//   node scripts/play/task-follow.mjs classic|register|jobs [from] [to]
import {pathToFileURL} from 'node:url';
import {pilot} from './task-census.mjs';

const source=`mountViewer=()=>{};takeHit=()=>{};
var shortenLeg=()=>{
 const e=getE(flight.auto);if(!e||transit||warp||flight.sequence||!['goto','dock','use'].includes(flight.autoMode))return;
 const room=3500+(e.r||0),far=dist(e.pos,flight.pos);
 if(far<room+1000||Array.isArray(e.vel)&&V.len(e.vel))return;
 const at=V.add(e.pos,V.mul(V.unit(V.sub(flight.pos,e.pos)),room)),moved=V.sub(at,flight.pos);
 for(const w of world)if(!w.dead&&!isHostile(w)&&w.vel&&dist(w.pos,flight.pos)<2500&&(w.expeditionRole||w.mission||w.kind==='escort'))w.pos=V.add(w.pos,moved);
 flight.pos=at;
};
// Guns first, as a real shot at her deck would land.
var shoot=e=>{
 const mount=e.gunDeck&&gunDeckStage(e)&&deckGunMounts(e).find(m=>m.key===e.trackedGun);
 if(mount){if(e.gunsInView!==false)hitNpcFitting(e,mount,npcFittingStrength(mount)*.12+20,e.pos,true)}
 else hurt(e,(e.maxHealth||e.hull||300)*.12+20);
};
var obey=(seconds,patience)=>{
 const D=x=>DisplayNames.text(x||''),log=[],start=p.mission?.step,index=p.mission?.source+p.mission?.index;
 let last='',since=0,clock=0,pressed=-9,end='time',chased=null,nearest=0;
 for(let i=0;i<seconds*10;i++){
  if(!p.mission||p.mission.step!==start||p.mission.source+p.mission.index!==index){end='done';break}
  if(mode==='cine'){advanceScene(true);continue}
  if(mode==='approach'){finishApproach();continue}
  if(mode!=='flight'){end=mode+' '+(page||'');break}
  if(i%5===0){
   refreshHud();
   if(flightBroadcastName()){for(let k=0;k<5;k++)updateFlight(.1);clock+=.5;continue}
   const t=currentTask(),control=t&&taskControl(t.action,'keyboard'),press=control?.press;
   const line=t?[D(t.goal),'('+t.state+')',D([t.action.verb,t.action.object].filter(Boolean).join(' ')),'['+(control?.cap||'')+']'].join(' '):'NO TASK';
   if(line.replace(/[0-9][0-9.,]*/g,'8')!==last.replace(/[0-9][0-9.,]*/g,'8')){log.push(clock.toFixed(0)+' s '+line+' · '+D(t?.progress)+' | '+D(flight.order?.hint));since=clock;pressed=-9}
   last=line;
   // A long chase or lane is progress while the distance falls.
   const lead=getE(flight.auto),gap=lead?dist(lead.pos,flight.pos):0;
   if(lead&&(lead.id!==chased||gap<nearest-400)){chased=lead.id;nearest=gap;since=clock}
   if(clock-since>patience){end='stuck on '+line;break}
   keys.clear();
   if(press&&t.state!=='wait'&&t.state!=='idle'){
    if(press==='flighthold:KeyJ'){const e=target();if(e&&isHostile(e)&&dist(e.pos,flight.pos)<=gun().range*1.1)shoot(e);else if(e?.disposalCase!=null)damageDisposalCase(e,400,true)}
    else if(press.startsWith('flighthold'))keys.add(press.split(':')[1]);
    else if(clock-pressed>6){doAction(press);pressed=clock}
   }
   // Races are steered by hand toward the marked gate.
   if(/ through$/.test(t?.action.verb||'')&&obj()){const d=V.unit(V.sub(obj().pos,flight.pos));flight.yaw=Math.atan2(d[0],d[2]);flight.pitch=Math.asin(d[1])}
  }
  if(i%10===0&&mode==='flight')shortenLeg();
  updateFlight(.1);clock+=.1;
 }
 keys.clear();
 return JSON.stringify({end,seconds:Math.round(clock),log});
};`;
export function follower(){const run=pilot();run(source);return run}
// Each leg of one posted contract, up to the landing that pays for it.
export function followContract(run,n,{seconds=700,patience=120}={}){
 const title=run(`{const {system,port,def}=contracts[${n}];p=newPilot('free');Object.assign(p,{system,port,rank:20,credits:1e6});spawnLocal();
  startMission('job',0,def);p.port=null;spawnLocal();enterFlight();updateFlight(.05)}contracts[${n}].def.title`),rows=[];
 do rows.push({id:title+' '+(rows.length+1),...JSON.parse(run(`obey(${seconds},${patience})`,600000))});
 while(rows.at(-1).end==='done'&&run('!!p.mission')&&rows.length<9);
 return rows;
}
// The longest escort and autopilot legs in the story hold one correct order for
// up to 285 seconds.
export function followStory(run,slot,chapter,step,{seconds=900,patience=320}={}){
 run(`p=newPilot('${slot}');fly('${slot}',${chapter},${step},0);
  // Signing on opens the apron scene. A seeded step skips the signature.
  if(step()?.briefing==='departure')p.mission.departure??={room:'ledger',line:0}`);
 return {id:slot[0]+(chapter+1)+'/'+(step+1),...JSON.parse(run(`obey(${seconds},${patience})`,600000))};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [,,what='register',from='1',to='99']=process.argv,run=follower();
 const print=row=>console.log('## '+row.id+' · '+row.end+' · '+row.seconds+' s\n  '+row.log.join('\n  '));
 if(what==='jobs')for(let n=from-1,all=run('findContracts()');n<Math.min(all,to);n++)followContract(run,n).forEach(print);
 else{
  const sizes=JSON.parse(run(`p=newPilot('${what}');JSON.stringify(allStory().map(d=>d.steps.length))`));
  for(let c=from-1;c<Math.min(sizes.length,to);c++)for(let s=0;s<sizes[c];s++)try{print(followStory(run,what,c,s))}catch(e){console.log('## '+what[0]+(c+1)+'/'+(s+1)+' · staging failed · '+e.message)}
 }
}
