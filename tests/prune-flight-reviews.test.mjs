import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtempSync,mkdirSync,writeFileSync,utimesSync,rmSync,symlinkSync} from 'node:fs';
import {plan} from '../scripts/prune-flight-reviews.mjs';

test('only repeated successful flight screenshots become eligible after two hours',t=>{
 const root=mkdtempSync(join(tmpdir(),'rook-review-check-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 const now=Date.now();
 function make(n,options={},age=10000-n){
  const dir=join(root,'dec14-watch'+n);mkdirSync(dir);
  const file=join(dir,'rail.png'),log=join(dir,'log.json');
  const date=new Date(now-age*1000);
  if(n===12)symlinkSync(join(root,'dec14-watch1','rail.png'),file);
  else{writeFileSync(file,'image');utimesSync(file,date,date)}
  writeFileSync(log,JSON.stringify({name:'sable-launch',renderer:'webgl',viewport:{width:1080,height:720},
   errors:[],warnings:[],screenshots:[{name:'rail',file}],wallSeconds:3,...options}));
  utimesSync(log,date,date);
  return dir;
 }
 const expected=make(1);
 make(2,{name:'senet-frame-review'});make(3,{errors:['incomplete']});make(4,{warnings:['slow']});
 make(5,{viewport:{width:844,height:390}});make(6,{renderer:'canvas'});
 make(7);writeFileSync(join(make(8),'.keep'),'');
 make(9,{screenshots:[{name:'rail',file:join(expected,'rail.png')}]});
 make(10,{screenshots:[]});make(11,{wallSeconds:0});make(12);
 writeFileSync(join(make(17),'index.html'),'gallery');
 writeFileSync(join(make(18),'launch.mp4'),'recording');
 const frame={name:'rail',file:join(root,'dec14-watch19','rail.png')};
 make(19,{screenshots:[frame,frame]});
 make(20,{failure:'Timed out'});make(21,{failed:true});
 const list=()=>plan(root,new Set(['dec14-watch7']),now).map(s=>s.path);
 make(13,{},7199);make(14,{},7000);
 assert.deepEqual(list(),[]);
 make(15,{},110);make(16,{},90);
 assert.deepEqual(list(),[expected]);
});
