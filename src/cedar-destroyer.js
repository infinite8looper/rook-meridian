'use strict';

// Authored Meridian hull. Coordinates below use a positive-Z bow and the
// measured proportions of the Cedar destroyer. No source triangles are used.
function buildCedarDestroyer({mesh,box,tube,quad,cap,join}){
 const m=mesh(),armor='#677d79',shadow='#374a52',trim='#b1a285',panel='#82938b',ochre='#b27950',light='#dce3bd';
 // Each station of the pressure hull gives its beam, keel and deck levels.
 function hull(stations,colors,plates=false){
  const rings=stations.map(([z,w,low,high])=>{
   const h=high-low;
   return [[-w*.70,high,z],[w*.70,high,z],[w,high-h*.23,z],[w,low+h*.28,z],
    [w*.66,low,z],[-w*.66,low,z],[-w,low+h*.28,z],[-w,high-h*.23,z]];
  });
  for(let i=1;i<rings.length;i++){
   const a=rings[i-1],b=rings[i],mid=[0,(a[0][1]+b[4][1])/2,(a[0][2]+b[0][2])/2];
   for(let j=0;j<a.length;j++){
    const k=(j+1)%a.length,finish=colors[j]||armor;
    quad(m,a[j],a[k],b[k],b[j],finish,0,mid);
    if(!plates)continue;
    const normal=V.unit(V.sub(V.mix(a[j],a[k],.5),[0,(a[0][1]+a[4][1])/2,a[j][2]]));
    const patch=(u,v,height)=>V.add(V.mix(V.mix(a[j],a[k],u),V.mix(b[j],b[k],u),v),V.mul(normal,height));
    const panelColor=j===4||j===5?'#43565c':j===0?'#98a69b':(i+j)%3?'#73847f':'#617574';
    for(let n=0;n<2;n++){
     const v0=.045+n*.49,v1=v0+.43;
     quad(m,patch(.08,v0,.05),patch(.92,v0,.05),patch(.92,v1,.05),patch(.08,v1,.05),panelColor,0,mid);
     if(j===2||j===6){
      quad(m,patch(.19,v0+.06,.08),patch(.27,v0+.06,.08),patch(.27,v1-.04,.08),patch(.19,v1-.04,.08),trim,0,mid);
      quad(m,patch(.71,v1-.13,.09),patch(.85,v1-.13,.09),patch(.85,v1-.04,.09),patch(.71,v1-.04,.09),shadow,0,mid);
     }
    }
   }
  }
  const inside=[0,(rings[0][0][1]+rings[0][4][1])/2,(stations[0][0]+stations.at(-1)[0])/2];
  cap(m,rings[0],shadow,0,inside);cap(m,rings.at(-1),shadow,0,inside);
 }
 // Extrude a convex panel from its side elevation. The forward scaffold
 // has open bays between its ribs; space through those bays stays navigable.
 function vane(profile,w,face=armor){
  const sides=[-w,w].map(x=>profile.map(([z,y])=>[x,y,z]));
  join(m,sides[0],sides[1],shadow);const inside=sides[0][0].map((_,i)=>sides.flat().reduce((n,p)=>n+p[i],0)/(profile.length*2));
  for(const ring of sides)cap(m,ring,face,0,inside);
 }
 hull([[-16,3.3,-3.5,3.9],[-11,4.7,-4.8,4.4],[-6,5.1,-5.5,4.4],[3,4.9,-5.8,4.5],
  [12,3.2,-4.8,4.5],[19,2.35,-2.6,4.75],[21,1.45,-.4,3.1]],[panel,armor,armor,shadow,shadow,shadow,armor,panel],true);
 // A deep, angled keel forward of the bridge and six broadside emplacements.
 vane([[12.3,2.7],[18.7,3.2],[19.0,-7.7],[16.4,-16.3],[12,-8.2]],1.14);
 vane([[16.4,-16.3],[19.0,-7.7],[24.9,-11.8],[22.1,-18.7],[18.1,-21.8]],1.09);
 vane([[16.4,-16.3],[22.1,-18.7],[16.7,-28.55],[15.0,-22.5],[17.4,-19.2]],.88);
 vane([[24.9,-12.6],[28.8,4.4],[27.1,4.25],[23,-12.1]],.72,panel);
 for(const side of [-1,1]){
  const x=side*1.165;
  for(let i=0;i<6;i++){
   const z=13.4+i*.80,y=-6-i*1.12;
   tube(m,[x,y,z],[x,y-3,z+1.2],.15,.15,shadow,6);
   tube(m,[x+side*.03,y-.15,z],[x+side*.03,y-2.8,z+1.1],.075,.075,trim,6);
  }
  for(const [z,y,w] of [[18.8,-11,2.1],[18.8,-14.4,2.5],[19,-17.6,1.7],[17.5,-21.2,1.2]]){
   box(m,[x,y,z],[.15,.58,w],shadow);
   box(m,[x+side*.11,y+.09,z-.13],[.08,.16,w*.66],ochre);
  }
 }
 // The launch lattice has three separate triangular braces up the prow.
 for(const [z0,y0,z1,y1] of [[17.1,2.2,31.1,4.65],[19.7,1.2,30.2,-2.4],[19.5,-.4,27.7,-10.8]]){
  vane([[z0,y0+1],[z1,y1],[z0+.8,y0-1.3]],.5,trim);
 }
 for(const side of [-1,1])for(const [y,z] of [[1.3,27.15],[-3.85,26.42],[-9.82,24.81]]){
  // The bolted pocket is a structural cheek at the intersection of two ribs.
  box(m,[side*.71,y,z],[.17,1.75,2.2],shadow,0,-side*.19);
 }
 // Faceted reactor drum, aft service deck and three vertically stacked drives.
 hull([[-33,2.5,-1.8,6.3],[-30.5,4.6,-4.5,8.2],[-25.5,5.92,-6.4,10.32],
  [-22.7,5.7,-7.05,10.08],[-18,5,-5.9,8.4],[-14.4,3.45,-3.2,6.1],[-12.8,2.65,-1,4.8]],
  [panel,armor,'#657b74',shadow,shadow,shadow,armor,panel],true);
 for(const [y,end] of [[6.4,-40.72],[2.6,-41.08],[-1.25,-40.72]]){
  tube(m,[0,y,-31.2],[0,y,end+1.2],2.57,2.1,armor,10);
  tube(m,[0,y,end+2.2],[0,y,end+1.55],2.25,2.24,trim,10);
  tube(m,[0,y,end+1.2],[0,y,end],2.1,1.68,shadow,10);
  tube(m,[0,y,end-.015],[0,y,end-.025],1.28,1.28,'#a9643b',12,.24);
  tube(m,[0,y,end-.033],[0,y,end-.044],.73,.72,'#ffc27c',12,.72);
 }
 for(const side of [-1,1]){
  // Midships escape pods, service stripe and three lighted bridge bays.
  for(let i=0;i<6;i++){
   const z=-8+i*2.8,x=side*(z>3?4.68-(z-3)*.16:4.97);
   box(m,[x,.4,z],[.13,1.53,2.27],shadow);
   box(m,[x+side*.09,.70,z],[.08,.27,1.51],i===2?ochre:panel);
   box(m,[x+side*.10,.10,z+.48],[.09,.15,.48],light,.38);
  }
  for(let i=0;i<3;i++)tube(m,[side*(3.4+i*.45),3.2,-26.2],[side*(3.4+i*.45),3,-30.7],.15,.18,trim,8);
  box(m,[side*2.45,-5.47,-.65],[2.05,.38,2.35],armor);
  box(m,[side*3.36,4.27,-7.02],[2.1,.22,2.55],armor);
 }
 hull([[-4.2,3.3,4.26,5.35],[-2.3,3.65,4.3,6.55],[3.5,3.1,4.3,6.98],[7.3,1.7,4.3,5.6]],
  [panel,shadow,'#394d55',panel,armor,armor,'#394d55',shadow]);
 for(const side of [-1,1])for(let i=0;i<7;i++){
  const z=-1.9+i*.78,x=side*(3.62-i*.074);
  box(m,[x,5.62,z],[.17,.39,.51],i===3?shadow:light,i===3?0:.4);
 }
 for(const z of [-.5,1.4,3.3])box(m,[0,6.72,z],[2.6,.28,.28],trim);
 for(let i=0;i<m.p.length;i++)m.p[i]/=18;
 return m;
}
function isCedarDestroyer(e){return e?.cedarDefense&&e.expeditionRole==='escortCruiser'}

const finchMainGun={...cedarMainGun,name:'Crown Finch main turret'};
const finchDeckGun={...cedarMainGun,name:'Crown Finch deck turret',meshKind:'photon'};
const finchBowGun={...cedarMainGun,name:'Crown Finch bow turret',meshKind:'plasma'};
cedarGunLayouts.escortCruiser={bounds:[[-5.920,-28.558,-31.128],[5.920,10.320,41.087]],size:.026,mounts:[
 ['k101',finchMainGun,[-2.479,-5.675,.611],[0,-1,0],[-1,0,0],[-80,80]],
 ['k102',finchMainGun,[2.517,-5.675,.611],[0,-1,0],[1,0,0],[-80,80]],
 ['k201',finchDeckGun,[.006,4.799,-17.62],[0,1,0],[0,0,-1],[-160,160]],
 ['k202',finchDeckGun,[3.356,4.379,7.025],[0,1,0],[1,0,0],[-80,70]],
 ['k203',finchDeckGun,[-3.348,4.379,7.025],[0,1,0],[-1,0,0],[-80,70]],
 ['k204',finchDeckGun,[.006,10.122,23.884],[0,.988,.156],[0,.156,-.988],[-360,360]],
 ['k205',finchDeckGun,[.006,-6.901,24.065],[0,-.988,.156],[0,.156,.988],[-170,170]],
 ['k401',finchBowGun,[-.753,1.259,-27.223],[-.982,0,-.191],[.191,0,-.982],[-135,45]],
 ['k402',finchBowGun,[.751,1.259,-27.223],[.982,0,-.191],[-.191,0,-.982],[-45,135]],
 ['k403',finchBowGun,[-.753,-3.853,-26.443],[-.982,0,-.191],[.191,0,-.982],[-45,45]],
 ['k404',finchBowGun,[.751,-3.853,-26.443],[.982,0,-.191],[-.191,0,-.982],[-45,45]],
 ['k405',finchBowGun,[-.718,-9.811,-24.806],[-.982,0,-.191],[.191,0,-.982],[-45,135]],
 ['k406',finchBowGun,[.717,-9.811,-24.806],[.982,0,-.191],[-.191,0,-.982],[-135,45]]
].map(([key,spec,origin,up,forward,yaw])=>({key,label:key.slice(0,2).toUpperCase()+'-'+key.slice(2),spec,origin,up,forward,yaw,turret:true}))};
