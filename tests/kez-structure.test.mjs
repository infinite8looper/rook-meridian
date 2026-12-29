import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {kezArt,prepareKez} from '../scripts/play/kez-measure.mjs';
import {kezStructure} from '../scripts/play/kez-structure.mjs';
import {kezSkin} from '../scripts/play/kez-skin.mjs';

const {ROOK_DONOR,KEZ_BASELINE}=process.env;
const audit=JSON.parse(readFileSync(join(kezArt,'../kez-structure-01.json')));
test('Kez 01 has no strict head crossings and no far eye in either profile',()=>{
 assert.equal(audit.measured.strictCrossings,0);
 for(const [view,near] of [['face-3',0],['face-5',1]]){
  const {globePixels,jaw,profile,ear}=audit.measured.views[view];
  assert.equal(globePixels[1-near],0);
  assert.ok(globePixels[near]>40);
  assert.equal(profile.n,206);
  assert.ok(profile.mean<4&&jaw.mean<4&&ear.mean<5);
 }
});
test('Only Kez front and near profiles supply the anatomical rays',{skip:!ROOK_DONOR},()=>{
 const data=prepareKez(ROOK_DONOR);
 for(const [key,mark] of Object.entries(data.joints))if(key.startsWith('face-')){
  assert.ok(mark.used.includes('face-1'));
  assert.ok(mark.used.every(id=>['face-1','face-3','face-5'].includes(id)));
 }
 assert.equal(data.detections['face-5'].face.length,0);
 const [skin,...eyes]=kezSkin(data);
 assert.ok(skin.vertices.every(p=>p.every(Number.isFinite)));
 for(const [i,eye] of eyes.entries()){
  const target=data.joints['face-'+[468,473][i]].visible;
  assert.ok(Math.hypot(...target.map((x,k)=>x-eye.vertices[0][k]))<.001);
 }
});
test('Reproduce Kez audit with the unchanged gallery page',{skip:!ROOK_DONOR||!KEZ_BASELINE},()=>{
 assert.deepEqual(kezStructure(ROOK_DONOR,KEZ_BASELINE),audit);
});
