'use strict';

// Authored Meridian hull. Coordinates below use a positive-Z bow and the
// measured proportions of the Cedar destroyer. No source triangles are used.
function buildCedarDestroyer({mesh,box,tube,quad,cap,join}){
 const m=mesh(),armor='#677d79',shadow='#374a52',trim='#b1a285',panel='#82938b',ochre='#b27950',light='#dce3bd';
 // Selected service faces use the existing painted steel, brass and slotted
 // grille panels; the remaining alloy carries the standard ship relief.
 m.surfaceAtlas='art/deck-bay-materials.webp';m.materialScale=2.6;
 const plates={hatch:[.275,.085,.487,.466],vents:[.013,.53,.065,.965],bolts:[.266,.52,.489,.735]};
 function panelFace(points,color,inside,tile){
  const first=m.p.length;
  quad(m,...points,color,0,inside);
  if(!tile)return;
  const [u,v,r,b]=plates[tile],uv=[[u,v],[r,v],[r,b],[u,b]];
  mapSurfaceTriangles(m,first,m.p.length,(x,y,z)=>uv[points.findIndex(p=>p[0]===x&&p[1]===y&&p[2]===z)]);
 }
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
    if(!plates){quad(m,a[j],a[k],b[k],b[j],finish,0,mid);continue}
    const normal=V.unit(V.sub(V.mix(a[j],a[k],.5),[0,(a[0][1]+a[4][1])/2,a[j][2]]));
    const patch=(u,v,height)=>V.add(V.mix(V.mix(a[j],a[k],u),V.mix(b[j],b[k],u),v),V.mul(normal,height));
    const panelColor=j===4||j===5?'#43565c':j===0?'#98a69b':(i+j)%3?'#73847f':'#617574';
    for(let n=0;n<2;n++){
     const v0=.045+n*.49,v1=v0+.43;
     // Keep the dorsal armor flush beneath the upper gun's turntable.
     const height=j===0?.045:.16;
     const rim=[patch(.06,v0,height*.6),patch(.94,v0,height*.6),patch(.94,v1,height*.6),patch(.06,v1,height*.6)];
     const top=[patch(.09,v0+.012,height),patch(.91,v0+.012,height),patch(.91,v1-.012,height),patch(.09,v1-.012,height)];
     // Skin each panel bay up to its lip. A full plate behind the lid
     // would occupy the recess and obscure the inlay in a sorted drawing.
     const boundary=[patch(0,n/2,0),patch(1,n/2,0),patch(1,(n+1)/2,0),patch(0,(n+1)/2,0)];
     for(let t=0;t<4;t++){const next=(t+1)%4;quad(m,boundary[t],boundary[next],rim[next],rim[t],finish,0,mid)}
     join(m,rim,top,shadow);
     const flank=j===2||j===6;
     const tile=flank&&(i+n)%3===0?'hatch':flank&&(i+n)%3===1?'bolts':null;
     panelFace(top,panelColor,mid,tile);
     if(j===2||j===6){
      quad(m,patch(.19,v0+.06,.18),patch(.27,v0+.06,.18),patch(.27,v1-.04,.18),patch(.19,v1-.04,.18),trim,0,mid);
      quad(m,patch(.71,v1-.13,.19),patch(.85,v1-.13,.19),patch(.85,v1-.04,.19),patch(.71,v1-.04,.19),shadow,0,mid);
     }
    }
   }
  }
  const inside=[0,(rings[0][0][1]+rings[0][4][1])/2,(stations[0][0]+stations.at(-1)[0])/2];
  cap(m,rings[0],shadow,0,inside);cap(m,rings.at(-1),shadow,0,inside);
 }
 const keelCovers=[
  [1.14,[[12.6,1.8],[18.3,2.4],[18.6,-2.2],[12.4,-3]],'hatch'],
  [1.14,[[12.45,-3.35],[18.55,-2.6],[18.7,-6.5],[12.3,-7.7]],null],
  [1.14,[[12.6,-8],[18.5,-6.9],[17.55,-11.2],[14.35,-12.45]],'vents'],
  [1.09,[[18.95,-8.6],[23.55,-11.75],[21.75,-14],[17.8,-12.2]],null],
  [1.09,[[17.5,-12.7],[21.8,-14.35],[20.3,-17.5],[16.9,-15.9]],'bolts'],
  [.90,[[17.8,-19.1],[20.8,-19.9],[18.1,-24.1],[16.4,-22.5]],null],
  [.90,[[16.35,-22.8],[17.95,-24.55],[16.78,-27.45],[15.7,-24.05]],null]
 ];
 // Extrude a convex panel from its side elevation. The forward scaffold
 // has open bays between its ribs; space through those bays stays navigable.
 function vane(profile,w,face=armor){
  const sides=[-w,w].map(x=>profile.map(([z,y])=>[x,y,z]));
  join(m,sides[0],sides[1],shadow);const inside=sides[0][0].map((_,i)=>sides.flat().reduce((n,p)=>n+p[i],0)/(profile.length*2));
  for(const ring of sides){
   // Remove each access opening from the sheet before fitting the cover.
   // Each surviving piece is convex and can be capped directly.
   let pieces=Array.from({length:ring.length-2},(_,i)=>[ring[0],ring[i+1],ring[i+2]]);
   for(const [width,outline] of keelCovers)if(Math.abs(width-w)<.025){
    const outside=[];
    for(let polygon of pieces){
     for(let i=0;i<outline.length&&polygon.length;i++){
      const [az,ay]=outline[i],[bz,by]=outline[(i+1)%outline.length];
      const value=p=>(p[2]-az)*(by-ay)-(p[1]-ay)*(bz-az);
      const keep=[],rest=[];
      for(let j=0;j<polygon.length;j++){
       const a=polygon[j],b=polygon[(j+1)%polygon.length],da=value(a),db=value(b);
       if(da>=0)keep.push(a);if(da<=0)rest.push(a);
       if(da*db<0){const p=V.mix(a,b,da/(da-db));keep.push(p);rest.push(p)}
      }
      if(rest.length>=3)outside.push(rest);
      polygon=keep;
     }
    }
    pieces=outside;
   }
   for(const piece of pieces)cap(m,piece,face,0,inside);
  }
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
 // The hanging keel is made from three weldments of different thickness.
 // Beveled lips stand proud of the carrier skin and shade the inset covers.
 for(const side of [-1,1]){
  for(const [width,outline,tile] of keelCovers){
   const inside=[0,outline[0][1],outline[0][0]],cy=outline.reduce((a,p)=>a+p[1],0)/4,cz=outline.reduce((a,p)=>a+p[0],0)/4;
   const ring=(fraction,depth)=>outline.map(([z,y])=>[side*(width+depth),cy+(y-cy)*fraction,cz+(z-cz)*fraction]);
   const edge=ring(1,.035),bevel=ring(.95,.17),opening=ring(.85,.16),floor=ring(.82,.085);
   join(m,ring(1,0),edge,shadow);join(m,edge,bevel,shadow);
   for(let i=0;i<4;i++){const j=(i+1)%4;quad(m,bevel[i],bevel[j],opening[j],opening[i],i%2?trim:panel,0,inside);
    quad(m,opening[i],opening[j],floor[j],floor[i],shadow,0,inside)}
   panelFace(floor,outline[0][1]<-15?'#60716f':'#788e85',inside,tile);
   for(const [z,y] of outline){
    const pos=[side*(width+.16),cy+.90*(y-cy),cz+.90*(z-cz)];
    tube(m,pos,V.add(pos,[side*.075,0,0]),.085,.068,trim,6);
   }
  }
  // Paired hydraulic lines follow the keel joint with clamps at each bend.
  for(const dz of [-.19,.19]){
   const rail=[[1.35,-2.8,17.95],[1.35,-6.65,18.4],[1.28,-11.4,17.2],
    [1.27,-15.65,16.15],[1.22,-18.2,17.75],[1.10,-22.0,16.35]];
   const points=rail.map(([x,y,z])=>[side*x,y,z+dz]);
   for(let i=1;i<points.length;i++)tube(m,points[i-1],points[i],.105,.105,dz<0?'#8f7560':'#a6aaa0',7);
   for(const [x,y,z] of points.slice(1,-1))box(m,[x+side*.025,y,z],[.28,.24,.32],shadow);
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
  tube(m,[0,y,-31.2],[0,y,end+1.45],2.57,2.14,armor,14);
  const ring=(z,rx,ry)=>Array.from({length:16},(_,i)=>{const a=i*Math.PI/8;return [rx*Math.cos(a),y+ry*Math.sin(a),z]});
  // Coolant bands age from steel to bronze and blue-black at the lip.
  for(const [z,r0,r1,c] of [[4.15,2.42,2.44,shadow],[3.64,2.42,2.40,'#8b7e6c'],[3.10,2.36,2.35,'#827166'],
   [2.56,2.32,2.29,'#655c64'],[1.99,2.26,2.23,'#484b56']])
   tube(m,[0,y,end+z],[0,y,end+z-.18],r0,r1,c,14);
  const neck=ring(end+1.65,2.18,1.94),lip=ring(end,1.97,1.7),mouth=ring(end+.055,1.70,1.46);
  const inner=ring(end+1.18,1.18,.98),throat=ring(end+1.5,.72,.62);
  for(let i=0;i<16;i++){
   const j=(i+1)%16,center=[0,y,end+.8];
   quad(m,neck[i],neck[j],lip[j],lip[i],['#745c50','#625a5c','#665655','#916c53'][i%4],0,center);
   quad(m,lip[i],lip[j],mouth[j],mouth[i],i%2?'#9e8970':'#756c64',0,center);
   const outside=[2.4*Math.cos((i+.5)*Math.PI/8),y+2.3*Math.sin((i+.5)*Math.PI/8),end+.6];
   quad(m,mouth[i],mouth[j],inner[j],inner[i],i%2?'#794d3b':'#483d42',0,outside);
   quad(m,inner[i],inner[j],throat[j],throat[i],'#c27c49',.32,outside);
   if(i%2===0)tube(m,neck[i],lip[i],.10,.055,'#b09a7a',5);
  }
  cap(m,throat,'#efab6b',.85,[0,y,end+2]);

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
 // A shallow service trench links the drive manifolds to the reactor.
 for(const side of [-1,1]){
  const rails=[[5.54,2.3,-26.6],[5.58,2.3,-25.15],[5.56,.45,-23.6],[5.48,.45,-21.9],[5.24,1.3,-19.3]];
  for(const dy of [-.19,.19]){
   const path=rails.map(([x,y,z])=>[side*(x+.31),y+dy,z]);
   for(let i=1;i<path.length;i++)tube(m,path[i-1],path[i],.11,.11,dy>0?'#bd9a78':'#868b89',7);
   for(const [x,y,z] of path.slice(1,-1))box(m,[x,y,z],[.30,.32,.27],shadow);
  }
  for(const [x,y,z] of [[3.45,4.4,-9.1],[1.13,-15.6,18.3],[3.5,6.8,-30.8]]){
   const pos=[side*x,y,z];box(m,pos,[.37,.30,.46],shadow);
   tube(m,pos,V.add(pos,[side*.32,0,0]),.155,.115,side>0?'#a5c5a4':'#be7262',8,.52);
  }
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
