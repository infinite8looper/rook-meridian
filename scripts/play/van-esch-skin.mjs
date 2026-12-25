import {refineSkin} from './cast-subdivide.mjs';
import {eyes} from './tailor-layers.mjs';
export function glaze(x){return Math.exp(-x*x)}
export function fade(x){x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}

function morph([x,y,z]){
 const side=Math.sign(x+1),a=Math.abs(x+1),f=fade((z-48)/33);
 const ear=fade((a-55)/16)*fade((45-z)/21)*fade((y-1547)/31)*fade((1654-y)/32);
 const cheek=glaze((y-1585)/32)*glaze((a-49)/23)*f;
 const brow=f*glaze((y-1628)/9)*glaze((a-23)/26);
 const lid=f*glaze((y-1610)/9)*glaze((a-31)/17);
 const bridge=f*glaze(a/12)*glaze((y-1600)/37);
 const nose=f*glaze(a/18)*glaze((y-1573)/12);
 const jaw=f*glaze((y-1527)/34);
 const larynx=fade((y-1430)/68)*fade((1534-y)/40);
 x+=side*(ear*.093*(a-65)+2.3*cheek+2.9*jaw*fade(a/24)+lid*.095*(a-31)
  +nose*fade(a/12)+larynx*1.85*fade(a/31));
 y+=ear*((y-1597)*.36-6.2)+lid*(.86+.065*(y-1612))-.5*jaw-1.8*nose;
 z+=ear*(.46*(z-6)+2.8)+brow*4.1+cheek*3.3+bridge*2+nose*1.7
  +1.3*glaze((y-1602)/5)*glaze((a-30)/18)*f-lid*.95-2*jaw+larynx*9;
 if(y<1470&&z<10)y-=30*fade((1470-y)/45)*fade((a-52)/28);
 return [x,y,z];
}
export function vanSkin({body}){
 const vertices=[],triangles=[],keep=new Map();
 for(const t of body.triangles){
  if(t.some(i=>body.vertices[i][1]<1355))continue;
  triangles.push(t.map(i=>{
   if(!keep.has(i))keep.set(i,vertices.push(morph(body.vertices[i]))-1);
   return keep.get(i);
  }));
 }
 const centres=body.eyes.map(([x,y,z])=>[x,+(y-.3).toFixed(3),+(z-.6).toFixed(3)]);
 let head={name:'Van Esch',kind:'skin',layer:'base',vertices,triangles,eyes:centres};
 head=refineSkin(head,()=>.89);
 head=refineSkin(head,([x,y,z])=>y>1495&&z>-35?.7:null);
 return [head,...eyes(centres).map(m=>({...m,layer:'base'}))];
}

// A dark inner lip surface seals the small opening in the donor.
export function vanLip(){
 const vertices=[],triangles=[],n=40;
 for(let i=0;i<=14;i++){
  const v=Math.PI*(.001+.998*i/14);
  for(let j=0;j<n;j++){
   const t=Math.PI*2*j/n;
   vertices.push([-1+23*Math.cos(v),1548.3+2.92*Math.sin(v)*Math.sin(t),95+7*Math.sin(v)*Math.cos(t)]);
   if(i){
    const a=i*n+j,b=i*n+(j+1)%n;
    triangles.push([a-n,b-n,a],[a,b-n,b]);
   }
  }
 }
 return {name:'Lip closure',kind:'mouth',layer:'base',vertices,triangles};
}
