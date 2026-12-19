// Build an offline diagnostic workbook. Nothing here writes into the game.
import {readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {measure} from './reference-tailor.mjs';
import {skeleton,facePoints,standingResiduals} from './rook-skeleton.mjs';
import {obj} from './tailor-shell.mjs';
import {captureHair,groom} from './tailor-hair.mjs';
import {fibreSource} from './rook-fringe.mjs';
import {faceRelief} from './rook-expression-fit.mjs';
import {fitJaw} from './rook-jaw-fit.mjs';
import {settleHands} from './rook-hand-fit.mjs';
import {fitShoulders} from './rook-shoulder-fit.mjs';
import {dress} from './tailor-layers.mjs';
import {complexion} from './rook-complexion.mjs';
import {clothFinish} from './tailor-finish.mjs';
import {shadeConstruction} from './tailor-render.mjs';

export function prepare(folder){
 const data=measure(folder);
 data.outerwear=JSON.parse(readFileSync(join(folder,'outerwear.json')));
 const detections=JSON.parse(readFileSync(join(folder,'detections.json')));
 for(const [key,hash] of Object.entries(data.sources)){
  if(detections.sources[key]!==hash)throw Error('Stale detection sheet '+key);
 }
 const views={};
 for(const [key,{mask,...v}] of Object.entries(data.views)){
  if(JSON.stringify(detections.views[key]?.cell)!==JSON.stringify(v.cell))throw Error('Stale crop '+key);
  views[key]=v;
 }
 return {data,views,detections:detections.views,joints:{...skeleton(views,detections),...facePoints(views,detections)}};
}

export function mannequin(donor,joints){
 const fit=fileURLToPath(new URL('../fit-rook-body.py',import.meta.url));
 return settleHands(JSON.parse(execFileSync(process.env.ROOK_PYTHON||'python3',[fit,donor],
  {input:JSON.stringify(joints),maxBuffer:4e6})),joints);
}

function layer(m){
 return m.layer||({body:'base',eye:'base',cloth:'trousers',boot:'boots',band:'band',hair:'hair'})[m.kind]||'jacket';
}

function exportReview(folder,donor,out){
 const {data,views,detections,joints}=prepare(folder);
 const jaw=fitJaw(mannequin(donor,joints),{views,detections});
 const body=faceRelief(jaw.body,{views,detections});
 const hair=groom(body,captureHair(),{data});
 const {meshes,shoulderPattern}=dress(body,data);
 fitShoulders(meshes,data.views,joints,shoulderPattern);
 meshes.push(...hair);
 const model=meshes.map(({areas,...m})=>({...m,layer:layer(m),vertices:m.vertices.map(q=>q.map(x=>+x.toFixed(m.layer==='hair'?6:3)))}));
 const payload=JSON.stringify({model,views,detections,joints}).replaceAll('<','\\u003c');
 const page=readFileSync(new URL('rook-layers-page.html',import.meta.url),'utf8')
  .replace('/*SHADER*/',()=>[shadeConstruction,clothFinish,fibreSource(),complexion,standingResiduals].join('\n')).replace('/*DATA*/',()=>payload);
 mkdirSync(out);
 for(const key of Object.keys(data.sources))copyFileSync(join(folder,key+'.png'),join(out,key+'.png'));
 writeFileSync(join(out,'index.html'),page);
 writeFileSync(join(out,'joints.json'),JSON.stringify(joints,null,2)+'\n');
 writeFileSync(join(out,'hair.obj'),obj({meshes:hair,guides:[]},6));
 writeFileSync(join(out,'body.obj'),obj({meshes:[body],guides:[]}));
 writeFileSync(join(out,'wardrobe.obj'),obj({meshes:meshes.filter(m=>!['base','hair'].includes(layer(m))),guides:[]}));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==5)throw Error('Expected ART_FOLDER MPFB_FOLDER NEW_REVIEW_FOLDER');
 exportReview(...process.argv.slice(2));
}
