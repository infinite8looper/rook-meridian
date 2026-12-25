'use strict';

// Senet and Nell stand and walk through the Golden Anchor ground scenes in
// their fitted neutral clothes. Bind the packed mesh to the shared crew
// skeleton. Lengths come from the joints in the reviewed standing studies.
function bindFieldCast(data,materials){
 const {first,second,weight,xyz,meta,bones}=data;
 const ease=(y,a,b)=>smoothStep(clamp((y-a)/(b-a),0,1));
 const lip=meta.joints['face-13'],armpit=bones[1].s[1];
 // The shirt is one sewn surface. Spread the sleeve weight along real
 // edges, so raising an arm never opens the painted armhole.
 const ids=new Map(),rows=[],map=new Int32Array(materials.length).fill(-1);
 const index=data.mesh.castIndex,eyes=[[],[]];
 for(let i=0;i<materials.length;i++){
  const kind=meta.labels[materials[i]],x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if(kind!=='coat'&&kind!=='sleeve'||y<1.02)continue;
  const key=x+','+y+','+z;
  if(!ids.has(key)){ids.set(key,rows.length);rows.push({near:new Set(),u:Math.abs(x),y,count:0,sum:0})}
  const row=rows[map[i]=ids.get(key)];
  row.sum+=+(kind==='sleeve');row.count++;
 }
 for(let j=0;j<index.length;j+=3)for(let k=0;k<3;k++){
  const a=map[index[j+k]],b=map[index[j+(k+1)%3]];
  if(a>=0&&b>=0){rows[a].near.add(b);rows[b].near.add(a)}
 }
 let values=rows.map(({sum,count,u,y})=>sum/count*(1-ease(y,armpit-.045,armpit+.062))*ease(u,.09,.152));
 const variable=[];
 for(const [i,r] of rows.entries())if(r.y>armpit-.235&&r.y<armpit+.065&&r.u>.064&&r.near.size)variable.push(i);
 for(let pass=0;pass<34;pass++){
  const next=values.slice();
  for(const i of variable){
   let v=0;for(const other of rows[i].near)v+=values[other];
   next[i]=.36*values[i]+.64*v/rows[i].near.size;
  }
  values=next;
 }
 for(let i=0;i<materials.length;i++){
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],u=Math.abs(x),tag=meta.labels[materials[i]];
  const right=tag==='right-leg'||tag!=='left-leg'&&x>=0,arm=right?8:2,{e,w,k,a}=bones[+right];
  const between=(from,to,t=0)=>{first[i]=from;second[i]=to;weight[i]=t};
  const row=v=>between(Math.floor(v),Math.ceil(v),v%1),spine=()=>row(49+16*ease(y,.92,1.24));
  if(tag==='eyes'){eyes[+(x<0)].push(i);between(66+(x<0),66+(x<0))}
  else if(tag==='skin'){
   // Turn the throat gradually. The chin overhangs the skull base and
   // stays with the face instead of following the front of the neck.
   const chin=ease(z,.045,.076)*ease(y,lip[1]-.052,lip[1]-.028);
   row(16+32*Math.max(chin,ease(y,lip[1]-.118,lip[1]-.012)));
  }else if(/cap|hair|brow|wisp|locks|mouth/.test(tag))between(1,1);
  else if(tag==='hand'||tag==='nail')between(arm+1,arm+2,1-ease(y,w[1]-.034,w[1]+.026));
  else if(tag==='sleeve'||tag==='coat'){
   const cap=map[i]>=0?values[map[i]]:+(tag==='sleeve');
   if(cap<.0001)spine();
   else if(y>=e[1]+.075||cap<.9999&&y>e[1]+.02)between(65,arm,cap);
   else if(y>e[1]-.075)between(arm,arm+1,ease(e[1]-y,-.07,.07));
   else between(arm+1,arm+1);
  }else if(/trousers|leg|boots/.test(tag)){
   if(y>k[1]+.074)between(49,arm+3,ease(.905-y,-.015,.17)*(1-ease(y,.73,.862)*(1-ease(u,0,.085))));
   else if(y>a[1]+.05)between(arm+3,arm+4,ease(k[1]-y,-.074,.074));
   else between(arm+4,arm+5,ease(a[1]-y,-.05,.05));
  }else spine();
 }
 data.orbits=eyes.map(vertices=>{
  const center=[],radius=[];
  for(let k=0;k<3;k++){
   let lo=Infinity,hi=-Infinity;
   for(const i of vertices){const v=xyz[3*i+k];lo=Math.min(lo,v);hi=Math.max(hi,v)}
   center.push((lo+hi)/2);radius.push((hi-lo)/2);
  }
  return {center,radius};
 });
 data.throat=true;
}
