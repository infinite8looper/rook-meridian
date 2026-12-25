import {readShirtArt} from './cast-garment-sheet.mjs';
import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
import {porterArt} from './porter-measure.mjs';
import {porterBell as g,porterEase as s} from './porter-head.mjs';

export function lowerAtlas(data){
 const sheets=readShirtArt(porterArt),maps={},swatches={},zones=[];
 const cloth=(r,b,c)=>r>b-5&&b>c+6&&c>28&&r<136;
 const leather=(r,b,c)=>r<94&&r>18&&Math.abs(r-c)<16;
 function map(key,name,u,v,w,h,accept){
  const [x,y]=data.views[name].cell,sheet=name.split('-')[0];
  const m=pigmentIsland(sheets[sheet],[x+u,y+v,w,h],[[[0,0],[w,0],[w,h],[0,h]]],[],accept);
  const mean=[0,1,2].map(channel=>{
   let total=0;
   for(let k=0;k<w*h;k++)if(m.distance[k]===0)total+=m.rgb[k*3+channel];
   return Math.round(total/m.count);
  });
  swatches[key]={name,rect:[u,v,w,h],count:m.count,mean};
  maps[key]={...m,mean};
 }
 map('sage','rear-1',327,987,34,102,cloth);
 map('pocket','body-3',165,410,45,47,cloth);
 map('guard','body-1',183,468,32,62,cloth);
 map('leather','rear-1',324,1192,28,81,leather);
 map('quarter','rear-1',335,1300,34,31,leather);
 map('rubber','rear-1',353,1352,67,14,leather);
 map('cap','body-3',221,688,17,11,leather);
 function zone(id,paths){
  const v=data.views['body-'+id];
  const mask=pigmentIsland(sheets.body,v.cell,paths,[],cloth);
  zones.push({mask,sin:v.sin,cos:v.cos,scale:v.scale,center:v.center,level:v.level});
 }
 zone(1,[[[193,313],[312,313],[324,369],[307,452],[317,603],[278,603],[248,377],[219,603],[174,603],[190,455]]]);
 zone(4,[[[105,309],[237,309],[228,444],[246,603],[200,603],[169,378],[136,603],[91,603],[111,442]]]);
 zone(3,[[[160,312],[232,312],[212,486],[191,596],[150,601],[164,455]]]);
 zone(5,[[[102,313],[167,313],[170,513],[175,604],[132,604],[114,483]]]);
 return {swatches,maps,zones};
}

export function lowerFinish(meshes,pixels,ids,xyz,depth,w,h,atlas){
 const wrap=(x,n)=>Math.abs(x-2*n*Math.floor((x+n)/(2*n)));
 const ink=[],out=[];
 const solid={underside:[41,39,31],seam:[115,109,87],stud:[88,76,63],
  welt:[53,49,45],eyelet:[96,85,69],lace:[38,35,33],sewn:[71,61,52],lug:[33,32,30]};
 for(let q=0;q<w*h;q++){
  if(!depth[q])continue;
  const m=meshes[ids[q]],cloth=m.layer==='trousers';
  if(!cloth&&m.layer!=='boots')continue;
  const i=4*q,k=m.kind,l=pixels[i]/128;
  const x=xyz[3*q],y=xyz[3*q+1],z=xyz[3*q+2],a=Math.abs(x);
  const fleck=Math.sin(5*x+65.48*y-35.47*z)*4896.36;
  const noise=fleck-Math.floor(fleck)-.5;
  if(solid[k]){
   const steel=k==='eyelet'||k==='stud';
   const dash=k==='seam'||k==='sewn';
   const finish=dash?24*Math.cos(1.31*y+.79*x+.66*z):steel?118*Math.max(0,l-.78)**2:
    k==='lace'?6*Math.sin(2.22*x+2.5*z+1.5*y):0;
   const light=steel?.25+1.06*l:.46+.56*l;
   for(let c=0;c<3;c++)pixels[i+c]=solid[k][c]*light+finish+noise*7.5;
   continue;
  }
  const map=atlas.maps[k==='cuff'?'pocket':k];
  const u=.77*x+.29*z+.048*y+3.8*Math.sin(.06*y-.02*x),v=.63*y+.71*z+2.1*Math.sin(.037*x+.028*y);
  pigmentAt(map,wrap(u,map.w-1),wrap(v,map.h-1),ink);
  let detail=noise*10,light=.34+.757*l,wear=.25;
  if(cloth){
   detail+=2.33*Math.sin(1.71*(x+z)+1.31*y);
   if(k==='sage'||k==='guard'){
    const toward=(a-120)*Math.sign(x);
    for(const cam of atlas.zones){
     const nz=z+37*s((705-y)/253);
     const cosine=(toward*cam.sin+nz*cam.cos)/Math.max(35,Math.hypot(toward,nz));
     if(cosine<.12)continue;
     const factor=8000/(8000-x*cam.sin-z*cam.cos);
     const px=cam.mask.w/2+(cam.center-cam.mask.w/2+cam.scale*(z*cam.sin-x*cam.cos))*factor;
     const py=cam.mask.h/2+(cam.level-y)*cam.scale*factor;
     const d=pigmentAt(cam.mask,px,py,out);
     detail+=.72*(out[0]-85)*s((4-d)/4)*cosine*cosine;
    }
   }
   if(k==='pocket'){
    const join=g((Math.abs(z-6)-23)/2.04);
    const side=s((a-126)/27);
    const corner=g((a-46)/2)+g((a-141)/2);
    detail+=4.7*Math.sin(.213*z+.041*y)+5*g((z-4)/24)*side;
    detail-=side*join*16+(1-side)*corner*14;
    light*=1-.13*g((y-623)/8)-.16*g((y-966)/3);
    light*=1-.39*g((y-754)/8)-.26*g((y-961)/7);
   }
   const shadow=.31*g((y-1009)/26)+.23*g((y-616)/12)*s((a-131)/37);
   light*=1-shadow;
   if(k==='guard')light*=1.086;
   if(k==='sage'){
    light*=1-.28*s((-z-12)/36)*s((a-35)/16)*s((148-a)/20)*g((y-859)/8);
    light*=1-.2*g((y-446)/10)*s(z/30);
    detail-=9*g(x/4)*s((y-852)/45);
   }
   detail-=9*g((y-833+.23*a)/8)*s(z/58)*s((100-a)/62);
  }else{
   const scuff=.18*g((y-47)/18)*(s((z-76)/53)+s((-z-54)/46));
   const gleam=g((a-147)/29)*g((y-68)/18)*s((z-83)/58);
   light=.25+.763*l+scuff+.18*gleam-.28*g((y-242)/13);
   const axis=a-136-.112*(z+43),shock=y+11*Math.sin(z*.037)+.31*axis;
   const tie=s((z+5)/22)*s((y-79)/12)*s((240-y)/10);
   const mark=2.2*Math.cos(2.49*axis-1.33*y+1.24*z)*Math.sin(1.09*x-.773*z);
   const fold=15*g((shock-137)/7)-17*g((shock-146)/8)+7*g((shock-180)/11);
   if(k==='cap')light*=.7;
   if(k==='quarter'||k==='leather'){
    const heel=s((-z-47)/32);
    detail+=fold+mark+(heel?8*g((axis-17)/24)*heel:0);
    light*=1-tie*(.19*g(axis/18)+.38*g((Math.abs(axis)-22)/8));
   }
   wear=.19;
   detail+=k==='cap'?13*gleam:0;
   if(k==='rubber')detail+=4.9*Math.cos(.88*y)+4*noise;
   if(k==='cap')detail+=15*gleam+7*noise;
   if(k==='quarter')detail+=4*Math.sin(.118*y+.016*x);
  }
  for(let c=0;c<3;c++)pixels[i+c]=(map.mean[c]+wear*(ink[c]-map.mean[c]))*light+detail;
 }
}
