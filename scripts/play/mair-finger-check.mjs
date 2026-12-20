// Sample the fitted bones in millimetres. Restrict the rays to the
// corresponding arm so the opposite hand and thigh cannot hide a miss.
const round=x=>+x.toFixed(3);
const names=['thumb','index','middle','ring','pinky'];

// A half-open projected triangle owns only one orientation of an edge.
// Neighbouring faces then count a shared edge once, and a tangent contributes
// either zero or two hits. A point on the surface is not strictly inside.
function probe([x,y,z],faces){
 const hits=[];
 function accepts(a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1];
  const side=dx*(y-a[1])-dy*(x-a[0]);
  return side>0||side===0&&(dy>0||dy===0&&dx<0);
 }
 for(const [a,b,c,det] of faces){
  if(x<Math.min(a[0],b[0],c[0])||x>Math.max(a[0],b[0],c[0])||
     y<Math.min(a[1],b[1],c[1])||y>Math.max(a[1],b[1],c[1]))continue;
  if(!accepts(a,b)||!accepts(b,c)||!accepts(c,a))continue;
  const p=((x-a[0])*(c[1]-a[1])-(y-a[1])*(c[0]-a[0]))/det;
  const q=((b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]))/det;
  hits.push(a[2]+p*(b[2]-a[2])+q*(c[2]-a[2]));
 }
 hits.sort((a,b)=>a-b);
 const front=hits.filter(t=>t>z).length,back=hits.filter(t=>t<z).length;
 const gap=Math.min(...hits.map(t=>Math.abs(t-z)));
 const inside=front%2===1&&back%2===1&&gap>1e-7;
 const result={inside,gap:hits.length?round(gap):null};
 if(!inside)Object.assign(result,{point:[x,y,z].map(round),intersectionsZ:hits.map(round)});
 return result;
}

export function mairFingerCheck(skin,joints){
 const out={};
 for(const side of ['left','right']){
  const arm=side[0]+'arm',faces=[];
  for(const t of skin.triangles){
   if(!t.some(i=>skin.areas[i]===arm&&skin.vertices[i][1]<1000))continue;
   const [a,b,c]=t.map(i=>skin.vertices[i]);
   const det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
   if(det)faces.push(det>0?[a,b,c,det]:[a,c,b,-det]);
  }
  const joint=joints[side+'-wrist'];
  const wrist=probe(joint.rest??joint.xyz,faces);
  const fingers={};
  for(const [index,name] of names.entries()){
   const chain=skin.digits[side+'-'+name],lengthsMm=[],failures=[],gaps=[];
   if(chain?.length!==4)throw Error('Incomplete Mair digit '+side+' '+name);
   function sample(p,station){
    const {inside,gap,...location}=probe(p,faces);
    gaps.push(gap);
    if(!inside)failures.push({station,gap,...location});
   }
   for(const [i,p] of chain.entries()){
    const joint=joints[side+'-hand-'+(4*index+i+1)].rest;
    if(!p.every((x,k)=>Number.isFinite(x)&&x===joint[k]))throw Error('Mair finger joint drift '+side+' '+name+' '+i);
    sample(p,i);
    if(i===3)continue;
    const d=chain[i+1].map((x,k)=>x-p[k]);
    lengthsMm.push(round(Math.hypot(...d)));
    for(const t of [.25,.5,.75])sample(p.map((x,k)=>x+d[k]*t),i+t);
   }
   fingers[name]={lengthsMm,samples:gaps.length,outside:failures.length,
    minZGapMm:gaps.includes(null)?null:Math.min(...gaps),failures};
  }
  out[side]={wrist,fingers};
 }
 return out;
}
