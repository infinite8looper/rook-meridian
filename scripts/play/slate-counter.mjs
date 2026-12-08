// node scripts/play/slate-counter.mjs <compiled game> <output> [webgl|canvas]
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {startChrome,startServer,Tab} from '../menu-walk/browser.mjs';

const [build,out,engine='webgl']=process.argv.slice(2);
if(!build||!out)throw Error('Supply a built game and an evidence directory');
await mkdir(out,{recursive:true});
const port=Number(process.env.ROOK_CAPTURE_PORT)||(engine==='canvas'?29956:29952);
const server=await startServer(build,port);
const chrome=await startChrome(port+1,process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
try{
 for(const [layout,width,height] of [['desktop',1366,850],['portrait',390,844]]){
  const tab=await Tab.open(chrome.endpoint,60000);
  const evaluate=expression=>tab.evaluate(expression);
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride',{width,height,mobile:layout==='portrait',deviceScaleFactor:1});
  const noGL=engine==='canvas'?"const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return /webgl/i.test(kind)?null:get.call(this,kind,...args)};":'';
  await tab.send('Page.addScriptToEvaluateOnNewDocument',{source:noGL+"window.freezeBroth=false;window.requestAnimationFrame=((raf)=>fn=>fn.name==='gameLoop'&&window.freezeBroth?(window.heldFrame=fn,0):raf(fn))(requestAnimationFrame);"});
  await tab.send('Page.navigate',{url:server.url});
  await tab.waitFor("typeof renderer!=='undefined'&&mode==='home'");
  await evaluate(`p=newPilot('classic');p.chapter=7;p.system='New Tokyo';p.port='Shinagawa Station';
   p.mission=null;spawnLocal(true);stationPage('concourse');true`);
  async function click(action){
   const point=await tab.call(a=>{
    const button=document.querySelector('[data-action="'+a+'"]');button.scrollIntoView({block:'center'});
    const box=button.getBoundingClientRect();return [box.x+box.width/2,box.y+box.height/2];
   },action);await tab.clickAt(...point);
  }
  await click('dock:yard');
  await tab.waitFor("portMotion?.art==='slate-noodle-counter'&&portMotion.patches&&portMotion.t>.6");
  const first=await evaluate("({engine:renderer.gl?'webgl':'canvas',hot:portMotion.visible.map(p=>p.bowl.x)})");
  assert.equal(first.engine,engine);
  assert.deepEqual(first.hot,layout==='desktop'?[771]:[]);
  for(let i=0;i<14&&!await evaluate(`!!ui.querySelector('[data-action="yard:later"]')`);i++){
   const choice=await evaluate(`!!ui.querySelector('[data-action="yard:warn"]')`);
   await click(choice?'yard:warn':'yard:next');
  }
  await click('yard:later');
  assert(await evaluate('p.yardDeferred&&!portMotion?.drawRoom'));
  await click('pause');await click('home');await tab.send('Page.reload');
  await tab.waitFor("typeof mode!=='undefined'&&mode==='home'");await click('campaigns');await click('slot:classic');
  if(!await evaluate("lastPortTab==='yard'"))await click('dock:yard');
  await tab.waitFor("portMotion?.art==='slate-noodle-counter'&&portMotion.patches&&portMotion.t>.6");
  const resumed=await evaluate("({heated:p.yardDeferred,promise:p.yardPromise,hot:portMotion.visible.map(p=>p.bowl.x),text:ui.innerText})");
  assert(resumed.heated&&resumed.promise==='warn'&&resumed.text.includes('back burner'));
  assert.deepEqual(resumed.hot,layout==='desktop'?[771,374]:[374]);
  await evaluate('window.freezeBroth=true;true');await tab.waitFor('!!window.heldFrame');
  const frames=[];
  for(const [sample,t] of [1,1.55,2.2].entries()){
   await evaluate('portMotion.t='+t+';portMotion.drawRoom(portMotion,0);true');
   const {data}=await tab.send('Page.captureScreenshot',{format:'png'});
   frames.push(data);await writeFile(out+'/'+layout+'-'+sample+'.png',Buffer.from(data,'base64'));
  }
  const diff=await tab.call(async shots=>{
   const w=innerWidth,h=innerHeight,canvas=document.createElement('canvas');
   canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{willReadFrequently:true});
   const pixels=await Promise.all(shots.map(async shot=>{
    const image=new Image();image.src='data:image/png;base64,'+shot;await image.decode();
    ctx.drawImage(image,0,0);return ctx.getImageData(0,0,w,h).data;
   }));
   const regions=portMotion.visible.map(p=>p.el.getBoundingClientRect()),strong=regions.map(()=>0);
   let fixed=0,leaks=0;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const r=regions.findIndex(b=>x>=b.left-2&&x<=b.right+2&&y>=b.top-2&&y<=b.bottom+2);
    const i=(y*w+x)*4;let delta=0;
    for(let j=1;j<pixels.length;j++)for(let c=0;c<3;c++)delta=Math.max(delta,Math.abs(pixels[j][i+c]-pixels[0][i+c]));
    if(r<0){fixed++;if(delta>2)leaks++}else if(delta>14)strong[r]++;
   }
   const patch=portMotion.patches.find(p=>p.bowl===slateBowls.returned),cleared=[];
   for(const [a,b] of slateChopsticks){
    const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
    cleared.push(patch.ctx.getImageData(Math.floor((x-patch.left)*patch.scale),Math.floor((y-patch.top)*patch.scale),1,1).data[3]);
   }
   return {fixed,leaks,strong,cleared};
  },frames);
  assert.equal(diff.leaks,0,JSON.stringify(diff));assert(diff.strong.every(n=>n>100),JSON.stringify(diff));assert(diff.cleared.every(n=>n<3));
  await click('yard:next');await click('yard:next');await click('yard:sign');
  assert.equal(await evaluate('p.mission.index'),7);assert.deepEqual(tab.exceptions,[]);
  await writeFile(out+'/'+layout+'.json',JSON.stringify({first,resumed,diff,signed:7},null,2));
  console.log(layout,diff);await tab.close();
 }
}finally{await chrome.close();await server.close()}
