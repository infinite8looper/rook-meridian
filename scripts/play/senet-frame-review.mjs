import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {compareDoor,door51} from '../compare-door.mjs';
export default async function review(play){
 const read=play.evaluate,home=await read("location.href");
 const go=async url=>{await read("location.assign("+JSON.stringify(url)+");true");await play.wait(1250)};
 const page=new URL(process.env.SENET_REVIEW);
 assert.ok(['localhost','127.0.0.1','[::1]'].includes(page.hostname),'Serve the paired review locally');
 page.search='?frame=66&area=face';page.hash='match';
 await go(page.href);
 await play.waitFor('document.querySelector("video")?.readyState>=2&&!clip.seeking');
 assert.equal(await read('frame()'),65);
 await play.shot('face');
 for(const [index,key] of ['hair','jacket','bench','yard','shot'].entries()){
  await play.clickSelector('#areas button:nth-child('+(index+2)+')');
  await play.wait(180);
  assert.ok(await read("area==='"+key+"'&&[...panels].every(c=>c.width===areas[area][3]&&c.getContext('2d').getImageData(10,10,1,1).data[3]===255)"));
  assert.ok(await read("document.documentElement.scrollWidth<=innerWidth"),key);
  if(key==='jacket'||key==='shot')await play.shot(key);
 }
 await play.clickSelector('#match ~ nav [data-step="1"]');await play.waitFor("!clip.seeking&&frame()===66");
 assert.ok(await read("document.querySelector('#mark').href.endsWith('?frame=67&area=shot#match')"));
 await play.clickSelector('#wipe');
 await play.waitFor("!mix.hidden&&pair.classList.contains('wipe')");
 const pos=await read("(()=>{const b=pair.getBoundingClientRect();return [b.left,b.width,b.top+Math.min(80,b.height/2)]})()");
 if(await read("innerWidth<580")){
  await play.touch(pos[0]+pos[1]*.22,pos[2]);
  await play.waitFor("slide.value==='22'");
 }
 await play.drag(pos[0]+pos[1]*.5,pos[2],pos[0]+pos[1]*.37,pos[2],{steps:8,ms:320});
 await play.waitFor("slide.value==='37'");
 const marked=await read("document.querySelector('#mark').href");
 assert.ok(marked.endsWith('?frame=67&area=shot&split=37#match'),marked);
 await go(marked);
 await play.waitFor("clip.readyState>=2&&!clip.seeking&&frame()===66");
 assert.ok(await read("split&&slide.value==='37'&&area==='shot'&&panels[0].clientHeight===panels[1].clientHeight"));
 await play.shot('split');
 const bounds="JSON.stringify([...panels].map(c=>c.getBoundingClientRect().toJSON()))";
 const box=await read(bounds);
 for(const percent of [100,0]){
  if(await read('innerWidth<580'))await play.clickSelector('#flip');
  else await play.tap('KeyB');
  await play.waitFor("slide.value==='"+percent+"'&&pair.classList.contains('full')");
  assert.equal(await read(bounds),box,'Flipping changed the framing');
  assert.ok(await read("clip.paused&&frame()===66&&document.querySelector('#mark').href.endsWith('&split="+percent+"#match')"));
  await play.shot(percent?'game':'painting');
 }
 await play.clickSelector('#restore');
 assert.equal(await read("document.querySelector('#mark').href"),marked);
 assert.ok(await read("document.documentElement.scrollWidth<=innerWidth"));
 await play.clickSelector('#edges');
 await play.waitFor("tracing&&clip.paused&&!pair.offsetHeight&&traces.offsetHeight>0");
 await play.shot('outlines');
 await play.clickSelector('#areas button:nth-child(3)');
 const traced=await read("document.querySelector('#mark').href");
 assert.ok(traced.endsWith('?frame=67&area=jacket&split=37&trace=1#match'));
 await go(traced);
 await play.waitFor("clip.readyState>=2&&!clip.seeking&&frame()===66&&traces.querySelector('canvas').width===614");
 assert.ok(await read(`(()=>{
  const c=traces.querySelector('canvas');
  const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  let copper=0,blue=0;
  for(let i=0;i<pixels.length;i+=4){
   if(pixels[i]-pixels[i+2]>60)copper++;
   if(pixels[i+2]-pixels[i]>60)blue++;
  }
  return c.height===491&&blue>100&&copper>100&&document.documentElement.scrollWidth<=innerWidth;
 })()`));
 await play.shot('straps');
 await play.clickSelector('#edges');
 assert.ok(await read("traces.hidden&&split&&slide.value==='37'&&!pair.hidden"));
 await play.clickSelector('#areas button:nth-child(7)');
 await play.clickSelector('#detail summary');
 await play.waitFor("detail.open&&detail.querySelectorAll('tbody td').length===6");
 const values="[...detail.querySelectorAll('tbody td')].map(c=>Number(c.textContent))";
 const cloth=await read(values);
 play.note('Frame 67 · wet cloth · light, contrast, adjacent change · film and painting '+JSON.stringify(cloth));
 assert.ok(cloth.every(n=>n>0&&n<255)&&await read("area==='sleeve'&&document.documentElement.scrollWidth<=innerWidth"));
 await play.clickSelector('#flip');
 assert.deepEqual(await read(values),cloth);
 await play.clickSelector('#restore');
 await play.shot('cloth');
 await play.clickSelector('#areas button:nth-child(8)');
 assert.ok(await read("area==='cuff'&&document.querySelector('#region').textContent.includes('358 × 202')"));
 assert.notDeepEqual(await read(values),cloth);
 await play.clickSelector('#areas button:nth-child(9)');
 assert.ok(await read("document.querySelector('#mark').href.endsWith('?frame=67&area=buckle&split=37#match')"));
 await play.clickSelector('#edges');
 await play.clickSelector('#toggle');await play.waitFor('frame()>75');await play.clickSelector('#toggle');await play.waitFor('clip.paused');
 assert.ok(await read('!tracing&&!pair.hidden&&traces.hidden'));
 await play.waitFor("!detail.querySelector('table').hidden&&document.querySelector('#region').textContent.includes('Frame '+(frame()+1)+' ·')");
 await play.clickSelector('#listen');
 for(const cue of [2.2,3.29,4.08,6.45,7.56]){
  await play.clickSelector('#listeners [data-at="'+cue.toFixed(2)+'"]');
  await play.waitFor('!clip.seeking&&frame()==='+Math.floor(24*cue));
  assert.ok(await read("!listeners.hidden&&listeners.querySelector('canvas').getContext('2d').getImageData(130,90,1,1).data[3]===255"));
 }
 const link=await read("document.querySelector('#mark').href");
 assert.ok(link.endsWith('&listeners=1#match'));
 await go(link);
 await play.waitFor("clip.readyState>=2&&!clip.seeking&&frame()===181");
 assert.ok(await read("!listeners.hidden&&document.documentElement.scrollWidth<=innerWidth"));
 await play.shot('listeners');
 await play.clickSelector('#pin');
 await play.clickSelector('#stance');
 await play.clickSelector('#listeners [data-at="2.20"]');
 await play.waitFor("!clip.seeking&&frame()===52&&pinned.n===182");
 const compare=await read("document.querySelector('#mark').href");
 assert.ok(compare.endsWith('&pin=182&stance=1&listeners=1#match'));
 await go(compare);
 await play.waitFor("!clip.seeking&&frame()===52&&pinned?.n===182&&!motion.hidden");
 assert.ok(await read(`(()=>{
  const [then,room,now]=motion.querySelectorAll('canvas');
  const pixels=c=>c.getContext('2d').getImageData(0,0,420,660).data;
  const a=pixels(then),b=pixels(now);
  return then.width===420&&now.height===660&&!room.hidden&&a.some((v,i)=>Math.abs(v-b[i])>60)&&
   document.documentElement.scrollWidth<=innerWidth;
 })()`));
 const still=await play.shot('stance');
 await play.clickSelector('#pin');
 assert.ok(await read("motion.hidden&&!document.querySelector('#mark').href.includes('pin=')"));
 // Measure the decoded performance, not the animation parameters. Keep
 // each rectangle inside a face so the rain and vehicles cannot substitute
 // for a missing reaction. The measurements flag frozen pixels only.
 const report={receipt:await read("document.body.innerText.match(/Captured [^\\n]+/)?.[0]"),reactions:[],materials:{}};
 for(const [name,first,last,x,y] of [['Kade',61,79,386,76],['Tobin',88,117,544,59],['Rook',155,175,138,80]]){
  page.search='?frame='+last+'&area=face&pin='+first+'&listeners=1';
  await go(page.href);
  await play.waitFor('!clip.seeking&&frame()==='+(last-1)+'&&pinned?.n==='+first+'&&!motion.hidden');
  const difference=await read(`(()=>{
   const [a,b]=Array.from(motion.querySelectorAll('figure canvas:last-child'),c=>
    c.getContext('2d').getImageData(${x},${y},32,32).data);
   let total=0;
   for(let i=0;i<a.length;i++)if(i%4!==3)total+=Math.abs(a[i]-b[i]);
   return total/(32*32*3);
  })()`);
  report.reactions.push({name,first,last,x,y,meanChannelChange:difference});
  play.note(name+' · frames '+first+' and '+last+' · mean channel change '+difference.toFixed(2));
  assert.ok(difference>1,name+' reaction is indistinguishable from a held frame');
 }
 page.search='?frame=67&area=shot';
 await go(page.href);
 await play.waitFor('!clip.seeking&&frame()===66&&clip.readyState>=2&&painting.naturalWidth>0');
 for(const key of Object.keys(door51.materials)){
  const index=await read('Object.keys(areas).indexOf('+JSON.stringify(key)+')+1');
  assert.ok(index>0,'Regenerate the comparison page to include '+key);
  await play.clickSelector('#areas button:nth-child('+index+')');
  assert.ok(await read(`area==='${key}'&&frame()===66&&!clip.seeking`));
  const [rect,film,painting]=await read('[areas[area].slice(1,5), ...[...panels].map(sample)]');
  report.materials[key]={frame:67,rect,film,painting};
  // Save both native canvas buffers, including on narrow viewports where
  // the responsive comparison scales them down to fit the page.
  for(const [i,source] of ['film','painting'].entries()){
   const png=await read(`panels[${i}].toDataURL('image/png').split(',')[1]`);
   await writeFile(join(dirname(still),`67-${key}-${source}.png`),Buffer.from(png,'base64'));
  }
 }
 await writeFile(still.replace(/\.png$/,'.json'),JSON.stringify(report,null,2)+'\n');
 const flags=compareDoor(report);
 for(const flag of flags)play.note(flag);
 await go(home);play.assertNoErrors();
 assert.equal(flags.length,0,'Check these crops against the painting and door51 before accepting the new take\n'+flags.join('\n'));
}
