// Local pigment in the portrait's unposed chart. The spots are indexed
// by skin position so they travel with the cheek through the turn.
const sat=x=>Math.max(0,Math.min(1,x));
function noise(i,j,seed){
 let h=Math.imul(i,0x7feb352d)^Math.imul(j,0x68bc21eb)^seed;
 h=Math.imul(h^(h>>>16),0x846ca68b);
 return ((h^(h>>>16))>>>0)/4294967296;
}
function mark(u,v,seed,threshold){
 const i=Math.floor(u),j=Math.floor(v),r=noise(i,j,seed);
 if(r<threshold)return 0;
 const x=u-i-.2-.6*noise(i,j,seed+1);
 const y=v-j-.2-.6*noise(i,j,seed+2);
 const size=.075+.14*noise(i,j,seed+3);
 const d=(x*x+1.4*y*y)/(size*size);
 return Math.exp(-d)*(.4+.6*(r-threshold)/(1-threshold));
}
export function complexion(rook,x,y,z){
 if(z<25||y<1460||y>1705)return 0;
 const s=rook?1827:5541,u=Math.atan2(x,z-13)*96,v=y-1600;
 const fade=sat((z-25)/26)*sat((y-1460)/32)*sat((1705-y)/55);
 const cheek=Math.exp(-(((v+21)/27)**2+((Math.abs(u)-36)/48)**2));
 const beard=rook?sat((-v-24)/31)*sat((82-Math.abs(u))/32):0;
 const lipY=rook?1543:1548;
 const lip=sat((Math.abs(y-lipY)-4)/11+(Math.abs(u)-16)/16);
 const freckle=mark(u/5.3,v/4.7,s,rook?.71:.53);
 const pore=mark(u/1.6,v/1.65,s+10,.12);
 const grain=noise(Math.floor(u*1.9),Math.floor(v*1.9),s+6)-.5;
 const patch=noise(Math.floor(u*.86),Math.floor(v*.78),s+4)-.5;
 return fade*(.32+.68*lip)*(grain*14+patch*6-pore*(10+beard*39)-
  freckle*(10+cheek*(rook?28:42)));
}

// Fine hair, follicles and variations in sun exposure on Rook's arms.
// Each forearm has a 256 x 512 cylindrical chart in the lower right of
// the tailored atlas. Draw in that chart once so hairs turn with the skin.
export function armPigment(rgb){
 for(let side=0;side<2;side++){
  const seed=1831+8743*side;
  const pigment=(x,y,d)=>{
   if(x<6||y<6||x>=250||y>=506)return;
   const i=((1536+y)*2048+1536+256*side+x)*3;
   for(let c=0;c<3;c++)rgb[i+c]=Math.min(218,Math.max(43,Math.round(rgb[i+c]+d)));
  };
  for(let y=6;y<506;y++)for(let x=6;x<250;x++){
   const speck=mark(x/5.8,y/6.5,seed+1,.65);
   const grain=noise(x,y,seed)-.5;
   const fold=Math.sin(.173*x+.056*y+Math.sin(y*.13))+
    Math.cos(.026*x-.111*y+1.3*Math.sin(x*.06));
   pigment(x,y,grain*23+fold*5-23*speck);
  }
  for(let i=0;i<1020;i++){
   const rand=k=>noise(i,k,seed+13);
   const x=6+244*rand(1),y=6+500*rand(2);
   const span=6+15*rand(3),lean=.66*Math.sin(.032*x+.8)+.74*(rand(4)-.5);
   const curl=7*(rand(5)-.5),opacity=11+22*rand(6);
   for(let j=0;j<span;j++){
    const t=j/span,u=x+lean*j+curl*4*t*(1-t),a=Math.floor(u),b=Math.floor(y+j);
    const d=opacity*(1-t*t);
    pigment(a,b,-d*(1-u+a));
    pigment(a+1,b,-d*(u-a));
    pigment(a-1,b,d*.25);
   }
  }
 }
}

// The straight-arm charts put the fading meridian on the visible
// side when Rook turns both palms in. Follow the bent forearm's taper
// in the flat pattern, turning the seam under the arm on both sides.
export function forearmChart({mesh,xyz},part){
 const {uv,e,castIndex}=mesh;
 const mapped=new Uint8Array(e.length);
 for(let i=0;i<e.length;i++){
  const j=i*3,y=xyz[j+1]*1000;
  if(y>=1120||part(i)!=='arm')continue;
  const x=xyz[j]*1000,sign=x>0?1:-1;
  const t=sat((y-865)/235);
  const cx=231-(sign>0?5:2)*t,cz=sign>0?41-78*t:64-82*t;
  const angle=Math.atan2(cx-Math.abs(x),cz-xyz[j+2]*1000);
  uv[i*2]=(1542+(sign>0?256:0)+244*(.5+angle/(2*Math.PI)))/2048;
  const a=sat((Math.abs(angle)-2.48)/.57);
  e[i]=-sat((1120-y)/50)*(1-a*a*(3-2*a));
  mapped[i]=1;
 }
 for(let k=0;k<castIndex.length;k+=3){
  const a=castIndex[k],b=castIndex[k+1],c=castIndex[k+2];
  if(!(mapped[a]||mapped[b]||mapped[c]))continue;
  const u=uv[a*2],v=uv[b*2],w=uv[c*2];
  if(Math.max(u,v,w)-Math.min(u,v,w)>.071)e[a]=e[b]=e[c]=0;
 }
}

// Rook's hand islands use the dorsal projection in motorCast. Trace
// tendons from the wrist to the knuckles in the uncurled hand.
export function handPigment(rgb){
 for(let side=0;side<2;side++){
  const seed=2671+3547*side;
  for(let v=6;v<554;v++)for(let u=6;u<506;u++){
   const z=(u-6)*146/500,y=930-(v-6)*230/548;
   const length=sat((864-y)/84);
   const grain=noise(Math.floor(z*1.3),Math.floor(y*1.4),seed)-.5;
   const spot=mark(z/5.1,y/4.7,seed+2,.76);
   let relief=0,flush=0;
   for(const joint of [20,41,62,83]){
    const root=43+(joint-50)*.47;
    const offset=z-root-(joint-root)*length;
    const end=y-(768+.22*joint);
    const ridge=offset/5;
    relief+=Math.exp(-ridge*ridge)-.85*Math.exp(-((ridge-.99)**2));
    flush+=Math.exp(-((offset/8)**2+(end/11)**2));
   }
   const strength=sat((875-y)/26)*sat((y-729)/48);
   const i=((640+v)*2048+512*side+u)*3;
   const detail=strength*(grain*18-14*spot+9*relief+2*Math.sin(.51*y+.28*z));
   for(let c=0;c<3;c++){
    const dye=rgb[i+c]+detail+strength*flush*(c===0?3:-7);
    rgb[i+c]=Math.min(218,Math.max(45,Math.round(dye)));
   }
  }
 }
}

// The turned sleeve ends above the forearm. Its vacant chart below
// the sleeve and above the ceramic plate can now carry the exposed
// skin. Keep the meridian underneath and fade both welded rims.
export function keyArmChart({mesh,xyz},part){
 const {uv,e,castIndex}=mesh;
 const mapped=new Uint8Array(e.length);
 for(let i=0;i<e.length;i++){
  if(part(i)!=='arm'||xyz[i*3]<0)continue;
  const j=3*i,y=xyz[j+1]*1000,t=y-916;
  const angle=Math.atan2(xyz[j]*1000-225+.069*t,(xyz[j+2]*1000-14+.215*t)/1.16);
  uv[2*i]=(1542+500*(.5+angle/(2*Math.PI)))/2048;
  uv[2*i+1]=(1278+244*sat((y-915)/178))/2048;
  const fade=sat((Math.abs(angle)-2.53)/.52);
  e[i]=-sat(t/13)*sat((1089-y)/36)*(1-fade*fade*(3-2*fade));
  mapped[i]=1;
 }
 for(let k=0;k<castIndex.length;k+=3){
  const a=castIndex[k],b=castIndex[k+1],c=castIndex[k+2];
  if(!mapped[a])continue;
  const u=uv[a*2],v=uv[b*2],w=uv[c*2];
  if(Math.max(u,v,w)-Math.min(u,v,w)>.085)e[a]=e[b]=e[c]=0;
 }
}

export function keyArmPigment(rgb){
 const seed=5927;
 for(let y=0;y<254;y++)for(let x=0;x<506;x++){
  const i=((1273+y)*2048+1539+x)*3;
  const grain=noise(x,y,seed)-.5;
  const spot=mark(x/8.5,y/6,seed+2,.78);
  const tone=Math.sin(.12*x+.057*y+Math.cos(.17*y))+.86*Math.cos(.08*x-.13*y);
  const vein=(x-284-.22*y-4*Math.sin(y*.057))/7;
  const detail=grain*21+4*tone-29*spot;
  for(let c=0;c<3;c++){
   const tint=Math.exp(-vein*vein)*(c===0?-7:3);
   rgb[i+c]=Math.round(128+detail+tint);
  }
 }
}

// Dorsal relief in the neutral Y,Z chart of Kade 19. The thumb web
// was separated after posing the reference rig. Use sections through
// the final mesh here, not the original phalanx tips inside the palm.
export function keyHandPigment(rgb){
 const joints=[
  [[791,103],[810,101],[836,85]],
  [[758,72],[773,76],[799,78]],
  [[751,51],[765,55],[798,61]],
  [[760,35],[773,38],[800,44]],
  [[777,20],[785,21],[806,28]]
 ];
 const bell=x=>Math.exp(-x*x);
 for(let row=646;row<1194;row++)for(let col=518;col<1018;col++){
  const y=930-(row+.5-646)*230/548,z=(col+.5-518)*146/500-27;
  if(y>915)continue;
  const skin=sat((915-y)/21);
  const grain=noise(col,row,891)-.5;
  const pigment=mark(z/4.75,y/5.3,727,.78);
  let relief=grain*15-19*pigment+2.3*Math.sin(1.3*y+.54*z+Math.cos(.8*z)),heat=0;
  for(const [k,chain] of joints.entries()){
   const [root,axis]=chain[2];
   const s=sat((y-root)/81),v=z-axis-(46-axis)*s*.65;
   const length=sat((y-root+4)/18)*sat((895-y)/27);
   relief+=length*(.7+.23*Math.sin(k+.124*y))*(8*bell(v/3.2)-7*bell((v-5)/3.9));
   for(let j=0;j<3;j++){
    const [cy,cz]=chain[j],dx=z-cz,dy=y-cy;
    if(Math.abs(dx)>18||Math.abs(dy)>16)continue;
    const width=(k===4?5:6.8)+(j===2?3:0);
    const u=dx/width,h=dy+.95*u*u-.27*dx+.22*Math.sin(dx*1.6+cy);
    const fall=bell(u);
    heat+=fall*bell(dy/6);
    relief+=fall*(14*bell((dy-1.3)/4.4)-10*bell((dy+5)/3.2));
    // Uneven broken creases across the joint. Let the light edge
    // disappear before the fold reaches the side of the finger.
    const strength=fall*(j===2?.45:1)*(.86+.14*Math.cos(dx*1.35+cy));
    for(const offset of [-2.4,0,1.7]){
     const d=h-offset*(1+.22*u);
     relief+=strength*(offset?.6:1)*(10*bell((d-.65)/.54)-37*bell(d/.48));
    }
   }
  }
  const i=3*(row*2048+col);
  for(let c=0;c<3;c++)rgb[i+c]=Math.round(Math.max(48,Math.min(210,
   rgb[i+c]+skin*(relief+heat*(c===0?1:-7)))));
 }
}
