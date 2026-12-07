'use strict';

// Bw07.ini defines three local DYNAMIC_DIRECTION sources and one constant point light.
// Ship and orbital geometry share the translation used for the system's landmarks.
const veil19Lighting={
 ambient:[20/255,30/255,60/255],
 sources:[
  {pos:veil19Point([0,0,0]),color:[145/255,230/255,230/255],range:40000},
  {pos:veil19Point([40609,0,-16312]),color:[16/255,152/255,78/255],range:48000},
  {pos:veil19Point([-25703,0,17309]),color:[75/255,157/255,239/255],range:50000},
  {pos:veil19Point([500,0,17868]),color:[131/255,193/255,226/255],range:3800,point:true}
 ],
 sample(pos){
  return {ambient:veil19CloudAmbient(pos,this.ambient),rays:this.sources.map(source=>sampleSectorLight(source,pos))};
 }
};

function veil19SurfaceLighting(port){
 const up=V.unit(V.sub(port.landingRing,port.pos));
 const east=V.unit(V.cross(up,Math.abs(up[2])<.99?[0,0,1]:[1,0,0]));
 const basis=[east,up,V.cross(east,up)],origin=V.add(port.pos,V.mul(up,port.r));
 return {sample(local){
  const light=veil19Lighting.sample(mountToWorld(local,origin,basis,1));
  return {ambient:light.ambient,rays:light.rays.map(ray=>({rgb:ray.rgb,axis:basis.map(axis=>V.dot(axis,ray.axis))}))};
 }};
}
