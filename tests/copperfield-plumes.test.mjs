import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Copperfield vapor moves the sampled cloud continuously across its wrap and leaves the outlet and exterior untouched',()=>{
 const {run}=game();
 const result=run(`(()=>{
  const width=128,height=96;
  const region={x:510,y:0,width,height,phase:0};
  let pixels;
  region.ctx={
   drawImage(){},createImageData(){return {data:new Uint8ClampedArray(width*height*4)}},
   getImageData(){const data=new Uint8ClampedArray(width*height*4);for(let i=0;i<data.length;i+=4)data.set([170,130,90,255],i);return {data}},
   putImageData(frame){pixels=frame.data}
  };
  region.mask={getContext:()=>({getImageData:()=>({data:new Uint8ClampedArray(width*height*4).fill(255)})})};
  region.flue=prepareCopperfieldFlue(region,copperfieldFlues[2],{},1,1);
  function red(x,y){return pixels[4*(y*width+x-region.x)]}
  function alpha(x,y){return pixels[4*(y*width+x-region.x)+3]}
  const wrap=3.8;
  paintCopperfieldFlue(region,wrap-.00001);const before=pixels.slice();
  paintCopperfieldFlue(region,wrap+.00001);
  const maxSeam=pixels.reduce((a,x,i)=>Math.max(a,Math.abs(x-before[i])),0);
  const core=alpha(567,38),lip=alpha(540,62),sky=alpha(612,3);
  // In the downwind lobe, density features move up and to the right even
  // after a long wait. Compare the same air parcel against a stationary pixel.
  const track=[];
  for(const t of [1,7234]){
   paintCopperfieldFlue(region,t);const first=pixels.slice();
   paintCopperfieldFlue(region,t+1);
   let follows=0,still=0,n=0;
   for(let y=25;y<40;y++)for(let x=559;x<582;x++){
    const i=4*(y*width+x-region.x);
    if(!first[i+3]||!alpha(x+8,y-7))continue;
    follows+=Math.abs(first[i]-red(x+8,y-7));still+=Math.abs(first[i]-red(x,y));n++;
   }
   track.push({follows,still,n});
  }
  return {core,lip,sky,maxSeam,track};
 })()`);
 assert.equal(result.core,255);
 assert.equal(result.lip,0);
 assert.equal(result.sky,0);
 assert.ok(result.maxSeam<=1);
 for(const r of result.track){assert.ok(r.n>160);assert.ok(r.follows<r.still*.65,JSON.stringify(r))}
});

test('tug exhaust is born at the pitched stack and rises downwind after its source moves away',()=>{
 const {run}=game();
 assert.ok(run(`(()=>{
  const profile=portAtmospheres.industrial,b={...profile.boat,phase:0},water={survey:profile.waterSurvey,pw:profile.size[0],phase:.73};
  const t=b.period*b.crossing/2,mouth=harborWaterline(b,harborVesselPose(b,t,water),b.stack);
  const fresh=copperfieldTugPuff(b,water,t,t),old=copperfieldTugPuff(b,water,t,t+2.75);
  const next=harborWaterline(b,harborVesselPose(b,t+2.75,water),b.stack);
  return fresh.x===mouth[0]&&fresh.y===mouth[1]&&old.x>mouth[0]&&old.y<mouth[1]&&next[0]<mouth[0]
   &&old.radius>fresh.radius&&old.alpha<fresh.alpha&&!copperfieldTugPuff(b,water,t,t+3.5);
 })()`));
});
