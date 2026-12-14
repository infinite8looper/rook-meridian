// Run on the review page generated from three real lock captures.
import assert from 'node:assert/strict';

export default async function checkLockReview(play){
 const read=play.evaluate,url=new URL(process.env.LOCK_REVIEW);
 assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname));
 await read('location.assign('+JSON.stringify(url.href)+');true');
 await play.wait(650);
 await play.waitFor("!!document.querySelector('button[data-id]')");
 assert.ok(await read("document.documentElement.scrollWidth<=innerWidth"));
 for(const i of [1,0,2]){
  await play.clickSelector('[data-id="'+i+'"]');
  await play.waitFor(`document.querySelector('video').currentSrc.endsWith('/${i}.mp4')&&document.querySelector('video').currentTime>.15`,12000);
  assert.equal(await read('document.querySelector("button[aria-pressed=true]").dataset.id'),String(i));
  assert.ok(await read(`document.querySelector('#still').href.endsWith('/${i}.png')&&document.querySelector('video').videoWidth===1440`));
  await play.clickSelector('[data-rate=".5"]');
  await play.waitFor("document.querySelector('video').playbackRate===.5&&document.querySelector('video').currentTime>.1");
  await read("document.querySelector('video').currentTime=11;true");
  await play.waitFor("!document.querySelector('video').seeking");
  await play.shot('film-'+i);
  await play.clickSelector('[data-rate="1"]');
  await play.waitFor("document.querySelector('video').playbackRate===1&&document.querySelector('video').currentTime<1");
 }
 play.assertNoErrors();
}
