// Senet, standing sheet. Foot axes diverge towards the toes. Heights are
// measured from the bottoms of the individual heel and forefoot lugs.
import {patternRow} from './cast-pattern.mjs';
import {strip,seam,rigidRing} from './senet-stitch.mjs';
import {grid} from './tailor-coat.mjs';
const {abs,sin,cos,sign,PI,min,max,exp}=Math;
const tau=2*PI;
const bevel=v=>sign(v)*abs(v)**.78;
const mix=(a,b,t)=>a+(b-a)*t;
const sat=x=>max(0,min(1,x));
const bell=x=>exp(-x*x);
const axis=z=>138+.079*(z+39);
const last=[
 // height, heel, toe, half width at the heel and ball
 [14,-99,146,40,50],[31,-99,146,41,50],[45,-98,141,41,50],
 [53,-97,132,41,49],[59,-96,109,40,49],[65,-95,94,40,48],
 [78,-94,76,40,46],[97,-93,52,39,45],[119,-92,29,38,44],
 [136,-91,16,38,42],[154,-92,12,38,41],[172,-94,12,40,41],[190,-95,13,41,42]
];
function upper(side,a,y,lift=0){
 const [heel,toe,n,w]=patternRow(last,y);
 const z=mix(heel,toe,(1+bevel(cos(a)))*.5);
 const flare=8*bell((z+66)/35)*bell((y-36)/28)*sat(3*sin(a));
 const radius=mix(n,w,sat((z+42)/91))+flare;
 const pleat=bell((y-113)/35)*(1.35*sin(y*.136+3*a+side+sin(y*.09+a))+.76*cos(y*.31-4*a));
 return [side*(axis(z)+bevel(sin(a))*(radius+pleat+lift)),y,z+bevel(cos(a))*(lift+pleat)];
}

export function senetBoots(){
 const pieces=[];
 for(const s of [1,-1]){
  const label=(s>0?'Right':'Left')+' boot • ';
  const ring=(id,kind,w,h,fn,flip=s<0,pole=false)=>pieces.push(strip(label+id,kind,'boots',w,h,fn,flip,pole));
  const line=(id,kind,n,fn,r)=>pieces.push(seam(label+id,kind,'boots',n,fn,r));
  const panel=(id,kind,w,h,fn,flip=s<0)=>pieces.push(grid(label+id,kind,'boots',w,h,fn,flip));
  const at=(a,y,d)=>upper(s,a,y,d);
  const top=a=>182+4*cos(a)-2*cos(3*a);
  ring('vamp and shaft','hide',64,75,(u,v)=>at(tau*u,mix(14,top(tau*u),v)));
  ring('padded collar','upper',64,8,(u,v)=>at(tau*u,top(tau*u)-14+15*v,1+1.2*sin(PI*v)));
  for(const h of [0,12])line('rim '+h,'piping',64,u=>at(tau*u,top(tau*u)-h,1.7),1.2);
  ring('collar lining','cap',64,4,(u,v)=>at(tau*u,top(tau*u)+1+sin(PI*v),1-7*v));
  const rim=(u,y,d)=>{
   const [x,,z]=at(tau*u,14,d);
   return [x,y+7*sat((z-76)/73)**2+3*sat((-z-69)/32)**2+6*bell((z+16)/29),z];
  };
  ring('welt','upper',64,6,(u,v)=>rim(u,12+10*v,3.8+1.3*sin(PI*v)));
  ring('welt lip','cap',64,3,(u,v)=>rim(u,22+1.1*v,3.8-6*v));
  line('welt thread','piping',88,u=>rim(u,18.5,4.7),.85);
  ring('midsole','sole',64,6,(u,v)=>rim(u,5+8*v,3+2.5*sin(PI*v)));
  // Turn both faces inward to the centre of the midsole. The last row
  // shares a pole so the underside can be inspected from below.
  for(const y of [5,13])ring('sole face '+y,'sole',64,1,(u,v)=>{
   const [x,h,z]=rim(u,y,3);
   return [mix(x,s*145,v),mix(h,y===5?9:10,v),mix(z,22,v)];
  },(s<0)!==(y===5),true);

  // The heel block and the pad under the ball leave a short instep.
  // Round the lugs under each separately, with a channel down the middle.
  for(const [start,end,count] of [[-98,-35,3],[3,145,7]]){
   const pitch=(end-start)/count;
   for(let j=0;j<count;j++)for(const k of [-1,1]){
    const centre=start+(j+.5)*pitch;
    const w=centre<0?37:centre>118?38:47;
    const lug=(u,v)=>{
     const a=tau*u;
     const curve=.89+.11*sin(v*PI*.6);
     const dx=sign(sin(a))*abs(sin(a))**.42*curve;
     const z=centre+sign(cos(a))*abs(cos(a))**.42*(pitch-2)*curve*.5;
     return [s*(axis(z)+k*(w/2+1)+dx*(w/2-1)),12*v+5*sat((z-76)/73)**2,z];
    };
    const id='tread '+centre.toFixed()+' '+k;
    ring(id,'tread',16,3,lug);
    ring(id+' base','tread',16,1,(u,v)=>v?[s*(axis(centre)+k*(w/2+1)),5*sat((centre-76)/73)**2,centre]:lug(u,0),s>0,true);
   }
  }
  // Overlay the counter over the rear quarter and turn the toe cap
  // down over the welt. Both have a rolled edge and an inset stitch.
  for(const back of [false,true]){
   const name=back?'heel counter':'toe cap';
   const patch=(u,v,d)=>{
    const t=u*2-1;
    const y=mix(19,back?82-43*t*t:60-39*t*t,v);
    return at((back?PI:0)+t*(back?1.24:.96),y,d);
   };
   panel(name,'cap',36,14,(u,v)=>patch(u,v,1.8));
   line(name+' seam','upper',52,u=>patch(u,1,1.8),1.35);
   line(name+' stitch','lace',52,u=>patch(u,.88,2.1),.47);
  }

  for(const k of [-1,1]){
   const quarter=(u,v,d)=>{
    const y=mix(24,48+19*sin(PI*u)-8*u,v);
    return at(k*(.82+1.41*u-.23*v),y,d);
   };
   panel('quarter '+k,'upper',28,12,(u,v)=>quarter(u,v,1.37),s*k<0);
   line('quarter binding '+k,'welt',42,u=>quarter(u,1,1.77),1.5);
   line('quarter stitching '+k,'piping',42,u=>quarter(u,.86,1.77),.56);
  }
  const tongue=(u,v,d)=>at(.94*(u-.5),mix(60,189-4*(2*u-1)**2,v),d);
  panel('gusseted tongue','cap',16,42,(u,v)=>tongue(u,v,2));
  line('tongue piping','piping',18,u=>tongue(u,1,2),1.3);
  const rows=[69,78,90,105,122,140,157,174];
  const hole=y=>.48-.17*sat((y-69)/100);
  for(const k of [-1,1]){
   const stay=(u,v,d)=>{
    const y=mix(61+5*u,182-3*u,v);
    return at(k*(hole(y)-.17+.62*u),y,d);
   };
   panel('eyestay '+k,'upper',12,48,(u,v)=>stay(u,v,3.7),k*s<0);
   for(const edge of [.04,.88])line('facing stitch '+k+' '+edge,'lace',58,v=>stay(edge,v,4),.53);
   for(const y of rows){
    // Lay the entire grommet in its own tangent plane, including the
    // two rows where the vamp flattens out over the ball of the foot.
    const a=k*hole(y),origin=at(a,y,4.65);
    const eye=rigidRing(origin,at(a+.01,y,4.65),at(a,y+.4,4.65),3);
    line('eyelet '+k+' '+y,'bronze',16,eye,1.06);
   }
   for(let j=0;j<rows.length-1;j++){
    const y=rows[j],next=rows[j+1];
    const lace=t=>{
     const h=mix(y,next,t),a=k*mix(hole(y),-hole(next),t);
     return at(a,h,4.35+(k>0?6:2)*sin(t*PI)**.45);
    };
    line('cross lace '+k+' '+j,'lace',16,lace,1.65);
   }
   line('loop '+k,'lace',28,t=>{
    const a=PI*2*t;
    const [x,y,z]=at(k*hole(174),174,6);
    return [x+s*k*(6-12*cos(a)),y+6*sin(a)-3*(1-cos(a)),z+4*(1-cos(a))+2*sin(a)];
   },1.56);
  }
  line('knot','lace',22,u=>at((u-.5)*.94,175+1.7*sin(8*u),8-4*abs(2*u-1)),2.15);
 }
 return pieces;
}
