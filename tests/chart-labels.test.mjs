import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('touch can select a label or a gate beside a relay without taking away precise mouse selection',()=>{
 const {run}=game();
 run(`const gateDot={e:{kind:'gate'},pt:[45,28],labelBox:[54,13,108,27]};
 const laneDot={e:{kind:'lane'},pt:[45,31]};
 const dots=[laneDot,gateDot];`);
 assert.ok(run('pickChartNode(dots,103,20,true)===gateDot'));
 assert.ok(run('pickChartNode(dots,45,31,true)===gateDot'));
 assert.ok(run('pickChartNode(dots,45,31,false)===laneDot'));
 assert.ok(run('pickChartNode(dots,45,42,true)===laneDot'));
 assert.ok(run('pickChartNode(dots,109,27,true)===null'));
});

test('compact chart gives the selected base first choice of label space and keeps the selected marker when labels are hidden',()=>{
 const {run}=game();
 const result=run(`(()=>{
  const canvas=document.querySelector('#chart'),captions=[],readings=[];
  canvas.getBoundingClientRect=()=>({left:10,top:20,width:360,height:350});
  const pen=new Proxy({}, {get:(_,name)=>{
   if(name==='strokeText')return (text,x,y)=>captions.push([text,x-2,y-11,x+text.length*6+2,y+3]);
   if(name==='fillText')return text=>readings.push(text);
   if(name==='measureText')return text=>({width:text.length*6});
   return ()=>{};
  }});
  canvas.getContext=()=>pen;
  const station=world.find(e=>e.kind==='station');
  hazardZones=[{name:'Crossing',kind:'nebula',r:200,pos:station.pos.slice()},
   {name:'Crossing',kind:'radiation',r:200,pos:station.pos.slice()}];
  chart.level='local';chart.selected=station.id;
  chart.offset=chartShipOffset(360,350);paintChart();
  const boxes=captions.slice(),ids=projectedNodes.map(n=>n.e.id);
  captions.length=0;readings.length=0;
  navigationAction('navlabels');
  return JSON.stringify({boxes,station:DisplayNames.text(station.name),off:captions,
   scale:readings.some(s=>/ (?:km|m)$/.test(s)),same:JSON.stringify(ids)===JSON.stringify(projectedNodes.map(n=>n.e.id))});
 })()`);
 const {boxes,station,off,scale,same}=JSON.parse(result);
 assert.equal(boxes[0][0],station);
 assert.ok(boxes.some(b=>b[0].includes('Crossing')));
 for(const [i,[,left,top,right,bottom]] of boxes.entries()){
  assert.ok(left>=0&&right<=360&&top>=0&&bottom<=350);
  for(const other of boxes.slice(i+1))assert.ok(left>=other[3]||right<=other[1]||top>=other[4]||bottom<=other[2]);
 }
 assert.deepEqual(off,[]);
 assert.ok(scale&&same);
});

test('the universe base list uses the pilot’s recorded docking locations and works with a pre-notebook docked save',()=>{
 const {run}=game();
 run(`p.port='Manhattan';delete p.notebook;
  observeContact({kind:'planet',name:'Abilene',uninhabited:true},'Visual identification','Texas');
  observeContact({kind:'planet',name:'Brazos',gasGiant:true},'Visual identification','Texas');
  observeContact({kind:'station',name:'Beaumont Base'},'Visual identification','Texas');
  observeContact({kind:'wreck',name:'Flintlock'},'Visual identification','New York');`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(chartBaseEntries().map(([,e])=>e.name).sort())')),['Beaumont Base','Manhattan']);
 run("mountViewer=()=>{};p=JSON.parse(JSON.stringify(p));const key=chartBaseEntries().find(([,e])=>e.system==='Texas')[0];navigationAction('navbase',encodeURIComponent(key))");
 assert.equal(run("page==='notebook'&&notebookChoice===key&&p.notebook[key].name==='Beaumont Base'"),true);
});

test('the mining overlay follows the actual sector survey, clearing boundaries and local commodities',()=>{
 const {run}=game();
 run("mountViewer=()=>{};arrive('Texas');");
 assert.equal(run("chartMiningFields().filter(f=>f.good==='Scrap Metal').length"),6);
 assert.deepEqual(JSON.parse(run("JSON.stringify(chartMiningFields().find(f=>f.field.startsWith('North Dallas')).voids)")),
  [{pos:[-2111,0,-48396],r:500}]);
 run("delete p.texasFieldSurvey;p.loc={pos:flight.pos.slice()};spawnLocal(true)");
 assert.equal(run('chartMiningFields().length'),0);
 run("p.loc=null;arrive('Omega-7')");
 assert.equal(run("chartMiningFields().filter(f=>f.good==='Silver').length"),2);
 assert.ok(run("chartMiningFields().some(f=>f.field==='Copperwash pocket'&&f.good==='Copper'&&f.r===5000)"));
 run("arrive('Omega-41')");
 assert.ok(run("!chartMiningFields().some(f=>f.field==='Stellar Grave fragments')"));
 run("arrive('Alaska')");
 // The old survey only counted the two pockets and the pass. Both arms
 // of the freight route are now kept open even before finding the launch.
 assert.ok(run(`(()=>{
  const ice=chartMiningFields().find(f=>f.good==='Water'&&f.prisonCloud);
  const openings=[...prisonIcePockets,prisonIcePass,...frostlineFreightCut];
  return ice?.voids.length===openings.length&&openings.every(gap=>
   ice.voids.includes(gap)&&!prisonIceClear(gap.pos,0));
 })()`));
});

test('a pilot charts a mining volume at its actual altitude and retains it independently of a bought survey',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};arrive('Texas');p.charted={};
  const east=activeMiningMapFields().find(f=>f.field.startsWith('East Dallas'));
  const knowsEast=()=>knownMiningFields().some(f=>f.key===east.key);
  flight.pos=V.add(east.pos,[0,3100,0]);updateDiscoveries()`);
 assert.equal(run('knowsEast()'),false);
 run('flight.pos=V.add(east.pos,[0,2900,0]);updateDiscoveries()');
 assert.equal(run('knowsEast()'),true);
 assert.equal(run('recordMiningDiscoveries()'),false);
 run("p=JSON.parse(localStorage.getItem(slotKey(p.slot)));spawnLocal(true)");
 assert.deepEqual(JSON.parse(run('JSON.stringify(knownMiningFields().map(f=>f.key))')),[run('east.key')]);
 run(`const negra=activeMiningMapFields().find(f=>f.field==='Grande Negra');
  flight.pos=V.add(negra.pos,[0,19000,0]);updateDiscoveries()`);
 assert.ok(run("knownMiningFields().includes(negra)&&!insideMining(liveMining.find(f=>f.cloud&&f.pos[2]>0),flight.pos)"));
 run("p.charted.Texas=true");
 assert.equal(run('knownMiningFields().length'),6);
 run("delete p.texasFieldSurvey;spawnLocal(true)");
 assert.equal(run('knownMiningFields().length'),0);
});
