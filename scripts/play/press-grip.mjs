// Bake the two fixed grasps once. Only the whole grip follows the lever
// at runtime. Dimensions here are millimetres in the palm's local frame.
import {readFileSync,writeFileSync} from 'node:fs';
import {joints,depths} from './rook-hand-rest.mjs';
import {crossings} from './cast-crossings.mjs';
import {game} from '../game-vm.mjs';

const run=game(),V=run('V'),vertices=run('crewHandVertices'),faces=Array.from(run('crewHandFaces'));
const {unit,add,mul,sub,cross,dot,len}=V;
const rest=Array.from(depths,(y,i)=>[vertices[6*i]/10,y/10,vertices[6*i+2]/10]);
if(rest.length*6!==vertices.length)throw Error('Different donor topology');
function pose(side){
 // Each row describes direction, not the distance to a target.
 const angles=side>0?[[25,79,144],[49,103,155],[22,77,135],[5,51,103]]:
                     [[26,79,142],[49,103,155],[21,76,136],[4,51,104]];
 return joints.map((chain,f)=>{
  const q=[chain[0]];
  for(let i=0;i<3;i++){
   const a=f?angles[f-1][i]*Math.PI/180:0;
   const d=f?[[[-.12,-.03,.02],[.014,-.04,0],[.13,.06,.07],[.26,.14,.10]][f-1][i],-Math.sin(a),Math.cos(a)]:
    [[-.69,-.57,.45],[.16,-.71,.71],[.70,-.28,.72]][i];
   q.push(add(q[i],mul(unit(d),len(sub(chain[i+1],chain[i])))));
  }
  return q;
 });
}
function skin(side){
 const grip=pose(side);
 const links=[];
 for(const [f,finger] of joints.entries())for(let i=0;i<3;i++){
  const a=finger[i],b=finger[i+1],d=sub(b,a),l=len(d),z=unit(d);
  const to=grip[f][i],axis=unit(sub(grip[f][i+1],to));
  // Parallel transport around the shortest arc with no axial twist.
  const v=cross(z,axis),k=1/(1+dot(z,axis));
  links.push(p=>{
   const r=sub(p,a),h=Math.max(0,Math.min(l,dot(r,z)));
   const delta=sub(r,mul(z,h)),u=cross(v,r);
   return [dot(delta,delta),add(to,add(r,add(u,mul(cross(v,u),k))))];
  });
 }
 const groups=[];
 const points=rest.map(p=>{
  const sample=links.map(link=>link(p));
  const best=Math.min(...sample.map(q=>q[0]));
  groups.push(Math.floor(sample.findIndex(t=>t[0]===best)/3));
  const weight=sample.map(([d])=>Math.exp((best-d)/67));
  const palm=Math.min(1,(Math.max(0,97-p[2])/46)**2)*Math.min(1,Math.max(0,(best-62)/185));
  let sum=0,pos=[0,0,0];
  for(const [i,w] of weight.entries()){
   sum+=w;pos=add(pos,mul(sample[i][1],w));
  }
  return V.mix(mul(pos,1/sum),p,palm).map(x=>Math.round(x*100)/100);
 });
 const triangles=[];
 for(let i=0;i<faces.length;i+=3)triangles.push(faces.slice(i,i+3));
 const hits=crossings({vertices:points,triangles},()=>true).hits;
 const near=points.map(([x,y,z])=>Math.hypot(y+35,z-90));
 if(hits.length)throw Error('Skin crosses itself at '+hits[0]);
 for(const [f,chain] of grip.entries()){
  const pad=Math.min(...near.filter((_,i)=>groups[i]===f));
  if(pad<15.5||pad>17)throw Error('Check contact on digit '+f+' of hand '+side);
 }
 return {points,grip};
}
const hands=[skin(-1),skin(1)];
const rows=['// Generated from the CC0 crew hand by scripts/play/press-grip.mjs.',
 '// Pin and lever poses in hundredths of a millimetre. Joint coordinates are in mm.',
 'const pressDigitChains='+JSON.stringify(hands.map(h=>h.grip))+';',
 'const pressGripVertices=['];
for(const hand of hands){
 const data=hand.points.flat().map(v=>Math.round(v*100));
 rows.push(' new Int16Array([');
 for(let i=0;i<data.length;i+=24)rows.push('  '+data.slice(i,i+24).join(',')+',');
 rows.push(' ]),');
}
rows.push('];','');
const path='src/press-grip.js',content=rows.join('\n');
if(process.argv.includes('--write'))writeFileSync(path,content);
else if(readFileSync(path,'utf8')!==content)throw Error('Rebuild the two grasps with --write');
