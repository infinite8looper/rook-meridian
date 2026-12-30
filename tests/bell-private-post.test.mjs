import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function desk(losses){
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{system:'Leeds',chapter:6,port:'Leeds',quillReturned:true,
 mineWatchLost:${JSON.stringify(losses)},mission:{source:'story',index:6,step:1,n:0,krellRevision:3,system:'Leeds'}});
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 const sign=choice=>sendBellMail(choice),credits=p.credits;
 stationPage('dispatch');`);
 return run;
}
test('a letter follows the actual loss list through reload, the Hollow relay and the notebook',()=>{
 const run=desk([2,0]);
 assert.match(run("ui.innerHTML"),/Edie Pike/);
 run("sign('1-memory');sign('2-passage');sign('0-other')");
 assert.equal(run("p.bellPost"),undefined);
 run("sign('0-memory');sign('0-passage');startPilot('classic');stationPage('dispatch')");
 assert.match(run("ui.innerHTML"),/Len Holt/);
 run("sign('2-passage');sign('2-memory')");
 assert.equal(run("JSON.stringify(p.bellPost.sent)"),'{"0":"memory","2":"passage"}');
 assert.doesNotMatch(run('bellMailArchive()'),/Reply|Carrow/);
 run(`p.system='Tau-29';p.port='Shinkaku Station';p.mission.step=4;p.mission.system='Tau-29';
   showKrellRoom();krellRoomAction('next');krellRoomAction('next');krellRoomAction('ink');`);
 assert.doesNotMatch(run('bellMailArchive()'),/Reply/);
 run("for(let i=0;i<5&&krellRoom();i++)krellRoomAction('next');startPilot('classic');stationPage('dispatch')");
 assert.match(run('ui.innerHTML'),/Edie Pike.*bill for fixing it/);
 assert.match(run('ui.innerHTML'),/bring that carbon home/);
 run("sign('file');startPilot('classic')");
 assert.ok(run("p.bellPost.read&&p.credits===credits&&p.mission.step===5&&!bellMailPanel('concourse')"));
 assert.match(run('bellMailArchive()'),/Juniper Hollow.*Reply/);
});
test('an intact escort can send good news, and leaving the desk prevents sending a stale form',()=>{
 const run=desk([]);
 assert.match(run('ui.innerHTML'),/All three accounted for/);
 run("stationPage('concourse');sign('3-memory');stationPage('dispatch');sign('0-passage')");
 assert.equal(run('p.bellPost'),undefined);
 run("sign('3-memory');startPilot('classic')");
 assert.match(run('bellMailArchive()'),/yellow stitches/);
 assert.doesNotMatch(run('bellMailArchive()'),/died|lost/);
 assert.equal(run("bellMailPanel('concourse')"),'');
});
test('partial post only forwards what Rook actually wrote',()=>{
 const run=desk([0,1,2]);
 run("sign('0-passage');sign('1-memory');p.bellPost.forwarded=true");
 assert.match(run('bellMailArchive()'),/second kettle.*Sal Carrow.*spool in my pocket/);
 assert.doesNotMatch(run('bellMailArchive()'),/Len Holt/);
 run("delete p.mineWatchLost;delete p.bellPost");
 assert.equal(run("bellMailPanel('dispatch')"),'');
});

for(const wire of ['brass','ink'])test('Ingrid signs the '+wire+' receipt and Kade fills the rack once, even without letters',()=>{
 const run=desk([]);
 run(`p.system='Tau-29';p.port='Shinkaku Station';p.mission.step=4;p.mission.system=p.system;
   const hollow=()=>notebookNote({hollowRelay:true}),refuge=()=>notebookNote({verdantGate:true});
   p.bats=ship().repairCapacity-2;showKrellRoom();`);
 assert.match(run('ui.innerHTML'),/Ingrid · Relay operator/);
 assert.doesNotMatch(run('hollow()'),/receipt|spool/);
 assert.doesNotMatch(run('refuge()'),/both keys|latch/);
 run(`krellRoomAction('next');krellRoomAction('next');krellRoomAction('${wire}');save();startPilot('classic');showKrellRoom();`);
 assert.doesNotMatch(run('hollow()'),/receipt/);
 assert.ok(run('p.bats===ship().repairCapacity-2'));
 run("for(let j=0;j<3;j++)krellRoomAction('next');startPilot('classic')");
 assert.ok(run('p.juniperReceipt.batteries===2&&p.bats===ship().repairCapacity&&p.credits===credits&&!p.bellPost'));
 assert.match(run('hollow()'),wire==='ink'?/right to left/:/good corners/);
 assert.doesNotMatch(run('hollow()'),/spool|Bellwether/);
 run("p.bats--;p.mission.step=4;p.mission.krellLine=5;showKrellRoom();krellRoomAction('next')");
 assert.ok(run('p.bats===ship().repairCapacity-1'));
 run("p.krellShelter=true;p.krellVisits={relayVisit:true}");
 assert.match(run('hollow()'),/spool/);
 assert.match(run('refuge()'),/both keys/);
 assert.doesNotMatch(run('refuge()'),/latch/);
 run("p.krellVisits.spoolVisit=true");
 assert.match(run('refuge()'),/latch/);
});

test('a letter can lead home to Len or Edie without starting a new contract',()=>{
 const run=desk([0,2]);
 run(`sign('0-passage');sign('2-passage');p.bellPost.forwarded=true;
 p.system='Dublin';p.port=null;p.chapter=7;p.mission=null;
 p.quillReturned=false;spawnLocal();if(bellPort())throw Error('Mine revealed before the defense');
 p.quillReturned=true;spawnLocal();enterFlight();
 if(!dockingAllowed(bellPort())||world.filter(e=>e.bellStation).length!==1||bellLeg())throw Error('Weighhouse unavailable');
 dockAt(bellPort());stationPage('bellWindow-hoist');sign('visit-2');`);
 assert.ok(run("!p.bellPost.visits&&!ui.innerHTML.includes('Give Len')"));
 run("p.bellPost.read=true;stationPage('concourse');sign('visit-2')");
 assert.match(run('ui.innerHTML'),/Give Len the carbon/);
 assert.match(run('bellMailArchive()'),/Ore hoist.*Give Len/);
 assert.ok(run('!p.bellPost.visits'));
 run("stationPage('bellWindow-channel');sign('visit-2');sign('visit-1')");
 assert.ok(run('!p.bellPost.visits'));
 run("sign('visit-0');stationPage('bellWindow-hoist');sign('visit-2')");
 assert.match(run('ui.innerHTML'),/square D/);
 run("const entryCount=p.log.length;sign('visit-2');save();startPilot('classic')");
 assert.ok(run('p.log.length===entryCount&&p.credits===credits&&!p.mission&&p.bellPost.visits[2]&&p.bellPost.visits[0]'));
 assert.match(run('bellMailArchive()'),/fresh pot.*square D/);
 assert.doesNotMatch(run("bellMailPanel('concourse')"),/Give Len|second kettle/);
});

test('Sal’s request travels to Quill, and only after the archive meeting',()=>{
 const run=desk([1]);
 run(`sign('1-passage');p.bellPost.forwarded=p.bellPost.read=true;
 p.system='Tau-23';p.port='Cali Base';p.mission.step=9;p.mission.system=p.system;
 stationPage('dispatch');sign('visit-1')`);
 assert.ok(run("!p.bellPost.visits"));
 run("p.krellShelter=true;stationPage('dispatch')");
 assert.match(run('ui.innerHTML'),/Give Quill Sal’s message/);
 run("sign('send-chart');sign('draw-loft');sign('visit-1');sign('send-chart');save();startPilot('classic');stationPage('dispatch')");
 assert.ok(run("p.bellPost.chart==='desk'&&!p.bellPost.visits&&!salDrawing()"));
 assert.match(run("ui.innerHTML"),/sliver|split in the shutters/);
 assert.doesNotMatch(run("ui.innerHTML"),/six inches/);
 run("sign('draw-loft');const drawingKey=JSON.stringify(['artifact',salChart.id]);const loft=notebookModel(p.notebook[drawingKey]);save();startPilot('classic');stationPage('dispatch')");
 assert.ok(run("p.bellPost.chart==='loft'&&loft.mesh.surfaceAtlas==='paper/sal-chart-loft'&&!p.bellPost.visits"));
 assert.match(run("salInscription().join(' ')"),/up late/);
 run("sign('draw-wing');const wing=notebookModel(p.notebook[drawingKey]);stationPage('concourse');sign('send-chart')");
 assert.ok(run("!p.bellPost.visits&&wing.key!==loft.key&&wing.mesh!==loft.mesh&&wing.mesh.surfaceAtlas==='paper/sal-chart-wing'"));
 assert.match(run("salInscription().join(' ')"),/there he was/);
 run("stationPage('dispatch');sign('send-chart');const logs=p.log.length;sign('draw-loft');sign('send-chart');save();startPilot('classic')");
 assert.ok(run('p.bellPost.visits[1]&&p.mission.step===9&&p.credits===credits'));
 assert.ok(run("p.bellPost.chart==='wing'&&p.log.length===logs&&Object.values(p.notebook).filter(e=>e.id===salChart.id).length===1"));
 assert.match(run('bellMailArchive()'),/drew the view for Sal.*view from my ship/);
 assert.match(run('notebookNote(p.notebook[drawingKey])'),/took a scan/);
});

test('the map case offcut depends on Sal receiving Ned’s note and old visits remain settled',()=>{
 const run=desk([1]);
 run(`p.watchDraft=1;sign('1-passage');p.bellPost.forwarded=p.bellPost.read=true;
 p.system='Tau-23';p.port='Cali Base';p.krellShelter=true;p.mission=null;stationPage('dispatch');sign('visit-1')`);
 assert.match(run("ui.innerHTML"),/six inches/);
 run("sign('draw-loft');sign('send-chart');const original=p.bellPost;delete original.chart;stationPage('dispatch');sign('visit-1')");
 assert.ok(run('!salDrawing()&&!original.chart&&original.visits[1]'));
 assert.match(run('ui.innerHTML'),/drew the view for Sal/);
 assert.doesNotMatch(run('ui.innerHTML'),/See the scan|draw it for her/);
});

test('both inscriptions fit the pen alphabet and both sides of the chart carry readable UVs',()=>{
 const run=desk([1]);
 run(`for(const kind of ['wing','loft']){
  const lines=salInscription(kind==='loft');
  if(lines.some(line=>[...line].some(c=>!watchPen[c])))throw Error('Missing letter');
  const sheet=Landmarks.salChart(kind),faces=[0,0];
  for(let i=0;i<sheet.p.length;i+=3){
   const u=sheet.uv[2*i/3],v=sheet.uv[2*i/3+1];
   if(u===undefined)continue;
   const side=+(v>.5);
   if(!(u>0&&u<1&&v>0&&v<1)||Math.sign(u-.5)!==Math.sign((side?1:-1)*sheet.p[i]))throw Error('Mirrored inscription');
   faces[side]++;
  }
  if(faces[0]<500||faces[1]!==faces[0]||!sheet.p.every(Number.isFinite))throw Error('Missing sheet');
 }`);
});

test('each letter has one follow-up and the shift desk gets its own safe return',()=>{
 for(const choice of ['memory','passage']){
  for(const losses of [[],[0,1,2]]){
   const run=desk(losses);
   run(`for(const i of bellMailSlots())sign(i+'-${choice}');p.bellPost.forwarded=p.bellPost.read=true`);
   assert.ok(run("bellMailSlots().every(i=>bellVisit(i)?.note&&bellVisit(i).action)"));
   if(!losses.length)assert.doesNotMatch(run("bellMailArchive()"),/carbon|second kettle|message to Quill/);
  }
 }
});

test('one folded landing card per pilot, with different print for all eight rosters',()=>{
 const run=desk([]);
 run(`const cardRenderKeys=new Set();
 for(let mask=0;mask<8;mask++){
  p.mineWatchLost=[2,0,1].filter(i=>mask&(1<<i));
  recordPilotInventory();recordPilotInventory();
  const list=Object.values(p.notebook).filter(e=>e.id===watchCard.id);
  if(list.length!==1||list[0].system!=='Leeds')throw Error('Card registration');
  const view=notebookModel(list[0]),m=view.mesh,faces=[0,0];
  cardRenderKeys.add(view.key);
  if(m!==Landmarks.watchCard(mask)||m.surfaceAtlas!=='paper/watch-card-'+mask)throw Error('Wrong carbon');
  for(let i=0;i<m.p.length;i+=3){
   const u=m.uv[i*2/3],v=m.uv[i*2/3+1];
   if(u===undefined)continue;
   const side=+(v>.5),x=m.p[i];
   if(!(u>0&&u<1&&v>0&&v<1)||Math.sign(u-.5)!==Math.sign(side?x:-x))throw Error('Reversed type');
   faces[side]++;
  }
  if(faces[0]<500||faces[1]!==faces[0]||!m.p.every(Number.isFinite))throw Error('Incomplete two-sided sheet');
 }`);
 assert.equal(run('cardRenderKeys.size'),8);
 run("delete p.quillReturned;p.notebook={};recordPilotInventory()");
 assert.ok(run("!Object.values(p.notebook).some(e=>e.id===watchCard.id)"));
});

test('only the addressed line can be copied, removed, saved and forwarded',()=>{
 const run=desk([2,0,1]);
 run(`mountViewer=e=>{counter.view=e?notebookModel(e):null};
 const openCard=()=>watchCardAction('open'),copyLine=i=>watchCardAction('copy-'+i);
 const readLine=()=>{counter.heading=Math.PI;counter.tilt=0;counter.view.extra()};
 const panel=$('#watch-card-actions');panel.contains=()=>false;
 openCard();copyLine(0);`);
 assert.equal(run('p.watchDraft'),undefined);
 run('readLine();copyLine(1)');
 assert.equal(run('p.watchDraft'),undefined);
 run('copyLine(0);back();startPilot("classic");stationPage("dispatch")');
 assert.equal(run('p.watchDraft'),0);
 assert.match(run('ui.innerHTML'),/Spanner in the lamp tin/);
 run("copyLine(0);sign('0-passage');openCard();readLine();copyLine(1);back();sign('2-memory')");
 assert.ok(run('p.watchDraft===1&&!p.bellPost.enclosed'));
 run("sign('1-passage');openCard();readLine();copyLine(2);back();sign('2-memory')");
 assert.equal(run('JSON.stringify(p.bellPost.enclosed)'),'{"1":true,"2":true}');
 assert.doesNotMatch(run('bellMailArchive()'),/handkerchief|second pocket|spacing was better/);
 run('p.bellPost.forwarded=true;save();startPilot("classic")');
 assert.match(run('bellMailArchive()'),/Blue shears.*second pocket.*Keep the type standing.*spacing was better/);
 assert.doesNotMatch(run('bellMailArchive()'),/Spanner|handkerchief/);
 assert.ok(run('p.credits===credits&&p.mission.step===1&&p.watchDraft===undefined'));
});

test('shift desk gets only the public list and Len keeps the original after a visit',()=>{
 const run=desk([]);
 run(`mountViewer=e=>{counter.view=e?notebookModel(e):null};watchCardAction('open');
 watchCardAction('copy-3');back();sign('3-memory');p.bellPost.forwarded=true;`);
 assert.match(run('bellMailArchive()'),/Signed arrival list.*hoist cabins/);
 assert.doesNotMatch(run('bellMailArchive()'),/shears|Spanner|type standing/);
 run("p.mineWatchLost=[2];p.bellPost={sent:{2:'passage'},visits:{2:true}}");
 assert.match(run('notebookNote(watchCard)'),/Len has the carbon.*scan/);
});

test('the pen hands cover both messages and the three transcripts survive a manual turn',()=>{
 const run=desk([1]);
 run(`const inkPaths=[];
 globalThis.Path2D=class{constructor(path){inkPaths.push(path)}};
 const paper=watchCardPaper(2);
 const area=$('#watch-card-actions');area.contains=()=>false;
 counter.view=notebookModel(watchCard);counter.tilt=0;counter.heading=Math.PI*.52;readWatchLines();`);
 assert.ok(run('!counter.view.readLines&&paper.width===1024&&paper.height===2048'));
 assert.ok(run("inkPaths.length===watchLines.slice(0,2).map(([to,line,name])=>to+'—'+line+name).join('').replaceAll(' ','').length"));
 run('counter.heading=Math.PI;readWatchLines()');
 assert.ok(run("counter.view.readLines&&[0,1,2].every(i=>area.innerHTML.includes(watchCardExcerpt(i)))"));
 assert.match(run('area.innerHTML'),/Copy the line for Sal Carrow/);
 assert.doesNotMatch(run('area.innerHTML'),/copy-0|copy-2/);
});
