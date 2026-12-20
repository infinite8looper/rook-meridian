import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';
import {objects} from '../scripts/play/airframe-review.mjs';

const {run}=game();
const W=run('WaylarkWeapon');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} vs ${b}`);
const same=(a,b)=>a.forEach((v,i)=>near(v,b[i]));
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];

test('both Waylark starts equip the one Writ Mk I in slot 0',()=>{
  for(const slot of ['free','classic']){
    const state=run(`(()=>{const before=p;try{
      p=newPilot('${slot}');
      return [ship().registry,ship().mounts,weaponMounts().length,weaponMounts()[0].key,
        weaponMounts()[0].index,gun().name,gun().registry,gun().kind,gun().color];
    }finally{p=before}})()`);
    assert.deepEqual([...state],['Starflier',3,1,'0',0,'Writ Mk I','Justice Mk I','laser','#80d9ff']);
  }
});

test('cached parts use finite normals aligned with winding and a single centered inspection assembly',()=>{
  const parts=['base','yoke','cradle','barrel'];
  let vertices=0;
  for(const name of parts){
    const m=W[name]();
    assert.equal(m,W[name]());
    assert.ok(m.p.length&&m.p.length%9===0);
    assert.equal(m.p.length,m.n.length);
    assert.equal(m.p.length,m.c.length);
    assert.equal(m.p.length,3*m.e.length);
    assert.ok(m.p.every(Number.isFinite));
    assert.ok(m.c.every(x=>x>=0&&x<=1)&&m.e.every(x=>x>=0&&x<=1));
    assert.equal(m.surfaceTexture,'art/material-hull.webp');
    vertices+=m.e.length;
    for(let i=0;i<m.p.length;i+=9){
      const a=m.p.slice(i,i+3),b=m.p.slice(i+3,i+6),c=m.p.slice(i+6,i+9);
      const n=cross(sub(b,a),sub(c,a)),length=Math.hypot(...n);
      assert.ok(length>1e-10);
      for(let k=i;k<i+9;k+=3)same(n.map(v=>v/length),m.n.slice(k,k+3));
    }
  }
  assert.ok(vertices/3<=6200);
  const item=W.inspection();
  assert.equal(item,W.inspection());
  assert.equal(item.e.length,vertices);
  for(let d=0;d<3;d++){
    const a=item.p.filter((_,i)=>i%3===d);
    near(Math.max(...a),-Math.min(...a));
    if(d===2)near(Math.max(...a),2);
  }
});

test('mapped metal and enamel travel with the moving parts and the dealer view',()=>{
  const parts=['base','yoke','cradle','barrel'].map(name=>W[name]());
  for(const part of parts){
    assert.equal(part.surfaceAtlas,'art/waylark-writ.webp');
    assert.equal(part.uv.length,part.e.length*2);
    let mapped=0;
    for(let i=0;i<part.uv.length;i+=6){
      const triangle=part.uv.slice(i,i+6);
      if(triangle[0]===-1)assert.deepEqual([...triangle],[-1,0,-1,0,-1,0]);
      else{
        mapped++;
        assert.ok(triangle.every(x=>x>0&&x<1));
        assert.ok(part.e.slice(i/2,i/2+3).every(x=>x===0));
      }
    }
    assert.ok(mapped>100);
  }
  assert.deepEqual([...W.inspection().uv],parts.flatMap(m=>[...m.uv]));
  assert.equal(run('Items.weapon(gun())===WaylarkWeapon.inspection()'),true);
  assert.equal(run('Items.mountedWeapon(gun())===WaylarkWeapon.inspection()'),false);
  assert.equal(run('Items.weapon(U.guns[1])===WaylarkWeapon.inspection()'),false);
});

test('each airframe desk layer isolates the matching loose Writ part',()=>{
  const {writ}=objects(),item=W.inspection();
  let start=0;
  for(const name of ['base','yoke','cradle','barrel']){
    const part=W[name](),end=start+part.p.length/9;
    assert.deepEqual([...writ.layers[name][0]],[start,end]);
    assert.equal(writ.layers[name].length,1);
    for(const [field,stride] of [['p',9],['c',9],['n',9],['e',3],['uv',6]]){
      const values=writ[field].slice(start*stride,end*stride);
      const expected=field==='p'?item.p.slice(start*stride,end*stride):part[field];
      assert.deepEqual([...values],[...expected]);
    }
    start=end;
  }
  assert.equal(start,writ.p.length/9);
});

test('the plate and every triangle of the live hull casting below the spindle survive',()=>{
  const shoe=run('playerMountPose(0,false,gun()).shoe');
  const standard=run('Items.mountBase()');
  for(const seat of [null,shoe]){
    const source=seat?.model()??standard,base=W.base(seat);
    assert.equal(base,W.base(seat));
    let j=0;
    for(let i=0;i<source.p.length;i+=9){
      // The stock shoe has twelve foot triangles, then the two concentric
      // spindle tiers. gunShoeCasting appends the exact clipped hull panels.
      if(i>=12*9&&i<standard.p.length)continue;
      for(const field of ['p','n','c'])same(source[field].slice(i,i+9),base[field].slice(j,j+9));
      j+=9;
    }
    assert.ok(j>=12*9);
  }
});

test('the loose turntable is round, with a separate narrower bearing and a textured deck adapter',()=>{
  const rim=W.base(),installed=W.base(null),yoke=W.yoke();
  assert.notEqual(rim,installed);
  const radii=(m,min,max)=>{
    const out=[];
    for(let i=0;i<m.p.length;i+=3){
      const [x,y,z]=m.p.slice(i,i+3);
      if(y>=min&&y<=max)out.push(Math.hypot(x,z));
    }
    return out;
  };
  const band=radii(rim,-.61,-.5);
  assert.ok(band.length>50&&Math.max(...band)<=.501&&Math.min(...band)>.47);
  const race=radii(yoke,-.389,-.36);
  assert.ok(race.length>=20&&race.every(r=>r>.32&&r<.34));
  assert.ok(Math.max(...radii(installed,-.6,-.5))>.8);
  for(let i=0;i<12*9;i+=9){
    if(Math.abs(installed.n[i+1])<.1)assert.ok(installed.uv[2*i/3]>=0);
  }
});

test('the front glass is recessed in its metal bezel and only a narrow pupil emits light',()=>{
  const {p,e,uv}=W.barrel();
  const glass=[];
  for(let i=0;i<e.length;i++){
    const [x,y,z]=p.slice(i*3,i*3+3),r=Math.hypot(x,y);
    if(e[i]>0)assert.ok(r<.012);
    if(z<1.88||r>.155||r<.015)continue;
    glass.push(z);
    near(uv[i*2]*1536,1262-418*x);
    near(uv[i*2+1]*1024,239-418*y);
  }
  assert.ok(glass.length>100);
  assert.ok(Math.max(...glass)-Math.min(...glass)>.03);
  assert.ok(Math.max(...glass)<1.96);
});

// The closest point on a projected triangle is on an edge unless the
// projection surrounds the origin. Include degenerate edge-on projections.
function clearance(a,b,c){
  const v=[a,b,c],area=[];
  let min=Infinity;
  for(let i=0;i<3;i++){
    const [x,y]=v[i],[u,w]=v[(i+1)%3],dx=u-x,dy=w-y;
    area.push(x*w-y*u);
    const t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(dx*dx+dy*dy||1)));
    min=Math.min(min,Math.hypot(x+t*dx,y+t*dy));
  }
  return area.every(a=>a>0)||area.every(a=>a<0)?0:min;
}

test('the complete telescope fits the open return bore through the full recoil stroke',()=>{
  const barrel=W.barrel(),receiver=W.cradle();
  const stroke=run("mountRecoil({mountShots:{'0':[simTime-.125,simTime-.125]}},'0')")/.36;
  let r=0,back=Infinity,tip=-Infinity,wall=Infinity;
  for(let i=0;i<barrel.p.length;i+=3){
    const [x,y,z]=barrel.p.slice(i,i+3);
    r=Math.max(r,Math.hypot(x,y));
    back=Math.min(back,z-stroke);tip=Math.max(tip,z);
    if(barrel.e[i/3]>0)assert.ok(z>1.9&&z<2&&Math.hypot(x,y)<.15);
  }
  near(tip,2);
  assert.ok(Math.max(...barrel.e)>.7);
  for(let i=0;i<receiver.p.length;i+=9){
    const abc=[0,3,6].map(k=>receiver.p.slice(i+k,i+k+3));
    if(abc.some(p=>p[2]>back))wall=Math.min(wall,clearance(...abc));
  }
  assert.ok(wall>r+.002&&wall<r+.01,`bore ${wall}, shroud ${r}`);
  assert.ok(tip-stroke>Math.max(...receiver.p.filter((_,i)=>i%3===2)));
});

test('the yoke traverses on the deck while the trunnion pitches and only the telescope recoils',()=>{
  const {run}=game();
  const W=run('WaylarkWeapon');
  run(`flight.direction=V.basis(.41,.17,-.31);flight.pos=[22,-31,17];
    flight.mountAim={0:{axis:V.unit([.28,.11,1])}}`);
  for(const count of [0,1,2]){
    run(`flight.mountShots={0:Array(${count}).fill(simTime-.125)}`);
    const pose=run('playerMountPose(0,false,gun())');
    const yaw=run(`(()=>{const {axis,socketBasis:b}=playerMountPose(0,false,gun());
      return equipmentAimBasis(V.unit(V.sub(axis,V.mul(b[1],V.dot(axis,b[1])))),b)})()`);
    const draws=run(`(()=>{
      const draws=[];
      visitPlayerEquipment(flight,{mesh:(key,build,pos,size,basis)=>{
        if(key.startsWith('waylark-writ-')||key==='mounted-gun-0')draws.push({key,mesh:build(),pos,size,basis});
      }});
      return draws;
    })()`);
    const parts=[W.base(pose.shoe),W.fork(),W.cradle(),W.barrel()];
    assert.equal(draws.length,4);
    assert.equal(draws[0].key,'waylark-writ-'+(pose.shoe?.key||'base'));
    assert.equal(draws[3].key,'mounted-gun-0');
    assert.equal(new Set(draws.map(d=>d.key)).size,4);
    draws.forEach(({mesh,pos,size,basis},i)=>{
      assert.equal(mesh,parts[i]);
      same(pos,i===3?pose.center:pose.anchor);
      near(size,.36);
      basis.forEach((v,k)=>same(v,[pose.socketBasis,yaw,pose.basis,pose.basis][i][k]));
    });
    const tip=draws[3];
    same(tip.pos.map((v,i)=>v+tip.size*2*tip.basis[2][i]),pose.muzzle);
    near(Math.hypot(...sub(pose.center,pose.anchor)),[0,.22,.35][count]);
  }
});

test('player transfer keeps the Writ and another installed gun and stock mounts use distinct keys',()=>{
  const {run}=game();
  const [player,stock]=run(`(()=>{
    p.ship=7;p.mounts=[0,1];const player=[],stock=[];
    visitPlayerEquipment(flight,{mesh:k=>player.push(k)});
    renderArticulatedWeapon(0,[0,0,0],[0,0,1],[0,0,0],V.basis(),false,{mesh:k=>stock.push(k)});
    return [player,stock];
  })()`);
  assert.ok(player.includes('mounted-gun-1'));
  assert.equal(player.filter(k=>k==='waylark-writ-cradle').length,1);
  assert.equal(player.filter(k=>k==='mounted-gun-0').length,1);
  assert.equal(stock.length,3);
  assert.ok(!stock.includes('mounted-gun-0'));
  assert.ok(stock.includes('mounted-gun-0-standard'));
});

test('measured wing, raised engine flanks and center pad clear both moving parts through recoil',()=>{
  const {run}=game();
  const check=run(`(()=>{
    const hull=shipMesh(0),scale=pilotHullScale;
    const probes=[WaylarkWeapon.cradle(),WaylarkWeapon.barrel()].map(({p})=>{
      const unique=new Map();
      for(let i=0;i<p.length;i+=3)unique.set(p.slice(i,i+3).join(','),p.slice(i,i+3));
      return [...unique.values()];
    });
    flight.pos=[0,0,0];flight.direction=V.basis();
    return (slot,axis,shots)=>{
      flight.mountAim={[slot]:{axis}};
      flight.mountShots={[slot]:Array(shots).fill(simTime-.125)};
      const pose=playerMountPose(slot,false,gun());
      let gap=Infinity,count=0;
      probes.forEach((vertices,k)=>{
        for(const point of vertices){
          const [x,y,z]=mountToWorld(point,k?pose.center:pose.anchor,pose.basis,.36);
          const hit=meshContact(hull,[x/scale,2,z/scale],[0,-1,0],4);
          if(!hit)continue;
          gap=Math.min(gap,y-(2-hit.distance)*scale);count++;
        }
      });
      return {gap,count,lift:pose.lift};
    };
  })()`);
  const max=Math.sqrt(.75);
  for(const [slot,x,y] of [[0,0,-max],[0,0,max],[0,0,-.37],[0,0,.41],[0,.38,-.47],
      [0,max,0],[0,.75,-.4],[1,-max,0],[1,-.75,-.4],[2,0,-max],[2,.47,.4]]){
    const axis=[x,y,Math.sqrt(1-x*x-y*y)];
    for(const shots of [0,2]){
      const {gap,count,lift}=check(slot,axis,shots);
      assert.ok(count>500&&gap>=.0099,`socket ${slot} axis ${axis} shots ${shots}: ${gap} m`);
      assert.ok(lift>0&&lift<.6);
      near(lift,W.lift(axis,slot));
    }
  }
  for(const y of [-.11,0,.11])near(W.lift([0,y,Math.sqrt(1-y*y)]),0);
  near(W.lift([-max,0,.5],0),0);
  near(W.lift([max,0,.5],1),0);
});

test('the six raised draws share the original seat, overlap successive sleeves, and keep the live muzzle',()=>{
  const {run}=game();
  const draw=run(`(pitch,shots)=>{
    flight.pos=[34,-12,6];flight.direction=V.basis(.39,.1,.51);
    const yaw=.23;
    flight.mountAim={0:{axis:[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)]}};
    flight.mountShots={0:Array(shots).fill(simTime-.125)};
    const seat=playerSocket(0,false),pose=playerMountPose(0,false,gun()),parts=[];
    visitPlayerEquipment(flight,{mesh:(key,build,pos,size,basis)=>{
      if(!key.startsWith('waylark-writ-')&&key!=='mounted-gun-0')return;
      const mesh=build(),ys=mesh.p.filter((_,i)=>i%3===1);
      const height=V.dot(V.sub(pos,seat.anchor),seat.basis[1]);
      parts.push({key,mesh,pos,basis,lo:height+size*Math.min(...ys),hi:height+size*Math.max(...ys)});
    }});
    return {seat,pose,parts};
  }`);
  const cache=new Map();
  for(const pitch of [-1,-.99,-.62,-.26,.9]){
    for(const shots of [0,1,2]){
      const {seat,pose,parts}=draw(pitch,shots);
      assert.equal(parts.length,6);
      for(const p of parts){
        if(cache.has(p.key))assert.equal(cache.get(p.key),p.mesh);
        else cache.set(p.key,p.mesh);
      }
      const [base,stack,slide,yoke,cradle,telescope]=parts;
      same(base.pos,seat.anchor);same(stack.pos,seat.anchor);
      same(slide.pos,pose.anchor);same(yoke.pos,pose.anchor);same(cradle.pos,pose.anchor);
      same(telescope.pos,pose.center);
      same(telescope.pos.map((v,i)=>v+.72*telescope.basis[2][i]),pose.muzzle);
      same(pose.anchor.map((v,i)=>v-pose.lift*seat.basis[1][i]),seat.anchor);
      base.basis.forEach((v,i)=>same(v,seat.basis[i]));
      for(const part of [stack,slide])part.basis.forEach((v,i)=>same(v,yoke.basis[i]));
      same(yoke.basis[0],cradle.basis[0]);
      same(yoke.basis[1],seat.basis[1]);
      assert.ok(stack.lo<base.hi&&slide.lo<stack.hi&&yoke.lo<slide.hi);
      assert.ok(base.hi<stack.hi&&stack.hi<slide.hi);
      const stages=stack.mesh.e.length/slide.mesh.e.length;
      assert.ok(Number.isInteger(stages));
      const bounds=[base.hi];
      for(let i=0;i<stages;i++){
        const stride=slide.mesh.p.length;
        const ys=stack.mesh.p.slice(i*stride,(i+1)*stride).filter((_,j)=>j%3===1);
        assert.ok(.36*Math.min(...ys)<bounds.at(-1)-.007);
        bounds.push(.36*Math.max(...ys));
      }
      near(bounds.at(-1),stack.hi);
    }
  }
  assert.equal(draw(0,0).parts.length,4);
  const partial=draw(-.17,0).parts;
  assert.equal(partial.length,5);
  assert.ok(partial[1].lo<partial[0].hi&&partial[2].lo<partial[1].hi);
});

test('the installed fork and every sleeve straddle the entire pitch and recoil path',()=>{
  // Pitch and recoil preserve lateral position in the yaw frame. Bounding
  // whole triangles in X therefore checks intermediate poses as well.
  const width=Math.max(...[W.cradle(),W.barrel()].flatMap(m=>m.p.filter((_,i)=>i%3===0).map(Math.abs)));
  const origin=[0,0,0],basis=[[1,0,0],[0,1,0],[0,0,1]],supports=[];
  W.draw({mesh:(key,build)=>{
    if(/stack|slide|yoke/.test(key))supports.push(build());
  }},origin,origin,basis,basis,basis,null,.58);
  assert.equal(supports.length,3);
  for(const m of supports){
    for(let i=0;i<m.p.length;i+=9){
      const sign=Math.sign(m.p[i]);
      for(const j of [i,i+3,i+6]){
        const lateral=sign*m.p[j];
        if(m===W.fork()&&lateral<width+.001){
          // The trunnion pins alone engage the receiver at the pivot.
          assert.ok(lateral>=.298&&Math.hypot(m.p[j+1],m.p[j+2])<=.162);
        }else assert.ok(lateral>=width+.001);
      }
    }
  }
});

test('the pitch envelope clears the fixed plate, raised rim and bolts continuously through sleeve changes',()=>{
  // Work in yaw coordinates and conservatively enclose the seat in four
  // cylinders. Include the edges at both recoil stops and the longitudinal
  // travel of every vertex, which bound each triangle's swept prism.
  const solids=[[.817,-.41],[.766,-.402],[.72,-.397],[.5,-.393]];
  const base=W.base(null);
  for(let i=0;i<base.p.length;i+=9){
    assert.ok(solids.some(([r,h])=>[i,i+3,i+6].every(j=>
      Math.hypot(base.p[j],base.p[j+2])<=r+1e-9&&base.p[j+1]<=h+1e-9)));
  }
  const edges=new Map();
  for(const m of [W.cradle(),W.barrel()])for(let i=0;i<m.p.length;i+=9){
    for(let j=0;j<3;j++){
      const a=i+j*3,b=i+((j+1)%3)*3;
      const points=[m.p[a+1],m.p[a+2],m.p[b+1],m.p[b+2]];
      edges.set(points.join(','),points);
      if(m===W.barrel()){
        const [y,z,v,w]=points,kick=.35/.36;
        for(const e of [[y,z-kick,v,w-kick],[y,z,y,z-kick]])edges.set(e.join(','),e);
      }
    }
  }
  let previous=0;
  for(let degrees=-60;degrees<=60;degrees++){
    const s=Math.sin(degrees*Math.PI/180),c=Math.cos(degrees*Math.PI/180);
    const h=W.lift([0,s,c]);
    if(degrees>-60)assert.ok(Math.abs(h-previous)<.025);
    previous=h;
    const min=solids.map(()=>Infinity);
    for(const [y,z,v,w] of edges.values()){
      const A=y*c+z*s,B=v*c+w*s,P=z*c-y*s,Q=w*c-v*s;
      for(let i=0;i<solids.length;i++){
        const r=solids[i][0];
        if(Math.abs(P)<=r)min[i]=Math.min(min[i],A);
        for(const bound of [-r,r]){
          const t=(bound-P)/(Q-P);
          if(t>0&&t<1)min[i]=Math.min(min[i],A+t*(B-A));
        }
      }
    }
    min.forEach((y,i)=>assert.ok(h+.36*y>.36*solids[i][1],`pitch ${degrees}, level ${i}`));
  }
});
