import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function arrive(){
 const {run}=game();
 run(`
 mountViewer=renderPortVista=overlayFlight=resizeOverlay=renderWorld=()=>{};
 const act=doAction,talk=id=>act('talkresident:'+id),lift=k=>act('lift:'+k);
 const bar=()=>act('dock:bar'),rotate=()=>{act('dock:market');bar()};
 const land=(system,port)=>{arrive(system);dockAt(laneRoutePort(port));bar()};
 const silver=()=>land('Shikoku',liftRoom.port),cedar=()=>land('Kepler',spindleRoom.port);
 const again=()=>{save();startPilot(p.slot);bar()};
 const guild=liftOperator.faction,seat=id=>quietOccupants().find(r=>r.id===id);
 const book=()=>p.liftBook;
 function stamp(port,number,good,n,received=n,hullBirth){
  const e={model:49,name:'Long Watch '+number,asterTrade:'transport',asterSerial:number,hullBirth,
   scanReport:{cargo:{[good]:n}},cargo:{[good]:received}};
  const id=JSON.stringify(['vessel',scannedVesselId(e)]);
  p.notebook[id]??={name:e.name,waybills:[],type:'vessel',model:49,id:scannedVesselId(e)};
  signAsterWaybill(e,port);
 }
 const inbound=(i=17)=>stamp(liftRoom.port,i,'Construction Machinery',79);
 const home=(i=17,n=157)=>stamp(spindleRoom.port,i,'Water',157,n);
 silver();`);
 return run;
}

test('Silver Landing keeps public services and draws distinct, persistent people with individual work, reports and introductions',()=>{
 const run=arrive();
 run(`const seen=new Set(),offers=new Set();let good=true;
 for(let i=0;i<90;i++){
  const seats=quietOccupants();good&&=seats.length===4&&seats[0].id==='mo'&&new Set(seats.map(s=>s.seat)).size===4;
  for(const s of seats){
   seen.add(s.id);
   if(s.offer)offers.add(s.offer.kind);
   if(s.offer?.job)good&&=s.offer.job.barPatron.id===s.id&&s.offer.job.barPatron.base===p.port;
  }
  rotate();
 }
 const assigned=JSON.stringify(quietOccupants());act('dock:dispatch');bar();again()`,60000);
 assert.ok(run("good&&seen.size===6&&!seen.has('pia')"));
 assert.equal(run('JSON.stringify(quietOccupants())'),run('assigned'));
 assert.ok(run("['bribe','mission','knowledge','rumor'].every(k=>offers.has(k))"),run('JSON.stringify([...offers])'));
 assert.ok(run("residentRoom().publicBroker&&residentRoom().publicRound&&ui.innerHTML.includes('dock:dispatch')"));
});

test('the examiner needs signed full loads on one registered hull in order, even after the desk rotates',()=>{
 const run=arrive();
 run(`lift('take');const unauthorised=!!book();talk('mo');lift('take');lift('shore');
 home();inbound();home(18);home(17,156);lift('cedar');`);
 assert.ok(run("!unauthorised&&book().arrival&&!book().receipt&&!book().post&&book().question==='shore'"));
 run(`home();for(let i=20;i<29;i++)inbound(i);
 const paper=JSON.stringify(book());again();`);
 assert.ok(run('JSON.stringify(book())===paper&&book().receipt.lines[0].received===157'));
 assert.ok(run("!p.asterWaybills.some(b=>b.carrier==='Long Watch 17')&&liftLog().includes('Long Watch 17')"));
 run("talk('mo');lift('ship-1');lift('certify')");
 assert.ok(run('JSON.stringify(book())===paper'));
});

test('the concourse leads to the right witness and a reused registration cannot sign for a missed ship',()=>{
 const run=arrive();
 run(`const desk=()=>act('dock:concourse');
 const stampHull=(port,birth)=>stamp(port,17,'Water',40,40,birth);
 stampHull(liftRoom.port,10);stampHull(spindleRoom.port,11);desk();`);
 assert.ok(run("ui.innerHTML.includes('lift:meet')&&!liftIncoming()[0].receipt"));
 run("lift('meet');lift('take');lift('shore');stampHull(spindleRoom.port,11)");
 assert.ok(run("book().arrival.hullBirth===10&&!book().receipt"));
 run("lift('next');again();home()");
 assert.ok(run("!book().arrival&&!book().receipt&&book().question==='shore'"));
 run("stampHull(liftRoom.port,12);stampHull(spindleRoom.port,12);cedar();desk();lift('meet')");
 assert.ok(run("book().receipt.hullBirth===12&&ui.innerHTML.includes('lift:certify')"));
});

for(const post of ['silver','cedar'])test('Pia takes the '+post+' post only on a later landing and can offer real work there',()=>{
 const run=arrive();
 run(`inbound();home();talk('mo');lift('take');lift('phone');lift('float');again();
 const question=book().question;cedar();talk('uli');
 const start=p.credits;lift('${post}');const early=!book().post;book().wrong=true;again();talk('uli');`);
 assert.ok(run("early&&question==='float'&&!book().passed&&ui.innerHTML.includes('lift:certify')&&!ui.innerHTML.includes('lift:sheet-')"));
 run(`lift('certify');lift('certify');lift('${post}');lift('${post}');rotate();again()`);
 assert.ok(run(`book().post==='${post}'&&!book().wrong&&p.credits-start===1350&&!seat('pia')`));
 run(`${post==='silver'?'cedar()':'silver()'};const wrongPort=seat('pia');${post}();
 const arrived=seat('pia');again();p.rep[guild]=-35;talk('pia');`);
 assert.ok(run("!wrongPort&&arrived&&seat('pia')&&!book().met"));
 run(`p.rep[guild]=10;talk('pia');const welcome=ui.innerHTML.includes(liftLines.pia.${post});
 for(let i=0;i<28&&!seat('pia')?.offer?.job;i++)rotate();
 const posting=seat('pia')?.offer?.job;again();`,30000);
 assert.ok(run("welcome&&book().met&&posting?.barPatron?.id==='pia'&&posting.barPatron.base===p.port"));
 assert.ok(run("pilotAddresses().people.some(row=>row.person.name==='Pia Rill'&&row.location.name===p.port)"));
});
