// Independent flight review pilots. Start from the regular local traffic
// and encounter roll. Turn the camera toward the caller before saving.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game,portableFormat} from './seed-chapter.mjs';

const folder=process.argv[2];
if(folder)mkdirSync(folder,{recursive:true});
for(const pirate of [false,true]){
 const {run}=game(),id=pirate?'raider':'patrol';
 run(`const pirate=${pirate};
  Math.random=()=>pirate ? .23 : .15;
  p.system=pirate?'New London':'New York';spawnLocal();enterFlight();
  flight.throttle=0;radio=null;
  if(pirate){
   p.rep.Junkers=0;p.cargo={Gold:5,Water:3};
   flight.pos=V.add(world[0].pos,[2700,160,130]);spawnClock=.01;
  }else p.cargo={Artifacts:3,Water:1};
  function fly(n){for(let i=0;i<n;i++)updateFlight(.05)}
  const caller=()=>flight.inspector,order=()=>p.policeWatch?.order;
  fly(pirate?23:86);`);
 assert.equal(run("order()?.phase"),'demand');
 if(pirate)assert.equal(run("Models.names[caller().model]"),'CSV');
 run(`const bearing=V.unit(V.sub(caller().pos,flight.pos));
  flight.yaw=Math.atan2(bearing[0],bearing[2]);flight.pitch=Math.asin(bearing[1])-.14;
  flight.roll=0;flight.direction=V.basis(flight.yaw,flight.pitch);
  const good=order().good,amount=order().count,initial=npcCargo(caller())[good]||0;
  const slot=order().slot,recipient=()=>world.find(e=>!e.dead&&cargoDemandSlot(e)===slot);
  const state=()=>JSON.stringify([order()?.tow,caller()?.pos,order()?.tow&&demandTowParcel(order())?.pos,p.cargo[good],npcCargo(recipient())[good]]);`);
 function record(label){
  const before=run("state()"),pilot=JSON.parse(run("save();localStorage.getItem(slotKey('free'))"));
  if(folder)writeFileSync(join(folder,id+'-'+label+'.json'),JSON.stringify({format:portableFormat,pilot})+'\n',{flag:'wx'});
  run("doAction('slot:free')");
  assert.equal(run('state()'),before);
  console.log(id,label,before);
  return pilot;
 }
 const call=record('call');
 run(`flight.yaw+=Math.PI;flight.pitch=-flight.pitch;
  flight.direction=V.basis(flight.yaw,flight.pitch);flight.cam=null;`);
 record('aft');
 run("doAction('flightcmd:rear')");
 assert.ok(run("lookingBack()&&V.dot(flight.direction[2],V.sub(caller().pos,flight.pos))<0"));
 run("localStorage.setItem(slotKey('free'),"+JSON.stringify(JSON.stringify(call))+");startPilot('free')");
 run(`doAction('police:mark');
  if(pirate){
   flight.engineKill=true;flight.vel=V.mul(flight.direction[0],-115);flight.speed=115;
  }
  doAction('police:drop');fly(1)`);
 assert.ok(run("order().tow&&order().tow.haul===null"));
 record('beam');
 assert.ok(run("target()===caller()"));
 run("for(let i=0;i<18&&order().tow.haul===null;i++)fly(1);fly(4)");
 assert.ok(run("demandHasParcel(demandTowParcel(order()))&&order().tow.haul>0"));
 record('haul');
 run("fly(18)");
 assert.ok(run("!order()&&!p.cargo[good]&&npcCargo(recipient())[good]===initial+amount"));
 record('clear');
 assert.ok(run("target()===recipient()&&recipient().demandReceipt.count===amount"));
 run("keyFlight('KeyO',{})");
 assert.ok(run("recipient().scanReport.cargo[good]===initial+amount"));
 record('scan');
 assert.ok(run("Object.values(p.notebook).some(v=>v.type==='vessel'&&v.demandReceipt?.count===amount&&validNotebookEntry(v))"));

 // Replay the same encounter from the call. No position changes or
 // artificial cooldown resets between refusal and leaving sensor range.
 run("localStorage.setItem(slotKey('free'),"+JSON.stringify(JSON.stringify(call))+");startPilot('free')");
 run(`Math.random=seeded('Inspection');doAction('police:mark');keyFlight('F8',{});
  const port=world.find(e=>['planet','station'].includes(e.kind)&&dockingAllowed(e));
  const pursuit=order()?.phase==='hostile'&&isHostile(recipient());
  adjustPilotThrottle(1);keys.add('Tab');
  let elapsed=0;
  for(;elapsed<1400&&order()&&mode==='flight';elapsed++){
   if(elapsed===75)keys.delete('Tab');
   if(elapsed>=75&&!flight.cruise&&!flight.charge&&p.cruiseDisabled<=0)keyFlight('KeyC',{});
   fly(1);
  }
  keys.delete('Tab');`);
 console.log(id,'escape',run("JSON.stringify([elapsed/20,mode,order()?.phase,dist(recipient().pos,flight.pos),p.hull])"));
 assert.ok(run("pursuit&&mode==='flight'&&!order()&&!isHostile(recipient())&&p.cargo[good]===amount&&checkDocking(port)"));
 run("save();startPilot('free')");
 assert.ok(run("!order()&&p.cargo[good]===amount&&!isHostile(recipient())"));
}
