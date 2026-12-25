#!/usr/bin/env node
// Keep original pixels. The local notes server keys feedback to these files.
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {writeFittingPage} from './hearth-neutral-page.mjs';
import {compareSet} from './compare-reference.mjs';
import {digest,referenceSet} from './reference-set.mjs';
import {inspector} from './reference-inspector.mjs';

const [directory,site,source,check,extra]=process.argv.slice(2);
if(!directory||!site||!!check!==!!extra||check&&!source)throw Error('Usage: node scripts/play/review-reference.mjs <reference or render folder> <fresh review folder> [original art folder [check render folder check art folder]]');
const {role,title,sheets,images}=referenceSet(directory);
const embedded={},results=[];
function compare(dir,art,frames){
 const report=compareSet(art,dir,null,embedded);
 if(report.role!==role||report.results.length!==frames.length||
   report.results.some((r,i)=>r.render!==frames[i].hash||r.filename!==frames[i].name+'.png'))
   throw Error('Compare these exact renders in sheet order');
 results.push(...report.results);
}
if(source)compare(directory,source,images);
if(check){
 const geometry=dir=>JSON.parse(readFileSync(join(dir,'reference.json'))).geometry;
 const fit=geometry(directory),other=referenceSet(check);
 if(!fit||fit!==geometry(check)||fit!==geometry(extra)||other.role!==role)throw Error('Independent check requires the frozen model');
 if(other.images.some(i=>Object.hasOwn(sheets,i.name)))throw Error('Give new views unique names');
 compare(check,extra,other.images);
 Object.assign(sheets,other.sheets);
 images.push(...other.images);
}
const framing=Object.fromEntries(images.map(i=>[i.name,[i.width,i.height]]));
const id=digest(images.map(i=>i.hash).join(''));
const manifest=JSON.stringify({reference:role,ids:{[role]:id},angles:{sheet:0},framing},null,2)+'\n';
const path=join(site,'neutral.json');
if(existsSync(path)&&readFileSync(path,'utf8')!==manifest)throw Error('Use a separate directory for each reference set');
mkdirSync(site,{recursive:true});
if(source){
 const report={role,exact:results.every(r=>r.differentPixels===0),results};
 // The registered Rook rig offsets the head from the body centre. Mirror
 // around the projected midline at eye depth, not half the image width.
 const row=results.find(r=>r.filename==='face-1.png');
 const front=JSON.parse(readFileSync(join(directory,'reference.json'))).cameras?.face?.[0];
 if(role==='rook'&&row&&front){
   const [yaw,cx,,field,pitch=0,roll=0]=front,[,,w,h]=row.cell;
   const axis=cx+.005*h/field;
   const center=JSON.parse(readFileSync(join(source,'reference.json'))).camera?.face?.[0]?.[1];
   if(yaw===0&&pitch===0&&roll===0&&Math.abs(axis-center)<.001&&w===512&&h===512)
    embedded[row.render].mirrorX=w/2+(axis-w/2)/(1-(.016+.09)/8);
 }
 writeFileSync(join(site,'inspect.html'),inspector(title,embedded,report));
 writeFileSync(join(site,'report.json'),JSON.stringify(report,null,2)+'\n');
}
for(const {name,bytes} of images)writeFileSync(join(site,'still-'+role+'-sheet-'+name+'.png'),bytes);
writeFileSync(path,manifest);
writeFittingPage(site,{title,sheets,model:!!source});
