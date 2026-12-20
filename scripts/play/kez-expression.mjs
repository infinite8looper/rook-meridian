import {strand,depthField} from './cast-strands.mjs';
import {refineSkin} from './cast-subdivide.mjs';
import {roundPart} from './kez-skin.mjs';
// Correct local eyelid shape. Preserve globes and iris poles.
export function kezExpression([skin,...parts]){
 const bell=(x,c,r)=>Math.exp(-(((x-c)/r)**2));
 const vertices=skin.vertices.map(([x,y,z])=>{
  const r=Math.abs(x+.93);
  if(z<68||r<9||r>57||y<1590||y>1626)return [x,y,z];
  const side=x>0?1:-1;
  const zone=bell(z,96,14)*bell(r,31,15);
  const upper=bell(y,1610.7,3.6),lower=bell(y,1604.6,3.6);
  const lift=1.54*zone*upper-.99*upper*bell(r,40,5);
  const corner=bell(r,44,3.1)*bell(z,91,5);
  const fold=.39*bell(y,1615,1.9)*zone;
  const lid=bell(y,1608,9)*bell(z,95,12);
  const move=lid*(-1.25-1.76*bell(r,21,8)+.31*bell(r,33,4));
  const inner=bell(r,21,6)*lid;
  return [x+side*(move+.43*zone*upper-.36*corner*bell(y,1607,3)),
   y+lift+lower*zone*(.64-1.06*bell(r,31,6))-.27*corner*bell(y,1607,2)-.8*inner,
   z+.13*lower*zone-.26*upper*zone+.54*corner-fold-1.32*inner];
 });
 const base={...skin,vertices};
 return [roundPart(refineSkin(base,([x,y,z])=>z>72&&Math.abs(x)<56&&Math.abs(x)>9&&y>1591&&y<1624?.74:null)),...parts];
}


export function kezBristle(parts){
 const [skin]=parts;
 const forehead=depthField(skin);
 const mass=parts.find(p=>p.control==='bed');
 const fresh=[];
 let seed=79843;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const jitter=()=>rand()-.5;
 function add(p,size,tone,control){
  const part=strand('Kez '+control+' detail '+fresh.length,'hair',p,size,tone);
  fresh.push(roundPart({...part,control,sideRoot:control==='curls'}));
 }
 for(const sign of [1,-1]){
  const across=mesh=>depthField({vertices:mesh.vertices.map(([x,y,z])=>[z,y,x*sign]),triangles:mesh.triangles});
  const skull=across(skin),bed=across(mass);
  // Loose, winding tips over the temple and in front of the ear.
  for(let i=0;i<65;i++){
   const z0=24+29*rand(),y0=1615+rand()*40,phase=6.28*rand(),radius=3+6*rand();
   const height=18+rand()*25,drift=rand()*10;
   for(let k=0;k<6;k++){
    const a=z0+4*jitter(),b=y0+4*jitter();
    const path=[],dy=5*jitter();
    const zStart=a+Math.cos(phase)*radius,yStart=b+Math.sin(phase)*radius;
    const depth0=Math.max(skull(zStart,yStart),bed(zStart,yStart));
    if(!Number.isFinite(depth0))continue;
    const rise=rand()*2.6;
    for(let j=0;j<24;j++){
     const f=j/23,theta=phase+6.28*f*(sign===1?1.25:-.91);
     const z=a+drift*f+Math.cos(theta)*radius,y=b-(height+dy)*f+Math.sin(theta)*radius;
     const x=Math.max(skull(z,y),bed(z,y));
     if(!Number.isFinite(x))break;
     path.push([sign*(j===0?depth0-1.4:x+1+rise*Math.sin(f*3.2)),y,z]);
    }
    if(path.length<12)continue;
    for(let k=0;k<4;k++){
     const xx=path.map(p=>p[0]);
     for(let j=1;j+1<path.length;j++)path[j][0]=.5*xx[j]+.25*(xx[j-1]+xx[j+1]);
    }
    add(path,.19+.27*rand(),.82+.65*rand(),'curls');
   }
  }
  // Brow hairs fan upward at the bridge, then outward over the fold.
  for(let j=0;j<330;j++){
   const t=rand(),a=sign*(8+t*41)-.94,b=1615.7+2*Math.sin(4*t)+3*jitter();
   const height=3.8+3*jitter(),width=1.8+7*t+2*jitter(),path=[];
   for(let k=0;k<=7;k++){
    const f=k/7,x=a+sign*width*f,y=b+height*Math.sin(f*1.8)-4*t*f*f;
    path.push([x,y,forehead(x,y)+(k?.96*Math.sin(f*2.9):-.85)]);
   }
   add(path,.12+.21*rand(),.52+.91*rand(),'brows');
  }
 }
 // The original group formed one hard wire loop in front of the right ear.
 const removed=new Set(Array.from({length:7},(_,i)=>'Kez curls '+(1952+i)));
 return parts.filter(p=>p.control!=='brows'&&!removed.has(p.name)).concat(fresh);
}
