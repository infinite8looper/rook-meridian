// Adjust only three small portrait regions at assembly time. The ear
// rim peaks at its outer corner in 03. The profiles also show a rise
// from the base of the chin to the neck and a rounder nose tip.
const {abs,exp}=Math;
const bell=(v,w)=>exp(-((v/w)**2));
const ramp=(v,a,b)=>{
 const t=Math.min(1,Math.max(0,(v-a)/(b-a)));
 return t*t*(3-2*t);
};

export function orderlyRelief(model){
 const edits=[];
 for(const [index,m] of model.entries()){
  if(!(index===0||m.kind==='stubble'||m.control==='hair'))continue;
  const changes=[];
  const vertices=m.vertices.map((p,i)=>{
   const [x,y,z]=p;
   if(y<1501||y>1652)return p;
   const a=abs(x+1.53),e=abs(x-2.33);
   const nose=bell(y-1605.7,3.87)*ramp(y,1596,1600)*ramp(z,116,130)*bell(a,13);
   const rim=(1.49*bell(e-73,3.5)-1.77*bell(e-78.3,2.55)-.44*bell(e-81.3,2))
    *bell(y-1641,6.7)*ramp(y,1652,1644)*ramp(z,22,7)*ramp(z,-21,-8);
   const jaw=(6.41*bell(z-73,17.9)-2.42*bell(z-106,13.7))*bell(y-1529,20)
    *ramp(a,52,17)*ramp(z,44,59)*ramp(y,1501,1518);
   const dy=Math.round((rim+jaw)*1000),dz=Math.round(1357*nose);
   if(!dy&&!dz)return p;
   changes.push([i,dy,dz]);
   return [x,+(y+dy/1000).toFixed(3),+(z+dz/1000).toFixed(3)];
  });
  if(changes.length){
   model[index]={...m,vertices};
   edits.push([index,changes]);
  }
 }
 model[0].relief=edits;
}

// Each edited coordinate was rounded to microns before 08. Preserve
// the signed movement so the audit can recover every earlier hash.
export function recoverOrderly(model){
 const prior=model.slice(),offsets=model[0].relief;
 for(const [index,changes] of offsets){
  const m=model[index],vertices=m.vertices.slice();
  for(const [i,dy,dz] of changes){
   const [x,y,z]=vertices[i];
   vertices[i]=[x,+(y-dy/1000).toFixed(3),+(z-dz/1000).toFixed(3)];
  }
  prior[index]={...m,vertices};
 }
 delete prior[0].relief;
 return prior;
}
