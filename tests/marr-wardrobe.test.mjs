import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {prepareCast} from '../scripts/play/cast-measure.mjs';
import {marrAnatomy} from '../scripts/play/marr-anatomy.mjs';
import {marrWardrobe} from '../scripts/play/marr-wardrobe.mjs';
import {shadeConstruction} from '../scripts/play/tailor-render.mjs';

function inventory(meshes){
 const all=new Map(meshes.map(m=>[m.name,m]));
 assert.equal(all.size,meshes.length);
 const layers=new Set(meshes.map(m=>m.layer));
 assert.deepEqual(layers,new Set(['shirt','trousers','jacket','boots','band']));
 const buttons=meshes.filter(m=>m.kind==='button');
 assert.equal(buttons.filter(m=>m.name.startsWith('Waistcoat')).length,5);
 assert.equal(buttons.filter(m=>m.name.startsWith('Shirt')).length,2);
 assert.ok(buttons.every(m=>m.layer==='band'));
 assert.equal(all.get('Back adjuster').layer,'band');
 assert.ok(all.get('Back adjuster').vertices.every(p=>p[2]<0));
 assert.ok(all.get('Apron knot').vertices.every(p=>p[0]<0&&p[2]>0));
 assert.ok(all.get('Left breast welt').vertices.every(p=>p[0]<0));
 assert.ok(!all.has('Right breast welt'));
 for(const side of ['Left','Right']){
  assert.equal(all.get(side+' cuff lining').layer,'shirt');
  assert.equal(all.get(side+' collar').layer,'shirt');
  assert.equal(all.get(side+' collar return').layer,'shirt');
  assert.equal(all.get(side+' trouser leg').layer,'trousers');
  assert.equal(all.get(side+' boot upper').layer,'boots');
  assert.equal(Math.min(...all.get(side+' heel').vertices.map(p=>p[1])),0);
 }
}

test('Marr has one left tie, three welts, five waistcoat buttons and a separate shirt',()=>{
 // A blank support exercises pattern generation on machines without MPFB.
 const empty={areas:[],vertices:[],triangles:[]};
 assert.throws(()=>marrWardrobe({meta:{role:'other'}},empty),/Marr/);
 inventory(marrWardrobe({meta:{role:'marr'}},empty));
});

test('Marr clothing clears the sampled skin without relying on equipment or the apron',
 {skip:!process.env.ROOK_DONOR},()=>{
 const folder=fileURLToPath(new URL('../docs/art-reference/hearth/marr-01',import.meta.url));
 const data=prepareCast(folder,process.env.ROOK_DONOR);
 const skin=marrAnatomy(data)[0];
 const before=JSON.stringify([skin,data.joints]);
 const wardrobe=marrWardrobe(data,skin);
 assert.equal(JSON.stringify([skin,data.joints]),before);
 inventory(wardrobe);
 // Match the review export precision, down to 0.001 mm.
 const meshes=[skin,...wardrobe.filter(m=>m.layer!=='band')].map(m=>({
  ...m,vertices:m.vertices.map(p=>p.map(v=>+v.toFixed(3)))
 }));
 const palette=Object.fromEntries(meshes.map(m=>[m.kind,'#999999']));
 const inner=meshes.filter(m=>m.layer!=='jacket');
 for(let deg=0;deg<360;deg+=30){
  const a=Math.PI*deg/180,S=Math.sin(a),C=Math.cos(a);
  const show=([x,y,z])=>[340+(z*S-x*C)*8000/(8000-x*S-z*C),1750-y,x*S+z*C];
  for(const parts of [inner,meshes]){
   let leaks=0,breakthrough=0,covered=0;
   shadeConstruction(parts,show,palette,680,1750,S,C,(ms,p,surface,xyz,depth)=>{
    for(let i=0;i<depth.length;i++){
     if(!depth[i])continue;
     const kind=ms[surface[i]].kind,x=Math.abs(xyz[i*3]),y=xyz[i*3+1];
     // Exclude the exposed forearms and hands, the neck and open V.
     if(y<690||y<1020&&x<192||y>1050&&y<1410||y<1440&&x>98&&y>1100){
      covered++;
      if(kind==='skin')leaks++;
     }
     if(parts===meshes&&kind==='trouser'&&y>515)breakthrough++;
    }
   });
   const which=deg+' degrees '+(parts===inner?'without apron':'with apron');
   assert.ok(covered>100000,which);
   assert.equal(leaks,0,'skin visible at '+which);
   assert.equal(breakthrough,0,'trousers visible above apron hem at '+which);
  }
 }
});
