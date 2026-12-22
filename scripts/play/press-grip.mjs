// Bake the three fixed grasps once. Only the whole grip follows the lever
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
// Fit the pencil between the thumb and index pad. Alternating passes
// fix the endpoint and the root in turn, then keep the final forward
// solve so even an unreachable hint cannot stretch the finger.
function writingPose(){
 const targets=[[-44,-37,117],[-21,-36,117],[-8,-52,110],[22,-54,116],[42,-52,101]];
 const bends=[[-54,-35,93],[-26,7,136],[4,-8,138],[25,-11,123],[43,-12,111]];
 return joints.map((chain,f)=>{
  const q=chain.slice();
  q[1]=bends[f];
  const d=q.map((_,i)=>i?len(sub(chain[i],chain[i-1])):0);
  for(let j=0;j<48;j++){
   q[3]=targets[f];
   for(let i=2;i>=0;i--)q[i]=add(q[i+1],mul(unit(sub(q[i],q[i+1])),d[i+1]));
   q[0]=chain[0];
   for(let i=0;i<3;i++)q[i+1]=add(q[i],mul(unit(sub(q[i+1],q[i])),d[i+1]));
  }
  return q;
 });
}
function skin(side,writing=false){
 const grip=writing?writingPose():pose(side);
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
 const shaft=unit([-.316,1,-.47]);
 const near=points.map(([x,y,z])=>writing?len(cross([x+31,y+37,z-117],shaft)):Math.hypot(y+35,z-90));
 if(hits.length)throw Error('Skin crosses itself at '+hits[0]);
 for(const [f,chain] of grip.entries()){
  const pad=Math.min(...near.filter((_,i)=>groups[i]===f));
  if(writing?(pad<4.3||f<2&&pad>5.4):(pad<15.5||pad>17))throw Error('Check contact on digit '+f+' of hand '+side);
 }
 return {points,grip};
}
const hands=[skin(-1),skin(1),skin(1,true)];
const rows=['// Generated from the CC0 crew hand by scripts/play/press-grip.mjs.',
 '// Lever, pin and pencil poses in hundredths of a millimetre. Joint coordinates are in mm.',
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
else if(readFileSync(path,'utf8')!==content)throw Error('Rebuild the three grasps with --write');
