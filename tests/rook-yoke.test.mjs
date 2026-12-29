import test from 'node:test';
import assert from 'node:assert/strict';
import {tailorYoke} from '../scripts/play/rook-yoke.mjs';

const swatch=(w,h)=>({w,h,pixels:new Uint8ClampedArray(w*h*4).fill(132)});
const mesh=(key,p)=>({key,pos:[0,0,0],scale:[1,1,1],basis:[[1,0,0],[0,1,0],[0,0,1]],
 obj:{m:{p,n:p.map((_,i)=>Number(i%3===1)),e:Array(p.length/3).fill(0),panelUV:p.map(()=>.5)}}});
function shell(){
 const p=[];
 for(let j=0;j<18;j++){
  const pt=(x,i)=>[x,1.25+.15*Math.sin(i*Math.PI/18),-.01+.135*Math.cos(i*Math.PI/18)];
  const a=pt(-.24,j),b=pt(.24,j),c=pt(.24,j+1),d=pt(-.24,j+1);
  p.push(...a,...b,...c,...c,...d,...a);
 }
 const d=mesh('arrival uniform',p);
 d.obj.m.swatch='coat';
 return d;
}

test('The fitted yoke encloses its lining, preserves the head and rejoins each sleeve texture',()=>{
 const atlas=swatch(4096,16),face=swatch(1536,1024),rear=swatch(1086,1448);
 const head=mesh('arrival head rook',[0,1.51,0,.03,1.52,0,.03,1.55,.03]);
 const saved=structuredClone(head),uniform=shell();
 const sleeve=mesh('arrival sleeve rook1 booth',Array(85*48*6+3).fill([.18,1.27,0]).flat());
 const arm=sleeve.obj.m;
 arm.swatch='coat';arm.e.fill(-12,0,85*48*6);
 const draws=[head,uniform,sleeve,mesh('standing folded leather',[])];
 for(let j=0;j<face.pixels.length;j+=4)face.pixels[j]=(j/4)%231;
 for(let j=0;j<rear.pixels.length;j+=4)rear.pixels[j]=(j/4)%247;
 assert.throws(()=>tailorYoke([head],atlas,face,rear),/settled Rook/);
 tailorYoke(draws,atlas,face,rear);
 assert.deepEqual(head,saved);
 assert.ok(Math.abs(uniform.obj.m.panelUV[1]*atlas.h-8)<1e-10);
 assert.ok(atlas.pixels.subarray(0,4096*16*4).every(c=>c===132));
 const uv=sleeve.obj.m.panelUV;
 const texel=j=>{
  const x=Math.floor(uv[j]*atlas.w),y=Math.floor(uv[j+1]*atlas.h),at=(y*atlas.w+x)*4;
  assert.equal(atlas.pixels[at+3],255);
  return atlas.pixels.slice(at,at+3);
 };
 for(let i=0;i<85;i++){
  const start=i*48*18;
  assert.deepEqual(texel(start),texel(start+47*18+15));
  assert.deepEqual(texel(start+3),texel(start+47*18+6));
 }
 const {p,n,panelUV}=draws.at(-1).obj.m,edges=new Map();
 assert.ok(p.length>90000&&p.length%9===0);
 assert.ok([p,n,panelUV].every(a=>a.length===p.length&&a.every(Number.isFinite)));
 for(let i=0;i<p.length;i+=9){
  const [a,b,c]=[i,i+3,i+6].map(j=>p.slice(j,j+3));
  const u=b.map((v,j)=>v-a[j]),v=c.map((x,j)=>x-a[j]);
  let dot=0;
  for(let j=0;j<3;j++){
   const s=(j+1)%3,t=(j+2)%3;
   dot+=(u[s]*v[t]-u[t]*v[s])*(n[i+j]+n[i+j+3]+n[i+j+6]);
  }
  assert.ok(dot>0);
  for(const [from,to] of [[a,b],[b,c],[c,a]]){
   const pair=[String(from),String(to)],delta=pair[0]<pair[1]?1:-1;
   const key=pair.sort().join('/');
   if(edges.has(key)){assert.equal(edges.get(key),-delta);edges.set(key,0)}
   else edges.set(key,delta);
  }
 }
 assert.ok([...edges.values()].every(v=>v===0));
 assert.throws(()=>tailorYoke(draws,atlas,face,rear),/settled Rook/);
});
