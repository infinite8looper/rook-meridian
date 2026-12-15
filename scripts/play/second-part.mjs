// Fly the round trip from a pilot already docked at Verdant Reach.
// Supply an unused directory, a supper table and a recording to keep.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game,portableFormat} from './seed-chapter.mjs';

const [input,folder,table,cut]=process.argv.slice(2);
assert.ok(input&&folder&&['private','music'].includes(table)&&['lift','car'].includes(cut),
 'second-part.mjs pilot.json output-directory private|music lift|car');
const {pilot}=JSON.parse(readFileSync(input,'utf8'));
assert.ok(pilot.port==='Pueblo Station'&&!pilot.verdantSupper&&!pilot.secondPart);
mkdirSync(folder,{recursive:true});
const {run}=game(),tick=code=>run(code,120000);
tick(`mountViewer=renderPortVista=renderWorld=overlayFlight=resizeOverlay=()=>{};
 const slot=${JSON.stringify(pilot.slot)};
 localStorage.setItem(slotKey(slot),${JSON.stringify(JSON.stringify(pilot))});startPilot(slot);
 const act=doAction,bar=()=>act('dock:bar'),talk=id=>act('talkresident:'+id);
 const meal=key=>act('supper:'+key),box=key=>act('bellows:'+key);
 const performances=[],cueSound=sound;
 sound=(name,detail)=>{
  if(name==='platform-reeds')performances.push(detail);
  else cueSound(name,detail);
 };
 const report=()=>JSON.stringify([p.port,mode,p.verdantSupper,p.secondPart,p.credits,p.mission?.def?.key]);
 let elapsed=0;
 function go(port){
  act('launch');
  for(let i=0;mode==='station'&&i<2400;i++){updatePortDeparture(.05);elapsed+=.05}
  let plotted=false;
  for(let i=0;i<7200&&mode!=='station';i++){
   gameClock+=.05;elapsed+=.05;
   if(mode==='approach'){approachFrame(.05);continue}
   if(mode!=='flight')throw Error(report());
   if(!plotted){
    if(!plotLocalCourse(laneRoutePort(port),true))throw Error('No route to '+port);
    plotted=true;
   }
   if(!transit&&p.bats&&p.shield<maxShield()*.35&&!shieldCaseOffline())useSupply('bat');
   if(!transit&&p.bots&&p.hull<maxHull()*.65)useSupply('bot');
   updateFlight(.05);
  }
  if(p.port!==port)throw Error(JSON.stringify([report(),flight.pos,getE(flight.auto)?.name,p.log.slice(0,3)]));
 }`);
function checkpoint(name){
 const before=tick('report()');
 const pilot=JSON.parse(tick("save();localStorage.getItem(slotKey(slot))"));
 writeFileSync(join(folder,name+'.json'),JSON.stringify({format:portableFormat,pilot}),{flag:'wx'});
 tick("startPilot(slot)");
 assert.equal(tick('report()'),before);
 console.log(tick('Math.round(elapsed)'),name,tick('DisplayNames.text(p.port)'));
}
tick(`bar();talk('kit');meal('start');
 for(const id of ['talla','eben']){meal('ask-'+id);meal('shift');meal('counter')}
 meal('slot-20');meal('${table}');box('lead')`);
assert.ok(tick(`p.verdantSupper.table==="${table}"&&p.secondPart`));
checkpoint('invitation');
tick("go('Denver');bar();talk('nessa');box('learn');box('listen')");
assert.ok(tick("ui.innerHTML.includes('bellows:key5')"));
checkpoint('lesson');
tick("bar();talk('nessa');for(const n of reedScore().lead.slice(0,3))box('key'+n);box('key4')");
assert.ok(tick("p.secondPart.miss===4&&p.secondPart.notes.length===3"));
checkpoint('wrong');
tick("bar();talk('nessa');for(const n of reedScore().lead.slice(3))box('key'+n)");
assert.ok(tick('p.secondPart.tuned'));
checkpoint('loan');
tick("go('Pueblo Station');bar();talk('kit')");
assert.ok(tick("p.verdantSupper.returned&&ui.innerHTML.includes('bellows:lift')"));
checkpoint('takes');
tick("bar();talk('kit');box('try-car');box('try-lift')");
assert.ok(tick('!p.secondPart.cut&&performances.at(-1).beat<performances.at(-2).beat'));
tick(`bar();talk('kit');box('${cut}')`);
checkpoint('spool');
tick("go('Denver');bar();talk('nessa')");
assert.ok(tick("ui.innerHTML.includes('bellows:play')"));
checkpoint('duet');
tick("bar();talk('nessa');box('play')");
assert.ok(tick(`p.secondPart.played&&p.secondPart.cut==='${cut}'`));
checkpoint('encore');
tick("const priorCount=performances.length;go('Pueblo Station');bar();talk('kit')");
assert.equal(tick('!!p.secondPart.encore'),cut==='lift');
if(cut==='car')tick("go('Denver');bar();talk('nessa')");
assert.ok(tick("p.secondPart.encore&&performances.length===priorCount+1&&performances.at(-1).bass.length===4"));
checkpoint('home');
assert.ok(tick("performances.length===priorCount+1"));
