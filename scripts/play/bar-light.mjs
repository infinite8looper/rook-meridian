// The apron wall seen through pressure glass is lit from the apron
// side. Keep the two bar lamps from flooding its sandstone with amber.
export function apronExposure(faces,cache,decode,hall,bar){
 const path='art/hearth-booth-apron.webp';
 const source=decode(hall.surfaceAtlas);
 cache.set(path,source.map(level=>({...level,pixels:level.pixels.map((x,i)=>x*[.19,.29,.47,1][i%4])})));
 for(const d of faces){
  if(d.obj?.m===hall){
   d.mode=30;
   d.obj={...d.obj,m:{...hall,surfaceAtlas:path,c:hall.c.map((v,i)=>v*(hall.e[Math.floor(i/3)]>0?1:[.39,.52,.68][i%3]))}};
  }
  if(d.obj?.m===bar){
   const actual=bar.e.map(v=>v===-10?.57:v);
   d.obj={...d.obj,m:{...bar,e:actual}};
  }
 }
}

// Resample contact shade from the posed hands instead of leaving the
// original palms stamped on the table. Preserve the fixed cup shadow.
export function cuffShadows(draw,cast,models,origin,V,mount){
 const map=draw.deckLight;
 if(!map?.base)throw Error('Missing bar contact atlas');
 const {pixels,base,w,h,density,x0,z0}=map,shade=new Float32Array(pixels.length);
 for(const a of cast)if(a.marks){
  const m=models[a.role],p=m.mesh.p,axes=V.basis(a.yaw);
  const cells=new Map();
  for(let j=0;j<p.length;j+=3){
   const dy=p[j+1]+a.pos[1]-.780;
   if(dy<0||dy>.08||Math.abs(m.xyz[j])<.09)continue;
   const [x,,z]=mount(p.subarray(j,j+3),a.pos,axes,1);
   if(x>-13.891||z<19.436||z>21.165)continue;
   const u=(x-origin[0]-x0)*density-.5,v=(z-origin[2]-z0)*density-.5;
   const key=Math.round(2*u)+1000*Math.round(2*v);
   if(!cells.has(key)||cells.get(key)[2]>dy)cells.set(key,[u,v,dy]);
  }
  for(const [u,v,dy]of cells.values()){
   const r=(.048+dy*.68)*density;
   for(let i=Math.ceil(u-r);i<=u+r;i++)for(let j=Math.ceil(v-r);j<=v+r;j++){
    if(i<0||i>=w||j<0||j>=h)continue;
    const t=1-((i-u)**2+(j-v)**2)/(r*r);
    if(t>0)shade[i+j*w]=Math.max(shade[i+j*w],.88*t*t*(1-dy/.08));
   }
  }
 }
 for(let z=0;z<h;z++)for(let x=0;x<w;x++){
  const j=x+z*w;
  if(Math.abs(origin[0]+x0+(x+.5)/density+14.34)>.47||
     Math.abs(origin[2]+z0+(z+.5)/density-20.30)>.87)continue;
  pixels[j]=Math.round(base[j]*(1-shade[j]));
 }
 map.revision++;
}
