import test from 'node:test';
import assert from 'node:assert/strict';
import {flightPolicy,dockedPolicy,retryChoice} from '../scripts/play/driver-policy.mjs';

test('a second loss at the same sphere milestone offers a fresh flight without editing the saved pilot',()=>{
 const state={},restart={hit:true,action:'respawn'},resume={hit:true,cls:'act primary',action:'retrysphere'};
 const s={p:{wall:{feeds:2}},buttons:[restart,resume]};
 assert.equal(retryChoice(state,s),resume);
 s.p.wall.feeds=3;
 assert.equal(retryChoice(state,s),resume);
 assert.equal(retryChoice(state,s),restart);
 assert.equal(retryChoice(state,s),resume);
 s.p={city:{supplies:3}};
 assert.equal(retryChoice(state,s),resume);
 s.buttons=[restart];
 assert.equal(retryChoice(state,s),restart);
});

function controls(option){
 const actions=[];
 const ctx={opt:{[option]:true},state:{},shot(){},say(){},input:{tap:key=>actions.push(key),click:b=>actions.push(b.action)}};
 return {ctx,actions};
}

test('the pilot recovers a live prisoner before chasing escorts and stays on course past hostile merchants',async()=>{
 const {ctx,actions}=controls('campaign');
 ctx.input.hold=()=>{};ctx.ledger={event(){}};
 const contact={kind:'salvage',name:'Live capsule',tractor:true,id:1,d:240};
 const threat={kind:'enemy',name:'Inside escort',hostile:true,mission:true,id:2,d:150};
 const s={p:{hull:100,shield:90},m:{kind:'boardPrisoner'},f:{objective:1,focus:2,keys:[]},buttons:[],contacts:[threat,contact]};
 await flightPolicy(ctx,{...s,contacts:[threat],f:{...s.f,objective:2},plate:{shown:true,verb:'Accept',object:'surrender'}});
 assert.equal(actions.pop(),'KeyP');
 await flightPolicy(ctx,s);
 s.f.focus=1;
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['KeyN','KeyE']);
 s.m={source:'story',index:12,kind:'kill'};
 Object.assign(threat,{kind:'traffic',mission:false,name:'Civilian flight Six'});
 Object.assign(contact,{kind:'hole',name:'Omega-41 jump hole',d:900});
 s.f.focus=2;
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['KeyN','KeyE','KeyN']);
});

for(const pilot of ['founders-heat','campaign'])test('the Wager pilot boosts during charge, recovers a missed hoop and docks after clearance · '+pilot,async()=>{
 const {ctx,actions}=controls(pilot);
 ctx.ledger={event(){}};
 ctx.input.hold=keys=>{if(keys.length)actions.push(keys.join('+'))};
 ctx.input.move=()=>{};
 const heat={phase:'lap',passed:2},goal={id:42,kind:'ring',d:250,local:[0,0,250],axis:[0,0,1]};
 const s={f:{objective:42,focus:42,mouseFlight:true,drift:[0,0,0],speed:90},p:{heat},m:{kind:'wagerRace'},contacts:[goal]};
 await flightPolicy(ctx,s);
 heat.missed=2;goal.local=[0,0,-50];s.f.cruise=true;
 await flightPolicy(ctx,s);
 heat.phase='won';s.f.mouseFlight=false;goal.kind='station';
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['KeyW+Tab','KeyC','KeyS']);
 heat.clear=true;await flightPolicy(ctx,s);
 assert.equal(actions.at(-1),'F3');
});

test('the mail pilot refreshes an empty board and stops as soon as the sorting office appears',async()=>{
 const {ctx,actions}=controls('dead-letters');
 ctx.ledger={event(){}};
 const s={mode:'station',page:'station',dom:{tab:'dispatch',text:'Local contracts'},p:{bats:5},
  buttons:[{action:'refreshjobs',hit:true}]};
 await dockedPolicy(ctx,s);
 ctx.state.pageSince=0;
 await dockedPolicy(ctx,s);
 assert.equal(ctx.state.mailRefreshes,1);
 ctx.state.mailRefreshes=6;
 await assert.rejects(dockedPolicy(ctx,s),/No sorting office/);
 ctx.state.deskAction=0;
 s.buttons.push({action:'readposting:8',label:'Dead letters',hit:true});
 await dockedPolicy(ctx,s);
 assert.deepEqual(actions,['refreshjobs','readposting:8']);
});

test('the mail pilot scrolls the outer board before moving the nested posting list',async()=>{
 const {ctx,actions}=controls('dead-letters');
 ctx.input.move=(x,y)=>actions.push([x,y]);
 ctx.input.wheel=delta=>actions.push(delta);
 const s={mode:'station',page:'station',dom:{tab:'dispatch',text:'Dead letters'},p:{bats:5},
  panel:{x:500,y:400,w:800,h:400},postings:{x:300,y:700},
  buttons:[{action:'readposting:8',label:'Dead letters',hit:false,y:900}]};
 await dockedPolicy(ctx,s);ctx.state.pageSince=0;await dockedPolicy(ctx,s);
 s.postings.y=400;s.buttons[0].y=600;await dockedPolicy(ctx,s);
 assert.deepEqual(actions,[[876,568],300,[300,400],200]);
 ctx.state.mailScrolls=12;
 await assert.rejects(dockedPolicy(ctx,s),/Cannot scroll/);
});

test('the sorting office flight plots once on the console and leaves both lane approaches alone',async()=>{
 const {ctx,actions}=controls('dead-letters');
 ctx.ledger={event(){}};
 const s={f:{objective:42},m:{kind:'bounty'},contacts:[{id:42,kind:'waypoint'}]};
 for(const action of ['console:Helm','console:Nav','flightcmd:intercept','console:close']){
  s.buttons=[{action,hit:true}];
  if(action==='console:close')s.f.localCourse=true;
  ctx.state.mailPlot=0;
  await flightPolicy(ctx,s);
 }
 s.buttons=[{action:'console:Helm',hit:true}];
 ctx.state.mailPlot=0;
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['console:Helm','console:Nav','flightcmd:intercept','console:close']);
});

test('returning pilot waits for the end of the call before plotting the marked gate',async()=>{
 const {ctx,actions}=controls('hearth-ledger');
 const s={f:{objective:8,focus:8},p:{apronCall:true,system:'California'}};
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,[]);
 s.p.apronCourse=true;
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['KeyM']);
 assert.equal(ctx.state.chartTarget,8);
});

for(const bad of ['east','west']){
 test('pilot reads the clock comparison before selecting the '+bad+' repeater and waits for ejection',async()=>{
  const {ctx,actions}=controls('pale-work');
  const hz=k=>k===bad?'48.70':'48.02';
  const s={f:{objective:3,focus:3},p:{},m:{kind:'fieldSurvey',step:2,text:'Isolate the repeater outside tolerance.'},
   contacts:[],buttons:['west','east'].map(key=>({action:'surveyplot:'+key,hit:true})),
   dom:{objective:'Standard 48.00 Hz · West '+hz('west')+' Hz · East '+hz('east')+' Hz'}};
  await flightPolicy(ctx,s);
  assert.deepEqual(actions,[]);
  ctx.state.clockSince-=5000;
  await flightPolicy(ctx,s);
  assert.deepEqual(actions,['surveyplot:'+bad]);
  s.m.step++;s.m.text='Tractor the sealed timing recorder.';
  s.contacts=[{kind:'salvage',id:3,tractor:true}];
  await flightPolicy(ctx,s);
  assert.equal(actions.length,1);
  ctx.state.clockSince-=3000;
  await flightPolicy(ctx,s);
  assert.deepEqual(actions,['surveyplot:'+bad,'KeyE']);
 });
}

test('the Pale Reach replay frees one cargo unit for the recorder and declines buy and bulk quotes',async()=>{
 const {ctx,actions}=controls('pale-work');
 ctx.ledger={event(){}};
 const s={mode:'station',page:'station',p:{freeHold:0},dom:{text:'Clock survey'}};
 const offer={action:'job:0',offer:'Telemetry sweep'},hold={action:'stock:hold',cls:'active'};
 const press=async(tab,...buttons)=>{
  s.dom.tab=tab;s.buttons=buttons.map(b=>({hit:true,...b}));
  ctx.state.pageSig=null;await dockedPolicy(ctx,s);
  ctx.state.pageSince=ctx.state.deskAction=0;await dockedPolicy(ctx,s);
 };
 await press('dispatch',offer,{action:'dock:market'});
 await assert.rejects(press('market',hold,{action:'transact',label:'Buy 1 · 25 cr'}),/No commodity/);
 await press('market',hold,{action:'transact',label:'Sell 2 · 48 cr'},{action:'lot:-1'});
 await press('market',hold,{action:'transact',label:'Sell 1 · 24 cr'});
 s.p.freeHold=1;
 await press('market',hold,{action:'transact',label:'Sell 1 · 24 cr'},{action:'dock:dispatch'});
 await press('dispatch',offer);
 assert.deepEqual(actions,['dock:market','lot:-1','transact','dock:dispatch','job:0']);
 ctx.state={};s.p.freeHold=0;s.m={kind:'fieldSurvey'};
 await press('concourse',{action:'dock:market'},{action:'launch'});
 s.m.kind='dock';
 await press('concourse',{action:'dock:market'},{action:'dock:dispatch'});
 assert.deepEqual(actions.slice(-2),['dock:market','dock:dispatch']);
});

test('Beckford escort follows Kade, takes the gate and waits through a queued crossing',async()=>{
 const {ctx,actions}=controls('beckford-flight');
 ctx.ledger={event(){}};
 ctx.input.hold=keys=>assert.deepEqual(keys,[]);
 const s={f:{objective:1,focus:1},p:{collector:{},hull:73,shield:0,bats:0,bots:8},maxHull:100,maxShield:113,
  contacts:[{id:1,kind:'traffic',name:'Nami Kade',d:272},{id:2,kind:'gate',name:'Wayfarer',d:8800},
    {id:3,kind:'enemy',name:'Shear One',hostile:true,d:100}],buttons:[]};
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F4']);
 s.f.objective=2;
 s.p.hull=44;
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F4','KeyG','KeyN']);
 s.p.hull=73;
 s.f.focus=2;
 ctx.state.lastNav=0;
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F4','KeyG','KeyN','F3']);
 ctx.state.lastNav=0;
 s.p.collector.waiting=true;
 await flightPolicy(ctx,s);
 assert.equal(actions.length,4);
});

test('the escort pilot breaks away under fire and turns back before losing Kade',async()=>{
 const {ctx,actions}=controls('beckford-flight');
 const wing={id:1,kind:'traffic',local:[200,-500,-1600],d:1700};
 const s={f:{objective:1,auto:1,thruster:60,lastHitAgo:1},p:{collector:{attack:true}},contacts:[wing]};
 let held;
 ctx.input.hold=keys=>{held=keys};
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['Escape']);
 s.f.auto=null;
 await flightPolicy(ctx,s);
 assert.ok(['KeyW','ArrowRight','ArrowDown','Tab'].every(k=>held.includes(k)));
 wing.d=800;
 wing.local=[0,0,800];
 s.f.thruster=10;
 await flightPolicy(ctx,s);
 assert.ok(held.includes('KeyW')&&!held.some(k=>k==='Tab'||k.startsWith('Arrow')));
});

test('a restored formation allows time for the cockpit button before falling back to the keyboard',async()=>{
 const {ctx,actions}=controls('beckford-flight');
 ctx.ledger={event(){}};
 const s={f:{objective:1,auto:1},p:{collector:{attack:true}},contacts:[{id:1,kind:'traffic'}],buttons:[]};
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,[]);
 s.buttons.push({action:'sensorcmd:manual',hit:true,label:'Break formation'});
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['sensorcmd:manual']);
});

test('the Lantern sortie waits for the two fixes and separates from Kade only on her call',async()=>{
 const {ctx,actions}=controls('lantern-sortie');
 ctx.input.hold=keys=>actions.push(keys.join('+'));
 ctx.ledger={event(){}};
 const s={p:{raid:{launch:true}},f:{objective:45,focus:45,throttle:.6},contacts:[{id:45,name:'Greyhaven',kind:'hole',d:9900}]};
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['KeyS']);
 s.p.raid.split=true;
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['KeyS','','F3']);
});

test('the excavation pilot launches from the pad once and respects a queued launch',async()=>{
 const {ctx,actions}=controls('rift-crossing');
 ctx.ledger={event(){}};
 const launch={action:'launch',label:'Launch',hit:true};
 const s={mode:'station',page:'station',dom:{text:'Pad',tab:'concourse'},buttons:[launch],m:{step:1}};
 await dockedPolicy(ctx,s);
 ctx.state.pageSince=0;
 await dockedPolicy(ctx,s);
 launch.label='Cancel launch';ctx.state.deskAction=0;
 await dockedPolicy(ctx,s);
 assert.deepEqual(actions,['launch']);
});

test('the reported range to a planetary collar already excludes the globe',async()=>{
 const {ctx,actions}=controls('golden-anchor');
 ctx.ledger={event(){}};
 ctx.input.hold=()=>{};
 const s={m:{kind:'expedition'},f:{focus:1,objective:1},contacts:[{id:1,kind:'planet',d:20586,r:34000}],buttons:[]};
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F2']);
});

test('the field visit honours custody and waits for raking light before tracing',async()=>{
 for(const choice of ['give','keep']){
  const {ctx,actions}=controls('golden-anchor');
  ctx.opt['golden-anchor']=choice;
  ctx.ledger={event(){}};
  const button=key=>({action:'expedition:'+key,label:key,hit:true});
  const s={mode:'station',page:'station',dom:{text:'Trench',tab:'expedition'},p:{dig:{room:'trench'}},m:{step:3},
   buttons:[button('next'),button('give-docket')]};
  await dockedPolicy(ctx,s);
  ctx.state.pageSince=0;
  await dockedPolicy(ctx,s);
  s.buttons=[button('light'),{...button('trace'),disabled:true}];
  ctx.state.deskAction=0;
  await dockedPolicy(ctx,s);
  s.buttons[1].disabled=false;
  ctx.state.deskAction=0;
  await dockedPolicy(ctx,s);
  assert.deepEqual(actions,[choice==='give'?'expedition:give-docket':'expedition:next','expedition:light','expedition:trace']);
 }
});

test('Wick flight waits for the course, runs from the reinforcements and leaves formation intact',async()=>{
 const {ctx,actions}=controls('wick-flight');
 ctx.input.hold=()=>{};
 ctx.ledger={event(){}};
 const s={p:{dig:{escape:true,phase:'start'}},m:{kind:'expedition'},f:{objective:3,focus:3},
  contacts:[{id:1,hostile:true,d:70},{id:3,kind:'waypoint',name:'Quiet pocket',d:9700,r:0}],buttons:[]};
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,[]);
 s.p.dig.route=true;
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F2']);
 s.f.auto=7;
 for(const phase of ['listen','shelter']){
  s.p.dig.phase=phase;ctx.state.lastNav=0;
  await flightPolicy(ctx,s);
 }
 s.m.kind='dock';
 s.f.auto=null;
 s.contacts=[{id:3,kind:'station',d:233,r:74,name:'Wick Sound Survey Station'}];
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F2','F3']);
});

test('Wick escape keeps the camera and automatic wing until Kade releases the pilot',async()=>{
 const {ctx,actions}=controls('wick-escape');
 ctx.input.hold=()=>{};
 ctx.ledger={event(){}};
 const d={phase:'start',age:10.9};
 const s={p:{assault:d},m:{kind:'expedition'},f:{objective:3,focus:3,auto:7},
  contacts:[{id:1,hostile:true,d:70},{id:3,kind:'hole',name:'Survey hole',d:370,r:0}],buttons:[]};
 await flightPolicy(ctx,s);
 d.phase='clear';await flightPolicy(ctx,s);
 d.phase='hole';d.open=true;await flightPolicy(ctx,s);
 assert.deepEqual(actions,[]);
 d.released=true;s.f.auto=null;await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F3']);
});

test('Wick escape after a reload approaches the survey hole before requesting passage',async()=>{
 const {ctx,actions}=controls('campaign');
 ctx.input.hold=()=>{};
 ctx.ledger={event(){}};
 const s={p:{assault:{phase:'hole'}},m:{kind:'expedition'},f:{objective:3,focus:3},
  contacts:[{id:3,kind:'hole',name:'Survey hole',d:11401,r:0}],buttons:[],plate:{shown:true,cap:'F2'}};
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F2']);
});

test('the approach to a gate keeps one course after the F2 line clears, then takes the F3 clearance',async()=>{
 const {ctx,actions}=controls('campaign');
 ctx.input.hold=()=>{};ctx.ledger={event(){}};
 const s={p:{},m:{kind:'crossing'},f:{objective:3,focus:3},buttons:[],
  contacts:[{id:3,kind:'gate',name:'Jump gate',d:21818,r:60}],plate:{shown:true,cap:'F2'}};
 await flightPolicy(ctx,s);
 Object.assign(s.f,{auto:3,maneuver:'goto'});s.plate={shown:true,cap:''};
 for(let i=0;i<3;i++){ctx.state.lastNav=0;await flightPolicy(ctx,s)}
 assert.deepEqual(actions,['F2']);
 s.plate.cap='F3';ctx.state.lastNav=0;await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F2','F3']);
});

test('a berth request made on the escort approach is left to stand until clearance',async()=>{
 const {ctx,actions}=controls('campaign');
 ctx.input.hold=()=>{};ctx.ledger={event(){}};
 const s={p:{},m:{kind:'escort'},f:{objective:3,focus:3},buttons:[],
  contacts:[{id:3,kind:'station',name:'Pale Reach Station',d:3107,r:200}],plate:{shown:true,cap:'F3'}};
 await flightPolicy(ctx,s);
 s.f.heldDock=3;s.plate={shown:true,cap:''};
 for(let i=0;i<3;i++){ctx.state.lastNav=0;await flightPolicy(ctx,s)}
 assert.deepEqual(actions,['F3']);
});

test('a crossing between chapters is flown as the plate offers it, along the lanes',async()=>{
 const {ctx,actions}=controls('campaign');
 ctx.input.hold=()=>{};ctx.ledger={event(){}};
 const s={p:{},m:null,f:{objective:3,focus:3,route:3},buttons:[],
  contacts:[{id:3,kind:'gate',name:'Jump gate',d:159579,r:60}],plate:{shown:true,cap:'Enter',verb:'Jump to',object:'Crownwell'}};
 await flightPolicy(ctx,s);
 Object.assign(s.f,{localCourse:true,auto:9,maneuver:'dock'});s.plate={shown:true,cap:''};
 for(let i=0;i<3;i++){ctx.state.lastNav=ctx.state.plateKey=0;await flightPolicy(ctx,s)}
 assert.deepEqual(actions,['Enter']);
});

test('a signal the plate offers in a fight is sent before the guards are chased',async()=>{
 const {ctx,actions}=controls('campaign');
 ctx.input.hold=()=>{};ctx.input.move=()=>{};ctx.ledger={event(){},anomaly(){}};
 const guard={id:9,kind:'enemy',name:'Yard guard',hostile:true,mission:true,d:400,local:[0,0,400],x:.5,y:.5,z:400,health:200,maxHealth:200};
 const lamps={id:3,kind:'beacon',name:'Scaffold warning lamps',mission:true,d:208,r:10};
 const s={p:{hull:400,shield:90,bots:5,bats:5},maxHull:400,maxShield:100,m:{kind:'expedition',source:'story',index:7,step:2},
  f:{objective:3,focus:3,keys:[],mouseFlight:true,speed:0,throttle:0},buttons:[],contacts:[guard,lamps],
  plate:{shown:true,cap:'O',verb:'Warn the crew',object:''}};
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['KeyO']);
 s.f.focus=9;s.plate={shown:true,cap:'F2'};ctx.state.signalKey=0;
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['KeyO','KeyN']);
});

test('Amber Crossing approaches both rendezvous fixes and waits for the Greyhaven clearance before docking',async()=>{
 const {ctx,actions}=controls('amber-crossing');
 ctx.input.hold=()=>{};ctx.ledger={event(){}};
 const d={phase:'start'},s={p:{amber:d},f:{objective:8,focus:8},buttons:[],contacts:[{id:8,kind:'hole',d:9400}]};
 await flightPolicy(ctx,s);
 d.route=true;await flightPolicy(ctx,s);
 for(const phase of ['decloak','hail','guide','intercept','attack','battle','hole']){
  d.phase=phase;d.secure=phase==='battle';ctx.state.amberFix=0;
  await flightPolicy(ctx,s);
 }
 assert.deepEqual(actions,['F2','F2','F3']);
});

test('Greyhaven follows the relay clearance, enters the shop and waits for the receipt',async()=>{
 const {ctx,actions}=controls('tobin-home');
 ctx.input.hold=()=>{};ctx.ledger={event(){}};
 const d={phase:'start'},s={p:{senetHome:d,tobin:{visited:true}},m:{kind:'expedition'},f:{objective:3,focus:3},
  contacts:[{id:3,kind:'lane',d:6000}],buttons:[]};
 await flightPolicy(ctx,s);
 d.marked=true;await flightPolicy(ctx,s);
 d.open=true;await flightPolicy(ctx,s);
 d.phase='orbit';ctx.state.lastNav=0;await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F2','F3']);
 s.mode='station';s.page='station';s.dom={text:'Greyhaven',tab:'concourse'};
 s.buttons=['dock:expedition','expedition:receipt','expedition:next'].map(action=>({action,hit:true}));
 for(const line of [undefined,'shopWait','shopRack','notes','shopLast']){
  d.shop=line;
  if(line){s.dom.tab='expedition';s.dom.text=line}
  await dockedPolicy(ctx,s);
  ctx.state.pageSince=0;ctx.state.deskAction=0;
  await dockedPolicy(ctx,s);
 }
 assert.deepEqual(actions.slice(2),['dock:expedition','expedition:receipt','expedition:next']);
});

test('Tobin’s post follows the chart to Cobalt Crossing before requesting a berth',async()=>{
 const {ctx,actions}=controls('quay-post');
 ctx.input.hold=()=>{};ctx.ledger={event(){}};
 const s={mode:'flight',p:{system:'Leeds'},f:{focus:14},contacts:[{id:14,name:'Stokes Mining Station',d:60000}],buttons:[]};
 await flightPolicy(ctx,s);
 s.mode='menu';s.page='map';s.dom={text:'Ports'};
 s.buttons=[{action:'navfilter:ports',cls:'active',hit:true},
  {action:'navcontact:14',cls:'selected',label:'Cobalt Crossing Station',hit:true},
  {action:'localcourse:14',hit:true}];
 await dockedPolicy(ctx,s);ctx.state.pageSince=0;await dockedPolicy(ctx,s);
 s.mode='flight';s.f.localCourse=true;s.f.autoMode='dock';s.f.focus=22;
 await flightPolicy(ctx,s);
 s.f.focus=14;s.f.autoMode='goto';await flightPolicy(ctx,s);
 s.f.autoMode='dock';await flightPolicy(ctx,s);
 s.mode='station';s.page='station';s.dom={text:'Private post',tab:'concourse'};s.p.port='Stokes Mining Station';
 s.buttons=[{action:'pantry:file',hit:true}];
 await dockedPolicy(ctx,s);ctx.state.pageSince=0;ctx.state.deskAction=0;await dockedPolicy(ctx,s);
 assert.deepEqual(actions,['KeyM','localcourse:14','F3','pantry:file']);
});

test('Low Water reads the distress ship, scans before hailing and tractors only after release',async()=>{
 const {ctx,actions}=controls('low-water');
 ctx.input.hold=()=>{};
 const job={phase:'log'},target={id:1,d:512},s={p:{freight:job},f:{objective:1,focus:1},contacts:[target,{name:'Tern Nine'}]};
 await flightPolicy(ctx,s);
 job.phase='intercept';
 await flightPolicy(ctx,s);
 job.identified=true;target.shield=0;
 await flightPolicy(ctx,s);
 job.phase='pickup';target.tractor=true;
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['KeyO','KeyO','KeyP','KeyB']);
});

test('the recovery route stays on its lane until the station approach',async()=>{
 const {ctx,actions}=controls('low-water');
 ctx.input.hold=()=>{};ctx.ledger={event(){}};
 const target={id:7,kind:'station',d:110000},s={p:{freight:{phase:'return'}},m:{kind:'dock'},buttons:[],
  f:{objective:7,localCourse:true,autoMode:'dock',auto:5,focus:5},contacts:[target]};
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,[]);
 target.d=2800;s.f.focus=7;s.f.autoMode='goto';
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F3']);
});

test('the payroll pilot checks the current locker even after a different number of jobs',async()=>{
 for(const [contracts,spares,action] of [[7,[4,5],'pickware:5'],[8,[4],'pickware:4'],[9,[],'armtab:secondary']]){
  const {ctx,actions}=controls('payroll');
  ctx.ledger={event(){}};
  const s={mode:'station',page:'station',dom:{tab:'outfit',text:'Your inventory'},
   p:{contracts,fittings:{primary:[0,3],spares,launcher:0}},
   buttons:['armtab:guns','stock:hold','armtab:secondary',...spares.map(i=>'pickware:'+i)].map((action,i)=>({action,hit:true,cls:i<2?'active':''}))};
  await dockedPolicy(ctx,s);ctx.state.pageSince=0;await dockedPolicy(ctx,s);
  assert.deepEqual(actions,[action]);
 }
});

test('payroll pursuit accepts terms on a disabled drive and picks up the capsule before the escort',async()=>{
 const {ctx,actions}=controls('payroll');
 ctx.input.hold=()=>{};
 const job={phase:'contact'},target={id:1,kind:'enemy',d:512,disrupted:true};
 const s={p:{custody:job},f:{objective:1,focus:1},contacts:[target,{name:'Outer escort',hostile:true}]};
 await flightPolicy(ctx,s);
 job.phase='pod';job.sheet=true;target.tractor=true;
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['KeyP','KeyE']);
});

test('Spindle follows the signed route and stops for Kade without chasing more salvage',async()=>{
 const {ctx,actions}=controls('crew-patrol');
 ctx.ledger={event(){}};
 ctx.input.hold=keys=>actions.push(keys);
 const s={f:{throttle:.4},contacts:[],p:{patrol:{active:false}},buttons:[{action:'flightcmd:intercept',hit:true}]};
 await flightPolicy(ctx,s);
 s.f.localCourse=true;
 await flightPolicy(ctx,s);
 delete s.p.patrol;
 ctx.state.paid=Date.now();
 ctx.state.lootUntil=Date.now()+5000;
 s.p.wager={playing:true};
 s.loot={d:300,name:'Shield batteries'};
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['flightcmd:intercept',['KeyS']]);
});

test('a long coast patrol gets a complete refit before the pilot accepts another job',async()=>{
 const {ctx,actions}=controls('coast-contract');
 ctx.ledger={event(){}};
 const supply=(key,label,disabled=true)=>({action:'supply:'+key,label,hit:true,disabled});
 const s={mode:'station',page:'station',dom:{text:'Service',tab:'outfit'},maxHull:100,
  p:{bats:4,bots:10,missiles:12,hull:100,cargo:0},
  buttons:[supply('repair','Intact'),supply('bats','Buy 3',false),supply('bots','Full'),supply('missiles','Full')]};
 await dockedPolicy(ctx,s);ctx.state.pageSince=0;
 for(const bats of [4,7,10]){
  s.p.bats=bats;
  if(bats===10)s.buttons[1]=supply('bats','Full');
  ctx.state.deskAction=0;await dockedPolicy(ctx,s);
 }
 assert.equal(ctx.state.serviced,true);
 s.buttons=[{action:'dock:dispatch',hit:true}];ctx.state.deskAction=0;await dockedPolicy(ctx,s);
 assert.deepEqual(actions,['supply:bats','supply:bats','dock:dispatch']);
});

test('The pilot collects ferry mail and can leave the noodle counter before agreeing to fly',async()=>{
 const {ctx,actions}=controls('slate-arrival');
 ctx.ledger={event(){}};
 const s={mode:'station',page:'station',dom:{text:'Arrivals',tab:'concourse'},p:{port:'Shinagawa Station',slate:{}}};
 async function visit(tab,...choices){
  s.dom.tab=tab;s.buttons=choices.map(action=>({action,hit:true}));
  ctx.state.pageSig=null;await dockedPolicy(ctx,s);
  ctx.state.pageSince=ctx.state.deskAction=0;await dockedPolicy(ctx,s);
 }
 await visit('concourse','tidemail','dock:yard');
 ctx.opt={'night-watch':'roll',reoffer:true};
 await visit('concourse','dock:yard');
 await visit('yard','yard:warn','yard:roll');
 await visit('yard','yard:sign','yard:later');
 s.p.slate.deferred=true;
 await visit('concourse','dock:yard');
 await visit('yard','yard:sign','yard:later');
 assert.deepEqual(actions,['tidemail','dock:yard','yard:roll','yard:later','dock:yard','yard:sign']);
});

test('The night watch sells freight before refitting and waits for the diversion before setting course',async()=>{
 const {ctx,actions}=controls('serpent-flight');
 ctx.ledger={event(){}};
 ctx.input.hold=()=>{};
 const s={mode:'station',page:'station',dom:{text:'Slate Landing',tab:'concourse'},m:{kind:'expedition',step:1},
  p:{cargo:20,serpents:{}},buttons:[{action:'dock:market',hit:true},{action:'service',hit:true},{action:'launch',hit:true}]};
 await dockedPolicy(ctx,s);ctx.state.pageSince=0;
 await dockedPolicy(ctx,s);ctx.state.deskAction=0;
 s.p.cargo=0;
 await dockedPolicy(ctx,s);ctx.state.deskAction=0;ctx.state.serviced=true;
 await dockedPolicy(ctx,s);
 s.mode='flight';s.f={objective:7,focus:7};
 const call=async(kind,flags)=>{
   Object.assign(s.p.serpents,flags);
   ctx.state.lastNav=0;s.contacts=[{id:7,kind,d:1800,r:10}];
   await flightPolicy(ctx,s);
 };
 await call('lane',{});
 await call('lane',{marked:true});
 await call('escort',{pilotOut:true});
 await call('waypoint',{diverted:true});
 await call('escort',{met:true});
 await call('hole',{hole:true});
 await call('hole',{waiting:true});
 assert.deepEqual(actions,['dock:market','service','launch','F3','F2','F3']);
});

test('Quiet Landing approaches the captive transport, signals and answers the pod request',async()=>{
 const {ctx,actions}=controls('quiet-landing');
 ctx.ledger={event(){}};ctx.input.hold=()=>{};
 const r={marked:true};
 const s={f:{focus:7,objective:7},m:{kind:'expedition'},p:{heartwater:r},contacts:[{id:7,kind:'traffic',name:'Glass Heron',d:4000,r:30}],buttons:[]};
 await flightPolicy(ctx,s);
 r.weapons=true;s.contacts=[{id:7,kind:'beacon',d:535}];await flightPolicy(ctx,s);
 r.confirmed=r.requestPending=true;
 s.contacts=[{mission:true,kind:'salvage',name:'Masu · escape pod',tractor:true}];
 await flightPolicy(ctx,s);assert.deepEqual(actions,['F2','KeyO']);
 r.requestPending=false;await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F2','KeyO','KeyB']);
});

test('The escort flies on Heron’s wing and waits for the watch before taking the mast',async()=>{
 for(const name of ['heron-escort','spire-arrival']){
  const {ctx,actions}=controls(name);
  ctx.ledger={event(){}};ctx.input.hold=()=>{};
  const heron={phase:'escort'},spire={};
  const c={id:7,kind:'traffic',name:'Glass Heron',d:4000,r:30};
  const s={f:{focus:7,objective:7},m:{kind:'expedition'},p:{heron,spire},contacts:[c],buttons:[]};
  if(name==='spire-arrival'){
   await flightPolicy(ctx,s);assert.deepEqual(actions,[]);
   spire.inbound=true;
  }
  await flightPolicy(ctx,s);assert.deepEqual(actions,['F4']);
  ctx.state.lastNav=0;
  if(name==='spire-arrival'){spire.permit=true;c.kind='station'}
  else{heron.cleared=true;c.kind='hole'}
  await flightPolicy(ctx,s);assert.deepEqual(actions,['F4','F3']);
 }
});

test('The hold pilot watches the docking link and reads the slip before deciding',async()=>{
 const {ctx,actions}=controls('inspection-slip');
 ctx.opt['inspection-slip']='copy';ctx.ledger={event(){}};
 const inspection={approach:'unloading'},s={mode:'station',page:'station',dom:{text:'Hold'},p:{inspection}};
 async function visit(tab,...choices){
  s.dom.tab=tab;s.buttons=choices.map(action=>({action,hit:true}));
  ctx.state.pageSig=null;await dockedPolicy(ctx,s);
  ctx.state.pageSince=Date.now()-2000;ctx.state.deskAction=0;await dockedPolicy(ctx,s);
 }
 await visit('yard','dock:spireWindow-quay','yard:next');
 await visit('spireWindow-quay','dock:yard');
 assert.deepEqual(actions,['dock:spireWindow-quay']);
 inspection.linked=true;await visit('spireWindow-quay','dock:yard');
 await visit('yard','yard:tag','yard:next');inspection.read=true;
 await visit('yard','yard:tag','yard:next');
 await visit('yard','yard:lend','yard:copy');inspection.secured=true;
 await visit('concourse','dock:yardVisit');
 await visit('yardVisit','yardVisit:next');
 assert.deepEqual(actions,['dock:spireWindow-quay','dock:yard','yard:tag','yard:next','yard:copy','dock:yardVisit','yardVisit:next']);
});

test('A returning patrol at Brass Spire files its letter under the station',async()=>{
 const {ctx,actions}=controls('spire-mail');
 ctx.ledger={event(){}};ctx.input.hold=()=>{};
 ctx.state.patrolPaid=true;
 const s={mode:'flight',f:{focus:14,localCourse:true},p:{},contacts:[{id:14,name:'Kyoto Base',d:9500}]};
 await flightPolicy(ctx,s);
 async function page(mode,tab,...buttons){
  Object.assign(s,{mode,page:mode==='station'?mode:tab,dom:{text:tab,tab},buttons:buttons.map(b=>({hit:true,cls:'',...b}))});
  ctx.state.pageSig=null;await dockedPolicy(ctx,s);
  ctx.state.pageSince=ctx.state.deskAction=0;await dockedPolicy(ctx,s);
 }
 await page('station','concourse',{action:'dock:bar'});
 s.crewReceipt='Tumbler returned';
 await page('station','bar',{action:'patrolmail:2'});
 await page('menu','notebook',{action:'bookgroup:station'});
 await page('menu','notebook',{action:'bookgroup:station',cls:'active'},{action:'bookentry:8',label:'Brass Spire Station'});
 assert.deepEqual(actions,['F3','dock:bar','patrolmail:2','bookgroup:station','bookentry:8']);
});

test('Onda can wait at the table while the test pilot leaves, returns and traces the passage',async()=>{
 const {ctx,actions}=controls('onda-table');
 ctx.opt.reoffer=true;ctx.ledger={event(){}};
 const onda={},s={mode:'station',page:'station',dom:{text:'The folded chart'},p:{onda,rank:16}};
 async function visit(tab,...choices){
  s.dom.tab=tab;s.buttons=choices.map(action=>({action,hit:true}));
  ctx.state.pageSig=null;await dockedPolicy(ctx,s);
  ctx.state.pageSince=Date.now()-2000;ctx.state.deskAction=0;await dockedPolicy(ctx,s);
 }
 await visit('market','dock:bar');
 await visit('bar','dock:arch');
 await visit('arch','arch:sign','arch:later');
 onda.deferred=true;
 await visit('concourse','dock:arch');
 await visit('arch','arch:sign','arch:later');
 s.m={step:0};
 await visit('arch','arch:trace','arch:next');
 await visit('arch','arch:copy','arch:next');
 await visit('arch','arch:next');
 assert.deepEqual(actions,['dock:bar','dock:arch','arch:later','dock:arch','arch:sign','arch:trace','arch:copy','arch:next']);
});

test('the Silver flight waits for a bearing and the two crews, crossing on F3 and approaching the ore lift without docking',async()=>{
 const {ctx,actions}=controls('silver-lift');
 ctx.ledger={event(){}};ctx.input.hold=()=>{};
 const channel={},c={kind:'hole',name:'Eastern passage',id:7,d:12000,r:60};
 const s={f:{focus:7,objective:7},m:{kind:'expedition'},p:{channel},contacts:[c],buttons:[]};
 await flightPolicy(ctx,s);
 channel.marked=true;await flightPolicy(ctx,s);
 ctx.state.lastNav=0;channel.waiting=true;await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F3']);
 c.kind='station';c.name='Silver Spire';channel.waiting=false;await flightPolicy(ctx,s);
 ctx.state.lastNav=0;channel.inside=true;await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F3','F2']);
});

test('the Silver intercept pilot leaves the ore lift only with the relief crew and gives the helm back after the patrol',async()=>{
 const {ctx,actions}=controls('silver-patrol');
 ctx.ledger={event(){}};ctx.input.hold=()=>{};
 const channel={phase:'approach'},c={kind:'station',name:'Cedar Spire',id:7,d:19000,r:60};
 const s={f:{focus:7,objective:7},m:{kind:'expedition'},p:{channel},contacts:[c],buttons:[]};
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,[]);
 channel.joined=true;await flightPolicy(ctx,s);
 channel.phase='patrol';ctx.state.lastNav=0;await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F2']);
 channel.phase='ridge';s.f.mouseFlight=true;await flightPolicy(ctx,s);
 s.f.mouseFlight=false;await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F2','Space','F2']);
});

test('the Cedar pilot plots through Orders and lets the helm turn at each shaft light',async()=>{
 const {ctx,actions}=controls('cedar-bore');
 ctx.ledger={event(){}};ctx.input.hold=()=>{};
 const channel={phase:'siege'},s={f:{},m:{kind:'expedition'},p:{channel}};
 for(const action of ['deckpage:orders','archroute']){
  s.buttons=[{action,hit:true}];ctx.state.plotBore=0;
  await flightPolicy(ctx,s);
 }
 for(const bore of [0,1,2]){channel.bore=bore;s.f.auto=42;await flightPolicy(ctx,s)}
 delete channel.bore;channel.below=true;ctx.state.plotBore=0;
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['deckpage:orders','archroute']);
});

test('the campaign pilot lets the helm climb above the rim before firing at a blocked feed',async()=>{
 const {ctx,actions}=controls('cedar-feeds');
 ctx.opt={};
 const s={f:{focus:23,objective:23},p:{channel:{leg:'archAttack',phase:'siege'}},m:{kind:'expedition'},
  plate:{shown:true,cap:'F2',verb:'Climb',object:'above the rim'},contacts:[],buttons:[]};
 await flightPolicy(ctx,s);
 s.f.auto=23;Object.assign(s.plate,{cap:'',verb:'Climbing above',object:'the rim'});
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F2']);
});

test('the Cedar pilot ignores closer fighters for the marked feed and requests clearance when the curtain drops',async()=>{
 const {ctx,actions}=controls('cedar-feeds');
 ctx.ledger={event(){}};ctx.input.hold=ctx.input.move=()=>{};
 const channel={phase:'siege'};
 const target={name:'South lift shield generator',mission:true,hostile:true,id:23,d:375,kind:'enemy'};
 const s={f:{focus:5,objective:23},p:{channel},m:{kind:'expedition'},contacts:[{name:'Scout',hostile:true,id:5,d:70},target],buttons:[]};
 await flightPolicy(ctx,s);
 channel.phase='berth';s.contacts=[{name:'Cedar Spire',id:2,d:600,kind:'station',r:85}];
 s.f.focus=s.f.objective=2;
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['KeyN','F3']);
});

test('the gallery pilot handles the valve, the museum and the deck as distinct choices',async()=>{
 const {ctx,actions}=controls('cedar-gallery');
 ctx.opt['cedar-gallery']='remember';ctx.ledger={event(){}};
 const s={mode:'station',page:'station',dom:{tab:'arch',text:'Receiving deck'},m:{step:3}};
 for(const choices of [['photograph','remember'],['galleryDoor'],['next'],['backLift'],['release']]){
  s.buttons=choices.map(action=>({action:'arch:'+action,hit:true}));
  ctx.state.pageSig=null;await dockedPolicy(ctx,s);
  ctx.state.pageSince=Date.now()-2000;ctx.state.deskAction=0;await dockedPolicy(ctx,s);
 }
 assert.deepEqual(actions,['arch:remember','arch:galleryDoor','arch:next','arch:backLift','arch:release']);
});

test('the roof watch pilot listens for Kade, closes the range and waits for the others before docking',async()=>{
 const {ctx,actions}=controls('cedar-west');
 ctx.ledger={event(){}};ctx.input.hold=ctx.input.move=()=>{};
 const west={leg:'archEscape',phase:'contact'},mark={name:'Nami Kade',kind:'traffic',id:21,d:8000,r:6};
 const s={f:{objective:21,focus:21},p:{west},m:{kind:'expedition'},contacts:[mark],buttons:[]};
 await flightPolicy(ctx,s);assert.deepEqual(actions,[]);
 west.phase='rendezvous';await flightPolicy(ctx,s);
 Object.assign(west,{phase:'open',waiting:true});mark.kind='hole';ctx.state.lastNav=0;
 await flightPolicy(ctx,s);assert.deepEqual(actions,['F2']);
 Object.assign(west,{leg:'archReturn',phase:'berth',waiting:false});mark.kind='station';
 await flightPolicy(ctx,s);assert.deepEqual(actions,['F2','F3']);
});

test('the supper pilot gives the chosen account, reads the reply and folds it into the chart',async()=>{
 const {ctx,actions}=controls('cedar-supper');
 ctx.opt['cedar-supper']='hearing';ctx.ledger={event(){}};
 const s={mode:'station',page:'station',dom:{tab:'arch',text:'The empty chair'},m:{step:6}};
 for(const choices of [['handle','hearing'],['wire','next'],['next']]){
  s.buttons=choices.map(action=>({action:'arch:'+action,hit:true}));
  ctx.state.pageSig=null;await dockedPolicy(ctx,s);
  ctx.state.pageSince=Date.now()-2000;ctx.state.deskAction=0;await dockedPolicy(ctx,s);
 }
 assert.deepEqual(actions,['arch:hearing','arch:wire','arch:next']);
});

test('Sumi gets her visit before Hasumi and a deferred address can be accepted on the second visit',async()=>{
 const {ctx,actions}=controls('folded-address');
 ctx.opt.reoffer=true;ctx.ledger={event(){}};
 const address={wake:false};
 const s={mode:'station',page:'station',dom:{text:'Brass Spire'},p:{address}};
 for(const [tab,action,line] of [['concourse','dock:yardVisit'],['yardVisit','yardVisit:next'],
    ['concourse','dock:bar'],['kessel','kessel:later','offer'],['kessel','kessel:sign','choiceAgain']]){
  address.wake=actions.length>=2;address.line=line;s.dom.tab=tab;
  s.buttons=[...new Set([action,...(line?['kessel:sign']:[])])].map(action=>({action,hit:true}));
  ctx.state.pageSig=null;await dockedPolicy(ctx,s);
  ctx.state.pageSince=Date.now()-2000;ctx.state.deskAction=0;await dockedPolicy(ctx,s);
 }
 assert.deepEqual(actions,['dock:yardVisit','yardVisit:next','dock:bar','kessel:later','kessel:sign']);
});

test('the Veil pilot waits for the scout, then breaks off after recall even with a ship in range',async()=>{
 const {ctx,actions}=controls('veil-departure');
 ctx.ledger={event(){}};ctx.input.hold=ctx.input.move=()=>{};
 const veil={leg:'kesselDepart'},hole={name:'Veil-13',kind:'hole',id:21,d:8000,r:6};
 const s={f:{objective:21,focus:21},p:{veil},m:{kind:'expedition'},contacts:[hole],buttons:[]};
 await flightPolicy(ctx,s);
 veil.formed=true;await flightPolicy(ctx,s);
 veil.waiting=true;ctx.state.lastNav=0;await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F3']);
 ctx.opt={'veil-fleet':true};Object.assign(veil,{leg:'kesselVeil',engaged:true,recalled:true,waiting:false});
 s.contacts.unshift({id:22,hostile:true,mission:true,name:'Division screen 7',d:150});
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F3','F3']);
});

test('Marta’s pilot waits for the manifest and yields the final berth to the convoy',async()=>{
 const {ctx,actions}=controls('tin-kettle');
 ctx.input.hold=ctx.input.move=()=>{};ctx.ledger={event(){}};
 const kettle={phase:'start'},fix={name:'Eisenmark · relay 40',kind:'lane',id:21,d:1440,r:16};
 const s={f:{objective:21,focus:21},m:{kind:'expedition'},p:{kettle},contacts:[fix],buttons:[]};
 const fly=async phase=>{ctx.state.lastNav=0;kettle.phase=phase;await flightPolicy(ctx,s)};
 await fly('start');assert.deepEqual(actions,[]);
 await fly('lane');assert.deepEqual(actions,['F3']);
 kettle.hailed=true;fix.kind='gate';await fly('inspect');
 assert.deepEqual(actions,['F3']);
 await fly('open');assert.deepEqual(actions,['F3','F3']);
 ctx.opt={'juniper-ring':true};fix.kind='waypoint';
 await fly('approach');assert.deepEqual(actions,['F3','F3','F2']);
 fix.kind='planet';kettle.waiting=true;await fly('berth');
 assert.deepEqual(actions,['F3','F3','F2']);
 kettle.waiting=false;await fly('berth');assert.deepEqual(actions,['F3','F3','F2','F3']);
});

test('Otto’s pilot flies the approach, releases the helm after the fight and asks the print works for a berth',async()=>{
 const {ctx,actions}=controls('amber-rest');
 ctx.input.hold=ctx.input.move=()=>{};ctx.ledger={event(){}};
 const press={phase:'approach'},fix={name:'Amber Rest harbour approach',kind:'waypoint',id:21,d:15038,r:16};
 const s={f:{objective:21,focus:21},m:{kind:'expedition'},p:{press},contacts:[fix],buttons:[]};
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F2']);
 Object.assign(press,{phase:'berth',broken:true});
 Object.assign(fix,{kind:'station',name:'Amber Rest',d:970});
 ctx.state.lastNav=0;s.f.mouseFlight=true;
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F2','Space']);
 s.f.mouseFlight=false;
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F2','Space','F3']);
});

test('a pilot on the Forge survey keeps formation with Otto and can reacquire the next lamp after reload',async()=>{
 const {ctx,actions}=controls('forge-lights');
 ctx.input.hold=()=>{};ctx.ledger={event(){}};
 const s={f:{autoMode:'formation',objective:82,focus:82},m:{kind:'expedition'},p:{yard:{phase:'inbound'}},
  contacts:[{name:'Survey light 3',kind:'waypoint',id:82,d:720,r:7}],buttons:[]};
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,[]);
 s.f.autoMode=null;
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F2']);
});

test('the rescue flight waits for both wing calls and a landing slot at the repair berth',async()=>{
 const {ctx,actions}=controls('vigil-launch');
 ctx.input.hold=ctx.input.move=()=>{};ctx.ledger={event(){}};
 const dispatchWing={phase:'start'},fix={name:'Badlands',kind:'hole',id:31,r:35,d:2800};
 const s={f:{objective:31,focus:31},m:{kind:'expedition'},p:{dispatchWing},contacts:[fix],buttons:[]};
 const fly=async(phase,waiting=false)=>{
  ctx.state.lastNav=0;Object.assign(dispatchWing,{phase,waiting});await flightPolicy(ctx,s);
 };
 await fly('start');await fly('course');await fly('open',true);
 assert.deepEqual(actions,['F3']);
 ctx.opt={'badlands-watch':true};fix.kind='station';
 await fly('regroup');await fly('approach');await fly('berth',true);
 assert.deepEqual(actions,['F3','F2']);
 await fly('berth');assert.deepEqual(actions,['F3','F2','F3']);
});

test('the pilot lets Strider finish and only selects the requested question',async()=>{
 for(const choice of ['ticket','aunt']){
  const {ctx,actions}=controls('empty-bunks');ctx.opt['empty-bunks']=choice;ctx.ledger={event(){}};
  const s={mode:'station',page:'station',dom:{text:'Repair berth',tab:'president'},m:{step:3},p:{bunks:'chair'},
   buttons:['next','ticket','aunt'].map(k=>({action:'president:'+k,label:k,hit:true}))};
  await dockedPolicy(ctx,s);ctx.state.pageSince=0;
  await dockedPolicy(ctx,s);assert.deepEqual(actions,[]);
  s.p.bunks='choose';await dockedPolicy(ctx,s);assert.deepEqual(actions,['president:'+choice]);
 }
});

test('the pilot waits for Kade, takes the inner fold and stays with Greyfin when the gate becomes the objective',async()=>{
 const {ctx,actions}=controls('inner-fold');
 ctx.input.hold=ctx.input.move=()=>{};ctx.ledger={event(){}};
 const dispatchWing={phase:'start'},fix={name:'Inner fold',kind:'hole',id:31,r:35,d:2800};
 const s={f:{objective:31,focus:31},m:{kind:'expedition'},p:{dispatchWing},contacts:[fix],buttons:[]};
 const fly=async phase=>{
  ctx.state.lastNav=0;dispatchWing.phase=phase;await flightPolicy(ctx,s);
 };
 await fly('start');await fly('course');assert.deepEqual(actions,['F3']);
 ctx.opt={'receiver-watch':true};fix.kind='enemy';
 await fly('reception');await fly('dish');await fly('confirmation');
 assert.deepEqual(actions,['F3','F2']);
 ctx.opt={'frostline-convoy':true};fix.kind='traffic';
 await fly('muster');s.f.autoMode='formation';fix.kind='gate';await fly('fence');
 assert.deepEqual(actions,['F3','F2','F4']);
});

test('the rescue pilot respects the watch, the berth clearance, the return crossing and the carrier reveal',async()=>{
 const {ctx,actions}=controls('gate-watch');
 ctx.input.hold=ctx.input.move=()=>{};ctx.ledger={event(){}};
 const dispatchWing={phase:'start',heard:[]},fix={name:'Frostline',kind:'gate',id:91,r:50,d:1100};
 const s={f:{objective:91,focus:91},m:{kind:'expedition'},p:{dispatchWing},contacts:[fix],buttons:[]};
 const fly=async phase=>{
  ctx.state.lastNav=0;dispatchWing.phase=phase;await flightPolicy(ctx,s);
 };
 await fly('prototypes');await fly('codes');assert.deepEqual(actions,[]);
 await fly('open');assert.deepEqual(actions,['F3']);
 ctx.opt={'prison-inbound':true};fix.kind='station';dispatchWing.waiting=true;
 await fly('berth');assert.deepEqual(actions,['F3']);
 dispatchWing.waiting=false;await fly('berth');assert.deepEqual(actions,['F3','F3']);
 ctx.opt={'ward-outbound':true};fix.kind='gate';
 await fly('run');dispatchWing.heard.push('wakeLights');await fly('run');
 await fly('blockade');await fly('evacuate');await fly('sacrifice');await fly('open');
 assert.deepEqual(actions,['F3','F3','F2','F3']);
 ctx.opt={'carrier-return':true};fix.kind='waypoint';dispatchWing.heard=[];
 await fly('pursuit');dispatchWing.heard.push('homePursuit');await fly('pursuit');
 await fly('challenge');fix.kind='station';await fly('reveal');await fly('berth');
 assert.deepEqual(actions,['F3','F3','F2','F3','F2','F3']);
});

test('the rescue pilot closes the shutter and follows the report to the envelope',async()=>{
 const {ctx,actions}=controls('visitors-ward');ctx.ledger={event(){}};
 const s={mode:'station',page:'station',dom:{text:'Infirmary',tab:'president'},p:{wardLine:'alarm'},
  buttons:['next','shutter'].map(k=>({action:'president:'+k,label:k,hit:true}))};
 await dockedPolicy(ctx,s);ctx.state.pageSince=0;
 await dockedPolicy(ctx,s);assert.deepEqual(actions,['president:shutter']);
 ctx.opt={'recovery-report':true};s.p={reportLine:'linen'};ctx.state.deskAction=0;ctx.state.pageSince=0;
 await dockedPolicy(ctx,s);assert.deepEqual(actions,['president:shutter','president:next']);
});

test('the family errand uses the public Hearth directory and keeps the three replies available on separate pilots',async()=>{
 for(const answer of ['cap','clock','eyelet']){
  const {ctx,actions}=controls('greyfin-letter');ctx.opt['greyfin-letter']=answer;ctx.ledger={event(){}};
  const s={mode:'menu',page:'map',dom:{text:'Ports',tab:'concourse'},p:{greyfinPost:'waiting'},
   buttons:[{action:'navfilter:ports',cls:'active'},{action:'navcontact:2',cls:'',hit:true,label:'Hearth'}]};
  const press=async()=>{await dockedPolicy(ctx,s);ctx.state.pageSince=0;ctx.state.deskAction=0;await dockedPolicy(ctx,s)};
  await press();
  s.mode=s.page='station';s.dom.text='Hearth';s.p.port='Manhattan';
  s.buttons=['open','cap','clock','eyelet'].map(k=>({action:'greyfinPost:'+k,label:k,hit:true}));
  await press();s.p.greyfinPost='open';s.dom.text='The second page';await press();
  assert.deepEqual(actions,['navcontact:2','greyfinPost:open','greyfinPost:'+answer]);
 }
});

test('the watch mess offers a refit, a signature and a return to the same order',async()=>{
 for(const choice of ['refit','sign']){
  const {ctx,actions}=controls('watch-mess');ctx.opt['watch-mess']=choice;ctx.ledger={event(){}};
  const s={mode:'station',page:'station',dom:{text:'The old work order',tab:'lair'},p:{messLine:'offer'},
   buttons:['sign','later','next'].map(k=>({action:'lair:'+k,label:k,hit:true}))};
  await dockedPolicy(ctx,s);ctx.state.pageSince=0;await dockedPolicy(ctx,s);
  assert.deepEqual(actions,[choice==='refit'?'lair:later':'lair:sign']);
 }
});

test('survey flight waits through the carrier move and releases the helm on first contact',async()=>{
 const {ctx,actions}=controls('plasma-survey');
 ctx.input.hold=ctx.input.move=()=>{};ctx.ledger={event(){}};
 const plasma={heard:['ferry','dropFix']};
 const s={p:{plasma},m:{kind:'expedition'},f:{objective:15,focus:15},buttons:[],
  contacts:[{id:15,name:'Plasma survey fix',kind:'waypoint',d:9850,r:10}]};
 await flightPolicy(ctx,s);assert.deepEqual(actions,[]);
 plasma.heard.push('flank');await flightPolicy(ctx,s);
 ctx.state.lastNav=0;plasma.contact=true;await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F2']);
});

test('the shell run restores shields once and selects the ordered feed over the nearest guard',async()=>{
 const {ctx,actions}=controls('shell-feeds');
 ctx.input.hold=()=>{};ctx.ledger={event(){}};
 const s={maxShield:300,maxHull:425,p:{plasma:{phase:'feeds'},shield:50,bats:6,hull:400},
  f:{objective:35,focus:1,lastHitAgo:1},contacts:[
   {id:1,hostile:true,name:'Guard',d:160},
   {id:17,hostile:true,name:'Lair shield generator 1',d:1650},
   {id:35,hostile:true,name:'Lair shield generator 3',d:2600}]};
 await flightPolicy(ctx,s);await flightPolicy(ctx,s);
 assert.deepEqual(actions,['KeyF','KeyN']);
});

test('a Night Ferry refit uses locker stock once, then walks back through the concourse',async()=>{
 const {ctx,actions}=controls('watch-mess');ctx.opt['watch-mess']='lintel';ctx.ledger={event(){}};
 const s={mode:'station',page:'station',dom:{text:'Dealer',tab:'outfit'},
  p:{messLine:'messRefit',fittings:{primary:[172,3,5,37]},refit:{owned:[37,172,221],turrets:[],models:{primary:172,spare:37,turret:221}}},
  buttons:['armtab:guns','stock:hold','pickware:221','fit:turret','dock:concourse','dock:lair']
    .map(action=>({action,cls:'active',hit:true,label:action}))};
 const press=async()=>{await dockedPolicy(ctx,s);ctx.state.pageSince=0;ctx.state.deskAction=0;await dockedPolicy(ctx,s)};
 await press();s.p.refit.turrets.push(221);await press();s.dom.tab='concourse';await press();
 assert.deepEqual(actions,['fit:turret','dock:concourse','dock:lair']);
});

test('the Lintel can refit after a different patrol haul and a lower Order standing',async()=>{
 const {ctx,actions}=controls('watch-mess');ctx.opt['watch-mess']='lintel';ctx.ledger={event(){}};
 const bank=[0,3,4],stock=[54,283],turrets=[];
 const s={mode:'station',page:'station',dom:{text:'Dealer',tab:'outfit'},
  p:{messLine:'messRefit',bats:22,missiles:8,fittings:{primary:bank},
   refit:{up:{armor:3,shield:4,reactor:5},cm:6,owned:stock,turrets,models:{primary:163,spare:54,turret:283}}}};
 async function press(...actions){
  s.buttons=actions.map(action=>({action,cls:'active',hit:true,label:action}));
  ctx.state.pageSince=0;ctx.state.deskAction=0;await dockedPolicy(ctx,s);
 }
 await dockedPolicy(ctx,{...s,buttons:[]}); // let the dealer screen settle
 await press('armtab:guns','stock:dealer','pickware:163','transact');stock.push(163);
 await press('armtab:guns','stock:hold','pickware:163','fit:primary');bank[0]=163;
 await press('armtab:guns','stock:hold','pickware:54','fit:add');bank.push(54);
 await press('armtab:guns','stock:hold','pickware:283','fit:turret');turrets.push(283);
 await press('dock:concourse');
 assert.deepEqual(actions,['transact','fit:primary','fit:add','fit:turret','dock:concourse']);
});

test('a hit does not cancel the route around the shell before the next feed is in sight',async()=>{
 const {ctx,actions}=controls('shell-feeds');ctx.input.hold=()=>{};ctx.ledger={event(){}};
 const s={p:{plasma:{phase:'feeds'}},f:{focus:11,objective:11,lastHitAgo:.1},
  contacts:[{id:11,hostile:true,name:'Lair shield generator 3',d:2227}]};
 await flightPolicy(ctx,s);s.f.auto=11;await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F2']);
});

test('the chamber holds course during the lock and pulls the cell only once, including after a lost ship',async()=>{
 for(const route of ['cell-chamber','cell-escape']){
  const {ctx,actions}=controls(route);ctx.input.hold=()=>{};ctx.ledger={event(){}};
  const s={p:{plasma:{phase:'core',lock:true}},f:{focus:14,objective:14},buttons:[],
   contacts:[{id:14,name:'Choir power cell',kind:'salvage',tractor:true}]};
  await flightPolicy(ctx,s);assert.deepEqual(actions,[]);
  s.p.plasma.lock=false;await flightPolicy(ctx,s);s.towing=true;ctx.state.lastB=0;await flightPolicy(ctx,s);
  assert.deepEqual(actions,['KeyB']);
 }
});

test('the return pilot clears the underside of the lock before docking with the passage',async()=>{
 const {ctx,actions}=controls('cell-escape');ctx.input.hold=()=>{};ctx.ledger={event(){}};
 const s={p:{plasma:{phase:'keel'}},m:{kind:'expedition'},f:{focus:15,objective:15,charge:0},buttons:[],
  contacts:[{id:15,name:'Folding passage',kind:'hole',r:55,d:12414}]};
 await flightPolicy(ctx,s);s.p.plasma.phase='open';await flightPolicy(ctx,s);
 assert.deepEqual(actions,['KeyC','F3']);
});

test('Juniper escort follows the flight until the landing call switches to docking',async()=>{
 const {ctx,actions}=controls('juniper-recovery');ctx.input.hold=()=>{};ctx.ledger={event(){}};
 const s={p:{juniper:{phase:'start'}},m:{kind:'expedition'},f:{focus:15,objective:15},buttons:[],
  contacts:[{id:15,name:'Juniper Beacon',kind:'planet',r:2000,d:17000},{hostile:true,name:'Unrelated patrol',d:120}]};
 await flightPolicy(ctx,s);assert.deepEqual(actions,[]);
 s.p.juniper.phase='homeward';await flightPolicy(ctx,s);
 s.p.juniper.phase='berth';ctx.state.lastNav=0;s.f.auto=15;s.f.autoMode='goto';s.contacts[0].d=2999;
 await flightPolicy(ctx,s);assert.deepEqual(actions,['F2','F3']);
});

test('the Juniper reader takes either source, then sounds the score',async()=>{
 for(const source of ['tape','print']){
  const {ctx,actions}=controls('folio-bench');ctx.opt['folio-bench']=source;ctx.ledger={event(){}};
  const s={mode:'station',page:'station',dom:{text:'Reader',tab:'concourse'},p:{bench:{room:'lab'}},
   buttons:['dock:lair','lair:tape','lair:print','lair:sound','lair:cue0','lair:cue1','lair:turn','lair:file'].map(action=>({action,hit:true,label:action}))};
  const tape=source==='tape',task=tape?'recorder':'negative';
  for(const [line,value] of [['record'],['choose'],[task],[task,tape?0:1],[task,tape?1:2],['sound']]){
   s.p.bench.line=line;s.p.bench[tape?'cue':'turn']=value;s.dom.text=line+value;
   await dockedPolicy(ctx,s);ctx.state.pageSince=0;ctx.state.deskAction=0;await dockedPolicy(ctx,s);
   s.dom.tab='lair';
  }
  assert.deepEqual(actions,['dock:lair','lair:'+source,...(tape?['lair:cue0','lair:cue1']:['lair:turn','lair:turn']),'lair:file','lair:sound']);
  ctx.opt['crew-reading']=true;s.p.bench={room:'lab',line:task};s.dom.text='Ask the crew';
  s.buttons.push({action:'lair:crew',hit:true,label:'Ask for help'});
  await dockedPolicy(ctx,s);ctx.state.pageSince=0;ctx.state.deskAction=0;await dockedPolicy(ctx,s);
  assert.equal(actions.at(-1),'lair:crew');
 }
});

test('the stores pilot leaves enough cash for repairs even when the decoy counter has no limit',async()=>{
 const {ctx,actions}=controls('ridge-stores');ctx.opt['ridge-stores']='refit';ctx.ledger={event(){}};
 const s={mode:'station',page:'station',dom:{text:'Stores',tab:'outfit'},
  p:{ridge:{room:'offer',line:'secondLook',cm:6,deferred:true},missiles:12},
  buttons:['supply:missiles','supply:cm','dock:concourse','dock:evac','service'].map(action=>({action,hit:true,label:action}))};
 const press=async()=>{await dockedPolicy(ctx,s);ctx.state.pageSince=0;ctx.state.deskAction=0;await dockedPolicy(ctx,s)};
 await press();s.p.ridge.cm=12;await press();s.dom.tab='concourse';await press();
 assert.deepEqual(actions,['supply:cm','dock:concourse','dock:evac']);
});

test('the recall from the ridge takes priority over the surviving pursuit',async()=>{
 const {ctx,actions}=controls('ridge-defense');ctx.input.hold=()=>{};ctx.ledger={event(){}};
 const s={p:{defense:{phase:'berth'}},m:{kind:'expedition'},f:{focus:21,objective:21},buttons:[],
  contacts:[{id:9,hostile:true,mission:true,d:173},{id:21,name:'Juniper Beacon',kind:'planet',r:2000,d:4950}]};
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F3']);
});

test('the evacuation pilot uses the physical latch before looking at the register',async()=>{
 for(const input of [undefined,'cradle','engine']){
  const {ctx,actions}=controls('last-lighter');ctx.ledger={event(){}};
  const s={mode:'station',page:'station',dom:{text:'Locker',tab:'evac'},p:{ridge:{room:'pad',input}},
   buttons:['evac:next','evac:secure','evac:cradle','evac:engine'].map(action=>({action,hit:true,label:action}))};
  for(const line of ['confirm','apronCase']){
   s.dom.text=s.p.ridge.line=line;await dockedPolicy(ctx,s);ctx.state.pageSince=0;ctx.state.deskAction=0;await dockedPolicy(ctx,s);
  }
  assert.deepEqual(actions,['evac:'+(input||'secure'),'evac:next']);
 }
});

test('Quill gets the bay first, then the pilot requests clearance at Night Ferry',async()=>{
 const {ctx,actions}=controls('lighter-escort');ctx.input.hold=()=>{};ctx.ledger={event(){}};
 const s={p:{lift:{phase:'start'}},m:{kind:'expedition'},f:{focus:16,objective:16},buttons:[{dmode:'wing',disabled:true}],
  contacts:[{id:16,name:'Quill',kind:'traffic',r:19,d:590}]};
 await flightPolicy(ctx,s);
 s.buttons[0].disabled=false;s.contacts[0].d=285;s.p.lift.phase='run';ctx.state.lastNav=0;
 await flightPolicy(ctx,s);
 s.p.lift.arrival=true;ctx.state.lastNav=0;
 await flightPolicy(ctx,s);assert.deepEqual(actions,['F2','F4']);
 s.p.lift.docked=true;s.p.lift.phase='berth';s.contacts=[{id:20,name:'Night Ferry',kind:'station',r:230,d:500}];
 s.f.focus=s.f.objective=20;
 await flightPolicy(ctx,s);assert.deepEqual(actions,['F2','F4','F3']);
});

test('Alpha leaves the surviving patrol when the home gate opens',async()=>{
 const {ctx,actions}=controls('home-gate');ctx.input.hold=()=>{};ctx.ledger={event(){}};
 const s={p:{sortie:{phase:'guard'}},m:{kind:'expedition'},f:{focus:21,objective:21},buttons:[],
  contacts:[{id:17,hostile:true,mission:true,d:173},{id:21,name:'Home gate',kind:'gate',r:258,d:1800}]};
 await flightPolicy(ctx,s);assert.deepEqual(actions,[]);
 s.p.sortie.phase='open';
 await flightPolicy(ctx,s);assert.deepEqual(actions,['F3']);
});

test('the wall pilot respects the manual flight restriction and waits for airlock clearance',async()=>{
 const {ctx,actions}=controls('outer-wall');ctx.input.hold=()=>{};ctx.ledger={event(){}};
 const s={p:{wall:{}},m:{kind:'expedition'},f:{focus:17,objective:17},buttons:[],
  contacts:[{id:17,name:'Kade',kind:'escort',local:[10,20,8010],d:8010}]};
 await flightPolicy(ctx,s);assert.deepEqual(actions,[]);
 s.p.wall.course=true;
 await flightPolicy(ctx,s);assert.deepEqual(actions,['KeyC']);
 s.p.wall.cut=true;s.contacts[0].kind='waypoint';
 await flightPolicy(ctx,s);s.p.wall.docking=true;ctx.state.wallDock=0;
 await flightPolicy(ctx,s);assert.deepEqual(actions,['KeyC','F3']);
});

for(const mode of ['outer-wall','campaign'])test(mode+' pilot climbs out of the well even after finishing a pass inverted',async()=>{
 const {ctx,actions}=controls(mode);
 ctx.input.hold=keys=>actions.push(keys.join('+'));
 const s={p:{wall:{course:true,marked:true,up:[0,-1,0]}},m:{kind:'expedition'},buttons:[],
  f:{objective:21,pos:[-768,-406,975]},contacts:[{id:21,hostile:true,d:2000,local:[0,0,2000]}]};
 await flightPolicy(ctx,s);
 s.p.wall.up=[1,0,0];await flightPolicy(ctx,s);
 s.p.wall.up=[0,0,-1];await flightPolicy(ctx,s);
 s.f.pos[1]=250;await flightPolicy(ctx,s);
 assert.deepEqual(actions,['KeyK+KeyS','KeyD+KeyS','KeyX+KeyS','KeyW']);
});

for(const mode of ['choir-city','campaign'])test(mode+' pilot keeps moving while Kade reads the perimeter and releases the helm for the film',async()=>{
 const {ctx,actions}=controls(mode);ctx.ledger={event(){}};
 ctx.input.hold=keys=>actions.push(keys.join('+'));
 const s={now:0,p:{city:{bearing:true,near:true,phase:'start'}},m:{kind:'expedition'},f:{auto:33,objective:33},buttons:[],contacts:[]};
 await flightPolicy(ctx,s);s.f.auto=null;await flightPolicy(ctx,s);
 s.now=6600;await flightPolicy(ctx,s);
 s.p.city.opened=true;await flightPolicy(ctx,s);
 assert.deepEqual(actions,['Escape','KeyS+KeyD+KeyI','KeyS+KeyA+KeyK','']);
});

for(const reply of ['keep','later'])test('Hearth pilot answers Orrel only at the offer · '+reply,async()=>{
 const {ctx,actions}=controls('after-watch');ctx.opt['after-watch']=reply;ctx.ledger={event(){}};
 const s={mode:'station',page:'station',dom:{text:'Arrivals',tab:'concourse'},p:{reunion:{line:'terms'}},
  buttons:['dock:evac','evac:next','evac:keep','evac:later'].map(action=>({action,hit:true,label:action}))};
 const press=async()=>{await dockedPolicy(ctx,s);ctx.state.pageSince=0;ctx.state.deskAction=0;await dockedPolicy(ctx,s)};
 await press();s.dom.tab='evac';await press();s.p.reunion.line=reply;await press();
 assert.deepEqual(actions,['dock:evac','evac:'+reply,'evac:next']);
});

test('the post pilot leaves the notebook closed during the handoff from Best Path to docking',async()=>{
 const {ctx,actions}=controls('four-birthdays');
 ctx.ledger={event(){}};
 const s={p:{birthday:{}},f:{auto:4,autoMode:'dock',localCourse:false},contacts:[],
  buttons:[{action:'flightcmd:notebook',hit:true}]};
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,[]);
 s.f.auto=null;
 ctx.state.awaitingBerth=true;
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,[]);
 ctx.state.awaitingBerth=false;
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['flightcmd:notebook']);
});

test('Low Water only sells rations from the matching offer when the ship lacks room',async()=>{
 const {ctx,actions}=controls('low-water');
 ctx.ledger={event(){}};
 const offer={action:'job:3',offer:'the outer pumping station',hit:true,disabled:true};
 const s={mode:'station',page:'station',dom:{tab:'dispatch',text:'Night shift'},p:{},buttons:[
   {action:'clearhold:1,board,0',label:'Food Rations',hit:true},
   {action:'clearhold:3,board,1',label:'Oxygen',hit:true},
   {action:'clearhold:3,board,0',label:'Food Rations',hit:true},offer]};
 await dockedPolicy(ctx,s);
 ctx.state.pageSince=ctx.state.deskAction=0;await dockedPolicy(ctx,s);
 offer.disabled=false;ctx.state.deskAction=0;await dockedPolicy(ctx,s);
 assert.deepEqual(actions,['clearhold:3,board,0','job:3']);
});

test('nearest reads the visible patrol distances and keeps a named selection until signing',async()=>{
 const {ctx,actions}=controls('crew-patrol');
 ctx.opt['crew-patrol']='nearest';ctx.ledger={event(){}};
 const s={mode:'station',page:'station',dom:{tab:'dispatch',text:'Local work'},p:{},buttons:[
  {posting:'Amber patrol',fix:'Away',action:'readposting:0',hit:true},
  {posting:'Chalk patrol',fix:'Covenant · 112.7 km',action:'readposting:1',hit:true},
  {posting:'Tin Roof patrol',fix:'Front · 35.5 km',action:'readposting:2',hit:true},
  {posting:'Bring in Rae',fix:'Front · 1 km',action:'readposting:3',hit:true}
 ]};
 await dockedPolicy(ctx,s);ctx.state.pageSince=ctx.state.deskAction=0;
 await dockedPolicy(ctx,s);
 assert.equal(ctx.state.selectedCrew,'Tin Roof');
 s.buttons[2].pressed='true';s.buttons.push({action:'takeposting:2',hit:true});
 ctx.state.deskAction=0;await dockedPolicy(ctx,s);
 assert.deepEqual(actions,['readposting:2','takeposting:2']);
});

test('an unavailable named patrol lists the new roster and never signs a different crew',async()=>{
 const {ctx,actions}=controls('crew-patrol');
 ctx.opt['crew-patrol']='Chalk';ctx.ledger={event(){}};
 const s={mode:'station',page:'station',dom:{tab:'dispatch',text:'Local work'},p:{},buttons:[
  {posting:'Latchkey patrol',label:'Crown IndustrialLatchkey patrol',action:'readposting:0',hit:true}
 ]};
 await dockedPolicy(ctx,s);ctx.state.pageSince=ctx.state.deskAction=0;
 await assert.rejects(dockedPolicy(ctx,s),/Missing posting for Chalk patrol.*Latchkey patrol/);
 assert.deepEqual(actions,[]);
});

test('the Bellwether pilot reads both sides of the brake log before sharing it',async()=>{
 const {ctx,actions}=controls('quill-proof');
 ctx.opt['quill-proof']='both';ctx.ledger={event(){}};
 const ticket={side:'back',read:true};
 const s={mode:'station',page:'station',dom:{text:'Inspection',tab:'bell'},p:{ticket,quill:{}},m:{step:4}};
 async function view(...buttons){
  s.buttons=buttons.map(action=>({action,hit:true,label:action}));
  ctx.state.pageSince=0;ctx.state.deskAction=0;
  await dockedPolicy(ctx,s);
 }
 for(let pass=0;pass<2;pass++)await view('bell:compare','ticket:close');
 ticket.brake='back';await view('bell:turn','bell:both');
 ticket.brake='front';await view('bell:turn','bell:both');
 delete ticket.side;delete ticket.brake;await view('bell:turn','bell:next');
 assert.deepEqual(actions,['bell:compare','bell:turn','bell:both','bell:next']);
});

test('the half-ticket inspection waits for ink, then returns to the chosen proof',async()=>{
 for(const route of ['wick-glass','quill-proof']){
  const {ctx,actions}=controls(route);
  const atMine=route==='quill-proof';
  if(atMine)ctx.opt[route]='receipt';
  ctx.ledger={event(){}};
  const ticket={};
  const s={mode:'station',page:'station',dom:{text:'Inspection',tab:atMine?'bell':'expedition'},
   p:{ticket,dig:{reading:!atMine},quill:{}},m:{step:4},buttons:[]};
  async function view(...actions){
   s.buttons=actions.map(action=>({action,hit:true,label:action}));
   ctx.state.pageSince=0;ctx.state.deskAction=0;
   await dockedPolicy(ctx,s);
  }
  const choice=atMine?['bell:print','bell:receipt']:['expedition:window'];
  await view('ticket:open',...choice);
  await view('ticket:open',...choice);
  ticket.side='front';await view('ticket:turn','ticket:close');
  ticket.side='back';await view('ticket:turn','ticket:close');
  ticket.read=true;await view('ticket:turn','ticket:close');
  delete ticket.side;await view('ticket:open',...choice);
  assert.deepEqual(actions,['ticket:open','ticket:turn','ticket:close',choice.at(-1)]);
 }
});

test('the dispatch pilot turns the carbon before copying a note, including slot zero',async()=>{
 const {ctx,actions}=controls('watch-enclose');
 Object.assign(ctx.opt,{'shop-key':'lock','watch-mail':'passage'});
 ctx.ledger={event(){}};
 const shop={letters:0,lost:[0,2]};
 const s={mode:'station',page:'station',dom:{text:'Mail',tab:'dispatch'},p:{shop},m:{step:1}};
 async function visit(page,...buttons){
  s.page=page;s.mode=page==='notebook'?'menu':'station';
  s.buttons=buttons.map(action=>({action,hit:true,label:action}));
  for(let step=0;step<2;step++){
   ctx.state.pageSince=0;ctx.state.deskAction=0;
   const n=actions.length;await dockedPolicy(ctx,s);
   if(actions.length>n)return;
  }
  assert.fail('No action at '+page);
 }
 await visit('station','watchcard:open','bellmail:0-passage');
 await visit('notebook','watchcard:turn');
 await visit('notebook','watchcard:turn','watchcard:copy-0');
 shop.draft=0;await visit('notebook','watchcard:turn','watchcard:copy-0','back');
 await visit('station','watchcard:open','bellmail:0-passage');
 delete shop.draft;shop.letters++;await visit('station','watchcard:open','bellmail:2-passage');
 assert.deepEqual(actions,['watchcard:open','watchcard:turn','watchcard:copy-0','back','bellmail:0-passage','watchcard:open']);
});

test('the chart room visit sends the chosen sketch and respects a draft after reload',async()=>{
 for(const fresh of [true,false]){
  const {ctx,actions}=controls('bell-visit');
  ctx.opt['bell-visit']='chart';ctx.ledger={event(){}};
  const choices=fresh?[['bellmail:visit-1'],['bellmail:draw-loft','bellmail:draw-wing']]:[];
  for(const items of [...choices,['bellmail:draw-loft','bellmail:send-chart']]){
   const state={mode:'station',page:'station',p:{},dom:{tab:'dispatch',text:items[0]},buttons:items.map(action=>({action,label:action,hit:true}))};
   const n=actions.length;
   for(let j=0;j<2&&actions.length===n;j++){
    ctx.state.pageSince=0;ctx.state.deskAction=0;await dockedPolicy(ctx,state);
   }
  }
  assert.equal(ctx.state.personalSlot,'1');
  assert.deepEqual(actions,[...choices.map(a=>a[0]),'bellmail:send-chart']);
 }
});

test('Ferry replay frees one unit only from the correct posting',async()=>{
 const {ctx,actions}=controls('tide-board');
 ctx.ledger={event(){}};
 const s={mode:'station',page:'station',p:{freeHold:0},dom:{tab:'dispatch',text:'Ferry office'}};
 const offer={action:'job:2',offer:'The shallow crossing',disabled:true};
 const press=async(...buttons)=>{
  s.buttons=buttons.map(b=>({hit:true,...b}));
  ctx.state.pageSig=null;await dockedPolicy(ctx,s);
  ctx.state.pageSince=ctx.state.deskAction=0;await dockedPolicy(ctx,s);
 };
 await assert.rejects(press(offer,{action:'clearhold:1,board,3',label:'Sell 1 × Water'},
  {action:'clearhold:2,board,2',label:'Sell 2 × Water'}),/single-unit/);
 await press(offer,{action:'clearhold:2,board,3',label:'Sell 1 × Water'});
 s.p.freeHold=1;offer.disabled=false;await press(offer);
 assert.deepEqual(actions,['clearhold:2,board,3','job:2']);
});

test('a pilot below rank after a short contract reopens Dispatch at the same berth',async()=>{
 const {ctx,actions}=controls('campaign');
 ctx.ledger={event(){}};
 const pilot={port:'Willard Research Station',chapter:3,rank:6,hull:100,bots:5,bats:5,earning:true};
 const s={mode:'station',page:'station',p:pilot,dom:{tab:'concourse',text:'Pale Reach Station'},
  buttons:['launch','dock:dispatch'].map(action=>({action,hit:true,zone:'nav',label:action,cls:''}))};
 ctx.state.boardRead='Willard Research Station:3:6';
 await dockedPolicy(ctx,s);
 ctx.state.pageSince=ctx.state.deskAction=0;
 await dockedPolicy(ctx,s);
 assert.deepEqual(actions,['dock:dispatch']);
});

test('a plotted briefing launch takes priority over unrelated paid postings',async()=>{
 const {ctx,actions}=controls('campaign');
 ctx.ledger={event(){}};
 const s={mode:'station',page:'station',p:{port:'Leeds',chapter:4,rank:9,hull:100,bots:5,bats:5},
  dom:{tab:'dispatch',text:'Course plotted'},buttons:[
   {action:'launch',label:'Launch',hit:true,zone:'nav',cls:''},
   {action:'launch',label:'Launch for Scholar’s Reach',hit:true,zone:'actions',cls:'act primary'},
   {action:'takeposting:0',label:'Bring in Lea',hit:true,zone:'actions',cls:'act primary'}]};
 await dockedPolicy(ctx,s);
 ctx.state.pageSince=ctx.state.deskAction=0;
 await dockedPolicy(ctx,s);
 assert.deepEqual(actions,['launch']);
});

test('the visible F3 instruction ends the break-off approach at Juniper',async()=>{
 const {ctx,actions}=controls('campaign');
 ctx.input.hold=()=>{};ctx.ledger={event(){}};
 const port={kind:'planet',name:'Toledo',id:1,d:106};
 const s={p:{hull:100,shield:90},m:{source:'story',kind:'expedition',index:12,step:1},
  f:{objective:1,focus:1,keys:[]},buttons:[],contacts:[port],plate:{shown:true,cap:'F3',verb:'Land at'}};
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['F3']);
});

test('the campaign pilot stays with Kade instead of firing into the Hearth cordon',async()=>{
 const {ctx,actions}=controls('campaign');
 ctx.input.hold=()=>{};ctx.ledger={event(){}};
 const wing={id:1,kind:'traffic',name:'Nami Kade',d:700,mission:true};
 const cruiser={id:2,kind:'enemy',name:'CNS Northwind',d:200,hostile:true,mission:true};
 const s={p:{hull:100,shield:90,cordon:'approach'},m:{kind:'escapeCordon',source:'story',index:3,step:1},
  f:{objective:1,focus:2,keys:[]},buttons:[],contacts:[wing,cruiser]};
 await flightPolicy(ctx,s);
 s.f.focus=1;
 await flightPolicy(ctx,s);
 assert.deepEqual(actions,['KeyN','F4']);
});

function pursuitAt(objective,plate){
 const {ctx,actions}=controls('campaign');
 ctx.input.hold=ctx.input.move=()=>{};ctx.ledger={event(){}};ctx.W=1280;ctx.H=720;
 const post={id:2,kind:'enemy',name:'Frostline gate platform 1',d:1400,hostile:true,mission:true};
 const s={p:{hull:100,shield:90},maxHull:100,maxShield:90,m:{kind:'expedition',source:'story',index:10,step:5},
  f:{objective:1,focus:1,keys:[],throttle:0,lastHitAgo:60},dom:{},buttons:[],
  contacts:[{id:1,d:900,mission:true,...objective},post],plate:{shown:true,...plate}};
 return {ctx,actions,s,tick:()=>{ctx.state.lastR=0;return flightPolicy(ctx,s)}};
}

test('the campaign pilot goes back to the order when the ships left are out of scanner range',async()=>{
 const {actions,s,tick}=pursuitAt({kind:'traffic',name:'Nami Kade'},{cap:'F2',verb:'Go to',object:'Nami Kade'});
 for(let i=0;i<4;i++)await tick();
 assert.deepEqual(actions,['KeyR','KeyR','KeyR','F4']);
 // Coming under fire puts the fight first again.
 s.f.lastHitAgo=1;actions.length=0;
 await tick();
 assert.deepEqual(actions,['KeyR']);
});

test('the campaign pilot takes the crossing the plate puts ahead of a pursuit',async()=>{
 const gate={kind:'gate',name:'Alaska jump gate'};
 const {actions,s,tick}=pursuitAt(gate,{cap:'F3',verb:'Cross',object:'to Frostline'});
 s.f.lastHitAgo=1;
 await tick();
 assert.deepEqual(actions,['F3']);
 // With the pursuer locked, the gate has to be selected first.
 const locked=pursuitAt(gate,{cap:'N',verb:'Select',object:'Frostline jump gate'});
 locked.s.f.lastHitAgo=1;locked.s.f.focus=2;
 await locked.tick();
 assert.deepEqual(locked.actions,['KeyN']);
 // The raid names its own steps: "Reach passage", "Clear the lower lock".
 for(const [kind,verb] of [['hole','Reach passage'],['waypoint','Clear the lower lock']]){
  const out=pursuitAt({kind,name:'Folding passage'},{cap:'F2',verb,object:''});
  out.s.f.lastHitAgo=1;
  await out.tick();
  assert.deepEqual(out.actions,['F2'],verb);
 }
 // Until the plate says so, the fight comes first.
 const busy=pursuitAt(gate,{cap:'F2',verb:'Track',object:'Choir pursuit 1'});
 busy.s.f.lastHitAgo=1;
 await busy.tick();
 assert.deepEqual(busy.actions,['KeyR']);
});

test('the campaign pilot mends worn guns and scrolls down for shield batteries before launching',async()=>{
 const {ctx,actions}=controls('campaign');ctx.ledger={event(){}};
 let scrolled=0;ctx.input.move=()=>{};ctx.input.wheel=()=>{scrolled++};
 const b=(action,label,hit=true,disabled=false)=>({action,label,cls:'active',hit,disabled,x:900,y:hit?300:900});
 const p={chapter:11,port:'Battleship Night Ferry',hull:100,shield:90,bots:8,bats:0,credits:226048,fittings:{primary:[0]}};
 async function look(...buttons){
  ctx.state.pageSince=ctx.state.deskAction=0;
  await dockedPolicy(ctx,{mode:'station',page:'station',p,m:{kind:'expedition',step:1},maxHull:100,maxShield:90,
   dom:{tab:'outfit',text:'Equipment dealer'},panel:{x:660,y:450,w:1170,h:300},buttons:[b('launch','Launch'),b('service','Repairs'),...buttons]});
 }
 const repairs=b('allrepairs:1','Repair all \u00b7 3,668 cr'),hidden=b('supply:bats','Buy 10 \u00b7 850',false);
 await look(repairs,hidden);await look(repairs,hidden);
 assert.deepEqual(actions,['allrepairs:1']);
 await look(hidden);
 assert.ok(scrolled>0);
 await look(b('supply:bats','Buy 10 \u00b7 850'));
 assert.equal(actions.at(-1),'supply:bats');
 p.bats=10;
 await look();
 assert.equal(actions.at(-1),'launch');
});

test('the campaign pilot buys the ship on the refit note and returns to the desk that named it',async()=>{
 const {ctx,actions}=controls('campaign');ctx.ledger={event(){}};
 const b=(action,label=action,cls='active')=>({action,label,cls,hit:true,disabled:false});
 const p={chapter:8,ship:0,port:'Kyoto Base',fittings:{primary:[0,0,170]}};
 async function visit(tab,page,...buttons){
  const s={mode:page==='shipExchange'?'menu':'station',page,p,dom:{tab,text:'Kyoto'},buttons};
  for(let i=0;i<2;i++){ctx.state.pageSince=ctx.state.deskAction=0;const n=actions.length;await dockedPolicy(ctx,s);if(actions.length>n)return}
 }
 await visit('dispatch','station',b('storyrefit:ship/56','See Lintel in the yard'),b('refitlater'));
 await assert.rejects(visit('ships','station',b('pickware:56','Lintel',''),b('transact')),/not selected/);
 await visit('ships','station',b('pickware:56','Lintel'),b('transact'));
 await visit('ships','shipExchange',b('exchangecomplete'));
 p.ship=56;
 await visit('ships','station',b('dock:dispatch'));
 assert.deepEqual(actions,['storyrefit:ship/56','transact','exchangecomplete','dock:dispatch']);
 await visit('dispatch','station',b('launch'));
 assert.equal(ctx.state.refit,undefined);
});

test('the university pilot checks stock, buys once, fits the gun and returns to Dispatch',async()=>{
 const {ctx,actions}=controls('campaign');ctx.ledger={event(){}};
 const b=(action,label=action,disabled=false)=>({action,label,cls:'active',hit:true,disabled});
 const fittings={primary:[0]};
 async function visit(tab,...buttons){
  const s={mode:'station',page:'station',p:{chapter:4,port:'Leeds',fittings},dom:{tab,text:'Greyhaven'},buttons};
  if(tab!==ctx.state.lastVisit)await dockedPolicy(ctx,s);
  ctx.state.pageSince=ctx.state.deskAction=0;
  await dockedPolicy(ctx,s);
  ctx.state.lastVisit=tab;
 }
 await visit('dispatch',b('acceptstory'),b('checkgun:170'));
 const stock=[b('pickware:170'),b('transact','Buy to locker · 1,490 cr')];
 await visit('outfit',...stock,b('fit:add','Add to bank',true));
 await assert.rejects(visit('outfit',...stock),/No open socket/);
 await visit('outfit',...stock,b('fit:add'));
 fittings.primary.push(170);
 await visit('outfit',...stock,b('dock:dispatch'));
 assert.deepEqual(actions,['checkgun:170','transact','fit:add','dock:dispatch']);
 assert.equal(ctx.state.outbound,undefined);
});
