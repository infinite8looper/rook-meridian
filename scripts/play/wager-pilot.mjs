// Only the initial visit is seeded. Review pilots and tests fly the same
// Waylark from the carrier to the grid, around the course and back to dock.
import {game} from './seed-chapter.mjs';

export function wagerVisit(){
 const {run,context,updateFlightHud}=game({startFree:false});
 context.refreshOrders=updateFlightHud;
 run(`mountViewer=()=>{};renderPortVista=()=>{};showHome();Math.random=seeded('watchmaker');
p=newPilot('classic');Object.assign(p,{system:'Dublin',port:'Battleship Wager',chapter:5,rank:11,senetSheltered:true,greyhavenSurvey:true,hollisCalled:true,wagerCourse:true});
spawnLocal();stationPage('concourse');doAction('dock:wager');
const reply=k=>doAction('wager:'+k),cue=()=>wagerLines(wagerRoom())[p.mission.wagerLine||0];
function reach(key){for(let i=0;i<24&&wagerRoom()&&cue()!==key;i++)reply('next')}
const resume=()=>{save();startPilot('classic')},brief=()=>p.mission?assignmentText():independentBrief(),helmButton=()=>{refreshOrders();return $('#pump-helm')};
const tapHelm=()=>{const b=helmButton();if(!b.hidden)doAction(b.dataset.action)};
function advanceUntil(done,seconds){for(let i=0;i<seconds*30&&mode==='flight'&&!done();i++)updateFlight(1/30)}
 // Lead a turn near the timing plane, compensating for sideways drift.
 let cooling=false;
function flyRing(){
 const s=wagerState(),f=flight;
 if(!f.mouseFlight)keyFlight('Space',{});
 const gate=obj(),lead=dist(gate.pos,f.pos)<f.speed*.58&&s.passed+1<wagerGateCount&&wagerGate(s.passed+1);
 const aim=lead||gate,to=V.sub(aim.pos,f.pos);
 const [x,y,z]=f.direction.map(v=>V.dot(to,v));
 const [vx,vy]=f.direction.map(v=>V.dot(f.vel,v));
 if(f.thruster<2)cooling=true;
 if(f.thruster>18)cooling=false;
 keys.clear();
 if(!f.cruise){
  keys.add('KeyW');if(!cooling)keys.add('Tab');
  if(!f.charge)keyFlight('KeyC',{});
 }
 const lag=Math.min(.56,V.len(to)/Math.max(1,f.speed)*.68);
 const yaw=Math.atan2(x-vx*lag,Math.max(35,z)),pitch=Math.atan2(y-vy*lag,Math.max(35,z));
 const axis=a=>Math.sign(a)*Math.min(.95,.055+.945*Math.pow(Math.abs(a)*(f.cruise?3.9:2),1/1.2));
 Object.assign(mouse,{inside:true,x:axis(yaw),y:-axis(pitch/.85)});
}`);
 return run;
}

export async function rehearseWager(run,visit){
 run("reach('door')");
 await visit('holliswatch');
 run("reply('watch');reach('offer');reply('later');reach(null);resume()");
 await visit('hollisagain');
 run("doAction('dock:wager');reach('offer');reply('sign');reach(null)");
 await visit('wagergrid');
 run("doAction('launch');finishApproach();advanceUntil(()=>false,90)");
 await visit('wagerlights');
 run("reply('start');tapHelm()");
 for(let i=0;i<110&&run("mode==='flight'&&wagerState().phase==='lap'");i++)
  run("for(let frame=0;frame<30&&mode==='flight'&&wagerState().phase==='lap';frame++){if(frame%2===0)flyRing();updateFlight(1/30)}");
 run("keys.clear();if(flight.mouseFlight)keyFlight('Space',{});mouse.x=mouse.y=0");
 await visit('wagerfinish');
 run("tapHelm();tapHelm();advanceUntil(()=>false,160);if(mode==='approach')finishApproach()");
 await visit('wagerdeck');
 run("reach('fix')");
 await visit('orechart');
}

// The guide and autopilot fly to the mine. Supply only the defense outcome
// after the radio releases the encounter, then fly the normal docking path.
export async function rehearseMine(run,visit){
 run("reach(null);resume()");
 await visit('oredeparture');
 run("doAction('launch');finishApproach();tapHelm();advanceUntil(()=>bellState().phase==='challenge',60)");
 await visit('minehail');
 run("advanceUntil(()=>bellState().weaponsFree,70)");
 if(!run('bellState().weaponsFree'))throw Error('Bellwether defense did not start');
 run("for(const e of bellFoes())hurt(e,1e6);advanceUntil(()=>!bellLeg(),6)");
 await visit('minelock');
 run("tapHelm();tapHelm();advanceUntil(()=>false,120);if(mode==='approach')finishApproach()");
 if(!run("bellRoom()==='mine'"))throw Error('Bellwether landing did not reach Quill');
 run("for(let i=0;i<5;i++)doAction('bell:next')");
 await visit('quillproof');
 run("doAction('bell:print');resume();for(let i=0;i<12&&bellRoom();i++)doAction('bell:next')");
 await visit('longmeasure');
}
