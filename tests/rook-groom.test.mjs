import test from 'node:test';
import assert from 'node:assert/strict';
import {shapeCurls,protectHairline,toneLocks,wisps} from '../scripts/play/rook-groom.mjs';

function haircut(){
 const p=Float64Array.from([1,2,3,4,5,6,7,8,9,94,136,-16,96,136,-16,94,138,-16],x=>x/836);
 const n=Float64Array.from(p,(_,i)=>i%3===0?1:0);
 const m={p,n,e:[0,0,0,-10,-10,-10],c:Array(18).fill(.5),
  uv:Array(12).fill(-1),panelUV:new Float64Array(18)};
 return {obj:{m},scale:[.836,.836,.836],pos:[-.005,1.484,.016],basis:[[1,0,0],[0,1,0],[0,0,1]]};
}

test('the local curl fit keeps all pre-hair data fixed and normalizes the moved surface',()=>{
 const head=haircut(),m=head.obj.m,source=structuredClone(m);
 shapeCurls(head);
 assert.deepEqual(m,source);
 const after=head.obj.m;
 assert.deepEqual(after.p.slice(0,9),m.p.slice(0,9));
 assert.deepEqual(after.n.slice(0,9),m.n.slice(0,9));
 assert.equal(after.p.length,m.p.length);
 assert.ok((after.p[9]-m.p[9])*836>1);
 for(let i=9;i<after.n.length;i+=3)
  assert.ok(Math.abs(Math.hypot(...after.n.slice(i,i+3))-1)<1e-10);
 after.e.fill(0);
 assert.throws(()=>shapeCurls(head),/hair run/);
});

test('the six hair observations skip paper, the face, exposed ears and collar',()=>{
 const pixels=new Uint8ClampedArray(1536*1024*4);
 for(let i=0;i<pixels.length;i+=4)pixels[i]=96;
 const frames=Array.from({length:6},()=>({error:new Float32Array(512*512*3).fill(-3)}));
 const value=(i,x,y)=>frames[i].error[3*(512*y+x)];
 pixels[4*(1536*55+280)+2]=89;
 protectHairline(frames,{pixels,w:1536,h:1024});
 assert.equal(Math.abs(value(0,280,55)),0);
 assert.equal(Math.abs(value(0,285,105)),0);
 assert.equal(Math.abs(value(2,260,222)),0);
 assert.equal(Math.abs(value(4,252,225)),0);
 assert.equal(Math.abs(value(3,258,318)),0);
 for(let i=0;i<6;i++)assert.equal(value(i,258,40),-3);
 assert.equal(pixels[4*(1536*55+280)+2],89);
});

test('a lock samples its own rotated texture island and ignores a nearer occluder',()=>{
 const head=haircut(),{panelUV}=head.obj.m;
 const w=10,h=2060,pixels=new Uint8ClampedArray(w*h*4).fill(100);
 panelUV.set([[4,2053],[2,2051],[5,2051]].flatMap(([x,y])=>[(x+.5)/w,(y+.5)/h,.96]),9);
 const frame={sin:1,cos:0,scale:1,cx:256,cy:1620,
  depth:new Float32Array(1024*1024).fill(1/7.8),error:new Float32Array(512*512*3).fill(-10)};
 assert.equal(toneLocks(head,{w,h,pixels},[frame]),0);
 frame.depth.fill(1/7.91);
 assert.ok(toneLocks(head,{w,h,pixels},[frame])>0);
 const at=4*(2051*w+3);
 assert.ok(pixels[at]<100);
 assert.equal(pixels[at+3],100);
 assert.equal(pixels[at-8],100);
 panelUV.fill(0);
 assert.throws(()=>toneLocks(head,{w,h,pixels},[frame]),/hair patch/);
});

test('fine fibres have repeatable position, area and outward winding without touching earlier vertices',()=>{
 const head=haircut(),other=haircut(),old=head.obj.m;
 const triangles=wisps(head);
 assert.ok(triangles>0);
 assert.equal(wisps(other),triangles);
 const m=head.obj.m;
 assert.deepEqual(m,other.obj.m);
 assert.equal(m.p.length,old.p.length+triangles*9);
 assert.equal(m.n.length,m.p.length);
 assert.equal(m.c.length,m.p.length);
 assert.equal(m.panelUV.length,m.p.length);
 assert.equal(m.e.length*3,m.p.length);
 assert.equal(m.uv.length*3,m.p.length*2);
 for(const key of Object.keys(old))assert.deepEqual(m[key].slice(0,old[key].length),old[key]);
 for(let i=old.p.length;i<m.p.length;i+=9){
  const edge=k=>[0,1,2].map(j=>836*(m.p[i+j+k]-m.p[i+j]));
  const u=edge(3),v=edge(6);
  const cross=u.map((_,j)=>u[(j+1)%3]*v[(j+2)%3]-u[(j+2)%3]*v[(j+1)%3]);
  assert.ok(Math.hypot(...cross)>.001);
  assert.ok(cross.reduce((s,q,j)=>s+q*(m.n[i+j]+m.n[i+j+3]+m.n[i+j+6]),0)>0);
 }
});
