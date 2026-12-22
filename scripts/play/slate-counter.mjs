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
 for(const [layout,width,height] of [['desktop',1360,765],['phone',667,375]]){
  const tab=await Tab.open(chrome.endpoint,60000);
  const evaluate=expression=>tab.evaluate(expression);
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride',{width,height,mobile:layout==='phone',deviceScaleFactor:1});
  const noGL=engine==='canvas'?"const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return /webgl/i.test(kind)?null:get.call(this,kind,...args)};":'';
  if(noGL)await tab.send('Page.addScriptToEvaluateOnNewDocument',{source:noGL});
  await tab.send('Page.navigate',{url:server.url});
  await tab.waitFor("typeof renderer!=='undefined'&&mode==='home'");
  await evaluate(`p=newPilot('classic');Object.assign(p,{chapter:7,rank:14,metHasumi:true,system:'New Tokyo',port:'Shinagawa Station'});
   p.mission=null;spawnLocal(true);stationPage('concourse');true`);
  async function click(action){
   const point=await tab.call(a=>{
    const button=document.querySelector('[data-action="'+a+'"]');button.scrollIntoView({block:'center'});
    const box=button.getBoundingClientRect();return [box.x+box.width/2,box.y+box.height/2];
   },action);await tab.clickAt(...point);
  }
  const shots=[];
  async function check(cue,art,shot){
   const state=await evaluate(`({cue:yardLines('offer')[p.mission?.yardLine??p.yardBookmark??0],art:storyBackdrop,
    marks:!!p.ondaMarks,back:!!p.yardPassBack,label:ui.querySelector('.vlabel')?.textContent})`);
   assert.equal(state.cue,cue);assert.equal(state.art,art);
   if(!shot)return state;
   await tab.waitFor(`!!Art.image('art/${art}.webp')&&!backdrop.querySelector('.story-dissolve')`);
   await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
   const {data}=await tab.send('Page.captureScreenshot',{format:'jpeg',quality:92});
   await writeFile(out+'/'+layout+'-'+shot+'.jpg',Buffer.from(data,'base64'));
   shots.push({shot,...state});return state;
  }
  assert.equal(await evaluate("renderer.gl?'webgl':'canvas'"),engine);
  await click('dock:yard');
  const meal='slate-noodle-counter',pass='slate-night-pass',watch='slate-night-watch';
  for(const cue of ['bowl','brass','law','glove','name']){
   await check(cue,['glove','name'].includes(cue)?pass:meal,cue==='bowl'||cue==='glove'?cue:null);
   await click('yard:next');
  }
  for(const [shot,back] of [['front',false],['marks',true],['return',false]]){
   if(shot!=='front')await click('yard:turn');
   await tab.waitFor(`!!counter.view&&!counter.view.turn&&Math.cos(counter.heading)*${back?-1:1}>.95`);
   const state=await check('fired',pass,shot);
   assert.equal(state.back,back);assert.equal(state.marks,shot!=='front');
   assert.match(state.label,back?/Six pencil marks/:/06:12/);
  }
  for(const cue of ['ask','answer','choice']){
   await click('yard:next');await check(cue,watch,cue==='choice'?cue:null);
  }
  const reply=layout==='desktop'?'warn':'roll';
  await click('yard:'+reply);await check(reply,watch);
  await click('yard:next');await check(reply+'Reply',watch);
  await click('yard:next');await check('offer',watch);
  await click('yard:later');
  assert(await evaluate('p.yardDeferred'));
  await click('pause');await click('home');await tab.send('Page.reload');
  await tab.waitFor("typeof mode!=='undefined'&&mode==='home'");await click('campaigns');await click('slot:classic');
  if(!await evaluate("lastPortTab==='yard'"))await click('dock:yard');
  await check('returnSeat',meal,'seat');
  assert.equal(await evaluate('p.yardPromise'),reply);
  assert(await evaluate('p.ondaMarks'));
  await click('yard:next');await check(reply==='warn'?'returnLamp':'returnRoll',watch);
  await click('yard:next');await check('returnOffer',watch);
  await click('yard:sign');await check('toast',meal,'toast');
  assert.equal(await evaluate('p.mission.index'),7);assert.deepEqual(tab.exceptions,[]);
  await writeFile(out+'/'+layout+'.json',JSON.stringify({engine,shots,reply,signed:7},null,2));
  console.log(layout,engine,reply,shots.length+' views');await tab.close();
 }
}finally{await chrome.close();await server.close()}
