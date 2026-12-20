import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {hairEdge} from './porter-curls.mjs';
import {strandAxes,strandLight} from './cast-strands.mjs';
import {porterEase,porterBell} from './porter-head.mjs';

// Native local polygons. In particular the faint left cheek spot is hers,
// and neither the zip collar nor the dark temples belong to the skin.
export function porterSwatches(sheet,views){
 const maps={};
 function area(key,i,path,exclude=[],keep=(r,g,b)=>r>g+8&&r>b+16){
  maps[key]=pigmentIsland(sheet,views['face-'+i].cell,[path],exclude,keep);
 }
 area('face',1,[[156,216],[164,158],[178,126],[207,100],[239,87],[285,84],[323,102],[348,133],
   [355,163],[358,221],[349,282],[344,313],[328,334],[301,354],[278,367],[244,368],[220,361],
   [191,337],[169,313],[159,265]],
   [[[161,178],[174,155],[205,150],[239,164],[242,182],[224,182],[194,169],[179,172]],
    [[273,181],[282,163],[316,151],[343,156],[354,177],[338,169],[318,169],[290,180]],
    [[176,198],[185,188],[199,184],[213,186],[230,194],[234,204],[203,207],[185,204]],
    [[282,202],[292,193],[308,184],[321,185],[337,193],[336,199],[319,206],[293,206]],
    [[212,304],[230,297],[246,291],[258,292],[271,290],[287,297],[304,304],[297,312],[276,323],[244,325],[222,315]]]);
 area('mouth',1,[[217,306],[235,298],[249,292],[259,294],[270,291],[285,299],[300,306],[286,314],[273,321],[259,323],[241,320],[228,313]]);
 area('iris',1,[[197,193],[205,189],[211,191],[214,196],[210,201],[202,201],[198,198]],[],(r,g,b)=>r>g&&r>b&&r<102);
 area('zygomaticR',2,[[206,195],[239,163],[255,193],[265,210],[290,213],[308,226],
    [309,263],[287,304],[311,337],[308,352],[256,337],[223,317],[194,280],[202,237]]);
 area('zygomaticL',6,[[254,206],[265,179],[297,179],[314,216],[315,246],[323,271],[306,315],
    [266,335],[225,347],[216,324],[237,282],[222,249],[227,222]]);
 area('right',3,[[281,174],[339,118],[370,95],[393,131],[387,150],[340,160],[331,199],
  [365,217],[369,269],[380,299],[374,336],[339,335],[301,325],[267,302],[253,268],[279,243]]);
 area('left',5,[[123,141],[138,106],[157,93],[204,144],[231,173],[242,240],[259,265],[250,306],
  [227,321],[166,340],[135,341],[142,297],[148,247],[151,208],[178,189],[168,153]]);
 area('helixR',3,[[186,212],[189,195],[204,184],[222,187],[231,204],[242,231],[247,263],[238,274],[227,270],[210,257],[194,238]]);
 area('helixL',5,[[276,210],[288,190],[303,178],[321,180],[331,196],[329,222],[311,249],[293,264],[281,267],[274,261]]);
 area('throat',1,[[178,343],[211,365],[240,376],[278,376],[318,362],[337,342],[340,392],
    [331,411],[306,428],[280,441],[247,441],[207,423],[180,404]]);
 area('nape',4,[[181,327],[225,351],[283,346],[331,323],[336,363],[182,361]]);
 const hair=(r,g,b)=>Math.max(r,g,b)<85&&r-g<16&&g-b<16;
 area('roots',1,[[135,126],[155,76],[192,36],[229,14],[284,23],[337,54],[375,102],[377,175],
    [365,157],[348,110],[311,76],[276,67],[236,69],[192,91],[164,116],[141,169]],[],hair);
 area('waveR',3,[[77,142],[120,80],[181,30],[255,13],[321,34],[357,69],[313,125],[266,160],
    [252,190],[216,171],[193,179],[175,205],[187,247],[176,289],[121,294],[96,263]],[],hair);
 area('waveL',5,[[157,67],[214,23],[266,13],[339,33],[402,89],[440,156],[422,248],
    [391,285],[353,295],[334,263],[348,222],[336,180],[311,166],[276,174],[250,156]],[],hair);
 area('twist',4,[[139,157],[158,92],[192,45],[241,16],[284,17],[328,42],[365,91],[384,143],
   [365,218],[351,259],[317,293],[266,310],[213,305],[173,266]],[],hair);
 area('brow',1,[[184,162],[199,160],[219,167],[231,175],[215,172],[197,166]],[],(r,g,b)=>r<105&&r>b);
 return maps;
}

export function porterFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured||!sheets.face)return;
 const pigment=sheets.porter??=porterSwatches(sheets.face,views);
 const g=porterBell,s=porterEase;
 const axes=[],light=[],ink=[],wash=[];
 const roots=meshes.some(m=>m.control==='mass'),arch=meshes.some(m=>m.control==='brows');
 const eyes=meshes[0]?.eyes;
 function tint(strength){
  for(let k=0;k<3;k++)ink[k]+=(wash[k]-ink[k])*strength;
 }
 function sample(map,u,v,t,extent=10){
  if(t<=0)return;
  const d=pigmentAt(map,u,v,wash);
  tint(t*s(1-d/extent));
 }
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const id=ids[i],m=meshes[id],kind=m.kind;
  const x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2],a=Math.abs(x);
  const p=i*4,shine=pixels[p]/128,right=x>0;
  let scale=1,rim=0;
  if(kind==='skin'){
   const cam=views['face-1'],k=8000/(8000-z);
   const u=255.5+(cam.center-256-cam.scale*x)*k;
   const v=255.5+(cam.level-y)*k*cam.scale;
   const side=views[right?'face-3':'face-5'],q=8000/(8000-a);
   const l=255.5+q*(side.center-256+side.sin*z*side.scale);
   const j=255.5+q*side.scale*(side.level-y);
   const jaw=s((y-1499)/32),neck=1-s((y-1514)/32);
   const away=s((48-z)/34),ear=s((a-58)/10)*away*s((y-1560)/19)*s((1647-y)/11);
   const front=s((z-27)/53)*jaw;
   const flank=s((a-26)/32)*s((z-13)/22)*s((y-1530)/30);
   const detail=Math.sin(13.5*x+17.15*y-23.83*z)*9451.28;
   pigmentAt(pigment.throat,245+31*Math.sin(x*.033),400+15*Math.cos(.035*y),ink);
   sample(pigment.face,252+30*Math.sin(x*.035+z*.021),121+14*Math.sin(y*.029-x*.018),s((z-2)/29));
   for(let c=0;c<3;c++)ink[c]=ink[c]*.4+[112,77,58][c];
   sample(pigment.nape,252+43*Math.sin(x*.021),350+6*Math.sin(.038*y+.053*z),.66*s((24-z)/31));
   sample(pigment.throat,258+43*Math.sin(.029*x+.012*z),401+13*Math.cos(.045*y+.018*x),neck*.66);
   sample(pigment.throat,u,v,neck*s((z-6)/36),12);
   sample(pigment.face,u,v,front,17);
   sample(right?pigment.right:pigment.left,l,j,flank*(1-.67*front),20);
   if(a>31&&z>15){
    const view=views[right?'face-2':'face-6'],f=8000/(8000-x*view.sin-z*view.cos);
    const U=f*(view.center-256+view.scale*(z*view.sin-x*view.cos)),V=f*view.scale*(view.level-y);
    sample(right?pigment.zygomaticR:pigment.zygomaticL,255.5+view.rollCos*U-view.rollSin*V,255.5+view.rollSin*U+view.rollCos*V,.71*s((a-31)/14)*s((z-17)/35),11);
   }
   const concha=ear*s((z+16)/16);
   sample(right?pigment.helixR:pigment.helixL,l+.52*(a-74)*(right?1:-1),j+.13*(a-75),concha*.86,10);
   const lip=s((28-a)/7)*s((z-85)/17)*g((y-1558)/13);
   sample(pigment.mouth,u,v+.18,Math.min(1,lip*1.64),3);
   const dark=s((z-83)/20)*g((a-30)/18);
   const arching=1632.7-((a-33)/8.3)**2;
   const crease=g((y-arching)/.88)*dark;
   const lid=g((y-arching+3.55)/1.2)*dark;
   const contour=g((y-1619+.014*(a-32)**2)/1.7)*dark;
   const nose=s((z-100)/14)*g((a-8)/4)*g((y-1586.1-.11*(a-8))/2.1);
   const wing=g((a-17.8)/1.8)*g((y-1587)/6)*s((z-87)/15);
   scale=(.715+.315*shine)*(1-.36*crease-.42*lid-.13*contour-.53*nose-.18*wing-.11*ear);
   if(ear)scale*=1+(.42*shine-.23)*ear-.42*g((z-9)/4.5)*g((y-1605)/9)*ear;
   if(arch){
    const q=(a-13)/36;
    const center=1636.4+6.86*Math.sin(q*2.73)-3.95*s((q-.65)/.44);
    scale*=1-.54*g((y-center)/(3.9-2.1*Math.min(1,q)))*s((a-10)/11)*s((53-a)/9)*front;
   }
   if(roots){
    const theta=180/Math.PI*Math.atan2(x/73,(z-11)/99);
    const t=180/Math.PI*Math.atan2(Math.hypot(x/73,(z-11)/99),(y-1626)/109);
    const cover=s((hairEdge(theta)+6-t)/10);
    scale*=(1-.67*cover)-.055*away*jaw;
   }
   scale*=1-.22*g((y-1514)/16)*s((z-11)/45)-.063*neck;
   if(a>15&&y<1580){
    const plane=1548-.305*z+.025*(a-55);
    scale*=1-.164*g((y-plane)/7.9)*s((a-23)/22)*s((z+4)/30);
   }
   // Shallow folds already carry their own profile shading in the
   // paintings. Reduce the extra occlusion on the concha and cheek.
   scale*=1+.14*flank*(1-.56*front)+.09*ear;
   scale+=.44*ear*(.95-scale);
   scale+=lip*(1-scale)*.56;
   scale*=1-.042*g((y-1587)/17)*g((a-36)/12)*s((z-32)/28);
   rim=(detail-Math.floor(detail)-.5)*13.2;
   if(y<1488){
    const edge=1444+9*away+4*s((a-38)/20);
    if(y<edge)continue;
    if(y<edge+5){
     const t=s((y-edge)/5);
     for(let c=0;c<3;c++)ink[c]=t*ink[c]+(1-t)*pixels[p+c]/scale;
     rim*=t;
    }
   }
  }else if(kind==='eye'){
   const e=eyes[right?0:1],dx=x-e[0],dy=y-e[1],r=Math.hypot(dx,dy);
   const phase=Math.atan2(dy,dx),fibre=4*Math.sin(42*phase+.72*r)+4*Math.cos(19*phase-1.41*r);
   ink[0]=188;ink[1]=162;ink[2]=148;
   const iris=s((6.24-r)/.87);
   pigmentAt(pigment.iris,204+4*Math.cos(phase),195+4*Math.sin(phase),wash);
   for(let c=0;c<3;c++)wash[c]+=fibre+[29,16,5][c];
   tint(iris);
   wash[0]=22;wash[1]=14;wash[2]=10;tint(s((2.69-r)/.74));
   scale=(.54+.41*Math.min(1,shine*2))*(1-.42*g((r-5.25)/.82)-.46*s((dy+.7)/3.8)-.48*s((r-6)/7));
   rim=182*g((dx-1.56*C-2.7*S)/.77)*g((dy-1.18)/.78)+33*g((dx+2.1)/1.4)*g((dy+.53)/.64);
  }else if(m.fibre||kind==='hair'){
   const brow=m.control==='brows';
   if(brow){
    pigmentAt(pigment.brow,202+10*Math.cos(.23*x+z),166+2*Math.sin(y),ink);
    const tail=s((a-36)/14)+s((21-a)/8);
    for(let c=0;c<3;c++)ink[c]=ink[c]*.72+[18,13,9][c]*(1+1.85*tail);
   }
   else{
    pigmentAt(pigment.twist,251+82*Math.sin(.019*z+.033*x),152+96*Math.cos(.021*y-.014*z),ink);
    const phi=Math.atan2(x,z-10);
    for(const [key,angle,field] of [['face-1',0,'roots'],['face-3',1.5708,'waveR'],['face-4',Math.PI,'twist'],['face-5',-1.5708,'waveL']]){
     const weight=Math.cos(phi-angle);
     if(weight<.3)continue;
     const cam=views[key],k=8000/(8000-x*cam.sin-z*cam.cos);
     sample(pigment[field],255.5+k*(cam.center-256+cam.scale*(z*cam.sin-x*cam.cos)),255.5+k*cam.scale*(cam.level-y),weight**2,15);
    }
   }
   scale=m.tone*(brow?.69+.32*shine:.565+.27*shine);
   if(m.name==='Hairline'||m.name==='Fine roots'){
    const l=s((y-1630)/41)*.15;
    for(let c=0;c<3;c++)ink[c]+=[35,20,12][c]*l;
   }
   if(m.fibre){
    strandLight(axes[id]??=strandAxes(m),x,y,z,S,C,light);
    const root=s(light[2]/.24);
    scale*=.58+.52*root;
    rim=(brow?3:m.name==='Gathered ringlet'?13.8:9.4)*m.tone*(light[0]+.67*light[1])*root;
   }
  }else continue;
  for(let c=0;c<3;c++)pixels[p+c]=ink[c]*scale+rim;
 }
}
