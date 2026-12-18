// Shared by the local Hearth review tools. The VM uses the checkout
// while the review directory serves a build. Require matching sources.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export function studyAssets(site,{fromSource=false}={}){
 const source=path=>fileURLToPath(new URL('../../'+path,import.meta.url));
 const asset=path=>source('assets/'+path);
 const output=name=>resolve(site,name);
 const reference='art/hearth-bar.webp';
 if(!fromSource&&!readFileSync(asset(reference)).equals(readFileSync(output('assets/'+reference))))throw Error('Rebuild this review with the current painting.');
 // Review pages use the built bundle, while the VM reads the checkout.
 const stale=()=>{throw Error('Rebuild the --bar review from this checkout before comparing faces.')};
 if(!fromSource){
  const bundle=readFileSync(output('src/rook-meridian.js'),'utf8');
  const entry=readFileSync(source('index.html'),'utf8');
  let offset=0;
  for(const [,name] of entry.matchAll(/<script src="(src\/[^"]+\.js)" defer><\/script>/g)){
   const file=readFileSync(source(name),'utf8');
   const at=bundle.indexOf(file,offset);
   if(at<0)stale();
   offset=at+file.length;
  }
  if(!offset||bundle.slice(offset).trim())stale();
 }
 function decode(path){
  if(!path)return null;
  // Local neutral materials use the approved swatches. They are never
  // taken from an unseen validation image or served by the game build.
  const swatch=['rook-fit-face','rook-fit-rear','rook-fit-body'].includes(path);
  const file=swatch?source('docs/art-reference/hearth/rook-01/'+path.slice(9)+'.png'):asset(path);
  if(!fromSource&&!swatch&&!readFileSync(file).equals(readFileSync(output('assets/'+path))))stale();
  const [w,h]=execFileSync('ffprobe',['-v','error','-show_entries','stream=width,height','-of','csv=s=x:p=0',file],{encoding:'utf8'}).trim().split('x').map(Number);
  const pixels=execFileSync('ffmpeg',['-v','error','-i',file,'-frames:v','1','-f','rawvideo','-pix_fmt','rgba','pipe:1'],{maxBuffer:4*w*h+1024});
  if(pixels.length!==4*w*h)throw Error('Texture size mismatch for '+path);
  return [{w,h,pixels}];
 }

 return {asset,output,reference,stale,decode};
}
