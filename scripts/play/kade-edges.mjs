// Independently mark the visible skin in the original 512px paintings.
// Start at the part and travel clockwise around the ears, jaw, exposed
// throat and temple. Follow the dense fringe, ignoring single stray hairs.
// Jewellery stays in the region but does not count as skin on the model.
export const exposedSkin={
 'face-1':[[300,105],[316,110],[327,121],[336,137],[348,152],[357,177],
 [363,204],[371,216],[380,195],[386,190],[390,195],[384,223],[379,244],[371,260],
 [364,265],[356,264],[349,295],[341,310],[335,318],[334,367],[329,391],
 [310,408],[294,431],[283,455],[275,477],[263,460],[245,438],[236,414],
 [221,401],[199,386],[197,317],[187,304],[180,283],[177,267],[166,267],
 [157,256],[149,236],[151,223],[160,217],[169,229],[174,211],[188,189],
 [204,175],[228,170],[246,162],[259,149],[275,119],[288,109]],
 'face-2':[[351,107],[365,119],[375,138],[383,167],[384,191],[382,206],
 [386,227],[384,245],[377,258],[368,299],[358,329],[346,343],[332,349],
 [328,390],[331,408],[318,445],[310,476],[300,454],[288,423],[277,405],
 [256,391],[226,366],[198,347],[197,311],[194,286],[188,270],[177,267],
 [164,253],[154,231],[155,215],[164,213],[177,224],[192,228],[205,216],
 [218,211],[234,190],[254,175],[273,169],[296,164],[313,155],[326,142],[340,115]],
 'face-6':[[222,106],[245,107],[261,113],[278,133],[293,147],[307,163],
 [316,178],[326,205],[341,216],[354,208],[362,189],[370,184],[379,187],
 [385,199],[382,220],[373,241],[357,259],[345,262],[339,266],[335,308],
 [337,346],[333,358],[317,370],[288,393],[262,413],[240,433],[224,465],
 [218,447],[215,398],[209,351],[194,344],[179,321],[166,295],[161,273],
 [152,256],[148,235],[151,214],[148,194],[148,180],[164,168],[180,150],
 [193,123],[206,111]]
};

// Rasterize independently of Kade's geometry or the painting background.
// The top and bottom edges are meaningful across the brow and neckline.
export function skinFit(name,meshes,ids,depth,width,height){
 const poly=exposedSkin[name];
 if(!poly)return;
 if(width!==512||height!==512)throw Error('Expected an original portrait crop');
 const paper=new Uint8Array(width*height),skin=new Uint8Array(width*height);
 for(let y=0;y<height;y++){
  const cuts=[];
  for(let i=0;i<poly.length;i++){
   const [u,v]=poly[i],[a,b]=poly[(i+1)%poly.length];
   if((v>y+.5)!==(b>y+.5))cuts.push(u+(a-u)*(y+.5-v)/(b-v));
  }
  cuts.sort((a,b)=>a-b);
  for(let i=0;i<cuts.length;i+=2)
   paper.fill(1,y*width+Math.ceil(cuts[i]-.5),y*width+Math.ceil(cuts[i+1]-.5));
 }
 let missed=0,extra=0,shared=0;
 const bounds=meshes.map(m=>m.kind==='body'||m.kind==='eye');
 for(let i=0;i<skin.length;i++){
  skin[i]=depth[i]&&bounds[ids[i]]?1:0;
  if(paper[i]){if(skin[i])shared++;else missed++}
  else if(skin[i])extra++;
 }
 const band=(range,top)=>{
  const samples=[];
  for(let x=range[0];x<=range[1];x+=6){
   function edge(a){
    // Count the first sustained run. Avoid single pixels in the fringe.
    const d=top?1:-1;
    for(let y=top?0:height-1;y>=0&&y<height;y+=d){
     if(!a[x+y*width])continue;
     let n=0;
     for(let j=0;j<7;j++)n+=a[x+(y+d*j)*width]||0;
     if(n>=6)return y;
    }
    throw Error('Missing skin at column '+x);
   }
   samples.push([x,edge(paper),edge(skin)]);
  }
  return {meanAbsolutePixels:samples.reduce((s,[,a,b])=>s+Math.abs(b-a),0)/samples.length,samples};
 };
 const [brow,throat]={
  'face-1':[[188,356],[207,327]],'face-2':[[221,371],[207,321]],'face-6':[[158,314],[219,327]]
 }[name];
 return {shared,missed,extra,iou:shared/(shared+missed+extra),hairline:band(brow,true),neckline:band(throat,false)};
}
