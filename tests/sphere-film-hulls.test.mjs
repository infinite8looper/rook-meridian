import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

const close=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);

test('the cinematic hull nose and tail line up with the source ship about a banked path origin',()=>{
 const {run}=game({startFree:false});
 const ranges=run(`(()=>{
  const pose=sphereFilmShipPose('rook',59.1);
  return U.ships.slice(0,31).map(h=>{
   const box=contactTree(shipMesh(h.model)),fit=sphereFilmHullPose(h.model,h.registry,pose,2.25);
   const end=z=>V.dot(V.sub(mountToWorld([0,0,z],fit.pos,fit.basis,fit.scale),pose.pos),pose.basis[2]);
   return [h.registry,end(box.hi[2]),end(box.lo[2]),fit.scale];
  });
 })()`);
 assert.equal(ranges.length,31);
 for(const [,ahead,aft,scale] of ranges){assert.ok(ahead>0&&aft<0&&scale>0)}
 for(const [name,bow,stern] of [['Starflier',4.23306,-9.03488],['Anubis',7.69147,-9.71607],['Valkyrie',8.34539,-8.30384],['Rhino',14.7093,-14.4978]]){
  const row=ranges.find(r=>r[0]===name);close(row[1],bow,.0001);close(row[2],stern,.0001);
 }
 assert.equal(run("sphereFilmHullPose(0,'Meridian expansion',sphereFilmShipPose('rook',70),2.25).scale"),2.25);
});

test('the player gun, cartridge, shield and artifact keep their hull registration; all five engines use the cinematic hull size',()=>{
 const {run}=game({startFree:false});
 const result=run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,
  mission:{source:'story',index:12,step:7,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:true,sphereWing:{}}});
  spawnLocal();enterFlight();
  (()=>{
   const pose=sphereFilmShipPose('rook',7.1),f=sphereFilmHullPose(ship().model,ship().registry,pose,pilotHullScale),factor=f.scale/pilotHullScale;
   const cam=sphereFilmCamera(7.1),calls=[],baseline=[];
   const capture={cam,mesh(key,m,at,size,b){calls.push({key,at,size});if(!this.cache.has(key))this.cache.set(key,{m:m()})},beam(){},glow(){},field(){},cache:new Map(),
    project(){return {z:40}},lens:[.4,.2],canvas:{height:600},gl:true,jets:[]};
   drawSphereFilmAllies(capture,{age:7.1},cam);
   visitPlayerEquipment({pos:f.pos,direction:f.basis},{mesh:(key,m,at,size,b)=>baseline.push({key,at,size}),glow(){},beam(){}});
   let checked=0,delta=0;
   for(const base of baseline){
    const shown=calls.find(v=>v.key===base.key&&typeof base.size==='number'&&Math.abs(v.size-base.size*factor)<.001&&
     dist(v.at,V.add(f.pos,V.mul(V.sub(base.at,f.pos),factor)))<.0001);
    if(shown){checked++;delta=Math.max(delta,Math.abs(shown.size-base.size*factor))}
   }
   const hulls=calls.filter(v=>/^h[0-9]/.test(v.key));
   const socket=capture.cache.get(hulls[0].key).m.exhaust[0];
   const exhaust=mountToWorld([socket.x,socket.y,socket.z],f.pos,f.basis,f.scale);
   const cradle=calls.find(v=>v.key==='choir-cell');
   const art=mountToWorld([0,-.78,-.35],f.pos,f.basis,f.scale);
   return {checked,all:baseline.length,keys:baseline.map(v=>v.key),delta,podSize:cradle.size,expected:.145*factor,offset:dist(cradle.at,art),
    near:dist(f.pos,pose.pos),hulls:hulls.length,jetDistance:dist(exhaust,capture.jets[0].origin),jetRadius:capture.jets[0].radius,expectedRadius:socket.r*f.scale};
  })()`);
 assert.equal(result.checked,result.all);assert.ok(result.checked>=4&&result.keys.some(k=>k.startsWith('mounted-gun-')));
 assert.ok(result.keys.some(k=>k.includes('round')));close(result.delta,0);
 close(result.podSize,result.expected);close(result.offset,0);assert.ok(result.near>1);assert.equal(result.hulls,5);close(result.jetDistance,0);close(result.jetRadius,result.expectedRadius);
});

test('each engine follows its own gated start, throttle and turn/return times',()=>{
 const {run}=game({startFree:false}),power=(role,slot,t)=>run(`sphereFilmEnginePower('${role}',${slot},${t})`);
 assert.equal(power('rook',0,4.4369),0);close(power('rook',0,4.437),1.02);
 close(power('rook',0,7.218),.22);assert.equal(power('rook',0,38.687),0);
 close(power('rook',0,55.375),.22);close(power('rook',0,57.625),.62);
 close(power('rook',0,65.654),.12);
 assert.equal(power('otto',0,14),0);assert.equal(power('otto',0,61.028),0);close(power('otto',0,61.029),.12);
 assert.equal(power('ward',0,56.595),0);close(power('ward',0,56.596),.32);assert.equal(power('ward',1,56.658),0);
 close(power('orrel',0,21.806),.22);
 assert.equal(power('kade',0,56.6),0);close(power('kade',1,56.6),.32);close(power('kade',2,56.6),.32);
 for(const role of ['rook','kade','ward','orrel','otto'])close(power(role,0,77.154),1.02);
});

test('the cell iris sits behind its bearing lip and each glass bay sits inside the rigid cage',()=>{
 const {run}=game({startFree:false});
 const row=run(`(()=>{
  const {cell}=sphereFilmCellCradle(shipMesh(44)),{p,n,c,e}=cell,tree=contactTree(cell);
  const lock=x=>meshContact(cell,[x,-7,0],[0,1,0]).distance;
  const side=a=>{
   const dir=[Math.cos(a),0,Math.sin(a)];
   return 7-meshContact(cell,V.mul(dir,7),V.mul(dir,-1)).distance;
  };
  const pitch=2*Math.PI/9;
  const bays=Array.from({length:9},(_,i)=>[side(i*pitch),side((i+.125)*pitch),side((i+.5)*pitch)]);
  let maxRadius=0,glass=0;
  for(let i=0;i<p.length;i+=3){
   maxRadius=Math.max(maxRadius,Math.hypot(p[i],p[i+2]));
   if(p[i+1]>.5&&p[i+1]<1.2&&e[i/3]>.4&&c[i+2]>c[i+1])glass++;
   if(Math.abs(Math.hypot(n[i],n[i+1],n[i+2])-1)>1e-6)throw Error('invalid casing normal');
  }
  return {bays,glass,maxRadius,lip:lock(2.55),blade:lock(1.33),seat:lock(0),
   bottom:tree.lo[1],top:tree.hi[1],finite:[p,n,c,e].every(a=>a.every(Number.isFinite))};
 })()`);
 assert.ok(row.finite&&row.glass>0&&row.maxRadius<=6.01);
 close(row.top,4.8);close(row.bottom,-5);
 assert.ok(row.lip+.3<row.blade&&row.blade<row.seat);
 for(const [rib,flute,wall] of row.bays)assert.ok(rib>5.8&&flute>wall+.4&&flute<rib-1);
});

test('the cell clears every pilot keel and all four latches touch both surfaces',()=>{
 const {run}=game({startFree:false});
 const rows=run(`Array.from(new Set(U.ships.map(h=>h.model)),model=>{
  const hull=shipMesh(model),fit=sphereFilmCellCradle(hull);
  const {cell,center,ratio,feet,mesh}=fit;
  // A sweep toward the keel must still be clear after .05 hull units.
  const intrusion=sweepHullMesh(cell,center,V.add(center,[0,.05,0]),V.basis(),ratio,
    hull,[0,0,0],V.basis(),1,true);
  const connected=feet.every(({foot,h})=>{
   const mid=V.add(foot,[0,h/2,0]),up=[0,1,0],down=[0,-1,0];
   const top=meshContact(hull,mid,up),bottom=meshContact(cell,V.mul(V.sub(mid,center),1/ratio),down);
   const strut=meshContact(mesh,V.add(mid,[-.06,0,0]),[1,0,0],.12);
   return strut&&top&&bottom&&Math.abs(top.distance-h/2)<1e-6&&Math.abs(bottom.distance*ratio-h/2)<1e-6;
  });
  return {model,y:center[1],posts:feet.length,connected,clear:!intrusion,cached:fit===sphereFilmCellCradle(hull)};
 })`);
 for(const row of rows)assert.ok(row.clear&&row.connected&&row.posts===4&&row.cached,JSON.stringify(row));
 for(const model of [30,44])close(rows.find(r=>r.model===model).y,-.78);
 assert.ok(rows.find(r=>r.model===26).y<-.8);
});

test('the discharge releases the cell and retracts rigid pins into fixed sleeves on both chase hulls',()=>{
 const {run}=game({startFree:false});
 for(const model of [30,44]){
  const result=run(`(()=>{
   const model=${model},fit=sphereFilmCellCradle(shipMesh(model));
   const pose=sphereFilmHullPose(model,Models.names[model],sphereFilmShipPose('rook',29.1),pilotHullScale);
   function sample(t){
    const calls={};
    drawSphereFilmCell({mesh(key,make,at,scale){
     calls[key]=[...localWeaponAxis(V.sub(at,pose.pos),pose.basis),scale];
    },glow(){},beam(){}},model,pose,t);
    const base=calls['choir-cell-base-'+model],pins=calls['choir-cell-cradle-'+model];
    return {cell:calls['choir-cell'],base,pins};
   }
   return {scale:pose.scale,stroke:fit.stroke*pose.scale,frames:[29.09,29.353,29.7,29.353,30.716].map(sample)};
  })()`);
  const [before,half,after,again,impact]=result.frames;
  assert.ok(before.cell&&half.cell&&after.cell&&!impact.cell&&result.stroke>0);
  assert.ok(half.cell[1]<before.cell[1]&&after.cell[2]>half.cell[2]);
  close(half.cell[3],before.cell[3]);close(after.cell[3],before.cell[3]);
  assert.deepEqual(again,half);
  for(const frame of result.frames){
   assert.deepEqual(Array.from(frame.base),[0,0,0,result.scale]);
   close(frame.pins[0],0);close(frame.pins[2],0);close(frame.pins[3],result.scale);
  }
  close(before.pins[1],0);close(half.pins[1],result.stroke*.5);close(after.pins[1],result.stroke);
 }
});

test('every pilot hull releases the rigid cell clear of its keel into the visible receiver',()=>{
 const {run}=game({startFree:false});
 const rows=run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,
  mission:{source:'story',index:12,step:7,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:true,sphereWing:{}}});
  spawnLocal();enterFlight();
  const city=world.find(e=>e.spherePart==='sphereCity'),hub=sphereGeometry(city),axes=spherePartBasis(city);
  const receiver=sphereCellReceiver(),source=sphereFilmShipPose('rook',sphereCellRelease);
  U.ships.filter((h,i,list)=>list.findIndex(e=>e.model===h.model)===i).map(h=>{
   const mesh=shipMesh(h.model),fit=sphereFilmCellCradle(mesh);
   const f=sphereFilmHullPose(h.model,h.registry,source,pilotHullScale);
   const point=sphereCellPath(fit,f,receiver),size=fit.ratio*f.scale;
   let a=point(0);
   const offset=dist(a,mountToWorld(fit.center,f.pos,f.basis,f.scale));
   for(let i=1;i<=80;i++){
    const b=point(i/80);
    if(sweepHullMesh(fit.cell,a,b,f.basis,size,mesh,f.pos,f.basis,f.scale,true))return [h.model,'hull',i];
    if(sweepHullMesh(fit.cell,a,b,f.basis,size,hub,city.pos,axes,city.scale,true))return [h.model,'city',i];
    a=b;
   }
   const hit=sweepHullMesh(fit.cell,a,V.add(a,[0,.01,0]),f.basis,size,hub,city.pos,axes,city.scale,true);
   return [h.model,!!hit,offset];
  })`);
 for(const row of rows)assert.ok(row[1]===true&&row[2]<1e-6,JSON.stringify(row));
});

test('Continue restores the detached cell, wake and impact without drawing a second cell',()=>{
 const {run}=game({startFree:false,storage:new Map()});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,
  mission:{source:'story',index:12,step:7,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:true,sphereWing:{}}});
  spawnLocal();enterFlight();beginSphereFilm(expeditionState());
  const frame=()=>{
   const time=activeSphereFilm().age,h=ship(),pose=sphereFilmHullPose(h.model,h.registry,sphereFilmShipPose('rook',time),pilotHullScale);
   const beams=[],glows=[],fields=[],cells=[];
   drawSphereFilmCell({cam:sphereFilmCamera(time),mesh(key,make,...args){if(key==='choir-cell')cells.push(args)},
    beam(...args){beams.push(args)},field(f){fields.push(f)},glow(...args){glows.push(args)}},h.model,pose,time);
   return {beams,glows,fields,cells};
  };`);
 for(const time of [29.685,30.97]){
  run('updateFlight('+time+'-activeSphereFilm().age);save()');
  const display=run('frame()');
  assert.equal(display.cells.length,time<30.716?1:0);
  assert.equal(display.fields.length,time<30.716?0:1);
  assert.ok(display.beams.length>12&&display.glows.length>8);
  assert.deepEqual(run("startPilot('classic');frame()"),display);
 }
});

test('the recovered cell retains its cage and fitted cradle in ordinary flight and on the cut to the film',()=>{
 const {run}=game();
 run(`
  p.cellCustody='Rook';
  const loot=Landmarks.lairCell(),captures=[];
  drawShip=renderPlayerEquipment=drawManeuverJets=()=>{};
  const probe={mesh:(key,make,pos,scale,basis)=>captures.push({key,mesh:make(),pos,scale,basis}),glow(){}};
  const matches=U.ships.every((h,index)=>{
   p.ship=index;captures.length=0;
   flight.direction=V.basis(.72,-.32,.9);
   drawPilotHull(probe);
   const armed=captures.splice(0);
   drawSphereFilmCell(probe,h.model,{pos:flight.pos,basis:flight.direction,scale:pilotHullScale},7.15);
   return armed.length===3&&armed[2].mesh===loot&&armed.every((m,i)=>{
    const shot=captures[i];
    return m.key===shot.key&&m.mesh===shot.mesh&&m.scale===shot.scale&&dist(m.pos,shot.pos)<1e-6;
   });
  });
  captures.length=0;p.cellCustody='Hypergate';drawPilotHull(probe);
 `);
 assert.ok(run('matches&&captures.length===0'));
});
