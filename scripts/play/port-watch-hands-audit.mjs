import {digest} from './reference-set.mjs';
import {crossings} from './cast-crossings.mjs';
import {panelEdges} from './cast-pattern.mjs';
import {watchCut} from './port-watch-skin.mjs';

const mm=x=>+x.toFixed(3);
const topKey=skin=>{
 const {vertices,triangles}=watchCut(skin);
 return digest(JSON.stringify([vertices.map(p=>p.map(mm)),triangles]));
};
function gap(points,others){
 let min=Infinity;
 for(const [x,y,z] of points)for(const [a,b,c] of others){
  if(Math.abs(y-b)>55)continue;
  min=Math.min(min,(x-a)**2+(y-b)**2+(z-c)**2);
 }
 if(!Number.isFinite(min))throw Error('Empty contact section');
 return mm(Math.sqrt(min));
}

export function handsCheck({skin,surface,nails,coat,parts}){
 const fixed=topKey(skin);
 if(topKey(surface)!==fixed||JSON.stringify(skin.digits)!==JSON.stringify(surface.digits))throw Error('Head or finger chain changed');
 let changed=0,max=0;
 for(let i=0;i<skin.vertices.length;i++){
  const p=skin.vertices[i],q=surface.vertices[i];
  const dist=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
  if(dist>0){
   changed++;
   if(!skin.areas[i].endsWith('arm')||p[1]>=894)throw Error('Unexpected edit above hand');
   max=Math.max(max,dist);
  }
 }
 const model={vertices:[],triangles:[]},names=[];
 for(const m of [surface,...nails,...coat,...parts]){
  if(m.name.endsWith(' lining'))continue;
  const base=model.vertices.length;
  for(const t of m.triangles){
   if(t.every(k=>m.vertices[k][1]<693)||t.every(k=>m.vertices[k][1]>1030))continue;
   model.triangles.push(t.map(k=>base+k));
  }
  for(const [i,p] of m.vertices.entries()){
   model.vertices.push(p);
   names.push(m!==surface?m.layer==='hands'?'nail':m.layer:m.areas[i].endsWith('arm')?'hand':'body');
  }
 }
 const material=t=>names[t.t[0]],hand=t=>['nail','hand'].includes(material(t));
 const cuts={handSelf:0,nails:0,coat:0,trousers:0,body:0};
 const {count}=crossings(model,()=>true,(a,b)=>hand(a)||hand(b),(a,b)=>{
  const x=material(a),y=material(b);
  if(!hand(a)||!hand(b))cuts[hand(a)?y:x]++;
  else cuts[x==='nail'||y==='nail'?'nails':'handSelf']++;
 });
 if(Object.values(cuts).some(Boolean))throw Error('Contact at '+JSON.stringify(cuts));
 const clearance={};
 for(const s of [1,-1]){
  const side=s>0?'right':'left';
  const palm=surface.vertices.filter(([x,y],i)=>y<929&&s*x>0&&surface.areas[i].endsWith('arm'));
  const cuff=coat[0].vertices.filter(([x,y])=>x*s>182&&y<946);
  const skirt=coat[0].vertices.filter(([x,y])=>x*s<186&&x*s>113&&y<1054);
  const leg=parts.filter(m=>m.layer==='trousers'&&m.kind!=='underside').flatMap(m=>m.vertices.filter(([x,y])=>x*s>110&&y>704));
  clearance[side]={wristCuff:gap(palm,cuff),handSkirt:gap(surface.vertices.filter(([x,y],i)=>y<999&&s*x>0&&surface.areas[i].endsWith('arm')),skirt),handTrousers:gap(palm,leg)};
 }
 const beds={};
 for(const m of nails){
  const loops=panelEdges(m);
  const {width,length,centre}=m.frame;
  if(loops.length!==1)throw Error('Nail outline changed');
  beds[m.name]={width:mm(width),length:mm(length),centre:centre.map(mm),edge:loops[0].length,rise:m.rise.map(mm)};
 }
 return {geometry:digest(JSON.stringify([surface.vertices,surface.triangles])),roundedPortraitCut:fixed,
  nails:digest(JSON.stringify(nails)),changedVertices:changed,addedVertices:surface.vertices.length-skin.vertices.length,
  maxChangeMm:mm(max),beds,trianglesChecked:count,cuts,clearance};
}
