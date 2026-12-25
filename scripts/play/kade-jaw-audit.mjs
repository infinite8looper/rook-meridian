// Native portrait coordinates at the turn from the jaw to the throat.
// Each triplet records x, y and the fall in luminance over ten pixels
// in the painting. Avoid the high-contrast collar and the lip crease.
const marks={
 'face-1':[[202,324,14],[222,336,36],[242,344,33],[266,348,41],[292,344,36],[312,332,23],[322,324,16]],
 'face-2':[[216,303,17],[236,316,31],[256,326,37],[276,333,42],[296,342,47],[316,342,40]],
 'face-3':[[270,302,14],[280,309,30],[300,316,36],[320,325,39],[340,333,46],[360,339,46],[380,341,36]],
 'face-5':[[272,286,14],[262,296,25],[242,305,38],[222,315,36],[202,323,44],[182,329,36],[162,333,39]],
 'face-6':[[310,306,24],[290,319,39],[270,331,44],[250,339,49],[230,342,41],[220,343,45]]
};
const round=x=>+x.toFixed(2);
export function jawFit(name,pixels){
 if(!marks[name])return;
 if(pixels.length!==512*512*4)throw Error('Expected an original portrait crop');
 const weights=Array.from({length:19},(_,i)=>Math.exp(-((i-9)**2)/18));
 const total=weights.reduce((s,q)=>s+q,0);
 const rows=marks[name].map(([x,y,source])=>{
  const values=[];
  for(let j=y-29;j<=y+29;j++){
   let grey=0;
   for(let d=-9;d<=9;d++){
    const i=(j*512+x+d)*4;
    const value=pixels[i+3]?(pixels[i]*.299+pixels[i+1]*.587+pixels[i+2]*.114):103;
    grey+=weights[9+d]*value;
   }
   values.push(grey/total);
  }
  const blurred=Array.from({length:41},(_,i)=>weights.reduce((s,q,j)=>s+q*values[i+j],0)/total);
  let delta=0,contrast=-Infinity;
  for(let i=0;i<=30;i++){
   const difference=blurred[i]-blurred[i+10];
   if(difference>contrast){contrast=difference;delta=i-15}
  }
  return {x,y,source,deltaPx:delta,contrast:round(contrast)};
 });
 const mean=fn=>round(rows.reduce((s,r)=>s+fn(r),0)/rows.length);
 return {meanAbsPx:mean(r=>Math.abs(r.deltaPx)),meanAbsContrast:mean(r=>Math.abs(r.contrast-r.source)),rows};
}

// A notch in the lip outline is natural. A transparent pixel between
// two visible surfaces on a horizontal scan through the lips is a hole.
// Render just the mouth at four samples per native pixel on both axes.
export function profileSeal(view,project,colors,model,shade){
 const right=view.name==='face-3';
 if(!right&&view.name!=='face-5')return;
 const left=right?371:129,top=right?284:280;
 const width=(right?43:34)*4,height=(right?21:18)*4;
 const show=p=>{
  const [x,y,d]=project(p);
  return [(x-left)*4,(y-top)*4,d];
 };
 const head=model.filter(m=>m.name==='Kade head and hands'||m.finish==='oral');
 const pixels=shade(head,show,colors,width,height,view.sin,view.cos);
 return lipGaps(pixels,width,height,right);
}

export function lipGaps(pixels,width,height,right){
 let open=0,brokenRows=0;
 for(let y=0;y<height;y++){
  let gap=0,broken=false;
  for(let i=0;i<width;i++){
   const x=right?i:width-1-i;
   if(!pixels[4*(y*width+x)+3]){
    if(!i)throw Error('Missing cheek in profile');
    gap++;
   }else if(gap){
    open+=gap;gap=0;broken=true;
   }
  }
  if(broken)brokenRows++;
 }
 return {open,brokenRows,rows:height};
}
