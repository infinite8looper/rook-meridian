/* Authored in metres around the custody carrier's measured attachment datum. */
function buildArmoredTransport({mesh,quad,cap,wearQuad,tube,engine,mix},fixtures,livery,compact=false){
  const m=mesh(), panels=[],model=p=>p.map(n=>n/15);
  m.wearPanelCount=0;
  const alloy='#938472', plate='#b3a18b', flank='#71685d', frame='#454344', joint='#222128';
  const band=livery||'#de6925',copper='#b77a39',rim='#8e857a',rubber='#13181a';
  const lerp=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
  const lift=(p,n,d)=>p.map((v,i)=>v+n[i]*d);
  function cutBacking(face,n,first,depth){
    const axis=n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
    const u=(axis+1)%3,v=(axis+2)%3;
    const center=face.reduce((s,p)=>s.map((x,k)=>x+p[k]/face.length),[0,0,0]);
    const sides=face.map((a,i)=>{
      const b=face[(i+1)%face.length],du=b[u]-a[u],dv=b[v]-a[v];
      const side=p=>du*(p[v]-a[v])-dv*(p[u]-a[u]);
      const sign=Math.sign(side(center));return p=>sign*side(p);
    });
    const low=face[0].map((_,k)=>Math.min(...face.map(p=>p[k]))-depth);
    const high=face[0].map((_,k)=>Math.max(...face.map(p=>p[k]))+depth);
    panels.push({first,n,sides,low,high,origin:face[0],depth});
    return {center,axis};
  }
  function panel(points,color,inside,wear=false,emission=0){
    const first=m.p.length,face=points.map(model);
    if(wear)wearQuad(m,...face,color,model(inside));
    else quad(m,...face,color,emission,model(inside));
    const n=m.n.slice(first,first+3),{axis,center}=cutBacking(face,n,first,.13/15);
    const inset=face.map(p=>p.map((v,k)=>k===axis?v-Math.sign(n[k])*.14/(15*Math.abs(n[k])):v));
    const interior=lerp(center,inset.reduce((s,p)=>s.map((x,k)=>x+p[k]/4),[0,0,0]),.5);
    for(let j=0;j<face.length;j++){
      const k=(j+1)%face.length;quad(m,face[j],face[k],inset[k],inset[j],color,0,interior);
    }
  }
  // Bulkheads can change shape or shift sideways along the spine. A strip
  // joins corresponding edges but leaves the space between the bow runners open.
  function loft(rings,colors){
    const centers=rings.map(ring=>ring.reduce((sum,p)=>sum.map((v,i)=>v+p[i]),[0,0,0]).map(n=>n/ring.length));
    const outline=rings[0];
    const clockwise=outline.reduce((area,a,j)=>{
      const b=outline[(j+1)%outline.length];return area+a[0]*b[1]-b[0]*a[1];
    },0)<0;
    for(let i=1;i<rings.length;i++){
      for(let j=0;j<rings[i].length;j++){
        const k=(j+1)%rings[i].length;
        const face=[rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j]];
        quad(m,...(clockwise?face.reverse():face).map(model),colors[j%colors.length]);
      }
    }
    cap(m,rings[0].map(model),colors[0],0,model(centers[1]));
    cap(m,rings.at(-1).map(model),colors[0],0,model(centers.at(-2)));
  }
  function casing(stations,colors=[plate,alloy,flank,frame,flank,frame,flank,alloy]){
    const rings=stations.map(([z,x,half,low,high])=>{
      const h=high-low,cut=Math.min(h*.19,half*.34);
      return [[-half+cut,high],[half-cut,high],[half,high-cut],[half,low+cut],
        [half-cut,low],[-half+cut,low],[-half,low+cut],[-half,high-cut]].map(([dx,y])=>[x+dx,y,z]);
    });
    loft(rings,colors);
  }
  // Raised inspection leaves, interrupted by narrow dark gasket channels.
  function plateOn(points,inside,color,normal=[0,1,0]){
    const face=(u,v,depth)=>lift(lerp(lerp(points[0],points[1],u),lerp(points[3],points[2],u),v),normal,depth);
    panel(points,frame,inside);
    panel([face(.025,.04,.025),face(.975,.04,.025),face(.975,.96,.025),face(.025,.96,.025)],color,inside,true);
  }
  const rod=(a,b,r1,r2,color,n=8)=>tube(m,model(a),model(b),r1/15,r2/15,color,n);
  // Machine the radiator louvers along the local slope, including the back
  // of the bridge. Each lip tilts outward so the openings shade one another.
  function cooler(surface,inside,x0,x1,z0,z1,count){
    const patch=(a,b,c,d,u,v,col)=>panel([surface(a,c,u),surface(b,c,u),surface(b,d,v),surface(a,d,v)],col,inside);
    patch(x0,x1,z0,z1,.035,.035,frame);
    patch(x0+.06,x1-.06,z0+.06,z1-.06,.05,.05,rubber);
    const n=compact?Math.ceil(count/2):count,step=(z1-z0-.16)/n;
    for(let i=0;i<n;i++){
      const z=z0+.08+i*step;
      patch(x0+.10,x1-.10,z,z+.54*step,.053,.115,i%3?flank:rim);
    }
  }
  // Aft pressure cabinet. Its broad armored shoulders shelter the side carriages.
  const bulk=[
    [-15.40,2.35,-2.05,.10],[-13.30,6.55,-3.35,1.70],[-11.30,9.32,-4.75,2.42],
    [-10.12,11.20,-4.79,2.46],[-6.36,11.20,-4.74,2.46],[-5.33,7.83,-4.63,.65]
  ];
  const ribs=bulk.map(([z,w,b,t])=>[[-.50*w,t],[.50*w,t],[w,t-1.22],[w*.796,b+.55],
    [w*.69,b],[-w*.69,b],[-w*.796,b+.55],[-w,t-1.22]].map(([x,y])=>[x,y,z]));
  loft(ribs,[alloy,plate,frame,joint,frame,joint,frame,plate]);
  // Fit the aft armor to the same triangles as the load-bearing shell.
  // The upper chine dives toward the keel at the back, so a rectangle
  // interpolated across all four corners would cut through the diagonal.
  function bay(row,edge){
    const a=ribs[row][edge],b=ribs[row][(edge+1)%8],c=ribs[row+1][(edge+1)%8],d=ribs[row+1][edge];
    const inside=[0,-1,(a[2]+c[2])/2];
    const surface=(u,v,h)=>{
      const q=a.map((x,i)=>x+(c[i]-x)*Math.min(u,v)+
        (u>v?(b[i]-x)*(u-v):(d[i]-x)*(v-u)));
      return q.map((x,i)=>x+(x-inside[i])*h/Math.hypot(...q.map((n,j)=>n-inside[j])));
    };
    return (u,v,w,t,h,col,wear=false,glow=0)=>{
      const corners=[[u,v],[w,v],[w,t],[u,t]];
      // Split both halves at their shared diagonal for smaller access
      // plates as well as the full-width armor cladding.
      const rim=[];
      for(const [i,[x,y]] of corners.entries()){
        const [p,q]=corners[(i+1)%4];
        rim.push([x,y]);
        if((x-y)*(p-q)<0)rim.push(x===p?[x,x]:[y,y]);
      }
      const first=rim.findIndex(([x,y])=>x===y);
      if(first>0)rim.push(...rim.splice(0,first));
      const points=rim.map(([x,y])=>model(surface(x,y,h)));
      for(let i=1;i<points.length-1;i++){
        const start=m.p.length/9;
        cap(m,[points[0],points[i],points[i+1]],col,glow,model(inside));
        if(wear&&m.p.length/9>start)(m.wearFaces??=[])[start]=2*(1+(m.wearPanelCount%126));
      }
      if(wear)m.wearPanelCount++;
    };
  }
  // Raised bridge with a forward-raked brow and a two-level armor sill.
  casing([[-12.70,0,2.50,1.25,2.18],[-10.20,0,3.40,1.65,5.04],[-8.03,0,3.35,1.65,5.04],[-5.76,0,2.95,.62,2.72]]);
  const roofAt=z=>5.04+(2.72-5.04)*(z+8.03)/2.27;
  const aftBrow=(x,z,h)=>[x,2.18+2.86*(z+12.7)/2.5+h,z];
  cooler(aftBrow,[0,1,-10],-1.87,1.87,-12.16,-11.64,4);
  cooler(aftBrow,[0,1,-10],-2.16,-.88,-10.94,-10.34,4);
  const bridge=[[-2.48,roofAt(-7.78),-7.78],[2.48,roofAt(-7.78),-7.78],[2.39,roofAt(-6.42),-6.42],[-2.39,roofAt(-6.42),-6.42]];
  for(let i=0;i<5;i++){
    const lo=i/5+.011,hi=(i+1)/5-.011;
    const pane=(u,v,h=.055)=>lift(lerp(lerp(bridge[0],bridge[1],u),lerp(bridge[3],bridge[2],u),v),[0,.70,.72],h);
    const inside=[0,3,-9];
    panel([pane(lo,.02),pane(hi,.02),pane(hi,.90),pane(lo,.90)],joint,inside);
    const glass=(a,b,c,d,h,col,em)=>panel([pane(a,c,h),pane(b,c,h),pane(b,d,h),pane(a,d,h)],col,inside,false,em);
    glass(lo+.010,hi-.010,.09,.82,.071,i===2?'#214959':'#164052',.08);
    glass(lo+.014,hi-.014,.65,.79,.079,'#307285',.10);
    glass(lo+.035,lo+.093,.16,.30,.082,'#ffbb56',.82);
    if(!compact)glass(hi-.047,hi-.025,.12,.61,.084,'#448598',.08);
  }
  // The armored cable trunk crosses the lower deck and ends at a bearing
  // housing between the two lamps. Its end stops short of the open bow.
  rod([0,.36,-5.45],[0,.36,9.93],.54,.48,alloy,16);
  for(const z of [-4.66,-.82,3.43,7.21,9.61]){
    rod([0,.36,z],[0,.36,z+.18],.56,.55,flank,16);
  }
  rod([0,.36,9.95],[0,.36,10.04],.41,.36,frame,12);
  rod([0,.36,10.04],[0,.36,10.08],.24,.22,alloy,12);
  for(const sign of [-1,1]){
    const right=sign>0;
    // Composite armor leaves, shadowed fasteners and emergency lamps.
    for(let row=0;row<4;row++){
      const cover=bay(row,right?2:6);
      cover(.018,.018,.982,.982,.042,joint);
      for(const [u,w] of [[.037,.462],[.49,.955]]){
        cover(u,.054,w,.946,.073,row===1?flank:frame,true);
        if(!compact)for(const v of [.10,.83])cover(u+.025,v,u+.062,v+.055,.105,rim);
      }
      if(row===1||row===3){
        const u=right?.10:.57;
        cover(u,.16,u+.272,.83,.115,rubber);
        for(let i=0;i<4;i++)cover(u+.025+.061*i,.19,u+.048+.061*i,.79,.139,flank);
      }
      if(row===0){
        const u=right?.31:.63;
        cover(u,.16,u+.067,.70,.131,'#ff9c43',false,.98);
      }
    }
    const aftBand=bay(2,right?1:7);
    aftBand(.012,.11,.988,.76,.055,band,true);
    const blister=bay(1,right?1:7);
    blister(.04,.035,.964,.96,.051,alloy,true);
    blister(.24,.54,.67,.69,.075,frame);
    blister(.29,.57,.61,.64,.105,flank);
    // Fore arms each carry a top socket. The underside of their central notch
    // is inclined in opposite directions for the two low flank sockets.
    const cross=[
      [.08,-2.37],[.12,.69],[1.36,-.31],[3.74,-.31],[4.95,-.70],
      [5.14,-2.43],[4.19,-3.29],[1.37,-3.70]
    ];
    loft([[-6.05,1],[1.68,1],[9.97,1],[10.50,.93]].map(([z,f])=>cross.map(([x,y])=>[sign*x*f,y,z])),
      [frame,alloy,plate,alloy,flank,frame,flank,flank]);
    // Long forward skids. Each tapers both in height and width. Three inset
    // wear strips follow the actual rails and continue around the falling nose.
    const skid=[[8.80,1.03,4.87,-2.32],[11.35,1.01,5.25,-1.82],[13.62,1.00,8.40,-2.75],
      [16.88,1.04,5.58,-3.80],[20.70,1.04,1.72,-5.08]];
    const ring=([z,l,r,t])=>[[l,t],[r-.18,t-.26],[r,t-.52],[r,t-1.10],[l,t-1.07]]
      .map(([x,y])=>[sign*x,y,z]);
    const stripeEdges=[0,.18,.234,.42,.474,.72,.774,1];
    const skidRings=skid.map(seat=>{
      const [inner,outer,...under]=ring(seat);
      return [...stripeEdges.map(t=>lerp(inner,outer,t)),...under];
    });
    loft(skidRings,[plate,flank,plate,flank,plate,flank,plate,alloy,flank,frame,flank]);
    // Carry one chevron across the tapered skid. Split it at the wear
    // strips, whose upper faces bend as they converge at the tip.
    const track=(u,t)=>lift(lerp(lerp(skidRings[2][0],skidRings[2][7],u),
      lerp(skidRings[3][0],skidRings[3][7],u),t),[0,1,0],.045);
    for(let k=1;k<stripeEdges.length;k++){
      const a=stripeEdges[k-1],b=stripeEdges[k],t=u=>.06+.54*u;
      panel([track(a,t(a)),track(b,t(b)),track(b,t(b)+.28),track(a,t(a)+.28)],k%2?band:mix(band,frame,.32),[sign*3,-5,15],true);
    }
    // Vent on the fixed root of the landing skid. The two guide rails
    // diverge here, with their top edges falling at different rates.
    const skidFace=(u,t,h)=>lift(lerp(lerp(skidRings[1][0],skidRings[1][7],u),
      lerp(skidRings[2][0],skidRings[2][7],u),t),[0,1,0],h);
    cooler(skidFace,[sign*5,-4,13],.78,.948,.38,.91,5);
    // Outboard machinery nacelle and separate narrow linkage leave a deep
    // opening to either side of the forward runners.
    casing([[-12.84,sign*6.40,1.12,-3.83,-.66],[-9.34,sign*6.81,1.60,-4.50,.54],
      [-5.60,sign*6.83,1.64,-4.56,.65],[.20,sign*6.83,1.65,-4.56,.65],[1.78,sign*6.83,1.60,-4.52,.21]]);
    casing([[.60,sign*7.98,.48,-4.54,-3.15],[11.50,sign*8.03,.44,-4.56,-3.70],[13.63,sign*8.01,.38,-4.47,-3.67]]);
    for(const z of [2.44,5.10,7.76,10.42]){
      const y=-3.15-.55*(z-.60)/10.90;
      casing([[z,sign*8,.485,-4.60,y+.047],[z+.154,sign*8,.485,-4.60,y+.043]],
        [frame,flank,frame,joint,frame,joint,frame,flank]);
    }
    cooler((x,y,h)=>[sign*x,y,1.78+h],[sign*6.85,-1,0],5.73,7.95,-2.94,-1.69,6);
    // Service hatches in the cheeks and the recessed pair of forward lamps.
    const cheek=[sign*3.1,-2.1,8],front=10.50;
    for(const dx of [1.78,3.91]){
      const lamp=(sx,y,z)=>[sign*(dx+sx),y,z];
      panel([lamp(-.34,-.66,front+.02),lamp(.34,-.66,front+.02),lamp(.34,-1.44,front+.02),lamp(-.34,-1.44,front+.02)],joint,cheek);
      panel([lamp(-.23,-.77,front+.033),lamp(.23,-.77,front+.033),lamp(.23,-1.32,front+.033),lamp(-.23,-1.32,front+.033)],'#ffb14f',cheek,false,.91);
    }
    for(const z of [1.90,4.70,7.55]){
      const x=sign*5.09;
      const panelPt=(zz,t)=>[x+sign*(t-.5)*.19,-.91-1.43*t,zz];
      plateOn([panelPt(z,0),panelPt(z+2.48,0),panelPt(z+2.48,1),panelPt(z,1)],cheek,z===4.70?joint:flank,[sign,0,0]);
      if(z===4.70){
        const lamp=(dz,t)=>lift(panelPt(z+dz,t),[sign,0,0],.057);
        panel([lamp(.23,.35),lamp(2.25,.35),lamp(2.25,.45),lamp(.23,.45)],'#55d5e6',cheek,false,1.15);
        (m.sealLamps??=[]).push(model(lamp(1.24,.4)));
      }else rod([x+sign*.10,-1.76,z+.25],[x+sign*.10,-1.76,z+.66],.068,.068,frame);
    }
    // Series of service backs on the aft shoulders. The roof falls 1.22 m
    // from its inner lip to the outer shoulder; the plates follow that slope.
    const shoulder=(x,z,h=0)=>[sign*x,2.46-1.22*(x-5.60)/5.60+h,z];
    cooler((x,z,h)=>[sign*x,2.46+h,z],[sign*4.5,1,-9],3.54,5.47,-10.03,-6.50,11);
    for(const z of [-9.70,-8.28]){
      plateOn([shoulder(6.04,z,.024),shoulder(9.87,z,.024),shoulder(9.87,z+1.17,.024),shoulder(6.04,z+1.17,.024)],
        [sign*7.70,0,z],z<-9?band:alloy,[sign*.21,.98,0]);
      for(let j=0;j<4;j++){
        const x=7.42+j*.46;
        panel([shoulder(x,z+.18,.065),shoulder(x+.15,z+.18,.065),shoulder(x+.15,z+.64,.065),shoulder(x,z+.64,.065)],frame,[sign*7.70,0,z]);
      }
    }
    // Access strip on the raked front wall below the bridge. The bevel of
    // the shoulder above it leaves daylight on the housings as the ship turns.
    const apron=(x,z,h)=>[sign*x,.65+(2.46-.65)*(-5.33-z)/1.03+h,z+.03];
    for(const x of [1.14,2.62,6.02]){
      const low=-5.62,high=-6.15;
      panel([apron(x,low,.03),apron(x+.81,low,.03),apron(x+.81,high,.03),apron(x,high,.03)],frame,[0,-1,-9]);
      panel([apron(x+.08,low-.06,.055),apron(x+.73,low-.06,.055),apron(x+.73,high+.055,.055),apron(x+.08,high+.055,.055)],flank,[0,-1,-9]);
    }
    cooler((x,z,h)=>apron(x,z,h+.02),[sign*4.6,-1,-9],3.68,5.50,-6.28,-5.42,7);
    // Side glazing shares the cabinet's vertical faces just abaft the brow.
    const pane=(y,z,d=0)=>[sign*(3.40-.05*(z+10.20)/2.17+d),y,z];
    for(const z of [-9.84,-8.99]){
      panel([pane(4.24,z,.025),pane(4.24,z+.68,.025),pane(3.47,z+.68,.025),pane(3.47,z,.025)],joint,[0,3,z]);
      panel([pane(4.14,z+.09,.038),pane(4.14,z+.60,.038),pane(3.57,z+.60,.038),pane(3.57,z+.09,.038)],'#1e6073',[0,3,z],false,.08);
    }
    for(const z of [-4.60,-3.03,-1.46]){
      plateOn([[sign*5.87,.685,z],[sign*7.78,.685,z],[sign*7.78,.685,z+1.38],[sign*5.87,.685,z+1.38]],
        [sign*6.81,-1,z],z<-4?frame:flank);
    }
    for(const z of [-4.7,-2.8,-.9,1.0,3.3,5.35,7.4]){
      plateOn([[sign*1.62,-.29,z],[sign*3.69,-.29,z],[sign*3.69,-.29,z+1.50],[sign*1.62,-.29,z+1.50]],
        [sign*2.64,-1,z],z===1?alloy:plate);
    }
    for(const z of [-5.02,-3.80,-2.58,-1.36,-.14]){
      const x=sign*8.50;
      const outer=[[x,-.19,z],[x,-.19,z+.88],[x,-2.86,z+.88],[x,-2.86,z]];
      plateOn(outer,[sign*7,-1,z],z<-1.5?frame:flank,[sign,0,0]);
      for(let k=0;k<3;k++){
        const y=-.68-k*.29,at=x+sign*.04;
        panel([[at,y,z+.17],[at,y,z+.73],[at,y-.10,z+.73],[at,y-.10,z+.17]],joint,[sign*7,-1,z]);
      }
    }
    // Pair the charge line with its insulated return. Both ends turn into
    // the cabinet. Saddle clamps stand on the ribs between access covers.
    for(const [y,color] of [[-2.42,copper],[-2.66,flank]]){
      const port=(x,z)=>[sign*x,y,z];
      rod(port(8.65,-5.28),port(8.65,.12),.072,.072,color);
      for(const [z,turn] of [[-5.28,-.19],[.12,.19]])
        rod(port(8.65,z),port(8.32,z+turn),.072,.083,color);
    }
    for(const z of [-4.01,-2.79,-1.57,-.35]){
      const tie=(x,y)=>[sign*x,y,z];
      rod(tie(8.38,-2.16),tie(8.77,-2.27),.10,.084,frame,6);
      rod(tie(8.77,-2.27),tie(8.77,-2.81),.084,.084,rim,6);
      rod(tie(8.77,-2.81),tie(8.38,-2.87),.084,.10,frame,6);
      if(!compact){
        rod(tie(8.42,-2.16),tie(8.42,-.08),.123,.123,joint);
        rod(tie(8.42,-.08),tie(7.91,.64),.123,.123,frame);
        rod(tie(8.42,-1.18),tie(8.42,-.84),.152,.152,alloy);
      }
    }
    // Aft shoes, with closed armor tips and exposed drive lips on each nacelle.
    casing([[-9.64,sign*9.14,.50,-5.95,-3.37],[-8.73,sign*9.15,.58,-7.28,-3.37],[-7.89,sign*9.14,.57,-7.25,-3.37],[-6.94,sign*9.12,.49,-5.48,-3.37]]);
    // The casing is capped at -12.84. Seat the open throat aft of that
    // bulkhead and flare the segmented heat shield into the outer boot.
    const axis=[sign*6.40,-2.24,-12.84];
    const collar=(z,r,a)=>model([axis[0]+r*Math.cos(a),axis[1]+r*Math.sin(a),z]);
    const segments=compact?12:28;
    for(let j=0;j<segments;j++){
      const u=2*Math.PI*j/segments,v=2*Math.PI*(j+1)/segments;
      const shell=(z,r,w,q,col,inner=false)=>{
        const a=collar(z,r,u),b=collar(z,r,v),c=collar(w,q,v),d=collar(w,q,u);
        if(inner)quad(m,a,b,c,d,col);else quad(m,d,c,b,a,col);
      };
      shell(-12.46,1.38,-13.12,1.25,j%2?frame:flank);
      shell(-13.12,1.25,-13.25,1.17,j%4?rim:copper);
      shell(-13.25,1.17,-13.25,1.05,joint);
      shell(-13.25,1.05,-12.72,.94,rubber,true);
    }
    engine(m,sign*6.40/15,-2.24/15,-13.47/15,1.09/15,flank);
  }
  // Recessed freight floor under the machinery cabinet, with two transverse
  // door seals and a central guide, behind the open ventral forearm channel.
  casing([[-7.60,0,3.9,-4.78,-2.35],[-4.60,0,4.12,-4.76,-2.84],[.28,0,3.88,-4.74,-2.76],[1.48,0,3.42,-3.27,-2.48]]);
  for(const [z,end] of [[-5.04,-3.61],[-2.62,-1.19],[-.67,.16]]){
    const floor=[[-3.58,-4.78,z],[3.58,-4.78,z],[3.58,-4.78,end],[-3.58,-4.78,end]];
    plateOn(floor,[0,-3,z],flank,[0,-1,0]);
  }
  // Cast sockets end on the measured seating plane. The tenth is an exposed
  // inspection blank. Hardware remains in the hull when a carriage is lost.
  for(const [i,{surface,normal,basis}] of fixtures.entries()){
    const foot=surface.map(n=>15*n),p=h=>lift(foot,normal,h);
    const r=i<4?.72:.61;
    // Machine the flange as one shell. Hidden disks inside a stack of closed
    // cylinders can sort ahead of the visible cover in the Canvas painter.
    const ring=(h,radius)=>Array.from({length:12},(_,k)=>{
      const a=(k+.5)*Math.PI/6;
      return model(lift(lift(p(h),basis[0],radius*Math.cos(a)),basis[2],radius*Math.sin(a)));
    });
    const rings=[[-.91,1.16],[-.15,1],[-.022,.92],[-.022,.82],[0,.82]].map(([h,w])=>ring(h,w*r));
    cutBacking(ring(0,.88*r),normal,m.p.length,.24/15);
    const inner=model(p(-.50));
    for(let j=1;j<rings.length;j++)for(let k=0;k<12;k++){
      const next=(k+1)%12;
      quad(m,rings[j-1][k],rings[j-1][next],rings[j][next],rings[j][k],
        [joint,alloy,alloy,frame][j-1],0,inner);
    }
    cap(m,rings.at(-1),i===9?flank:frame,0,inner);
    for(const [x,z] of [[.78,.41],[-.78,.41],[.78,-.41],[-.78,-.41]]){
      const at=lift(lift(p(-.034),basis[0],x*r),basis[2],z*r);
      rod(at,lift(at,normal,.026),.029,.026,frame,6);
    }
  }
  inlayArmoredPanels(m,panels);
  m.armoredTransportFixtures=fixtures;
  return m;
}

// Cut each thin plate's outline into its backing skin. The Canvas painter then
// draws disjoint surfaces even when a long runner spans several shorter plates.
function inlayArmoredPanels(m,panels){
  const vertices=[],normals=[],colors=[],emission=[],wear=[];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const delta=(a,b)=>a.map((v,i)=>v-b[i]);
  function split(loop,side){
    const inner=[],outer=[];
    for(let j=0;j<loop.length;j++){
      const a=loop[j],b=loop[(j+1)%loop.length],da=side(a),db=side(b);
      (da>=0?inner:outer).push(a);
      if((da>0&&db<0)||(da<0&&db>0)){
        const t=da/(da-db),p=a.map((v,k)=>v+(b[k]-v)*t);
        inner.push(p);outer.push(p);
      }else if(da===0)outer.push(a);
    }
    return [inner,outer];
  }
  for(let i=0;i<m.p.length;i+=9){
    const a=m.p.slice(i,i+3),b=m.p.slice(i+3,i+6),c=m.p.slice(i+6,i+9),n=m.n.slice(i,i+3);
    const low=a.map((v,k)=>Math.min(v,b[k],c[k])),high=a.map((v,k)=>Math.max(v,b[k],c[k]));
    let fragments=[[a,b,c]];
    for(const panel of panels){
      if(panel.first<=i||dot(panel.n,n)<.985||low.some((v,k)=>v>panel.high[k]||high[k]<panel.low[k]))continue;
      const depth=dot(n,delta(panel.origin,a));
      if(depth<-.004/15||depth>panel.depth)continue;
      const next=[];
      for(const patch of fragments){
        let overlap=patch;const outside=[];
        for(const side of panel.sides){
          const [keep,rest]=split(overlap,side);
          if(rest.length>=3)outside.push(rest);
          overlap=keep;
          if(overlap.length<3)break;
        }
        if(overlap.length>=3)next.push(...outside);else next.push(patch);
      }
      fragments=next;
    }
    for(const patch of fragments)for(let j=1;j<patch.length-1;j++){
      const u=delta(patch[j],patch[0]),v=delta(patch[j+1],patch[0]);
      const area=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      if(dot(area,n)<1e-11)continue;
      const tag=m.wearFaces?.[i/9];if(tag)wear[vertices.length/9]=tag;
      vertices.push(...patch[0],...patch[j],...patch[j+1]);
      normals.push(...n,...n,...n);colors.push(...m.c.slice(i,i+9));
      emission.push(...m.e.slice(i/3,i/3+3));
    }
  }
  Object.assign(m,{p:vertices,n:normals,c:colors,e:emission,wearFaces:wear});
}
