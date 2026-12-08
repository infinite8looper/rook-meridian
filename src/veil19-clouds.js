'use strict';

const veil19Point=pos=>nativeWreckPoint('Sigma-19',pos);
const veil19Clouds=[
 {name:'Hiryu Cloud',music:'hiryuCloud',center:[-23162,0,-1942],axes:[15000,15000,30000],
  color:'#2864c8',sun:[.5,2],far:2500,dust:150,bitRadius:8000,slices:5,bits:[5,12],exterior:[110,140,190],shellTint:[200,200,255],shellScale:1.1,
  count:20,radius:150,puffs:[[70,190,200],[80,140,255]],background:[60,100,85],gap:5,duration:.75,
  pockets:[{center:[-16412,0,2601],r:4000,far:9000},{center:[-30957,0,-18238],r:2000}]},
 {name:'Donryu Cloud',music:'donryuCloud',center:[5711,0,-26948],axes:[13000,10000,13000],
  color:'#1e5050',sun:[.25,1.5],far:1400,dust:50,bitRadius:6000,slices:3,bits:[5,9],exterior:[100,200,230],shellTint:[100,150,150],shellScale:1,
  count:30,radius:100,puffs:[[70,70,70],[80,120,140]],background:[0,50,40],gap:2,duration:.5,
  pockets:[{center:[5926,0,-31467],r:7000,far:19500}],dose:.96}
];
function chartedVeil19Clouds(){return p.system==='Sigma-19'&&!!p.veil19CloudSurvey}
nativeWreckCharts['Sigma-19'].place=(restore,arrival)=>{
 if(!restore||p.port||arrival)delete p.gikkaLoose;
 if(!p.mission&&(!restore||!p.loc||p.port||arrival)){p.veil19CloudSurvey=1;p.gikkaFieldSurvey=1;p.gikkaPatrolSurvey=2}
 if(chartedVeil19Clouds())placeVeil19Landmarks(restore,arrival);
};
function veil19RegionAt(pos){
 for(const c of veil19Clouds){
  const d=V.sub(pos,veil19Point(c.center));
  if(Math.hypot(d[0]/c.axes[0],d[1]/c.axes[1],d[2]/c.axes[2])<1)return c.music;
 }
 return inGikkaField(pos)?'gikkaDust':null;
}
// The camera enters the optical field over one fog span measured radially from
// the ellipsoid surface. The separate physical zones have no edge fraction.
function veil19Immersion(c,x,y,z,norm){
 if(!norm)return 1;
 return clamp(Math.hypot(x,y,z)*(1/norm-1)/c.far,0,1);
}
function veil19CloudAmbient(pos,baseAmbient){
 for(const c of veil19Clouds){
  const [x,y,z]=V.sub(pos,veil19Point(c.center)),n=Math.hypot(x/c.axes[0],y/c.axes[1],z/c.axes[2]);
  if(n<1)return V.mix(baseAmbient,[40/255,80/255,65/255],veil19Immersion(c,x,y,z,n));
 }
 return baseAmbient;
}
function veil19ExteriorBanks(c,center){
 const banks=[],rand=seeded(c.name+' bank'),mid=(c.slices-1)/2;
 function append(axis){
  const normal=V.unit(axis),surface=1/Math.hypot(...axis.map((v,i)=>v/c.axes[i]));
  const side=Math.abs(axis[1])===1?[1,0,0]:V.unit(V.cross([0,1,0],axis));
  banks.push({center:V.add(center,V.mul(axis,surface-.25*c.bitRadius)),outward:normal,up:V.cross(normal,side),
   radius:c.bitRadius*(.8+.4*rand()),variant:Math.floor(rand()*4),roll:(rand()-.5)*.9,flip:rand()<.5?-1:1,drift:0,phase:0});
 }
 for(let layer=0;layer<c.slices;layer++){
  const weight=1-Math.abs(layer-mid)/mid,bits=Math.round(c.bits[0]+(c.bits[1]-c.bits[0])*weight);
  const y=(2*(layer+1)/(c.slices+1)-1)*.5,horizontal=Math.sqrt(1-y*y);
  for(let i=0;i<bits;i++){
   const angle=(2*i+(layer>mid?1:0))*Math.PI/bits;
   append([Math.cos(angle)*horizontal,y,Math.sin(angle)*horizontal]);
  }
 }
 append([0,1,0]);append([0,-1,0]);return banks;
}
for(const [i,c] of veil19Clouds.entries()){
 // Equal-volume periodic neighbourhood for the 400-m sphere of travelling puffs.
 shelfProfiles.set(c.name,{seed:c.name,tile:Math.cbrt(4*Math.PI/3)*400,count:c.count,radius:c.radius,
  depths:[200,312.5],band:[150,225,400],offset:i*.53,tint:c.puffs[0].map(n=>n/255),tintB:c.puffs[1].map(n=>n/255),
  background:c.background.map(n=>n/255),puffColor:[1,55/255,55/255]});
}
function placeVeil19Clouds(){
 hazardZones=hazardZones.filter(z=>z.name!=='Amber Reaches');
 for(const c of veil19Clouds){
  const bounds={name:c.name,pos:veil19Point(c.center),axes:c.axes,r:Math.max(...c.axes),cos:1,sin:0,veil19:c};
  const pockets=c.pockets.map(q=>({pos:veil19Point(q.center),r:q.r,edge:.2,visibility:q.far??c.far,shell:!!q.far}));
  hazardZones.push({...bounds,kind:'nebula',color:c.color,visibility:c.far,opticalOnly:true,cloudScatter:true,pockets,
   banks:veil19ExteriorBanks(c,bounds.pos),bankArt:'veil19-cloud/'+c.music+'/'},
   {...bounds,kind:'sensor interference',loss:.5,hiddenChart:true});
  if(c.dose)hazardZones.push({...bounds,kind:'radiation',dose:c.dose,sourceDamage:80,patrolDose:'gikka',hiddenChart:true});
 }
}
function veil19Weather(zone,pos,depth){
 const c=zone.veil19,profile=shelfProfiles.get(c.name);
 const t=worldClock+profile.offset;
 let immersion=0,far=c.far,pocket=null;
 for(const q of zone.pockets){
  const f=clamp((1-dist(pos,q.pos)/q.r)/q.edge,0,1);
  if(f>immersion){immersion=f;pocket=q;far=c.far+f*(q.visibility-c.far)}
 }
 const strength=depth*(1-immersion);
 const shell=pocket?.shell&&immersion>.2?{cloud:c,pocket,opacity:.5*clamp((immersion-.2)*1.25,0,1)}:null;
 return {far,shell,weather:{key:c.name,axis:[0,1,0],power:0,strength,drift:2*worldClock%profile.tile,
  background:.35*depth*shelfPulse(t,c.gap+c.duration,c.duration),
  puff:strength*shelfPulse(t,20.5,.5),dustCount:c.dust}};
}
// Tint the project's own cloud silhouettes with each surveyed exterior palette.
const veil19ExteriorImages=new Map();
function veil19ExteriorImage(path){
 if(veil19ExteriorImages.has(path))return veil19ExteriorImages.get(path);
 const [,region,shape]=path.split('/'),cloud=veil19Clouds.find(c=>c.music===region);
 if(region==='star'){const image=veil19StarImage(shape);veil19ExteriorImages.set(path,image);return image}
 const shell=shape.startsWith('shell-'),variant=shell?shape.slice(6):shape;
 const image=Art.image('art/aster-cloud-'+variant+'.webp');if(!image||!cloud)return null;
 const color=shell?cloud.shellTint:cloud.exterior;
 const tile=document.createElement('canvas');tile.width=image.width;tile.height=image.height;
 const g=tile.getContext('2d');g.drawImage(image,0,0);
 const rgba=g.getImageData(0,0,tile.width,tile.height),data=rgba.data;
 for(let i=0;i<data.length;i+=4){const l=(.26*data[i]+.54*data[i+1]+.2*data[i+2])/154;
  for(let j=0;j<3;j++)data[i+j]=color[j]*l;
 }
 g.putImageData(rgba,0,0);veil19ExteriorImages.set(path,tile);return tile;
}

// stararch.ini gives the glow descriptor its own optical radius and colors.
// The solar collision radius belongs to the physical sphere.
const veil19StarOptics=[
 {radius:1000,halo:6,inner:[.65,.6,1],outer:[0,0,1],center:[.6,.7,1]},
 {radius:2000,halo:5,inner:[0,1,1],outer:[0,.3,.8],center:[1,1,.7]}
];
function drawVeil19Burnthrough(r,camera){
 const field=r.fog?.veil19Sun;if(!field)return;
 const alpha=field.depth*field.intensity;
 for(const [i,star] of veil19Suns.entries()){
  const delta=V.sub(star.pos,camera.eye),distance=V.len(delta);
  // Present the angular sprite immediately ahead of its opaque sphere. Closer
  // moons, station geometry and the cockpit still cover the star.
  if(distance<=star.radius)continue;
  const q=1-(star.radius+1)/distance,pos=V.add(camera.eye,V.mul(delta,q)),optics=veil19StarOptics[i];
  const width=2*optics.radius*field.scale*q;
  r.card('veil19-cloud/star/'+i+'-halo',pos,width*optics.halo,0,1,alpha,'lighter');
  r.card('veil19-cloud/star/'+i+'-center',pos,width*2,0,1,alpha*alpha,'lighter');
 }
}
function veil19StarImage(shape){
 const [i,layer]=shape.split('-'),optics=veil19StarOptics[i],halo=layer==='halo';
 const canvas=document.createElement('canvas'),n=256;canvas.width=canvas.height=n;
 const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(n,n);
 for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k+=4){
  const u=(2*x+1)/n-1,v=(2*y+1)/n-1,r=Math.hypot(u,v);
  if(r>=1)continue;
  const radial=clamp(r,0,1),inner=halo?optics.inner:[1,1,1],outer=halo?optics.outer:optics.center;
  const falloff=halo?Math.exp(-5*r)+.055*Math.exp(-(((r-.39)/.095)**2)):
   Math.exp(-6*r)+.18*Math.exp(-14*Math.min(Math.abs(u),Math.abs(v)))*(1-r)**4;
  for(let j=0;j<3;j++)pixels.data[k+j]=255*(inner[j]+(outer[j]-inner[j])*radial);
  pixels.data[k+3]=255*falloff*(1-smoothStep(clamp((r-.78)/.22,0,1)));
 }
 ctx.putImageData(pixels,0,0);return canvas;
}
function drawVeil19CloudChart(g,coord,metric,zone,label){
 const [x,y]=coord(zone),rx=zone.axes[0]*metric,rz=zone.axes[2]*metric;
 g.save();g.strokeStyle=zone.color+'cc';g.fillStyle=zone.color+'44';g.setLineDash([4,4]);
 g.beginPath();g.ellipse(x,y,rx,rz,0,0,Math.PI*2);g.stroke();g.clip();
 g.beginPath();g.ellipse(x,y,rx,rz,0,0,Math.PI*2);
 for(const pocket of zone.pockets){const [a,b]=coord(pocket),r=pocket.r*metric;g.moveTo(a+r,b);g.arc(a,b,r,0,2*Math.PI)}
 g.fill('evenodd');g.setLineDash([2,3]);
 for(const pocket of zone.pockets){const [a,b]=coord(pocket);g.beginPath();g.arc(a,b,pocket.r*metric,0,2*Math.PI);g.stroke()}
 g.restore();label(zone.name,x-rx,y-rz);
}


// The two charted exclusion models use inward-facing textured surfaces. An
// authored four-shape shell sits at the measured radius in each direction.
const veil19ShellDirections=Array.from({length:36},(_,i)=>{
 const y=1-2*(i+.5)/36,h=Math.sqrt(1-y*y),a=i*2.39996323;
 return [Math.cos(a)*h,y,Math.sin(a)*h];
});
function drawVeil19Clearing(r,camera){
 const shell=r.fog?.veil19Shell;if(!shell)return;
 const {cloud,pocket,opacity}=shell,radius=pocket.r*cloud.shellScale;
 for(const [i,axis] of veil19ShellDirections.entries()){
  const pos=V.add(pocket.pos,V.mul(axis,radius)),ray=V.sub(pos,camera.eye);
  if(V.dot(ray,camera.basis[2])<-.4*radius)continue;
  const side=V.unit(V.cross([0,1,0],axis)),up=V.cross(axis,side);
  r.card('veil19-cloud/'+cloud.music+'/shell-'+(i%4),pos,.82*radius,i*.19,i%3?1:-1,opacity,false,[side,up]);
 }
}
