import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function market(alive=true){
 const {run}=game();
 run(`mountViewer=e=>{counter.view=e?notebookModel(e,renderer):null};
 renderPortVista=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:ClassicStory.length,system:'California',port:'Los Angeles',
  sunwardWitness:'${alive?'saved':'silence'}',weighHouse:{counted:true},rellStatement:{signed:false}});
 spawnLocal();stationPage('bar');
 const brass=k=>doAction('brass:'+k),desk=()=>doAction('weigh:desk');
 const visit=(system,port)=>{p.system=system;p.port=port;spawnLocal();stationPage('bar')};
 const resume=()=>{save();startPilot('classic');stationPage('bar')};
 const openScale=()=>{brass('lift-2');brass('open')};
 const state=()=>p.weighHouse,stock=p.credits;`);
 return run;
}
test('an old private tally leads back to the rack, never to the public relief stub',()=>{
 const r=market(false);
 r("desk();resume();brass('open');brass('lift-3');brass('supper');brass('post')");
 assert.ok(r("state().lift===3&&!state().roll&&!state().ticket&&!state().post&&ui.innerHTML.includes('leads left')"));
 r("visit('California','California Minor');brass('lift-2')");
 assert.ok(r("weighHouseAddress()&&!state().roll&&rellStatementLog().includes('third weight')"));
 r("visit('California','Los Angeles');openScale();brass('mass-0');brass('mass-1');brass('count-13');brass('return')");
 assert.ok(r("willowMass(state().bits)===150&&!state().ticket&&!state().countedRoll&&page==='notebook'"));
 r("visit('California','California Minor');openPage('notebook');brass('mass-0')");
 assert.ok(r("willowMass(state().bits)===150&&willowScalePanel().includes('Return to the weigh house')"));
});
test('relief fares and free pilots cannot spend the ward’s change',()=>{
 const r=market();
 r("doAction('weigh:fare');openScale();brass('supper')");
 assert.ok(r("!state().roll&&!willowScalePanel()&&state().sent==='fare'"));
 r("p.slot='free';state().sent='desk';openScale()");
 assert.ok(r("!state().roll&&!weighHouseHere()"));
});
for(const keep of ['return','supper'])test('one paid seat, one reply and the original account stays private · '+keep,()=>{
 const r=market(keep==='supper');
 r("desk();openScale();brass('mass-0');resume();brass('open');brass('mass-2');brass('mass-3');brass('count-14')");
 assert.ok(r("willowMass(state().bits)===135&&state().guess===14&&willowScalePanel().includes('Take it off')"));
 r("brass('count-13');brass('mass-0');resume();brass('open');brass('"+keep+"');brass('return');brass('supper');brass('post')");
 assert.equal(r('state().ticket'),keep);
 assert.ok(r("!state().post&&p.credits===stock&&!p.mission&&!state().disclosure&&!p.rellStatement.signed"));
 r("visit('New York','Manhattan');doAction('weigh:stub')");
 assert.ok(r("!state().collected&&ui.innerHTML.includes('Open the envelope')&&!ui.innerHTML.includes('Unroll the stub')"));
 r("brass('post');brass('post');resume()");
 assert.ok(r("state().post&&!state().collected&&p.log.filter(line=>line.startsWith('Hearth · ')).length===1"));
 assert.match(r("rellStatementLog()"),keep==='return'?/next roll/:/spoon/);
});
test('pan posts follow the beam pivots and the damped needle settles with the load',()=>{
 const r=market();
 r(`desk();openScale();let clockTime=0;globalThis.performance={now:()=>clockTime};
 const parts=[],scaleView=willowScaleModel({mesh(...args){parts.push(args)}});
 const tick=()=>{parts.length=0;clockTime+=25;scaleView.extra()};
 const findPart=name=>parts.find(a=>a[0]==='scale-'+name);
 const attached=()=>parts.filter(a=>a[0]==='scale-pan').every(([,m,v])=>{
  const [,,origin,,basis]=findPart('arm');
  const sign=Math.sign(v[0]);
  return Math.abs(v[0]-.9*sign*basis[0][0])<1e-6&&Math.abs(v[1]-(origin[1]+.265+.9*sign*basis[0][1]))<1e-6;
 });
 tick();const rack=findPart('weight-0')[2];brass('mass-0');
 for(let i=0;i<8;i++)tick();`);
 assert.ok(r("rack[0]>willowRackX(4)&&rack[1]===-.4&&findPart('weight-0')[2][1]>.6&&attached()"));
 r("brass('mass-2');brass('mass-3');let aligned=true;for(let i=0;i<80;i++){tick();aligned&&=attached()}");
 assert.ok(r("aligned&&Math.abs(scaleView.rig.angle)<.0001&&Math.abs(findPart('weight-0')[2][1]-.288)<.0001"));
 r("globalThis.matchMedia=()=>({matches:true});const reduced=willowScaleModel({mesh(){}});brass('mass-1');reduced.extra()");
 assert.ok(r("reduced.rig.steps[1]===1&&reduced.rig.angle===willowTilt(185)"));
});
