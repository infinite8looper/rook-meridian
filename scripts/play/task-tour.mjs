// Stage one moment of each kind of flight and capture the order plate in the
// forward seat, the look-behind seat and the outside view.
//   node scripts/play-driver.mjs --scenario scripts/play/task-tour.mjs --output /tmp/tour
// TOUR=free,dock picks stops by name. SHIP=hauler or scout flies that cockpit.
// ROOK_PHONE=1 ROOK_TOUCH=1 with --width 667 --height 375 for the phone layout.
export const name='task-tour';
const story=(slot,chapter,step,then='')=>`(()=>{p=newPilot('${slot}');const d=allStory()[${chapter}],sys=d.steps[${step}].system||d.system;
 Object.assign(p,{chapter:${chapter},system:sys,port:null,mission:{source:'story',index:${chapter},step:${step},n:0,system:sys}});
 __hull();spawnLocal();enterFlight();${then}})()`;
const free=then=>`(()=>{p=newPilot('free');__hull();spawnLocal();enterFlight();${then}})()`;
const stops={
 free:[free('clearFlightTarget()'),1500],
 course:[free("const e=world.find(e=>e.kind==='gate');focusId=e.id"),1500],
 dock:[story('classic',0,5),1500],
 docking:[story('classic',0,5,"pilotCommand('dock')"),2500],
 escort:[story('classic',0,2),1500],
 fight:[story('register',1,1),1500],
 // Stage one homing round per camera. The interceptor loadout and its
 // choice of targets vary across runs. Keep the real flight HUD and seeker.
 missile:[story('register',1,1),300],
 // A target whose marker would fall under the overhead console.
 corner:[story('register',1,1),300],
 scan:[story('register',0,0),1500],
 salvage:[story('classic',1,4),1500],
 lane:[story('classic',4,1),1500],
 hold:[story('classic',9,3),1500],
 mining:[free("const e=world.filter(e=>e.kind==='rock'&&e.ore!==0).sort((a,b)=>dist(a.pos,flight.pos)-dist(b.pos,flight.pos))[0];focusId=e.id;flight.pos=V.add(e.pos,[0,0,-e.r-160]);flight.yaw=flight.pitch=0"),900],
 wreck:[free("const e=world.find(e=>e.kind==='wreck');if(e){focusId=e.id;flight.pos=V.add(e.pos,[0,0,-e.r-60]);flight.yaw=flight.pitch=0}"),900],
 hurt:[story('classic',0,5,"p.hull=maxHull()*.2;p.bots=2"),900],
 drained:[story('classic',0,5,"p.hull=maxHull()*.2;p.bots=0"),900]
};
export default async function taskTour(play){
 const picked=process.env.TOUR?.split(',')||Object.keys(stops),touch=process.env.ROOK_TOUCH==='1',frame=process.env.SHIP||'';
 await play.freeFlight();
 const drag='[data-action="tiltdrag"]';
 if(await play.evaluate(`!!document.querySelector('${drag}')`)){
  await play.clickSelector(drag);
  await play.waitFor(`!document.querySelector('${drag}')`,5000);
 }
 await play.evaluate(`window.__hull=()=>{const i='${frame}'&&U.ships.findIndex(s=>cockpitFit(s).frame==='${frame}');if(i>0){p.ship=i;p.hull=maxHull();p.shield=maxShield()}};
  document.querySelector('#ui').dataset.taskTouch='${touch}';true`);
 for(const key of picked){
  const [stage,wait]=stops[key];
  await play.evaluate(stage+';true');
  await play.evaluate(`document.querySelector('#ui').dataset.taskTouch='${touch}';true`);await play.wait(wait);
  for(const view of ['cockpit','behind','outside']){
   await play.evaluate(`flight.view='${view==='outside'?'chase':'cockpit'}';flight.rearLook=${view==='behind'};flight.cam=null;true`);
   await play.wait(500);
   if(key==='missile'){
    await play.evaluate(`p.shield=maxShield();p.hull=maxHull();p.cm=6;
     launchBolt(V.add(flight.pos,[0,0,-600]),[0,0,200],{who:'enemy',radius:3,ttl:9,track:2,damage:5});true`);
    await play.waitFor("homingMissile()&&ui.orderPlate?.innerText.includes('Drop a decoy')",6000);
   }
   if(key==='corner'){
    await play.evaluate(`(()=>{const e=target()||nearest(world.filter(radioThreat)),c=renderer.cam,z=260,at=(k,n)=>V.mul(c.basis[k],n);
     focusId=e.id;e.vel=[0,0,0];e.pos=[at(2,z),at(0,(2*.2-1)*renderer.lens[0]*z),at(1,(1-2*.05)*renderer.lens[1]*z)].reduce(V.add,c.eye);return true})()`);
    await play.wait(60);
   }
   play.note(key+' '+view+' '+JSON.stringify(await play.evaluate(`({mode,task:document.querySelector('.order-plate')?.innerText,old:[...document.querySelectorAll('.obj')].filter(e=>e.offsetParent&&!e.closest('.deck-stage')).length})`)));
   if(await play.evaluate(`!!document.querySelector('${drag}')`))throw Error('Steering question covers '+key);
   await play.shot(key+'-'+view);
  }
  await play.evaluate('flight.rearLook=false;flight.view="cockpit";true');
 }
 play.assertNoErrors();
}
