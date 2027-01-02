'use strict';
const hearthBoothCups=[{x:-14.237,z:20.438,tone:'#9e9381',angle:1.246}];
// The short returns on the pressed strap leave an 89 mm opening.
// Model, hand target and clearance probes all use the same centreline.
const hearthCupHandle=[[.056,.116],[.084,.116],[.092,.114],[.099,.108],[.102,.099],
  [.102,.034],[.099,.025],[.092,.019],[.084,.017],[.048,.017]];
function hearthCupReach(t){
 const {x,z,angle}=hearthBoothCups[0],c=Math.cos(angle),s=Math.sin(angle);
 const across=[-s,0,c],front=[-c,0,-s],up=[0,1,0];
 const roll=arrivalEase(t,1.05,2.18)*Math.PI/2;
 const axes=[V.sub(V.mul(across,Math.cos(roll)),V.mul(up,Math.sin(roll))),
  V.add(V.mul(up,Math.cos(roll)),V.mul(across,Math.sin(roll))),front];
 // Approach the near face of the strap before closing the fingers behind it.
 const bend=arrivalEase(t,2.26,2.78),reach=arrivalEase(t,2.09,2.64);
 // The palm heel sits 30 mm over the oak. The arm solver locates
 // the wrist 85 mm behind the grip reference on the palm axis.
 const heel=[x+.214*c,.81,z+.214*s];
 const at=V.add(V.add(heel,V.mul(front,.085-.061*(1-reach))),V.mul(across,.024+.081*(1-bend)));
 at[1]+=.050*(1-bend);
 return {axes,at,bend};
}
const hearthBarOrigin=[-17.1,2.2,15.49];

// The window seat carries the bar's night stock behind the seat back,
// clear of the pressure glass and its lamp.
const hearthNightStock=[
 [20.692,.269,.036,3],[20.781,.314,.040,0],[20.902,.245,.042,1],
 [21.006,.273,.037,2],[21.092,.308,.038,0],[21.181,.302,.036,1]
];
const hearthRackTop=1.085;
// The slot beside the riser is empty. The feet sit across the brass
// rails and the bowls clear the seals of the tallest bottles below.
const hearthStemware=[20.683,20.777,20.963,21.058,21.154];
const hearthService={press:20.067,tab:20.493};
const hearthWindowLight={x:-13.057,y:hearthRackTop,z:20.245,glassZ:20.359};

// Build the shelf and its contact map from the same placements.
const hearthBarShelves=[1.13,1.94,2.59];
const hearthBarRisers=[11.13,15.01,18.25,20.23];
function stockHearthShelf(level,bottle){
   const y=hearthBarShelves[level],bottleTints=[0,1,1,3,2];
   for(let group=0;group<6;group++){
     if((level===0&&group<3)||(level===1&&group===1))continue;
     const count=2+(group*3+level)%4,type=bottleTints[(group+2*level)%5];
     for(let j=0;j<count;j++){
       const z=11.53+group*1.44+j*.18+.013*Math.sin(j*4.71+level);
       const kind=(j===count-1&&group%2)||j===2?(type+1+level%2)%4:type;
       bottle(-21.54+.084*Math.cos(j*3.45+level),y,z,.219+.044*((group+level)%4)+.034*Math.cos(j*9+group),.047+.007*kind,kind);
     }
   }
   // Reserve bottles behind the open groups. Leave gaps for the
   // risers, clean mugs, coffee machine and the lower shelf's sink end.
   for(let j=0;j<35;j++){
     const z=11.43+j*.248+.024*Math.sin(j*62+level);
     if((!level&&(z<14.72||z>19.28))||Math.cos(j*2.39+level)<-.48)continue;
     if([12.02,14.38,16.74,19.10,...hearthBarRisers].some(post=>Math.abs(z-post)<.134))continue;
     bottle(-21.746,y,z,.306+.094*Math.sin(j*1.73+level),.049+.009*(j%3),(2*level+j)%4,true);
   }
}

// The public bar occupies the two glazed bays on the west wall of the
// rescue apron. Coordinates are shared with admissions, including its ward.
const hearthPrintLimits=[[.167,.518],[.222,.47],[.121,.478],[.209,.482]];
// Scale the engraved plate against each actual bottle. A round seal
// spans the same surface distance along the arc as up the paper.
function hearthPrintScale(slot){
 const [,h,r,i]=hearthNightStock[slot],[low,high]=hearthPrintLimits[i];
 return 4*h*(high-low)/(.964*2*Math.PI*r*1.017);
}
// The letters, engraved views and side panels are printed once. Use a
// power-of-two sheet so small type fades into the ink at aisle distance.
function hearthBottlePaper(){
 const sheet=document.createElement('canvas');sheet.width=sheet.height=1024;
 const g=sheet.getContext('2d');
 const names=['LANTERN','GREYHAVEN','RED SOUND','NIGHT TIDE'];
 const stock=['PEAR CORDIAL','ORCHARD BITTER','SPICED CHERRY','SALT & LIME'];
 const inks=['#123136','#602123','#f5dba3','#f2ce8b'];
 const papers=['#d6c399','#e1b763','#872c22','#1d3933'];
 for(const [slot,[,,,i]] of hearthNightStock.entries()){
   g.save();g.translate(256+512*(slot%2),128+256*Math.floor(slot/2));g.scale(.5,1);
   const ink=inks[i],paper=papers[i],gold=i<2?'#976020':'#bc8444';
   g.fillStyle=paper;g.fillRect(-512,-128,1024,256);
   g.fillStyle=g.strokeStyle=ink;g.textAlign='center';
   for(const s of [-1,1]){
     g.fillRect(-512,s*111-4,1024,8);
     g.fillRect(-512,s*102,1024,2);
     const center=s*310;
     g.strokeRect(center-89,-88,178,176);
     g.font='bold 15px Georgia,serif';
     g.fillText(s<0?'HEARTH':'BATCH   0'+(7+i),center,-57);
     g.font='12px Georgia,serif';
     ['East landing • Night shift','Bottled at the old quay','Return glass to the bar'].forEach((t,j)=>g.fillText(t,center,-24+j*16,158));
     g.font='italic 21px Georgia,serif';g.fillText('O. Pruett',center,60);
   }
   g.scale(hearthPrintScale(slot),1);
   g.fillStyle=gold;
   for(let j=0;j<32;j++){
     g.rotate(Math.PI/16);g.fillRect(-1,58,2,13);
   }
   g.fillStyle=g.strokeStyle=ink;
   for(const r of [48,54]){
     g.lineWidth=r===48?1.5:4;
     g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.stroke();
   }
   // Cut a channel through the engraved water under each harbour tower.
   for(let j=0;j<6;j++){
     const half=40-j*3,gap=5+4*Math.cos(j*2);
     g.fillRect(-half,12+j*4,half-gap,2);
     g.fillRect(gap,12+j*4,half-gap,2);
   }
   g.fillRect(-7,-12,14,21);g.fillRect(-14,-18,28,5);
   g.fillRect(-2,-38,4,14);g.fillRect(-10,-24,20,5);
   g.fillRect(-32,5,64,5);
   g.beginPath();g.moveTo(-12,-14);g.lineTo(-42,-7);g.lineTo(-39,-20);g.fill();
   g.font='bold 25px Georgia,serif';g.fillText(names[i],0,-72,202);
   g.font='bold 16px Georgia,serif';g.fillText(stock[i],0,88,204);
   g.restore();
 }
 return sheet;
}

function buildHearthBar({mesh,box,tube,join,cap,quad,mean,add,panel}){
 const m=mesh(),wood='#72563e',brass='#af8c55',iron='#3c443f',hide='#774e43',boards='#4a3423';
 m.labels=mesh();m.labels.uv=[];m.labels.surfaceAtlas='paper/hearth-stock';
 m.panes=mesh();m.surfaceAtlas='art/hearth-bar-materials.webp';m.closedSolids=true;
 const metals=new Set([brass,iron,'#957448','#85683c','#817f70','#a9a69a','#7c8176','#89928a','#9e9381']);
 const glassColors=new Set(['#4a6749','#765239','#638182','#7d794f']);
 const finish=tone=>metals.has(tone)?-4:glassColors.has(tone)?-5:0;
 const board=(p,size,swatch=0)=>{
   const tone=[wood,hide,brass,boards][swatch];
   if(swatch===3){
     // The last quarter holds the strapped wall boards beside the narrow
     // floorboards, which run across the room.
     const start=m.p.length,flat=size[1]<Math.min(size[0],size[2]),part=(k,side)=>side+.008+.484*clamp(k,0,1);
     box(m,p,size,tone);
     mapSurfaceTriangles(m,start,m.p.length,(x,y,z,c)=>{
       const [u,v,w]=[x,y,z].map((k,i)=>.5+(k-p[i])/size[i]);
       if(flat)return atlasQuarter(3,part(w,.5),u);
       return atlasQuarter(3,part(Math.abs(c[0]-p[0])/size[0]>.49?w:u,0),1-v);
     });
     return;
   }
   if(swatch)return panel(m,p,size,tone,swatch);
   // Cut the long boards into planks and run the grain down the long edge.
   // A full tile covers about 1.6 metres, including on the narrow fascias.
   const axis=size[0]>size[2]?0:2,count=Math.ceil(size[axis]/1.85);
   for(let i=0;i<count;i++){
     const at=p.slice(),dims=size.slice(),step=size[axis]/count;
     at[axis]+=(i+.5-count*.5)*step;dims[axis]=step;
     const start=m.p.length;box(m,at,dims,tone);
     mapSurfaceTriangles(m,start,m.p.length,(x,y,z,c)=>{
       const d=[x,y,z],ratio=c.map((v,k)=>Math.abs(v-at[k])/dims[k]);
       const face=ratio.indexOf(Math.max(...ratio)),a=face===axis?2-axis:axis,b=3-face-a;
       const grain=.94/Math.max(1.55,dims[a]),cross=.94/Math.max(1.45,dims[b]);
       const offset=Math.sin(at[0]*7+at[2]*15+at[1]*21)*(.47-dims[b]*cross*.5);
       return atlasQuarter(0,.5+grain*(d[a]-at[a]),.5+offset-cross*(d[b]-at[b]));
     });
   }
 };
 // Smooth around the axis, retaining the actual changes of slope at
 // shoulders and rims. Flat end faces and small hex fittings stay crisp.
 const turn=(start,axis,a,b)=>{
   const i=(axis+1)%3,k=(axis+2)%3;
   for(let j=start;j<m.p.length;j+=3){
     const nx=m.p[j+i]-a,nz=m.p[j+k]-b,r=Math.hypot(nx,nz);
     const dot=nx*m.n[j+i]+nz*m.n[j+k];
     if(!r||Math.abs(dot)<1e-8)continue;
     const scale=Math.sign(dot)*Math.hypot(m.n[j+i],m.n[j+k])/r;
     m.n[j+i]=nx*scale;m.n[j+k]=nz*scale;
   }
 };
 const rod=(a,b,r,tone=brass,n=12)=>{
   const start=m.p.length;
   tube(m,a,b,r,r,tone,n,finish(tone));
   if(n<10)return;
   for(let i=0;i<3;i++)if(a[(i+1)%3]===b[(i+1)%3]&&a[(i+2)%3]===b[(i+2)%3]){
     turn(start,i,a[(i+1)%3],a[(i+2)%3]);break;
   }
 };
 const profile=(x,z,rows,color,n=24,em=finish(color))=>{
   const start=m.p.length;
   const rings=rows.map(([y,r])=>Array.from({length:n},(_,i)=>{
     const a=i*2*Math.PI/n;return [x+r*Math.cos(a),y,z+r*Math.sin(a)];
   }));
   for(let j=1;j<rings.length;j++)join(m,rings[j-1],rings[j],color,em);
   const inside=[x,(rows[0][0]+rows.at(-1)[0])*.5,z];
   cap(m,rings[0],color,em,inside);cap(m,rings.at(-1),color,em,inside);
   turn(start,1,z,x);
 };
 function bottle(x,y,z,h,r,i,reserve=false,face=0,slot=-1){
   const glass=['#4a6749','#765239','#638182','#7d794f'][i%4];
   const bulb=[.59,.52,.64,.55][i],neck=[.32,.39,.28,.44][i],near=slot>=0,n=near?40:reserve?12:24;
   const shoulder=near?Array.from({length:10},(_,j)=>{
     const t=(j+1)/11;
     return [bulb+(.79-bulb)*t,1-(1-neck-.025)*t*t*(3-2*t)];
   }):[[bulb+.045,.965],[.747,neck+.15]];
   profile(x,z,[[0,.80],[.017,.94],[.046,1],[bulb,1],...shoulder,
     [.79,neck+.025],[.817,neck],[.937,neck],[.949,neck+.07],[.99,neck+.07],[1,neck]]
     .map(([v,w])=>[y+h*v,r*w]),glass,n);
   const paper=['#cbc6af','#d7b578','#843628','#344a3e'][i],ink=['#153f46','#642822','#edce8b','#dbc594'][i];
   const band=(lo,hi,w,tone)=>rod([x,y+h*lo,z],[x,y+h*hi,z],r*w,tone,n);
   if(reserve){
     band(.97,1.03,neck+.09,iron);
     band(.81,.90,neck+.033,ink);
     band(.21,.38,1.016,i===1?'#884b26':'#534036');
     return;
   }
   const [low,high]=hearthPrintLimits[i];
   const angle=face+(near?.49:1.12)*Math.sin(72*z+19*y),at=(u,v,w)=>[x+r*u*Math.cos(angle+w),y+h*v,z+r*u*Math.sin(angle+w)];
   if(near){
     const wrap=m.labels;
     const rows=[[low,1.019],[low+.006,1.017],[high,1.017]];
     for(let k=1;k<rows.length;k++)for(let j=0;j<n;j++){
       // Duplicate vertices on the back seam. No face interpolates
       // across the entire print, even on a turned bottle.
       const pos=(col,row)=>at(rows[row][1],rows[row][0],2*Math.PI*(col/n-.5));
       const a=pos(j,k-1),b=pos(j+1,k-1),c=pos(j+1,k),d=pos(j,k);
       const start=wrap.p.length;
       quad(wrap,a,d,c,b,paper,-11,[x,y+h*.32,z]);
       for(let t=start;t<wrap.p.length;t+=3){
         const dx=wrap.p[t]-x,dz=wrap.p[t+2]-z,len=Math.hypot(dx,dz);
         const next=Math.hypot(wrap.p[t]-b[0],wrap.p[t+2]-b[2])<r*.01;
         wrap.n[t]=dx/len;wrap.n[t+1]=0;wrap.n[t+2]=dz/len;
         const vertical=(high-(wrap.p[t+1]-y)/h)/(high-low);
         wrap.uv.push((slot%2+(j+Number(next))/n)/2,(Math.floor(slot/2)+.018+.964*vertical)/4);
       }
     }
   }else{
     band(low,high,1.017,paper);
     band(low+.01,low+.027,1.023,ink);band(high-.025,high-.01,1.023,ink);
   }
   band(.84,.922,neck+.016,ink);band(.862,.878,neck+.023,brass);
   band(.985,1.028,neck+.048,i%2?brass:iron);
   if(near){
     const foil=i===1?'#dca855':'#b6975e';
     band(.063,.075,1.004,glass);band(.926,.94,neck+.026,brass);
     band(.978,.99,neck+.093,foil);band(1.022,1.032,neck+.061,iron);
     for(let j=0;j<24;j++){
       const a=j*Math.PI/12;
       rod(at(neck+.05,.996,a),at(neck+.05,1.02,a),.00091,foil,5);
     }
     return;
   }
   const seal=at(1.012,.34,0);
   for(const side of [-1,1])for(let j=0;j<3;j++){
     const edge=q=>at(1.035,.34+.034*(j-1),side*q);
     rod(edge(.41),edge(j===1?.79:.66),.0018,ink,5);
   }
   if(i%2){
     rod(seal,at(1.055,.34,0),r*.30,ink,i===1?16:4);
     rod(at(1.055,.34,0),at(1.068,.34,0),r*.19,paper,i===1?5:12);
   }else{
     for(const side of [-1,1])rod(at(1.04,.276,.25*side),at(1.04,.406,0),.003,ink,6);
     rod(at(1.04,.291,-.27),at(1.04,.291,.27),.0023,ink,6);
   }
   if(i===1||i===0)band(.125,.145,1.009,ink);
 }
 function mug(x,y,z,tone='#7c8176',angle=.24+.32*Math.sin(z*9),gripped=false){
   // Rolled steel lip, inset liquid and a worn foot ring.
   const shell=[[y,.044],[y+.004,.048],[y+.010,.052],[y+.026,.053],[y+.104,.057],
     [y+.122,.058],[y+.124,.0598],[y+.127,.0602],[y+.129,.0598],[y+.1302,.059],[y+.131,.0576],[y+.1306,.056],[y+.129,.055],[y+.126,.055],[y+.116,.053]];
   const sides=gripped?88:36,TAU=Math.PI*2;
   const circle=(h,r)=>Array.from({length:sides},(_,i)=>[x+r*Math.cos(i*TAU/sides),h,z+r*Math.sin(i*TAU/sides)]);
   const rings=shell.map(([h,r])=>circle(h,r));cap(m,rings[0],tone,0,[x,y+.04,z]);
   // Follow the sheet over the crown and down the inner wall. A reference
   // point on the cylinder axis flips the winding at the top of the roll.
   const normals=shell.map(([h,r],i)=>{
     const a=shell[Math.max(0,i-1)],b=shell[Math.min(i+1,shell.length-1)];
     const dh=b[0]-a[0],dr=b[1]-a[1],len=Math.hypot(dh,dr);
     return [dh/(len*r),-dr/len];
   });
   for(let i=1;i<rings.length;i++){
     const from=m.p.length,a=rings[i-1],b=rings[i];
     for(let j=0;j<sides;j++){
       const k=(j+1)%sides;
       quad(m,a[j],b[j],b[k],a[k],i>10?'#38312d':i>5?'#a9a69a':tone,i<6?-6:i<13?-4:0);
     }
     for(let j=from;j<m.p.length;j+=3){
       const [scale,ny]=normals[m.p[j+1]===shell[i][0]?i:i-1];
       m.n[j]=(m.p[j]-x)*scale;m.n[j+1]=ny;m.n[j+2]=(m.p[j+2]-z)*scale;
     }
   }
   // The drink darkens away from the window. Give the meniscus a
   // separate sloped rim so that a narrow glint moves with the eye.
   const drink=circle(y+.1135,.0498);
   // The liquid climbs the wall. Face the triangles inward and up so
   // the software camera sees the same highlight as the GPU.
   let inner=drink;
   for(const outer of [circle(y+.1138,.0514),circle(y+.1146,.0524),rings.at(-1)]){
     const from=m.p.length;
     for(let j=0;j<sides;j++){
       const k=(j+1)%sides;
       quad(m,inner[j],inner[k],outer[k],outer[j],'#462412',-9);
     }
     turn(from,1,z,x);inner=outer;
   }
   cap(m,drink,'#25180f',-9,[x,y+.108,z]);
   // A continuous rolled strap with a returned end at each rivet.
   // Form its cross-sections perpendicular to the tangent of the bend.
   const c=Math.cos(angle),s=Math.sin(angle);
   const point=(u,v,w)=>[x+c*u-s*w,y+v,z+s*u+c*w];
   const handle=gripped?hearthCupHandle:[[.051,.103],[.078,.103],[.087,.101],[.094,.095],[.097,.087],
     [.096,.052],[.093,.042],[.087,.035],[.08,.032],[.048,.032]];
   const sections=gripped?24:10;
   const strip=handle.map(([u,v],i)=>{
     const a=handle[Math.max(0,i-1)],b=handle[Math.min(handle.length-1,i+1)];
     const phi=Math.atan2(b[1]-a[1],b[0]-a[0]);
     return Array.from({length:sections},(_,j)=>{
       const h=.0048*Math.cos(j*TAU/sections);
       return point(u-h*Math.sin(phi),v+h*Math.cos(phi),.010*Math.sin(j*TAU/sections));
     });
   });
   for(let j=1;j<strip.length;j++)join(m,strip[j-1],strip[j],'#817f70',-4);
   // Swaged sockets and two concentric beads where the handle meets
   // the wall. Keep them inside the existing rivet head and hand gap.
   if(gripped)for(const [,v] of [handle[0],handle.at(-1)]){
     const seat=v>.1?.057:.052;
     tube(m,point(seat-.001,v,0),point(seat+.001,v,0),.012,.0105,iron,32,-4);
     tube(m,point(seat+.001,v,0),point(seat+.002,v,0),.0105,.0085,'#a9a69a',32,-4);
   }
   for(const [end,v] of [handle[0],handle.at(-1)]){
     const u=gripped&&v>.1?.051:end;
     rod(point(u+.005,v,0),point(u+.011,v,0),.0085,iron,20);
     rod(point(u+.011,v,0),point(u+.014,v,0),.006,brass,10);
   }
   rod([x,y+.007,z],[x,y+.012,z],.0525,iron,sides);
   join(m,circle(y+.109,.058),circle(y+.112,.058),'#817f70',-4);
 }
 function tableLamp(x,z,y){
   // Low hurricane glass like the light between the two patrons. A
   // rolled foot, ventilated socket and narrow rim frame the diffuser.
   const foot=rows=>profile(x,z,rows.map(([h,r])=>[y+h,r]),iron,48);
   foot([[0,.047],[.002,.052],[.006,.054],[.015,.054],[.018,.052],[.022,.048],[.027,.048]]);
   rod([x,y+.005,z],[x,y+.008,z],.0545,brass,48);
   for(let j=0;j<16;j++){
     const a=j*Math.PI/8,c=Math.cos(a),s=Math.sin(a);
     rod([x+.047*c,y+.014,z+.047*s],[x+.055*c,y+.014,z+.055*s],.0021,'#241914',8);
   }
   // Round the lip back down inside the shade. Leave the opening
   // uncapped so the well is visible from the standing camera.
   const ring=(h,r)=>Array.from({length:64},(_,i)=>{
     const a=i*Math.PI/32,b=r+.00033*Math.cos(16*a);
     return [x+b*Math.cos(a),y+h,z+b*Math.sin(a)];
   });
   const rings=[[.024,.045],[.028,.047],[.032,.048],[.122,.049],[.126,.0485],[.128,.047],
     [.128,.045],[.126,.0435],[.121,.043],[.032,.042]].map(row=>ring(...row));
   for(let j=1;j<rings.length;j++){
     const a=rings[j-1],b=rings[j];
     for(let i=0;i<64;i++){
       const k=(i+1)%64;
       const ref=j<6?[x,y+.076,z]:[x+1.4*(a[i][0]-x),y+.076,z+1.4*(a[i][2]-z)];
       quad(m,a[i],a[k],b[k],b[i],'#d6954b',-8,ref);
     }
   }
   cap(m,rings.at(-1),'#e9b463',.45,[x,y,z]);
   profile(x,z,[[y+.029,.023],[y+.048,.024],[y+.071,.018],[y+.079,.008]],'#ffdc96',32,1.1);
   for(const side of [-1,1]){
     const a=.67+side*1.57,dx=.049*Math.cos(a),dz=.049*Math.sin(a);
     rod([x+dx,y+.018,z+dz],[x+dx,y+.123,z+dz],.0018,'#85683c',8);
   }
 }
 // The flanged stanchions bolt through the plinth behind the bench.
 // Two rails retain the bottles when traffic shakes the admissions deck.
 function nightRack(){
   const x=-13.057,y=hearthRackTop,mid=20.934;
   for(const z of [20.615,21.253]){
     for(const dx of [-.075,.075]){
       const at=x+dx;
       rod([at,.001,z],[at,1.632,z],.012,iron);
       for(const h of [.004,.435,.996,1.091,1.596]){
         rod([at,h,z],[at,h+.017,z],.019,brass);
       }
       rod([at,.001,z],[at,.029,z],.041,iron,20);
       if(dx<0)rod([at,.458,z],[-13.24,.458,z],.014,brass);
     }
     for(const h of [1.119,1.275])rod([x-.075,h,z],[x+.075,h,z],.005,brass,8);
   }
   for(const height of [y,1.623]){
     board([x,height-.018,mid],[.195,.036,.698]);
     rod([x-.098,height-.008,20.585],[x-.098,height-.008,21.283],.006,brass);
   }
   // Recess the diffuser behind an iron lip and secure both ends.
   box(m,[x,1.58,mid],[.073,.018,.614],iron);
   tube(m,[x,1.564,20.644],[x,1.564,21.224],.009,.009,'#ffbc72',12,.33);
   for(const z of [20.645,21.223])box(m,[x,1.563,z],[.05,.041,.019],iron);
   rod([x-.075,1.566,20.615],[x-.075,1.566,21.253],.016,iron);
   rod([x-.075,1.547,20.615],[x-.075,1.547,21.253],.004,brass);
   for(const sign of [-1,1]){
     const u=x+.075*sign;
     for(const h of [1.119,1.275]){
       rod([u,h,20.615],[u,h,21.253],.005,brass);
       for(const z of [20.615,21.253])rod([u,h-.009,z],[u,h+.009,z],.016,iron);
     }
   }
   // Rounded feet, stem collars, cut bowls and a fire-polished edge.
   for(const dir of [-1,1]){
     const u=x+dir*.017;
     rod([u,1.532,20.635],[u,1.532,21.233],.003,brass);
     for(const z of [20.641,21.227]){
       rod([u,1.532,z],[u,1.591,z],.003,brass);
       rod([u,1.580,z],[u,1.591,z],.008,iron);
     }
   }
   for(const z of hearthStemware){
     profile(x,z,[[1.437,.027],[1.439,.028],[1.444,.028],[1.456,.031],[1.465,.031],
       [1.474,.028],[1.481,.022],[1.488,.009],[1.492,.005],[1.496,.003],
       [1.521,.003],[1.526,.005],[1.530,.009],[1.534,.021],[1.535,.026],
       [1.537,.026],[1.538,.024]],'#638182',32,-13);
     rod([x,1.443,z],[x,1.4445,z],.0285,brass,32);
   }
   for(const [slot,[z,h,r,i]] of hearthNightStock.entries())bottle(x,y,z,h,r,i,false,Math.PI,slot);
 }
 // The far light belongs on the narrow return behind the bench. Two
 // saddles clamp it to the back rail, clear of the ward sightline.
 // The serving alcove is bolted to the two dry-side sill cleats.
 // Both arches stand clear of the glazing and the diagonal pressure ribs.
 function servingArch(){
   const x=-12.694,mid=19.79,r=.756,spring=1.265;
   const pin=(y,z,radius)=>{
     rod([x-.053,y,z],[x-.062,y,z],radius*1.38,'#252729',12);
     rod([x-.062,y,z],[x-.069,y,z],radius,'#a9a69a',6);
   };
   for(const side of [-1,1]){
     const z=mid+r*side;
     board([x,1.043,z],[.106,.444,.103],3);
     box(m,[x,.855,z],[.157,.068,.148],iron);
     box(m,[x+.125,.864,z],[.196,.039,.087],iron);
     for(const h of [.91,1.218]){
       box(m,[x,h,z],[.117,.034,.119],'#4a443c');
       pin(h,z,.010);
     }
     for(const dz of [-.046,.046])rod([x-.054,.882,z+dz],[x-.054,spring,z+dz],.008,brass,12);
   }
   const arch=(t,y,dx=0)=>[x+dx,spring+(.574+y)*Math.sin(t),mid+(r+y)*Math.cos(t)];
   for(let j=0;j<40;j++){
     const a=j*Math.PI/40,b=(j+1)*Math.PI/40;
     const end=t=>[arch(t,-.049,-.053),arch(t,.049,-.053),arch(t,.049,.053),arch(t,-.049,.053)];
     const front=end(a),back=end(b);
     join(m,front,back,'#454844');
     for(const y of [-.046,.046])rod(arch(a,y,-.054),arch(b,y,-.054),.008,y<0?brass:iron,8);
     if(j%3===1){
       const [,h,z]=arch((a+b)*.5,0);
       pin(h,z,.008);
     }
     if(j===0)cap(m,front,iron,arch(b,0));
     if(j===39)cap(m,back,iron,arch(a,0));
   }
   // Gimballed oil lamp, milk glass under a copper canopy. The outer
   // guard runs from the spun rim down to the cup at the lower pivot.
   const z=mid+r;
   box(m,[x-.04,1.506,z],[.137,.244,.101],iron);
   // Bridge the widening gap from the straight plate to the curved rib.
   for(const h of [1.424,1.589]){
     const theta=Math.asin((h-spring)/.574);
     const foot=arch(theta,0,-.053);
     box(m,[x-.066,h,(z+foot[2])*.5],[.032,.038,z-foot[2]+.039],iron);
     pin(h,foot[2],.011);
     rod([x-.084,h,z],[x-.178,h,z],.011,brass);
     rod([x-.108,h,z],[x-.127,h,z],.019,iron,16);
   }
   const at=x-.178;
   profile(at,z,[[1.397,.012],[1.413,.021],[1.429,.023],[1.441,.041],[1.45,.04],
     [1.455,.031],[1.548,.031],[1.551,.056],[1.56,.056],[1.582,.023],[1.605,.016]],iron,32);
   profile(at,z,[[1.448,.034],[1.46,.043],[1.479,.047],[1.532,.045],[1.551,.036]],'#ffcf85',36,-10);
   for(let i=0;i<10;i++){
     const angle=i*Math.PI/5,point=(h,r)=>[at+r*Math.sin(angle),h,z+r*Math.cos(angle)];
     rod(point(1.433,.021),point(1.46,.053),.0026,brass,8);
     rod(point(1.46,.053),point(1.554,.053),.0026,iron,8);
   }
   for(const y of [1.463,1.501,1.539]){
     const rail=i=>[at+.053*Math.sin(i*Math.PI/15),y,z+.053*Math.cos(i*Math.PI/15)];
     for(let i=0;i<30;i++)rod(rail(i),rail(i+1),.0021,brass,6);
   }
 }
 // The night porter leaves a press and the tab book on the return.
 // The second cup is already cleared. Keep the spout clear of the
 // lamp and a clean strip in front of both actors.
 function nightService(){
   const {x,y}=hearthWindowLight,{press:z,tab}=hearthService;
   const lathe=(rows,tone)=>profile(x,z,rows.map(([h,r])=>[y+h,r]),tone,36);
   lathe([[0,.046],[.003,.052],[.008,.054],[.012,.053],[.016,.05],
     [.024,.049],[.086,.047],[.131,.043],[.147,.038],[.153,.036],
     [.16,.037],[.164,.041],[.17,.041]],'#89928a');
   for(const [h,r] of [[.012,.054],[.048,.049],[.126,.044],[.166,.043]]){
     lathe([[h-.003,r-.002],[h-.002,r],[h+.002,r],[h+.003,r-.002]],brass);
   }
   lathe([[.17,.041],[.175,.0415],[.18,.034],[.184,.024],[.186,.009]],iron);
   lathe([[.185,.007],[.202,.005],[.204,.014],[.21,.016],[.215,.013]],brass);
   const point=(v,d)=>[x-.28*d,y+v,z-.96*d];
   const handle=[[.135,.038],[.14,.064],[.138,.081],[.129,.087],[.115,.089],
     [.087,.085],[.063,.078],[.052,.068],[.048,.047]];
   for(let j=1;j<handle.length;j++)
     rod(point(...handle[j-1]),point(...handle[j]),j>2&&j<7?.008:.005,j>2&&j<7?'#4a3020':brass,10);
   for(const [v,d] of [handle[0],handle.at(-1)])
     rod(point(v,d),point(v,d+.011),.011,iron,16);
   // Taper the spout through the bend and turn a dark opening back
   // into its flared end so the standing view can see the hollow lip.
   const spout=[[.059,-.038,.021],[.068,-.051,.019],[.091,-.065,.015],
     [.127,-.073,.012],[.148,-.081,.011],[.159,-.093,.014]];
   for(let j=1;j<spout.length;j++){
     const a=spout[j-1],b=spout[j];
     tube(m,point(...a),point(...b),a[2],b[2],brass,18,-4);
   }
   rod(point(.159,-.093),point(.1597,-.0938),.011,'#1c1612',18);
   // Bound tab book. Offset the paper signatures and leave two
   // narrow checks protruding through the fore edge.
   for(const h of [.003,.027])board([x,y+h,tab],[.153,.006,.139],1);
   for(let j=0;j<6;j++){
     const d=.001*Math.sin(j*4);
     box(m,[x+d,y+.0075+.003*j,tab],[.145,.003,.13+d],j%3?'#bba47c':'#92816b');
   }
   rod([x+.069,y+.015,tab-.069],[x+.069,y+.015,tab+.069],.015,'#4c3020',16);
   for(const d of [-.046,.042]){
     const at=tab+d;
     box(m,[x-.047,y+.015+d*.06,at],[.097,.001,.032],'#d7bc90');
     for(let i=0;i<4;i++)box(m,[x-.091+i*.003,y+.0156+d*.06,at],[.001,.0003,i===2?.011:.021],'#592a20');
   }
   for(const d of [-.058,.058]){
     const at=tab+d;
     box(m,[x-.068,y+.0305,at],[.019,.002,.021],brass);
     rod([x-.067,y+.031,at],[x-.067,y+.033,at],.003,iron,8);
   }
   // Pencil retained under the elastic, parallel to the spine.
   rod([x+.016,y+.034,tab-.073],[x+.016,y+.034,tab+.055],.004,'#bf7e36',6);
   tube(m,[x+.016,y+.034,tab+.055],[x+.016,y+.034,tab+.067],.004,.0007,'#e6c998',6);
   for(const sign of [-1,1]){
     const at=tab+sign*.036;
     for(const offset of [-.009,.009])
       box(m,[x+.016+offset,y+.034,at],[.002,.009,.012],iron);
     box(m,[x+.016,y+.039,at],[.020,.002,.012],iron);
   }
 }
 function windowReturn(){
   const {x,y,z,glassZ}=hearthWindowLight;
   board([x,y-.018,20.25],[.195,.036,.668]);
   rod([x-.098,y-.008,19.916],[x-.098,y-.008,20.585],.006,brass);
   for(const at of [19.968,20.528]){
     box(m,[x,.994,at],[.032,.146,.034],iron);
     rod([x,.927,at],[-13.152,1.048,at],.008,brass);
     rod([-13.22,1.056,at-.014],[-13.22,1.056,at+.014],.021,iron,24);
     rod([-13.22,1.056,at],[x,1.056,at],.009,iron);
     rod([x-.022,1.015,at],[x+.022,1.015,at],.008,brass,6);
   }
   tableLamp(x,z,y);
   // Pressed amber tumbler. Carry the profile over a polished lip and
   // back into the well. A separate meniscus catches the pane at the rim.
   const ring=(h,r)=>Array.from({length:48},(_,i)=>{
     const a=i*Math.PI/24;
     return [x+r*Math.cos(a),y+h,glassZ+r*Math.sin(a)];
   });
   const rows=[[0,.031],[.002,.035],[.006,.036],[.014,.036],[.018,.035],
     [.096,.039],[.141,.041],[.144,.0405],[.145,.039],[.144,.038],[.14,.0375],[.095,.0355]];
   const rings=rows.map(row=>ring(...row)),start=m.p.length;
   for(let i=1;i<rings.length;i++){
     const a=rings[i-1],b=rings[i];
     for(let j=0;j<a.length;j++){
       const k=(j+1)%a.length;
       const inside=i<9?[x,y+.07,glassZ]:[2*a[j][0]-x,y+.07,2*a[j][2]-glassZ];
       quad(m,a[j],a[k],b[k],b[j],i<6?'#80401e':'#8d989a',-12,inside);
     }
   }
   turn(start,1,glassZ,x);
   const pool=ring(.0935,.032);
   join(m,rings.at(-1),pool,'#854016',-9);
   cap(m,pool,'#4f2410',-9,[x,y,glassZ]);
   cap(m,rings[0],iron,0,[x,y+.01,glassZ]);
 }
 function boothTable(x,z){
   // Continuous oak grain over an eased edge with rounded plan corners.
   // The brass rubbing strip sits in the darker skirt below the lip.
   const rim=(y,offset)=>{
     const points=[];
     for(let corner=0;corner<4;corner++){
       const a=corner*Math.PI/2,dx=corner===0||corner===3?.80:-.80,dz=corner<2?.385:-.385;
       for(let i=0;i<=9;i++){
         const t=a+i*Math.PI/18;
         points.push([x+dx+(.075+offset)*Math.cos(t),y,z+dz+(.075+offset)*Math.sin(t)]);
       }
     }
     return points;
   };
   const start=m.p.length;
   const rings=[[.702,-.026],[.708,-.017],[.729,-.017],[.742,-.017],[.749,-.004],
    [.755,0],[.771,0],[.776,-.002],[.779,-.006],[.780,-.011]].map(row=>rim(...row));
   const inside=[x,.74,z];
   for(let i=1;i<rings.length;i++)join(m,rings[i-1],rings[i],wood);
   cap(m,rings[0],wood,0,inside);cap(m,rings.at(-1),wood,0,inside);
   mapSurfaceTriangles(m,start,m.p.length,(px,y,pz)=>atlasQuarter(0,.5+.53*(px-x),.5+.12*Math.sin(z*5)-.65*(pz-z)+.62*(.78-y)));
   const trim=[[.726,-.016],[.728,-.014],[.734,-.014],[.736,-.016]].map(row=>rim(...row));
   for(let i=1;i<trim.length;i++)join(m,trim[i-1],trim[i],brass,-4);
 }
 function boothCushions(x,end,side){
   // The rolled seat edge and the fluted back catch light in profile.
   // The padding flattens at each stitched channel and where it meets the frame.
   const first=m.p.length;
   const seat=(y,rx,rz)=>Array.from({length:40},(_,i)=>{
     const a=i*Math.PI/20,c=Math.cos(a),s=Math.sin(a);
     return [x+rx*Math.sign(c)*Math.abs(c)**.25,y,end+rz*Math.sign(s)*Math.abs(s)**.26];
   });
   const rounds=[seat(.447,.916,.318),seat(.460,.944,.346),seat(.489,.958,.355),seat(.517,.934,.345),seat(.524,.89,.309)];
   for(let j=1;j<rounds.length;j++)join(m,rounds[j-1],rounds[j],hide);
   cap(m,rounds[0],hide,0,[x,.48,end]);cap(m,rounds.at(-1),hide,0,[x,.48,end]);
   mapSurfaceTriangles(m,first,m.p.length,(px,y,z)=>atlasQuarter(1,.50+(px-x)*.48,.50+(z-end)*1.23));
   const backStart=m.p.length;
   const point=(i,j,lining=false)=>{
     const u=i/48,v=j/8,along=-.949+1.898*u,y=.506+.548*v;
     const padding=.021+.055*Math.sin(Math.PI*v)**.62*(.28+.72*Math.sin(Math.PI*8*u)**2);
     const depth=lining?.39:.218-padding+.090*v;
     return [x+along,y,end+side*depth];
   };
   for(let i=0;i<48;i++)for(let j=0;j<8;j++){
     const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
     const A=point(i,j,true),B=point(i+1,j,true),C=point(i+1,j+1,true),D=point(i,j+1,true);
     const inside=[x,.78,end+side*.34];
     quad(m,a,b,c,d,hide,0,add(mean([a,b,c,d]),[0,0,side*.08]));
     quad(m,A,D,C,B,hide,0,inside);
     if(i===0)quad(m,a,d,D,A,hide,0,inside);
     if(i===47)quad(m,b,B,C,c,hide,0,inside);
     if(j===0)quad(m,a,A,B,b,hide,0,inside);
     if(j===7)quad(m,d,c,C,D,hide,0,inside);
   }
   // The end and the top have depth but only one x or y coordinate.
   // Unwrap each face in its own plane, including the short bottom lip.
   mapSurfaceTriangles(m,backStart,m.p.length,(px,y,z,mid)=>{
     const along=.5+(px-x)*.48,vertical=.94-(y-.506)*1.56;
     const depth=.5+((z-end)*side-.265)*1.55;
     if(Math.abs(mid[0]-x)>.9489)return atlasQuarter(1,depth,vertical);
     if(mid[1]>1.0539||mid[1]<.5061)return atlasQuarter(1,along,depth);
     return atlasQuarter(1,along,vertical);
   });
   // Folded leather piping rounds the exposed corners of the back.
   for(const i of [0,48]){
     const welt=(j,outer=false)=>add(point(i,j,outer),[(i?1:-1)*.001,0,0]);
     for(let j=0;j<8;j++)for(const outer of [false,true])rod(welt(j,outer),welt(j+1,outer),.005,'#52332b',8);
     rod(welt(8),welt(8,true),.005,'#52332b',8);
   }
   for(let i=1;i<40;i++)rod(rounds[2][i-1],rounds[2][i],.0061,'#765044',8);
   rod(rounds[2].at(-1),rounds[2][0],.0061,'#765044',8);
   // The high rolled edge follows the padded face. The recessed seams
   // carry their own narrow welt rather than a painted line on the hide.
   for(let i=0;i<48;i++)rod(point(i,8),point(i+1,8),.008,'#573b29',8);
   for(let i=1;i<8;i++){
     for(let j=0;j<8;j++)rod(point(i*6,j),point(i*6,j+1),.004,'#40281d',8);
     const p=point(i*6,4);
     tube(m,add(p,[0,0,side*.002]),add(p,[0,0,-side*.006]),.012,.013,'#71493c',12);
   }
 }
 // One joist per bay, skirting, an inward-opening street door and a separate
 // service door behind the counter. Most of the eastern wall is the apron glass.
 for(let i=0;i<10;i++)for(let j=0;j<7;j++)board([-21.42+i*.944,-.069,9.52+j*2],[.93,.14,1.985],3);
 for(const x of [-21.90,-12.43])board([x,.41,15.5],[.16,.81,13.96]);
 for(const z of [8.45,22.53]){
   for(let j=0;j<8;j++)for(let k=0;k<4;k++)board([-21.365+j*1.2325,.545+k*1.09,z],[1.2325,1.09,.17],3);
   board([-17.05,.49,z+(z<10?.13:-.13)],[9.82,.97,.15]);
   for(let i=0;i<6;i++)board([-21.14+i*1.59,.49,z+(z<10?.227:-.227)],[1.40,.73,.076]);
 }
 for(let j=0;j<11;j++)for(let k=0;k<4;k++)board([-21.98,.55+1.10*k,9.09+j*1.28],[.18,1.10,1.28],3);
 for(let i=0;i<7;i++){
   const z=9.49+i*2;
   board([-17.10,4.48,z],[9.9,.17,1.995]);board([-17.1,4.28,z-1],[10,.26,.17]);
 }
 // Timber return over the window reveal.
 board([-12.48,4.24,15.49],[.57,.37,14.09]);
 for(const z of [8.58,22.40])board([-17.1,4.31,z],[10,.27,.19]);
 // Two pressure-window bays share the actual stone opening. A metal frame
 // follows the arch back into the reveal. Each section has a glazing bead,
 // and the heavy spring plates bolt into the sill on the room side.
 for(const bay of [12,19])for(const offset of [-1.52,1.52]){
   const z=bay+offset,radius=1.47,spring=2.70;
   const arch=(a,r,x)=>[x,spring+.65*r*Math.sin(a),z+r*Math.cos(a)];
   const paneX=-12.412;
   // A separate mesh keeps the glass in the depth-tested transparent pass.
   // The arch continues behind the stone lintel, which clips its crown.
   const left=z-radius,right=z+radius;
   quad(m.panes,[paneX,.822,left],[paneX,.822,right],[paneX,spring,right],[paneX,spring,left],'#142636',-2);
   cap(m.panes,Array.from({length:25},(_,i)=>arch(i*Math.PI/24,radius,paneX)),'#142636',-2,[paneX+.1,spring,z]);
   // The two diagonal ribs carry the pressure load to the sill. Keep
   // their rubber gaskets and clips on the dry side of the glass.
   for(const sign of [-1,1]){
     const foot=z+sign*1.00;
     for(const [x,r,tone] of [[-12.437,.019,'#19292e'],[-12.461,.012,iron],[-12.474,.004,brass]]){
       rod([x,.82,foot],[x,2.73,foot-.40],r,tone,10);
     }
     for(const y of [.887,1.63,2.70]){
       const at=foot-.40*(y-.82)/1.91;
       box(m,[-12.46,y,at],[.072,.058,.054],iron);
       rod([-12.49,y,at],[-12.506,y,at],.009,brass,8);
     }
   }
   for(let i=0;i<24;i++){
     const a=i*Math.PI/24,b=(i+1)*Math.PI/24;
     for(const [x,thick,tone] of [[-12.47,.042,iron],[-12.54,.020,brass]]){
       rod(arch(a,radius,x),arch(b,radius,x),thick,tone,10);
     }
   }
   for(const sign of [-1,1]){
     const post=z+sign*radius;
     box(m,[-12.48,1.79,post],[.12,1.91,.077],iron);
     rod([-12.552,.85,post],[-12.552,spring,post],.019,brass,10);
     box(m,[-12.52,.95,post],[.15,.20,.145],iron);
     for(const dy of [-.052,.052])rod([-12.59,.95+dy,post],[-12.605,.95+dy,post],.019,brass,6);
   }
 }
 // A wall-mounted service lamp between successive window pairs has a
 // turned socket, six protective wires and a bright inner burner.
 for(const z of [8.85,15.49,22.12]){
   const x=-12.78,y=2.23;
   box(m,[x+.20,y+.03,z],[.11,.43,.24],iron);
   rod([x+.17,y-.16,z],[x,y-.16,z],.045,brass);
   profile(x,z,[[y-.159,.070],[y-.147,.111],[y-.124,.115],[y-.104,.082],[y-.082,.079]],brass);
   profile(x,z,[[y-.087,.069],[y-.055,.09],[y+.146,.09],[y+.18,.064]],'#edbb79',28,.80);
   profile(x,z,[[y+.16,.091],[y+.174,.116],[y+.197,.113],[y+.212,.081],[y+.230,.029]],brass);
   for(let i=0;i<6;i++){
     const dx=.097*Math.cos(i*Math.PI/3),dz=.097*Math.sin(i*Math.PI/3);
     rod([x+dx,y-.127,z+dz],[x+dx,y+.19,z+dz],.006,iron,8);
   }
   for(const h of [-.04,.084])for(let i=0;i<20;i++){
     const a=i*Math.PI/10,b=(i+1)*Math.PI/10;
     rod([x+.099*Math.cos(a),y+h,z+.099*Math.sin(a)],[x+.099*Math.cos(b),y+h,z+.099*Math.sin(b)],.004,brass,6);
   }
 }
 // A reading light hangs from the last window post. The elbow
 // keeps the hot glass away from both the seat back and the reveal.
 {
   const x=-12.84,z=21.46,pivot=21.99;
   box(m,[-12.58,1.62,pivot],[.092,.27,.137],iron);
   for(const y of [1.55,1.70]){
     rod([-12.62,y,pivot],[x,y,pivot],.021,brass);
     rod([x,y,pivot],[x,y,z],.017,iron);
     for(const at of [pivot,pivot-.065,z+.06,z])rod([x,y,at-.012],[x,y,at+.012],.027,brass);
   }
   rod([x,1.53,pivot],[x,1.70,z+.09],.009,brass);
   rod([x,1.456,z],[x,1.73,z],.022,brass);
   profile(x,z,[[1.443,.078],[1.45,.088],[1.46,.084],[1.492,.04],[1.512,.036]],iron,36);
   profile(x,z,[[1.229,.028],[1.237,.042],[1.252,.058],[1.267,.066],[1.282,.068],
     [1.403,.068],[1.419,.064],[1.436,.054],[1.445,.043]],'#f4bc76',48,-10);
   profile(x,z,[[1.176,.012],[1.179,.016],[1.2,.016],[1.203,.022],[1.212,.022],
     [1.218,.035],[1.226,.038],[1.231,.036]],iron,36);
   rod([x,1.186,z],[x,1.19,z],.018,brass,32);
   rod([x,1.441,z],[x,1.448,z],.092,brass,48);
   for(let i=0;i<8;i++){
     const a=i*Math.PI/4,u=x+.078*Math.cos(a),v=z+.078*Math.sin(a);
     const loop=[[.027,1.218],[.049,1.224],[.066,1.237],[.075,1.251],[.078,1.27],[.078,1.448]];
     const point=([r,y])=>[x+r*Math.cos(a),y,z+r*Math.sin(a)];
     for(let j=1;j<loop.length;j++)rod(point(loop[j-1]),point(loop[j]),.0036,iron,10);
     rod([u,1.429,v],[u,1.445,v],.006,brass,12);
   }
   for(const y of [1.268,1.321,1.387,1.439])for(let i=0;i<24;i++){
     const at=j=>[x+.079*Math.cos(j*Math.PI/12),y,z+.079*Math.sin(j*Math.PI/12)];
     rod(at(i),at(i+1),.0038,iron,6);
   }
 }
 for(const x of [-19.2,-14.4]){
   board([x,1.10,8.59],[1.18,2.19,.19]);
   board([x,1.66,8.71],[.75,.67,.075],3);
   rod([x-.36,.91,8.78],[x-.36,1.12,8.78],.025);
 }
 // Joinery along the curved public edge, the foot rail and its feet,
 // under-counter refrigerator doors, drip tray and four brass beer pulls.
 const counterX=-18.69;
 for(let j=0;j<5;j++){
   const z=10.62+j*2.06;
   board([counterX,.50,z],[.93,.995,2.06]);board([counterX,1.034,z],[1.25,.093,2.07]);
   board([counterX+.494,.52,z],[.08,.65,1.84]);
   board([counterX+.543,.52,z],[.042,.51,1.66]);
   box(m,[counterX-.54,.54,z],[.14,.73,1.83],'#74827a');
   rod([counterX-.64,.71,z-.46],[counterX-.64,.71,z-.15],.020,iron);
   rod([counterX+.64,.18,z],[counterX+.91,.18,z],.024,brass);
 }
 rod([counterX+.91,.18,9.66],[counterX+.91,.18,19.84],.036);
 board([counterX,1.092,13.44],[.41,.033,.91],2);
 for(let i=0;i<9;i++)box(m,[counterX,1.112,13.1+i*.084],[.32,.01,.018],iron);
 for(let i=0;i<4;i++){
   const z=13.12+i*.20;
   const post=counterX-.20;
   profile(post,z,[[1.088,.056],[1.112,.057],[1.119,.049],[1.123,.049],[1.136,.035],
     [1.16,.029],[1.365,.029],[1.378,.037],[1.391,.038],[1.397,.032],[1.46,.034],[1.485,.023],[1.492,.009]],brass);
   rod([post,1.171,z],[post,1.36,z],.030,iron,20);
   rod([counterX-.20,1.44,z],[counterX+.008,1.44,z],.025);
   rod([counterX+.008,1.44,z],[counterX+.008,1.35,z],.017);
   rod([counterX+.008,1.36,z],[counterX+.008,1.377,z],.021);
   rod([counterX+.008,1.349,z],[counterX+.008,1.35,z],.013,iron);
   const hub=counterX-.067;
   rod([hub,1.42,z],[hub,1.479,z],.037,iron,20);
   rod([hub,1.476,z],[hub,1.526,z],.014);
   profile(hub,z,[[1.515,.016],[1.527,.027],[1.54,.023],[1.603,.034],[1.626,.030],[1.636,.011]],
     ['#962e20','#263b34','#804622','#374452'][i]);
   rod([hub,1.528,z],[hub,1.535,z],.027);
   rod([hub,1.6,z],[hub,1.606,z],.035);
 }
 for(const [level,y] of hearthBarShelves.entries()){
   board([-21.54,y-.045,15.68],[.63,.09,8.86]);
   rod([-21.221,y-.021,11.25],[-21.221,y-.021,20.11],.011);
   if(level){
     box(m,[-21.38,y-.093,15.68],[.035,.009,8.76],'#efaf5f',.32);
     for(let j=0;j<7;j++)rod([-21.38,y-.095,11.37+j*1.42],[-21.38,y-.108,11.37+j*1.42],.014,iron);
   }
   for(let j=0;j<4;j++){
     const z=12.02+j*2.36;
     box(m,[-21.868,y-.263,z],[.056,.39,.104],iron);
     box(m,[-21.589,y-.103,z],[.55,.027,.076],iron);
     rod([-21.85,y-.38,z],[-21.33,y-.104,z],.024,iron);
     for(const h of [.158,.425])rod([-21.844,y-h,z],[-21.829,y-h,z],.016,brass,6);
   }
   stockHearthShelf(level,bottle);
 }
 // The service header feeding the brewer runs through the shelf backs.
 // Each saddle meets the tile, with the ferrule clear of the stored glass.
 const riserX=-21.808;
 for(const z of hearthBarRisers){
   rod([riserX,.8,z],[riserX,3.57,z],.041,iron,24);
   for(const h of [.87,1.26,1.79,2.38,2.76,3.38]){
     box(m,[-21.866,h,z],[.056,.062,.208],iron);
     rod([riserX,h-.036,z],[riserX,h+.036,z],.055,brass,20);
     for(const s of [-1,1])rod([-21.84,h,z+s*.079],[-21.82,h,z+s*.079],.014,brass,6);
   }
   rod([riserX,3.47,z],[riserX,3.61,z],.072,brass,24);
 }
 rod([riserX,3.54,11.10],[riserX,3.54,22.38],.053,iron,24);
 // Two large gauges, keyed by a red and a blue service line, on the return
 // manifold at the end of the bar. Dials face the technician in the aisle.
 const rack=-19.42;
 board([rack,2.12,22.38],[2.17,1.72,.107]);
 box(m,[rack,2.12,22.312],[2.02,1.58,.038],iron);
 rod([riserX,3.54,22.31],[-18.61,3.54,22.31],.053,iron,24);
 for(const side of [-1,1]){
   const x=rack+.45*side,ink=side<0?'#663426':'#36596a';
   rod([x,.88,22.23],[x,3.54,22.23],.074,ink,24);
   for(const y of [1.30,1.76,2.03,2.59,2.95,3.52]){
     rod([x,y-.043,22.23],[x,y+.043,22.23],.099,brass,24);
     rod([x,y,22.235],[x,y,22.39],.082,iron,20);
   }
   // 38 cm inspection dials. The stems sit below the gauge cases.
   const gauge=.41;
   const face=(z,d,r,c)=>rod([x,2.31,z],[x,2.31,z-d],gauge*r,c,48);
   face(22.3,.21,.468,iron);face(22.10,.061,.432,brass);face(22.04,.019,.396,iron);
   face(22.022,.012,.369,'#c8b28a');
   const dial=(a,r,z)=>[x+gauge*r*Math.sin(a),2.31+gauge*r*Math.cos(a),z];
   for(let k=-14;k<=14;k++){
     const a=.1745*k;
     rod(dial(a,k%3?.288:.23,22.006),dial(a,.33,22.006),k%3?.002:.005,k>9?'#882a1d':iron,6);
   }
   const a=side*.74+.25;
   rod(dial(a,-.101,21.987),dial(a,.29,21.987),.008,'#602d25');
   face(22.011,.045,.049,brass);
   rod([x,1.53,22.23],[x,1.53,21.975],.047,brass);
   for(let i=0;i<24;i++){
     const p=k=>[x+.176*Math.cos(k*Math.PI/12),1.53+.176*Math.sin(k*Math.PI/12),21.99];
     rod(p(i),p(i+1),.022,ink,8);
     if(i%6===0)rod([x,1.53,21.99],p(i),.015,iron);
   }
 }
 // Clear the brewer and bottles. The drop pipes run in front of the
 // shelf, with twin collars fastening each lamp to the front rail.
 for(const z of [13.94,16.99]){
   const x=-21.135;
   for(const h of [1.087,1.894]){
     box(m,[x-.066,h,z],[.164,.064,.106],iron);
     rod([x,h-.041,z],[x,h+.041,z],.044,brass,20);
   }
   rod([x,1.1,z],[x,1.91,z],.026,iron,20);
   profile(x,z,[[1.443,.033],[1.469,.044],[1.487,.083],[1.502,.088],[1.516,.082]],brass,32);
   profile(x,z,[[1.514,.056],[1.523,.065],[1.548,.067],[1.713,.067],[1.729,.056]],'#ffb04a',48,-7);
   profile(x,z,[[1.726,.087],[1.74,.091],[1.754,.086],[1.764,.055],[1.781,.049],[1.805,.031]],brass,32);
   for(let j=0;j<8;j++){
     const a=j*Math.PI/4,dx=.079*Math.cos(a),dz=.079*Math.sin(a);
     rod([x+dx,1.51,z+dz],[x+dx,1.73,z+dz],.0036,iron,8);
     for(const h of [1.526,1.713])rod([x+dx,h-.006,z+dz],[x+dx,h+.006,z+dz],.0068,brass,12);
   }
   for(const h of [1.558,1.668])for(let j=0;j<20;j++){
     const at=i=>[x+.079*Math.cos(i*Math.PI/10),h,z+.079*Math.sin(i*Math.PI/10)];
     rod(at(j),at(j+1),.004,iron,6);
   }
 }
 // Two brass group heads on a pressure brewer, with projecting portafilter
 // handles, a steam wand and a needle gauge facing the bartender.
 const brewerX=-21.48,brewerZ=12.87;
 board([brewerX,1.222,brewerZ],[.54,.184,1.18],2);
 rod([brewerX-.02,1.51,brewerZ-.47],[brewerX-.02,1.51,brewerZ+.47],.175,'#957448',28);
 for(const side of [-1,1]){
   const z=brewerZ+side*.46;
   rod([brewerX-.02,1.51,z],[brewerX-.02,1.51,z+side*.035],.187,brass,32);
   rod([brewerX-.02,1.31,z],[brewerX-.02,1.44,z],.071,iron);
   rod([brewerX+.09,1.49,z-side*.21],[brewerX+.22,1.49,z-side*.21],.046,brass);
   rod([brewerX+.22,1.49,z-side*.21],[brewerX+.22,1.428,z-side*.21],.046,iron);
   rod([brewerX+.22,1.448,z-side*.21],[brewerX+.309,1.439,z-side*.15],.014,'#4f463b');
   mug(brewerX+.18,1.314,z-side*.20,'#c8baa0');
 }
 for(const sign of [-1,1]){
   const z=brewerZ+sign*.43;
   for(const dz of [0,.017])rod([brewerX-.02,1.51,z+dz],[brewerX-.02,1.51,z+dz+.009],.18,iron,40);
   for(let k=0;k<12;k++){
     const a=k*Math.PI/6,x=brewerX-.02+.155*Math.cos(a),y=1.51+.155*Math.sin(a);
     rod([x,y,brewerZ+sign*.493],[x,y,brewerZ+sign*.503],.012,iron,6);
   }
 }
 const gauge=[brewerX+.16,1.563,brewerZ];
 rod(gauge,[gauge[0]+.017,gauge[1],gauge[2]],.059,brass,28);
 rod([gauge[0]+.017,gauge[1],gauge[2]],[gauge[0]+.020,gauge[1],gauge[2]],.049,'#c9be9d',28);
 for(let i=-5;i<=5;i++){
   const a=i*.43;
   rod(...[.034,.045].map(r=>[gauge[0]+.021,gauge[1]+r*Math.cos(a),gauge[2]+r*Math.sin(a)]),.0017,iron,6);
 }
 rod([gauge[0]+.023,gauge[1],gauge[2]],[gauge[0]+.023,gauge[1]+.031,gauge[2]-.018],.004,iron,8);
 for(const z of [brewerZ-.12,brewerZ+.12])rod([brewerX-.04,1.68,z],[brewerX-.04,1.727,z],.036,brass);
 rod([brewerX+.10,1.53,brewerZ+.49],[brewerX+.23,1.48,brewerZ+.58],.013,brass);
 rod([brewerX+.23,1.48,brewerZ+.58],[brewerX+.21,1.36,brewerZ+.59],.010,brass);
 for(let i=0;i<5;i++)mug(brewerX,1.13,13.90+i*.157,'#a9afa2');
 // The boiler rests on a perforated drain pan, below two stop valves.
 for(let i=0;i<21;i++){
   const z=brewerZ+(i-10)*.05;
   box(m,[brewerX+.15,1.314,z],[.209,.002,.023],iron);
 }
 for(const side of [-1,1]){
   const z=brewerZ+side*.12;
   rod([brewerX-.04,1.72,z],[brewerX-.04,1.76,z],.014,iron);
   rod([brewerX-.04,1.758,z],[brewerX-.04,1.773,z],.052,'#703324',20);
   rod([brewerX-.04,1.772,z],[brewerX-.04,1.781,z],.012,brass,6);
   rod([brewerX-.1,1.727,z],[brewerX-.26,1.727,z],.013);
   rod([brewerX-.26,1.727,z],[brewerX-.26,1.295,z],.013);
   rod([brewerX-.10,1.727,z],[brewerX-.04,1.727,z],.018,iron);
 }
 // Shallow sinks, a drainboard, a dish rail and a till.
 board([-20.99,.90,20.19],[1.47,.12,1.78],2);
 box(m,[-21,.969,20.08],[.97,.019,.82],iron);
 rod([-21.54,.98,20.08],[-21.54,1.34,20.08],.024);
 rod([-21.54,1.34,20.08],[-21.27,1.34,20.08],.024);
 rod([-21.27,1.34,20.08],[-21.27,1.25,20.08],.020);
 for(let i=0;i<6;i++){
   const x=-21.55+i*.112;
   rod([x,.979,20.55],[x,.979,20.98],.011,'#89928a',8);
 }
 board([counterX,1.13,17.81],[.44,.10,.51],2);box(m,[counterX-.07,1.28,17.8],[.065,.26,.41],iron);
 box(m,[counterX-.109,1.291,17.8],[.016,.17,.33],'#8cb6a0',.18);
 // Rook's change is on his side of the rail, away from the wiping hand.
 const change=[[-18.86,15.11,.024],[-18.92,15.14,.022],[-18.86,15.18,.021]];
 for(const [x,z,r] of change){
   profile(x,z,[[1.081,r*.92],[1.082,r],[1.086,r],[1.087,r*.93]],brass);
   rod([x,1.087,z],[x,1.088,z],r*.81,'#85683c',24);
   rod([x,1.088,z],[x,1.089,z],r*.55,brass,6);
 }
 mug(-18.90,1.081,14.93,'#82796e',-.62);
 for(let j=0;j<6;j++)mug(counterX+.18,1.081,10.10+.157*j);
 for(const z of [12.01,14.59,16.20,19.14]){
   const x=counterX+1.13;
   profile(x,z,[[.005,.246],[.029,.25],[.050,.149],[.081,.069],[.65,.055],[.69,.213]],iron);
   rod([x,.084,z],[x,.111,z],.070,brass,28);
   rod([x,.606,z],[x,.636,z],.064,brass,28);
   rod([x,.683,z],[x,.704,z],.227,brass,36);
   const first=m.p.length;
   profile(x,z,[[.701,.215],[.709,.233],[.725,.242],[.758,.24],[.774,.229],[.782,.209],[.787,.164]],hide,40);
   mapSurfaceTriangles(m,first,m.p.length,(px,y,pz)=>atlasQuarter(1,.5+1.53*(px-x),.5+1.29*(pz-z)-1.4*(y-.768)));
   for(let j=0;j<32;j++){
     const at=i=>[x+.242*Math.cos(i*Math.PI/16),.747,z+.242*Math.sin(i*Math.PI/16)];
     rod(at(j),at(j+1),.004,'#522f25',5);
   }
   for(let j=0;j<4;j++){
     const dx=.182*Math.cos(j*Math.PI/2),dz=.182*Math.sin(j*Math.PI/2);
     rod([x+dx,.029,z+dz],[x+dx,.051,z+dz],.016,iron,6);
   }
 }
 // Each booth has a fixed upholstered bench on either side, a ribbed
 // end panel, perimeter welting, and a pedestal bolted to the tile.
 for(const z of [11.48,15.28,20.30]){
   const x=-14.34,windowSeat=z===20.30,first=m.p.length;
   for(const side of windowSeat?[-1]:[-1,1]){
     const end=z+side*.78;
     board([x,.225,end],[1.86,.45,.68]);
     boothCushions(x,end,side);
     rod([x-.94,1.056,end+side*.34],[x+.94,1.056,end+side*.34],.016,brass,12);
   }
   profile(x,z,[[.006,.270],[.035,.282],[.066,.15],[.11,.066],[.65,.064],[.71,.24]],iron);
   boothTable(x,z);
   if(windowSeat){
     // Turn the open side toward the bar. Rotate the finished upholstery,
     // tabletop and normals as one piece, keeping the grain in local space.
     for(let i=first;i<m.p.length;i+=3){
       const u=m.p[i]-x,v=m.p[i+2]-z,n=m.n[i];
       m.p[i]=x-v;m.p[i+2]=z+u;m.n[i]=-m.n[i+2];m.n[i+2]=n;
     }
     nightRack();
     servingArch();
     windowReturn();
     nightService();
     for(const cup of hearthBoothCups)mug(cup.x,.780,cup.z,cup.tone,cup.angle,true);
   }else{
     tableLamp(x+.48,z,.780);mug(x-.25,.780,z+.23,'#7c8176',1.78);mug(x-.48,.780,z-.23,'#9e9381',1.96);
   }
 }
 // Caged amber pendants light the bar and form a line towards the last booth.
 for(const z of [11.46,15.27,19.55]){
   for(const x of [-18.44,-14.1]){
     rod([x,3.28,z],[x,4.33,z],.017,iron,8);
     profile(x,z,[[3.04,.158],[3.047,.201],[3.061,.209],[3.073,.208],[3.082,.195],
       [3.126,.188],[3.185,.163],[3.233,.126],[3.261,.081],[3.275,.042],[3.29,.034]],brass,40);
     rod([x,3.070,z],[x,3.079,z],.21,iron,40);
     rod([x,3.266,z],[x,3.305,z],.067,iron,28);
     rod([x,3.305,z],[x,3.337,z],.042,brass,24);
     tube(m,[x,3.018,z],[x,3.045,z],.142,.158,'#ffe0a1',24,.90);
     for(let k=0;k<6;k++){
       const a=k*Math.PI/3;
       rod([x+.157*Math.cos(a),3.075,z+.157*Math.sin(a)],[x+.098*Math.cos(a),2.986,z+.098*Math.sin(a)],.007,iron,6);
     }
   }
 }
 for(const part of [m,m.panes,m.labels])for(let i=0;i<part.p.length;i++)part.p[i]-=hearthBarOrigin[i%3];
 return m;
}

let hearthBarVisit=null;
// The clinic shuttle banks over the city and descends on the near leg.
function hearthApronTraffic(clock){
 const phase=(clock+11)*.021,cs=Math.cos(phase),sn=Math.sin(phase);
 const axis=V.unit([73*sn,4.5*sn,-128*cs]);
 return {pos:[137-73*cs,20.5-4.5*cs,68-128*sn],
   basis:V.basis(Math.atan2(axis[0],axis[2]),Math.asin(axis[1]),.05+.08*sn*sn)};
}
// The table map resolves about a fingertip per cell. Gather each
// patch of skin that approaches the oak once, instead of darkening
// the same cell for every vertex of a densely modelled fingernail.
function hearthFingerShadows(actor,side,at,yaw,shade){
 const points=side<0?kadeUpperHand:kadeLowerHand;
 const basis=V.basis(yaw,actor.palmPitch(side)),contacts=new Set();
 for(let i=0;i<points.length;i+=18){
   const x=side*points[i]*.0001,y=points[i+1]*.0001,z=points[i+2]*.0001-.085;
   const h=at[1]+basis[0][1]*x+basis[1][1]*y+basis[2][1]*z-.780;
   if(h>.016)continue;
   const u=basis[0][0]*x+basis[1][0]*y+basis[2][0]*z;
   const v=basis[0][2]*x+basis[1][2]*y+basis[2][2]*z;
   const cell=64*Math.round(u/.021)+Math.round(v/.021);
   if(contacts.has(cell))continue;
   contacts.add(cell);
   shade(at[0]+u,at[2]+v,.031,.032,.43);
 }
}
let hearthFurnitureLight;
function hearthBarFurnitureLight(room){
 const ox=hearthBarOrigin[0],oz=hearthBarOrigin[2];
 if(!hearthFurnitureLight){
   const w=288,h=476,density=40,base=new Uint8Array(w*h).fill(255);
   const map={w,h,density,x0:-19.75-ox,z0:9.10-oz,base,pixels:new Uint8Array(base),revision:0};
   const stain=(x,z,rx,rz,opacity)=>shadeDeckFootprint(map,base,x-ox,z-oz,rx,rz,opacity);
   const light=hearthWindowLight;
   stain(light.x,light.z,.082,.081,.89);
   stain(light.x,light.glassZ,.054,.057,.84);
   stain(light.x,hearthService.press,.069,.073,.91);
   stain(light.x,hearthService.tab,.107,.094,.94);
   for(const [z,,r] of hearthNightStock)stain(light.x,z,r*1.44,r*1.44,.82);
   for(const {x,z} of hearthBoothCups){
     const side=Math.sign(z-light.z);
     stain(x,z,.093,.093,.91);
     stain(x-.05,z,.137,.083,.43);
     stain(x-.036,z+.063*side,.082,.133,.32);
     stain(x,z+side*.078,.041,.068,.49);
   }
   for(const z of [11.48,15.28]){
     stain(-13.86,z,.096,.091,.86);stain(-14.59,z+.23,.086,.086,.60);
     stain(-14.82,z-.23,.086,.086,.60);
   }
   for(let i=0;i<6;i++)stain(-18.51,10.10+.157*i,.080,.078,.64);
   stain(-18.90,14.93,.139,.114,.85);stain(-18.98,14.89,.174,.099,.53);stain(-18.88,15.15,.088,.11,.48);
   stain(-18.69,17.81,.32,.35,.40);stain(-18.69,13.44,.26,.57,.52);
   // Store the floor and the three shelves in separate strips of alpha.
   // Pack shelf depth two-to-one in the area hidden by the counter.
   const lamps=map.lamps=new Uint8Array(w*h).fill(255);
   const contact=(x,z,rx,rz,strength)=>shadeDeckFootprint(map,lamps,x-ox,z-oz,rx,rz,strength);
   for(const z of [12.01,14.59,16.20,19.14]){
     contact(-17.56,z,.52,.51,.83);
     contact(-17.70,z-.04,.73,.38,.62);
   }
   contact(-14.34,20.30,.61,.68,.91);
   contact(-13.56,20.30,.70,1.46,.92);
   for(const z of [11.48,15.28]){
     contact(-14.34,z,.68,.61,.91);
     for(const sign of [-1,1])contact(-14.34,z+.78*sign,1.46,.70,.92);
   }
   for(const level of hearthBarShelves.keys())stockHearthShelf(level,(x,y,z,h,r)=>{
     const u=-19.51+(x+21.54)*.5+level*.47;
     contact(u,z,r*.96,r*1.66,.87);
     contact(u-.03,z-.035,r*1.35,r*1.98,.60);
   });
   for(let i=0;i<5;i++)contact(-19.48,13.90+i*.157,.055,.096,.82);
   contact(-19.48,12.87,.223,.86,.97);
   // Project the stock onto the tile behind it, with a broad penumbra
   // from the apron and a tighter contact shade behind the fittings.
   // The red channel between the counter and booths is unused by tables.
   const tile=(y,z,ry,rz,strength)=>stain(-17.85+(y-.74)*.82,z,ry*.82,rz,strength);
   for(const [level,y] of hearthBarShelves.entries()){
     stockHearthShelf(level,(x,base,z,h,r)=>{
       const depth=x+21.89,offset=depth*(z-15.27)*.084;
       const body=base+.34*h-.19*depth;
       tile(body,z+offset,h*.72,r*2.65,.62);
       tile(body+.36*h,z+offset,h*.42,r*1.62,.50);
     });
     for(let j=0;j<4;j++)tile(y-.30,12.02+j*2.36,.345,.133,.88);
   }
   tile(1.37,12.87,.55,1.04,.91);
   for(const z of [13.94,16.99])tile(1.55,z,.62,.17,.56);
   for(const z of hearthBarRisers)for(let i=0;i<11;i++)tile(.99+i*.241,z,.31,.155,.52);
   hearthFurnitureLight=map;
 }
 const map=hearthFurnitureLight,frame=Math.floor(room.age*24);
 if(map.place===room.place&&map.roomCast===room.cast.length&&map.frame===frame)return map;
 map.frame=frame;map.place=room.place;map.roomCast=room.cast.length;map.pixels.set(map.base);
 const shade=(x,z,rx,rz,opacity)=>shadeDeckFootprint(map,map.pixels,x-ox,z-oz,rx,rz,opacity);
 for(const actor of room.cast){
   if(actor.seated)shade(actor.pos[0],actor.pos[2],.34,.31,.59*actor.seated);
   if(actor.role==='bartender')shade(actor.pos[0],actor.pos[2],.59,.54,.75);
   if(!actor.restHands)continue;
   for(const side of [-1,1]){
     const at=actor.grips(side),angle=actor.palmYaw?.(side)??actor.yaw-side*(actor.role==='bartender'?.12:.18);
     const amount=actor.gripWeight??1;
     if(actor.crossed)hearthFingerShadows(actor,side,at,angle,shade);
     if(side===1&&actor.cup){
       // Follow the weight transfer to the little-finger side of
       // Rook's palm as his thumb settles on the handle.
       const heel=V.sub(at,V.mul(actor.cup.axes[2],.062));
       shade(heel[0],heel[2],.067,.09,.86*actor.cup.bend);
     }
     for(const d of [-.095,-.039,.012,.061]){
       const x=at[0]+d*Math.sin(angle),z=at[2]+d*Math.cos(angle);
       shade(x,z,.079,.067,.44*amount*clamp(1-(at[1]-.805)*7,.33,1));
       if(actor.tableEdge)shade(x-.02,z,.094,.068,.17*amount);
     }
   }
 }
 map.revision++;return map;
}
function showHearthBar(place,speaker='',line=''){
 const visit=p.recruitment,prior=visit.barMoment;
 const age=prior?.place===place?prior.age:0;
 // The clock belongs to this pilot. Leaving for Equipment or restoring a
 // save mid-crossing preserves the people on both sides of the glass.
 // Expressions carry over from the last line spoken at the same table.
 const act=place==='booth'&&hearthBarVisit?.place===place?hearthBarVisit.act:null;
 hearthBarVisit={place,speaker,line,age,lineAge:0,clock:prior?.clock||0,act};
 if(renderer.presentingStory){
   for(const art of ['hearth-entrance','hearth-counter','hearth-booth'])Art.cache('art/'+art+'.webp');
   windowBooth.preload(false,'first');barEntrance.preload();counterTalk.preload();barAisle.preload();
 }else for(const name of ['kade-skin','bartender-skin','rook-skin','family-head-wrap','survivor-head-wrap','hearth-bar','hearth-bar-cast','hearth-bar-workwear','hearth-bar-materials','hearth-apron-materials','arrival-faces','arrival-family','arrival-survivors','arrival-workwear','arrival-travelwear','horizon-capital'])
   Art.cache('art/'+name+'.webp');
 setBackdrop('');overlay.style.display='none';
 renderHearthBar(0);
}
// The compressed folds must stay under the same fingertips as the palm turns.
const clothTurn=-.42;
// Emphasis follows the question or revelation, independent of volume.
// Times are relative to the installed takes, including their lead-in.
function boothReaction(line,t,talking){
 const bar=hearthMeetings.bar;
 const beat=(at,width)=>arrivalEase(t,at-width,at)*(1-arrivalEase(t,at,at+width*1.6));
 let lift=0,dip=0;
 if(line===bar[1][1])lift=beat(1.67,.52); // patrol desk?
 if(line===bar[2][1]){dip=beat(1.65,.59);lift=beat(4.02,.63)} // wristband, then name
 if(line===bar[3][1])dip=beat(1.46,.49)+.58*beat(6.78,.62);
 if(line===bar[4][1]){lift=beat(.56,.39);dip=beat(4.05,.54)}
 if(line===bar[5][1])dip=beat(2.51,.76)+.52*beat(3.43,.35);
 if(line===hearthCounterLines.concern[1])lift=beat(.63,.37);
 if(line===hearthConcerns.lonner.ask||line===hearthConcerns.ship.ask)lift=beat(1.45,.48);
 if(line===hearthConcerns.lonner.answer)dip=beat(1.64,.54)+.7*beat(5.35,.70);
 if(line===hearthConcerns.ship.answer){lift=beat(.92,.51);dip=beat(7.74,.52)}
 return talking?{brow:.81*lift+.19*dip,pitch:.036*lift-.051*dip}:
   {brow:.28*dip,pitch:-.018*lift};
}
const hearthBoothSeat=[-13.604,0,20.702];
function hearthBarLamps(atBooth,atCounter){
 return [atBooth?[-12.84,1.35,21.46,1.64]:[-18.44,3.03,15.27,1.12],atBooth?[-12.52,1.87,19.69,1.43]:[-14.01,2.97,19.55,1.37],
  atCounter?[-18.59,1.94,16.22,.52]:[hearthWindowLight.x,hearthWindowLight.y+.072,hearthWindowLight.z,.36]];
}
function hearthBarParty(place,t,speaker,line,lineAge,clock=t){
 const atDoor=place==='entrance',atCounter=place==='counter',crossing=place==='aisle',atBooth=place==='booth';
 const door=[-16.61,0,9.41],counter=[-17.72,0,15.45],booth=hearthBoothSeat;
 const route=[counter,[-16.64,0,15.59],[-16.19,0,21.54],[-13.96,0,21.55]];
 const walking=atCounter||crossing,stops=atCounter?[door,counter]:route;
 const lengths=stops.slice(1).map((p,i)=>dist(p,stops[i])),length=lengths.reduce((a,b)=>a+b);
 const along=walking?length*arrivalEase(t,0,atCounter?4.0:6.8):0;
 let left=along,index=0;
 while(index<lengths.length-1&&left>lengths[index])left-=lengths[index++];
 const moving=V.mix(stops[index],stops[index+1],left/lengths[index]);
 // Sit on the aisle end before sliding along the fixed bench. Both feet
 // stay ahead of the seat, and the hands settle only after the weight lands.
 const sit=arrivalEase(t,.32,1.56),slide=arrivalEase(t,1.45,2.55);
 const edge=V.mix(route.at(-1),[-13.60,0,21.08],sit);
 const reachTable=atBooth?arrivalEase(t,1.46,2.48):0;
 const collarRise=.047*reachTable+.005*Math.sin(clock*1.53);
 // Start unfolding the arms as his weight lands. Let the elbows lead
 // the last part of the reach, before the fingers close on the strap.
 const reachHands=atBooth?arrivalEase(t,1.32,2.65):0;
 const cup=atBooth?hearthCupReach(t):null;
 const rook=atDoor?door:atBooth?V.mix(edge,booth,slide):moving;
 const barman=[-19.54,0,15.58],kade=[-13.478,0,19.781];
 const eyes=(p,height)=>V.add(p,[0,height,0]);
 // Let the cloth settle while Olin gives Rook the warning. The line
 // clock follows the recording, including after the bar walk finishes.
 const speaking=atCounter&&speaker==='Olin Marr';
 const slow=speaking?arrivalEase(lineAge,4.7,5.6)*(1-arrivalEase(lineAge,10.1,11.8)):0;
 const rag=[-19.225+.058*(1-slow)*Math.sin(clock*2.1),1.114,15.39+.117*(1-slow)*Math.sin(clock*1.24)];
 const glance=(from,to,lead=0)=>speaking?arrivalEase(lineAge+lead,from,from+.46)*(1-arrivalEase(lineAge+lead,to,to+.48)):0;
 const changeLook=lineAge>2.35;
 const beat=lead=>changeLook?glance(2.65,3.76,lead):glance(.12,1.58,lead);
 // Rook turns to Kade as he settles. Her attention moves from his
 // wristband back to his face, with the eyes leading the turn.
 const target=atBooth||crossing?eyes(kade,1.23):eyes(barman,1.57);
 // On the question screen the admission band comes into view after
 // Kade has finished her line. Follow the hand, then look up for his reply.
 const waiting=!speaker||line===hearthCounterLines.concern[1];
 const wrist=!atBooth?0:waiting?arrivalEase(t,2.13,3.03)*(1-arrivalEase(t,10.3,12.1)):
   speaker==='Kade'?arrivalEase(lineAge,.2,1.3)*(1-arrivalEase(lineAge,1.65,2.52)):0;
 // Rook solves the band centre before Kade looks over. Keep a seated
 // fallback for a portrait rendered alone in the character viewer.
 const band=wrist?{at:[-14.181,.817,20.683],weight:wrist}:null;
 // Turn through Kade's direction as the last step plants. Match
 // the first seated frame even when the player advances on the cut.
 const bearing=v=>Math.atan2(v[0],v[2]);
 const turnTo=(a,b,f)=>a+normAngle(b-a)*f;
 let yaw=bearing(V.sub(target,rook));
 if(walking){
   const path=i=>bearing(V.sub(stops[i+1],stops[i]));
   yaw=path(0);
   let corner=0;
   for(let i=0;i<lengths.length-1;i++){
     corner+=lengths[i];
     yaw=turnTo(yaw,path(i+1),arrivalEase(along,corner-.41,corner+.41));
   }
   yaw=turnTo(yaw,crossing?-1.79:bearing(V.sub(target,rook)),arrivalEase(along,length-(crossing?.54:.28),length));
 }else if(atBooth)yaw=-1.79;
 const voiceKey=VoiceBank.key(line,speaker),jaw=recordedJaw(hearthSpeech[voiceKey],lineAge);
 const dialogue=atBooth&&hearthBoothPhones[VoiceBank.clips[voiceKey]];
 const cast=[
   {role:'rook',admissionBand:band,barCollar:true,pos:rook,yaw,along:walking?along:atBooth?length:0,distance:length,
    seated:atBooth?sit:0,seatLean:atBooth?-.21*Math.sin(Math.PI*sit)-.501*slide:0,restHands:atBooth,
    upperArm:.334,coatWidth:1.245,boothPortrait:true,headTilt:atBooth?-.214*slide:0,
    shoulderRise:atBooth?.093*arrivalEase(t,1.14,2.03):0,collarRise:atBooth?.052*slide:0,
    neckLimit:atBooth?.894:crossing?1.08-.186*arrivalEase(t,5.8,6.8):undefined,eyeLead:atBooth,look:target,jaw:speaker==='Elias Rook'?jaw:atBooth?(.06+.628*(1-arrivalEase(t,5.2,8.6)))*slide:0,phase:.11,
    elbowWeight:arrivalEase(t,1.20,2.20),elbowAt:atBooth?s=>s>0?[-14.14,.825,rook[2]+.66]:[-14.11,.784,rook[2]-.323]:null,tableEdge:atBooth?-13.88:0,gripWeight:reachHands,
    // Draw the wrists behind the near corner, then lift the hanging
    // hands clear of the cushion before sliding along the bench.
    wristRetreat:.155*arrivalEase(t,.12,.54)*(1-arrivalEase(t,1.24,1.86))+
      .053*arrivalEase(t,.28,.62)*(1-arrivalEase(t,.82,1.12)),
    cup,palmYaw:atBooth?s=>s>0?-Math.PI/2-hearthBoothCups[0].angle:-.428:null,
    wristLift:.139*arrivalEase(t,.73,1.25)*(1-arrivalEase(t,1.46,1.92))+.21*Math.sin(Math.PI*reachHands),
    // Leave room behind the mug for the other hand’s little finger.
    grips:atBooth?s=>s>0?cup.at:[-14.082,.8102,rook[2]-.062]:null},
   {role:'bartender',pos:barman,yaw:Math.PI/2,phase:.42,stance:[-.085,.122],restHands:true,
    seatLean:-.134-.057*slow+.019*Math.cos(clock*1.24),look:atCounter?eyes(rook,1.57):rag,
    lookFrom:speaking?(changeLook?[-18.88,1.09,15.15]:eyes(kade,1.25)):null,
    lookTravel:1-beat(0),eyeTravel:1-beat(.11),eyeLead:speaking,
    shoulderRise:.004*Math.sin(clock*1.61)-.009*slow,headTilt:.031*slow,chestTurn:-.064*beat(0)+.032*Math.sin(clock*1.24)*(1-slow),
    // Shift pressure from thumb to little finger as the wipe reverses.
    // The working wrist settles when Olin stops to deliver the warning.
    // Follow the towel with the pelvis and working elbow. A fixed
    // shoulder forced the wrist sideways on the return stroke.
    hipShift:-.60*(rag[2]-15.39),palmYaw:s=>Math.PI/2+(s>0?clothTurn-.12:.50),
    elbowAt:s=>[-19.51,1.12,s>0?rag[2]-.16:15.95],
    wipeRoll:.009*(1-slow)*Math.cos(clock*1.24),
    jaw:speaking?jaw:0,grips:s=>s>0?rag:[-19.218,1.106,15.80]},
   {role:'kade',watchBand:band,pos:kade,yaw:-1.37,upperArm:.271,coatWidth:1.106,boothPortrait:true,neckLimit:.491,seated:true,restHands:true,phase:.26,jaw:speaker==='Kade'?jaw:0,
    seatLean:-.43-.11*(atBooth?arrivalEase(t,.48,2.10):0),shoulderRise:collarRise+.003+.006*reachTable,collarRise,
    tableEdge:-13.88,elbowAt:s=>[s<0?-13.823:-13.966,s<0?.868:.86,kade[2]+.39*s],chestTurn:-.013-.04*reachTable,headTilt:.194,eyeLead:atBooth,
    lookFrom:atBooth?[-14.172,.81,20.014]:null,lookTravel:arrivalEase(t,.18,.97),eyeTravel:arrivalEase(t,0,.49),
    look:atBooth?V.mix(eyes(rook,1.62-.385*sit),[-14.35,.996,20.51],wrist):
      V.mix([-17.72,1.50,19.88],[-14.172,.81,20.014],crossing?arrivalEase(t,5.67,6.8):0),
    // Lay her right forearm along the wood. Rest the other hand
    // across the cuff, fingers facing back toward Rook.
    crossed:true,palmYaw:s=>kadePalms[s].yaw,palmPitch:s=>kadePalms[s].pitch,
    grips:s=>V.add([kade[0],0,kade[2]-.044*reachTable],kadePalms[s].offset)},
   {role:'kez',pos:[-14.37,0,16.06],yaw:Math.PI,seated:true,restHands:true,phase:.37,look:[0,1.27,21.75],jaw:0,
    grips:s=>[-14.37-s*.15,.807,15.62]},
   {role:'father',pos:[-14.65,0,12.26],yaw:Math.PI,seated:true,phase:.58,look:[-14.60,1.0,10.7],jaw:0},
   {role:'daughter',pos:[-14.60,.13,10.70],yaw:0,seated:true,scale:.77,phase:.18,look:[-14.65,1.2,12.26],jaw:0}
 ];
 // Follow Marr's recording for articulation and emphasis. Keep
 // blinking on the room clock while the player considers a reply.
 const marr=cast.find(a=>a.role==='bartender');
 const warning=speaking&&hearthBoothPhones[VoiceBank.clips[voiceKey]];
 const phase=clock%11.64;
 const close=at=>arrivalEase(phase,at-.086,at)*(1-arrivalEase(phase,at+.012,at+.163));
 const mouth=warning?boothArticulation(warning,lineAge,jaw):{jaw:marr.jaw};
 marr.jaw=mouth.jaw;
 marr.performance={...mouth,blink:Math.max(close(1.37),close(5.04),close(9.92)),
   brow:warning?.62*glance(.73,1.42)+.37*glance(5.29,5.96):0};
 // Stagger closures around the shift from the band to the other pilot.
 // The continuous room clock keeps the lids moving during a long choice.
 for(const actor of cast)if(actor.boothPortrait){
   const pilot=actor.role==='rook',period=pilot?10.74:12.18,phase=clock%period;
   const blink=at=>arrivalEase(phase,at-.079,at)*(1-arrivalEase(phase,at+.014,at+.156));
   const smile=pilot&&atBooth?slide*(1-.78*arrivalEase(t,5.2,8.6))*(speaker==='Elias Rook'?.26:1):0;
   const talking=dialogue&&speaker===(pilot?'Elias Rook':'Kade');
   const mouth=talking?boothArticulation(dialogue,lineAge,jaw):null;
   if(mouth)actor.jaw=mouth.jaw;
   const reaction=dialogue?boothReaction(line,lineAge,talking):null;
   actor.speechPitch=reaction?.pitch||0;
   // Let the smile fade as he describes the evacuation. Do not bring
   // back an open grin each time the reply switches back to Kade.
   const expression=dialogue&&line!==hearthCounterLines.concern[1] ? .14 : 1;
   if(!talking&&pilot)actor.jaw*=expression;
   actor.performance={jaw:actor.jaw,...mouth,smile:smile*expression*(1-(mouth?.press||0)),
     brow:reaction?.brow||0,blink:(pilot?.73:.69)*Math.max(blink(pilot?1.78:2.55),blink(pilot?6.83:8.71))};
 }
 // As Rook sits, follow her actual face through the lean and the
 // glance at his band. Measure the head pose without submitting a mesh.
 if(atBooth&&sit>0){
   const listener=cast.find(a=>a.role==='kade');
   cast.find(a=>a.role==='rook').partnerGaze={at:arrivalActor(listener,clock,{measureEyes:true}),weight:sit};
 }
 let camera;
 if(atDoor)camera=lookAt([-13.71,1.85,8.88],[-17.89,1.44,15.13],1.02);
 else if(atCounter){
   const q=arrivalEase(t,1.8,4.4);
   camera=lookAt(V.mix([-15.97,1.66,10.9],[-17.77,1.55,16.31],q),V.mix([-18.59,1.22,13.69],[-19.49,1.36,15.52],q),.89);
 }else if(crossing){
   // Finish beside the aisle end of the booth. Looking diagonally across
   // the old seat mark put the stone end of the arch over the ward.
   const turn=arrivalEase(t,3.45,6.72);
   camera=lookAt(V.mix([rook[0]+.56,1.62,rook[2]-.83],[-16.10,1.49,20.24],turn),
     V.mix([-14.51,1.10,20.31],[-13.56,1.25,19.90],turn),.92-.10*turn);
 }
 // Keep the exchange on the aisle side, with Rook to the left of Kade.
 else if(speaker==='Elias Rook')camera=lookAt([-15.21,1.22,20.21],[-13.72,1.132,20.64],.58);
 else{
   // Widen for the turn into the open end of the bench, then settle.
   const aspect=renderer.canvas?.width/renderer.canvas?.height||1.6;
   const settle=arrivalEase(t,.29,1.96),standing=1-settle;
   camera=lookAt([-16.24,1.188+.20*standing,20.04+.59*standing],[-13.74,1.023+.26*standing,20.30+.33*standing],
     Math.max(.417+.270*standing,2*Math.atan((.357+.119*standing)/aspect)));
 }
 camera.enclosedWorkroom=true;
 camera.boothLight=atBooth?1:crossing?arrivalEase(t,4.25,6.6):0;
 return {cast,camera,rag,place,age:clock,lamps:hearthBarLamps(atBooth,atCounter)};
}
function syncHearthSpeech(view){
 const exchange=view.exchange;
 if(exchange){
   const [ask,answer]=exchange;
   const asking=AudioDeck.recordedTime?.(VoiceBank.key(ask.line,ask.speaker))!=null;
   const {speaker,line}=asking?ask:answer;
   if(!asking)delete view.exchange;
   if(view.line!==line){
     view.speaker=speaker;view.line=line;view.lineAge=0;
     const caption=ui.querySelector('.hearth-dialogue p'),name=ui.querySelector('.hearth-dialogue .eyebrow');
     if(caption)caption.textContent=line;
     if(name)name.textContent=speaker;
   }
 }
 // The recording clock stops during buffering and tab suspension.
 const elapsed=AudioDeck.recordedTime?.(VoiceBank.key(view.line,view.speaker));
 if(elapsed!=null)view.lineAge=elapsed;
}
function renderHearthBar(dt){
 if(!hearthBarVisit||!p?.recruitment||p.recruitment.patrons)return;
 const view=hearthBarVisit;view.age+=dt;view.lineAge+=dt;view.clock+=dt;
 syncHearthSpeech(view);
 p.recruitment.barMoment={place:view.place,age:view.age,clock:view.clock};
 const lookingOut=view.place==='booth'&&p.recruitment.watchingWard;
 // Resolve the shot after syncing audio. The question and answer share
 // one save position and may change speakers without a page transition.
 if(renderer.presentingStory&&!lookingOut){
   if(view.place==='counter')return counterTalk.ready()?counterTalk.render(view):renderer.storyFrame(barCounter.art);
   if(view.place==='booth'){
     // The question and its answer share one page, so follow the caption.
     if(view.act?.line!==view.line){
       const act=view.act;
       view.act=windowBooth.open(view.speaker,view.line,hearthMeetings.bar,act||{clock:view.clock});
     }
     Object.assign(view.act,{clock:view.clock-dt,lineAge:view.lineAge-dt});
     return windowBooth.render(view.act,dt);
   }
   if(view.place==='entrance'&&barEntrance.ready())return barEntrance.render(view);
   if(view.place==='aisle'&&barAisle.ready())return barAisle.render(view);
   return renderer.storyFrame(hearthRain.plate('art/hearth-entrance.webp'));
 }
 const room=renderer.presentingStory?
   {cast:[],place:view.place,age:view.clock,lamps:hearthBarLamps(true,false)}:
   hearthBarParty(view.place,view.age,view.speaker,view.line,view.lineAge,view.clock);
 if(lookingOut){
   const rook=room.cast.find(actor=>actor.role==='rook');
   // Lean past the rack into the clear span of the last pane. Keep
   // the admission lamp between the command strip and the dialogue.
   room.camera=lookAt(V.add(rook?.pos||hearthBoothSeat,[.644,1.51,-.62]),[0,1.96,19.42],.66);
   // The ward is an inspection shot. In particular, let the software
   // renderer resolve fine lettering above its 960 px flight budget.
   room.camera.closeupDetail=true;
   room.cast=room.cast.filter(actor=>actor!==rook);
 }
 renderHearthArrival(hearthArrivalEnd,room);
}

// A folded wiping cloth sits between the bartender's right palm and the oak.
function buildBarTowel({mesh,quad,tube}){
 const m=mesh(),w=.185,d=.136,rows=8,columns=12,axes=V.basis(clothTurn);
 const point=(i,j)=>{
   const u=i/columns,v=j/rows;
   return mountToWorld([(u-.5)*w+.009*Math.sin(v*6.2),
     .004+.003*(1+Math.cos(u*23+v*3))*(.25+v*.75)+.008*Math.exp(-(((u-.72)/.11)**2)),
     (v-.5)*d+.007*Math.sin(u*6.5+.5*v)],[0,0,0],axes,1);
 };
 for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
   const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),e=point(i,j+1);
   const underside=p=>[p[0],p[1]-.004,p[2]],lo=[a,b,c,e].map(underside);
   const tone=i===2||i===3?'#83918a':'#c9c4af';
   quad(m,a,b,c,e,tone,-1,[0,-.1,0]);
   quad(m,...lo,tone,-1,[0,.10,0]);
   for(const [edge,k] of [[i===0,3],[i===columns-1,1],[j===0,0],[j===rows-1,2]]){
     if(!edge)continue;
     const top=[a,b,c,e],next=(k+1)%4;
     quad(m,top[k],top[next],lo[next],lo[k],tone,-1,[0,.006,0]);
   }
 }
 for(let j=0;j<rows;j++)for(const i of [0,columns])tube(m,point(i,j),point(i,j+1),.0025,.0025,'#a8a799',6);
 return m;
}
