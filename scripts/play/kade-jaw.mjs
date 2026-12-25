// Height in mm of the turn from cheek to jaw underside. Reconstruct the
// slope from both profiles. The front view constrains the turn towards
// the chin and the three-quarter views constrain its lateral curvature.
export function jawHeight(x,z){
 const lateral=Math.min(1.08,Math.abs(x-1.687)/50);
 const depth=Math.min(.98,Math.max(-.12,(96-z)/80));
 // Quadratic least squares through 33 back-projected shadow edges.
 // Blend with the profile slope near the throat, where the lateral
 // coordinate is least reliable and the neck occludes the jaw.
 const fit=1510.55+33.57*lateral*lateral-40.62*depth+44.95*depth*depth;
 const profile=1511+19.6*depth+9.92*depth*depth;
 const weight=.68-.45*Math.min(1,Math.max(0,depth*2));
 return profile+(fit-profile)*weight;
}

// Applied in calibrated coordinates. Sculpt the edge of the mandible
// and recess the throat behind it. No displacement on the ear bed,
// eye sockets or at the join of the neck and the liner.
export function lowerFace(p,oral=false){
 const [x,y,z]=p;
 if(y<=1462||y>=1584||z<=-12)return p;
 const limit=t=>Math.max(0,Math.min(1,t));
 const bell=t=>Math.exp(-t*t);
 const u=x-1.687,a=Math.abs(u),s=Math.sign(u);
 const t=limit((y-1462)/27)*limit((1584-y)/26)*limit((z+12)/26)*limit((77-a)/17);
 const h=y-jawHeight(x,z);
 const corner=bell((z-40)/35)*limit((a-17)/22);
 const jaw=bell((h-5)/14)*limit((z-10)/15);
 const throat=bell((h+22)/20)*limit((a-12)/17)*bell((z-22)/32);
 const chin=bell((y-1515)/16)*bell(a/24)*limit((z-69)/20);
 const underside=bell((y-1509)/9)*bell((z-91)/18)*bell(a/25);
 const taper=bell((y-1518)/14)*bell((a-28)/16)*limit((z-60)/19);
 const tip=bell((y-1513)/14)*bell(a/21)*limit((z-66)/31);
 const edge=bell((y-1539)/18)*bell(a/17)*limit((z-87)/20);
 const cheek=bell((y-1560)/17)*bell((a-55)/16)*limit((z-50)/22);
 const side=bell((a-42)/23)*bell((y-1536)/21)*limit((z-28)/28);
 const lip=bell((a-27)/13)*bell((y-1545)/12)*limit((z-79)/20);
 // Sectioning the lips shows a narrow slit 7 mm in front of the old
 // inner mouth. Bring its centre up against the back of the closed
 // lips. Follow the taper towards the corners without moving the skin.
 const seal=oral?8.45*bell(a/14.6)*bell((y-1544.25)/4.8)*limit((z-89)/9):0;
 return [
  x+s*t*limit(a/16)*(jaw*(.42+1.47*corner)+.24*side-3.1*throat-1.4*cheek-1.47*taper),
  y+t*(2.3*chin+.79*lip+.81*edge+.84*side-1.87*underside),
  z+t*(-2.6*side+3.6*tip+2.43*edge-3.5*lip)+seal
 ];
}
