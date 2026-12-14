// Inspect the original camera and verify the direct links to the paired film.
import assert from 'node:assert/strict';
export default async function reviewTurn(play){
 const url=new URL(process.env.SENET_REVIEW),read=play.evaluate;
 assert.ok(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
 const home=await read('location.href');
 const go=async href=>{await read('location.assign('+JSON.stringify(href)+');true');await play.wait(1200)};
 url.search='';url.hash='sequence';await go(url.href);
 await play.waitFor("document.querySelector('#sequence')?.open&&sources.size===6&&!loadingSheet");
 assert.deepEqual(await read('[...sources.keys()]'),[0,25,43,67,121,182]);
 assert.ok(await read("clip.paused&&clip.muted&&frame()===0"));
 const points=await read(`[...sheet.querySelectorAll('canvas')].map(c=>[c.width,c.height,sample(c)[0]])`);
 assert.ok(points.every(([w,h,light])=>w===698&&h===565&&light>8));
 assert.equal(new Set(points.map(p=>p[2])).size,6);
 await read('sequence.scrollIntoView()');
 await play.shot('turn');
 for(const key of ['face','jacket','shot','turn']){
  await play.clickSelector('[data-region="'+key+'"]');
  assert.ok(await read(`regionKey==='${key}'&&document.documentElement.scrollWidth<=innerWidth&&[...sheet.querySelectorAll('canvas')].every(c=>c.width===areas[regionKey][3]&&c.height===areas[regionKey][4])`));
  if(key==='jacket')await play.shot('collar');
 }
 const link=await read('sheet.children[3].href');
 assert.ok(link.endsWith('?frame=67&area=turn#match'));
 await go(link);
 await play.waitFor("!!document.querySelector('#match')&&clip.readyState>=2&&!clip.seeking&&frame()===66");
 assert.ok(await read("area==='turn'&&!sequence.open&&sources.size===0"));
 const light=await read('sample(panels[0])[0]');
 assert.ok(Math.abs(light-points[3][2])<1,'Frame 67 changed when opening its comparison');
 await play.shot('compare');await go(home);play.assertNoErrors();
}
