// Local outlines measured on the reference PNGs alone. SlimSAM broke
// through the pale plates and excluded almost all of rear-1's head.
// The original detections remain available for a parallel baseline.
const additions={
 'face-1':[
  [[0,478],[8,460],[23,443],[43,429],[67,416],[86,411],[94,412],[102,419],[110,416],[114,410],[144,400],[192,457],[255,479],[340,445],[391,400],[426,411],[433,418],[444,409],[467,417],[493,431],[512,451],[512,512],[0,512]],
  [[112,411],[144,398],[150,411],[168,512],[132,512]]],
 'face-2':[[[0,512],[11,481],[27,457],[54,433],[77,420],[97,413],[113,414],[124,406],[144,398],[208,459],[340,419],[407,421],[436,431],[468,454],[485,485],[498,512]]],
 'face-3':[[[89,512],[93,489],[105,463],[124,442],[147,428],[220,426],[311,512]]],
 'face-4':[[[7,512],[18,483],[31,459],[53,437],[77,420],[100,412],[112,417],[125,411],[158,402],[228,452],[326,441],[380,401],[415,416],[428,414],[451,421],[478,439],[498,464],[512,499],[512,512]]],
 'face-5':[[[204,512],[212,464],[278,419],[341,408],[395,434],[428,477],[432,512]]],
 'face-6':[[[39,512],[54,477],[70,453],[92,435],[118,424],[139,421],[149,414],[176,445],[353,431],[394,416],[426,425],[437,418],[463,427],[488,446],[505,478],[512,512]]],
 'rear-1':[[[244,202],[245,181],[226,162],[213,145],[201,115],[206,81],[226,51],[250,33],[276,23],[304,21],[329,36],[351,46],[371,68],[378,93],[372,110],[368,127],[378,151],[368,159],[370,173],[366,180],[364,195],[360,202],[337,205],[306,207]]]
};

// Union the added regions with the measured scanlines. Keep holes
// between arms and waist. Trace edges on pixel boundaries for the UI.
export function kadeContours(name,contours,w,h,intervals){
 if(!additions[name])return contours;
 const rows=Array.from({length:h},(_,y)=>{
  const spans=[...intervals(contours,y+.5),...additions[name].flatMap(p=>intervals([p],y+.5))];
  const mask=new Uint8Array(w);
  for(const [l,r] of spans)mask.fill(1,Math.max(0,Math.ceil(l-.5)),Math.ceil(r-.5));
  return mask;
 });
 const ends=new Map(),stride=w+1;
 const link=(i,j)=>{
  if(!ends.has(i))ends.set(i,[]);
  ends.get(i).push(j);
 };
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(rows[y][x]){
  const i=x+y*stride;
  if(!rows[y-1]?.[x])link(i,i+1);
  if(!rows[y][x+1])link(i+1,i+1+stride);
  if(!rows[y+1]?.[x])link(i+1+stride,i+stride);
  if(!rows[y][x-1])link(i+stride,i);
 }
 const output=[];
 while(ends.size){
  const start=ends.keys().next().value,path=[];
  let k=start,dir;
  do{
   const list=ends.get(k),next=list.pop();
   if(!list.length)ends.delete(k);
   if(next-k!==dir)path.push([k%stride,Math.floor(k/stride)]);
   dir=next-k;k=next;
  }while(k!==start);
  output.push(path);
 }
 return output;
}
