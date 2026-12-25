// Record the start of each construction run when the game's actual lab
// is built. Reposition equipment by rigid groups in the review VM.
export function setPlan(run){
 return run(`(()=>{
 const base=buildBeckfordLab,groups={};
 buildBeckfordLab=tools=>{
  const proxy={...tools};Object.defineProperty(groups,'make',{value:tools});
  for(const name of ['tube','box','panel']){
   proxy[name]=(m,p,...args)=>{
    const [x,y,z]=p;
    const begin=key=>groups[key]??=m.p.length;
    if(name==='panel'&&x===-.94)begin('bench');
    if(x===.19&&y===.82)begin('wheel');
    if(x===1.11&&y===.82)begin('lamp');
    if(x===.43&&y===.82)begin('arm');
    if(name==='tube'&&args[1]===.030&&args[2]===.037)begin('glass');
    if(x===-.69&&y===.831)begin('tray');
    if(x===.77&&y===.82)begin('cup');
    if(x===.49&&y===.82)begin('jars');
    if(x===-.31&&z===.52)begin('tools');
    if(x===-.39&&y===.82)begin('tins');
    if(x===1.27&&y===1.09)begin('monitor');
    if(x===.49&&y===.421)begin('chair');
    return tools[name](m,p,...args);
   };
  }
  const lab=base(proxy);groups.end=lab.p.length;return lab;
 };
 return groups;
 })()`);
}
export const stone=[-.132,.982,-.05],lamp=[-.599,1.421,-.447],glass=[-.128,1.063,-.131];
export function stage(run,g){
 return r=>{
  const lab=run('Landmarks.beckfordLab()');
  const p=lab.p;
  const move=(begin,end,[x,y,z])=>{
   if(!(g[begin]<g[end]))throw Error('Check group '+begin+' '+JSON.stringify(g));
   for(let i=g[begin];i<g[end];i+=3){p[i]+=x;p[i+1]+=y;p[i+2]+=z}
  };
  g.window=0;
  // Set back the outer worktop panel for Rook’s hips. The central
  // worktop remains under both wrists and the active optical study.
  for(let i=g.bench;i<g.wheel;i+=3){
   if(p[i]>.47&&p[i+1]>.742&&p[i+2]<.065)p[i+2]=.065;
  }
  move('window','bench',[-.084,.223,-1.43]);
  move('wheel','lamp',[-1.085,0,.07]);
  for(let i=g.lamp;i<g.arm;i+=3){
   p[i]=lamp[0]-(p[i]-.86);
   p[i+1]-=.209*Math.min(1,Math.max(0,(p[i+1]-.93)/.415));
   p[i+2]=lamp[2]-(p[i+2]+.26);
  }
  move('arm','glass',[-1.266,0,.248]);
  const V=run('V');
  const axes=axis=>{const y=V.unit(axis),x=V.unit(V.cross(y,[0,0,1]));return [x,y,V.cross(x,y)]};
  const original=V.sub([.422,1.217,-.365],[.19,.946,.03]),source=axes(original);
  const target=axes(V.sub(glass,stone)),mid=V.add([.19,.946,.03],V.mul(original,.505));
  for(let i=g.glass;i<g.tray;i+=3){
   const q=V.sub(p.slice(i,i+3),mid);
   const point=target.reduce((a,b,j)=>V.add(a,V.mul(b,V.dot(q,source[j])*(j===1?.32:.58))),glass);
   for(let j=0;j<3;j++)p[i+j]=point[j];
  }
  for(let i=g.tray;i<g.cup;i+=3){
   p[i]=.062+.408*(p[i]+.69);
   p[i+1]=.82+.68*(p[i+1]-.82);
   p[i+2]=.197+.408*(p[i+2]-.26);
  }
  for(let i=g.cup;i<g.jars;i+=3){
   p[i]=-.59-.766*(p[i]-.77);
   p[i+1]=.82+.766*(p[i+1]-.82);
   p[i+2]=-.106-.766*(p[i+2]-.50);
  }
  for(let i=g.jars;i<g.tools;i+=3){
   p[i]=.219+.49*(p[i]-.634);
   p[i+1]=.82+.47*(p[i+1]-.82);
   p[i+2]=.293+.48*(p[i+2]-.043);
  }
  move('tools','tins',[.065,0,-.235]);
  move('tins','monitor',[-.13,0,.138]);
  const monitor=[-3.745,-.005,-1.532];
  const shrink=(a,i)=>[1.8,1.43,-1.69][i]+.67*(a-[1.8,1.43,-1.69][i]);
  for(let i=g.monitor;i<g.chair;i++)p[i]=shrink(p[i],i%3)+monitor[i%3];
  move('chair','end',[-.703,0,.162]);
  const same=fn=>run('Landmarks.'+fn+'()');
  const stage=same('beckfordStage'),bulk=same('beckfordBulkhead'),light=same('beckfordBulb');
  const mineral=same('beckfordStone');
  const screens=[run('Landmarks.beckfordBulletin(false)'),run('Landmarks.beckfordBulletin(true)')];
  const collectors=[0,1,2].map(i=>run('Landmarks.collectionStation('+i+')'));
  for(const face of r.faces){
   const m=face.obj?.m;
   if(collectors.includes(m)){
    // Keep the game collector's original scale. Use the further set of
    // deployed intake arms so its main drum does not fill the port.
    const unit=face.scale[0];
    face.pos=[-1.64*unit,.978*unit+1,-4.7*unit];
    face.basis=V.basis(.44);
   }
   if(m===mineral)face.specimen=true;
   if(m===bulk)face.pos=[-.084,.223,-1.43];
   if(m===stage)face.pos=[-.895,.946,.10];
   if(m===light)face.pos=lamp;
   if(m===mineral){face.pos=stone;face.basis=V.basis(-1.58)}
   if(screens.includes(m)){
    for(let i=0;i<m.p.length;i++)m.p[i]=shrink(m.p[i],i%3);
    face.pos=monitor;
   }
  }
  // Recompute normals on rotated assemblies, including the tilted bell.
  for(let i=g.lamp;i<g.jars;i+=9){
   const a=p.slice(i,i+3),b=p.slice(i+3,i+6),c=p.slice(i+6,i+9);
   const normal=V.unit(V.cross(V.sub(b,a),V.sub(c,a)));
   for(let j=0;j<9;j++)lab.n[i+j]=normal[j%3];
  }
  r.cam.workLamps[0]=[...lamp,1.25];
 };
}
