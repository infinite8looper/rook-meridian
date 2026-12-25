// JavaScript leaves the last bit of x**y to the engine. Node 22 uses V8's own
// port of fdlibm's e_pow.c; Node 26 calls the C library of the platform. The
// father 06 to 08 archives hash every bit of a mesh made with Node 22 on arm64,
// so that mesh takes its powers from here and is the same on either version.
//
// The steps follow pow() in V8 12.4, src/base/ieee754.cc. Two details are part
// of the archived result: the quotient near the end, which differs from
// fdlibm's, and the products that the arm64 compiler fuses with a sum, written
// here as fma. Do not correct either without rebuilding those archives.
//
// Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved.
// Permission to use, copy, modify, and distribute this software is freely
// granted, provided that this notice is preserved.
const cell=new DataView(new ArrayBuffer(8));
const high=x=>{cell.setFloat64(0,x);return cell.getInt32(0)};
const withHigh=(x,h)=>{cell.setFloat64(0,x);cell.setInt32(0,h);return cell.getFloat64(0)};
const trim=x=>{cell.setFloat64(0,x);cell.setInt32(4,0);return cell.getFloat64(0)};
const word=h=>withHigh(0,h);

// a*b+c rounded once (Boldo and Melquiond): the exact product and sums, with
// the small terms rounded to odd before the last addition.
export function fma(a,b,c){
 const p=a*b;
 let t=134217729*a;
 const ah=t-(t-a),al=a-ah;
 t=134217729*b;
 const bh=t-(t-b),bl=b-bh,e=((ah*bh-p)+ah*bl+al*bh)+al*bl;
 const th=c+e;
 t=th-c;
 const tl=(c-(th-t))+(e-t),vh=p+th;
 t=vh-p;
 const vl=(p-(vh-t))+(th-t);
 let z=tl+vl;
 t=z-tl;
 const rest=(tl-(z-t))+(vl-t);
 if(rest!==0){
  cell.setFloat64(0,z);
  const low=cell.getInt32(4);
  if(!(low&1)){
   // An even significand moves one step towards the part rounded away.
   if((rest>0)===(z>0))cell.setInt32(4,low|1);
   else {cell.setInt32(4,low-1);if(low===0)cell.setInt32(0,cell.getInt32(0)-1)}
   z=cell.getFloat64(0);
  }
 }
 return vh+z;
}
// c[0]+x*(c[1]+x*(c[2]+...))
const poly=(x,c)=>{let s=c.at(-1);for(let i=c.length-2;i>=0;i--)s=fma(x,s,c[i]);return s};

const bp=[1,1.5],dpH=[0,5.84962487220764160156e-01],dpL=[0,1.35003920212974897128e-08];
const L=[5.99999999999994648725e-01,4.28571428578550184252e-01,3.33333329818377432918e-01,
 2.72728123808534006489e-01,2.30660745775561754067e-01,2.06975017800338417784e-01];
const P=[1.66666666666666019037e-01,-2.77777777770155933842e-03,6.61375632143793436117e-05,
 -1.65339022054652515390e-06,4.13813679705723846039e-08];
const lg2=6.93147180559945286227e-01,lg2H=6.93147182464599609375e-01,lg2L=-1.90465429995776804525e-09;
const cp=9.61796693925975554329e-01,cpH=9.61796700954437255859e-01,cpL=-7.02846165095275826516e-09;

// Finite x>=0 and 0<y<2**31, with a result in the normal range.
export function pow(x,y){
 if(!(x>=0&&x<Infinity&&y>0&&y<2**31))throw RangeError('Unsupported power '+x+', '+y);
 if(x===0||x===1||y===1)return x;
 if(y===2)return x*x;
 if(y===.5)return Math.sqrt(x);

 // log2(x) as t1+t2.
 let n=0,ax=x,ix=high(ax);
 if(ix<0x00100000){ax*=2**53;n-=53;ix=high(ax)}
 n+=(ix>>20)-0x3ff;
 const j=ix&0x000fffff;
 let k=0;
 ix=j|0x3ff00000;
 if(j>=0xBB67A){n++;ix-=0x00100000}
 else if(j>0x3988E)k=1;
 ax=withHigh(ax,ix);
 let u=ax-bp[k],v=1/(ax+bp[k]);
 const ss=u*v,sH=trim(ss);
 let tH=word(((ix>>1)|0x20000000)+0x00080000+(k<<18)),tL=ax-(tH-bp[k]);
 const sL=v*fma(-sH,tL,fma(-sH,tH,u));
 let s2=ss*ss,r=s2*s2*poly(s2,L);
 r=fma(sL,sH+ss,r);
 s2=sH*sH;
 tH=trim(3+s2+r);
 tL=r-((tH-3)-s2);
 u=sH*tH;
 v=fma(sL,tH,tL*ss);
 let pH=trim(u+v),pL=v-(pH-u);
 const zH=cpH*pH,zL=fma(cpL,pH,pL*cp)+dpL[k];
 const t1=trim(((zH+zL)+dpH[k])+n),t2=zL-(((t1-n)-dpH[k])-zH);

 // 2**(y*(t1+t2)).
 const y1=trim(y);
 pL=fma(y-y1,t1,y*t2);
 pH=y1*t1;
 let z=pL+pH;
 if(!(z<1023&&z>-1021))throw RangeError('Unsupported power '+x+', '+y);
 const h=high(z),i=h&0x7fffffff;
 n=0;
 if(i>0x3fe00000){
  n=h+(0x00100000>>((i>>20)-0x3ff+1));
  const e=((n&0x7fffffff)>>20)-0x3ff;
  const whole=word(n&~(0x000fffff>>e));
  n=((n&0x000fffff)|0x00100000)>>(20-e);
  if(h<0)n=-n;
  pH-=whole;
 }
 let t=trim(pL+pH);
 u=t*lg2H;
 v=fma(pL-(t-pH),lg2,t*lg2L);
 z=u+v;
 const w=v-(z-u);
 t=z*z;
 const c=fma(-t,poly(t,P),z);
 r=(z*c)/((c-2)-fma(z,w,w));
 z=1-(r-z);
 return withHigh(z,high(z)+(n<<20));
}
