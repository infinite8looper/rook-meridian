// Olin Marr, fourth neutral study. Band sections were measured on
// the front art, relative to his centre line, in fitting millimetres.
// Columns are transverse position, bottom, top and depth over skin.
import {grid} from './tailor-coat.mjs';
import {marrCurls,marrFringe,curlFit,marrTemples} from './marr-curls.mjs';
import {frontDepth} from './tailor-features.mjs';
import {marrFinish,marrPad,marrPolygon,marrSample} from './marr-material.mjs';
const {abs,cos,sin,PI}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>Math.max(0,Math.min(1,t));
const bell=x=>Math.exp(-x*x);
const moustache=[
 [0,1554.5,1568.2,4.3],[3,1552.4,1569.5,4.7],[7,1551.4,1570.8,5.6],
 [11,1552.1,1569.5,5.9],[16,1552,1566.3,5.6],[22,1551,1562.2,4.8],
 [26,1549,1559,3.8],[30,1548.1,1555.9,2.4],[33,1547.4,1550,.6]
];
const brow=[
 [9,1623,1624,.1],[13,1622.7,1626.6,1.1],[20,1623.4,1629.6,1.8],
 [28,1625.7,1631,1.65],[35,1625,1630,1.23],[41,1624,1628,.9],
 [47,1620.4,1624,.5],[50,1619,1620,.1]
];
function section(rows,x){
 let i=1;
 while(i<rows.length-1&&x>rows[i][0])i++;
 const a=rows[i-1],b=rows[i],t=clamp((x-a[0])/(b[0]-a[0]));
 return a.slice(1).map((v,k)=>mix(v,b[k+1],t));
}
// Keep one small cache of the actual skin depth. Avoid the nose tip
// when lifting the innermost hairs toward the edge of the nostril.
function depthChart(skin){
 const patch={vertices:skin.vertices,triangles:skin.triangles.filter(([i])=>{
  const [x,y,z]=skin.vertices[i];return abs(x)<65&&y>1527&&y<1652&&z>63;
 })};
 const cache=new Map();
 function depth(i,j){
  const k=512*j+i;
  if(!cache.has(k))cache.set(k,frontDepth(patch,i/2,j/2));
  return cache.get(k);
 }
 return (x,y)=>{
  const a=Math.floor(2*x),b=Math.floor(2*y),u=2*x-a,v=2*y-b;
  const z=mix(mix(depth(a,b),depth(a+1,b),u),mix(depth(a,b+1),depth(a+1,b+1),u),v);
  if(!Number.isFinite(z))throw Error('Marr groom root outside skin '+[x,y]);
  return z;
 };
}
export function facialHair(skin){
 const depth=depthChart(skin),parts=[];
 for(const side of [1,-1])for(const arch of [false,true]){
  const rows=arch?brow:moustache,kind=arch?'brow':'moustache';
  const label='Marr • '+(side>0?'right ':'left ')+kind;
  const lo=rows[0][0],hi=rows.at(-1)[0];
  const shift=a=>side*(arch?.39:.23)*sin(.142*a);
  function at(a,v){
   const [low,high,height]=section(rows,a);
   return [mix(low,high,v)+shift(a),height];
  }
  // Only the dense centre gets a foundation. Return its perimeter
  // under the skin and let free tips describe the silhouette.
  const bed=grid(label+' roots',kind,'hair',52,10,(u,v)=>{
   const a=mix(lo-.09,hi-1.95,u),x=.55+side*a;
   const f=.20+.56*v+.09*sin(2.68*a+2*v);
   const [y,h]=at(a,f);
   const edge=Math.min(1,(arch?u:u+.12)*8,(1-u)*9);
   return [x,y,depth(x,y)-.32+h*.55*edge*sin(PI*v)**.67];
  },side<0);
  parts.push({...bed,groom:'roots'});
  const tufts=Array.from({length:7},(_,n)=>({name:label+' fibres '+n,kind,layer:'hair',
   groom:'shaft',tone:n,vertices:[],triangles:[]}));
  const count=arch?225:340;
  for(let j=0;j<count;j++){
   const phase=2.399963*j+side*.68,seed=sin(7.348*j+side*4.267);
   const k=(j+.5)/count;
   const grey=j%10===1||j%31===9;
   const mesh=tufts[grey?6:(j*7+Math.floor(j/6))%6];
   const {vertices,triangles}=mesh;
   const a=mix(lo+(arch?-.12:-.27),hi-(arch?6:2),k)+.47*cos(phase);
   const x0=.55+side*a;
   // Brow hairs grow upward at the nose then sweep across the arch.
   // The two halves under the nose fan out and turn down at the ends.
   const v0=arch?.16+.44*sin(phase):.75+.275*sin(phase)+.09*cos(j*13.26);
   const v1=arch?.82+.42*cos(phase*4.7)-.32*k:.09+.17*cos(phase*2.3)+.29*bell((a-1)/5.3)+.062*sin(phase*1.2);
   const [y0,h]=at(a,v0);
   const fan=arch?1.9+4.6*k+1.8*seed:2.9+3.1*sin(k*PI)+1.95*seed-3.62*bell(a/4.2);
   const a1=a+Math.min(hi+1-a,fan),[y1]=at(a1,v1);
   const root=depth(x0,y0)-.18;
   const loose=j%8===2;
   const reach=(loose?2.1:.75)*cos(phase*1.7);
   const sweep=arch?.38:.24;
   const width=(arch?.17:.226)*(.97+.4*seed)*(grey?.84:1);
   const steps=arch?7:10;
   for(let i=0;i<=steps;i++){
    const t=i/steps,lift=sin(PI*t);
    const u=a+(a1-a)*(arch?t:t*t*.54+.46*t)+lift*(.48*seed+sweep);
    const x=.55+side*u;
    const y=mix(y0,y1,t)+reach*t*t+lift*(arch?.88+.52*seed:.4*sin(phase*2));
    // Free ends hang over the mouth without turning into the lip opening.
    const z=depth(x,arch?y:Math.max(y,1552.5-4*clamp((u-18)/13)));
    const arc=h*(.89+.22*sin(phase*5))+.16;
    const rise=arc*(lift**.79+.38*t)+.32*seed*t;
    const pz=mix(root,z,clamp(4*t))+rise;
    const radius=width*(.08+.92*(1-t*t))*Math.min(1,.115+t*4);
    // A shallow V catches the light differently on the two flanks.
    for(const lane of [-1,0,1]){
     const n=vertices.length;
     const across=lane*radius;
     vertices.push([x+(arch?-.35:1)*across,y+(arch?side:side*.37)*across,pz+(lane===0?.44*radius:0)]);
     if(i&&lane>-1){
      const p=[n-4,n-3,n],q=[n-4,n,n-1];
      p.reverse();q.reverse();
      triangles.push(p,q);
     }
    }
   }
  }
  parts.push(...tufts);
 }
 return parts;
}
// Ease the inner corner toward the measured tear duct. Carry the lid
// around the globe as its horizontal radius changes.
export function lidFit([x,y,z]){
 const side=Math.sign(x-.55),a=Math.abs(x-.55);
 if(a<7||a>51||y<1602||y>1625||z<86)return [x,y,z];
 const u=a-28.2,v=y-1614.06;
 const mask=clamp((z-86)/13)*clamp((y-1602)/6)*clamp((1625-y)/6);
 const inner=bell((a-21.7)/5.5)*bell((v+2)/4.9);
 const outer=bell((a-40.6)/5.4)*bell((v+1.3)/5.4);
 const dx=mask*(-3.4*inner-1.63*outer);
 const dy=mask*(.56*bell((u+4)/6)*bell((v-1.6)/2.4)-.53*bell((v+3.8)/2.1)*bell(u/7));
 const surface=(u,v)=>16*Math.sqrt(Math.max(.04,1-(u/14.8)**2-(v/14.2)**2));
 const dz=(surface(u+dx,v+dy)-surface(u,v))*clamp((z-91)/8);
 return [x+side*dx,y+dy,z+dz];
}
// Both lateral traces require additional depth under the bridge.
// The correction turns back before the philtrum and upper lip.
const profile=[
 [1514,0],[1527,1.9],[1535,2.85],[1543,.7],[1549,-1.15],[1555,-.45],
 [1563,.3],[1569,1.25],[1573,-2.35],[1576,.1],[1582,4.06],
 [1590,5.8],[1599,6.95],[1607,5.8],[1615,2.05],[1621,.57],[1634,0]
];
export function bridgeFit([x,y,z]){
 if(y<=1514||y>=1634||z<=75)return [x,y,z];
 const a=abs(x-.55),t=section(profile,y)[0];
 const weight=bell(a/(13+11*clamp((1554-y)/18)))*clamp((z-75)/24);
 const wing=bell((a-11)/6.6)*bell((y-1577)/5)*clamp((z-75)/22);
 return [x,y+.69*wing,z+weight*t+1.7*wing*clamp((z-75)/22)];
}
// The profile places the iris behind the lateral brow. Seat the
// whole globe and carry the surrounding socket along with it.
function seat([x,y,z],eye=false){
 const a=abs(x-.55);
 const f=eye?1:clamp((z-60)/28)*bell(((y-1614)/16)**2)*bell(((a-31)/21)**2);
 return [x,y,z+(eye?0:1.25*f*bell((a-39)/3.9)*bell((y-1613)/5))-f*(5.7+(eye?0:3.35*bell((a-50)/9)))];
}
export function marrRest(p){
 return seat(bridgeFit(lidFit(p)));
}
export function groomMarr(model){
 const base=model.filter(m=>m.kind!=='moustache'&&m.kind!=='brow');
 const skin=base[0];
 base[0]={...skin,vertices:skin.vertices.map(marrRest),eyes:skin.eyes.map(p=>seat(p,true))};
 for(const [i,m] of base.entries())if(m.kind==='eye')base[i]={...m,vertices:m.vertices.map(p=>seat(p,true))};
 const locks=base.find(m=>m.name==='Marr • overlapping curls');
 const cap=base.find(m=>m.name==='Marr • curl bed');
 if(!cap||!locks||cap.vertices.length<8*181)throw Error('Expected Marr 03 hair');
 const parts=[...base,...facialHair(base[0]),...marrCurls(locks),...marrFringe(cap)];
 const fit=parts.map(m=>m.kind==='hair'?{...m,vertices:m.vertices.map(curlFit)}:m);
 return [...fit,...marrTemples(fit[base.indexOf(cap)])];
}
export function marrFinish04(meshes,pixels,surface,xyz,depth,w,h,sheets,views,textured){
 marrFinish(meshes,pixels,surface,xyz,depth,w,h,sheets,views,textured);
 if(!textured||!sheets.face||!sheets.body||!sheets.rear)return;
 // Local side lighting. These charts stop inside the painted skin
 // boundary and above the moustache so they also work with hair off.
 const sides=sheets.marrSides??=[
  marrPad(sheets.face,views['face-3'].cell,marrPolygon([[330,210],[375,204],[380,186],[388,187],[398,205],[416,222],[422,235],[422,243],[415,250],[406,249],[394,248],[385,255],[378,265],[359,283],[321,275]])),
  marrPad(sheets.face,views['face-5'].cell,marrPolygon([[180,213],[132,205],[128,187],[119,188],[110,206],[92,226],[87,237],[90,247],[99,252],[115,248],[124,255],[139,262],[160,280],[191,272]]))
 ];
 const sample=[0,0,0];
 const dressed=meshes.some(m=>m.groom);
 const bell=x=>Math.exp(-x*x),clamp=x=>Math.max(0,Math.min(1,x));
 for(let i=0;i<depth.length;i++)if(depth[i]){
  const m=meshes[surface[i]];
  const a=Math.abs(xyz[i*3]-.55),y=xyz[i*3+1],z=xyz[i*3+2];
  const j=4*i,side=Math.sign(xyz[3*i]-.55);
  if(m.kind==='skin'&&y>1558&&y<1614&&z>70&&a<64){
   const under=bell((y-1574)/5.4);
   const blend=.86*clamp((a-3)/9)*(1-.84*under*bell((a-11)/6.7))*clamp((y-1558)/17)*clamp((1614-y)/12)
     *clamp((z-101)/12)*clamp((24-a)/11);
   const k=8000/(8000-a)*(side>0?1.58:1.57);
   sample.fill(0);
   marrSample(sides[side>0?0:1],(side>0?213:295)+side*z*k,(side>0?188:189)+(1614-y)*k-2.7*under,sample,blend);
   for(let c=0;c<3;c++)pixels[j+c]=pixels[j+c]*(1-blend)+sample[c];
  }
  if((m.kind==='eye'||m.kind==='skin')&&z>84&&a>9&&a<55&&y>1597&&y<1638){
   const u=a-28.2,v=y-1614.06;
   const top=2.83-.035*u*u-.053*u-1.3*bell((u+10)/3.7);
   const bottom=-4.19+.022*u*u-.44*bell((u+10)/3.1);
   const line=bell(u/13.4);
   if(m.kind==='eye'){
    const dx=xyz[3*i]-m.vertices[0][0]-.14*side,dy=v+.31;
    const r=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
    const glare=bell((dx-1.6)/1.64)*bell((dy-1.55)/.62)
      +.47*bell((dx+.8)/1.6)*bell((dy-1.32)/.45);
    const shade=.83-.41*bell((top-v)/2.12)-.19*bell((v-bottom)/1.19)-.38*clamp((Math.abs(dx)-5.8)/5.3);
    const rim=clamp((6.23-r)/1.15),iris=clamp((5.67-r)/.81)*clamp((r-2.25)/.53);
    const ray=(.75+.14*Math.sin(32*angle+r)+.06*Math.sin(54*angle-r*2))*(1-.07*dy);
    for(let c=0;c<3;c++){
     const tint=[167,139,123][c]*(1-rim)+rim*([19,15,14][c]+[70,42,24][c]*iris*ray);
     pixels[j+c]=tint*shade+130*glare;
    }
   }else{
    const fold=bell((v-top-2.89)/.76)*bell(u/11);
    const contact=.7*bell((v-top)/1.4)+.41*bell((v-bottom)/.82);
    const lid=.15*bell((v-top-1.95)/1.05)+.11*bell((v-bottom+1)/.9);
    const brow=bell((v-12-1.35*Math.sin((a-21)/7.4))/4.8)*bell(u/20);
    const shade=1+line*(lid-contact)-.39*fold-(dressed?.53:.12)*brow;
    for(let c=0;c<3;c++)pixels[j+c]*=shade;
   }
   continue;
  }
  if(m.kind==='skin'&&a<41&&z>86&&y>1533&&y<1585){
   const lip=1549.5+.58*bell((a-10)/6)-.84*bell(a/4);
   const corner=bell((a-23)/6)*bell((y-1549.1)/2.1);
   const line=bell((y-lip)/1.13)*clamp((29-a)/6);
   const nostril=bell((a-11.6)/3.9)*bell((y-1571.65+.13*(a-11)+.066*(a-11)**2)/1.08);
   const cushion=bell((y-1545.4)/2.4)*bell(a/17);
   const centre=1552+9.5*bell(a/22);
   const density=bell((y-centre)/7.4)*clamp((35-a)/6);
   const grain=Math.sin(xyz[i*3]*8.31+Math.sin(y*3.8))*Math.sin(y*8.12+z*3.9);
   const alar=.115*bell((y-1572)/2.8)*bell((a-11)/5);
   const factor=(1-.28*line)*(1-.27*corner)*(1-.64*nostril)+.13*cushion-alar
    -(dressed?.46:0)*density+.074*grain;
   for(let c=0;c<3;c++)pixels[j+c]*=factor;
   continue;
  }
  if(!m.groom)continue;
  if(m.groom==='curl'){
   const tone=m.tone;
   const glint=(.5+.5*Math.sin(.38*y+.29*z+.18*xyz[i*3]+tone*.6))**4;
   const light=tone===7?105+48*glint:13+tone*6+(tone+3)*5*glint;
   for(let c=0;c<3;c++)pixels[j+c]=pixels[j+c]*.31+.69*light*(1-.035*c);
   continue;
  }
  const root=m.groom==='roots',arch=m.kind==='brow';
  const t=m.tone||0;
  const shine=Math.max(0,Math.sin(.22*y+.13*z+t*.3))**4;
  const silver=t===6;
  const tone=root?31:(silver?98:18+t*6.1)+shine*(arch?13:19);
  const weight=root?.44:.53;
  for(let c=0;c<3;c++){
   const j=4*i+c;
   pixels[j]=pixels[j]*(1-weight)+tone*(1-c*(silver?.055:.113))*weight;
  }
 }
}
