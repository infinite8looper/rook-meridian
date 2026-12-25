import {guardHandsFinish} from './guard-hand-render.mjs';

// Keep any narrow contact shadow at the attachment on the cloth, in
// body millimetres. During review restore all 07 pigments in one switch.
export function guardStandingFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C,scale,body,revised=true){
 guardHandsFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C);
 if(!revised||!textured)return;
 const {abs,exp,max,min,sin,cos}=Math;
 const bell=t=>exp(-t*t);
 const smooth=(l,h,x)=>{const t=min(1,max(0,(x-l)/(h-l)));return t*t*(3-2*t)};
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const q=meshes[ids[i]];
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],a=abs(x),k=i*4;
  if(q.kind==='skin'&&y>1525&&y<1544){
   const line=1518-54*(.5+.5*z/Math.hypot(x,z||.0001))**3.5+1.25*sin(.079*x);
   const contact=1-.28*smooth(25,-2,y-line);
   for(let j=0;j<3;j++)pixels[k+j]*=contact;
  }
  if(q.kind==='hand'&&y>794&&y<875){
   const web=bell((y-836)/18)*bell((z-96)/14)*bell((a-233)/13);
   for(let j=0;j<3;j++)pixels[k+j]+=.32*web*max(0,[127,86,71][j]-pixels[k+j]);
  }
  if(q.layer!=='coat')continue;
  if(y<1040||a<66||a>169)continue;
  const front=smooth(32,78,z),rear=smooth(-59,-99,z);
  const foot=1397-.195*(a-106);
  const edge=abs(a-105-.16*(y-1399))-.16*sin(.21*y);
  const tape=smooth(23,16,edge);
  let light=1;
  if(q.kind==='canvas'||q.kind==='reinforced'||q.kind==='quilt'){
   const heel=bell((y-foot+3)/7.7)*tape*front;
   const side=bell((edge-17)/5.83)*smooth(1391,1407,y)*front;
   const under=bell((a-123)/19)*bell((z+18)/53)*smooth(1384,1440,y);
   const back=bell((a-105-.035*(y-1054))/19)*smooth(1044,1057,y)*rear;
   light-=.45*heel+.26*side+.31*under+.23*back;
  }else if(q.name?.match(/^(Left|Right) (web |harness|keeper|anchor|strap welt)/)){
   const ridge=bell((edge-13)/1.1)*front*smooth(1395,1414,y);
   const stitch=bell((y-foot-5)/1.44)*tape*front;
   const bite=bell((y-foot-17)/2.1)*front;
   light+=.17*ridge*(.4+.6*sin(y*1.41))-.29*stitch-.19*bite+.041*cos(.43*(x+.37*z));
  }
  for(let j=0;j<3;j++)pixels[k+j]*=light;
 }
}
