import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
export const watchColors={skin:'#888888',mouth:'#351415',eye:'#aea49a',iris:'#452717',irisCore:'#372012',
 pupil:'#0d0909',limbus:'#1c1411',shell:'#333237',band:'#373637',steel:'#746b60',
 rubber:'#1b191a',web:'#575347',hemp:'#736856',edge:'#545052',root:'#241d1b',coil:'#211b19',brow:'#211a17'};
export function watchMaps(sheet,views){
 const island=(n,region,holes=[],test)=>pigmentIsland(sheet,views['face-'+n].cell,[region],holes,test);
 const skin=(r,g,b)=>r>g+4&&r>b+2;
 const face=island(1,[[150,201],[157,166],[174,136],[204,119],[253,111],[305,115],[337,126],
  [359,151],[369,182],[371,242],[356,294],[334,342],[302,365],[269,376],[231,369],[190,343],[165,297],[152,251]],
  [[[174,196],[194,182],[221,183],[242,198],[224,207],[196,207]],
   [[280,197],[307,181],[331,184],[347,198],[322,208],[302,207]],
   [[203,307],[227,290],[245,282],[280,282],[323,304],[287,324],[231,322]]],skin);
 const lips=island(1,[[211,306],[239,290],[253,287],[263,291],[273,287],[292,292],[313,305],[298,314],[271,322],[245,320],[229,314]],[],skin);
 const cheeks=[
  island(3,[[307,178],[328,148],[362,126],[402,131],[409,168],[390,178],[374,194],
   [396,215],[405,266],[386,299],[406,338],[398,363],[370,358],[342,325],[323,266]],[],skin),
  island(5,[[117,121],[163,144],[197,172],[201,201],[174,291],[157,337],[128,358],
   [118,342],[129,294],[112,240],[123,214],[149,197],[130,178],[110,168]],[],skin)];
 const ears=[
  island(3,[[204,212],[220,195],[241,195],[253,207],[263,259],[253,279],[236,271],[212,251]],[],skin),
  island(5,[[252,211],[268,193],[291,192],[302,202],[304,229],[282,264],[258,277],[250,267]],[],skin)];
 const nape=island(4,[[176,230],[336,225],[337,277],[330,323],[199,331],[180,290]],[],skin);
 const throat=island(1,[[179,361],[219,390],[265,401],[307,389],[344,359],[335,392],[289,424],[258,433],[217,417],[188,400]],[],skin);
 // The crown in profile supplies scuffed paint away from straps,
 // fasteners and rolled edges. Only use that finish on the hard shell.
 const paint=island(3,[[112,129],[136,86],[191,52],[273,38],[302,44],[318,67],[296,94],[210,113],[155,136]]);
 return {face,lips,ears,cheeks,nape,throat,paint};
}
function watchUV(v,x,y,z){
 const k=8000/(8000-x*v.sin-z*v.cos);
 const a=v.center-256+v.scale*(z*v.sin-x*v.cos),b=v.scale*(v.level-y);
 return [255.5+k*(a*v.rollCos-b*v.rollSin),255.5+k*(a*v.rollSin+b*v.rollCos)];
}
export function watchFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,on){
 if(!on||!sheets.face)return;
 const maps=sheets.watch??=watchMaps(sheets.face,views);
 const rgb=[],tmp=[],sling=meshes.some(m=>m.name==='Chin sling'),helmet=meshes.some(m=>m.kind==='shell');
 const blend=(a,b,t)=>a+(b-a)*Math.min(1,Math.max(0,t));
 const ramp=(x,a,b)=>blend(0,1,(x-a)/(b-a));
 const sample=(map,n,x,y,z,t)=>{
  if(t<=0)return;
  const [u,v]=watchUV(views['face-'+n],x,y,z);
  pigmentAt(map,u,v,tmp);
  for(let j=0;j<3;j++)rgb[j]=t>=1?tmp[j]:blend(rgb[j],tmp[j],t);
 };
 for(let i=0;i<depth.length;i++)if(depth[i]){
  const m=meshes[ids[i]],x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2],p=i*4,a=Math.abs(x);
  if(m.kind==='skin'){
   const s=x>0?0:1,side=s?5:3;
   const light=pixels[p]/136;
   sample(maps.face,1,x,y,z,1);
   sample(maps.lips,1,x,y,z,ramp(1-((y-1549)/11)**2-(a/28)**2,-.22,.4)*ramp(z,98,116));
   sample(maps.cheeks[s],side,x,y,z,ramp(a,38,61)*ramp(z,92,71));
   sample(maps.throat,1,x,y,z,ramp(y,1540,1502)*ramp(z,96,54));
   // Use a bounded neck sample where the webbing hides the skin.
   // Never drag the last valid texel across the jaw or down the throat.
   const sideNeck=ramp(z,74,46)*ramp(y,1648,1590);
   // Anchor an inset nape patch on the surface of the neck and
   // preserve low-frequency curvature shading across the seam.
   const under=Math.max(sideNeck,ramp(y,1522,1501)*ramp(z,103,72));
   const u0=258+21*Math.sin(x*.085+z*.08)+6*Math.sin(z*.53+y*.42);
   const v0=304+9*Math.sin(y*.141+z*.025)+3*Math.sin(x*.44);
   pigmentAt(maps.nape,u0,v0,tmp);
   for(let j=0;j<3;j++)rgb[j]=blend(rgb[j],.32*tmp[j]+[77,48,35][j],under);
   sample(maps.nape,4,x,y,z,ramp(z,9,-35)*ramp(y,1540,1574));
   sample(maps.ears[s],side,x,y,z,ramp(a,58,67)*ramp(z,51,34)*ramp(z,-28,-7)*ramp(y,1544,1562)*ramp(y,1623,1610));
   // Under the removable helmet the hidden scalp uses a bounded
   // temple sample. The source contains no view of the bare crown.
   const scalp=ramp(y,1647,1668);
   if(scalp){
    pigmentAt(maps.face,263+31*Math.cos(.32*x+.27*y+.37*z),143+6*Math.sin(.71*z+.67*x),tmp);
    for(let j=0;j<3;j++)rgb[j]=blend(rgb[j],tmp[j]*.04+[122,78,57][j],scalp);
   }
   // Beyond the ear bowl the profile camera grazes the cartilage.
   // Sample its shaded return from a bounded region of the same ear.
   const reverse=ramp(29-z,0,18)*ramp(a,59,68)*ramp(y,1547,1564)*ramp(y,1622,1606);
   if(reverse){
    pigmentAt(maps.ears[s],(s?274:234)+6*Math.sin(.23*x+.31*z),234+8*Math.sin(.26*y+.09*z),tmp);
    for(let j=0;j<3;j++)rgb[j]=blend(rgb[j],tmp[j]*.22+[82,49,35][j],reverse);
   }
   const hash=Math.sin(x*128.21+y*43.71+z*251.79)*47381.78;
   const grit=hash-Math.floor(hash);
   const beard=ramp(z,33,68)*ramp(y,1571-.34*(64-a),1528);
   const grain=(grit-.5)*(16+beard*27+9*under)+1.9*Math.sin(x*.9+y*1.05+z*1.43);
   const belt=sling?ramp(1-Math.abs(z-(48+(1590-y)*.35))/16,0,.55)*ramp(a,36,60)*ramp(y,1515,1532):0;
   const occlusion=1-.27*belt-(helmet?.17:0)*ramp(y,1620,1653)*ramp(z,37,75)-.14*beard;
   // Lid fold, lash roots and moisture line are attached to the
   // measured socket. No sclera or iris detail is baked into this layer.
   const lateral=(a-28.5)/13.6;
   const arc=Math.max(0,1-lateral*lateral);
   const lid=ramp(z,73,87)*ramp(arc,-.01,.19)*ramp(Math.abs(lateral),1.2,.94);
   const up=y-1608.3-4.16*arc-.57*lateral,lo=y-1608.3+3.98*arc-.98*lateral;
   const crease=lid*(.71*Math.exp(-up*up/2.27)+.27*Math.exp(-((up-3.8)**2)/1.3)+.43*Math.exp(-lo*lo/1.34));
   const sheen=lid*(22*Math.exp(-((up-2.1)**2)/1.4)+24*Math.exp(-((lo+1.45)**2)/.76));
   const edge=ramp(z,103,115)*ramp(1-((y-1549)/10)**2-(a/24)**2,0,.6);
   for(let j=0;j<3;j++)pixels[p+j]=rgb[j]*(.78+.25*light)*occlusion*(1-crease)+grain+sheen+edge*(j?4:14);
  }else if(m.kind==='eye'){
   const dx=x-m.center[0],dy=y-m.center[1]-.09,r=Math.hypot(dx,dy);
   const iris=ramp(r,6.55,5.8),pupil=ramp(r,2.9,2.35),glint=Math.exp(-((dx-2)**2+(dy-1.7)**2)/.75);
   for(let c=0;c<3;c++){
    const corona=.91-.09*dy+.20*Math.sin(42*Math.atan2(dy,dx));
    const u=blend([164,141,134][c],[62,34,20][c]*corona*ramp(r,6.5,4.7),iris);
    pixels[p+c]=blend(u,11,pupil)*(.85-.049*dy-.055*Math.max(0,r-5))+245*glint;
   }
  }else{
   if(m.kind==='shell'||m.kind==='band'){
    const u=220+73*Math.sin(.0131*x+.0149*z+.0039*y);
    const v=83+21*Math.sin(.0381*y-.0151*z)-.19*(u-220);
    pigmentAt(maps.paint,u,v,tmp);
    for(let j=0;j<3;j++)pixels[p+j]=.77*pixels[p+j]+.51*tmp[j]-12;
   }
   if(m.kind==='root'){
    const t=ramp(y,1542+Math.max(0,z+43)*.53,1593+Math.max(0,z+50)*.48);
    for(let j=0;j<3;j++)pixels[p+j]=blend([102,65,48][j],pixels[p+j],.08+.92*t);
   }
   if(m.kind==='web'||m.kind==='hemp'){
    const weave=2.6*Math.cos(x*11)+3.8*Math.sin(1100*Math.atan2(z-16,y-1602));
    for(let j=0;j<3;j++)pixels[p+j]+=weave;
   }
   const f=Math.sin(x*174.21+y*23.91+z*89.21)*43758.43;
   const q=f-Math.floor(f);
   const grain=(m.kind==='brow'?10:0)+(q-.5)*(m.kind==='root'?33:m.layer==='hair'?9:18)+(q>.978?17:0)+1.7*Math.cos(1.3*x+.76*y+1.7*z);
   for(let c=0;c<3;c++)pixels[p+c]+=grain;
  }
 }
}
export const watchHelpers=[pigmentIsland,pigmentAt,resolveCoverage,watchMaps,watchUV];
