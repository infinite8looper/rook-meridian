import {readShirtArt} from './cast-garment-sheet.mjs';
import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
import {watchArt} from './port-watch-measure.mjs';
import {bell as g,ease as s} from './port-watch-shirt.mjs';
import {legAxis} from './port-watch-lower.mjs';

export function lowerAtlas(data){
 const sheets=readShirtArt(watchArt),maps={},swatches={},zones=[];
 const ripstop=(r,g,b)=>r>18&&r<81&&b>r&&b<93;
 const leather=(r,g,b)=>r>16&&r<100&&Math.abs(r-b)<9;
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
 piece('ripstop','body-1',197,375,28,72,ripstop);
 piece('rear','body-4',121,383,34,80,ripstop);
 piece('facing','body-3',128,388,35,16,ripstop);
 piece('cargo','body-3',124,415,40,47,ripstop);
 piece('knee','body-1',172,481,32,72,ripstop);
 piece('binding','body-4',94,613,40,10,ripstop);
 piece('leather','body-3',122,635,22,37,leather);
 piece('quarter','body-4',103,665,20,20,leather);
 piece('cap','body-1',153,687,34,8,leather);
 piece('eyelet','body-3',144,625,15,32,(r,g,b)=>r>62&&r<128&&Math.abs(r-b)<10);
 piece('lace','body-1',169,632,19,34,leather);
 piece('outsole','body-3',114,697,23,10,leather);
 piece('rand','body-1',154,699,29,6,leather);
 piece('tongue','body-3',160,655,15,13,leather);
 piece('stud','rear-1',347,764,65,18,(r,g,b)=>r>76&&r<129&&Math.abs(r-b)<16);
 function trace(i,edges){
  const v=data.views['body-'+i];
  const mask=pigmentIsland(sheets.body,v.cell,edges,[],ripstop);
  const {cos,sin,width,height,level,scale,center}=v;
  zones.push({mask,cos,sin,width,height,level,scale,center});
 }
 trace(1,[[[182,316],[237,317],[236,395],[218,460],[209,520],[206,612],[162,615],[166,530],[164,471],[166,410]],
  [[245,316],[295,315],[314,374],[313,431],[318,469],[319,574],[316,611],[281,612],[272,491],[247,410]]]);
 trace(4,[[[128,311],[237,311],[257,350],[253,408],[265,444],[262,544],[263,620],
  [226,621],[202,483],[184,390],[158,489],[133,620],[95,619],[97,477],[102,436],[112,361]]]);
 trace(3,[[[125,316],[153,314],[165,341],[165,410],[192,432],[174,518],[153,614],[114,620],[111,540],[121,471],[118,417]]]);
 trace(5,[[[171,316],[195,317],[189,411],[199,530],[194,617],[147,617],[142,547],[120,460],[114,428],[150,408]]]);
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
  const kind=k==='ripstop'&&z<sag?'rear':k==='sewn'?(cloth?'ripstop':'leather'):k==='lug'||k==='underside'?'outsole':k;
  const map=maps[kind];
  pigmentAt(map,reflected(.37*x+.16*z,map.w-1),reflected(.38*y+.25*z,map.h-1),src);
  for(let c=0;c<3;c++)src[c]=.77*map.mean[c]+.23*src[c];
  let light=.443+.756*l,detail=(cloth?9.6:6.8)*dust;
  if(cloth){
   if(k==='ripstop')for(const m of atlas.zones){
    const u=m.cos*front+m.sin*angle;
    if(u<.23)continue;
    const q=8000/(8000-x*m.sin-z*m.cos);
    const xx=.5*m.width+q*(m.center-.5*m.width+m.scale*(z*m.sin-x*m.cos));
    const yy=.5*m.height+q*m.scale*(m.level-y);
    const pad=pigmentAt(m.mask,xx,yy,projection);
    const t=s((u-.23)/.66)*.77*s((6-pad)/6)*s((840-y)/57);
    for(let c=0;c<3;c++)src[c]+=t*(projection[c]-src[c]);
   }
   const t=y+.47*x-.37*z,arc=theta*87;
   detail+=2.06*Math.sin(1.97*t)*Math.sin(2.03*(x+z)+y);
   // Broken diagonal scuffs are clearest on the reverse and pocket.
   for(const [u,v] of [[arc+.74*y,y],[arc-.85*y,y+arc],[x+.72*z+1.43*y,y-z]]){
    const line=Math.sin(.151*u+.51*Math.sin(.084*v)+.023*dust);
    detail+=9*g(line/.116)*s(Math.sin(.105*v+.046*u)+dust);
   }
   const fold=y-.49*(a-156)+12*Math.sin(2*theta);
   detail+=s((363-y)/37)*s((y-217)/26)*(-12*g((fold-281)/9)+7*g((fold-300)/11));
   if(k==='sewn')detail+=12.42*Math.cos(1.21*(x+z+y))+5.87;
   if(k==='binding')light*=.88;
   if(k==='cargo')light*=.94-.39*g((y-725)/15)-.21*g((y-596)/9);
   if(k==='knee')light*=.94-.2*g((y-570)/10);
   if(k==='facing')light*=.92;
   if(k==='stud')light*=.8+.39*s((l-.91)/.26);
   light*=1-.39*s((y-935)/41)-.17*g((y-972)/14)-.16*g((a-187)/21)*g((y-779)/76);
  }else{
   const gloss=g((a-152-.091*(z+70)-6.48*s((z-75)/66))/26);
   const edge=Math.sin(.114*x+.069*z);
   light*=1-.48*s((y-184)/34);
   if(['leather','cap','quarter','tongue'].includes(k)){
    detail+=44*gloss*g((y-52)/8.76)*s((z-98)/36)+27*s((l-.9)/.21);
    detail+=16*g((y-47-4*edge)/7)*s((l-.71)/.3)-18*s((28-y)/5);
    detail+=12*g((y-71-28*edge)/8.51)*s((-z-12)/55);
    detail+=8.7*g((a-148+1.8*edge)/9)*s((-z-71)/32);
    detail+=2.6*Math.sin(.31*x+.59*z+1.9*dust+1.9*Math.sin(.24*y+z*.13));
    light*=1-.47*s((z+38)/51)*s((y-64)/29)-.15*s((y-46)/41);
    detail+=6*g((y-44-3.92*edge)/1.57)*s((z-119)/31)*g((a-171)/31);
    detail-=11*g((y-136-12*edge)/4.25)*s((14-z)/57);
    detail+=7*g((y-143-12*edge)/3.94)*s((14-z)/57);
   }
   if(k==='cap')light*=.564;
   if(k==='eyelet'){light*=.87;detail+=51*s((l-.91)/.24);}
   if(k==='lace')detail+=8*Math.sin(1.32*x+1.86*y+1.21*z)-5;
   if(k==='outsole'||k==='lug')light*=k==='lug'?.66:.89;
   if(k==='rand')light*=.83;
   if(k==='sewn')detail+=10*Math.sin(1.61*(x+y+z))+7;
  }
  if(k==='underside')light=.48;
  for(let j=0;j<3;j++)pixels[i*4+j]=light*src[j]+detail;
 }
}
