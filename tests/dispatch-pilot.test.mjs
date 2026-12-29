import test from 'node:test';
import assert from 'node:assert/strict';
import {dockedPolicy,flightPolicy} from '../scripts/play/driver-policy.mjs';

async function dispatch({earning=false,mission=null,choices}){
 const clicks=[],ctx={opt:{},state:{},input:{click(b){clicks.push(b.action)}},shot(){},say(){},ledger:{event(){}}};
 const s={mode:'station',page:'station',dom:{tab:'dispatch',text:''},maxHull:100,
  p:{chapter:1,port:'Pittsburgh',earning,hull:100,bots:5,bats:5},m:mission,
  buttons:choices.map(action=>({action,label:action,hit:true,zone:'actions',cls:'act'}))};
 await dockedPolicy(ctx,s);
 ctx.state.pageSince=Date.now()-10000;
 await dockedPolicy(ctx,s);
 return clicks;
}

test('the campaign pilot takes paid work only during the earnings interval and never abandons a restored job',async()=>{
 assert.deepEqual(await dispatch({earning:true,choices:['launch','takeposting:0']}),['takeposting:0']);
 assert.deepEqual(await dispatch({choices:['takeposting:0','acceptstory']}),['acceptstory']);
 assert.deepEqual(await dispatch({mission:{source:'job',step:0},choices:['abandon','launch']}),['launch']);
});

test('the pilot closes on the Brasswater picket beyond firing distance, then fires and releases the thruster',async()=>{
 let keys;
 const ctx={opt:{},state:{},W:1440,H:900,say(){},shot(){},ledger:{event(){}},input:{move(){},hold(held){keys=held}}};
 const s={p:{chapter:1,hull:100,shield:90,missiles:0},m:{source:'story',kind:'hunt',step:3},buttons:[],dom:{},
  f:{focus:3,objective:3,mouseFlight:true,energy:100,thruster:60,throttle:.6,gunRange:850,lastHitAgo:10},
  aim:{id:3,x:.56,y:.5,z:685},contacts:[{id:3,name:'Brasswater picket Three',kind:'enemy',hostile:true,mission:true,d:685,r:8,local:[0,0,685]}]};
 await flightPolicy(ctx,s);
 assert.ok(keys.includes('Tab')&&keys.includes('KeyW')&&!keys.includes('KeyJ'));
 s.contacts[0].d=535;
 await flightPolicy(ctx,s);
 assert.ok(keys.includes('KeyJ')&&!keys.includes('Tab'));
});
