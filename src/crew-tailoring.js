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
