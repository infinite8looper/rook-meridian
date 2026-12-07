'use strict';

const refineryPlateFinishes=[];
function hullFinishForRefinery(serial){return refineryPlateFinishes[serial]??=hullFinish(hash('Hiryu pressure vessel/'+serial))}

// These workshops are mounted on saddles between the fore gun seats and the
// first freight manifold. Y points out from the hull. Z follows the vessel.
function refineryWorkshopPose(serial,bank){
 const a=bank*Math.PI+.76+(serial%4-1)*.09,normal=[Math.cos(a),Math.sin(a),0];
 return {pos:[normal[0]*101,normal[1]*101,-117],basis:[[normal[1],-normal[0],0],normal,[0,0,1]]};
}
function buildRefineryWorkshop(serial,bank,fine,{mesh,box,tube}){
 const m=mesh(),variant=(serial+bank)%3,deck=17;
 const enamel=['#b17c4e','#b19e73','#879f94','#a2755c','#9b9f96'][(serial*7+bank)%5];
 const graphite='#39474b',steel='#829496',flange='#b5b5a5',brass='#b7854e',insulation='#c4bb9e';
 const strut=(a,b,r=1,c=steel,n=6)=>tube(m,a,b,r,r,c,n);
 const vertical=(x,z,y0,y1,r0,r1,col,n=16)=>tube(m,[x,y0,z],[x,y1,z],r0,r1,col,n);
 const deckEdge=(x,z)=>[x,deck-3,z];
 const roll=(x,y,z,r,side,col)=>{
  // A formed elbow turns the branch down onto its vertical return line.
  const p=a=>[x+side*r*Math.sin(a),y-r*(1-Math.cos(a)),z];
  for(let i=0;i<5;i++)strut(p(i*Math.PI/10),p((i+1)*Math.PI/10),1.35,col,12);
 };
 // The shoulder tapers under the deck, so the fore and aft feet have
 // different lengths. Bracing transfers the load to four shell saddles.
 for(const z of [-35,32]){
  const bottom=z<0?-17:9;
  for(const x of [-16,16]){
   box(m,[x,bottom,z],[10,3.4,11],graphite);
   strut([x,bottom,z],deckEdge(x,z),2.4);
   strut([x,bottom,z],deckEdge(-x,z),1.5);
  }
  strut(deckEdge(-19,z),deckEdge(19,z),2);
 }
 box(m,[0,deck-1.9,0],[40,3.8,80],graphite);
 box(m,[0,deck-.3,0],[39,1.1,79],steel);
 // A walkable heat exchanger skid, with a freestanding fractionation column
 // or a bank of shorter vessels. The pressure caps have rounded shoulders.
 const towers=variant===0?[[0,-16,8,48],[6,12,5,25]]:variant===1?[[-6,-14,6,33],[7,-13,5.3,42],[4,13,5,26]]:[[0,-16,9,31],[-7,12,4.6,32],[6,11,5.4,24]];
 for(const [x,z,rad,height] of towers){
  const top=deck+height;
  vertical(x,z,deck,deck+3,rad+2,rad+2,graphite);
  vertical(x,z,deck+3,deck+8,rad*.72,rad,enamel);
  vertical(x,z,deck+8,top-4,rad,rad,enamel,fine?24:12);
  vertical(x,z,top-4,top-1.4,rad,rad*.82,insulation);
  vertical(x,z,top-1.4,top,rad*.82,rad*.43,insulation);vertical(x,z,top,top+1,rad*.43,rad*.24,flange);
  for(const y of [deck+8,top-6])vertical(x,z,y,y+.9,rad+.6,rad+.6,flange);
  if(!fine)continue;
  // Longitudinal seams, packing collars and the valve spindle are separate
  // pieces, so the body can catch light without flattening the hardware.
  const rake=x>=0?1:-1;
  strut([x,deck+6,z-rad],[x,top-5,z-rad],.42,graphite,8);
  vertical(x,z,deck+12,deck+12.55,rad+.2,rad+.2,'#a99c84',22);
  const valve=[x+rake*(rad+1),deck+9,z+2];
  strut([x+rake*(rad-.5),deck+9,z+2],valve,1.35,steel,10);
  strut(valve,[valve[0]+rake*2,deck+9,z+2],.45,brass,8);
  const linkY=top-9;
  // Relief pipe deliberately joins its nozzle, bends over, and returns
  // through a flanged deck penetration alongside the vessel.
  const out=x>0?1:-1,bend=x+out*(rad+4.2);
  const elbowStart=bend-out*2.8;
  strut([x+out*(rad-.2),linkY,z],[elbowStart,linkY,z],1.35,brass,12);
  roll(elbowStart,linkY,z,2.8,out,brass);
  strut([bend,linkY-2.8,z],[bend,deck,z],1.35,brass,12);
  vertical(bend,z,deck+.1,deck+1.8,2.9,2.9,steel);
  for(const y of [deck+9,linkY-3])vertical(bend,z,y,y+.9,1.9,1.9,flange,10);
  for(let j=0;j<10;j++){const a=Math.PI*2*j/10;vertical(x+Math.cos(a)*(rad+.13),z+Math.sin(a)*(rad+.13),top-5.1,top-4.55,.48,.48,graphite,6)}
 }
 if(!fine)return m;
 // Two narrow grated passages have raised toe boards and handrails.
 for(const x of [-18.3,18.3]){
  box(m,[x,deck+.7,0],[.9,1.4,78],enamel);
  for(const z of [-36,-24,-12,0,12,24,36])strut([x,deck,z],[x,deck+3.5,z],.28,brass,6);
  for(const y of [deck+1.9,deck+3.45])strut([x,y,-38],[x,y,38],.27,brass,6);
  for(let z=-36;z<36;z+=2.4)box(m,[x*.83,deck+.36,z],[3.5,.32,.43],flange);
 }
 // Manway and wheel on the aft end. Bolts circle the gasket, the dog wheels
 // stand on stems, and the hinge weldments tie back into the coaming.
 const hatch=[0,deck+5.3,35.5],axis=[0,0,1],z=hatch[2],y=hatch[1];
 box(m,[0,y,32.7],[19,11.5,7.6],enamel);
 const collar=(dz0,dz1,rad,col,n=22)=>tube(m,[0,y,z+dz0],[0,y,z+dz1],rad,rad,col,n);
 collar(.6,1.5,5.8,graphite);collar(1.5,2.4,5.6,flange);collar(2.4,2.9,4.8,enamel);
 for(let j=0;j<12;j++){const a=j*2*Math.PI/12;strut([5.2*Math.cos(a),y+5.2*Math.sin(a),z+2.33],[5.2*Math.cos(a),y+5.2*Math.sin(a),z+2.78],.34,graphite,6)}
 collar(2.8,4,.48,flange,8);
 for(let j=0;j<12;j++){const a=j*Math.PI/6,b=a+Math.PI/6,P=t=>[2.2*Math.cos(t),y+2.2*Math.sin(t),z+4.1];
  strut(P(a),P(b),.24,brass,6);if(j%4===0)strut([0,y,z+4.1],P(a),.17,brass,5)}
 for(const x of [-8,8]){
  box(m,[x,deck+8.7,z+1.3],[3.2,1.8,1],graphite);
  box(m,[x,deck+8.45,z+2],[2.3,.62,.48],'#ffca80',.78);
 }
 // Fixed ladder from the service deck to its tooling bay.
 for(const x of [-5,5])strut([x,deck-12,-39],[x,deck+2.9,-39],.42,brass);
 for(let h=deck-11;h<deck+1;h+=2)strut([-5,h,-39],[5,h,-39],.35,steel);
 return m;
}

// Metre-scale finish for the pressure skin and exposed workings. Use the
// actual system rays in the shared BRDF. Painted plates, bare fastening
// lands and oxidised streaks have different specular responses.
const refineryFinishGL=`
uniform vec2 refineryFinish;
float foundryHash(vec2 p){
 vec3 h=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
 h+=dot(h,h.yzx+19.19);return fract((h.x+h.y)*h.z);
}
float foundryNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(foundryHash(i),foundryHash(i+vec2(1,0)),f.x),
            mix(foundryHash(i+vec2(0,1)),foundryHash(i+1.),f.x),f.y);
}
float refineryCastShadow(vec3 p,vec3 localRay){
 if(refineryFinish.y==1.)return 1.;
 // World light direction enters in the ship's local frame. Intersect the two
 // real raised decks, using a short penumbra around their 40 by 80 m footprint.
 float shadow=1.;
 for(int i=0;i<2;i++){
  float a=.76+(mod(refineryFinish.x,4.)-1.)*.09+3.141593*float(i);
  vec2 radial=vec2(cos(a),sin(a)),tangent=vec2(radial.y,-radial.x);
  float h=117.1-dot(p.xy,radial),incidence=dot(localRay.xy,radial);
  if(h>.1&&h<38.&&incidence>.03){
   float travel=h/incidence;
   vec2 footprint=vec2(dot(p.xy+localRay.xy*travel,tangent),p.z+localRay.z*travel+117.);
   vec2 edge=abs(footprint)-vec2(20.,40.);
   shadow=min(shadow,mix(.16,1.,smoothstep(-1.3,1.8,max(edge.x,edge.y))));
  }
 }
 return shadow;
}
void refinerySurface(vec3 p,vec3 n,vec3 base,out vec3 surface,out float roughness,out float metallic,out float occlusion,out vec3 dent){
 float serial=refineryFinish.x;
 // Offset the sampling frame per installation but keep it bolted to the
 // object as the pilot or notebook camera turns.
 vec2 s=vec2(serial*7.19+3.,serial*12.83-1.),v=vec2(p.z+.23*p.y,p.x*.61+p.y*.83);
 float broad=foundryNoise(v*.042+s),scale=foundryNoise(v*.185+s.yx);
 float grit=foundryNoise(v*.91+s*.7),grain=foundryNoise(v*2.43-s);
 float bare=0.,seam=0.,film=scale*.54+broad*.46;
 surface=base;
 if(refineryFinish.y<.5){
  // Offset each longitudinal course. Some sheets remain in primer and repairs
  // interrupt the old hazard band. Avoid stamping a texture tile over pipes.
  float rib=cos(atan(p.y,p.x)*20.);
  float a=atan(p.y,p.x),course=floor((a+3.141593)*6.3662);
  float panel=(p.z+foundryHash(vec2(course,serial))*29.)/28.;
  float joint=min(fract(panel),1.-fract(panel))*28.;
  float sheet=foundryHash(vec2(floor(panel),course)+s),shell=step(.72,abs(dot(n,normalize(vec3(p.xy,0.)))));
  seam=shell*max(1.-smoothstep(.1,.55,joint),smoothstep(.995,1.,rib)*.48);
  float band=step(.24,cos(a*2.-.28))*max(1.-smoothstep(12.,16.,abs(p.z+145.+s.x*.13)),1.-smoothstep(6.,8.,abs(p.z-190.+s.y*.08)));
  vec3 enamel=mix(vec3(.64,.29,.13),vec3(.83,.45,.17),sheet);
  vec3 ash=mix(vec3(.39,.44,.43),vec3(.77,.75,.66),sheet);
  vec3 casing=mix(base,mix(ash,enamel,band*.93),shell*(.36+.47*band));
  // Spalled paint collects by seams and on the shoulders. Substrate shows
  // through fine chips in the weathered regions instead of mottling every face.
  bare=smoothstep(.59,.78,film+.2*seam+.14*(grit-.5))*(.24+.76*grit);
  float replacement=step(.925,sheet)*shell;
  surface=mix(casing,vec3(.55,.6,.57),replacement*.63);
  surface=mix(surface,mix(vec3(.18,.15,.12),vec3(.43,.40,.32),grit),bare);
  surface*=mix(.69,1.12,broad)*(.96+.08*grain);
 }else{
  // Dark motor housings are cast. Light flanges are machined. Copper and
  // enamel stay distinct even in the blue-green light of the cloud.
  float bright=smoothstep(.43,.68,max(base.r,base.g));
  float brass=smoothstep(.04,.21,base.r-base.b);
  bare=bright*(.82-.40*brass);
  float streak=foundryNoise(vec2(v.x*.42,v.y*.075)+s.yx);
  float oxidation=smoothstep(.54,.76,film*.56+streak*.32+grit*.12);
  surface=mix(base,mix(vec3(.29,.25,.19),vec3(.32,.40,.37),brass),oxidation*(.33+.22*brass));
  surface*=.73+.44*broad+.11*grit;bare*=1.-oxidation*.62;
 }
 metallic=mix(.22,.73,bare);
 roughness=clamp(.72-.41*bare+.16*(scale-.5)+.11*(grit-.5),.22,.89);
 occlusion=1.-.44*seam;
 dent=vec3(.032*(grit-.5),.021*(grain-.5),.038*(scale-.5));surface*=1.-.30*seam;
}
`;

// Hard attachment at each freight tube. The flange bolt circle is wider than
// the sealing face and ends behind the published mooring plane.
function fitRefineryFlange(m,point,out,tube){
 const lateral=[0,1,0],along=[0,0,1],at=(d,y,z)=>V.add(V.add(point,V.mul(out,d)),V.add(V.mul(lateral,y),V.mul(along,z)));
 const disc=(d,length,rad,col)=>tube(m,at(d,0,0),at(d+length,0,0),rad,rad,col,24);
 disc(-16,1.6,12.7,'#364249');disc(-14.4,1.7,12.4,'#889898');disc(-11.4,1.5,8.6,'#726150');
 for(let n=0;n<12;n++){
  const theta=n*Math.PI/6,y=10.6*Math.cos(theta),z=10.6*Math.sin(theta);
  tube(m,at(-12.8,y,z),at(-11.8,y,z),.74,.74,'#c3bca2',6);
 }
 for(const y of [-7,7]){
  const a=at(-31,y,-13),b=at(-15,y,-9);
  tube(m,a,b,1.5,1.1,'#7e8c86',8);
 }
}
