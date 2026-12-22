// Model-space millimetres. The jaw pivots behind the cheek at the TMJ,
// carrying the lower gum, teeth, beard and lip margin with it.
const ease=x=>x<0?0:x>1?1:x*x*(3-2*x);
const bell=x=>Math.exp(-x*x);
const crease=([x,y])=>y-1548.12-.0016*(x+1)**2;
export function hinge([x,y,z],angle){
 const c=Math.cos(angle),s=Math.sin(angle),v=y-1593,w=z-6;
 return [x,1593+c*v-s*w,6+s*v+c*w];
}
export function expression(p,angle){
 const [x,y,z]=p,a=Math.abs(x+1);
 const chin=ease((1570-y)/44);
 const margin=ease((21-a)/11)*ease((z-96)/15);
 const lower=crease(p)<0?1:0;
 const jaw=chin+(lower-chin)*margin*ease((23-Math.abs(crease(p)))/13);
 const weight=ease((z-21)/56)*ease((71-a)/32)*ease((y-1473)/28);
 const q=hinge(p,angle*jaw*weight);
 const stress=angle/.12*bell((a-20)/10)*bell((y-1553)/15)*weight;
 q[0]+=.92*stress*Math.sign(x+1);q[1]+=.65*stress;
 return q;
}

export function attend(p){
 const [x,y,z]=p,a=Math.abs(x+1);
 if(y<1598||y>1641||z<80||a>53)return p;
 // Follow the upper edge of the 16 mm globe as each eye depresses.
 const taper=ease((z-80)/15)*bell((a-31)/11);
 const high=ease((y-1612)/3)*bell((y-1616)/6);
 const low=bell((y-1609)/3);
 const brow=bell((y-1628)/6)*bell((a-23)/14);
 return [x-1.32*brow*Math.sign(x+1),y+taper*(.48*low-3.01*high)-1.18*brow,z+.17*high*taper];
}
function oval(name,kind,center,r,angle=0,power=1){
 const vertices=[],triangles=[],N=32;
 const shape=x=>Math.sign(x)*Math.abs(x)**power;
 for(let i=0;i<=19;i++){
  const a=.002+(Math.PI-.004)*i/19;
  for(let j=0;j<N;j++){
   const b=j*2*Math.PI/N,unit=[Math.cos(b)*Math.sin(a),Math.cos(a),Math.sin(b)*Math.sin(a)];
   vertices.push(hinge(unit.map((q,i)=>center[i]+r[i]*shape(q)),angle));
   if(i){
    const u=i*N+j,v=i*N+(j+1)%N;
    triangles.push([u-N,v-N,u],[u,v-N,v]);
   }
  }
 }
 return {name,kind,layer:'base',vertices,triangles,oral:true};
}
export function oral(angle){
 const parts=[
  oval('Palatal vault','vault',[-1,1541,97],[24,16,8]),
  oval('Upper gingiva','gum',[-1,1553,109],[20,5,7]),
  oval('Lower gingiva','gum',[-1,1543,109],[20,5,7],angle),
  oval('Tongue','tongue',[-1,1538.8,103],[17,4,10],angle*.2)
 ];
 for(const lower of [false,true])for(const s of [-1,1])for(let i=0;i<3;i++){
  const x=s*(lower?3.08+5.85*i:[3.69,10.32,16.3][i]);
  const radius=lower?2.89:[3.58,2.95,2.75][i];
  parts.push(oval(lower?'Lower incisor':'Upper incisor','ivory',[-1+x,lower?1546:1549.6,
   (lower?112:114)-.027*x*x],[radius,lower?3.8:5.0,2.5],lower?angle:0,.52));
 }
 return parts;
}

// Split the original shallow lip closure at its inner fold. The
// projecting outer lip stays skinned to the same neutral texture.
export function speak(meshes,angle){
 meshes=meshes.slice();
 meshes[0]={...meshes[0]};
 meshes[1]={...meshes[1]};
 const [skin,form]=meshes;
 skin.triangles=skin.triangles.concat(form.triangles.filter(t=>t.some(i=>skin.vertices[i][1]>1435)));
 form.triangles=[];
 skin.triangles=skin.triangles.filter(t=>{
  const a=skin.vertices[t[0]];
  if(Math.abs(a[0]+1)>16.6||a[2]<97||Math.abs(a[1]-1549)>3.5)return true;
  return !t.some(i=>crease(skin.vertices[i])<0)||!t.some(i=>crease(skin.vertices[i])>=0);
 });
 return meshes.filter(m=>m.name!=='Lip closure').concat(oral(angle));
}
