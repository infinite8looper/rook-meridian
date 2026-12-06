import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function city(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{
  source:'story',index:12,step:7,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:true,sphereWing:{kade:{health:710},ward:{health:601}}}});
  spawnLocal();enterFlight();const state=()=>expeditionState().innerFlight;
  const crystal=i=>expeditionShip('crystal'+i),panel=()=>{contactBand='Important';contactsPage();return ui.innerHTML};
  const markedRows=()=>bandContacts('Important').filter(q=>q.innerCrystal!=null&&contactObjective(q)).length;
  updateSphereFlight(2);state().heard.push('innerBearing');updateSphereFlight(.1);
  flight.pos=V.add(innerCity,[0,8500,0]);focusId=expeditionShip('kade').id;updateSphereFlight(.1);
  const controller=()=>new Proxy({dots:[],rects:[],fillRect(){this.dots.push(this.fillStyle)},strokeRect(){this.rects.push(this.strokeStyle)}},{get(o,k){return o[k]??(()=>{})}});
  const radarMarks=()=>{const g=controller();cockpitRadar(g,0,0,30,{round:true});return g.dots.filter(color=>color==='#ffcb7c').length};`);
 return run;
}

test('all five marked supplies reach Contacts and radar while the pilot keeps another selected ship',()=>{
 const run=city();
 // The selected friendly target also has an amber radar pip.
 const prior=run('radarMarks()');assert.equal(run('markedRows()'),0);
 run('updateSphereFlight(60)');
 assert.equal(run('markedRows()'),5);assert.equal(run('radarMarks()'),prior+5);
 assert.equal(run("bandContacts('Important').slice(0,5).every(e=>e.innerCrystal!=null)"),true);
 assert.equal(run("(panel().match(/City power crystal [1-5] <span[^>]*>[^<]* · objective/g)||[]).length"),5);
 assert.equal(run("target()===expeditionShip('kade')"),true);
 run("hurt(crystal(4),1e6);updateSphereFlight(.01);save();startPilot('classic')");
 assert.equal(run('markedRows()'),4);
 run('hurt(crystal(0),1e6);updateSphereFlight(.01)');
 assert.equal(run('markedRows()'),0);assert.equal(run("bandContacts('Important').filter(e=>e.innerCrystal!=null).length"),3);
});

test('the cockpit projector highlights a distant supply but respects its glass mask and planetary occlusion',()=>{
 const run=city();
 run(`updateSphereFlight(60);const testSupply=crystal(2),savedWorld=world;world=[testSupply];
  flight.pos=[0,0,0];testSupply.pos=[0,0,20000];testSupply.r=1;
  renderer.cam={eye:flight.pos,basis:V.basis()};renderer.project=p=>({x:.5,y:.5,z:p[2]});
  const optics={contact:q=>[q.x*800,q.y*600]},read=allow=>{const g=controller(),names=[];
   g.measureText=t=>({width:t.length*5});g.fillText=t=>names.push(t);
   drawProjectorContacts(g,800,600,()=>allow,optics);return {names,marks:g.rects.filter(c=>c==='#e4c98f').length}};`);
 assert.equal(run('read(1).marks'),1);assert.equal(run('read(1).names.length'),1);assert.equal(run('read(0).names.length'),0);
 run("world.push({kind:'planet',id:700003,pos:[0,0,10000],r:50,name:'Intervening moon'})");
 assert.equal(run('read(1).marks'),0);
 run("world.pop();state().opened=0");assert.equal(run('read(1).marks'),0);
});
