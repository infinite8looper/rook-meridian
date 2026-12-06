// Bake the game's cleaved asteroid meshes to a transparent 8 × 8 material atlas.
// Run from the repository root with Node and ImageMagick.
import {execFileSync} from 'node:child_process';
import {game} from './play/seed-chapter.mjs';

const {run}=game({startFree:false});
run(`document.createElement=()=>{const sheet={getContext:()=>({
 createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
 putImageData:image=>sheet.pixels=image.data
 })};return sheet};
 function bakeFragment(index){
  const rand=seeded('Stellar Grave chip '+index);
  const rock=asteroidMesh({model:index%24,geologySeed:'Stellar Grave '+index});
  const frame=V.basis(rand()*Math.PI*2,Math.asin(rand()*2-1),rand()*Math.PI*2);
  const light=mountToWorld(V.unit([.92,0,-.48]),[0,0,0],frame,1);
  let extent=0;
  for(let i=0;i<rock.p.length;i+=3){
   const v=rock.p.subarray(i,i+3);
   extent=Math.max(extent,Math.abs(V.dot(v,frame[0])),Math.abs(V.dot(v,frame[1])));
  }
  // Leave a gutter for bilinear/mipmap filtering on every edge of every tile.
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
execFileSync('magick',['-size',side+'x'+side,'-depth','8','rgba:-','-resize','512x512',
 '-define','webp:lossless=true','assets/art/rift41-fragments.webp'],{input:atlas});
