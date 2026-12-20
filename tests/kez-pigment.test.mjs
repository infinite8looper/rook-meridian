import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {pigmentAt} from '../scripts/play/cast-islands.mjs';
import {kezPigment} from '../scripts/play/kez-pigment.mjs';

const art=new URL('../docs/art-reference/hearth/kez-01/',import.meta.url);
const {views}=JSON.parse(readFileSync(new URL('detections.json',art)));
const w=1536,h=1024;
const keys={
 front:1,lips:1,moustache:1,throat:1,hairFront:1,
 right:3,earRight:3,hairRight:3,left:5,earLeft:5,hairLeft:5,hairBack:4
};

test('Kez 01 source regions are disjoint even with ambiguous colour, including padded taps',()=>{
 // All markers pass both the skin and fibre filters. First rasterize
 // with a uniform colour, then repaint each accepted region separately.
 const pixels=Buffer.alloc(w*h*4,Buffer.from([128,75,56,255]));
 const masks=kezPigment({pixels,w,h},views);
 assert.deepEqual(Object.keys(masks).sort(),Object.keys(keys).sort());
 const colors={};
 for(const [j,key] of Object.keys(keys).entries()){
  const {distance,count}=masks[key];
  const [u,v]=views['face-'+keys[key]].cell;
  const color=colors[key]=[95+2*j,69,39+j];
  assert.ok(count>250,key);
  for(let i=0;i<distance.length;i++)if(distance[i]===0){
   const q=4*((v+Math.floor(i/512))*w+u+i%512);
   if(pixels[q]!==128)assert.fail(key+' shares a source pixel at '+(i%512)+','+Math.floor(i/512));
   pixels.set(color,q);
  }
 }
 for(const [key,points] of Object.entries({
  front:[[234,193],[328,193],[235,180],[321,182],[294,255],[282,277],[281,300],[254,136]],
  right:[[353,186],[367,173],[394,244],[199,234],[389,270]],
  left:[[163,189],[152,173],[115,245],[291,234],[130,276]],
  earRight:[[187,206]],throat:[[374,414]]
 })){
  for(const [x,y] of points)assert.ok(masks[key].distance[y*512+x]>0,key+' '+x+','+y);
 }
 const maps=kezPigment({pixels,w,h},views);
 for(const [key,{rgb,count}] of Object.entries(maps)){
  assert.equal(count,masks[key].count);
  if(!Buffer.from(rgb).equals(Buffer.alloc(rgb.length,Buffer.from(colors[key]))))assert.fail(key+' padding used foreign or blank pigment');
  const out=[];
  pigmentAt(maps[key],241.25,299.75,out);
  assert.deepEqual(out,colors[key]);
 }
});

test('Actual Kez paintings yield usable skin, lip, ear, moustache and curl samples',()=>{
 const pixels=execFileSync('ffmpeg',['-loglevel','error','-i',fileURLToPath(new URL('face.png',art)),
  '-pix_fmt','rgba','-f','rawvideo','-'],{maxBuffer:w*h*4});
 const maps=kezPigment({pixels,w,h},views);
 for(const [key,{count,rgb,distance}] of Object.entries(maps)){
  const hair=key.startsWith('hair');
  assert.ok(count>=(hair?15000:key==='lips'?250:1400),key+' source area');
  let sum=0;
  for(let j=0;j<distance.length;j++)if(!distance[j])sum+=rgb[j*3];
  const red=sum/count;
  assert.ok(hair?red<55:key==='moustache'?red>50&&red<80:red>100&&red<155,key+' mean red');
 }
});
