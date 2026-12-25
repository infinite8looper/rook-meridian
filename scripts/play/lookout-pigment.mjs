// The six portrait cells supply separate islands in one rest-space chart.
// The sclera, iris, brows, lip seam and scalp are distinct surfaces.
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {strandAxes,strandLight} from './cast-strands.mjs';
import {resolveCoverage} from './hair-coverage.mjs';

export const lookoutColors={skin:'#858585',eye:'#9b8d89',iris:'#45271b',irisCore:'#332018',
 limbus:'#1f1613',pupil:'#0f0a09',mouth:'#301312',roots:'#313039',wave:'#201c1c',
 brow:'#342321',lash:'#1c1412'};

export function lookoutMaps(sheet,views){
 const warm=(r,g,b)=>r>g+7&&r>b+11;
 const island=(i,p,holes=[],test=warm)=>pigmentIsland(sheet,views['face-'+i].cell,[p],holes,test);
 const skin=island(1,[[181,203],[190,181],[200,164],[227,157],[250,136],[270,112],
  [287,104],[320,101],[341,130],[352,154],[366,190],[366,218],[356,263],[350,290],
  [337,311],[313,331],[295,341],[262,342],[229,330],[204,304],[194,280],[184,240]],
  [[[203,193],[214,184],[227,181],[240,184],[254,198],[237,202],[222,202],[210,198]],
   [[294,198],[306,184],[321,181],[336,184],[344,193],[338,198],[325,202],[309,202]],
   [[190,174],[200,158],[237,157],[259,164],[260,175],[224,169],[205,169]],
   [[287,174],[296,162],[330,155],[351,157],[359,172],[330,168],[304,170]],
   [[236,288],[258,274],[283,271],[313,285],[310,297],[281,306],[253,303],[236,296]]]);
 const lip=island(1,[[236,291],[245,286],[260,275],[267,273],[276,275],[285,273],
  [296,278],[314,290],[300,299],[291,302],[278,304],[258,302],[247,298]],[],(r,g,b)=>r>g+2);
 const cheeks=[
  island(3,[[324,207],[340,185],[350,165],[358,174],[352,191],[367,198],[379,204],
   [380,223],[370,242],[366,273],[377,304],[370,314],[329,310],[292,288],[301,261],[314,240]]),
  island(5,[[148,207],[159,194],[179,187],[190,163],[213,169],[215,196],[218,221],[226,243],
   [257,264],[222,299],[168,317],[151,307],[158,280],[157,253],[142,229]])
 ];
 const ears=[
  island(3,[[225,200],[233,182],[244,174],[255,173],[265,179],[282,200],[277,221],[273,245],[262,251],[241,241],[229,224]]),
  island(5,[[252,225],[262,199],[269,186],[281,174],[294,172],[306,180],[312,194],[310,216],[299,235],[280,247],[267,250],[258,243]])
 ];
 const throat=island(1,[[209,324],[245,344],[285,350],[322,336],[337,325],[344,374],[307,413],[282,421],[248,415],[207,379]]);
 const nape=island(3,[[211,304],[266,264],[288,284],[317,317],[298,350],[228,334],[208,327]]);
 const brow=island(1,[[201,163],[214,160],[233,160],[255,166],[256,172],[230,167],[206,167]],[],(r,g,b)=>r<93);
 const waves=island(3,[[89,105],[135,48],[192,24],[260,15],[327,22],[369,38],
  [388,76],[366,118],[312,155],[272,161],[232,169],[215,234],[154,212],[108,179]],[],(r,g,b)=>r<97&&r-b<18);
 // Exclude the part, background, skin and ear rims. The grey of
 // the backdrop starts near 90. Deep warm shades can be skin.
 const curls=[
  [[125,143],[145,95],[179,41],[217,24],[270,13],[310,20],[351,54],[394,104],[400,145],[381,189],
   [369,179],[345,123],[322,86],[291,84],[269,95],[237,139],[197,148],[164,195],[137,173]],
  [[96,124],[137,57],[189,27],[254,14],[305,16],[353,39],[370,88],[391,119],[385,152],[359,103],
   [336,89],[300,114],[278,143],[239,155],[221,181],[206,208],[198,195],[170,196],[148,212],[167,259],[123,224],[105,178]],
  [[81,124],[115,64],[168,24],[238,15],[310,26],[371,62],[386,111],[383,132],[350,146],[321,167],[295,204],
   [274,179],[248,168],[227,181],[219,202],[228,235],[216,270],[185,291],[153,245],[112,204],[93,159]],
  [[136,129],[154,84],[197,44],[249,19],[290,17],[337,35],[379,88],[390,139],[366,184],[343,205],[319,278],
   [288,286],[258,301],[204,289],[177,224],[165,189],[140,166]],
  [[118,105],[149,58],[197,35],[263,13],[322,21],[387,67],[411,113],[412,158],[384,215],[343,251],[323,281],
   [302,249],[317,216],[314,184],[295,165],[266,175],[246,202],[221,153],[202,126],[174,96],[149,91],[134,101]],
  [[112,125],[151,73],[197,37],[254,17],[307,24],[362,45],[395,91],[410,123],[402,176],[381,219],
   [374,186],[348,182],[317,212],[297,157],[269,123],[241,84],[219,86],[192,99],[168,130],[138,155],[119,151]]
 ].map((loop,i)=>island(i+1,loop,[],(r,g,b)=>r<91&&r-b<14&&r-g<13&&b-r<5));
 return {skin,lip,cheeks,ears,throat,nape,brow,waves,curls};
}

export function lookoutUV(v,x,y,z){
 const k=8000/(8000-x*v.sin-z*v.cos);
 const p=v.center-256+v.scale*(z*v.sin-x*v.cos),q=v.scale*(v.level-y);
 return [255.5+k*(p*v.rollCos-q*v.rollSin),255.5+k*(p*v.rollSin+q*v.rollCos)];
}

// Deep umber iris with a darker upper arc under the lid. The highlights
// sit on the globe, so occlusion by the lid survives side views.
export function lookoutEye(mesh,x,y,z,out){
 const {sin,atan2,exp,min,max}=Math;
 const [cx,cy,cz]=mesh.center,u=x-cx,v=y-cy-.14,d=z-cz,r=Math.hypot(u,v);
 const sat=t=>min(1,max(0,t));
 const edge=sat((r-5.36)*2.1),pupil=sat((r-2.33)*4),limb=sat((r-4.45)*1.3);
 const theta=atan2(v,u);
 const grain=7*sin(theta*45+1.7*r)+3*sin(77*theta-r);
 const c=u*(cx>0?1:-1);
 const lid=sat((v+1.55+.024*c*c-.06*c)/6.36);
 const shade=(1-.88*lid**3)*(1-.28*sat((-v-3.12+.016*c*c)/1.87));
 const top=sat((v+1.5)/6.3);
 const shine=(a,b,h,w)=>exp(-(((u-a)/h)**2+((v-b)/w)**2));
 const catchlight=206*shine(1.87,2.16,1.04,.82)+102*shine(.69,2.45,.36,.58)+31*shine(-1.45,-3.8,.45,.28);
 const side=sat((Math.abs(u)-6.6)/7);
 for(let k=0;k<3;k++){
  const sclera=([161,142,137][k]-[63,78,75][k]*side)*(1-.39*lid);
  const iris=([69,43,29][k]+grain-7*limb)*(1-.38*top)*(1-.41*limb);
  const dark=[19,12,9][k]+(iris-[19,12,9][k])*pupil;
  out[k]=(dark+(sclera-dark)*edge)*shade+catchlight*sat((d-12)/2);
 }
}

export function lookoutSkinTone(maps,views,x,y,z,light,out,brows,hair){
 const {abs,sin,cos,exp,floor,min,max}=Math;
 const ramp=(n,a,b)=>{const t=min(1,max(0,(n-a)/(b-a)));return t*t*(3-2*t)};
 const bell=(n,r)=>exp(-((n/r)**2));
 const [f,t]=lookoutUV(views['face-1'],x,y,z),a=abs(x+.2),side=x>0?0:1;
 const [u,h]=lookoutUV(views[side?'face-5':'face-3'],x,y,z);
 const inside=(q,v,w)=>q+(v-q)*w;
 const mix=(map,s,r,k,fall=22)=>{
  if(k<=0)return;
  const rgb=[];
  const distance=pigmentAt(map,s,r,rgb);
  k*=1-ramp(distance,2,fall);
  for(let j=0;j<3;j++)out[j]=inside(out[j],rgb[j],k);
 };
 // Start with an unmarked cheek patch under the scalp. Soft weights
 // prevent cheek and brow features appearing on the nape.
 const fold=(x,n)=>abs(x-n*2*floor(.5+x/(2*n)));
 pigmentAt(maps.cheeks[0],324+fold(z*.89+x*.36,17),228+fold(.95*y,18),out);
 const rear=ramp(z,17,-23),neck=ramp(y,1549,1499);
 mix(maps.nape,235+fold(a+z*.4,41),302+fold(y,24),max(rear,neck)*.88);
 mix(maps.throat,277-.83*x,350+.86*(1512-y),neck*ramp(z,-42,18),18);
 const profile=ramp(a,29,61)*ramp(z,-8,42)*ramp(y,1495,1530);
 const jaw=ramp(y,1519,1536);
 mix(maps.cheeks[side],u,h,profile*jaw*ramp(y,1654,1639),20);
 const chinEdge=ramp(a,9,31)*ramp(y,1547,1516);
 const front=ramp(z,36,62)*(1-.95*profile*ramp(z,82,40))*ramp(y,1502,1518)*(1-.89*chinEdge);
 const lips=bell(y-1552,9)*ramp(a,33,9)*ramp(z,78,102);

 const mouthY=t-1.65*lips;
 if(y>1638&&z>18)mix(maps.skin,273+fold(1.32*x-.5*z,40),122+fold(y+z*.24,27),ramp(y,1638,1662)*ramp(z,18,70),8);
 const flank=ramp(a,20,35)*ramp(y,1634,1646);
 mix(maps.skin,f,t,front*ramp(y,1667,1652)*(1-flank),8);
 mix(maps.lip,275.4+(f-275.4)*.98,mouthY,front*ramp(y,1567,1560)*ramp(y,1538,1546),4.2);
 // Keep the cast shadow underneath the removable brow layer.
 // Refill its footprint with a clear patch above her nasal bridge.
 if(!brows&&y>1619&&z>27){
  const arch=1628.7+4.8*sin((a-10)*.076);
  const clean=ramp(a,1,12)*ramp(a,66,48)*ramp(z,27,66)*ramp(y,arch-8,arch-2.4)*ramp(y,arch+24,arch+3);
  mix(maps.cheeks[0],324+fold(z*.89+x*.36,17),228+fold(.95*y,18),clean*.86,7);
 }
 if(!hair&&y>1635){
  const plain=ramp(y,1635,1662);
  mix(maps.cheeks[0],324+fold(z*.89+x*.36+.7*y,17),228+fold(.95*y-.35*x,18),.86*plain,7);
  mix(maps.cheeks[1],171+fold(z*.8+y*.61,24),210+fold(x*.78-.58*y,18),.34*plain,7);
 }
 const ear=ramp(a,54,66)*ramp(z,38,19)*ramp(z,-29,-7)*ramp(y,1552,1568)*ramp(y,1630,1617);
 mix(maps.ears[side],side?286+1.09*(u-276):249+1.04*(u-247),216+1.084*(h-216),hair?ear:ear*ramp(h,182,201),11);
 const corner=(a-29.45);
 const lids=bell(corner,13)*ramp(z,62,79);
 const arch=1620.05-.026*corner*corner+.086*corner;
 const bag=1609.7+.017*corner*corner;
 const liner=bell(y-arch,1.06)*ramp(abs(corner),15,9)*ramp(z,58,76);
 const under=bell(y-bag+.82,.96)*lids;
 const water=bell(y-bag,.62)*lids;
 const line=bell(y-1552.1+.029*a,1.16)*ramp(a,23.4,17)*ramp(z,83,102);
 const seed=sin(73.13*floor(x*1.8)+11.68*floor(y*1.8)+52.83*floor(z*1.8))*74122;
 const grain=9*(seed-floor(seed)-.5)+1.4*cos(x*1.7+y*2.2+.4*z);
 const eyebrow=Number(brows)*ramp(a,8,15)*ramp(a,58,46)*bell(y-(1629.6+4.75*sin((a-10)*.073)),3.7)*ramp(z,48,71);
 const hairShadow=(.10+.12*ramp(a,24,49))*ramp(y,1652-.28*x,1687-.28*x)*ramp(z,23,80);
 const nostril=bell(a-9.15,4.4)*bell(y-1575.6+.075*(a-9.1)**2,1.17)*ramp(z,99,111);
 const lobe=bell(u-(side?266:264),.91)*bell(h-(side?239:241),1.37)*ear;
 const cheek=x>0?bell(f-215.7,.96)*bell(t-264.9,.91)*ramp(z,38,69):bell(u-189,.8)*bell(h-234,.94)*profile;
 const temple=bell(a-62,9)*ramp(y,1587,1624)*ramp(z,12,48)*.33;
 const part=bell(x+51-.068*z,7)*ramp(y,1650,1665)*ramp(z,-24,5);
 const roots=ramp(y,1653-.38*x,1684-.38*x)*ramp(z,44,80)*.31;
 const nape=bell(y-1554,19)*ramp(z,-20,-48);
 const occlusion=hair?(1-.39*nape)*(1-temple)*(1-.13*part)*(1-roots)*(1-hairShadow):1;
 const shade=(1-.75*nostril-.7*lobe-.43*cheek)*occlusion*(.88+.15*light)*(1-.46*eyebrow)
  *(1-(brows?.96:.54)*liner-.49*under+.37*water-.26*line)*(1-.105*ramp(y,1655,1696));
 for(let j=0;j<3;j++)out[j]=out[j]*shade+grain;
}

// The scalp and the eyebrows sample only eligible painted fibres.
// Superimpose the colour variation on each strand's own orientation.
export function lookoutCurlLight(out,maps,views,x,y,z){
 // The strand remains in the same sector of the measured head as
 // the camera rotates. Interpolate the directions that bracket it.
 const azimuth=Math.atan2(x,z)*180/Math.PI;
 const front=azimuth>=0?2:6,side=azimuth>=0?3:5;
 const knots=[1,front,side,4];
 const a=Math.abs(azimuth),mid=Math.abs(views['face-'+front].camera[0]);
 const i=a<mid?0:a<90?1:2;
 const u=i===0?a/mid:i===1?(a-mid)/(90-mid):(a-90)/90;
 const left=(1-u)**3,t=left/(left+u**3);
 let weight=0;
 out[0]=out[1]=out[2]=0;
 const rgb=[];
 for(const index of [i,i+1]){
  const cell=knots[index];
  const [h,v]=lookoutUV(views['face-'+cell],x,y,z);
  const d=pigmentAt(maps.curls[cell-1],h,v,rgb);
  const k=(index===i?t:1-t)*Math.max(0,1-d/12);
  for(let j=0;j<3;j++)out[j]+=k*rgb[j];
  weight+=k;
 }
 return weight;
}

export function lookoutCoil(m,maps,views,x,y,z,l,S,C,rgb,axes){
 const {max,min,sin,cos,floor,exp,abs}=Math;
 const sat=t=>min(1,max(0,t));
 const fold=(x,n)=>abs(x-2*n*floor(.5+x/(2*n)));
 const lum=m.tone;
 if(m.kind==='brow'||m.kind==='lash'){
  pigmentAt(maps.brow,214+fold(2*x+y,31),162+fold(z,4),rgb);
  for(let j=0;j<3;j++)rgb[j]*=(m.kind==='lash'?.39:.63)*(.58+.62*lum)+.09*l;
  return;
 }

 const wave=3.8*sin(.42*x+.056*z+.087*y);
 const u=153+fold(x*.84-z*.81+wave,164),v=53+fold(.81*y+.38*z+.43*x+wave,94);
 pigmentAt(maps.waves,u,v,rgb);
 const lock=[];
 const cover=lookoutCurlLight(lock,maps,views,x,y,z);
 if(m.kind==='roots'){
  const strip=exp(-(((x+51-.068*z)/4.6)**2))*sat((y-1655)/9)*sat((z-5)/18);
  const shade=.58+.21*l+.1*cos(.57*x+.94*z);
  for(let k=0;k<3;k++)rgb[k]=(4+shade*rgb[k])*(1-.78*cover)+.76*lock[k]+strip*[70,49,39][k];
  return;
 }
 const aniso=[];
 if(!axes.has(m))axes.set(m,strandAxes(m));
 strandLight(axes.get(m),x,y,z,S,C,aniso);
 const [fine,wide,t]=aniso;
 const glint=(.76+.31*cos(45*t+4*lum)+.14*cos(99*t+2*lum));
 const rim=.72+.4*l;
 const wisp=m.control==='ends';
 const crest=m.crest==null?.89:.98+.65*cos(21*t-.86*m.crest);
 const shine=crest*(wisp?1.18:1)*(.42+lum*.63)*glint*(47*fine+15*wide);
 const root=sat(t*7);
 for(let k=0;k<3;k++){
  const ambient=(3+.25*rgb[k]+[7.2,5.5,5.8][k])*lum;
  const reflected=shine*[1,.96,1.02][k]*rim;
  const base=ambient*rim*(.7+.3*root);
  const lifted=max(3*cover,1.31*lock[k]-8*cover);
  const amount=wisp?.58:.85;
  rgb[k]=base*(1-amount*cover)+amount*lifted*(.92+.13*l)+reflected*(1-.63*cover);
 }
}

export function lookoutFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,on,S,C){
 if(!on||!sheets.face)return;
 const maps=sheets.lookout??=lookoutMaps(sheets.face,views);
 const rgb=[],axes=new Map();
 const brows=meshes.some(m=>m.control==='brows'),hair=meshes.some(m=>m.control==='mass'||m.control==='hair');
 for(let i=0;i<depth.length;i++)if(depth[i]){
  const m=meshes[ids[i]],x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],p=i*4;
  if(m.kind==='eye')lookoutEye(m,x,y,z,rgb);
  else if(m.kind==='skin')lookoutSkinTone(maps,views,x,y,z,pixels[p]/133,rgb,brows,hair);
  else if(m.layer==='hair')lookoutCoil(m,maps,views,x,y,z,pixels[p]/36,S,C,rgb,axes);
  else continue;
  for(let j=0;j<3;j++)pixels[p+j]=rgb[j];
 }
}
export const lookoutHelpers=[pigmentIsland,pigmentAt,resolveCoverage,strandAxes,strandLight,lookoutMaps,lookoutUV,lookoutEye,lookoutSkinTone,lookoutCurlLight,lookoutCoil];
