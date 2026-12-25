// Read the rendered take and painting. The open vowel guided dental seating.
// Do not feed image landmarks back to the rig or retime the voice.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
const dir=process.argv[2];
if(!dir)throw Error('Pass the rehearsal directory with turn.mp4 and sweep.json');
const here=name=>join(dir,name);
const sweep=JSON.parse(readFileSync(here('sweep.json')));
const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',here('turn.mp4')])).streams[0];
if(sweep.length!==160||info.width!==1672||info.height!==942||Number(info.nb_frames)!==sweep.length||
 info.r_frame_rate!=='60/1'||sweep.some((p,i)=>Math.abs(i-p.age*60)>.001||!Number.isFinite(p.speech?.gap)))
 throw Error('Use the 60 Hz close-up rehearsal');
const centre=[807,801],distance=({plate:[x,y]})=>Math.hypot(x-centre[0],y-centre[1]);
const tag=sweep.reduce((best,q,i)=>distance(q)<distance(sweep[best])?i:best,0);
// Local apex of the same utterance in a quarter-second on either side.
const apex=sweep.reduce((best,q,i)=>Math.abs(i-tag)<=15&&q.speech.gap>sweep[best].speech.gap?i:best,tag);
const captures={};
copyFileSync('docs/reference/motor-pool/vowel.png',here('vowel.png'));
// Fix the inspection times before reading the images. At 144 the
// painted key overshoots the push. Never seek by proximity to it.
copyFileSync('docs/reference/motor-pool/rounded.png',here('rounded-guide.png'));
copyFileSync('docs/reference/motor-pool/inbetween.png',here('between-guide.png'));
for(const [name,frame] of Object.entries({tag,apex,rounded:155,between:144})){
 const src='vowel-'+name+'.png';
 execFileSync('ffmpeg',['-v','error','-y','-i',here('turn.mp4'),'-vf',
  'select=eq(n\\,'+frame+'),crop=1672:941:0:0:exact=1','-frames:v','1',here(src)]);
 const q=sweep[frame];
 if(name==='tag'||name==='apex')captures[name]={frame,src,gap:q.speech.gap,centre:q.plate,distance:distance(q)};
}
const template=readFileSync(new URL('motor-vowel.html.in',import.meta.url),'utf8');
writeFileSync(here('vowel.html'),template.replace('__CAPTURES__',JSON.stringify(captures)));
console.log(captures);
