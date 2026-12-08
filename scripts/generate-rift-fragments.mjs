// Bake the game's cleaved asteroid meshes to a transparent 8 × 8 material atlas.
// Run from the repository root with Node and ImageMagick.
import {execFileSync} from 'node:child_process';
import {game} from './play/seed-chapter.mjs';

const spikes=process.argv.includes('--newgate'),water=process.argv.includes('--verdant-water'),carbon=process.argv.includes('--carbon'),ice=water||carbon||process.argv.includes('--ice'),{run,context}=game({startFree:false});
context.bakeSpikes=spikes;context.bakeIce=ice;context.bakeCarbon=carbon;context.bakeWater=water;
if(ice)context.iceTile={side:128,pixels:execFileSync('magick',[
 'assets/art/orbital-ice.webp','-resize','128x128!','-alpha','on','-depth','8','rgba:-'])};
run(`document.createElement=()=>{const sheet={getContext:()=>({
 createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
 putImageData:image=>sheet.pixels=image.data
 })};return sheet};
 function bakeFragment(index){
  const rand=seeded((bakeIce?'Silent Front ice ':'Stellar Grave chip ')+index);
  const rock=bakeSpikes?Landmarks.newgateSpike():bakeWater?ironmereIceSurface([10,30,60][index%3],Math.floor(index/3)%8,false,true).mesh:bakeCarbon?ironmereIceSurface([10,30,60,90][index%4],Math.floor(index/4)%8).mesh:asteroidMesh({model:index%24,ice:bakeIce,geologySeed:(bakeIce?'Silent Front ':'Stellar Grave ')+index});
  const frame=V.basis(rand()*Math.PI*2,Math.asin(rand()*2-1),rand()*Math.PI*2);
  const light=mountToWorld(V.unit([.92,0,-.48]),[0,0,0],frame,1);
  let extent=0;
  for(let i=0;i<rock.p.length;i+=3){
   const v=rock.p.slice(i,i+3);
   extent=Math.max(extent,Math.abs(V.dot(v,frame[0])),Math.abs(V.dot(v,frame[1])));
  }
  // Leave a gutter for bilinear/mipmap filtering on every edge of every tile.
  if(bakeIce)return shadePrisonIce(rock,frame,light,128,true,iceTile,extent/.91).pixels;
  return shadePrisonIce({...rock,p:rock.p.map(v=>v*.91/extent)},frame,light,128).pixels;
 }`);
const side=1024,tile=128,atlas=Buffer.alloc(side*side*4);
for(let i=0;i<64;i++){
 const pixels=Buffer.from(run('bakeFragment('+i+')'));
 for(let y=0;y<tile;y++){
  const offset=((Math.floor(i/8)*tile+y)*side+(i%8)*tile)*4;
  pixels.copy(atlas,offset,y*tile*4,(y+1)*tile*4);
 }
}
function writeRgba(data,w,h,file,size){
 execFileSync('magick',['-size',w+'x'+h,'-depth','8','rgba:-','-resize',size,
  '-define','webp:lossless=true','assets/art/'+file+'.webp'],{input:data});
}
if(water){
 for(const [file,tint,ambient] of run('verdantIceFields.map(f=>[f.atlas.slice(4,-5),f.cardTint,f.cardAmbient])')){
  const portraits=Buffer.from(atlas);
  for(let i=0;i<portraits.length;i+=4)for(let k=0;k<3;k++)portraits[i+k]*=Math.sqrt(tint*(1+ambient*[35,30,40][k]/255));
  writeRgba(portraits,side,side,file,'512x512');
 }
}else if(carbon){
 // Br02 neutral sunlight and 1.5 times system ambient illuminate 0.7-grey cards.
 for(let i=0;i<atlas.length;i+=4)for(let k=0;k<3;k++)atlas[i+k]*=Math.sqrt(.7*(1+1.5*[35,30,40][k]/255));
 writeRgba(atlas,side,side,'ironmere-carbon','512x512');
}else if(!ice&&!spikes)writeRgba(atlas,side,side,'rift41-fragments','512x512');
else{
 // Eight discrete views per row serve both single asteroids and the ice bank.
 // The chart specifies .5 neutral tint under the blue system light. Encode its
 // exposure in sRGB, with the 1.5 ambient contribution strongest in shadow.
 const portraits=Buffer.from(atlas);
 for(let i=0;i<portraits.length;i+=4)for(let k=0;k<3;k++){
  const ambient=[20,50,60][k]*1.5/255,light=[80,88,135][k]/255;
  portraits[i+k]=Math.round(atlas[i+k]*Math.sqrt(.5*(ambient+light)));
 }
 if(spikes)writeRgba(atlas,side,side,'newgate-spikes','512x512');else writeRgba(portraits,side,side,'rift5-ice','512x512');
 // Build a seamless, translucent belt of separate chipped ice faces and fines.
 // Keep the material neutral here; runtime supplies the lighting at each spoke.
 const w=768,h=768,data=Buffer.alloc(w*h*4);
 let state=31073;const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const ridge=x=>.5+.013*Math.sin(x/w*2*Math.PI)+.009*Math.sin(x/w*6*Math.PI+.8);
 for(let n=0;n<9800;n++){
  const x=rand()*w,wide=.115+.018*Math.sin(x/w*Math.PI*4+.4),v=(rand()+rand()+rand()-1.5)*wide;
  const y=(ridge(x)+v)*h,chip=Math.floor(rand()*64),diameter=1.4+14*rand()**5;
  const left=Math.floor(x-diameter/2),top=Math.floor(y-diameter/2),flip=rand()<.5,opacity=.16+rand()*.60;
  for(let dy=0;dy<diameter;dy++)for(let dx=0;dx<diameter;dx++){
   const u=Math.min(127,Math.floor(dx/diameter*tile)),vv=Math.floor(dy/diameter*tile);
   const source=(((chip>>3)*tile+vv)*side+(chip%8)*tile+(flip?127-u:u))*4;
   const alpha=opacity*atlas[source+3]/255;
   const py=top+dy;if(alpha<.005||py<0||py>=h)continue;
   const target=(py*w+(left+dx+w)%w)*4,prior=data[target+3]/255,combined=alpha+prior*(1-alpha);
   const luminance=Math.min(255,70+atlas[source]*.32+atlas[source+1]*.46+atlas[source+2]*.22);
   for(let c=0;c<3;c++)data[target+c]=(luminance*alpha+data[target+c]*prior*(1-alpha))/combined;
   data[target+3]=combined*255;
  }
 }
 writeRgba(data,w,h,spikes?'newgate-mine-belt':'rift5-icebelt','512x512');
}
