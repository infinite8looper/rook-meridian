// Start at Eisenmark with an earned tin-kettle.json. Inspect the full game
// and the same view before the landing camera's aspect and zoom crop.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {dirname,join} from 'node:path';

// Registered 224 × 96 crop within the original 2172 × 724 painting.
// Edge energy catches softened brushwork even when the colours agree.
function compareLighter(original,live,width=224){
 const report={};
 for(const [name,x,y,w,h] of [
  ['mast',96,7,25,21],['truss',45,26,138,13],['windows',82,38,47,14],
  ['bow',23,49,59,21],['rail',82,50,124,10],['wash',38,62,96,15],
  ['lamps',88,74,39,18]
 ]){
  let sum=0,error=0,edge=0,refEdge=0,warm=0,refWarm=0;
  for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
   const k=4*(j*width+i);
   for(let c=k;c<k+3;c++){
    sum+=live[c]-original[c];
    error+=Math.abs(live[c]-original[c]);
    edge+=Math.abs(live[c]-live[c-4])+Math.abs(live[c]-live[c-width*4]);
    refEdge+=Math.abs(original[c]-original[c-4])+Math.abs(original[c]-original[c-width*4]);
   }
   warm+=Math.max(0,live[k]-live[k+2]-32);
   refWarm+=Math.max(0,original[k]-original[k+2]-32);
  }
  const round=x=>Math.round(100*x)/100;
  report[name]={error:round(error/(3*w*h)),bias:round(sum/(3*w*h)),detail:round(edge/Math.max(1,refEdge)),warm:round(warm/Math.max(1,refWarm))};
 }
 return report;
}

export default async function barge(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("mode==='station'&&!!dockVista?.camera?.atmosphere?.water");
 await play.clickSelector('[data-action="apron"]');
 await play.wait(500);
 assert.ok(await read("p.system==='New Berlin'&&!!dockVista.camera.atmosphere.water.barge"));
 const version=await read("document.querySelector('script[src*=\"rook-meridian.js\"]')?.src.split('?v=')[1]");
 const rate=await read(`(async()=>{
  const a=dockVista.camera.atmosphere,start=dockVista.elapsed;
  let last=a.last,changes=0;
  while(dockVista.elapsed-start<2){
   await new Promise(requestAnimationFrame);
   if(a.last!==last){changes++;last=a.last}
  }
  return changes/(dockVista.elapsed-start);
 })()`);
 play.note('Game '+version+' · '+rate.toFixed(1)+' harbour updates per game second');
 await read('window.resumeQuay=updatePortVista;updatePortVista=()=>{};true');
 try{
  // At second 64 the ship crosses the quay post. Measure actual pixels
  // with the post present, then with only its foreground mask removed.
  const post=await read(`(()=>{
   const a=dockVista.camera.atmosphere,front=a.boat.front;
   const x=Math.round(96*a.sx),y=Math.round(199*a.sy),h=Math.round(18*a.sy);
   const column=c=>c.getContext('2d').getImageData(x,y,1,h).data;
   const reference=column(a.base);
   function error(){
    a.last=-1;dockVista.elapsed=64;renderPortVista();
    return column(a.canvas).reduce((n,v,i)=>n+Math.abs(reference[i]-v),0)/(3*h);
   }
   const covered=error();
   try{
    a.boat.front=front.filter((_,i)=>i!==1);
    return [covered,error()];
   }finally{a.boat.front=front}
  })()`);
  play.note('Quay post mean error with and without foreground mask '+post.join(' / '));
  assert.ok(post[1]>1&&post[0]<post[1]*.5);
  let dir;
  for(const [name,t] of [['station',488],['clearing',496],['channel',506],['bend',515],['departed',534]]){
   await read('dockVista.elapsed='+t+';renderPortVista();true');
   dir=dirname(await play.shot(name));
   const camera='dockVista.camera.atmosphere';
   if(name==='station'){
    const match=await read(`(()=>{
     const art=Art.image(dockVista.plan.horizon),live=dockVista.camera.atmosphere.canvas;
     if(art.width!==2172||art.height!==724||art.width!==live.width||art.height!==live.height)return null;
     const ctx=motionCanvas(224,96).getContext('2d',{willReadFrequently:true});
     function crop(image){
      ctx.drawImage(image,-1600,-320);
      return ctx.getImageData(0,0,224,96).data;
     }
     return (${compareLighter})(crop(art),crop(live));
    })()`);
    assert.ok(match,'Register the lighter against the new painting dimensions');
    await writeFile(join(dir,'lighter.json'),JSON.stringify({version,time:t,match},null,2)+'\n');
    // Guard against a shifted vessel, flat windows or disappearing lamps.
    // Still review the film for crawling edges and displaced reflections.
    for(const [part,limit] of Object.entries({mast:25,truss:26,windows:19,bow:15,rail:9,wash:35,lamps:25})){
     assert.ok(match[part].error<limit,part+' differs from the painting · '+JSON.stringify(match[part]));
    }
    assert.ok(match.rail.detail>.72&&match.windows.detail>.72&&match.windows.warm>.7&&match.lamps.warm>.35,
     'Check wheelhouse, rubbing rail and reflected light · '+JSON.stringify(match));
   }
   for(const key of ['canvas',...(name==='station'?['base','original']:[])]){
    const src=key==='original'?'Art.image(dockVista.plan.horizon)':camera+'.'+key;
    const data=await read(`(()=>{const a=${src},c=motionCanvas(a.width,a.height);c.getContext('2d').drawImage(a,0,0);return c.toDataURL().split(',')[1]})()`);
    await writeFile(join(dir,(key==='canvas'?name+'-plate':key)+'.png'),Buffer.from(data,'base64'));
   }
  }
  // Each run feeds only fresh viewport PNGs to the encoder. No frame
  // directory or earlier movie is consulted, even if a capture fails.
  if(process.env.EISENMARK_FILM==='1'){
   const fps=24,frames=16*fps,start=485;
   const encoder=spawn('ffmpeg',['-nostdin','-v','error','-n','-f','image2pipe','-framerate',String(fps),'-i','pipe:0',
    '-an','-c:v','libx264','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart',join(dir,'barge.mp4')],{stdio:['pipe','ignore','inherit']});
   const finished=once(encoder,'close');
   try{
    for(let i=0;i<frames;i++){
     const tick=await read('dockVista.elapsed='+(start+i/fps)+';renderPortVista();dockVista.camera.atmosphere.last');
     assert.equal(tick,start*fps+i);
     const png=await readFile(await play.shot('current-frame'));
     if(!encoder.stdin.write(png))await once(encoder.stdin,'drain');
    }
   }finally{encoder.stdin.end()}
   assert.equal((await finished)[0],0);
   await writeFile(join(dir,'film.json'),JSON.stringify({version,start,fps,frames,rate},null,2)+'\n');
   await writeBargeReview(dir);
  }
 }finally{
  await read('updatePortVista=window.resumeQuay;delete window.resumeQuay');
 }
 play.assertNoErrors();
}

// The review page belongs to this private take. Only bind it to media that
// was actually written, using the new bytes to invalidate cached playback.
export async function writeBargeReview(dir){
 const template=await readFile(new URL('./eisenmark-barge.html',import.meta.url),'utf8');
 async function captured(name){
  const bytes=await readFile(join(dir,name));
  assert.ok(bytes.length,'Empty capture '+name);
  return name+'?capture='+createHash('sha256').update(bytes).digest('hex').slice(0,16);
 }
 const html=template.replaceAll('{{film}}',await captured('barge.mp4')).replaceAll('{{poster}}',await captured('station.png'));
 await writeFile(join(dir,'index.html'),html);
}
