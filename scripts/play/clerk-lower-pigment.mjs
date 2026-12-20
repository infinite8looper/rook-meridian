import {readShirtArt} from './cast-garment-sheet.mjs';
import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
import {clerkArt} from './clerk-measure.mjs';
import {clerkBell as g,clerkEase as s} from './clerk-head.mjs';
import {legAxis} from './clerk-lower.mjs';

export function lowerAtlas(data){
 const sheets=readShirtArt(clerkArt),maps={},swatches={},zones=[];
 const wool=(r,g,b)=>r>20&&r<78&&Math.abs(r-b)<8&&r>=g;
 const leather=(r,g,b)=>r>18&&r<113&&r>=g&&r-b<16;
 function piece(key,name,u,v,w,h,accept){
  const [x,y]=data.views[name].cell;
  const sheet=sheets[name.split('-')[0]];
  const m=pigmentIsland(sheet,[x+u,y+v,w,h],[[[0,0],[w,0],[w,h],[0,h]]],[],accept);
  const mean=[0,1,2].map(c=>{
   let q=0;
   for(let i=0;i<w*h;i++)if(!m.distance[i])q+=m.rgb[3*i+c];
   return Math.round(q/m.count);
  });
  swatches[key]={name,rect:[u,v,w,h],count:m.count,mean};
  maps[key]={...m,mean};
 }
 piece('wool','body-1',193,414,36,80,wool);
 piece('rear','body-4',88,421,34,95,wool);
 piece('facing','body-1',198,337,40,47,wool);
 piece('binding','body-3',152,638,38,15,wool);
 piece('leather','body-3',146,680,19,7,leather);
 piece('quarter','body-4',85,680,18,10,leather);
 piece('cap','body-1',186,688,19,5,leather);
 piece('eyelet','body-3',201,661,16,16,(r,g,b)=>r>90&&r-b<14&&r>=g);
 piece('lace','body-1',188,665,17,11,leather);
 piece('rubber','body-3',144,695,21,10,leather);
 piece('welt','body-3',215,692,26,8,leather);
 piece('tongue','body-3',203,676,12,8,leather);
 function trace(i,edges){
  const v=data.views['body-'+i];
  const mask=pigmentIsland(sheets.body,v.cell,edges,[],wool);
  const {cos,sin,width,height,level,scale,center}=v;
  zones.push({mask,cos,sin,width,height,level,scale,center});
 }
 trace(1,[[[193,329],[248,328],[251,406],[235,478],[218,584],[212,651],[184,651],[186,520]],
  [[269,330],[322,330],[327,459],[332,643],[293,652],[288,578],[276,458]]]);
 trace(4,[[[94,327],[217,328],[226,445],[230,633],[195,643],[178,495],[156,396],[130,472],
  [114,642],[84,642],[81,543],[94,419]]]);
 trace(3,[[[151,333],[195,333],[184,391],[222,428],[200,541],[188,647],[148,647],[151,541],[168,482],[165,408]]]);
 trace(5,[[[107,332],[176,332],[174,449],[185,546],[182,644],[140,645],[128,532],[104,438],[144,395]]]);
 return {swatches,maps,zones};
}

export function lowerFinish(meshes,pixels,ids,xyz,depth,w,h,atlas){
 const src=[],projection=[],maps=atlas.maps;
 const reflected=(z,n)=>Math.abs(z-2*n*Math.floor((z+n)/(2*n)));
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],k=m.kind,cloth=m.layer==='trousers';
  if(!cloth&&m.layer!=='boots')continue;
  const x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2],a=Math.abs(x),l=pixels[4*i]/128;
  const seed=Math.sin(8.6*x+57.71*y+31.91*z)*2818.23,dust=seed-Math.floor(seed)-.5;
  const [axis,sag]=legAxis(y);
  const theta=Math.atan2(a-axis,z-sag),angle=Math.sin(theta)*Math.sign(x),front=Math.cos(theta);
  const kind=k==='wool'&&z<sag?'rear':k==='sewn'?(cloth?'wool':'leather'):k==='lug'||k==='underside'?'rubber':k;
  const map=maps[kind];
  pigmentAt(map,reflected(.37*x+.16*z,map.w-1),reflected(.38*y+.25*z,map.h-1),src);
  for(let c=0;c<3;c++)src[c]=.77*map.mean[c]+.23*src[c];
  let light=.443+.756*l,detail=(cloth?9.6:6.8)*dust;
  if(cloth){
   if(k==='wool')for(const m of atlas.zones){
    const u=m.cos*front+m.sin*angle;
    if(u<.23)continue;
    const q=8000/(8000-x*m.sin-z*m.cos);
    const xx=.5*m.width+q*(m.center-.5*m.width+m.scale*(z*m.sin-x*m.cos));
    const yy=.5*m.height+q*m.scale*(m.level-y);
    const pad=pigmentAt(m.mask,xx,yy,projection);
    const t=s((u-.23)/.66)*.77*s((6-pad)/6)*s((840-y)/57);
    for(let c=0;c<3;c++)src[c]+=t*(projection[c]-src[c]);
   }
   const t=y+.42*x-.21*z;
   detail+=1.23*Math.cos(1.7*t)*Math.sin(.89*(x+z)+y);
   const crease=a-axis-3.8-.028*(y-468)*s((603-y)/253);
   detail+=s((y-139)/84)*s((836-y)/90)*s(front)*(1.1+.35*g((y-331)/77))*
    (9.9*g((crease-1.78)/2.02)-11.81*g((crease+1.53)/2.47));
   if(k==='sewn')detail+=5*Math.cos(1.72*(x+z+y))-9;
   if(k==='binding')light*=.91;
   if(k==='facing')light*=.84;
   light*=1-.46*s((y-926)/43)-.145*g((y-946)/43)-.15*g((a-172)/18)*g((y-807)/56);
  }else{
   const gloss=g((a-148-.081*(z+71))/25);
   const edge=Math.sin(.086*x+.024*z);
   light*=1-.54*s((y-97)/39);
   if(['leather','cap','quarter','tongue'].includes(k)){
    detail+=22*gloss*g((y-53)/6.12)*s((z-89)/40)+11*s((l-.83)/.25);
    detail+=8*g((y-43-1.86*edge)/1.22)*s((z-104)/34)*g((a-164)/29);
    detail-=8*g((y-93-8*edge)/3.11)*s((24-z)/52);
   }
   if(k==='cap')light*=.79;
   if(k==='eyelet'){light*=.64;detail+=29*s((l-.93)/.23);}
   if(k==='lace')detail+=6*Math.sin(1.15*x+1.56*y+.93*z)-6;
   if(k==='rubber'||k==='lug')light*=k==='lug'?.61:.79;
   if(k==='welt')light*=.73;
   if(k==='sewn')detail+=4*Math.sin(1.73*(x+y+z))+13;
  }
  if(k==='underside')light=.48;
  for(let j=0;j<3;j++)pixels[i*4+j]=light*src[j]+detail;
 }
}
