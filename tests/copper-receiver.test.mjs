import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function canteen(){
 const {run}=game({startFree:false});
 run(`mountViewer=renderPortVista=renderBerthView=()=>{};
 p=newPilot('classic');
 Object.assign(p,{chapter:2,rank:5,system:'California',port:'California Minor',willardInvited:true});
 p.mission={source:'story',index:2,step:2,system:p.system,n:0,willardRevision:6};
 const labels=[],surfaces=[],rendered=[],draw=Art.image;
 const brush=document.createElement('canvas').getContext('2d');
 const create=document.createElement;
 document.createElement=tag=>tag==='canvas'?{getContext:()=>new Proxy({fillText:s=>labels.push(s)},{get:(o,k)=>o[k]||brush[k]})}:create(tag);
 Art.image=function(path){return path==='art/copper-receiver.webp'?{width:1672,height:941}:draw.call(this,path)};
 renderer.mesh=(key,build,pos,scale,basis)=>{
  const m=build();
  if(!Art.image(m.surfaceAtlas))throw Error('Missing receiver texture');
  surfaces.push(m.surfaceAtlas);rendered.push({pos,basis});
 };
 const play=()=>{
  updateCopperInsert(.21);
  return labels.join(' / ');
 };
 const meet=()=>{
  spawnLocal();stationPage('bar');doAction('warning:open');doAction('warning:next');doAction('warning:next');
 };`);
 return run;
}

for(const sign of [true,false])test('Kade’s receiver shows the witnessed permit and '+(sign?'accepts a signed account':'clears the transfer'),()=>{
 const run=canteen();
 run("p.sunwardWitness='saved';p.rellReceipt={seal:'SR–417',logged:11};meet()");
 assert.equal(run('copperInsert.id'),'record');
 assert.match(run('play()'),/PERMIT SR–417.*RELEASE WITNESSED.*AWAITING SIGNATURE/);
 assert.ok(run('!p.rellStatement'));
 run(`labels.length=0;doAction('warning:${sign?'next':'withhold'}')`);
 assert.equal(run('copperInsert.id'),sign?'sign':'withhold');
 const display=run('play()');
 if(sign)assert.match(display,/PERMIT SR–417.*SIGNED  \/  E. ROOK/);
 else{
  assert.match(display,/COPY ABOARD.*NO TRANSFER.*RECEIVER EMPTY/);
  assert.doesNotMatch(display,/417|SIGNED|ROOK/);
 }
 assert.equal(run('p.rellStatement.signed'),sign);
 assert.equal(run('p.rellReceipt.seal'),'SR–417');
 assert.ok(run('rendered.at(-1).basis[1][2]!==0'));
 run("doAction('warning:next')");
 assert.equal(run('copperInsert'),null);
});

test('the screen distinguishes signal loss from escape without disclosing a private permit or passenger',()=>{
 const run=canteen();
 run("p.sunwardWitness='silence';p.rellCopy='SR–832';meet()");
 assert.match(run('play()'),/SIGNAL LOST.*FIRE AFTER CLEARANCE/);
 run("doAction('warning:next');play()");
 assert.ok(run('p.rellStatement.signed&&p.rellCopy==="SR–832"'));
 run("p.sunwardWitness='saved';renderCopperReceiver({id:'record',age:0,elapsed:0})");
 const display=run("labels.concat(surfaces).join(' / ')");
 assert.match(display,/LIGHTER CLEAR.*NAMES WITHHELD/);
 assert.doesNotMatch(display,/832|MILO|RELL|PERMIT|undefined/i);
});

test('receiver glass and controls track the camera and clear both dialogue layouts',()=>{
 const {run}=game({startFree:false});
 run(`const rx=CopperReceiver;
 const housing=rx.housing(),rocker=rx.rocker(),glass=rx.pane('proof');
 const framing=(w,h,t)=>{
  const short=h<=540,cam=rx.camera(t,w/h,short),scale=.5/Math.tan(cam.fov/2);
  for(let i=0;i<glass.p.length;i+=3){
   const v=V.sub(glass.p.slice(i,i+3),cam.eye);
   const [x,y,z]=cam.basis.map(axis=>V.dot(v,axis));
   const u=.5+scale*x*h/(z*w),s=.5-scale*y/z;
   if(!(z>0&&u>0&&u<(short?.55:1)&&s>(short?.16:.13)&&s<(short?1:.69)))return false;
  }
  return true;
 };`);
 assert.ok(run(`[housing,rocker,glass].every(m=>m.p.length>180&&m.n.length===m.p.length&&m.uv.length*1.5===m.p.length&&
  m.p.every(Number.isFinite)&&m.n.every(Number.isFinite)&&m.uv.every(v=>v>=0&&v<=1))`));
 for(const size of [[1280,720],[1440,900],[1024,768],[844,390],[667,375]]){
  for(const t of [0,2,9,30])assert.ok(run(`framing(${size},${t})`),size+' at '+t);
 }
});
