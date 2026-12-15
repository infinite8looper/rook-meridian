// Drive every charted direction through the tunnel and reload the receiving pilot.
// Optional --jsonl emits one record per departure for route-specific flight checks.
import assert from 'node:assert/strict';
import {game} from './seed-chapter.mjs';
import {setImmediate} from 'node:timers/promises';
const rows=game().run(`[
 ...Object.entries(builtGateCharts).flatMap(([from,exits])=>exits.map(([dest,id])=>({from,dest,id,kind:'gate'}))),
 ...Object.entries(jumpHoleCharts).flatMap(([from,exits])=>exits.map(({destination:dest,nickname:id})=>({from,dest,id,kind:'hole'})))
]`);
const ids=new Map(rows.map(row=>[row.id,row])),seen=new Set(),systems=new Set();
assert.equal(ids.size,rows.length);
let occupied=0,hostile=0,withoutPort=0;
for(const row of rows){
 const {run}=game();
 try{
 const info=run(`mountViewer=renderWorld=renderPortVista=overlayFlight=resizeOverlay=()=>{};
 const item=${JSON.stringify(row)};
 Math.random=seeded('watch');
 arrive(item.from);
 const mouth=world.find(e=>e.builtGate?.id===item.id||e.holeChart?.nickname===item.id);
 if(!mouth)throw Error('No departure');
 flight.pos=V.add(mouth.pos,[0,0,10]);transitStart(mouth);
 for(let i=0;transit&&transit.passagePhase!=='in'&&i<8;i++)updateTransit(transit.duration-transit.age);
 if(transit?.passagePhase!=='in'||p.system!==item.dest)throw Error('Missed arrival '+p.system);
 updateTransit(1.65);
 const report=watchReport(passageObservation(transit.e));
 const order=exitPortOptions(transit.end)[0];
 const gateTag=transit.e.builtGate?.id||transit.e.holeChart?.nickname;
 const fromEntry=()=>passageObservation(mouth,item.from);
 const reportOK=()=>Array.isArray(report)&&receivingObservation(fromEntry())===passageObservation(transit.e);
 if(!reportOK())throw Error('Missed departure link');
 const before=JSON.stringify(report);
 save();doAction('slot:'+p.slot);
 JSON.stringify({gateTag,r:report?.map(e=>[e.faction,e.count,e.hostile]),port:order?.port.name,restored:reportOK()&&before===JSON.stringify(watchReport(passageObservation(transit?.e)))})`);
 const result=JSON.parse(info),reverse=ids.get(result.gateTag);
 assert.equal(result.restored,true);
 assert.equal(reverse?.from,row.dest);
 assert.equal(reverse?.dest,row.from);
 assert.equal(reverse?.kind,row.kind);
 assert.ok(!seen.has(result.gateTag),'Shared receiving mouth '+result.gateTag);
 seen.add(result.gateTag);
 systems.add(row.dest);
 if(result.r.length)occupied++;
 if(result.r.some(([, ,n])=>n))hostile++;
 if(!result.port)withoutPort++;
 if(process.argv.includes('--jsonl'))console.log(JSON.stringify({...row,...result}));
 }catch(error){throw Error(row.id+' · '+error.message,{cause:error})}
 await setImmediate();
}
assert.ok(seen.size>=220&&systems.size>=47,'Missing chart coverage');
console.error({passages:seen.size,systems:systems.size,occupied,hostile,withoutPort});
