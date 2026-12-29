import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/game-vm.mjs';
import {solveElbow,cameraPoint} from '../scripts/play/beckford-fit-van.mjs';
import {inspect} from '../scripts/play/beckford-fit-check.mjs';
import {setPlan,stage,stone,glass} from '../scripts/play/beckford-fit-set.mjs';

const data=k=>JSON.parse(readFileSync(new URL('../docs/reference/beckford-fit/'+k+'.json',import.meta.url)));
const guide=data('guide'),pose=data('posture');
const dist=(a,b)=>Math.hypot(...a.map((x,k)=>x-b[k]));

test('Van Esch reaches each prop without scaling his arms',()=>{
 const {van}=pose;
 for(const [name,a,b,i] of [['left',.288,.239,0],['right',.291,.239,1]]){
  const s=van.shoulders[i],w=van[name].wrist,e=solveElbow(s,w,van[name].pole,a,b);
  assert.ok(Math.abs(dist(s,e)-a)<1e-10);
  assert.ok(Math.abs(dist(e,w)-b)<1e-10);
  assert.ok(e[1]>.86&&e[1]<.93);
 }
 assert.throws(()=>solveElbow([0,0,0],[1,1,1],[0,1,0],.3,.2),/reach/);
});

test('The fitted camera puts the held objects at their painted coordinates',()=>{
 const {eye,focal}=guide.camera;
 const project=cameraPoint({eye,basis:[[-1,0,0],[0,1,0],[0,0,-1]]},focal,1672,941);
 for(const [k,p] of Object.entries({stone,glass})){
  assert.ok(dist(guide.props[k],project(p))<10);
 }
 for(const k of ['van','rook','kade']){
  assert.equal(Object.keys(guide[k].anchors).length,pose[k].errors.length);
  assert.ok(Math.max(...pose[k].errors)<18);
 }
});

test('The bench, separate optical barrel, tray, monitor and chair are located in the real lab',()=>{
 const run=game(),groups=setPlan(run);
 const lab=run('Landmarks.beckfordLab()');
 const before=lab.p.length;
 const r={faces:[],cam:{workLamps:[]}};
 stage(run,groups)(r);
 const keys='window bench wheel lamp arm glass tray cup jars tools tins monitor chair end'.split(' ');
 for(let i=1;i<keys.length;i++)assert.ok(groups[keys[i-1]]<groups[keys[i]],keys[i]);
 assert.equal(lab.p.length,before);
 for(let i=groups.glass;i<groups.tray;i+=3)assert.ok(dist(lab.p.slice(i,i+3),glass)<.05);
});

test('The triangle inspector catches oblique crossings and accepts clearances',()=>{
 const g=inspect([[[0,0,0],[14,0,0],[0,13,0]]]);
 assert.equal(g.add('clear',[[1,1,1],[1,1,3],[24,12,0]]),0);
 assert.equal(g.add('cross',[[1,1,1],[1,1,-3],[24,12,0]]),1);
 assert.deepEqual(g.result().parts,['cross']);
});
