/* Compare two PNG captures pixel by pixel. No dependencies.
   node scripts/pixel-diff.mjs before.png after.png [--out difference.png] [--fail]
   Prints the size, the number of differing pixels, the largest channel difference and a
   histogram of per-pixel maximum channel differences. --out writes the differing pixels in
   white over a darkened copy of the first image. --fail exits 1 when any pixel differs. */
import {readFileSync,writeFileSync} from 'node:fs';
import {inflateSync,deflateSync,crc32} from 'node:zlib';
import {parseArgs} from 'node:util';

export function decodePng(file){
 const data=readFileSync(file);
 if(data.readUInt32BE(0)!==0x89504e47)throw Error(file+' is not a PNG');
 let at=8,width=0,height=0,depth=0,type=0,interlace=0;const parts=[];
 while(at<data.length){
  const length=data.readUInt32BE(at),name=data.toString('latin1',at+4,at+8),body=data.subarray(at+8,at+8+length);
  if(name==='IHDR'){width=body.readUInt32BE(0);height=body.readUInt32BE(4);depth=body[8];type=body[9];interlace=body[12]}
  else if(name==='IDAT')parts.push(body);
  at+=12+length;
 }
 const channels={2:3,6:4,0:1,4:2}[type];
 if(depth!==8||!channels||interlace)throw Error(file+': only 8-bit non-interlaced grey, RGB or RGBA PNG files are supported');
 const raw=inflateSync(Buffer.concat(parts)),stride=width*channels,pixels=new Uint8Array(width*height*4),row=new Uint8Array(stride);let previous=new Uint8Array(stride);
 for(let y=0;y<height;y++){
  const start=y*(stride+1),filter=raw[start];
  for(let x=0;x<stride;x++){
   const value=raw[start+1+x],a=x>=channels?row[x-channels]:0,b=previous[x],c=x>=channels?previous[x-channels]:0;
   let predicted=0;
   if(filter===1)predicted=a;else if(filter===2)predicted=b;else if(filter===3)predicted=(a+b)>>1;
   else if(filter===4){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);predicted=pa<=pb&&pa<=pc?a:pb<=pc?b:c}
   row[x]=(value+predicted)&255;
  }
  for(let x=0;x<width;x++){
   const from=x*channels,to=4*(y*width+x);
   if(channels>=3){pixels[to]=row[from];pixels[to+1]=row[from+1];pixels[to+2]=row[from+2];pixels[to+3]=channels===4?row[from+3]:255}
   else{pixels[to]=pixels[to+1]=pixels[to+2]=row[from];pixels[to+3]=channels===2?row[from+1]:255}
  }
  previous=row.slice();
 }
 return {width,height,pixels};
}
export function encodePng(width,height,pixels){
 const raw=Buffer.alloc(height*(width*4+1));
 for(let y=0;y<height;y++)Buffer.from(pixels.buffer,pixels.byteOffset+y*width*4,width*4).copy(raw,y*(width*4+1)+1);
 const chunk=(name,body)=>{const out=Buffer.alloc(12+body.length);out.writeUInt32BE(body.length,0);out.write(name,4,'latin1');body.copy(out,8);out.writeUInt32BE(crc32(out.subarray(4,8+body.length)),8+body.length);return out};
 const header=Buffer.alloc(13);header.writeUInt32BE(width,0);header.writeUInt32BE(height,4);header[8]=8;header[9]=6;
 return Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
export function comparePixels(a,b){
 if(a.width!==b.width||a.height!==b.height)throw Error('Sizes differ: '+a.width+'x'+a.height+' and '+b.width+'x'+b.height);
 const histogram={},mask=new Uint8Array(a.width*a.height);let differing=0,largest=0,box=null;
 for(let i=0;i<mask.length;i++){
  let most=0;for(let c=0;c<4;c++)most=Math.max(most,Math.abs(a.pixels[4*i+c]-b.pixels[4*i+c]));
  if(!most)continue;
  differing++;largest=Math.max(largest,most);mask[i]=1;
  const bucket=most<=2?'1-2':most<=8?'3-8':most<=32?'9-32':'33-255';histogram[bucket]=(histogram[bucket]||0)+1;
  const x=i%a.width,y=(i-x)/a.width;box=box?[Math.min(box[0],x),Math.min(box[1],y),Math.max(box[2],x),Math.max(box[3],y)]:[x,y,x,y];
 }
 return {width:a.width,height:a.height,pixels:mask.length,differing,share:differing/mask.length,largest,histogram,box,mask};
}
if(import.meta.url===new URL('file://'+process.argv[1]).href){
 const {values,positionals}=parseArgs({allowPositionals:true,options:{out:{type:'string'},fail:{type:'boolean'}}});
 if(positionals.length!==2)throw Error('Usage: pixel-diff.mjs before.png after.png [--out difference.png] [--fail]');
 const first=decodePng(positionals[0]),result=comparePixels(first,decodePng(positionals[1])),{mask,...report}=result;
 report.share=Math.round(report.share*1e6)/1e4+'%';
 console.log(JSON.stringify(report));
 if(values.out){
  const picture=new Uint8Array(first.pixels.length);
  for(let i=0;i<mask.length;i++){for(let c=0;c<3;c++)picture[4*i+c]=mask[i]?255:first.pixels[4*i+c]>>2;picture[4*i+3]=255}
  writeFileSync(values.out,encodePng(first.width,first.height,picture));
 }
 if(values.fail&&result.differing)process.exit(1);
}
