// Estimate foreground occupancy for the neutral grey Rook studio only.
// The original art is opaque. Ignore isolated speckles and bridge at most
// two pixels of grey within a run. This never affects the RGBA comparison.
export function studioSpan(data,offset,width,paper){
 const spans=[];
 let start=-1,end=-1;
 for(let x=0;x<width;x++,offset+=4){
  const r=data[offset],g=data[offset+1],b=data[offset+2];
  const inside=paper?Math.abs(g-108)>3||Math.abs(r-111)>3||Math.abs(b-108)>3:
   r-b>11||g<82||g>137||b<79;
  if(inside){if(start<0)start=x;end=x}
  if(start>=0&&(x-end>=3||x===width-1)){
   if(end-start>=2)spans.push(start,end+1);
   start=-1;
  }
 }
 return spans;
}

// The four native subpixels resolve to byte alpha before any background
// is added. At least half the pixel belongs to the model at 128 or more.
function coverageSpan(alpha,offset,width){
 const spans=[];
 let covered=false;
 for(let x=0;x<width;x++){
  const hit=alpha[offset+x]>=128;
  if(hit!==covered)spans.push(x);
  covered=hit;
 }
 if(covered)spans.push(width);
 return spans;
}

export function silhouetteReport(sheet,stride,[left,top,width,height],render,rows,alpha){
 if(alpha&&alpha.length!==width*height)throw Error('Unexpected coverage dimensions');
 let shared=0,missing=0,extra=0;
 const mask=new Uint8Array(width);
 for(let y=0;y<height;y++){
  const a=studioSpan(sheet,4*((top+y)*stride+left),width,false);
  const b=alpha?coverageSpan(alpha,y*width,width):studioSpan(render,4*y*width,width,true);
  if(rows)rows.push([a,b]);
  mask.fill(0);
  for(let i=0;i<a.length;i+=2)mask.fill(1,a[i],a[i+1]);
  for(let i=0;i<b.length;i+=2)for(let x=b[i];x<b[i+1];x++)mask[x]+=2;
  for(const v of mask){
   if(v===3)shared++;
   if(v===1)missing++;
   if(v===2)extra++;
  }
 }
 const union=shared+missing+extra;
 return {shared,missing,extra,iou:union?shared/union:0};
}

// Keep the 99.5% review target distinct from an exact match. No averaging
// across angles, rounding up near the threshold or rewarding empty views.
export function meetsReviewTarget(row){
 return row.pixels>0&&row.differentPixels*200<=row.pixels&&
  (!row.silhouette||row.silhouette.shared>0&&199*(row.silhouette.missing+row.silhouette.extra)<=row.silhouette.shared);
}
