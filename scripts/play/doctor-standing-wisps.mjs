import {radialField,strand} from './cast-strands.mjs';

// The right profile shows light wisps across the temple. In the rear
// portrait the broad knot has a fine, irregular border into the nape.
// Lift short loops away from the existing 04 scalp and knot polygons.
export const roots=[
 {name:'swept roots',center:[0,1615,20],radii:[88,107,97]},
 {name:'low knot',center:[-2,1577,-67],radii:[58,58,43]}
];
export function wisps(portrait){
 const out=[];
 let seed=82431;
 const draw=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const {sin,cos,PI}=Math;
 for(const [section,{name,center,radii}] of roots.entries()){
  const mass=portrait.find(m=>m.name==='Doctor • '+name);
  const surface=radialField(mass,center,radii);
  for(let i=0;i<(section?188:294);i++){
   const side=i%2?-1:1;
   const temple=!section&&i%3===0;
   const lat=section?-1.44+draw()*2.61:temple?.07+draw()*.86:.74+draw()*.77;
   const lon=section?1.47+draw()*1.62:temple?1.54+draw()*1.37:.08+2.83*draw();
   const sweep=section?.26+draw()*.55:.19+draw()*.52;
   const drop=(draw()-.36)*(section?.72:temple?.27:.48);
   const rise=(section?5:temple?9:5)+draw()*(section?12:temple?13:8),noise=draw()*1.55,phase=2*PI*draw();
   const arch=draw()*2+1;
   const path=Array.from({length:23},(_,k)=>{
    const t=k/22;
    const a=side*(lon+t*sweep),b=lat-t*drop+.039*sin(7*t+phase);
    const d=[sin(a)*cos(b),sin(b),cos(a)*cos(b)];
    const lift=-2.4+(rise+noise*sin((7+arch)*t+phase))*sin(t*PI)+t*1.6;
    const radius=surface(d)+lift/(section?54:98);
    return center.map((x,j)=>x+d[j]*radius*radii[j]);
   });
   for(let j=1;j<path.length-1;j++)path[j]=path[j].map((x,d)=>(path[j-1][d]+x*2+path[j+1][d])/4);
   const m=strand('Doctor • fine '+name+' '+i,'hair',path,.096+.092*draw(),1.15+draw()*.72);
   m.vertices=m.vertices.map(p=>p.map(x=>+x.toFixed(3)));
   out.push({...m,control:'ends',wisp:section});
  }
 }
 return out;
}
