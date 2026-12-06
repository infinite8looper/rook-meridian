'use strict';

const rift41Point=pos=>nativeWreckPoint('Omega-41',pos);
function chartedRift41(){return p.system==='Omega-41'&&!!p.rift41FieldSurvey&&chartedOuterWrecks()}
const rift41Star={neutronStar:true,name:'Stellar Grave',pos:rift41Point([50,0,262]),radius:800,color:'#ffdea0',
 lethalCenter:rift41Point([98,0,187]),lethalRadius:7000,atmosphere:7000,damage:1000,edge:.2};
const rift41Cut=([x,z,r])=>({pos:rift41Point([x,0,z]),r});
const rift41Shelters=[[10747,6054,800],[-7593,14207,500]].map(rift41Cut);
const rift41Cuts=[...rift41Shelters,...[[98,187,7000],[7242,-14193,8000],[-14033,-8740,8000],
 [17052,-4616,500],[-3714,-16721,500],[-17091,1237,500],[10809,13873,500],
 [-9823,29149,600],[-27050,11894,600]].map(rift41Cut)];
const rift41Fragments={field:'Stellar Grave fragments',pos:rift41Point([308,0,236]),radius:100000,
 rock:'ore',mobile:[10,150,10,2],
 excluded:(pos,r)=>rift41Cuts.some(cut=>dist(pos,cut.pos)<cut.r+r)};
nativeWreckCharts['Omega-41'].rockFields={chart:chartedRift41,fields:[rift41Fragments]};
nativeWreckCharts['Omega-41'].place=(restore,arrival)=>{
 if(!p.rift41FieldSurvey&&(p.mission||p.port===sys().planet||restore&&p.loc&&!p.port&&!arrival))return;
 p.rift41FieldSurvey=1;
 world=world.filter(e=>e.kind!=='planet'&&(e.kind!=='rock'||!/^Asteroid \d+$/.test(e.name)));
 add('planet',rift41Star.name,rift41Star.pos.slice(),{neutronStar:true,vesselClass:'Neutron star',uninhabited:true,
  r:rift41Star.radius,scale:rift41Star.radius,avoidRadius:rift41Star.lethalRadius+100,texture:'volcanic',spin:0});
 placeRift41Lookouts();
};
function placeRift41Radiation(){
 hazardZones=hazardZones.filter(z=>z.name!=='Stellar Grave');
 hazardZones.push({name:'Stellar Grave fragments',kind:'radiation',pos:rift41Fragments.pos,r:rift41Fragments.radius,
  dose:.6,exclusions:rift41Shelters});
 for(const cut of rift41Shelters)hazardZones.push({...cut,name:'Berth shielding',kind:'radiation',dose:.0012});
}

// The zone and the star have different centres. Use kilometres in the mesh
// so the same shaped volume can be inspected in the notebook.
const rift41RingOffset=[-50,0,-262],rift41RingPole=V.basis(0,-Math.PI/6);
const rift41Paint={};
for(const kind of ['neutron','accretion']){
 const path='art/worlds/generated/rift41/'+kind;
 worldMaps.set(path,{identity:'Stellar Grave',kind,weather:false,width:1024,height:kind==='neutron'?512:256});
 rift41Paint[kind]=path;
}
function rift41RingMesh(first,end,segments){
 const mesh={p:[],c:[],n:[],e:[],uv:[],surfaceAtlas:rift41Paint.accretion},radial=8;
 function vertex(i,j,side){
  const t=i*2*Math.PI/segments,u=j/radial,r=3+2*u;
  const density=Math.sin(Math.PI*u),height=.25*density*side;
  const filament=.5+.5*Math.sin(4*t+10*u+1.3*Math.sin(3*t-14*u));
  mesh.p.push(r*Math.cos(t),height,r*Math.sin(t));mesh.n.push(0,side,0);
  mesh.c.push(.72+.28*filament,.26+.48*filament,.13+.28*filament);
  mesh.e.push(.8*density*(.36+.64*filament));
  mesh.uv.push(i/segments,u);
 }
 for(let i=first;i<end;i++)for(let j=0;j<radial;j++)for(const side of [-1,1]){
  for(const [di,dj] of [[0,0],[1,1],[0,1],[0,0],[1,0],[1,1]])vertex(i+di,j+dj,side);
 }
 return mesh;
}
function rift41Crust(){
 const mesh=sphereMesh(72,44);
 mesh.surfaceAtlas=rift41Paint.neutron;mesh.uv=[];
 for(let i=0;i<72;i++)for(let j=0;j<44;j++){
  for(const [di,dj] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])mesh.uv.push((i+di)/72,1-(j+dj)/44);
 }
 for(let i=0;i<mesh.p.length;i+=3){
  const [x,y,z]=mesh.p.slice(i,i+3),fold=Math.sin(9*x+3*Math.sin(4*z-y))*Math.cos(8*y+3*z);
  const bright=.5+.5*fold;
  mesh.c[i]=.98;mesh.c[i+1]=.84+.10*bright;mesh.c[i+2]=.68+.09*bright;
 }
 return mesh;
}
function drawRift41Star(r,pos,radius,t){
 const scale=radius/800,center=V.add(pos,V.mul(rift41RingOffset,scale));
 const local=V.basis(t*.024),basis=local.map(axis=>mountToWorld(axis,[0,0,0],rift41RingPole,1));
 r.mesh('rift41-neutron-crust',rift41Crust,pos,radius,V.basis(t*.02,t*.02-Math.PI/6,t*.02),28);
 const segments=64,step=r.gl?segments:4;
 for(let first=0;first<segments;first+=step){
  const a=(first+step*.5)*2*Math.PI/segments;
  const midpoint=mountToWorld([4*Math.cos(a),0,4*Math.sin(a)],center,basis,1000*scale);
  r.mesh('rift41-gravity-ring-'+first+'-'+step,()=>rift41RingMesh(first,first+step,segments),center,
   1000*scale,basis,29,'#ffffff',null,null,null,midpoint);
 }
}
