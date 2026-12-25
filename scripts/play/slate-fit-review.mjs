import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {slateStage} from './slate-fit-stage.mjs';
import {slateStudy} from './slate-fit-scene.mjs';
import {guide,landmarks,match,contact,assembly} from './slate-fit-marks.mjs';
const [dir,out]=process.argv.slice(2);
if(!out)throw Error('Pass cache and output directory');
mkdirSync(out,{recursive:true});
const factor=process.argv.includes('--supersample')?2:1;
const width=guide.width*factor,height=guide.height*factor;
function png(file,frame){
 execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,
 '-i','pipe:0','-vf','scale='+guide.width+':'+guide.height+':flags=area','-frames:v','1',join(out,file)],{input:frame.pixels});
}
copyFileSync(new URL('../../docs/reference/slate-custody/trolley.png',import.meta.url),join(out,'guide.png'));
const source=slateStage({width,height}).render(guide.at);
png('original.png',source);
const study=slateStudy(dir,{width,height});
const scene=study.render(guide.at);
png('fitted.png',scene);
const report={at:guide.at,factor,params:study.params,triangles:study.triangles,cast:scene.cast,
 hardware:{original:assembly(source),fitted:assembly(scene,study.fits)},
 original:match(source.cam,landmarks(source)),standing:match(source.cam,landmarks(scene,study.fits)),
 fitted:match(scene.cam,landmarks(scene,study.fits)),hands:contact(study.fits.medic),fits:study.fits};
writeFileSync(join(out,'marks.json'),JSON.stringify(report,null,2));
writeFileSync(join(out,'index.html'),readFileSync(new URL('./slate-fit-review.html.in',import.meta.url)));
console.log(report.original.rms,report.standing.rms,report.fitted.rms);
