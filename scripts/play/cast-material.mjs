// Material coordinates live in the neutral mesh, never the inspection camera.
// Each area has a fixed atlas. Side views supply the temples and ears,
// the front supplies the whole triangle between eyes and mouth.
export function castFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,skin){
 if(!sheets.face||!sheets.body)return;
 const clamp=(v,l=0,r=1)=>Math.min(r,Math.max(l,v));
 function sample(v,x,y,z,sheet){
  const k=8000/(8000-x*v.sin-z*v.cos);
  let u=clamp(v.width/2+(v.center-v.width/2+v.scale*(z*v.sin-x*v.cos))*k-.5,0,v.width-1.01);
  let t=clamp(v.height/2+(v.level-y)*v.scale*k-.5,0,v.height-1.01);
  // The photographed backdrop is never a material. Fold a few texels
  // back into the same fabric when a projected point leaves the mask.
  const rows=v.spans;
  const row=rows?.[Math.floor(t)];
  if(row?.length){
   const l=row[0][0]+2,r=row.at(-1)[1]-2;
   const extent=(r-l)/2;
   // Keep the landmarks fixed and compress only the last portion
   // of the surface approaching a grazing angle.
   if(sheet===sheets.face){
    if(y>1510&&Math.abs(v.cos)>.99){
     const delta=u-v.center;
     const radius=(delta<0?v.center-l:r-v.center);
     if(radius>12)u=v.center+Math.sign(delta)*radius*(Math.abs(delta)/radius<.65?Math.abs(delta)/radius:.65+.34*Math.tanh((Math.abs(delta)/radius-.65)*2.3));
    }
   }else if(extent>3&&v.coverage){
    const band=v.coverage[Math.floor(t)];
    if(band&&band[1]>band[0]+5){
     const a=clamp((u-band[0])/(band[1]-band[0]));
     const amount=Math.abs(v.sin)>.8?.95:clamp((Math.abs(2*a-1)-.45)*2.1);
     u+=(l+a*(r-l)-u)*amount;
    }
   }
  }
  if(rows){
   t=clamp(t,v.limits[0]+2,v.limits[1]-2);
   let best=Infinity,hit=u;
   const spans=rows[Math.floor(t)];
   if(spans.length){
    const l=spans[0][0],r=spans.at(-1)[1];
    const margin=Math.min((r-l)*.32,sheet===sheets.face?5:3);
    const a=l+margin,b=r-margin;
    const dist=Math.max(0,a-u,u-b);
    if(dist<best){best=dist;hit=clamp(u,a,b)}
   }
   if(best<Infinity&&best>0)u=hit+Math.sign(hit-u)*Math.min(3,best*.12);
  }
  const a=Math.floor(u),b=Math.floor(t),p=4*(a+v.cell[0]+(v.cell[1]+b)*sheet.w);
  const s=u-a,r=t-b,buf=sheet.pixels,j=p+4*sheet.w;
  const rgb=[];
  for(let c=0;c<3;c++)rgb.push((buf[p+c]*(1-s)+buf[p+4+c]*s)*(1-r)+(buf[j+c]*(1-s)+buf[j+4+c]*s)*r);
  return rgb;
 }
 for(let i=0;i<w*h;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2];
  const base=m.layer==='base',hair=m.kind==='hair',portrait=hair||y>=1370;
  const s=m.sections,part=s?.rows[Math.round(clamp((s.top-y)/(s.top-s.bottom))*(s.rows.length-1))];
  const blend=clamp((y-1370)/90);
  if(base&&(!skin||(!portrait&&(y>1060||y<600||Math.abs(x)<139))))continue;
  const front=portrait?z>=-27:z>=(part?.[1]??-12);
  const prefix=portrait?'face-':'body-',sheet=portrait?sheets.face:sheets.body;
  const v=views[prefix+(front?1:4)];
  let color=sample(v,x,y,z,sheet);
  if(base&&portrait&&y>1450&&y<1548&&Math.abs(x)<71&&z<105){
   const jaw=sample(views['face-1'],x*.63,Math.max(1494,y),Math.max(z,20),sheet);
   const a=clamp((106-z)/18)*clamp((1547-y)/17);
   color=color.map((c,k)=>c+(jaw[k]-c)*a);
  }
  if(portrait){
   const neck=clamp((1545-y)/40);
   const side=clamp((Math.abs(x)*.72+66-13*neck-Math.abs(z+3))/29);
   const temple=clamp((Math.abs(x)-40)/24)*clamp((y-1530)/55);
   const ear=clamp((Math.abs(x)-58)/12)*clamp((1620-y)/20)*clamp((y-1540)/14);
   const sideZ=z-temple*Math.max(0,z-57)*.78-10*ear;
   if(side){
    const other=sample(views[prefix+(x>0?3:5)],x,y,sideZ,sheet);
    color=color.map((c,k)=>c+(other[k]-c)*side);
   }
  }
  if(hair&&y<1680&&z<72){
   // A high hairline or tied bun can expose the photographed ear
   // through a grazing projection. Borrow a nearby lock instead.
   const fibre=sample(views['face-4'],x*.49,1620+(y-1580)*.38,z,sheet);
   const t=clamp((color[0]-color[2]-10)/22)*clamp((72-z)/22);
   color=color.map((c,k)=>c+(fibre[k]-c)*t);
  }
  if((m.layer==='shirt'||m.name==='Outer jacket')&&y>1410&&Math.abs(x)>17){
   const a=clamp((Math.abs(x)-17)/30)*clamp((116-Math.abs(x))/26)*clamp((y-1410)/35);
   const textile=sample(v,Math.sign(x)*(50+.4*Math.abs(x)),1410+(y-1410)*.43,z,sheet);
   color=color.map((c,k)=>c+(textile[k]-c)*a);
  }
  if(portrait&&blend<1){
   const body=sample(views[front?'body-1':'body-4'],x,y,z,sheets.body);
   color=color.map((c,k)=>c*blend+body[k]*(1-blend));
  }
  if(!portrait&&base&&y<934){
   // Project bare hands within the observed wrist and metacarpal
   // region instead of picking up the adjacent coat.
   const p=views['body-1'],hand=p.palms[x>0?1:0];
   if(hand){
    const l=hand[0],r=hand[1],t=hand[2],b=hand[3];
    const u=clamp((Math.abs(x)-227)/85+.5,.23,.77);
    const k=clamp((875-y)/147,.17,.78);
    const a=(p.center-(l+u*(r-l)))/p.scale,h=p.level+(p.height/2-(t+k*(b-t)))/p.scale;
    const palm=sample(p,a,h,0,sheet);
    if(color[0]-color[2]<15||color[0]<62)color=palm;
   }
  }
  if(!portrait&&!base){
   let a=Math.abs(x),d=z+12;
   const rows=m.sections;
   let radius=180;
   if(rows){
    const [mx,mz,r]=rows.rows[Math.round(clamp((rows.top-y)/(rows.top-rows.bottom))*(rows.rows.length-1))];
    a=Math.abs(x-mx);d=z-mz;radius=r;
   }
   const inner=m.name.startsWith('Right')?x<0:m.name.startsWith('Left')?x>0:false;
   const hidden=m.layer==='trousers'&&y>670||m.name==='Outer jacket'&&y<1175;
   const side=hidden||inner?0:clamp((a/radius-.64)*2.48+.54-Math.abs(d)/84);
   // The hand in a side photograph obscures part of the trousers.
   // Keep its pigment off the inseam and the panel behind the wrist.
   if(m.layer==='trousers'&&Math.abs(x)>145&&y>635&&y<913&&color[0]-color[2]>35){
    const cloth=sample(v,x*.72,y-25,z,sheet);
    color=cloth;
   }
   if(side>0){
    const other=sample(views[prefix+(x>0?3:5)],x,y,z,sheet);
    color=color.map((c,k)=>c+(other[k]-c)*side);
   }
  }
  const light=clamp(pixels[i*4]/(m.kind==='body'?128:m.kind==='hair'?119:m.kind==='coat'?78:m.kind==='cloth'?67:m.kind==='boot'?99:120),.33,1.16);
  for(let c=0;c<3;c++)pixels[4*i+c]=color[c]*(.77+.27*light);
 }
}
