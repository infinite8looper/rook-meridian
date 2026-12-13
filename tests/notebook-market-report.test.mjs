import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('remote notebook quotes match the inventory and prices at each reporting station',()=>{
 const {run}=game();
 const bases=[
  ['New Berlin','Dortmund Station'],['New Berlin','Oder Shipyard'],['Hamburg','Alster Shipyard'],
  ['New Berlin','Essen Station'],['New Berlin','Bonn Station'],['Bering','Freeport 2'],
  ['Shikoku','Deshima Station'],['Texas','LPI Sugarland'],['California','Alcatraz Depot'],
  ['Hudson','Dawson Base'],['Cortez','Montezuma Base'],['New Berlin','The Ring']
 ];
 for(const [system,name] of bases){
  const entry={system,name,type:'station',marketReport:true};
  run(`p.system='Texas';p.port='Houston';var entry=${JSON.stringify(entry)},pageAtHome=notebookMarketReport(entry);`);
  const before=run('pageAtHome');
  assert.match(before,/Base market report/);
  assert.ok(run("p.system==='Texas'&&p.port==='Houston'"));
  run(`p.system=entry.system;p.port=entry.name;var offers=standardDealerStock('goods');`);
  assert.equal(run('notebookMarketReport(entry)'),before,name);
  for(const row of run(`U.goods.flatMap((g,i)=>{
    if(g.artifact)return [];
    const q=counterQuote(g);return ['<th scope="row">'+esc(g.name)+'</th>'+(offers.includes(i)?'<td>'+num(q.buy)+'</td>':'')+'<td>'+num(q.sell)+'</td>'];
   })`))assert.ok(before.includes(row),name+' '+row);
  for(const [section,expected] of run(`[
   ...[['Guns and turrets','gun'],['Launchers','launcher'],['Ships','ship']].map(([label,kind])=>[label,standardDealerStock(kind).map(i=>wares(kind)[i].name)]),
   ['Ammunition',Array.from(cartridges.values()).filter(item=>cartridgeCounterOpen(item)).map(item=>item.name)],
   ['Ship hardware',Object.entries(Hardware).flatMap(([kind,specs])=>specs.filter(s=>(s.family||s.jacket||s.cartridge)&&localHardwareOffer(kind,s)).map(s=>s.name))],
  ]`)){
   const listing=expected.length?section+' ('+expected.length+')</summary><p>'+Array.from(expected).join(' · ')+'</p>':section+' · None listed';
   assert.ok(before.includes(listing),name+' '+section);
  }
  assert.doesNotMatch(before,/Choir Seed/);
 }
});

test('purchase, visual identification, landing and legacy visits retain distinct notebook evidence',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};var id=['California','Alcatraz Depot'],key=JSON.stringify(['station',id]);
  recordObservation('station',id,id[1],'Purchased base information',{marketReport:true,sector:'F5',faction:'Liberty Rogues'},id[0]);
  notebookGroup='station';notebookChoice=key;notebookPage();`);
 assert.ok(run("ui.innerHTML.includes('Base market report')&&!ui.innerHTML.includes('Rook’s notes')&&!ui.innerHTML.includes('id=\"modelbox\"')"));
 run(`arrive('California');var port=world.find(e=>e.name===id[1]);observeContact(port,'Visual identification');notebookPage();`);
 assert.ok(run("p.notebook[key].model===port.model&&p.notebook[key].source==='Purchased base information'&&!p.notebook[key].landed"));
 assert.ok(run("ui.innerHTML.includes('Rook’s notes')&&ui.innerHTML.includes('id=\"modelbox\"')"));
 run(`observeContact(port,'Landing clearance');save();startPilot('free');var landedEntry=p.notebook[key];`);
 assert.ok(run("landedEntry.landed&&landedEntry.marketReport&&landedEntry.model===port.model"));
 run("delete landedEntry.marketReport;landedEntry.source='Landing clearance';");
 assert.ok(run("notebookMarketReport(landedEntry).includes('Base market report')"));
 assert.equal(run("notebookMarketReport({...landedEntry,landed:false})"),'');
 assert.equal(run("notebookMarketReport({...landedEntry,name:'Uncharted structure'})"),'');
});

test('field evidence opens face on without losing the pilot’s earlier notebook orbit',()=>{
 const {run}=game();
 run(`const original={heading:1.59,tilt:.94,spin:true,zoom:1.7};
  Object.assign(counter,original);frameNotebookEntry(senetPanelEntry);
  const rack=!counter.spin&&Math.abs(counter.heading)<.2&&counter.zoom<1.3;
  counter.heading=-.4;p.docketCustody='tally';frameNotebookEntry(blueDocket);
  const shown=!counter.spin&&counter.heading===Math.PI;
  p.docketCustody='rook';frameNotebookEntry(blueDocket);
  const face=Math.abs(counter.heading)<.1;
  const restored=()=>Object.entries(original).every(([key,value])=>counter[key]===value);
  frameNotebookEntry({type:'ship'});const switching=restored();
  frameNotebookEntry(senetPanelEntry);mode='menu';page='notebook';stack.push('log');back();
  const leaving=restored()&&page==='log';`);
 for(const key of ['rack','shown','face','switching','leaving'])assert.ok(run(key),key);
});

test('Planet inspection keeps the lamp above the day side throughout a full orbit',()=>{
 const {run}=game();
 run(`const inspectWorld=(eye)=>{
  const cam=lookAt(eye,[0,0,0]),light=notebookGlobeLight(cam),dir=V.unit(V.sub(light.pos,eye));
  return light.directional&&V.dot(dir,cam.basis[1])>.3&&V.dot(dir,cam.basis[2])<-.7;
 }`);
 for(const eye of [[0,0,6],[6,1,0],[0,0,-6],[-6,-2,0],[0,6,0],[0,-6,0]])
  assert.equal(run('inspectWorld('+JSON.stringify(eye)+')'),true);
});
