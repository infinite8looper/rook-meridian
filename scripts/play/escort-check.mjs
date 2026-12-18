// Deterministic combat check for a saved encounter. The VM supplies no
// graphics or audio. Only steering and the normal player commands fly it.
import {readFileSync,writeFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {pathToFileURL} from 'node:url';
import {game} from './seed-chapter.mjs';

export function flyEscort(record,{seconds=240,cover=true,trace}={}){
 const pilot=record?.pilot??record;
 if(pilot?.slot!=='classic'||pilot.port)throw Error('Export a campaign pilot in flight.');
 if(!Number.isInteger(seconds)||seconds<1||seconds>600)throw Error('Use 1 to 600 seconds.');
 const {run,context,storage,updateFlightHud}=game({startFree:false});
 context.refreshOrders=updateFlightHud;
 storage.set(run("slotKey('classic')"),JSON.stringify(pilot));
 run(`mountViewer=()=>{};updateFlightConsole=()=>{};renderPortVista=()=>{};
 showHome();Math.random=seeded('watchmaker');
 if(!validPilotRecord(JSON.parse(localStorage.getItem(slotKey('classic')))))throw Error('Invalid campaign save');
 startPilot('classic');
 const combatStage=()=>bellLeg()?bellLeg()+'/'+bellState().phase:expeditionLeg()?expeditionLeg()+'/'+expeditionState().phase:'';
 const firstStage=combatStage(),originalPilot=p;
 const destinations={'station/battle':'mine','convoy/ambush':'convoy/approach','convoy/screen':'convoy/hole',
  'greyRun/agents':'greyRun/firstLane','greyRun/pit':'greyRun/secondLane','greyRun/blockade':'greyRun/open',
  'iceRun/rearguard':'iceRun/rally','fleetRun/fleet':'fleetRun/rally'};
 if(mode!=='flight'||!Object.hasOwn(destinations,firstStage))
  throw Error('Expected a Bellwether, Greyhaven, Cedar or Sundial battle');
 renderer.project=SpaceRenderer.prototype.project;
 const combatFrames=[],useOrders=${!!cover},recordInputs=${!!trace};
 const missionContact=e=>e&&(e.bellFoe||e.expeditionFoe)&&!e.krellLeaving&&isHostile(e)&&sensorVisible(e);
 const combatWon=()=>p===originalPilot&&mode==='flight'&&(
  firstStage==='station/battle'?step()?.bellRoom==='mine':
  combatStage()===destinations[firstStage]||firstStage==='greyRun/blockade'&&!!p.mission?.expeditionState?.driftBlockade?.cleared);
 const combatActive=()=>mode==='flight'&&p===originalPilot&&combatStage()===firstStage&&!combatWon();
 const combatStock=()=>({hull:p.hull,shield:p.shield,batteries:p.bats,bots:p.bots,missiles:p.missiles});
 const initialStock=combatStock();
 let frameIndex=0,coverOrders=0;
 function combatFrame(){
  const i=frameIndex++,actions=[];
  const tap=key=>{actions.push(key);keyFlight(key,{})};
  const stepFrame=()=>{
   if(recordInputs)combatFrames.push([i,actions,[...keys],mouse.x,mouse.y]);
   updateFlight(1/30);
  };
  keys.clear();
  renderer.cam=flightCamera(1/30);
  const lens=Math.tan(renderer.cam.fov/2);renderer.lens=[lens*1.6,lens];
  if(!world.some(missionContact)){
   if(flight.mouseFlight)tap('Space');
   return stepFrame();
  }
  if(flight.auto||flight.charge||flight.cruise){actions.push('manual');pilotCommand('manual')}
  if(!flight.mouseFlight)tap('Space');
  if(!missionContact(target())||i%30===0&&dist(target().pos,flight.pos)>900)tap('KeyR');
  if(i%36===0){
   if(p.bats&&p.shield<33)tap('KeyF');
   if(p.bots&&p.hull<54)tap('KeyG');
  }
  if(useOrders&&i%30===0){
   refreshOrders();
   const button=$('#pump-helm'),action=button.dataset.action;
   if(!button.hidden&&/^(convoyhelm:cover|krellhelm:KeyN)\\//.test(action)){
    actions.push(action);doAction(action);coverOrders++;
   }
  }
  const foe=target();
  if(!missionContact(foe))return stepFrame();
  const d=dist(foe.pos,flight.pos),q=renderer.project(foe.pos);
  const [x,y,z]=flight.direction.map(v=>V.dot(v,V.sub(foe.pos,flight.pos)));
  const limit=n=>clamp(n,-.94,.94);
  const inside=q.z>0&&q.x>0&&q.y>0&&q.x<1&&q.y<1;
  Object.assign(mouse,{inside:true,x:inside?2*q.x-1:limit(Math.atan2(x,z)*3),y:inside?2*q.y-1:-limit(Math.atan2(y,Math.hypot(x,z))*3)});
  if(inside&&d<gun().range*.97&&flight.energy>6)keys.add('KeyJ');
  if(inside&&i%45===0&&p.missiles&&d<1500)tap('KeyQ');
  if(d>780)keys.add('KeyW');
  if(d>1600&&z>0)keys.add('Tab');
  if(d<510||z<0)keys.add('KeyS');
  if(d<950)keys.add(Math.floor(i/48)%2?'KeyA':'KeyD');
  stepFrame();
 }`);
 for(let elapsed=0;elapsed<seconds&&run('combatActive()');elapsed+=5)
  run('for(let tick=0;tick<'+(Math.min(5,seconds-elapsed)*30)+'&&combatActive();tick++)combatFrame()');
 const result=JSON.parse(run(`JSON.stringify({from:firstStage,to:combatStage(),mode,elapsed:frameIndex/30,
  outcome:combatWon()?'advanced':combatActive()?'timeout':'interrupted',coverOrders,
  initialStock,remaining:combatStock(),wing:world.filter(e=>e.bellRole&&!e.bellFoe&&!e.dead).map(e=>[e.name,e.health]),
  lost:p.mission?.lostWatch??p.mission?.krellLost??[],orders:p.mission?DisplayNames.text(assignmentText()):''})`));
 if(trace)writeFileSync(trace,run('JSON.stringify(combatFrames)'),{flag:'wx'});
 return result;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {positionals,values}=parseArgs({allowPositionals:true,options:{seconds:{type:'string'},trace:{type:'string'},nearest:{type:'boolean'}}});
 if(positionals.length!==1)throw Error('Usage: node scripts/play/escort-check.mjs pilot.json [--nearest] [--trace new.json] [--seconds 240]');
 const result=flyEscort(JSON.parse(readFileSync(positionals[0],'utf8')),{seconds:Number(values.seconds??240),trace:values.trace,cover:!values.nearest});
 console.log(JSON.stringify(result,null,2));
 if(result.outcome!=='advanced')process.exitCode=1;
}
