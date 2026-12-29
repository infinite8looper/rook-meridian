import {standingContours} from '../scripts/play/cast-measure.mjs';
import {statistics} from '../scripts/play/cast-audit.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {actorId,scenes,roles} from '../scripts/play/cast-gallery.mjs';
import {referenceSet} from '../scripts/play/reference-set.mjs';
import {intervals} from '../scripts/play/cast-wardrobe.mjs';
import {castFinish} from '../scripts/play/cast-material.mjs';

test('every animated room and its named actors have a neutral study',()=>{
 const current=new Set(['rook',...roles]);
 for(const filename of readdirSync('src').filter(k=>k.endsWith('.js'))){
  const scene=filename.slice(0,-3);
  if(scene==='landmarks')continue;
  const source=readFileSync(join('src',filename),'utf8');
  if(!/\b(?:arrivalActor|renderDeckCrew|deckHead|boothHead)\s*\(/.test(source))continue;
  assert.ok(scenes[scene],filename+' needs a cast inventory');
  const cast=new Set(scenes[scene]);
  for(const m of source.matchAll(/\brole\s*:\s*['"]([^'"]+)['"]/g))
   assert.ok(cast.has(m[1]),filename+' needs '+m[1]);
  for(const name of cast){
   assert.ok(source.includes("'"+name+"'")||source.includes('"'+name+'"'),filename+' missing '+name);
   assert.ok(current.has(actorId(name)),name);
  }
 }
 assert.equal(actorId('bartender'),'marr');
 assert.equal(actorId('port watch'),'port-watch');
 assert.equal(current.size,20);
});

test('silhouette sections preserve gaps, regardless of contour order',()=>{
 const loop=(left,right)=>[[left,0],[left,10],[right,10],[right,0]];
 const outer=loop(0,100),hole=loop(70,78);
 assert.deepEqual(intervals([outer,hole],4),[[0,70],[78,100]]);
 assert.deepEqual(intervals([hole,outer],4),[[0,70],[78,100]]);
 assert.deepEqual(intervals([outer],11),[]);
});

test('cast atlases have distinct, measured identities and matching crops',()=>{
 const hashes=new Set();
 for(const role of roles){
  const folder='docs/art-reference/hearth/'+role+'-01';
  const read=f=>JSON.parse(readFileSync(join(folder,f+'.json'),'utf8'));
  const meta=read('reference'),measurements=read('detections');
  const art=referenceSet(folder);
  assert.equal(art.role,role);
  assert.ok(['female','male','child'].includes(meta.sex));
  assert.ok(meta.height>1200&&meta.height<2100);
  assert.equal(Object.keys(measurements.views).length,14);
  assert.equal(measurements.views['face-1'].face.length,478);
  for(const image of art.images){
   assert.equal(hashes.has(image.hash),false,role+' duplicate '+image.name);
   hashes.add(image.hash);
   assert.equal(measurements.sources[image.name],image.hash);
   assert.equal(image.cells.length,image.name==='rear'?2:6);
   for(const [i,cell] of image.cells.entries()){
    const key=image.name+'-'+(i+1),v=measurements.views[key];
    assert.deepEqual(v.cell,cell);
    assert.ok(v.contours.length>0);
    if(image.name!=='face')assert.equal(v.body.length,33,role+' '+key);
   }
  }
 }
});

test('undersuit stays opaque when skin is disabled',()=>{
 const pixels=new Uint8ClampedArray([128,167,183,255]);
 const mesh={layer:'base',kind:'body'};
 castFinish([mesh],pixels,[0],[12,1620,81],[1],1,1,{body:{},face:{}},{},false);
 assert.deepEqual([...pixels],[128,167,183,255]);
});

test('standing masks discard a disconnected backdrop without filling limb gaps',()=>{
 const box=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
 const torso=box(40,15,160,700),gap=box(70,150,24,190),paper=box(230,60,110,510);
 assert.deepEqual(standingContours([paper,gap,torso],131,724),[gap,torso]);
 assert.deepEqual(standingContours([gap,paper],131,724),[gap,paper]);
});

test('native cast audit distinguishes missing, extra and exact subject pixels',()=>{
 const image=new Uint8ClampedArray(8*2*4).fill(255),frame=image.slice();
 frame[3]=0;frame[4]=240;
 const v={cell:[0,0,8,2],name:'trial'};
 const report=statistics(frame,{pixels:image,w:8},v,[[[0,0],[7,0],[7,2],[0,2]]]);
 assert.equal(report.shared,13);
 assert.equal(report.exact,12);
 assert.equal(report.missing,1);
 assert.equal(report.extra,2);
 assert.equal(report.meanAbsoluteRGB,15/39);
});

test('the neutral study archive identifies every measured source and camera',()=>{
 const root='docs/art-reference/hearth';
 const archive=JSON.parse(readFileSync(join(root,'neutral-cast-02.json')));
 assert.deepEqual(Object.keys(archive).sort(),[...roles].sort());
 for(const [role,data] of Object.entries(archive)){
  const m=JSON.parse(readFileSync(join(root,role+'-01','reference.json')));
  assert.deepEqual(data.sources,m.hashes);
  assert.match(data.page,/^[a-f0-9]{64}$/);
  for(const [sheet,cells] of Object.entries(m.rects))for(const i of cells.keys()){
   const r=data.results[sheet+'-'+(i+1)];
   assert.ok(r.shared>0&&r.exact<=r.shared&&Number.isFinite(r.meanAbsoluteRGB));
   assert.equal(r.iou,r.shared/(r.shared+r.missing+r.extra));
  }
 }
});
