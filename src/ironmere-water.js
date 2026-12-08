'use strict';

// The north and south ice deposits use different six-rock stencils. Values in
// the last column are the three local component rotations before the cube turn.
const verdantNorthStencil=[
 [10,[.2,.4,.2],[-35,-10,20]],[30,[.2,.8,.3],[45,20,0]],[30,[.4,-.7,-.2],[15,90,120]],
 [30,[-.3,-.3,.8],[85,0,185]],[10,[-.2,-.1,-.6],[105,160,25]],[60,[-.7,.4,-.4],[75,30,70]]
];
const verdantSouthStencil=[
 [30,[.1,.7,-.6],[35,10,160]],[10,[.6,.9,.3],[45,20,0]],[30,[.4,-.5,.7],[15,90,120]],
 [10,[-.3,-.8,.6],[85,0,185]],[30,[-.6,-.3,-.8],[105,160,25]],[30,[-.1,.1,-.1],[75,30,70]]
];
const verdantIceLane={first:1,yaw:136,from:'gate:Cortez',to:'Birmingham Station',rings:Array.from({length:9},(_,n)=>[40012-5209*n,-72513+5396*n])};
const verdantNorthVoids=[
 {pos:[19176,0,-50929],half:[799,799,30799],angle:136*Math.PI/180,cards:true},
 {pos:[39288,0,-43818],r:500},
 ...[[34821,-67124],[29426,-61693],[24381,-56304],[19192,-50924],[14004,-45540],[8775,-40159]].map(([x,z])=>({pos:[x,0,z],r:850})),
 {pos:[72540,0,-22973],r:600}
];
const verdantIceBounds={
 10:[[-10.110,-13.175,-7.898],[10.075,12.181,13.823]],30:[[-10.110,-13.811,-16.575],[11.461,14.761,13.888]],
 60:[[-25.366,-30.882,-32.506],[23.103,26.717,27.594]],chip:ironmereIceBounds.chip
};
function verdantIceField(id,name,pos,axes,angle,fill,empty,rows,voids,bandHeight,cards,widths,cardTint,cardAmbient,diffuse,ambient){
 const a=angle*Math.PI/180,field={id,name,kind:'asteroid field',pos,axes,r:Math.max(...axes),cos:Math.cos(a),sin:-Math.sin(a),
  fill,empty,voids,atlas:id==='north'?'art/verdant-water-ice.webp':'art/verdant-south-water.webp',slots:9,mineableGood:'Water',difficulty:10,bandHeight,cards,widths,cardTint,cardAmbient,
  sun:{...ironmereFieldSun,color:diffuse.map(n=>n/255)},ambient:[35,30,40].map(n=>(n+30)*ambient/(255*255)),
  stencil:rows.map(([size,offset,angles])=>({size,offset,basis:riftRockBasis(angles)}))};
 field.clear=(at,pad=0)=>voids.some(v=>insideIronmereClearing(v,at,pad));
 field.cardRegion={...field,worldContains:at=>insideMining(field,at)&&!voids.some(v=>v.cards&&insideIronmereClearing(v,at))};
 const band=rift5Band(pos,(axes[0]+axes[2])/2,bandHeight,3000,6,[1,1.35,15,17],[.6,.7,.7],2);
 // Offset each axis inward before rotating the equator in the source frame.
 const basis=riftRockBasis([0,angle,0]),rx=axes[0]-3000,rz=axes[2]-3000;
 band.spokes.forEach((spoke,i)=>{
  const t=i*2*Math.PI/band.spokes.length,x=Math.cos(t),z=Math.sin(t);
  spoke.pos=mountToWorld([rx*x,0,rz*z],pos,basis,1);spoke.normal=V.unit(worldWeaponAxis([x/rx,0,z/rz],basis));
 });
 field.band={...band,key:id,skyAmbient:[35/255,30/255,40/255],skyLight:[1,1,1],lightAxis:V.unit(V.sub(ironmereFieldSun.pos,pos))};
 return field;
}
const verdantNorthIce=verdantIceField('north','Verdant Harbor north ice',[45457,0,-44128],[25000,15000,45000],70,1400,.4,
 verdantNorthStencil,verdantNorthVoids,6000,400,[30,110],.6,1,[180,200,220],70);
const verdantSouthIce=verdantIceField('south','Verdant Harbor south ice',[46079,0,23375],[30000,15000,30000],0,1500,.5,
 verdantSouthStencil,[{pos:[21480,0,30606],r:600}],5000,300,[30,90],.5,1.5,[190,200,210],90);
const verdantIceFields=[verdantNorthIce,verdantSouthIce];
function ironmereIceFields(){return p.ironmereWaterSurvey?[ironmereIce,...verdantIceFields]:[ironmereIce]}
// The three physical regions are disjoint. Compare signed distances along
// the ray to each rotated ellipsoid instead of picking the nearest centre.
function nearIronmereDeposit(pos){
 let nearest=ironmereIce,least=Infinity;
 for(const f of ironmereIceFields()){
  const [x,y,z]=V.sub(pos,f.pos),s=Math.hypot((f.cos*x+f.sin*z)/f.axes[0],y/f.axes[1],(-f.sin*x+f.cos*z)/f.axes[2]);
  const excess=s?Math.hypot(x,y,z)*(1-1/s):-Math.min(...f.axes);
  if(excess<least){least=excess;nearest=f}
 }
 return nearest;
}
function verdantWaterPigment(x,y,z,phase){
 // Cobalt trapped inside pressure ice gives way to warm, frosted shear faces.
 const fault=5*y+1.8*x+.54*Math.sin(3.7*z-phase),seam=Math.max(0,1-3.1*Math.abs(Math.sin(fault*2.9+phase)));
 const plane=.5+.5*Math.cos(4*z+2*y-phase),frost=clamp(.38+.32*x-.25*z+.25*plane+.22*seam,0,1);
 return [.28+.56*frost+.14*seam,.49+.39*frost+.08*seam,.59+.34*frost+.06*seam];
}
