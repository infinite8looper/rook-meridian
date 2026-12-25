// Slide the free points of a relief grid onto the outlines of its cuts.
// field(x,y) is a signed distance, negative inside a cut. A carved curve then
// follows the drawn arc instead of stepping from cell to cell.
function settleRelief(x,y,field,levels,cell){
 for(let pass=0;pass<2;pass++){
  const d=field(x,y);let gap=Infinity;
  for(const level of levels)if(Math.abs(d-level)<Math.abs(gap))gap=d-level;
  if(Math.abs(gap)>.52*cell)break;
  const e=cell*.12,gx=(field(x+e,y)-field(x-e,y))/(2*e),gy=(field(x,y+e)-field(x,y-e))/(2*e),g=gx*gx+gy*gy;
  if(g<.2)break;
  const move=clamp(gap/g,-.5*cell,.5*cell);x-=move*gx;y-=move*gy;
 }
 return [x,y];
}
// Split each cell along the carving, so its edge is never crossed by a crease.
function reliefQuad(quad,m,[a,b,c,d],field,...rest){
 const [e,f,g,h]=[a,b,c,d].map(field);
 if(Math.abs(e-g)>Math.abs(f-h))quad(m,b,c,d,a,...rest);else quad(m,a,b,c,d,...rest);
}
// The removed Golden Anchor panels travel with the player. Build the cuts in
// the stone itself so they can be inspected under a different light at home.
function buildSenetPanels({mesh,box,tube,tri,quad,join,shade}){
 const m=mesh();m.surfaceAtlas='art/golden-anchor-sample.webp';
 const iron='#4f514d',gunmetal='#323c3e',worn='#8c826b',leather='#5f493a';
 // The tray is an open channel section with corner feet and two lifting loops.
 box(m,[0,-1.096,0],[2.92,.067,.81],gunmetal);
 for(const z of [-.389,.389])box(m,[0,-1.047,z],[2.92,.097,.041],iron);
 for(const s of [-1,1]){
   box(m,[s*1.435,-1.048,0],[.051,.096,.81],iron);
   for(const z of [-.285,.285])box(m,[s*1.27,-1.132,z],[.24,.016,.15],leather);
   for(const z of [-.14,.14])tube(m,[s*1.401,-1.045,z],[s*1.53,-.949,z],.022,.023,worn,10);
   tube(m,[s*1.53,-.949,-.14],[s*1.53,-.949,.14],.028,.028,leather,14);
 }
 const rows=78,cols=60;
 function score(x,y,ax,ay,bx,by){
   const dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);
   return Math.hypot(x-ax-t*dx,y-ay-t*dy);
 }
 for(const sign of [-1,1]){
   const cx=.69*sign,grid=[];
   // Each crescent lies between two arcs, so its tips taper into the parent
   // rock. The chisel left the outer edge slightly uneven.
   function crescent(x,y){
     let near=1;
     for(const [row,h] of [.58,.045,-.475].entries()){
       const xx=x+.025*Math.sin(row+sign),yy=(y-h)*1.22+.03*Math.sin(5*x+row);
       const outer=Math.hypot(xx,yy)-.322-.0035*Math.sin(Math.atan2(yy,xx)*11+sign);
       near=Math.min(near,Math.max(outer,.330-Math.hypot(xx,yy-.112)));
     }
     return near;
   }
   function sample(x,y){
     const phase=sign*2.1+y*1.9+x*.39;
     const bedding=y*42+x*(sign>0?3.1:-3.7)+.9*Math.sin(x*6.5+phase);
     const chip=.0019*Math.sin(77*x+31*y)*Math.cos(47*y-15*x);
     let repair=1;const moon=crescent(x,y);
     for(const [row,h] of [.58,.045,-.475].entries()){
       // The last two right cuts were corrected.
       if(sign>0&&row===1)repair=score(x,y,-.30,h-.126,-.17,h+.008);
       if(sign>0&&row===2)repair=Math.min(repair,score(x,y,-.17,h-.225,.19,h-.047));
     }
     // The second hand stopped at half depth. Leave a narrow ridge of
     // intact stone between the new cut and the tip of the crescent.
     const groove=smoothStep(clamp(-moon/.034,0,1)),lip=Math.max(0,1-Math.abs(moon-.006)/.012);
     const cut=Math.max(.062*groove,.031*Math.max(0,1-repair/.034));
     return [.112+.012*Math.sin(7*y+3*x+phase)+.0018*Math.sin(bedding)+chip*.44-cut+.005*lip,cut/.062];
   }
   for(let j=0;j<=rows;j++){
     const v=j/rows,edge=.61+.017*Math.sin(35*v+sign)+.01*Math.sin(71*v);
     const left=-edge+.15*Math.max(0,1-v*8)+.18*Math.max(0,9*v-8);
     const right=edge-.13*Math.max(0,1-v*10)-.088*Math.max(0,7*v-6);
     const row=[];
     for(let i=0;i<=cols;i++){
       const u=i/cols,x=left+(right-left)*u;
       const lower=-.946+.05*u+.027*Math.sin(u*16+sign)+.01*Math.cos(u*47);
       const upper=.981-.041*sign*u+.031*Math.sin(12*u+sign)+.014*Math.sin(37*u);
       let y=lower+(upper-lower)*v,px=x;
       if(i&&j&&i<cols&&j<rows)[px,y]=settleRelief(x,y,crescent,[0,-.034],.021);
       const [height]=sample(px,y);
       const vertex=[cx+px,y,height];
       row.push(vertex);
     }
     grid.push(row);
   }
   const start=m.p.length;
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
     const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i+1],d=grid[j+1][i];
     reliefQuad(quad,m,[a,b,c,d],q=>crescent(q[0]-cx,q[1]),'#7d6856');
   }
   // Take the normal from the carved surface, not from the flat facet.
   // Negative emission is the proportion of light blocked in the cut.
   for(let k=start;k<m.p.length;k+=3){
     const e=.006,x=m.p[k]-cx,y=m.p[k+1],n=V.unit([sample(x-e,y)[0]-sample(x+e,y)[0],sample(x,y-e)[0]-sample(x,y+e)[0],2*e]);
     for(let q=0;q<3;q++)m.n[k+q]=n[q];
     m.e[k/3]=-sample(x,y)[1];
   }
   mapSurfaceTriangles(m,start,m.p.length,(x,y)=>[.5+(x-cx)*.59+sign*.099,.52-y*.43+sign*.028]);
   const rim=[...grid[0],...grid.slice(1).map(r=>r[cols]),...grid[rows].slice(0,-1).reverse(),...grid.slice(1,-1).reverse().map(r=>r[0])];
   let edge=rim;
   for(const [n,z] of [.074,.042,-.021,-.083,-.122].entries()){
     const layer=rim.map(([x,y],i)=>{
       const f=.984+.011*Math.sin(n*1.55+i*.29)+.004*Math.sin(i*2.2+n);
       return [cx+(x-cx)*f,y*f,z+.011*Math.sin(i*.07+n)];
     });
     join(m,edge,layer,shade('#706050',[1.12,.73,1,.86,.76][n]));edge=layer;
   }
   for(let i=0;i<edge.length;i++)tri(m,[cx,0,-.143],edge[(i+1)%edge.length],edge[i],'#62544a');
   // Four felt-lined saddles secure the slabs. Feet, shanks, washers and
   // hex nuts remain distinguishable when the player turns the rack over.
   for(const off of [-.48,.48]){
     const x=cx+off;
     box(m,[x,-.983,0],[.22,.092,.58],iron);
     for(const s of [-1,1]){
       const z=s*.168;
       box(m,[x,-.84,z],[.116,.25,.047],iron);
       box(m,[x,-.751,z-s*.026],[.134,.125,.031],leather);
       tube(m,[x,-.782,z+s*.018],[x,-.782,z+s*.047],.043,.043,worn,16);
       tube(m,[x,-.782,z+s*.045],[x,-.782,z+s*.073],.029,.027,gunmetal,6);
       tube(m,[x,-.946,s*.242],[x,-.922,s*.242],.041,.038,worn,8);
     }
   }
 }
 return m;
}
