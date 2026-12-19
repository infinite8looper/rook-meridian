#!/usr/bin/env node
// Archive a native comparison against the last measured Rook fit.
// A new report never overwrites a control or an earlier review.
import {readFileSync,writeFileSync} from 'node:fs';
import {join,basename} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {pathToFileURL} from 'node:url';
import {compareSet} from './compare-reference.mjs';
import {referenceSet} from './reference-set.mjs';
import {standingRig} from './rook-facing.mjs';

const read=file=>JSON.parse(readFileSync(file,'utf8'));

export function measurement(art,folder,control,register=false,regions={}){
 const previous=read(control);
 const {geometry,cameras}=read(join(folder,'reference.json'));
 if(!previous.geometry||!geometry||!previous.camerasFrom||
    basename(previous.camerasFrom)!==previous.camerasFrom||!cameras)
  throw Error('Missing control or camera set');
 const expected=read(join(art,previous.camerasFrom)).cameras;
 if(register){
  // The control must be the very same mesh, materials and transforms.
  if(geometry!==previous.geometry||previous.camerasFrom!=='refined-fit.json')
   throw Error('Register only the unchanged model from the original calibration');
  standingRig(expected);
 }
 if(!isDeepStrictEqual(cameras,expected))
  throw Error('Use one calibrated camera set for both fits');
 const capture=referenceSet(folder);
 const {role,results}=compareSet(art,folder,null,null,regions);
 if(role!=='rook'||capture.role!==role||capture.images.length!==results.length||
    previous.matches.length!==results.length)throw Error('Incompatible view sets');
 const matches=results.map((r,i)=>{
  const prior=previous.matches[i];
  if(prior.file!==r.filename||prior.art!==r.reference||!prior.subject||
     prior.pixels!==r.pixels||capture.images[i].hash!==r.render||!r.coverageHash)
   throw Error('Incompatible control or coverage for '+r.filename);
  return {file:r.filename,render:r.render,alpha:r.coverageHash,art:r.reference,pixels:r.pixels,
   exact:r.pixels-r.differentPixels,priorSubject:prior.subject,subject:r.subject,
   priorIoU:prior.coverage.iou,coverage:r.silhouette,targetMet:r.meetsTarget,
   ...(r.regions?{regions:r.regions}:{})};
 });
 if(register)return {geometry,cameras,camerasFrom:'facing-control.json',priorCamerasFrom:previous.camerasFrom,matches};
 return {geometry,priorGeometry:previous.geometry,camerasFrom:previous.camerasFrom,matches};
}

export function totals(matches){
 let shared=0,extra=0,missing=0,exact=0,pixels=0,exactSubject=0,error=0;
 for(const m of matches){
  shared+=m.coverage.shared;
  extra+=m.coverage.extra;
  missing+=m.coverage.missing;
  exact+=m.exact;
  pixels+=m.pixels;
  exactSubject+=m.subject.exact;
  error+=m.subject.meanAbsoluteRGB*m.subject.pixels;
 }
 return {shared,extra,missing,iou:shared/(shared+extra+missing),exact,pixels,
  exactSubject,subjectMAE:error/shared,passing:matches.filter(m=>m.targetMet).length,views:matches.length};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2);
 const register=args[0]==='--register-facing';
 if(register)args.shift();
 const regions=args[0]==='--regions'?read(args.splice(0,2)[1]):{};
 const [art,folder,control,report]=args;
 if(!control||args.length>4)throw Error('Usage: node scripts/play/measure-neutral.mjs [--register-facing] [--regions boxes.json] <art folder> <capture folder> <control.json> [new measurement.json]');
 const result=measurement(art,folder,control,register,regions);
 for(const m of result.matches){
  const pct=(100*m.coverage.iou).toFixed(4),delta=(100*(m.coverage.iou-m.priorIoU)).toFixed(4);
  console.log(m.file,pct+'%',delta+' pp',m.exact+'/'+m.pixels,m.targetMet?'PASS':'BELOW');
  for(const [label,r] of Object.entries(m.regions||{}))
   console.log(' ',label,'RGB error',r.meanAbsoluteRGB.toFixed(2),r.missing,'missing',r.extra,'extra');
 }
 console.log(totals(result.matches));
 if(report)writeFileSync(report,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
}
