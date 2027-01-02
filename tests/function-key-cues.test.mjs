import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {phases,phaseReader} from '../scripts/play/task-phases.mjs';
import {pilot} from '../scripts/play/task-census.mjs';
import {functionKeys} from '../scripts/play/function-key-text.mjs';

// A Mac sends its function row to the system. Nothing a player reads may ask for
// one of those keys. Sector F4 on the chart is a place and stays.
const inputs={
 keyboard:"padActive=false;stick.active=false;ui.dataset.taskTouch='false'",
 touch:"padActive=false;stick.active=false;ui.dataset.taskTouch='true'",
 pad:"padActive=true;stick.active=true;ui.dataset.taskTouch='false'"
};
const pages=['pause','log','map','contacts','cargo','manual','options','bindings','notebook','addresses','recorder'];
const ports=['concourse','dispatch','market','ships','outfit','bar','news'];
const capture=`
 var shown=[],keep=(where,text)=>{if(text)shown.push([where,String(text)])};
 {const draw=deckText;deckText=function(g,text){keep('glass',text);return draw.apply(this,arguments)}}
 {const draw=projectedText;projectedText=function(g,text){keep('windshield',text);return draw.apply(this,arguments)}}
 var readFlight=()=>{
  refreshHud();keep('orders',$('#objectivebox').innerHTML);
  const t=currentTask();
  if(t){const c=taskControl(t.action);keep('plate',c?.cap);keep('order',taskLine(t));keep('goal',flightHint(DisplayNames.text(t.goal)));keep('progress',flightHint(DisplayNames.text(t.progress||'')))}
  const plate=ui.orderPlate;
  if(plate){keep('spoken',plate.live.textContent);keep('tooltip',plate.parts.button.title);for(const part of ['cap','verb','object','goal','progress'])keep('plate '+part,plate.parts[part].textContent)}
  for(const text of notices)keep('notice',flightHint(text));
  keep('call',radio?.line);
  keep('guns',weaponBankHTML());keep('strip',maneuverStrip());
  const e=target(),action=e&&sensorAction(e,dist(e.pos,flight.pos));
  if(action)keep('target',action.filter(x=>typeof x==='string').slice(1).join(' '));
 };
 var readPages=list=>{for(const name of list){if(name==='bindings')bindingsPage();else openPage(name);keep(name,ui.innerHTML)}};
 var readPort=list=>{for(const tab of list){stationPage(tab);keep('port '+tab,ui.innerHTML)}};`;
const found=(run,where)=>{
 const rows=JSON.parse(run('JSON.stringify(shown.splice(0))'));
 return {count:rows.length,bad:rows.flatMap(([place,text])=>functionKeys(text).map(hit=>where+' · '+place+' · '+hit))};
};

test('the sweep itself tells a key from a chart sector and from markup',()=>{
 assert.deepEqual(functionKeys('Dock (F3)').length,1);
 assert.deepEqual(functionKeys('<button data-action="flightcmd:F2">Go To</button>'),[]);
 assert.equal(functionKeys('<button data-action="x" title="Go To (F2)">Go To</button>').length,1);
 assert.deepEqual(functionKeys('New York · Sector F4 · Navy'),[]);
 assert.equal(functionKeys('Sector F4 · F4 to join').length,1);
});

test('no saved order of the story names a function key on any display or input',()=>{
 const {run,open}=phaseReader(),bad=[];let count=0,orders=0;
 run(capture);
 for(const row of phases()){
  open(row);
  for(const [name,setup] of Object.entries(inputs)){
   run(setup);const where=row.ch+'/'+row.step+' '+row.text+' · '+name;
   if(run("mode==='flight'")){run('readFlight()');orders++}
   else if(run("mode==='station'"))run(`readPort(${JSON.stringify(ports)})`);
   const seen=found(run,where);count+=seen.count;bad.push(...seen.bad);
  }
 }
 assert.deepEqual([...new Set(bad)],[]);
 assert.ok(orders>600&&count>4000,orders+' orders, '+count+' texts');
});

test('no page or port of any chapter names a function key',()=>{
 const run=pilot(),bad=[];let count=0;
 run('mountViewer=()=>{};'+capture);
 for(const slot of ['classic','register']){
  const chapters=run(`p=newPilot('${slot}');allStory().length`);
  for(let chapter=0;chapter<chapters;chapter++)for(const [name,setup] of Object.entries(inputs)){
   run(setup);
   run(`fly('${slot}',${chapter},0,0);${setup};readPages(${JSON.stringify(pages)});`);
   // The berth the step is flown from, and the chapter interval after it.
   run(`{const port=world.find(e=>['station','planet'].includes(e.kind)&&!e.gasGiant&&!e.uninhabited)?.name;
    if(port){p.port=port;spawnLocal();mode='station';readPort(${JSON.stringify(ports)});
     p.mission=null;flight.auto=null;spawnLocal();mode='station';readPort(${JSON.stringify(ports)});readPages(['pause','log'])}}`);
   const seen=found(run,slot+' '+(chapter+1)+' · '+name);count+=seen.count;bad.push(...seen.bad);
  }
 }
 assert.deepEqual([...new Set(bad)],[]);
 assert.ok(count>1500,count+' pages');
});

test('every line in the source that names a helm seat reaches the player as a number key, a switch or a control name',()=>{
 const run=pilot();run("p=newPilot('free')");let count=0;
 for(const file of fs.readdirSync(new URL('../src/',import.meta.url)).filter(f=>f.endsWith('.js')&&!/^(?:universe|hearth-speech|input)\.js$/.test(f))){
  const source=fs.readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
  for(const [,text] of source.matchAll(/'((?:[^'\\\n]|\\.)*(?<![\w:])F[2-5](?!\w)(?:[^'\\\n]|\\.)*)'/g)){
   if(/^F\d$/.test(text)||/^(?:sensorcmd|flightcmd):/.test(text))continue;
   count++;
   for(const [name,setup] of Object.entries(inputs)){
    run(setup);
    const line=run('controlText('+JSON.stringify(text)+')');
    assert.deepEqual(functionKeys(line),[],file+' · '+name+' · '+line);
    if(name!=='pad')assert.deepEqual(functionKeys(run('flightHint('+JSON.stringify(text)+')')),[],file+' · '+name);
   }
  }
 }
 assert.ok(count>200,'only '+count+' lines');
});

test('no recorded or captioned line names a function key',()=>{
 const catalog=JSON.parse(fs.readFileSync(new URL('../assets/voice-catalog.json',import.meta.url),'utf8'));
 assert.ok(catalog.length>1000);
 for(const {line,text} of catalog)assert.doesNotMatch(line+' '+text,/\bF ?(?:[1-9]|1[0-2])\b|\bfunction (?:key|row)\b|\b[Ff][- ](?:one|two|three|four|five|six|seven|eight)\b/);
});
