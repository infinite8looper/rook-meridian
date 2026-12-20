import {refineSkin} from './cast-subdivide.mjs';
import {eyes} from './tailor-layers.mjs';
import {grid} from './tailor-coat.mjs';
import {neckCut} from './cast-portrait.mjs';

export function porterBell(x){return Math.exp(-x*x)}
export function porterEase(t){t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
const g=porterBell,s=porterEase;

export function porterShape([x,y,z]){
 const d=x-.12,a=Math.abs(d),side=Math.sign(d);
 const rise=s((z-47)/36);
 // Measured eye corners, nasal sill and zygomatic shadow. The broad
 // malar plane turns inward sharply below her freckle band.
 const orbit=rise*g((a-32)/19)*g((y-1625)/8);
 const brow=rise*g((a-22)/30)*g((y-1641)/10);
 const bridge=rise*g(a/12)*g((y-1611)/30);
 const ala=s((z-92)/18)*g(a/18)*g((y-1585)/13);
 const cheek=rise*g((a-49)/22)*g((y-1600)/22);
 const mouth=s((z-85)/20)*g(a/27)*g((y-1557)/13);
 const corner=rise*g((a-20)/11)*g((y-1558)/13);
 const chin=s((z-56)/37)*g((y-1527)/13);
 const jaw=s((z-8)/28)*g((y-1550)/24)*g((a-54)/18);
 // Both lobes sit below the nose. Expand the compact hm08 fold in
 // depth and keep the upper rim close to the head in the front view.
 const ear=s((a-58)/13)*s((44-z)/21)*s((y-1555)/24)*s((1655-y)/26);
 const root=s((143-z)/62)*s((1549-y)/28)*s((y-1410)/63);
 const h=g((y-1520)/55);
 const xx=x+side*(orbit*.124*(a-31)+ala*.305*a+corner*3.1+cheek*.77+2.92*jaw
    -ear*(1.6+.097*(a-75)+4.2*g((y-1583)/8))+h*3.55*g((a-47)/12)*s((z+50)/60));
 const yy=y+orbit*(-.155*(y-1625)+.022*(a-30)+.42)+ala*5.85+mouth*.97-chin*4.9
    +ear*(.18*(y-1606)-.45)-27*s((1494-y)/52)*s((a-38)/40);
 const zz=z+rise*(1.95*g((y-1665)/30)+.75*g((y-1642)/20))+2.45*brow
    +orbit*1.67+bridge*2.36+ala*.72-1.86*g((y-1585)/5)*s((z-115)/13)+cheek*4.2+mouth*(2.7*g((y-1551)/5)-.58)-chin*1.14+corner*.45
    +ear*((z-8)*.36-1+(1600-y)*.13)+root*(11.2+4*g((z-44)/27));
 return [xx,yy,zz];
}
export function porterHead({body}){
 const base={...neckCut(body,1360),name:'Medical porter',kind:'skin',layer:'base'};
 base.vertices=base.vertices.map(porterShape);
 base.eyes=body.eyes.map(([x,y,z])=>[x,y+.78,z+1.37]);
 const skin=refineSkin(refineSkin(base,()=>.92),([x,y,z])=>y>1490&&z>-52?.75:null);
 const seal=grid('Inner mouth','mouth','base',36,22,(u,v)=>{
  const angle=(u-.5)*2*Math.PI,b=(v-.5)*10;
  return [21.5*Math.sin(angle),1559+b,104+7.35*Math.cos(angle)-.08*b*b];
 });
 // The rounded frontal point and short drop to the columella
 // come from the mean envelope of face-3 and face-5 at 1 mm intervals.
 for(const p of skin.vertices){
  const [x,y,z]=p,a=Math.abs(x);
  const tip=s((z-113)/14)*g(a/11.4);
  p[2]+=tip*(-5.45*g((y-1581)/3.7)-1.18*g((y-1595.5)/2.9)+.72*g((y-1602)/5));
  // Separate upper bow and lower vermilion. Avoid moving the
  // corners, which meet the cheek at much shallower depth.
  const bow=g((y-1565)/4.5),lower=g((y-1551)/4.2);
  p[2]+=s((z-105)/14)*g(a/19)*(2.6*bow+2.3*lower);
  p[1]+=s((z-109)/11)*g(a/20)*(.39*bow-.6*lower);
  const lateral=s((a-34)/10)*s((61-a)/13)*s((z-58)/17);
  p[2]-=lateral*4.73*g((y-1625)/7);
 }
 return [skin,seal,...eyes(skin.eyes).map(m=>({...m,layer:'base'}))];
}
