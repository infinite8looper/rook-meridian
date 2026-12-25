import {readShirtArt} from './cast-garment-sheet.mjs';
import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
import {watchArt} from './port-watch-measure.mjs';
import {bell as g,ease as s,cuff,hem,collar,sleeveAxis,padField} from './port-watch-shirt.mjs';
export function watchAtlas(data){
 const sheets=readShirtArt(watchArt);
 const colors={},swatches={};
 const navy=(r,g,b)=>r>=21&&r<78&&b>=r&&b<86;
 function pick(key,id,a,b,w,h,accept=navy){
  const [x,y]=data.views[id].cell;
  const m=pigmentIsland(sheets[id.split('-')[0]],[x+a,y+b,w,h],[[[0,0],[w,0],[w,h],[0,h]]],[],accept);
  const mean=[0,1,2].map(c=>{
   let total=0;
   for(let i=0;i<w*h;i++)if(!m.distance[i])total+=m.rgb[3*i+c];
   return Math.round(total/m.count);
  });
  colors[key]={...m,mean};
  swatches[key]={id,cell:[a,b,w,h],count:m.count,mean};
 }
 const khaki=(r,g,b)=>r>54&&r<142&&g>b+3&&r>b+7;
 pick('quilt','body-1',201,191,30,94);
 pick('rear','body-4',150,146,62,115);
 pick('sleeve','body-1',132,247,24,79);
 pick('inner','body-1',236,126,10,10,(r,g,b)=>r<46);
 pick('collar','body-4',164,98,38,9);
 pick('waist','body-1',187,297,46,9);
 pick('cuff','body-1',130,345,21,16);
 pick('carrier','body-3',136,181,32,42);
 pick('guard','body-4',77,257,16,24);
 pick('yoke','rear-1',204,251,78,19);
 pick('loop','rear-1',397,359,26,57);
 pick('weave','rear-1',176,340,11,67,khaki);
 pick('thread','body-4',130,144,10,73,khaki);
 pick('buckle','rear-1',331,491,23,28,khaki);
 pick('pocket','body-1',267,195,19,10);
 pick('flap','body-1',267,157,19,12);
 pick('welt','body-1',262,164,6,40);
 pick('tape','body-1',236,199,11,72);
 pick('teeth','body-1',239,164,4,108,(r,g,b)=>r>51&&r<133);
 pick('metal','body-1',237,139,9,15,(r,g,b)=>r>70&&r<154);
 pick('snap','rear-1',429,496,12,12,(r,g,b)=>r>45&&r<120);
 pick('seam','rear-1',244,270,54,8,(r,g,b)=>r>49&&r<115);
 const patches=[];
 function patch(i,polygon){
  const view=data.views['body-'+i];
  patches.push({map:pigmentIsland(sheets.body,view.cell,[polygon],[],navy),view});
 }
 patch(1,[[123,300],[132,238],[166,240],[156,295],[153,344],[126,342]]);
 patch(1,[[315,233],[348,236],[357,320],[354,344],[329,344]]);
 patch(1,[[185,188],[233,187],[233,293],[199,291]]);
 patch(1,[[251,218],[292,220],[286,290],[250,290]]);
 patch(3,[[133,233],[172,232],[186,272],[199,334],[173,338],[153,293]]);
 patch(4,[[142,142],[223,142],[214,265],[149,265]]);
 patch(5,[[139,232],[175,231],[153,301],[140,339],[111,331]]);
 return {colors,patches,swatches};
}

export function watchCloth(meshes,pixels,ids,xyz,depth,w,h,atlas){
 const {colors,patches}=atlas,sample=[],ink=[];
 const stitch=(d,t)=>g(d/.92)*(9+17*s(2.61*Math.cos(1.78*t)))-8*g((Math.abs(d)-1.56)/.92);
 for(let i=0;i<depth.length;i++)if(depth[i]){
  const m=meshes[ids[i]],k=m.kind;
  if(m.layer!=='coat')continue;
  const x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2],a=Math.abs(x),side=Math.sign(x);
  const [u,v]=sleeveAxis(y,side);
  const angle=Math.atan2(z-v,a-u),arm=s((a-147)/48),girth=Math.atan2(x,z-8)*127;
  const kind=k==='quilt'?(arm>.52?'sleeve':z<0?'rear':'quilt'):k==='lining'?'quilt':k==='patina'||k==='antenna'?'welt':k;
  const c=colors[kind];
  const tx=.56*x+.68*z+.171*y,ty=.73*y-.37*x-.29*z;
  pigmentAt(c,(c.w-1)*(.5+.301*Math.asin(Math.sin(1.74*tx/c.w))),(c.h-1)*(.5+.303*Math.asin(Math.sin(1.57*ty/c.h))),sample);
  const seed=Math.sin(78.91*x+36.75*y+41.022*z)*9073.21;
  const grain=seed-Math.floor(seed)-.5,l=pixels[4*i]/128;
  let gain=.408+.713*l,detail=15.8*grain+2.58*Math.sin(1.56*tx)*Math.cos(1.97*ty);
  if(k==='quilt'){
   detail+=.26*(grain>.453?46:0);
   const [mask,d,end]=padField(x,y,z);
   const base=z<0?colors.rear.mean:colors.quilt.mean;
   for(let j=0;j<3;j++){
    const neutral=base[j]+arm*(colors.sleeve.mean[j]-base[j]);
    sample[j]=.962*neutral+.038*sample[j];
   }
   gain*=1-.293*g((a-122)/18)*s((-z-56)/26)*s((y-1056)/30);
   gain*=1-.287*g((y-1071)/13)*s((a-99)/22)*s((173-a)/18);
   detail+=4.6*Math.cos(.214*x+.136*y-.088*z+2.31*Math.sin(.083*y-.061*x))*Math.sin(.117*y+.081*z);
   detail+=(1-arm)*s((-z-50)/35)*stitch(y-1280+.00036*x*x,girth);
   detail+=(1-arm)*s((-z-50)/35)*stitch(y-1284+.00036*x*x,girth);
   detail+=arm*stitch(58*(angle+1.56),y);
   detail+=mask*(-19*g(d/3.33)+4*g((d-5.76)/2.84));
   detail+=(1-arm)*(stitch(a-end,y)+stitch(a-end+5,y))*s((y-1028)/34)*s((1420-y)/46);
   detail+=(1-arm)*stitch(y-1382+.00076*x*x,girth);
   detail+=arm*(stitch(45*(angle+.77),y)+stitch(45*(angle+.77)-4.36,y));
   for(const {map,view} of patches){
    const {sin:S,cos:C}=view;
    const weight=S?arm*s(S*side*Math.cos(angle)):(1-arm)*s((C*z-29)/69)+arm*s(Math.sin(angle)*C);
    if(weight<.025)continue;
    const f=8000/(8000-x*S-z*C);
    const xx=view.width/2+f*(view.center-view.width/2+view.scale*(z*S-x*C));
    const yy=view.height/2+f*view.scale*(view.level-y);
    const pad=pigmentAt(map,xx,yy,ink);
    for(let j=0;j<3;j++)sample[j]+=(ink[j]-sample[j])*.97*weight*s((6-pad)/6);
   }
   detail+=arm*stitch(58*(angle+1.56)-4.4,y);
   gain*=1-.23*g((a-end+4)/8)*s((z-65)/42);
   if(arm>.46){
    const fold=y-.44*(a-u)+.38*(z-v)+6*Math.sin(.037*x-.071*z);
    for(const r of [1065,1101,1132])detail+=arm*(-14*g((fold-r)/5.78)+8*g((fold-r+9)/7));
   }
   gain*=1-.36*s((-x-36)/22)*s((150+x)/32)*s((z-70)/42)*s((y-1204)/42)*s((1384-y)/18);
  }else if(k==='loop'){
   gain*=.79;
   detail+=23*grain;
  }else if(k==='pocket'||k==='flap'){
   const edge=33-Math.abs(a-90),hinge=y-1317;
   const stitchEnd=k==='flap'?y-1369:y-1243;
   detail+=stitch(edge-4.5,y)+stitch(stitchEnd,x);
   if(k==='flap')detail+=stitch(hinge-5,x);
   gain*=k==='flap'?.984:.827;
  }else if(k==='yoke'){
   gain*=.793;
   detail+=stitch(y-1427+.47*(a-129),girth)+stitch(a-199,z);
  }else if(m.name.includes('vest binding')){
   detail+=4.26*Math.sin(2.21*y+.59*x);
   gain*=.738;
  }else if(k==='inner')detail+=6*Math.cos(x*2.86);
  else if(k==='carrier')detail+=stitch(y-1201-3*angle,angle*58)+stitch(55*(Math.abs(angle-.073)-.89),y);
  else if(k==='guard')detail+=stitch((Math.hypot((angle+.86)/1.04,(y-1094)/92)-.9)*64,tx);
  else if(k==='cuff'||k==='waist'||k==='collar'){
   const dy=k==='collar'?collar(x,z)-y:y-(k==='waist'?hem:cuff)(x,z);
   detail+=stitch(dy-5,girth)+stitch(dy-(k==='cuff'?42:28),girth);
  }else if(k==='weave'){
   gain*=1.085;
   detail+=5.11*Math.cos(4.31*x+.12*y)*Math.cos(3.24*y+3.1*z);
   if(m.name.includes('strap return'))gain*=.84;
   if(m.name.includes('rear loop')||m.name.includes('cinch tail'))gain*=1.075;
   if(m.name==='Radio pull')detail+=stitch(y-1300,x)+stitch(Math.abs(a-90)-9,y);
   if(m.name.includes('harness strap')){
    const left=a-(99+31*s(((y-1074)/540-.014)/.65));
    detail+=s((-z-65)/14)*stitch(Math.abs(left)-14,y);
   }
   detail+=5*Math.sin(5.37*x+.44*z)*Math.cos(3.16*y-1.43*z)+3.8*Math.sin(3.44*y-2.65*z);
  }else if(k==='metal'||k==='snap'||k==='buckle'){
   gain*=k==='buckle'?.68:k==='metal'?.99:.81;
   detail+=36*s((l-.85)/.26)-4;
  }
  else if(k==='thread'||k==='seam')gain*=.663+.394*s(2.65*Math.sin(1.62*(x+y+z)));
  else if(k==='lining'||k==='patina'||k==='antenna')gain*=.51;
  const t=k==='quilt'?.84:.21;
  for(let j=0;j<3;j++)pixels[i*4+j]=gain*(t*sample[j]+(1-t)*c.mean[j])+detail;
 }
}
