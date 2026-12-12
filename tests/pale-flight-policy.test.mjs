import test from 'node:test';
import assert from 'node:assert/strict';
import {flightPolicy} from '../scripts/play/driver-policy.mjs';

function controls(option){
 const actions=[];
 const ctx={opt:{[option]:true},state:{},shot(){},say(){},input:{tap:key=>actions.push(key),click:b=>actions.push(b.action)}};
 return {ctx,actions};
}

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
