import {test} from 'node:test';
import assert from 'node:assert/strict';
import {silhouetteReport,meetsReviewTarget} from '../scripts/play/studio-silhouette.mjs';
import {pixelReport} from '../scripts/play/compare-reference.mjs';
import {fitNeutralRook} from '../scripts/play/rook-neutral-shape.mjs';

test('interior color excludes background and unmatched edges, with the crop offset applied',()=>{
 const sheet=Uint8Array.from([100,25,25,25,25,100,100].flatMap(x=>[x,x,x,255]));
 const frame=sheet.slice(4,24),subject={};
 frame[4]+=3;
 frame[11]=254;
 frame[16]=0;
 const coverage=new Uint8Array([128,255,255,127,255]);
 const shape=silhouetteReport(sheet,7,[1,0,5,1],frame,null,coverage,subject);
 assert.deepEqual(subject,{pixels:3,exact:1,meanAbsoluteRGB:1/3});
 assert.deepEqual(shape,{shared:3,extra:1,missing:1,iou:.6});
 silhouetteReport(sheet,7,[1,0,5,1],frame,null,coverage.fill(0),subject);
 assert.deepEqual(subject,{pixels:0,exact:0,meanAbsoluteRGB:null});
});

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

test('actual coverage is independent of studio paper, including single pixels and gaps',()=>{
 const art=Buffer.from([31,30,20,255,31,30,20,255,31,30,20,255,110,110,110,255,110,110,110,255]);
 const gray=Buffer.from(Array(5).fill([111,108,108,255]).flat());
 const rows=[];
 const coverage=Buffer.from([255,127,128,0,192]);
 const shape=silhouetteReport(art,5,[0,0,5,1],gray,rows,coverage);
 assert.deepEqual(shape,{shared:2,extra:1,missing:1,iou:.5});
 assert.deepEqual(rows,[[[0,3],[0,1,2,3,4,5]]]);
 assert.deepEqual(silhouetteReport(art,5,[0,0,5,1],art,null,coverage),shape);
 assert.equal(silhouetteReport(art,5,[0,0,5,1],gray).iou,0);
 assert.throws(()=>silhouetteReport(art,5,[0,0,5,1],gray,null,coverage.slice(1)),/dimensions/);
});

test('coverage is tied to the frozen geometry, frame, decoded bytes and dimensions',async()=>{
 const {readCoverage}=await import('../scripts/play/compare-reference.mjs');
 const {digest}=await import('../scripts/play/reference-set.mjs');
 const {deflateSync}=await import('node:zlib');
 const data=Buffer.from([0,64,128,191,255]);
 const plane={geometry:'mesh',render:'frame',hash:digest(data),alpha:deflateSync(data).toString('base64')};
 const manifest={geometry:'mesh',coverage:{test:plane}};
 const read=()=>readCoverage(manifest,'test','frame',5);
 assert.deepEqual(read(),data);
 assert.equal(readCoverage({},'test','frame',5),null);
 assert.throws(()=>readCoverage(manifest,'test','other',5),/another capture/);
 assert.throws(()=>readCoverage(manifest,'missing','frame',5),/another capture/);
 assert.throws(()=>readCoverage(manifest,'test','frame',6),/Invalid/);
 assert.throws(()=>readCoverage({...manifest,geometry:'different'},'test','frame',5),/another capture/);
 plane.hash=digest(Buffer.alloc(5));
 assert.throws(read,/Invalid/);
});
