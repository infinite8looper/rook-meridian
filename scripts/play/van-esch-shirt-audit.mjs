import {panelEdges} from './cast-pattern.mjs';
import {crossings} from './cast-crossings.mjs';

const mm=x=>+x.toFixed(3);

function separation(points,ring){
 let min=Infinity;
 for(const [x,y,z] of ring)for(const [u,v,w] of points){
  const d=(x-u)**2+(y-v)**2+(z-w)**2;
  if(d<min)min=d;
 }
 return mm(Math.sqrt(min));
}
export function coatCheck(skin,parts){
 const [shell]=parts;
 const openings=panelEdges(shell).map(loop=>{
  const x=loop[0][0],y=loop[0][1],id=y>1300?'neck':y<805?'skirt':x>0?'right cuff':'left cuff';
  const heights=loop.map(p=>p[1]),a=Math.min(...heights),b=Math.max(...heights);
  const around=skin.vertices.filter(([,y])=>y>=a-38&&y<=b+38);
  return {id,points:loop.length,yMm:[mm(a),mm(b)],nearestSkinVertexMm:separation(around,loop)};
 });
 const chi=shell.vertices.length-(shell.triangles.length+openings.reduce((n,e)=>n+e.points,0))/2;
 if(chi!==-2||new Set(openings.map(r=>r.id)).size!==4)throw Error('Unexpected coat boundary');
 const result={openings,chi};
 const vertices=[...skin.vertices],triangles=skin.triangles.filter(t=>t.some(i=>{
  const y=vertices[i][1];return y>760&&y<1540;
 }));
 const first=vertices.length,last=first+shell.vertices.length;
 const names=[];
 for(const m of parts){
  // A duplicate set of triangles with the opposite winding contributes
  // exactly the same crossings as the outer shell.
  if(m.name.endsWith(' lining'))continue;
  const offset=vertices.length;
  for(const p of m.vertices){vertices.push(p);names.push(m.name)}
  for(const tri of m.triangles)triangles.push(tri.map(i=>i+offset));
 }
 let shellSelf=0,bodyCloth=0;
 const involved=new Set();
 const {count}=crossings({vertices,triangles},()=>true,
  ({t:[i]},{t:[j]})=>(i<first)!==(j<first)||i>=first&&j>=first&&i<last&&j<last,
  ({t:[i]},{t:[j]})=>{
   if(i>=first&&j>=first)shellSelf++;
   else {bodyCloth++;involved.add(names[Math.max(i,j)-first])}
  });
 if(bodyCloth||shellSelf)throw Error(JSON.stringify({bodyCloth,shellSelf,involved:[...involved]}));
 const wrists={};
 for(const s of [-1,1]){
  const hand=skin.vertices.filter(([x,y],i)=>x*s>180&&skin.areas[i].endsWith('arm')&&y<900);
  const hem=shell.vertices.filter(([x,y])=>s*x>0&&s*x<199&&y<925);
  wrists[s>0?'right':'left']={handHemVertexGapMm:separation(hand,hem)};
 }
 return {...result,wrists,tested:count,shellSelf,bodyCloth};
}
