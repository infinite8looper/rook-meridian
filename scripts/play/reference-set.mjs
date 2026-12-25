import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

export const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
export function pngInfo(bytes){
 if(bytes.toString('hex',0,8)!=='89504e470d0a1a0a'||bytes.toString('ascii',12,16)!=='IHDR'||
    bytes[24]!==8||![2,6].includes(bytes[25]))throw Error('Expected 8-bit RGB or RGBA PNG');
 const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20);
 if(!width||!height||width*height>33554432)throw Error('Invalid or oversized reference');
 return {width,height,hash:digest(bytes)};
}

export function referenceSet(directory){
 const {role,title,sheets,hashes,rects={},views={}}=JSON.parse(readFileSync(join(directory,'reference.json')));
 const key=s=>typeof s==='string'&&/^[a-z][a-z0-9-]{0,63}$/.test(s)&&!Object.hasOwn(Object.prototype,s);
 const label=s=>typeof s==='string'&&s.trim()&&s.length<=90&&!/[<>"\u0000-\u001f]/.test(s);
 if(!key(role)||!label(title)||!Object.keys(sheets).length)throw Error('Invalid reference set');
 const images=Object.entries(sheets).map(([name,caption])=>{
   if(!key(name)||!label(caption))throw Error('Invalid sheet name');
   const bytes=readFileSync(join(directory,name+'.png'));
   const {width,height,hash}=pngInfo(bytes);
   if(hash!==hashes[name])throw Error('Reference differs from manifest for '+name);
   const cells=rects[name]??[[0,0,width,height]];
   if(!Array.isArray(cells)||!cells.length||(views[name]&&views[name].length!==cells.length))throw Error('Missing view rectangles for '+name);
   for(const cell of cells){
     if(!Array.isArray(cell)||cell.length!==4||!cell.every(Number.isSafeInteger))throw Error('Invalid view rectangle');
     const [x,y,w,h]=cell;
     if(x<0||y<0||w<=0||h<=0||x+w>width||y+h>height)throw Error('View outside '+name);
   }
   return {name,bytes,width,height,hash,cells,views:views[name]};
 });
 return {role,title,sheets,images};
}
