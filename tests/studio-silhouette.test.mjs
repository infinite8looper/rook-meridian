import {test} from 'node:test';
import assert from 'node:assert/strict';
import {silhouetteReport,meetsReviewTarget} from '../scripts/play/studio-silhouette.mjs';
import {pixelReport} from '../scripts/play/compare-reference.mjs';
import {fitNeutralRook} from '../scripts/play/rook-neutral-shape.mjs';

test('silhouettes compare the same native crop without credit for empty background',()=>{
 const row=pattern=>Uint8Array.from([...pattern].flatMap(c=>c==='x'?[51,33,18,255]:[111,108,108,255]));
 const art=row('xxxxx.....'+'xx.xxxx...'),model=row('..xxxx..');
 const spans=[];
 assert.deepEqual(silhouetteReport(art,10,[2,1,8,1],model,spans),
  {shared:3,missing:1,extra:1,iou:.6});
 assert.deepEqual(spans,[[[1,5],[2,6]]]);
 const empty=row('........');
 assert.equal(meetsReviewTarget({pixels:8,differentPixels:0,silhouette:silhouetteReport(empty,8,[0,0,8,1],empty)}),false);
});

test('99.5 percent requires both foreground overlap and exact RGBA for each view',()=>{
 const art=Buffer.alloc(4*200,90),frame=Buffer.from(art);
 const check=(missing=1,extra=0)=>meetsReviewTarget({...pixelReport(art,200,[0,0,200,1],frame),
   silhouette:{shared:199,missing,extra}});
 frame[3]++;
 assert.ok(check());
 assert.ok(!check(1,1));
 frame[4]++;
 assert.ok(!check(0));
 assert.ok(!meetsReviewTarget({pixels:19999,differentPixels:100}));
});

test('the neutral fit changes mesh coordinates, keeps UVs fixed and transforms normals',()=>{
 const m={p:[.04,.145,.108,-.04,.145,.108,0,.087,.15],e:[0,0,0],
  n:[0,0,1,0,0,1,0,0,1],panelUV:[.1,.1,1,.2,.1,1,.3,.3,1]};
 const draw={key:'arrival head rook booth',basis:[[1,0,0],[0,1,0],[0,0,1]],
  pos:[0,1.503,0],scale:[.836,.836,.836],obj:{m}};
 fitNeutralRook([draw]);
 const fitted=draw.obj.m;
 assert.ok(fitted.p[0]<m.p[0]&&fitted.p[0]>0);
 assert.ok(Math.abs(fitted.p[0]+fitted.p[3])<1e-10);
 assert.equal(fitted.panelUV,m.panelUV);
 assert.equal(m.p[0],.04);
 for(let i=0;i<9;i+=3)assert.ok(Math.abs(Math.hypot(...fitted.n.slice(i,i+3))-1)<1e-8);
});
