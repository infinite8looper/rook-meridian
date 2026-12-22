import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('the Slate case has separate finite surfaces, working depth and a real aperture in the bow',()=>{
 const run=game(true);
 for(const name of ['table','shell','lid','lining','key','display']){
  const m=run('SlateCase.mesh("'+name+'")');
  assert.ok(m.p.length>0&&m.p.length%9===0);
  assert.equal(m.p.length,m.n.length);
  assert.equal(m.p.length,m.c.length);
  assert.equal(m.uv.length,m.e.length*2);
  assert.ok(m.p.every(Number.isFinite));
  assert.ok(m.uv.every(q=>q>=0&&q<=1),name);
  for(let i=0;i<m.n.length;i+=3)assert.ok(Math.abs(Math.hypot(...m.n.slice(i,i+3))-1)<1e-6);
 }
 const key=run('SlateCase.mesh("key").p');
 // Count triangle intersections in a top-down ray through the brass ring.
 function covered(x,z){
  for(let i=0;i<key.length;i+=9){
   const a=key[i],b=key[i+2],c=key[i+3]-a,d=key[i+5]-b,e=key[i+6]-a,f=key[i+8]-b;
   const det=c*f-e*d;
   if(Math.abs(det)<1e-9)continue;
   const u=((x-a)*f-(z-b)*e)/det,v=(c*(z-b)-d*(x-a))/det;
   if(u>=0&&v>=0&&u+v<=1)return true;
  }
  return false;
 }
 assert.equal(covered(2.4,.2),false);
 assert.equal(covered(3.09,.2),true);
 assert.equal(covered(1.52,.2),true);
 assert.equal(covered(-1,.02),true);
});

test('receipt stays in frame through the measured move and still mode locks the bench camera',()=>{
 const run=game(true);
 const limits=run(`(()=>{
  const screen=SlateCase.mesh('display').p;
  let left=1,right=0,top=1,bottom=0;
  for(const aspect of [4/3,16/9,844/390,20/9]){
   for(let i=0;i<=240;i++){
    const {eye,basis,fov}=slateCamera({elapsed:i/10},aspect,false);
    for(let k=0;k<screen.length;k+=18){
     const q=V.sub(screen.slice(k,k+3),eye),d=2*Math.tan(fov/2)*V.dot(q,basis[2]);
     const x=.5+V.dot(q,basis[0])/(d*aspect),y=.5-V.dot(q,basis[1])/d;
     left=Math.min(x,left);right=Math.max(x,right);top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
   }
  }
  return {left,right,top,bottom}
 })()`);
 assert.ok(limits.top>.06&&limits.bottom<.48&&limits.left>.05&&limits.right<.95,JSON.stringify(limits));
 assert.deepEqual(run('slateCamera({elapsed:13},1.77,true)'),run('slateCamera({elapsed:0},1.77,true)'));
 assert.notDeepEqual(run('slateCamera({elapsed:13},1.77,false)'),run('slateCamera({elapsed:0},1.77,false)'));
});

test('the physical display uses the net deposit, including previous payments',()=>{
 const run=game(true);
 run('const receipt={advance:1250,prior:650,bounty:5410,bonus:800,paid:4310}');
 for(const [page,expected] of Object.entries({
  signature:['SLATE 03  /  ASHBY','CONCORD • CLEARED','+4,310 CR'],
  bonus:['ASHBY  /  5,410 CR','ESCORT BONUS','+800 CR'],
  earned:['PREPAID  1,900 CR','NET DEPOSIT','+4,310 CR']
 }))assert.deepEqual(Array.from(run('slateMessage({...receipt,page:"'+page+'"})')),expected);
});
