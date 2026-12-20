// Traces in Senet's rear views. Keep skin, cuff edges, pocket seams and
// background completely out of the source. Separate islands for the
// scuffed leather, picked from the two shafts above the heel counters.
import {pigmentIsland} from './cast-islands.mjs';
import {swatchSampler} from './senet-twill.mjs';
export function senetWorkwear(sheets,views){
 const piece=(id,x,y,w,h)=>{
  const [u,v]=views['rear-'+id].cell;
  return pigmentIsland(sheets.rear,[u+x,v+y,w,h],[[[0,0],[w,0],[w,h],[0,h]]],[],
   (r,g,b)=>r-g>3&&g>=b);
 };
 return {drill:[piece(1,186,817,68,78),piece(2,155,1077,53,77)],
  hide:[piece(1,329,1265,52,38),piece(2,338,1261,44,34)]};
}

export function senetScuff(atlas,m,x,y,z,light,out,tmp){
 const {sin,cos,exp,max,min,abs,floor}=Math;
 const sat=x=>max(0,min(1,x));
 const smooth=x=>sat(x)**2*(3-2*sat(x));
 const bell=x=>exp(-x*x);
 const tones={drill:1,panel:1.04,welt:.74,flap:1.12,piping:1.96,
  hide:1,upper:1.24,cap:1.06,lace:1.63,sole:.86,tread:.81};
 const shoe=m.layer==='boots',kind=m.kind;
 const grain=sin(25.12*floor(x*2.1)+51.28*floor(y*2.1)-31.18*floor(z*2.1))*3481.54;
 const grit=grain-floor(grain)-.5;
 const drift=sin(.057*x+.027*y+.032*z+2*sin(.042*y+.03*x));
 const stain=cos(.037*z-.046*y+drift*1.65)*sin(.052*x+.024*y-.039*z+drift);
 const scratch=sin(.58*x+.31*z+.22*y+3.8*stain+1.7*drift+1.5*grit)*
  cos(.45*z-.23*y-.16*x+3.7*drift);
 if(kind==='rivets'||kind==='bronze'){
  const gleam=smooth((light-.74)/.36);
  const metal=58+light*51+gleam**3*76+17*grit;
  out[0]=metal;out[1]=.73*metal;out[2]=.49*metal;
  return;
 }
 const maps=shoe?atlas.hide:atlas.drill;
 const sample=swatchSampler(smooth,out,tmp);
 const offset=kind==='panel'?16:kind==='flap'?32:kind==='cap'?13:0;
 const lateral=abs(x)-(shoe?138+.079*(z+39):102+36*smooth((605-y)/368));
 const side=smooth((lateral/(shoe?42:69)-.46)/.43);
 const warp=x+.2*z+offset+4*drift+2*stain;
 const weft=y-.122*x+offset-3*stain+drift;
 out.fill(0);
 for(const i of [0,1]){
  const k=i?side:1-side;
  if(!k)continue;
  const a=i?z+.28*x:warp;
  sample(maps[0],.89*a+.39*weft,.88*weft-.36*a,k*.61);
  sample(maps[1],1.26*a-.36*weft,1.24*weft+.32*a,k*.39);
 }
 // Wear follows the boot tips and heels, folded edges, seat and knees.
 // Vary scratches at the fibre scale independently on the two legs.
 const rough=sin(3.84*warp+2.89*weft)*cos(2.96*weft-.8*warp);
 const exposed=shoe?smooth((z-89)/46)+smooth((-z-70)/27)*bell((y-43)/30):
  smooth(z/67)*bell((y-468)/66)+smooth(-z/85)*bell((y-835)/70);
 const weather=grit*13+2*rough+scratch*3+max(0,scratch+grit*.68+stain*.27-.77)*65;
 const worn=exposed*(10+3*scratch)+6*stain+2*drift+weather;
 let shadow=shoe?1-.29*bell((y-174)/21):1-.34*bell((y-849)/47);
 if(shoe){
  if(kind==='cap'&&z<94&&z>0)shadow*=.63;
  if(kind==='hide'&&y<30)shadow*=.65;
 }else{
  if(kind==='panel')shadow*=1-.42*bell((y-737)/13);
  if(kind==='drill')shadow*=1-.31*bell((y-613)/11)*smooth(lateral/40);
  shadow*=1-.23*bell((y-189)/18);
 }
 const tone=tones[kind];
 if(!tone)throw Error('Missing Senet material '+kind);
 const shade=(.134+.83*min(1.3,light))*tone*shadow;
 for(let c=0;c<3;c++)out[c]=(.66*out[c]+.34*[71,58,52][c]+worn*(1-c*.165))*shade;
}

export function finishSenetWorkwear(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured){
 if(!textured||!sheets.rear)return;
 const atlas=sheets.workwear??=senetWorkwear(sheets,views);
 const pigment=[0,0,0],tmp=[0,0,0];
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]];
  if(m.layer!=='trousers'&&m.layer!=='boots')continue;
  const p=i*4;
  senetScuff(atlas,m,xyz[3*i],xyz[3*i+1],xyz[3*i+2],pixels[p]/128,pigment,tmp);
  for(let c=0;c<3;c++)pixels[p+c]=pigment[c];
 }
}
