// Generate a local, static measurement workbook from the approved sheets.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {measure,fitConstruction} from './reference-tailor.mjs';
import {construct,obj} from './tailor-shell.mjs';
import {shadeConstruction} from './tailor-render.mjs';

const [, ,folder,dest]=process.argv;
if(!dest||!folder||resolve(dest)===resolve(folder))throw Error('Provide source sheets and a new output directory');
const data=measure(folder);
const traced=construct(data.pieces,data);
const {fitted,validation}=fitConstruction(data.views,traced);
data.validation=validation;
const model={traced,fitted};
const json=v=>JSON.stringify(v,(_,x)=>typeof x==='number'?Number(x.toFixed(6)):x);
for(const v of Object.values(data.views))delete v.mask;
mkdirSync(dest);
for(const name of Object.keys(data.sources))copyFileSync(join(folder,name+'.png'),join(dest,name+'.png'));
writeFileSync(join(dest,'measurements.json'),JSON.stringify(data,null,2)+'\n');
writeFileSync(join(dest,'construction.obj'),obj(fitted));
writeFileSync(join(dest,'traced.obj'),obj(traced));
writeFileSync(join(dest,'index.html'),readFileSync(new URL('./reference-tailor-page.html',import.meta.url),'utf8')
 .replace('/*SHADER*/',()=>shadeConstruction.toString())
 .replace('/*MODEL*/',()=>json(model).replaceAll('<','\\u003c')).replace('/*MEASUREMENTS*/',()=>json(data).replaceAll('<','\\u003c')));
console.log(data.marks.length,'marks',data.pieces.length,'pieces',fitted.guides.length,'hair guides');
