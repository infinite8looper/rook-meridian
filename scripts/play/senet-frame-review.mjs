import assert from 'node:assert/strict';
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
 await play.clickSelector('#toggle');await play.waitFor('frame()>75');await play.clickSelector('#toggle');await play.waitFor('clip.paused');
 await go(home);play.assertNoErrors();
}
