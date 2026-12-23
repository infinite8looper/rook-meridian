import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Amber Rest has one closed survey mesh with a mapped, finite mineral surface',()=>{
 const {run}=game();
 const rock=run('Landmarks.amberRock()');
 assert.ok(rock.amberStone&&rock.canvasDepth);
 assert.ok(existsSync(new URL('../assets/'+rock.surfaceAtlas,import.meta.url)));
 assert.equal(rock.n.length,rock.p.length);
 assert.equal(rock.uv.length,rock.p.length*2/3);
 assert.ok(rock.uv.every(Number.isFinite));
 // Quantize only below a millimetre to merge the two UV seam copies.
 const edges=new Map(),vertex=i=>rock.p.slice(i,i+3).map(x=>Math.round(x*10000)).join(',');
 for(let i=0;i<rock.p.length;i+=3){
  assert.ok(Math.hypot(...rock.p.slice(i,i+3))<=242);
  assert.ok(Math.abs(Math.hypot(...rock.n.slice(i,i+3))-1)<1e-5);
  const a=vertex(i),b=vertex(i%9===6?i-6:i+3);
  assert.notEqual(a,b);
  const key=a<b?a+'|'+b:b+'|'+a;
  edges.set(key,(edges.get(key)||0)+1);
 }
 assert.ok([...edges.values()].every(n=>n===2));
});

test('Amber Rest gallery feet touch stone, windows face space and the lock is clear',()=>{
 const {run}=game();
 const report=JSON.parse(run(`
const works=Landmarks.amberPrintWorks(),rock=Landmarks.amberRock(),foots=[],sill=[],eyes=[];
function blocked(body,from,to){
 const axis=V.sub(to,from);
 return orientedMeshContact(body,[0,0,0],V.basis(0,0,0),1,from,V.unit(axis),V.len(axis))?.distance;
}
for(const side of [-1,1]){
 for(const z of [-169,-147]){
   for(const x of [14,39]){
    const start=[side*14,x===14?-15:-16,z],end=[side*x,x===14?-46:-38,z+(x===14?22:31)];
    if(!blocked(rock,start,end))foots.push({start,end});
   }
 }
 if(!blocked(rock,[side*23,-3,-163],[side*23,-45,-138]))foots.push({post:side});
 for(let i=0;i<3;i++){
  const x=side*(40+i*20),y=4+i*7,face=-168+i*10;
  for(let j=-4;j<=4;j++){
   const u=x+j*2.18;
   for(const h of [-.62,1.25,2.3]){
    const stone=blocked(rock,[u,y+h,-240],[u,y+h,face]);
    if(stone)eyes.push([side,i,j,h,stone]);
   }
  }
  for(const j of [-1,1]){
   const u=x+j*10.53;
   const start=[u,y-6.25,face+3],end=[u,y-48,face+45];
   if(!blocked(rock,start,end))foots.push({start,end});
  }
 }
}
for(let x=-18;x<=18;x+=.4)for(let y=-10.6;y<=10.6;y+=.4){
 if(Math.abs(x)+Math.abs(y)>25)continue;
 if(blocked(works,[x,y,-201],[x,y,-90]))sill.push([x,y]);
}
JSON.stringify({foots,sill,eyes})
`));
 assert.deepEqual(report,{foots:[],sill:[],eyes:[]});
});
