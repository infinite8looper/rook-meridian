import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('booth detail stays on the garment through near clipping and respects masked hardware',()=>{
 const run=game();
 assert.ok(run(`(()=>{
  const basis=[[1,0,0],[0,1,0],[0,0,1]];
  const m={p:[-.09,.07,.08,.75,.2,1,.24,-.75,.9],n:[0,0,-1,0,0,-1,0,0,-1],
   c:Array(9).fill(.18),e:[-5,-5,-5]};
  const tile=[{w:2,h:2,pixels:Uint8ClampedArray.from({length:16},(_,i)=>i%4===0?220:0)}];
  Art.image=path=>path;
  const render=(weight,lit=1,tex=tile)=>{
   const r=Object.assign(Object.create(DeckRaster.prototype),{width:73,height:41,sx:32,sy:23,
    texture:path=>path==='art/hearth-bar.webp'?tex:null,
    vertices:Array.from({length:3},()=>new Float64Array(9)),
    frame:{data:new Uint8ClampedArray(73*41*4)},depth:new Float32Array(73*41)});
   m.panelUV=[.2,.2,weight,.9,.1,weight,.7,.8,weight];
   r.mesh({obj:{m},mode:11,basis,scale:[1,1,1],pos:[0,0,0]}, {basis,eye:[0,0,0],boothLight:lit});
   return r;
  };
  const base=render(1,0),paint=render(1);
  if(![render(0),render(1,1,null)].every(r=>r.frame.data.every((x,i)=>x===base.frame.data[i])))return false;
  if(!base.depth.every((z,i)=>z===paint.depth[i])||base.depth.filter(x=>x>0).length<40)return false;
  return paint.depth.every((z,i)=>z?paint.frame.data[4*i]>paint.frame.data[4*i+1]+70:!paint.frame.data[4*i+3]);
 })()`));
});

test('the cloth can leave the oak edge without retaining a flattened wrist',()=>{
 const run=game();
 assert.ok(run(`(()=>{
   const m={p:[-.08,-.008,0,0,-.008,0,.1,.045,0],n:[0,-1,0,0,-1,0,0,1,0]};
   const plane=[0,1,0,0],edge=[1,0,0,0];
   const flat=deckCuffContact(m,plane,edge);
   if(Math.abs(flat.p[4]-.0002)>1e-6||Math.abs(flat.p[1]+.008)>1e-6||m.p[4]!==-.008)return false;
   const up=deckCuffContact(m,[0,1,0,-.10],edge,flat);
   return up===flat&&up.p.every((v,i)=>v===Math.fround(m.p[i]))&&up.n.every((v,i)=>v===m.n[i]);
 })()`));
});

test('a turned ear stays opaque when its first smoothed normal faces away',()=>{
 const run=game();
 assert.ok(run(`(()=>{
  const basis=[[1,0,0],[0,1,0],[0,0,1]];
  const m={boothPortrait:1,p:[-.4,-.5,1,.06,.63,1,.55,-.33,1],
   n:[0,0,1,0,0,-1,0,0,-1],uv:[0,0,0,0,0,0],c:Array(9).fill(.44),e:[0,0,0]};
  const r=Object.assign(Object.create(DeckRaster.prototype),{width:41,height:41,sx:28,sy:28,
   texture:()=>null,vertices:Array.from({length:3},()=>new Float64Array(9)),
   frame:{data:new Uint8ClampedArray(41*41*4)},depth:new Float32Array(41*41)});
  const camera={eye:[0,0,0],basis,boothLight:1,workLamps:[[0,0,0],[1,1,0],[1,0,0,1]]};
  return [false,true].every(counter=>{
   r.depth.fill(0);r.frame.data.fill(0);
   m.boothPortrait=counter?0:1;m.counterPortrait=counter;
   camera.boothLight=counter?0:1;
   r.mesh({obj:{m},mode:24,basis,scale:[1,1,1],pos:[0,0,0]},camera);
   return r.frame.data[(20*41+20)*4+3]===255;
  });
 })()`));
});

test('the moving booth eyes and dental arches keep their own materials in software',()=>{
 const run=game();
 assert.ok(run(`(()=>{
  for(const role of ['rook','kade']){
   const m=Landmarks.boothHead(role),fit=canvasBoothPortrait(m);
   if(canvasBoothPortrait(m)!==fit||fit.length!==m.p.length)return false;
   let eye=0,mouth=0,hair=0,face=0;
   for(let j=0;j<m.e.length;j++){
    const w=fit[3*j+2];
    if(!(w>=0&&w<=1))return false;
    if(boothEyeUV(m.uv,2*j)){eye++;if(w)return false}
    else if(m.e[j]===-7){mouth++;if(w)return false}
    else if(w>.5){if(m.e[j]===-10)hair++;else face++}
   }
   if(!eye||!mouth||!hair||!face)return false;
   const y=boothEyeHeight[role],x=role==='rook'?.042:.040;
   const p=new Uint8ClampedArray(12);
   // The conversation controller limits yaw to 0.42 radians. Both
   // directions must move the dark pupil to the corresponding arc.
   for(const yaw of [-.42,.42]){
     const travel=(role==='rook'?.014:.016)*Math.sin(yaw);
     for(let i=0;i<3;i++)boothEyePixel(p,4*i,m.boothPortrait,x+(i===2?travel:0),y,[i?yaw:0,0]);
     if(p[0]>=p[4]||p[0]!==p[8]||p[3]!==255)return false;
   }
  }
  return true;
 })()`));
});

test('booth skin matches the software fit in the WebGL buffer without painting the mouth interior',()=>{
 const run=game();
 const counts=run(`['rook','kade'].map(role=>{
   const m=Landmarks.boothHead(role);
   let data;
   const gl={createBuffer:()=>({}),bindBuffer(){},bufferData(target,vertices){data=vertices}};
   const r=Object.assign(Object.create(SpaceRenderer.prototype),{gl,cache:new Map()});
   const stride=r.prepareMesh(role,m).stride/4;
   const fit=canvasBoothPortrait(m);
   let skin=0,inner=0;
   for(let i=0;i<m.e.length;i++){
     const j=3*i,at=i*stride,u=m.uv[2*i],v=m.uv[2*i+1];
     const mapped=m.e[i]>-6.5&&u>=0;
     const expected=mapped?fit:m.c;
     for(let k=0;k<3;k++)if(data[at+6+k]!==Math.fround(expected[j+k]))throw Error(role+' vertex '+i);
     if(mapped&&u>.819&&v>.70&&v<.90){
       if(fit[j+2]!==0)throw Error(role+' mouth '+i);
       inner++;
     }
     if(mapped&&fit[j+2]>.6)skin++;
   }
   return {role,skin,inner};
 })`);
 for(const {role,skin,inner} of counts)assert.ok(skin&&inner,role+' skin '+skin+' interior '+inner);
});

test('both cheek joins heal without changing the atlas edges or transparency',()=>{
 const run=game();
 assert.ok(run(`(()=>{
   const pixels=new Uint8ClampedArray(1024*1024*4).fill(125);
   const joins=[396,627].map(y=>4*(620+y*1024));
   for(const i of joins)pixels[i]=0;
   const copy=pixels.slice();
   Art.blendKadeCheeks(pixels);
   Art.blendKadeCheeks(copy);
   for(const i of joins)if(Math.abs(pixels[i]-125)>12||pixels[i]!==copy[i])return false;
   for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){
     const j=4*(x+y*1024),row=Math.min(y,1023-y);
     if(pixels[j+3]!==125)return false;
     if(x<=517||x>=740||row<=337||row>=449){
       for(let k=0;k<3;k++)if(pixels[j+k]!==125)return false;
     }
   }
   return true;
 })()`));
});

test('booth eyes shade the sclera in both corners while the pupils move',()=>{
 const run=game();
 const colors=run(`[1,2].map(role=>{
   const pilot=role===1,y=pilot?boothEyeHeight.rook:boothEyeHeight.kade;
   const eye=pilot?.042:.040;
   function sample(offset){
     const rgba=new Uint8ClampedArray(4);
     boothEyePixel(rgba,0,role,eye+offset,y,[0,0]);
     return rgba[0]+rgba[1]+rgba[2];
   }
   return [sample(-.016),sample(-.009),sample(0),sample(.009),sample(.016)];
 })`);
 for(const [left,inner,pupil,outer,right] of colors){
   assert.ok(inner>left&&outer>right);
   assert.ok(pupil<left&&pupil<right);
 }
});

test('freight enamel reuses one tile with a filtered value for every smaller footprint',()=>{
 const run=game();
 assert.ok(run(`(()=>{
  const stack=caseEnamel();
  if(stack!==caseEnamel()||stack.length!==9)return false;
  for(const [level,{w,h,pixels}] of stack.entries()){
   if(w!==(256>>level)||w!==h||pixels.length!==w*h*4)return false;
   if(level===0)continue;
   const prior=stack[level-1].pixels;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const at=(4*y*w+2*x)*4;
    const mean=(prior[at]+prior[at+4]+prior[at+8*w]+prior[at+8*w+4])/4;
    if(Math.abs(pixels[(y*w+x)*4]-mean)>.5)return false;
   }
  }
  return Math.abs(stack.at(-1).pixels[0]-120)<6;
 })()`));
});

test('the opaque metal loop matches the general lamp pass with zero lamp intensity',()=>{
 const run=game();
 assert.ok(run(`(()=>{
  const levels=[{w:7,h:5,pixels:Uint8ClampedArray.from({length:140},(_,i)=>i*43%256)}];
  const draw=workLights=>{
   const r=Object.assign(Object.create(DeckRaster.prototype),{width:73,height:41,sx:32,sy:23,workLights,
    frame:{data:new Uint8ClampedArray(73*41*4)},depth:new Float32Array(73*41)});
   const a=[-.8,.5,.5,-2.91,.7,.37,0,0,0],b=[1.3,.3,1,.32,-.8,1.03,0,0,0],c=[.3,-1.2,1.3,4.17,1.25,.8,0,0,0];
   r.triangle(a,b,c,[.36,.78,.81],0,levels,true);
   r.triangle(c,a,[1,.5,.72,.5,.58,.63,0,0,0],[.71,.3,.1],0,levels,true,null,false,1,false,0,[.92,.81,.75]);
   return r;
  };
  const a=draw(true),b=draw(false);
  return a.depth.some(v=>v>0)&&a.depth.every((v,i)=>b.depth[i]===v)&&a.frame.data.every((v,i)=>b.frame.data[i]===v);
 })()`));
});

test('broad hull plates match the general pass across moving overlaps, tinted metal and changing light',()=>{
 const run=game();
 assert.ok(run(`(()=>{
  const levels=[{w:23,h:19,pixels:Uint8ClampedArray.from({length:23*19*4},(_,i)=>(i>>2)%256)}];
  const make=workLights=>Object.assign(Object.create(DeckRaster.prototype),{
   width:173,height:102,sx:81,sy:76,workLights,
   frame:{data:new Uint8ClampedArray(173*102*4)},depth:new Float32Array(173*102)});
  const full=make(true),fast=make(false);
  for(let i=0;i<8;i++){
   const light=.31+i*.17,shift=i*.19;
   const a=[-.8+shift,.5,.5,-2.91,.7,light,0,0,0],b=[1.3,.3,1,.32,-.8,light,0,0,0],c=[.3,-1.2,1.3,4.17,1.25,light,0,0,0];
   for(const r of [fast,full]){
    if(i===4){r.frame.data=r.frame.data.slice();r.depth.fill(0)}
    r.triangle(a,b,c,[.36,.78,.81],0,levels,true,null,false,1,false,0,[.92,.81,.75]);
   }
   if(!fast.plate||!fast.depth.every((v,j)=>full.depth[j]===v)||!fast.frame.data.every((v,j)=>full.frame.data[j]===v))return false;
  }
  return true;
 })()`));
});

test('a depth-tested hull keeps the flight projection and clears its cropped image between draws',()=>{
 const run=game();
 const result=run(`(()=>{
  const calls=[],sky={canvas:{width:160,height:120},lens:[1,.75],ctx:{drawImage(_, ...args){calls.push(args)}}};
  const r=Object.assign(Object.create(DeckRaster.prototype),{
   width:80,height:60,frame:{data:new Uint8ClampedArray(80*60*4)},depth:new Float32Array(80*60),
   ctx:{putImageData(){},save(){},restore(){},fillRect(){calls.push(this.globalCompositeOperation)}},
   mesh(obj,cam,light){
    if(this.sx!==40||this.sy!==40||!light)throw Error('changed projection or key');
    const at=30*80+21;
    if(this.depth[at]||this.frame.data[at*4+3])throw Error('stale hull');
    this.depth[at]=.1;this.frame.data[at*4+3]=255;
   }
  });
  for(const x of [-5,-4.5,90])r.drawSolid(sky,{},[1,0,0],'#223344',12,[x,0,10]);
  r.drawSolid(sky,{},[1,0,0],null,Infinity,[0,0,0]);
  return JSON.stringify(calls);
 })()`);
 assert.deepEqual(JSON.parse(result),[
  'source-atop',[13,23,14,14,26,46,28,28],
  'source-atop',[15,23,14,14,30,46,28,28],
  [0,0,80,60,0,0,160,120]
 ]);
});

test('early actor coverage preserves slivers, shared edges and nearer samples',()=>{
 const run=game();
 const result=run(`(()=>{
  const r=Object.assign(Object.create(DeckRaster.prototype),{width:12,height:12,sx:6,sy:6,
   frame:{data:new Uint8ClampedArray(576)},depth:new Float32Array(144)});
  let seed=6,skipped=0,drawn=0;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const vertex=(x,y,z=1)=>[(x-6)*z/6,(6-y)*z/6,z,0,0,1];
  const check=(a,b,c,z)=>{
   r.depth.fill(z);r.frame.data.fill(0);
   const visible=deckSpanVisible(r,a,b,c);
   r.triangle(a,b,c,[1,1,1],0,null);
   if(!visible)skipped++;
   if(r.frame.data.some(Boolean)){
    if(!visible)throw Error('culled a painted sample');
    drawn++;
   }
  };
  check(vertex(.5,.5),vertex(.50001,10),vertex(.49999,10),0);
  check(vertex(-1,2.5),vertex(8,2.5),vertex(4,11.5),0);
  for(let i=0;i<1200;i++){
   const x=random()*16-2,y=random()*16-2;
   const point=()=>vertex(x+random()*4,y+random()*4,.18+random()*3);
   check(point(),point(),point(),i%2?random()*3:0);
  }
  return {skipped,drawn};
 })()`);
 assert.ok(result.skipped>300&&result.drawn>100);
});

test('a fixed room restores both color and depth before moving actors and glass',()=>{
 const run=game();
 run(`
  const raster=Object.assign(Object.create(DeckRaster.prototype),{
   width:2,height:1,frame:{data:new Uint8ClampedArray(8)},depth:new Float32Array(2),
   ctx:{putImageData(){}},mesh(f){
    visits.push(f.mode);
    if(f.mode===25){this.frame.data[0]++;return}
    const i=f.sample,z=1/f.proj.z;
    if(z>this.depth[i]){this.depth[i]=z;this.frame.data[4*i]=f.ink}
   }
  });
  const visits=[],draw=(mode,z,ink)=>({mode,proj:{z},ink,sample:0,obj:{m:{}},basis:V.basis(),scale:[1,1,1],pos:[0,0,z]});
  const wall=draw(27,2,22),actor=draw(24,1,44),glass=draw(25,.4,0);
  wall.deckLight={revision:1};wall.obj.m.uv=[0,0];wall.obj.m.surfaceAtlas='map';
  let atlas=null; Art.image=()=>atlas;
  const cam={fixedRoomCount:1,eye:[0,0,0],basis:V.basis(),workLamps:[[0,1,0,1]]};
  const view={cam,canvas:{},ctx:{drawImage(){}},lens:[1,1]};
  function repaint(){
   visits.length=0;
   raster.draw({...view,faces:[wall,actor,glass]});
   return [visits.join(','),raster.frame.data[0],raster.frame.data[4],...raster.depth].join('/');
  }
 `);
 assert.equal(run('repaint()'),'27,24,25/45/0/1/0');
 assert.equal(run('actor.sample=1;repaint()'),'24,25/23/44/0.5/1');
 assert.equal(run('actor.sample=0;actor.proj.z=4;repaint()'),'24,25/23/0/0.5/0');
 for(const change of ['atlas={}','wall.deckLight.revision++','cam.workLamps[0][3]=0','wall.basis=V.basis(.2)',
  'wall.obj.m={}','cam.eye[0]=1','view.lens[1]=.5','wall.pos[0]=7']){
  assert.equal(run(change+';repaint()'),'27,24,25/23/0/0.5/0',change);
  assert.equal(run('repaint()'),'24,25/23/0/0.5/0');
 }
 assert.equal(run('delete cam.fixedRoomCount;repaint();raster.roomFrame'),null);
 assert.equal(run('cam.fixedRoomCount=1;repaint()'),'27,24,25/23/0/0.5/0');
});
