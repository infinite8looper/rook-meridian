// Cut and finish the work shirt on its own cloth surface. The straps,
// apron pockets and tools will fit over this complete layer.
import {grid} from './tailor-coat.mjs';
import {strip,binding,seam} from './senet-stitch.mjs';
import {depthField} from './cast-strands.mjs';
import {panelEdges,patternRow,trimPanel} from './cast-pattern.mjs';
import {tobinShirt,sleeveRoll,tobinHem} from './tobin-shirt.mjs';
const {abs,sin,cos,PI,hypot}=Math;
const mix=(x,y,u)=>x+(y-x)*u;
const blend=(p,q,u)=>p.map((x,i)=>mix(x,q[i],u));
const tau=PI*2;
const sides=[[1,'Right'],[-1,'Left']];
const panel=(name,material,n,m,fn,flip)=>grid(name,material,'shirt',n,m,fn,flip);
const stitch=(name,n,fn,r=.4,kind='thread')=>seam(name,kind,'shirt',n,fn,r);

function bindEdges(parts,rings){
 for(const ring of rings){
  const [x,y]=ring[0];
  const neck=y>1300,hem=y<990;
  const name=neck?'Neck opening':hem?'Tail':(x>0?'Right':'Left')+' turn-up';
  const path=[ring[0]];
  for(const q of ring.slice(1))if(hypot(...q.map((v,i)=>v-path.at(-1)[i]))>1.36)path.push(q);
  if(hypot(...path.at(-1).map((v,i)=>v-path[0][i]))<1.32)path.pop();
  path.push(path[0]);
  parts.push(binding(name+' binding','welt','shirt',path,neck?1.27:1.06));
 }
}

// A return over the upper sleeve exposes the reverse of the cloth.
// The double fold has two swollen edges and a slightly crushed middle.
const fold=[
 [0,1,1],[.05,-2,3.6],[.11,-3,7],[.17,0,9.2],[.24,5,10.1],
 [.33,13,9.6],[.45,22,7.5],[.6,32,8.7],[.77,44,9.5],
 [.85,48,10.2],[.91,51,9],[.96,52,6.4],[1,50,2.2]
];
function sleeves(parts){
 for(const [s,side] of sides){
  const face=(u,v,rise=0)=>{
   const [y,r]=patternRow(fold,v),a=tau*u;
   const pleat=1.95*sin(a*3+y*.082+s)+1.24*sin(a*5-y*.08);
   return sleeveRoll(s,a,y+1.15*sin(a*2+.09*y)*sin(v*PI),r+pleat*sin(PI*v)+rise);
  };
  parts.push(strip(side+' return','reverse','shirt',104,36,face,s<0));
  for(const [i,v] of [.24,.77,.86].entries())
   parts.push(stitch(side+' cuff row '+i,136,t=>face(t,v,.51),.44));
  const start=s>0?.345:.32;
  const join=(u,v,h=0)=>face(start+.025*(u-.5)+.013*v,.15+.77*v,1.24+.68*sin(PI*u)+h);
  parts.push(panel(side+' cuff seam','turnSeam',8,45,join,s<0));
  for(const u of [.18,.82])parts.push(stitch(side+' cuff seam row '+u,55,t=>join(u,t,.55),.53));
 }
}

function backAndHem(parts,cloth,rear){
 const at=(x,y,h=0)=>[x,y,-rear(x,y)-h];
 const yoke=(u,v,h=0)=>{
  const x=310*(u-.5),y=1372-21*(x/155)**2+.87*sin(x*.043)+v*11.7;
  return at(x,y,1.41+.67*sin(v*PI)+h);
 };
 parts.push(panel('Yoke overlap','facing',126,8,yoke,true));
 for(const v of [.15,.76])parts.push(stitch('Yoke stitch '+v,132,t=>yoke(t,v,.6),.46));
 for(const [s,side] of sides){
  const pleat=(u,v,h=0)=>{
   const y=mix(1050,1363,v),x=s*(89+15*v+2.11*sin(9*v)+12*(u-.5));
   return at(x,y,.8+sin(u*PI)*(1.33+1.13*v)+h);
  };
  parts.push(panel(side+' action pleat','denim',12,116,pleat,s>0));
  parts.push(stitch(side+' pleat edge',116,t=>pleat(.82,t,.39),.79,'welt'));
 }
 // Line the actual cut mesh. The folded collar and sleeve alone
 // cannot cover the negative space between openings and the wearer.
 for(const [label,region] of [
  ['Shirttail',(_,y)=>964-y],
  ['Neck',(_,y)=>y-1295],
  ['Sleeve',(x,y)=>Math.min(abs(x)-153,y-995,1258-y)]
 ]){
  const {vertices,triangles}=trimPanel(cloth,region);
  parts.push({name:label+' lining',kind:'shade',layer:'shirt',vertices,
   triangles:triangles.map(([a,b,c])=>[a,c,b])});
 }
 // Recut the same cloth above the tail to follow both side slits.
 for(const dy of [6,12]){
  const cut=trimPanel(cloth,(x,y,z)=>y-tobinHem(x,z)-dy);
  const rim=panelEdges(cut).find(r=>r[0][1]<950);
  const path=[];
  for(const [x,y,z] of rim){
   const p=[1.004*x,y,1.006*z];
   if(!path.length||hypot(...p.map((v,j)=>v-path.at(-1)[j]))>1.45)path.push(p);
  }
  if(hypot(...path.at(-1).map((v,i)=>v-path[0][i]))<1.4)path.pop();
  parts.push(binding('Curved hem '+dy,'thread','shirt',[...path,path[0]],.43));
 }
}

// Two visible brass-toned shirt buttons above the apron line. Each
// dished face has a rolled lip and two dark holes with a raised tie.
function button(parts,id,[x,y,z]){
 const curve=[[.4,-1],[.84,-.42],[1,.24],[.99,1.16],[.87,1.7],[.71,1.47],[.61,1],[.4,.91],[0,.94]];
 const at=(u,r,h)=>[x+5.12*r*cos(tau*u),y+5.12*r*sin(tau*u),z+h];
 parts.push(strip(id+' button','horn','shirt',32,8,(u,v)=>at(u,...curve[Math.round(8*v)]),false,true));
 parts.push(stitch(id+' lip',36,u=>at(u,.865,1.71),.27,'rim'));
 for(const s of [1,-1]){
  parts.push(strip(id+' eye '+s,'buttonhole','shirt',12,3,(u,v)=>
   [x+1.53*s+.81*(1-v)*cos(tau*u),y+.81*(1-v)*sin(tau*u),z+1.06+.085*v],false,true));
 }
 parts.push(stitch(id+' tie',12,t=>[x+2.8*(t-.5),y+.19,z+1.02+.84*sin(t*PI)],.32,'cord'));
}
function fronts(parts,front){
 const on=(x,y,lift)=>[x,y,front(x,y)+lift];
 const placket=(u,t,h=0)=>{
  const y=754+618*t,x=29*(u-.5)+.92*sin(.044*y)+.87*cos(.025*y);
  return on(x,y,1.06+1.19*sin(PI*u)+h);
 };
 parts.push(panel('Button stand','facing',12,224,placket));
 for(const [u,label] of [[.06,'Left'],[.94,'Right']]){
  const end=u<.5?0:1;
  parts.push(panel(label+' facing return','shade',3,224,(q,t)=>{
   const [x,y,z]=placket(end,t);
   return [x,y,mix(z,front(x,y)+.24,q)];
  },end===0));
  parts.push(stitch(label+' facing lip',228,t=>placket(u,t,.34),.82,'welt'));
  parts.push(stitch(label+' front row',230,t=>placket(.11+.78*u,t,.55),.4));
 }
 for(const [i,y] of [1350,1284,1216,1147,1079,1010,941,872,803].entries()){
  const t=(y-754)/618;
  parts.push(stitch('Slit '+i,10,q=>placket(.53,t+(q-.5)*.031,.48),1.18,'buttonhole'));
  button(parts,'Stand '+i,placket(.5,t,.37));
 }
 // Only the outer corners and topstitch rows remain visible around
 // the bib. Complete both matching pockets beneath the leather.
 for(const [s,side] of sides){
  const pocket=(u,v,h=0)=>{
   const x=s*(49+93*u+2*sin(3*v)),y=mix(1167+14*abs(2*u-1),1276,v)-1.9*u;
   const bag=4.7*sin(u*PI)*sin(v*2.57);
   return on(x,y,1.55+bag+2.31*v**5*sin(u*PI)+h);
  };
  parts.push(panel(side+' patch pocket','pocket',42,46,pocket,s<0));
  for(const [i,v] of [.017,.78,.935,.993].entries()){
   parts.push(stitch(side+' pocket line '+i,48,u=>pocket(u,v,.51),
    i===3?.94:.43,i===3?'welt':'thread'));
  }
  for(const u of [.044,.956]){
   parts.push(stitch(side+' pocket side '+u,55,v=>pocket(u,v,.6)));
   parts.push(stitch(side+' bar tack '+u,18,v=>pocket(u,.91+.069*v,.68),.78,'cord'));
  }
 }
}

// Each triple measures one point on a transverse section. Start on
// the neck binding, roll forward around the fold, then flare over the
// clavicle. Join both wings at centre back in one smooth surface.
const collarRows=[
 [0,25,1417,62,  46,1424,84,  90,1390,65],
 [.1,32,1438,62,  54,1446,81,  93,1416,55],
 [.2,40,1462,62,  58,1470,77,  97,1431,50],
 [.31,54,1485,61, 66,1495,68, 101,1450,45],
 [.43,72,1486,48, 78,1502,52, 108,1470,37],
 [.59,87,1486,18, 90,1504,19, 115,1473,11],
 [.72,85,1486.45,-17, 89,1505,-19, 112,1473,-32],
 [.85,62,1486,-46, 64,1505,-50, 81,1461,-72],
 [.94,28,1486,-59, 29,1506,-64, 38,1453,-86],
 [1,0,1486,-62, 0,1506,-67, 0,1453,-88]
];
function collar(parts){
 const surface=(u,v,h=0)=>{
  const side=u>.5?-1:1,t=1-abs(2*u-1);
  const p=patternRow(collarRows,t),a=p.slice(0,3),b=p.slice(3,6),c=p.slice(6);
  const nx=sin(PI*t),nz=cos(PI*t);
  const offset=(q,d,y)=>[q[0]+d*nx,q[1]+y,q[2]+d*nz];
  const turn=patternRow([[0,...a],[.22,...offset(blend(a,b,.77),-1,1)],
   [.31,...offset(b,0,1.2)],[.39,...offset(b,5,-1)],[.69,...offset(blend(b,c,.56),2.5,1)],[1,...c]],v);
  const pucker=sin(v*PI)*sin(t*29+v*3)*1.3+sin(t*48)*v*.42;
  const [x,y,z]=offset(turn,pucker+h,0);
  return [side*(x+nx*.68*(1-v)),y+side*3.1*(1-t)**5*v+v*.56*sin(23*t),z];
 };
 // A lifted tip exposes the reverse side in the profile cameras.
 // Back-face culling must still find cloth all the way to the welt.
 parts.push(panel('Spread collar','collar',184,38,surface,true));
 parts.push(panel('Collar lining','shade',184,38,surface));
 const edge=(name,n,fn)=>parts.push(stitch(name,n,fn,.84,'welt'));
 edge('Collar edge',192,u=>surface(u,1));
 for(const [i,v] of [.88,.963].entries())parts.push(stitch('Collar stitch '+i,210,t=>surface(t,v,.57),.47));
 for(const u of [0,1]){
  edge('Point '+u,52,t=>surface(u,t));
  parts.push(stitch('Point row '+u,58,t=>surface(u?.994:.006,.39+.57*t,.51),.48));
 }
}

export function tobinTailoring(){
 const shirt=tobinShirt(),parts=[shirt];
 const rear=depthField({triangles:shirt.triangles,vertices:shirt.vertices.map(([x,y,z])=>[x,y,-z])});
 const front=depthField(shirt);
 const rings=panelEdges(shirt);
 bindEdges(parts,rings);
 sleeves(parts);
 collar(parts);
 backAndHem(parts,shirt,rear);
 fronts(parts,front);
 for(const m of parts)for(const p of m.vertices)if(!p.every(Number.isFinite))throw Error('Unseated '+m.name+' at '+p);
 return parts;
}
