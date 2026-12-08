'use strict';

// Local X is starboard, Y is height above calm water and Z runs from stern to bow.
// Ink is prelit for the industrial horizon. Optional photoUV entries are pixels
// in its 1040 × 347 design frame, one per vertex on the selected starboard plates.
let copperfieldLaunchGeometry;
function copperfieldLaunchMesh(){
 if(copperfieldLaunchGeometry)return copperfieldLaunchGeometry;
 const points=[],faces=[];
 const vertex=(x,y,z)=>{points.push([x,y,z]);return points.length-1};
 const color=rgb=>'rgb('+rgb.join(',')+')';
 function face(ids,rgb,photo=false){
  const item={ids,ink:color(rgb)};
  if(photo)item.photoUV=ids.map(i=>{
   const [side,height,along]=points[i],x=14.3038+.502*side+.865*along,z=130.3797-.865*side+.502*along;
   return [520+515*x/z,148+515*(8-height)/z];
  });
  faces.push(item);
 }
 const iron=[48,47,43],dark=[37,37,36],trim=[83,68,51],roof=[98,86,71],sole=[65,57,48],brass=[158,127,84];
 // Each section is a closed transverse polygon, counterclockwise from ahead.
 // Slight flare, low bilge and continuous rubbing strakes give the hull a
 // readable end view when the launch turns out of its painted broadside.
 const stations=[
  [0,.40,.97],[.50,.74,.94],[1.67,1.12,.96],[3.34,1.24,.95],
  [5.57,1.26,.94],[7.25,1.17,.95],[8.70,1.02,.99],[10.15,.62,1.02],[11.15,.035,1.08]
 ];
 const hull=stations.map(([z,r,h])=>{
  const path=[[-.98*r,h],[-r,h-.075],[-.98*r,h-.13],[-.96*r,.33],[-.89*r,.035],
   [-.72*r,-.22],[0,-.49],[.72*r,-.22],[.89*r,.035],[.96*r,.33],[.98*r,h-.13],[r,h-.075],[.98*r,h]];
  return path.map(([x,y])=>vertex(x,y,z));
 });
 const plating=[[44,44,40],[63,60,52],[49,48,43],[40,40,37],[37,38,35],[36,37,35],
  [32,34,32],[33,34,32],[35,35,34],[45,45,42],[57,54,48],[47,44,39],sole];
 for(let i=1;i<hull.length;i++){
  const aft=hull[i-1],fore=hull[i];
  for(let j=0;j<aft.length;j++){
   const next=(j+1)%aft.length;
   face([aft[j],aft[next],fore[next],fore[j]],plating[j],j===9&&i>=3&&i<=6);
  }
 }
 face(hull[0].slice().reverse(),dark);face(hull.at(-1),iron);

 // House sections have bevelled corners and a small crown on the roof.
 function house(z1,z2,y,r,h,top,wall,cap,windows){
  const section=z=>[[-r,y],[r,y],[top,h-.055],[top*.74,h],[0,h+.025],[-top*.74,h],[-top,h-.055]]
   .map(([x,v])=>vertex(x,v,z));
  const back=section(z1),front=section(z2);
  face(back.slice().reverse(),wall);face(front,wall);
  for(let i=0;i<back.length;i++){
   const j=(i+1)%back.length;
   if(windows&&(i===1||j===0))continue;
   face([back[i],back[j],front[j],front[i]],i>=2&&i<=5?cap:wall);
  }
  if(!windows)return;
  for(const side of [-1,1]){
   const at=(v,z,recess=0)=>vertex(side*(r+(top-r)*(v-y)/(h-.055-y)-recess),v,z);
   const pane=(lo,hi,start,end,recess=0)=>[at(lo,start,recess),at(hi,start,recess),at(hi,end,recess),at(lo,end,recess)];
   const outward=ids=>side>0?ids:ids.reverse();
   let end=z1;
   for(const [a,b,lo,hi,glow] of windows){
    face(outward(pane(y,h-.055,end,a)),wall);
    face(outward(pane(y,lo,a,b)),wall);
    face(outward(pane(hi,h-.055,a,b)),wall);
    const lip=pane(lo,hi,a,b),glass=pane(lo+.035,hi-.035,a+.045,b-.045,.035);
    for(let k=0;k<4;k++){
     const n=(k+1)%4;face(outward([lip[k],lip[n],glass[n],glass[k]]),k===3?trim:dark);
    }
    // The cap shades the head of the pane. A brighter lower strip catches
    // the glint from across the water at the photographed angle.
    const inside=side>0?glow:glow.map(c=>Math.round(c*.74));
    const stripes=[[lo+.035,lo+.12,.78],[lo+.12,hi-.17,1],[hi-.17,hi-.035,.68]];
    for(const [bottom,head,gain] of stripes){
     face(outward(pane(bottom,head,a+.045,b-.045,.035)),inside.map(c=>Math.round(c*gain)));
    }
    end=b;
   }
   face(outward(pane(y,h-.055,end,z2)),wall);
  }
 }
 function box(x1,x2,y1,y2,z1,z2,wall,top=wall){
  const ring=z=>[[x1,y1],[x2,y1],[x2,y2],[x1,y2]].map(([x,y])=>vertex(x,y,z));
  const a=ring(z1),b=ring(z2);face(a.slice().reverse(),wall);face(b,wall);
  for(let i=0;i<4;i++){const j=(i+1)%4;face([a[i],a[j],b[j],b[i]],i===2?top:wall)}
 }
 const lit=[[162,117,66],[190,140,82],[151,110,65],[183,135,79],[140,103,64],[175,128,77]];
 const cabinWindows=[1.62,2.65,3.77,4.87,6.12,7.02].map((z,i)=>[z,z+.53,1.17,1.78,lit[i]]);
 house(1.31,7.72,.94,.94,2.02,.88,[71,57,43],roof,cabinWindows);
 house(1.18,7.82,1.99,1.04,2.10,.96,trim,[93,84,72]);
 house(5.72,7.33,2.08,.72,3.075,.64,[70,56,41],[108,91,67],[[5.88,7.08,2.35,2.86,[136,103,65]]]);
 house(5.61,7.41,3.045,.77,3.18,.72,trim,[141,115,84]);
 box(-.50,.50,2.40,2.86,7.33,7.355,[108,87,62]);
 // The pale aft canopy is lower than the wheelhouse. Leave the sightline
 // beneath it open rather than treating the light roof as another solid room.
 for(const side of [-1,1])for(const z of [2.46,4.90])box(side*.65-.035,side*.65+.035,2.10,2.58,z,z+.065,iron);
 house(2.27,5.07,2.57,.76,2.68,.68,[93,85,77],[124,115,102]);
 box(-.060,.060,2.13,3.42,5.32,5.44,dark);
 for(const side of [-1,1]){
  const seats=[[.35,.40],[1,.71],[8.03,.98],[9.25,.77],[10.2,.53]];
  for(const [z,x] of seats)box(side*x-.028,side*x+.028,.94,1.23,z,z+.055,iron);
  for(const i of [0,2,3]){
   const section=([z,x])=>[[side*x-.026,1.21],[side*x+.026,1.21],[side*x+.026,1.25],[side*x-.026,1.25]]
    .map(([u,y])=>vertex(u,y,z+.028));
   const a=section(seats[i]),b=section(seats[i+1]);
   face(a.slice().reverse(),iron);face(b,iron);
   for(let k=0;k<4;k++){const j=(k+1)%4;face([a[k],a[j],b[j],b[k]],k===2?trim:iron)}
  }
 }
 box(-.28,.28,1.0,1.19,8.58,9.24,[58,53,44],[87,76,57]);
 // Compact paired deck lamps share the high casing with the painted window
 // row. Their amber faces keep their physical size under a changing heading.
 for(const side of [-1,1])box(side*.76-.045,side*.76+.045,2.11,2.21,7.34,7.44,brass);
 copperfieldLaunchGeometry={points,faces,texture:'art/horizon-industrial.webp'};
 return copperfieldLaunchGeometry;
}
