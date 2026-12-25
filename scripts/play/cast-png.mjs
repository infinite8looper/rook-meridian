import {deflateSync,crc32} from 'node:zlib';

export function png(rgba,w,h){
 const size=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b};
 function chunk(type,data){
  const body=Buffer.concat([Buffer.from(type),data]);
  return Buffer.concat([size(data.length),body,size(crc32(body))]);
 }
 const lines=Buffer.alloc(h*(4*w+1));
 for(let i=0;i<h;i++)lines.set(rgba.subarray(4*w*i,4*w*(i+1)),i*(4*w+1)+1);
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([size(w),size(h),Buffer.from([8,6,0,0,0])])),
  chunk('IDAT',deflateSync(lines)),chunk('IEND',Buffer.alloc(0))]);
}
