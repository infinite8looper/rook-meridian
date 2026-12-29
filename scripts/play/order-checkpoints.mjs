// Collect the first save for each order from the accelerated walkthrough.
// Use only for testing. The pilot has synthetic earnings and bypasses combat.
import {game,portableFormat,repoRoot,walkthroughSource} from './seed-chapter.mjs';
import {join,resolve,sep} from 'node:path';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const root=resolve(process.argv[2]||'.');
const slots=process.argv[3]?[process.argv[3]]:['register','classic'];
assert.ok(slots.every(s=>['classic','register'].includes(s)),'Choose classic or register');
assert.ok(root!==repoRoot&&!root.startsWith(repoRoot+sep),'Specify a new directory outside the checkout');
mkdirSync(root);
for(const slot of slots){
 const {run,context}=game();
 const orders=new Map();
 context.captureOrder=(key,value)=>{
  if(orders.has(key))return;
  const pilot=JSON.parse(value);
  if(pilot.slot!==slot||pilot.mission?.source!=='story')return;
  const file=slot+'-'+key+'.json';
  const json=JSON.stringify({format:portableFormat,pilot});
  assert.ok(json.length<1000000,'oversize '+file);
  writeFileSync(join(root,file),json);
  orders.set(key,file);
 };
 run(`{
  const store=localStorage.setItem;
  localStorage.setItem=function(key,value){
   store.call(this,key,value);
   if(key===slotKey('${slot}')&&p?.mission?.source==='story'){
    const id=[p.mission.index+1,p.mission.step].map(n=>String(n).padStart(2,'0')).join('-');
    captureOrder(id,value);
   }
  }
 }`);
 run(walkthroughSource(slot).body,3600000);
 const expected=run("allStory().flatMap((c,i)=>c.steps.map((_,j)=>[i+1,j].map(n=>String(n).padStart(2,'0')).join('-')))");
 assert.ok(run('p.chapter===allStory().length&&p.mission===null&&p.credits>=expectedRewards'),slot+' settlement');
 assert.equal(run('completedSteps'),expected.length,slot+' completed steps');
 const missing=expected.filter(id=>!orders.has(id));
 console.log(slot,orders.size,'of',expected.length,'orders saved');
 assert.deepEqual(Array.from(missing),[],slot+' missing '+missing.join(', '));
 assert.equal(orders.size,expected.length);
}
