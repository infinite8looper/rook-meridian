import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {fatherArt} from '../scripts/play/father-measure.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {fatherShirtColors,fatherShirtMaps,fatherShirtFinish,fatherShirtHelpers} from '../scripts/play/father-shirt-pigment.mjs';

const sheets=readShirtArt(fatherArt,['body','face','rear']);

test('Father cloth islands keep original plaid crossings, shell and fasteners separate',()=>{
 const maps=fatherShirtMaps(sheets);
 assert.deepEqual(maps.counts,[180,158]);
 assert.deepEqual(maps.gingham.dark,[49,57,84]);
 assert.deepEqual(maps.gingham.bright,[210,191,178]);
 assert.deepEqual(maps.front.base,[50,51,66]);
 assert.deepEqual(maps.arm.base,[56,56,73]);
 assert.ok(maps.snap.base[0]>120&&maps.lining.base[0]<25);
 for(const [name,map] of Object.entries(maps)){
  if(!map.rect)continue;
  const [x,y,w,h]=map.rect,sheet=sheets[map.sheet];
  assert.ok(map.count>30,name);
  let valid=0;
  for(let i=0;i<w*h;i++){
   const k=i*3;
   if(name==='gingham'&&map.rgb[k]-map.rgb[k+1]>27)assert.fail('Warm edge in collar checks');
   if(['front','back','arm','hood','collar'].includes(name)&&map.rgb[k]>=100)
    assert.fail('Light patch in navy');
   if(map.distance[i])continue;
   const q=4*((y+Math.floor(i/w))*sheet.w+x+i%w);
   for(let j=0;j<3;j++)if(map.rgb[k+j]!==sheet.pixels[q+j])assert.fail('Changed texel in '+name);
   valid++;
  }
  assert.equal(map.count,valid);
 }
});

function sample(finish,kind,x,y,z,step=.5,options={}){
 const pixels=new Uint8ClampedArray(36),xyz=new Float32Array(27);
 for(let i=0;i<9;i++){
  pixels.set([112,112,112,255],4*i);
  xyz.set([x+(i%3-1)*step,y+(Math.floor(i/3)-1)*step,z],3*i);
 }
 const depth=new Float32Array(9).fill(1);
 depth[0]=0;
 finish([{kind,layer:options.layer}],pixels,new Uint16Array(9),xyz,depth,3,3,options.sheets??sheets,{},
  options.textured??true,options.S??0,options.C??1);
 assert.deepEqual([...pixels.slice(0,4)],[112,112,112,255]);
 return [...pixels.slice(16,20)];
}

test('Father gingham stays fixed in space and filters when checks are smaller than a pixel',()=>{
 const rgb=(x,y,step,options)=>sample(fatherShirtFinish,'check',x,y,111,step,options);
 // Body-1 dark centres around x216 and y164, about 13 by 14 mm apart.
 const a=rgb(-4.77,1359),b=rgb(1.855,1351.89);
 assert.ok(a[2]>a[0]&&b[0]>b[2]&&b[0]-a[0]>120);
 assert.deepEqual(a,rgb(-4.77,1359,.5,{S:1,C:0}));
 assert.ok(Math.abs(rgb(8.48,1359)[0]-a[0])<12);
 assert.ok(Math.abs(rgb(-4.77,1359,15)[0]-rgb(1.855,1351.89,15)[0])<8);
 assert.notDeepEqual(sample(fatherShirtFinish,'checkCollar',56,1430,71),sample(fatherShirtFinish,'check',56,1430,71));
});

test('Father garment finish preserves plain, hidden, skin and hair samples and replays from a frozen viewer',()=>{
 const plain=[112,112,112,255];
 assert.deepEqual(sample(fatherShirtFinish,'navy',120,1260,45,1,{textured:false}),plain);
 for(const kind of ['skin','eye','roots','wave','body','other'])
  assert.deepEqual(sample(fatherShirtFinish,kind,120,1260,45),plain);
 assert.deepEqual(sample(fatherShirtFinish,'steel',120,1260,45,1,{layer:'lower'}),plain);
 const finish=runInNewContext([...fatherShirtHelpers,fatherShirtFinish,'fatherShirtFinish'].join('\n'));
 const copy={body:sheets.body,rear:sheets.rear,face:sheets.face};
 for(const kind of Object.keys(fatherShirtColors)){
  const replay=sample(finish,kind,126,1290,93,.7,{sheets:copy});
  assert.notDeepEqual(replay,plain,kind);
  assert.deepEqual(replay,sample(fatherShirtFinish,kind,126,1290,93,.7),kind);
 }
});
