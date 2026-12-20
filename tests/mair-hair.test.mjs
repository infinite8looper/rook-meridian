import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {mairArt,prepareMair} from '../scripts/play/mair-measure.mjs';
import {mairSkin} from '../scripts/play/mair-skin.mjs';
import {mairHair,hairMaps,mairWaves,hairHelpers} from '../scripts/play/mair-hair.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {neckCut} from '../scripts/play/cast-portrait.mjs';
import {panelEdges} from '../scripts/play/cast-pattern.mjs';
import {radialField,strand,strandAxes} from '../scripts/play/cast-strands.mjs';
import {project} from '../scripts/play/reference-tailor.mjs';

const sheets=readShirtArt(mairArt,['face']);
const atlas=hairMaps(sheets);

test('Mair 03 samples silver, cinnamon and root tones from six separate portrait cells',()=>{
 const cells=new Set();
 for(const {rect:[x,y,w,h],count,colors,rgb} of Object.values(atlas)){
  const u=Math.floor(x/512),v=Math.floor(y/512);
  assert.ok(x+w<=(u+1)*512&&y+h<=(v+1)*512);
  cells.add(u+3*v);
  assert.equal(count,w*h);
  assert.ok(count>850);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const t=4*(x+i+(y+j)*sheets.face.w);
   for(let k=0;k<3;k++)assert.equal(rgb[3*(j*w+i)+k],sheets.face.pixels[t+k]);
  }
  const brightness=colors.map(([r,g,b])=>r+2*g+b);
  assert.equal(colors.length,64);
  assert.deepEqual(brightness,brightness.slice().sort((a,b)=>a-b));
 }
 assert.equal(cells.size,6);
 const [r,,b]=atlas.knot.colors[32];
 assert.ok(r-b>26);
 assert.ok(atlas.forelock.colors[32][2]>2*b);
});

test('Mair 03 portable lock lighting matches the renderer at both temples and the knot',()=>{
 const viewer=runInNewContext(hairHelpers.map(String).join('\n')+'\n;({hairMaps,mairWaves,strandAxes})');
 const palette=viewer.hairMaps(sheets);
 const mesh=strand('test','curl',[[12,1672,92],[18,1681,95],[30,1682,93]],.32,.62);
 for(const [z,silver,knot] of [[96,1,false],[48,.7,false],[-121,0,true]]){
  for(const m of [{...mesh,knot,silver},{kind:'roots'}]){
   const offline=[],portable=[];
   for(const [S,C] of [[0,1],[1,0],[0,-1],[-1,0]]){
    mairWaves(offline,[],atlas,m,strandAxes(mesh),18,1681,z,S,C,.77);
    viewer.mairWaves(portable,[],palette,m,viewer.strandAxes(mesh),18,1681,z,S,C,.77);
    assert.deepEqual(portable,offline);
    assert.ok(offline.every(v=>Number.isFinite(v)&&v>0&&v<256));
   }
  }
 }
});

test('Mair 03 seats every rounded first section and the whole hairline on the fitted scalp',
 {skip:!process.env.ROOK_DONOR&&'Set ROOK_DONOR'},()=>{
 const data=prepareMair(process.env.ROOK_DONOR);
 const skin=neckCut(mairSkin(data)[0],1465);
 const hair=mairHair(skin);
 const origin=[0,1615,10],radii=[82,106,106];
 const round=p=>p.map(x=>+x.toFixed(3));
 const field=radialField({...skin,vertices:skin.vertices.map(round)},origin,radii);
 const controls={mass:0,hair:0,ends:0};
 const edges=panelEdges(hair[0]);
 assert.equal(edges.length,1);
 assert.equal(edges[0].length,360);
 assert.equal(new Set(hair.map(m=>m.name)).size,hair.length);
 for(const [j,m] of hair.entries()){
  assert.equal(m.layer,'hair');
  assert.equal(m.kind,j?'curl':'roots');
  assert.ok(Object.hasOwn(controls,m.control));
  controls[m.control]++;
  if(j){
   assert.ok(m.fibre&&m.vertices.length%3===0&&m.vertices.length>=9);
   assert.equal(m.triangles.length,2*(m.vertices.length-3));
   assert.ok(m.tone>=0&&m.tone<=1&&m.silver>=0&&m.silver<=1);
  }
  for(const p of j?m.vertices.slice(0,3):edges[0]){
   const v=round(p).map((x,i)=>x-origin[i]);
   const margin=(field(v.map((x,i)=>x/radii[i]))-1)*Math.hypot(...v);
   assert.ok(margin>1&&margin<2.5,m.name+' at '+margin+' mm');
  }
 }
 assert.equal(controls.mass,1);
 assert.ok(controls.hair>4000&&controls.ends>1900);
 // Compare the projected solid bun, omitting individual loose tips,
 // to the measured profile edges and rear centre. All six complete
 // hairstyles, including flyaways, must stay inside their own cells.
 for(let i=1;i<=6;i++){
  const v=data.views['face-'+i];
  let left=512,right=0,top=512,bottom=0,edge=512;
  for(const m of hair)for(const p of m.vertices){
   const [x,y]=project(v,p);
   edge=Math.min(edge,x,y,512-x,512-y);
   if(m.knot&&m.control==='hair'){
    left=Math.min(left,x);right=Math.max(right,x);
    top=Math.min(top,y);bottom=Math.max(bottom,y);
   }
  }
  assert.ok(edge>.5,'face-'+i+' margin '+edge);
  if(i===3)assert.ok(Math.abs(left-42)<12);
  if(i===5)assert.ok(Math.abs(right-462)<13);
  if(i===4){
   assert.ok(Math.abs((left+right)/2-271)<6);
   assert.ok(Math.abs((top+bottom)/2-196)<13);
   assert.ok(right-left>140&&right-left<180);
  }
 }
});
