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
