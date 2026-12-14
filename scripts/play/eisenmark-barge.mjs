// Start at Eisenmark with an earned tin-kettle.json. Inspect the full game
// and the same view before the landing camera's aspect and zoom crop.
import assert from 'node:assert/strict';
import {copyFile,readFile,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {dirname,join} from 'node:path';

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
   await copyFile(new URL('./eisenmark-barge.html',import.meta.url),join(dir,'index.html'));
  }
 }finally{
  await read('updatePortVista=window.resumeQuay;delete window.resumeQuay');
 }
 play.assertNoErrors();
}
