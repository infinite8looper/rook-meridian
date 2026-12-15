// Seed one difficult return flight, then fly it in the game simulation.
// The four pilot files are for review. The arrival animation is skipped.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const folder=process.argv[2];
if(!folder)throw Error('Supply a fresh output directory for the four pilots.');
mkdirSync(folder,{recursive:true});
const {run}=game(),tick=s=>run(s,90000);
tick("mountViewer=()=>{};renderPortVista=()=>{};const act=doAction");
function capture(name){
 tick('save()');
 const pilot=JSON.parse(tick("localStorage.getItem(slotKey(p.slot))"));
 writeFileSync(join(folder,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}),{flag:'wx'});
}
// Set the generator to 0.2% remaining so the first real cloud pulse trips it.
tick(`p=newPilot('free');p.system='New York';p.port='Manhattan';p.credits=12000;p.rank=40;p.rep[portOwner(p.port)]=90;
 stationPage('outfit');act('armtab:hardware');act('hardwaresection:shield');
 act('unmountshield:graviton-1-light');act('hardware:shield/graviton-2-light');p.shield=maxShield();
 arrive('Sigma-19');flight.pos=veil19Point([5711,0,-21000]);flight.vel=[0,0,0];flight.throttle=flight.speed=0;
 const berth=()=>laneRoutePort("Luxury Liner Laniakea");
 wearPilotShield(.998);const stats=()=>JSON.stringify([mode,Math.round(simTime),p.hull,p.shield,fittedShieldCase()?.wear,Math.round(dist(flight.pos,berth().pos)),p.credits,p.port]);`);
console.log('mode, elapsed seconds, hull, field charge, case wear, metres to liner, credits, port');
console.log(tick('stats()'));
capture('before');
tick("act('slot:free');act('map');act('lanedock:'+berth().id)");
assert.ok(tick('flight.auto'));
for(let i=0;i<21;i++){
 tick("for(let j=0;j<"+(i===0?250:1200)+"&&mode==='flight';j++){gameClock+=1/120;updateFlight(1/120)}");
 console.log(tick("stats()"));
 if(i===0){capture('restart');tick("act('slot:free')");assert.ok(tick("shieldCaseOffline()&&!maxShield()&&flight.auto"))}
 if(tick("mode==='approach'"))tick("finishApproach()");
 if(tick("mode!=='flight'||p.port"))break;
}
assert.ok(tick("mode==='station'&&p.port==='Luxury Liner Laniakea'&&p.shield===0"));
capture('dock');
tick("act('service');const fee=shieldRepairCost(fittedShieldCase()),cash=p.credits;act('shieldcase:repair/1');act('slot:free')");
console.log(tick('stats()'));
assert.ok(tick("p.credits===cash-fee&&fee===516&&p.shield===maxShield()&&p.shield>0&&fittedShieldCase().wear===0"));
capture('fixed');
tick("act('slot:free');act('service')");
assert.ok(tick("!shieldCaseOffline()&&p.credits===9764&&p.shield===maxShield()"));
