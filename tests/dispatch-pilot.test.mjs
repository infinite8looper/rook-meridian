import test from 'node:test';
import assert from 'node:assert/strict';
import {dockedPolicy} from '../scripts/play/driver-policy.mjs';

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
