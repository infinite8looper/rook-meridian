import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('a lock uses the live hull and any calibrated shield without inventing a shield on a structure',()=>{
 const {run}=game();
 run("const foe={maxHealth:600,health:700,shield:30,maxShield:100}");
 const state=()=>JSON.parse(run('JSON.stringify(combatLockState(foe))'));
 assert.deepEqual(state(),{hull:1,shield:.3});
 run("foe.health=150;foe.shield=0");
 assert.deepEqual(state(),{hull:.25,shield:0});
 run("foe.maxShield=0;foe.health=-1");
 assert.deepEqual(state(),{hull:0,shield:null});
 run("foe.dead=true");
 assert.equal(state(),null);
 assert.equal(run('combatLockState({health:4})'),null);
});

test('one lock plate clears the sight, instruments and the sill at desktop and phone sizes',()=>{
 const {run}=game();
 for(const [w,h] of [[1280,720],[844,390],[568,320]]){
  const result=run(`(()=>{
   const w=${w},h=${h},glass=(x,y,b,t)=>x>b&&x+b<w&&y>t+15&&y+t<h*.62;
   const mark={x:w*.4,y:h*.48,rx:16,ry:16,name:'Entrance generator 1',detail:'AFT  1.3 km'};
   const sight={x:w/2,y:h/2,half:18,clearance:25};
   const plate=combatLockSlot(mark,w,h,glass,[sight]);
   if(!plate||!glass(plate.x,plate.y,plate.half,plate.tall))return 'miss';
   const second=combatLockSlot(mark,w,h,glass,[sight,plate]);
   if(second&&Math.abs(second.x-plate.x)<2*plate.half&&Math.abs(second.y-plate.y)<2*plate.tall)return 'covered';
   if(Math.abs(plate.x-sight.x)<plate.half+18&&Math.abs(plate.y-sight.y)<plate.tall+25)return 'sight';
   const guide=lockLeaderClearance(mark,plate);
   return !combatLockSlot(mark,w,h,()=>false,[])&&Math.abs(guide.y-mark.y)<guide.clearance;
  })()`);
  assert.equal(result,true,String(w));
 }
});

test('a firing cue moves to the side when the lock fills the glass above the sight',()=>{
 const {run}=game();
 const slot=run(`gunChargeSlot((x,y,b,t)=>y+t<180,[{x:284,y:98,half:103,clearance:24},
  {x:284,y:164,half:19,clearance:25}],284,160,54,66,11,568,320)`);
 assert.ok(slot&&Math.abs(slot.x-284)>90&&slot.y<175);
});

test('a battery and a fighter at one bearing do not add up to two batteries',()=>{
 const {run}=game();
 const labels=JSON.parse(run(`(()=>{
  const names=[],rows=['Battery 1','Interceptor 3-1','Battery 2'].map((name,i)=>({
   id:i+1,x:200,y:98,arrowY:78,color:'#ff7d72',name,hostile:true,d:100+i,priority:0}));
  drawEdgeContactLabels(rows,800,s=>names.push(s),null);
  return JSON.stringify(names);
 })()`));
 assert.deepEqual(labels,['Battery 1 +1','Interceptor 3-1']);
});


test('a tight group keeps separate upper bearing arrows on the same rim',()=>{
 const {run}=game();
 const points=JSON.parse(run(`(()=>{
  const pane=(x,y,a,b)=>y>=b+10&&y+b<185&&x>a+40&&x+a<528,pack=[];
  for(let i=0;i<5;i++){
   const {x,y}=edgeBearing(568,320,0,-1,pane,false,[],pack);
   pack.push({x,arrowY:y});
  }
  return JSON.stringify(pack);
 })()`));
 assert.ok(points.every(c=>c.arrowY===points[0].arrowY));
 assert.equal(new Set(points.map(c=>c.x)).size,5);
});

test('the shield and hull bars use separate values, including a partly depleted cell',()=>{
 const {run}=game();
 const cells=JSON.parse(run(`(()=>{
  const drawn=[];
  const g=new Proxy({fillRect(x,y,w,h){
   if(['#84eeff','#ff7958'].includes(this.fillStyle))drawn.push([this.fillStyle,w,h]);
  }},{get:(t,k)=>t[k]??(()=>{})});
  drawCombatLock(g,{x:230,y:152,rx:16,ry:16,name:'Skiff',detail:'130 m',state:{hull:.2,shield:.5}},
   {x:230,y:98,half:73,tall:20,size:12},()=>{});
  return JSON.stringify(drawn);
 })()`));
 assert.deepEqual(cells,[['#84eeff',7,3],['#84eeff',7,3],['#84eeff',3.5,3],['#ff7958',7,4]]);
});
