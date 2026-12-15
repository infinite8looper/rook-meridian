import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

for(const [model,lightKey] of [[33,'pressure-drive-light'],[10,'cool-drive-light']])
test(`hull ${model} has open throats and a disabled port drive leaves one hot core`,()=>{
 const {run}=game();
 run(`const pos=[20,-76,205],basis=V.basis(.41,.33,-.2),lights=[],collars=[];
 function draw(software,power,offline){
  const r={gl:software?null:{},cache:new Map(),cam:{eye:[0,0,0]},glow(){},
   mesh(key,build,at,size){
    const m=build();this.cache.set(key,{m});
    if(key==='${lightKey}')lights.push({m,at,size});
    if(key==='engine-petal-cuff')collars.push({at,size});
   }};
  lights.length=collars.length=0;
  drawShip(${model},pos,19,basis,null,power,r,offline);
 }`);
 for(const compact of [false,true]){
  assert.ok(run(`(()=>{
   const hull=Models.ship(${model},undefined,${compact});
   if(hull.exhaust.length!==2||hull.exhaust.some(s=>!!s.cool!==${model===10}))return false;
   for(const socket of hull.exhaust)for(let i=0;i<16;i++){
    const a=Math.PI*i/8,r=socket.cuff*.64;
    const from=[socket.x+Math.cos(a)*r,socket.y+Math.sin(a)*r,socket.throat];
    if(meshContact(hull,from,[0,0,-1])||!meshContact(hull,from,[0,0,1],.01))return false;
   }
   draw(${compact},.12,false);
   if(lights.length!==2||collars.length!==2)return false;
   const idle=lights[0].size,width=collars[0].size[0];
   draw(${compact},3.5,true);
   const socket=hull.exhaust[1],light=lights[0],m=light.m;
   if(lights.length!==1||light.size<=idle||collars[0].size[0]>=width||collars[1].size[0]<=width||
    dist(light.at,mountToWorld([socket.x,socket.y,socket.throat],pos,basis,19))>1e-6||
    !m.e.every(Number.isFinite)||m.p.length!==m.e.length*3||m.p.length!==m.c.length)return false;
   if((m.c[2]>m.c[0])!==${model===10})return false;
   draw(${compact},0,false);
   return !lights.length&&collars.length===2;
  })()`));
 }
});

test('eight pressure pods keep their chassis, openings and worn skins in both renderers',()=>{
 const {run}=game();
 run("const full=Models.ship(33),small=Models.ship(33,undefined,true)");
 assert.ok(run(`[small,full].every(m=>m.canvasDepth&&m.canvasAssembly&&m.closedSolids&&
   m.p.length===m.n.length&&m.p.length===m.c.length&&m.p.length===3*m.e.length&&
   m.p.every(Number.isFinite)&&m.n.every(Number.isFinite))`));
 assert.ok(run('full!==small&&small.p.length<full.p.length&&full===Models.ship(33)'));
 for(const hull of ['full','small']){
  const result=JSON.parse(run(`(()=>{
   const m=${hull},b=contactTree(m),pods=[];
   for(const side of [-1,1])for(let row=0;row<4;row++){
    const layers=new Set();
    m.wearFaces.forEach((tag,i)=>{
     const [x,y,z]=m.p.slice(9*i,9*i+3);
     if(side*x>.48&&Math.abs(z-(-1.01+.59*row))<.235)layers.add(tag>>1);
    });
    pods.push([...layers]);
   }
   return JSON.stringify({lo:b.lo,hi:b.hi,pods});
  })()`));
  assert.deepEqual(result.lo,[-.922,-.23,-2.00639]);
  assert.deepEqual(result.hi,[.922,.66,1.98]);
  assert.deepEqual(result.pods.map(p=>p.length),Array(8).fill(9));
  assert.equal(new Set(result.pods.flat()).size,72);
 }
 assert.ok(run(`['pressureOutlets','runningLights','exhaust'].every(key=>full[key].length===2&&JSON.stringify(full[key])===JSON.stringify(small[key]))`));
 assert.ok(run(`[small,full].every(m=>m.pressureOutlets.every(({pos,normal})=>
  meshContact(m,pos,V.mul(normal,-1),.003)&&!meshContact(m,pos,normal)))`));
});

test('the twenty-four recessed bridge windows have clear centres and backed glass in both meshes',()=>{
 const {run}=game();
 for(const compact of [true,false]){
  const result=JSON.parse(run(`(()=>{
   const hull=Models.ship(33,undefined,${compact}),windows=[];
   for(let i=0;i<hull.e.length;i+=3){
    if(hull.e[i]!==-1.25)continue;
    if(!hull.e.slice(i,i+6).every(flag=>flag===-1.25))throw Error('Incomplete pane');
    const k=i*3,point=j=>hull.p.slice(k+j,k+j+3);
    const center=V.mul([0,3,6,9,12,15].map(point).reduce(V.add),1/6),axis=hull.n.slice(k,k+3);
    const outward=meshContact(hull,V.add(center,V.mul(axis,.0002)),axis,.035);
    const inward=meshContact(hull,V.sub(center,V.mul(axis,.0002)),V.mul(axis,-1),.02);
    windows.push([center,!!outward,!!inward]);
    i+=3;
   }
   return JSON.stringify(windows);
  })()`));
  assert.equal(result.length,24);
  for(const [center,blocked,backed] of result)assert.ok(!blocked&&backed,JSON.stringify({center,blocked,backed}));
 }
});

test('bridge fittings seat on the roof and the painted tug clears both side panels',()=>{
 const {run}=game();
 assert.ok(run(`[true,false].every(compact=>{
  const model=Models.ship(33,undefined,compact);
  return [0,1].every(slot=>{
   const seat=fixedSocket(33,slot,false,model);
   return dist(seat.surface,model.hardpoints[slot])<1e-6&&[pilotHullScale,19].every(size=>gunShoeError(model,seat,size)<.001);
  })
 })`));
 assert.ok(run(`(()=>{
  const tug=Landmarks.tugEmblem(),hull=Models.ship(33);
  for(let i=0;i<tug.p.length;i+=3){
   const point=tug.p.slice(i,i+3),out=[Math.sign(point[0]),0,0];
   if(!meshContact(hull,point,V.mul(out,-1),.005)||meshContact(hull,point,out,.05))return false;
  }
  return true;
 })()`));
});

test('Alder vents only at the damaged freight deck and the jet runs out after twelve seconds',()=>{
 const {run}=game();
 run(`p=newPilot('classic');
 const lead={pos:[-73,1,489],model:33,scale:19,faction:'Universal Shipping',kind:'traffic'},
  basis=V.basis(.36,.28,-.6),view={eye:mountToWorld([3,.7,.2],lead.pos,basis,19)};
 function sample(age,critical=true,phase='fight'){
  const glows=[],cards=[],r={gl:true,card(...args){cards.push(args)},glow(...args){glows.push(args)}};
  drawFreightLeak(r,lead,basis,view,{critical,phase,age,ventAt:40});
  return {glows,cards};
 }`);
 assert.ok(run(`[sample(39),sample(42,false),sample(42,true,'travel')].every(s=>!s.glows.length&&!s.cards.length)`));
 assert.ok(run(`const active=sample(42);
  active.cards.length>10&&active.glows.length>20&&JSON.stringify(active)===JSON.stringify(sample(42))`));
 assert.ok(run(`const fixture=Models.ship(33).pressureOutlets[1];
 const source=mountToWorld(fixture.pos,lead.pos,basis,19),normal=worldWeaponAxis(fixture.normal,basis);
 active.cards.every(([,pos])=>V.dot(normal,V.sub(pos,source))>0)&&
 active.glows.every(([pos])=>V.dot(normal,V.sub(pos,source))>=0)`));
 assert.ok(run('!sample(53.1).cards.length&&!sample(53.1).glows.length&&sample(54.45).glows.length===1'));
});

test('Cleveland Bay has six rounded pressure drums and a glazed bridge in both renderers',()=>{
 const {run}=game();
 for(const compact of [true,false]){
  run(`var bayHull=Models.ship(10,undefined,${compact})`);
  assert.ok(run('bayHull.wearPanelCount>=30&&bayHull.runningLights.length===2'));
  assert.ok(run(`bayHull.e.some((em,i)=>em===-1.25&&bayHull.p[3*i+2]>1.65&&bayHull.p[3*i+1]>.30)`));
  for(const side of [-1,1])for(let j=0;j<3;j++){
   const z=-1.27+j*2.36/3;
   const radius=dz=>run(`1.4-meshContact(bayHull,[1.4*${side},.035,${z+dz}],[-1*${side},0,0]).distance-.73`);
   assert.ok(radius(.052)<.26);
   assert.ok(radius(.17)>.295);
   assert.ok(radius(.30)>.28);
  }
 }
});
