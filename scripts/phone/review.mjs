// Reading aid for a survey directory: prints what survey.json flagged and, with --sheets,
// tiles the screenshots into contact sheets (needs ImageMagick `magick`).
//   node scripts/phone/review.mjs <survey dir> [--sheets] [--only <stage|group,...>] [--width <css px per tile>]
// A contact sheet is for finding the shots worth opening. It does not replace opening them.
import {readFile,mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import path from 'node:path';

const dir=path.resolve(process.argv[2]||'.'),flags=process.argv.slice(3);
const option=name=>{const i=flags.indexOf('--'+name);return i<0?null:flags[i+1]};
const only=option('only')?.split(',');
const report=JSON.parse(await readFile(path.join(dir,'survey.json'),'utf8'));
const runs=report.stages.filter(s=>!only||only.includes(s.stage)||only.includes(s.group));
const list=(items,show)=>items.slice(0,6).map(show).join('; ')+(items.length>6?' … +'+(items.length-6):'');
console.log(report.driver+' · '+(report.userAgent||'')+' · '+(report.canvasRequested?'Canvas requested':'WebGL requested'));
for(const run of runs){
 console.log('\n'+(run.ok?'':'FAILED ')+run.stage+' '+run.orientation+' ('+run.seconds+'s)'+(run.error?'\n  error: '+run.error:''));
 if(Object.keys(run.checks).length)console.log('  checks: '+JSON.stringify(run.checks));
 const missed=run.taps.filter(t=>t.missing).map(t=>t.selector);
 if(missed.length)console.log('  absent optional controls: '+missed.join(', '));
 const taps=run.taps.filter(t=>!t.missing&&Math.min(t.w,t.h)<43.5);
 if(taps.length)console.log('  tapped under 44 px: '+list(taps,t=>t.label+' '+t.w+'×'+t.h));
 for(const shot of run.shots){
  const c=shot.controls,lines=[];
  if(shot.error){console.log('  '+shot.file+': measure failed '+shot.error);continue}
  if(c.offscreen.length)lines.push('off screen: '+list(c.offscreen,o=>o.label+' ('+o.outsidePx+'px)'));
  if(c.clipped.length)lines.push('clipped: '+list(c.clipped,o=>o.label+' ('+o.clippedPx+'px)'));
  if(c.covered.length)lines.push('covered: '+list(c.covered,o=>o.label+' under '+o.under));
  if(c.overlaps.length)lines.push('overlap: '+list(c.overlaps,o=>o.a+' / '+o.b+' '+o.w+'×'+o.h));
  if(c.under44Count)lines.push(c.under44Count+' targets under 44 px, smallest '+c.smallestTarget.label+' '+c.smallestTarget.w+'×'+c.smallestTarget.h);
  if(shot.fonts.under12Count)lines.push(shot.fonts.under12Count+' texts under 12 px, smallest '+shot.fonts.smallestPx+' "'+shot.fonts.smallestText+'"');
  if(shot.canvasText.under9OnScreen.length)lines.push('canvas text under 9 px: '+shot.canvasText.under9OnScreen.slice(0,5).join(' | '));
  if(shot.viewport.layoutWidth>shot.viewport.width+1)lines.push('page is wider than the screen: '+shot.viewport.layoutWidth+' > '+shot.viewport.width);
  if(shot.consoleErrors.length)lines.push('console: '+shot.consoleErrors.slice(0,3).join(' | '));
  console.log('  '+shot.file+' ['+shot.renderer+' '+shot.viewport.width+'×'+shot.viewport.height+'@'+shot.viewport.dpr+']'+(lines.length?'\n    '+lines.join('\n    '):' clean'));
 }
}
if(flags.includes('--sheets')){
 const width=Number(option('width')||390),sheets=path.join(dir,'sheets');
 await mkdir(sheets,{recursive:true});
 for(const orientation of ['portrait','landscape']){
  const files=runs.filter(r=>r.orientation===orientation).flatMap(r=>r.shots.map(s=>s.file));
  const per=orientation==='portrait'?4:2,tile=orientation==='portrait'?width:Math.round(width*2.1);
  for(let i=0;i<files.length;i+=per){
   const out=path.join(sheets,orientation+'-'+String(i/per+1).padStart(3,'0')+'.png'),group=files.slice(i,i+per);
   execFileSync('magick',[...group.map(f=>path.join(dir,f)),'-resize',tile+'x','-bordercolor','#202020','-border','3','+append',out],{stdio:['ignore','ignore','inherit'],timeout:60000});
   console.log(out+'  '+group.join('  '));
  }
 }
}
