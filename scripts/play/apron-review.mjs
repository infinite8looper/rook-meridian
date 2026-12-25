// Rebuild everything from the checkout and the frozen standing review.
import {copyFileSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {apronStage} from './apron-stage.mjs';
import {compare,guide,landmarks,grips} from './apron-fit.mjs';
import {strideFit,transfer} from './apron-transfer.mjs';
import {footboard} from './apron-scene.mjs';
import {execFileSync} from 'node:child_process';
const [site,out]=process.argv.slice(2);
if(!out)throw Error('Pass patient-standing-08 and an output directory');
mkdirSync(out,{recursive:true});
const {at}=guide,scale=process.argv.includes('--supersample')?2:1;
const width=guide.width*scale,height=guide.height*scale;
const png=pixels=>execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pixel_format','rgba',
 '-video_size',width+'x'+height,'-i','pipe:0','-vf','scale='+guide.width+':'+guide.height+':flags=area',
 '-frames:v','1','-f','image2pipe','-c:v','png','pipe:1'],{input:pixels,maxBuffer:12e6});
const put=(id,bytes)=>writeFileSync(join(out,id),bytes);
const original=apronStage({width,height}).render(at);
put('earlier.png',png(original.pixels));
const crew=process.argv.find(x=>x.startsWith('--crew='))?.slice(7);
const study=footboard(site,{width,height,crew});
const current=study.render(at);
put('fitted.png',png(current.pixels));
const summary=shot=>({cast:[...new Set(shot.meshes.map(m=>m.role).filter(Boolean))],
 ...compare(shot.cam,landmarks(shot)),grips:grips(shot)});
const report={at,scale,crew:structuredClone(study.crew),params:study.params,headTriangles:study.head.castIndex.length/3,
 earlier:summary(original),fitted:summary(current)};
const head=current.meshes.find(m=>m.role==='patient');
const top=study.bed.pillow.reduce((a,x,i)=>i%3===1?Math.max(a,x):a,-Infinity);
report.occiputClearanceMm=1000*(head.pos[1]+study.head.low-top);
if(crew){
 const next=study.render(transfer.at);
 put('transfer-fit.png',png(next.pixels));
 copyFileSync(new URL('../../docs/reference/hearth-apron/transfer.png',import.meta.url),join(out,'transfer-guide.png'));
 report.transfer={...strideFit(next.cam,study.crew),grips:grips(next)};
 console.log('Second key RMS in px',report.transfer.rms);
}
put('marks.json',JSON.stringify(report,null,2));
copyFileSync(new URL('../../docs/reference/hearth-apron/footboard.png',import.meta.url),join(out,'guide.png'));
put('index.html',readFileSync(new URL('./apron-review.html.in',import.meta.url)));
console.log('RMS in px',report.earlier.rms,report.fitted.rms,'occiput in mm',report.occiputClearanceMm);
