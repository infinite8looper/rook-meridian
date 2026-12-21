// Compare lossless stills, including the pixels softened by movie encoding.
// Keep the camera rectangle fixed within each row. A crop centred on each
// individual elbow would hide pose and registration errors.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';

export function sleeveReview(before,current){
 const rows=[
  ['Opening',0,'',834,330],
  ['Reach',132,'reach',794,300],
  ['Push',159,'slide',760,300]
 ];
 const cards=rows.map(([name,n,dir,x,y])=>{
  const inputs=[join(current,dir,'reference.png'),join(before,dir,'render.png'),join(current,dir,'render.png')];
  const file='sleeve-'+n+'.png';
  const panes=inputs.map((_,i)=>'['+i+':v]crop=426:426:'+x+':'+y+'[p'+i+']');
  execFileSync('ffmpeg',['-v','error','-y',...inputs.flatMap(path=>['-i',path]),
   '-filter_complex',panes.join(';')+';[p0][p1][p2]hstack=inputs=3',
   '-frames:v','1','-pix_fmt','rgb24',join(current,file)]);
  return `<section id="pose${n}">
<h2><a href="timing.html#frame=${n}">${name} · frame ${n} ↗</a></h2>
<div><span>Painting</span><span>Earlier take</span><span>Refitted sleeve</span></div>
<a href="${file}"><img width="1278" height="426" alt="${name}, from Kade’s shoulder plate to her cuff in the painting and both takes" src="${file}"></a>
</section>`;
 });
 writeFileSync(join(current,'sleeve.html'),`<!doctype html>
<html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hearth · Sleeve close-ups</title>
<style>
body{margin:2rem auto 4rem;width:min(96vw,1278px);background:#10171c;color:#ede9de;font:16px/1.45 system-ui}
h1{font-size:1.4rem;margin:0}h2{font-size:1rem;margin:1.5rem 0 .5rem}
p{max-width:75ch}a,span:last-child{color:#99e3ea}a:hover,a:focus-visible{color:white}
div{display:grid;grid-template-columns:repeat(3,1fr);text-align:center;background:#1d2a32;padding:.45rem 0;font-size:clamp(.78rem,2.6vw,1rem)}
span:first-child{color:#f6b76c}img{width:100%;height:auto;display:block}
</style>
<h1>Hearth · Kade’s key arm</h1>
<p>Follow the line from the shoulder plate to the cuff. Each row uses the same crop across all three images. Open an image at full size, or select a frame number to see the joints and mark a spot in the animation.</p>
${cards.join('\n')}</html>`);
}
