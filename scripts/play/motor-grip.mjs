// The turned-cuff hand already has its separate thumb web baked in.
// Identify the distal fingers along mesh edges. Euclidean proximity
// alone cannot distinguish touching pads.
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const hands=new WeakMap();
function chains({xyz,press,mesh:{castIndex}}){
 const links=new Map();
 for(const j of press.pads)if(xyz[j+1]<.79)links.set(j,j);
 function root(j){
  while(links.get(j)!==j){links.set(j,links.get(links.get(j)));j=links.get(j)}
  return j;
 }
 for(let i=0;i<castIndex.length;i+=3)for(let k=0;k<3;k++){
  const a=3*castIndex[i+k],b=3*castIndex[i+(k+1)%3];
  if(links.has(a)&&links.has(b))links.set(root(a),root(b));
 }
 const groups=new Map();
 for(const j of links.keys()){
  const id=root(j);
  if(!groups.has(id))groups.set(id,[]);
  groups.get(id).push(j);
 }
 const meanZ=g=>g.reduce((s,j)=>s+xyz[j+2],0)/g.length;
 const fingers=Array.from(groups.values()).filter(g=>g.length>24).sort((a,b)=>meanZ(b)-meanZ(a));
 if(fingers.length!==5)throw Error('Re-measure the five separated fingers before fitting the grip');
 return fingers;
}

// A few degrees of flexion about the middle knuckle. Solve the lowest
// material point against the index pad at the actual wrist pitch and roll.
// Changing wrist heading around the vertical cannot alter the solution.
export function fitGrip(model,V,angles){
 if(hands.has(model))return hands.get(model);
 const {press:{end},xyz,bones,meta}=model,w=bones[1].w;
 const [across,up,along]=V.basis(0,...angles);
 const fingers=chains(model),[,index,middle]=fingers;
 const height=j=>(end[j]-w[0])*up[1]-(end[j+1]-w[1])*along[1]-(xyz[j+2]-w[2])*across[1];
 const tip=group=>group.reduce((a,b)=>height(a)<height(b)?a:b);
 const anchor=tip(index),level=height(anchor);
 const [cx,cy]=meta.digits['right-middle'][0].map(x=>x*.001);
 const joints=middle.map(j=>[j,end[j]-cx,end[j+1]-cy,smooth((.790-xyz[j+1])/.018)]);
 function flex(angle){
  for(const [j,x,y,f] of joints){
   const c=Math.cos(angle*f),s=Math.sin(angle*f);
   end[j]=cx+c*x+s*y;end[j+1]=cy+c*y-s*x;
  }
  return height(tip(middle))-level;
 }
 let a=0,b=.16;
 if(flex(a)<0||flex(b)>0)throw Error('Middle pad outside flexion range');
 for(let i=0;i<18;i++){
  const t=(a+b)/2;
  if(flex(t)>0)a=t;else b=t;
 }
 flex(a);
 shadePads(model,fingers);
 const result={fingers,index:anchor,middle:tip(middle),anchor:Array.from(end.subarray(anchor,anchor+3)),angle:a};
 hands.set(model,result);
 return result;
}

// Test support on the actual horizontal enamel triangles. A point in
// the triangular cutout or past the rim may be at the right height too.
export function enamel(plate,turn){
 const triangles=[];
 for(let j=0;j<plate.length;j+=9){
  const t=[0,3,6].map(i=>[0,1,2].map(k=>1000*(turn[0][k]*plate[j+i]+turn[1][k]*plate[j+i+1]+turn[2][k]*plate[j+i+2])));
  if(t.every(p=>Math.abs(p[1]-8.8)<.001))triangles.push(t);
 }
 if(!triangles.length)throw Error('Missing enamel surface');
 return ([x,,z])=>triangles.some(t=>{
  const side=t.map(([a,,b],i)=>{
   const [c,,d]=t[(i+1)%3];
   return (x-a)*(d-b)-(z-b)*(c-a);
  });
  return side.every(n=>n>=0)||side.every(n=>n<=0);
 });
}

// Kade's hand atlas follows the dorsal surface (Y,Z). Fit the nail
// beds in that chart, in millimetres, from the actual five tip groups.
// Keep the chart off the underside where two skin layers share UVs.
function beds({xyz},fingers){
 return fingers.map((group,k)=>{
  const tip=Math.min(...group.map(j=>xyz[j+1]))*1000;
  function band(y){
   const points=group.filter(j=>Math.abs(1000*xyz[j+1]-tip-y)<2.2);
   if(points.length<3)throw Error('Missing distal cross-section');
   return [0,2].map(i=>{
    const values=points.map(j=>xyz[j+i]*1000);
    return (Math.max(...values)+Math.min(...values))/2;
   });
  }
  const a=band(4),b=band(11);
  return {tip,a,b,width:[4.8,4.3,4.55,4.15,3.5][k],length:[12,11,11.6,10.6,8.8][k]};
 });
}

function shadePads(model,fingers){
 const specs=beds(model,fingers),{mesh,xyz}=model;
 for(const [k,group] of fingers.entries()){
  const {tip,a,b}=specs[k];
  for(const j of group){
   const h=xyz[j+1]*1000-tip;
   if(h>19)continue;
   const x=a[0]+(b[0]-a[0])*(h-4)/7;
   const front=smooth((xyz[j]*1000-x+1)/3);
   mesh.e[j/3]*=1-(1-front)*smooth((19-h)/5);
  }
 }
}

// Apply the cuticle, pale free edge and ridges once at atlas export.
// The runtime still samples the same UVs as the rest of the hand.
export function paintGrip(model,rgb){
 const fingers=chains(model),specs=beds(model,fingers);
 for(const {tip,a,b,width,length} of specs){
  for(let row=646;row<1194;row++){
   const h=930-(row+.5-646)*230/548-tip;
   if(h<0||h>20)continue;
   const centre=a[1]+(b[1]-a[1])*(h-4)/7;
   for(let col=518;col<1018;col++){
    const z=(col+.5-518)*146/500-27;
    const x=(z-centre)/width;
    if(Math.abs(x)>1.55)continue;
    const y=(h-1.45)*2/length-1;
    const edge=(Math.pow(x**4+y**4,.25)-1)*width;
    const cover=smooth((.32-edge)/.68);
    const fold=Math.exp(-(((edge-.47)/.39)**2));
    const crescent=smooth((y-.52+.15*x*x)/.32);
    const tipLight=smooth((-y-.7-.09*x*x)/.2);
    const sheen=Math.exp(-(((x+.32)/.29)**2))*.18;
    const ridge=.013*Math.sin(z*21+h*.41);
    const i=3*(row*2048+col);
    for(let k=0;k<3;k++){
     const lacquer=[1.17,1.29,1.39][k]+sheen+ridge+tipLight*[.08,.18,.26][k]+.09*crescent;
     rgb[i+k]=Math.min(228,Math.round(rgb[i+k]*(1-.24*fold+(lacquer-1)*cover)));
    }
   }
  }
 }
}
