import test from 'node:test';
import assert from 'node:assert/strict';
import {crossings} from '../scripts/play/cast-crossings.mjs';
import {panelEdges} from '../scripts/play/cast-pattern.mjs';
import {depthField} from '../scripts/play/cast-strands.mjs';
import {shadeConstruction} from '../scripts/play/tailor-render.mjs';
import {project} from '../scripts/play/reference-tailor.mjs';
import {prepareMair} from '../scripts/play/mair-measure.mjs';
import {mairMouth} from '../scripts/play/mair-skin.mjs';
import {mairPortrait,mairColors} from '../scripts/play/mair-portrait.mjs';

const donor=process.env.ROOK_DONOR;
const needsDonor={skip:!donor&&'Set ROOK_DONOR'};
let rig;
function fitted(){
 if(!rig){
  const data=prepareMair(donor);
  const model=mairPortrait(data);
  const select=kind=>model.filter(m=>m.kind===kind);
  const [skin]=select('skin'),[mouth]=select('mouth');
  const eyes=select('eye'),hoops=select('gold'),fibres=[...select('lash'),...select('brow')];
  rig={model,views:data.views,skin,mouth,eyes,hoops,fibres};
 }
 return rig;
}

test('Mair 03 lip lining is a single forward-facing panel in the lower face',()=>{
 const lining=mairMouth();
 assert.equal(panelEdges(lining).length,1);
 for(const t of lining.triangles){
  const [a,b,c]=t.map(i=>lining.vertices[i]);
  const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  assert.ok(area>0);
 }
 for(const [x,y,z] of lining.vertices)assert.ok(Math.abs(x)<22&&y>1538&&y<1548&&z>92&&z<112);
});

test('Mair 03 has no skin or lining crossings apart from the fitted eyes and two lobe piercings',needsDonor,()=>{
 const {skin,eyes,mouth,hoops}=fitted();
 assert.equal(eyes.length,2);
 assert.equal(hoops.length,2);
 assert.ok(Math.min(...skin.vertices.map(p=>p[1]))>=1460);
 for(const m of [...eyes,...hoops]){
  assert.deepEqual(panelEdges(m),[]);
  assert.equal(m.vertices.length-m.triangles.length/2,m.kind==='eye'?2:0,m.name);
 }
 const vertices=[],triangles=[],which=[],contacts=new Map();
 for(const m of [skin,mouth,...eyes,...hoops]){
  const start=vertices.length;
  for(const p of m.vertices){vertices.push(p);which.push(m)}
  for(const t of m.triangles)triangles.push(t.map(i=>i+start));
 }
 // Include the whole cut skin and every triangle of each rigid insert.
 // Shared vertices and coplanar contact do not count as strict crossings.
 crossings({vertices,triangles},()=>true,null,(a,b,p)=>{
  const first=which[a.t[0]],second=which[b.t[0]];
  const m=first===skin?second:first;
  if(m===skin||m===mouth||first!==skin&&second!==skin)
   assert.fail(first.name+' crossing '+second.name+' at '+p);
  if(!contacts.has(m))contacts.set(m,[]);
  contacts.get(m).push(p);
 });
 for(const m of [...eyes,...hoops]){
  const points=contacts.get(m)||[];
  assert.ok(points.length>10,'Detached '+m.name);
  const side=Math.sign(m.vertices[0][0]);
  for(const [x,y,z] of points){
   if(m.kind==='gold'){
    assert.ok(x*side>58&&x*side<67&&y>1558&&y<1565&&z>9&&z<19,m.name);
   }else{
    assert.ok(x*side>12&&x*side<46&&y>1590&&y<1623&&z>76&&z<103,m.name);
   }
  }
 }
 for(const pair of [eyes,hoops])assert.deepEqual(pair.map(m=>Math.sign(m.vertices[0][0])).sort(),[-1,1]);
});

test('Mair 03 brows and lashes emerge from the skin without piercing either eye',needsDonor,()=>{
 const {skin,eyes,fibres}=fitted();
 const front=depthField(skin);
 const vertices=[],triangles=[],which=[],offset=new Map(),firstContact=new Map();
 for(const m of [skin,...eyes,...fibres]){
  offset.set(m,vertices.length);
  for(const p of m.vertices){vertices.push(p);which.push(m)}
  for(const t of m.triangles){
   if(m.kind==='skin'&&!t.some(i=>{
    const [,y,z]=m.vertices[i];
    return y>1598&&y<1635&&z>56;
   }))continue;
   triangles.push(t.map(i=>i+offset.get(m)));
  }
 }
 const pair=(a,b)=>!!which[a.t[0]].fibre!==!!which[b.t[0]].fibre;
 crossings({vertices,triangles},()=>true,pair,(a,b)=>{
  const [hair,support]=which[a.t[0]].fibre?[a,b]:[b,a];
  const m=which[hair.t[0]];
  assert.equal(which[support.t[0]].kind,'skin',m.name+' intersects an eye');
  const section=Math.floor((Math.min(...hair.t)-offset.get(m))/3);
  firstContact.set(m,Math.min(section,firstContact.get(m)??Infinity));
 });
 for(const side of [1,-1]){
  const group=fibres.filter(m=>m.vertices[0][0]*side>0);
  assert.equal(group.filter(m=>m.kind==='brow').length,245);
  assert.equal(group.filter(m=>m.kind==='lash').length,66);
 }
 for(const m of fibres){
  const ring=m.vertices.slice(0,3);
  const [x,y,z]=[0,1,2].map(k=>ring.reduce((sum,p)=>sum+p[k],0)/3);
  const margin=front(x,y)-z;
  assert.ok(margin>.1&&margin<1.5,m.name+' centre '+margin);
  assert.ok(firstContact.get(m)<=2,m.name+' late or missing attachment at '+x);
  for(const [u,v,d] of ring)assert.ok(d<front(u,v),m.name+' root at '+u);
  // The continuous margin is embedded at both ends.
  if(m.kind==='lash'&&m.vertices.length>100){
   const tip=m.vertices.slice(-3);
   const [a,b,c]=[0,1,2].map(k=>tip.reduce((sum,p)=>sum+p[k],0)/3);
   assert.ok(c<front(a,b));
  }
 }
});

test('Mair 03 six assembled cameras occlude the far hoop, lip recess and eyes correctly',needsDonor,()=>{
 const {model,views,eyes,hoops}=fitted();
 // Count winning subpixels at 2x2 per source pixel. Keep the complete
 // hairstyle, eyelids, lashes, earrings and mouth in one depth buffer.
 for(let i=1;i<=6;i++){
  const v=views['face-'+i],S=v.sin,C=v.cos;
  const at=p=>[...project(v,p).map(x=>2*x),p[0]*S+p[2]*C];
  const winners=new Map(),kinds={},rows=[];
  shadeConstruction(model,at,mairColors,1024,1024,S,C,(meshes,p,ids,xyz,depth,w)=>{
   for(let j=0;j<depth.length;j++)if(depth[j]){
    const m=meshes[ids[j]];
    winners.set(m,(winners.get(m)||0)+1);
    kinds[m.kind]=(kinds[m.kind]||0)+1;
    if(m.kind==='mouth'){
     rows.push(Math.floor(j/w)/2);
     assert.ok(Math.abs(xyz[3*j])<20&&Math.abs(xyz[3*j+1]-1544)<3,'lip edge '+i);
    }
   }
  });
  if(i===1||i===2||i===6){
   assert.ok(rows.length>=22&&rows.length<250,'visible mouth '+i);
   assert.ok(Math.max(...rows)-Math.min(...rows)<7);
  }else assert.equal(rows.length,0);
  for(const eye of eyes){
   const right=eye.vertices[0][0]>0,n=winners.get(eye)||0;
   if(i===4||i===(right?5:3))assert.equal(n,0);
   else assert.ok(n>240&&n<2400,eye.name+' view '+i);
  }
  for(const hoop of hoops){
   const right=hoop.vertices[0][0]>0,n=winners.get(hoop)||0;
   if(right?i===5||i===6:i===2||i===3)assert.equal(n,0);
   else assert.ok(n>160&&n<750,hoop.name+' view '+i);
  }
  if(i===4)assert.equal((kinds.brow||0)+(kinds.lash||0),0);
  else assert.ok(kinds.brow>450&&kinds.lash>45);
 }
});
