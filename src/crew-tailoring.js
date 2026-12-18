// The two fitted uniforms share a rig. Distances describe skin, local
// changes to the wearer's build, then clearance for each layer in mm.
// All copies of a skin vertex share its normal even at a UV seam.
// Refit the bind normals after local cheek, eyelid and smile morphs.
function fitBoothNormals(m){
 const n=hearthHeadVertices.length/8;
 const merged=new Map(),ids=new Uint16Array(n),accum=new Float32Array(n*3);
 for(let i=0;i<n;i++){
   const offset=i*8,v=hearthHeadVertices;
   const key=(v[offset]*10000+v[offset+1])*10000+v[offset+2];
   if(!merged.has(key))merged.set(key,i);
   ids[i]=merged.get(key);
 }
 const p=m.p;
 for(let i=0;i<hearthHeadFaces.length;i+=3){
   const j=i*3;
   const ab=[p[j+3]-p[j],p[j+4]-p[j+1],p[j+5]-p[j+2]];
   const ac=[p[j+6]-p[j],p[j+7]-p[j+1],p[j+8]-p[j+2]];
   const normal=V.cross(ab,ac);
   for(let k=i;k<i+3;k++){
     const offset=ids[hearthHeadFaces[k]]*3;
     for(let axis=0;axis<3;axis++)accum[offset+axis]+=normal[axis];
   }
 }
 for(let i=0;i<hearthHeadFaces.length;i++){
   const j=3*ids[hearthHeadFaces[i]];
   const length=Math.hypot(accum[j],accum[j+1],accum[j+2]);
   if(length>1e-12)for(let k=0;k<3;k++)m.n[i*3+k]=accum[j+k]/length;
 }
}
// Lift the corner and cheek together. Form this on the fitted skin, so
// the two sides of a texture seam follow the same point and normal.
// The lip opening, teeth and tongue remain on the separate speech rig.
function boothExpression(m,brow=false){
 const size=hearthHeadFaces.length*3;
 const pose={p:m.p.slice(0,size),n:m.n.slice(0,size)};
 for(let j=0;j<size;j+=3){
   const x=m.p[j],y=m.p[j+1],z=m.p[j+2];
   const ramp=smoothStep(clamp((z-.047)/.046,0,1));
   const oval=(u,v,w,h)=>Math.exp(-(((Math.abs(x)-u)/w)**2+((y-v)/h)**2));
   if(brow){
     // Raise the inner brow more than the tail. Keep this above the
     // lash line so the speaking actor can still close both eyes.
     const rise=ramp*smoothStep(clamp((y-.155)/.014,0,1))*oval(.028,.174,.028,.023);
     pose.p[j+1]+=.0052*rise;
     pose.p[j+2]+=.0011*rise;
     continue;
   }
   const corner=oval(.036,.071,.022,.027),cheek=oval(.056,.104,.027,.023);
   // The camera looks across his right cheek. Pull the far corner
   // higher and keep the near cheek lift above the lip. A symmetric
   // lift here tips the visible opening down towards the incisors.
   const far=smoothStep(clamp((.036-x)/.046,0,1));
   const pull=ramp;
   const lip=oval(0,.070,.026,.010),dimple=oval(.045,.072,.010,.013);
   pose.p[j]+=pull*(.0044*corner+.0031*cheek)*clamp(x/.022,-1,1);
   pose.p[j+1]+=pull*((.0054+.0103*far)*corner+.0081*cheek+.0055*lip+.0049*dimple);
   pose.p[j+2]+=pull*((.0018-.004*far)*corner+.0032*cheek-.0015*dimple);
 }
 fitBoothNormals(pose);
 const changes=[];
 for(let i=0;i<size;i+=3){
   const delta=[0,1,2].map(j=>pose.p[i+j]-m.p[i+j]);
   if(Math.max(...delta.map(Math.abs))<.000001)continue;
   changes.push(i*2,...delta,...[0,1,2].map(j=>pose.n[i+j]-m.n[i+j]));
 }
 return Float32Array.from(changes);
}
// The painting is 1672 by 941. Each row of a garment panel gives y
// and its left and right cut edges. The head, hands and table stay out
// of the cloth. Retain the original unwrap around the back and seams.
const boothPanels={
 rookChest:[[-301,828],[-838,6,-.044],[44,-642,-.191],[68,376,-.252]],
 kadeChest:[[467,826],[-701,-13,.089],[-112,-626,-.197],[-151,383,-.229]],
 rookRight:[[-538,-23],[-848,-338,-.034],[198,-638,.282],[284,-564,-.299],
   [[352,263,320],[398,213,269],[463,154,279],[534,100,280],[580,73,253],[612,63,150],[665,56,74]]],
 rookRoll:[[-650,180],[-492,352,-.454],[-1066,-246,.195],[81,-1096,-.189],
   [[580,124,155],[608,86,201],[625,76,203],[665,64,151],[707,60,140],[742,72,141]]],
 rookLeft:[[-116,-26],[-787,404,-.065],[-380,-517,.282],[-199,-612,-.281],
   [[350,657,682],[400,704,758],[452,690,778],[485,675,784],[528,667,819],[574,654,832],[627,687,844],[698,707,837]]],
 rookCuff:[[-4,138],[-250,-763,.372],[1095,-357,.001],[-255,-786,-.361],
   [[501,730,776],[544,704,804],[595,662,835],[636,696,844],[695,702,839],[729,704,824]]],
 kadeRight:[[251,-2],[-836,-185,.113],[307,-610,.258],[-53,-625,-.285],
   [[499,1083,1101],[527,1019,1112],[581,996,1118],[631,994,1124],[710,1003,1090]]],
 kadeLeft:[[620,4],[-794,441,.096],[-182,-642,.293],[-454,-513,-.284],
   [[469,1424,1452],[497,1418,1492],[524,1434,1541],[576,1430,1597],[613,1490,1627],[697,1531,1635]]],
 kadeRightCuff:[[174,192],[-330,642,-.288],[-905,-179,.129],[-72,-699,-.298],
   [[612,1011,1082],[642,994,1161],[664,1002,1245],[722,1012,1232]]],
 kadeLeftCuff:[[738,212],[-231,-58,.446],[994,30,.105],[43,-1019,-.022],
   [[608,1427,1584],[630,1418,1620],[663,1424,1635],[691,1508,1635],[719,1519,1614]]],
 plateRight:[[251,-2],[-836,-185,.113],[307,-610,.258],[-53,-625,-.285],
   [[394,1050,1083],[418,1016,1104],[444,1004,1116],[465,995,1081],[492,990,1042]]],
 plateLeft:[[620,4],[-794,441,.096],[-182,-642,.293],[-454,-513,-.284],
   [[388,1408,1426],[407,1408,1466],[441,1412,1493],[452,1432,1504],[480,1493,1518]]]
};
function fitBoothPanel(m,name){
 const [origin,x,y,z,edges]=boothPanels[name];
 const chest=!edges,rook=name.startsWith('rook');
 const panel=m.panelUV=new Float32Array(m.p.length);
 const eye=V.unit([-x[2],-y[2],-z[2]]);
 const ease=n=>smoothStep(clamp(n,0,1));
 for(let i=0,j=0;i<m.p.length;i+=3,j+=2){
  const a=m.p[i],b=m.p[i+1],c=m.p[i+2];
  const depth=1+x[2]*a+y[2]*b+z[2]*c;
  let u=836+(origin[0]+x[0]*a+y[0]*b+z[0]*c)/depth;
  let v=470.5+(origin[1]+x[1]*a+y[1]*b+z[1]*c)/depth;
  let mask=ease((m.n[i]*eye[0]+m.n[i+1]*eye[1]+m.n[i+2]*eye[2]+.08)/.54);
  if(chest){
   // Two lapels with the undershirt between them. No sampling through
   // the throat or through the other arm across the chest.
   if(rook){
    v-=22;
    const left=u<478,center=left?350:616,span=left?51:34;
    mask*=ease((v-(left?342:402))/61)*ease((633-v)/42);
    mask*=ease((span+34-Math.abs(u-center))/43);
    u=center+span*Math.tanh((u-center)/span);
   }else{
    mask*=ease((v-421)/67)*ease((632-v)/41);
    mask*=ease((160-Math.abs(u-1267))/44);
    u=1267+128*Math.tanh((u-1267)/128);v=536+78*Math.tanh((v-536)/78);
   }
  }else{
   const lo=edges[0][0],hi=edges.at(-1)[0];
   if(name==='rookRight')u-=39;
   if(name==='rookRoll')u-=45;
   if(name==='rookCuff'||name==='rookLeft')u-=34;
   if(name.startsWith('plate'))v-=12;
   mask*=ease((v-lo+21)/46)*ease((hi+21-v)/46);
   v=clamp(v,lo,hi);
   let k=1;while(edges[k][0]<v)k++;
   const l=edges[k-1],r=edges[k],t=(v-l[0])/(r[0]-l[0]);
   const start=l[1]+(r[1]-l[1])*t,end=l[2]+(r[2]-l[2])*t;
   // Roll off the print around the sides without stretching a single
   // column of the painting across the side of the sleeve.
   const center=(start+end)*.5,half=(end-start)*.5;
   mask*=ease((half+34-Math.abs(u-center))/42);
   u=center+half*Math.tanh((u-center)/half);
  }
  panel[i]=u/1672;panel[i+1]=v/941;panel[i+2]=m.uv?.[j]>=0?mask:0;
 }
 return m;
}

const boothBuilds={
 rook:{base:'male',shoulders:1.055,ribs:1.06,waist:1.02,hips:.99,biceps:1.10,calves:1.02,coat:19},
 kade:{base:'female',shoulders:1.02,ribs:1.015,waist:1.01,hips:.984,biceps:1.025,calves:1.04,coat:23}
};
function crewSection(table,row,a){
 row=clamp(row,0,table.length-1);
 const j=Math.floor(row),n=table[0].length,k=(a/(2*Math.PI)%1+1)%1*n;
 const i=Math.floor(k),f=k-i;
 const sample=r=>table[r][i]*(1-f)+table[r][(i+1)%n]*f;
 return sample(j)*(1-row+j)+sample(Math.min(j+1,table.length-1))*(row-j);
}

// Sample the same deformation field for the cloth, seams, fasteners
// and harness. The bones keep their lengths and their pivot positions.
function dressBoothModel(mesh,role,part,side=1){
 if(!role||part==='boot')return mesh;
 const fit=boothBuilds[role],body=crewBodies[fit.base];
 const torso=part==='torso',hip=part==='pelvis',arm=part==='sleeve'||part==='forearm';
 const table=body[hip?'torso':part],length=arm?(part==='sleeve'?.295:.241):.405;
 const ramp=(a,b,x)=>smoothStep(clamp((x-a)/(b-a),0,1));
 function scaleAt(y,a){
   if(hip||torso){
     const h=hip?.88+y:y;
     const row=32*(h-.88)/.439;
     const rib=ramp(1.04,1.21,h),pelvis=1-ramp(.90,1.045,h);
     const breadth=fit.waist+(fit.ribs-fit.waist)*rib+(fit.hips-fit.waist)*pelvis;
     const across=Math.abs(Math.cos(a)),front=Math.max(0,Math.sin(a));
     // In the last few sections the arm joins the chest. Stop at the
     // armhole on that side instead of following the ray into a sleeve.
     const shoulder=ramp(1.19,1.31,h)*across**4;
     const radius=crewSection(table,row,a);
     const trunk=crewSection(table,Math.min(24,row),a);
     const skin=radius+(Math.min(radius,trunk+13)-radius)*shoulder;
     const girth=skin*(breadth+(fit.shoulders-breadth)*shoulder);
     const ease=hip?8:fit.coat+5*front*rib;
     const baseWidth=hip?153:165+32*rib;
     const baseDepth=hip?98:113+(role==='kade'?25:6)*rib;
     const stock=1/Math.hypot(Math.cos(a)/baseWidth,Math.sin(a)/baseDepth);
     const blend=hip?.60*ramp(-.09,.01,y):.79*ramp(.855,.963,h)*(1-ramp(1.255,1.364,h));
     return 1+blend*clamp((girth+ease)/stock-1,-.15,.18);
   }
   const t=-y/length;
   const weight=ramp(.15,.30,t)*(1-ramp(.76,.92,t));
   if(!weight)return 1;
   const row=(t-.20)*20;
   const radius=crewSection(table,row,a);
   const average=crewSection(table,row,0)+crewSection(table,row,Math.PI)+
     crewSection(table,row,Math.PI/2)+crewSection(table,row,-Math.PI/2);
   const local=arm?fit.biceps:part==='shin'?fit.calves:fit.hips;
   const relief=clamp(radius/(average*.25)-1,-.28,.28);
   return 1+weight*((arm?.26:.44)*relief+.55*(local-1));
 }
 // Quantize the smooth field, not the geometry. Interpolation also
 // keeps the two sides of the wrap continuous across the back seam.
 const low=hip?-.13:torso?.8:-length,high=hip?.09:torso?1.45:.06;
 const radial=Array.from({length:64},(_,j)=>Array.from({length:64},(_,i)=>
   scaleAt(low+(high-low)*j/63,2*Math.PI*i/64)));
 const sample=(x,y,z)=>crewSection(radial,63*(y-low)/(high-low),Math.atan2(z,side*x));
 for(let i=0;i<mesh.p.length;i+=3){
   const x=mesh.p[i],y=mesh.p[i+1],z=mesh.p[i+2],s=sample(x,y,z);
   if(s===1)continue;
   mesh.p[i]=x*s;mesh.p[i+2]=z*s;
   // Apply the inverse transpose of the local radial deformation.
   const h=.001;
   const dx=(sample(x+h,y,z)-sample(x-h,y,z))/(2*h);
   const dy=(sample(x,y+h,z)-sample(x,y-h,z))/(2*h);
   const dz=(sample(x,y,z+h)-sample(x,y,z-h))/(2*h);
   const nx=mesh.n[i],ny=mesh.n[i+1],nz=mesh.n[i+2];
   const dot=(x*nx+z*nz)/Math.max(.05,s+x*dx+z*dz);
   const norm=V.unit([(nx-dot*dx)/s,ny-dot*dy,(nz-dot*dz)/s]);
   mesh.n[i]=norm[0];mesh.n[i+1]=norm[1];mesh.n[i+2]=norm[2];
 }
 return mesh;
}
