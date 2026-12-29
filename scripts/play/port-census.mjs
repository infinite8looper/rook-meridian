#!/usr/bin/env node
// Staged inspection of free-flight ports. Pair with survey-arrivals.mjs
// (real transit handlers and reloads) and the Chrome approach tours.
import {game} from './seed-chapter.mjs';
import {setImmediate} from 'node:timers/promises';
import {readFileSync} from 'node:fs';

const save=process.argv.indexOf('--pilot');
const pilot=save<0?null:JSON.parse(readFileSync(process.argv[save+1],'utf8')).pilot;
if(save>=0&&(!pilot||pilot.mission||pilot.chapter!==13))throw Error('Use a completed campaign pilot with no active contract');
const systems=game().run('[...new Set([...Object.keys(builtGateCharts),...Object.keys(jumpHoleCharts)])].sort()');
const totals={systems:0,ports:0,restricted:0,hostile:0,markets:0,offers:0,contracts:0,postings:0,wrecks:0,errors:0};
for(const system of systems){
 const {run,context}=game();
 context.censusPilot=pilot&&structuredClone(pilot);
 context.destination=system;
 const row=JSON.parse(run(`(()=>{
  if(censusPilot)p=censusPilot;
  mountViewer=renderWorld=renderPortVista=overlayFlight=resizeOverlay=()=>{};
  Math.random=seeded('quays '+destination);
  arrive(destination);
  if(p.system!==destination)throw Error('Wrong arrival in '+destination);
  const ports=world.filter(e=>!e.dead&&isChartPort(e)&&!e.gasGiant&&!e.uninhabited&&!e.mission);
  const report={system:p.system,slot:p.slot,ports:[],wrecks:world.filter(e=>e.kind==='wreck').length,
    factions:[...new Set(world.map(e=>e.faction).filter(Boolean))].sort(),errors:[]};
  const route=ports.map(e=>({name:e.name,hostile:isHostile(e),allowed:dockingAllowed(e),charted:chartContactVisible(e),faction:portOwner(e)}));
  for(const stop of route){
   report.ports.push(stop);
   if(!stop.allowed)continue;
   try{
    // Inspect the same menus a visitor sees. No job is accepted, and
    // a missing local commodity special or mission is not an error.
    p.port=stop.name;
    for(const tab of ['concourse','dispatch','market','ships','outfit','bar','news']){
     stationPage(tab);
     if(!ui.innerHTML?.trim()||/\\b(?:NaN|undefined)\\b/.test(ui.innerHTML)){
      const bad=ui.innerHTML?.match(/.{0,40}\\b(?:NaN|undefined)\\b.{0,40}/)?.[0];
      report.errors.push([stop.name,tab,bad||'empty']);
     }
    }
    const stock=dealerStock('goods');
    stop.goods=stock.length;
    for(const index of stock){
     const good=U.goods[index],price=quoteAt(good);
     if(![price.buy,price.sell].every(v=>Number.isFinite(v)&&v>0))
      report.errors.push([stop.name,good.name,price]);
    }
    const board=jobs();
    stop.contracts=board.length;
    stop.postings=terminalJobs().length;
    for(const job of board)if(!job.steps?.length||!(job.reward>0))
     report.errors.push([stop.name,job.title,'check order and fee']);
   }catch(error){report.errors.push([stop.name,String(error),error.stack?.split('\\n')[1]])}
  }
  return JSON.stringify(report);
 })()`));
 console.log(JSON.stringify(row));
 totals.systems++;totals.wrecks+=row.wrecks;totals.errors+=row.errors.length;
 for(const p of row.ports){
  if(p.hostile)totals.hostile++;
  if(!p.allowed){totals.restricted++;continue}
  totals.ports++;totals.offers+=p.goods||0;
  if(p.goods)totals.markets++;
  totals.contracts+=p.contracts||0;totals.postings+=p.postings||0;
 }
 await setImmediate();
}
console.error(totals);
if(totals.errors||totals.systems<47||totals.ports<158||!totals.offers)process.exitCode=1;
