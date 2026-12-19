import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {exportStudy} from './review-cast.mjs';
import {marrCameras} from './marr-cameras.mjs';
import {marrAnatomy} from './marr-anatomy.mjs';
import {marrWardrobe} from './marr-wardrobe.mjs';
import {marrFinish,marrHairlines,marrPolygon,marrPad,marrAtlas,marrSample} from './marr-material.mjs';

import {marrRest,groomMarr,marrFinish04} from './marr-groom.mjs';
import {resolveCoverage} from './hair-coverage.mjs';

export const marrPalette={
 skin:'#80a7b7',eye:'#b99d8c',pupil:'#1d1410',irisCore:'#60422f',iris:'#513527',limbus:'#2f211e',
 hair:'#302827',brow:'#3d302a',moustache:'#362d27',shirt:'#a89585',vest:'#383230',
 apron:'#4c403a',tie:'#655146',trouser:'#302a29',boot:'#3d3330',sole:'#2e2825',
 lace:'#725944',buckle:'#9a7954',button:'#927356',thread:'#806552',nail:'#bf887b'
};

export function buildMarr(data,groom=false){
 if(data.meta.role!=='marr'||data.meta.revision!==1)throw Error('Expected Olin Marr revision 1');
 marrCameras(data);
 const body=marrAnatomy(data),outfit=marrWardrobe(data,body[0]);
 for(const [id,v] of Object.entries(data.views))
  if(id.startsWith('face-'))v.subject=data.detections[id].contours.at(-1);
 if(groom)for(const j of Object.values(data.joints))j.rest=marrRest(j.rest);
 return [...(groom?groomMarr(body):body),...outfit].map(({areas,...mesh})=>{
  if(!marrPalette[mesh.kind])throw Error('No material for '+mesh.kind);
  if(!['base','hair','shirt','jacket','trousers','boots','band'].includes(mesh.layer))throw Error('Unregistered '+mesh.name);
  mesh.vertices=mesh.vertices.map(p=>p.map(x=>{
   if(!Number.isFinite(x))throw Error('Invalid '+mesh.name);
   return +x.toFixed(3);
  }));
  return mesh;
 });
}

// Rendering quality has no bearing on the coordinates or visibility
// flags recorded with a pin. Use native samples for the outline tool
// and while dragging. Bound the high resolution buffer on large screens.
function fineViewer(html){
 const tag='>Materials</label>';
 const render="const pixels=shadeConstruction(meshes,show,colors,W,H,S,C,(...args)=>marrFinish04(...args,sheets,views,enabled('skin')));";
 if(!html.includes(tag)||!html.includes(render))throw Error('Marr viewer changed');
 return html.replace(tag,tag+'<label title="Four samples per pixel at rest, except in outline mode or on large canvases"><input type="checkbox" id="fine" checked>Fine hair</label>')
  .replace("'skin','zoom',","'skin','fine','zoom',")
  .replace(render,`const n=enabled('fine')&&!start&&!enabled('edge')&&W*H<=1500000?2:1;
 const sample=q=>{const [x,y,z]=show(q);return [n*x,n*y,z]};
 const high=shadeConstruction(meshes,sample,colors,W*n,H*n,S,C,(...args)=>marrFinish04(...args,sheets,views,enabled('skin')));
 const pixels=resolveCoverage(high,W,H,n);`);
}

export function exportMarr(donor,out,groom=false){
 const folder=fileURLToPath(new URL('../../docs/art-reference/hearth/marr-01',import.meta.url));
 if(existsSync(out))throw Error('Choose a new review folder');
 const data=prepareCast(folder,donor);
 const model=buildMarr(data,groom);
 exportStudy(folder,out,data,model,groom?marrFinish04:marrFinish,'Olin Marr · Neutral study '+(groom?'04':'03'),
  [marrHairlines,marrPolygon,marrPad,marrAtlas,marrSample,...(groom?[marrFinish,resolveCoverage]:[])]);
 const path=join(out,'index.html');
 const palette=Object.entries(marrPalette).map(([k,v])=>k+":'"+v+"'").join(',');
 const html=readFileSync(path,'utf8')
  .replace(/const colors=\{.*?\};/,'const colors={'+palette+'};')
  .replace("shirt:'Collar',jacket:'Jacket'","shirt:'Shirt',jacket:'Waistcoat & apron'")
  .replace("if(k!=='rear'){",'{')
  .replace("hand?joints[focus+'-hand-9'].xyz","hand?(joints[focus+'-hand-9'].rest??joints[focus+'-hand-9'].xyz)")
  .replace('>Skin</label>','>Materials</label>')
  .replace('Switch off Skin','Switch off Materials');
 if(!html.includes('Waistcoat & apron')||html.includes("if(k!=='rear')")||!html.includes('const colors={'+palette))
  throw Error('Review viewer changed');
 writeFileSync(path,groom?fineViewer(html):html);
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const groom=process.argv.length===5&&process.argv[4]==='--groom';
 if(!groom&&process.argv.length!==4)throw Error('Expected MPFB_FOLDER NEW_REVIEW_FOLDER [--groom]');
 exportMarr(process.argv[2],process.argv[3],groom);
}
