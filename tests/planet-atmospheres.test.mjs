import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const painter=vm.runInNewContext(readFileSync(new URL('../src/world-atlas.js',import.meta.url),'utf8')+';worldAtlasPainter');
test('terrain, impact caps and cloud sheets converge to one value at either pole',()=>{
 const width=256,height=128;
 for(const kind of ['terran','ocean','ice','volcanic','desert','gas','cobalt','jade','amethyst','greyhaven','crater','blueMoon','redMoon']){
  for(const clouds of [false,true]){
   const atlas=painter('Polar survey',kind,clouds,width,height);
   for(const row of [0,height-1]){
    atlas.row(row);const start=row*width*4;
    for(let x=1;x<width;x++)for(let c=0;c<4;c++)assert.equal(atlas.pixels[start+4*x+c],atlas.pixels[start+c],kind);
   }
  }
 }
});
test('the generated cloud layer carries the colour of dust, ammonia haze or water vapour into the renderer',()=>{
 const averages={};
 for(const kind of ['terran','desert','volcanic','cobalt','amethyst']){
  const width=256,height=128,{row,pixels}=painter('Meridian survey',kind,true,width,height);
  const rgb=[0,0,0];let weight=0,clear=0;
  for(let y=0;y<height;y++)row(y);
  for(let i=0;i<pixels.length;i+=4){
   const a=pixels[i+3];if(a<10)clear++;
   if(a<64)continue;
   weight+=a;for(let c=0;c<3;c++)rgb[c]+=a*pixels[i+c];
  }
  assert.ok(weight>0&&clear>width*height*.15);
  averages[kind]=rgb.map(v=>v/weight);
 }
 const {desert,terran,volcanic,cobalt,amethyst}=averages;
 assert.ok(desert[0]-desert[2]>70&&cobalt[2]-cobalt[0]>45);
 assert.ok(volcanic[0]<terran[0]-40&&amethyst[2]-amethyst[1]>25);
});
