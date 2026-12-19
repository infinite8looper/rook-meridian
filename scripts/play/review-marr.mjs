import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {exportStudy} from './review-cast.mjs';
import {marrCameras} from './marr-cameras.mjs';
import {marrAnatomy} from './marr-anatomy.mjs';
import {marrWardrobe} from './marr-wardrobe.mjs';
import {marrFinish,marrHairlines,marrPolygon,marrPad,marrAtlas,marrSample} from './marr-material.mjs';

import {portrait08,iris08,earMaps08,marrFinish08} from './marr-portrait.mjs';
import {groom07,strandAxes,strandLight,curlPigment,marrFinish07} from './marr-locks.mjs';
import {marrArms,marrFinish06,marrDigitFrames} from './marr-hands.mjs';
import {marrPosture,marrFinish05,neckMaps} from './marr-collar.mjs';
import {marrRest,groomMarr,marrFinish04} from './marr-groom.mjs';
import {resolveCoverage} from './hair-coverage.mjs';

export const marrPalette={
 skin:'#80a7b7',eye:'#b99d8c',pupil:'#1d1410',irisCore:'#60422f',iris:'#513527',limbus:'#2f211e',
 hair:'#302827',brow:'#3d302a',moustache:'#362d27',shirt:'#a89585',vest:'#383230',
 apron:'#4c403a',tie:'#655146',trouser:'#302a29',boot:'#3d3330',sole:'#2e2825',
 lace:'#725944',buckle:'#9a7954',button:'#927356',thread:'#806552',nail:'#bf887b'
};

// Helper order is part of the frozen page hash. Append new revisions
// here so the generator and the independent comparison use the same chain.
const stages=[
 ['03',null,marrFinish,[marrHairlines,marrPolygon,marrPad,marrAtlas,marrSample]],
 ['04','--groom',marrFinish04,[marrFinish,resolveCoverage]],
 ['05','--collar',marrFinish05,[marrFinish04,neckMaps]],
 ['06','--hands',marrFinish06,[marrFinish05,marrDigitFrames]],
 ['07','--locks',marrFinish07,[marrFinish06,strandAxes,strandLight,curlPigment]],
 ['08','--portrait',marrFinish08,[marrFinish07,iris08,earMaps08]]
];
export function marrVersion(revision){
 const i=stages.findIndex(([id])=>id===revision);
 if(i<0)throw Error('Unknown Marr revision');
 return {finish:stages[i][2],helpers:stages.slice(0,i+1).flatMap(row=>row[3]),
  prior:stages[i-1]?.[0],priorFinish:stages[i-1]?.[2],
  groom:i>=1,tailored:i>=2,hands:i>=3,locks:i>=4,portrait:i>=5};
}

export function buildMarr(data,revision='03',weights){
 const {groom,locks,hands,tailored,portrait}=marrVersion(revision);
 if(data.meta.role!=='marr'||data.meta.revision!==1)throw Error('Expected Olin Marr revision 1');
 marrCameras(data);
 const body=marrAnatomy(data);
 if(hands)body[0]=marrArms(body[0],body[0].areas,data.joints,weights);
 const outfit=marrWardrobe(data,body[0],tailored,hands);
 for(const [id,v] of Object.entries(data.views))
  if(id.startsWith('face-')){
   v.subject=data.detections[id].contours.at(-1);
   if(tailored)v.collar=[0,1475,0];
   if(portrait&&id!=='face-4')v.gaze=[v.sin*28,1614,94];
  }
 if(groom)for(const j of Object.values(data.joints))j.rest=marrRest(j.rest);
 if(tailored)for(const j of Object.values(data.joints))j.rest=marrPosture(j.rest);
 let fitted=groom?groomMarr(body):body;
 if(locks)fitted=groom07(fitted);
 if(portrait)fitted=portrait08(fitted);
 return [...fitted,...outfit].map(({areas,...mesh})=>{
  if(!marrPalette[mesh.kind])throw Error('No material for '+mesh.kind);
  if(!['base','hair','shirt','jacket','trousers','boots','band'].includes(mesh.layer))throw Error('Unregistered '+mesh.name);
  mesh.vertices=mesh.vertices.map(p=>(tailored?marrPosture(p):p).map(x=>{
   if(!Number.isFinite(x))throw Error('Invalid '+mesh.name);
   return +x.toFixed(3);
  }));
  return mesh;
 });
}

// Rendering quality has no bearing on the coordinates or visibility
// flags recorded with a pin. Use native samples for the outline tool
// and while dragging. Bound the high resolution buffer on large screens.
function fineViewer(html,{finish,tailored,locks,portrait}){
 if(tailored)html=html
  .replace("jaw:'Jaw & mouth'","jaw:'Jaw & mouth',collar:'Neck & collar'")
  .replace("focus==='ear'?", "focus==='collar'?[208,124]:focus==='ear'?");
 if(portrait)html=html
  .replace("jaw:'Jaw & mouth'","jaw:'Jaw & mouth',gaze:'Eyes & brows'")
  .replace("focus==='ear'?", "focus==='gaze'?[134,76]:focus==='ear'?");
 const tag='>Materials</label>';
 const render=`const pixels=shadeConstruction(meshes,show,colors,W,H,S,C,(...args)=>${finish.name}(...args,sheets,views,enabled('skin')));`;
 if(!html.includes(tag)||!html.includes(render))throw Error('Marr viewer changed');
 return html.replace(tag,tag+'<label title="Four samples per pixel at rest, except in outline mode or on large canvases"><input type="checkbox" id="fine" checked>Fine hair</label>')
  .replace("'skin','zoom',","'skin','fine','zoom',")
  .replace(render,`const n=enabled('fine')&&!start&&!enabled('edge')&&W*H<=1500000?2:1;
 const sample=q=>{const [x,y,z]=show(q);return [n*x,n*y,z]};
 const high=shadeConstruction(meshes,sample,colors,W*n,H*n,S,C,(...args)=>${finish.name}(...args,sheets,views,enabled('skin')${locks?',S,C':''}));
 const pixels=resolveCoverage(high,W,H,n);`);
}

export function exportMarr(donor,out,revision='03'){
 const version=marrVersion(revision),{groom,hands,finish,helpers}=version;
 const folder=fileURLToPath(new URL('../../docs/art-reference/hearth/marr-01',import.meta.url));
 if(existsSync(out))throw Error('Choose a new review folder');
 const data=prepareCast(folder,donor);
 const weights=hands?JSON.parse(readFileSync(join(donor,'weights.game_engine.json'))).weights:null;
 const model=buildMarr(data,revision,weights);
 exportStudy(folder,out,data,model,finish,'Olin Marr · Neutral study '+revision,helpers);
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
 writeFileSync(path,groom?fineViewer(html,version):html);
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const entry=stages.find(([,flag])=>flag===(process.argv[4]??null));
 if(process.argv.length<4||process.argv.length>5||!entry)
  throw Error('Expected MPFB_FOLDER NEW_REVIEW_FOLDER ['+stages.slice(1).map(s=>s[1]).join(' | ')+']');
 exportMarr(process.argv[2],process.argv[3],entry[0]);
}
