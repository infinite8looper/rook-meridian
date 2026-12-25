// Resolve subpixel samples of the *whole* foreground. Averaging in
// linear light keeps highlights on a filament over a dark background.
// Store straight alpha so a page can composite onto any background.
export function resolveCoverage(input,width,height,samples){
 if(![1,2,3,4].includes(samples)||input.length!==width*height*4*samples*samples)
  throw Error('Invalid supersampling grid');
 if(samples===1)return input;
 // Keep this function self-contained for the frozen review page.
 const linear=Float64Array.from({length:256},(_,i)=>{
  const u=i/255;
  return u<=.04045?u/12.92:((u+.055)/1.055)**2.4;
 });
 const encode=x=>255*(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055);
 const out=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  let r=0,g=0,b=0,a=0;
  for(let j=0;j<samples;j++){
   let i=4*((y*samples+j)*width+x)*samples;
   for(let k=0;k<samples;k++,i+=4){
    const w=input[i+3];
    a+=w;r+=linear[input[i]]*w;g+=linear[input[i+1]]*w;b+=linear[input[i+2]]*w;
   }
  }
  if(!a)continue;
  const d=4*(y*width+x);
  out[d]=encode(r/a);out[d+1]=encode(g/a);out[d+2]=encode(b/a);
  out[d+3]=a/(samples*samples);
 }
 return out;
}

// Compare only the fraction of each output pixel occupied by visible
// hair. Background and occluded geometry never count as strands.
export function visibleHair(meshes,ids,depth,width,height,samples){
 const layer=meshes.map(m=>m.layer==='hair');
 const result=new Float32Array(width*height);
 const stride=width*samples;
 if(ids.length!==stride*height*samples||depth.length!==ids.length)throw Error('Check surface buffer');
 for(let i=0;i<ids.length;i++)if(depth[i]&&layer[ids[i]]){
  result[Math.floor(i/(stride*samples))*width+Math.floor((i%stride)/samples)]+=1/(samples*samples);
 }
 return result;
}
