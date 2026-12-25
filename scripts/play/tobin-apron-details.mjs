import {grid} from './tailor-coat.mjs';
import {tobinApronPanel,tobinBib,apronPoint,apronWidth,leather} from './tobin-apron.mjs';
import {tobinCord} from './tobin-binding.mjs';
import {tobinBow} from './tobin-bow.mjs';
import {tobinCalipers} from './tobin-calipers.mjs';
import {strip} from './senet-stitch.mjs';
import {patternRow} from './cast-pattern.mjs';

const {sin,cos,abs,exp,PI}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const sides=[[1,'Right'],[-1,'Left']];
const seam=(label,n,fn,r=.59,kind='saddle')=>tobinCord(label,kind,'apron',n,fn,r);

// Dished brass fasteners, same rivet shank on the tabs and back keeper.
export function stud(out,label,[x,y,z],r,normal=1){
 const profile=[[0,1,0],[.19,1,.72],[.39,.93,1.51],[.72,.7,2.12],[1,0,2.74]];
 const at=(u,v)=>{
  const [a,h]=patternRow(profile,v);
  return [x+r*a*cos(2*PI*u),y+r*a*sin(2*PI*u),z+normal*h];
 };
 out.push(strip(label,'brass','apron',24,9,at,normal<0,true));
 out.push(seam(label+' bezel',32,t=>at(t,.27),.48,'bronze'));
}

function pockets(out){
 // Left breast, then the two wider side-by-side bags. The chest
 // gusset holds a rigid tool. Preserve space behind the rolled lip.
 for(const [id,x0,x1,low,high,breast] of [
  ['Caliper pouch',-105,-14,1093,1189,true],
  ['Right pouch',3,157,803,975,false],['Left pouch',-156,-2,803,975,false]
 ]){
  const pocket=(u,v,h=0)=>{
   const x=mix(x0,x1,u),y=mix(low+4.4*(2*u-1)**6,high,v)-3.2*v*sin(u*PI);
   const taper=1-exp(-12*v);
   const puff=breast?15.4*sin(u*PI)**.62*taper:
    (6.7+1.57*cos(u*7+v*4))*sin(u*PI)*sin(PI*v*.73);
   const z=tobinBib(x,y)+3.6+puff+1.51*exp(-(((v-.944)*18)**2));
   return [x,y,z+h];
  };
  leather(out,id,breast?'pouch':'lap',56,53,pocket,2.45);
  for(const u of [0,1]){
   // The upright gussets and bottom turn all the way down to the bib.
   out.push(grid(id+' fold '+u,'suede','apron',2,53,(q,v)=>pocket(u,v,-3.72*q),u===0));
   out.push(seam(id+' row '+u,62,t=>pocket(u?.959:.041,t,.57)));
  }
  out.push(grid(id+' base','suede','apron',56,3,(u,q)=>pocket(u,0,-3.7*q),true));
  for(const [i,v] of [.037,breast?.928:.856,.978].entries())
   out.push(seam(id+' hem '+i,62,u=>pocket(u,v,.54)));
  out.push(seam(id+' bound opening',82,u=>pocket(u,1,.36),1.2,'edge'));
  for(const u of [.056,.944]){
   if(!breast&&(id.startsWith('Left')&&u>.5||id.startsWith('Right')&&u<.5))continue;
   stud(out,id+' stud '+u,pocket(u,breast?.893:.949,.91),breast?2.87:3.49);
  }
 }
 const mid=[.016,.984];
 const keeper=(u,v,h=0)=>{
  const x=13*(u-.5),y=954+20*v;
  return [x,y,tobinBib(x,y)+10+h];
 };
 leather(out,'Divider tab','strapWorn',7,10,keeper,2.8);
 stud(out,'Central rivet',keeper(.5,.51,.73),3.48);
}

function perimeter(out){
 const top=(u,v,h=0)=>{
  const y=1256+33*v,t=(u*2-1)*(apronWidth(y)-.004);
  return apronPoint(t,y,2.53+.75*sin(PI*v)+h);
 };
 leather(out,'Bib top fold','strap',68,12,top,2.5);
 for(const v of [.077,.87])out.push(seam('Bib row '+v,91,t=>top(t,v,.53)));
 for(const dy of [4,14])out.push(seam('Skirt row '+dy,232,u=>{
  const q=2*u-1,y=510+10*q*q+1.84*sin(7*q)+dy;
  return apronPoint(apronWidth(y)*q,y,.82);
 },.7));
 for(const [s,side] of sides){
  for(const [i,[a,b]] of [[521,1018],[1047,1289]].entries()){
   for(const inset of [.017,.041]){
    out.push(seam(side+' side seam '+i+' '+inset,i?106:163,t=>{
     const y=mix(a,b,t);
     return apronPoint(s*(apronWidth(y)-inset),y,.81);
    },.54));
   }
  }
 }
}

// Crossing shoulder braces, from rear waist to buckle, over the
// standing collar. Across-vector slopes with the shoulder cap.
const brace=[
 [0,-81,1021,-114,-.12,-.42,0,-1],
 [.10,-51,1126,-129,-.21,-.27,0,-1],
 [.2,-14,1216,-151,-.32,-.18,0,-1],
 [.24,0,1258,-153,-.35,0,0,-1],
 [.33,37,1355,-155,-.47,.1,.21,-1],
 [.397,77,1420,-118,-.54,.16,.64,-.74],
 [.449,108,1458,-77,-.65,.11,.85,-.43],
 [.505,132,1462,-31,-.84,.1,.94,-.1],
 [.56,133,1451,7,-.91,.08,1,.23],
 [.615,126,1439,36,-.8,-.11,.77,.68],
 [.69,108,1405,56,-.39,-.22,.45,1],
 [.78,100,1364,79,-.13,-.25,.38,1],
 [.93,97,1327,106,0,-.25,.26,1],
 [1,97,1305,116,0,-.26,.23,1]
];
// Vertical settling in the shoulder frame at inner, middle and
// outer strap edges, measured against the stitched 05 shirt.
const settle=[
 [0,0,0,0],[.33,0,0,0],[.382,12,8,3],[.418,14,9,5],
 [.46,10,9,10],[.495,9,13,14],[.524,9,15,12],[.547,4,12,10],
 [.57,0,7,5],[.59,2,6,4],[.622,6,6,2],[.654,9,6,1],
 [.689,4,4,0],[.725,0,0,0],[.78,0,0,0],[1,0,0,0]
];
function harness(out){
 for(const [s,label] of sides){
  const shoulder=(u,v,h=0)=>{
   const [cx,y,z,dy,dz,ny,nz]=patternRow(brace,v),w=(u-.5)*25;
   const overlap=(s>0?5:0)*exp(-(((v-.24)/.083)**4));
   const lift=overlap+h+.38*sin(PI*u);
   const [a,b,c]=patternRow(settle,v);
   const press=mix(a,c,u)+4*u*(1-u)*(b-.5*(a+c));
   return [s*(cx+w),y+dy*w+ny*lift-press,z+dz*w+nz*lift];
  };
  leather(out,label+' brace','strap',12,174,shoulder,2.7,s>0);
  for(const u of [.112,.888])out.push(seam(label+' brace seam '+u,190,t=>shoulder(u,t,.57),.54));
  // Waistband turns inward to the anchors of the bow. Narrow only
  // the rear ends so the tie meets the centre of each rivet.
  const band=(u,v,h=0)=>{
   const y=1018+(v-.5)*26+3.6*sin(PI*u);
   const [x,,z]=apronPoint(s*(.58+.66*u),y,3.17+h);
   return [x-7.7*s*u**7,y,z-4*u**6];
  };
  leather(out,label+' waistband','strap',92,12,band,2.84,s<0);
  for(const v of [.107,.893])out.push(seam(label+' belt seam '+v,112,u=>band(u,v,.54),.58));
  stud(out,label+' waist rivet',[s*82,1021,-118],5,-1);
  const tongue=(u,v,h=0)=>{
   const x=s*(96+23*(u-.5)),y=1236+84*v+4*(2*u-1)**6*(1-v);
   const z=tobinBib(x,y)+6.4;
   return [x,y,mix(z,113.4-(u-.5)*5,v**4)+h];
  };
  leather(out,label+' buckle tongue','strapWorn',12,42,tongue,2.75,s<0);
  for(const u of [.111,.889])out.push(seam(label+' tongue stitch '+u,55,v=>tongue(u,v,.51),.54));
  stud(out,label+' breast rivet',tongue(.5,.142,.72),3.85);
  for(const y of [1264,1276,1288])stud(out,label+' hole '+y,tongue(.5,(y-1236)/84,.06),1.53);
  const buckle=(x,y,z)=>[s*(97+x),1317+y,118.2-.22*x-.35*y+z];
  const rounded=v=>Math.sign(v)*abs(v)**.38;
  out.push(seam(label+' buckle',72,t=>buckle(15*rounded(cos(2*PI*t)),10*rounded(sin(2*PI*t)),.21),2.07,'brass'));
  out.push(seam(label+' pin',24,t=>buckle(0,21*t-10.5,2.11*sin(PI*t)),1.48,'bronze'));
  out.push(seam(label+' roller',18,t=>buckle(22*t-11,-10,0),2.41,'brass'));
 }
 const shield=(u,v,h=0)=>{
  const x=(u-.5)*(47-3.18*sin(v*PI)),y=1231+54*v;
  return [x,y,-163.8-.097*(y-1257)+.0018*x*x-h];
 };
 leather(out,'Cross keeper','keeper',23,24,shield,4.2,true);
 for(const u of [.12,.88])for(const v of [.14,.86])
  stud(out,'Keeper rivet '+u+' '+v,shield(u,v,.54),4.05,-1);
 for(const u of [.052,.948])out.push(seam('Keeper stitch '+u,26,v=>shield(u,v,.47),.54));
}

export function tobinGear(){
 const out=tobinApronPanel();
 pockets(out);
 perimeter(out);
 harness(out);
 out.push(...tobinBow(),...tobinCalipers(tobinBib));
 return out;
}
