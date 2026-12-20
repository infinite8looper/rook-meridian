// Pigment stays registered to the neutral pose. Each boundary is local
// to the doctor's own portrait. Pad the excluded eyes, silver wisps and
// jewellery before the first filtering operation.
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {strandLight,strandAxes} from './cast-strands.mjs';

export function doctorIslands(sheet,views,traceOnly=false){
 const skin=(r,g,b)=>r>55&&r-g>10&&g>b&&r-b>21;
 const locks=(r,g,b)=>r<128&&r-g<15&&r-b<16;
 const patch=(id,loop,holes=[],accept=skin)=>pigmentIsland(sheet,views['face-'+id].cell,[loop],holes,traceOnly?undefined:accept);
 const mouth=[[228,286],[245,279],[259,275],[268,277],[277,275],[292,280],[306,285],
  [305,291],[287,299],[271,303],[254,301],[239,295],[228,291]];
 return {
  face:patch(1,[[180,187],[196,147],[218,105],[238,99],[282,91],[302,98],[327,136],[345,174],
   [356,220],[348,284],[335,310],[300,338],[265,344],[228,336],[205,323],[185,278],[176,225]],[
    [[182,179],[190,163],[207,155],[238,158],[251,169],[246,176],[205,166]],
    [[274,173],[290,159],[326,153],[343,164],[346,175],[326,165],[280,177]],
    [[188,196],[208,182],[221,180],[236,185],[246,198],[224,203],[202,201]],
    [[282,199],[294,184],[311,178],[329,183],[338,197],[313,202]],
    [[241,249],[249,244],[264,254],[282,242],[292,249],[269,261]],mouth]),
  lips:patch(1,[[235,288],[259,278],[268,281],[279,278],[299,286],[285,297],[266,301],[249,296]]),
  throat:patch(1,[[202,335],[231,348],[285,351],[333,331],[335,384],[279,409],[224,383],[201,367]]),
  right:patch(3,[[311,191],[340,158],[370,134],[382,107],[398,147],[360,160],[351,190],
   [386,203],[392,240],[374,285],[389,328],[334,316],[284,288],[282,269],[313,247]]),
  left:patch(5,[[201,171],[179,153],[155,112],[139,142],[175,163],[194,186],[134,211],
   [147,268],[157,296],[132,330],[194,320],[248,286],[258,254],[227,209]]),
  rightEar:patch(3,[[215,212],[234,216],[251,234],[250,252],[244,256],[233,254],[218,235]],
   [[[245,248],[266,245],[263,261],[248,266]]]),
  leftEar:patch(5,[[278,262],[280,255],[297,229],[311,222],[304,242],[285,266]],
   [[[266,263],[276,260],[277,272],[266,271]]]),
  hair:patch(1,[[145,177],[140,148],[166,76],[217,44],[266,23],[334,47],[379,98],[394,165],[379,200],
   [360,164],[312,89],[280,80],[210,97],[160,179]],[],locks),
  knot:patch(4,[[184,190],[217,149],[277,135],[348,165],[364,220],[341,275],[282,307],[226,291],[177,255]],[],locks),
  temple:patch(3,[[144,103],[199,45],[265,26],[331,40],[357,110],[314,157],
   [293,216],[245,202],[173,186]],[],locks)
 };
}

export function doctorFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S=0,C=1){
 if(!textured||!sheets.face)return;
 const maps=sheets.doctor??=doctorIslands(sheets.face,views);
 const axes=sheets.doctorAxes??=new WeakMap();
 const rgb=[0,0,0],tmp=[0,0,0],swatch=[0,0,0];
 const clamp=x=>Math.max(0,Math.min(1,x)),bell=x=>Math.exp(-x*x);
 function projectPaint(chart,n,x,y,z,out){
  const v=views['face-'+n],k=8000/(8000-x*v.sin-z*v.cos);
  const a=v.center-256+v.scale*(z*v.sin-x*v.cos),b=(v.level-y)*v.scale;
  return pigmentAt(chart,255.5+k*(v.rollCos*a-v.rollSin*b),255.5+k*(v.rollSin*a+v.rollCos*b),out);
 }
 function mix(value){for(let c=0;c<3;c++)rgb[c]+=value*(tmp[c]-rgb[c])}
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],j=4*i,x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if(m.kind==='skin'){
   const a=Math.abs(x+.55);
   // Replace deep padding with a tap inside the cheek, avoiding long
   // streaks above the hairline in the bare inspection.
   const dist=projectPaint(maps.face,1,x,y,z,rgb);
   // Restore a little local contrast after bilinear filtering.
   if(dist<1&&y>1515&&y<1588){
    projectPaint(maps.face,1,x-1,y-1,z,tmp);
    projectPaint(maps.face,1,x+1,y+1,z,swatch);
    for(let c=0;c<3;c++)rgb[c]+=.39*(rgb[c]-.5*(tmp[c]+swatch[c]));
   }
   if(dist>2){
    pigmentAt(maps.face,211+12*Math.sin(.19*x+.11*z),231+15*Math.sin(.133*y+.071*z),tmp);
    mix(clamp((dist-2)/9));
   }
   // Only the anterior face can receive this projection. A local
   // sample of clear forehead skin supplies the unobserved scalp.
   // Blend in two differently oriented grain samples to avoid long
   // lines above the hairline and at the sides of the head.
   const hidden=Math.max(clamp((78-z)/36),clamp((y-1656)/14));
   if(hidden){
    pigmentAt(maps.face,266+16*Math.sin(.127*x+.094*z),135+12*Math.sin(.15*y-.113*z),tmp);
    pigmentAt(maps.face,261+18*Math.sin(.093*z-.158*y),132+11*Math.sin(.123*x+.117*y),swatch);
    for(let c=0;c<3;c++)tmp[c]=.32*tmp[c]+.21*swatch[c]+.37*[181,125,96][c];
    mix(hidden);
   }
   const side=clamp((87-z)/32)*clamp((a-28)/18);
   if(side){
    const pad=projectPaint(x>0?maps.right:maps.left,x>0?3:5,x,y,z,tmp);
    mix(side*clamp(1-pad/7)*clamp((y-1504)/49)*clamp((z-27)/26));
   }
   const throat=clamp((1532-y)/31)*clamp((93-z)/41);
   if(throat){
    pigmentAt(maps.throat,268-x*.79,354+24*Math.sin((1501-y)*.021),tmp);
    mix(throat);
   }
   const ear=clamp((a-51)/10)*clamp((y-1536)/8)*clamp((1612-y)/16)*clamp((42-z)/15)*clamp((z+20)/11);
   if(ear){
    const gap=projectPaint(x>0?maps.rightEar:maps.leftEar,x>0?3:5,x,y,z,tmp);
    mix(.38*ear*clamp(1-gap/5));
   }
   const b=y-1542-.0013*a*a;
   const lip=clamp((23-a)/3)*clamp((7.7-.0088*a*a-Math.abs(b+1))/2.3)*clamp((z-91)/14);
   if(lip){
    projectPaint(maps.lips,1,x,y,z,tmp);mix(lip);rgb[0]+=6*lip;rgb[1]-=3*lip;
   }
   const around=bell((a-29.6)/16)*bell((y-1606)/7.5)*clamp((z-61)/20);
   const nostril=bell((a-10)/3.3)*bell((y-1568)/2.1)*clamp((z-104)/14);
   const seam=bell(b/.86)*clamp((26-a)/4)*clamp((z-92)/13);
   const fold=y-1614+.035*(a-29)**2;
   const crease=bell(fold/1.04)*bell((a-29)/13)*clamp((z-65)/20);
   const light=.76+.29*pixels[j]/132+ear*(.49*pixels[j]/132-.46)-.085*around-.78*nostril-.47*seam-.23*crease;
   for(let c=0;c<3;c++)rgb[c]*=light;
  }else if(m.kind==='eye'){
   const [u,v,r]=m.vertices[0],dx=x-u,dy=y-v,dz=z-r+16;
   const radius=Math.hypot(dx,dy),light=1-.23*bell((dy-4)/2.4)-.32*clamp((radius-6)/5);
   const gleam=221*bell((dx+1.8-S*3)/1.06)*bell((dy-1.8)/.94)+65*bell((dx-1.35)/.52)*bell((dy-2.15)/.67);
   const grain=7*Math.sin(29*Math.atan2(dx,dy)+.8*radius)+9*bell((radius-4)/1.2);
   for(let c=0;c<3;c++){
    const value=dz<14.6?[139,117,103][c]:radius<2.6?[24,16,14][c]:radius>5.5?[43,28,24][c]:[60,38,24][c]+grain;
    rgb[c]=value*light+gleam;
   }
  }else if(m.fibre){
   if(!axes.has(m))axes.set(m,strandAxes(m));
   strandLight(axes.get(m),x,y,z,S,C,tmp);
   const shade=28.5*m.tone+12*tmp[0]+6*tmp[1];
   if(m.kind==='brow'){
    rgb[0]=shade+23;rgb[1]=shade+12;rgb[2]=shade+5;
   }else{
    const silver=clamp((m.tone-1)*.52)*(.72+.24*Math.sin(.115*x+.067*z+.192*y));
    rgb[0]=shade+silver*21+3;rgb[1]=shade+silver*24;rgb[2]=shade+silver*29;
   }
  }else if(m.kind==='hair'){
   const rear=clamp((-z-17)/42),side=clamp((Math.abs(x)-24)/39);
   const pad=projectPaint(maps.hair,1,x,y,z,rgb);
   if(pad>6){
    pigmentAt(maps.hair,218+x*.47,60+9*Math.sin(y*.073),tmp);
    mix(clamp((pad-6)/24));
   }
   if(side){
    const d=projectPaint(maps.temple,3,Math.abs(x),y,z,tmp);
    if(d>3){
     pigmentAt(maps.temple,221+41*Math.sin(.024*z),74+24*Math.sin(.052*y),swatch);
     for(let c=0;c<3;c++)tmp[c]+=clamp((d-3)/10)*(swatch[c]-tmp[c]);
    }
    mix(side);
   }
   if(rear){
    const d=projectPaint(maps.knot,4,x,y,z,swatch);
    if(d>3){
     pigmentAt(maps.knot,263+47*Math.sin(.02*x),204+34*Math.sin(.049*y),tmp);
     for(let c=0;c<3;c++)swatch[c]+=clamp((d-3)/11)*(tmp[c]-swatch[c]);
    }
    for(let c=0;c<3;c++)rgb[c]+=rear*(swatch[c]-rgb[c]);
   }
   const shade=.69+.34*pixels[j]/39;
   const even=Math.max(clamp((1628-y)/24)*clamp((Math.abs(x)-51)/11),.72*clamp((-z-34)/28));
   for(let c=0;c<3;c++)rgb[c]+=.8*even*(32-c-rgb[c]);
   for(let c=0;c<3;c++)rgb[c]*=shade;
  }else continue;
  for(let c=0;c<3;c++)pixels[j+c]=rgb[c];
 }
}

// Keep 03's frozen shader byte-for-byte. Reuse its masked skin and
// mass shading. Only the new eye rims, eyes and fibres need relighting.
export function doctorFinish04(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S=0,C=1){
 if(!textured||!sheets.face)return;
 // Sample proximity to the actual swept scalp and knot, independently
 // of camera direction. Reuse the field while turning or replaying.
 let contact;
 if(meshes.some(m=>m.control==='mass')){
  if(!sheets.doctorContact){
   const n=72,plane=n*n,field=new Float32Array(n**3);
   const kernel=Array.from({length:325},(_,i)=>.43*Math.exp(-i/75)+.16*Math.exp(-i/200));
   for(const mesh of meshes)if(mesh.control==='mass')for(const [x,y,z] of mesh.vertices){
    const a=x/4+36,b=(y-1470)/4,c=z/4+36;
    for(let i=Math.max(0,Math.ceil(a-4.5));i<=Math.min(n-1,a+4.5);i++)
     for(let j=Math.max(0,Math.ceil(b-4.5));j<=Math.min(n-1,b+4.5);j++)
      for(let k=Math.max(0,Math.ceil(c-4.5));k<=Math.min(n-1,c+4.5);k++){
       const r=Math.round(16*((i-a)**2+(j-b)**2+(k-c)**2));
       if(r<kernel.length){
        const q=i+j*n+k*plane;
        field[q]=Math.max(field[q],kernel[r]);
       }
      }
   }
   sheets.doctorContact=(x,y,z)=>{
    const a=x/4+36,b=(y-1470)/4,c=z/4+36;
    if(Math.min(a,b,c)<0||Math.max(a,b,c)>=n-1)return 1;
    const i=Math.floor(a),j=Math.floor(b),k=Math.floor(c),q=i+n*j+plane*k;
    const u=a-i,v=b-j,t=c-k;
    const sample=p=>field[p]*(1-u)+field[p+1]*u;
    const layer=p=>sample(p)*(1-v)+sample(p+n)*v;
    return 1-layer(q)*(1-t)-layer(q+plane)*t;
   };
  }
  contact=sheets.doctorContact;
 }
 const raw=pixels.slice(),base=depth.slice();
 for(let i=0;i<base.length;i++)if(base[i]){
  const m=meshes[ids[i]];
  if(m.kind==='eye'||m.fibre)base[i]=0;
 }
 doctorFinish(meshes,pixels,ids,xyz,base,w,h,sheets,views,textured,S,C);
 const axes=sheets.doctorAxes,clamp=x=>Math.max(0,Math.min(1,x)),bell=x=>Math.exp(-x*x);
 const rgb=[0,0,0],tmp=[0,0,0],brows=meshes.some(m=>m.kind==='brow');
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],j=4*i,x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if(m.kind==='skin'){
   if(contact){
    const factor=1-(1-contact(x,y,z))*(1-.52*clamp((z-26)/46));
    for(let c=0;c<3;c++)pixels[j+c]*=factor;
   }
   if(y<1510||z<60)continue;
   const a=Math.abs(x+.55),b=y-1542-.0013*a*a;
   const around=bell((a-29.6)/16)*bell((y-1606)/7.5)*clamp((z-61)/20);
   const nostril=bell((a-10)/3.3)*bell((y-1568)/2.1)*clamp((z-104)/14);
   const seam=bell(b/.86)*clamp((26-a)/4)*clamp((z-92)/13);
   const fold=y-1614+.035*(a-29)**2;
   const arch=1.65*bell((a-29.6)/7.4)-1.94*bell((Math.abs(a-29.6)-12)/5);
   const lid=bell((y-1609.05-arch+1.6*bell((Math.abs(a-29.6)-13)/4))/.92)*bell(((a-29.6)/13.8)**2)*clamp((z-62)/18);
   const water=bell((y-1601.3-.004*(a-29.6)**2)/.58)*bell((a-29.6)/11)*clamp((z-65)/18);
   const crease=bell(fold/1.04)*bell((a-29)/13)*clamp((z-65)/20);
   const brow=bell((y-1623+((a-31)/12)**2)/3.7)*bell(((a-29)/18)**2)*clamp((z-66)/18);
   const old=.76+.29*raw[j]/132-.085*around-.78*nostril-.47*seam-.23*crease;
   const light=old-(brows?.38*brow:0)+.195*around+.07*nostril+.19*seam-.1*crease-.55*lid+.28*water;
   for(let c=0;c<3;c++)pixels[j+c]*=light/old;
   continue;
  }else if(m.kind==='eye'){
   const [u,v,r]=m.vertices[0],dx=x-u,dy=y-v,dz=z-r+16;
   const radius=Math.hypot(dx,dy),light=1-.23*bell((dy-4)/2.4)-.32*clamp((radius-6)/5);
   const gleam=162*bell((dx+1.24-S*4)/.85)*bell((dy-1.65)/.86)+176*bell((dx-1.1-S*4)/.81)*bell((dy-1.9)/.75)
    +21*bell((dy-2.03)/2)*bell((dx-S*4)/3.5);
   const grain=7*Math.sin(29*Math.atan2(dx,dy)+.8*radius)+9*bell((radius-4)/1.2);
   for(let c=0;c<3;c++){
    const value=dz<14.6?[160,137,126][c]:radius<2.6?[24,16,14][c]:radius>5.5?[43,28,24][c]:[63,39,26][c]+grain;
    rgb[c]=value*light+gleam;
   }
  }else if(m.fibre){
   if(!axes.has(m))axes.set(m,strandAxes(m));
   strandLight(axes.get(m),x,y,z,S,C,tmp);
   const shade=26*m.tone+14*tmp[0]+7*tmp[1];
   if(m.kind==='brow'){
    rgb[0]=shade+23;rgb[1]=shade+12;rgb[2]=shade+5;
   }else{
    const temple=clamp((Math.abs(x)-45)/24)*bell((y-1608)/32)*bell((z-23)/55);
    const glint=.76+.24*Math.sin(.115*x+.067*z+.192*y);
    const silver=clamp((m.tone-1)*.55)*glint;
    const lift=(.75+.25*tmp[0])*(.57+.43*bell((tmp[2]-.44)/.35));
    const tone=(14+.7*shade+silver*(30+57*temple)+16*tmp[0]+7*tmp[1])*lift;
    const reflection=clamp((Math.abs(x)-48)/21)*bell((y-1607)/24)*bell((z-33)/36);
    const glimmer=(silver+reflection*.6)*(.63+.3*tmp[0]);
    rgb[0]=tone*.84+glimmer*47+3;rgb[1]=tone*.81+glimmer*52;rgb[2]=tone*.77+glimmer*55;
   }
  }else continue;
  for(let c=0;c<3;c++)pixels[j+c]=rgb[c];
 }
}
