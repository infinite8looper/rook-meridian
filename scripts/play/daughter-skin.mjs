import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {refineSkin} from './cast-subdivide.mjs';
import {eyes} from './tailor-layers.mjs';

// Read the verified child morph before the general gallery portrait
// transform imposes its common 99-unit eye-to-chin distance. Keep only
// the cranial and neck portion for fitting and review.
function childHead(folder){
 const load=fileURLToPath(new URL('../fit-rook-body.py',import.meta.url));
 const code=`import runpy,sys,json
from pathlib import Path
points,_,_,_=runpy.run_path(sys.argv[1])['load'](Path(sys.argv[2]),'child')
print(json.dumps({i:p.tolist() for i,p in enumerate(points) if p[1]>1340}))`;
 return JSON.parse(execFileSync(process.env.ROOK_PYTHON||'python3',['-c',code,load,folder]));
}
export function bell(x){return Math.exp(-x*x)}
export function smooth(x){
 x=Math.max(0,Math.min(1,x));
 return x*x*(3-2*x);
}
export function curve(rows,y){
 for(let i=1;i<rows.length;i++)if(y<rows[i][0]){
  const [a,b]=rows[i-1],[c,d]=rows[i];
  return b+Math.max(0,(y-a)/(c-a))*(d-b);
 }
 return rows.at(-1)[1];
}

// Ordinates are the child's original crown, orbital plane, nose, lip
// and jaw levels. Her own portrait points set their destination.
function shape(joints){
 const row=i=>joints['face-'+i].xyz[1];
 const height=[[1340,1250],[1450,1374],[1494,row(152)],[1504,row(175)],
  [1510,row(199)],[1530,row(17)],[1542,row(13)],[1550,row(0)],
  [1573,row(1)],[1581,row(4)],[1593,row(5)],[1603,row(6)],
  [1610,(row(468)+row(473))/2],[1618,row(168)+3],[1651,row(151)],[1743,1718]];
 const width=[[1340,1],[1450,.81],[1480,1.11],[1495,1.16],[1520,1.155],
  [1545,1.12],[1570,1.04],[1600,1.005],[1640,1],[1743,1.035]];
 const profile=[[1450,-14],[1485,-14],[1495,-6],[1510,-3],[1522,-7],
  [1531,-4],[1541,-8],[1550,-8],[1561,-9],[1574,-10],[1582,-7],
  [1593,-8],[1605,-13],[1620,-17],[1650,-18],[1690,-20],[1743,-23]];
 return ([x,y,z])=>{
  const a=Math.abs(x),sign=Math.sign(x),eye=bell((a-35)/27)*bell((y-1610)/23)*smooth((z-85)/39);
  const front=smooth((z-73)/66);
  const ear=smooth((a-68)/13)*smooth((y-1524)/28)*(1-smooth((y-1613)/20))*(1-smooth((z-51)/21));
  const side=bell((y-1554)/27)*smooth((a-52)/22)*(1-smooth((z-57)/24));
  const u=x*curve(width,y)+sign*(6.2*eye+5*side);
  const h=curve(height,y)-6.8*ear;
  const depth=z-23+front*(23+curve(profile,y))-10*eye-5*ear;
  // Open each actual lid ring toward the medial canthus and seat it
  // over the cornea. Do not move the eye inserts with this correction.
  const f=bell((a-36)/29)*bell((y-1610)/19)*smooth((z-87)/36);
  const spread=(.245*(a-36)-1.9)*f;
  const socket=f*(2.65+3.9*smooth((a-16)/26)+5.7*bell((a-52)/9));
  const bridge=front*bell(a/16)*(6.4*bell((y-1589)/19)-4.2*bell((y-1564)/5));
  const tip=front*bell(a/15)*(2.45*bell((h-1561)/16)-3.8*bell((h-1540)/6.6));
  const lip=front*bell(a/24)*(2.2*bell((y-1534)/6)-2.7*bell((y-1542)/3));
  return [u+sign*(spread+-ear*4.2*bell((h-1506)/14)+2.2*bell((y-1557)/33)*front*smooth((a-42)/16)),
   h-.147*(y-1610)*f+ear*(.148*(y-1583)-1.7)-2.4*front*bell((y-1601)/15)*bell(a/15),
   depth+socket-16*smooth((a-34)/25)*bell((y-1609)/18)*smooth((z-76)/45)+bridge+tip+lip+ear*(.22*(z-34)-1.7)];
 };
}

export function daughterSkin(data,donor){
 if(data.meta.sex!=='child'||data.role!=='daughter')throw Error('Expected daughter-01');
 const child=childHead(donor),fit=shape(data.joints);
 const vertices=[],triangles=[],index=new Map();
 for(const t of data.body.triangles)if(t.every(i=>child[i])){
  triangles.push(t.map(i=>{
   if(!index.has(i))index.set(i,vertices.push(fit(child[i]))-1);
   return index.get(i);
  }));
 }
 let skin={name:'Daughter • head and neck',kind:'skin',layer:'base',vertices,triangles};
 skin=refineSkin(skin,([,y])=>y>=1310?.91:null);
 skin=refineSkin(skin,([,y,z])=>y>=1400&&(z>0||y>1480)?.67:null);
 const eyeCenters=[1,-1].map(s=>[41*s,1577.8,101.8]);
 skin.eyes=eyeCenters;
 const ocular=eyes(eyeCenters).map((m,i)=>{
  const origin=eyeCenters[i];
  const vertices=m.vertices.map(p=>p.map((x,k)=>origin[k]+(x-origin[k])*[1.5,1.31,1.02][k]));
  for(const p of vertices)p[2]-=11*smooth((Math.abs(p[0])-40)/22);
  return {...m,vertices,layer:'base'};
 });
 return [skin,...ocular];
}

// A recessed, closed inner mouth catches the narrow gap between lips.
export function innerMouth(){
 const vertices=[],triangles=[],n=40;
 for(let j=0;j<=8;j++){
  const a=(j/8-.5)*Math.PI,r=Math.cos(a);
  const start=vertices.length;
  for(let i=0;i<(j===0||j===8?1:n);i++){
   const b=i*2*Math.PI/n,x=29*r*Math.sin(b);
   vertices.push([x,1494.3+6*Math.sin(a)-.003*x*x,126-.01*x*x+6*r*Math.cos(b)]);
  }
  if(j)for(let i=0;i<n;i++){
   const k=(i+1)%n;
   if(j===1)triangles.push([0,start+k,start+i]);
   else if(j===8)triangles.push([start+i-n,start+k-n,start]);
   else triangles.push([start+i-n,start+k-n,start+i],[start+i,start+k-n,start+k]);
  }
 }
 return {vertices,triangles,layer:'base',name:'Daughter • inner lips',kind:'mouth'};
}
