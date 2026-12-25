import {patternRow} from './cast-pattern.mjs';

const {sin,cos,abs}=Math;
// Taut upper bib at front row 188, widening into the hip wrap.
// The brass tools sit in a pocket on the exterior of this surface.
const bib=[
 [990,139,165],[1055,124,161],[1115,111,164],[1198,105,174],
 [1250,98,180],[1280,91,175],[1298,86,169]
];
export function mairBibWidth(y){return patternRow(bib,y)[0]}
export function mairBibFront(x,y){
 const [width,z]=patternRow(bib,y);
 const u=x/width;
 return z-(14+.034*(1298-y))*u*u+1.26*sin(x*.061+.007*y)+.83*sin(.135*x-.02*y)+
  .85*cos(.052*y+.026*x)*(.3+abs(u));
}
