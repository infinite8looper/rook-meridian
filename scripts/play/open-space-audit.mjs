#!/usr/bin/env node
// node scripts/play/open-space-audit.mjs --from /path/to/after-watch-keep.json > /tmp/open-space.md
// Use each pilot independently at every destination. Never add an audit visit
// to the next probe's prior discoveries or mutate the portable pilot on disk.
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { game } from './seed-chapter.mjs';

const { values: { from } } = parseArgs({ options:{ from:{type:'string'} } });
if(!from)throw Error('Supply --from with a completed Hollow Choir pilot export');
const save=JSON.parse(readFileSync(from,'utf8'));
const pilot=save.pilot??save;
if(pilot.slot!=='classic'||pilot.chapter!==13||!pilot.pardonGranted||pilot.mission)
 throw Error('Expected a pardoned campaign pilot between jobs');
const storage=new Map([['sirius.pilot.3.classic',JSON.stringify(pilot)]]);
const registry=game({storage:new Map(storage),startFree:false}).run;
if(!registry("validPilotRecord(readStore(slotKey('classic'),null))"))throw Error('Invalid pilot export');
const names=JSON.parse(registry('JSON.stringify(systems.map(s=>s.name))'));
const home=registry('DisplayNames.text(homeSys)');

// This function runs inside the game VM. A commodity must be listed for sale
// with a positive quote. The dealer's buyback drawer is not regular stock.
function readSystem(name){
 const display=s=>DisplayNames.text(s);
 arrive(name);
 const live=world.filter(e=>!e.dead);
 const passages=live.filter(e=>['gate','hole'].includes(e.kind)&&e.destination&&e.destination!==p.system)
  .map(e=>({to:display(e.destination),kind:e.kind,blocked:!!concordGateRestriction(e)}));
 let sample;
 const ports=live.filter(e=>!e.uninhabited&&!e.gasGiant&&(isChartPort(e)||guildMoor(e)||fieldGasRefinery(e))).map(e=>{
  const port=campaignPortRecords().find(o=>o.name===e.name)||e.name;
  const stock=Regions.dealer(sys(),port).goods.filter(i=>U.goods[i]&&quoteAt(U.goods[i],sys(),port).buy>0);
  const open=dockingAllowed(e);
  if(open)for(const i of stock){
   const good=U.goods[i];
   if(PERISHABLE_SECONDS[good.name]||['Artifacts','Cardamine'].includes(good.name))continue;
   const buy=quoteAt(good,sys(),port).buy,sell=quoteAt(good,systemByName(homeSys),'Manhattan').sell;
   if(sell-buy>(sample?.margin??0))sample={port:display(e.name),item:display(good.name),buy,sell,margin:sell-buy};
  }
  const owner=portOwner(e),standing=factionStanding(owner);
  // Counterfactual only. Retain ship, crimes, mission restrictions and every
  // other faction's standing, then restore this owner's exact inherited state.
  let neutral=false;
  if(!open&&factionDisposition(standing)==='Hostile'){
   const saved=p.rep;
   try{p.rep={...saved,[owner]:0};neutral=dockingAllowed(e)}
   finally{p.rep=saved}
  }
  return {name:display(e.name),owner:display(owner),stock,open,standing,neutral};
 });
 const wrecks=live.filter(e=>e.kind==='wreck'&&discoveryContact(e));
 const contacts=live.filter(e=>isFlightVessel(e)&&!guildMoor(e)&&!fieldGasRefinery(e)&&!e.foundryWreck);
 return {name:display(name),passages,ports,sample,ship:display(ship().name),
  wrecks:wrecks.length,unknown:wrecks.filter(e=>!locationKnown(e)).length,
  traffic:contacts.length,patrols:activePatrolRoutes()?.length||0,
  hazards:[...new Set(hazardZones.map(z=>z.kind))].sort()};
}
function inspect(name,classic){
 const {run}=game({startFree:false,storage:classic?new Map(storage):new Map()});
 // Keep the observed arrival population reproducible. No gameplay clocks,
 // contacts, permissions or voyage outcomes are supplied by the audit.
 run(`let auditSeed=1701;Math.random=()=>((auditSeed=Math.imul(auditSeed,1664525)+1013904223>>>0)/4294967296);
  mountViewer=()=>{};startPilot('${classic?'classic':'free'}')`);
 return JSON.parse(run(`JSON.stringify((${readSystem})(${JSON.stringify(name)}))`));
}
const sectors=names.map(name=>({visited:pilot.visited.includes(name),story:inspect(name,true),free:inspect(name,false)}));
const network=slot=>{
 const rows=new Map(sectors.map(row=>[row[slot].name,row[slot].passages]));
 if(rows.size!==names.length||!rows.has(home))throw Error('Ambiguous system display name');
 const graph=new Map(),reverse=new Map();
 for(const name of rows.keys()){graph.set(name,[]);reverse.set(name,[])}
 for(const [name,routes] of rows)for(const {to,blocked} of routes){
  if(!rows.has(to))throw Error('Unknown passage destination '+to+' from '+name);
  if(blocked)continue;
  graph.get(name).push(to);reverse.get(to).push(name);
 }
 const distances=edges=>{
  const d=new Map([[home,0]]);
  for(const [name,n] of d)for(const next of edges.get(name))if(!d.has(next))d.set(next,n+1);
  return d;
 };
 const out=distances(graph),back=distances(reverse);
 return name=>(out.get(name)??'×')+'/'+(back.get(name)??'×');
};
const storyHops=network('story'),freeHops=network('free');
const combine=(a,b)=>a===b?String(a):a+' → '+b;
const compare=(s,fn)=>combine(fn(s.story),fn(s.free));
function group(labels){
 const counts=new Map();
 for(const name of labels)counts.set(name,(counts.get(name)||0)+1);
 return [...counts].sort(([a],[b])=>a.localeCompare(b,'en')).map(([name,n])=>n===1?name:name+' ×'+n).join(', ')||'—';
}
const exits=s=>group(s.passages.map(r=>(r.blocked?'× ':'')+(r.kind==='hole'?'○ ':'')+r.to));
const markets=s=>s.ports.filter(p=>p.open).length+'/'+s.ports.length+' · '+new Set(s.ports.flatMap(p=>p.stock)).size;
const owners=s=>group([...new Set(s.ports.map(p=>p.owner))]);
const unvisited=sectors.filter(s=>!s.visited);
const report=[
 '# Open space after Hearth','',
 'This campaign pilot has yet to visit '+unvisited.length+' of '+sectors.length+' systems. Recorded visits can include detours. Other pilots may have taken different routes.','',
 'Each probe starts a fresh in-memory copy of the saved campaign or Free Flight and calls the game’s arrival handler directly. No passages were flown, docking requests made or cargo traded. Counts use the campaign first, followed by Free Flight after an arrow when they differ.','',
 '- Hops give the shortest outward and return counts from Hearth in '+home+'. A cross means no path. The graph uses physical exits without a campaign restriction, including undiscovered holes. A circle marks a hole. Routes do not imply chart knowledge or working approaches.',
 '- Ports give eligible berths / total and distinct goods across all regular stocks including restricted berths. The game checks eligibility for the '+sectors[0].story.ship+' and the '+sectors[0].free.ship+' at arrival. Clearance still depends on the approach.',
 '- Wrecks show unknown / discoverable. Traffic shows flight contacts at one seeded arrival / active patrol routes. Zero does not rule out later encounters. Hazards are zone types registered at arrival.',''
];
for(const [heading,rows] of [['Still to visit',unvisited],['Already visited',sectors.filter(s=>s.visited)]]){
 report.push('## '+heading,'','| System | Hops | Exits | Ports · goods | Operators | Wrecks | Traffic | Hazards |',
  '|---|---|---|---|---|---|---|---|');
 for(const s of rows){
  const name=s.story.name;
  report.push('| '+[name,combine(storyHops(name),freeHops(name)),compare(s,exits),compare(s,markets),compare(s,owners),
   compare(s,r=>r.unknown+'/'+r.wrecks),compare(s,r=>r.traffic+'/'+r.patrols),compare(s,r=>r.hazards.join(', ')||'—')].join(' | ')+' |');
 }
 report.push('');
}
report.push('## Cargo to try on the way home','',
 'For each unvisited system with a positive spread, compare one eligible campaign berth’s asking price with the bid at Hearth. These are unit quotes before travel costs. The check omits perishable goods, artifacts and Cardamine. Confirm stock and clearance on arrival.','',
 '| System | Seller | Commodity | Buy | Hearth bid |','|---|---|---|---:|---:|');
for(const {story} of unvisited){
 const a=story.sample;
 if(a)report.push('| '+[story.name,a.port,a.item,a.buy,a.sell].join(' | ')+' |');
}
report.push('','## Flight checks','',
 'For each pilot refused everywhere, the audit retries each berth at neutral standing with just its operator. The numbers below are the pilot’s actual standings. A successful retry identifies a reputation barrier. This temporary change in memory does not count as a landing or affect the tables above.','');
for(const s of sectors){
 const name=s.story.name,issues=[];
 if([storyHops(name),freeHops(name)].some(h=>h.includes('×')))issues.push('verify missing connection');
 if(exits(s.story)!==exits(s.free))issues.push('compare different exit lists');
 const denied=[s.story,s.free].filter(r=>!r.ports.some(p=>p.open));
 if(denied.length)issues.push('no eligible berth for '+(denied.length===2?'either pilot':denied[0].ship));
 for(const r of denied){
  const neutral=r.ports.filter(p=>p.neutral);
  if(neutral.length)issues.push(r.ship+' gains access at neutral standing with '+group([...new Set(neutral.map(p=>p.owner+' ('+p.standing+')'))]));
  const closed=r.ports.filter(p=>!p.neutral);
  if(closed.length)issues.push(r.ship+' still refused at '+group(closed.map(p=>p.name)));
 }
 for(const [a,b] of [[s.story,s.free],[s.free,s.story]]){
  const extra=a.ports.filter(p=>!b.ports.some(q=>q.name===p.name));
  if(extra.length)issues.push('only '+a.ship+' sees '+group(extra.map(p=>p.name)));
 }
 const empty=s.story.ports.filter(p=>!p.stock.length);
 if(empty.length)issues.push('check empty stock at '+group(empty.map(p=>p.name)));
 if(!s.story.traffic&&!s.story.patrols)issues.push('look for traffic beyond the arrival point');
 if(issues.length)report.push('- **'+name+'** — '+issues.join(', ')+'.');
}
console.log(report.join('\n'));
