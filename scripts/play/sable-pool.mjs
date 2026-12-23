// Use the night class pilot right after selling floats at Sable Anchor. For a
// composition check only, POOL_STAGE=1 creates a separate staged visit.
import assert from 'node:assert/strict';
export default async function pool(play){
 const read=play.evaluate;
 const click=async name=>{await play.clickSelector('[data-action="'+name+'"]');await play.wait(650)};
 if(process.env.POOL_STAGE==='1'){
  const {game}=await import('./seed-chapter.mjs');
  const {run}=game();
  const pilot=JSON.parse(run(`p=newPilot('free');p.system='Galileo';p.port='Padua Base';p.rep['Liberty Rogues']=60;
   p.swimSchool={water:true,class:'night',floats:true,stroke:0};JSON.stringify(p)`));
  play.note('Staged Sable Anchor room study. No flight.');
  await play.loadSave(pilot);
 }else await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await read("swimDesk()==='line'&&p.swimSchool.class==='night'&&p.swimSchool.stroke===0"));
 await click('dock:bar');
 await play.waitFor('!!document.querySelector(".sable-pool")');
 const lights=async n=>{
  assert.deepEqual(await read('[document.querySelectorAll(".sable-pool i.pull").length,document.querySelectorAll(".swim-relay i.lit").length]'),[n,n]);
  assert.ok(await read(`[...document.querySelectorAll('.sable-pool i')].every(el=>{
   const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
   const front=document.elementFromPoint(x,y);
   return !!front&&(!!front.closest('.tank-window')||!front.closest('.leftcard'));
  })`));
 };
 const checkFloat=async stroke=>{
  const result=await read(`(()=>{
   const s=portMotion,f=s.float;
   const pose=tankLane(tankStroke(f,s.t)),rect=s.el.getBoundingClientRect();
   const x=rect.left+pose.x*rect.width/1672,y=rect.top+pose.y*rect.height/941;
   const box=s.el.parentNode.getBoundingClientRect();
   const ink=s.g.getImageData(pose.x-672-14,pose.y-394-10,28,12).data;
   let cork=0;
   for(let j=0;j<ink.length;j+=4)if(ink[j+3]>200&&ink[j]>170&&ink[j+1]<160&&ink[j+2]<95)cork++;
   return {step:f.step,travel:tankStroke(f,s.t),visible:x>=box.left&&x<box.right&&y-7>=box.top&&y<box.bottom,cork};
  })()`);
  play.note(JSON.stringify(result));
  assert.equal(result.step,stroke);assert.ok(result.visible&&result.cork>6);
  return result.travel;
 };
 const patch=()=>read(`(()=>{const g=portMotion.g;
  const pixels=(x,y,w,h)=>Array.from(g.getImageData(x-672,y-394,w,h).data);
  return [pixels(1125,461,22,11),pixels(1224,574,16,12),pixels(1617,492,5,10)];
 })()`);
 await lights(3);await play.shot('three');
 const [pool,face,ladder]=await patch();
 await play.wait(800);
 const [wave,plate,rail]=await patch();
 assert.ok(plate.every(v=>!v)&&rail.every(v=>!v));
 assert.deepEqual(plate,face);assert.deepEqual(rail,ladder);
 assert.notDeepEqual(wave,pool);
 await play.shot('reflections');
 assert.equal(await checkFloat(0),0);
 await play.clickSelector('.manual-reel summary');
 await click('swim:0/-1');await lights(3);assert.equal(await checkFloat(0),0);
 await play.shot('retry');
 await click('swim:0/1');await lights(2);
 const moving=await checkFloat(1);assert.ok(moving>0&&moving<1);
 await play.shot('two');
 await click('swim:1/0');await lights(1);await play.shot('one');
 for(const [i,move] of [[2,-1],[3,0],[4,1],[5,1]]){
  await lights(move+2);await click('swim:'+i+'/'+move);
  if(i===4){await play.wait(750);assert.equal(await checkFloat(5),5);await play.shot('last-kick')}
 }
 assert.equal(await read('swimDesk()'),'finish');
 await play.wait(800);assert.equal(await checkFloat(6),6);
 await play.shot('boots');
 await play.clickSelector('.leftcard details.section summary');
 await play.wait(350);
 assert.ok(await read(`[...document.querySelectorAll('.leftcard details[open]')].some(d=>['Cedar Anchor','Silver Landing','525','345'].every(t=>d.textContent.includes(t)))`));
 await play.shot('homeward');
 await click('dock:concourse');
 assert.equal(await read('document.querySelectorAll(".sable-pool").length'),0);
 play.assertNoErrors();
}
