/* Campaign landmark silhouettes. Flight +Z is forward and +Y is up. */
(() => {
  'use strict';
  const TAU=Math.PI*2;
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const scale=(a,n)=>[a[0]*n,a[1]*n,a[2]*n];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=v=>scale(v,1/(Math.hypot(...v)||1));
  const midway=(a,b)=>scale(add(a,b),.5);
  const mean=points=>scale(points.reduce(add,[0,0,0]),1/points.length);
  const colorCache=new Map();
  function rgb(color) {
    if(Array.isArray(color))return color;
    if(!colorCache.has(color)){const c=parseInt(color.slice(1),16);colorCache.set(color,[(c>>16)/255,((c>>8)&255)/255,(c&255)/255]);}
    return colorCache.get(color);
  }
  const shade=(color,n)=>rgb(color).map(c=>Math.min(1,c*n));
  const steel='#566273', titanium='#a4adad', dark='#222c38', amber='#ffb964', charcoal='#383f50', ice='#a4eaff';
  function grow(seed) {let s=seed>>>0;return()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);}
  function mesh(){return {p:[],n:[],c:[],e:[]};}
  function tri(m,a,b,c,color,e=0,inside=null){
    let n=cross(sub(b,a),sub(c,a)); if(inside&&dot(n,sub(a,inside))<0){const t=b;b=c;c=t;n=scale(n,-1);}
    if(dot(n,n)<1e-14)return;n=unit(n);const col=rgb(color);
    m.p.push(...a,...b,...c);m.n.push(...n,...n,...n);m.c.push(...col,...col,...col);m.e.push(e,e,e);
  }
  function quad(m,a,b,c,d,col,e=0,inside=null){tri(m,a,b,c,col,e,inside);tri(m,a,c,d,col,e,inside);}
  function cap(m,ring,col,e,inside){for(let i=1;i<ring.length-1;i++)tri(m,ring[0],ring[i],ring[i+1],col,e,inside);}
  function join(m,A,B,col,e=0){
    const inside=midway(mean(A),mean(B));for(let i=0;i<A.length;i++){const j=(i+1)%A.length;quad(m,A[i],A[j],B[j],B[i],col,e,inside);}
  }
  // The wall of a recess, seen from within it: join() wound toward the middle.
  // The Canvas renderer culls by these normals; WebGL draws both sides.
  function recess(m,A,B,col,e=0){
    const middle=midway(mean(A),mean(B));
    for(let i=0;i<A.length;i++){const j=(i+1)%A.length;quad(m,A[i],A[j],B[j],B[i],col,e,add(middle,scale(sub(midway(A[i],B[j]),middle),2)));}
  }
  function tube(m,a,b,r0,r1,col,n=8,e=0,angle=0){
    const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.85?[1,0,0]:[0,1,0])),v=cross(axis,u),A=[],B=[];
    for(let i=0;i<n;i++){const t=TAU*i/n+angle,d=add(scale(u,Math.cos(t)),scale(v,Math.sin(t)));A.push(add(a,scale(d,r0)));B.push(add(b,scale(d,r1)));}
    join(m,A,B,col,e);const inside=midway(a,b);cap(m,A,col,e,inside);cap(m,B,col,e,inside);
  }
  function box(m,p,size,col,e=0,az=0){
    const h=scale(size,.5),u=[Math.cos(az),0,-Math.sin(az)],v=[Math.sin(az),0,Math.cos(az)],
      ring=y=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,z])=>add(add(add(p,scale(u,h[0]*x)),scale(v,h[2]*z)),[0,y,0])),A=ring(-h[1]),B=ring(h[1]);
    join(m,A,B,col,e);cap(m,A,col,e,p);cap(m,B,col,e,p);
  }
  const radial=(a,r,y,t=0)=>[Math.cos(a)*r-Math.sin(a)*t,y,Math.sin(a)*r+Math.cos(a)*t];
  const disc=(m,y0,y1,r0,r1,col,n=12,e=0)=>tube(m,[0,y0,0],[0,y1,0],r0,r1,col,n,e);
  function ring(m,R,r,y,segments,col,e=0,start=0,end=TAU){
    const section=a=>[radial(a,R+r,y-r),radial(a,R+r,y+r),radial(a,R-r,y+r),radial(a,R-r,y-r)];
    for(let i=0;i<segments;i++){const A=section(start+(end-start)*i/segments),B=section(start+(end-start)*(i+1)/segments);join(m,A,B,col,e);}
  }
  function berylStern(m,hull,iron,oxide,edge,surveyedCase){
    // The rear process deck ends at +102 m. Two splayed engine frames leave
    // its centerline clear for ore transfer and put the six nozzles outboard.
    tube(m,[0,-4,36],[0,-6,76],12,15,iron,28);
    tube(m,[0,-6,74],[0,-6,88],15,14,hull,28);
    if(surveyedCase){
      const rim=(z,y,r)=>Array.from({length:28},(_,j)=>[r*Math.cos(j*TAU/28),y+r*Math.sin(j*TAU/28),z]);
      // Both short stern guns sight over this pump housing. Loft the two
      // apertures at fixed fore/aft stations so a sloped rim cannot overhang a bore.
      join(m,rim(88,-6,14),rim(91,4.7,7),hull);
      tube(m,[0,4.7,91],[0,4.7,98],7,7,hull,28);
      tube(m,[0,4.7,98],[0,4.7,101],7,6.5,iron,28);
      tube(m,[0,4.7,101],[0,4.7,101.8],4.7,4.7,edge,28);
    }else{
      tube(m,[0,-6,88],[0,-6,98],14,10.5,hull,28);
      tube(m,[0,-6,98],[0,-6,101],10.5,9.8,iron,28);
      tube(m,[0,-6,101],[0,-6,101.8],7,7,edge,28);
    }
    for(const z of [50,61,73,86])tube(m,[0,-6,z],[0,-6,z+1.1],15.6,15.6,edge,28);
    for(const side of [-1,1]){
      const at=(x,y,z)=>[side*x,y,z];
      for(const [y,z] of [[-6,48],[7,64]]){
        tube(m,at(16,y,z),at(76,y+4,z+9),4.8,3.4,hull,16);
        tube(m,at(27,y+4,z),at(65,y+6,z+14),1.1,1.1,oxide,12);
      }
      for(const x of [37,49,61]){
        tube(m,at(x,-5,52),at(x+9,10,73),1.4,1.4,edge,10);
        tube(m,at(x+9,-5,54),at(x,10,69),1.35,1.35,iron,10);
      }
      for(const [x,y] of [[71,10.6],[84,10.6],[77.5,24]]){
        tube(m,at(x,y,45),at(x,y,52),4.3,7.1,iron,24);
        tube(m,at(x,y,52),at(x,y,70),7.1,6.5,hull,24);
        for(const z of [53,59,65])tube(m,at(x,y,z),at(x,y,z+1),7.3,7.3,edge,24);
        tube(m,at(x,y,70),at(x,y,76),6.5,6.8,oxide,24);
        tube(m,at(x,y,76),at(x,y,76.7),5.7,5.7,'#383b39',24);
        tube(m,at(x,y,76.7),at(x,y,76.9),3.8,3.8,'#202a2b',24);
      }
      for(const x of [77,84]){
        tube(m,at(x,23,66),at(x,32,77),.65,.65,edge,10);
        tube(m,at(x,32,77),at(x,32.8,77),1,1,'#dad8a3',16,.7);
      }
    }
  }
  function walkerMiner(serial=0,stacked=false){
    const rand=grow(65323+serial*3491),m=mesh(),iron='#3d494b',hull=fittedProcessExcavator(serial)?(serial===161?'#817367':serial===162?'#718080':serial===152?'#a19372':serial===153?'#807e71':serial===143?'#8096a1':serial===145?'#768968':serial>=135?['#829b9e','#93a8a5','#798f92'][serial%3]:['#988879','#96755e','#ac8467'][serial%3]):['#998462','#8d8f83','#9d7957'][serial%3],oxide='#784f3d',paint='#cda144',edge='#a5ada3';
    // A long keel joins the pressure hulls to the stern gantries. The space
    // between the booms stays open for the two independent cutter arms.
    tube(m,[0,-4,-53],[0,-4,49],11,13,iron,12,0,.13);
    for(const side of [-1,1]){
      const x=side*20;
      tube(m,[x,0,-33],[x,0,37],10,11,hull,18);
      tube(m,[x,0,-40],[x,0,-33],6,10,oxide,18);
      tube(m,[x,0,37],[x,0,44],11,7,hull,18);
      for(const z of [-31,-19,-6,8,21,35]){
        tube(m,[x,0,z],[x,0,z+1.45],10.8,10.8,iron,18);
        tube(m,[x,0,z+1.45],[x,0,z+1.85],11,11,edge,18);
        tube(m,[side*8,-7,z],[x,-4,z+4],1.4,1.4,edge,8);
      }
      // Replaceable longitudinal armour petals, flange bolts and individual oil streaks.
      for(let j=0;j<14;j++){
        const a=TAU*j/14+.13,dx=Math.cos(a),dy=Math.sin(a);
        for(const z of [-29,-15,-2,12,25]){
          const start=[x+dx*10.7,dy*10.7,z],end=[x+dx*10.8,dy*10.8,z+8.7+rand()*2];
          tube(m,start,end,.38,.35,rand()<.18?oxide:shade(hull,.83+rand()*.31),5);
          tube(m,[x+dx*10.85,dy*10.85,z],[x+dx*11.2,dy*11.2,z],.43,.41,edge,6);
        }
        const head=[x+dx*5.35,dy*5.35,-40.15];
        tube(m,head,[head[0],head[1],-40.65],.53,.46,edge,7);
      }
      tube(m,[x,0,-40],[x,0,-40.6],4.1,3.8,iron,18);
      tube(m,[x,0,-40.6],[x,0,-40.9],2.6,2.6,edge,18);
      const wx=side*32;
      box(m,[wx,4,1],[5.4,1.4,70],iron);
      for(const z of [-31,-19,-7,5,17,29])tube(m,[wx+side*2,4,z],[wx+side*2,8.6,z],.32,.32,paint,6);
      tube(m,[wx+side*2,8.4,-33],[wx+side*2,8.4,33],.36,.36,paint,7);
      for(let i=0;i<18;i++)box(m,[wx,4.75,-32+i*3.7],[4.7,.25,.73],edge);
      for(const y of [-4,-1.5,1])tube(m,[side*30,y,-34],[side*30,y,34],.72,.72,oxide,10);
      tube(m,[side*12,3,-48],[side*16,-12,-51],3.8,3.4,iron,12);
      tube(m,[side*8,-12,-45],[side*24,-12,-45],4.3,4.3,paint,16);
      for(const z of [24,37])box(m,[side*15,11.6,z],[9,4.5,7],charcoal);
      // The exhaust housings are aft of the crew deck and well above the cutters.
      tube(m,[side*13,5,39],[side*13,5,53],5.4,4.3,iron,18);
      tube(m,[side*13,5,53],[side*13,5,54.5],4.35,4.55,edge,18);
      tube(m,[side*13,5,54.6],[side*13,5,55],3.75,3.75,dark,18);
    }
    box(m,[0,10,17],[24,10,38],hull);
    box(m,[0,17,22],[25,7,22],iron);
    for(const side of [-1,1])for(let i=0;i<5;i++)
      box(m,[side*12.65,17.5,13+i*4],[.5,2.3,2.8],i%3?'#a9c2be':'#e8bc75',i%3?.50:.38);
    for(let i=0;i<5;i++)box(m,[-8+i*4,17.7,33.2],[2.9,2,.55],'#b2cec8',.53);
    box(m,[0,21,22],[27,1.3,24],edge);
    tube(m,[-6,22,18],[-6,33,18],.8,.47,edge,10);
    tube(m,[-9,29,18],[-3,29,18],.42,.42,paint,8);
    tube(m,[0,8,-36],[0,8,7],6,6,iron,16);
    for(let i=0;i<10;i++)box(m,[0,14,-34+i*4.1],[8.5,1.2,1.65],i%3===0?paint:edge);
    if(stacked||serial===120||serial===121||fittedProcessExcavator(serial))berylStern(m,hull,iron,oxide,edge,stacked||serial>=132);
    if(fittedProcessExcavator(serial))buildDrift29Skids(m,serial,{tube,box});
    if(serial<4&&!stacked)for(const side of [-1,1]){
      const x=side*20,width=side<0?3:4.6;
      tube(m,[x,-3,39],[x,-3,60],width+1,width,iron,18);
      for(const z of [46,52,58])tube(m,[x,-3,z],[x,-3,z+1.2],width+.8,width+.8,edge,18);
      for(let j=0;j<8;j++){
        const a=j*TAU/8,dx=Math.cos(a),dy=Math.sin(a);
        tube(m,[x+dx*width,-3+dy*width,58],[x+dx*(width+.8),-3+dy*(width+.8),68],.9,.7,paint,10);
        tube(m,[x+dx*(width+.8),-3+dy*(width+.8),67.9],[x+dx*(width+.8),-3+dy*(width+.8),68.2],.6,.6,'#9fc5aa',10,.65);
      }
      tube(m,[x,-3,60],[x,-3,67.8],width*.7,width*.82,'#4d5552',16);
    }
    if(!fittedProcessExcavator(serial))for(const seat of minerGunSeats){
      const [x,y,z]=seat,up=Math.sign(y);
      box(m,[x,y-up*1.6,z],[5.8,2.8,5.8],iron);
      tube(m,[x,y-up,z],[x,y,z],3.2,2.9,edge,16);
    }
    return m;
  }
  function assayHoppers(){
    const m=mesh(),oxide='#845542',edge='#aea28d',iron='#504d47',canvas='#857562';
    // Each centrifugal separator feeds a screened sample pipe alongside its pressure hull.
    for(const side of [-1,1]){
      const x=side*15;
      tube(m,[x,-6,-38],[x,-6,-33],4,5.2,oxide,24);
      for(let z=-38;z<=-32;z+=2)tube(m,[x,-6,z],[x,-6,z+.45],4.5+(z+38)*.18,4.5+(z+38)*.18,edge,24);
      tube(m,[x,-6,-33],[x,-6,-22],5.2,2.6,canvas,26);
      tube(m,[x,-6,-22],[side*28,-6,-17],2.6,1.5,iron,14);
      tube(m,[side*28,-6,-17],[side*28,-6,21],1.5,1.5,edge,14);
      for(let z=-15;z<22;z+=5)tube(m,[side*28,-6,z],[side*28,-6,z+.65],1.8,1.8,oxide,16);
      // Longitudinal screen bars and bolt heads around the lip catch the work lights.
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6,dx=Math.cos(a),dy=Math.sin(a);
        tube(m,[x+dx*4.4,-6+dy*4.4,-37],[x+dx*4.95,-6+dy*4.95,-33],.18,.18,iron,6);
        tube(m,[x+dx*3.9,-6+dy*3.9,-38.3],[x+dx*3.9,-6+dy*3.9,-37.7],.33,.33,edge,6);
      }
    }
    return m;
  }
  const minerGunSeats=[[-20,11,-27],[20,11,-27],[-20,11,27],[20,11,27],
   [-31,7,-22],[31,7,-22],[-25,-11,16],[25,-11,16],[-7,16,-19],[7,16,-19]];
  function saffronHarbor(spec){
    const {guild,number,radius,berths,moors}=spec,m=mesh(),rand=grow(number*6119+9833);
    const iron='#3b484a',edge='#a9aaa0',panel=['#8f8875','#8c6656','#738588','#858e99'][number],oxide='#694b3e',oil='#262f34';
    const stripe=['#bb9b56','#c18b5c','#859f9c','#ad8057'][number],lights=['#e0c49a','#9bb8c2','#e3d5b8','#8d795f'];
    const core=guild?57:45;
    disc(m,-51,-34,core*.64,core*.92,iron,48);
    disc(m,-34,23,core*.92,core,panel,48);
    disc(m,23,34,core,core*.84,edge,48);
    disc(m,34,46,core*.84,core*.70,iron,48);
    for(const y of [-35,-19,-4,12,28,43])ring(m,core*(y<0?.91:y>30?.75:.98),1.3,y,48,iron);
    // Each window is a pressure cell between two external ribs. Some cabins are dark.
    for(let j=0;j<48;j++){
      const a=j*TAU/48,at=(r,y,t=0)=>[Math.sin(a)*r+Math.cos(a)*t,y,Math.cos(a)*r-Math.sin(a)*t];
      tube(m,at(core*.92,-34),at(core,23),.65,.53,edge,8);
      for(let k=0;k<4;k++){
        const y=-27+k*12,r=core*(.924+.016*k),w=2+rand()*.8;
        box(m,at(r,y),[w+1,3.9,.6],oil,0,a);
        box(m,at(r+.45,y),[w,2.35,.28],lights[Math.floor(rand()*4)],rand()>.32?.52:.05,a);
      }
    }
    // Radial galleries carry freight pipes below a separate pressure passage.
    for(const [i,bay] of berths.entries()){
      const a=bay.angle,sn=Math.sin(a),cs=Math.cos(a),at=(r,y,t=0)=>[sn*r+cs*t,y,cs*r-sn*t];
      const depth=guild?48:88,mid=radius-depth/2+1,throat=radius-depth;
      tube(m,at(core*.68,0),at(throat+1,0),10.5,10.5,iron,14);
      for(const dx of [-1,1]){
        tube(m,at(core*.55,-17,dx*10),at(throat+12,-13,dx*18),3.4,2.4,panel,12);
        for(let j=0;j<5;j++){
          const r=core+(throat-core)*j/5;
          tube(m,at(r,-16,dx*11),at(r+14,0,dx*8),1.1,.87,edge,8);
          tube(m,at(r,-5,dx*10),at(r+2,-5,dx*10),4,4,oxide,14);
        }
        box(m,at(mid,0,dx*24),[4,32,depth+2],iron,0,a);
        for(let j=0;j<(guild?6:11);j++){
          const r=throat+2+j*8.4;
          box(m,at(r,0,dx*26.3),[1.2,31,1.3],panel,0,a);
          box(m,at(r,-10,dx*21.8),[.65,1.1,3.6],dx<0?'#8ec0aa':'#dbaa82',.6,a);
          tube(m,at(r,-14.4,dx*22.6),at(r,13.6,dx*22.6),.28,.40,edge,8);
          tube(m,at(r,13.6,dx*22.6),at(r,15.2,dx*20.1),.40,.43,edge,8);
          if(j%2===0){
            box(m,at(r,8.2,dx*21.93),[.5,1.38,3.68],'#333d3e',0,a);
            box(m,at(r,8.2,dx*21.62),[.14,.42,3.1],'#cbceb6',.6,a);
            box(m,at(r,-1.4,dx*26.35),[.8,4.3,5.4],oil,0,a);
            for(let k=0;k<4;k++)tube(m,at(r-2,-2.65+k*.78,dx*26.9),at(r+2,-2.65+k*.78,dx*26.9),.20,.20,edge,6);
          }
        }
        for(const level of [-7.3,10.5,11.7])tube(m,at(throat+2,level,dx*22.32),at(radius-5,level,dx*22.32),.27,.27,level<0?oxide:iron,8);
        // External inspection catwalk and handrails sit over the shutter pocket.
        box(m,at(mid,-7,dx*27),[5.4,.75,depth-6],iron,0,a);
        for(let j=0;j<depth-6;j+=5.5){
          const along=throat+4+j;
          tube(m,at(along,-6.65,dx*29.4),at(along,-4.9,dx*29.4),.11,.10,edge,6);
        }
        for(const level of [-5.65,-4.9])tube(m,at(throat+4,level,dx*29.4),at(radius-3,level,dx*29.4),.10,.10,stripe,8);
        // Enclosed side pockets receive the open shutter without leaving it exposed.
        for(const dist of [radius-3,radius+1])box(m,at(dist,0,dx*34),[23.5,30,.8],panel,0,a);
        box(m,at(radius-1,0,dx*45.5),[1.3,31,5.5],iron,0,a);
        box(m,at(radius-1,15.2,dx*34),[23.5,1,5.3],edge,0,a);
        box(m,at(radius-13,3,dx*31),[7,11,28],panel,0,a);
        for(let j=0;j<4;j++)box(m,at(radius-23+j*6,3.7,dx*34.7),[.35,2,3.2],lights[(i+j)%4],.44,a);
      }
      box(m,at(mid,-16.5),[51,3,depth+3],edge,0,a);
      box(m,at(mid,16.5),[51,3,depth+3],panel,0,a);
      box(m,at(throat+1,0),[49,31,2],oil,0,a);
      // Cable reels and overhead services stop short of the ship's clear bore.
      for(const offset of [-17,17]){
        for(let j=0;j<4;j++)tube(m,at(throat+4,-9+j*.56,offset-2.8),at(throat+4,-9+j*.56,offset+2.8),.34,.34,iron,10);
        tube(m,at(throat+3.7,13.9,offset),at(radius-4,13.9,offset),.44,.44,oxide,10);
      }
      for(const side of [-1,1])for(let j=0;j<(guild?9:17);j++)box(m,at(throat+3+j*5.2,-14.8,side*18),[1.1,.22,2.9],stripe,.13,a);
      // Lighted berth number visible from the approach.
      const bars=[[0,2.8,3.1,.7],[1.6,1.4,.7,2.6],[1.6,-1.4,.7,2.6],[0,-2.8,3.1,.7],[-1.6,-1.4,.7,2.6],[-1.6,1.4,.7,2.6],[0,0,3.1,.7]];
      const glyph=['12','01643','01236','5126','05263','054236','012','0123456'][i];
      box(m,at(radius+1.8,21),[9,9,1.6],oil,0,a);
      for(const ch of glyph){const [x,y,w,h]=bars[Number(ch)];box(m,at(radius+2.8,21+y,x),[w,h,.3],'#c4daca',.70,a)}
      tube(m,at(radius-7,16,4),at(radius+1,19,4),.85,.75,edge,8);
    }
    for(const [i,moor] of moors.entries()){
      const a=moor.angle,y=moor.y,sn=Math.sin(a),cs=Math.cos(a),at=(r,h,t=0)=>[sn*r+cs*t,h,cs*r-sn*t];
      const r=moor.radius;
      for(const side of [-1,1]){
        tube(m,at(core*.64,y*.57,side*13),at(r-8,y,side*3.4),3.4,1.6,iron,12);
        for(let j=0;j<8;j++){
          const q=j/8,next=(j+1)/8,along=v=>core*.64+(r-core*.64-8)*v,high=v=>y*(.57+.43*v);
          tube(m,at(along(q),high(q)-3,side*(13-10*q)),at(along(next),high(next)+3,-side*(13-10*next)),1.1,.8,panel,8);
        }
      }
      tube(m,at(core*.60,y*.57),at(r-12,y),4.4,3.9,oil,16);
      const running=q=>core*.64+(r-15-core*.64)*q,level=q=>y*.57+(y-y*.57)*q+6.4;
      for(const side of [-1,1])tube(m,at(running(0),level(0),side*2.8),at(running(1),level(1),side*2.8),.42,.42,edge,10);
      for(let j=0;j<19;j++){
        const q=j/18;
        tube(m,at(running(q),level(q)-.4,-3.4),at(running(q),level(q)-.4,3.4),.36,.36,iron,8);
        tube(m,at(running(q),level(q)-.7,0),at(running(q),level(q)-3.6,0),.64,.95,panel,8);
      }
      tube(m,at(r-14,y),at(r-2.2,y),6.2,5.8,edge,20);
      tube(m,at(r-2.2,y),at(r,y),5.8,4.5,panel,22);
      for(let j=0;j<12;j++){const k=j*TAU/12;box(m,at(r+.1,y+Math.sin(k)*4.8,Math.cos(k)*4.8),[.84,.8,.66],j%3?edge:stripe,j%3?0:.45,a)}
    }
    function pressureHall(center,w,h,d){
      const outline=(width,depth,y)=>{
        const x=width/2,z=depth/2,c=Math.min(5,x*.3,z*.3);
        return [[-x+c,-z],[x-c,-z],[x,-z+c],[x,z-c],[x-c,z],[-x+c,z],[-x,z-c],[-x,-z+c]].map(([u,v])=>add(center,[u,y,v]));
      };
      const sections=[outline(w-6,d-6,-h/2),outline(w,d,-h/2+4),outline(w,d,h/2-4),outline(w-6,d-6,h/2)];
      for(let j=0;j<3;j++)join(m,sections[j],sections[j+1],j===1?panel:iron);
      cap(m,sections[0],oil,0,center);cap(m,sections[3],edge,0,center);
      for(const side of [-1,1]){
        for(let j=7;j<d-5;j+=7.2){
          const z=center[2]-d/2+j;
          tube(m,[center[0]+side*(w/2-.2),center[1]-h*.28,z],[center[0]+side*(w/2+.4),center[1]+h*.29,z],.7,.52,iron,8);
          box(m,[center[0]+side*(w/2+.35),center[1]+h*.13,z+2.4],[.4,1.65,2.6],lights[Math.floor(rand()*4)],.44);
        }
      }
      for(let j=0;j<3;j++)box(m,add(center,[w*.21,(h+1)/2,(j-1)*d*.21]),[w*.22,.8,d*.12],oil);
    }
    if(guild){
      // A customs exchange and its inhabited concourse circle all eight freight halls.
      ring(m,109,5.7,-4.2,72,panel);ring(m,109,6.2,-7.7,72,iron);
      for(let i=0;i<96;i++){
        const a=i*TAU/96,rad=114.9;
        box(m,[Math.sin(a)*rad,-2.8,Math.cos(a)*rad],[4.3,1.9,.42],lights[i%4],i%4?.46:.06,a);
      }
      for(const x of [-1,1])for(const z of [-1,1]){
        const center=[x*61,2,z*61];pressureHall(center,51,23,46);
        tube(m,[x*75,-17,z*83],[x*57,-39,z*54],2,2.6,iron,12);
      }
      disc(m,43,66,31,24,panel,32);disc(m,66,71,24,26,edge,32);
      disc(m,71,78,24,21,oil,32);disc(m,78,84,26,19,panel,32);
      for(let i=0;i<28;i++){
        const a=i*TAU/28;box(m,[22.8*Math.sin(a),74,22.8*Math.cos(a)],[3.5,4,.8],lights[i%4],.55,a);
      }
      tube(m,[0,81,0],[0,124,0],3.6,1,edge,16);
      for(let i=0;i<4;i++){
        const a=i*TAU/4; tube(m,[15*Math.sin(a),81,15*Math.cos(a)],[0,103,0],.85,.58,iron,10);
      }
    }else if(number===1){
      // Three rounded settling vessels sit below the copper mill's enclosed filter floor.
      pressureHall([6,-25,0],93,26,77);pressureHall([-38,20,-18],42,25,58);
      for(let j=0;j<3;j++){
        const x=(j-1)*30,z=34;
        for(let k=0;k<12;k++){
          const a=-Math.PI/2+k*Math.PI/12,b=a+Math.PI/12;
          tube(m,[x,-49+19*Math.sin(a),z],[x,-49+19*Math.sin(b),z],Math.max(.12,14*Math.cos(a)),Math.max(.12,14*Math.cos(b)),k%4===0?oxide:panel,24);
        }
        tube(m,[x,-31,z],[x,-17,z],3,4,iron,14);
        tube(m,[x,-48,z+14],[x,-48,z+22],1.7,1.7,edge,12);
        tube(m,[x,-48,z+22],[x,-24,z+22],1.7,1.7,edge,12);
      }
      for(let i=0;i<5;i++){
        const x=22+i*3.5;
        tube(m,[x,14,-29],[x,36,-29],.82,.82,edge,10);
        tube(m,[x,36,-29],[x,36,25],.82,.82,edge,10);
      }
    }else if(number===3){
      // A customs bridge overlooks two vault wings. The heavy sunward plates,
      // recessed windows and coolant pipework belong to the exposed diamond quay.
      pressureHall([0,45,-5],99,27,46);
      for(const side of [-1,1]){
        pressureHall([side*56,-9,side*31],46,32,68);
        tube(m,[side*28,22,-9],[side*59,44,-14],4.1,3.4,iron,18);
        for(let j=0;j<6;j++){
          const z=-48+j*13;
          box(m,[side*33,-41,z],[26,3.8,11],j%2?panel:'#79766b');
          for(const h of [-4.7,4.7])tube(m,[side*20,-40,z+h],[side*46,-40,z+h],.58,.58,edge,8);
          tube(m,[side*26,-28,z],[side*32,-40,z],1.1,.85,iron,10);
        }
        for(let j=0;j<8;j++){
          const x=side*(6+j*5.2);
          box(m,[x,52,18.25],[3.8,2.4,.6],j===3?oil:lights[(j+1)%4],j===3?.02:.42);
          box(m,[x,54,18.95],[5.2,.62,2.2],edge);
        }
        for(let j=0;j<4;j++){
          const x=side*(27+j*2.2);
          tube(m,[x,6,-27],[x,29,-27],.57,.57,oxide,9);
          tube(m,[x,29,-27],[x,29,-17],.57,.57,edge,9);
        }
      }
      disc(m,56,63,14,12,iron,32);disc(m,63,68,12,13,panel,32);
      tube(m,[0,67,0],[0,97,0],2.1,1.1,edge,14);
      for(const y of [76,83,90])tube(m,[-9,y,0],[9,y,0],.38,.38,iron,8);
      tube(m,[0,96,0],[0,98,0],1.2,1.1,'#ed9f78',12,.7);
    }else{
      // The assay yard uses a separate laboratory spine, a large tracking dish and twin radiator wings.
      pressureHall([-31,16,-26],40,30,80);pressureHall([31,26,25],32,25,55);
      tube(m,[0,39,0],[0,65,0],12,7,iron,24);
      tube(m,[0,63,0],[0,69,0],8,8,edge,24);
      for(const side of [-1,1]){
        tube(m,[side*28,-26,0],[side*83,-36,0],3.7,2.8,iron,16);
        for(let j=0;j<14;j++){
          const x=side*(42+j*3.1);
          for(const z of [-1,1]){
            box(m,[x,-31,z*15],[2.8,.95,25],j%4?'#485971':'#617681');
            tube(m,[x,-30,z*4],[x,-30,z*26],.28,.28,edge,6);
          }
        }
      }
    }
    // Workshops, radiator leaves and roof services differ between the two claims.
    const wings=guild?4:number===1?3:2;
    for(let i=0;i<wings;i++){
      const a=(i+.45)*TAU/wings,at=(r,y,t=0)=>[Math.sin(a)*r+Math.cos(a)*t,y,Math.cos(a)*r-Math.sin(a)*t];
      const r=core+18+i%2*7;
      tube(m,at(core*.6,22),at(r,34),5,4,panel,14);
      tube(m,at(r,18),at(r,guild?61:72),8,8,iron,20);
      for(let j=0;j<7;j++)tube(m,at(r,20+j*6),at(r,22+j*6),8.7,8.7,j%3?panel:edge,20);
      if(number===1){tube(m,at(r,64),at(r,81),5,7,oxide,20);tube(m,at(r,81),at(r,81.5),5.7,5.7,oil,20)}
      else if(number===2){
        for(let j=0;j<10;j++)box(m,at(r+j*2,53,-13),[23,.58,2.3],j%3?iron:edge,0,a);
        tube(m,at(r,51,-24),at(r+21,51,-24),1.1,.85,panel,10);
      }else{
        for(let j=0;j<3;j++)box(m,at(r,44+j*4),[14,1.6,16],lights[(i+j)%4],.34,a);
      }
      const h=53+rand()*31;
      tube(m,at(r,44,6),at(r,h+7,6),.82,.4,edge,9);
      tube(m,at(r,h+7,6),at(r,h+8,6),.5,.45,'#e9997d',8,.7);
    }
    return m;
  }
  function harborCart(number){
    const m=mesh(),paint=['#b99353','#a87b59','#8eadab','#ac967c'][number];
    box(m,[0,1.1,0],[7.8,1.35,9.6],charcoal);
    for(const side of [-1,1]){
      box(m,[side*3.65,3,0],[.55,3.4,9.3],paint);
      box(m,[0,3,side*4.4],[7.25,3.4,.5],steel);
      tube(m,[side*3.65,4.8,-4.6],[side*3.65,4.8,4.6],.26,.26,titanium,10);
    }
    const rnd=grow(735+number);
    for(let j=0;j<16;j++){
      const x=(rnd()-.5)*5.6,z=(rnd()-.5)*7;
      tube(m,[x,2.4,z],[x+.32,3.6+rnd()*1.7,z+.1],1.43,.65+rnd()*.35,rnd()<.65?'#706b63':'#989384',6,0,rnd());
    }
    return m;
  }
  function harborWheel(){
    const m=mesh();
    tube(m,[-.42,0,0],[.42,0,0],.86,.86,charcoal,16);
    tube(m,[-.47,0,0],[.47,0,0],.53,.53,titanium,16);
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const a=i*Math.PI/3,y=.6*Math.sin(a),z=.6*Math.cos(a);
      tube(m,[side*.49,-y,-z],[side*.49,y,z],.07,.07,amber,6);
    }
    return m;
  }
  function manifestPanel(stamp){
    const m=mesh(),rand=grow(731+513*stamp);
    box(m,[0,0,.08],[5.8,1.8,.23],'#485153');
    box(m,[0,0,.22],[5.56,1.59,.11],'#8c9391');
    box(m,[-.66,.17,.30],[3.67,.71,.09],'#263c3e');
    for(let i=0;i<6;i++)box(m,[-2.18+i*.61,.17,.36],[.43,.38,.065],'#3a534e');
    for(let i=0;i<15;i++)box(m,[-2.38+i*.235,-.48,.30],[rand()>.5?.16:.07,.19,.03],rand()>.22?'#b6b49c':'#666854');
    for(let i=0;i<8;i++){
      const x=rand()*4.6-2.3,y=rand()>.5?.68:-.69;
      tube(m,[x,y,.284],[x+.06+rand()*.19,y+.015,.284],.014,.004,'#c2baae',4);
    }
    for(let i=0;i<6;i++)tube(m,[1.40,-.53+i*.20,.32],[2.23,-.53+i*.20,.32],.051,.051,'#323a38',6);
    for(const x of [-2.6,2.6])for(const y of [-.60,.60])tube(m,[x,y,.26],[x,y,.34],.075,.075,'#a6a49a',6);
    return m;
  }
  function harborShutter(){
    const m=mesh();
    box(m,[0,0,0],[22,29,1.4],steel);
    box(m,[10.9,0,-.86],[1.1,28.8,.54],charcoal);
    for(let i=0;i<5;i++){
      box(m,[0,-12+i*5.8,.85],[21,.9,.5],titanium);
      box(m,[0,-11.2+i*5.8,.86],[18,.5,.55],charcoal);
    }
    box(m,[0,0,-1],[13,1.2,.65],amber,.42);
    return m;
  }
  function freightCoupler(length){
    const m=mesh();
    // Keep the same nose datum and swept radius used at the freight lock.
    // The bellows lie inside the guides. The copper shoes mate with the
    // eight segments of the station face.
    const graphite='#151b22',brass='#ba8450',rim='#828d93';
    const point=(r,a,z)=>[r*Math.cos(a),r*Math.sin(a),z];
    // One revolved profile with no hidden end caps between adjacent rings.
    const stations=[[-.18,1.15],[.025,1.22,steel],[.105,1.22,rim],[.105,1.16,steel],
      [.31,.94,charcoal],[.31,.72,steel]];
    const pitch=(length-.78)/9;
    for(let i=0;i<9;i++){
      const z=.32+i*pitch;
      stations.push([z,.72,graphite],[z+.09*pitch,.77,steel],[z+.55*pitch,.745,steel],[z+.64*pitch,.72,graphite]);
    }
    stations.push([length-.46,.72,graphite],[length-.46,.93,rim],[length-.35,1.16,steel],
      [length-.28,1.16,titanium],[length-.28,1.08,steel],[length-.075,1.08,graphite],
      [length-.075,1.105,steel],[length,1.065,rim],[length,.78,titanium],[length+.04,.75,graphite]);
    const rims=stations.map(([z,r])=>Array.from({length:24},(_,i)=>point(r,TAU*i/24,z)));
    for(let i=1;i<rims.length;i++){
      const a=rims[i-1],b=rims[i];
      for(let j=0;j<a.length;j++){
        const k=(j+1)%a.length;
        quad(m,a[j],a[k],b[k],b[j],stations[i][2]);
      }
    }
    const center=[0,0,length/2];
    cap(m,rims[0],charcoal,0,center);cap(m,rims.at(-1),graphite,0,center);
    for(let i=0;i<8;i++){
      const a=i*TAU/8,b=a-.255,c=a+.255;
      const rod=(from,to,r,color)=>tube(m,point(.888,a,from),point(.888,a,to),r,r,color,10);
      rod(.18,length-.37,.058,titanium);
      rod(.21,.35+pitch*3,.088,steel);
      rod(.35+pitch*3,.41+pitch*3,.095,brass);
      rod(length-.59,length-.4,.087,charcoal);
      const shoe=(z,r)=>[point(r,b,z),point(r,c,z),point(1.04,c,z),point(1.04,b,z)];
      const back=shoe(length-.28,1.15),face=shoe(length-.074,1.19);
      join(m,back,face,i%2?brass:steel);
      const inside=point(1.1,a,length-.18);
      cap(m,face,titanium,0,inside);cap(m,back,charcoal,0,inside);
      for(const d of [-.17,.17])tube(m,point(.923,a+d,length),point(.923,a+d,length+.028),.046,.04,graphite,6);
      tube(m,point(1.07,a,.09),point(1.07,a,.165),.066,.061,brass,6);
    }
    return m;
  }
  // A pilot on a medium socket stops just over three metres from the
  // sealing face. Work in metres here, independently of the boom scale.
  function freightFace(latched){
    const m=mesh(),point=(r,a,z)=>[r*Math.cos(a),r*Math.sin(a),z];
    const graphite='#141c23',bronze='#aa713b',rim='#758085',rubber='#101318';
    const arc=(a,b,r,z,R,Z,c,e=0)=>quad(m,point(r,a,z),point(R,a,Z),point(R,b,Z),point(r,b,z),c,e);
    if(latched!=null){
      // The indicators share the real latch travel, including when
      // another ship is using the berth. The gaps lie under the jaws.
      for(let i=0;i<8;i++){
        const a=TAU*(i+.5)/8;
        for(let j=-2;j<=2;j++){
          const angle=a+j*.07;
          arc(angle-.028,angle+.028,1.91,.255,2.04,.255,latched?'#5be5af':'#ffab41',1.35);
        }
      }
      return m;
    }
    // A two-metre tile on the close face instead of the boom's 15 m plate.
    m.materialScale=7.5;
    tube(m,[0,0,.10],[0,0,.181],3.05,2.97,graphite,64);
    tube(m,[0,0,.18],[0,0,.228],.89,.86,rubber,64);
    for(let i=0;i<64;i++){
      const a=i*TAU/64,b=(i+1)*TAU/64;
      arc(a,b,.89,.19,.97,.244,rim);
      arc(a,b,.97,.244,1.1,.244,bronze);
      arc(a,b,1.1,.244,1.16,.187,steel);
      arc(a,b,1.16,.187,1.73,.211,i%8===0?graphite:'#424b53');
      arc(a,b,1.73,.211,1.8,.25,rim);
      arc(a,b,1.8,.25,2.15,.25,rubber);
      arc(a,b,2.15,.25,2.22,.214,bronze);
      arc(a,b,2.22,.214,2.78,.214,i%8===0?graphite:'#515b63');
      arc(a,b,2.78,.214,2.84,.246,steel);
      arc(a,b,2.84,.246,2.9,.246,graphite);
      arc(a,b,2.9,.246,2.96,.19,rim);
      if(i%2===0){
        const t=(a+b)/2;
        tube(m,point(2.54,t,.209),point(2.54,t,.257),.119,.108,graphite,12);
        tube(m,point(2.54,t,.251),point(2.54,t,.293),.077,.065,rim,6);
      }
    }
    for(let i=0;i<8;i++){
      const a=(i+.5)*TAU/8;
      for(let j=-2;j<=2;j++){
        const t=a+.068*j;
        arc(t-.019,t+.019,1.28,.219,1.6,.219,rubber);
      }
      // Index chevrons face the seal.
      for(const d of [-1,1]){
        const t=a+d*.127;
        quad(m,point(1.22,a,.225),point(1.31,a,.225),point(1.54,t,.225),point(1.45,t,.225),amber,0,[0,0,0]);
      }
    }
    return m;
  }
  // The stern pump feeds a fixed lower hose and the guide cassette for an
  // upper carriage. Origins are the centre of the lower and upper seals.
  function oreManifold(lowPump){
    const m=mesh(),y=lowPump?-6.58:4.12;
    tube(m,[0,y,-14.5],[0,y,-12.8],3.9,3.9,steel,24);
    tube(m,[0,y,-12.8],[0,0,-8.5],3,2.3,'#96724b',20);
    tube(m,[0,0,-9],[0,0,-5],2.3,2.3,steel,20);
    tube(m,[0,0,-8],[5.4,2,-8],1.9,1.5,'#b98b49',16);
    box(m,[5.4,4,-8],[3.7,8,3.3],charcoal);
    for(const h of [.3,1.4,6.5,7.7])box(m,[5.4,h,-8],[4,.52,3.6],h===7.7?titanium:'#a37541');
    for(const side of [-1,1]){
      tube(m,[0,y+side*2,-13],[side*2,0,-5.4],.33,.26,titanium,10);
      tube(m,[5.4+side*1.3,.5,-6.25],[5.4+side*1.3,7.5,-6.25],.19,.19,steel,8);
    }
    return m;
  }
  function oreFeedSection(){
    // Repeated lengths of flexible reinforced hose feed out of the cassette.
    const m=mesh();
    tube(m,[0,-8,0],[0,0,0],.82,.82,'#3f494b',12);
    for(const side of [-1,1])tube(m,[side*1.07,-8,0],[side*1.07,0,0],.18,.18,'#a8a59c',8);
    for(const y of [-7.4,-4.4,-1.4])disc(m,y,y+.28,.91,.91,steel);
    box(m,[0,-4,0],[2.8,.52,1.96],'#bf8844');
    return m;
  }
  function oreTransferHead(upper){
    const m=mesh(),paint='#9d6936',plate='#697474';
    if(upper){
      tube(m,[5.4,0,-8],[0,0,-7],1.5,2.1,steel,16);
      tube(m,[0,0,-7],[0,0,-5],2.1,2.3,steel,16);
      box(m,[5.4,0,-8],[3.4,3.6,3],paint);
      for(const x of [4.4,6.4])tube(m,[x,-2,-8],[x,2,-8],.65,.65,charcoal,12);
    }
    const drum=(a,b,r,s,c)=>tube(m,[0,0,a],[0,0,b],r,s,c,24);
    drum(-5.8,-3.1,2.3,2.4,dark);
    for(let j=0;j<5;j++)drum(-5.6+j*.5,-5.42+j*.5,2.45,2.45,j===0?paint:steel);
    drum(-3.3,-2,2.45,3.35,plate);
    drum(-2,-.8,3.35,3.35,charcoal);
    drum(-1.7,-1.24,3.43,3.43,paint);
    drum(-.8,-.38,3.5,3.5,plate);
    drum(-.38,-.11,2.65,2.65,dark);
    drum(-.11,-.04,1.34,1.28,'#8a623c');
    for(let i=0;i<36;i++){
      const angle=i*TAU/36,x=Math.cos(angle),y=Math.sin(angle);
      tube(m,[x*3.31,y*3.31,-1.97],[x*3.31,y*3.31,-.89],.086,.086,i%3?steel:dark,6);
      tube(m,[x*2.51,y*2.51,-.16],[x*2.51,y*2.51,-.047],.069,.069,plate,6);
    }
    for(let j=0;j<12;j++){
      const angle=TAU*j/12,x=Math.cos(angle),y=Math.sin(angle);
      const point=(r,z)=>[x*r,y*r,z];
      if(j%2===0){
        tube(m,point(3,-.46),point(3,.82),.46,.45,steel,10);
        tube(m,point(2.67,1.1),point(2.88,1.1),.43,.43,charcoal,12);
        tube(m,point(2.88,1.1),point(3.82,1.1),.46,.46,paint,12);
        tube(m,point(3.82,1.1),point(4.06,1.1),.49,.49,plate,12);
        tube(m,point(4.06,1.1),point(4.12,1.1),.25,.25,dark,12);
        tube(m,point(4.12,1.1),point(4.14,1.1),.18,.18,ice,12,.4);
        for(const rim of [3,3.6])tube(m,point(rim,1.1),point(rim+.07,1.1),.48,.48,steel,12);
      }else{
        tube(m,point(3.12,-.4),point(3.12,-.15),.21,.21,steel,6);
        tube(m,point(2.22,-.15),point(2.22,-.08),.13,.13,ice,10,.65);
        tube(m,point(1.96,-5.3),point(2.9,-2.15),.28,.28,paint,8);
      }
    }
    return m;
  }
  function oreLockShoe(){
    // The flanged probe's neck is 0.75 m in radius. These shoes move
    // radially behind its lip once the probe has finished travelling.
    const m=mesh();
    box(m,[.08,0,0],[.16,.59,.67],'#181e22');
    box(m,[.28,0,0],[.26,.65,.76],'#916b3d');
    tube(m,[.37,0,0],[.52,0,0],.3,.3,charcoal,12);
    tube(m,[.51,0,0],[2.06,0,0],.24,.24,'#829191',16);
    for(const y of [-.19,.19])tube(m,[.2,y,.36],[.2,y,.41],.065,.065,charcoal,6);
    return m;
  }
  function freightJaw(length){
    const m=mesh();
    tube(m,[0,0,0],[0,0,length],.37,.21,steel,10);
    tube(m,[0,0,.35],[0,0,length*.64],.43,.41,'#c3a055',10);
    tube(m,[0,0,length-.29],[0,0,length],.34,.34,titanium,12);
    return m;
  }
  function walkerServiceDeck(){
    const m=mesh(),plate='#a59877',braces='#49575a',stripe='#d5a252';
    disc(m,-9,-5,14,25,braces,28);disc(m,-5,3,25,27,plate,28);
    disc(m,3,4,27,27,braces,28);disc(m,4,11,11,9,plate,14);
    ring(m,19,.55,5.1,42,stripe);disc(m,11,12,10,10,braces,14);
    for(let i=0;i<7;i++){
      const a=i*TAU/7,s=Math.sin(a),c=Math.cos(a),at=(r,y,t=0)=>[s*r+c*t,y,c*r-s*t];
      tube(m,at(24,3),at(24,7),3.9,3.3,braces,18);
      box(m,at(34,-1),[7,2.2,23],braces,0,a);
      box(m,at(42,.8),[9,.9,7.5],plate,0,a);
      for(const side of [-1,1]){
        tube(m,at(15,-8,side*3),at(42,-2,side*3),.8,.8,plate,9);
        tube(m,at(29,1,side*3),at(29,3.6,side*3),.23,.23,stripe,7);
        tube(m,at(42,1,side*3),at(42,3.6,side*3),.23,.23,stripe,7);
        tube(m,at(29,3.6,side*3),at(42,3.6,side*3),.24,.24,stripe,7);
        box(m,at(10,8,side*1.6),[2.5,1.6,1.0],'#efc48d',.55,a);
      }
      box(m,at(43,1.4),[3,.4,1.2],i%2?'#87cfc7':'#f3b673',.58,a);
    }
    return m;
  }
  function miningLink(length){
    const m=mesh(),yellow='#b38b46',joint='#444b4e';
    for(const x of [-2.45,2.45]){
      box(m,[x,0,length/2],[1.35,2.0,length],yellow);
      tube(m,[x,.9,3],[x,.9,length*.62],1.3,1.3,joint,12);
      tube(m,[x,.9,length*.62],[x,.9,length-3],.76,.76,'#b6c0b9',12);
    }
    for(let z=3;z<length-3;z+=7){
      tube(m,[-2.35,-.34,z],[2.35,-.34,z+5.5],.60,.60,joint,7);
      tube(m,[2.35,-.34,z],[-2.35,-.34,z+5.5],.60,.60,joint,7);
    }
    for(const z of [0,length]){
      tube(m,[-3.45,0,z],[3.45,0,z],2.45,2.45,'#8b9087',14);
      for(const side of [-1,1]){
        tube(m,[side*3.45,0,z],[side*3.75,0,z],1.6,1.4,joint,14);
        tube(m,[side*3.75,0,z],[side*3.95,0,z],.84,.84,yellow,8);
      }
    }
    for(const side of [-1,1]){
      let previous=[side*3.3,1.2,1];
      for(let k=1;k<=10;k++){
        const u=k/10,next=[side*(3.3+.47*Math.sin(u*Math.PI)),1.2-2*Math.sin(Math.PI*u),1+u*(length-2)];
        tube(m,previous,next,.38,.38,'#2e3638',8);previous=next;
      }
    }
    return m;
  }
  function miningCutter(){
    const m=mesh(),metal='#6e7877';
    tube(m,[0,0,-3],[0,0,0],2.8,5.2,metal,20);
    tube(m,[0,0,-.2],[0,0,3.0],5.3,4.9,'#a3916c',26);
    for(let i=0;i<12;i++){
      const a=i*TAU/12,x=5.2*Math.cos(a),y=5.2*Math.sin(a);
      tube(m,[x*.86,y*.86,.3],[x*1.06,y*1.06,4.6],1.05,.60,'#d6c7a5',7);
    }
    return m;
  }
  function gloamingShell(base){
    const m=mesh(),segments=base?72:44,rings=base?36:24,r=base?175:23,sections=[];
    const point=(a,lat)=>{
      const s=Math.sin(lat),c=Math.cos(lat),x=Math.cos(a)*s,y=Math.sin(a)*s;
      const ridge=.10*Math.sin(3*a+lat*7)+.065*Math.cos(7*a-lat*2)+.028*Math.sin(13*a+lat*5)
        -.037*Math.exp(-10*Math.abs(Math.sin(4*a+lat*3)))+.019*Math.cos(17*lat+3*a);
      const swell=1+s*ridge;
      return [r*(1.07*x*swell+.07*s*s),r*(.78*y*swell+.04*x*s),r*(-1.12*c+.05*s*Math.cos(4*a+lat))];
    };
    for(let j=0;j<=rings;j++){
      const lip=base?.32:0,lat=lip+(Math.PI-lip)*j/rings;
      sections.push(Array.from({length:segments},(_,i)=>point(TAU*i/segments,lat)));
    }
    const stone=(a,b,c)=>tri(m,a,b,c,'#637875',0,[0,0,0]);
    for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){
      const k=(i+1)%segments,A=sections[j],B=sections[j+1];
      stone(A[i],B[i],B[k]);stone(A[i],B[k],A[k]);
    }
    // Blend the ridges across adjacent facets while retaining the exposed bedding.
    const normals=new Map(),keys=[];
    for(let i=0;i<m.p.length;i+=3){const k=m.p.slice(i,i+3).map(n=>Math.round(n*10000)).join('/');keys.push(k);normals.set(k,add(normals.get(k)||[0,0,0],m.n.slice(i,i+3)))}
    keys.forEach((k,i)=>{
      const j=i*3,[x,y,z]=m.p.slice(j,j+3),n=unit(add(unit(normals.get(k)),scale(m.n.slice(j,j+3),.10)));
      const bed=(.028*x+.051*y-.018*z)*175/r+1.2*Math.sin((.014*x+.025*z)*175/r);
      const seam=Math.max(0,Math.cos(1.8*bed))**6,grain=.031*Math.sin(.72*bed);
      const color=[.33+grain+.14*seam,.40+grain+.13*seam,.35+grain+.072*seam];
      for(let h=0;h<3;h++){m.n[j+h]=n[h];m.c[j+h]=color[h]}
    });
    if(base){
      const lip=sections[0],inner=lip.map(([x,y])=>[x*.83,y*.83,-127]);
      recess(m,lip,inner,'#445249');cap(m,inner,'#303c38',0,[0,0,-125]);
    }
    return m;
  }
  function rockEmplacement(type,serial){
    const key=type+' lookout mesh '+serial;if(cache[key])return cache[key];
    const {lo,hi,seats}=rockEmplacements[type],ice=type==='ice',skin=mesh(),works=mesh();
    const slab=type==='rock2',fragment=type==='planetFrag',rows=fragment?6:slab?10:24,cols=fragment?11:slab?20:56;
    const grid=[],phase=fragment?1.4:slab?2.9:serial*1.973+(ice?.4:1.7);
    const widths=[0,.73,1,.87,.50,.27,0],heights=[1,.99,.80,.60,.22,.05,0];
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    for(let j=0;j<=rows;j++){
      const angle=Math.PI*j/rows,y=Math.cos(angle),ring=Math.sin(angle),row=[];
      for(let i=0;i<cols;i++){
        const az=TAU*i/cols,x=ring*Math.cos(az),z=ring*Math.sin(az);
        const bed=3.2*y+.58*x+.33*Math.sin(2*z+phase);
        const fracture=Math.exp(-14*Math.abs(Math.sin(4*bed+phase)));
        const radius=1+.12*Math.sin(4*x-2*z+phase)+.10*Math.cos(3*y+5*z)
          +.044*Math.cos(9*x-3*y+phase)*Math.sin(7*z+phase)-.043*fracture;
        let point;
        if(fragment){
          // A broad fractured crown over a short shoulder and an offset tapering keel.
          const depth=j/rows,span=widths[j],ledge=heights[j];
          const overhang=span*(1+.14*Math.sin(3*az+phase)+.07*Math.cos(5*az+.4*j));
          point=[Math.cos(az)*overhang-.10*depth,ledge+.006*span*Math.sin(az*2+phase),Math.sin(az)*overhang+.28*depth];
        }else point=slab?[(x-.42*z)*radius,Math.sign(y)*Math.pow(Math.abs(y),.56)*radius+.10*x,z*radius]:[x*radius,y*radius,z*radius];
        for(let k=0;k<3;k++){min[k]=Math.min(min[k],point[k]);max[k]=Math.max(max[k],point[k])}
        const base=ice?[.51,.69,.79]:slab?[.44,.46,.48]:[.47,.43,.36],strata=.93+.08*Math.sin(9*bed+phase)-.21*fracture;
        row.push({point,color:scale(base,strata)});
      }
      grid.push(row);
    }
    for(const row of grid)for(const v of row){
      v.point=v.point.map((n,i)=>lo[i]+(n-min[i])/(max[i]-min[i])*(hi[i]-lo[i]));
      for(const [seat,up] of seats){
        const delta=sub(v.point,seat),height=dot(delta,up),radius=Math.hypot(...sub(delta,scale(up,height)));
        const cut=Math.max(0,height+1.4)*clamp((6-radius)/2,0,1);
        if(cut)v.point=sub(v.point,scale(up,cut));
      }
    }
    for(let j=0;j<=rows;j++)for(let i=0;i<cols;i++){
      const across=sub(grid[j][(i+1)%cols].point,grid[j][(i+cols-1)%cols].point);
      const down=sub(grid[Math.min(rows,j+1)][i].point,grid[Math.max(0,j-1)][i].point);
      const v=grid[j][i];v.normal=j===0?[0,1,0]:j===rows?[0,-1,0]:unit(cross(across,down));
      if(dot(v.normal,v.point)<0)v.normal=scale(v.normal,-1);
    }
    function face(a,b,c){
      if(dot(cross(sub(b.point,a.point),sub(c.point,a.point)),a.point)<0)[b,c]=[c,b];
      const facet=slab||fragment?unit(cross(sub(b.point,a.point),sub(c.point,a.point))):null;
      for(const v of [a,b,c]){
        skin.p.push(...v.point);skin.n.push(...(facet?unit(add(scale(v.normal,.35),scale(facet,.65))):v.normal));
        skin.c.push(...v.color);skin.e.push(0);
      }
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const n=(i+1)%cols,a=grid[j][i],b=grid[j][n],c=grid[j+1][n],d=grid[j+1][i];
      if(j>0)face(a,b,d);if(j+1<rows)face(b,c,d);
    }
    if(ice)skin.materialScale=.09;
    for(const [seat,up,forward] of seats){
      const right=unit(cross(up,forward)),local=(x,y,z)=>add(seat,add(scale(right,x),add(scale(up,y),scale(forward,z))));
      let foot=-2;
      for(let j=0;j<12;j++){
        const a=j*TAU/12,start=local(3.45*Math.cos(a),10,3.45*Math.sin(a));
        const hit=meshContact(skin,start,scale(up,-1),55);
        if(hit)foot=Math.min(foot,10-hit.distance-.25);
      }
      tube(works,local(0,foot,0),local(0,-.6,0),3.45,2.85,dark,32);
      tube(works,local(0,-.8,0),seat,2.95,2.50,steel,40);
      // Two service lines follow the uneven surface to recessed junctions.
      for(const side of [-1,1]){
        let previous=local(side*1.35,-1.2,0);
        for(let j=1;j<=9;j++){
          const point=local(side*(1.35+.12*j),9,-1.1*j),hit=meshContact(skin,point,scale(up,-1),50);
          if(!hit)break;
          const next=add(point,scale(up,.14-hit.distance));
          tube(works,previous,next,.14,.14,side>0?steel:charcoal,8);
          if(j%3===0)tube(works,add(next,scale(right,-.28)),add(next,scale(right,.28)),.21,.21,steel,8);
          if(j===9){
            tube(works,add(next,scale(up,-.45)),add(next,scale(up,.45)),1.03,1.03,charcoal,12);
            tube(works,add(next,scale(up,.44)),add(next,scale(up,.58)),.91,.84,titanium,12);
          }
          previous=next;
        }
      }
      for(let j=0;j<8;j++){
        const a=TAU*j/8,x=2.55*Math.cos(a),z=2.55*Math.sin(a);
        const cap=local(x,-.6,z),start=add(cap,scale(up,12));
        const hit=meshContact(skin,start,scale(up,-1),55);
        if(hit)tube(works,add(start,scale(up,-hit.distance-.5)),cap,.38,.40,charcoal,10);
        tube(works,cap,add(cap,scale(up,.18)),.29,.26,titanium,6);
      }
    }
    return cache[key]={skin,works};
  }
  function furnaceWatch(serial){
    const key='furnace fragment fort '+serial;if(cache[key])return cache[key];
    const shape=[[128,78,156],[174,71,111],[108,116,154]][serial-1];
    const original=Models.rock(418+serial*71,false,false,false,'lava'),skin=mesh(),works=mesh();
    for(let j=0;j<original.p.length;j+=3){
      const x=original.p[j],y=original.p[j+1],z=original.p[j+2],normal=unit(shape.map((v,k)=>original.n[j+k]/v));
      skin.p.push(x*shape[0],y*shape[1],z*shape[2]);skin.n.push(...normal);
      const seam=Math.pow(Math.max(0,Math.cos(37*y+8*z+4*Math.sin(5*x+serial))),7);
      const bed=.04*Math.sin(16*y+7*x+serial);
      skin.c.push(original.c[j]*.74+bed+seam*.15,original.c[j+1]*.70+bed+seam*.09,original.c[j+2]*.68+bed+seam*.055);
      skin.e.push(0);
    }
    const surface=(x,z)=>300-meshContact(skin,[x,300,z],[0,-1,0],600).distance;
    const x=[17,-26,19][serial-1],z=[-26,9,24][serial-1],deck=surface(x,z)+12;
    const iron='#444b49',edge='#aea18a',hull='#726964',stripe='#bb8d4e';
    const seat=[x,deck+4,z],quarter=[x-29,deck-3,z+16];
    for(const dx of [-16,16])for(const dz of [-15,15]){
      const xx=x+dx,zz=z+dz,ground=surface(xx,zz);
      tube(works,[xx,ground-2,zz],[xx,deck,zz],2.9,1.8,iron,14);
      tube(works,[xx,ground-.5,zz],[xx,ground+.9,zz],4.4,3.9,edge,20);
      tube(works,[xx,ground+1,zz],[x,deck-1,z],1.2,1.6,hull,10);
    }
    box(works,[x,deck-1,z],[38,3.5,36],iron);
    tube(works,[x,deck,z],[x,deck+3,z],8,6.4,hull,30);
    tube(works,[x,deck+3,z],seat,6.9,6.9,edge,30);
    for(let i=0;i<16;i++){
      const a=i*TAU/16,xx=x+Math.cos(a)*7.5,zz=z+Math.sin(a)*7.5;
      tube(works,[xx,deck+.4,zz],[xx,deck+1.1,zz],.5,.48,stripe,6);
    }
    const [qx,qy,qz]=quarter;
    for(const side of [-1,1]){
      const xx=qx+12*side,zz=qz+6*side,bottom=surface(xx,zz);
      tube(works,[xx,bottom-1,zz],[xx,qy,zz],3.3,2.7,iron,16);
    }
    box(works,quarter,[37,10,18],hull);box(works,[qx,qy+5.5,qz],[39,1.7,20],iron);
    for(let n=0;n<8;n++){
      const xx=qx-15+n*4.2,illuminated=(n+serial)%4;
      box(works,[xx,qy+.7,qz+9.12],[3.3,3.8,.65],iron);
      box(works,[xx,qy+1,qz+9.5],[2.55,2.7,.20],illuminated?'#d7cdb0':'#4b5b5b',illuminated?.48:.09);
    }
    for(const side of [-1,1]){
      const xx=qx+side*13;
      for(let j=0;j<7;j++)box(works,[xx,qy+6.25,qz-6+j*1.65],[6.6,.8,.58],edge);
    }
    const mast=[qx+3,qy+10+serial*4,qz-3];
    tube(works,[mast[0],qy+6,mast[2]],mast,1.3,.58,edge,14);
    for(const side of [-1,1])tube(works,[mast[0]+side*6,qy+6,mast[2]+4],mast,.33,.27,iron,8);
    // A railed gangway connects the watch room and the gun even on the night shift.
    box(works,[qx+18,qy+.2,qz-4],[16,.8,5],edge);
    for(const side of [-1,1]){
      const zz=qz-4+side*2.3;
      tube(works,[qx+10,qy+3,zz],[qx+26,qy+3,zz],.22,.22,stripe,8);
      for(let j=0;j<5;j++)tube(works,[qx+10+j*4,qy+.5,zz],[qx+10+j*4,qy+3,zz],.17,.17,iron,8);
    }
    const door=[qx+18.7,qy+1.1,qz-4];
    box(works,door,[.75,6,4.5],edge);box(works,[door[0]+.45,door[1],door[2]],[.25,5.3,3.9],iron);
    for(const side of [-1,1]){
      tube(works,[qx+side*15,qy-4,qz+10],[qx+side*15,qy+5,qz+10],.38,.38,stripe,8);
      for(const dx of [-1,1])box(works,[qx+side*15+dx,qy+5.4,qz+10],[1.1,.5,.9],'#e9b76e',.6);
    }
    // The watch room has an actual route underground. A pressure trunk, a
    // service stair and two vent pipes run down into bored sockets in the rock.
    const shaftX=qx-8,shaftZ=qz-3,trunkBase=surface(shaftX,shaftZ)-4;
    tube(works,[shaftX,trunkBase,shaftZ],[shaftX,qy-2,shaftZ],6.8,5.8,iron,24);
    for(let yy=trunkBase+2;yy<qy-5;yy+=3.2)
      tube(works,[shaftX,yy,shaftZ],[shaftX,yy+.7,shaftZ],6.85,6.82,edge,24);
    for(const dx of [-15,13]){
      const xx=qx+dx,zz=qz-9,ground=surface(xx,zz);
      tube(works,[xx,ground-2,zz],[xx,qy+2,zz],1.7,1.7,dx<0?'#84513e':'#77664c',16);
      tube(works,[xx,qy+2,zz],[xx,qy+5,zz+4],1.7,1.4,iron,16);
    }
    const sill=surface(qx+16,qz+10);
    for(let j=0;j<Math.max(0,Math.floor((qy-4-sill)/1.25));j++){
      box(works,[qx+16,sill+j*1.25,qz+10],[3.4,.24,1.1],edge);
    }
    for(const dx of [14.2,17.8])tube(works,[qx+dx,sill-1,qz+10],[qx+dx,qy-3,qz+10],.27,.27,iron,8);
    const shutters=mesh();
    for(let n=0;n<8;n++){
      const xx=qx-15+n*4.2;
      box(shutters,[xx,qy+3.3,qz+9.84],[2.96,2.85,.32],serial===1?'#a7aca2':'#877f70');
      for(let j=0;j<4;j++)box(shutters,[xx,qy+4.35-j*.67,qz+10.04],[2.90,.2,.16],iron);
    }
    if(serial===2){
      // Paired anchors and flanged steel staples bridge the exposed fault.
      for(let j=0;j<8;j++){
        const zz=-56+j*11,ends=[-1,1].map(side=>{
          const xx=36+side*(5.5+j*.15)+2.3*Math.sin(j*.7),yy=surface(xx,zz);
          tube(works,[xx,yy-1,zz],[xx,yy+1.3,zz],2.3,2.1,iron,14);
          tube(works,[xx,yy+1.3,zz],[xx,yy+2.3,zz],1.1,1.1,edge,6);
          return [xx,yy+1,zz];
        });
        tube(works,ends[0],ends[1],.72,.72,stripe,9);
      }
    }else if(serial===3){
      tube(works,[qx-15,qy+7,qz],[qx+11,qy+7,qz],.65,.4,edge,12);
      for(const dx of [-10,6])box(works,[qx+dx,qy+7,qz],[1.2,2.5,2.5],stripe);
    }
    return cache[key]={skin,works,shutters,seat,mast,alarm:[qx+18.6,qy+3.85,qz+9.8]};
  }
  function gloamingSeats(base){
    const key='shelf turret seats '+base;if(cache[key])return cache[key];
    const skin=Landmarks.gloamingShell(base),points=base?[[88,27],[-87,26],[63,-102],[-57,100]]:[[9,6],[-10,-6]];
    return cache[key]=points.map(([x,z])=>{
      const hit=meshContact(skin,[x,300,z],[0,-1,0],600);
      return [x,300-hit.distance+(base?4:1.4),z];
    });
  }
  function gloamingWorks(base){
    const m=mesh(),s=base?1:.17;
    for(const [x,y,z] of gloamingSeats(base)){
      tube(m,[x,y-30*s,z],[x,y-2*s,z],10*s,8*s,'#556564',16);
      tube(m,[x,y-2*s,z],[x,y,z],9*s,9*s,'#a9a08b',24);
    }
    if(!base){
      for(const [x,y,z] of gloamingSeats(false)){
        box(m,[x,y-1.1,z],[7.4,1.3,6.2],'#808a83');
        for(const side of [-1,1]){
          tube(m,[x+side*3.3,y-1,z],[x+side*4.3,y-5,z-2],.28,.51,'#ad9774',8);
          box(m,[x+side*3.1,y-.47,z-.8],[.7,.36,2.1],'#a2e4ef',.6);
        }
      }
      tube(m,[0,12,-10],[0,24,-10],.62,.31,'#778c8a',10);
      for(let j=0;j<3;j++)tube(m,[-2.3+j*.4,20+j*1.5,-10],[2.3-j*.4,20+j*1.5,-10],.16,.16,'#c6b891',8);
      return m;
    }
    // The pressure gallery's aft wall meets a passage into solid rock. A
    // service bridge ties each side of its shell to the occupied galleries.
    box(m,[0,0,-145],[32,18,42],'#687672');
    for(const side of [-1,1]){
      const abutment=side*61;
      box(m,[side*38,-9,-176],[46,2.8,9],'#7f8172');
      for(const z of [-179,-173]){
        tube(m,[side*18,-11,z],[abutment,-33,z+9],1.1,2.2,'#9a937e',10);
        tube(m,[side*18,-6,z],[abutment,-6,z],.34,.34,'#b4b397',8);
        for(let k=0;k<7;k++)tube(m,[side*(19+6*k),-9,z],[side*(19+6*k),-6,z],.24,.24,'#aaab96',8);
      }
    }
    // Both liftways follow a fixed datum in front of the rock. The transverse
    // bolts terminate inside the actual mineral face at each landing.
    const skin=Landmarks.gloamingShell(true);
    for(const side of [-1,1]){
      const x=side*94,z=-186;
      for(const rail of [-6,6])tube(m,[x+rail,-51,z],[x+rail,79,z],1.2,1.2,'#b6aa87',10);
      for(let level=-48;level<=78;level+=14){
        const hit=meshContact(skin,[x,level,-300],[0,0,1],600);if(!hit)continue;
        const end=-300+hit.distance+3;
        tube(m,[x-6,level,z],[x+6,level,z],.8,.8,'#898c73',9);
        for(const rail of [-6,6])tube(m,[x+rail,level,z],[x+rail,level-4,end],1.4,2.8,'#756f60',9);
        box(m,[x-9,level,z],[2.2,1.2,1.5],level%3?'#dfb877':'#95d8d7',.6);
      }
      box(m,[x,82,z],[19,6,16],'#818a7d');box(m,[x,85,z],[17,1.6,13],'#bb966f');
    }
    // Three inhabited galleries straddle the excavation. Windows are inset
    // in the facing wall, clear of the opening and its moving shutters.
    for(const side of [-1,1]){
      for(let floor=0;floor<3;floor++){
        const x=side*(69+3*floor),y=-25+18*floor,z=-166+floor*2;
        box(m,[x,y,z],[27,13,33],'#778077');
        box(m,[x,y+6,z-1],[29,2.3,35],'#b2ae9b');
        for(let k=-2;k<=2;k++)box(m,[x+k*4.5,y+.6,z-16.7],[3.1,2.2,.5],k===side?'#536955':'#e6c58a',k===side?.1:.56);
        for(const end of [-1,1])tube(m,[x+end*13,y-6,z-13],[x+end*17,y-17,z+28],.9,1.7,'#9c937e',7);
      }
      const x=side*51;
      for(let i=0;i<12;i++){
        const z=-180+i*5.6;
        tube(m,[x,-24,z],[x,-20,z+5.6],1,1.3,'#aca991',8);
        if(i%3===0)box(m,[x,-19,z],[2.2,1.3,1.8],side>0?'#a3dae4':'#e6a393',.8);
      }
    }
    for(let k=0;k<4;k++){
      const x=25+k*13,z=-78+k*3;
      tube(m,[x,60,z],[x,109,z],5,5.4,'#647975',20);
      for(let j=0;j<6;j++)tube(m,[x,71+j*6,z],[x,72+j*6,z],5.8,5.8,'#aaa98e',20);
      tube(m,[x,108,z],[x,112,z],5.1,3.3,'#a38f70',16);
    }
    return m;
  }
  function gloamingLift(){
    const m=mesh();box(m,[0,-4,0],[11,1.6,9],'#887d66');
    box(m,[0,4.6,0],[11,1.3,9],'#a2a497');
    for(const x of [-4.8,4.8])for(const z of [-3.9,3.9])tube(m,[x,-4,z],[x,4.6,z],.48,.48,'#c4a77b',9);
    for(const x of [-2.7,0,2.7])tube(m,[x,-3.1,0],[x,2.3,0],1.14,1.14,'#68897e',14);
    for(const x of [-4.9,4.9])box(m,[x,4.1,-4],[1.1,.7,1],'#c6e5cf',.83);
    return m;
  }
  function siltShale(seed){
    const m=mesh(),rand=grow(91807+seed*12109),segments=36,layers=15;
    const phase=Array.from({length:5},()=>rand()*TAU);
    const tilt=(rand()-.5)*.19,aspect=.63+rand()*.31,thickness=.40+rand()*.24;
    const edge=Array.from({length:segments},(_,i)=>{
      const a=TAU*i/segments;
      return .91+.13*Math.sin(2*a+phase[0])+.09*Math.sin(3*a+phase[1])+.07*Math.cos(5*a+phase[2])+.025*rand();
    });
    function section(level,inset,ledge){
      const t=level/layers,y=(2*t-1)*thickness,envelope=.43+.57*Math.sin(Math.PI*t)**.52;
      return edge.map((outer,i)=>{
        const a=TAU*i/segments;
        const fault=.036*Math.sin(4*a+3*t+phase[3])+.018*Math.sin(9*a-6*t+phase[4]);
        const r=(outer+fault)*envelope*inset,x=r*Math.cos(a),z=aspect*r*Math.sin(a);
        return [x,y+tilt*x+.028*Math.sin(3*a+phase[2])*envelope+ledge,z];
      });
    }
    function skin(a,b,color,inside=[0,0,0]){
      for(let i=0;i<segments;i++){
        const j=(i+1)%segments;
        quad(m,a[i],a[j],b[j],b[i],shade(color,.91+.16*rand()),0,inside);
      }
    }
    let lower=section(0,1,0);cap(m,lower,'#514c45',0,[0,0,0]);
    for(let l=1;l<=layers;l++){
      const step=.014+.045*rand(),face=section(l,1,0),lip=section(l,1-step,-.011);
      skin(lower,lip,shade(l%5===0?'#93816c':'#68615a',.81+.30*rand()));
      // Each ledge is the underside of the bed above it. Seen from the slab's
      // centre the upper ones would be wound upward, into the stone.
      skin(lip,face,l%3===0?'#b3a68c':'#857e72',[0,9,0]);
      lower=face;
    }
    const top=[0,thickness+.047,0];
    for(let i=0;i<segments;i++)tri(m,lower[i],lower[(i+1)%segments],top,shade('#958c7c',.92+.12*rand()),0,[0,0,0]);
    return m;
  }
  function havenPlate(m,face,offset,colour,butted=null){
    const other=face.map(pt=>add(pt,offset)),middle=midway(mean(face),mean(other));
    // Plates fitted edge to edge over a backing need no wall on the edges
    // named in butted, and no inner skin.
    for(let i=0;i<face.length;i++)if(!butted?.includes(i)){
      const j=(i+1)%face.length;quad(m,face[i],face[j],other[j],other[i],colour,0,middle);
    }
    // A torn plate can fold along the diagonal. Its opposite skin still
    // lies directly behind each triangle even when the panel centre does not.
    for(let i=1;i<face.length-1;i++){
      const inside=add(face[0],scale(offset,.5));
      tri(m,face[0],face[i],face[i+1],colour,0,inside);
      if(!butted)tri(m,other[0],other[i],other[i+1],colour,0,inside);
    }
  }
  function havenPanelBox(m,pos,size,col,angle,tile){
    const first=m.p.length,cs=Math.cos(angle),sn=Math.sin(angle);
    box(m,pos,size,col,0,angle);
    mapSurfaceTriangles(m,first,m.p.length,(x,y,z,c)=>{
      const depth=(c[0]-pos[0])*sn+(c[2]-pos[2])*cs;
      if(Math.abs(depth)<size[2]*.49)return null;
      const u=((x-pos[0])*cs-(z-pos[2])*sn)/size[0]+.5,v=.5-(y-pos[1])/size[1];
      return [(tile%2)*.25+.005+.24*u,Math.floor(tile/2)*.5+.01+.48*v];
    });
  }
  function havenHub(){
    const m=mesh(),hull='#898579',edge='#afa793',iron='#494f4e',glass='#415762',amber='#edbc78';
    m.surfaceAtlas='art/deck-bay-materials.webp';m.materialScale=.56;
    // Two service hulls carry a line of pressure locks. Each collar has an
    // open centre, an inset door and three separate dog clamps.
    for(const side of [-1,1]){
      const z=side*34;
      tube(m,[-158,8,z],[155,8,z],32,30,hull,24,0,Math.PI/24);
      for(let i=0;i<6;i++){
        const x=-136+i*51;
        havenPanelBox(m,[x,30,z],[41,13,43],i%2?hull:edge,0,i%2?1:3);
        box(m,[x,39,z+side*5],[31,5,21],iron);
        tube(m,[x,9,z+side*19],[x,9,z+side*37],21.7,21.7,iron,24);
        tube(m,[x,9,z+side*37],[x,9,z+side*38],16,16,'#525957',24);
        for(const hand of [-1,1]){
          havenPanelBox(m,[x+hand*5.56,9,z+side*38.5],[10.84,20,.96],iron,0,3);
          for(const h of [-5,0,5])box(m,[x+hand*9,9+h,z+side*39.02],[2.8,.57,.25],'#967952');
          tube(m,[x+hand*11,13,z+side*38.2],[x+hand*17.4,20,z+side*39.1],.89,.7,edge,10);
        }
        const face=(a,depth,r)=>[x+r*Math.cos(a),9+r*Math.sin(a),z+side*depth];
        const rings=[[31,25],[40,23],[41,18],[37.5,16]];
        // Twelve segments, each bent once at its middle so the collar reads round.
        for(let j=0;j<12;j++)for(const half of [0,1]){
          const a=(j+half/2)*TAU/12+(half?0:.026),b=(j+(half+1)/2)*TAU/12-(half?.026:0);
          for(let k=1;k<rings.length;k++){
            const [d,r]=rings[k-1],[dn,rn]=rings[k];
            const plate=[face(a,d,r),face(b,d,r),face(b,dn,rn),face(a,dn,rn)];
            havenPlate(m,plate,[0,0,-side*1.15],j%4===1?edge:hull,[half?3:1,...k>1?[0]:[],...k<rings.length-1?[2]:[]]);
          }
          if(j%4===0&&!half)tube(m,face(a,40,18),face(a,42,14),1.65,1.3,'#947f5c',8);
        }
        for(let k=0;k<4;k++)box(m,[x-12+k*8,34.3,z+side*21.7],[5.4,2.1,.95],k===i%4?amber:glass,k===i%4?.48:.03);
        tube(m,[x+19,-17,z-3],[x+19,-17,z+side*21],2.15,2.15,'#986e52',12);
      }
    }
    // The receiving tower steps inward toward the glazed control room.
    // Its aft wall overhangs the outbound cargo berth.
    const levels=[[37,88,66,0],[61,80,65,2],[90,62,58,7],[116,55,55,14],[135,47,51,20]];
    for(let j=1;j<levels.length;j++){
      const section=([y,w,d,dx])=>[[-w+dx,y,-d],[-w+dx,y,d*.64],[-w*.68+dx,y,d],[w+dx,y,d],[w+dx,y,-d*.73],[w*.70+dx,y,-d]];
      const A=section(levels[j-1]),B=section(levels[j]);join(m,A,B,j%2?hull:edge);
      cap(m,A,iron,0,midway(mean(A),mean(B)));cap(m,B,hull,0,midway(mean(A),mean(B)));
      // The tapered tower is clad in individually fitted service panels.
      // Seals and covers project perpendicular to the sloping face.
      for(let side=0;side<A.length;side++){
        const k=(side+1)%A.length;
        const width=Math.round(Math.hypot(...sub(A[side],A[k]))/11)||1;
        let normal=unit(cross(sub(A[k],A[side]),sub(B[side],A[side])));
        if(dot(normal,sub(A[side],mean(A)))<0)normal=scale(normal,-1);
        const point=(u,v)=>{
          const low=add(A[side],scale(sub(A[k],A[side]),u));
          const high=add(B[side],scale(sub(B[k],B[side]),u));
          return add(add(low,scale(sub(high,low),v)),scale(normal,.47));
        };
        for(let n=0;n<width;n++){
          const u=(n+.035)/width,v=(n+.965)/width;
          const face=[point(u,.045),point(v,.045),point(v,.958),point(u,.958)];
          const start=m.p.length;
          havenPlate(m,face,scale(normal,-.56),(n+j+side)%4===1?edge:hull);
          const U=sub(face[1],face[0]),W=sub(face[3],face[0]);
          const page=(n+side*3+j*5)%9===0?2:((n+j)%3===0?1:3);
          mapSurfaceTriangles(m,start,m.p.length,(x,y,z,c)=>{
            if(dot(sub(c,face[0]),normal)<-.10)return null;
            const d=sub([x,y,z],face[0]);
            return [(page%2)*.25+.008+.234*clamp(dot(d,U)/dot(U,U),0,1),
              Math.floor(page/2)*.5+.012+.472*(1-clamp(dot(d,W)/dot(W,W),0,1))];
          });
          if(n%3===1){
            tube(m,point(u,.5),point(u,.89),.39,.39,iron,7);
            tube(m,point(u,.9),point(v,.9),.39,.39,iron,7);
          }
        }
      }
      const [y,w,d,dx]=levels[j];
      for(const side of [-1,1]){
        const zl=side*(d+.85);
        for(let k=-2;k<=2;k++){
          havenPanelBox(m,[dx+k*w*.29,y-9.2,zl],[w*.26,6.9,2.25],hull,0,(j+k)%3===0?2:1);
          tube(m,[dx+k*w*.29-w*.11,y-12.2,zl+side],[dx+k*w*.29+w*.11,y-12.2,zl+side],.40,.40,iron,8);
        }
      }
      for(const side of [-1,1])for(let k=-2;k<=2;k++){
        box(m,[dx+k*w*.24,y-3.8,side*d],[w*.18,2.7,1.9],k%3===0?'#bcb593':glass,k%3===0?.15:0);
      }
    }
    // Roof access, an aerial with stays, three ventilation fans and their louvers.
    havenPanelBox(m,[18,139,3],[28,8,19],hull,0,1);
    for(const x of [-12,16,43]){
      tube(m,[x,135,28],[x,136.4,28],6.4,6.4,iron,24);
      for(let k=0;k<7;k++){
        const a=k*TAU/7;
        box(m,[x+2.75*Math.cos(a),136.65,28+2.75*Math.sin(a)],[4.9,.48,1.02],edge,0,-a-.27);
      }
      tube(m,[x,136.45,28],[x,137.18,28],1.4,1.2,iron,14);
    }
    const aerial=[20,172,-22];tube(m,[20,135,-22],aerial,1.12,.46,iron,12);
    for(const [x,z] of [[6,-22],[27,-36],[27,-8]])tube(m,[x,135,z],[20,163,-22],.28,.22,edge,8);
    for(let j=0;j<4;j++)tube(m,[15+j*.8,149+j*5,-22],[25-j*.8,149+j*5,-22],.28,.25,edge,8);
    disc(m,-40,36,31,26,iron,24);disc(m,-100,-40,27,31,hull,24);
    disc(m,-135,-100,17,27,edge,24);disc(m,-152,-135,6,17,iron,20);
    for(let k=0;k<8;k++){
      const a=k*TAU/8; tube(m,radial(a,29,-43),radial(a,24,-105),1.3,1.1,'#a08666',10);
    }
    for(const y of [-91,-82,-51])ring(m,28.2,1.2,y,32,iron);
    for(const side of [-1,1]){
      box(m,[side*130,45,-19],[68,5.5,18],iron);
      for(let k=0;k<8;k++)box(m,[side*(101+k*8),49,-19],[5.1,3.1,13],'#9a8f78');
      const x=side*132;tube(m,[x,40,44],[x+side*5,77,44],2.4,1.6,edge,12);
      tube(m,[x+side*5,77,44],[x+side*5,96,44],.7,.33,iron,8);
    }
    return m;
  }
  function havenNeighborhood(m,ward,r){
    const deck=8,random=grow(301+ward),wall=['#bc9f7a','#9ea68e','#ae9c8b'][ward];
    const roof=['#795945','#667958','#727e83'][ward],iron='#505e5d';
    // A continuous promenade connects the bridge landing to every quadrant.
    ring(m,r*.58,.98,deck+.07,64,'#c5b897');disc(m,deck,deck+.18,r*.22,r*.22,'#ab9979',36);
    for(let spoke=0;spoke<4;spoke++){
      const a=spoke*Math.PI/2;
      box(m,radial(a,r*.53,deck+.16),[r*.7,.24,4.2],'#beaf90',0,-a);
    }
    for(let k=0;k<12;k++){
      const a=(k+.5)*TAU/12,distance=r*.74,orient=Math.PI*.5-a;
      const here=(t,y,d=0)=>radial(a,distance+d,deck+y,t);
      if(ward===1){
        // Hydroponic beds, planted rows, nutrient headers and the lamps
        // suspended on the two standards at the ends of each bench.
        for(const offset of [-6.5,1.5,9.5]){
          box(m,here(0,.74,offset),[24,1.4,5.8],'#8d8068',0,orient);
          for(let j=-2;j<=2;j++){
            const x=j*4.55+random()*.6;
            tube(m,here(x,1.4,offset),here(x,3+random()*1.95,offset),1.8,1.35,
              shade(k%3?'#648353':'#8c985f',.82+random()*.30),7);
          }
          tube(m,here(-12,1.36,offset-2.85),here(12,1.36,offset-2.85),.31,.31,iron,8);
        }
        for(const t of [-11,11])tube(m,here(t,0),here(t,8.4),.37,.30,iron,8);
        tube(m,here(-11,8.4),here(11,8.4),.54,.54,'#edd29b',8,.34);
      }else{
        const stories=ward===0?2+k%2:1+k%3,h=stories*4.1,w=ward===0?23:19,d=ward===0?13:15;
        box(m,here(0,h*.5),[w,h,d],wall,0,orient);
        for(let floor=0;floor<stories;floor++){
          const y=1.9+floor*4.1;
          box(m,here(0,y+1.52,-d*.5),[w+1,.65,3.8],roof,0,orient);
          for(let door=-1;door<=1;door++)box(m,here(door*w*.31,y,-d*.5-.1),
            [3.7,2.15,.36],(floor+k+door)%4?'#526566':'#e8c48b',(floor+k+door)%4?0:.33,orient);
        }
        box(m,here(0,h+.40),[w+1.4,.8,d+1.7],roof,0,orient);
        box(m,here(-w*.28,h+1.48,1),[w*.34,1.5,3.8],iron,0,orient);
        if(ward===0){
          // The market awning faces the walking ring. Both standards
          // carry its outside corners without obstructing the doors.
          const edge=-d*.5-4.3;box(m,here(0,3.35,edge+2),[w,.48,5.5],k%3?'#ac7751':'#aaa17a',0,orient);
          for(const t of [-w*.46,w*.46])tube(m,here(t,0,edge),here(t,3.35,edge),.28,.28,iron,7);
        }
      }
    }
    // The central feature identifies the ward in a wide shot.
    if(ward===1){
      for(const x of [-7,7])tube(m,[x,8.2,0],[x,21,0],5.2,4.9,'#adaca0',20);
      tube(m,[-7,19,0],[7,19,0],.9,.9,iron,12);
    }else if(ward===0){
      disc(m,8.2,13,17,17,wall,20);
      for(let i=0;i<10;i++)tube(m,radial(i*TAU/10,15,13),radial(i*TAU/10,15,21),.70,.60,iron,9);
      disc(m,21,26,18,3.9,roof,20);disc(m,26,28,3.9,2.9,'#ad8d66',14);
    }else{
      disc(m,8.2,27,10,8.6,wall,16);disc(m,27,29,9.2,9.2,roof,16);
      for(let j=0;j<8;j++)box(m,radial(j*TAU/8,8.67,25),[2.2,2.2,.67],'#e6ca94',.24,Math.PI/2-j*TAU/8);
    }
  }
  function havenDome(ward,broken=false){
    const m=mesh(),frame=broken?'#555752':'#7c827a',iron='#474e51',brass='#a68b65',rand=grow(7021+ward);
    const r=[115,123,108][ward],azimuth=24,bands=8,height=r*.58;
    const cv=(i,j)=>{
      const phi=Math.PI*.5*j/bands,a=TAU*(i+.5*(j%2))/azimuth;
      return [r*Math.cos(phi)*Math.cos(a),8+height*Math.sin(phi),r*Math.cos(phi)*Math.sin(a)];
    };
    const glazing=['#65858c','#829799','#6a8992','#829995','#56747b'];
    if(!broken)m.glazing=mesh();
    for(let j=0;j<bands;j++)for(let i=0;i<azimuth;i++){
      const sector=(i+5*ward+azimuth)%azimuth;
      if(broken&&(sector>11||j>4+Math.cos(sector*.65)*2||sector<j-1))continue;
      const a=cv(i,j),b=cv(i+1,j),c=cv(i+1-(j%2===0?1:0),j+1),d=cv(i-(j%2===0?1:0),j+1);
      // The handed offset alternates around each latitude. Every diagonal
      // meets a node on the next ring, including the last course at the apex.
      const pane=(a,b,c)=>{
        const tone=glazing[Math.floor(rand()*glazing.length)];
        if(broken)havenPlate(m,[a,b,c],scale(unit(mean([a,b,c])),-.38),tone);
        else tri(m.glazing,a,b,c,tone,0,[0,0,0]);
      };
      if(!broken||j<2&&sector%3===0){pane(a,b,c);if(j<bands-1)pane(a,c,d)}
      tube(m,a,b,.64,.64,frame,7);
      tube(m,a,c,.59,.52,frame,7);
      if(j<bands-1)tube(m,a,d,.59,.52,frame,7);
    }
    if(!broken){
      disc(m,-4,8,r*.98,r,frame,48);
      disc(m,-21,-4,r*.84,r*.98,'#8c897b',48);
      ring(m,r*.974,1.32,1,48,iron);
      havenNeighborhood(m,ward,r);
    }else{
      for(let k=0;k<22;k++){
        const a=(k-ward*10)*TAU/48,b=a+TAU/48;
        tube(m,radial(a,r,8),radial(b,r,8),1.65,1.65,frame,10);
        tube(m,radial(a,r*.84,-21),radial(b,r*.84,-21),1.6,1.6,iron,10);
        tube(m,radial(a,r*.84,-21),radial(b,r,8),.75,.75,frame,8);
      }
    }
    if(!broken)for(let k=0;k<48;k++){
      const a=TAU*k/48,x=Math.cos(a)*r*.959,z=Math.sin(a)*r*.959;
      box(m,[x,-6.4,z],[r*.069,2.75,1.8],k%7<3?'#d2be91':'#566e75',k%7<3?.4:0,Math.PI/2-a);
    }
    // Transfer tanks below the dome share saddles and manifolds. The thin
    // vertical district tower sits clear of the shell at the bridge landing.
    for(const x of [-r*.38,r*.38])for(const z of [-r*.29,r*.29]){
      if(broken&&(x<0||z>0))continue;
      const angle=(11-10*ward)*TAU/48;
      const [tx,,tz]=broken?radial(angle,r*.55,0):[x,0,z];
      if(broken)for(const spread of [-3,3]){
        tube(m,radial(angle+spread*TAU/48,r*.84,-21),[tx,-33,tz],1.35,1.35,iron,10);
      }
      tube(m,[tx,-75,tz],[tx,-67,tz],10,16,frame,16);tube(m,[tx,-67,tz],[tx,-18,tz],16,16,'#939083',16);
      for(const y of [-59,-32])tube(m,[tx,y,tz],[tx,y+2,tz],16.4,16.4,iron,16);
      tube(m,[tx,-69,tz],[tx*.6,-74,tz],1.6,1.4,brass,10);
    }
    const towerX=r*.91;
    if(broken)return m;
    tube(m,[towerX,-31,0],[towerX,52,0],13,13,iron,24);
    for(let j=0;j<8;j++){
      const y=-25+j*10;
      tube(m,[towerX,y,0],[towerX,y+7,0],14,14,frame,24);
      for(let k=0;k<12;k++){
        const a=k*TAU/12;
        box(m,[towerX+13.65*Math.sin(a),y+4,13.65*Math.cos(a)],[3.4,1.65,1.25],k%4===0?'#43585b':brass,k%4===0?.04:.27,a);
      }
    }
    tube(m,[towerX,52,0],[towerX,63,0],14,9,frame,20);
    return m;
  }
  function havenBridge(length){
    const m=mesh(),iron='#576063',paint='#888a7d',span=length/12;
    for(const side of [-1,1]){
      for(const y of [-8,7.5])tube(m,[side*8.2,y,0],[side*8.2,y,length],1.22,1.22,iron,8);
      for(let k=0;k<12;k++){
        const z=k*span;
        tube(m,[side*8.2,-8,z],[side*8.2,7.5,z+span],.83,.83,paint,8);
        tube(m,[side*8.2,7.5,z],[side*8.2,-8,z],.69,.69,iron,7);
        if(side<0)continue;
        tube(m,[-8.2,-8,z],[8.2,-8,z],.84,.84,iron,8);
        box(m,[0,1,z+span*.5],[13,6.7,span*.99],paint);
        for(const s of [-1,1])box(m,[s*6.56,1.2,z+span*.5],[.22,2.4,span*.64],k%3?'#64747a':'#c4b691',k%3?.01:.3);
      }
    }
    return m;
  }
  // At Hearth we see the broadside from the admissions window. Leave
  // the straight part of the cabin open for the recessed window bays.
  function reliefShoulder(t){
    // Rolled edges with a flatter middle panel between the two bends.
    const u=1-t;
    return [1-.32*t*t*(1+.72*u),1-.54*u*u*(1+.72*t)];
  }
  function reliefSection(z,w,h){
    const side=[ [1,-.45] ];
    for(let i=0;i<=8;i++)side.push(reliefShoulder(i/8));
    return [[-.76*w,-h,z],...side.map(([x,y])=>[-x*w,y*h,z]),
      ...side.reverse().map(([x,y])=>[x*w,y*h,z]),[.76*w,-h,z]];
  }
  function reliefCabin(m,A,B){
    const center=[0,0,0],hull='#bcb7a7',rim='#878e89',rubber='#1d292e';
    for(let i=0;i<A.length;i++){
      const j=(i+1)%A.length;
      if(Math.abs(A[i][0])===5.9&&A[i][0]===A[j][0])continue;
      quad(m,A[i],A[j],B[j],B[i],hull,0,center);
    }
    for(const side of [-1,1]){
      const wall=(z0,z1,lo,hi,col=hull)=>{
        const x=side*5.9;
        quad(m,[x,lo,z0],[x,lo,z1],[x,hi,z1],[x,hi,z0],col,0,center);
      };
      const bottom=-.45*3.65,top=.46*3.65;
      wall(-10,6.9,bottom,-.65);
      wall(-10,6.9,1.12,top);
      wall(4.56,6.9,-.65,1.12);
      for(let i=0;i<7;i++){
        const z=-8.96+i*2.06,lit=i===2||i===5;
        // Every ring shares a parameterization, including the rectangular
        // limits of the skin. Keep the aperture clear down to the glass.
        const shape=(x,w,h,r,y=.235)=>{
          const points=[];
          for(let k=0;k<4;k++)for(let j=0;j<=4;j++){
            const a=(k+j/4)*Math.PI/2;
            points.push([side*x,y+(k<2?h-r:r-h)+r*Math.sin(a),
              z+(k===0||k===3?w-r:r-w)+r*Math.cos(a)]);
          }
          return points;
        };
        const band=(a,b,c)=>{
          for(let k=0;k<a.length;k++){
            const n=(k+1)%a.length;
            quad(m,a[k],a[n],b[n],b[k],c,0,center);
          }
        };
        const panel=shape(5.9,.98,.885,0),cut=shape(5.9,.95,.834,.28);
        const outer=shape(5.963,.91,.804,.27),edge=shape(5.975,.845,.736,.24);
        const seal=shape(5.95,.79,.68,.214),glass=shape(5.68,.72,.605,.18);
        const start=m.p.length;
        band(panel,cut,hull);
        mapSurfaceTriangles(m,start,m.p.length,(x,y,d)=>[.375+(d-z)*.116,.25-(y-.235)*.267]);
        band(cut,outer,rim);
        band(outer,edge,'#d7cdb5');
        band(edge,seal,rubber);
        recess(m,seal,glass,'#404d4e');
        // Daylight on the high panes, a warmer light from two occupied bays.
        const face=m.p.length;
        cap(m,glass,lit?'#e0b373':'#567480',lit?.21:.035,center);
        for(let j=face;j<m.p.length;j+=3){
          const v=(m.p[j+1]-.235)/.605;
          const gain=lit?.74+.22*v:.83+.33*v+.12*(m.p[j+2]-z);
          for(let k=0;k<3;k++)m.c[j+k]*=gain;
        }
        box(m,[side*5.716,.54,z],[.067,.069,1.47],rubber);
        box(m,[side*5.725,.08,z+.37],[.08,.89,.057],rim);
        box(m,[side*5.708,-.309,z],[.052,.095,1.26],lit?'#996644':'#263941');
        const left=z-.98;
        wall(i?left-.10:-10,left,-.65,1.12,'#4d5758');
        const seam=left-.05;
        box(m,[side*5.91,.235,seam],[.072,1.85,.084],rim);
        for(const y of [-.42,.89])tube(m,[side*5.946,y,seam],[side*5.978,y,seam],.035,.031,rubber,6);
        // A narrow raised seam follows the rolled corner all the way up.
        for(let n=0;n<8;n++){
          const at=(t,d)=>{const [x,y]=reliefShoulder(t);return [side*(5.9*x+.013),3.65*y+.014,seam+d]};
          quad(m,at(n/8,-.044),at(n/8,.044),at((n+1)/8,.044),at((n+1)/8,-.044),rim,0,center);
        }
      }
      wall(4.38,4.56,-.65,1.12);
    }
  }
  // Build the bridge windows from the hull sections themselves.
  // A flat overlay on the rolled forebody disappears into the curve.
  function reliefForebody(m,A,B){
    const z=A[0][2],front=B[0][2],center=[0,0,(z+front)/2];
    const paint='#b1aca0',trim='#515c60',seal='#25313c';
    const lerp=(a,b,t)=>add(a,scale(sub(b,a),t));
    const window=z>=8.65&&front<=12.7;
    const windscreens=z>=10.3&&window;
    const extent=A.length-1;
    for(let i=0;i<=extent;i++){
      const j=(i+1)%A.length,k=Math.min(i,extent-1-i);
      const corners=[A[i],A[j],B[j],B[i]];
      const bay=(t,u)=>lerp(lerp(A[i],A[j],t),lerp(B[i],B[j],t),u);
      const strip=(a,b,col,em=0)=>quad(m,bay(a,0),bay(b,0),bay(b,1),bay(a,1),col,em,center);
      if(k===1){
        const reverse=i!==k;
        const side=(a,b,col,em=0)=>reverse?strip(1-b,1-a,col,em):strip(a,b,col,em);
        side(0,.048,trim);
        side(.048,.135,'#a75637');
        const start=m.p.length;
        side(.135,.584,paint);
        mapSurfaceTriangles(m,start,m.p.length,(x,y,d)=>[.256+.238*(d-z)/(front-z),.986-.40*(y+1.22)/1.76]);
        side(.584,.613,trim);
        side(.613,1,window?'#243d4b':paint,window?.038:0);
        if(window){
          const u=reverse?.387:.613;
          tube(m,bay(u,0),bay(u,1),.054,.054,seal,8);
        }
      }else if(window&&k>=2&&(k<6||windscreens)){
        strip(0,1,k>=6?'#476775':k>=4?'#385665':'#2b4655',.035);
        if(k===10){
          for(const t of [.23,.5,.77])tube(m,bay(t,0),bay(t,1),.065,.058,seal,8);
        }
        if(!windscreens&&k===5){
          const t=i===k?1:0;
          tube(m,bay(t,0),bay(t,1),.068,.068,seal,8);
        }
      }else{
        const underside=k<=0,start=m.p.length;
        quad(m,...corners,underside?'#716e66':paint,0,center);
        if(underside)mapSurfaceTriangles(m,start,m.p.length,(x,y,d)=>[.51+.47*(d-z)/(front-z),.49+.12*y]);
      }
      if(k>=0){
        const seam=window||z===12.7;
        tube(m,A[i],A[j],seam?.062:.032,seam?.062:.032,seam?seal:trim,6);
      }
    }
  }
  function havenBoat(landed=false){
    const m=mesh(),steel='#71797a',hull='#bcad8a',sill='#424f54',signal='#b85c38';
    m.surfaceAtlas='art/deck-bay-materials.webp';m.materialScale=.34;
    // A broad pressurised cabin holds benches on either side of a stretcher aisle.
    const section=landed?reliefSection:(z,w,h)=>[[-.76*w,-h,z],[-w,-.45*h,z],[-w,.46*h,z],[-.68*w,h,z],[.68*w,h,z],[w,.46*h,z],[w,-.45*h,z],[.76*w,-h,z]];
    let A=section(-13.8,3.7,2.6);cap(m,A,steel,0,[0,0,0]);
    for(const [z,w,h] of [[-12.6,5.4,3.1],[-10,5.9,3.65],[6.9,5.9,3.65],...(landed?[[8.65,5.74,3.59]]:[]),[10.3,5.25,3.4],[12.7,3.95,2.35],...(landed?[[13.66,2.95,1.68]]:[]),[14.2,2.1,1.07]]){
      const B=section(z,w,h);
      if(landed&&z===6.9)reliefCabin(m,A,B);
      else if(landed&&z>6.9)reliefForebody(m,A,B);
      else join(m,A,B,hull);
      A=B;
    }
    cap(m,A,steel,0,[0,0,0]);
    for(const s of [-1,1]){
      for(let i=0;i<7;i++){
        if(landed){
          const z=-8.96+i*2.06;
          havenPanelBox(m,[s*5.912,-.953,z],[1.99,.58,.08],hull,s*Math.PI/2,[3,1,1,2,1,3,1][i]);
          continue;
        }
        const z=-8.9+i*2.24;
        box(m,[s*5.91,.23,z],[.14,1.52,1.76],sill);
        box(m,[s*6.00,.26,z],[.074,1.24,1.50],i===5?'#c1b887':'#597b85',i===5?.21:0);
        const plate=[s*5.92,-1.06,z];
        havenPanelBox(m,plate,[2.10,.76,.10],hull,s*Math.PI/2,i%2===0?1:3);
      }
      box(m,[s*5.89,landed?-1.415:-1.24,landed?-2.82:-1.2],[.17,landed?.26:.35,landed?14.3:16.5],'#a85d3f');
      if(!landed){
        const glass=[[s*.16,3.62,10.02],[s*3.38,3.62,10.02],[s*2.45,2.14,13.36],[s*.16,2.14,13.36]];
        havenPlate(m,glass,[0,-.14,0],'#294853');
        for(let i=0;i<4;i++)tube(m,glass[i],glass[(i+1)%4],.095,.095,sill,10);
        const sideGlass=[[s*5.03,1.37,10.8],[s*3.72,3.27,10.7],[s*2.81,2.05,13.18],[s*3.48,1.0,13.0]];
        havenPlate(m,sideGlass,[-s*.09,-.10,0],'#365963');
        for(let i=0;i<4;i++)tube(m,sideGlass[i],sideGlass[(i+1)%4],.076,.076,sill,8);
      }
      // A recessed boarding door, two rails for ground crew and a folded step.
      havenPanelBox(m,[s*5.97,-.04,5.64],[2.16,2.98,.25],hull,s*Math.PI/2,0);
      for(const z of [4.38,6.90]){
        tube(m,[s*6.03,-1.3,z],[s*6.30,-1.05,z],.076,.076,steel,8);
        tube(m,[s*6.30,-1.05,z],[s*6.30,1.02,z],.076,.076,steel,8);
        tube(m,[s*6.30,1.02,z],[s*6.03,1.29,z],.076,.076,steel,8);
      }
      box(m,[s*5.99,-1.72,5.62],[.44,.18,2.70],sill);
      for(const z of [-8,-4,0,4])tube(m,[s*3.8,-3.5,z],[s*4.3,-4.26,z-.82],.21,.23,steel,10);
      tube(m,[s*4.3,-4.26,-9.45],[s*4.3,-4.26,4.9],.24,.24,sill,12);
      tube(m,[s*4.3,-4.26,4.9],[s*4.0,-3.56,7.9],.24,.165,steel,12);
      if(!landed)for(const z of [-9.45,-7.25,-5.05,-2.85,-.65,1.55,3.75])tube(m,[s*4.14,3.61,z],[s*5.95,1.67,z],.09,.11,steel,9);
      tube(m,[s*4.1,-1.75,-11],[s*5.8,-1.7,-6.5],1.45,1.04,steel,16);
      const x=s*5.05,y=-1.33;
      tube(m,[x,y,-7.5],[x,y,-13.74],1.15,1.69,steel,24);
      for(let j=0;j<7;j++){
        const z=-9.6-j*.57,rad=1.39+j*.052;
        tube(m,[x,y,z],[x,y,z-.19],rad,rad,sill,24);
      }
      tube(m,[s*4.2,2.45,-11.4],[s*5.6,.51,-13.54],.15,.15,signal,10);
      box(m,[s*2.42,-.01,14.04],[.74,.56,.51],sill);
      box(m,[s*2.42,.01,14.32],[.48,.27,.12],'#feeac3',.65);
      const loops=(z,r)=>Array.from({length:24},(_,i)=>[x+r*Math.cos(i*TAU/24),y+r*Math.sin(i*TAU/24),z]);
      join(m,loops(-13.74,1.69),loops(-13.99,1.74),sill);
      const lip=loops(-14,1.74),bore=loops(-14,1.32),throat=loops(-13.79,.68);
      for(let k=0;k<24;k++){const j=(k+1)%24;quad(m,lip[k],lip[j],bore[j],bore[k],steel,0,[x,y,-13]);}
      recess(m,bore,throat,'#5b4336');cap(m,throat,'#d38758',.36,[x,y,-13]);
    }
    box(m,[0,3.75,-3.9],[3.1,.38,3.75],sill);
    for(let k=0;k<8;k++)box(m,[0,3.99,-5.35+k*.40],[2.67,.15,.18],steel);
    for(const x of [-2.5,2.5]){
      for(const z of [-5.6,1.5])tube(m,[x,3.62,z],[x,4.26,z-.36],.22,.22,sill,12);
      tube(m,[x,4.30,-6.14],[x,4.30,2.61],.31,.31,steel,18);
      for(const z of [-5.6,-2.1,1.5])tube(m,[x,4.30,z],[x,4.30,z+.22],.35,.35,signal,16);
    }
    return m;
  }
  function havenRemnant(kind,serial){
    const m=mesh(),rand=grow(6001+serial*131),frame='#545a59',iron='#393c3c';
    const siding=['#989484','#7c827c','#a0937d','#8b8979'][serial%4],oxide='#86694d',glazing='#344754';
    if(kind==='quarters'||kind==='watch'||kind==='hall'){
      // A wedge of the pressure drum was ripped open through several decks.
      // Each remaining bay has a corridor, a room and a piece of outer skin.
      const floors=kind==='hall'?7:kind==='watch'?3:4,radius=kind==='hall'?43:kind==='watch'?19:23+serial;
      const bays=18,base=-floors*2.55;
      const point=(a,y,r)=>[r*Math.sin(a),y,r*Math.cos(a)];
      m.surfaceAtlas='art/deck-bay-materials.webp';m.materialScale=2;
      for(let level=0;level<=floors;level++){
        const floor=base+level*5.1;
        const start=2+Math.floor(rand()*3),end=bays-1-Math.floor(rand()*3);
        for(let bay=start;bay<=end;bay++){
          const a=(bay-.49)*TAU/bays,b=(bay+.49)*TAU/bays,angle=(a+b)/2,outer=radius-.14;
          const floorFace=[point(a,floor,5.1),point(b,floor,5.1),point(b,floor,outer),point(a,floor,outer)];
          // At the breach the face narrows to curled fingers of metal. Small
          // cross sections expose the depth of the beams between deck skins.
          const edge=bay===start||bay===end;
          if(edge){
            const side=bay===start?-1:1;
            for(let j=0;j<7;j++){
              const r0=5.1+(outer-5.1)*j/7,r1=5.1+(outer-5.1)*(j+1)/7;
              const tear=angle+side*(.13+rand()*.23),bend=(rand()-.44)*1.32;
              const lip=[point(angle-side*.172,floor,r0),point(tear,floor+bend,r0+.18),
                point(tear+side*(rand()-.5)*.14,floor+bend*.65,r1-.1),point(angle-side*.172,floor,r1)];
              havenPlate(m,lip,[0,-.22,0],shade(siding,.75+rand()*.35));
              const root=point(angle-side*.12,floor-.42,r0+.31),tip=point(tear+side*.11,floor+bend-.40,r0+.53);
              tube(m,root,tip,.14,.075,oxide,6);
              if(j%2===0){
                const elbow=point(tear+side*.10,floor+bend-.68,r0+.99);
                const end=point(tear+side*.16,floor+bend-1.25,r0+1.28);
                tube(m,root,elbow,.095,.095,frame,8);tube(m,elbow,end,.095,.068,frame,8);
              }
            }
          }else{
            const from=m.p.length;
            havenPlate(m,floorFace,[0,-.44,0],level===floors?siding:'#817e72');
            mapSurfaceTriangles(m,from,m.p.length,(x,y,z,c)=>{
              if(c[1]<floor-.001&&c[1]>floor-.439)return null;
              const r=Math.hypot(x,z),t=(Math.atan2(Math.sin(Math.atan2(x,z)-angle),Math.cos(Math.atan2(x,z)-angle)))/(b-a)+.5;
              return [.509+.48*t,.012+.971*(r-5.1)/(outer-5.1)];
            });
          }
          tube(m,point(a,floor-.54,outer-.2),point(b,floor-.54,outer-.2),.28,.26,frame,8);
          if(level===floors)continue;
          const w=radius*2*Math.sin((b-a)*.5);
          if(bay!==start&&bay!==end){
            havenPanelBox(m,point(angle,floor+1.01,outer-.36),[w,2,.72],siding,angle,(bay+level)%5===0?3:1);
            havenPanelBox(m,point(angle,floor+4.28,outer-.36),[w,1.52,.72],siding,angle,3);
            box(m,point(angle,floor+2.76,outer-.64),[w-.65,1.57,.13],glazing,0,angle);
            for(const k of [a,angle,b])tube(m,point(k,floor+1.82,outer-.35),point(k,floor+3.66,outer-.35),.14,.14,iron,7);
            // Exterior service sills stand proud of the weather skin. A
            // vented air handler sits under every third passenger window.
            box(m,point(angle,floor+1.84,outer+.08),[w*.96,.17,.8],frame,0,angle);
            if((bay+level)%3===0){
              havenPanelBox(m,point(angle,floor+.84,outer+.27),[2.15,1.01,.89],frame,angle,2);
              for(let k=0;k<4;k++)box(m,point(angle,floor+.52+.21*k,outer+.74),[1.91,.066,.12],'#a69b82',0,angle);
            }
            if((bay+level)%5===1)box(m,point(angle,floor+.91,outer+.05),[w*.62,.29,.13],oxide,0,angle);
          }
          tube(m,point(a,floor,outer-1.1),point(a,floor+5.0,outer-1.1),.24,.22,frame,9);
          // Intact partitions stay upright. At a fracture, wall studs and the
          // ends of the cut services are visible beyond the furniture.
          const inner=radius-8.2;
          // Underfloor return, brass carrier and the balcony handrail cast
          // different silhouettes against an open room on the far deck.
          for(const [r,h,t,col] of [[inner,-.48,.22,frame],[inner-.68,-.66,.12,oxide],[inner-1.08,1.12,.095,'#a69676']]){
            tube(m,point(a,floor+h,r),point(b,floor+h,r),t,t,col,8);
          }
          for(const k of [a,angle])tube(m,point(k,floor,inner-1.08),point(k,floor+1.15,inner-1.08),.075,.064,frame,7);
          if(bay===start||bay===end){
            for(let j=0;j<4;j++){
              const r=inner+j*1.7;
              tube(m,point(angle,floor,r),point(angle+.025,floor+1.2+rand()*2.6,r+.22),.11,.08,frame,8);
            }
          }else{
            const cut=[point(a,floor,inner),point(a,floor,outer-.85),point(a,floor+4.7,outer-.85),point(a,floor+4.7,inner)];
            const first=m.p.length;
            havenPlate(m,cut,[.17*Math.cos(a),0,-.17*Math.sin(a)],'#797c70');
            mapSurfaceTriangles(m,first,m.p.length,(x,y,z,c)=>{
              if(c[1]<floor+.01||c[1]>floor+4.69)return null;
              const u=clamp((Math.hypot(x,z)-inner)/(outer-.85-inner),0,1);
              return [.256+.238*u,.01+.48*(1-(y-floor)/4.7)];
            });
          }
          if((bay+level)%3===1||bay===end||bay===start){
            const r=radius-4.7;
            if(kind==='quarters'&&serial!==2){
              for(const h of [.54,2.25]){
                box(m,point(angle,floor+h,r),[2.35,.18,1.08],frame,0,angle);
                box(m,point(angle,floor+h+.16,r),[2.18,.18,.92],'#898275',0,angle);
                box(m,point(angle+.030,floor+h+.29,r),[.53,.12,.72],'#baad90',0,angle);
                box(m,point(angle-.017,floor+h+.28,r),[.91,.105,.95],'#526a67',0,angle);
              }
              for(const k of [-.037,.037])tube(m,point(angle+k,floor,r+.55),point(angle+k,floor+2.5,r+.55),.07,.07,iron);
              box(m,point(angle,floor+.22,r+1.22),[1.66,.44,.69],frame,0,angle);
              for(let j=-2;j<=2;j++)tube(m,point(angle+j*.011,floor+.13,r+.86),point(angle+j*.011,floor+.38,r+.86),.036,.036,'#b3a78f',6);
            }else{
              box(m,point(angle,floor+1,r),[2.8,.14,1.12],'#afa68f',0,angle);
              tube(m,point(angle,floor,r),point(angle,floor+.94,r),.18,.14,frame);
              for(const side of [-1,1])box(m,point(angle,floor+.52,r+side*1.2),[2.12,.23,.46],oxide,0,angle);
            }
          }
        }
      }
      tube(m,[0,base-.8,0],[0,base+floors*5.1+1,0],4.8,4.8,frame,18);
      for(let f=0;f<=floors;f++){
        const y=base+f*5.1;ring(m,4.8,.28,y,24,oxide);
        tube(m,[-1,y,3.7],[-2.2,y+.4,8.3],.31,.21,iron,10);
        if(f===floors)continue;
        box(m,[0,y+1.75,4.72],[2.78,3.5,.48],frame);
        for(const side of [-1,1]){
          havenPanelBox(m,[side*.63,y+1.54,5.02],[1.16,3.01,.14],siding,0,side>0?3:1);
          box(m,[side*.63,y+2.23,5.1],[.34,.52,.046],glazing);
          tube(m,[side*3.85,y,3.2],[side*3.85,y+5.1,3.2],.20,.20,oxide,10);
        }
        havenPanelBox(m,[1.64,y+1.38,4.85],[.47,.87,.24],oxide,0,0);
      }
    }else if(kind==='tanks'){
      for(const x of [-8.6,8.6])for(const z of [-8.6,8.6]){
        const stages=[[-17,2.8],[-16,5.1],[-13.2,7],[-10.2,7.7],[10.4,7.7],[13.4,6.95],[16,4.8],[16.9,2.7]];
        for(let k=1;k<stages.length;k++){
          const [y0,r0]=stages[k-1],[y1,r1]=stages[k];tube(m,[x,y0,z],[x,y1,z],r0,r1,siding,24);
        }
        for(const y of [-10,-2,9.8])tube(m,[x,y,z],[x,y+.41,z],7.82,7.82,frame,24);
        tube(m,[x,-16,z],[x,-19,z],1,.85,iron,12);tube(m,[x,-19,z],[0,-19,z],.90,.90,oxide,12);
        for(const s of [-1,1])tube(m,[x+s*5.5,-10,z+5],[x+s*6.5,-19.5,z+6.1],.47,.57,frame,9);
      }
      tube(m,[0,-19,-12],[0,-19,14],1.35,1.24,frame,16);
    }else{
      const junction=kind==='junction',long=kind==='span',lift=kind==='lift',radiator=kind==='radiator';
      const length=long?91:junction?56:lift?49:35,width=long?12:junction?9:lift?16:12;
      const spans=junction?[0,Math.PI/2]:[0];
      for(const angle of spans){
        const at=(x,y,z)=>[x*Math.cos(angle)+z*Math.sin(angle),y,z*Math.cos(angle)-x*Math.sin(angle)];
        for(const side of [-1,1]){
          for(const y of [-2,3.5])tube(m,at(side*width/2,y,-length/2),at(side*width/2,y,length/2),.54,.41,frame,8);
          const count=long?14:9;
          for(let i=0;i<count;i++){
            const z=-length/2+i*length/count,dz=length/count;
            tube(m,at(side*width/2,-2,z),at(side*width/2,3.5,z+dz),.23,.22,oxide,8);
            tube(m,at(side*width/2,3.5,z),at(side*width/2,-2,z),.21,.19,frame,7);
            if(side>0)continue;
            tube(m,at(-width/2,-2,z),at(width/2,-2,z),.34,.34,iron,9);
            if(i>count-2||i%5===2)continue;
            const top=radiator?2.7:-1.56;
            const face=[at(-width*.49,top,z),at(width*.49,top+.16,z+.16),at(width*.48,top+(i===count-3?1.2:.19),z+dz-.15),at(-width*.47,top+.07,z+dz-.13)];
            havenPlate(m,face,[0,-.19,0],i%4?siding:oxide);
            if(radiator||kind==='shutter')for(let j=1;j<=4;j++){
              const zz=z+j*dz/5;tube(m,at(-width*.46,top+.27,zz),at(width*.46,top+.34,zz),.17,.17,frame,8);
            }
          }
        }
        if(lift||kind==='shutter')for(const x of [-width*.35,width*.35]){
          tube(m,at(x,-.62,-length*.49),at(x+.61,-.3,length*.45),.42,.34,'#a59f8d',14);
          tube(m,at(x,.42,-length*.40),at(x,.42,-length*.30),.98,.98,iron,18);
        }
        if(lift){
          // One end of the car has jumped its track. The drums, load deck
          // and lower roller axles are part of the car that stayed behind.
          const skew=.071;
          box(m,[.64,-.12,-3.2],[11.1,.69,9.8],iron,0,skew);
          for(let k=0;k<8;k++)box(m,[.64+(k-3.5)*1.29,.29,-3.2-(k-3.5)*.09],[1.20,.16,9.56],k%3?siding:oxide,0,skew);
          for(const z of [-6.8,.3])for(const side of [-1,1]){
            tube(m,[side*4.3,-.55,z],[side*5.98,-.55,z],.59,.55,frame,18);
            tube(m,[side*5.68,-.55,z],[side*5.97,-.55,z],.72,.72,oxide,18);
            tube(m,[side*5.23,.19,z],[side*5.29,1.73,z+.09],.13,.12,frame,8);
          }
          for(const s of [-1,1]){
            tube(m,[s*5.29,1.73,-6.71],[s*5.29,1.73,.39],.13,.13,frame,8);
            tube(m,[s*3,1.04,-9.4],[s*3,1.04,-11.2],1.01,1.01,iron,20);
            for(let k=0;k<8;k++)tube(m,[s*3,1.04,-9.4-k*.23],[s*3,1.04,-9.46-k*.23],1.08,1.08,'#99866e',14);
          }
        }else if(kind==='shutter'){
          // Independent folded leaves, hinge barrels and handwheel spokes.
          const end=serial===12?-1:1;
          for(let k=0;k<3;k++){
            const z=end*(length*.3-k*2.3),y=1.14+k*.54;
            const panel=[[-5.55,y,z],[5.55,y,z],[5.38,y+1.3,z-end*2.14],[-5.60,y+1.36,z-end*2.14]];
            havenPlate(m,panel,[0,-.21,0],k===1?'#b19765':siding);
            for(const side of [-1,1])tube(m,[side*3.45,y-.12,z],[side*5.49,y-.12,z],.34,.34,frame,14);
          }
          for(const side of [-1,1]){
            const cx=side*4.15,cy=.62,cz=-end*length*.45;
            tube(m,[cx,cy,cz-.81],[cx,cy,cz+.81],.29,.29,oxide,12);
            const hub=[cx,cy,cz+end*.76];
            for(let k=0;k<12;k++){
              const p=a=>[cx+1.02*Math.cos(a),cy+1.02*Math.sin(a),hub[2]];
              const rim=p(k*TAU/12);
              tube(m,rim,p((k+1)*TAU/12),.12,.12,frame,8);
              if(k%3===0)tube(m,hub,rim,.094,.094,oxide,8);
            }
          }
        }else if(radiator){
          for(const side of [-1,1]){
            const x=side*5.17;
            tube(m,[x,2.79,-17],[x,2.79,16],.49,.49,oxide,14);
            for(let j=0;j<5;j++){
              const z=-13+j*5.45;
              tube(m,[x,2.88,z],[x*.83,4.1,z+.42],.17,.17,frame,10);
              tube(m,[x*.83,4.1,z+.42],[x*.70,4.25,z+2.74],.17,.12,frame,10);
            }
          }
        }else{
          // The glazed concourse lost its roof. Five bent window ribs,
          // broken mullions and a few glazed corners survive on the span.
          for(let k=0;k<5;k++){
            const z=length*(k-2)*.19;
            for(const side of [-1,1]){
              const x=side*width*.5,y=4.2+rand()*2.1;
              const top=at(x-side*(1+rand()*1.1),y,z+rand()*.9);
              tube(m,at(x,3.4,z),top,.24,.14,frame,8);
              if((k+(side>0?1:0))%3===1){
                const shard=[at(x,2.7,z),at(x,2.7,z+1.7),at(x-.27*side,3.6,z+.76),at(x-.51*side,4.26,z+.15)];
                havenPlate(m,shard,at(-.08*side,0,0),'#536066');
              }
            }
          }
        }
      }
    }
    return m;
  }
  function alboradaScrap(seed){
    const m=mesh(),rand=grow(718312+seed*5147),iron='#6d736d',rust='#846f58';
    const length=.62+rand()*.28,width=.26+rand()*.31;
    if(seed%3===0){
      // A split pressure rib, cut short at both ends.
      const sweep=1.4+rand()*2.1;
      for(let i=0;i<12;i++){
        const a=sweep*i/12,b=sweep*(i+1)/12;
        const A=[.72*Math.cos(a),.72*Math.sin(a),0],B=[.72*Math.cos(b),.72*Math.sin(b),0];
        tube(m,A,B,.069,.069,iron,7);
        if(i%3===0)tube(m,A,add(A,[0,0,width]),.025,.019,rust,6);
      }
    }else if(seed%3===1){
      const twist=(rand()-.5)*.46;
      // The upper skin faces up and the oxidised underside down: Canvas culls
      // by these normals. Both sheets fold along the same diagonal, so the
      // underside stays beneath the skin instead of cutting through it.
      quad(m,[-width,0,-length],[-width-.08,.05,length],[width,.07,length],[width,twist,-length],iron);
      quad(m,[-width,-.02,-length],[width,twist-.02,-length],[width,.05,length],[-width,.03,length],rust);
      for(let k=0;k<4;k++)box(m,[0,.035,-length*.75+k*.40],[width*1.8,.045,.042],rust);
    }else{
      for(const x of [-width,width]){
        tube(m,[x,0,-length],[x,.12,length],.054,.047,iron,8);
        tube(m,[x,0,-length],[-x,.07,.1],.022,.021,rust,6);
      }
      tube(m,[-width,.12,length],[width,.12,length],.060,.060,iron,8);
    }
    return m;
  }
  function alboradaHull(){
    const m=mesh(),rand=grow(14581),sections=28,step=TAU/sections;
    const iron='#617071',oxide='#596365',frame='#798484',soot='#303b40';
    // Ring frames carry the hull around an unobstructed engine gallery. Each
    // plate has an inside face so a pilot can read the structure from within.
    const stations=[[-535,48,48],[-506,55,53],[-466,50,45],[-410,47,43],[-343,74,55],
      [-277,90,63],[-206,102,69],[-131,99,72],[-55,105,72],[20,105,72],[96,99,70],
      [177,94,65],[246,82,57],[311,69,48],[378,54,38],[437,34,29],[491,15,18]];
    const curve=(s,a,inset=0)=>[Math.cos(a)*(s[1]-inset),Math.sin(a)*(s[2]-inset),s[0]];
    for(let j=0;j<stations.length-1;j++){
      const s=stations[j],t=stations[j+1];
      for(let i=0;i<sections;i++){
        const a=i*step,b=a+step,gap=(i<4||i>sections-4)&&j>=6&&j<=10;
        if(gap)continue;
        const torn=j>4&&j<13&&(i+j*3)%17===0;
        const A=curve(s,a),B=curve(s,b),C=curve(t,b),D=curve(t,a);
        const finish=shade(j<4?soot:iron,.76+rand()*.39);
        if(torn){tri(m,A,B,D,finish);tri(m,curve(s,a,2),curve(t,a,2),curve(s,b,2),oxide)}
        else{
          quad(m,A,B,C,D,finish);
          quad(m,curve(s,a,2),curve(t,a,2),curve(t,b,2),curve(s,b,2),shade(oxide,.7+rand()*.19));
        }
        if(i%4===0||j<4&&i%2===0)tube(m,curve(s,a,1),curve(t,a,1),1.8,1.8,frame,7);
        if(j>4&&j<13&&i%4===1){
          tube(m,curve(s,b,4),curve(t,a,4),1.1,1.1,soot,6);
          const p=midway(A,C);box(m,p,[3.2,3.2,16],oxide);
        }
      }
    }
    for(let j=0;j<stations.length;j++){
      const s=stations[j];
      for(let i=0;i<sections;i++){
        if(j>=7&&j<=10&&(i<3||i>sections-3))continue;
        tube(m,curve(s,i*step,3),curve(s,(i+1)*step,3),j<4?3.4:2.6,j<4?3.4:2.6,j<4?oxide:frame,7);
      }
    }
    // Two side drive bells flank the main opening. All three have hollow throats.
    for(const side of [-1,1]){
      const cx=side*69;
      for(let i=0;i<20;i++){
        const a=i*TAU/20,b=(i+1)*TAU/20;
        const bell=(z,r,angle)=>[cx+Math.cos(angle)*r,-14+Math.sin(angle)*r,z];
        quad(m,bell(-452,28,a),bell(-452,28,b),bell(-391,16,b),bell(-391,16,a),shade(oxide,.8+rand()*.24));
        quad(m,bell(-452,26,a),bell(-391,14,a),bell(-391,14,b),bell(-452,26,b),soot);
        tube(m,bell(-452,27,a),bell(-452,27,b),1.8,1.8,frame,6);
        if(i%4===0)tube(m,bell(-436,23,a),bell(-348,18,a),2.8,2,iron,8);
      }
      box(m,[cx,-14,-355],[44,50,64],iron);
      // Stripped heat exchangers project beyond the armor on the unbroken bow.
      for(let bank=0;bank<3;bank++){
        const z=119+bank*81,x=side*(106-bank*11);
        box(m,[x,1,z],[35,4,58],soot);
        for(let k=0;k<10;k++)box(m,[x,3,z-24+k*5.2],[34,3.6,1.3],iron);
        for(const end of [-1,1])tube(m,[x-side*26,2,z+end*23],[x+side*15,2,z+end*23],1.9,1.9,frame,8);
      }
    }
    // Sleep berths are human-sized. Repeated service bays give the pilot a
    // scale reference between the engine mouth and the torn starboard plating.
    for(let deck=0;deck<3;deck++)for(let bay=0;bay<28;bay++){
      const x=-68+deck*4,y=-21+deck*14,z=-202+bay*12;
      box(m,[x,y,z],[15,1.7,11.3],iron);
      box(m,[x-1,y+3,z],[8,3.8,6.5],shade(oxide,.85+rand()*.27));
      const open=(bay+deck*3)%7===0;
      box(m,[x+3.15,y+3.35,z],[.44,2.1,5.2],soot);
      box(m,[x+3.46,y+3.8,z+(open?1.7:0)],[.3,1.18,open?1.4:4.2],open?iron:'#839b9a');
      box(m,[x+3.5,y+2.65,z-1.8],[.32,.45,.85],'#c8ad7d');
      if(bay%4===0)box(m,[x+5.8,y+.99,z],[1.2,.33,6.3],'#a59672');
      if(bay%4===0)tube(m,[x+6,y,z],[x+6,y+12,z],.9,.9,frame,6);
    }
    // Collapsed navigation blister at the prow. The forward end is sealed.
    box(m,[0,35,337],[43,19,104],iron);
    for(let i=0;i<11;i++)box(m,[0,46,295+i*8],[39-i*.6,2.4,2],soot);
    cap(m,Array.from({length:sections},(_,i)=>curve(stations.at(-1),i*step)),iron,0,[0,0,474]);
    return m;
  }
  function lanternWorks(){
    const m=mesh(),shell='#697379',rib='#9a9c94',iron='#323d49',slate='#475763',rim='#a89675';
    const copper='#b8774c',brass='#dfa548',glass='#ffc67a',wear=grow(718);
    m.canvasDepth=m.canvasAssembly=m.canvasLitHull=true;m.canvasTileScale=.042;
    const beam=(a,b,r,color=iron,end=r)=>tube(m,a,b,r,end,color,4,0,Math.PI/4);
    const pipe=(a,b,r,color=copper)=>tube(m,a,b,r,r,color,7);
    // Bevel the corners of the pressure shells. The light alloy seam is a
    // separate shoulder on the front so it holds its shape seen obliquely.
    function cabin(x,y,z,w,h,d,color){
      const cut=Math.min(w,h)*.14;
      const profile=(depth,inset)=>{
        const a=w/2-inset,b=h/2-inset;
        return [[cut-a,-b],[a-cut,-b],[a,cut-b],[a,b-cut],[a-cut,b],[cut-a,b],[-a,b-cut],[-a,cut-b]]
          .map(([u,v])=>[x+u,y+v,z+depth]);
      };
      const front=profile(-d/2,.34),shoulder=profile(.45-d/2,0),back=profile(d/2,0);
      join(m,front,shoulder,rib);join(m,shoulder,back,color);
      cap(m,front,color,0,[x,y,z]);cap(m,back,slate,0,[x,y,z]);
    }
    function windows(x,y,z,count,step){
      box(m,[x,y,z],[step*count+.55,2.4,.52],iron);
      for(let i=0;i<count;i++){
        const pane=x+step*(i-(count-1)/2),on=wear()>.18;
        box(m,[pane,y,z-.29],[step*.81,1.48,.15],on?shade(glass,.74+wear()*.26):'#628396',on?.78:.06);
      }
      box(m,[x,y+1.23,z-.31],[step*count+.6,.25,1.18],rim);
    }
    function guard(x,y,z,width,count){
      beam([x,y+1.9,z],[x+width,y+1.9,z],.16,rim);
      for(let i=0;i<=count;i++){
        const at=x+width*i/count;beam([at,y,z],[at,y+1.9,z],.14,brass);
      }
    }
    // Keep the central passage empty back to the gallery pressure door.
    // The two transfer trunks straddle it and are joined behind the door.
    cabin(0,-2,-118,59,15,13,slate);
    cabin(-10,-4.5,-89,88,15,50,iron);
    for(const side of [-1,1]){
      const x=side*28;
      pipe([x,0,-62],[x,0,-137],7.7,shell);
      for(let z=-143;z<=-77;z+=11)tube(m,[x,0,z],[x,0,z+1.25],8.35,8.35,slate,12);
      cabin(x,0,-136,16,16,17,iron);
      windows(x,1.3,-144.6,3,2.9);
      box(m,[x,5,-145],[3.4,1.1,1.7],slate);
      box(m,[x,4.9,-145.9],[2.8,.7,.32],glass,.96);
      box(m,[x,-4.5,-144.7],[8,3,.52],slate);
      for(let i=0;i<4;i++)box(m,[x,-5.55+.7*i,-145.05],[7,.24,.46],rib);
      // Stepped ice-processing galleries. The first starboard roof carries
      // the traffic desk and its vents at x=42 and x=48.
      for(let j=0;j<3;j++){
        const cx=side*(43+j*17),z=-108+j*12,color=j===1?slate:shell;
        cabin(cx,-3,z,18,18,30,color);
        windows(cx,1.5,z-15.1,4,3);
        box(m,[cx,-3,z-15.3],[3,1.1,1.8],iron);
        box(m,[cx,-3.23,z-16.3],[2.3,.7,.32],glass,.95);
        for(const d of [-1,1])box(m,[cx+d*7.76,-2,z-15.06],[.95,15,.72],slate);
        box(m,[cx,-8.7,z-15.1],[12,1.6,.7],iron);
        for(let i=-2;i<=2;i++)box(m,[cx+i*2.1,-8.7,z-15.5],[1.32,.48,.25],i===j?rib:brass);
        // Each gallery bears on a pair of raking piles socketed in the ice.
        for(const d of [-1,1]){
          const a=[cx+d*6,-9,z-11],b=[cx+d*6,-44,z+34];
          beam(a,b,1.32,slate,2.45);beam([cx+d*6,-9,z+9],[cx+d*6,-26.5,z+11.5],.93,rib);
        }
        box(m,[cx,6.25,z],[17,.84,30],iron);
        if(j||side>0){
          const cy=j?10.3:9;
          box(m,[cx,6.75,z],[6.8,1.15,17],slate);
          tube(m,[cx,cy,z-10],[cx,cy,z+12],3.8,3.8,copper,12);
          tube(m,[cx,cy,z-11],[cx,cy,z-10],2.6,3.75,rim,10);
          tube(m,[cx,cy,z-11.55],[cx,cy,z-11],1.78,1.78,iron,10);
          pipe([cx,cy,z-11.9],[cx,cy,z-11.5],1,rib);
          for(const d of [-1,1])tube(m,[cx,cy,z+d*7],[cx,cy,z+d*7+.95],4.04,4.04,iron,10);
          pipe([cx+side*5,6,z-10],[cx+side*5,6,z+10],.9,rib);
          guard(cx-7,6.5,z-14,14,4);
        }
        if(side>0&&!j){
          for(const [vx,vz] of [[42,-122],[48,-118]])pipe([vx,6,vz],[vx,8,vz],1.15,iron);
        }
      }
    }
    // Ore separators on a load-bearing trestle over the working face.
    box(m,[-12,23,-88],[90,5,22],slate);
    for(const z of [-99,-78])box(m,[-12,24.9,z],[91,1.3,1.8],rib);
    for(let i=0;i<4;i++){
      const x=-42+i*20;
      tube(m,[x,25,-88],[x,28,-88],5.6,7,shell,12);
      tube(m,[x,28,-88],[x,47,-88],7,7,i%2?shell:rib,12);
      tube(m,[x,47,-88],[x,51,-88],7,2.6,rim,12);
      for(const y of [30,44])tube(m,[x,y,-88],[x,y+1.1,-88],7.28,7.28,slate,12);
      pipe([x,49,-88],[x,54,-88],2,iron);
      if(i===2||i===3){
        tube(m,[x,50,-88],[x,56,-88],2.85,2.85,slate,12);
        tube(m,[x,55,-88],[x,56.25,-88],3.22,3.22,rim,12);
        tube(m,[x,56.25,-88],[x,56.35,-88],2.58,2.58,iron,12);
      }
      pipe([x,54,-88],[x,54,-82],1.18,copper);
      pipe([x,8,-109],[x,20.6,-93],1.35,copper);
      pipe([x,8,-109],[x,1,-109],1.35,copper);
      box(m,[x,37,-94.95],[3.6,7,.52],slate);
      for(let b=0;b<=i;b++)box(m,[x,35+b*1.48,-95.3],[2.3,.66,.28],brass);
    }
    pipe([-43,54,-82],[19,54,-82],1.46,copper);
    guard(-56,25.5,-98.5,88,13);
    // A cable tray on the gallery takes two slack feeder lines from
    // the headframe, clear of the bins and of the running ropes.
    for(const x of [41,68]){
      beam([x,5,-104],[x,28,-104],.95,slate);
      box(m,[x,28,-104],[1.4,1.3,1.4],glass,.96);
      beam([x,17,-104],[x,24,-110],.59,rim);
    }
    box(m,[54.5,24,-106],[29,2,9],slate);
    guard(41,25,-110,27,7);
    for(const y of [58,61]){
      const cable=j=>{
        const f=j/14;
        return [-36+77*f,y+(24-y)*f-36*f*(1-f),-111+7*f];
      };
      for(let j=0;j<14;j++)beam(cable(j),cable(j+1),.26,iron);
    }
    for(const x of [-48,-15,23])for(const z of [-96,-81]){
      beam([x,23,z],[x,-12,z+14],1.82,slate,2.7);
      beam([x,2,z+8],[x+9,22,z],.93,rim);
    }
    // Climbing cage in front of the headframe. Its rails sit on the
    // outriggers, clear of the rear side of the running rope at z=-124.
    for(const x of [-50,-36]){
      for(const z of [-128,-111]){
        beam([x,1,z],[x,99,z],1.75,shell,1.24);
        box(m,[x,5,z],[4.6,4.8,4.6],iron);
      }
      beam([x,2,-135],[x,92,-135],.66,rib);
      for(let i=0;i<7;i++){
        const y=7+i*12;
        beam([x,y,-128],[x,y+12,-111],.79,slate);
        beam([x,y,-111],[x,y+12,-128],.68,iron);
        beam([x,y,-135],[x,y,-111],.86,rim);
        box(m,[x,y,-128],[2.9,2.5,3.1],iron);
      }
    }
    for(const z of [-128,-111])for(let i=0;i<7;i++){
      const y=7+i*12,left=i%2?-50:-36,right=i%2?-36:-50;
      beam([left,y,z],[right,y+12,z],1.01,z===-128?copper:rib);
      beam([-50,y,z],[-36,y,z],.78,slate);
    }
    // An enclosed return drive sits below the lowest cage position.
    cabin(-43,0,-129,19,10,24,iron);
    box(m,[-43,5.1,-134],[17,.8,12],rim);
    for(const x of [-47.5,-38.5]){
      pipe([x,3,-136],[x,99,-136],.24,rib);
      pipe([x,3,-124],[x,99,-124],.24,rib);
    }
    // Both cable grooves turn on a shared axle, tangential to the four
    // vertical runs. The front of the lift is open below the bridge.
    box(m,[-43,91,-112],[20,3,19],slate);
    cabin(-43,96,-111,18,8,16,shell);
    windows(-43,96,-119.1,5,2.5);
    for(const x of [-51,-35]){
      beam([x,89,-112],[x,99,-130],1.25,brass);
      pipe([x,97,-130],[x,101,-130],1.9,iron);
      pipe([x,97,-111],[x,110,-111],.48,rim);
      pipe([x,110,-111],[x,111.2,-111],.72,glass);
    }
    pipe([-52,99,-130],[-34,99,-130],1,rib);
    const wheel=m.headSheave=mesh();
    for(const x of [-1.02,1.02]){
      const section=a=>[[x-.24,5.32],[x-.24,6.35],[x+.24,6.35],[x+.24,5.32]].map(([u,r])=>[u,r*Math.cos(a),r*Math.sin(a)]);
      for(let i=0;i<20;i++)join(wheel,section(i*TAU/20),section((i+1)*TAU/20),i%5?iron:brass);
    }
    tube(wheel,[-1.55,0,0],[1.55,0,0],1.55,1.55,copper,12);
    for(let i=0;i<8;i++){
      const a=TAU*i/8;
      tube(wheel,[0,0,0],[0,5.75*Math.cos(a),5.75*Math.sin(a)],.6,.42,rim,5);
    }
    // Braided crown of the running line, seated between the two flanges.
    for(const x of [-47.5,-38.5]){
      const at=j=>[x,99+6*Math.sin(j*Math.PI/14),-130-6*Math.cos(j*Math.PI/14)];
      for(let i=0;i<14;i++)beam(at(i),at(i+1),.26,rib);
    }
    pipe([-43,99,-130],[-43,97,-134],1.44,iron);
    tube(m,[-43,97,-133],[-43,97,-136],2.85,2.7,brass,16);
    tube(m,[-43,97,-136],[-43,97,-136.7],2.94,2.94,iron,16);
    box(m,[-43,99.8,-136],[5.6,.65,4.4],slate);
    for(const lit of [false,true]){
      const lens=m[lit?'lampOn':'lampOff']=mesh();
      tube(lens,[0,0,0],[0,0,-.52],2.4,2.1,lit?'#36ffa5':'#19433f',20,lit?1.12:0);
      tube(lens,[0,0,-.5],[0,0,-.73],2.12,1.42,lit?'#81ffb3':'#2b605a',20,lit?1.44:.05);
    }
    return m;
  }
  function lanternOreLift(){
    const m=mesh(),shell='#49515a',ochre='#cd8b3e',liner='#2d353e';
    m.canvasDepth=m.canvasLitHull=true;m.canvasTileScale=.042;
    // Clamp shoes slide around the two ropes. End rollers meet the guide
    // rails at x=±7 without running through their centres.
    box(m,[0,-3.5,0],[12.2,1,8],liner);
    box(m,[0,-.35,0],[11.7,5.5,7.6],shell);
    box(m,[0,2.4,0],[12.3,.8,8],ochre);
    for(const dir of [-1,1]){
      const x=4.5*dir;
      tube(m,[x,-4.15,0],[x,4.7,0],.66,.66,titanium,8);
      for(const y of [-3.2,2.8]){
        tube(m,[x,y,0],[x,y+.96,0],1.04,1.04,ochre,8);
        tube(m,[x+dir*1.38,y,1],[dir*6.534,y,1],.67,.67,steel,8);
      }
      box(m,[x,-.1,-3.93],[.68,6,.4],ochre);
      tube(m,[x,2.8,0],[dir*1.2,4.2,0],.44,.44,steel,5);
      for(let i=0;i<3;i++)box(m,[dir*(i*1.23+.76),-.3,-3.86],[.97,4.7,.27],liner);
      box(m,[dir*4.5,3.12,-3.5],[1.08,.67,.65],amber,.83);
    }
    box(m,[0,4.17,0],[9.6,.76,1.2],titanium);
    return m;
  }
  // Offset the mine along its own radial lines. Two hard beds intersect
  // the weathered outer skin. Their offsets die out at the surveyed lip
  // and converge to a single vertex on the far pole.
  function amberOutcrop(point,lat){
    const [x,y,z]=point;
    const bed=.45*x+y+.17*z+5*Math.sin(.055*x+.021*z);
    const ridge=1-Math.abs(Math.sin(.069*bed+.54*Math.sin(.058*z)));
    const crosscut=Math.abs(Math.cos(.058*x-.074*z+.019*y));
    const chip=Math.abs(Math.sin(.19*x+.14*y+.18*z));
    const relief=(.058*(ridge-.47)+.042*(crosscut-.63)+.027*(chip-.65))*
     Math.min(1,4*Math.max(0,lat-.32));
    const length=Math.hypot(...point);
    const p=scale(point,Math.min(241/length,1+relief));
    // The stepped receiving halls sit in a real excavation. Leave room
    // above their roofs for the cranes and beacons. Fade the return wall
    // back into the untouched rock outside the last pair of antennas.
    const east=Math.abs(p[0]),deck=.35*east-10;
    const width=Math.min((east-21)/9,(121-east)/20);
    const cut=Math.min(1,width,(p[1]-deck+20)/10,(deck+41-p[1])/12);
    if(cut>0&&p[2]<-105){
      const limit=-175+.49*east+2.6*ridge;
      if(p[2]<limit)p[2]+=(limit-p[2])*cut;
    }
    return p;
  }
  // Slabs shear past one another along the same sloping plane exposed in
  // the shop cut. Keep the first course fixed to the surveyed tunnel rim.
  function badlandsOutcrop(point,lat){
    const [x,y,z]=point;
    const bedding=y-.50*x+.22*z+5.2*Math.sin(.054*x+.028*z);
    const layer=Math.sin(.115*bedding+.27*Math.sin(.12*z));
    const edge=Math.abs(Math.sin(.079*x+.037*y+.041*z));
    const cleft=Math.abs(Math.sin(.15*x-.06*y-.16*z));
    const relief=.062*layer/Math.sqrt(.09+layer*layer)+.071*(edge-.6)+.044*(cleft-.6);
    const taper=Math.min(1,4*Math.max(0,lat-.32));
    const p=scale(point,Math.min(246/Math.hypot(...point),1+.58*taper*relief));
    // Set back the face behind the service walks and the cargo shutter.
    if(p[2]<-70){
      const width=Math.min((Math.abs(p[0])-20)/18,(86-Math.abs(p[0]))/16);
      const cut=Math.min(1,width,(p[1]+24)/12,(52-p[1])/17);
      if(cut>0)p[2]+=Math.max(0,-136+5*edge-p[2])*cut;
    }
    return p;
  }
  function spireRock(amber=false,badlands=false){
    const m=mesh(),layers=[],segments=badlands?136:amber?102:68,rings=badlands?66:amber?49:33;
    // The first latitude is the lip of an excavation. The inner surface folds
    // back into the asteroid so the approach and the view from the pad are open.
    for(let j=0;j<=rings;j++){
      const section=[],lat=.32+(Math.PI-.32)*j/rings;
      for(let i=0;i<segments;i++){
        const a=TAU*i/segments,band=Math.sin(lat);
        const fault=.095*Math.sin(3*a+lat*6)+.063*Math.cos(7*a-lat*4)+.028*Math.sin(13*a+lat*11);
        const crease=.029*Math.sin(11*a+1.4*Math.sin(3*a)-lat*7)*Math.sin(9*lat+a*2);
        const d=band*(1+fault+crease),z=-168*Math.cos(lat)+(6*Math.sin(5*a+lat)+2*Math.sin(13*a+lat*7))*band;
        // Preserve the surveyed landing cut while the rest of Amber Rest follows
        // a separate, tilted seam in a broader block of ironstone.
        const seam=amber?Math.sin(lat-.32)*(.14*Math.cos(a*2+lat*3)+.09*Math.sin(a*4-lat*2)):0;
        const ridge=badlands?Math.sin(lat-.32):0;
        const point=[175*Math.cos(a)*d*(1+seam+.24*ridge)+12*band-31*ridge,130*Math.sin(a)*d*(1-seam*.38-.21*ridge)+7*band+24*ridge,z+(amber?18*Math.sin(lat-.32)*Math.cos(a):0)+ridge*15*Math.cos(a*3)*Math.min(1,3*band)];
        section.push(badlands?j===rings?[-10,8,168]:badlandsOutcrop(point,lat):
          !amber?point:j===rings?[0,0,168]:amberOutcrop(point,lat));
      }
      layers.push(section);
    }
    for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){
      const k=(i+1)%segments;
      if(badlands&&j===rings-1)tri(m,layers[j][i],layers[j][k],layers[j+1][i],'#ad9d9f',0,[0,0,0]);
      else quad(m,layers[j][i],layers[j][k],layers[j+1][k],layers[j+1][i],'#ad9d9f',0,[0,0,0]);
    }
    const inner=layers[0].map(([x,y])=>[x*.83,y*.83,-86]);
    const cutStart=m.p.length;
    // Continue the same bedding through the quarry. Preserve both surveyed
    // rims and wind each wall toward the open shaft, even at the overhang.
    const random=grow(amber?17368:badlands?5279:2965),drift=amber?0:badlands?1.2:3.7;
    let rim=layers[0];
    for(let j=1;j<=12;j++){
      const t=j/12;
      const next=j===12?inner:layers[0].map((p,i)=>{
        const a=TAU*i/segments+drift,rough=Math.sin(Math.PI*t);
        const cut=.036*Math.cos(a*6+j*.83)+.026*Math.sin(a*11-j)+.045*(random()-.5);
        const [x,y,z]=add(scale(p,1-t),scale(inner[i],t));
        return [x*(1+cut*rough),y*(1+cut*rough),z+rough*(1.8*Math.cos(4*a+j*.6)+random()-.5)];
      });
      for(let i=0;i<segments;i++){
        const k=(i+1)%segments,[x,y,z]=midway(rim[i],next[k]);
        quad(m,rim[i],next[i],next[k],rim[k],'#ad9d9f',0,[2*x,2*y,z]);
      }
      rim=next;
    }
    // Keep the surveyed backstop but carry the stone through the reveal.
    for(let i=0;i<segments;i++)tri(m,inner[i],inner[(i+1)%segments],[0,0,-85],'#ad9d9f',0,[0,0,-70]);
    const sums=new Map(),vertices=[];
    for(let i=0;i<m.p.length;i+=3){
      const key=m.p.slice(i,i+3).join(',');
      sums.set(key,add(sums.get(key)||[0,0,0],m.n.slice(i,i+3)));vertices.push(key);
    }
    for(let i=0;i<vertices.length;i++){
      const j=i*3,[x,y,z]=m.p.slice(j,j+3);
      const n=unit(add(unit(sums.get(vertices[i])),scale(m.n.slice(j,j+3),badlands?1.64:amber?1.12:.24)));
      const bed=.049*y+.023*x+.018*z+1.2*Math.sin(.034*x-.018*z);
      const vein=Math.max(0,Math.cos(2.4*bed))**7,iron=.5+.5*Math.sin(bed+.8);
      const color=shade(badlands?[.32+.16*iron+.20*vein,.29+.13*iron+.15*vein,.28+.10*iron+.11*vein]:amber?[.41+.14*iron+.24*vein,.41+.10*iron+.12*vein,.43+.085*iron+.04*vein]:[.67+.11*iron+.12*vein,.64+.10*vein,.69-.07*iron+.10*vein],.87+.10*Math.sin(bed));
      const light=j<cutStart?1:1-.55*Math.max(0,Math.min(1,(z+157)/71));
      for(let k=0;k<3;k++){m.n[j+k]=n[k];m.c[j+k]=color[k]*light}
    }
    {
      if(badlands)m.badlandsStone=true;
      else if(amber)m.amberStone=true;
      else m.spireStone=true;
      m.canvasAssembly=m.canvasDepth=m.canvasLitHull=true;
      m.surfaceAtlas=badlands?'art/badlands-slate.webp':amber?'art/amber-ironstone.webp':'art/spire-mineral.webp';
      m.uv=[];
      // Canvas uses a dominant-plane projection. WebGL blends those same
      // three planes across the edge of the quarry instead of pulling a
      // single front elevation along the entire depth of the cut.
      for(let i=0;i<m.p.length;i+=9){
        const x=Math.abs(m.n[i]),y=Math.abs(m.n[i+1]),z=Math.abs(m.n[i+2]);
        const axis=z>=x&&z>=y?2:x>=y?0:1;
        const inner=i>=cutStart;
        for(let j=i;j<i+9;j+=3){
          const a=m.p[j],b=-m.p[j+1],c=m.p[j+2]+(inner?113:0);
          const span=badlands?(inner?158:498):inner?165:482;
          m.uv.push(.5+(axis===0?c:a)/span,.5+(axis===1?c:b)/span);
        }
      }
    }
    return m;
  }
  function fitBadlandsWalks(m){
    const steel='#485057',iron='#35383c',bronze='#967452',brass='#d89641',black='#1e232a';
    const random=grow(59683);
    const beam=(a,b,r,c=steel)=>tube(m,a,b,r,r,c,4,0,Math.PI/4);
    function rail(a,b){
      const n=Math.ceil(Math.hypot(...sub(a,b))/3.6);
      for(let i=0;i<=n;i++){
        const p=add(a,scale(sub(b,a),i/n));
        box(m,add(p,[0,.57,0]),[.1,1.14,.1],bronze);
      }
      for(const y of [.52,1.12])beam(add(a,[0,y,0]),add(b,[0,y,0]),.081,brass);
    }
    function flood(x,y,z){
      box(m,[x,y,z],[2.5,.6,.88],iron);
      box(m,[x,y-.18,z-.53],[2.14,.34,.22],'#ffab45',1.85);
    }
    // Short spans project out of the wall, their heels bedded in stone.
    function gallery(a,b,y,z){
      const w=Math.abs(b-a);
      box(m,[(a+b)/2,y-.38,z+1.4],[w,.76,3.6],iron);
      box(m,[(a+b)/2,y-.08,z],[w,.16,.38],bronze);
      rail([a,y,z],[b,y,z]);
      const count=Math.ceil(w/6);
      for(let i=0;i<=count;i++){
        const x=a+(b-a)*i/count;
        beam([x,y-.64,z],[x,y-4,z+4],.33);
        box(m,[x,y-2.2,z+3.8],[.66,4.4,1.2],steel);
      }
    }
    for(const side of [-1,1]){
      // Each beacon is bolted to the top of a triangulated approach rail.
      const x=side*33;
      rail([x+side*1.24,-10.9,-219],[x+side*1.24,-10.9,-141]);
      for(const h of [-14.6,-11.2])box(m,[x,h,-165],[2.5,.44,111],iron);
      for(const dx of [-.96,.96])for(let i=0;i<18;i++){
        const z=-219+i*6;
        beam([x+dx,-14.5,z],[x+dx,-11.3,z+3],.31,bronze);
        beam([x+dx,-11.3,z+3],[x+dx,-14.5,z+6],.31);
      }
      for(const z of [-218,-206,-194,-182,-170,-158,-146]){
        box(m,[x,-9.18,z],[3.2,.3,3.2],steel);
        tube(m,[x,-9,z],[x,-8.74,z],1.32,1.32,black,12);
        tube(m,[x,-7.81,z],[x,-7.47,z],.93,.5,'#ff5537',12,1.44);
      }
      for(const z of [-189,-164,-139]){
        beam([x,-14.5,z],[side*48,-33,z+31],1.16);
        beam([x,-14.6,z],[side*47,-14.6,z+8],.74,bronze);
      }
      // Join the entrance, habitation pods and surface lifts to a single
      // load path. Keep both sides of the pilot's tunnel unobstructed.
      const pod=51*side;
      for(const dx of [-8,8]){
        const leg=pod+dx;
        beam([leg,-8,-194],[leg,-42,-103],1.52);
        beam([leg,-8,-152],[leg,-31,-150],1.29,bronze);
        beam([leg,-30,-151],[leg,-8,-191],1.03);
        box(m,[leg,-30,-150],[4.4,4.5,6],iron);
      }
      gallery(pod-11,pod+11,-3.9,-199);
      for(const dx of [-11,11]){
        beam([pod+dx,-4.7,-198],[pod+dx,-10,-181],.84);
        const edge=pod+dx*1.13;
        box(m,[edge,-3.9,-172],[3.25,.71,52],steel);
        rail([edge+Math.sign(dx)*1.44,-3.53,-198],[edge+Math.sign(dx)*1.44,-3.53,-146]);
        const conduit=pod+dx*1.27;
        for(const h of [2.4,5.6]){
          tube(m,[conduit,h,-187],[conduit,h,-131],.76,.76,bronze,9);
          tube(m,[conduit,h,-187],[pod+dx*.96,h,-194],.76,.76,bronze,9);
          for(let z=-186;z<-131;z+=9)tube(m,[conduit,h,z],[conduit,h,z+1.2],1,1,iron,9);
        }
      }
      for(let i=-3;i<=3;i++){
        const a=pod+i*2.5;
        box(m,[a,4,-195.65],[2.46,3.95,.75],iron);
        const amber=random()>.18;
        box(m,[a,4,-196.09],[2.15,2.55,.19],amber?'#ffc087':'#ecdfc4',.47+.47*random());
        box(m,[a+.4,4,-196.26],[.11,2.5,.16],black);
        box(m,[a-.56,3.37,-196.23],[.33,.96,.12],steel);
        for(const h of [-4,12])box(m,[a,h,-196.49],[.14,1.9,.23],steel);
      }
      for(const z of [-161,-128]){
        box(m,[side*30,4,z],[22,9,10],iron);
        box(m,[side*30,4,z-5],[22,4,.6],black);
        for(let i=0;i<6;i++)box(m,[side*(22+i*3.1),4,z-5.39],[2.36,2,.3],'#efa962',.55);
        box(m,[side*24,31,z],[7,58,10],steel);
        for(let h=13;h<=52;h+=10)box(m,[side*24,h,z-5.2],[7.7,1.2,11.4],iron);
      }
      for(const [y,z] of [[-4,-164],[21,-155],[40,-149]]){
        gallery(side*26,side*74,y,z);
        for(const d of [37,67]){
          const x=side*d;
          box(m,[x,y+2.9,z+18],[8,7.7,30],steel);
          box(m,[x,y+2.4,z+2.7],[4.6,5.4,.85],black);
          box(m,[x,y+2.3,z+2.1],[3.8,4.5,.42],bronze);
          for(const dx of [-1,1]){
            box(m,[x+dx*.92,y+2.45,z+1.85],[1.67,3.9,.21],iron);
            box(m,[x+dx*.92,y+3.1,z+1.7],[1.13,1.06,.14],black);
            box(m,[x+dx*.92,y+3.1,z+1.6],[.89,.75,.12],'#f19e43',.54);
          }
          flood(x,y+5.1,z+1.6);
        }
        for(let j=0;j<4;j++)beam([side*(30+12*j),y-.7,z+1],[side*(30+12*j),y-10,z+28],.86);
      }
      // Side panels, flashing and individual lamp shades on the loading shutter.
      for(const z of [-173,-167,-161,-155,-149]){
        box(m,[side*24.28,46,z],[.6,18,5.4],shade(steel,.72+.55*random()));
        box(m,[side*24.58,37.4,z],[.66,1.7,4.9],bronze);
      }
      for(let j=0;j<9;j++){
        const h=38+j*2.25;
        box(m,[side*20.9,h,-181],[5.25,1.89,1.3],shade(steel,.76+.4*random()));
        for(const x of [4,11])box(m,[side*x,h+.25,-178.79],[6.8,.18,.21],bronze);
      }
      flood(side*11,56.52,-179.76);
      flood(side*20,32.2,-179);
      box(m,[side*19,27,-165],[4,14,15],iron);
      beam([side*19,33,-177],[side*19,18,-152],1.26);
      tube(m,[side*17.2,21,-173],[side*17.2,30,-173],.88,.88,bronze,9);
      flood(side*15,17.32,-178.7);
    }
    rail([-14.3,18.74,-178.54],[14.3,18.74,-178.54]);
    rail([-18,62.2,-174],[18,62.2,-174]);
    box(m,[0,18.52,-176],[30,.42,6.6],iron);
    for(let j=-3;j<=3;j++)box(m,[j*4.1,12.86,-179.32],[3.9,.94,.69],shade(steel,.8+random()*.35));
    // Access ladders to the shop and a landing beneath each tower.
    for(const side of [-1,1]){
      for(const dx of [-.7,.7])box(m,[side*25+dx,20,-168],[.14,37,.28],bronze);
      for(let i=0;i<52;i++)box(m,[side*25,2+i*.69,-168],[1.54,.13,.22],brass);
      for(const z of [-190,-162]){
        box(m,[side*51,-9,z],[21,1.8,4.2],iron);
        for(const dx of [-8,8]){
          const x=side*51+dx;
          box(m,[x,-30,-158],[5,5,9],steel);
          beam([x,-9,z],[x,-30,-155],1.08);
        }
      }
    }
    box(m,[52,16.6,-185],[13,1.76,12],iron);
    // A box section mast needs bracing on its two end faces too.
    for(const dz of [-4,4])for(let i=0;i<4;i++){
      const y=10+12*i,z=dz-185;
      beam([48,y,z],[56,y+12,z],.68,brass);
      beam([56,y,z],[48,y+12,z],.68,brass);
      box(m,[52,y,z],[10,.83,1.75],bronze);
    }
  }
  function badlandsRepairQuay(){
    const m=mesh(),iron='#574f4a',rim='#ac8e73',rail='#776c5a';
    m.badlandsWorks=m.canvasAssembly=m.canvasDepth=m.canvasLitHull=true;
    m.materialScale=1.15;
    // The machine shop's drying room rests on the flat roof of the lock.
    // The far wall is lit, the glazing is open between its mullions.
    box(m,[0,15.4,-166],[29,5.9,14],iron);
    for(const h of [13,17.8]){
      box(m,[0,h,-176],[30,1.1,6.4],rail);
      box(m,[0,h,-179.25],[30,.28,.32],rim);
    }
    for(let i=-1;i<=1;i++){
      const x=i*9.2;
      box(m,[x,15.4,-173.12],[9.1,3.8,.22],i?'#ffc983':'#d5dbce',i?.36:.27);
      box(m,[x,16.86,-174],[8.2,.14,.4],'#fff1ce',.85);
      tube(m,[x-4.6,16.18,-176],[x+4.6,16.18,-176],.046,.046,dark,6);
      for(const dx of [-3,0,3])box(m,[x+dx,16.74,-178.83],[.08,1.04,.14],steel);
    }
    for(const x of [-14.4,-4.6,4.6,14.4])box(m,[x,15.4,-176],[Math.abs(x)>10?1.24:.46,4.2,6.4],iron);
    for(const h of [14.03,16.52])box(m,[0,h,-179],[28,.12,.14],dark);
    for(const x of [-15,15])box(m,[x,15.45,-169],[1.12,6.4,17],steel);
    // The lower gallery is the open player berth. The shutter above it serves the overhead crane.
    box(m,[0,48,-149],[48,28,57],iron);
    box(m,[0,47,-177.6],[37,21,.7],dark);
    for(let i=0;i<9;i++){
      const y=38+i*2.25;
      box(m,[0,y,-178.1],[35,1.85,1.2],i%2?rail:rim);
      box(m,[0,y-.81,-178.74],[35,.18,.16],iron);
      for(const x of [-14,14])box(m,[x,y,-178.82],[.72,1.83,.35],steel);
    }
    // A chain hoist runs under the cargo deck, above the lower approach.
    for(const x of [-17,17]){
      box(m,[x,33.55,-151],[1.2,1.3,54],dark);
      box(m,[x,32.9,-151],[2,.35,54],rail);
    }
    for(let i=0;i<6;i++){
      const z=-174+i*8;
      box(m,[0,33.75,z],[32,.75,1.3],steel);
      for(const x of [-10,10])box(m,[x,33.2,z],[5.8,.42,.67],i%3?'#e8bd86':dark,i%3?.42:0);
    }
    for(const side of [-1,1]){
      tube(m,[side*21,32,-179],[side*21,61,-179],2.4,2.4,iron,12);
      tube(m,[side*21,61,-179],[side*16,65,-179],2.4,2.4,rim,12);
    }
    tube(m,[-16,65,-179],[16,65,-179],2.4,2.4,iron,12);
    for(const side of [-1,1]){
      const x=side*51;
      tube(m,[x,-9,-91],[x,-9,-161],8,9,iron,20);
      tube(m,[x,4,-124],[x,4,-195],13,12,'#4d6966',32);
      tube(m,[x,4,-195],[x,4,-195.34],11.7,11.2,dark,24);
      for(const h of [-4,12]){
        box(m,[x,h,-195.69],[15,3,.86],iron);
        for(let j=-2;j<=2;j++)box(m,[x+2.95*j,h,-196.2],[2.18,1.45,.42],dark);
      }
      for(const h of [0,9])box(m,[x,h,-196],[21,.7,1.85],rim);
      for(const h of [1,7]){
        const edge=x-side*12.84;
        tube(m,[edge,h,-195],[edge,h,-141],.61,.61,h===1?rim:iron,8);
        for(let i=0;i<5;i++)box(m,[edge,h,-191+i*11],[1.98,1.8,.82],steel);
      }
      for(let i=0;i<6;i++){
        const z=-138-10*i;tube(m,[x,4,z],[x,4,z-1],13.45,13.45,iron,14);
        const sill=x-10+i*4;
        box(m,[sill,5,-195.4],[3.8,4,.8],iron);
        box(m,[sill,5,-196],[2.8,2.7,.5],i===1?'#34464a':'#ffd490',i===1?0:.58);
        box(m,[sill,5,-196.35],[.36,2.9,.25],rail);
      }
      for(const edge of [-1,1]){
        tube(m,[x+edge*10,-5,-196],[x+edge*10,-18,-130],1.25,2,iron,9);
        tube(m,[x+edge*8,10,-193],[x+edge*8,10,-125],.9,.9,rim,9);
      }
      tube(m,[side*32,-12,-100],[side*32,-12,-219],1.4,1.4,rail,10);
      for(let i=0;i<7;i++){
        const z=-146-i*12;
        box(m,[side*33,-10,z],[3,2,3],iron);
        tube(m,[side*33,-9,z],[side*33,-7.8,z],1.2,.9,'#ff221b',12,.85);
      }
    }
    const x=52;
    for(const dx of [-5,5])tube(m,[x+dx,7,-189],[x+dx,-5,-127],2,2.5,rail,12);
    box(m,[x,8,-185],[17,3,19],rail);
    for(const dx of [-4,4])for(const dz of [-4,4]){
      tube(m,[x+dx,9,-185+dz],[x+dx,60,-185+dz],1.3,1.3,"#d39134",10);
      for(let i=0;i<4;i++)tube(m,[x+dx,10+i*12,-185+dz],[x-dx,22+i*12,-185+dz],.65,.65,rail,8);
    }
    tube(m,[x,59,-185],[x,64,-185],6,6,iron,20);
    fitBadlandsWalks(m);
    return m;
  }
  function badlandsWashing(bay){
    const m=mesh(),random=grow(19471+bay);
    const dyes=['#82402b','#38515a','#a58965','#26323e','#a45c34','#554844'];
    // Local origin is the clothesline. The clipped edge stays on the pivot.
    for(let j=0;j<6;j++){
      const x=(j-2.5)*1.41+.11*random(),dye=dyes[(j+2*bay)%6];
      const hem=1.12+.65*random(),type=(j+bay)%3;
      function cloth(u,v){
        const w=type===2?1.18:.76;
        return [x+u*w*(1+.09*v)+.08*v,-v*hem,.077*Math.sin(u*12+bay+v)+v*v*.13];
      }
      for(let col=0;col<6;col++)for(let row=0;row<3;row++){
        if(type===1&&col>=2&&col<4&&row>0)continue;
        const u=col/6-.5,v=row/3;
        quad(m,cloth(u,v),cloth(u+1/6,v),cloth(u+1/6,v+1/3),cloth(u,v+1/3),shade(dye,.91+.12*random()));
      }
      for(const side of [-1,1]){
        if(type===0)tube(m,[x+side*.31,-.12,0],[x+side*.56,-.72,.13],.17,.12,dye,6);
        box(m,[x+side*.31,0,0],[.077,.21,.12],dark);
      }
    }
    return m;
  }
  function badlandsHoist(){
    const m=mesh(),yellow='#dd9327',steel='#424446',rim='#a97432';
    m.canvasDepth=m.canvasAssembly=m.canvasLitHull=true;
    m.badlandsWorks=true;m.materialScale=1.1;
    const beam=(a,b,r,c=yellow)=>tube(m,a,b,r,r,c,4,0,.7854);
    for(const z of [-2,2]){
      box(m,[-15,0,z],[48,1.63,1.1],yellow);
      box(m,[-15,-.78,z],[48,.27,1.4],rim);
      beam([-39,0,z],[0,7,z],.83);
      for(let i=0;i<7;i++){
        const x=-38.5+i*5.5,y=(x+39)*7/39;
        beam([x,.23,z],[x+5.5,y+.94,z],.49,rim);
        box(m,[x,.02,z],[.4,1.95,1.33],steel);
        beam([x,y+.2,z],[x,y+1.56,z],.109,steel);
        if(x>-36)beam([x,.77,z],[x,y,z],.36);
      }
      beam([-38.5,1.55,z],[0,8.52,z],.112);
      beam([0,.5,z],[0,8.52,z],.64);
    }
    for(let i=0;i<=7;i++)box(m,[-38+i*5.4,0,0],[.53,.89,4],steel);
    box(m,[0,0,0],[10,2.1,9],steel);
    // Offset glazed cab, steel jambs, kick panels and a lit workstation.
    box(m,[8,.24,0],[9,1.45,8],steel);
    box(m,[8,3.02,0],[8.4,4.1,7.1],'#303941');
    box(m,[8,5.25,0],[9.4,.55,8],steel);
    for(const z of [-3.6,3.6]){
      for(let i=0;i<3;i++){
        const x=5.4+2.59*i;
        box(m,[x,3.15,z],[2.33,3.1,.17],i===1?'#ffb55f':'#ac7742',i===1?.68:.28);
        box(m,[x-1.22,3,z],[.25,4.1,.46],steel);
      }
      box(m,[8,2.35,z],[8.6,.17,.51],steel);
    }
    for(const z of [-2,0,2])box(m,[12.27,3,z],[.24,2.98,1.73],'#d28642',.47);
    // Sheaves straddle the trolley. One forged hook below the two falls.
    box(m,[-34,-.74,0],[4.1,1.48,5.4],steel);
    for(const z of [-1,1]){
      tube(m,[-34,-1,z],[-34,-13,z],.142,.142,'#b4b7b7',8);
      tube(m,[-34,-13.55,z-.48],[-34,-13.55,z+.48],1.3,1.3,yellow,12);
      tube(m,[-34,-13.55,z-.57],[-34,-13.55,z+.57],.45,.45,steel,8);
    }
    box(m,[-34,-13.6,0],[2.7,2.56,1.26],rim);
    tube(m,[-34,-14.4,0],[-34,-16.3,0],.63,.41,steel,10);
    let tip=[-34,-16.1,0];
    for(let i=1;i<=12;i++){
      const a=i*.415,next=[-34-1.21*Math.sin(a),-17.32+1.22*Math.cos(a),0];
      tube(m,tip,next,.46,.45-(i===12?.35:0),'#ab8861',8);tip=next;
    }
    return m;
  }
  function amberPrintWorks(){
    const m=mesh(),iron='#40464b',slate='#59656b',nickel='#999b92',edge='#b0a18b',gasket='#222931';
    const copper='#bb743e',paint='#e4a354',glass='#ffc180',random=grow(5729);
    m.amberWorks=m.canvasDepth=m.canvasAssembly=m.canvasLitHull=true;
    m.materialScale=1.24;
    const beam=(a,b,r,c=iron)=>tube(m,a,b,r,r,c,4,0,Math.PI/4);
    // Small relief in the outward facing skin. The press halls step back
    // into the rock towards the two radio towers. +Z goes into the mine.
    const tile=(x,y,z,w,h,c,e=0)=>quad(m,[x-w/2,y-h/2,z],[x-w/2,y+h/2,z],[x+w/2,y+h/2,z],[x+w/2,y-h/2,z],c,e);
    function handrail(x,y,z,width){
      const n=Math.ceil(width/2.5);
      for(let i=0;i<=n;i++)box(m,[x+width*(i/n-.5),y+.55,z],[.085,1.1,.085],edge);
      for(const h of [.54,1.09])box(m,[x,y+h,z],[width,.085,.085],paint);
    }
    // The surveyed gallery begins at z=-179. The skirt meets its outer
    // casing just behind the pressure seal and leaves the full lip open.
    function skirt(w,h,c,z){
      return [[-w+c,-h],[w-c,-h],[w,c-h],[w,h-c],[w-c,h],[c-w,h],[-w,h-c],[-w,c-h]].map(([x,y])=>[x,y,z]);
    }
    const collar=skirt(22.6,15.2,5.8,-178.7),inside=skirt(19.9,12.5,4.1,-178.24);
    join(m,collar,skirt(22.6,15.2,5.8,-166),iron);
    const trim=skirt(22,14.6,5.5,-179.05);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      quad(m,collar[i],collar[j],trim[j],trim[i],nickel,0,[0,0,-165]);
      quad(m,trim[i],trim[j],inside[j],inside[i],i%2?copper:slate,0,[0,0,-165]);
      const a=midway(trim[i],inside[i]),b=midway(trim[j],inside[j]);
      const n=Math.ceil(Math.hypot(...sub(b,a))/3.4);
      for(let k=0;k<n;k++){
        const [x,y]=add(a,scale(sub(b,a),(k+.5)/n));
        box(m,[x,y,-178.87],[.42,.42,.36],gasket);
        tile(x,y,-179.065,.24,.24,edge);
      }
    }
    // Lattice over the entrance carries the two green approach lights.
    for(const y of [19.8,21.4])box(m,[0,y,-166],[38,.3,.56],edge);
    for(let i=0;i<20;i++)beam([-19+i*1.9,i%2?21.4:19.8,-166],[-17.1+i*1.9,i%2?19.8:21.4,-166],.14,nickel);
    for(const side of [-1,1]){
      const post=side*18.8;
      box(m,[post,17.45,-166],[.84,9,1.2],slate);
      beam([post,15,-166],[side*13.6,19.8,-166],.26,nickel);
      box(m,[side*2.8,19.55,-166],[1.67,.65,1.18],iron);
      box(m,[side*2.8,19,-166],[1.26,.5,.75],'#78f9ff',.98);
      for(const y of [-1,5]){
        box(m,[side*21.2,y,-179.1],[2.45,.58,.71],iron);
        box(m,[side*22.23,y,-179.54],[.36,.44,.17],ice,.86);
      }
      // Two stanchions land the dock on the quarry floor. The exposed
      // forward legs are paired with raking braces into the mine.
      for(const z of [-169,-147]){
        const x=side*14;
        box(m,[x,-14.85,z],[3.67,2.2,3.25],slate);
        beam([x,-15,z],[x,-46,z+22],1.58,iron);
        beam([x,-15,z-1],[x,-46,z+21],.56,copper);
        beam([x,-16,z],[side*39,-38,z+31],.84,slate);
      }
      // Lower service bridge from the press, upper bridge to the signal tower.
      beam([side*23,-45,-138],[side*23,-3,-163],.98,iron);
      beam([side*23,-3,-163],[side*23,12,-159],.98,iron);
      beam([side*19,12.7,-167],[side*23,11,-159],.77,slate);
      beam([side*23,-4,-163],[side*21,-4,-167],.84,slate);
      for(const y of [-1.8,11.2]){
        const x=side*26,z=y<0?-163:-158;
        box(m,[x,y,z],[8,.7,4.4],slate);
        handrail(x,y+.35,z-2.12,7.7);
        for(let k=0;k<6;k++)beam([side*(22+k*1.33),y-(k%2?1.47:.35),z-1.8],[side*(22+(k+1)*1.33),y-(k%2?.35:1.47),z-1.8],.17,iron);
        box(m,[x,y-1.49,z-1.8],[8,.18,.26],edge);
        box(m,[side*27,y+1.13,z],[1.8,1.59,1.24],y<0?copper:nickel);
        box(m,[side*27,y+1.55,z-.65],[1.36,.32,.14],glass,.45);
      }
      for(let i=0;i<3;i++){
        const x=side*(40+i*20),y=4+i*7,face=-168+i*10,z=face+15.5;
        tube(m,[x,y,z+3],[x+side*3,y+4,-73],11,13,iron,14);
        box(m,[x,y,z],[22,13,31],slate);
        box(m,[x,y+6.46,z],[23,1.1,32.7],nickel);
        box(m,[x,y+5.61,face],[22.46,.43,1.04],gasket);
        box(m,[x,y-6.14,z],[22.42,.86,32.12],iron);
        // Deep mullions divide the rooms. Silhouettes of filing cabinets,
        // conduits and overhead strips break up the warm press windows.
        box(m,[x,y+.9,face],[20.2,4.74,.65],gasket);
        for(let j=-4;j<=4;j++){
          const u=x+j*2.18,lit=random()>.16,light=lit?.24+.31*random():0;
          tile(u,y+.91,face-.34,2.03,3.39,lit?shade(glass,.79+.21*random()):'#34434b',light);
          if(lit){
            tile(u,y+2.24,face-.37,1.55,.23,'#ffde99',.84);
            const h=.38+random()*.91;
            tile(u+random()-.5,y-.77+h/2,face-.41,.91,h,'#57463e');
          }
          box(m,[u,y+1.21,face-.49],[2.18,.12,.22],iron);
          if(j<4)box(m,[u+1.09,y+.89,face-.43],[.13,3.95,.26],gasket);
        }
        for(const dy of [-1.38,3.23])box(m,[x,y+dy,face-.51],[20.8,.41,1.44],iron);
        for(let j=-2;j<=2;j++){
          const u=x+j*3.89;
          box(m,[u,y-3.86,face],[3.71,3.31,.61],j===-side*(1+i%2)?copper:iron);
          for(let k=-1;k<=1;k++)tile(u,y-3.86+k*.67,face-.33,2.77,.31,gasket);
          tile(u,y+4.46,face-.03,3.64,1.36,j===side?nickel:steel);
          tile(u-1.53,y+4.48,face-.05,.16,1.21,gasket);
        }
        for(const j of [-1,1]){
          const u=x+j*10.53;
          box(m,[u,y,face],[1.14,12.67,1.52],nickel);
          box(m,[u,y+4.8,face-.82],[.57,.68,.26],amber,.66);
          box(m,[u,y-5.73,face-.82],[.51,.25,.24],ice,.76);
          // Raked gallery legs disappear below the surface behind the lip.
          beam([u,y-6.25,face+3],[u,y-48,face+45],1.58,iron);
          beam([u,y-6.25,face+3],[x,y-23,face+20],.74,slate);
          beam([x,y-23,face+20],[x,y-8,face+39],.74,slate);
        }
        const wall=x-side*11.11;
        for(const dy of [-4.52,-3.18])tube(m,[wall,y+dy,face+.8],[wall,y+dy,z+14],.51,.51,dy<-4?iron:edge,7);
        for(let j=0;j<5;j++){
          const at=face+2+j*5.65;
          box(m,[wall,y-3.8,at],[1.51,3.27,.6],gasket);
          box(m,[wall,y+2.11,at],[.89,7.6,.53],iron);
          box(m,[wall-side*.07,y+.93,at+2.82],[.26,3.76,4.7],j%2?iron:'#7f969a',j%2?0:.13);
          box(m,[wall-side*.52,y+4.55,at],[.18,.3,.39],ice,.5);
        }
        handrail(x,y+7.01,face-.56,20.7);
        box(m,[x-side*3,y+7.93,face+7],[8,1.89,7],iron);
        for(let j=0;j<4;j++)box(m,[x-side*3,y+8.87,face+4.9+j*1.45],[8.1,.33,.8],slate);
        const riser=x+side*8;
        tube(m,[riser,y-5,face-.76],[riser,y+17,face-.76],1.01,.97,iron,8);
        tube(m,[riser,y+17,face-.76],[riser-side*10,y+17,face-.76],1.01,1.01,edge,8);
        beam([riser,y+14,face-.76],[riser-side*4,y+17,face-.76],.32,copper);
        for(const k of [2,6,9]){
          const u=riser-side*k;
          box(m,[u,y+17,face-.76],[.51,2.16,2.19],slate);
          tile(u,y+17,face-1.88,.24,1.32,gasket);
        }
        box(m,[riser-side*8,y+15.93,face-.76],[1.57,.39,1.68],iron);
        box(m,[riser-side*8,y+15.69,face-.76],[1.24,.16,1.33],ice,.64);
        for(const h of [-4,4,11,16])box(m,[riser,y+h,face-.76],[2.14,.57,2.15],nickel);
      }
      // Platform lighting and the two end masts have fixed mounting
      // points shared with the navigation beacons in the flight pass.
      for(const [x,y,z] of [[38,23,-160],[70,33,-160]]){
        const base=x===38?11:18;
        beam([side*x,base,z+3],[side*x,y,z],.23);
        box(m,[side*x,y+.23,z],[2.44,.53,1.45],iron);
        box(m,[side*x,y,z],[1.73,.41,1.25],ice,.94);
      }
      for(const delta of [-1,1])beam([side*88+delta,35,-148],[side*88+delta*.4,43,-148],.17,nickel);
      beam([side*88,35,-148],[side*88,44,-148],.34,iron);
      for(const h of [37,39,41]){
        box(m,[side*88,h,-148],[2.7,.19,.47],slate);
        box(m,[side*(88+(h===39?-1.34:1.34)),h,-148],[.42,1.22,.67],edge);
      }
      box(m,[side*88,44,-148],[.53,.61,.53],'#ff552b',.97);
    }
    return m;
  }
  function spireLink(section){
    const m=mesh(),height=3.7-section*.21,width=3.5-section*.21;
    box(m,[0,0,0],[4.6,height,width],'#656773');
    for(const x of [-1.84,1.84]){
      box(m,[x,0,0],[.42,height+.44,width+.42],'#98795a');
      box(m,[x,height*.5+.3,0],[.28,.22,.72],'#ffe1a4',.85);
    }
    return m;
  }
  function silverOutcrop(){
    // One closed rock for rendering and contact. Work the exposed beds
    // across the entire outcrop, including across the UV seam. Every
    // elevation has the same chipped lip and dark recess on each visit.
    const m=mesh(),rings=[],segments=168,layers=72,rng=grow(57821);
    m.materialScale=.75;
    for(let j=0;j<=layers;j++){
      const h=j/layers,row=[];
      for(let i=0;i<segments;i++){
        const a=TAU*(i+.45*(rng()-.5))/segments;
        const v=h+(j&&j<layers?.42*(rng()-.5)/layers:0),lat=(.035+v*.93)*Math.PI;
        const fault=1+.14*Math.sin(3*a+v*2.3)+.075*Math.cos(7*a-v*5)+.035*Math.sin(17*a+v*9);
        const band=Math.sin(lat)**.73*fault;
        const y=26-222*v+4*band*Math.sin(5*a),x=13+40*v+106*band*Math.cos(a),z=20+27*v+80*band*Math.sin(a);
        const vein=y*.24+.087*x-.066*z+.87*Math.sin(11*a+v*14);
        const lip=Math.tanh(3*Math.sin(vein)),split=Math.max(0,Math.cos(a*22+v*13+Math.sin(a*6+v*11)))**6;
        const relief=(3.8*lip+1.7*Math.cos(vein*2.3+3*a)-6.5*split+3.7*(rng()-.5))*band;
        const depth=z+relief*Math.sin(a);
        // Leave the swept cage and the transfer deck cut out of the basalt.
        // Clip each ray toward the core, never sideways across the
        // adjoining ray. Sideways clipping can invert the quarried lip.
        const cx=13+40*v,cz=20+27*v,dx=x+relief*Math.cos(a)-cx,dz=depth-cz;
        const lipX=-34.5-2.1*rng();
        const cut=t=>lipX-.65*Math.max(0,Math.abs(cz+t*dz-20)-24);
        let t=1;
        if(cx+dx<cut(1)){
          let high=1;t=0;
          for(let k=0;k<12;k++){
            const mid=(high+t)*.5;
            if(cx+dx*mid<cut(mid))high=mid;else t=mid;
          }
        }
        const point=[cx+t*dx,y,cz+t*dz];
        const ore=Math.cos(vein*.51+.38*split)>.91&&lip>.1;
        const stone=ore?'#d48651':lip>.22?'#a3b8c8':'#56677c';
        const light=(.76+.19*lip-.28*split+.16*rng())*(y<-120?.76:1);
        row.push({point,tone:shade(stone,light)});
      }
      rings.push(row);
    }
    function face(a,b,c){
      // Keep fractured normals. A shared sediment colour ties the facets
      // together while grazing light picks out each shear plane.
      // Use increasing longitude then descending latitude. Testing
      // against the centre would invert the far wall of a recess.
      tri(m,a.point,b.point,c.point,scale(add(add(a.tone,b.tone),c.tone),1/3));
    }
    for(let j=1;j<rings.length;j++)for(let i=0;i<segments;i++){
      const k=(i+1)%segments,a=rings[j-1][i],b=rings[j-1][k],c=rings[j][k],d=rings[j][i];
      const ac=sub(a.point,c.point),bd=sub(b.point,d.point);
      if(dot(ac,ac)<dot(bd,bd)){face(a,b,c);face(a,c,d)}
      else{face(a,b,d);face(b,c,d)}
    }
    for(const row of [rings[0],rings.at(-1)]){
      const center={point:mean(row.map(q=>q.point)),tone:rgb('#697889')};
      row.forEach((q,i)=>{
        const next=row[(i+1)%segments];
        if(row===rings[0])face(center,next,q);
        else face(center,q,next);
      });
    }
    return m;
  }
  function silverLiftWorks(){
    const m=mesh(),siding='#a9ac94',paint='#a35738',iron='#393332',brass='#bf9164';
    const post=(a,b,r,c=steel,n=8)=>tube(m,a,b,r,r,c,n);
    // Weather decks. The service galleries face the booth as well as the dock.
    for(const [x,y,z,w] of [[-43,4,-44,29],[52,10,-38,38],[19,32,15,43],[-25,34,19,24]]){
      box(m,[x,y,z],[w,22,32],siding);
      for(const level of [-11,-4,8,11])box(m,[x,y+level,z],[w+1,.85,33],level===8?paint:steel);
      box(m,[x,y+12,z],[w+3,1.6,35],paint);
      for(const s of [-1,1]){
        box(m,[x,y+3,z+16.15*s],[w-1,5,.5],dark);
        for(let k=-2;k<=2;k++){
          const dx=x+k*(w-2)/5;
          box(m,[dx,y+3,z+16.5*s],[(w-3)/5-.44,3.2,.25],(k+s)%3?ice:amber,.54);
          box(m,[dx,y+3,z+16.7*s],[.23,3.5,.24],charcoal);
          box(m,[dx,y-3,z+17.8*s],[.18,3.2,.18],brass);
        }
        box(m,[x,y-4.5,z+17*s],[w,.48,2.9],steel);
        box(m,[x,y-1.7,z+17.8*s],[w,.22,.22],brass);
        for(let k=-1;k<=1;k++){
          const px=x+s*(w*.5+.25);
          box(m,[px,y,z+11*k],[1.2,23,1.7],charcoal);
          box(m,[px,y+4,z+11*k],[1.5,5,1.2],paint);
        }
        const px=x+s*w*.26;
        post([px,y+12,z],[px,y+15,z],4,iron,18);
        post([px,y+14.8,z],[px,y+15.4,z],3.65,titanium,18);
        for(let k=-2;k<=2;k++)box(m,[px+k, y+15.5,z],[.58,.21,5.7],dark);
        post([px,y-10,z-10],[px*.65,y-42,z+7],1.45,steel);
      }
    }
    box(m,[0,-11,-77],[80,3,75],steel);
    for(const side of [-1,1]){
      const x=side*19-59;
      for(const z of [9,31]){
        tube(m,[x,-85,z],[x,99,z],1.95,1.45,paint,12);
        post([x+side*2,-84,z],[x+side*2,99,z],.47,brass);
        for(let y=-82;y<=98;y+=18){
          post([x,y-1,z],[x,y+1,z],2.24,iron,12);
          post([x,y,z],[x,y+.46,z],2.29,titanium,12);
        }
      }
      for(let y=-82;y<98;y+=18){
        post([x,y,9],[x,y+18,31],.72,titanium);
        post([x,y,31],[x,y+18,9],.72,steel);
        box(m,[x,y,20],[1,1.1,22],iron);
        box(m,[x,y+1,32.9],[1,.49,.65],amber,.75);
      }
      // Stand the two guide rails outside the moving roof and its runners.
      const guide=-59+side*10;
      post([guide,-85,20],[guide,99,20],.49,titanium,10);
      // Endless rope behind the cage, with the return strand inboard
      // of the rear girder. The clamps ride on the forward strand.
      const xRope=-59+side*5.6;
      for(const z of [12.45,9.65])post([xRope,-83,z],[xRope,99,z],.18,brass);
      for(const y of [-82,98])post([xRope-.5,y,11.05],[xRope+.5,y,11.05],1.4,iron,20);
      for(let y=-82;y<=98;y+=18)box(m,[guide+side*4.5,y,20],[9,.86,.84],steel);
      for(const z of [12,28]){
        post([guide,101,z],[guide,106,z],3.1,dark,16);
        post([guide,106,z],[guide,107,z],3.35,paint,16);
      }
    }
    // An arm behind the rails holds the shaft to the exposed rock.
    for(const y of [-83,-49,-18,16,43])box(m,[-49,y,7],[62,2,3],steel);
    box(m,[-59,-85,20],[44,3,27],charcoal);
    box(m,[-59,101,22],[46,5,31],steel);
    // Project the dispatch booth past the two lattice uprights. Keep its
    // sightline down the shaft clear even when the cage is at the sump.
    box(m,[-38,45,82],[64,2,9],steel);
    box(m,[-10,45,56],[9,2,54],steel);
    for(const z of [40,60,76])post([-10,44,z],[-5,1,32],1.4,titanium);
    for(const x of [-46,-28])post([x,44,80],[x+16,12,31],1.2,steel);
    box(m,[-61,45,84],[20,1.5,13],steel);box(m,[-61,62,84],[21,1.8,14],paint);
    box(m,[-61,53,90],[20,16,1],siding);
    for(const x of [-70,-52])for(const z of [78,89])post([x,45,z],[x,62,z],.55,titanium);
    post([31,43,20],[31,70,20],.8);tube(m,[31,70,20],[31,72,20],1,1,amber,8,.8);
    // Rail access is on the two outer faces. Working lights are on the
    // steel itself so the dispatch clerk still sees the moving car.
    for(const side of [-1,1]){
      const x=-59+19*side;
      for(let y=-82;y<99;y+=18){
        for(const z of [9,31]){
          box(m,[x,y+2,z],[4.1,2.4,4.1],iron);
          box(m,[x,y+2,z],[4.23,.47,4.23],brass);
          for(const dx of [-1,1])box(m,[x+1.25*dx,y+2.7,z+2.1],[.42,.42,.26],titanium);
          box(m,[x,y+1.3,z+2.22],[1.55,.61,.39],'#ff8215',.85);
        }
        // Cable trays, stringers, guard posts and service steps.
        const sx=x+side*3.5;
        box(m,[sx,y,20],[4.8,.65,26],iron);
        for(const z of [9,15,21,27,32])post([sx+side*2,y,z],[sx+side*2,y+2.9,z],.17,brass,5);
        box(m,[sx+side*2,y+2.9,20],[.4,.34,25],brass);
        for(const z of [16,24])box(m,[sx,y-.45,z],[2.2,.4,2.1],'#ffd791',1.3);
        if(y===98)continue;
        for(const z of [9,31]){
          const u=x-side*2.7;
          post([u,y,z],[u,y+18,z],.29,steel,6);
          post([u-side*.71,y,z],[u-side*.71,y+18,z],.25,brass,6);
        }
        for(let s=0;s<9;s++)box(m,[sx,y+1.2+s*2,12],[2.1,.28,.37],titanium);
        for(const dx of [-1,1])box(m,[sx+dx,y+9,12],[.22,18,.24],iron);
      }
    }
    // Mark every exposed roof corner and the far end of the catwalk.
    // The same coordinates feed the pulsing lights in visitSilverSpire.
    for(const [x,y,z] of silverBeaconSites){
      post([x,y-4,z],[x,y-.45,z],.25,iron);
      box(m,[x,y-.75,z],[1.3,.4,1.3],charcoal);
      post([x,y-.5,z],[x,y+.45,z],.48,'#ff3926');
    }
    // Amber office slit above the shaft. The lower booth remains open
    // on the shaft side. It houses the player's desk camera.
    for(let i=0;i<6;i++){
      const x=-68.5+3*i;
      box(m,[x,55,90.6],[2.96,6.8,.7],charcoal);
      box(m,[x,55,91],[2.52,5.7,.37],i===2?ice:'#ffb251',i===4?.22:.66);
      box(m,[x,56.2,91.3],[2.8,.36,.22],iron);
    }
    for(const [x,y,z,w] of [[-38,45,86.6,64],[-59,101,37.6,46],[-61,62,91.1,21],[-59,-85,33.6,44]]){
      const n=Math.floor(w/2);
      box(m,[x,y,z],[w,1.96,.36],charcoal);
      for(let j=0;j<n;j+=2){
        const l=x-w/2+j*2;
        quad(m,[l,y-1,z+.21],[l+1.76,y-1,z+.21],[l+3.2,y+1,z+.21],[l+1.44,y+1,z+.21],'#ffb735',.26);
      }
      for(let k=-1;k<=1;k++){
        box(m,[x+k*w*.4,y-1.5,z-1],[4,.9,2.6],iron);
        box(m,[x+k*w*.4,y-1.8,z+.36],[2.45,.61,.27],'#ff992e',.92);
      }
    }
    // Ore transfer bench: the gallery enters the vein behind the
    // loading doors. Its brackets disappear into the exposed bedrock.
    box(m,[1,-40,109],[93,2.5,23],steel);
    box(m,[1,-38.55,109],[93,.36,23],iron);
    box(m,[1,-40,120.5],[94,2.4,.8],paint);
    for(const x of [-41,-23,-5,13,31,44]){
      post([x,-40,118],[x,-67,72],1.3,steel);
      post([x,-40,116],[x,-46,83],.74,titanium);
      box(m,[x,-40,121],[3,.56,.4],'#f99a34',.63);
      for(const dx of [-3,3])post([x+dx,-38.5,119],[x+dx,-35.8,119],.14,brass,5);
      box(m,[x,-35.9,119],[6.4,.24,.29],brass);
    }
    box(m,[1,-30.8,91],[24,15.5,32],charcoal);
    for(const x of [-10,12]){
      box(m,[x,-30.8,106],[2.4,15.1,3.8],paint);
      box(m,[x,-31,108],[.7,12,.32],titanium);
      box(m,[x,-26,108.6],[1.4,1.05,.85],'#ff8423',.97);
    }
    box(m,[1,-31.1,107.15],[19,14,.4],'#101522');
    for(let k=0;k<7;k++)box(m,[1,-36.2+k*1.68,107.43],[17.6,1.4,.28],iron);
    for(const x of [-7.6,1,9.6])box(m,[x,-31.4,107.65],[.47,12.5,.38],steel);
    box(m,[1,-23.4,106],[25,1.5,7],steel);
    for(let j=0;j<6;j++)box(m,[-24+10*j,-38.28,115],[5,.17,.44],'#e9bc71');
    // Luffing davit, head sheave, fall and a sling over the pallet.
    for(const x of [-35,34]){
      const inboard=Math.sign(x);
      post([x,-38.4,110],[x,-35,110],3.4,iron,16);
      post([x,-35,110],[x,-33.9,110],2.9,paint,14);
      for(const z of [109,111]){
        post([x,-34.1,z],[x,-18,z],.74,brass);
        post([x,-34,z],[x-10*inboard,-22,z],.81,paint);
        post([x,-18,z],[x-10*inboard,-22,z],.17,steel);
      }
      const hook=x-10*inboard;
      post([hook,-22,108.6],[hook,-22,111.4],1.23,iron,12);
      post([hook,-23,110],[hook,-31.8,110],.11,titanium,5);
      box(m,[hook,-36,110],[7.4,4.6,5],paint);
      for(const dx of [-3,3]){
        box(m,[hook+dx,-36,110],[.6,4.9,5.2],charcoal);
        post([hook,-31.8,110],[hook+dx,-33.65,110],.14,titanium,5);
      }
      box(m,[x,-17.5,110],[1.3,1,2.7],'#ff7a24',.85);
    }
    return m;
  }
  function silverLiftCar(){
    const m=mesh(),paint='#cf6935',trim='#e5c997',iron='#332f2e';
    box(m,[0,0,0],[14,11,12],charcoal);
    for(const y of [-5.8,1.8,5.8])box(m,[0,y,0],[15.1,.74,13],iron);
    box(m,[0,6.6,0],[16,.8,14],paint);
    for(const s of [-1,1]){
      const z=6.18*s;
      for(const x of [-6.9,6.9]){
        tube(m,[x,-6.4,z],[x,6.4,z],.51,.51,paint,10);
        for(const y of [-5,5])box(m,[x,y,z],[1.28,1.12,1.1],trim);
      }
      for(let k=-2;k<=2;k++){
        box(m,[2.49*k,3.8,z],[2.19,2.6,.28],k===-2?amber:ice,.72);
        box(m,[2.49*k,-4.8,z],[1.72,.53,.28],amber,.56);
      }
      for(const u of [-1,1]){
        box(m,[u*2.93,-1.33,z],[5.64,5,.44],paint);
        box(m,[u*2.93,-1.33,z+.24*s],[4.92,4.17,.12],iron);
        for(let k=-2;k<=2;k++)box(m,[u*2.93,-1.33+k*.78,z+.41*s],[4.6,.56,.31],steel);
        box(m,[u*.43,-1.35,z+.45*s],[.36,4.29,.43],trim);
        const y=4.4*u;
        box(m,[s*8,y,0],[1.95,1.8,5.4],iron);
        for(const d of [-1,1])tube(m,[s*8.3,y,d*1.32],[s*9.45,y,d*1.32],.84,.84,titanium,12);
      }
      box(m,[s*7.1,0,0],[.54,5.8,9],paint);
      for(let i=-2;i<=2;i++)box(m,[s*7.52,.2,i*1.6],[.43,5.5,.45],trim);
      box(m,[s*6,7.26,0],[.46,.49,11],ice,.72);
      for(const y of [-5,5])box(m,[s*5.6,y,-6.83],[1.2,1.3,1.05],trim);
    }
    for(let k=-3;k<=3;k++)box(m,[k*1.38,7.16,0],[.82,.32,10],steel);
    return m;
  }
  // The atlas has a 590px top row and a 664px lower row. Assign the
  // projection per panel, never across the corner of a room or roof.
  function spireTerraces(m){
    const panels=[],bronze='#b68042',iron='#313236',vermilion='#912f21';
    function patch(tile,build,project){
      const begin=m.p.length;
      build();panels.push({begin,end:m.p.length,tile,project});
    }
    function finish(){
      m.surfaceAtlas='art/spire-arcade.webp';
      const uv=m.uv=new Float32Array(2*m.p.length/3).fill(-1);
      for(const {begin,end,tile,project} of panels){
        const x=tile%2?629:3,y=tile>=2?594:4,h=tile>=2?655:579;
        for(let i=begin;i<end;i+=3){
          const [u,v]=project(m.p[i],m.p[i+1],m.p[i+2],i);
          uv[2*i/3]=(x+Math.max(0,Math.min(1,u))*620)/1254;
          uv[2*i/3+1]=(y+Math.max(0,Math.min(1,v))*h)/1254;
        }
      }
    }
    function storefront(x,y,z,span,tier,side){
      const width=span+4,front=z-19,center=[x,y,z];
      const column=span/5;
      // Let the deck continue beneath both end returns. The different
      // colour temperatures distinguish living rooms and machine shops.
      for(let i=0;i<5;i++){
        const u=x+column*(i-2),w=column*.84;
        const tile=((i+2*tier+side+5)%5<2)?1:0;
        const pane=(dx,dy)=>[u+w*dx,y+.6+5*dy,front-.045];
        patch(tile,()=>quad(m,pane(-.5,.5),pane(.5,.5),pane(.5,-.5),pane(-.5,-.5),
          tile?'#719db3':'#edbb7a',.31+.08*((i+tier)%3),center),
          (a,b)=>[.5+(a-u)/w,.5-(b-y-.6)/5]);
        for(const j of [-1,1]){
          box(m,[u,y+.6+j*2.54,front-.26],[w+.18,.19,.61],iron);
          box(m,[u+j*w/2,y+.6,front-.26],[.17,5.2,.61],steel);
        }
        // Narrow instrument panels and ribbed sill below each pane.
        patch(3,()=>box(m,[u,y-3.63,front-.13],[column-.23,2.66,.41],iron),
          (a,b)=>[.5+(a-u)/(column-.23),.5-(b-y+3.63)/2.66]);
        if(i%2===0){
          box(m,[u,y+4.6,front-.69],[2.22,.55,1.5],iron);
          box(m,[u,y+4.5,front-1.46],[1.46,.21,.12],'#ffe49e',.95);
        }
      }
      for(let i=0;i<=5;i++){
        const a=x+column*(i-2.5);
        box(m,[a,y,front-.54],[.48,11.61,1.32],iron);
        box(m,[a,y+.41,front-1.21],[.21,8.84,.09],bronze,.18);
        for(const dy of [-3.88,3.66])box(m,[a,y+dy,front-.74],[.71,.38,1.31],bronze);
      }
      // Chamfer the eaves and turn up their last two metres. The rolled
      // metal runs perpendicular to the ridge, even on the swept corners.
      const peak=y+8.26,lip=y+5.72;
      const edge=(i,r)=>{
        const v=i/10-.5;
        return [x+(width+3*r)*v,peak+(lip-peak)*r+Math.pow(v*2,8)*(1.36*r+.26),front+.37-5.21*r];
      };
      for(let i=0;i<10;i++){
        const a=edge(i,0),b=edge(i+1,0),c=edge(i+1,1),d=edge(i,1);
        patch(2,()=>quad(m,a,b,c,d,vermilion,.24,center),
          (u,v,w)=>[((u-x)/(width+3*(front+.37-w)/5.21)*10-i+5+i%5)/5,(front+.37-w)/5.21]);
        const under=p=>add(p,[0,-.43,0]);
        quad(m,d,c,under(c),under(d),vermilion,.17,center);
        quad(m,under(a),under(b),under(c),under(d),iron,0,add(a,[0,5,0]));
        tube(m,d,c,.139,.139,bronze,6,.26);
        if(i===0||i===9){
          const [base,tip]=i?[b,c]:[a,d];
          tube(m,base,tip,.23,.23,bronze,8,.26);
          tube(m,tip,add(tip,[0,.9,-.25]),.23,.08,bronze,8,.26);
        }
      }
      // Open guardrails and the two levels of balcony stringers.
      box(m,[x,y-5.61,front-3.1],[span+4.8,.63,5.63],iron);
      for(const dy of [-5.11,-4.45,-3.85])
        box(m,[x,y+dy,front-5.84],[span+4.58,.108,.108],bronze,.23);
      for(let i=0;i<=12;i++)
        box(m,[x+(span+4.52)*(i/12-.5),y-4.71,front-5.84],[.119,1.8,.119],bronze,.26);
      for(const j of [-1,1]){
        const u=x+j*(span/2+1.26);
        tube(m,[u,y-5.56,front-2.3],[u,y+6.12,front-2.3],.42,.42,bronze,10,.16);
        for(const dy of [-4.6,.2,4.97])tube(m,[u,y+dy,front-2.3],[u,y+dy+.43,front-2.3],.54,.54,steel,10);
        // The return along each side is split into three recessed lights.
        const wing=x+j*(span*.5+.08);
        for(let i=0;i<3;i++){
          const w=front+4.5+i*6.26;
          patch((i+tier)%2,()=>box(m,[wing,y+.5,w],[.27,4.63,4.68],'#bca369',.29),
            (a,b,c)=>[.5+j*(c-w)/4.68,.5-(b-y-.5)/4.63]);
          box(m,[wing+j*.24,y+.5,w-2.5],[.74,9.6,.54],steel);
        }
        box(m,[wing,y-2.02,front+10.6],[1.51,.27,18.6],bronze,.17);
      }
    }
    return {storefront,finish,patch};
  }
  const spireReceiver=Object.freeze([-76,94,-151]);
  function spireWatchtower(m,panels){
    // Carry the receiver on the upper port terrace. Both the sight line
    // and the gimbal use this pivot, including in the collision pass.
    const [x,,z]=spireReceiver,iron='#343942',brass='#aa733c',clay='#80291e';
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
    const point=(i,y)=>{
      const [u,v]=corners[i%4],r=7-(y-25)/29;
      return [x+u*r,y,z+v*r];
    };
    for(let i=0;i<4;i++){
      tube(m,point(i,24),point(i,83),1.06,.66,iron,12);
      for(let j=0;j<4;j++){
        const y=25+14*j,a=point(i,y),b=point(i+1,y);
        tube(m,a,b,.46,.46,brass,8);
        tube(m,a,point(i,y+1),1.23-j*.1,1.23-j*.1,clay,12);
        const k=(i+j)%2;
        tube(m,point(i+k,y+.9),point(i+1-k,y+13.7),.38,.38,'#c7a778',8);
      }
      const [u,v]=corners[i];
      tube(m,point(i,72),[x+9*u,82,z+9*v],.5,.46,brass,8);
      box(m,[x+9*u,82,z+9*v],[1.6,1.4,1.6],iron);
      box(m,[x+9*u,82.2,z+9*v],[1.65,.58,1.65],'#ffd185',.98);
    }
    for(const dx of [-1,1]){
      tube(m,[x+dx,25,z],[x+dx,81,z],.16,.16,brass,8);
      tube(m,[x+dx*2.7,25,z+1],[x+dx*2.7,81,z+1],.58,.58,iron,10);
    }
    for(let y=26;y<81;y+=.85)box(m,[x,y,z],[2,.13,.14],steel);
    for(const y of [39,67,81]){
      box(m,[x,y,z],[13,.56,13],iron);
      for(const s of [-1,1]){
        box(m,[x+s*6.5,y,z],[.29,.73,13.4],brass);
        box(m,[x,y,z+s*6.5],[13.4,.73,.29],brass);
      }
    }
    box(m,[x,82,z],[18.6,1.4,18.6],clay);
    for(let i=-1;i<=1;i++){
      panels.patch(3,()=>box(m,[x+i*5.4,81,z],[5.24,1.2,16],iron),
        (a,b,c)=>[.5+(a-x-i*5.4)/5.24,.5+(c-z)/16]);
    }
    tube(m,[x,82,z],[x,86,z],6.8,4.6,iron,32);
    for(const y of [83,85])tube(m,[x,y,z],[x,y+.42,z],7,7,brass,32);
  }
  function spireQuays(){
    const m=mesh(),hull='#423f40',rim='#ac845b',roof='#79291d',window='#edc581',mast='#ab9079';
    const terraces=spireTerraces(m);
    m.canvasAssembly=m.canvasDepth=m.canvasLitHull=true;
    for(const side of [-1,1]){
      // Pressure arcades and balconies follow terraces along the cut face.
      for(let tier=0;tier<4;tier++){
        const x=side*(44+tier*12),y=-25+tier*14,z=-158+tier*4+(side<0?2*tier:0),span=22+3*tier+(side<0?6:0);
        // The deep service adits enter solid rock behind each outer balcony.
        tube(m,[x,y,z+12],[x+side*4,y+3,-80],6.2,7.4,rim,16);
        for(const end of [-1,1]){
          const xx=x+end*(span*.34);
          tube(m,[xx,y-5,z-18],[xx+side*9,y-20,-90],1.7,2.8,mast,12);
          tube(m,[xx,y-5,z-7],[xx+side*9,y-20,-90],.92,1.6,hull,10);
        }
        box(m,[x,y,z],[span,11,38],hull);
        box(m,[x,y+6.8,z-2],[span+4,1.6,42],roof);
        box(m,[x,y-6,z-6],[span+5,1.4,38],rim);
        terraces.storefront(x,y,z,span,tier,side);
        for(const j of [-1,1]){
          tube(m,[x+j*span*.45,y-8,z-20],[x+j*span*.45,y+6,z-20],.63,.63,mast,8);
          tube(m,[x+j*span*.45,y-7,z-17],[x+j*span*.45+side*5,y-16,z-4],.84,.84,rim,8);
        }
      }
      for(let z=-158;z< -95;z+=9){
        tube(m,[side*29,-16,z],[side*29,-16,z+8.5],1.25,1.25,rim,10);
        box(m,[side*25,-13,z],[1,1,3],window,.95);
      }
    }
    for(const side of [-1,1]){
      const x=side*47;
      tube(m,[x,-16,-141],[side*26,-11,-91],5,5.8,hull,18);
      for(let j=0;j<6;j++){
        const a=[x-side*3*j,-16+j*.7,-141+j*7],b=[a[0]-.5*side,a[1]+.2,a[2]+1.5];
        tube(m,a,b,5.5,5.5,rim,16);
      }
    }
    spireWatchtower(m,terraces);
    // The freight crane projects beyond the outer terrace, beside the packet berth.
    for(const x of [80,90])for(const z of [-177,-157]){
      tube(m,[x,-18,z],[x,48,z],1.1,1.1,mast,10);
      for(let y=-15;y<42;y+=11)tube(m,[x,y,z],[x===80?90:80,y+10,z],.6,.6,rim,8);
    }
    for(const x of [80,90]){
      tube(m,[x,48,-212],[x,48,-151],1.6,1.6,rim,10);
      tube(m,[x,48,-212],[x,58,-171],.7,.7,mast,8);
      tube(m,[x,58,-171],[x,48,-151],.7,.7,mast,8);
      tube(m,[x,48,-202],[x,20,-202],.3,.3,hull,6);
    }
    box(m,[85,19,-202],[13,2,3],roof);
    box(m,[85,15.6,-212],[8,7,8],hull);
    tube(m,[84,15.5,-210],[84,6,-172],2.5,3.2,rim,16);
    tube(m,[87,11,-211],[88,-12,-161],1.1,2.4,mast,10);
    box(m,[77,42,-180],[5.4,5.6,7.1],hull);
    box(m,[76.8,43,-183.7],[4.2,2.6,.4],window,.5);
    for(let z=-206;z< -153;z+=5){
      tube(m,[80,48,z],[90,48,z+5],.42,.42,mast,8);
      if(z%2)box(m,[85,47,z],[1.3,.7,.8],window,.95);
    }
    for(const x of [80,90])tube(m,[x-.7,46,-202],[x+.7,46,-202],1.4,1.4,hull,16);
    for(let y=2;y<40;y+=2)tube(m,[79.4,y,-178],[81,y,-178],.12,.12,mast,6);
    terraces.finish();
    return m;
  }
  // A quarried face rather than a scaled belt fragment. The structure,
  // collision visitor and notebook share these coordinates in metres.
  function verdantBasalt(){
    const m=mesh(),rand=grow(24113),count=49,centre=[0,1,16];
    m.verdantStone=m.canvasAssembly=m.canvasDepth=m.canvasLitHull=true;
    m.uv=[];m.surfaceAtlas='art/verdant-basalt.webp';
    const ink='#42474a',mid='#595956';
    // Shear each bed relative to its neighbour. Narrow beds form the
    // recessed seams between the thicker sections. Leave the cut clear.
    const columns=Array.from({length:count},(_,i)=>{
      const a=(i+.57*rand())*TAU/count;
      return {x:Math.sin(a),z:-Math.cos(a),cut:rand()*18-9,tilt:rand()*4};
    });
    const point=(x,y,z)=>{
      const mastCut=x< -36&&y>42?Math.min(22,(y-42)*3,(-36-x)*2):0;
      const front=-99+Math.max(0,Math.abs(x)-68)*.30+mastCut;
      return [x,y,Math.max(z,front-5*Math.sin(.12*x+.04*y))];
    };
    const beds=[[-135,.19],[-120,.42],[-93,.66],[-90,.64],[-74,.86],[-55,.93],[-52,.90],
      [-35,.965],[-14,1],[3,1],[18,.975],[22,.94],[47,.92],[61,.85],[66,.79],[87,.72],
      [116,.53],[124,.45],[148,.22]];
    let last;
    for(const [y,r] of beds){
      const ring=columns.map(c=>{
        const width=(147+c.cut+rand()*9)*r;
        const x=c.x*width-y*.14,z=c.z*width*.88+16;
        return point(x,y+.159*x+.082*z+c.tilt+(rand()-.5)*2,z);
      });
      if(last)join(m,last,ring,mid);
      else cap(m,ring,ink,0,centre);
      last=ring;
    }
    cap(m,last,mid,0,centre);
    // Split ledges jut from the cut. Sink each block's back edge deep
    // into its bed so there is no daylight beneath an unsupported spur.
    function ledge(x,y,z,w,h,d){
      const p=[x,y,z],slope=.1+rand()*.27,run=rand()*.35-.17;
      const section=[[-.95,-.38],[-.55,-1],[.59,-.94],[1,-.29],[.86,.72],[.29,1],[-.73,.77]];
      const slice=(s,depth)=>section.map(([a,b])=>{
        const dx=w*(a*s+rand()*.2-.1);
        return point(x+dx+depth*run,y+h*(b*s+rand()*.18-.09)+slope*dx,z+depth+rand()*h*.45);
      });
      const foot=slice(1,d),shoulder=slice(.97,0),front=slice(.7,-d*.48);
      join(m,foot,shoulder,ink);join(m,shoulder,front,mid);
      cap(m,front,mid,0,p);cap(m,foot,ink,0,p);
    }
    for(const side of [-1,1]){
      for(let i=0;i<19;i++){
        const y=-53+rand()*121,x=side*(69+rand()*(55-.25*Math.abs(y)));
        ledge(x,y,-64+Math.abs(x)*.11+Math.abs(y)*.24,9+rand()*17,5+rand()*17,51);
      }
      for(let i=0;i<9;i++){
        const y=i<5?-49-rand()*25:58+rand()*22;
        ledge(side*(7+rand()*65),y,-64,11+rand()*21,5+rand()*13,56);
      }
      for(const [x,y] of [[62,-27],[38,-32],[17,-49],[80,19],[52,53],[18,41]])
        ledge(x*side,y,-92,16,10,54);
    }
    // Map in a common plane across neighbouring facets. On deep side
    // cuts turn to the dominant normal to keep crystals at the same scale.
    for(let i=0;i<m.p.length;i+=9){
      const [x,y,z]=m.n.slice(i,i+3).map(Math.abs);
      const axis=z>=x&&z>=y?2:x>=y?0:1;
      const tone=.72+rand()*.27;
      for(let j=i;j<i+9;j+=3){
        const u=m.p[j+(axis===0?2:0)],v=m.p[j+(axis===1?2:1)];
        m.uv.push(.5+u/360,.5-v/360);
        for(let k=0;k<3;k++)m.c[j+k]*=tone;
      }
    }
    return m;
  }
  function verdantColony(){
    const m=mesh(),rand=grow(48717);
    m.verdantWorks=m.canvasAssembly=m.canvasDepth=m.canvasLitHull=true;
    m.uv=[];m.surfaceAtlas='art/verdant-rooms.webp';
    const black='#13161b',frame='#353940',rim='#68686a',iron='#50545b',rail='#e39426';
    const oxide='#694539',pipe='#975a35',warm='#fff2ca',seal='#222328';
    const block=(x,y,z,w,h,d,c,e=0)=>box(m,[x,y,z],[w,h,d],c,e);
    // External access: steel decking, kick plates, two levels of rail and
    // triangulated feet. Widths stop outside the clearance of the pilot's bay.
    function walk(x,y,z,w,d=4){
      block(x,y,z+d*.5,w,.53,d,iron);
      block(x,y+.38,z,w,.35,.28,rail,.08);
      for(const dy of [1.35,2.55])block(x,y+dy,z,w,.15,.16,rail,.09);
      const steps=Math.ceil(w/4.5);
      for(let i=0;i<=steps;i++){
        const u=x+(i/steps-.5)*(w-.3);
        block(u,y+1.32,z,.17,2.63,.16,rail,.08);
        if(i%2===0)tube(m,[u,y-.19,z+.18],[u,y-2.9,z+d],.25,.29,frame,5);
      }
    }
    function vent(x,y,z,w,h){
      block(x,y,z,w,h,2,iron);block(x,y,z-1,w-.35,h-.38,.24,black);
      const n=Math.round(w/.78);
      for(let i=0;i<n;i++)block(x+((i+.5)/n-.5)*(w-.32),y,z-1.21,.21,h-.28,.35,rim);
      for(const dy of [-.3,.3])block(x,y+h*dy,z-1.36,w,.12,.21,frame);
    }
    // Copper risers go through the stone to the pressure lock. Sleeve each
    // joint and turn the bends in three sections, including the end elbows.
    function riser(path,r){
      const segment=(a,b)=>{
        tube(m,a,b,r,r,pipe,9);
        if(Math.hypot(...sub(a,b))<4*r)return;
        const u=scale(unit(sub(a,b)),.32*r);
        for(const pt of [a,b])tube(m,add(pt,u),sub(pt,u),r*1.18,r*1.18,iron,9);
      };
      let prior=path[0];
      for(let i=1;i<path.length-1;i++){
        const p=path[i],a=add(p,scale(unit(sub(path[i-1],p)),r*1.7)),b=add(p,scale(unit(sub(path[i+1],p)),r*1.7));
        segment(prior,a);
        for(let j=1;j<=3;j++){
          const t=j/3,q=add(add(scale(a,(1-t)**2),scale(p,2*t*(1-t))),scale(b,t*t));
          segment(j===1?a:prior,q);prior=q;
        }
      }
      segment(prior,path.at(-1));
    }
    function room(x,y,z,w,cell){
      const h=5.95,a=w*.5,b=h*.5,start=m.e.length;
      // Recess the picture plane behind the mullions. The sill, ribs, lintel
      // and partition walls occlude a different part at every approach angle.
      quad(m,[x-a,y-b,z],[x-a,y+b,z],[x+a,y+b,z],[x+a,y-b,z],
        cell>=12?'#759758':cell>=4&&cell<8?'#e6b87c':'#89b8d1',.52);
      for(let i=start;i<m.e.length;i++){
        m.uv[2*i]=(cell%4+(m.p[i*3]<x?.025:.975))/4;
        m.uv[2*i+1]=(Math.floor(cell/4)+(m.p[i*3+1]>y?.032:.972))/4;
      }
      block(x,y,z-.87,.21,h,.17,frame);
      block(x,y+1.58,z-.91,w,.22,.2,frame);
      block(x-a,y,z-.64,.63,7.5,1.59,seal);
      block(x-a,y,z-1.48,.30,7.36,.23,iron);
    }
    function gallery(side,level,x,y,z,w){
      block(x,y,z+17,w,10.7,33.8,frame);
      // Two box girders and the floor join the gallery to the mined shelf.
      for(const dy of [-4.04,4.12]){
        block(x,y+dy,z-1,w,1.12,3.05,seal);
        block(x,y+dy-.34,z-2.52,w,.18,.26,rim);
      }
      block(x,y+5.42,z+4,w+1.6,1.05,13,iron);
      block(x,y+5.9,z-2.43,w+1.64,.31,.26,rim);
      const row=(side<0?[[4,8,9,0,6,7,5],[1,3,13,14,2,4,11],[0,9,7,5,11,10,8],[2,0,6,4,8,11,1]]:
        [[8,9,10,12,15,5],[3,1,7,6,10,8],[0,2,4,5,9,1]])[level];
      const pitch=(w-3)/row.length;
      for(let i=0;i<row.length;i++)room(x+pitch*(i+.5-row.length*.5),y,z,pitch,row[i]);
      for(const sign of [-1,1]){
        const xx=x+sign*w*.5;
        block(xx,y,z-1,1.5,10.9,3.54,iron);
        block(xx,y,z-2.78,.64,9.3,.23,black);
        block(x+sign*w*.29,y+4.1,z-2.63,3.9,.91,.4,black);
        block(x+sign*w*.29,y+4.07,z-2.88,2.62,.54,.25,warm,1.52);
        for(let i=0;i<5;i++){
          block(xx,y,z+3.6+i*6.45,.55,9.48,5.99,shade(iron,.77+.32*rand()));
          block(xx,y,z+1+i*6.45,1.16,10.8,.35,rim);
        }
        tube(m,[xx,y-5.62,z+1.33],[xx,y+6.3,z+1.33],.81,.81,pipe,8);
      }
      walk(x,y-5.26,z-5,w+2.38,5.72);
    }
    tube(m,[0,0,-72],[0,0,-110],25,22,frame,24);
    block(0,20,-101,84,9,24,seal);
    for(const y of [15.7,24])block(0,y,-115,81,1,5,iron);
    for(let i=-4;i<4;i++){
      const a=i*9;
      tube(m,[a,16,-116],[a+4.5,23,-116],.52,.52,rim,6);
      tube(m,[a+4.5,23,-116],[a+9,16,-116],.52,.52,iron,6);
    }
    // Twin heat exchangers above the lock with independent inspection lamps.
    for(const side of [-1,1]){
      vent(side*6.33,25.3,-119,11.73,6.4);
      block(side*7.2,29.05,-119,2,.49,.85,warm,1);
      const west=side<0,x=west?-51.8:50.35,w=west?44:38,levels=west?4:3;
      const top=levels*11.5-2;
      for(let i=0;i<levels;i++)gallery(side,i,x,3.5+11.5*i,-122+1.7*i,w);
      // Lateral and upper connections to the tunnel are outside its mouth.
      for(let j=0;j<2;j++){
        const a=side*(27.4-j*2.3),y=top-j*2.55;
        riser([[x,y,-105],[a,y,-105],[a,30-j*2.3,-105],[side*(18-j*2.2),30-j*2.3,-105],[side*(18-j*2.2),19,-105]],.97);
      }
      vent(x+side*9.2,top+3.6,-111,10.8,5.8);
      walk(x+side*6,top+.5,-116,21,6);
      for(let i=0;i<3;i++){
        const u=x+side*(5.7+3.55*i);
        tube(m,[u,top,-108],[u,top+8+i,-108],.34,.21,rim,7);
        block(u,top+8+i,-108,.42,.56,.42,amber,.93);
      }
      // Service plant, safety cage and brake drum below each bridge wing.
      block(x,-13,-89,w-1,22,59,frame);
      for(let j=0;j<3;j++)for(let i=0;i<4;i++){
        const xx=side*(35.9+i*5.7),y=-5.43-j*6.4;
        block(xx,y,-120,5.52,6.17,4,shade(oxide,.77+.29*rand()));
        block(xx+side*1.6,y+1.51,-122,.9,.48,.29,seal);
      }
      block(side*30,-10,-120,5.7,15,7,seal);
      const drum=(z,len,r,c)=>tube(m,[side*30,-6,z],[side*30,-6,z+len],r,r,c,20);
      drum(-129,9,3,iron);drum(-130,1.2,3.38,pipe);drum(-130.33,.38,2.67,black);
      drum(-130.64,.4,1.78,iron);drum(-130.96,.39,.96,pipe);
      walk(side*30,-10,-131,9,8);
      walk(side*46,-22,-124,36,7);
      vent(side*48,-18.7,-123,8.4,5.7);
      block(side*39,-16,-123,3.75,8,2.5,black);
      block(side*39,-12.8,-124.6,2,.35,.29,warm,1.18);
      const u=side*(west?68:64);
      tube(m,[u,-24,-110],[u,31,-110],5.48,5.48,iron,16);
      for(let y=-24;y<=25;y+=5.83)tube(m,[u,y,-110],[u,y+.78,-110],6.04,6.04,y<0?rail:rim,16);
      riser([[u,-18,-110],[u,-18,-119],[u,-8,-119],[side*81,-8,-119],[side*81,-8,-69]],1.14);
      for(let k=0;k<2;k++)riser([[side*(34+k*3),-17,-113],[side*(34+k*3),-30,-113],[side*(24+k*3),-41,-111],[side*(24+k*3),-41,-67]],.99);
      block(side*20,-18.7,-114,13,4.4,24,iron);
      block(side*20,-18.7,-126,2.86,.68,.53,warm,1.5);
      block(side*36,-46,-87,26,4.08,37,frame);
      walk(side*36,-43.75,-107,26,4);
      block(side*43,-41.3,-104,5.12,4.5,4.02,iron);
      tube(m,[side*32,-44,-105],[side*32,-37,-105],.25,.19,rim,6);
      block(side*32,-37,-105,1.48,.51,.57,warm,1.32);
    }
    // Exposed lift drums, inspection ladders and the side-wall vent banks.
    // The two drums sit outside the main pressure castings, on the same
    // pad as the pipe collars. A second ledge carries the return below.
    for(const side of [-1,1]){
      const west=side<0,x=side*(west?66:63),front=-126.5;
      tube(m,[x,-22.5,-120],[x,-1.94,-120],5.04,5.04,frame,18);
      for(let i=0;i<9;i++){
        const a=i*Math.PI/8,X=x+5.14*Math.cos(a),Z=-120-5.14*Math.sin(a);
        tube(m,[X,-21,Z],[X,-2,Z],.25,.25,rim,6);
        if(i%2)block(X,-6.7,Z,.38,.82,.19,warm,.62);
      }
      for(const y of [-21,-19.9,-13,-11,-4]){
        tube(m,[x,y,-120],[x,y+.71,-120],5.67,5.67,y===-11?rail:rim,18);
      }
      // Pin the raised return to a solid bracket on the outer wall.
      const end=side*(west?81:78);
      block(end,-9,-100,5.42,9.5,39,frame);
      walk(end,-6.82,-121,9,4);
      tube(m,[end,-6.5,-115],[end,-1.42,-115],.18,.18,rim,6);
      block(end,-1.5,-115,1.34,.47,.45,warm,1);
      const wall=side*(west?75.67:71.68);
      for(let j=0;j<2;j++){
        const y=5.3+12*j;
        tube(m,[wall,y-3,-118],[wall,y+6,-118],.89,.89,pipe,9);
        tube(m,[wall,y+6,-118],[wall,y+9,-113],.89,.89,pipe,9);
        for(let i=0;i<7;i++)
          block(wall,y-1+i*.86,-109,.47,.31,9.7,rim);
      }
      // Recesses, slides and blocks for the mooring cable drums.
      for(const y of [-4,-9.2,-15.9])
        block(side*42.98,y,-122.27,22,.31,.37,frame);
      block(side*54,-13,-122.4,.66,20,1.1,rim);
      block(side*55.5,-13,-122.5,.52,20,1.1,seal);
      for(let j=0;j<6;j++){
        const z=-127.9+j*.92;
        tube(m,[side*30,-6,z],[side*30,-6,z+.5],3.33,3.33,j%2?rim:black,16);
      }
      tube(m,[side*30,-6,-131],[side*30,-6,-131.39],.67,.62,rim,10);
      for(const u of [26.5,33.5]){
        block(side*u,-6,front,1.01,7,2.98,iron);
        block(side*u,-6,front-1.57,.56,5.38,.35,pipe);
      }
      for(const u of [29,39,52,62]){
        tube(m,[side*u,-22,-121],[side*u,-31,-92],.75,.52,iron,6);
        block(side*u,-23.5,-121,1.69,3.53,1.64,frame);
      }
      // From the side this shaft and ladder tie both landings to the cut.
      const ladder=side*45;
      block(ladder,-33,-103,4.9,24,5.4,seal);
      for(const offset of [-.95,.95])block(ladder+offset,-33,-106,.16,21,.22,rail);
      for(let i=0;i<20;i++)block(ladder,-42+i,-106,1.93,.14,.18,rim);
      block(side*27,-39.55,-104,5.35,7.48,6,frame);
      block(side*27,-39.55,-107,3.83,6.53,.32,black);
      block(side*27,-36.58,-107.21,3.28,.27,.17,warm,1.12);
    }
    // A pair of maintenance adits joins a zigzagging scaffold above the
    // eastern gallery. Each slab is socketed in the cliff behind the door.
    for(const [x,y,w] of [[25,54,19],[15,63,13],[38,49,8]]){
      block(x,y-1,-86,w,1.9,42,iron);
      block(x,y+3,-89,5.6,7.12,31,frame);
      block(x,y+2.84,-104.71,3.75,5.77,.52,black);
      block(x,y+5.35,-105,2.14,.39,.38,warm,1.43);
      walk(x,y,-108,w,5.3);
    }
    for(const pos of [[20,54,63],[34.6,49,54]]){
      const [x,y,end]=pos;
      for(let i=0;i<2;i++)block(x+1.6*i,.5*(end+y),-108,.16,end-y,.18,rail);
      for(let j=y;j<end;j++)block(x+.8,j+.3,-108,1.8,.19,.18,rim);
    }
    const mast=[-54,68,-96];
    for(const side of [-1,1]){
      tube(m,[-54+side*7,42,-102],mast,1.25,.85,rail,12);
      tube(m,[-54+side*7,42,-96],mast,1.25,.85,iron,12);
    }
    return m;
  }
  function quietLandingHub(){
    const m=mesh(),body='#657677',dark='#344249',copper='#a26b46',glazing='#8bb1b2';
    disc(m,-1.2,-.73,.4,1.04,dark,28);
    disc(m,-.73,.36,1.04,1.04,body,32);
    disc(m,.36,.57,1.04,.88,copper,32);
    disc(m,.57,1.22,.88,.73,body,32);
    for(let i=0;i<28;i++){
      const a=TAU*i/28;
      for(const y of [-.45,-.22,.01,.7,.92]){
        const radius=y>.5?.85-(y-.57)*.23:1.047;
        box(m,radial(a,radius,y),[.04,.09,.145],i%4?glazing:'#e5a766',i%4?.22:.42,-a);
      }
    }
    for(const y of [-.69,.23,.52,1.16])ring(m,y>1?.75:1.04,.036,y,36,dark);
    const end=[-26/45,172/45,442/45],origin=[0,.16,.83];
    const axis=unit(sub(end,origin)),side=unit(cross(axis,[0,1,0])),up=unit(cross(side,axis));
    const at=q=>add(origin,scale(sub(end,origin),q));
    tube(m,origin,end,.17,.17,dark,18);
    for(const sign of [-1,1]){
      const off=scale(side,sign*.34);
      tube(m,add(origin,off),add(end,off),.058,.058,body,10);
      for(let i=0;i<15;i++){
        const a=add(at(i/15),off),b=add(at((i+1)/15),off);
        tube(m,add(a,scale(up,.20)),add(b,scale(up,-.20)),.022,.022,copper,6);
        tube(m,add(a,scale(up,-.20)),add(b,scale(up,.20)),.022,.022,body,6);
      }
    }
    for(let i=1;i<15;i++){
      const a=at(i/15);tube(m,a,add(a,scale(axis,.068)),.21,.21,body,16);
      if(i%3===0)tube(m,add(a,scale(up,.23)),add(a,scale(up,.27)),.06,.06,'#d5c896',8,.68);
    }
    return m;
  }
  function slateLandingWorks(){
    const m=mesh(),plating='#7b8c87',ceramic='#abb3a4',oxide='#874d36',rim='#b78952',shadow='#29373c';
    // Landing approaches from -Z. The concourse stretches above the lock
    // and a freight trolley crosses under the windows on a separate rail.
    // The 112 m mouth puts the back of the gallery at station z=-75.3.
    // Both the station block and the solid cap must sit beyond it.
    box(m,[0,-4,.5],[58,43,147],plating);
    tube(m,[0,0,-68],[0,0,-74],22,21,shadow,24);
    for(const side of [-1,1]){
      const x=side*52;
      box(m,[x,-17,2],[35,5,116],shadow);
      box(m,[x+side*18,-14,2],[4.5,2.2,121],oxide);
      tube(m,[x+side*20,-10,-56],[x+side*20,-10,60],.46,.46,ceramic,7);
      for(let z=-55;z<=60;z+=8)tube(m,[x+side*20,-15,z],[x+side*20,-9.8,z],.4,.4,plating,7);
      for(const z of [-41,-13,15,43]){
        tube(m,[x,-35,z],[x,-18,z],10,13,plating,20);
        tube(m,[x,-18,z],[x,4,z],13,13,ceramic,20);
        tube(m,[x,4,z],[x,8,z],13,6,shadow,20);
        for(const y of [-28,-21,-12,1])tube(m,[x,y,z],[x,y+.9,z],13.1,13.1,rim,20);
        tube(m,[x,7,z],[x+side*12,13,z],1.3,1.3,rim,9);
        for(const dy of [-7,-5])tube(m,[x+side*13,dy,z-14],[x+side*13,dy,z+14],.62,.62,oxide,8);
      }
      for(const z of [-53,-25,3,31,58]){
        tube(m,[side*23,-19,z],[side*76,-7,z],2.4,2.4,shadow,8);
        tube(m,[side*23,16,z+10],[side*74,-7,z],1.8,1.8,ceramic,8);
      }
    }
    for(const [x,z,height] of [[-29,56,87],[39,67,68]]){
      tube(m,[x,-34,z],[x,-13,z],12,18,shadow,24);
      tube(m,[x,-13,z],[x,height-17,z],18,13,plating,28);
      for(let y=0;y<height-16;y+=11)tube(m,[x,y,z],[x,y+1.3,z],18-y*.055,18-y*.055,rim,28);
      tube(m,[x,height-17,z],[x,height-10,z],14,9,ceramic,28);
      tube(m,[x,height-10,z],[x,height,z],6,6,oxide,20);
      for(let j=0;j<7;j++){
        const a=j*TAU/7,dx=Math.cos(a),dz=Math.sin(a);
        tube(m,[x+18.1*dx,-9,z+18.1*dz],[x+13.3*dx,height-18,z+13.3*dz],.74,.74,shadow,7);
      }
      for(const side of [-1,1])tube(m,[x+side*10,-10,z-14],[x+side*7,height-12,z-11],1,1,rim,8);
    }
    box(m,[0,25,-48],[144,13,32],shadow);
    box(m,[0,33,-48],[151,3.4,37],ceramic);
    // The covered arcade is glazed in short bays with shades and mullions.
    for(let bay=-3;bay<=3;bay++){
      const x=bay*20;
      tube(m,[x-9.8,33,-49],[x+9.8,33,-49],6,6,plating,16);
      box(m,[x,28,-64.8],[.7,10,1.6],oxide);
      box(m,[x,20.6,-65.4],[18.5,.65,2.3],rim);
    }
    for(let x=-68;x<=68;x+=5){
      const warm=x%3===0?'#bd885d':x%7===0?'#384348':'#57797c';
      box(m,[x,25,-64.1],[3.7,5.6,.4],warm,.30);
      box(m,[x,24,-31.8],[3.6,4,.4],warm,.24);
      box(m,[x,25.8,-64.5],[3.7,.35,.5],shadow);
      if(x%3===0)box(m,[x,24.1,-64.5],[.3,4,.5],oxide);
      box(m,[x,17.4,-65],[.8,2,3.6],oxide);
    }
    // Cantilever the rail past the pressure collar. Its lower flange
    // carries the trolley wheels at y=27 on either side of the lock.
    for(const z of [-97,-91]){
      box(m,[0,26.7,z],[139,.6,2.2],rim);
      box(m,[0,28.15,z],[139,2.3,.42],shadow);
      box(m,[0,29.5,z],[139,.42,1.7],plating);
      box(m,[0,34.2,z],[139,.53,.67],oxide);
      for(let i=-11;i<12;i++){
        const x=i*6;
        tube(m,[x-3,29.6,z],[x+3,34.2,z],.21,.21,ceramic,6);
        box(m,[x-3,32,z],[.38,4.45,.49],shadow);
        box(m,[x,28.5,z-.25],[2.4,.32,.2],i%3?shadow:'#fbad64',i%3?0:.88);
      }
    }
    for(let x=-66;x<=66;x+=22){
      box(m,[x,34,-80],[1.6,1.2,36],shadow);
      tube(m,[x,34.2,-97],[x,30,-91],.45,.45,oxide,8);
      tube(m,[x,29.9,-97],[x,34,-91],.36,.36,plating,8);
      tube(m,[x,34,-94],[x,40,-55],.34,.34,rim,8);
      box(m,[x,36,-61],[1.1,8,.93],plating);
      box(m,[x,40.3,-61],[.67,.46,.67],'#ff4b29',1);
    }
    for(const side of [-1,1]){
      const x=side*69;
      box(m,[x,27.5,-94],[1.1,6.8,9.3],oxide);
      for(let i=0;i<4;i++)box(m,[x,25+i*1.55,-98.72],[1.16,.72,.22],'#ffd788',.75);
      // Maintenance galleries beside the mouth, outside the swept hull.
      const at=side*25;
      box(m,[at,2,-84],[6,17,13],shadow);
      for(const y of [-5,1,7]){
        box(m,[at,y,-91],[8,.6,3],ceramic);
        for(let i=-3;i<=3;i+=2)box(m,[at+i,y+1.1,-92.3],[.09,2.1,.1],rim);
        box(m,[at,y+2,-92.3],[7.7,.11,.12],rim);
        for(let i=-2;i<=2;i++)box(m,[at+i*1.08,y+2,-90.62],[.86,1.42,.28],i%2?'#48717a':'#dfae74',i%2?.23:.55);
        tube(m,[at,y-.5,-90],[at+side*3,y-4,-78],.38,.38,oxide,6);
      }
      for(let i=0;i<3;i++){
        const u=side*(30+i*1.5);
        tube(m,[u,-12,-82],[u,14,-82],.63,.63,i===0?oxide:plating,9);
        for(let y=-11;y<=14;y+=5)tube(m,[u,y,-82],[u,y+.35,-82],.76,.76,rim,9);
        tube(m,[u,14,-82],[u,20,-63],.63,.63,ceramic,9);
      }
    }
    return m;
  }
  function slateFreightTrolley(){
    const m=mesh(),steel='#545c5e',frame='#302d29',paint='#b76331';
    box(m,[0,0,0],[9.8,1.8,9.4],frame);
    box(m,[0,-3.65,0],[8.2,5.25,7.7],paint);
    for(const side of [-1,1]){
      const z=side*3.93;
      for(let i=-6;i<=6;i++)box(m,[i*.56,-3.65,z],[.16,4.73,.21],'#743825');
      for(const y of [-1.2,-6.13])box(m,[0,y,z],[8.3,.33,.44],steel);
      box(m,[0,-3.42,z+side*.22],[2.4,1.44,.08],'#d7ba89');
      for(let j=0;j<7;j++)box(m,[-.8+j*.25,-3.45,z+side*.29],[j%2?.07:.17,.81,.07],frame);
      for(const x of [-3.8,3.8]){
        box(m,[x,-3.7,z],[.56,5.5,.57],frame);
        box(m,[x,1.86,side*4.37],[.72,3.26,.37],steel);
        tube(m,[x,3.2,side*3.36],[x,3.2,side*4.04],.6,.6,frame,16);
        tube(m,[x,3.2,side*3.41],[x,3.2,side*4.7],.21,.21,'#c48641',10);
        box(m,[x,.1,side*4.75],[1.1,.46,.26],'#ffe2ab',1);
      }
    }
    return m;
  }
  // The Juniper approach study is seen looking down local +Z. Two
  // strapped water vessels sit ahead of the existing heat exchanger
  // galleries. Keep the octagonal throat and the cargo stop untouched.
  function juniperApron(m){
    const blue='#172c45',rim='#506277',metal='#94a0a5',white='#d4d1bd',
      oxide='#b7602e',copper='#bf7952',yellow='#eda745',shadow='#111b25';
    const strut=(a,b,r=.22,c=metal)=>tube(m,a,b,r,r,c,6);
    const lamp=(p,s,c=amber)=>box(m,p,s,c,1);
    // Raised pressure seal wraps the existing gallery's lip at -120.
    const section=(w,h,c,z)=>[[-w+c,-h],[w-c,-h],[w,-h+c],[w,h-c],[w-c,h],[-w+c,h],[-w,h-c],[-w,-h+c]].map(([x,y])=>[x,y,z]);
    const back=section(22.3,14.9,4,-86),outer=section(22.3,14.9,4,-119);
    const edge=section(21.6,14.3,3.8,-120.1),inner=section(18.1,10.7,3.6,-120.2);
    join(m,back,outer,blue);
    join(m,outer,edge,metal);
    for(let k=0;k<8;k++){
      const j=(k+1)%8;
      quad(m,edge[k],inner[k],inner[j],edge[j],k===3||k===5?white:k%2?rim:blue);
    }
    for(const s of [-1,1]){
      box(m,[s*20.1,4.1,-120.28],[3.2,5.6,.19],white);
      for(let k=0;k<3;k++){
        const y=1.3-k*2;
        quad(m,[s*18.5,y,-120.43],[s*21.65,y+2.4,-120.43],[s*21.65,y+3.4,-120.43],[s*18.5,y+1,-120.43],yellow,0,[0,0,-115]);
      }
      for(let j=0;j<4;j++){
        const z=-114+j*7;
        lamp([s*15.32,2.4,z],[.35,.46,1.1],ice);
        lamp([s*13.2,-8.65,z],[.44,.32,2.3],ice);
      }
      for(let k=0;k<7;k++)box(m,[s*(3+k*2),13.2,-120.38],[1.87,1.1,.32],k%2?metal:white);
      for(const y of [-5.4,5.4])for(const x of [18.8,21])tube(m,[s*x,y,-120.22],[s*x,y,-120.58],.23,.23,rim,6);
    }
    box(m,[0,11.6,-120.5],[10,2.15,1.6],shadow);
    lamp([0,11.6,-121.4],[4.6,.7,.24]);
    box(m,[0,-12.8,-120.4],[23,1.2,1.2],metal);
    for(const s of [-1,1]){
      const at=(x,y,z)=>[s*x,y,z];
      // Shadowed pressure bay, cradle and four steel tension straps.
      box(m,at(48,-6,-72),[43,23,3.6],shadow);
      box(m,at(48,-16.4,-81),[44,2,20],rim);
      for(const x of [30,40,57,66]){
        box(m,at(x,-13,-81),[1.8,7,10],metal);
        strut(at(x,-15,-90),at(x,-8,-83),.56,white);
      }
      const tank=(a,b,r,q,color)=>tube(m,at(a,-5,-81.6),at(b,-5,-81.6),r,q,color,24);
      for(const [a,b,r,q,c] of [[29,30,1.5,4.3,rim],[30,32,4.3,6,white],[32,35,6,6.6,white],
        [35,42,6.6,6.6,white],[42,54,6.6,6.6,blue],[54,61,6.6,6.6,white],
        [61,64,6.6,6,white],[64,66,6,4.3,white],[66,67,4.3,1.5,rim]])tank(a,b,r,q,c);
      for(const x of [35.7,41,55,60.3]){
        tank(x-.66,x+.66,6.84,6.84,shadow);
        tank(x-.35,x+.35,7.06,7.06,metal);
        box(m,at(x,-5.1,-88.7),[1.2,1.7,.48],rim);
        for(const y of [-4.6,-5.6])box(m,at(x,y,-89),[.51,.42,.22],white);
      }
      // Enamel water mark on the dark centre band.
      const drop=[[0,2.6],[1.6,0],[1.6,-.9],[.8,-1.7],[0,-1.9],[-.8,-1.7],[-1.6,-.9],[-1.6,0]];
      cap(m,drop.map(([x,y])=>at(48+x,-5+y,-88.3)),white,.18,at(48,-5,-80));
      // Recessed blue centre of the station's water mark.
      cap(m,drop.map(([x,y])=>at(48+x*.58,-5.16+y*.64,-88.38)),blue,0,at(48,-5,-80));
      for(const x of [27,69]){
        const z=-84;
        // Supply and return with flanged bends and isolation valves.
        const points=[at(x===27?30:66,-5,-81.6),at(x,-5,-81.6),at(x,-6,z),at(x,-12,z),
          at(x-1,-13,z),at(x-3,-13,z),at(x-4,-13,z+1),at(x-4,-13,-70)];
        for(let j=1;j<points.length;j++)strut(points[j-1],points[j],.82,copper);
        for(const y of [-6.5,-10.8])strut(at(x,y,z),at(x,y+.7,z),1.1,metal);
        tube(m,at(x,-8,z),at(x,-8,z-1.4),.78,.57,oxide,10);
      }
      box(m,at(49,3,-82),[45,1.4,9],blue);
      strut(at(29,2.2,-86),at(65,2.2,-86),.58,copper);
      for(const x of [32,45,58,64])strut(at(x,2.2,-86),at(x,3.8,-86),.33,metal);
      // Open radiator trusses are silhouetted against the sky.
      for(const y of [9,16.5])for(const z of [-71,-66])strut(at(34,y,z),at(61,y,z),.42,metal);
      for(let i=0;i<4;i++){
        const x=34+9*i;
        strut(at(x,6,-71),at(x,16.5,-71),.46,rim);
        strut(at(x,16.5,-71),at(x,16.5,-66));
        strut(at(x,16.5,-66),at(x,8,-66),.34,rim);
        if(i===3)continue;
        strut(at(x,9,-71),at(x+9,16.5,-71),.27,white);
        strut(at(x,16.5,-71),at(x+9,9,-71),.27,white);
        for(let j=0;j<5;j++)box(m,at(x+4.5,10+j*1.26,-66),[8.5,.83,2.6],blue);
      }
      for(const x of [30,74]){
        strut(at(x,x===30?5.5:11.5,-84),at(x,13.8,-84),.35,metal);
        box(m,at(x,13.6,-84),[1.6,1.1,1.6],blue);
        lamp(at(x,14.55,-84),[1,.95,1],'#ff4936');
      }
      for(const x of [33,52,65]){
        lamp(at(x,-15.35,-89),[2.3,.44,.6]);
        box(m,at(x,6.4,-88.62),[2.4,.87,.32],blue);
      }
    }
    // Carry the load from the protruding collar back to the central keel.
    for(const s of [-1,1]){
      const bay=(x,y,z)=>[s*x,y,z];
      for(const x of [8,15]){
        strut(bay(x,-14,-113),bay(x,-20,-49),.94,rim);
        strut(bay(x,-14,-113),bay(x,-14,-49),.64,copper);
        for(let k=0;k<5;k++)strut(bay(x,-14,-102+k*11),bay(x,-16-k,-99+k*11),.6,metal);
      }
      for(let i=0;i<4;i++){
        const z=-114+8*i;
        box(m,bay(21,0,z),[3.5,18,1],rim);
        box(m,bay(20,13,z),[2.4,3.6,1.3],rim);
        box(m,bay(9,14.9,z),[18,.72,1.3],metal);
      }
      for(const y of [-7.7,6.5]){
        strut(bay(23.7,y,-117),bay(23.7,y,-76),.68,copper);
        for(const z of [-117,-76])strut(bay(23.7,y,z),bay(z===-117?21:13,y,z),.68,copper);
        for(let i=0;i<5;i++)strut(bay(23.7,y,-116+8*i),bay(23.7,y,-115+8*i),.98,metal);
      }
      // Traverse and ventilated panels under the handling deck.
      for(const x of [36,56,68]){
        box(m,bay(x,-18.9,-22),[1.8,2.7,95],rim);
        strut(bay(x,-20.5,-69),bay(x,-20.5,23),.6,oxide);
        for(let i=0;i<6;i++)box(m,bay(x,-20,-63+16*i),[2.7,3,2.8],metal);
      }
      for(let i=0;i<5;i++){
        const z=-57+16*i;
        box(m,bay(46,-18.74,z),[16,.55,13],blue);
        for(let j=0;j<6;j++)box(m,bay(46,-19.2,z-5+j*2),[13,.6,.68],rim);
        box(m,bay(62,-18.9,z),[8,1,11],i%2?rim:metal);
      }
      // Thermal panels in the top of the crane bed.
      for(let j=0;j<2;j++){
        const x=33+34*j,y=8.6+3*j;
        for(let k=0;k<4;k++){
          const z=-55+k*9.5;
          box(m,bay(x,y,z),[23,.4,8.2],blue);
          for(let i=0;i<6;i++)box(m,bay(x,y+.32,z-3+i*1.2),[21,.5,.57],rim);
        }
        strut(bay(x-12,y+.6,-83),bay(x-12,y+.6,-22),.45,copper);
        for(const z of [-82,-77,-62,-50,-27]){
          box(m,bay(x-12,y+.5,z),[1.55,1.3,1.5],metal);
        }
      }
      // The feed runs along the reveal, below the antenna traverse.
      const ends=[bay(18,15,-94),bay(18,17,-94),bay(16,19,-94),bay(12,19,-94),bay(10,19,-92),bay(10,19,-25),bay(10,17,-23),bay(10,9,-23)];
      for(let i=1;i<ends.length;i++)strut(ends[i-1],ends[i],.96,copper);
      for(const z of [-88,-67,-45,-27]){
        const low=z<-79?14.8:z<-53?10:9.9;
        box(m,bay(10,(19+low)/2,z),[1.9,19-low,1.7],rim);
        strut(bay(10,19,z-1),bay(10,19,z+1),1.25,metal);
      }
      for(const x of [28,32])for(const z of [-73,-54,-38])
        strut(bay(x,3,z),bay(x,10,z),.66,blue);
    }
    // The port watch can see the lock from two decks above the pipe chase.
    box(m,[-78,-6,-69],[17.4,19,23],rim);
    for(const y of [-15,-6,3])box(m,[-78,y,-70],[19.6,.9,24],white);
    box(m,[-78,-1.6,-80.8],[15,5.6,1.1],shadow);
    for(let i=0;i<6;i++){
      const x=-84+i*2.4;
      box(m,[x,-1.3,-81.44],[2.1,3.2,.3],i===3?blue:'#efbe7c',i===3?0:.53);
      box(m,[x,-2.67,-81.65],[2.1,.66,.3],rim);
    }
    box(m,[-75,-10.5,-80.8],[4.8,7,.92],blue);
    lamp([-75,-7.3,-81.4],[3.3,.45,.6]);
    for(let i=0;i<7;i++)box(m,[-82,-8-i,-81.1],[4.2,.5,.95],shadow);
    for(const x of [-86,-82,-78,-74,-70])strut([x,3,-81],[x,5.7,-81],.14,yellow);
    strut([-86,5.6,-81],[-70,5.6,-81],.14,yellow);
    // Tobin identifies this receiving gallery by the yellow steps
    // beneath its two rows of lamps. Leave the freight axis clear.
    box(m,[-78,-14.15,-82.5],[17,1,4.2],rim);
    for(let i=0;i<7;i++){
      const y=-13.9-i*.49,z=-84.5-i*.93;
      box(m,[-75,y,z],[4.65,.42,1.1],yellow);
      box(m,[-75,y+.22,z+.12],[4.3,.12,.67],shadow);
      if(i%3===0)for(const x of [-77.25,-72.75])strut([x,y,z],[x,y+1.8,z],.105,yellow);
    }
    for(const x of [-77.25,-72.75]){
      strut([x,-12.1,-84.5],[x,-15.04,-90.1],.12,yellow);
      strut([x,-14.15,-84.5],[x,-17.09,-90.1],.26,rim);
    }
    box(m,[-72,-17.52,-90.4],[11.2,.74,2.1],rim);
    for(const x of [-84,-81,-78,-75,-72])for(const y of [-3.8,.8])lamp([x,y,-81.8],[1.3,.25,.48]);
  }
  function hollowProcessingWorks(){
    const m=mesh(),shell='#64777b',rust='#975c3c',bronze='#bc9763',cream='#bcb8a4',navy='#343f4a';
    // The receiving tunnel seats in the front wall at z=-80. The wing
    // galleries stay clear of its swept volume right through to the back wall.
    box(m,[0,-6,-5],[67,32,96],shell);
    tube(m,[0,1,-54],[0,1,-80],22,23,navy,12);
    for(const side of [-1,1]){
      const x=side*51;
      box(m,[x,-7,-22],[38,23,99],shell);
      for(let i=0;i<6;i++){
        const z=-65+16*i;
        box(m,[x,-7,z],[40,24,1.2],cream);
        box(m,[x+side*19.3,-5,z+6],[.8,7.5,9],navy);
        for(let j=0;j<3;j++)box(m,[x+side*19.8,-3,z+3.4+j*2.5],[.45,2.2,1.4],'#eeb978',.75);
      }
      for(let j=0;j<2;j++){
        const deck=side*(33+j*34),top=7+j*3;
        box(m,[deck,top,-54],[30,3,69],rust);
        for(let z=-84;z<-25;z+=6){
          box(m,[deck,top+1.58,z],[24,.22,.6],bronze);
          box(m,[deck+side*14,top+3,z],[.6,3,.6],cream);
        }
        tube(m,[deck+side*14,top+4.3,-86],[deck+side*14,top+4.3,-22],.36,.36,cream,6);
      }
      tube(m,[x,6,10],[x,6,72],10,10,navy,16);
      for(let z=11;z<=72;z+=10)tube(m,[x,6,z],[x,6,z+1],10.4,10.4,cream,16);
      tube(m,[x,6,71],[x,6,77],10,2,rust,16);
      for(let j=0;j<2;j++){
        const px=side*(30+4*j);
        tube(m,[px,7,-37],[px,7,54],1.4,1.4,bronze,8);
        tube(m,[px,7,54],[x,7,54],1.4,1.4,bronze,8);
      }
      box(m,[side*24,12,-66],[9,16,8],shell);
      for(let j=0;j<3;j++)box(m,[side*24,9+j*3,-70.2],[6,1.4,.6],'#ffbf70',.85);
    }
    box(m,[0,15,4],[47,10,39],navy);box(m,[0,21,4],[49,2.3,40],cream);
    for(let i=0;i<10;i++)box(m,[-20+i*4.5,16,-15.7],[3.5,3,1.2],i%4?'#a0c1bf':'#d69561',.62);
    for(let i=0;i<4;i++){
      const a=(i+.5)*TAU/4,x=Math.cos(a)*8,z=Math.sin(a)*8+7;
      tube(m,[x,22,z],[x*.48,41,7+(z-7)*.48],1.1,.9,cream,8);
      tube(m,[-x,22,z],[x*.48,39,7+(z-7)*.48],.52,.45,bronze,6);
    }
    tube(m,[0,40,7],[0,43,7],5,4,navy,16);
    juniperApron(m);
    // The port trusses cross the pipe runs in projection. Sorting faces
    // by centre hides the forward half of a pipe on oblique approaches.
    m.canvasDepth=m.canvasAssembly=m.canvasLitHull=true;m.canvasTileScale=.042;
    return m;
  }
  function berthGallery(site,style){
    const verdant=style==='verdant',slate=style==='slate',spire=style==='spire';
    // The longest returning hauler reaches 31.98 m aft of the mouth.
    // Recess the bulkhead and its access neck together, keeping the stop.
    const back=site||slate||spire?-35.6:-32;
    const m=mesh(),floor='#485457',shell='#697979',trim='#333f47',edge='#7c8687';
    // The inside lip and the outside skin share an eight-sided pressure frame.
    const section=(w,h,c,z)=>[[-w+c,-h],[w-c,-h],[w,-h+c],[w,h-c],[w-c,h],[-w+c,h],[-w,h-c],[-w,-h+c]].map(([x,y])=>[x,y,z]);
    function band(a,b,col){
      for(let i=0;i<8;i++){const j=(i+1)%8;quad(m,a[i],a[j],b[j],b[i],col);}
    }
    const lip=section(18,10.6,3.6,8),rim=section(20,12.6,4.1,7.3),rear=section(18.4,11.9,3.2,back);
    band(rim,lip,verdant?charcoal:edge);band(rear,rim,verdant?steel:shell);band(lip,section(15.9,9.1,2.8,3),verdant?'#242423':trim);
    band(section(15.9,9.1,2.8,3),section(15.9,9.1,2.8,back+1),floor);
    box(m,[0,0,back],[34,20,2.2],trim);
    // Rib edges, inset service panels, and lamps stay clear of the arrival lane.
    for(let k=0;k<5;k++){
      const z=3-k*7;
      band(section(15.8,9,2.8,z+.4),section(15.4,8.8,2.9,z+.33),edge);
      band(section(15.4,8.8,2.9,z+.33),section(15.4,8.8,2.9,z-.42),trim);
      for(const sign of [-1,1]){
        box(m,[sign*(verdant?12.7:14),-8.68,z],[1.15,.26,2.1],'#8cbdb5',.62);
        box(m,[sign*15.77,.6,z-2.4],[.30,3.4,3.6],charcoal);
        box(m,[sign*15.54,1.7,z-2.6],[.19,.35,2.3],'#c89a60',.36);
        tube(m,[sign*18.8,-6.8,z],[sign*19.35,5.1,z-4.3],.49,.49,trim,5);
      }
    }
    for(const sign of [-1,1]){
      tube(m,[sign*17,-8,-20],[sign*9,-13,-42],1.25,1.65,trim,8);
      box(m,[sign*9,-8.97,-13],[.25,.25,34],'#b29b68',.1);
      if(!verdant)for(let k=0;k<6;k++){
        const x=sign*(5.3+k*1.05);
        box(m,[x,11.33,7.70],[.5,1.0,.34],k%2===0?'#bd975d':trim);
      }
    }
    box(m,[-8,12.7,-17],[14.5,3.5,12],trim);
    for(let i=0;i<5;i++)box(m,[-13.2+i*2.6,12.8,-10.93],[2.05,.94,.22],'#628889',.24);
    // A reinforced access neck connects the gallery to the main station hull.
    tube(m,[0,0,back-.5],[0,0,-61],9.2,7.5,trim,8);
    for(let i=0;i<4;i++)tube(m,[0,0,-35-i*6],[0,0,-36.2-i*6],9.5-i*.35,9.5-i*.35,edge,8);
    if(verdant)fitVerdantGallery(m,section);
    if(spire)fitSpireLock(m,section,back);
    else if(slate)fitSlateLock(m,back);
    else if(site)fitRiftGallery(m,site,{box,tube,shade,grow});
    else for(let i=0;i<8;i++)box(m,[-14+i*4,1,-30.8],[.20,14,.3],steel);
    return m;
  }
  // Dimensions are in metres. The pilot sees +X on the left on approach.
  // Register the pressure gasket, piston housings, valves and lights to the
  // 1774 by 887 front elevation. Relief never enters the parked hull envelope.
  function fitSpireLock(m,section,back){
    const first=m.p.length,z=back+1.16,unit=26/1774;
    const at=(u,v,d)=>[(887-u)*unit,(443.5-v)*unit,z+d];
    const pad=(u,v,w,h,d,c)=>box(m,at(u,v,d/2),[w*unit,h*unit,d],c,-4);
    pad(887,443.5,1774,887,.03,'#494344');
    // Stacked bevels around a split hatch and the diamond-shaped key.
    const oct=(w,h,c,d)=>section(w,h,c,d).map(([x,y])=>at(887+x,441+y,d));
    const rings=[oct(572,353,170,.035),oct(560,344,162,.31),oct(524,311,145,.36),
      oct(514,300,140,.23),oct(514,300,140,.049)];
    for(let i=1;i<rings.length;i++)join(m,rings[i-1],rings[i],'#bd8f50',-4);
    for(const side of [-1,1]){
      const x=(u)=>887+side*u;
      for(const v of [300,584]){
        pad(x(592),v,47,102,.43,steel);
        pad(x(828),v,72,115,.25,steel);
        // Only the exposed half of each piston needs a curved face.
        let line;
        for(let i=0;i<=14;i++){
          const a=i*Math.PI/14;
          const next=[623,810].map(u=>at(x(u),v-20*Math.cos(a),.1+.30*Math.sin(a)));
          if(line)quad(m,line[0],line[1],next[1],next[0],titanium,-4,[0,0,z-1]);
          line=next;
        }
      }
      pad(x(590),441,45,94,.36,ice);
      for(const v of [88,800])pad(x(543),v,105,60,.23,amber);
      for(const v of [48,834])pad(x(162),v,205,34,.2,amber);
      for(const v of [196,688])pad(x(733),v,179,55,.15,steel);
    }
    for(const v of [103,776])pad(887,v,134,62,.42,steel);
    const diamond=(r,d)=>[[r,0],[0,r],[-r,0],[0,-r]].map(([x,y])=>at(887+x,439+y,d));
    join(m,diamond(44,.04),diamond(30,.26),amber,-4);
    cap(m,diamond(30,.26),amber,-4,[0,0,z]);
    const last=m.p.length;
    const bronze='#bd864e',iron='#272b32';
    // The moving shutters retract behind the jambs. Nothing projects
    // inward from the side walls along the shutter tracks.
    for(const side of [-1,1]){
      const x=side*17.83;
      box(m,[x,-2.8,8.12],[2.36,8.56,.93],iron,.22);
      box(m,[x,-2.8,8.62],[2.14,8.32,.12],'#141820',.25);
      for(let i=0;i<3;i++){
        const y=-6.42+i*2.58;
        const stripe=(a,b)=>[x+side*a,y+b,8.7];
        quad(m,stripe(-1.03,0),stripe(1.03,1.42),stripe(1.03,2.55),stripe(-1.03,1.13),'#ffad29',.47,[0,0,0]);
      }
      for(const y of [-7.29,1.65]){
        box(m,[x,y,8.33],[2.43,.52,.92],steel,.19);
        box(m,[x,y,8.83],[1.66,.23,.11],ice,.99);
      }
      for(const dx of [0,.59]){
        const a=side*(19.76+dx);
        tube(m,[a,-6,7.77],[a,7.75,7.77],.23,.23,bronze,10,.31);
        tube(m,[a,7.75,7.77],[a-side*4.41,12.19,7.77],.23,.23,bronze,10,.31);
      }
      for(let i=0;i<5;i++)box(m,[side*20.05,-5+i*3,7.7],[1.29,.22,.79],steel,.25);
    }
    // Service lights and continuous cyan rails lead into the recess.
    for(let k=0;k<6;k++){
      const d=2.48-6.45*k;
      for(const s of [-1,1]){
        const x=s*15.26;
        for(const y of [-4.15,.12,4.48]){
          box(m,[x,y,d],[.47,1.16,1.41],iron,.18);
          box(m,[x,y,d+.76],[.36,.65,.15],y>1?'#ffaf57':'#54fff6',.98);
          box(m,[x-s*.26,y,d],[.065,.36,1.16],y>1?'#ffcc7e':'#a2f9fc',.97);
        }
        box(m,[s*9.0,8.82,d],[3.21,.61,1.4],iron,.21);
        box(m,[s*9.0,8.68,d+.73],[1.84,.26,.14],'#ffe599',.97);
        box(m,[s*9.0,8.49,d],[2.34,.09,.99],'#ffdeb4',.99);
        if(k<5){
          box(m,[s*11.41,-8.73,d-3],[.15,.18,6.24],ice,.81);
          box(m,[s*11.85,-8.73,d-3],[.26,.18,4.37],'#4feae7',.99);
        }
      }
    }
    join(m,section(19.75,12.42,4,7.7),section(18.91,11.89,3.89,7.97),'#846145',.29);
    for(const y of [-1,1]){
      for(const x of [-9,0,9]){
        box(m,[x,y*11.12,8.26],[3.08,.94,1.17],iron,.28);
        box(m,[x,y*11.08,8.92],[1.95,.42,.17],'#ffc15d',.99);
      }
    }
    m.canvasAssembly=m.canvasDepth=m.canvasLitHull=true;
    m.surfaceAtlas='art/spire-bulkhead.webp';
    m.uv=new Float32Array(m.p.length/3*2).fill(-1);
    for(let i=first;i<last;i+=3){
      m.uv[2*i/3]=.5-m.p[i]/26;
      m.uv[2*i/3+1]=.5-m.p[i+1]/13;
    }
  }
  const slateDogCenters=[[887,104],[1151,200],[1246,434],[1152,670],[887,781],[621,670],[525,434],[623,200]];
  function fitSlateLock(m,back){
    // Survey in the 1774 x 887 elevation. Positive X points to the
    // inbound pilot's left. Relief moves with the lock, including in scans.
    const start=m.p.length,z=back+1.14,scale=24/1774;
    const at=(u,v,d)=>[(887-u)*scale,(443.5-v)*scale,z+d];
    const panel=(u,v,w,h,d,c)=>box(m,at(u,v,d/2),[w*scale,h*scale,d],c,-4);
    panel(887,443.5,1774,887,.035,'#443b33');
    const rim=(x,y,d)=>at(887+x,434+y,d);
    // Step the pressure gasket, brass collar and annular seal outward
    // without filling the recessed leaves with a cylinder cap.
    const path=[[463,416,.037],[450,404,.16],[416,382,.18],[400,368,.33],
      [342,323,.33],[332,310,.14],[308,290,.12],[304,286,.037]];
    const ring=(i,k)=>{
      const [rx,ry,d]=path[i],t=k*TAU/96;
      return rim(rx*Math.cos(t),ry*Math.sin(t),d);
    };
    for(let i=1;i<path.length;i++)for(let k=0;k<96;k++)
      quad(m,ring(i-1,k),ring(i-1,k+1),ring(i,k+1),ring(i,k),i===4?'#bf934a':'#564938',-4);
    for(const [u,v,w,h] of [[267,251,161,84],[1515,251,200,84],[317,451,56,141],
      [1515,486,80,126],[297,620,86,128],[1663,383,54,176],[115,707,132,281],
      [1665,707,144,280],[482,39,112,27],[1283,39,112,27]])
      panel(u,v,w,h,.23,'#6a5843');
    // The eight dogs sit above the metal ring. The bright ceramic windows
    // have their own glow in renderBerth so they stay visible from outside.
    for(const [u,v] of slateDogCenters){
      const a=Math.atan2(v-434,u-887),pt=(x,y,d)=>at(u+x*Math.cos(a)-y*Math.sin(a),v+x*Math.sin(a)+y*Math.cos(a),d);
      const rect=(x,y,d)=>[pt(-x,-y,d),pt(x,-y,d),pt(x,y,d),pt(-x,y,d)];
      const face=rect(55,30,.53);
      join(m,rect(59,35,.11),face,'#8a703e',-4);
      quad(m,...face,'#70e7ed',-4);
    }
    const end=m.p.length;
    // Stand-off pipes, deck runners and work lamps beside the door.
    for(const side of [-1,1]){
      const x=side*12.7;
      for(const dx of [0,.35])tube(m,[x+dx,-7,z+.38],[x+dx,7,z+.38],.13,.13,'#b78352',10,.26);
      for(let j=-3;j<=3;j++)box(m,[x+.175,j*2,z+.36],[.94,.16,.38],steel,.26);
      for(const y of [-6.55,6.55]){
        box(m,[side*5.5,y,z+.42],[3.2,.33,.74],charcoal);
        box(m,[side*5.5,y,z+.82],[2.75,.18,.09],'#ffd491',1);
      }
    }
    m.surfaceAtlas='art/slate-lock.webp';
    m.uv=new Float32Array(m.p.length/3*2).fill(-1);
    for(let i=start;i<end;i+=3){
      m.uv[2*i/3]=.5-m.p[i]/24;
      m.uv[2*i/3+1]=.5-m.p[i+1]/12;
    }
  }
  // The amber seam runs around all eight edges, just forward of the
  // shutter tracks. Deck and ceiling fittings stay outside the rib envelope.
  function fitVerdantGallery(m,section){
    // The moving doors must be depth tested with the rib cage and rock.
    m.canvasDepth=m.canvasAssembly=m.canvasLitHull=true;
    const random=grow(7062),ink='#16191c',bronze='#896041',slate='#414348';
    const rim=section(19.99,12.59,4.1,7.39),lip=section(18.01,10.61,3.6,8.12);
    const thread=[
      [section(17.65,10.38,3.43,7.25),ink,0],
      [section(17.39,10.09,3.36,7.20),'#ae5820',.32],
      [section(17.28,9.98,3.34,7.19),'#ffaf38',.96],
      [section(17.11,9.81,3.27,7.16),'#ae5820',.35],
      [section(17.01,9.71,3.25,7.14),ink,0],
      [section(16.84,9.54,3.20,7.10),bronze,0],
      [section(16.84,9.54,3.20,5.65)]
    ];
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      for(let k=1;k<thread.length;k++){
        const [a,c,e]=thread[k-1],[b]=thread[k];
        quad(m,a[i],a[j],b[j],b[i],c,e);
      }
      const count=[8,2,4,2][i%4];
      const along=(r,t)=>add(r[i],scale(sub(r[j],r[i]),t));
      for(let k=0;k<count;k++){
        const start=(k+.017)/count,end=(k+.983)/count;
        const a=along(rim,start),b=along(rim,end),c=along(lip,end),d=along(lip,start);
        quad(m,a,b,c,d,shade('#727273',.56+.49*random()));
        // Clamps over the joint and exposed hex nuts.
        const u=along(rim,start+.10/count),v=along(lip,start+.10/count);
        quad(m,add(a,[0,0,.04]),add(u,[0,0,.04]),add(v,[0,0,.04]),add(d,[0,0,.04]),slate);
        for(const q of [midway(a,u),midway(d,v)]){
          const p=add(scale(q,.75),scale(midway(midway(a,u),midway(d,v)),.25));
          tube(m,p,add(p,[0,0,.13]),.105,.092,titanium,6);
        }
      }
    }
    for(const s of [-1,1]){
      const plate=(x,y,z,w,h,d,c,e=0)=>box(m,[s*x,y,z],[w,h,d],c,e);
      for(const x of [6.2,10.8]){
        plate(x,11.54,8,3.02,.98,.65,ink);
        for(let j=-1;j<=1;j++)plate(x+.87*j,11.54,8.35,.72,.56,.13,j?slate:bronze);
      }
      // Three recessed approach lights per jamb, including a diagonal
      // housing on the lower chamfer. Keep the lens faces outside the track.
      plate(9.7,9.44,4.55,3.25,.61,1.78,ink);
      plate(9.7,9.33,5.46,2.27,.29,.12,'#fff9ec',1.10);
      plate(16.22,.34,3.85,.67,3.37,1.63,ink);
      plate(16.10,.34,4.71,.27,2.08,.12,'#fff3df',1.10);
      tube(m,[s*13.20,-8.78,4.42],[s*14.92,-7.06,4.42],.36,.36,ink,6);
      tube(m,[s*13.51,-8.47,4.75],[s*14.6,-7.38,4.75],.13,.13,ice,6,1.15);
      for(let i=0;i<5;i++){
        const z=3-i*7;
        plate(12.7,-8.85,z,1.46,.32,2.55,ink);
        plate(9.36,-8.96,z-1.9,.19,.16,3.32,amber,.38);
        plate(10.04,8.94,z-2.7,4.21,.32,1.25,slate);
        plate(10.04,8.75,z-2.7,3.5,.13,.57,ink);
        plate(10.04,8.68,z-2.7,2.9,.05,.25,'#ffd49a',.77);
        for(const y of [-5,4.2])plate(15.74,y,z-3.47,.23,.45,6.45,bronze);
      }
    }
  }
  // The two leading pairs of leaves carry the diagonal hazard panels.
  // The .52 m track spacing must accommodate the relief on both faces.
  // The twelve travelling leaves telescope on tracks 0.5205 m apart.
  // Keep the covers on both faces within 0.24 m of the carriage axis.
  function spireLeaf(leading){
    const m=mesh(),panels=[],seal='#282725',brass='#b98448';
    m.doorKey=leading?'spire-leading':'spire-leaf';
    box(m,[0,0,0],[2.899,18.18,.227],seal);
    for(const s of [-1,1]){
      for(let i=-3;i<=3;i++){
        const y=i*2.52;
        const at=(u,v)=>[s*(.5-u)*2.51,y+(.5-v)*2.40,s*.125];
        const start=m.p.length;
        quad(m,at(0,0),at(1,0),at(1,1),at(0,1),steel,-4,[0,0,0]);
        panels.push({start,y,s});
      }
      for(const x of [-1.31,1.31]){
        box(m,[x,0,s*.14],[.139,18,.111],steel,.15);
        for(const y of [-7,7])box(m,[x,y,s*.201],[.16,2.41,.028],brass,.35);
      }
      for(const y of [-3.75,3.75]){
        box(m,[0,y,s*.16],[2.67,.43,.062],seal);
        box(m,[0,y,s*.20],[1.65,.14,.049],leading?'#69f0f6':'#ffb560',.8);
      }
      if(leading){
        box(m,[0,0,s*.164],[2.56,2.29,.058],seal);
        for(let k=0;k<3;k++){
          const pt=(dx,dy)=>[dx*s,-1.1+.74*k+dy,s*.201];
          quad(m,pt(-1.22,0),pt(1.22,1.01),pt(1.22,1.36),pt(-1.22,.35),brass,.42,[0,0,0]);
        }
      }
    }
    m.surfaceAtlas='art/spire-arcade.webp';
    m.uv=new Float32Array(2*m.p.length/3).fill(-1);
    for(const {start,y,s} of panels)for(let i=start;i<start+18;i+=3){
      m.uv[i/3*2]=.75-s*m.p[i]*.19;
      m.uv[i/3*2+1]=.735-(m.p[i+1]-y)*.21;
    }
    return m;
  }
  function verdantLeaf(marked){
    const m=mesh(),ink='#19191c',grey='#41454a',gold='#d18828';
    m.doorKey=marked?'verdant-chevron':'verdant-leaf';
    box(m,[0,0,0],[2.90,18.26,.28],ink);
    for(const s of [-1,1]){
      const plate=(x,y,z,w,h,d,c,e=0)=>box(m,[x,y,s*z],[w,h,d],c,e);
      for(const [y,h] of [[-6.71,3.86],[-1.94,5.29],[4.96,4.02],[7.92,1.45]]){
        plate(0,y,.16,2.72,h,.065,grey);
        plate(0,y,.195,2.37,h-.33,.034,'#34353a');
      }
      plate(0,1.94,.16,2.67,1.86,.06,'#303335');
      plate(0,1.94,.198,1.78,.58,.036,gold,.21);
      for(const x of [-1.04,1.04]){
        plate(x,1.94,.198,.17,.82,.036,titanium);
        for(const y of [-4.1,.23,3.42,6.49])plate(x,y,.223,.14,.14,.033,steel);
      }
      if(marked){
        plate(0,-3.1,.218,2.62,1.82,.033,ink);
        for(const x of [-1.24,-.45,.34]){
          const point=(a,b)=>[-s*a,b,s*.24];
          quad(m,point(x+.39,-3.88),point(x,-3.88),point(x+.57,-2.32),point(x+.96,-2.32),gold,.12);
        }
      }
    }
    return m;
  }
  // Carrier flight deck. Local +Z looks out through the stern. The catwalks
  // and arresting gear surround a clear passage below the engine bells.
  function carrierHangar(){
    const m=mesh(),alloy='#626976',rail='#373f4b',paint='#b8a17b';
    const hull=(w,h,z)=>[[-w+3,-h,z],[w-3,-h,z],[w,-h+2,z],[w,h-2,z],[w-3,h,z],[-w+3,h,z],[-w,h-2,z],[-w,-h+2,z]];
    // Wind every plate away from the middle of the hull wall it skins. The
    // Canvas renderer culls by these normals; WebGL draws both sides.
    const wall=hull(18.5,8.5,-17);
    const band=(a,b,col)=>{for(let i=0;i<8;i++){const j=(i+1)%8;quad(m,a[i],a[j],b[j],b[i],col,0,midway(wall[i],wall[j]));}};
    const rim=hull(18,8,0),outer=hull(20,10,-1),back=hull(17,8,-34),inboard=hull(19,9,-35);
    band(rim,outer,titanium);band(outer,inboard,alloy);band(back,rim,'#343c45');
    // The end wall faces the deck; a second plate closes the hull behind it.
    cap(m,back,'#505b65',0,[0,0,-34.5]);cap(m,inboard,'#505b65',0,[0,0,-34.5]);
    for(const side of [-1,1]){
      // External hangar braces climb into the carrier's engine rooms. Keep the
      // door, the approach lights and the entire landing lane inside them.
      for(let bay=0;bay<4;bay++){
        const z=-3-bay*7.6,foot=[side*19.8,-4,z],heel=[side*19.7,-4,z-5.7],crown=[side*18.5,11,z-4.7];
        tube(m,foot,crown,.75,1.15,rail,8);
        tube(m,heel,crown,.55,.78,'#738081',8);
        tube(m,crown,[side*16,17,z-7],1.17,.91,alloy,10);
        tube(m,[side*20.05,-5.1,z+.55],[side*20.05,-5.1,z-6.8],.42,.42,'#868c89',8);
        box(m,[side*20.15,-2.7,z-3],[.22,.55,1.9],bay%3?'#a8c3bf':amber,.45);
      }
      box(m,[side*11,10.8,-20],[5,6.5,27],alloy);
      tube(m,[side*19,2,-5],[side*12,12,-21],1.1,1.7,rail,8);
      box(m,[side*14,-7.5,-15],[.26,.15,29],paint);
      for(let k=0;k<5;k++){
        const z=-2-k*6.2;
        box(m,[side*17.24,0,z],[1.1,11.5,.65],rail);
        box(m,[side*15.5,-6.35,z],[1.1,.25,1.05],ice,.58);
        box(m,[side*17,2.8,z-2.05],[.73,1.05,2.4],k===0?amber:'#9ebfbd',.45);
        box(m,[side*(4+k*1.35),8.65,-.25],[.65,.57,.65],k%2?paint:charcoal);
      }
    }
    for(let i=0;i<7;i++)box(m,[-12+i*4,0,-33.6],[.17,11,.22],rail);
    for(const z of [-16,-19,-22])box(m,[0,-7.77,z],[23,.18,.16],rail);
    return m;
  }
  // Thin surface fittings use carrierHangar's local frame, clear of
  // the moving shutters. Only Night Ferry carries Slate's two lamps.
  function sternFittings(){
    const m=mesh(),wear=grow(7203),ink='#141e25',bronze='#a26d42',buff='#ffc262';
    const plate=(x,y,z,w,h,d,c,e=0)=>box(m,[x,y,z],[w,h,d],c,e);
    for(const s of [-1,1]){
      const x=s*12;
      plate(x,9,-.09,4,1.82,1.12,ink);
      plate(x,9,.48,3.6,1.34,.24,steel);
      plate(x,9,.64,3.3,1.09,.18,ink);
      for(let i=-2;i<=2;i++)plate(x+i*.62,9,.76,.51,.83,.12,'#fff9e1',1);
      plate(x,9.83,.45,4.3,.17,1.45,steel);
      // Service lines above each lamp return into the engine trunk.
      for(const [i,r] of [.18,.11].entries()){
        const y=10.65+i*.53;
        const path=[[9,-6.7],[9,-3.7],[10,-2.7],[13,-2.7],[13,-6.7]].map(([u,z])=>[s*u,y,z]);
        for(let j=1;j<path.length;j++)tube(m,path[j-1],path[j],r,r,bronze);
        for(const u of [10.4,12.6])plate(s*u,y,-2.7,.19,r*2.65,r*2.65,titanium);
      }
      plate(s*18.96,0,-.47,1.54,11.5,.97,ink);
      for(let i=0;i<9;i++){
        const y=-5.5+i*1.22;
        plate(s*18.96,y+.56,.04,1.38,1.12,.18,shade(steel,.74+.51*wear()));
        plate(s*18.96,y+.35,.16,1.12,.31,.09,i%3===0?buff:ink);
        for(const dx of [-.49,.49])plate(s*18.96+dx,y+.83,.16,.11,.11,.12,titanium);
      }
      plate(s*7.55,9,-.11,4.55,1.64,1,ink);
      for(let j=0;j<5;j++){
        const u=s*(5.54+j*.82)-.24;
        quad(m,[u,8.36,.43],[u+.45,8.36,.43],[u+.45+s*.54,9.6,.43],[u+s*.54,9.6,.43],buff,.07);
      }
      for(let k=0;k<5;k++){
        const z=-2-k*6.2;
        plate(s*16.98,0,z,.66,10.85,.85,'#505e62');
        plate(s*16.7,3,z,.44,2.8,1.35,ink);
        plate(s*16.47,3,z,.08,2.33,.77,'#d6eee6',.75);
        for(let j=0;j<3;j++)plate(s*16.68,-3+j*.51,z,.28,.17,.91,j===1?ink:bronze);
        plate(s*12.65,-7.89,z,.37,.08,3.6,buff,.12);
        plate(s*11.94,-7.91,z,.11,.08,6.2,titanium);
        plate(s*8.55,7.85,z,4.6,.27,1.46,ink);
        for(let j=-1;j<=1;j++)plate(s*8.55,7.69,z+j*.38,3.9,.08,.26,'#fff1ca',.64);
      }
      for(const y of [-1.7,-1.22]){
        tube(m,[s*16.65,y,-2],[s*16.65,y,-29],.13,.13,bronze);
        tube(m,[s*16.65,y,-29],[s*16.65,y-1.6,-31],.13,.13,bronze);
      }
      for(let j=0;j<3;j++){
        const u=s*(2+4*j);
        plate(u,0,-33.81,3.44,10,.33,ink);
        for(let i=0;i<3;i++)plate(u,2-i*3.22,-33.55,3.23,3.02,.21,shade(steel,.63+.29*wear()));
        plate(u,4.21,-33.52,2.75,.28,.32,'#ffbe73',.66);
      }
    }
    plate(0,9,-.16,9.87,1.86,1.04,'#29363d');
    for(let i=-5;i<=5;i++)plate(i*.82,9,.4,.59,1.24,.21,i%2?steel:ink);
    return m;
  }
  function lanternShutter(){
    // Two-sided telescoping leaves. Their tracks are 520.5 mm apart,
    // including the rivets and the outside clearance strip.
    const m=mesh(),frame='#3c4b53',seal='#171e25',rim='#839395',wear='#ac8663';
    box(m,[0,0,0],[2.90,14.8,.332],frame);
    for(const side of [-1,1]){
      // Warm spill on the inboard ridges of the otherwise unlit bore.
      const panel=(x,y,d,w,h,t,color,e=0)=>box(m,[x,y,side*d],[w,h,t],color,e||(side<0&&color!==seal?.078:0));
      for(const s of [-1,1]){
        panel(s*1.346,0,.184,.18,14.74,.055,seal);
        panel(s*1.376,0,.214,.066,14.72,.026,rim);
        panel(s*1.29,0,.213,.036,14.58,.025,wear);
      }
      for(let i=-2;i<=2;i++){
        const y=i*2.92;
        panel(0,y,.174,2.47,2.85,.025,seal);
        panel(0,y,.19,2.34,2.72,.024,i%2?'#657477':'#59696f');
        for(const s of [-1,1]){
          panel(s*.99,y,.207,.113,2.63,.037,frame);
          panel(s*.99,y,.224,.049,2.49,.011,rim);
          panel(0,y+s*1.19,.204,1.91,.128,.031,frame);
          panel(0,y+s*1.19,.22,1.76,.036,.009,wear);
          for(const h of [-1,1])tube(m,[s*.99,y+h*1.19,side*.222],[s*.99,y+h*1.19,side*.239],.085,.064,rim,6);
        }
        // Inspection covers and guarded amber marker lamps are embedded
        // in each slab. A lamp travels with its own guide rail.
        panel(0,y,.208,1.63,2.056,.017,'#465359');
        panel(0,y,.219,1.52,1.93,.013,'#627174');
        if(Math.abs(i)===2){
          for(const s of [-1,1]){
            panel(.47*s,y,.23,.19,1.46,.023,frame);
            panel(.47*s,y,.244,.105,1.28,.012,wear);
          }
          for(let j=0;j<6;j++)panel(0,y+.49-j*.20,.23,.56,.126,.017,seal);
          continue;
        }
        if(i!==0){
          // Compression straps reverse at the sill. The black rubber
          // seats behind the straps sit against the recess.
          const link=(x,Y,z)=>[x,y+Math.sign(i)*Y,side*z];
          for(const s of [-1,1]){
            const start=link(s*.7,.83,.221),end=link(s*.26,-.74,.221);
            tube(m,start,end,.035,.035,rim,6);
            panel(s*.5,y+Math.sign(i)*.81,.237,.49,.18,.023,frame);
          }
          for(let j=0;j<3;j++)
            panel(0,y+Math.sign(i)*(.66-j*.22),.23,.79-j*.085,.098,.015,seal);
          panel(0,y-Math.sign(i)*.78,.234,.72,.24,.023,wear);
          panel(0,y-Math.sign(i)*.78,.247,.41,.094,.009,seal);
          continue;
        }
        panel(0,y+.48,.231,1.18,.36,.028,seal);
        for(const s of [-1,1]){
          panel(s*.29,y+.48,.246,.48,.15,.012,'#f9a85b',.54);
          panel(s*.29,y+.48,.253,.34,.064,.008,'#ffdfa6',.78);
        }
        for(let k=0;k<3;k++)panel(0,y-.24-k*.17,.233,1.12,.074,.018,seal);
      }
    }
    return m;
  }
  function shutterLeaf(lab){
    const m=mesh(),height=lab?.38:14.8,width=lab?.059:2.90;
    box(m,[0,0,0],[width,height,width*.13],lab?'#53646a':'#555866');
    for(const y of [-.39,.36])box(m,[0,y*height,width*.074],[width*.93,height*.034,width*.065],steel);
    box(m,[0,height*.13,width*.089],[width*.60,height*.046,width*.045],lab?ice:amber,.34);
    return m;
  }
  function landingRing(close){
    // Both levels share the same throat and the eight radial service towers.
    // The full mesh also supplies collision, so keep the 29.8 m bore clear.
    const m=mesh(),pitch=TAU/64,point=(a,r,z,t=0)=>[Math.cos(a)*r-Math.sin(a)*t,Math.sin(a)*r+Math.cos(a)*t,z];
    const brass='#ac7042',enamel='#ded2ac',ink='#17212c',lamp='#65d2c2',weather=grow(5471);
    for(let k=0;k<64;k++){
      const a=k*pitch,b=a+pitch,mid=a+pitch/2;
      const core=point(mid,32,0);
      // Sweep a strip along the rim. Wind the inside wall toward the bore
      // for Canvas. Insets have their own cross-section center.
      function strip(r,z,R,Z,col,e=0,margin=0,inside=core){
        quad(m,point(a+margin,r,z),point(b-margin,r,z),point(b-margin,R,Z),point(a+margin,R,Z),col,e,inside);
      }
      const rib=k%8===0,repair=weather(),wear=.68+.36*weather();
      const paint=shade(k%8===1?brass:repair<.28?steel:repair<.5?'#70858a':titanium,wear);
      strip(30,-5.7,30,5.7,ink);
      strip(34,-5.65,34,5.65,charcoal);
      for(const s of [-1,1]){
        strip(30,s*5.7,30.48,s*6.18,steel);
        strip(30.48,s*6.18,33.47,s*6.18,dark);
        strip(33.47,s*6.18,34,s*5.65,paint);
        strip(30.5,s*6.21,31.04,s*6.21,k%4===0?amber:lamp,.75,.005);
        strip(31.23,s*6.22,33.4,s*6.22,paint,0,.003);
        if(!close)continue;
        // Replacement covers, louvered vents and pairs of inspection lamps
        // occupy different bays. The navigation lights keep a regular pitch.
        if(k%4===0){
          strip(31.58,s*6.26,33.05,s*6.26,ink,0,.011);
          for(const r of [31.85,32.55])strip(r,s*6.3,r+.26,s*6.3,ice,.8,.019);
        }else if(repair<.45){
          strip(31.52,s*6.26,33.11,s*6.26,dark,0,.012);
          for(const r of [31.67,32.18,32.69])strip(r,s*6.29,r+.24,s*6.37,steel,0,.016);
        }else{
          strip(31.5,s*6.23,31.79,s*6.49,shade(paint,.52),0,.006);
          strip(31.79,s*6.49,32.98,s*6.49,shade(paint,1.14),0,.006);
          strip(32.98,s*6.49,33.22,s*6.23,steel,0,.006);
        }
        strip(34,s*.94,34.56,s*1.25,dark);
        strip(34.56,s*1.25,34.56,s*4.4,paint,0,.002);
        strip(34.56,s*4.4,34,s*4.94,steel);
        strip(34.04,s*.28,34.04,s*.71,k%4===0?amber:ice,1.1,.013);
        strip(34.59,s*1.64,34.59,s*3.98,shade(steel,.64),0,.009);
        strip(34.62,s*2.25,34.62,s*3.48,k%3===0?ink:steel,0,.014);
        strip(29.95,s*1.28,29.95,s*4.9,steel,0,.006);
        strip(29.91,s*1.58,29.91,s*4.4,k%4===0?brass:charcoal,0,.012);
        strip(29.87,s*2.64,29.87,s*3.38,k%2?ice:amber,.61,.021);
      }
      if(!rib)continue;
      // Paired struts carry the umbilical between the two faces.
      const at=(r,z,t=0)=>point(a,r,z,t);
      function block(r,z,t,depth,length,width,color,e=0){
        const end=h=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>at(r+u*depth/2,h,t+v*width/2));
        const A=end(z-length/2),B=end(z+length/2);
        join(m,A,B,color,e);cap(m,A,color,e,at(r,z,t));cap(m,B,color,e,at(r,z,t));
      }
      block(34.25,0,0,3.8,13.9,4.35,steel);
      block(41.65,0,0,3.3,12.2,3.4,dark);
      for(const s of [-1,1]){
        block(38.2,s*5.15,0,6.4,2.55,2.7,titanium);
        block(41.65,s*5.46,0,3.8,2.7,3.85,brass);
        if(!close){
          block(41.65,s*7.05,0,1.75,.52,1.75,amber,1.35);
          continue;
        }
        const hub=(z,r)=>Array.from({length:12},(_,i)=>at(41.65+r*Math.cos(i*TAU/12),s*z,r*Math.sin(i*TAU/12)));
        const bezel=hub(7.04,1.52),socket=hub(7.16,1.36),lens=hub(7.34,.87);
        join(m,hub(6.74,1.86),bezel,steel);
        join(m,bezel,socket,ink);
        join(m,socket,lens,brass);
        cap(m,lens,'#ff982e',1.6,at(41.65,s*7.1));
        block(34.25,s*7.08,0,3.1,.32,3.6,ink);
        for(const t of [-1,1]){
          block(34.25,s*7.29,t*.87,2.28,.16,.53,enamel);
          tube(m,at(35.2,s*4.7,t*1.83),at(41.6,-s*4.7,t*1.55),.28,.28,steel,5);
          tube(m,at(35.7,s*6.32,t*.95),at(40.35,s*6.32,t*.95),.26,.26,brass,5);
        }
        for(const r of [36.7,37.6,38.5,39.4])block(r,s*6.46,0,.47,.26,1.37,ink);
        block(41.65,s*2.93,0,3.88,.59,3.85,titanium);
        block(43.36,s*1.58,0,.23,1.58,2.5,ice,1.3);
      }
    }
    return m;
  }
  function sphereShell(distant=false){
    const m=mesh(),deck=71,channel=-120,floor=-235.7;
    const panel=(a,b,c,d,color)=>quad(m,a,b,c,d,color,0,[0,-100000,0]);
    // Each 2 km quadrant contains one well. Two sectors join the channels
    // leading to the next wells; the remaining fourteen meet the upper deck.
    const edge=[[0,2000,1000],[1,2000,1414],[2,2000,2000],[3,1414,2000],[4,1000,2000],[5,586,2000],
      [6,0,2000],[7,0,1168],[8,0,1000],[9,0,832]];
    for(let i=0;i<=16;i++){
      const angle=i*Math.PI/32;
      edge.push([9.5+i/16,465*Math.sin(angle),465*Math.cos(angle)]);
    }
    edge.push([11,832,0],[12,1000,0],[13,1168,0],[14,2000,0],[15,2000,586],[16,2000,1000]);
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const point=(x,y,z)=>[sx*x,y,sz*z];
      function lip(step,y){
        const a=Math.floor(step)*Math.PI/8,b=a+Math.PI/8,t=step-Math.floor(step);
        return point(1000+440*((1-t)*Math.cos(a)+t*Math.cos(b)),y,1000+440*((1-t)*Math.sin(a)+t*Math.sin(b)));
      }
      for(let i=0;i<edge.length-1;i++){
        const [a,x,z]=edge[i],[b,u,v]=edge[i+1],angle=(a+b)/2;
        const inChannel=(angle>7&&angle<9)||(angle>11&&angle<13),h=inChannel?channel:deck;
        const foot=lip(a,floor),nextFoot=lip(b,floor),rim=lip(a,h),nextRim=lip(b,h);
        const wallBack=point(1000+540*Math.cos(angle*Math.PI/8),h,1000+540*Math.sin(angle*Math.PI/8));
        tri(m,point(1000,floor,1000),foot,nextFoot,'#626e74',0,[0,-100000,0]);
        quad(m,foot,nextFoot,nextRim,rim,shade('#68747b',.90+.12*Math.cos(a*3)),0,wallBack);
        panel(rim,nextRim,point(u,h,v),point(x,h,z),inChannel?'#707f83':shade('#a4a9a3',.96+.04*Math.cos(a*5)));
        if([7,9,11,13].includes(a)){
          const solid=point(x+(a===7?0:a===9?0:a===11?-35:35),channel,z+(a===7?35:a===9?-35:0));
          quad(m,lip(a,channel),point(x,channel,z),point(x,deck,z),lip(a,deck),'#67767b',0,solid);
        }
      }
      // Counterforts carry the eight transverse gun sockets on the channel
      // walls. Each one slopes from roof height to its narrower nose.
      for(const acrossX of [true,false]){
        const outward=acrossX?sx*sz:-sx*sz;
        const at=(s,y,t)=>acrossX?point(s,y,1000+t*outward):point(1000+t*outward,y,s);
        const bottom=[at(199,channel,168),at(387,channel,168),at(331,channel,0),at(255,channel,0)];
        const top=[at(199,deck,168),at(387,deck,168),at(331,-3,0),at(255,-3,0)];
        const inside=at(294,-59,83);
        for(let i=1;i<4;i++)quad(m,bottom[i],bottom[(i+1)%4],top[(i+1)%4],top[i],'#596970',0,inside);
        panel(...top,'#949e9c');
      }
    }
    // A low cockpit can straddle a whole plate. Split the nearby plating so
    // its texture remains visible right up to the Canvas camera's near plane.
    const plating={...m};
    Object.assign(m,mesh());
    function tile(a,b,c,color){
      const ab=sub(a,b),bc=sub(b,c),ca=sub(c,a);
      const d=[dot(ab,ab),dot(bc,bc),dot(ca,ca)],longest=Math.max(...d);
      if(longest<=(distant?620:155)**2){tri(m,a,b,c,color);return}
      if(d[1]===longest){const t=a;a=b;b=c;c=t}
      else if(d[2]===longest){const t=c;c=b;b=a;a=t}
      const middle=midway(a,b);
      tile(a,middle,c,color);tile(middle,b,c,color);
    }
    for(let i=0;i<plating.p.length;i+=9)tile(plating.p.slice(i,i+3),plating.p.slice(i+3,i+6),plating.p.slice(i+6,i+9),plating.c.slice(i,i+3));
    // Keep the pressure collar and its open throat clear on both sides.
    const collar=[[275,0],[310,34],[420,18],[465,deck]],outside=[[3200,0],[12000,-100],[38000,-900],[95000,-5200],[95000,-5515],[38000,-1215],[12000,-415],[2800,-315],[275,-315],[275,0]];
    for(let i=0;i<64;i++){
      const a=TAU*i/64,b=TAU*(i+1)/64;
      for(const profile of [collar,outside])for(let j=0;j<profile.length-1;j++){
        const [r,h]=profile[j],[s,k]=profile[j+1];
        quad(m,radial(a,r,h),radial(b,r,h),radial(b,s,k),radial(a,s,k),shade('#9ca39e',.94+.025*Math.cos(i*13+j*7)));
      }
      const square=a=>radial(a,2000/Math.max(Math.abs(Math.sin(a)),Math.abs(Math.cos(a))),deck);
      panel(square(a),square(b),radial(b,3200,0),radial(a,3200,0),'#929a96');
      if(i%2===0)tube(m,radial(a,276,-237),radial(a,276,-2),3,3,ice,5,.65);
    }
    // The four pressure pylons and the outlying radiator masts use the
    // same footprint for collision, the distant silhouette and cast shade.
    m.wallSites=[];
    function pylon(base,w,h,sides,beacon,central){
      const at=t=>add(base,[0,h*t,0]);
      const band=(a,b,u,v,color,em=0)=>tube(m,at(a),at(b),u*w,v*w,color,sides,em);
      m.wallSites.push({base,w,h});
      band(-.18,.075,1.6,1.46,'#394656');
      band(.075,.19,1.46,.78,'#717a7d');
      band(.19,.78,.69,.31,'#344353');
      band(.78,.95,.31,.13,'#81919b');
      band(.95,1,.14,.08,beacon,.87);
      if(!central&&distant)return;
      // A folded rib has two shoulders and a narrow polished ridge.
      // Keep the feet inside the plinth so there are no free struts.
      for(let j=0;j<(central?8:4);j++){
        const a=j*TAU/(central?8:4);
        const vertex=(t,r,s)=>add(at(t),radial(a,r*w,0,s*w));
        const foot=vertex(.068,1.53,0),elbow=vertex(.32,.88,0),tip=vertex(.86,.25,0);
        for(const sign of [-1,1]){
          const A=vertex(.069,1.28,.18*sign),B=vertex(.32,.55,.105*sign),C=vertex(.86,.20,.038*sign);
          const inside=vertex(.27,.38,-sign*.22);
          quad(m,foot,A,B,elbow,sign<0?'#697785':'#9d917e',0,inside);
          quad(m,elbow,B,C,tip,sign<0?'#42596b':'#bcc1b5',0,inside);
        }
      }
      if(central){
        band(.19,.207,.81,.79,'#d8a462');
        band(.732,.751,.39,.38,'#a2e9ff',.38);
        for(let j=0;j<8;j++){
          const a=(j+.5)*TAU/8;
          for(let k=0;k<5;k++){
            const t=.27+k*.068,r=.69-(t-.19)*.38/.59;
            const v=(y,s)=>add(at(y),radial(a,(r+.007)*w,0,s*w));
            quad(m,v(t,-.032),v(t,.032),v(t+.044,.032),v(t+.044,-.032),ice,.68,base);
          }
        }
      }
    }
    for(let i=0;i<4;i++)pylon(radial(TAU*i/4,1433,deck),105,1220,8,amber,true);
    const rng=grow(820);
    for(let i=0;i<140;i++){
      const a=i*2.39996,r=3200+Math.pow(rng(),1.6)*34000,h=100+rng()*880,width=70+rng()*270;
      // Follow the actual two slopes of the deck rather than a tangent
      // that buries short towers partway around the second course.
      const y=r<12000?-(r-3200)/88:-100-(r-12000)*800/26000;
      pylon(radial(a,r,y),width,Math.max(width*1.5,h)*(i%4===0?1.48:1),8,ice,false);
    }
    // Don't fold the texture at the vertices. A single triangle on the
    // outer slope can span 28 repeats. Folding its endpoints first stretches
    // a tiny strip of the plate across the entire horizon.
    m.canvasRepeat=true;
    // A bound on every spire, in the same local frame as the plating.
    // Used only for distant straight-flight reprojection in Canvas.
    if(distant){
      let peak=-Infinity;
      for(let i=1;i<m.p.length;i+=3)peak=Math.max(peak,m.p[i]);
      m.canvasSummit=peak;
    }
    m.uv=[];
    for(let i=0;i<m.p.length;i+=9){
      const [nx,ny,nz]=m.n.slice(i,i+3).map(Math.abs);
      const mapped=!m.e[i/3];
      const horizontal=ny>=nx&&ny>=nz;
      const axis=horizontal||nx<=nz?0:2;
      const u0=Math.floor(Math.min(m.p[i+axis],m.p[i+axis+3],m.p[i+axis+6])/2000);
      const v0=Math.floor(Math.min(m.p[i+2],m.p[i+5],m.p[i+8])/2000);
      for(let j=i;j<i+9;j+=3){
        const [x,y,z]=m.p.slice(j,j+3);
        if(!mapped)m.uv.push(-1,0);
        else if(horizontal)m.uv.push(x/2000-u0,z/2000-v0);
        else m.uv.push((nx>nz?z:x)/2000-u0,(y+315)/1350);
      }
    }
    return m;
  }
  function sphereGenerator(){
    const m=mesh();disc(m,-30,-6,95,118,steel,32);disc(m,-6,4,118,119,'#8dccc8',40,.42);
    disc(m,4,27,119,71,titanium,40);disc(m,27,55,58,24,'#606b74',24);disc(m,55,61,23,20,ice,24,.72);
    for(let i=0;i<12;i++)tube(m,radial(i*TAU/12,106,5),radial(i*TAU/12,58,28),4,2,amber,6,.25);
    return m;
  }
  function outerSphereGenerator(seed,fittings=false){
    // Suspended above the floor. Both poles are visible from inside the well.
    const m=mesh(),random=grow(131+seed*379),sides=40;
    const profile=[[0,-82.14],[48,-69],[74,-48],[92,-36],[99,-22],[100.6,-18],
      [107.88,1],[107.88,8],[107.88,12],[107.88,21],[100,40],[99.5,42],[98.1,46],
      [92,59],[74,72],[48,92],[0,104.70]];
    if(fittings){
      // Interpolate on the exact facet under each cover. Its four corners
      // share the shell's taper, including on the return toward either pole.
      const amberLight='#ffe5a0',edge='#19262d',alloy=['#516572','#768585','#677d84','#a2a59a'];
      for(let j=1;j<profile.length-2;j++){
        const [r,y]=profile[j],[s,v]=profile[j+1],band=[4,7,11].includes(j);
        for(let k=0;k<sides;k++){
          const a=TAU*k/sides,b=TAU*(k+1)/sides;
          const normal=unit(radial((a+b)*.5,v-y,(r-s)*Math.cos((b-a)*.5)));
          const point=(u,w,h)=>{
            const radius=r+(s-r)*w,level=y+(v-y)*w;
            const left=radial(a,radius,level),right=radial(b,radius,level);
            return add(add(scale(left,1-u),scale(right,u)),scale(normal,h));
          };
          const sheet=(u,w,width,height,h)=>[[0,0],[1,0],[1,1],[0,1]].map(([i,l])=>point(u+i*width,w+l*height,h));
          const paint=(corners,color,light=0)=>quad(m,...corners,color,light,[0,10,0]);
          if(band){
            // The ceramic band shows through gaps between the light cells.
            for(let l=0;l<4;l++)paint(sheet(.01+.25*l,.09,.21,.82,.21),k%10?(l===0?amberLight:'#e8ae57'):edge,k%10?.72:0);
            paint(sheet(0,0,.055,1,.33),edge);continue;
          }
          const spine=k%5===0,h=spine?1.38:.42+.62*random();
          const high=sheet(.06,.07,.88,.86,h);
          join(m,sheet(.016,.02,.968,.96,0),high,edge);
          paint(high,spine?'#34404a':alloy[Math.floor(random()*alloy.length)]);
          if(v-y<6)continue;
          if(spine){
            for(const u of [.21,.68])paint(sheet(u,.07,.11,.86,h+.08),'#b48858');
            paint(sheet(.35,.14,.30,.72,h+.08),edge);
            for(let n=0;n<3;n++)paint(sheet(.38,.19+n*.22,.24,.09,h+.14),n===seed%3?ice:steel,n===seed%3?.65:0);
          }else{
            const pivot=.26+random()*.46;
            paint(sheet(.06,pivot,.88,.04,h+.08),edge);
            paint(sheet(.1,.13,.07,.71,h+.08),'#b2b7a6');
            if(random()<.4)for(let l=0;l<4;l++)paint(sheet(.57,.15+.17*l,.32,.10,h+.12),edge);
          }
        }
      }
      return m;
    }
    m.uv=[];
    for(let j=0;j<profile.length-1;j++){
      const [r,y]=profile[j],[s,v]=profile[j+1],band=[4,7,11].includes(j);
      for(let k=0;k<sides;k++){
        const a=TAU*k/sides,b=TAU*(k+1)/sides,start=m.p.length;
        const lit=band&&k%10!==0,metal=k%5===0?'#646e72':j%3===0?'#9b9d92':'#828c8c';
        quad(m,radial(a,r,y),radial(b,r,y),radial(b,s,v),radial(a,s,v),lit?'#d7bc6a':shade(metal,.87+.14*random()),lit?.58:0,[0,10,0]);
        for(let i=start;i<m.p.length;i+=3){
          const [x,h,z]=m.p.slice(i,i+3),angle=Math.atan2(z,x)/TAU;
          let u=angle<0?angle+1:angle;
          if(k===sides-1&&u<.01)u=1;
          m.uv.push(lit?-1:u,(104.70-h)/186.84);
        }
      }
    }
    return m;
  }
  function outerBattery(){
    // All sixteen St03 stations use this local +Y-facing hexagonal mounting.
    const m=mesh();
    const courses=[[0,-22.79],[10,-19],[28,-13],[36,-11],[49.745,4.8],[36.3,11.86]];
    for(let i=0;i<6;i++){
      const a=TAU*i/6+Math.PI/2,b=a+TAU/6;
      for(let j=0;j<courses.length-1;j++){
        const [r,y]=courses[j],[s,v]=courses[j+1];
        quad(m,radial(a,r,y),radial(b,r,y),radial(b,s,v),radial(a,s,v),['#4b5b61','#657178','#7c8785','#58696b','#87948d'][j],0,[0,0,0]);
      }
      tri(m,[0,11.86,0],radial(a,36.3,11.86),radial(b,36.3,11.86),'#808e89',0,[0,0,0]);
      const foot=radial(a,28,-12),elbow=radial(a,47,4),head=radial(a,35,10);
      tube(m,foot,elbow,1.2,1.5,'#97a39b',6);
      tube(m,elbow,head,1.5,1.0,'#55666a',6);
    }
    return m;
  }
  function outerAirlock(){
    // Follow one continuous section round the annular pressure casing. The rear
    // bulkhead and the return along the throat can be seen from inside the sphere.
    const m=mesh(),profile=[[275,-415],[275,-175],[257,-91],[258,-14],[282,10],[328,-2],
      [391,-45],[430,-151],[465,-175],[465,-186],[451,-196],[339,-203],
      [320,-216],[303,-270],[298,-398],[292,-415],[286,-421],[279,-421],[275,-415]];
    m.surfaceAtlas='art/material-dyson.webp';m.uv=[];
    // The annulus is almost a kilometre across. Keep one atlas repeat near
    // 150 metres as the metal bends from the throat onto the mounting flange.
    for(let i=0;i<72;i++){
      const a=i*TAU/72,b=(i+1)*TAU/72,u0=(i%5)/5,u1=u0+1/5;
      let along=0;
      for(let j=0;j<profile.length-1;j++){
        const [r,y]=profile[j],[r2,y2]=profile[j+1];
        const length=Math.hypot(r2-r,y2-y)/150,end=along+length;
        const color=shade(j<3?'#455057':j===4?'#abb0a7':'#788780',.89+.10*Math.cos(i*7+j*9));
        while(along<end){
          const tile=Math.floor(along),next=Math.min(end,tile+1);
          const t=1-(end-along)/length,s=1-(end-next)/length;
          const at=(angle,k)=>radial(angle,r+(r2-r)*k,y+(y2-y)*k);
          const uvStart=m.p.length/3*2;
          quad(m,at(a,t),at(b,t),at(b,s),at(a,s),color);
          m.uv.length=uvStart;
          m.uv.push(u0,along-tile,u1,along-tile,u1,next-tile,u0,along-tile,u1,next-tile,u0,next-tile);
          along=next;
        }
      }
      if(i%3===0){
        tube(m,radial(a,259,-81),radial(a,259,-23),1.6,1.6,'#a1d5b1',8,.6);
        tube(m,radial(a,315,-3),radial(a,413,-141),5,9,'#4c5a57',8);
        // Flanged external coolant returns descend the back of the pressure shell.
        const rim=radial(a,423,-201),knee=radial(a,325,-229),foot=radial(a,305,-381);
        tube(m,rim,knee,3.2,3.2,'#8a8c7b',8);tube(m,knee,foot,3.2,3.2,'#757967',8);
      }
    }
    // Three inspection decks are part of the casing on both sides.
    // Keep every lip outside the 245 m transfer limit plus hull clearance.
    // Winding faces into the lumen, including on the Canvas path.
    for(let k=0;k<3;k++){
      const depth=193+k*96;
      for(let i=0;i<72;i++){
        const a=i*TAU/72,b=(i+1)*TAU/72;
        const lamp=k===0?'#ffb258':k===1?'#d6e8b1':'#71e2df';
        const band=(lo,r0,hi,r1,col,e=0,pad=0)=>{
          const u=a+pad,v=b-pad;
          quad(m,radial(u,r0,-depth-lo),radial(v,r0,-depth-lo),
            radial(v,r1,-depth-hi),radial(u,r1,-depth-hi),col,e,
            radial((u+v)*.5,290,-depth-(lo+hi)*.5));
        };
        band(-19,275,-9,264,i%4?'#65716e':'#b29160');
        band(-9,264,-4,262,'#29363b');
        band(-4,262,1,262,i%6?lamp:'#263a40',i%6?.78:0,.0025);
        band(1,262,9,262,'#46565a');
        band(9,262,16,275,'#25363b');
        if(k<2&&i%3===0){
          tube(m,radial(a,271,-depth-11),radial(a,271,-depth-83),2,2,'#a79b82',6);
          band(27,273,67,273,lamp,.56,.038);
        }
      }
    }
    return m;
  }
  // The ten load paths line up with the actual pressure-leaf pivots.
  // All of the machinery is outboard of the moving gasket. Positive y
  // is toward the approaching ship. The service galleries sit below it.
  function outerHingeDeck(m){
    const iron='#323b46',lip='#9a998e',gold='#baa16b',rail='#66717a',voids='#141d27';
    const step=TAU/10;
    for(let bay=0;bay<10;bay++){
      const axis=Math.PI/2-bay*step;
      const at=(r,y,x=0)=>radial(axis,r,y,x);
      const arc=(r0,r1,y0,y1,a,b,c,e=0)=>{
        const row=y=>[radial(a,r0,y),radial(b,r0,y),radial(b,r1,y),radial(a,r1,y)];
        const A=row(y0),B=row(y1),mid=midway(mean(A),mean(B));
        join(m,A,B,shade(c,.48));quad(m,...B,c,e,mid);
      };
      for(let k=0;k<8;k++){
        const a=axis+step*(k/8-.5),b=a+step/8,mid=(a+b)*.5;
        arc(178,208,-22,-14,a+.001,b-.001,k%2?'#414a51':'#4e5355');
        arc(210,252,-21,-12,a+.001,b-.001,voids);
        // Alternate warm induction cabinets and blue guide segments.
        arc(192,198,-15,-8,a+.001,b-.001,rail);
        arc(193,197,-8,-7.6,a+.004,b-.004,k===3||k===4?'#263338':'#94dfed',k===3||k===4?0:.68);
        arc(202,205,-14,-9,a,b,lip);
        arc(248,259,-16,-7,a+.0012,b-.0012,rail);
        arc(251,253,-7,-5,a,b,lip);
        // Recessed supply and return lines around the outside of the casing.
        arc(260,275,-16,-4,a+.0006,b-.0006,k%2?iron:voids);
        for(const r of [264,269,273]){
          tube(m,radial(a,r,-2),radial(b,r,-2),1.6,1.6,r===269?gold:rail,6);
        }
        arc(260,275,-5,.3,a-.004,a+.004,rail);
        arc(208,248,-13,-4,a-.004,a+.004,rail);
        arc(214,231,-12,-7,mid-.025,mid+.025,k%3?iron:rail);
        arc(235,243,-12,-6,mid-.023,mid+.023,iron);
        for(let j=-1;j<=1;j++){
          const q=mid+.012*j;
          arc(237,240,-6,-5.6,q-.003,q+.003,(j+bay+k)%5?'#ffb655':voids,(j+bay+k)%5?.82:0);
        }
        if(k%2===0){
          arc(174,263,-15,0,a-.012,a+.012,iron);
          arc(181,257,0,1.3,a-.008,a+.008,rail);
          arc(218,252,1.3,1.6,a-.003,a+.003,lip);
        }
      }
      // A fan of tapered fins under the ram distributes the hinge load.
      const fan=(a,r,y)=>at(144+Math.cos(a)*r,y,Math.sin(a)*r);
      for(let k=0;k<18;k++){
        const a=(k/18-.5)*Math.PI,b=a+Math.PI/18;
        const plate=(r,h,y)=>[fan(a,r,y),fan(a,h,y),fan(b,h,y),fan(b,r,y)];
        for(const [r,h,y,c] of [[3,32,17,iron],[30,34,20,lip]]){
          const A=plate(r,h,1),B=plate(r,h,y),mid=midway(mean(A),mean(B));
          join(m,A,B,shade(c,.52));quad(m,...B,c,0,mid);
        }
        tube(m,fan(a,6,17),fan(a,30,17),.46,1.05,rail,5);
      }
      // Bolted outer sleeves and twin guide rods sit above the flutes.
      for(const [r0,r1,width,c] of [[133,140,5.4,gold],[140,148,4.2,lip],[148,151,6.1,iron],
        [151,165,5.3,rail],[165,168,5.9,gold],[168,176,4.1,iron]]){
        tube(m,at(r0,24),at(r1,24),width,width,c,12);
      }
      for(const side of [-1,1]){
        tube(m,at(142,24,side*5.2),at(171,24,side*5.2),.86,.86,gold,6);
        tube(m,at(152,27.9,side*2.3),at(164,27.9,side*2.3),.8,.8,'#ffbf5a',6,.71);
        tube(m,at(171,22,side*4),at(171,12,side*9),2.1,3.2,rail,7);
      }
    }
  }
  function outerPressureSeat(){
    const m=mesh(),sides=10,pivot=129.142,half=Math.PI/sides;
    m.surfaceAtlas='art/material-dyson.webp';m.uv=[];
    // The ten straight sill edges meet the leaves. Four subdivisions per bay
    // blend their polygonal gasket out into the curved, existing casing.
    for(let i=0;i<sides;i++)for(let k=0;k<4;k++){
      const axis=Math.PI/2+i*TAU/sides,angle=j=>axis+(j/2-1)*half;
      const profile=j=>{
        const a=angle(j),inner=pivot/Math.cos(a-axis);
        return [[inner,13],[inner,22.2],[inner+7,24.3],[152,15.5],[178,-19.7],
          [224,-22],[263,-15],[270,-29],[224,-34],[178,-32],[inner,13]].map(([r,y])=>radial(a,r,y));
      };
      const a=profile(k),b=profile(k+1);
      const finish=['#4e5048','#c9ad71','#7b8980','#536863','#697570','#909387','#555e58','#495053','#3b4443','#444c49'];
      for(let j=0;j<a.length-1;j++){
        const start=m.p.length/3;
        quad(m,a[j],b[j],b[j+1],a[j+1],shade(finish[j],.95+.045*Math.cos(i*3+k)),j===1?.36:0);
        if(j===4||j===5)for(let v=start;v<m.p.length/3;v++){
          // One sector per texture patch, aligned with the bolts, including at the seam.
          const x=m.p[3*v],z=m.p[3*v+2];
          m.uv[2*v]=.5+(-Math.sin(axis)*x+Math.cos(axis)*z)/178;
          m.uv[2*v+1]=.04+(Math.hypot(x,z)-177)/103;
        }
      }
      if(k===1||k===2){
        const u=angle(k+.12),v=angle(k+.88);
        tube(m,radial(u,153,15.5),radial(v,153,15.5),.8,.8,'#f4d482',6,.82);
        tube(m,radial(u,226,-20),radial(v,226,-20),1.1,1.1,'#a4cfc3',6,.52);
      }
    }
    outerHingeDeck(m);
    return m;
  }
  function outerPressureLeaf(){
    const m=mesh(),hinge=129.142,halfWidth=hinge*Math.tan(Math.PI/10);
    m.surfaceAtlas='art/material-dyson.webp';m.uv=[];
    const outline=[[0,-hinge],[halfWidth,0],[0,4.63],[-halfWidth,0]];
    const layer=(fraction,y)=>outline.map(([x,z])=>[x*fraction,y,(z+42)*fraction-42]);
    const lower=layer(.995,-1.27),edge=layer(1,.72),top=layer(.986,1.24),inside=[0,0,-42];
    join(m,lower,edge,'#484e49');join(m,edge,top,'#b2a789');
    cap(m,lower,'#515951',0,inside);
    // Partition the load-bearing face into actual plates and intervening
    // seams. A coplanar trim over one large cap flickers in the Canvas painter.
    const tip=top[0][2],shoulder=top[1][2],width=z=>top[1][0]*(z-tip)/(shoulder-tip);
    const fractions=[-1,-.94,-.055,.055,.94,1];
    const rows=[tip,-113,-87,-85,-59,-57,-31,-29,-3,shoulder];
    const at=(u,z)=>[u*width(z),1.24,z];
    for(let row=0;row<rows.length-1;row++)for(let col=0;col<fractions.length-1;col++){
      const z=rows[row],end=rows[row+1],a=fractions[col],b=fractions[col+1];
      const plate=row%2===1&&(col===1||col===3);
      const start=m.p.length/3;
      quad(m,at(a,z),at(b,z),at(b,end),at(a,end),plate?'#77847c':'#636c62',0,inside);
      if(plate)for(let v=start;v<m.p.length/3;v++){
        m.uv[2*v]=.5+m.p[v*3]/98;
        m.uv[2*v+1]=.05+(m.p[v*3+2]+114)/130;
      }
    }
    tri(m,top[1],top[2],top[3],'#69776e',0,inside);
    for(const x of [-29,0,29])tube(m,[x-6,0,0],[x+6,0,0],2,2,'#4e5c57',12);
    tube(m,[0,1.35,-119],[0,1.35,-15],.56,.85,'#c1a96c',8,.38);
    return m;
  }
  function cityPowerSockets(m){
    const bronze='#664c3b',pewter='#969b93',oxide='#3f3935',mint='#9ce3ce';
    for(const [i,offset] of cityBeamSockets.entries()){
      // The lamps use survey metres. Build the lens directly on the beam
      // centreline in the city's 2.1-scale model, including its slight rise.
      const lamp=sub(add(innerCrystals[i],cityGeneratorLamp),innerCity);
      const axis=unit(sub(lamp,offset)),side=unit(cross(axis,[0,1,0])),up=cross(side,axis);
      const lens=scale(offset,1/2.1);
      const at=(z,x=0,y=0)=>add(add(lens,scale(axis,z)),add(scale(side,x),scale(up,y)));
      const rim=(z,r)=>Array.from({length:12},(_,j)=>at(z,r*Math.cos(j*TAU/12),r*Math.sin(j*TAU/12)));
      const back=rim(-105,19),inside=at(-45);
      cap(m,back,oxide,0,inside);
      let edge=back;
      for(const [z,r,color] of [[-78,31,pewter],[-48,34,bronze],[-40,30,oxide],[-26,30,oxide],[-20,40,pewter],[5,36,bronze]]){
        const next=rim(z,r);join(m,edge,next,color);edge=next;
      }
      // Raised faceplate around a recessed, outward-facing lens.
      for(const [r,color,light] of [[30,pewter,0],[27,i%2?amber:mint,.86],[17,oxide,0]]){
        const next=rim(5,r);
        for(let j=0;j<12;j++){
          const k=(j+1)%12;
          quad(m,edge[j],edge[k],next[k],next[j],color,light,inside);
        }
        edge=next;
      }
      const glass=rim(0,13);
      recess(m,edge,glass,pewter);cap(m,glass,mint,.58,inside);
      // Root the brackets inside the suspended bays. The west socket
      // cantilevers off the tramway instead of bridging a shipping lane.
      const bay=[0,1,2,0,0][i],bearing=i*TAU/5+.18+(bay-3.5)*.135+.022+.119/2;
      const foot=i===3?radial(Math.PI+.29,1670,-132,-120):radial(bearing,1330,-174);
      const saddle=at(-66,0,-48);
      tube(m,foot,saddle,34,22,bronze,8);
      tube(m,saddle,at(-66),28,19,oxide,8);
      for(const s of [-1,1]){
        const root=add(foot,scale(side,24*s)),brace=at(-87,23*s,-16);
        tube(m,root,brace,10,7,pewter,6);
        tube(m,root,at(-12,24*s,-18),8,5,bronze,6);
        tube(m,brace,at(-12,36*s,-8),7,5,pewter,6);
        tube(m,at(-59,33*s,0),at(-17,35*s,0),2,2,mint,6,.69);
      }
    }
  }
  function outerDome(){
    const m=mesh();
    for(let j=0;j<12;j++)for(let i=0;i<48;i++){
      const a=TAU*i/48,b=TAU*(i+1)/48,lo=j*Math.PI/24,hi=(j+1)*Math.PI/24;
      const at=(u,v)=>radial(u,v===Math.PI/2?0:290*Math.cos(v),143*Math.sin(v));
      quad(m,at(a,lo),at(b,lo),at(b,hi),at(a,hi),shade('#7d9fa4',.62+.12*Math.cos(i*.8+j*1.3)),.24,[0,-10,0]);
    }
    return m;
  }
  // The approach runs under the city. Build the public galleries, cooling
  // fins and inset lamp well on the underside of each suspended tower.
  function hangingWard(m,base,width,bearing,serial){
    const sill=serial%3*9-185,lantern=serial%6?'#ffcf89':'#83d2d6';
    const perimeter=(y,r)=>Array.from({length:12},(_,i)=>add(base,radial(bearing+i*TAU/12,width*r,y)));
    let last=perimeter(sill+17,.31);
    cap(m,last,lantern,.73,base);
    for(const [y,r,color,light] of [
      [sill+3,.39,'#1b3035'],[sill,.59,'#b2a384'],[sill+9,.71,'#728780'],
      [sill+19,.71,'#263339'],[sill+23,.72,lantern,.53],[sill+29,.8,'#392f24'],
      [-65,1.08,'#9a6637',-4],[-55,1.1,'#a29882'],[-50,1.01,'#233238'],
      [-34,1.03,'#25363b',-2],[-27,1.17,'#88928b'],[32,1.21,'#3f4b50',-1],[42,1.08,'#aaab93']
    ]){
      const next=perimeter(y,r);
      if(y===sill+3)recess(m,last,next,color);
      else join(m,last,next,color,light);
      last=next;
    }
    for(let i=0;i<6;i++){
      const a=bearing+i*TAU/6;
      const ribs=(y,r)=>[-.07,.07].map(t=>add(base,radial(a,r*width,y,width*t)));
      const [a0,a1]=ribs(sill+27,.79),[b0,b1]=ribs(-56,1.12);
      quad(m,a0,a1,b1,b0,'#aaa78e',.09,base);
      for(const [p,q,sign] of [[a0,b0,-1],[a1,b1,1]]){
        const delta=radial(a,-.14*width,0);
        quad(m,p,q,add(q,delta),add(p,delta),'#384342',0,add(base,radial(a,0,0,-sign*width)));
      }
    }
  }
  function cityViaduct(m,a){
    // Sections run along the span. Close each end in steps so that the
    // illuminated tramway turns into the station under a projecting roof.
    const profile=[[-.72,-.94],[.72,-.94],[1,-.64],[1,-.38],[.89,-.33],[.89,-.23],
      [1,-.15],[1,.54],[.81,.8],[-.81,.8],[-1,.54],[-1,-.15],[-.89,-.23],[-.89,-.33],[-1,-.38],[-1,-.64]];
    const section=(r,y,w)=>profile.map(([t,h])=>radial(a,r,y+w*h,t*w));
    const root=section(460,-140,265),end=section(1880,-76,165);
    const center=radial(a,1100,-105);
    for(let i=0;i<profile.length;i++){
      const j=(i+1)%profile.length,side=Math.min(i,profile.length-i);
      const color=['#455458','#929787','#69797c','#243039','#9cddcf','#344342','#667376','#989882','#6e8080'][side];
      quad(m,root[i],root[j],end[j],end[i],color,side===4?-3:side===0?-5:side===6?-1:.015,center);
    }
    const lip=section(1920,-75,140),door=section(1920,-75,115),inner=section(1897,-75,108);
    join(m,end,lip,'#acaa92');recess(m,door,inner,'#233239');
    for(let i=0;i<profile.length;i++){
      const j=(i+1)%profile.length;
      tri(m,root[i],root[j],radial(a,460,-140),'#424e50',0,center);
      quad(m,lip[i],lip[j],door[j],door[i],'#515f63',0,center);
      tri(m,inner[i],inner[j],radial(a,1897,-75),'#111723',0,center);
    }
    for(let i=-2;i<=2;i++){
      box(m,radial(a,1901,-92,i*36),[11,95,21],'#232933',.02,-a);
      box(m,radial(a,1908,-123,i*36),[5,8,16],'#80e8fa',.87,-a);
    }
    for(let i=0;i<11;i++){
      const f=(i+.5)/11,r=460+1420*f,w=265-100*f,y=-140+64*f;
      box(m,radial(a,r,y-.94*w),[14,18,w*1.42],'#95795c',.05,-a);
      for(const side of [-1,1])box(m,radial(a,r,y-.95*w-9,w*.61*side),[9,4,19],'#a5dfd4',.66,-a);
    }
  }
  // The skyline is measured in the opening camera at 4.25 s. Each rise
  // runs from the existing gallery floor to the tip of its lightning rod.
  // Unmarked roofs take their height from the district seed.
  const cityRoofRise={
    0:934,1:445,2:360,3:585,4:654,5:645,6:583,9:428,12:948,13:507,
    15:545,18:365,24:568,27:439,29:407,32:639,33:357,34:458,35:575,
    36:757,37:453,39:350,41:690,42:1110,44:852,45:424,47:735
  };
  // In the city shader, negative tags identify occupied glass (-1),
  // balcony windows (-2), tram (-3), lantern (-4), bed rails (-5) and walls (-6).
  function cityCrown(m,base,width,a,serial,height){
    const rise=cityRoofRise[serial]||Math.max(205,height*1.12);
    const copper='#be9f74',steel='#76808d',night='#344352';
    const axis=rise>470?10:8;
    const sweep=serial===5?98:serial===35?113:serial===41?74:0;
    const crowned=rise>490;
    const centre=t=>add(base,radial(a,sweep*t,rise*t));
    const loop=(t,r)=>Array.from({length:axis},(_,j)=>add(centre(t),radial(a+j*TAU/axis,r*width,0)));
    let prev=Array.from({length:12},(_,j)=>add(base,radial(a+j*TAU/12,width*1.08,42)));
    // The first taper joins the actual hanging gallery. Its cap keeps
    // the skirt continuous where the octagonal light well meets it.
    const root=add(base,[0,42,0]);
    cap(m,prev,steel,0,base);
    prev=Array.from({length:axis},(_,j)=>add(root,radial(a+j*TAU/axis,width,0)));
    const step=42/rise;
    const layers=[
      [.07,.94,night,-2],[.09,1.02,copper],[.12,1,steel],
      [.44,.76,night,-1],[.46,.83,copper],[.49,.80,'#797d7d'],
      [.51,.64,'#252b31',-2],[.71,.48,'#4d5a63',-1],[.73,.53,copper]
    ];
    if(crowned){
      layers.push([.74,.51,steel],[.755,.35,'#202a33'],[.84,.25,'#455461',-1],
       [.851,.27,copper],[.86,.24,steel],[.9,.12,'#8f9698'],[.905,.13,copper]);
    }else if(serial%3===1){
      layers.push([.77,.45,steel],[.8,.45,'#242f35',-2],[.85,.5,copper],[.89,.48,steel],[.92,.3,night]);
    }
    layers.push([.94,.044,steel],[.99,.024,'#bfa275'],[.994,.048,'#ee8d42',.92],[1,.046,'#ffb26c',1.8]);
    const at=t=>step+(1-step)*t;
    for(const [t,r,color,light=0] of layers){
      const next=loop(at(t),r);join(m,prev,next,color,light);prev=next;
    }
    cap(m,prev,amber,1,base);
    // Fluted piers interrupted by a projecting belt. Faces on each
    // side of a pier catch opposite light when viewed from below.
    for(let i=0;i<axis;i+=2){
      const nose=a+i*TAU/axis;
      const rib=(t,r,s)=>add(centre(at(t)),radial(nose,r*width,0,width*s));
      for(const [bottom,top,lo,hi] of [[.115,.45,1.02,.8],[.485,.72,.73,.53]]){
        const lower=rib(bottom,lo+.06,0),upper=rib(top,hi+.06,0);
        for(const side of [-1,1])quad(m,lower,upper,rib(top,hi-.06,side*.075),
         rib(bottom,lo-.065,side*.11),side>0?'#ceb18a':'#948576',.02,centre(at(bottom)));
      }
    }
    if(crowned){
      // Tapered outrigger chapels bridge the setback between the two
      // galleries. Stagger the roofs rather than repeating one cornice.
      for(let j=0;j<3;j++){
        const face=a+j*TAU/3+.31,top=.31+.068*((j+serial)%3);
        const bay=(t,w,r)=>[[-1,0],[1,0],[.75,1],[-.75,1]].map(([x,z])=>
         add(centre(at(t)),radial(face,(r+.27*z)*width,0,x*w*width)));
        const foot=bay(.08,.18,.88),neck=bay(top,.123,.72),roof=bay(top+.012,.14,.72);
        join(m,foot,neck,'#586069',-1);join(m,neck,roof,copper);
        const peak=add(centre(at(top+.068)),radial(face,.82*width,0));
        for(let k=0;k<4;k++)tri(m,roof[k],roof[(k+1)%4],peak,steel,.02,mean(roof));
      }
      // Narrow recessed fins divide the tall upper windows.
      for(let j=0;j<axis;j+=2){
        const face=a+j*TAU/axis;
        const p=(t,r,side)=>add(centre(at(t)),radial(face,width*r,0,side*width));
        for(const side of [-1,1]){
          quad(m,p(.748,.54,0),p(.891,.17,0),p(.86,.22,side*.065),p(.74,.39,side*.096),
           '#d6bc90',.06,centre(at(.75)));
        }
      }
    }
    return {rise,centre};
  }

  function cityReceiver(m){
    // Flush central strike plate. Its lower face remains the first
    // contact on axis at -472. The outer terraces shelter the pickup.
    const loop=(y,r)=>Array.from({length:64},(_,j)=>radial(j*TAU/64,r,y));
    let last=loop(-472,29);
    cap(m,last,'#f9d9a6',.56,[0,0,0]);
    for(const [y,r,col,em=0] of [
      [-470,43,'#bc804c'],[-468,52,'#352a29'],[-478,64,'#ccaa75'],
      [-480,69,'#916437'],[-480,83,'#352e29'],[-481,96,'#ffa14d',-2],
      [-484,104,'#cca770'],[-484,132,'#42505a'],[-479,143,'#a68b63'],
      [-479,160,'#3a3e44'],[-481,169,'#feb767',-2],[-484,182,'#aa8a58'],
      [-474,206,'#64717a'],[-465,207,'#be986a'],[-460,205,'#3b434c'],
      [-440,204,'#ffb965',-2],[-436,211,'#b79969'],[-428,211,'#575a57'],
      [-421,195,'#514945'],[-180,370,'#24343d']
    ]){
      const next=loop(y,r);
      for(let i=0;i<64;i++){
        const j=(i+1)%64;
        quad(m,last[i],last[j],next[j],next[i],col,em,[0,-180,0]);
      }
      last=next;
    }
    for(let i=0;i<32;i++){
      const a=i*TAU/32;
      tube(m,radial(a,205,-429),radial(a,343,-205),7,15,'#a29e87',5);
    }
  }
  function sphereCity(){
    const m=mesh(),rng=grow(7653);
    m.choirCity=m.canvasDepth=m.canvasAssembly=true;m.canvasTileScale=.0028;
    cityPowerSockets(m);
    // Terraced decks and branch avenues join the four districts to a hollow central quay.
    // The arrival cameras see the underside. Split the suspended districts
    // with deep channels so the emitter and inner sky read between their keels.
    const shell='#394351',underside='#1d2834';
    for(let wing=0;wing<5;wing++){
      const axis=wing*TAU/5+.18;
      for(let row=0;row<3;row++)for(let bay=0;bay<7;bay++){
        const lo=axis+(bay-3.5)*.135+.022,hi=lo+.119;
        const inner=185+row*415,outer=inner+394;
        const depth=-405+row*66+45*Math.cos((bay-3)*.65);
        const lower=[radial(lo,inner,depth-45),radial(hi,inner,depth-45),radial(hi,outer,depth),radial(lo,outer,depth)];
        const upper=[radial(lo,inner,-148),radial(hi,inner,-148),radial(hi,outer,-128),radial(lo,outer,-128)];
        join(m,lower,upper,shell,-6);const centre=midway(mean(lower),mean(upper));
        quad(m,...lower,shade(underside,1+.13*Math.cos(bay+row*3)),-5,centre);
        quad(m,...upper,shell,.02,centre);
        const mid=(hi+lo)/2;
        // Two stepped straps span each suspended bay and wrap the outer
        // cornice. Bevel the last break so the fan still reads in profile.
        for(const f of [.24,.92]){
          const r=inner+394*f,y=depth-45*(1-f);
          const edge=(u,h)=>[lo+.005,hi-.005].map(angle=>radial(angle,r+u,y+h+.114*u));
          const [l,r0]=edge(-7,1),[b,c]=edge(-3,-5),[p,q]=edge(6,-5),[s,t]=edge(8,1);
          quad(m,l,r0,c,b,'#888576',0,centre);
          quad(m,b,c,q,p,'#b4956c',.04,centre);
          quad(m,p,q,t,s,'#534940',0,centre);
        }
        tube(m,radial(mid,inner+5,depth-50),radial(mid,outer,depth-7),11,6,'#be9c74',7,-3);
        if((row+bay)%3===0){
          const foot=radial(mid,outer-80,depth+20),tip=radial(mid+.028,outer-110,depth-145-55*row);
          tube(m,foot,tip,42+row*9,3,'#918263',8,.04);
          tube(m,radial(mid,outer-50,depth-10),tip,8,2,'#c6b697',6,.40);
        }
      }
      for(let side of [-1,1]){
        const a=axis+side*.49;
        tube(m,radial(axis,240,-375),radial(a,1660,-153),26,13,'#938573',9,.04);
        tube(m,radial(a,780,-332),radial(a,1650,-166),8,6,'#88c9cd',6,-3);
      }
    }
    cityReceiver(m);
    for(let district=0;district<4;district++){
      const bearing=district*TAU/4+.29;
      cityViaduct(m,bearing);
      let previous;
      tube(m,radial(bearing,440,-28),radial(bearing,1900,50),12,5,'#96d1c8',6,.32);
      for(let side of [-1,1])for(let k=0;k<6;k++){
        const r=640+k*210,angle=bearing+side*(.19+rng()*.23),base=radial(angle,r,-108),
         width=34+rng()*90,height=(90+rng()*315)*(1.25-r/3900);
        const span=12+rng()*75,serial=district*12+k+(side>0?6:0);
        tube(m,radial(bearing,r,-80),base,47,25,'#414c58',6);
        hangingWard(m,base,width,angle,serial);
        const crown=cityCrown(m,base,width,angle,serial,height);
        if(k&&previous){
          const deck=Math.min(crown.rise,previous.rise)*(.47+span/420);
          const from=previous.centre(deck/previous.rise),to=crown.centre(deck/crown.rise);
          tube(m,from,to,15,15,'#545e69',6,-1);
          tube(m,add(from,[0,14,0]),add(to,[0,14,0]),4,4,'#cca972',5);
        }
        previous=crown;
      }
    }
    disc(m,-180,-60,630,560,'#655f71',36);
    for(let i=0;i<12;i++){
      const a=i*TAU/12;
      tube(m,radial(a,325,-81),radial(a,208,55),17,10,'#848e88',8);
    }
    ring(m,208,16,55,48,titanium);ring(m,196,5,60,48,ice,.72);
    return m;
  }
  // Keep the profile inside the unit sphere used for broad-phase contact.
  // One closed geodesic surface per fragment. Subdivide shared edges before
  // cutting the stone so adjacent slabs and crater rims never open cracks.
  // The flight mesh keeps a coarser level of the same seeded elevation map.
  function mantleFragment(seed,close=false){
    const random=grow(73561+seed*2551),m=mesh(),phase=random()*TAU;
    const direction=()=>{
      const a=random()*TAU,y=random()*2-1,r=Math.sqrt(1-y*y);
      return [r*Math.cos(a),y,r*Math.sin(a)];
    };
    const plane=unit([random()-.5,.64,random()-.5]);
    const cleavage=Array.from({length:7},()=>[direction(),.51+.34*random()]);
    const pits=Array.from({length:9},()=>[direction(),.11+.30*random(),.09+.21*random()]);
    const tint=['#706562','#796755','#6b6b70','#695d54','#544f51','#535763'][seed%6];
    const bend=direction(),mass=direction(),ridge=direction();
    const axis=[.86+.14*random(),.65+.35*random(),.74+.26*random()];
    const verts=[],normals=[],heights=[],pore=[];
    function site(d,rough){
      const p=unit(d),id=verts.length;
      verts.push(p);heights.push(rough);normals.push([0,0,0]);return id;
    }
    for(let k=0;k<3;k++)for(const sign of [-1,1]){
      const p=[0,0,0];p[k]=sign;site(p,random()*.14-.07);
    }
    let faces=[];
    for(const a of [0,1])for(const b of [2,3])for(const c of [4,5]){
      faces.push(dot(verts[a],cross(verts[b],verts[c]))>0?[a,b,c]:[a,c,b]);
    }
    for(let step=0;step<(close?4:3);step++){
      const mids=new Map(),next=[],noise=.165*Math.pow(.59,step);
      function split(i,j){
        const key=Math.min(i,j)*4096+Math.max(i,j);
        if(!mids.has(key)){
          const h=(heights[i]+heights[j])*.5+(random()*2-1)*noise;
          mids.set(key,site(add(verts[i],verts[j]),h));
        }
        return mids.get(key);
      }
      for(const [a,b,c] of faces){
        const u=split(a,b),v=split(b,c),w=split(c,a);
        next.push([a,u,w],[u,b,v],[w,v,c],[u,v,w]);
      }
      faces=next;
    }
    for(const [i,p] of verts.entries()){
      let r=.89+heights[i]+.105*dot(mass,p);
      for(const [n,d] of cleavage){
        const side=dot(p,n);
        if(side>0)r=Math.min(r,d/side+heights[i]*.41);
      }
      let cavity=0;
      for(const [n,size,depth] of pits){
        const q=Math.max(0,2-2*dot(p,n))/(size*size);
        if(q>1.45)continue;
        cavity=Math.max(cavity,(1-Math.min(q,1))**2*depth);
        r+=.035*Math.max(0,1-3*Math.abs(q-.88));
      }
      const band=dot(plane,p)+.067*Math.sin(7*dot(p,bend)+phase);
      r+=.028*Math.sin(band*24+phase)-.114*Math.max(0,1-Math.abs(dot(p,ridge)+.26)*9)-cavity;
      pore.push(cavity);
      verts[i]=p.map((v,k)=>v*axis[k]*Math.max(.24,Math.min(.989,r)));
    }
    const facets=faces.map(([a,b,c])=>{
      const normal=unit(cross(sub(verts[b],verts[a]),sub(verts[c],verts[a])));
      for(const i of [a,b,c])normals[i]=add(normals[i],normal);
      return normal;
    });
    for(const [j,face] of faces.entries()){
      const normal=facets[j],tone=.86+random()*.32;
      for(const i of face){
        const p=verts[i],soft=unit(normals[i]),breakage=dot(normal,soft);
        const n=breakage>.74?unit(add(soft,scale(normal,.78))):normal;
        const bed=dot(plane,p)+.062*Math.sin(dot(p,bend)*9+phase);
        const col=shade(tint,tone*(1-1.8*pore[i])*(.92+.11*Math.sin(bed*34)+.25*Math.max(0,breakage-.63)));
        m.p.push(...p);m.n.push(...n);m.c.push(...col);m.e.push(0);
      }
    }
    m.choirMantle=true;m.materialScale=.55;
    m.rockStrata={plane,depth:1,axes:[1,1,1],phase};
    return m;
  }
  function cityPowerSupply(seed){
    const m=mesh(),rng=grow(29091+seed*203),phase=rng()*TAU;
    m.choirCrystal=m.canvasDepth=m.canvasAssembly=true;m.canvasTileScale=.008;
    // Each emerald hangs from a machined collar. Cut the eight corners back
    // to thin polished arrises. The belt is level with the underside of the
    // contact ring, and the surveyed beam socket stays inside the stone.
    const sides=8,point=[0,-342,0],belt=91;
    const mix=(a,b,t)=>add(a,scale(sub(b,a),t));
    const corners=Array.from({length:sides},(_,i)=>radial(phase+i*TAU/sides,309,belt));
    const rim=corners.flatMap((p,i)=>[mix(p,corners[(i+sides-1)%sides],.047),mix(p,corners[(i+1)%sides],.047)]);
    const jade=['#0d271e','#123524','#144832','#286447','#38815c','#6dab72','#abdfad'];
    for(let i=0;i<rim.length;i++){
      const left=rim[i],right=rim[(i+1)%rim.length];
      if(!(i%2)){
        tri(m,point,left,right,shade('#73a989',.38+.44*rng()),.14,[0,0,0]);
        continue;
      }
      // Broad planar cuts carry nested reflections of the opposite facets.
      // Each inclusion subdivides a triangle in its own plane, avoiding
      // overlay geometry and depth flicker in long shots of the city.
      const tint=.74+.45*rng();
      function cut(a,b,c,level){
        const col=shade(jade[level],tint);
        tri(m,a,b,c,col,.025+.009*level*level,[0,0,0]);
      }
      function fracture(a,b,c,level,depth=3){
        if(!depth)return cut(a,b,c,level);
        const inner=mix(mix(a,b,.15+.7*rng()),c,.08+.58*rng());
        const flare=Math.min(6,level+(rng()<.12?2:1));
        fracture(a,b,inner,level,depth-1);
        fracture(b,c,inner,flare,depth-1);
        fracture(c,a,inner,Math.max(0,level-1),depth-1);
      }
      const lane=(a,b,t)=>mix(mix(point,a,t),mix(point,b,t),.13+.74*rng());
      const top=lane(left,right,.93),heart=lane(left,right,.68),toe=lane(left,right,.29);
      const lo=mix(point,left,.36),hi=mix(point,right,.46);
      fracture(left,right,top,0,2);
      fracture(left,top,heart,1);fracture(top,right,heart,2);
      fracture(left,heart,lo,1);fracture(heart,right,hi,1);
      fracture(lo,heart,toe,3);fracture(heart,hi,toe,2);
      cut(lo,toe,point,1);cut(toe,hi,point,0);
    }

    // Recess the emitters under a continuous bronze lip. The radial plates
    // and service bays share the same angular datum as the polished cuts.
    const brass='#ae895f',gilt='#edc587',seal='#18252b',iron='#596267',teal='#92ebdc';
    // Each receiver has a different tuning length above its ceramic insulator.
    const mast=24+28*rng();
    const stack=[
      [91,307,iron],[98,312,iron],[103,314,brass],[108,303,seal],
      [124,303,seal],[127,321,brass],[133,323,gilt],[147,309,iron],
      [155,276,brass],[160,273,seal],[177,198,iron],[181,195,brass],
      [187,111,seal],[191,109,gilt],[206,95,iron],[212,93,brass],
      [220,77,seal],[258,64,iron],[263,63,brass],[265,50,seal],
      [271,48,iron],[297,26,brass],[301,22,gilt],[313,17,seal],[318,12,brass],
      [343,6,iron],[348,6,gilt],[348+mast,1,gilt]
    ];
    let last;
    for(const [y,r,col] of stack){
      const row=Array.from({length:64},(_,j)=>radial(phase+j*TAU/64,r,y));
      if(last)join(m,last,row,col,col===gilt?.14:col===iron?.048:.015);
      else cap(m,row,seal,0,[0,y+1,0]);
      last=row;
    }
    cap(m,last,gilt,.38,[0,350,0]);
    for(let i=0;i<32;i++){
      const a=phase+i*TAU/32;
      const plate=(r,y,size,col,e=0,t=0)=>box(m,radial(a,r,y,t),size,col,e,-a);
      plate(305,115,[9,18,8],brass);
      plate(314,139,[14,9,4],iron);
      plate(316,139,[6,7,36],shade(iron,.76+rng()*.3),.04,28);
      plate(319,138,[3,4,3],gilt,.12,14);
      plate(302,115,[5,5,i%4===0?32:10],teal,i%4===0?.92:.38,24);
      // Break the roof into stepped shield petals with narrow expansion joints.
      const panel=(r0,y0,r1,y1,width,col)=>{
        const ends=(r,y)=>[radial(a+.009,r,y),radial(a+width,r,y)];
        const [p,q]=ends(r0,y0),[s,t]=ends(r1,y1);
        const face=[p,q,t,s],back=face.map(v=>add(v,[0,-9,0]));
        join(m,face,back,seal);
        cap(m,face,col,.05,[0,0,0]);
      };
      panel(274,162,215,178,.183,shade(iron,.66+.55*rng()));
      panel(185,185,121,191,.177,shade(iron,.67+.43*rng()));
      tube(m,radial(a,282,155),radial(a,116,193),4,2,i%4?iron:brass,5,.084);
      plate(231,176,[18,6,5],seal,.05,19);
      plate(234,179,[11,2,3],i%8?brass:teal,.23,19);
      if(i%2)continue;
      plate(201,170,[24,16,17],seal);
      plate(208,178,[13,5,12],brass);
      tube(m,radial(a,78,216),radial(a,64,262),4,3,brass,6);
      plate(70,234,[8,23,8],teal,.38);
      plate(71,229,[11,4,10],iron);
      plate(96,203,[9,12,15],iron,.04);
      plate(101,203,[2,3,9],teal,.32);
      if(i%8)continue;
      tube(m,radial(a,154,176),radial(a,154,209),13,9,iron,8);
      tube(m,radial(a,154,209),radial(a,154,247),6,1,gilt,6,.16);
    }
    return m;
  }
  function cityGunPlatform(){
    const m=mesh();disc(m,-63,-31,60,123,'#526466',32);disc(m,-31,19,123,86,'#839385',32);
    disc(m,19,68,86,32,'#93a492',32);disc(m,68,123,32,5,'#839183',20);
    for(let i=0;i<8;i++){
      const a=i*TAU/8,root=radial(a,63,3),out=radial(a+.10,148,-7),tip=radial(a+.15,193,-31);
      tube(m,root,out,34,22,'#7c9081',12);tube(m,out,tip,22,4,'#a1ae99',10);
      tube(m,radial(a-.17,65,-29),out,6,4,'#526c66',10);
      discAt(m,radial(a,92,14),10);
      tube(m,radial(a,78,21),radial(a+.22,70,33),2.1,1.3,'#8ee2cb',7,.42);
    }
    function discAt(model,at,r){tube(model,add(at,[0,-4,0]),add(at,[0,5,0]),r*1.4,r,'#465958',20)}
    return m;
  }
  function sphereCrystal(){
    const m=mesh();disc(m,-140,0,2,82,'#706a88',8);disc(m,0,123,82,4,'#aea5bf',8);
    for(let i=0;i<8;i++){
      const a=i*TAU/8;
      tube(m,radial(a,82,0),[0,121,0],3,1,'#b0f4ef',5,.64);
      tube(m,radial(a,82,0),[0,-138,0],3,1,'#92adb8',5,.42);
    }
    return m;
  }
  function cityField(){
    const m=mesh();
    for(let i=0;i<16;i++){
      const a=i*TAU/16;
      for(let k=0;k<12;k++){
        const b=k*Math.PI/24,c=(k+1)*Math.PI/24;
        tube(m,radial(a,920*Math.cos(b),920*Math.sin(b)),radial(a,920*Math.cos(c),920*Math.sin(c)),3,3,'#86c6eb',5,.65);
      }
    }
    for(let k=1;k<6;k++){const a=k*Math.PI/12;ring(m,920*Math.cos(a),2,920*Math.sin(a),48,'#96bed6',.48)}
    return m;
  }
  function choirLair(surveyed=false){
    const m=mesh(),steps=96;
    // Widen the outer shelves without stretching the airlock, its fittings, or
    // the pilot's clearance through the throat.
    const surface=(a,r,y)=>radial(a,surveyed?r+Math.max(0,r-245)*2.55:r,y);
    // Closed meridian section from the bowl floor, across the skin, and back down the open throat.
    const profile=[[.1,-210],[325,-210],[555,-135],[618,-49],[640,-9],[586,70],[479,135],[317,189],[165,218],[132,213],
      [113,180],[105,100],[127,58],[201,24],[245,-46],[204,-103],[122,-137],[.1,-137]];
    const pos=(i,k)=>{
      const a=i*TAU/steps,[rad,y]=profile[k],flute=1+.027*Math.cos(12*a)+.012*Math.cos(6*a+.35);
      return surface(a,rad*flute,y);
    };
    const normal=(i,k)=>unit(cross(sub(pos(i,Math.min(profile.length-1,k+1)),pos(i,Math.max(0,k-1))),sub(pos(i+1,k),pos(i-1,k))));
    for(let i=0;i<steps;i++)for(let k=0;k<profile.length-1;k++){
      const interior=k>8,n0=normal(i,k),n1=normal(i,k+1),n2=normal(i+1,k+1),n3=normal(i+1,k);
      quad(m,pos(i,k),pos(i,k+1),pos(i+1,k+1),pos(i+1,k),
        interior?'#817789':'#817d78',interior?.045:.015);
      m.n.splice(m.n.length-18,18,...n0,...n1,...n2,...n0,...n2,...n3);
    }
    for(let i=0;i<24;i++){
      const a=TAU*i/24;
      for(let k=3;k<9;k++)tube(m,pos(i*steps/24,k),pos(i*steps/24,k+1),k<6?6:4,4,i%2?'#655571':'#876d92',7);
      tube(m,surface(a,119,177),surface(a,111,101),2.9,2.1,'#bd8fdd',5,.72);
      // Curved structural ribs follow the chamber wall into the cell socket.
      const rib=[surface(a,105,148),surface(a+.025,100,102),surface(a+.08,121,56),
        surface(a+.12,193,21),surface(a+.17,224,-45),surface(a+.21,188,-101),surface(a+.24,112,-131),surface(a+.25,41,-134)];
      for(let k=0;k<rib.length-1;k++)tube(m,rib[k],rib[k+1],k<2?3:5,3.2,'#a69c95',7,.018);
      if(i%2===0){
        const node=surface(a+.12,188,17);
        tube(m,node,add(node,[0,6,0]),4.5,2.5,'#a8dacf',8,.48);
      }
      if(i%2===0){
        const root=surface(a,502,89),elbow=surface(a,690,36),tip=surface(a,803,-18);
        tube(m,root,elbow,35,23,'#51475d',9);tube(m,elbow,tip,23,8,'#675872',9);
        tube(m,surface(a,550,85),surface(a,737,20),3,1,'#b87dd3',5,.55);
      }
    }
    if(surveyed){
      // Scutes grow along the actual two facets under each plate. A chord
      // across both facets cuts through the flutes at their widest point.
      const random=grow(0x35250),cols=10,rows=10;
      const tones=['#527177','#796c8a','#5d778a','#695e7c','#708987'];
      for(let i=0;i<steps;i+=2)for(let k=4;k<8;k++){
        const base=tones[Math.floor(random()*tones.length)],rise=18+12*random();
        const curl=random()*.2-.1,lean=random()*.14-.07,hue=.88+.19*random();
        const bed=Array.from({length:3},(_,n)=>[k,k+1].map(j=>({p:pos(i+n,j),n:normal(i+n,j)})));
        function vertex(x,y){
          const t=x/cols,v=y/rows;
          const width=.92-.42*Math.pow(2*v-1,4)-.16*v*v;
          const u=2*Math.max(.015,Math.min(.985,.5+(t-.5)*width+lean*(v-.5)+curl*Math.sin(v*Math.PI)*.42));
          const bar=Math.min(1,Math.floor(u)),f=u-bar;
          const w=.022+.952*v,blends=[(1-f)*(1-w),f*(1-w),(1-f)*w,f*w];
          const corners=[bed[bar][0],bed[bar+1][0],bed[bar][1],bed[bar+1][1]];
          const mix=key=>corners.reduce((a,q,j)=>add(a,scale(q[key],blends[j])),[0,0,0]);
          const edge=Math.sin(t*Math.PI)*Math.sin(w*Math.PI);
          const rib=Math.exp(-120*(t-.5)**2);
          const contour=rise*Math.pow(edge,.68)+rib*edge*6+1.7*Math.sin(v*19+t*5)*edge;
          const axis=unit(mix('n'));
          return {p:add(mix('p'),scale(axis,2.5+contour)),axis};
        }
        const grid=Array.from({length:rows+1},(_,y)=>Array.from({length:cols+1},(_,x)=>vertex(x,y)));
        for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
          const tangent=sub(grid[y][Math.min(cols,x+1)].p,grid[y][Math.max(0,x-1)].p);
          const length=sub(grid[Math.min(rows,y+1)][x].p,grid[Math.max(0,y-1)][x].p);
          grid[y][x].n=unit(cross(length,tangent));
        }
        function skin(a,b,c,tone,glow){
          for(const v of [a,b,c]){
            m.p.push(...v.p);m.n.push(...v.n);m.c.push(...tone);m.e.push(glow);
          }
        }
        function lip(a,b){
          const under=v=>sub(v.p,scale(v.axis,7));
          quad(m,a.p,b.p,under(b),under(a),'#373343',.012);
        }
        for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
          const a=grid[y][x],b=grid[y+1][x],c=grid[y+1][x+1],d=grid[y][x+1];
          const rim=x===0||x===cols-1||y===0||y===rows-1;
          const sheen=rim?.76:y===2||y===7?.92:1;
          const tone=shade(base,hue*sheen*(x===4||x===5?1.16:1));
          skin(a,b,c,tone,.024);skin(a,c,d,tone,.024);
          if(!x)lip(a,b);if(!y)lip(d,a);
          if(x===cols-1)lip(c,d);if(y===rows-1)lip(b,c);
        }
        // Short luminous channels follow the keel and split at the tip.
        const length=6+Math.floor(random()*4);
        for(const x of [3,5,7]){
          const vein=x===5&&random()>.25;
          for(let y=1;y<length;y++){
            const a=grid[y][x],b=grid[y+1][x];
            const edge=(v,n)=>add(v.p,add(scale(v.n,.6),scale(unit(sub(grid[n][x+1].p,v.p)),x===5?2.6:1.5)));
            quad(m,add(a.p,scale(a.n,.6)),add(b.p,scale(b.n,.6)),edge(b,y+1),edge(a,y),
              vein?'#91e6dc':'#afa2bf',vein?.58:.11);
          }
        }
      }
      // Each generator has its own forked feed from the shell and a seat
      // beneath the emitter. Their centres are the same survey fixes as combat.
      for(const fix of shellFeeds){
        const [x,y,z]=plasmaLocal(...fix),a=Math.atan2(z,x),tip=[x,y-18,z];
        for(const side of [-1,1]){
          const shoulder=surface(a+side*.11,535,100),bend=radial(a+side*.06,Math.hypot(x,z)*.81,32);
          tube(m,shoulder,bend,28,17,'#666274',13);tube(m,bend,tip,17,15,'#667283',13);
          tube(m,add(shoulder,[0,20,0]),add(bend,[0,11,0]),3.2,2.4,'#a2b2bf',8,.25);
        }
        tube(m,[x,y-31,z],[x,y-16,z],38,27,'#57636c',24);
      }
    }
    ring(m,130,3.5,212,72,'#bba1c9',.55);ring(m,220,2,-63,64,'#b991ce',.45);
    disc(m,-138,-109,40,25,'#51465a');disc(m,-109,-102,25,30,'#ab81bc',18,.52);
    return m;
  }
  function lairChamber(){
    // Continuous inner skin. The inlet and outlet are aligned with the charted
    // airlocks; the lumen widens into a vaulted chamber around the source.
    const m=mesh(),sides=32,rows=64,start=-1650,end=1475;
    function wall(j,z,inset=0){
      const a=j*TAU/sides,t=(z-start)/(end-start),bulge=Math.sin(Math.PI*t)**.8;
      const flare=78*Math.exp(-((z+960)**2)/80000),flute=1+.042*Math.cos(8*a+1.3*t);
      const radius=(78+218*bulge+flare)*flute-inset;
      return [(.91*radius)*Math.cos(a)+13*Math.sin(t*TAU),radius*Math.sin(a),z];
    }
    for(let i=0;i<rows;i++){
      const z=start+(end-start)*i/rows,next=start+(end-start)*(i+1)/rows;
      for(let j=0;j<sides;j++){
        const a=wall(j,z),b=wall(j+1,z),c=wall(j+1,next),d=wall(j,next);
        // The pilot sees the lining from within.
        quad(m,d,c,b,a,['#354344','#394852','#454754','#42464b'][(Math.floor(j/2)+Math.floor(i/3))%4]);
        if(i%3===1)tube(m,wall(j,z,4),wall(j+1,z,4),4.8,4.8,'#627071',8);
        if(j%4===0){
          const j1=j+.32*Math.sin(i*.28),j2=j+.32*Math.sin((i+1)*.28);
          tube(m,wall(j1,z,8),wall(j2,next,8),7,7,'#615866',10);
          tube(m,wall(j1+.17,z+3,10),wall(j2+.17,next-3,10),1.8,1.8,z< -550?'#93d1ad':'#b389a5',7,.36);
        }
      }
    }
    for(const z of [start,end]){
      const ring=Array.from({length:sides},(_,i)=>wall(i,z));
      cap(m,ring,'#384349',.02,[0,0,z+(z>0?20:-20)]);
      for(let i=0;i<16;i++)tube(m,wall(i*2,z),[0,0,z],2.3,1,'#736675',8);
    }
    // Curving branches suspend the cell collar around a clear tractor path.
    for(let i=0;i<8;i++){
      const a=i*TAU/8,at=(r,z,twist)=>[Math.cos(a+twist)*r,Math.sin(a+twist)*r,z];
      const root=wall(i*4,-1180),elbow=at(108,-1170,.12),neck=at(42,-1135,.32),tip=at(26,-1119,.42);
      // The grippers have bundled tendons and articulated knuckles; the open
      // centre is the same space the tractor ray must pass through.
      tube(m,root,elbow,14,8,'#596776',14);
      const axis=unit(sub(elbow,root)),across=[-Math.sin(a),Math.cos(a),0];
      for(const sign of [-1,1]){
        const base=add(root,scale(across,sign*12)),joint=add(elbow,scale(across,sign*7));
        tube(m,base,joint,4.4,2.4,'#728185',10);
        tube(m,joint,add(neck,scale(across,sign*3)),2.4,1.2,'#93b3ac',9,.16);
      }
      for(let band=0;band<5;band++){
        const at=add(scale(root,.1+band*.16),scale(elbow,.9-band*.16));
        tube(m,at,add(at,scale(axis,5)),9.8+band*.9,9.8+band*.9,'#9a8499',14);
      }
      tube(m,elbow,neck,8,4,'#93889b',12);
      const joint=at(34,-1118,.38);tube(m,neck,joint,5.5,4,'#535d71',12);
      tube(m,joint,tip,4,2.3,'#80ad98',10,.19);
      tube(m,tip,at(24,-1118,.42),2.5,2.1,'#c7efc8',12,.62);
    }
    return m;
  }
  function shellBattery(){
    const m=mesh();
    // A radially ribbed body carries two emitter cups on the upper carapace.
    disc(m,-.58,-.43,.28,.81,'#4c5466',24);
    disc(m,-.43,-.16,.81,1.05,'#59667a',32);
    disc(m,-.16,.14,1.05,.83,'#748087',32);
    disc(m,.14,.34,.83,.57,'#889094',32);
    disc(m,.34,.43,.57,.34,'#646f78',32);
    for(let n=0;n<8;n++){
      const a=TAU*n/8,foot=radial(a,.62,.22),joint=radial(a+.13,1.27,-.08),tip=radial(a+.18,1.68,-.45);
      tube(m,foot,joint,.16,.12,'#5c6476',10);tube(m,joint,tip,.12,.034,'#808690',10);
      tube(m,radial(a+.15,.69,.22),radial(a+.15,.94,.08),.036,.024,'#a1d7cc',8,.42);
    }
    for(const sign of [-1,1]){
      const x=sign*.43,z=sign*.32;
      tube(m,[x,.15,z],[x,.40,z],.23,.22,'#4d6170',20);
      tube(m,[x,.37,z],[x,.42,z],.235,.23,'#849492',20);
    }
    return m;
  }
  // The twelve facets turn about local Z. Each paired flange steps back to
  // a narrower energized drum, leaving clearance between the projecting lips.
  function plasmaGenerator(){
    const m=mesh();m.uv=[];m.surfaceAtlas='art/material-lair-generator.webp';
    m.surfaceTexture='art/material-choir.webp';m.materialScale=.12;
    const shoulder=0,conductor=1,armor=2,crown=3;
    // Axial station, radius, and the material leading up to this station.
    const stations=[[-57.944,0],[-49.944,30.026,crown],[-37.418,47.514,crown],
      [-37.422,35.613,shoulder],[-29.511,35.613,conductor],[-29.509,57.583,shoulder],
      [-6.532,66.592,armor],[-6.532,50.069,shoulder],[6.016,50.069,conductor],
      [5.998,66.592,shoulder],[28.957,57.583,armor],[28.958,35.613,shoulder],
      [36.870,35.613,conductor],[36.866,47.514,shoulder],[49.392,30.026,crown],[57.392,0,crown]];
    const colors=['#6a807e','#d5c574','#425057','#41525d'];
    const ring=([z,r])=>Array.from({length:12},(_,i)=>[r*Math.cos(i*TAU/12),r*Math.sin(i*TAU/12),z]);
    let left=ring(stations[0]);
    for(let k=1;k<stations.length;k++){
      const [z,r,mat]=stations[k],prior=stations[k-1],right=ring(stations[k]);
      // The gold edge of each shoulder meets the narrower energy channel.
      const reverse=mat===shoulder?r>prior[1]:mat===crown&&z>0;
      const u0=(mat%2)*.5+.003,u1=u0+.494,row=Math.floor(mat/2)*.5+.003;
      const v0=row+(reverse?.494:0),v1=row+(reverse?0:.494);
      const ink=colors[mat],light=mat===conductor?.30:0;
      for(let i=0;i<12;i++){
        const j=(i+1)%12;
        if(prior[1]){
          tri(m,left[i],left[j],right[j],ink,light);
          m.uv.push(u0,v0,u1,v0,r?u1:(u0+u1)/2,v1);
        }
        if(r){
          tri(m,left[i],right[j],right[i],ink,light);
          m.uv.push(prior[1]?u0:(u0+u1)/2,v0,u1,v1,u0,v1);
        }
      }
      left=right;
    }
    // Grow a row of overlapping scales from each sloping face. The roots
    // follow the flat chord, not a cylinder, so they stay seated at both
    // ends without bridging the exposed gold channels.
    for(const [start,end] of [[6,5],[9,10],[2,1],[13,14]]){
      const [z0,r0]=stations[start],[z1,r1]=stations[end],outer=r0>60;
      for(let i=0;i<12;i++){
        const angle=(i+.5)*TAU/12,axis=[Math.cos(angle),Math.sin(angle),0];
        function face(u,v,h){
          const radius=r0+(r1-r0)*v;
          const x=radius*Math.cos(TAU/24)+h,y=radius*Math.sin(TAU/24)*u;
          return [axis[0]*x-axis[1]*y,axis[1]*x+axis[0]*y,z0+(z1-z0)*v];
        }
        const patina=shade(i%3?'#597177':'#757572',.92+.12*Math.sin(i*7+start));
        for(const side of [-1,1]){
          const contour=[[.09,.06],[.47,.12],[.94,.33],[.89,.77],[.51,.96],[.14,.73]];
          const border=(inset,h)=>contour.map(([u,v])=>face(side*(u+(.5-u)*inset),v+(.5-v)*inset,h));
          const root=border(0,-.25),edge=border(.06,.53),lid=border(.18,1.14);
          join(m,root,edge,'#293944');join(m,edge,lid,'#aa936e');
          const crest=face(side*.47,.43,1.67);
          for(let j=0;j<lid.length;j++)tri(m,lid[j],lid[(j+1)%lid.length],crest,shade(patina,1-.07*j),0,mean(root));
          if(outer){
            const elbow=face(side*.42,.53,1.51);
            tube(m,face(0,.24,1.8),elbow,.64,.48,'#b48550',6);
            tube(m,elbow,face(side*.80,.68,.98),.48,.26,'#d9b47a',6);
          }
        }
        const at=h=>face(0,.24,h),size=outer?2.3:1.4;
        tube(m,at(-.2),at(1.7),size,size*.78,'#92724f',10);
        tube(m,at(1.7),at(2),size*.76,size*.56,'#20333b',10);
        tube(m,at(2),at(2.24),size*.41,size*.32,'#ffda88',10,.42);
      }
    }
    // The raised metal uses the triplanar Choir finish over vertex colour.
    while(m.uv.length<m.e.length*2)m.uv.push(-1,-1);
    return m;
  }
  function lairEmitter(active){
    const m=mesh();
    tube(m,[0,-19,0],[0,8,0],26,22,'#514456',12);
    for(let i=0;i<4;i++)ring(m,23-i,2,2+i*6,24,'#a491a8',.12);
    for(let i=0;i<8;i++)tube(m,radial(i*TAU/8,22,-8),radial(i*TAU/8,15,33),3.7,1.9,'#776487',6);
    disc(m,6,26,16,7,active?'#c095fc':'#514658',24,active?.8:0);
    for(let i=0;i<12;i++){
      const a=i*TAU/12,root=radial(a,22,-9),joint=radial(a+.12,26,4),tip=radial(a+.20,18,20);
      tube(m,root,joint,2.4,1.9,'#637785',9);tube(m,joint,tip,1.9,.85,'#8c9b91',9);
      tube(m,radial(a+.21,16.5,17),radial(a+.24,13.3,23),1.0,.65,active?'#d7b7fa':'#5e5363',7,active?.65:0);
    }
    return m;
  }
  // Revolve a profile around a shaft. Retain the winding on the way
  // back to the axle so the iris and hollow sockets also shade inside.
  function turnedPart(m,origin,axis,section,sides){
   const n=unit(axis),u=unit(cross(Math.abs(n[1])>.999?[0,0,1]:[0,1,0],n)),v=cross(n,u);
   let previous;
   for(const [z,r,color,em=0] of section){
    const center=add(origin,scale(n,z));
    const ring=Array.from({length:sides},(_,i)=>{
     const a=i*TAU/sides;
     return add(center,add(scale(u,r*Math.cos(a)),scale(v,r*Math.sin(a))));
    });
    if(previous)for(let i=0;i<sides;i++){
     const j=(i+1)%sides;
     quad(m,previous[i],previous[j],ring[j],ring[i],color,em);
    }
    previous=ring;
   }
  }
  // Close pass under the keel. Keep the city cell's nine bays and the same
  // bearing planes. The glass, cage and locking face travel as one body.
  function lairCell(){
   const m=mesh(),up=[0,1,0],pitch=2*Math.PI/9;
   const black=[.074,.062,.086],carbon=[.18,.156,.195],steel=[.43,.39,.46],nickel=[.77,.70,.66];
   const brass=[.86,.55,.215],copper=[.59,.266,.115],violet=[.53,.185,.87],lamp=[.95,.704,1];
   const at=(a,r,y,t=0)=>[Math.cos(a)*r-Math.sin(a)*t,y,Math.sin(a)*r+Math.cos(a)*t];
   function face(a,b,c,color,em=0){
    const n=unit(cross(sub(b,a),sub(c,a)));
    m.p.push(...a,...b,...c);m.n.push(...n,...n,...n);
    m.c.push(...color,...color,...color);m.e.push(em,em,em);
   }
   function connect(lower,upper,j,color,em=0){
    const k=(j+1)%lower.length;
    face(lower[j],upper[j],upper[k],color,em);
    face(lower[j],upper[k],lower[k],color,em);
   }
   // Work outwards from the iris seat, over the brass lip and the glazing
   // rebates, then back in to the flat seat for the four telescoping pins.
   turnedPart(m,[0,0,0],up,[
    [-4.58,0],[-4.58,2.31,black],[-4.92,2.31,carbon],[-5,2.45,brass,.12],
    [-5,2.68,steel],[-4.9,2.79,nickel,.08],[-4.56,2.79,carbon],[-4.5,2.87,brass],
    [-4.5,3.3,black],[-4.33,3.57,steel],[-4.21,3.57,copper],[-4.18,3.47,black],
    [-3.89,3.47,carbon],[-3.85,3.8,black],[-3.62,4.33,steel],[-3.55,4.42,nickel,.1],
    [-3.02,4.42,carbon],[-2.96,4.42,brass],[-2.82,4.23,steel],[-2.82,3.98,black],
    [-2.51,3.98,carbon],[-2.45,3.93,nickel],[-2.45,3.33,black],[1.04,3.33,violet,.31],
    [1.04,3.93,black],[1.36,3.93,steel],[1.36,4.4,black],[1.47,4.49,nickel,.12],
    [1.89,4.49,carbon],[2.04,4.36,steel],[2.04,3.64,copper],[2.54,3.64,black],
    [2.7,3.79,nickel],[3.22,3.79,steel],[3.34,3.68,carbon],[3.34,3.21,black],
    [3.64,3.21,steel],[3.72,3.51,brass],[4.09,3.51,carbon],[4.24,3.33,steel],
    [4.24,2.9,black],[4.74,2.79,steel],[4.8,2.69,nickel],[4.8,0,carbon]
   ],36);
   for(let i=0;i<9;i++){
    const a=i*pitch;
    // Pinwheel seams in the recessed lock. The leaves meet on one plane
    // without coplanar overlap, behind the lip even at grazing angles.
    for(let j=0;j<4;j++){
     const t=j*pitch/4,u=t+pitch/4,paint=j===0?black:j===1?[.35,.31,.32]:[.26,.241,.275];
     const arc=(r,turn)=>[at(a+t+turn,r,-4.65),at(a+u+turn,r,-4.65)];
     const waist=arc(1.24,.23);
     connect(arc(.38,0),waist,0,paint,j===1?.055:0);
     connect(waist,arc(2.33,.77),0,paint,j===1?.055:0);
    }
    // Four bright flutes behind each rib gap, with darker ends under the
    // ferrules. Keep separated filaments legible at the chase camera scale.
    for(let j=0;j<4;j++){
     const angle=a+pitch*(j+.5)/4,radius=3.54*Math.sin(pitch/8)-.01;
     turnedPart(m,at(angle,3.54,0),up,[
      [-2.92,radius],[-2.3,radius,violet,.31],[.92,radius,j%2?[.65,.36,.96]:[.78,.49,1],.45],
      [1.47,radius,violet,.32]
     ],8);
     turnedPart(m,at(angle,3.82,0),up,[[-2.5,.062],[1.1,.062,lamp,.71]],5);
    }
    // Chamfered casing. The radial section widens around the glass and
    // returns into the end rings. Narrow nickel edges flank a graphite web.
    let prev;
    for(const [y,r,paint] of [[-3.74,3.7],[-3.25,4.32,steel],[-3.08,4.47,brass],[-2.35,5.11,carbon],
      [-2.24,5.19,nickel],[-.55,5.99,steel],[.36,5.89,steel],[1.45,5.14,steel],
      [1.58,5.03,brass],[2.36,4.08,carbon],[2.67,3.62,steel]]){
     const row=[[-.41,-.53],[-.41,-.105],[-.31,0],[.31,0],[.41,-.105],[.41,-.53]].map(([t,s])=>at(a,r+s,y,t));
     if(prev)for(let j=0;j<row.length;j++){
      const bevel=j===1||j===3;
      const color=bevel?nickel:j===2?paint:carbon;
      connect(prev,row,j,color,bevel?.13:0);
     }
     prev=row;
    }
    for(const [y,r,slope] of [[-2.71,4.83,-.88],[1.94,4.62,1.22]]){
     turnedPart(m,at(a,r,y),at(a,1,slope),[
      [-.12,.17],[.04,.17,copper],[.08,.125,brass,.16],[.08,.06,brass,.14],[.024,.06,black],[.024,0,black]
     ],6);
    }
    // Conduit and threaded coupling above each bay, with an amber telltale
    // under the lower shoulder.
    const line=a+pitch/2;
    if(i%3===1){
     // The three return pipes bend continuously from the outer flange
     // into the crown. Rotate the pipe section with its centreline.
     let last;
     for(let j=0;j<=7;j++){
      const bend=j*Math.PI/14;
      const ring=Array.from({length:9},(_,k)=>{
       const theta=k*2*Math.PI/9,r=.255*Math.cos(theta);
       return at(line,3.16+(1.04+r)*Math.cos(bend),1.83+(2.1+r)*Math.sin(bend),.255*Math.sin(theta));
      });
      if(last)for(let k=0;k<ring.length;k++)connect(last,ring,k,k===0||k===8?lamp:violet,.76);
      last=ring;
     }
    }else turnedPart(m,at(line,3.87,0),up,[
     [1.76,.2],[2.17,.2,brass,.16],[2.21,.123,copper],[3.11,.123,copper,.13],
     [3.14,.22,nickel],[3.32,.22,brass],[3.32,0,carbon]
    ],8);
    turnedPart(m,at(line,3.51,-4.04),at(line,1,0),[
     [-.09,.17],[.055,.17,brass],[.09,.11,carbon],[.09,0,[1,.48,.12],.9]
    ],8);
   }
   return m;
  }
  function choirLimb(m,nodes,col,sides=18){
    const rings=[],normals=[];
    for(let step=0;step<=(nodes.length-1)*5;step++){
      const {centre,lateral,vertical,w,h}=choirFrame(nodes,step/((nodes.length-1)*5)),ring=[],normal=[];
      for(let k=0;k<sides;k++){
        const a=TAU*k/sides;
        ring.push(add(centre,add(scale(lateral,w*Math.cos(a)),scale(vertical,h*Math.sin(a)))));
        normal.push(unit(add(scale(lateral,Math.cos(a)/w),scale(vertical,Math.sin(a)/h))));
      }
      rings.push(ring);normals.push(normal);
    }
    for(let i=0;i<rings.length-1;i++)for(let k=0;k<sides;k++){
      const j=(k+1)%sides,A=rings[i],B=rings[i+1],N=normals[i],Q=normals[i+1];
      quad(m,A[k],A[j],B[j],B[k],col);
      m.n.splice(m.n.length-18,18,...N[k],...N[j],...Q[j],...N[k],...Q[j],...Q[k]);
    }
    cap(m,rings[0],col,0,mean(rings[1]));cap(m,rings.at(-1),col,0,mean(rings.at(-2)));
    return rings;
  }
  function choirGunboat(){
    const m=mesh(),metal='#6b8092',mantle='#597686',ridge='#93a4a9';
    const limb=(nodes,colour,sides)=>choirLimb(m,nodes,colour,sides);
    limb([[0,0,-2.75,.02,.02],[0,.02,-1.55,.54,.35],[0,.06,-.4,.90,.55],[0,.04,.65,.76,.47],[0,.02,1.4,.62,.3],[0,-.08,2.05,.14,.09]],metal,32);
    for(const side of [-1,1]){
      limb([[.35*side,.07,-1.4,.19,.13],[.9*side,.17,-1.04,.44,.19],[1.25*side,.20,-.2,.42,.25],[1.10*side,.06,.94,.27,.19],[.89*side,-.16,2.3,.036,.04]],mantle,24);
      limb([[side*.56,.02,-1,.18,.17],[side*1.17,-.26,-1.15,.19,.14],[side*1.67,-.36,-1.78,.065,.06],[side*1.8,-.22,-2.24,.009,.014]],metal);
      for(let j=0;j<10;j++){
        const z=-1.22+j*.235,w=.65+.15*Math.cos(z);
        const root=[side*.10,.53-.09*Math.abs(z),z],joint=[side*w,.34,z-.14],end=[side*(w+.18),.09,z-.30];
        tube(m,root,joint,.032,.046,ridge,9);tube(m,joint,end,.046,.012,mantle,9);
      }
      for(let j=0;j<5;j++){
        const z=-.88+j*.34;limb([[side*.62,.16,z,.045,.035],[side*1.08,.42,z-.08,.09,.047],[side*1.23,.48,z-.30,.009,.01]],ridge,10);
      }
    }
    return m;
  }
  // The scythes and keel use the same Catmull-Rom spine for the pressure
  // skin, armour and conduits. Evaluate in section coordinates so the
  // spacing decreases with the taper and plates follow the bend at the tip.
  function choirFrame(nodes,u){
    const x=Math.max(0,Math.min(1,u))*(nodes.length-1),i=Math.min(nodes.length-2,Math.floor(x)),t=x-i;
    const A=nodes[Math.max(0,i-1)],B=nodes[i],C=nodes[i+1],D=nodes[Math.min(nodes.length-1,i+2)];
    const row=B.map((v,k)=>.5*(2*v+(-A[k]+C[k])*t+(2*A[k]-5*v+4*C[k]-D[k])*t*t+(-A[k]+3*v-3*C[k]+D[k])*t*t*t));
    const tangent=unit(B.slice(0,3).map((v,k)=>.5*((-A[k]+C[k])+2*(2*A[k]-5*v+4*C[k]-D[k])*t+3*(-A[k]+3*v-3*C[k]+D[k])*t*t)));
    const lateral=unit(cross([0,1,0],tangent)),vertical=cross(tangent,lateral);
    return {centre:row.slice(0,3),lateral,vertical,w:Math.max(.003,row[3]),h:Math.max(.003,row[4])};
  }
  function choirMantle(m,nodes,kind,side=1,up=1){
    const trunk=kind==='body',tip=kind==='horn',count=trunk?17:tip?9:19;
    const core=nodes.map(([x,y,z,w,h])=>[x,y,z,w*.90,h*.88]);
    const rings=choirLimb(m,core,'#1c2133',trunk?32:18);
    m.choirSections?.push(rings.map(row=>row.filter((_,i)=>i%2===0)));
    const cache=new Map();
    function frame(u){
      const key=Math.round(u*10000);
      if(!cache.has(key))cache.set(key,choirFrame(nodes,u));
      return cache.get(key);
    }
    function sample(u,a,lift){
      const f=frame(u);
      const normal=add(scale(f.lateral,f.w*Math.sin(a)),scale(f.vertical,f.h*Math.cos(a)));
      const n=unit(add(scale(f.lateral,Math.sin(a)/f.w),scale(f.vertical,Math.cos(a)/f.h)));
      return {p:add(f.centre,scale(normal,lift)),centre:f.centre,n};
    }
    // Samples run across each plate. The low lip closes into the skin,
    // a narrow gold bevel catches sunlight and the crown rises behind it.
    const palette=['#79839d','#566884','#8e9bb3','#7586a2','#626b91','#94a5b6'];
    const edges=['#323344','#c4ae86',null,null,'#474f64'];
    function patch(rows,across,at,material){
      let last;
      for(let j=0;j<=rows;j++){
        const row=Array.from({length:across+1},(_,k)=>at(j,k/across));
        if(last)for(let k=0;k<across;k++){
          const [c,e]=material(j-1,k);
          const corners=[last[k],last[k+1],row[k+1],row[k]],start=m.n.length;
          quad(m,...corners.map(v=>v.p),c,e,row[k].centre);
          // Retain crisp bevels but let highlights travel across the plate.
          if(across>1&&j>1&&j<rows)for(let off=start;off<m.n.length;off+=3){
            const v=corners.find(v=>v.p[0]===m.p[off]&&v.p[1]===m.p[off+1]&&v.p[2]===m.p[off+2]);
            const face=m.n.slice(off,off+3),n=unit(add(face,scale(v.n,3.3)));
            // Keep the facet normal on the inner return of a swept lip.
            // The pressure skin there can face away from the bevel.
            if(dot(n,face)<.05)continue;
            m.n[off]=n[0];m.n[off+1]=n[1];m.n[off+2]=n[2];
          }
        }
        last=row;
      }
    }
    if(kind==='capital'){
      // Three valleys divide the spindle. Each one follows the twist of
      // the shell, with a luminous cable recessed between two bronze lips.
      const sweep=u=>.52+.29*Math.sin(u*TAU+1.69)+.29*(.69-u);
      const n=64,spacing=.926/n;
      for(let lobe=0;lobe<3;lobe++){
        const at=(u,a,r)=>sample(u,lobe*TAU/3+sweep(u)+a,r);
        for(const dir of [-1,1]){
          for(let i=0;i<n;i++){
            const u=.034+i*spacing,tone=palette[(i+2*lobe)%palette.length];
            // Offset the roots and curl the tip of each overlapping plate.
            patch(5,8,(j,v)=>{
              const lip=[0,.067,.144,.60,.96,1.025][j],rise=[.844,1.032,1.071,1.04,1,.85][j];
              const z=u+spacing*(lip+1.37*Math.sin(Math.PI*.84*v)-2.23*v);
              return at(z,dir*(.16+v*.88),rise*(.965-.036*v**4+.054*Math.sin(v*TAU)));
            },(j,k)=>[j===0?'#141726':j===1?'#d4bc94':j===4?'#35384e':
              shade(tone,(j===2?1.27:1.04)-.049*k+.14*Math.sin(.9*k)),j===1?.122:0]);
          }
          patch(90,3,(j,v)=>at(.035+.923*j/90,dir*(.084+.096*v),v===0||v===1?.86:.968),
            (j,k)=>[k===1?'#9e9079':'#252940',.016]);
          for(let i=0;i<98;i++){
            const u=.046+.89*i/98;
            patch(1,1,(j,v)=>at(u+j*(i%4?.0028:.005),dir*(.052+v*.022),.94),
              ()=>[i%9?'#fbbf70':'#78ddfa',1.18]);
          }
        }
        patch(104,3,(j,v)=>at(.035+.923*j/104,.101*(v-.5),v===0||v===1?.87:.935),
          (j,k)=>k===1?['#3599a9',j%12?.59:.18]:['#132641',0]);
      }
      return;
    }
    const span=.90/count;
    for(const half of (trunk?[-1,1]:[side])){
      const dorsal=up===1?0:Math.PI,dir=half*up;
      for(let i=0;i<count;i++){
        const z=.043+i*span,tone=palette[(i+kind.length)%palette.length];
        const lip=[0,.07,.145,.52,.951,1.025],rise=[.855,1.027,1.075,1.054,1.01,.858];
        patch(5,trunk?9:6,(j,v)=>{
          const a=dorsal+dir*((trunk?.09:-.59)+v*(trunk?1.03:1.78));
          const sweep=trunk?.66*Math.sin(v*Math.PI)-1.24*v:.80*Math.sin(v*Math.PI)-.61*v;
          const z0=z+span*(lip[j]+sweep);
          return sample(z0,a,rise[j]*(1-.075*v**4+.025*Math.sin(v*6.28)));
        },(j,k)=>[edges[j]||shade(tone,(j===2?1.1:.91)-.045*k),j===1?.045:0]);
      }
      // Paired rails bound a recessed row of dark louvres. The lights are
      // inset into the recess so they vanish as the hull rolls away.
      const rail=(angle,radius,width,c,e,n)=>{
        // Fold both edges into the pressure skin. A flat floating ribbon
        // would show the nebula underneath in a grazing view.
        patch(n,3,(j,v)=>sample(.04+.90*j/n,dorsal+dir*(angle+width*(v-.5)*3),
          v===0||v===1?.852:radius),(j,k)=>k===1?[c,e]:['#303141',0]);
      };
      rail(trunk?.04:-.67,1.013,.032,'#c0ac8e',.04,36);
      rail(1.13,.981,.062,'#c3ad88',.03,36);
      rail(1.92,.963,.075,'#887767',0,36);
      if(!trunk)rail(-.85,.967,.072,'#42b8cb',.68,52);
      else rail(-.01,1.002,.035,'#303643',0,36);
      for(let i=0;i<count*2;i++){
        const u=.066+i*.424/count;
        // The lamp follows a recess in the upper lip. Vary its length
        // within the same repeating station as the gill immediately below.
        patch(1,1,(j,v)=>sample(u+span*(j*(i%3===0?.21:.12)),dorsal+dir*(1.115+.035*v),.993),
          ()=>[i%7===0?'#d6eefc':'#ffb85e',.52]);
        patch(2,1,(j,v)=>sample(u+span*(.16*j-.15*v),dorsal+dir*(1.13+j*.40),v?.895:1.004),()=>['#515473',0]);
        patch(1,1,(j,v)=>sample(u+span*(.15+j*.065+.04*v),dorsal+dir*(1.44+.082*v),.942),
          ()=>[i%4?'#a67bf8':'#ffd2a4',.73]);
      }
      // Smaller overlapping scales wrap the far side of each blade.
      for(let i=0;i<count;i++){
        const u=.046+i*span;
        patch(3,6,(j,v)=>sample(u+span*([0,.125,.943,1.01][j]-.85*Math.sin(v*Math.PI)),
          dorsal+dir*(1.97+v*(trunk?1.14:3.31)),[.86,1.024,.99,.86][j]),
          j=>[j===0?'#a2927c':j===1?'#465170':'#252e48',0]);
      }
    }
  }
  function choirCrown(m,x,z){
    // Build up to the existing gun bearing. Keep the articulated socket
    // and its recoil travel clear of the tips of the surrounding petals.
    const centre=[x,.47,z];
    tube(m,[x,.205,z],[x,.444,z],.31,.29,'#21253a',28);
    tube(m,[x,.444,z],[x,.477,z],.29,.26,'#514963',28);
    tube(m,[x,.477,z],[x,.494,z],.26,.245,'#a7957f',28);
    for(let i=0;i<16;i++){
      const a=i*TAU/16;
      const petal=(r,t,y)=>add(centre,radial(a,r,y,t));
      const root=petal(.18,.006,0),tip=petal(.383,.093,-.037),peak=petal(.298,.036,.027);
      const rim=[root,petal(.25,-.028,0),petal(.318,-.012,.005),petal(.377,.047,-.011),tip,petal(.324,.102,-.004),petal(.264,.069,.01)];
      for(let k=0;k<rim.length;k++){
        const u=rim[k],v=rim[(k+1)%rim.length];
        tri(m,u,v,peak,k<3?'#7b8199':'#574f70',.02,[x,.17,z]);
        tube(m,u,v,.004,.004,'#bdad94',4,.06);
        tri(m,u,v,[x,.26,z],'#393049',0,centre);
      }
    }
  }
  function choirCapital(spindle,claws){
    const m=mesh();
    m.materialScale=.0065;
    choirMantle(m,spindle.map(([z,w])=>[0,0,z,.90*w,.84*w]),'capital');
    for(const bearing of [Math.PI/2,Math.PI*7/6,Math.PI*11/6]){
      const start=m.p.length,c=Math.cos(bearing+.53),s=Math.sin(bearing+.53);
      choirMantle(m,claws.map(([z,r,w,h])=>[0,r,z,w,h]),'horn');
      // Model each claw in a radial section and turn its normals with it.
      for(const data of [m.p,m.n])for(let i=start;i<data.length;i+=3){
        const x=data[i],y=data[i+1];
        data[i]=x*s+y*c;data[i+1]=y*s-x*c;
      }
    }
    return m;
  }
  function choirLaunchVessel(){
    const m=mesh();
    m.choirSections=[];
    choirMantle(m,[[0,.07,-3.32,.025,.025],[0,.03,-2.3,.41,.31],[0,.02,-1.12,.76,.52],
      [0,0,.04,.87,.57],[0,.13,1.02,.59,.37],[0,.23,1.76,.25,.19],[0,.19,2.42,.014,.014]],'body');
    for(const side of [-1,1]){
      for(const upper of [-1,1]){
        const points=[[.44,-1.26,.23,.15],[1.01,-.68,.35,.18],[1.43,.22,.30,.18],
          [1.53,1.28,.24,.12],[1.30,2.23,.16,.075],[.87,3.12,.045,.032],[.56,3.46,.009,.009]];
        const nodes=points.map(([x,z,w,h],i)=>[x*side,upper*(.19+.14*Math.sin(i*.62))+.09,z+(upper<0?-.38:.12),w,h]);
        choirMantle(m,nodes,'blade',side,upper);
      }
      choirMantle(m,[[side*.52,.06,-.84,.22,.13],[side*1.14,.01,-1.30,.31,.12],[side*1.63,-.05,-1.97,.19,.095],[side*1.68,-.12,-2.93,.012,.012]],'horn',-side);
      choirCrown(m,side*.46,side>0?.55:-.6);
    }
    return m;
  }
  function choirGunSocket(){
    const m=mesh();disc(m,-.35,.02,1.06,.87,'#454f60',36);disc(m,.02,.17,.87,.65,'#809298',36);
    for(let i=0;i<12;i++){
      const a=i*TAU/12,r=radial(a,.9,-.14),elbow=radial(a+.1,.72,.13),tip=radial(a+.17,.52,.24);
      tube(m,r,elbow,.145,.1,'#687382',8);tube(m,elbow,tip,.1,.028,'#8996a4',8);
    }
    ring(m,.75,.027,.11,40,'#85d3d0',.22);return m;
  }
  function choirGunEmitter(){
    const m=mesh();tube(m,[0,0,-.62],[0,0,.22],.16,.45,'#626879',24);
    tube(m,[0,0,.22],[0,0,1.45],.34,.11,'#567e91',24);tube(m,[0,0,1.45],[0,0,1.65],.11,.09,'#89e6da',18,.58);
    for(let i=0;i<5;i++){
      const a=i*TAU/5,point=(r,z)=>[Math.cos(a)*r,Math.sin(a)*r,z];
      tube(m,point(.27,-.27),point(.44,.25),.13,.105,'#89949d',9);
      tube(m,point(.44,.25),point(.33,1.09),.105,.081,'#7a7d93',9);
      tube(m,point(.33,1.09),point(.13,1.54),.081,.018,'#729096',8);
    }
    return m;
  }
  function frostlineMine(detailed){
    const m=mesh(),n=detailed?20:8;
    const latitudes=detailed?[-.88,-.72,-.42,-.12,.12,.42,.72,.88]:[-.85,-.38,.38,.85];
    const band=y=>Array.from({length:n},(_,i)=>{
      const rad=.86*Math.sqrt(1-y*y),a=i*TAU/n;
      return [rad*Math.sin(a),y*.86,rad*Math.cos(a)];
    });
    // Both pole plates face away from the core; Canvas culls by these normals.
    const hoops=latitudes.map(band);cap(m,hoops[0],steel,0,[0,0,0]);cap(m,hoops.at(-1),steel,0,[0,0,0]);
    for(let j=1;j<hoops.length;j++)join(m,hoops[j-1],hoops[j],j%3===1?'#736658':'#414952');
    if(detailed){
      for(const y of [-.22,.22])ring(m,.831,.035,y,20,'#a77a52');
      for(let i=0;i<8;i++){
        const a=i*TAU/8,axis=[Math.sin(a),0,Math.cos(a)];
        tube(m,scale(axis,.82),scale(axis,.92),.12,.11,charcoal,8);
        tube(m,scale(axis,.92),scale(axis,.94),.062,.056,i%2?amber:'#ba5d43',8,.55);
      }
    }
    for(let j=0;j<12;j++){
      const a=j%4*TAU/4+(j>=4&&j<8?.65:0),y=j<4?-.71:j<8?0:.71;
      const c=Math.sqrt(1-y*y),axis=[c*Math.sin(a),y,c*Math.cos(a)];
      if(detailed)tube(m,scale(axis,.78),scale(axis,1.01),.21,.15,'#947e69',10);
      tube(m,scale(axis,detailed?.98:.78),scale(axis,1.75),detailed?.13:.16,.018,titanium,detailed?8:4);
    }
    return m;
  }
  function dishPedestal(){
    const m=mesh();
    disc(m,.48,.55,.22,.18,charcoal,20);
    disc(m,.55,.62,.15,.09,steel,20);
    for(let i=0;i<8;i++){
      const a=TAU*i/8;
      tube(m,radial(a,.21,.48),radial(a,.10,.61),.016,.012,titanium,6);
    }
    disc(m,.61,.64,.13,.13,amber,20,.35);
    disc(m,.64,.67,.10,.09,dark,20);
    return m;
  }
  // Relative to a one-unit service drum, the reference has a 3.0 m dish
  // and three one-unit hinged leaves per wing. The dish faces local -Z.
  function freightWeatherRelay(){
    const m=mesh(),gold='#d89b36',edge='#bcaf96',blue='#3b5266',ivory='#efdec4';
    const shell=(y,h,r,c)=>disc(m,y,y+h,r,r,c,32);
    shell(-1.16,1.25,.89,blue);
    for(const [y,h,r,c] of [[-1.58,.16,.33,dark],[-1.47,.2,.57,steel],[-1.3,.17,.75,charcoal],
      [-1.16,.08,.92,dark],[-.94,.05,.93,steel],[-.54,.5,1,charcoal],[-.08,.08,1.02,steel],
      [0,.16,.73,blue],[.16,.06,.75,titanium],[.22,.25,.51,dark]])shell(y,h,r,c);
    for(let i=0;i<16;i++){
      const a=i*TAU/16;
      const tile=(r,y,t,w,h,d,c,e=0)=>box(m,radial(a,r,y,t),[d,h,w],c,e,-a);
      tile(.89,-.73,0,.322,.36,.05,i%3?steel:blue);
      tile(1,-.29,0,.368,.33,.065,i%4?blue:steel);
      tile(.72,.09,0,.205,.092,.05,dark);
      for(const t of [-.135,.135])for(const y of [-.86,-.6,-.43,-.15])
        tile(y>-.5?1.035:.919,y,t,.018,.018,.014,edge);
      if(i%4===0&&i!==0&&i!==8){
        for(const t of [-.14,0,.14]){
          tile(1.044,-.29,t,.129,.239,.05,dark);
          tile(1.08,-.29,t,.097,.153,.033,'#ff9729',.74);
        }
        tile(.917,-1.024,0,.22,.068,.03,amber,.56);
      }
      if(i%4===2){
        const tank=(lo,hi,r,s,c)=>tube(m,radial(a,1,lo),radial(a,1,hi),r,s,c,16);
        tank(-1.21,-1.1,.085,.18,gold);tank(-1.1,-.69,.18,.18,gold);tank(-.69,-.55,.18,.07,gold);
        for(const y of [-1.12,-.95,-.72])tank(y,y+.031,.187,.187,steel);
      }
      if(i%2===0)tube(m,radial(a,.65,.2),radial(a,.4,.49),.048,.04,steel);
    }
    // Rack, hinges and individual photovoltaic tiles. Both surfaces have
    // depth so the wings still read when approached from below or behind.
    for(const s of [-1,1]){
      box(m,[s*1.11,-.27,0],[.27,.46,.45],steel);
      tube(m,[s*1.17,-.12,0],[s*1.17,.57,0],.026,.009,titanium);
      box(m,[s*1.17,.57,0],[.034,.042,.034],amber,.88);
      for(const z of [-.14,.14]){
        for(const y of [-.39,-.12])box(m,[s*1.6,y,z],[.84,.031,.032],titanium);
        for(let k=0;k<2;k++)for(const y of [-.39,-.12])
          tube(m,[s*(1.2+k*.39),y,z],[s*(1.59+k*.39),-.51-y,z],.019,.019,steel,5);
      }
      const panel=(x,z,y)=>[s*x,-.26+z*.26+y,z];
      for(let k=0;k<3;k++){
        const x=1.98+k*1.02;
        const frame=(a,b,r,c)=>tube(m,panel(...a,0),panel(...b,0),r,r,c,6);
        for(const z of [-.67,.67])frame([x,z],[x+1.02,z],.024,edge);
        for(const u of [x,x+1.02])frame([u,-.67],[u,.67],.022,edge);
        const tile=(a,b,c,d,y,color)=>quad(m,panel(a,c,y),panel(b,c,y),panel(b,d,y),panel(a,d,y),color,0,panel(a,c,y>0?-.1:.1));
        tile(x,x+1.02,-.67,.67,0,'#6985a9');
        tile(x,x+1.02,-.67,.67,-.02,blue);
        for(let i=0;i<8;i++)for(let j=0;j<10;j++){
          const u=x+.016+i*.124,v=-.65+j*.13;
          tile(u,u+.118,v,v+.125,.01,shade('#214c96',.78+.1*((i*2+j+k)%4)));
        }
        for(const z of [-.67,.67])box(m,panel(x+1.02,z,0),[.065,.074,.064],gold);
      }
    }
    const pivot=[0,.46,0],tilt=.28;
    const aim=([x,y,z])=>add(pivot,[x,y*Math.cos(tilt)+z*Math.sin(tilt),z*Math.cos(tilt)-y*Math.sin(tilt)]);
    const dish=(a,r,d=0)=>aim(radial(a,r,r*r*.205+d));
    const feed=(y,h,r,s,c,e=0)=>tube(m,aim([0,y,0]),aim([0,y+h,0]),r,s,c,24,e);
    for(let i=0;i<64;i++){
      const a=i*TAU/64,b=(i+1)*TAU/64;
      for(let j=0;j<6;j++){
        const lo=j*.25,hi=lo+.25;
        quad(m,dish(a,lo),dish(b,lo),dish(b,hi),dish(a,hi),shade(ivory,.92+.034*(i>>2&3)));
        quad(m,dish(a,hi,-.052),dish(b,hi,-.052),dish(b,lo,-.052),dish(a,lo,-.052),steel);
        if(i%4===0){
          tube(m,dish(a,lo,.002),dish(a,hi,.002),.004,.004,edge,4);
          tube(m,dish(a,lo,-.062),dish(a,hi,-.062),.024,.019,charcoal,5);
        }
      }
      tube(m,dish(a,1.5,-.02),dish(b,1.5,-.02),.037,.037,edge,6);
      if(i%16===0){
        tube(m,dish(a,1.39),aim([0,1,0]),.043,.032,dark);
        tube(m,dish(a,1.39),dish(a,1.39,.09),.078,.078,steel);
      }
    }
    feed(0,.18,.25,.125,steel);feed(.18,.75,.065,.035,dark);
    feed(.86,.36,.168,.184,charcoal);feed(.99,.04,.18,.18,amber,.87);
    feed(1.17,.075,.21,.21,titanium);feed(1.245,.107,.12,.08,gold);
    feed(1.35,.21,.017,.011,steel);
    return m;
  }
  function trackingDish(){
    const m=mesh(),steps=48,point=(i,r,offset=0)=>radial(i*TAU/steps,r,.28+r*r*.21+offset);
    disc(m,-.93,.3,.35,.18,steel);disc(m,-.73,-.54,.64,.64,charcoal);
    // Retain the meridians and lip for the cockpit's optical readout.
    m.profile=[.62,1.15,1.69].map(r=>Array.from({length:steps},(_,i)=>point(i,r)));
    for(let i=0;i<steps;i++){
      // Separate the reflective face from the load-bearing shell. WebGL
      // draws both sides, so reverse-wound copies at the same depth flicker.
      for(let j=0;j<6;j++){
        const r=.09+j*1.6/6,s=.09+(j+1)*1.6/6;
        const panel=shade('#c3d0d5',.90+.035*((Math.floor(i/3)+j)%3));
        quad(m,point(i,r),point(i+1,r),point(i+1,s),point(i,s),panel);
        quad(m,point(i,s,-.055),point(i+1,s,-.055),point(i+1,r,-.055),point(i,r,-.055),steel);
        if(i%3===0)tube(m,point(i,r,-.069),point(i,s,-.069),.029,.024,charcoal,5);
      }
      quad(m,point(i,1.69),point(i+1,1.69),point(i+1,1.69,-.055),point(i,1.69,-.055),i%6===0?amber:titanium);
      if(i%12===0)tube(m,point(i,1.58),[0,1.74,0],.025,.018,charcoal,6);
    }
    disc(m,.08,.31,.26,.12,dark,24);
    ring(m,.98,.023,.28+.98*.98*.21-.075,steps,'#977850');
    disc(m,1.53,1.68,.14,.08,steel,16);
    disc(m,1.62,1.8,.1,.08,amber,8,.65);
    for(const side of [-1,1]){
      box(m,[side*.8,-.63,0],[1.1,.075,.08],titanium);
      for(let j=0;j<4;j++)box(m,[side*(1.07+j*.21),-.64,0],[.19,.055,.84],j%2?'#38506c':'#4c6384');
    }
    return m;
  }
  function prisonWard(){
    const m=mesh();
    box(m,[0,0,-.55],[1.2,.85,3.2],charcoal);box(m,[0,.55,-1.1],[.75,.34,1.46],titanium);
    for(let j=0;j<5;j++){
      const z=-1.8+j*.54;
      for(const side of [-1,1]){
        box(m,[side*.82,.01,z],[.6,.67,.46],steel);
        box(m,[side*1.132,.03,z],[.03,.075,.3],j===1?amber:ice,.65);
      }
    }
    for(const side of [-1,1]){
      box(m,[side*.78,-.24,1.55],[.27,.48,1.85],steel);
      for(let i=0;i<5;i++)box(m,[side*.78,.02,.85+i*.34],[.08,.04,.12],amber,.8);
    }
    tube(m,[0,.71,-1.55],[0,1.9,-1.55],.065,.022,titanium,6);
    box(m,[0,1.94,-1.55],[.08,.08,.08],amber,.9);
    return m;
  }
  // A cylindrical receiving lock sits between the prison's two armored rails.
  function prisonLock(depth=44){
    const m=mesh(),n=64;
    const circle=(r,z)=>Array.from({length:n},(_,i)=>[r*Math.cos(TAU*i/n),r*Math.sin(TAU*i/n),z]);
    function sleeve(front,back,color){for(let i=0;i<n;i++){const j=(i+1)%n;quad(m,front[i],front[j],back[j],back[i],color);}}
    const bore=circle(16.8,0),lip=circle(20.4,.8);
    sleeve(lip,bore,titanium);sleeve(bore,circle(16.8,-depth),'#444f53');sleeve(circle(20.4,1-depth),lip,steel);
    cap(m,circle(17,-depth),'#323b41',0,[0,0,-depth-1]);
    for(let i=0;i<n;i++){
      const a=TAU*i/n,b=TAU*(i+1)/n;
      // Project each radial plate out to the rectangular pressure bulkhead.
      const rim=t=>{const x=Math.cos(t),y=Math.sin(t),k=Math.min(30/Math.abs(x),22/Math.abs(y));return [x*k,y*k,-1.4];};
      quad(m,lip[i],rim(a),rim(b),lip[(i+1)%n],i%4===0?'#667372':'#4f5e60');
      const at=(angle,r,z)=>[r*Math.cos(angle),r*Math.sin(angle),z];
      if(i%4===0)tube(m,at(a,18.75,.55),at(a,18.75,1.1),.47,.42,charcoal,8);
      // Two segmented seals. The outer sockets follow the moving lock lights.
      for(const r of [17.45,19.62]){
        const z=(r-16.8)*.8/3.6+.05;
        quad(m,at(a,r,z),at(a,r+.34,z+.08),at(b,r+.34,z+.08),at(b,r,z),dark);
      }
      if(i%8===0){
        tube(m,at(a,18.75,.97),at(a,18.75,1.37),.36,.27,ice,8,.45);
        for(const side of [-1,1]){
          const t=a+side*.055;
          tube(m,at(t,17.3,.17),at(t,20.33,.91),.15,.21,charcoal,6);
        }
      }
      if(i%8===4)tube(m,at(a,16.67,-3.8),at(a,16.67,3-depth),.16,.16,'#977359',6);
    }
    for(const y of [-1,1]){
      box(m,[0,y*24,-13],[61,6,30],steel);
      // Each moving half retracts fully into its armored pocket.
      box(m,[0,y*29,-6],[38,13,14],charcoal);
      for(const side of [-1,1]){
        box(m,[side*13.4,y*30,1.15],[4,9,.55],steel);
        tube(m,[side*17.7,y*25.2,1.3],[side*14,y*34,1.3],.36,.36,titanium,6);
      }
      box(m,[0,y*24.1,2.05],[60,4.1,.35],dark);
      for(let i=0;i<9;i++){
        const x=-26+i*6.5;
        box(m,[x,y*24.1,2.28],[5.7,3.6,.7],i%3===0?'#6a7572':'#525f62');
        if(i===0||i===8){
          for(let j=-1;j<=1;j++)box(m,[x+j*1.3,y*24,2.78],[.72,1.63,.35],amber,.5);
        }else for(let j=-1;j<=1;j++)box(m,[x,y*24+j*.78,2.72],[4.4,.36,.32],dark);
      }
      for(const side of [-1,1]){
        const x=side*25.8;
        box(m,[x,y*11,-.5],[6.5,17,2.1],charcoal);
        for(const dx of [-1.75,0,1.75]){
          tube(m,[x+dx,y*3,.64],[x+dx,y*21,.64],.51,.51,dx===0?'#ae744d':steel,8);
        }
        for(const h of [4,10,17])box(m,[x,y*h,.78],[6,.81,1.2],dark);
      }
    }
    for(let z=-5;z>=7-depth;z-=7){
      sleeve(circle(16.7,z),circle(16.7,z-.95),'#72807d');
      for(const side of [-1,1]){
        box(m,[side*12,-10.5,z],[1.2,.38,2],'#a2d8bd',.7);
        box(m,[side*15.9,3.4,z-2],[.32,.9,2.4],amber,.45);
      }
    }
    return m;
  }
  function prisonDoor(){
    const m=mesh(),half=z=>Array.from({length:17},(_,i)=>[16.95*Math.cos(Math.PI*i/16),16.95*Math.sin(Math.PI*i/16),z]);
    const a=half(0),b=half(-1.4);join(m,a,b,charcoal);cap(m,a,'#617171',0,[0,1,-1]);cap(m,b,steel,0,[0,1,0]);
    for(const y of [2.1,7.4,12.2]){
      const width=2*Math.sqrt(16*16-y*y)-2;
      box(m,[0,y,.1],[width,.34,.24],dark);
      for(const sign of [-1,1])box(m,[sign*(width*.36),y+.7,.12],[2,.36,.26],amber,.55);
    }
    return m;
  }
  function prisonTransport(){
    const m=mesh(),pale='#a8afac',stripe='#c06c43';
    m.surfaceAtlas='art/deck-engineering.webp';
    // Short bays keep distant pieces of the backbone behind the nearer cabins
    // in Canvas. Only the two exposed ends of each continuous shell are capped.
    const bulkhead=t=>{
      const r=.57-.12*t,z=-4.6+8.45*t;
      return Array.from({length:12},(_,i)=>[-r*Math.cos(TAU*i/12),-r*Math.sin(TAU*i/12),z]);
    };
    const serviceDeck=t=>[[-.325,.415],[.325,.415],[.325,.625],[.285,.665],[-.285,.665],[-.325,.625]]
      .map(([x,y])=>[x,y,-3.99+7.5*t]);
    for(const [section,tone] of [[bulkhead,steel],[serviceDeck,pale]]){
      let row=section(0);
      cap(m,row,tone,0,mean(section(.02)));
      for(let i=1;i<=24;i++){
        const next=section(i/24);
        join(m,row,next,tone);row=next;
      }
      cap(m,row,tone,0,mean(section(.98)));
    }
    for(let bay=0;bay<6;bay++){
      const z=-3.2+bay*1.09;
      for(const side of [-1,1]){
        const x=side*.45;
        const shellStart=m.p.length;
        tube(m,[x,0,z-.47],[x,0,z+.47],.55,.55,bay%2?pale:'#899398',32,0,Math.PI/32);
        // Wrap the service plating only on the curved skin. The end caps
        // retain their own steel. The lap in the plating lies between hulls.
        mapSurfaceTriangles(m,shellStart,m.p.length,(px,y,pz,center)=>{
          if(Math.abs(center[2]-z)>.46)return null;
          let angle=Math.atan2(y,side*(px-x));
          if(Math.abs(angle)>Math.PI-.001)angle=center[1]<0?-Math.PI:Math.PI;
          const along=(pz-z+.47)/.94;
          return atlasQuarter(1,.026+.948*(bay%2?1-along:along),.5+.48*angle/Math.PI);
        });
        tube(m,[x,0,z-.50],[x,0,z-.37],.575,.575,bay%3===0?stripe:charcoal,20,0,Math.PI/20);
        box(m,[side*.96,.13,z],[.045,.15,.58],dark);
        // Pressure ribs carry the outside service gallery below the windows.
        for(const dz of [-.32,.32]){
          tube(m,[side*.90,.22,z+dz],[side*1.06,-.30,z+dz],.022,.019,steel,7);
          tube(m,[side*1.06,-.30,z+dz],[side*.62,-.49,z+dz+.06],.022,.021,steel,7);
        }
        box(m,[side*1.01,-.27,z],[.17,.042,.96],charcoal);
        tube(m,[side*1.08,-.13,z-.46],[side*1.08,-.13,z+.46],.012,.012,titanium,6);
        for(const dz of [-.41,0,.41])tube(m,[side*1.08,-.255,z+dz],[side*1.08,-.13,z+dz],.012,.011,steel,5);
        tube(m,[side*.65,.455,z-.485],[side*.65,.455,z+.485],.042,.042,'#91715e',9);

        for(let win=-1;win<=1;win++){
          const lit=bay>=2;
          box(m,[side*.99,.14,z+win*.17],[.035,.075,.11],lit?'#9dcdd0':'#202a30',lit?.55:0);
        }
      }
      box(m,[0,.704,z],[.40,.082,.72],steel);
      const hatchStart=m.p.length;
      box(m,[0,.757,z],[.36,.076,.67],charcoal);
      mapSurfaceTriangles(m,hatchStart,m.p.length,(x,y,pz,center)=>center[1]>.79?atlasQuarter(3,.045+.42*(x/.36+.5),.05+.25*((pz-z)/.67+.5)):null);
    }
    // The aft hatch is dogged shut. The signal lamp is wired beneath the
    // neighboring compartment, beside the torn plate the tender works on.
    box(m,[0,0,-4.55],[.80,.63,.13],dark);
    for(const side of [-1,1]){
      box(m,[side*.185,0,-4.62],[.34,.55,.045],steel);
      for(const y of [-.16,.16])box(m,[side*.32,y,-4.66],[.13,.052,.04],stripe);
    }
    box(m,[0,-.56,-1.46],[.31,.23,.35],charcoal);
    tube(m,[0,-.66,-1.46],[0,-.735,-1.46],.115,.087,'#4c85a4',12,.22);
    tube(m,[.12,-.60,-1.46],[.46,-.48,-2.14],.022,.022,'#918477',7);
    // The main tear leaks past the aft gallery. A relief grille on the spine
    // and an overboard outlet on the port deck open later in the pressure loss.
    m.vents=[
      {mouth:[1,.17,-2.1],axis:[.72,.46,-.52],delay:1,rate:4.4,strength:1},
      {mouth:[.04,.837,.07],axis:[.08,.94,-.32],delay:5,rate:2.85,strength:.56},
      {mouth:[-1.052,.08,1.61],axis:[-.84,.24,-.48],delay:9,rate:3.15,strength:.48}
    ];
    box(m,[.04,.809,.07],[.23,.028,.35],steel);
    box(m,[.04,.827,.07],[.19,.016,.31],charcoal);
    for(let j=-2;j<=2;j++)box(m,[.04,.836,.07+j*.058],[.185,.011,.022],titanium);
    tube(m,[-.925,.08,1.61],[-1.021,.08,1.61],.098,.092,steel,16);
    tube(m,[-1.021,.08,1.61],[-1.048,.08,1.61],.11,.11,titanium,16);
    tube(m,[-1.048,.08,1.61],[-1.052,.08,1.61],.079,.079,charcoal,16);
    for(const side of [-1,1]){
      const z=-2.1+side*.13;
      const skin=[[.10,-.10],[.30,0],[.29,.10],[.04,.14]].map(([y,dz])=>[.94+.45*(y-.1)+.36*(dz+.1),y,z+dz]);
      const back=skin.map(p=>add(p,[-.019,.006,0])),inside=midway(mean(skin),mean(back));
      cap(m,skin,shade(pale,.78),0,inside);cap(m,back,'#433b37',0,inside);
      join(m,skin,back,steel);
    }
    // Armored bridge foundations narrow into a continuous gallery. The
    // corner windows face obliquely down both sides toward the pressure decks.
    const bridge=(y,w,d,z)=>[[w,-d*.62],[w,d*.61],[w*.65,d],[-w*.65,d],
      [-w,d*.61],[-w,-d*.62],[-w*.72,-d],[w*.72,-d]].map(([x,dz])=>[x,y,z+dz]);
    const footing=bridge(.085,.60,.86,3.08),shoulder=bridge(.45,.57,.79,3.11);
    const sill=bridge(.66,.70,.57,3.29),eyebrow=bridge(.88,.63,.51,3.31),roof=bridge(.94,.55,.445,3.31);
    join(m,footing,shoulder,steel);join(m,shoulder,sill,titanium);
    cap(m,footing,steel,0,[0,.3,3.1]);join(m,eyebrow,roof,'#667681');cap(m,roof,'#536773',0,[0,.80,3.31]);
    for(let i=0;i<sill.length;i++){
      const j=(i+1)%sill.length,forward=i<5,count=forward?(i===2?5:3):2;
      for(let n=0;n<count;n++){
        const left=n/count,right=(n+1)/count,edge=left+.12/count;
        const A=V.mix(sill[i],sill[j],left),B=V.mix(sill[i],sill[j],edge),C=V.mix(sill[i],sill[j],right);
        const D=V.mix(eyebrow[i],eyebrow[j],left),E=V.mix(eyebrow[i],eyebrow[j],edge),F=V.mix(eyebrow[i],eyebrow[j],right);
        const inside=[0,.76,3.30];
        quad(m,A,B,E,D,steel,0,inside);
        quad(m,B,C,V.mix(C,F,.24),V.mix(B,E,.24),charcoal,0,inside);
        quad(m,V.mix(B,E,.24),V.mix(C,F,.24),V.mix(C,F,.86),V.mix(B,E,.86),forward?'#82afb9':'#465b64',forward?.18:.04,inside);
        quad(m,V.mix(B,E,.86),V.mix(C,F,.86),F,E,steel,0,inside);
      }
    }
    for(const side of [-1,1]){
      const nozzle=(z,r)=>Array.from({length:24},(_,i)=>[side*.62+r*Math.cos(TAU*i/24),-.08+r*Math.sin(TAU*i/24),z]);
      tube(m,[side*.62,-.08,-3.64],[side*.62,-.08,-4.1],.43,.34,'#4d575c',24);
      join(m,nozzle(-4.10,.34),nozzle(-4.76,.39),charcoal);
      const lip=nozzle(-4.76,.39),inner=nozzle(-4.76,.326);
      for(let i=0;i<24;i++){
        // The lip faces astern.
        const j=(i+1)%24;quad(m,lip[i],lip[j],inner[j],inner[i],i%3?steel:titanium,0,[side*.62,-.08,-4.5]);
        const a=i*TAU/24;
        if(i%2===0)tube(m,[side*.62+.35*Math.cos(a),-.08+.35*Math.sin(a),-4.13],
          [side*.62+.38*Math.cos(a),-.08+.38*Math.sin(a),-4.66],.021,.012,steel,6);
      }
      const throat=nozzle(-4.30,.17);
      recess(m,inner,throat,'#27333a');
      cap(m,throat,'#422e28',.03,[side*.62,-.08,-4.10]);
      tube(m,[side*.39,.57,2.82],[side*.67,.68,2.81],.05,.043,steel,12);
      box(m,[side*.67,.70,2.81],[.11,.07,.19],charcoal);
      box(m,[side*.67,.744,2.81],[.075,.033,.13],side>0?'#7cc4a1':'#cf7965',.32);
    }
    tube(m,[0,.95,2.82],[0,1.56,2.82],.06,.02,steel);
    return m;
  }

  // Local origin is the middle of one three-bay section. The very same section
  // survives the blast, so its bridge, furnace and pipes stay on the right half.
  function depotSection(side,broken=false){
    const m=mesh(),iron='#3c4a50',rail='#788481',copper='#a46a50',lamp=broken?iron:ice;
    const glow=broken?0:.62;
    function rib(x,w,h){
      return [[-w+.09,-h],[-w,-h+.08],[-w,h-.08],[-w+.09,h],[w-.09,h],[w,h-.08],[w,-h+.08],[w-.09,-h]].map(([z,y])=>[x,y,z]);
    }
    const shell=rib(-.84,.53,.23),end=rib(.84,.53,.23);
    join(m,shell,end,iron);cap(m,shell,steel,0,[0,0,0]);cap(m,end,steel,0,[0,0,0]);
    for(const x of [-.56,0,.56]){
      join(m,rib(x-.22,.54,.24),rib(x+.22,.54,.24),steel);
      box(m,[x,.255,0],[.47,.05,1.04],rail);
      tube(m,[x,-.18,0],[x,-.64,0],.285,.206,charcoal,16);
      tube(m,[x,-.64,0],[x,-.83,0],.206,.095,iron,16);
      tube(m,[x,-.56,0],[x,-.59,0],.225,.22,rail,16);
      for(const sign of [-1,1]){
        const z=sign*.545;
        box(m,[x,.015,z],[.41,.244,.027],dark);
        for(let k=0;k<4;k++)box(m,[x,-.073+.044*k,z+sign*.019],[.35,.027,.018],shade(rail,.69+.07*k));
        box(m,[x+.135,.149,z],[.07,.026,.035],lamp,glow);
        tube(m,[x-.20,-.16,sign*.49],[x+.045,-.65,sign*.17],.023,.017,rail,6);
      }
    }
    for(const sign of [-1,1]){
      const z=sign*.32,body=side<0?copper:'#746357',x0=-.68,x1=side<0?.69:.07;
      tube(m,[x0,.52,z],[x1,.52,z],.205,.205,body,24);
      for(const [x,d] of [[x0,-1],[x1,1]]){
        tube(m,[x,.52,z],[x+.095*d,.52,z],.205,.164,body,24);
        tube(m,[x+.095*d,.52,z],[x+.14*d,.52,z],.164,.071,rail,24);
        tube(m,[x+.14*d,.52,z],[x+.18*d,.52,z],.071,.055,iron,12);
      }
      for(let x=x0+.08;x<x1;x+=.33){
        tube(m,[x,.52,z],[x+.029,.52,z],.214,.214,iron,24);
        box(m,[x+.014,.322,z],[.065,.12,.35],rail);
      }
      tube(m,[-.83,-.17,sign*.56],[.83,-.17,sign*.56],.025,.025,copper,8);
    }
    if(side>0){
      tube(m,[.48,.22,0],[.48,.98,0],.34,.22,iron,8);
      tube(m,[.48,.88,0],[.48,.99,0],.29,.45,rail,8);
      tube(m,[.48,.99,0],[.48,1.105,0],.449,.449,'#263e49',8,glow*.44);
      tube(m,[.48,1.105,0],[.48,1.19,0],.465,.40,rail,8);
      for(let i=0;i<8;i++){
        const a=i*TAU/8,x=.48+.448*Math.cos(a),z=.448*Math.sin(a);
        tube(m,[x,.982,z],[x,1.113,z],.017,.017,iron,6);
      }
      tube(m,[.48,1.18,0],[.48,1.72,0],.034,.012,steel,8);
      for(const d of [-1,1])tube(m,[.48+d*.23,1.18,0],[.48,1.51,0],.014,.009,iron,5);
      box(m,[.48,1.725,0],[.043,.038,.043],broken?iron:amber,glow);
    }else{
      // Loading derrick with two triangulated booms and a suspended grapple.
      for(const z of [-.29,.29]){
        tube(m,[-.63,.24,z],[-.98,1.02,z],.047,.034,iron,8);
        tube(m,[-.11,.25,z],[-.98,1.02,z],.035,.024,rail,8);
        tube(m,[-.98,1.02,z],[-1.38,.77,z],.036,.026,rail,8);
        tube(m,[-.77,.60,z],[-1.38,.77,z],.022,.021,copper,6);
      }
      tube(m,[-1.38,.77,-.32],[-1.38,.77,.32],.043,.043,iron,10);
      tube(m,[-1.38,.77,0],[-1.38,.15,0],.009,.009,rail,6);
      box(m,[-1.38,.11,0],[.18,.09,.27],copper);
    }
    if(broken){
      const random=grow(side<0?671:422),x=-side*.84;
      for(let i=0;i<8;i++){
        const z=-.43+i*.12,tip=[x-side*(.1+.19*random()),.05+.22*random(),z+.07*random()];
        tri(m,[x,.14,z],[x,.14,z+.10],tip,rail);tri(m,tip,[x,.14,z+.10],[x,.14,z],iron);
        tube(m,tip,[tip[0]-.07*side,tip[1]-.22,z+.1],.014,.008,i%2?copper:rail,6);
      }
    }
    return m;
  }
  function freightDepot(){
    const m=mesh();
    for(const side of [-1,1]){
      const section=depotSection(side);
      for(let i=0;i<section.p.length;i++)m.p.push(section.p[i]+(i%3===0?side*.84:0));
      for(const key of ['n','c','e'])for(const value of section[key])m[key].push(value);
    }
    return m;
  }
  function brokenDepot(side){return depotSection(side,true)}
  function foundryBattery(){
    const m=mesh(),seats=[],alloy='#8e9997',enamel='#ad7157',glazing='#344f55';
    m.surfaceTexture='art/material-hull.webp';m.surfaceAtlas='art/deck-engineering.webp';
    // A pressure drum supports the upper control room and the recessed keel.
    // The teeth and doors follow its circumference, including the underside.
    disc(m,-.66,-.49,.39,.68,steel,40);disc(m,-.49,-.32,.68,.94,charcoal,40);
    disc(m,-.32,-.08,.94,.98,alloy,40);disc(m,-.08,.075,.98,.75,steel,40);
    disc(m,.075,.21,.64,.61,dark,36);disc(m,.21,.35,.65,.63,alloy,36);
    disc(m,.35,.49,.56,.50,glazing,36);disc(m,.49,.55,.55,.41,steel,36);
    for(const [y,r] of [[-.49,.68],[-.31,.94],[-.085,.974],[.075,.753],[.217,.65],[.48,.53]]){
      ring(m,r,.012,y,48,titanium);
    }
    for(let i=0;i<20;i++){
      const a=TAU*i/20,az=Math.PI/2-a;
      const center=radial(a,.958,-.206),start=m.p.length;
      box(m,center,[.228,.152,.024],i%5===0?enamel:alloy,0,az);
      mapSurfaceTriangles(m,start,m.p.length,(x,y,z,c)=>{
        if(dot(sub(c,center),radial(a,1,0))<.01||i%5===0)return null;
        return atlasQuarter(1,.20+((x-center[0])*Math.sin(a)-(z-center[2])*Math.cos(a))*.88,.54-(y-center[1])*.90);
      });
      if(i%5===0){
        box(m,radial(a,.975,-.20),[.13,.075,.015],charcoal,0,az);
        for(const y of [-.216,-.193])box(m,radial(a,.985,y),[.113,.009,.009],titanium,0,az);
      }
      const left=a-.105,right=a+.105;
      quad(m,radial(left,.555,.369),radial(right,.555,.369),radial(right,.516,.463),radial(left,.516,.463),
        i%5===0?'#c19d70':i%3===0?'#6e8e91':glazing,i%5===0?.32:.09,[0,.41,0]);
      tube(m,radial(a+.14,.562,.35),radial(a+.14,.502,.49),.009,.008,titanium,7);
    }
    // Maintenance rail, two radiator banks, coolant returns and signal mast.
    ring(m,.698,.008,.15,48,'#bc8d55');
    for(let i=0;i<12;i++){
      const a=TAU*i/12;
      tube(m,radial(a,.70,.066),radial(a,.698,.151),.009,.007,steel,6);
    }
    for(const side of [-1,1]){
      tube(m,[side*.27,-.44,-.38],[side*.35,-.57,-.42],.072,.063,dark,12);
      for(let j=0;j<8;j++)box(m,[side*.35,-.57,-.43+j*.107],[.32,.018,.078],j%3?steel:alloy,0,side*.14);
      for(const x of [.23,.46])tube(m,[side*x,-.552,-.47],[side*x,-.552,.37],.016,.016,'#97715a',8);
    }
    tube(m,[-.13,.55,.08],[-.13,.63,.08],.165,.116,titanium,24);
    tube(m,[-.13,.63,.08],[-.13,.71,.08],.116,.062,steel,24);
    tube(m,[-.13,.71,.08],[-.13,.99,.08],.020,.007,titanium,10);
    tube(m,[-.13,.98,.08],[-.13,1.005,.08],.016,.012,amber,10,.80);
    for(const z of [-.11,.19])tube(m,[.28,.526,z],[.28,.575,z],.021,.015,steel,8);
    tube(m,[.28,.575,-.13],[.28,.575,.21],.017,.017,enamel,12);
    for(let i=0;i<4;i++){
      const angle=Math.PI/4+i*Math.PI/2,side=i%2?-1:1;
      const deck=radial(angle,.90,side>0?.16:-.48);
      const shoulder=radial(angle,.67,-.16);
      tube(m,shoulder,deck,.22,.155,steel,12);
      const seat=add(deck,[0,.065*side,0]);
      tube(m,deck,seat,.19,.18,titanium,18);
      seats.push(seat);
      // Armored power trunks and service covers meet the outer shell on the same radial.
      const bound=radial(angle,.96,-.17),start=m.p.length;
      box(m,bound,[.23,.185,.26],charcoal,0,-angle);
      mapSurfaceTriangles(m,start,m.p.length,(x,y,z,c)=>{
        if(Math.abs(c[1]-bound[1])>.085)return null;
        const across=(x-bound[0])*Math.cos(angle)+(z-bound[2])*Math.sin(angle);
        return atlasQuarter(1,.36+across*.65,.51-(y-bound[1])*.76);
      });
      const light=radial(angle,1.095,-.125);
      tube(m,radial(angle,1.056,-.125),light,.038,.03,i%2?amber:'#b44336',12,.7);
    }
    m.seats=seats;return m;
  }
  // Greyhaven sorting office, in metres. The mail train runs between the
  // rails at ±2.35 m. Its bins clear the fixed decks even at the corners.
  function sortingOffice(train){
    const m=mesh(),enamel='#c1b9a0',oxide='#9d4728',brass='#cd8d4b',ink='#202932',blue='#406377';
    const rand=grow(4914);
    if(train){
      for(const y of [-1.65,1.65])ring(m,18.2,.18,y,72,steel);
      for(let i=0;i<36;i++){
        const a=i*TAU/36,paint=shade([blue,oxide,steel,enamel][Math.floor(rand()*4)],.72+rand()*.28);
        box(m,radial(a,18.2,0),[2.75,3.12,2.96],ink,0,-a);
        box(m,radial(a,19.64,0),[.19,2.83,2.71],paint,0,-a);
        for(let k=-2;k<=2;k++)box(m,radial(a,19.76,0,.48*k),[.08,2.42,.12],paint,0,-a);
        box(m,radial(a,19.85,.73),[.14,.55,1.3],enamel,0,-a);
        for(let k=-2;k<=2;k++)box(m,radial(a,19.93,.73,.185*k),[.03,.38,.04+rand()*.09],ink,0,-a);
      }
      return m;
    }
    disc(m,-8,8,12,12,ink,48);
    for(const side of [-1,1]){
      const floor=(h,H,r,R,c)=>disc(m,side*h,side*H,r,R,c,48);
      floor(2.1,2.65,20.4,20.7,titanium);
      ring(m,18.2,.18,side*1.98,72,charcoal);
      floor(2.65,6.3,20.45,20.45,steel);
      floor(6.3,8.1,20.45,18.4,blue);
      floor(8.1,8.45,18.4,18.1,enamel);
      floor(8.45,10.5,15.7,12,ink);
      floor(10.5,11,12,11.5,titanium);
      floor(11,14,7.8,7.8,steel);
      floor(14,15,7.9,6.6,oxide);
      ring(m,20.52,.12,side*5.98,72,brass);
      ring(m,12.8,.23,side*10.1,64,oxide);
      ring(m,8,.13,side*13.6,48,ice,.45);
      for(let i=0;i<24;i++){
        const a=i*TAU/24;
        const plate=(r,y,t,s,c,e=0)=>box(m,radial(a,r,side*y,t),s,c,e,-a);
        plate(20.52,4.3,0,[.42,2.63,5.06],shade(enamel,.62+.36*rand()));
        plate(20.8,4.39,0,[.19,1.34,4.42],ink);
        for(const t of [-1.55,-.52,.52,1.55]){
          const lit=rand()>.28;
          plate(20.93,4.42,t,[.13,.8,.86],lit?(i%4?amber:ice):charcoal,lit?.75:0);
        }
        plate(16.83,8.54,0,[1.92,.25,4.16],i%3?steel:oxide);
        plate(9.55,11.24,0,[2.14,.58,1.93],i%2?blue:charcoal);
        for(const t of [-.6,0,.6])plate(9.55,11.59,t,[1.89,.16,.22],titanium);
        if(i%4)continue;
        // Paired capture doors, stripe, overhead lamp and the loading truss.
        plate(22,4.44,0,[2.8,3.94,6.4],ink);
        for(const sign of [-1,1]){
          plate(23.51,4.44,sign*1.45,[.3,3.52,2.77],oxide);
          plate(23.71,4.44,sign*1.45,[.14,.54,2.78],enamel);
          tube(m,radial(a,22,side*6.4,sign*2.4),radial(a,13,side*10,sign*1.4),.33,.19,titanium,10);
        }
        plate(23.55,6.3,0,[.46,.26,3.8],ice,.94);
      }
    }
    // Communication mast and stay cables above the former sorting hall.
    disc(m,15,19,4.6,2.25,steel,24);
    disc(m,19,24,.42,.21,titanium);
    for(let i=0;i<4;i++){
      const a=i*TAU/4;
      tube(m,radial(a,6,15),[0,22,0],.11,.08,brass);
      box(m,radial(a,2.35,19.8),[.52,2.6,2.8],enamel,0,-a);
    }
    disc(m,-15,-18,5,3.8,dark,24);
    ring(m,3.8,.25,-18,32,amber,.72);
    return m;
  }

  // Two carbon leaves crimped to a card. The edge of the burn is the
  // silhouette of the paper itself, visible on both sides of the docket.
  // Clerk's exhibit. Thread each off-centre bore onto the lower arc.
  // The face attribute carries the height of the lathe axis to the shader.
  function payTokens(){
    const m=mesh(),rand=grow(47012),R=1.39,rise=.905,cy=.78;
    const hoop=a=>[0,cy+rise*Math.cos(a),R*Math.sin(a)];
    const section=a=>Array.from({length:20},(_,i)=>{
      const t=i*TAU/20,r=.092+.003*Math.sin(6*a+3*t);
      return add(hoop(a),[r*Math.sin(t),r*Math.cos(t)*Math.cos(a),r*Math.cos(t)*Math.sin(a)]);
    });
    let last=section(.024);
    cap(m,last,'#615344',0,hoop(.04));
    for(let k=1;k<=128;k++){
      const next=section(.024+k*(TAU-.048)/128);
      join(m,last,next,shade('#665443',.79+.36*rand()));last=next;
    }
    cap(m,last,'#917553',0,hoop(TAU-.05));
    const numerals=[
      [[1,.26,.8,0,.2,0,0,.26,0,1.74,.2,2,.8,2,1,1.74,1,.26]],
      [[.15,.35,.57,0,.57,2],[.05,2,1,2]],[[0,.38,.25,0,.78,0,1,.26,1,.72,0,1.8,0,2,1,2]],
      [[0,0,1,0,.47,.95,.8,.95,1,1.2,1,1.72,.75,2,.2,2,0,1.78]],
      [[.78,2,.78,0,.62,0,0,1.34,0,1.43,1.12,1.43]],[[1,0,0,0,0,.95,.7,.85,1,1.13,1,1.75,.73,2,.2,2,0,1.75]],
      [[.92,0,.5,0,0,.65,0,1.76,.2,2,.8,2,1,1.76,1,1.25,.76,1,.05,1]],
      [[0,.28,0,0,1,0,1,.16,.34,2]],
      [[.24,1,0,.78,0,.22,.24,0,.76,0,1,.22,1,.78,.76,1,.24,1,0,1.22,0,1.78,.24,2,.76,2,1,1.78,1,1.22,.76,1]],
      [[.08,2,.5,2,1,1.35,1,.24,.8,0,.2,0,0,.24,0,.75,.24,1,.95,1]]
    ];
    for(let i=0;i<12;i++){
      const z=(5.5-i)*.15,y=cy-rise*Math.sqrt(1-(z/R)**2)-.61;
      const ox=(rand()-.5)*.064,serial=pumpWages[i][0];
      const wear=.83+.23*rand(),brass=shade('#ce9244',wear);
      const chips=Array.from({length:96},()=>rand()<.064?.017+rand()*.026:rand()*.003);
      const rim=(r,d,offset=0)=>Array.from({length:96},(_,k)=>{
        const a=k*TAU/96;
        const radius=r-(r>.935?chips[k]*(d>0?1:.55):0);
        return [ox+radius*Math.cos(a),y+offset+radius*Math.sin(a),z+d];
      });
      const skin=(a,b,col,sign)=>{
        for(let j=0;j<a.length;j++){
          const k=(j+1)%a.length;
          quad(m,a[j],a[k],b[k],b[j],col,y+3,[ox,y,z-.2*sign]);
        }
      };
      const hole=.178;
      recess(m,rim(hole,-.046,.61),rim(hole,.046,.61),'#503a23');
      join(m,rim(1,-.047),rim(1,.047),shade(brass,.78));
      for(const side of [-1,1]){
        const band=(r,d,offset)=>rim(r,d*side,offset);
        const profile=[[1,.047,0],[.978,.068,0,'#efba68'],[.948,.069,0,brass],[.93,.05,0,'#896535'],
          [.915,.048,0,'#645733'],[.224,.048,.61,brass],[.204,.056,.61,'#998340'],[hole,.046,.61,'#755430']];
        for(let k=1;k<profile.length;k++)skin(band(...profile[k-1]),band(...profile[k]),profile[k][3],side);
      }
      // Set the enamel and dark die marks on the outward face. From +Z
      // the inspection camera sees local -X to the right.
      const at=(x,v,d)=>[ox-x,y+v,z+d];
      const stroke=(x1,y1,x2,y2,w,d,col)=>{
        const a=Math.atan2(y2-y1,x2-x1),dx=w*Math.cos(a),dy=w*Math.sin(a);
        quad(m,at(x1-dx-dy,y1-dy+dx,d),at(x2+dx-dy,y2+dy+dx,d),
          at(x2+dx+dy,y2+dy-dx,d),at(x1-dx+dy,y1-dy-dx,d),col,0,[ox,y,z]);
      };
      for(const [v,r,d,col] of [[.277,.064,.05,'#5a301a'],[.27,.047,.052,'#b61e12']]){
        stroke(-.32+r,v,.32-r,v,r,d,col);
        for(const x of [-.32,.32])tube(m,at(x,v,.049),at(x,v,d),r,r,col,12);
      }
      for(let digit=0;digit<3;digit++)for(const path of numerals[serial[digit]]){
        const left=(digit-1)*.37-.109;
        for(let j=2;j<path.length;j+=2){
          const x=left+path[j-2]*.218,v=.032-.224*path[j-1];
          const x2=left+path[j]*.218,v2=.032-.224*path[j+1];
          stroke(x,v-.012,x2,v2-.012,.05,.051,'#f5bd6f');
          stroke(x,v,x2,v2,.048,.054,'#2e2018');
        }
      }
      for(let n=0;n<110;n++){
        const a=rand()*TAU,r=.55+rand()*.34,x=r*Math.cos(a),v=r*Math.sin(a);
        if(v>.34&&Math.abs(x)<.26||v>-.5&&Math.abs(x)<.56)continue;
        stroke(x,v,x+.095*(rand()-.5),v-.05*rand(),.001+.003*rand(),.052,rand()>.6?'#f5c37a':'#866037');
      }
    }
    return m;
  }
  // Quiet Landing. The outer edge, brass eye and its bore share one set of
  // rays so the opening stays clear on both faces, even in the Canvas view.
  function inspectionType(m,rand,ink){
    // Coordinates read from left to right on each side of the paper.
    const print=(x,y,w,h,c=ink,s=1,z=.031)=>{
      const a=-s*x,b=s*z;
      quad(m,[a-w/2,y-h/2,b],[a+w/2,y-h/2,b],[a+w/2,y+h/2,b],[a-w/2,y+h/2,b],c,.15,[0,0,0]);
    };
    const glyph={
      O:[14,17,17,17,17,17,14],N:[17,25,25,21,19,19,17],D:[30,17,17,17,17,17,30],
      A:[14,17,17,31,17,17,17],U:[17,17,17,17,17,17,14],T:[31,4,4,4,4,4,4],
      0:[14,17,19,21,25,17,14],6:[14,16,16,30,17,17,14],1:[4,12,4,4,4,4,14],
      4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],7:[31,1,2,4,8,8,8],
      8:[14,17,17,14,17,17,14],G:[14,17,16,23,17,17,14],K:[17,18,20,24,20,18,17],
      L:[16,16,16,16,16,16,31],Q:[14,17,17,17,21,18,13],'.':[0,0,0,0,0,6,6],
      2:[14,17,1,2,4,8,31],':':[0,4,4,0,4,4,0],
      3:[30,1,1,14,1,1,30],W:[17,17,17,17,21,21,10],F:[31,16,16,30,16,16,16],
      V:[17,17,17,17,17,10,4],E:[31,16,16,30,16,16,31],I:[31,4,4,4,4,4,31],
      S:[15,16,16,14,1,1,30],R:[30,17,17,30,20,18,17]
    };
    const stamp=(word,x,y,k,c,face=1,z=.041)=>{
      for(const [i,ch] of [...word].entries()){
        const drift=(rand()-.5)*k*.32;
        for(const [r,bits] of glyph[ch].entries())for(let j=0;j<5;j++)
          if(bits&(16>>j))print(x+(6*i+j)*k,y-r*k+drift,k*.99,k*1.02,shade(c,.87+.24*rand()),face,z);
      }
    };
    return {print,stamp};
  }
  // A single perforated pit check. The front and back meet at the rolled
  // eye and the milled edge. Nothing spans the bore, even in silhouette.
  function quayCheck({shaft,evi,sol}){
    const m=mesh(),rand=grow((shaft==='East'?715:917)+Number(evi.slice(-2)));
    const gold='#d49a50',light='#ffda8c',edge='#8a512c',ink='#412719',blue='#153943',patina='#537969';
    const {print,stamp}=inspectionType(m,rand,ink),steps=112;
    const circle=(r,z,y=0)=>Array.from({length:steps},(_,i)=>{
      const a=TAU*i/steps;return [r*Math.cos(a),y+r*Math.sin(a),z];
    });
    const bore=.105,eye=.686;
    recess(m,circle(bore,-.092,eye),circle(bore,.092,eye),ink);
    join(m,circle(1,-.05),circle(1,.05),edge);
    for(const s of [1,-1]){
      const profile=[[1,.05,0,edge],[.977,.073,0,gold],[.945,.08,0,light],
        [.93,.08,0,gold],[.917,.063,0,edge],[.9,.063,0,ink],[.89,.069,0,gold],
        [.878,.069,0,light],[.872,.061,0,edge],[.164,.061,eye,gold],
        [.153,.076,eye,ink],[.14,.094,eye,gold],[.121,.099,eye,light],[bore,.092,eye,edge]];
      let prev;
      for(const [r,z,y,c] of profile){
        const cur=circle(r,z*s,y);
        if(prev)for(let i=0;i<steps;i++){
          const j=(i+1)%steps;
          quad(m,prev[i],prev[j],cur[j],cur[i],y===eye&&z===.061?c:shade(c,.94+.1*rand()),0,[0,0,0]);
        }
        prev=cur;
      }
      const score=(x,y,a,len,w,col,z)=>{
        const point=(t,d)=>[x+t*Math.cos(a)-d*Math.sin(a),y+t*Math.sin(a)+d*Math.cos(a),s*z];
        quad(m,point(-len/2,0),point(0,w),point(len/2,0),point(0,-w),col,0,[0,0,0]);
      };
      // Short scratches follow the turning marks. Wear concentrates at
      // the rim and the bearing surface where the hook touches the eye.
      for(let i=0;i<840;i++){
        const a=rand()*TAU,r=.852*(1-rand()**2),x=r*Math.cos(a),y=r*Math.sin(a);
        if(Math.hypot(x,y-eye)<.194)continue;
        score(x,y,a+1.5+rand()*.24,.012+.057*rand(),.0007+.0019*rand(),
          i%29===0?patina:shade(gold,.69+.61*rand()),.062);
      }
      for(let i=0;i<steps;i++){
        const a=i*TAU/steps,x=Math.cos(a),y=Math.sin(a);
        const from=i%4===0?.797:.83;
        score(.955*x,.955*y,a+.23,.027,.005,rand()<.14?patina:edge,.081);
        if(Math.hypot(x*.816,y*.816-eye)<.219)continue;
        score(from*x,from*y,a,i%4===0?.079:.034,.009,edge,.063);
        score(from*x+.004*y,from*y-.004*x,a,i%4===0?.078:.032,.004,light,.0635);
      }
      for(const dir of [-1,1]){
        for(let j=0;j<3;j++){
          const y=.417+j*.062,len=.383-j*.069,x=dir*(.181+len/2);
          score(x,y,dir*.09,len,.027,edge,.063);
          score(x,y+.01,dir*.09,len,.013,light,.0635);
        }
        for(let i=0;i<55;i++){
          const a=Math.PI/2+dir*rand()*1.52;
          score(.132*Math.cos(a),eye+.132*Math.sin(a),a,.019,.002,rand()>.7?edge:light,.099);
        }
      }
    }
    for(let i=0;i<steps;i++){
      const a=TAU*i/steps,x=Math.cos(a),y=Math.sin(a);
      tube(m,[x,y,-.047],[x,y,.047],.008,.008,shade(gold,.56+.54*rand()),5);
    }
    // Each name belongs to a separate strip of fired enamel. The pins
    // are domed above the strip and retain their own screwdriver slots.
    for(const [name,time,y] of [['EVI',evi,.161],['SOL',sol,-.183]]){
      const rim=(w,h,r,z)=>Array.from({length:32},(_,i)=>{
        const a=(Math.floor(i/8)+i%8/7)*TAU/4;
        return [(i<8||i>=24?w:-w)+r*Math.cos(a),y+(i<16?h:-h)+r*Math.sin(a),z];
      });
      const foot=rim(.605,.041,.106,.06),bevel=rim(.605,.041,.106,.078),
        lip=rim(.605,.041,.094,.093),inset=rim(.605,.041,.084,.088);
      join(m,foot,bevel,edge);
      for(const [a,b,c] of [[bevel,lip,light],[lip,inset,edge]])for(let i=0;i<32;i++){
        const j=(i+1)%32;quad(m,a[i],a[j],b[j],b[i],c,0,[0,y,0]);
      }
      cap(m,inset,blue,0,[0,y,0]);
      for(const x of [-.635,.635]){
        tube(m,[x,y,.087],[x,y,.098],.045,.04,ink,24);
        tube(m,[x,y,.098],[x,y,.107],.039,.036,gold,24);
        tube(m,[x,y,.107],[x,y,.112],.036,.027,light,24);
        const d=rand()*.026-.013;
        tube(m,[x-.018,y-d,.112],[x+.018,y+d,.112],.004,.004,ink,5);
      }
      stamp(name,-.538,y+.063,.021,light,1,.095);
      stamp(time,-.076,y+.063,.021,'#e1f3e5',1,.095);
    }
    const centered=(word,y,size,c,side)=>stamp(word,-(word.length*6-2)*size/2,y+3*size,size,c,side,.064);
    centered(shaft.toUpperCase(),-.52,.029,ink,1);
    centered('LD.14',.195,.038,ink,-1);
    centered('ONE',-.12,.023,ink,-1);
    centered('LIFT',-.398,.031,ink,-1);
    for(const y of [0,-.25])print(0,y,.99,.012,edge,-1,.064);
    return m;
  }
  // Rook's notebook study of the two bells. The clamps and wrenched flats
  // stay on the bar. Each thumb paddle and striker turns on its own pin.
  function bicycleBells(){
    const frame=mesh(),hammer=mesh(),pivots=[],random=grow(4716);
    const nickel='#bcc3bc',steel='#556373',rim='#eec782',nut='#9b723f',iron='#283039',patina='#4a7771';
    const shaft=(x0,x1,r,c,n=32)=>tube(frame,[x0,0,0],[x1,0,0],r,r,c,n);
    shaft(-1.57,1.57,.103,nickel,56);
    shaft(-.158,.158,.142,iron);
    tube(frame,[0,-.035,-.012],[0,-.43,-.173],.13,.091,steel,32);
    tube(frame,[0,-.407,-.164],[0,-.451,-.181],.113,.108,nut,32);
    // Facing the rider, positive model X is the left of the viewer.
    for(const side of [1,-1]){
      const x=side*.502,r=side>0?.379:.337;
      const band=(a,b,w,c,n)=>shaft(side*a,side*b,w,c,n);
      band(.119,.153,.154,nut);band(.135,.142,.156,rim);
      band(.409,.595,.146,iron);band(.421,.583,.151,steel);
      for(const dx of [-.075,.075]){
        band(.502+dx-.008,.502+dx+.008,.155,nickel);
      }
      // Stitched leather grips. The raised helical seam, thread and
      // scuffed collars are geometry, so the underside reads in silhouette.
      band(.913,1.618,.146,'#4a2b25',48);
      for(let i=0;i<7;i++){
        const a=.927+i*.095;
        band(a,a+.091,.154,shade('#914f32',.76+.23*random()),40);
        band(a+.006,a+.012,.155,'#aa704c',40);
      }
      for(let j=0;j<26;j++){
        const t=j/26,u=.937+.64*t,a=t*2.4+.28;
        const stitch=(dx,b)=>[side*(u+dx),.155*Math.sin(a+b),.155*Math.cos(a+b)];
        tube(frame,stitch(0,0),stitch(.02,.053),.004,.004,'#edc894',5);
      }
      for(const end of [.918,1.59]){
        band(end-.026,end+.028,.168,nut);
        band(end-.021,end-.013,.171,rim);band(end+.012,end+.02,.171,rim);
      }
      band(1.619,1.63,.143,iron);band(1.628,1.638,.097,patina);band(1.636,1.649,.048,rim,6);
      // Spun dome with a rolled lip, two inset stripes and a slotted cap.
      const post=(y,h,a,b,c,n=48)=>tube(frame,[x,y,0],[x,y+h,0],a,b,c,n);
      post(.113,.079,.097,.16,nut);post(.186,.039,r*.81,r*.96,iron);
      post(.221,.021,r*.99,r,nut);post(.239,.014,r,r*.995,rim);
      const metal=side>0?'#cc8c40':'#328987';
      const surface=(t,a,off=0)=>[x+(r+off)*Math.cos(t)*Math.cos(a),.25+(r*.86+off)*Math.sin(t),(r+off)*Math.cos(t)*Math.sin(a)];
      const rows=[0,.055,.078,.128,.146,...Array.from({length:21},(_,i)=>.2+i*.062)];
      for(let j=1;j<rows.length;j++){
        const lo=rows[j-1],hi=rows[j];
        for(let i=0;i<80;i++){
          const a=TAU*i/80,b=TAU*(i+1)/80;
          const color=j===2||j===4?rim:shade(metal,.982+.036*random());
          const first=frame.n.length;
          quad(frame,surface(lo,a),surface(hi,a),surface(hi,b),surface(lo,b),color,0,[x,.25,0]);
          for(let k=first;k<frame.n.length;k+=3){
            const normal=unit([frame.p[k]-x,(frame.p[k+1]-.25)/(.86*.86),frame.p[k+2]]);
            for(let l=0;l<3;l++)frame.n[k+l]=normal[l];
          }
        }
      }
      for(let i=0;i<72;i++){
        const a=random()*TAU,t=.03+random()**2*1.2,w=.012+random()*.076;
        tri(frame,surface(t,a,.001),surface(t+.008,a+.018,.001),surface(t+.004,a+w,.001),i%4?nut:rim,0,[x,.25,0]);
      }
      const top=.25+.86*r;
      post(top-.011,.015,.092,.086,nut);post(top,.009,.08,.077,rim);
      post(top+.008,.026,.051,.044,nickel,8);
      box(frame,[x,top+.035,0],[.077,.003,.011],iron,0,.5*side);
      const z=r+.107;
      pivots.push([x,.192,z]);
      box(frame,[x,.164,z*.5],[.16,.038,z],steel);
      for(const sign of [-1,1]){
        box(frame,[x+sign*.066,.184,z],[.03,.09,.094],nut);
        tube(frame,[x+sign*.08,.192,z],[x+sign*.095,.192,z],.028,.022,rim,8);
      }
      tube(frame,[x-.08,.192,z],[x+.08,.192,z],.023,.023,iron,14);
    }
    tube(hammer,[0,0,0],[0,.153,0],.022,.016,steel,16);
    tube(hammer,[-.046,.156,0],[.046,.156,0],.044,.044,nut,24);
    tube(hammer,[-.024,.156,0],[.024,.156,0],.046,.046,rim,24);
    box(hammer,[0,.009,.126],[.082,.031,.252],nickel);
    box(hammer,[0,.022,.226],[.162,.05,.126],iron);
    for(let i=-2;i<=2;i++)box(hammer,[0,.05,.226+i*.021],[.144,.009,.011],steel);
    return {frame,hammer,pivots};
  }

  // A pair of contact prints in a brass cassette. The rotating notebook
  // model uses the same guide stars and lost star as Ruth's comparator.
  function nightPlates(windowIndex){
    const m=mesh(),brass='#ab7644',trim='#ecc791',ebony='#202736',rand=grow(413);
    const disc=(x,y,z,r,color,e=0,n=16)=>{
      tube(m,[x,y,z],[x,y,z+.004],r,r,color,n,e);
    };
    box(m,[0,0,0],[2.35,2.48,.12],'#553526');
    for(let i=0;i<49;i++){
      const w=.2+1.75*rand();
      box(m,[(rand()-.5)*(2.24-w),rand()*2.38-1.19,-.061],[w,.006,.003],shade('#71452c',.6+rand()*.56));
    }
    box(m,[0,0,.072],[2.32,2.44,.03],brass);
    box(m,[0,0,.091],[2.25,2.37,.018],ebony);
    for(const side of [-1,1]){
      box(m,[0,1.17*side,.104],[2.26,.012,.009],trim);
      box(m,[1.115*side,0,.104],[.011,2.33,.009],trim);
      for(let j=-16;j<=16;j++)box(m,[j*.059,side*1.136,.107],[.005,j%4?.021:.046,.01],trim);
      for(const y of [-1.13,1.13]){
        disc(side*1.071,y,.102,.038,'#61442f');
        disc(side*1.071,y,.107,.03,trim);
        box(m,[side*1.071,y,.113],[.042,.006,.004],ebony);
      }
    }
    const stars=nightPlateStars();
    for(const side of [-1,1]){
      const y=side*.55,tint=side>0?'#ffd68e':'#9addff';
      box(m,[0,y,.11],[2.082,1.076,.028],brass);
      box(m,[0,y,.126],[2.05,1.04,.019],side>0?'#201921':'#0f2034');
      for(const [x,v,r] of stars)disc((210-x)/209,y+(108-v)/209,.136,.002+r*.004,tint,.6,7);
      for(let i=0;i<3;i++){
        const x=(1-i)*130/209;
        disc(x+17/209,y-9/209,.137,.009,tint,.72);
        disc(x-12/209,y+25/209,.137,.008,tint,.72);
        if(side>0||i!==windowIndex)disc(x-10/209,y-3/209,.137,.018,tint,1);
        if(side<0&&i===(windowIndex+1)%3)tube(m,[x+.086,y+.028,.14],[x-.043,y+.081,.14],.003,.002,tint,6,.5);
      }
      for(const edge of [-1,1]){
        box(m,[edge*1.044,y,.128],[.079,.19,.049],brass);
        for(let j=-2;j<=2;j++)box(m,[edge*1.044,y+j*.026,.155],[.06,.007,.008],trim);
      }
    }
    const {stamp}=inspectionType(m,rand,trim);
    box(m,[0,.05,-.065],[1.5,.45,.01],'#1a2b34');
    stamp('DEN.01',-.562,.15,.032,trim,-1,.072);
    return m;
  }

  // Brass offcut on a horizontal axle. The winding arbor, toothed
  // wheels and six pins are a separate rigid body from the sounding box.
  function nightCylinder(pins,seam){
    const frame=mesh(),drum=mesh(),gold='#d59b4b',lip='#f5d998',bronze='#754828',blue='#384650',nickel='#acb7b4';
    const rng=grow(19381),round=(m,x0,x1,r,color,n=56,y=0,z=0)=>tube(m,[x0,y,z],[x1,y,z],r,r,color,n);
    const board=(y,x,z,d,c)=>box(frame,[0,y,0],[x,d,z],c);
    board(-.71,2.32,1.28,.14,'#522e1c');
    board(-.635,2.28,1.24,.02,gold);
    board(-.592,2.22,1.18,.075,'#37261f');
    for(let j=0;j<35;j++){
      const z=rng()*1.16-.58,width=.25+rng()*1.48;
      box(frame,[(rng()-.5)*(2.12-width),-.554,z],[width,.003,.003+rng()*.007],shade('#67412a',.6+rng()*.65));
    }
    for(const side of [-1,1]){
      const x=side*.948;
      for(const z of [-.47,.47]){
        tube(frame,[x,-.845,z],[x,-.772,z],.09,.11,bronze,24);
        tube(frame,[x,-.811,z],[x,-.794,z],.101,.104,gold,24);
        tube(frame,[x,-.56,z],[x,-.529,z],.041,.041,nickel,16);
        box(frame,[x,-.528,z],[.068,.003,.009],dark,0,.87*side);
      }
      box(frame,[x,-.501,0],[.22,.106,.77],blue);
      for(const z of [-1,1]){
        tube(frame,[x,-.464,.30*z],[x,0,.11*z],.087,.068,blue,24);
        tube(frame,[x,-.464,.30*z],[x,-.395,.273*z],.095,.095,gold,24);
      }
      round(frame,x-.085,x+.085,.186,blue);
      round(frame,x+.085*side,x+.101*side,.135,gold);
      round(drum,x+.102*side,x+.131*side,.093,nickel);
      const a=side*.77;
      round(drum,a,a+.063*side,.388,bronze);
      round(drum,a+.012*side,a+.052*side,.397,gold);
      for(let j=0;j<44;j++){
        const angle=j*TAU/44;
        round(drum,a+.012*side,a+.052*side,.017,lip,8,.396*Math.cos(angle),.396*Math.sin(angle));
      }
    }
    round(drum,-1.092,1.196,.067,bronze);
    round(drum,1.15,1.273,.168,gold);
    for(let j=0;j<24;j++)round(drum,1.153,1.269,.01,lip,6,.167*Math.cos(j*TAU/24),.167*Math.sin(j*TAU/24));
    round(drum,1.272,1.286,.147,bronze);
    round(drum,1.285,1.296,.124,nickel);
    round(drum,-.771,.771,.33,'#895a32',96);
    for(let i=0;i<6;i++){
      const x=(2.5-i)*.25,angle=-i*TAU/6;
      round(drum,x-.12,x+.12,.347,shade(gold,.93+.11*rng()),96);
      for(const offset of [-.112,.112])round(drum,x+offset-.006,x+offset+.006,.352,lip,96);
      const pt=(a,r)=>[x,r*Math.cos(a),r*Math.sin(a)];
      for(let j=1;j<12;j++){
        const a=angle+j*TAU/12;
        tube(drum,pt(a,.343),pt(a,.349),.016,.014,bronze,8);
      }
      const h=pins[i]==='l'?.477:.411;
      tube(drum,pt(angle,.34),pt(angle,.373),.069,.065,bronze,18);
      tube(drum,pt(angle,.372),pt(angle,h),.043,.043,nickel,20);
      tube(drum,pt(angle,h-.012),pt(angle,h+.007),.05,.044,lip,20);
      if(seam)round(drum,x-.12,x+.12,.009,nickel,8,-.277,-.21);
    }
    // Two tuned pipes on leather saddles above the shaft.
    for(const side of [-1,1]){
      const z=side*.1,end=side===1?.63:.78;
      for(const x of [-.94,.94]){
        tube(frame,[x,.09,z],[x,.706,z],.038,.033,blue,16);
        round(frame,x,x*.52,.028,nickel,16,.706,z);
        round(frame,x*.54,x*.57,.087,bronze,28,.706,z);
      }
      round(frame,-end,end,.069,gold,48,.706,z);
      for(const x of [-end,end]){
        round(frame,x,x*1.026,.079,lip,36,.706,z);
        round(frame,x*1.026,x*1.027,.051,dark,36,.706,z);
      }
    }
    // The side plates carry two independent rock shafts. Each sprung
    // clapper pivots on its shaft and hits the pipe on its own side.
    const hammers=[];
    for(const side of [1,-1]){
      for(const x of [-.948,.948]){
        tube(frame,[x,.087,.11*side],[x,.547,.335*side],.036,.032,blue,14);
        round(frame,x-.046,x+.046,.059,gold,18,.547,.335*side);
      }
      round(frame,-.99,.99,.022,nickel,18,.547,.335*side);
      const hammer=mesh();
      round(hammer,-.055,.055,.044,bronze,20);
      for(const end of [-1,1])round(hammer,end*.043,end*.054,.046,lip,18);
      box(hammer,[0,0,-.113*side],[.047,.023,.228],gold);
      round(hammer,-.043,.043,.042,blue,24,0,-.235*side);
      round(hammer,-.037,.037,.046,nickel,24,0,-.235*side);
      // Enamel flags beyond the pivot show which hammer is lifted.
      box(hammer,[0,0,.076*side],[.056,.021,.144],bronze);
      box(hammer,[0,.007,.128*side],[.11,.024,.069],side===1?'#69c9c8':'#ffac56');
      hammers.push(hammer);
    }
    return {frame,drum,hammers};
  }
  // The schoolroom copy rolls on the long pin through the two uprights.
  // Keep the stand, the moving balance and the fabric in separate meshes.
  function schoolGlider(book){
    const plane=mesh(),stand=mesh(),rider=mesh(),rng=grow(217);
    const brass='#df9e4d',leather='#884829',thread='#ffebac',blue='#227da5',welt='#183753';
    const rod=(m,a,b,r,c,n=7)=>tube(m,a,b,r,r,c,n);
    const wing=(x,u,h=0)=>{
      const [a,b,c]=surveyWingPoint(x,u);
      return [a/10,.054+(b-2.46)/10-.006*Math.sin(Math.PI*u)*Math.sin(Math.PI*x)**2+h,c/10];
    };
    for(const side of [-1,1]){
      // Ivory rib tape, cloth stretched over each rib, and a rolled leading edge.
      for(let i=0;i<12;i++){
        const dye=i===9?'#e78c2f':i===10?'#154e77':shade(blue,.87+rng()*.31);
        for(let j=0;j<6;j++){
          const a=side*(i+j/6),b=side*(i+(j+1)/6);
          for(let k=0;k<9;k++){
            const u=k/9,v=(k+1)/9;
            const color=k===1?shade(dye,1.45):k===8?shade(dye,.71):dye;
            for(const face of [1,-1]){
              const h=face*.005;
              quad(plane,wing(a,u,h),wing(a,v,h),wing(b,v,h),wing(b,u,h),
                face===1?color:shade(color,.78),0,wing((a+b)/2,(u+v)/2,-h));
            }
            if(!j)rod(plane,wing(a,u,.005),wing(a,v,.005),.0037,i%3?'#76bed5':thread,5);
          }
          for(const u of [0,1])rod(plane,wing(a,u),wing(b,u),u?.006:.009,welt);
        }
      }
      for(let k=0;k<9;k++)rod(plane,wing(side*12,k/9),wing(side*12,(k+1)/9),.007,brass);
      // Three stitches on the old wing. Mina repaired the other one at the door.
      const rip=side<0?-11.45:11.27;
      rod(plane,wing(rip-.62,.6,.008),wing(rip+.61,.53,.008),.009,welt);
      for(let j=0;j<(side<0?3:1);j++){
        const x=side<0?-11.8+.49*j:11.27;
        for(const face of [1,-1])for(let k=0;k<6;k++)
          rod(plane,wing(x+k*.04,.27+k*.1,.009*face),wing(x+(k+1)*.04,.37+k*.1,.009*face),.006,thread);
      }
      // The heavier patch is an old library seal or a strip of binding.
      if(side===(book?1:-1)){
        const pt=(x,u)=>wing(x*side,u,-.009);
        quad(plane,pt(6,.25),pt(6,.77),pt(8,.77),pt(8,.25),'#edc690',0,wing(side*7,.5,.1));
        for(let j=0;j<4;j++)rod(plane,pt(6.2,.35+j*.095),pt(j===3?7:7.7,.35+j*.095),.003,leather);
      }
      rod(plane,[0,-.09,.015],wing(side*5,.32),.009,brass);
      rod(plane,[0,-.09,.015],wing(side*5,.81),.005,welt);
      rod(plane,wing(side*7,.37),[0,.038,-.76],.0022,'#ceac79',5);
    }
    // Laminated keel, leather nose buffer and tail pennant.
    const spine=[[.47,.023],[.45,.048],[.31,.071],[.14,.076],[-.08,.066],[-.27,.028],[-.86,.012]];
    const hoop=([z,r])=>Array.from({length:20},(_,i)=>[r*Math.cos(i*TAU/20),-.026+r*Math.sin(i*TAU/20)+Math.max(0,-z)*.086,z]);
    const hoops=spine.map(hoop);
    for(let i=1;i<hoops.length;i++)join(plane,hoops[i-1],hoops[i],[leather,brass,blue,welt,blue,'#a36236'][i-1]);
    for(const end of [0,6])cap(plane,hoops[end],brass,0,[0,0,0]);
    const foil=(corners,normal,color)=>{
      const top=corners.map(q=>add(q,normal)),bottom=corners.map(q=>sub(q,normal)),center=mean(corners);
      cap(plane,top,color,0,center);cap(plane,bottom,color,0,center);join(plane,top,bottom,welt);
    };
    foil([[-.33,.062,-.86],[0,.062,-.73],[.33,.062,-.86],[.29,.062,-.93],[-.29,.062,-.93]],[0,.007,0],blue);
    foil([[0,.041,-.7],[0,.28,-.9],[0,.28,-1],[0,.04,-.91]],[.008,0,0],blue);
    foil([[0,.275,-.94],[0,.23,-.94],[.03,.236,-1.17]],[.003,0,0],'#fa843d');
    // Pivot and stops. The travelling rider is a bored brass spool.
    rod(plane,[0,0,-.34],[0,0,.33],.019,brass,16);
    for(const s of [-1,1]){
      rod(plane,[s*.27,.063,.022],[s*.27,.142,.022],.014,welt);
      const z=s*.31;
      for(const d of [-1,1])rod(stand,[d*.155,-.29,z],[0,0,z],.014,brass);
      rod(stand,[0,0,z-.014],[0,0,z+.014],.034,leather,16);
      box(stand,[0,-.295,z],[.39,.038,.072],leather);
    }
    box(stand,[0,-.307,0],[.19,.023,.67],'#b47442');
    rod(plane,[-.27,.134,.022],[.27,.134,.022],.009,'#cfdae0',12);
    for(let j=-2;j<=2;j++)rod(plane,[j*.11-.006,.134,.022],[j*.11+.006,.134,.022],.014,welt);
    rod(rider,[-.035,0,0],[.035,0,0],.032,brass,24);
    for(const d of [-1,1])rod(rider,[d*.025,0,0],[d*.036,0,0],.039,thread,24);
    rod(rider,[-.007,0,0],[.007,0,0],.033,leather,24);
    return {plane,stand,rider};
  }
  function winterRing(seam){
    const m=mesh(),steps=192,rng=grow(81044),brass='#d7a354',edge='#ffe3a4',patina='#653b23';
    // Turn a continuous annular section. A narrow solder joint runs through
    // both walls of the apprentice sample at a slight scarf angle.
    const profile=[[.855,-.18,'#b07d40'],[.86,-.2,edge],[.883,-.212,brass],[.945,-.212,edge],
      [.975,-.203,brass],[.992,-.18,edge],[.996,-.16,patina],[.987,-.151,'#94623d'],
      [.987,-.138,edge],[.998,-.129,brass],[1,-.077,'#d6a963'],[1,.077,brass],
      [.998,.129,edge],[.987,.138,patina],[.987,.151,'#94623d'],[.996,.16,edge],
      [.992,.18,brass],[.975,.203,edge],[.945,.212,brass],[.883,.212,edge],
      [.86,.2,'#b07d40'],[.855,.18,'#ab7539']];
    const point=(a,r,z)=>[r*Math.sin(a),r*Math.cos(a),z];
    for(let i=0;i<steps;i++){
      const a=i*TAU/steps,b=(i+1)*TAU/steps;
      for(let j=0;j<profile.length;j++){
        const [r,z,c]=profile[j],[s,t]=profile[(j+1)%profile.length];
        const at=(theta,r,h)=>point(theta+(seam?h*.28:0),r,h);
        // The winding follows the outer rail and reverses on the bore.
        const silver=seam&&(i===32||i===128);
        quad(m,at(a,r,z),at(a,s,t),at(b,s,t),at(b,r,z),shade(silver?'#d0ded8':c,.94+.08*rng()),3);
      }
    }
    // Two courses of punch marks. The inside of the solid band carries
    // the original die number, cut as two adjoining ovals.
    for(let i=0;i<24;i++){
      const a=(i+.5)*TAU/24;
      for(const s of [-1,1]){
        const col=i%2?'#774b2b':'#ffe6a9';
        tube(m,point(a,.907,.211*s),point(a,.907,.214*s),.015,.012,col,10);
      }
    }
    if(!seam)for(const side of [-1,1])for(let i=0;i<24;i++){
      const stamp=t=>point(.63+.06*Math.sin(t),.853,.064*(side+Math.cos(t)));
      tube(m,stamp(i*TAU/24),stamp((i+1)*TAU/24),.009,.009,'#462913',6);
    }
    return m;
  }
  // Spun enamelware. The impact bends both walls and the rolled lip together.
  // Wall fitting retained on the survey card. Sweep a continuous brass
  // section from the boss, around the crook and through the turned finial.
  function bunkHook(){
    const m=mesh(),rand=grow(3316),metal='#b57a36',bright='#edbd71',brown='#724129',verdigris='#54776a',ink='#402b1d';
    const rim=(z,d)=>Array.from({length:96},(_,i)=>{
      const a=i*TAU/96;
      return [(.64-d)*Math.cos(a),(.98-d)*Math.sin(a),z];
    });
    const back=rim(-.44,.05),front=rim(-.28,.053);
    let loop=back;
    for(const [z,d,tint] of [[-.432,.02,ink],[-.39,0,metal],[-.345,0,brown],[-.31,.012,metal],[-.297,.026,bright],[-.299,.042,brown],[-.28,.053,bright]]){
      const next=rim(z,d);join(m,loop,next,tint);loop=next;
    }
    cap(m,back,brown,0,[0,0,0]);cap(m,front,metal,0,[0,0,-.38]);
    const boss=(x,y,z,r,profile)=>{
      for(const [end,width,c] of profile){
        tube(m,[x,y,z],[x,y,end],r,width,c,40);z=end;r=width;
      }
    };
    for(const y of [-.76,.76]){
      boss(0,y,-.283,.112,[[-.272,.123,ink],[-.25,.113,metal],[-.236,.099,bright],[-.234,.087,brown],[-.217,.064,steel],[-.214,.051,titanium]]);
      const a=y*3.6;
      tube(m,[-.06*Math.cos(a),y-.06*Math.sin(a),-.215],[.06*Math.cos(a),y+.06*Math.sin(a),-.215],.009,.009,dark,8);
    }
    boss(0,-.205,-.282,.27,[[-.251,.258,brown],[-.229,.239,metal],[-.212,.225,bright],[-.196,.215,verdigris],[-.163,.204,bright],[-.134,.178,metal],[-.11,.154,brown]]);
    const sections=[],N=32;
    function slice(y,z,a,r,c){
      const ring=Array.from({length:N},(_,i)=>{
        const t=i*TAU/N,u=r*Math.sin(t);
        return [r*Math.cos(t),y+u*Math.cos(a),z-u*Math.sin(a)];
      });
      if(sections.length){
        const prev=sections.at(-1);
        for(let i=0;i<N;i++){
          const j=(i+1)%N;
          quad(m,prev[i],prev[j],ring[j],ring[i],shade(c,.96+.08*rand()),0,midway(mean(prev),[0,y,z]));
        }
      }
      sections.push(ring);
    }
    for(let i=0;i<=56;i++){
      const t=i/56,a=-.42+2.08*t;
      slice(-.205+.42*(Math.cos(.42)-Math.cos(a)),.05+.42*Math.sin(a),a,.139-.04*t,
        i<4?brown:i>44?bright:metal);
    }
    let y=mean(sections.at(-1))[1];
    for(const [h,r,c] of [[.03,.112,brown],[.05,.124,bright],[.07,.11,metal],[.086,.091,ink],[.10,.119,bright],[.155,.144,metal],[.202,.142,metal],[.24,.129,bright],[.27,.094,bright],[.286,.048,metal],[.29,.005,bright]])
      slice(y+h,.468,Math.PI/2,r,c);
    const {stamp,print}=inspectionType(m,rand,ink);
    stamp('47',-.115,.58,.021,ink,1,-.276);
    stamp('G',-.362,.079,.03,'#c68137',-1,.442);
    stamp('G.47',-.345,.095,.03,bright,-1,.444);
    for(const y of [-.76,.76]){
      tube(m,[0,y,-.435],[0,y,-.453],.088,.075,metal,36);
      tube(m,[0,y,-.451],[0,y,-.459],.062,.055,steel,32);
    }
    for(let i=0;i<440;i++){
      const a=rand()*TAU,r=Math.sqrt(rand());
      print(.566*r*Math.cos(a),.91*r*Math.sin(a),.005+rand()**4*.08,.002+rand()*.006,
        rand()<.28?verdigris:rand()<.5?bright:brown,1,-.278);
    }
    return m;
  }
  function havenCup(){
    const m=mesh(),rand=grow(11402);
    const blue='#264e62',rim='#b8ab91',cream='#e9dbbc',rust='#8b4227',ochre='#d68e36';
    const profile=[
      [.009,-.91,steel],[.68,-.91,steel],[.716,-.925,dark],[.73,-.95,rim],[.771,-.95,steel],[.8,-.93,rim],
      [.81,-.875,blue],[.806,-.85,cream],[.81,-.8,blue],[.813,-.77,cream],[.827,-.55,cream],
      [.85,-.2,cream],[.87,.1,cream],[.89,.4,cream],[.895,.48,blue],[.9,.55,ochre],[.903,.59,blue],
      [.91,.68,cream],[.918,.76,cream],[.921,.826,steel],[.953,.83,rim],[.962,.853,titanium],
      [.956,.888,rim],[.94,.902,cream],[.901,.902,steel],[.878,.884,rim],[.874,.85,cream],
      [.87,.76,cream],[.866,.68,cream],[.85,.45,cream],[.833,.2,cream],[.819,-.1,cream],
      [.798,-.43,cream],[.78,-.72,cream],[.769,-.799,cream],[.738,-.85,cream],[.64,-.86,cream],[.009,-.86,cream]
    ];
    const surface=(r,y,a)=>{
      const depth=Math.pow(Math.max(0,(y+.15)/1.05),2),crease=1-Math.cos(a+.58);
      const hit=depth*Math.exp(-crease*25);
      r+=.031*depth*Math.exp(-crease*6)-.247*hit;
      return [-Math.sin(a)*r,y-.111*hit,Math.cos(a)*r];
    };
    const n=96,rings=profile.map(([r,y])=>Array.from({length:n},(_,i)=>surface(r,y,TAU*i/n)));
    // Smooth the curved walls without smoothing across the folded edges.
    for(let j=0;j<rings.length-1;j++){
      const [,y,paint]=profile[j];
      const normals=rings[j].map((p,i)=>unit(cross(sub(rings[j+1][i],p),
        sub(rings[j][(i+1)%n],rings[j][(i+n-1)%n]))));
      for(let i=0;i<n;i++){
        const k=(i+1)%n,face=shade(paint,(j>=26?.7+.26*y:1)*(.97+.04*rand()));
        for(const [l,q] of [[j,i],[j+1,i],[j+1,k],[j,i],[j+1,k],[j,k]]){
          m.p.push(...rings[l][q]);m.n.push(...normals[q]);m.c.push(...face);m.e.push(0);
        }
      }
    }
    cap(m,rings[0],steel,0,[0,0,0]);cap(m,rings.at(-1),cream,0,[0,-1,0]);
    // The inventory stamp and the return mark are printed on opposite sides.
    const print=(a,y,w,h,col,offset=.005)=>{
      const at=(x,t)=>surface(.8633+t/15+offset,t,x);
      quad(m,at(a,y),at(a,y+h),at(a+w,y+h),at(a+w,y),col,.06);
    };
    const stamp=(side,rows,top,k,col)=>{
      for(let row=0;row<rows.length;row++){
        const pixels=rows[row];
        for(let x=0;x<pixels.length;x++)if(pixels[x]==='#')
          print(side+(x-pixels.length/2)*k,top-row*k,k,k,shade(col,.9+.1*rand()),.011);
      }
    };
    stamp(0,['#   # #####','#   #     #','#   #    # ','#####   #  ','#   #   #  ','#   #  #   ','#   #  #   '],.245,.065,blue);
    for(let i=-8;i<=8;i++)print(i*.058,-.32,.032,.057,blue);
    stamp(Math.PI,['#   #  ###  ### ###  ','#   # #   #  #  #  # ','#   # #   #  #  #   #','#   # #   #  #  #   #',' # #  #   #  #  #   #',' # #  #   #  #  #  # ','  #    ###  ### ###  '],.125,.044,rust);
    for(const y of [-.24,.215])for(let i=-10;i<=10;i++)print(Math.PI+i*.05,y,.05,.026,rust);
    for(let i=0;i<230;i++){
      const a=rand()*TAU,y=-.72+rand()*1.44;
      print(a,y,.004+rand()*.032,.003+rand()*.013,rand()<.2?rust:rand()<.5?'#b4a18c':'#f2ebdc',.014);
    }
    for(let i=0;i<42;i++){
      const a=-.58+(rand()-.5)*.48;
      print(a,.674+rand()*.11,rand()*.045,.01+rand()*.05,rand()<.3?rust:steel,.013);
    }
    // A pressed strap with rolled edges, secured by two pairs of rivets.
    const rail=(t,z,offset=0)=>[-.794-.56*Math.sin(t)-offset*Math.sin(t)-.032*Math.cos(t),
      -.063+(.536+offset)*Math.cos(t),z];
    for(let i=0;i<40;i++){
      const a=Math.PI*i/40,b=Math.PI*(i+1)/40;
      for(const d of [-.023,.023]){
        quad(m,rail(a,-.119,d),rail(a,.119,d),rail(b,.119,d),rail(b,-.119,d),d>0?blue:steel,0,rail((a+b)/2,0));
        tube(m,rail(a,d*5),rail(b,d*5),.026,.026,rim,8);
      }
    }
    for(const sign of [-1,1]){
      const x=-.87-.033*sign,y=-.063+.536*sign;
      box(m,[x,y,0],[.09,.22,.32],blue);
      for(const z of [-.082,.082])tube(m,[x-.044,y+.056*sign,z],[x-.062,y+.056*sign,z],.033,.022,rim,12);
    }
    return m;
  }
  function passageBadge(outside,tint){
    const m=mesh(),gold='#d69a54',rim='#796042',paint='#204857',cream='#fbe1ac';
    const rand=grow(4719),{print,stamp}=inspectionType(m,rand,cream);
    // Stamped case, rubber gasket, two enameled face plates. Face +Z
    // points toward the notebook camera. The sprung clip folds to -Z.
    function shell(x,y,w,h,z0,z1,r,bevel,c){
      const outline=(z,inset)=>{
        const loop=[];
        for(let i=0;i<4;i++)for(let j=0;j<=8;j++){
          const a=(i+j/8)*Math.PI/2;
          loop.push([x+(i===0||i===3?1:-1)*(w/2-r)+(r-inset)*Math.cos(a),
            y+(i<2?1:-1)*(h/2-r)+(r-inset)*Math.sin(a),z]);
        }
        return loop;
      };
      const a=outline(z0,bevel),b=outline(z0+bevel,0),d=outline(z1-bevel,0),e=outline(z1,bevel);
      join(m,a,b,shade(c,.74));join(m,b,d,c);join(m,d,e,shade(c,1.23));
      for(const loop of [a,e])cap(m,loop,c,0,[x,y,(z0+z1)/2]);
    }
    shell(.27,0,3.58,2.24,-.155,.155,.26,.042,rim);
    shell(.27,0,3.61,2.26,-.048,.05,.26,.018,dark);
    for(const side of [-1,1]){
      shell(.27,0,3.44,2.10,side>0?.15:-.201,side>0?.201:-.15,.22,.018,paint);
      for(const x of [-1.23,1.77])for(const y of [-.81,.81]){
        const pin=(a,b,r,c)=>tube(m,[x,y,side*a],[x,y,side*b],r,r,c,20);
        pin(.2,.214,.107,dark);pin(.214,.236,.08,gold);
        const dy=rand()*.09-.045;
        tube(m,[x-.058,y-dy,.236*side],[x+.058,y+dy,.236*side],.012,.012,dark,6);
      }
      for(let i=0;i<80;i++){
        const x=(rand()-.5)*3.03-.27*side,y=(rand()-.5)*1.93;
        print(x,y,.01+rand()*.046,.009,rand()>.4?'#9e8962':'#0c2532',side,.203);
      }
    }
    // Inspection number and machine-readable strip along the front edge.
    const face=(x,y,w,h,c)=>print(x,y,w,h,c,1,.207);
    face(-.27,.76,2.53,.39,dark);
    for(let i=0;i<37;i++)face(-.39+.028*i,.76,.009+.016*rand(),.27,cream);
    for(let i=0;i<12;i++)face(-1.48+.22*i,-.81,.132,.085,i<8?'#eed78a':'#d86039');
    for(let i=0;i<41;i++)face(-1.47+.06*i,-.62,.013,i%5?.10:.18,cream);
    stamp('VEIL',-1.47,.89,.038,cream,1,.213);
    stamp('47',-1.47,.24,.071,cream,1,.214);
    // A sample darkens in discrete bands while the pilot crosses the Veil.
    shell(-.31,.014,1.91,.89,.2,.268,.125,.021,gold);
    shell(-.31,.014,1.8,.79,.267,.299,.09,.012,dark);
    const stock=shade('#f7e4ad',1-.114*tint);
    for(let i=0;i<44;i++)print(-.522+.0387*i,.012,.039,.646,shade(stock,.89+rand()*.18),1,.302);
    for(let i=0;i<85;i++)print(-.49+rand()*1.62,rand()*.57-.28,.006+rand()*.035,.007,shade(stock,rand()*.86),1,.304);
    print(.316,.294,1.65,.029,'#b5ad8e',1,.306);
    // A reference ladder survives even when the film is fully exposed.
    print(-.29,.02,1.24,.77,dark,-1,.211);
    for(let i=0;i<8;i++)print(-.78+i*.14,.21,.119,.23,shade('#f7e4ad',1-i*.12),-1,.218);
    stamp('S.OREL',-.82,-.036,.031,cream,-1,.218);
    for(let i=0;i<23;i++)print(-.92+i*.106,-.83,.027,.106,shade(gold,.66+rand()*.32),-1,.213);
    // Closed wire spring and a fluted thumb rest on the rear face.
    for(const y of [-.51,.51]){
      const path=[[1.58,y,-.20],[1.58,y,-.35],[1.43,y,-.47],[-.34,y,-.36],[-.8,y,-.25],[-1.04,y,-.35]];
      for(let i=1;i<path.length;i++)tube(m,path[i-1],path[i],.061,.061,titanium,12);
    }
    for(const x of [-1.04,1.58])tube(m,[x,-.51,-.35],[x,.51,-.35],.067,.067,steel,14);
    shell(.92,0,.84,1.18,-.51,-.391,.095,.029,rim);
    for(let i=0;i<7;i++)tube(m,[.62+i*.1,-.49,-.52],[.62+i*.1,.49,-.52],.034,.034,gold,9);
    for(const sign of [-1,1]){
      const hinge=sign*.51;
      tube(m,[1.56,hinge-.1,-.35],[1.56,hinge+.1,-.35],.115,.115,gold,16);
      box(m,[1.56,hinge,-.25],[.22,.18,.16],rim);
      const coil=i=>[1.58+.093*Math.cos(i*TAU/10),sign*(.39-.008*i),-.35+.093*Math.sin(i*TAU/10)];
      for(let j=0;j<28;j++)tube(m,coil(j),coil(j+1),.033,.033,shade(titanium,.86+.14*Math.cos(j)),7);
    }
    // Actual punched holes through the projecting ear. Partition the tab
    // at the centre when two rail pins were used so both bores stay open.
    const count=outside?2:1;
    for(let k=0;k<count;k++){
      const cy=outside?(k-.5)*.62:0,half=.62/count;
      const loop=(z,r)=>Array.from({length:48},(_,j)=>{
        const a=TAU*j/48,u=Math.cos(a),v=Math.sin(a);
        const span=r||Math.min(.37/Math.abs(u),half/Math.abs(v));
        return [-1.85+u*span,cy+v*span,z];
      });
      const near=loop(.056,0),far=loop(-.056,0);
      join(m,near,far,rim);
      for(const side of [-1,1]){
        const lip=loop(.056*side,.213),bore=loop(.081*side,.137),edge=side>0?near:far;
        for(let j=0;j<48;j++){
          const n=(j+1)%48,inside=[-1.85,cy,0];
          quad(m,lip[j],lip[n],edge[n],edge[j],gold,0,inside);
          quad(m,bore[j],bore[n],lip[n],lip[j],cream,0,inside);
        }
      }
      recess(m,loop(.081,.137),loop(-.081,.137),rim);
    }
    return m;
  }
  function heronSlip(roll){
    const m=mesh(),ink='#1a3344',red='#a53524',rand=grow(548);
    const {print,stamp}=inspectionType(m,rand,ink);
    // Three leaves still crimped along one edge. The copy was torn out
    // against the serrated bar of a freight scale in the bridge office.
    const leaf=(z,dx,dy,paper)=>{
      const edge=[[-2.14,-1.06],[1.85,-1.06],[2.1,-.81],[2.1,1.04]];
      for(let j=0;j<69;j++)edge.push([2.04-.061*j,1.04+(j%2?.043:0)+rand()*.018]);
      edge.push([-2.14,1.045]);
      const rim=t=>edge.map(([x,y])=>[x+dx,y+dy,z+t]);
      const a=rim(-.008),b=rim(.008);
      join(m,a,b,shade(paper,.6));
      for(const face of [a,b])for(let i=0;i<face.length;i++)
        tri(m,[0,0,face[0][2]],face[i],face[(i+1)%face.length],paper,.14,[0,0,z]);
    };
    leaf(-.018,.05,.027,'#b0c4bc');leaf(0,-.034,-.025,'#345475');leaf(.018,0,0,'#efd8ab');
    for(const side of [-1,1]){
      for(let i=0;i<21;i++)print(-side*1.81,-.97+i*.095,.015,.054,'#826c50',side);
      for(let j=0;j<58;j++)print((rand()-.5)*3.5,(rand()-.5)*1.85,.007+rand()*.024,.009,side>0?'#bc9e71':'#92aaa0',side,.029);
    }
    for(const y of [-.64,.64]){
      const staple=[[-1.97,y-.13,.046],[-1.97,y+.13,.046],[-1.97,y+.13,-.05],[-1.97,y+.025,-.05]];
      for(let i=1;i<staple.length;i++)tube(m,staple[i-1],staple[i],.022,.022,steel,8);
      tube(m,staple[0],[-1.97,y-.13,-.05],.022,.022,steel,8);
      tube(m,[-1.97,y-.13,-.05],[-1.97,y-.019,-.05],.022,.022,titanium,8);
    }
    print(.13,.72,3.61,.42,ink);
    stamp('QL',-1.52,.87,.047,'#e8d4a8');
    for(let i=0;i<38;i++)print(-.67+i*.065,.72,.015+.035*rand(),.28,'#e5cc98',1,.04);
    // From the crew's side of the ticket, +X reads left. The witness
    // signed on the left of the red inspection mark in the open case.
    const triangle=[[-1.52,-.53,.047],[-.98,.33,.047],[-.44,-.53,.047]];
    for(let i=0;i<3;i++)tube(m,triangle[i],triangle[(i+1)%3],.039,.039,red,8);
    print(.98,-.23,.18,.18,red);
    for(const y of [.23,.04,-.15,-.54])print(-.82,y,2.07,.013,'#937b5a');
    for(let i=0;i<22;i++)print(-1.54+i*.148,-.81,.073,.076,ink);
    const hand=roll?[[0,0],[.19,.59],[.31,.03],[.09,.2],[.55,.23],[.49,.06],[.78,.61],[.57,.28],[.93,.5],[.56,.27],[.88,.04],[1.02,.19]]:
      [[0,0],[.16,.54],[.21,.23],[.48,.56],[.35,.01],[.68,.33],[.53,.09],[.75,.04],[.85,.42],[.67,.43],[1.12,.48],[.94,.43],[.84,-.03],[1.18,.21]];
    for(let i=1;i<hand.length;i++){
      const point=([x,y])=>[1.63-x*1.47,y-.47,.05];
      tube(m,point(hand[i-1]),point(hand[i]),.018,.014,'#213667',6);
    }
    for(const y of [.84,.27,-.3,-.87])print(-.11,y,3.43,.015,ink,-1);
    for(const y of [.55,-.02,-.59])for(let j=0;j<4;j++)print(-1.63+j*.105,y,.051,.21,red,-1);
    stamp('18.6',-.93,.73,.054,ink,-1);stamp('KG',.75,.73,.054,ink,-1);
    stamp('05:48',-.93,.16,.054,ink,-1);stamp('A47',-.93,-.41,.054,red,-1);
    return m;
  }
  function nightGatePass(){
    const m=mesh(),rand=grow(612),ink='#223736',rust='#9e3926',jade='#15544e',stock='#e0c496';
    const outline=[];
    for(const [x,y,start] of [[2.07,1.16,0],[-2.07,1.16,1],[-2.07,-1.16,2],[2.07,-1.16,3]]){
      for(let j=0;j<=6;j++){
        const a=(start+j/6)*TAU/4;
        outline.push([x+.13*Math.cos(a),y+.13*Math.sin(a)]);
      }
    }
    const eye=[1.86,.94],rays=[];
    for(const [i,a] of outline.entries()){
      const b=outline[(i+1)%outline.length],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.056);
      for(let j=0;j<n;j++){
        const x=a[0]+(b[0]-a[0])*j/n,y=a[1]+(b[1]-a[1])*j/n;
        rays.push({x,y,dir:unit([x-eye[0],y-eye[1],0])});
      }
    }
    const contour=(r,z)=>rays.map(({x,y,dir})=>r?[eye[0]+r*dir[0],eye[1]+r*dir[1],z]:[x,y,z]);
    join(m,contour(0,-.026),contour(0,.026),'#765838');
    recess(m,contour(.097,-.041),contour(.097,.041),'#593a23');
    for(const side of [-1,1]){
      const band=(a,b,col)=>{
        for(let i=0;i<a.length;i++){
          const j=(i+1)%a.length;
          quad(m,a[i],a[j],b[j],b[i],col,.12,[0,0,-side*3]);
        }
      };
      const at=(r,z)=>contour(r,side*z);
      band(at(0,.026),at(.212,.026),side>0?stock:'#cfb78d');
      band(at(.212,.026),at(.177,.029),'#906541');
      band(at(.177,.029),at(.16,.05),'#8c5926');
      band(at(.16,.05),at(.117,.055),'#e7b461');
      band(at(.117,.055),at(.097,.041),'#ffdd98');
    }
    const {print,stamp}=inspectionType(m,rand,ink);
    print(.31,.94,3.52,.45,jade);
    for(let i=0;i<26;i++)print(-1.29+.054*i,.94,.031,.21,'#acc3a1',1,.038);
    for(const x of [.87,1.48])print(x,.94,.51,.13,'#ffce83',1,.038);
    stamp('ONDA',-1.38,.49,.095,ink);
    for(let j=0;j<38;j++)print(1.08+.024*j,.19,.006+.016*rand(),.52);
    for(const y of [-.27,-.38,-.94])print(0,y,4.06,.014,jade);
    print(-.94,-.665,.016,.56);
    print(.5,-.665,.016,.56);
    stamp('OUT',-1.85,-.51,.049,rust);
    stamp('06:12',-.77,-.5,.043,rust);
    for(let j=0;j<17;j++)print(.67+j*.074,-.67,.033,.034,'#846a50');
    for(let i=0;i<40;i++)print(-1.98+i*.101,-1.095,.027,i%5?.052:.132);
    // Sumi's looping ink, six separate strokes of graphite and an erasure.
    for(const y of [-.85,-.35,.15,.65])print(-.26,y,3.52,.012,'#957c59',-1);
    print(-1.69,-.1,.024,2.05,rust,-1);
    const pen=(p,q,col,r=.015)=>tube(m,[...p,-.04],[...q,-.04],r,r*.87,col,6);
    const hand=[[-.76,.81],[-.89,.95],[-1.22,.99],[-1.45,.89],[-1.18,.79],[-.93,.68],[-1.22,.59],[-1.45,.68],[-.82,.74],[-.61,.88],[-.68,.67],[-.39,.87],[-.47,.66],[-.24,.69],[.02,.96],[-.12,.65],[.27,.92],[.11,.67],[.46,.72],[1.19,.79]];
    for(let i=1;i<hand.length;i++)pen(hand[i-1],hand[i],'#223753');
    for(let i=0;i<31;i++){
      const x=-1.57+2.65*rand(),y=-.82+.28*rand();
      pen([x,y],[x+.06+rand()*.12,y+.03*rand()],'#b59e78',.005);
    }
    for(const x of [-1.32,-1.11,-.87,-.66,-.44,.25]){
      pen([x,-.37+.05*rand()],[x+.065+.07*rand(),.07+.09*rand()],'#3e3b36',.021);
    }
    pen([-.01,-.08],[.026,.097],'#978161',.006);
    return m;
  }
  function vossDocket(tallied=false){
    const m=mesh(),rand=grow(4716);
    m.surfaceAtlas='paper/voss';
    // Trace the surviving page in print pixels. Split the grid at the folds
    // and drive both imprints, the charred edge and the staple from it.
    const right=[[83,1213],[92,1304],[115,1315],[125,1298],[140,1298],[163,1331],
      [187,1338],[225,1368],[253,1371],[272,1415],[277,1529],[301,1544],
      [331,1546],[420,1540],[489,1547],[615,1543],[732,1548],[802,1546],[833,1537],[857,1510]];
    const left=[100,96,93,91,90,94,91,97,93,94,96,91,86,81,80,87,83,78,84,94];
    const crease=(x,y)=>.019*Math.abs(x)+.012*Math.abs(y)+.028*Math.exp(-Math.abs(x)*23)
      +.048*Math.max(0,Math.abs(x)+Math.abs(y)-2.83)**2;
    const point=(x,y,z)=>[x,y,z+crease(x,y)];
    const sheet=(row,column,z)=>{
      const [v,edge]=right[row],u=[left[row],144,328,480,660,810,832,855,1030,1170,edge][column];
      const top=[6,1,-2,0,-2,0,2,0,1,0,0][column];
      const bottom=[-5,6,2,-4,-11,-27,-29,-25,-4,1,0][column];
      const y=v+top*Math.max(0,1-(v-83)/50)+bottom*Math.max(0,1-(857-v)/105);
      return point((816-u)*4.4/1464,(470-y)*2.58/774,z);
    };
    const front=.025,back=-.047;
    for(let j=1;j<right.length;j++)for(let i=1;i<=10;i++){
      const cell=z=>[sheet(j-1,i-1,z),sheet(j-1,i,z),sheet(j,i,z),sheet(j,i-1,z)];
      const f=cell(front),b=cell(back),start=m.p.length;
      quad(m,...f,'#afc6ce',.18);
      mapSurfaceTriangles(m,start,m.p.length,(x,y)=>[(816-x*1464/4.4)/1638,(470-y*774/2.58)/1920]);
      quad(m,b[3],b[2],b[1],b[0],'#d4ac79',.12);
      mapSurfaceTriangles(m,start+18,m.p.length,(x,y)=>[(818+x*1452/4.4)/1638,.5+(470-y*774/2.58)/1920]);
      for(const k of [0,1,2,3]){
        if(![j===1,i===10,j===right.length-1,i===1][k])continue;
        const next=(k+1)%4;
        quad(m,f[k],b[k],b[next],f[next],k===1&&j<=12?'#382219':'#806446');
      }
    }
    // Bend the staple over the same holes as the printed registration strip.
    for(const y of [.84,1.15])tube(m,point(2.079,y,-.053),point(2.079,y,.042),.022,.022,steel,8);
    tube(m,point(2.079,.84,.043),point(2.079,1.15,.043),.024,.024,'#bd9653',8);
    for(const y of [.84,1.15])tube(m,point(2.079,y,-.053),point(2.079,y===.84?.95:1.04,-.053),.016,.016,titanium,8);
    const onPaper=m.p.length;
    // Uneven ink from two separate hand stamps. Keep the grain independent
    // of the seed for the burn, signatures and pencil marks.
    const stamp=grow(8341);
    for(const x of [-.4,.4]){
      const twist=x<0?-.16:.08;
      const point=(u,v)=>[x+u*Math.cos(twist)-v*Math.sin(twist),u*Math.sin(twist)+v*Math.cos(twist),-.054];
      const mark=(a,b,r=.012)=>tube(m,point(...a),point(...b),r,r,shade('#94352d',.78+.56*stamp()),6);
      for(let i=0;i<48;i++){
        const a=i*TAU/48,b=(i+1)*TAU/48,rad=(r,t=a)=>[r*Math.cos(t),r*Math.sin(t)];
        if(stamp()>.046)mark(rad(.29),rad(.29,b),.014);
        mark(rad(.194),rad(.194,b),.007);
        if(i%3!==0)mark(rad(.221),rad(.246+.021*stamp()),.009);
      }
      if(x<0){
        for(const y of [-.06,.015,.09]){
          mark([-.116,y],[0,y-.055],.019);mark([0,y-.055],[.116,y],.019);
        }
      }else{
        for(let i=0;i<4;i++){
          const a=i*TAU/4,arm=r=>[Math.cos(a)*r,Math.sin(a)*r];
          mark(arm(.035),arm(.14),.022);
        }
      }
    }
    // Nell counts the trench crew first, then the last pair off the lamps.
    if(tallied){
      const pencil=(x,y,u,v)=>tube(m,[x,y,-.058],[u,v,-.058],.018,.016,'#264066',6);
      for(const x of [-1.12,-.93,-.74,-.55,-.20,.62,.85]){
        pencil(x,-.61+.05*rand(),x+.03+.07*rand(),-.96-.05*rand());
      }
      pencil(-1.21,-.94,-.37,-.63);
    }
    // Two different hands, one below the other. Kade recognises the
    // lower signature on the flight from Glass Anchor to the survey site.
    const sign=(base,ink,points)=>{
      const pen=([x,y])=>[x-.55,base+y+.045*x,-.058];
      for(let i=1;i<points.length;i++)tube(m,pen(points[i-1]),pen(points[i]),.014,.012,ink,6);
    };
    sign(.61,'#39302e',[[-.12,.20],[.02,.30],[.12,-.02],[.44,.27],[.32,.04],[.40,-.01],[.51,.06],[.47,.14],[.37,.11],[.43,.05],[.69,.15],[.62,.09],[.71,.01],[.59,0],[.92,.16],[.86,.08],[.97,.02],[.79,0],[1.7,.08]]);
    sign(.26,'#253e62',[[.08,-.02],[.35,.07],[.44,.26],[.29,.32],[.09,.24],[-.02,.05],[.07,-.01],[.23,.06],[.63,-.06],[.88,-.04]]);
    sign(.26,'#253e62',[[.46,.07],[.57,.17],[.50,.05],[.54,.01],[.70,.15],[.65,.01],[.88,.16],[.83,.01],[.96,.08],[1.17,.34],[1.08,.31],[.98,.02],[1.13,.07],[1.39,.34],[1.31,.30],[1.18,.04],[1.26,0],[1.73,.09]]);
    sign(.26,'#253e62',[[.90,.23],[.93,.26]]);
    for(let i=onPaper;i<m.p.length;i+=3)m.p[i+2]+=crease(m.p[i],m.p[i+1]);
    return m;
  }

  function platform(fixedGuns=true){
    const m=mesh(),plate='#909c9f',stripe='#cf6f3d';
    // Fixed armored base and rotating weapon cradle; the turret points along +Z.
    disc(m,-.76,-.52,.28,.70,steel,8);disc(m,-.52,-.34,.70,1.03,dark,8);
    disc(m,-.34,-.09,1.04,1.04,plate,8);disc(m,-.09,.03,1.04,.86,steel,8);
    disc(m,.03,.17,.66,.66,dark,16);ring(m,.64,.026,.10,32,'#cf9461',.5);
    disc(m,.17,.29,.69,.73,plate,8);disc(m,.29,.61,.73,.55,steel,8);
    disc(m,.61,.68,.55,.43,plate,8);
    for(let i=0;i<8;i++){
      const a=i*TAU/8+Math.PI/8;
      const q=radial(a,.97,-.21);box(m,q,[.37,.14,.085],dark,0,Math.PI/2-a);
      const f=radial(a,1.02,-.21);box(m,f,[.23,.038,.016],i%2?amber:ice,.83,Math.PI/2-a);
    }
    for(let i=0;i<3;i++){
      const a=TAU*i/3-.4, root=radial(a,.72,-.28),tip=radial(a,1.52,-.57),sole=radial(a,1.54,-.76);
      tube(m,root,tip,.19,.14,steel,6);tube(m,radial(a,.61,-.49),radial(a,1.36,-.61),.069,.055,titanium,6);
      tube(m,tip,sole,.16,.22,plate,6);tube(m,sole,add(sole,[0,-.052,0]),.21,.19,dark,6);
      tube(m,add(sole,[0,-.06,0]),add(sole,[0,-.064,0]),.115,.115,ice,6,.89);
    }
    if(fixedGuns)for(const s of [-1,1]){
      box(m,[s*.32,.64,-.20],[.36,.25,.78],plate);box(m,[s*.32,.765,-.32],[.31,.055,.34],steel);
      for(let j=0;j<4;j++)box(m,[s*.32,.799,-.48+j*.083],[.23,.022,.035],dark);
      tube(m,[s*.58,.55,.10],[s*.63,.55,.10],.23,.20,charcoal,10);
      tube(m,[s*.634,.55,.10],[s*.646,.55,.10],.131,.13,stripe,10);
      const mount=[s*.33,.60,.14],breech=[s*.33,.60,.52],muzzle=[s*.33,.66,1.89];
      tube(m,mount,breech,.181,.172,dark,8);tube(m,breech,muzzle,.12,.082,titanium,8);
      for(const z of [.56,.67,.78,.89])tube(m,[s*.33,.604+(z-.56)*.043,z],[s*.33,.607+(z-.56)*.043,z+.063],.15,.144,steel,8);
      tube(m,[s*.33,.644,1.49],[s*.33,.66,1.85],.10,.138,dark,8);
      tube(m,[s*.33,.66,1.85],[s*.33,.663,1.92],.138,.125,titanium,8);
      tube(m,[s*.33,.663,1.921],[s*.33,.663,1.928],.078,.079,'#1c252b',8);
      tube(m,[s*.33,.663,1.929],[s*.33,.663,1.932],.029,.029,amber,8,.78);
    }
    box(m,[0,.77,-.49],[.22,.24,.27],dark);box(m,[0,.78,-.346],[.12,.059,.015],'#f74d46',.95);
    tube(m,[-.53,.58,-.47],[-.53,.95,-.47],.028,.013,titanium,6);return m;
  }
  function arch(part='all'){
    let m=mesh();
    const surveyed=part!=='all',random=grow(5519),N=surveyed?86:34,S=surveyed?34:11,cliffs=[],centers=[],stone=['#786f68','#8c847b','#8d8274','#7c7369','#696764','#9b8b77'];
    for(let i=0;i<=N;i++){
      const f=i/N, a=-.54+(Math.PI+1.08)*f;
      const ry=1.43+.13*Math.sin(3*a+.6),x=(1.54+.13*Math.cos(4*a))*Math.cos(a),y=ry*Math.sin(a)-.19,z=.13*Math.sin(2*a-.65);
      const center=[x,y,z],ring=[],root=i===0||i===N?.36:i===1||i===N-1?.72:1,w=root*(.30+.13*Math.pow(Math.cos(a),2)+.09*Math.sin(a*4-.5));
      for(let j=0;j<S;j++){
        const phi=TAU*(j+(i%2)*.16)/S;
        if(surveyed){
          const folded=1+.11*Math.sin(phi*3+a*6)+.075*Math.cos(phi*7-a*8)+.045*Math.sin(13*phi+19*a);
          const vein=.018*Math.sin(phi*16+4*Math.sin(a*7));
          ring.push([x+Math.cos(phi)*Math.cos(a)*(w*folded+vein),y+Math.cos(phi)*Math.sin(a)*(w*folded+vein),z+Math.sin(phi)*w*1.26*folded]);
          continue;
        }
        const noise=.84+random()*.33;
        ring.push([x+Math.cos(phi)*Math.cos(a)*w*noise+.04*(random()-.5),y+Math.cos(phi)*Math.sin(a)*w*noise+.06*(random()-.5),z+Math.sin(phi)*w*(1.20+random()*.18)]);
      }centers.push(center);cliffs.push(ring);
    }
    for(let i=0;i<N;i++){
      const A=cliffs[i],B=cliffs[i+1],center=midway(centers[i],centers[i+1]);
      for(let j=0;j<S;j++){
        const k=(j+1)%S,lithology=stone[(Math.floor(j*.55)+Math.floor(i/6))%stone.length];
        tri(m,A[j],A[k],B[k],shade(lithology,.89+random()*.18),0,center);
        tri(m,A[j],B[k],B[j],shade(lithology,.89+random()*.19),0,center);
      }
    }
    cap(m,cliffs[0],stone[1],0,centers[1]);cap(m,cliffs[N],stone[2],0,centers[N-1]);
    if(surveyed){
      const normals=new Map(),keys=[];
      for(let j=0;j<m.p.length;j+=3){
        const key=m.p.slice(j,j+3).join(',');keys.push(key);
        normals.set(key,add(normals.get(key)||[0,0,0],m.n.slice(j,j+3)));
      }
      for(let i=0;i<keys.length;i++){
        const j=i*3,[x,y,z]=m.p.slice(j,j+3),n=unit(add(unit(normals.get(keys[i])),scale(m.n.slice(j,j+3),.18)));
        const fault=1.7*Math.sin(z*10+x*4)+1.3*Math.sin(y*7-z*4);
        const bedding=Math.sin(19*y+6*z+2*Math.sin(x*4)+fault),grain=Math.sin(43*y-15*x+8*Math.sin(z*6));
        const tone=shade([.55+.04*fault,.56,.56-.033*fault],.83+.11*bedding+.085*grain+.16*Math.max(0,grain)**8);
        for(let k=0;k<3;k++){m.n[j+k]=n[k];m.c[j+k]=tone[k];m.p[j+k]*=115}
      }
      if(part==='geology'){
        m.materialScale=.43;m.canvasTileScale=.0103;
        return m;
      }
      m=mesh();m.materialScale=1.8;
    }
    // Splintered cliff faces and two chipped rock teeth at the edges of the opening.
    for(let i=0;i<(surveyed?0:26);i++){
      const index=2+Math.floor(random()*(N-4)),j=Math.floor(random()*S),pos=cliffs[index][j];
      const outward=unit(sub(pos,centers[index]));const len=.11+random()*.15;
      tube(m,sub(pos,scale(outward,.10)),add(pos,scale(outward,len)),.10+random()*.10,.022,stone[i%stone.length],4,0,.17*i);
    }
    for(const index of surveyed?[]:[0,N]){
      const tip=centers[index],s=index===0?1:-1;
      tube(m,add(tip,[0,.05,0]),add(tip,[-s*.12,-.40,.12]),.13,.019,stone[1],5);
    }
    const wall='#74858a',tiles='#364a58',red='#9a503c',roofEdge='#bcc0af';
    function tower(x,y,z,k,floors){
      box(m,[x,y-.10*k,z],[.48*k,.25*k,.45*k],tiles);
      for(let f=0;f<floors;f++){
        const s=k*(1-f*.13),cy=y+f*.28*k;
        box(m,[x,cy+.09*k,z],[.35*s,.20*k,.33*s],wall);
        for(const side of [-1,1]){
          for(let w=-1;w<=1;w++){
            box(m,[x+w*.088*s,cy+.125*k,z+side*.167*s],[.050*s,.046*k,.008*k],amber,.73);
            box(m,[x+side*.177*s,cy+.125*k,z+w*.078*s],[.008*k,.045*k,.04*s],amber,.65);
          }
        }
        const b=cy+.18*k, e=.27*s;
        const low=[[-e,-e],[e,-e],[e,e],[-e,e]].map(([dx,dz])=>[x+dx,b,z+dz]);
        const ridge=[[-e*.61,-e*.55],[e*.61,-e*.55],[e*.61,e*.55],[-e*.61,e*.55]].map(([dx,dz])=>[x+dx,b+.12*k,z+dz]);
        join(m,low,ridge,tiles);cap(m,ridge,wall,0,[x,b,z]);
        for(let j=0;j<4;j++)tube(m,low[j],low[(j+1)%4],.016*k,.016*k,roofEdge,4);
        if(surveyed){
          // A sheltered walk runs below each overhanging roof. Alternate
          // open and screened bays rather than a single emissive strip.
          for(const [dy,width,depth,paint] of [[.012,.465,.428,dark],[.025,.457,.425,'#aa7851'],[.166,.406,.388,'#523533']])
            box(m,[x,cy+dy*k,z],[width*s,.013*k,depth*s],paint);
          for(const side of [-1,1]){
            for(let j=-3;j<=3;j++){
              const u=j*.048*s;
              box(m,[x+u,cy+.05*k,z+side*.205*s],[.006*s,.052*k,.006*s],red);
              box(m,[x+side*.214*s,cy+.05*k,z+u],[.006*s,.052*k,.006*s],red);
              if(j%2===0){
                box(m,[x+side*.185*s,cy+.099*k,z+u],[.012*s,.147*k,.011*s],red);
                box(m,[x+u,cy+.152*k,z+side*.188*s],[.014*s,.024*k,.014*s],amber,.76);
              }
            }
            box(m,[x,cy+.072*k,z+side*.205*s],[.452*s,.008*k,.009*s],titanium);
            box(m,[x+side*.214*s,cy+.072*k,z],[.009*s,.008*k,.412*s],titanium);
            for(let j=-5;j<=5;j++){
              const zTile=j*e/5,rise=.022*k*(Math.abs(j)/5)**2;
              tube(m,[x+side*e,b+rise,z+zTile],[x+side*e*.61,b+.12*k,z+zTile*.55],.009*k,.007*k,tiles,6);
              tube(m,[x+zTile,b+rise,z+side*e],[x+zTile*.61,b+.12*k,z+side*e*.55],.009*k,.007*k,tiles,6);
            }
            for(const dx of [-.16,0,.16])tube(m,[x+dx*s,cy+.015*k,z+side*.179*s],[x+dx*s,cy+.18*k,z+side*.179*s],.008*k,.008*k,red,8);
            tube(m,[x-.18*s,cy+.07*k,z+side*.182*s],[x+.18*s,cy+.07*k,z+side*.182*s],.007*k,.007*k,roofEdge,6);
          }
        }
      }
      const peak=y+floors*.28*k;tube(m,[x,peak,z],[x,peak+.22*k,z],.021*k,.009*k,red,6);
    }
    box(m,[0,1.22,.01],[1.05,.23,.65],tiles);box(m,[0,1.345,.01],[1.10,.053,.68],roofEdge);
    tower(-.10,1.37,.01,1.03,3);
    if(surveyed){
      for(const side of [-1,1]){
        const x=.64*side;
        box(m,[x,1.19,.11],[.36,.32,.46],tiles);
        box(m,[x,1.35,.11],[.39,.042,.49],'#b68456');
        tower(x,1.39,.11,side>0?.69:.58,2);
      }
      for(const s of [-1,1]){
        box(m,[0,1.264,s*.326+.01],[1.09,.071,.018],dark);
        for(let i=-9;i<=9;i++){
          const x=i*.056;
          box(m,[x,1.27,s*.337+.01],[.042,.033,.008],i%5?amber:'#7fabbb',i%4?.69:.14);
          box(m,[x-.025,1.25,s*.351+.01],[.009,.17,.021],red);
        }
        box(m,[0,1.307,s*.35+.01],[1.13,.012,.042],steel);
      }
    }else{
      tower(.56,1.24,.04,.63,2);tower(-.66,1.13,-.05,.58,2);
    }
    for(const s of [-1,1]){
      const path=[[.53,1.27],[.84,1.08],[1.10,.92],[1.34,.55],[1.48,.16],[1.55,-.16]];
      const z=s>0?.34:.28;
      for(let i=0;i<path.length;i++){
        const [x,y]=path[i],p=[s*x,y,z];
        box(m,p,[.21,.21,.30],wall);box(m,add(p,[0,.10,0]),[.24,.034,.34],tiles);
        if(surveyed){
          const enamel=i%3===1?'#91623e':'#704236';
          box(m,add(p,[0,-.091,.018]),[.245,.031,.342],enamel);
          box(m,add(p,[0,.014,.153]),[.185,.089,.018],dark);
          for(let bay=-2;bay<=2;bay++){
            box(m,add(p,[bay*.034,.02,.165]),[.025,.044,.012],amber,(i+bay)%4?.78:.15);
            box(m,add(p,[bay*.034,-.053,.192]),[.006,.056,.006],steel);
          }
          box(m,add(p,[0,-.08,.185]),[.21,.009,.062],titanium);
          box(m,add(p,[0,-.026,.192]),[.207,.006,.007],enamel);
          for(const dx of [-.095,.095])box(m,add(p,[dx,0,.169]),[.013,.19,.022],enamel);
        }else box(m,add(p,[0,.012,.154]),[.122,.036,.012],amber,.79);
        if(i<path.length-1){
          const [xx,yy]=path[i+1];const q=[s*xx,yy,z];
          tube(m,p,q,.083,.081,steel,6);tube(m,add(p,[0,.081,.088]),add(q,[0,.079,.088]),.024,.024,red,6);
        }
      }
      tower(s*1.22,.80,.04,.54,1);
    }if(surveyed)m.p=m.p.map(n=>n*115);return m;
  }
  function cedarGenerator(){
    const m=mesh(),ceramic='#c4c3b2',copper='#af7852',shell='#746f69',blue='#7bade4';
    disc(m,-6,-1,14.3,15.1,shell,28);disc(m,-1,2.2,15,11.8,titanium,28);
    disc(m,2.2,4.3,11.7,9.2,dark,24);
    for(let i=0;i<8;i++){
      const a=i*TAU/8;
      tube(m,radial(a,13,1),radial(a,9,9.5),1.2,.8,titanium,8);
      tube(m,radial(a,9,9.5),radial(a,5.4,11),.85,.67,copper,8);
      tube(m,radial(a,5.4,11),radial(a,4.2,2),.62,.75,copper,8);
      box(m,radial(a,12.2,2.5),[1.4,.6,1.4],blue,.72);
    }
    tube(m,[0,2,0],[0,22,0],4.2,2.2,ceramic,20);
    for(let i=0;i<9;i++)ring(m,4.7-i*.19,i%2?.48:.70,4+i*1.9,24,i%2?blue:copper,i%2?.76:.03);
    disc(m,21,23.5,3.1,1.7,titanium,20);return m;
  }
  function cedarFoundation(){
    const m=mesh(),sides=132,levels=46,bore=archBoreRadius,rings=[];
    m.materialScale=.30;m.canvasTileScale=.0072;
    const point=(x,y,z)=>[x,y-archStoneMid,z];
    // Fractures continue around the shoulder and onto the upper shelf.
    // Sample in local metres so the seam closes at the last longitude.
    function scar(x,y,z){
      const shear=Math.sin(.039*x+.012*z)+.6*Math.cos(.027*z-.035*y);
      const bed=Math.sin(.106*y-.016*x+.033*z+shear);
      const split=Math.cos(.064*x+.053*z+.014*y+.83*shear);
      const chips=Math.sin(.131*x-.083*z+.12*y)*Math.cos(.18*z+.056*x);
      return 5.6*Math.tanh(3*bed)-8*Math.max(0,split)**9+3.3*chips;
    }
    function radiusAt(y){
      const k=Math.max(1,archRockRings.findIndex(layer=>layer[0]>=y)),[lo,a]=archRockRings[k-1],[hi,b]=archRockRings[k];
      return a+(b-a)*(y-lo)/(hi-lo);
    }
    for(let h=0;h<=levels;h++){
      const f=h/levels,y=-610+452*f,row=[];
      for(let i=0;i<sides;i++){
        const a=TAU*i/sides;
        const joint=1+.13*Math.sin(3*a+f*.8)+.09*Math.cos(5*a-f)+.055*Math.sin(9*a+2*f);
        const fold=.026*Math.sin(14*f+2*Math.sin(a*4))+.015*Math.cos(31*f+3*a);
        const radius=radiusAt(y)*joint*(1+fold);
        const v=archStonePoint(a,y,radius+scar(...archStonePoint(a,y,radius)));
        row.push(point(v[0],v[1]+(10+11*(1-f))*Math.sin(a*6+f*.75)+8*Math.cos(a*3-f),v[2]));
      }
      rings.push(row);
    }
    const inside=point(0,-382,0);
    for(let k=1;k<rings.length;k++)for(let i=0;i<sides;i++){
      const j=(i+1)%sides;quad(m,rings[k-1][i],rings[k-1][j],rings[k][j],rings[k][i],'#889397',0,inside);
    }
    for(const [row,y] of [[rings[0],-610],[rings.at(-1),-158]]){
      const layers=[],count=y===-158?34:18;
      for(let k=0;k<=count;k++){
        const f=k/count,rim=[];
        for(let i=0;i<sides;i++){
          const a=TAU*i/sides,lip=point(bore*Math.cos(a),y,bore*Math.sin(a)),v=add(scale(lip,1-f),scale(row[i],f));
          v[1]+=f*(1-f)*(21*Math.sin(a*4+f*3)+17*Math.cos(a*7-f*4));
          // The shaft was cut level before the service collar was set.
          v[1]+=.78*scar(...v)*Math.min(1,f*6,(1-f)*6);
          rim.push(v);
        }layers.push(rim);
      }
      for(let k=1;k<layers.length;k++)for(let i=0;i<sides;i++){
          // Orient the top and underside by height. A vector to the
          // centre of the mass flips steep faces along the outer cliff.
          const j=(i+1)%sides,foot=layers[k-1][i];
          quad(m,foot,layers[k-1][j],layers[k][j],layers[k][i],'#889397',0,[foot[0],0,foot[2]]);
      }
    }
    const sums=new Map(),keys=[];
    for(let i=0;i<m.p.length;i+=3){
      const key=m.p.slice(i,i+3).join(',');keys.push(key);sums.set(key,add(sums.get(key)||[0,0,0],m.n.slice(i,i+3)));
    }
    for(let i=0;i<keys.length;i++){
      const j=i*3,[x,y,z]=m.p.slice(j,j+3),stratum=Math.sin(y*.098+x*.021+2*Math.sin(z*.019));
      const fault=Math.cos(y*.056+z*.029+1.8*Math.sin(x*.016));
      const r=Math.hypot(x,z),top=y>180;
      const oxide=.5+.5*Math.sin(x*.041+z*.017+.14*y+fault*2);
      const seam=Math.max(0,Math.sin(.16*y+.038*z-.017*x+fault))**6;
      const shadeUnderSpan=top?1-.52*Math.exp(-((z+95)**2/6200+x*x/43000)):1;
      const cut=top?.62+.38*Math.min(1,Math.max(0,(r-bore)/28)):1;
      const grain=shade([.50+oxide*.15,.545+oxide*.05,.59-oxide*.08],
       (.86+.12*stratum+.12*fault+.18*seam+.017*scar(x,y,z))*shadeUnderSpan*cut);
      const n=unit(add(unit(sums.get(keys[i])),scale(m.n.slice(j,j+3),.52)));
      for(let k=0;k<3;k++){m.n[j+k]=n[k];m.c[j+k]=grain[k]}
    }
    for(let i=0;i<sides;i++){
      const a=i*TAU/sides,b=(i+1)*TAU/sides;
      const wall=(angle,y)=>point(bore*Math.cos(angle),y,bore*Math.sin(angle));
      quad(m,wall(a,-610),wall(b,-610),wall(b,-158),wall(a,-158),'#4e575d',0,point(Math.cos(a)*(bore+8),-380,Math.sin(a)*(bore+8)));
      if(i%5===0){
        tube(m,wall(a,-604),wall(a,-162),2.1,2.1,steel,7);
        for(let y=-560;y<-160;y+=82)box(m,wall(a,y),[4.5,2.4,4.5],ice,.86);
      }
    }
    for(const y of [-602,-492,-377,-258,-161])ring(m,bore,2.1,y-archStoneMid,sides,steel);
    // Paired rails, inset lamps and anchor shoes mark the mouth from
    // above and below. All sit outside the existing guide rails.
    const lip=-158-archStoneMid;
    ring(m,bore+3.8,4.1,lip-1.7,96,charcoal);
    ring(m,bore+1.1,.95,lip+2.5,96,'#a29071');
    ring(m,bore+7.2,.75,lip+2.6,96,titanium);
    for(let i=0;i<48;i++){
      const a=TAU*i/48;
      box(m,radial(a,bore+4.2,lip+2.65),[4.4,.8,9.4],i%2?steel:dark,0,-a);
      if(i%3===0){
        box(m,radial(a,bore+9,lip-2),[11,12,5.5],steel,0,-a);
        box(m,radial(a,bore+8,lip+4.1),[9,.6,3.4],'#aa7441',0,-a);
        box(m,radial(a,bore+2.4,lip+4.4),[2.7,1.7,4],i%6?amber:ice,.97,-a);
      }else box(m,radial(a,bore+4,lip+3.1),[1.2,.48,5.1],'#cf9b5b',.32,-a);
    }
    return m;
  }
  // Inside the receiving lock, looking back from the sill. Coordinates
  // are metres from the ship's parking mark. The camera sees the back
  // and port walls, both clear of the ship and the service lane.
  function cedarServiceDeck(){
    const m=mesh(),random=grow(770),brass='#c38c4f',edge='#ffcc80',teak='#693c26',jade='#183f38',iron='#343337';
    m.surfaceAtlas='art/deck-bay-materials.webp';
    for(let x=-3;x<=3;x++)for(let z=-2;z<=3;z++)receivingFloorTile(m,x,z);
    box(m,[0,-.315,1],[28,.12,24],iron);
    for(const sign of [-1,1]){
      for(const x of [7.25,7.41])box(m,[x*sign,0,1],[.047,.014,22],brass,.13);
      for(let i=0;i<24;i++)box(m,[7.12*sign,.001,-9+i*.9],[.16,.012,.056],brass);
    }
    for(const side of [false,true]){
      const at=([x,y,z])=>side?[-13.62+z,y,-x]:[x,y,-9.85+z];
      const block=(x,y,z,w,h,d,c,e=0)=>box(m,at([x,y,z]),side?[d,h,w]:[w,h,d],c,e);
      const rod=(a,b,r,c,n=12,e=0)=>tube(m,at(a),at(b),r,r,c,n,e);
      const count=side?3:4,end=count*3.5;
      block(0,5,-.25,end*2,10,.4,iron);
      block(0,.18,.42,end*2,.39,.87,iron);
      block(0,.37,.64,end*2,.05,.52,brass);
      for(let j=0;j<4;j++){
        block(0,6.52+j*.16,.15+j*.14,end*2,.17,.37,j%2?teak:brass);
        rod([-end,7.45+j*.46,.17],[end,7.45+j*.46,.17],.19,j%2?iron:brass,16);
      }
      for(let i=-count;i<count;i++){
        const x=(i+.5)*3.5;
        for(let j=-3;j<=3;j++){
          const u=x+j*.46;
          block(u,1.78,.009,.449,3.41,.11,shade(teak,.65+.44*random()));
          block(u,1.78,.075,.38,2.84,.025,shade(teak,.5+.28*random()));
          const lit=random()>.18;
          block(u,5.36,0,.452,2.12,.064,lit?shade('#f6a858',.35+.34*random()):'#426074',lit?.37:.08);
          if(lit){
            const sill=4.32+random()*.57;
            block(u,(sill+4.3)/2,.065,.41,sill-4.3,.05,'#60442f');
            block(u,5.97,.045,.4,.26,.031,'#ffc16f',.3);
          }
          block(u+.224,5.36,.065,.041,2.17,.135,iron);
          block(u,4.06,.24,.068,.4,.28,brass);
        }
        for(const y of [.16,3.35,3.55,4.27,5.73,6.4])block(x,y,.11,3.5,.08,.19,teak);
        for(const y of [.22,3.42,4.22,5.8])block(x,y,.22,3.5,.028,.032,brass);
        for(const y of [.64,1.14]){
          rod([x-1.75,y,.53],[x+1.75,y,.53],.152,brass,20);
          for(const u of [-1.65,1.65])rod([x+u-.046,y,.53],[x+u+.046,y,.53],.249,iron,20);
          for(const u of [-1.57,1.57])rod([x+u-.023,y,.53],[x+u+.023,y,.53],.216,edge,20);
        }
        block(x-1.75,3.42,.15,.28,6.84,.36,teak);
        block(x-1.75,3.42,.35,.083,6.84,.05,brass);
        for(let j=0;j<8;j++)rod([x-1.72+j*.4375,3.78,.84],[x-1.72+j*.4375,4.77,.84],.022,brass,8);
        block(x,7.62,.55,.26,1.67,.23,teak);
        for(const y of [1.62,2.28,2.93])for(const dx of [-.081,.081])
          rod([x-1.75+dx,y,.372],[x-1.75+dx,y,.392],.036,brass,7);
        for(const y of [4.49,5.32,6.1])block(x,y,.142,3.5,.032,.056,teak);
        // Caged work lamps below the observation walk.
        const u=x-1.75;
        block(u,2.49,.42,.4,.58,.21,iron);
        rod([u,2.26,.67],[u,2.76,.67],.15,'#ffd689',16,1.2);
        for(const y of [2.25,2.52,2.78])rod([u,y-.026,.67],[u,y+.026,.67],.199,brass);
        for(let j=0;j<8;j++){
          const dx=.174*Math.cos(j*TAU/8),dz=.174*Math.sin(j*TAU/8);
          rod([u+dx,2.25,.67+dz],[u+dx,2.78,.67+dz],.011,iron,6);
        }
        if((i+count)%3===0){
          block(x,2.62,.12,1.16,2.06,.042,jade);
          for(const s of [-1,1])block(x+s*.53,2.62,.15,.025,2.06,.012,brass);
          const fan=a=>at([x+.47*Math.sin(a),2.48+.47*Math.cos(a),.155]);
          for(let k=-8;k<8;k++)tri(m,at([x,2.48,.155]),fan((k+1)*.144),fan(k*.144),brass,.16);
          rod([x,2.17,.155],[x,2.5,.155],.017,edge,7);
        }
      }
      block(0,3.75,.51,end*2,.21,1.02,teak);
      for(const y of [3.66,3.8,4.29,4.77])rod([-end,y,.94],[end,y,.94],.041,brass);
    }
    // The two runs meet at the boxed corner riser.
    box(m,[-13.1,4.65,-9.32],[1.47,9.3,1.44],teak);
    for(const x of [-13.54,-12.81]){
      tube(m,[x,.03,-8.44],[x,8.9,-8.44],.21,.21,brass,18);
      for(let j=0;j<5;j++)tube(m,[x,.48+1.8*j,-8.44],[x,.61+1.8*j,-8.44],.29,.29,iron,18);
    }
    // The scanned steel occupies the right half of the receiving bay atlas.
    for(let i=0;i<m.uv.length;i+=2)if(m.uv[i]!==undefined)m.uv[i]*=.5;
    return m;
  }
  function cedarGalleryFront(m,x,wood,bronze){
    const recess='#21181b',oak='#432824',slate='#303645',green='#164645';
    const pane=(cx,y,z,w,h,color,e=0)=>{
      const a=cx-w/2,b=cx+w/2,d=y-h/2,u=y+h/2;
      quad(m,[a,d,z],[a,u,z],[b,u,z],[b,d,z],color,e);
    };
    // The clerks' windows face the incoming pilot. Fit the glazing between
    // continuous rails, set well back from the lamps on the outer posts.
    box(m,[x,3.8,-4.5],[37.4,17.6,1.6],recess);
    box(m,[x,-2.1,-5.5],[37.6,5.8,1.3],slate);
    for(const y of [.8,9.9,11.8]){
      box(m,[x,y,-5.85],[38.4,.68,1.4],oak);
      box(m,[x,y+.18,-6.55],[38.5,.12,.24],bronze);
    }
    for(let bay=0;bay<4;bay++){
      const cx=x-13.5+bay*9;
      for(let i=0;i<5;i++){
        const px=cx+(i-2)*1.49;
        const occupied=((x<0?7:2)+bay*3+i)%8;
        for(let row=0;row<3;row++){
          const light=occupied===0?'#463634':occupied<3?'#9f572c':'#d2833a';
          pane(px,2.61+row*2.74,-5.36,1.31,2.51,shade(light,[.55,1,.76][row]),occupied===0?0:.084);
        }
      }
      for(const y of [3.98,6.72])box(m,[cx,y,-5.55],[8.4,.18,.48],oak);
      for(const dx of [-2.24,2.24])box(m,[cx+dx,5.36,-5.58],[.17,8.5,.5],wood);
      // Apron service pipe and the collars either side of each joint.
      tube(m,[cx-4.5,-1.3,-6.6],[cx+4.5,-1.3,-6.6],.31,.31,'#895732');
      for(const dx of [-3,3])tube(m,[cx+dx-.15,-1.3,-6.6],[cx+dx+.15,-1.3,-6.6],.47,.47,bronze);
    }
    for(let i=-2;i<=2;i++){
      const px=x+i*9;
      box(m,[px,3.9,-6.1],[1.12,17.8,1.48],wood);
      for(const y of [-4.1,1.2,9.6,11.9])box(m,[px,y,-6.12],[1.52,.34,1.74],bronze);
      if(i%2){
        const a=px-1.28,b=px+1.28;
        box(m,[px,8.9,-7],[3.3,.18,.35],bronze);
        pane(px,5.18,-7,2.56,7.34,green);
        tri(m,[a,1.51,-7],[b,1.51,-7],[px,.12,-7],green);
        for(const dx of [-1.12,1.12])pane(px+dx,5.2,-7.04,.11,7.2,bronze);
        quad(m,[px,4,-7.04],[px-.81,5.5,-7.04],[px,7,-7.04],[px+.81,5.5,-7.04],bronze);
      }else{
        box(m,[px,8.75,-7.74],[.39,.42,2.62],oak);
        const post=(y,h,r,s,c,e=0)=>tube(m,[px,y,-8.65],[px,y+h,-8.65],r,s,c,8,e);
        post(8.08,.64,.14,.14,bronze);
        post(7.57,.62,.92,.28,bronze);
        post(5.77,1.8,.66,.66,'#ffac46',.48);
        post(5.32,.45,.28,.91,bronze);
        for(const dx of [-.53,0,.53])box(m,[px,6.67,-9.29],[.097,1.87,.13],oak);
      }
    }
  }
  function cedarHall(distant=false){
    const m=mesh(),lime='#736758',tile='#203438',wood='#552d23',bronze='#a16b38';
    m.materialScale=2.4;
    if(!distant)m.canvasTileScale=.1;
    // The standard receiving gallery occupies the central 36 m opening at z=0.
    // Both side galleries rise from the rock and overlook the landing approach.
    for(const sign of [-1,1]){
      const x=sign*40;
      box(m,[x,-8,25],[40,6,76],lime);box(m,[x,-30,44],[30,42,25],tile);
      for(const z of [2,24,46,64]){
        box(m,[x,-84,z],[5,143,5],lime);
        tube(m,[x,-74,z],[x+sign*15,-10,z+6],2.1,1.6,bronze,7);
      }
      box(m,[x,14,28],[42,3,70],wood);
      if(distant){
        // The full facade is less than 38 pixels wide at this scale.
        box(m,[x,3.8,-4.5],[37.4,17.6,1.6],'#382626');
        for(const dx of [-13.5,-4.5,4.5,13.5])box(m,[x+dx,5.3,-5.5],[7.3,8.2,.5],'#ac6428',.065);
      }else cedarGalleryFront(m,x,wood,bronze);
      for(const z of [5,15,25,35,45,55,62]){
        for(const side of [-1,1]){
          const edge=x+side*18;
          box(m,[edge,4,z],[1.6,18,1.6],wood);
          if(z===62)continue;
          const next=Math.min(z+10,62);
          for(const y of [-1,9])box(m,[edge,y,(z+next)/2],[1,1.1,next-z],bronze);
        }
      }
      for(let tier=0;tier<4;tier++){
        const y=16+tier*1.55;
        box(m,[x,y,28],[48-tier*3,1.6,74-tier*3],tier%2?tile:'#324540');
        box(m,[x,y-.56,-9+tier*1.5],[48-tier*3,.24,.52],bronze);
      }
      for(const z of [10,23,36,49])box(m,[x,12,z],[1.6,1.8,1.6],amber,.77);
      tube(m,[x,-65,57],[sign*16,-13,24],2,1.4,steel,8);
    }
    box(m,[-40,22,-18],[27,2.2,47],tile);
    for(const x of [-53,-27]){
      tube(m,[x,22,-40],[x,24,-40],.38,.38,bronze,7);
      tube(m,[x,24,-40],[x,24,5],.30,.30,bronze,7);
      tube(m,[x,21,-31],[x,10,-5],.82,.82,wood,8);
      box(m,[x,13.3,-5],[2.6,7,2.6],wood);
      for(const z of [-29,-18,-7,4])tube(m,[x,22,z],[x,24,z],.22,.22,bronze,6);
    }
    tube(m,[-53,24,-40],[-27,24,-40],.30,.30,bronze,7);
    box(m,[0,-13,30],[79,7,60],lime);box(m,[0,-8.8,29],[77,.8,60],tile);
    box(m,[0,8.5,60],[78,17,6],wood);box(m,[0,18.5,60],[82,3,15],tile);
    for(let i=-7;i<=7;i++)box(m,[i*4.5,9.5,56.8],[2.6,4,.6],amber,.50);
    return m;
  }
  function archFeedPlinth(){
    const m=mesh();disc(m,-53,-49,14,15,steel);disc(m,-49,-38,13,8,charcoal);
    disc(m,-38,-8,7,7,steel);disc(m,-8,-4,7,12,titanium);disc(m,-4,0,12,12,dark);
    for(let i=0;i<4;i++){
      const a=i*TAU/4+.36;tube(m,radial(a,12,-48),radial(a,7,-12),1.4,1.1,'#977854',6);
    }m.p=m.p.map(v=>v/18);return m;
  }
  function archCoil(){
    const m=mesh();disc(m,0,4,6,4.5,steel);disc(m,4,15,2.1,2.1,ice,10,.7);
    for(let j=0;j<4;j++)ring(m,4.1,.65,5+j*2.7,12,titanium);
    for(let i=0;i<3;i++){const a=TAU*i/3;tube(m,radial(a,5,3),radial(a,3.4,14),.65,.45,amber,7)}
    return m;
  }
  function archFoundation(profile,bore){
    const m=mesh(),seed=grow(4067),N=48,stone='#746e68',layers=[];
    const point=(i,y,r)=>radial(i*TAU/N,r,y);
    // Broken strata along the outer cliff. The machined bore stays circular through every layer.
    for(let k=0;k<profile.length;k++){
      const [y,r]=profile[k];
      layers.push(Array.from({length:N},(_,i)=>archStonePoint(TAU*(i+.30*(k%2))/N,y,r)));
    }
    for(let i=0;i<N;i++){
      const next=(i+1)%N;
      for(let j=1;j<profile.length;j++){
        const [bottom]=profile[j-1],[top]=profile[j],a=layers[j-1][i],b=layers[j-1][next],c=layers[j][next],d=layers[j][i];
        const stoneFace=shade(stone,.85+.04*Math.sin(i*.82)+.13*seed()),mid=mean([a,b,c,d]);
        mid[0]+=Math.cos(i*TAU/N)*8*seed();mid[2]+=Math.sin(i*TAU/N)*8*seed();
        for(const [p,q] of [[a,b],[b,c],[c,d],[d,a]])tri(m,p,mid,q,stoneFace,0,[0,-380,0]);
        quad(m,point(i,bottom,bore),point(next,bottom,bore),point(next,top,bore),point(i,top,bore),j%2?'#545355':'#5a5857',0,point(i,(bottom+top)/2,bore+10));
      }
      if(i%4===0){
        tube(m,point(i,-575,bore-2),point(i,-174,bore-2),2.4,2.4,steel,7);
        for(let j=0;j<4;j++)box(m,point(i,-530+j*108,bore-3),[4,2.7,4],ice,.88);
      }
    }
    // Subdivide the plateau radially so a single wedge never paints an entire hillside.
    for(const k of [0,profile.length-1]){
      const y=profile[k][0],rows=[Array.from({length:N},(_,i)=>point(i,y,bore))];
      for(let band=1;band<=4;band++)rows.push(Array.from({length:N},(_,i)=>{
        const f=band/5,angle=(i+(band%2)*.46)*TAU/N;
        const outer=archStonePoint(angle,y,profile[k][1]),inner=radial(angle,bore,y);
        const p=add(scale(inner,1-f),scale(outer,f));p[1]+=(seed()-.5)*6;return p;
      }));
      rows.push(layers[k]);
      for(let j=1;j<rows.length;j++)for(let i=0;i<N;i++){
        const n=(i+1)%N,a=rows[j-1][i],b=rows[j-1][n],c=rows[j][n],d=rows[j][i],center=[0,-380,0];
        tri(m,a,b,c,shade(stone,.92+seed()*.08),0,center);tri(m,a,c,d,shade(stone,.92+seed()*.08),0,center);
      }
    }
    for(const y of [-595,-474,-366,-246,-161])ring(m,bore,2.5,y,N,steel);
    m.p=m.p.map((value,i)=>(value-(i%3===1?archStoneMid:0))/archStoneScale);return m;
  }
  function nomad(){
    const m=mesh(),enamel='#525472',purple='#7e75ab',vein='#a68cff',gem='#a089ed',light='#efe1ff';
    // A tall cut crystal with asymmetric facet coloring, suspended within hooked outer spires.
    const layers=[[-1.70,.015,0],[-1.12,.20,.15],[-.48,.32,.32],[.03,.48,.42],[.49,.35,.52],[.83,.17,.64],[1.24,.015,.72]],facets=7;
    const sections=layers.map(([y,r,twist])=>Array.from({length:facets},(_,i)=>radial(TAU*i/facets+twist,r,y)));
    for(let j=1;j<sections.length;j++){
      const A=sections[j-1],B=sections[j],inside=[0,(layers[j][0]+layers[j-1][0])/2,0];
      for(let i=0;i<facets;i++){
        const k=(i+1)%facets;
        tri(m,A[i],A[k],B[k],i%3===0?light:i%3===1?gem:'#705fd2',i%3===0?.39:.22,inside);
        tri(m,A[i],B[k],B[i],i%3===0?'#bc93f4':i%3===1?'#937de5':'#8971bd',.25,inside);
      }
    }
    // Darker fluted structural shells frame the self-lit crystal without hiding its outline.
    for(let j=0;j<5;j++){
      const phase=TAU*j/5,curve=[[-1.79,.10,.14],[-1.49,.44,.22],[-1.02,.85,.235],[-.45,1.04,.19],[.13,1.06,.134],[.64,1.02,.095],[1.15,.83,.067],[1.48,.59,.010]],ribs=[],strips=[];
      for(let k=0;k<curve.length;k++){
        const [y,r,w]=curve[k],a=phase+.64*k/(curve.length-1),center=radial(a,r,y);
        const ring=[radial(a,r+w*.77,y),radial(a,r,y,w),radial(a,r-w*.70,y),radial(a,r,y,-w)];
        ribs.push(ring);strips.push(radial(a,r+w*.79,y));
        if(k>0){
          join(m,ribs[k-1],ring,k%4===2?purple:enamel);
          tube(m,strips[k-1],strips[k],.016+k*.002,.016+k*.002,vein,5,.76);
        }
        if(k===2)tube(m,radial(a,.15,y+.16),center,.098,.126,enamel,6);
        if(k===4)tube(m,radial(a,r-.06,y),radial(a,.68,y+.28),.097,.021,purple,5);
      }
      const a=phase+.22;ring(m,1.23,.034,-.73,13,enamel,0,a,a+.89);
      ring(m,1.233,.013,-.689,13,vein,.70,a+.04,a+.82);
      const A=radial(a+.35,1.23,-.73),B=radial(a+.36,1.36,-.54),C=radial(a+.38,1.44,-.32);
      tube(m,A,B,.043,.079,purple,5);tube(m,B,C,.078,.008,vein,5,.45);
    }
    disc(m,-1.83,-1.52,.10,.31,enamel,7);disc(m,-1.87,-1.83,.037,.10,vein,7,.70);
    return m;
  }
  const cache={};
  function podSeat(){
    const m=mesh();
    box(m,[0,.14,0],[4,.28,5.2],charcoal);
    for(const z of [-2.2,2.2]){
      box(m,[0,.32,z],[3.8,.18,.40],steel);
      for(const x of [-1.62,1.62])tube(m,[x,.40,z],[x,.48,z],.14,.14,titanium,10);
    }
    for(const x of [-.66,.66])box(m,[x,.52,0],[.22,.55,4.4],titanium);
    for(const x of [-1,0,1])box(m,[x,.32,2.45],[.44,.055,.12],amber,.5);
    return m;
  }
  function podJaw(){
    const m=mesh();
    for(const z of [-1.22,1.22]){
      tube(m,[0,.02,z],[0,1.66,z],.16,.12,steel,12);
      box(m,[0,1.68,z],[.38,.32,.60],'#af8758');
    }
    tube(m,[0,1.64,-1.38],[0,1.64,1.38],.16,.16,titanium,14);
    return m;
  }
  function rescuePod(){
    const m=mesh(),orange='#bc502d',shell=['#c4c3b4','#b9bcad','#ccc9ba','#bfc1b7'];
    const point=(angle,r,z)=>[r*Math.cos(angle),r*Math.sin(angle),z];
    // A common set of rings joins the panels, gaskets, collars and domes.
    // The narrow sectors on each edge carry the exposed longitudinal seams.
    const angles=[];
    for(let panel=0;panel<12;panel++){
      const a=panel*TAU/12,span=TAU/12;
      for(const offset of [0,.011,span/3,2*span/3,span-.011])angles.push(a+offset);
    }
    const ringAt=(z,r)=>angles.map(a=>point(a,r,z));
    const enamelUV=(x,y,z,center)=>atlasQuarter(0,center[0]>0?(z+.97)/1.69:(.72-z)/1.69,.5-Math.atan2(y,Math.abs(x))/Math.PI);
    m.surfaceAtlas='art/deck-engineering.webp';
    let previous=ringAt(-1.53,.375);
    cap(m,previous,charcoal,0,[0,0,0]);
    function course(z,r,color,panelRow=0){
      const next=ringAt(z,r);
      for(let i=0;i<angles.length;i++){
        const j=(i+1)%angles.length,enamel=!color&&i%5!==0&&i%5!==4,start=m.p.length;
        const paint=color||(enamel?shell[(Math.floor(i/5)+2*panelRow)%4]:steel);
        quad(m,previous[i],previous[j],next[j],next[i],paint,0,[0,0,(z+previous[i][2])*.5]);
        if(enamel)mapSurfaceTriangles(m,start,m.p.length,enamelUV);
      }
      previous=next;
    }
    // Scarfed transitions keep the orange rescue bands raised above the enamel.
    const bodyRadius=z=>.74-(z+.97)*.031;
    course(-1.519,.405,titanium);course(-1.46,.43,titanium);
    course(-.97,bodyRadius(-.97),dark);course(-.943,bodyRadius(-.943),steel);
    const middle=[
      [-.815,null,0],[-.79,titanium],[-.685,orange],[-.663,steel],
      [-.414,null,0],[-.390,charcoal],[.146,null,1],[.170,charcoal],
      [.475,null,2],[.50,titanium],[.605,orange],[.627,steel],[.71,null,2]
    ];
    for(const [z,color,row] of middle){
      const lip=z===-.79||z===-.685||z===.50||z===.605;
      course(z,bodyRadius(z)+(lip?.012:0),color,row);
    }
    course(1.06,.57,orange);course(1.28,.42,'#b6b7a8');course(1.41,.28,orange);
    course(1.419,.25,titanium);course(1.425,.21,'#555e61');
    course(1.43,.12,charcoal);course(1.44,.11,titanium);
    cap(m,previous,ice,.24,[0,0,0]);
    // Twelve removable access covers follow the conical service end. Their
    // raised lips, latch pins and hinges stand clear of the pressure vessel.
    for(let i=0;i<12;i++){
      const a=i*TAU/12,sector=TAU/12;
      const radius=z=>.43+.31*(z+1.46)/.49;
      const cover=(z,u,lift)=>point(a+u,radius(z)+lift,z);
      let previous=null;
      for(const [z,lip,margin] of [[-1.449,.002,.047],[-1.442,.011,.038],[-1.428,.011,.025],
        [-1.037,.011,.025],[-1.022,.011,.038],[-1.014,.002,.047]]){
        const row=Array.from({length:7},(_,j)=>cover(z,margin+(sector-2*margin)*j/6,lip));
        if(previous)for(let k=0;k<6;k++){
          const start=m.p.length;
          quad(m,previous[k],previous[k+1],row[k+1],row[k],i%3?'#545a55':'#6a716a',0,[0,0,z]);
          if(z===-1.037)mapSurfaceTriangles(m,start,m.p.length,(x,y,pz)=>{
            const angle=Math.atan2(y,x)-a,u=Math.atan2(Math.sin(angle),Math.cos(angle))/sector;
            return atlasQuarter(i%3===0?1:3,.20+.56*u,.39+.54*(pz+1.428)/.391);
          });
        }
        previous=row;
      }
      for(const u of [.074,sector-.074]){
        const z=-1.390;
        tube(m,cover(z,u,.009),cover(z,u,.016),.010,.010,titanium,6);
      }
      const z=-1.077,u=sector/2,hinge=cover(z,u,.018);
      const axis=[-Math.sin(a+u),Math.cos(a+u),0];
      tube(m,add(hinge,scale(axis,-.028)),add(hinge,scale(axis,.028)),.012,.012,'#93866c',10);
    }
    // The couplings lead from the service port into an armored pipe chase on the pod belly.
    for(const side of [-1,1]){
      for(let i=0;i<2;i++){
        const x=side*(.53+i*.067),y=-.52+i*.078;
        tube(m,[x,y,-1.13],[x,y,.83],.021,.021,i?'#99734c':'#585f5e',10);
        for(const z of [-.87,-.2,.48])tube(m,[x,y,z],[x,y,z+.033],.029,.029,titanium,8);
      }
    }
    // Six nozzle bells flank the service hatch. A pressure wheel sits inside
    // a machined bronze flange at the center of the door.
    tube(m,[0,0,-1.529],[0,0,-1.554],.155,.15,'#a38c62',24);
    tube(m,[0,0,-1.554],[0,0,-1.563],.121,.118,charcoal,24);
    for(let j=0;j<3;j++){
      const tip=point(j*TAU/3,.097,-1.572);
      tube(m,[0,0,-1.572],tip,.012,.012,orange,7);
      tube(m,tip,point(j*TAU/3+.16,.097,-1.572),.014,.014,titanium,7);
    }
    for(let i=0;i<6;i++){
      const a=TAU*i/6,collar=point(a,.265,-1.54),mouth=point(a,.265,-1.58);
      tube(m,collar,mouth,.075,.086,steel,12);tube(m,mouth,point(a,.265,-1.586),.056,.056,dark,12);
    }
    box(m,[0,.697,-.05],[.55,.105,.86],charcoal);
    box(m,[0,.758,-.04],[.48,.046,.73],titanium);
    box(m,[0,.791,-.04],[.394,.028,.58],'#284550',.10);
    for(const x of [-.236,.236])for(const z of [-.33,.27])tube(m,[x,.776,z],[x,.79,z],.018,.018,steel,8);
    for(const side of [-1,1]){
      for(const z of [-.83,.47])tube(m,[side*.60,-.20,z],[side*.76,-.26,z],.068,.06,steel,10);
      tube(m,[side*.76,-.26,-1.06],[side*.76,-.26,.74],.071,.071,titanium,16);
      for(const z of [-.90,-.82,.47,.55])tube(m,[side*.76,-.26,z],[side*.76,-.26,z+.035],.083,.083,charcoal,12);
      box(m,[side*.726,.015,-.28],[.065,.21,.32],'#686e6d');
      box(m,[side*.766,.038,-.28],[.024,.065,.24],ice,.7);
    }
    tube(m,[0,.45,-1.05],[0,1.05,-1.24],.045,.027,titanium,12);
    tube(m,[0,1.02,-1.23],[0,1.07,-1.25],.042,.032,amber,10,.66);
    return m;
  }
  // Coordinates aboard bay three. The room's +Z points toward the infirmary.
  function pressureWheel(){
    const m=mesh(),brass='#ad8053',red='#ad553b';
    const rim=a=>[.065*Math.cos(a),.065*Math.sin(a),0];
    tube(m,[0,0,.096],[0,0,.014],.025,.014,brass,12);
    tube(m,[0,0,.014],[0,0,-.008],.022,.017,titanium,12);
    for(let i=0;i<3;i++)tube(m,[0,0,.005],rim(TAU*i/3),.008,.006,brass,8);
    for(let i=0;i<24;i++)tube(m,rim(TAU*i/24),rim(TAU*(i+1)/24),.009,.009,i<2?'#e6b978':red,8);
    return m;
  }
  function pressureDial(){
    const m=mesh(),point=(a,r,z)=>[r*Math.cos(a),r*Math.sin(a),z];
    tube(m,[0,0,.082],[0,0,.012],.072,.084,dark,32);
    tube(m,[0,0,.012],[0,0,0],.084,.081,titanium,32);
    tube(m,[0,0,0],[0,0,-.002],.073,.073,'#d6d3b7',32);
    for(let i=0;i<=12;i++){
      const a=.32+2.42*i/12;
      tube(m,point(a,i%3?.057:.05,-.003),point(a,.066,-.003),.0017,.0017,i<3?'#984b37':dark,6);
    }
    return m;
  }
  function pressureNeedle(){
    const m=mesh();
    tube(m,[-.013,0,-.005],[.055,0,-.005],.0035,.0018,'#9d3628',6);
    tube(m,[0,0,-.005],[0,0,-.009],.008,.007,charcoal,12);
    return m;
  }
  // The carrier's marked approach accommodates the deepest fitted ventral
  // hardware in the flight catalogue, with room to lower the landing gear.
  const custodyPad=Object.freeze([-6.6,2.55,-.1]),custodyMouth=Object.freeze([custodyPad[0],custodyPad[1],-14]);
  // Hearth's eastern apron. The open side faces the runway. The medical lane
  // at x=0 connects the rescue boat at z=-14 with the ward doors at z=22.
  function mappedRoomPanel(m,p,size,tone,swatch){
    const start=m.p.length;box(m,p,size,tone);
    mapSurfaceTriangles(m,start,m.p.length,(x,y,z,c)=>{
      const normal=c.map((v,i)=>Math.abs((v-p[i])/size[i]));
      const face=normal.indexOf(Math.max(...normal));
      const u=face===0?2:0,v=face===1?2:1,point=[x,y,z];
      return atlasQuarter(swatch,.006+.988*(.5+(point[u]-p[u])/size[u]),.006+.988*(.5-(point[v]-p[v])/size[v]));
    });
  }

  // The night watch can see the medical lane over the workshop roof.
  // Put the cab above the dividing wall, well behind the shuttle circuit.
  function hearthWatchGallery(m){
    const x=77.35,z=6.55,roof=6.85,frame='#344451',trim='#74818a',pane='#578ca6';
    const strut=(a,b,r=.052,tone=frame)=>tube(m,a,b,r,r,tone,6);
    const deck=(lo,hi,a,b,c)=>tube(m,[x,lo,z],[x,hi,z],a,b,c,12,0,Math.PI/12);
    deck(roof,7.17,2.08,1.87,frame);
    deck(7.17,9.12,1.42,1.24,steel);
    deck(8.48,9.14,1.31,2.36,frame);
    deck(9.14,9.27,2.46,2.46,trim);
    deck(9.27,9.57,1.82,1.91,frame);
    deck(9.57,10.93,1.91,2.28,'#24333e');
    deck(10.93,11.09,2.46,2.46,frame);
    deck(11.09,11.2,2.36,2.12,trim);
    deck(11.2,11.48,1.76,1.12,frame);
    const p=(i,y,r)=>[x+r*Math.cos((i+.5)*Math.PI/6),y,z+r*Math.sin((i+.5)*Math.PI/6)];
    for(let j=0;j<12;j++){
      const a=p(j,9.58,1.93),b=p(j,10.94,2.30);
      quad(m,a,p(j+1,9.58,1.93),p(j+1,10.94,2.30),b,j%3?pane:'#f8cc86',j%4===0?.13:.72,[x,10,z]);
      strut(a,b,.062);
      strut(p(j,10.65,2.25),p(j+1,10.65,2.25),.033);
      strut(p(j,9.23,2.4),p(j,10.11,2.4),.033,trim);
      if(j!==2)for(const h of [9.72,10.11])strut(p(j,h,2.4),p(j+1,h,2.4),.029,trim);
      if(j%2)strut(p(j,7.05,1.62),p(j,9.17,2.24),.11);
    }
    for(const [dx,dz,top] of [[0,0,13.56],[-.8,.58,12.48],[.49,-.79,12.04]]){
      const foot=x+dx,at=z+dz;
      strut([foot,11.3,at],[foot,top,at],.057);
      for(const y of [11.66,top-.26])strut([foot,y,at-.28],[foot,y,at+.28],.033);
      tube(m,[foot,top-.08,at],[foot,top+.08,at],.097,.085,'#ff544a',8,1.5);
    }
    // Open steel stair from the lift head to the watch floor. The
    // stringers, tread nosings and handrails share the same pitch.
    const start=17.45,run=8.63,at=(i,dx,dy)=>[x+dx,7.08+2.19*i/14+dy,start-run*i/14];
    box(m,[x,9.2,9.03],[1.71,.14,.64],trim);
    box(m,[x,6.965,18.09],[2.22,.23,1.37],frame);
    for(let i=0;i<14;i++)box(m,at(i,0,-.055),[1.68,.11,.618],i%2?steel:trim);
    for(const side of [-.86,.86]){
      for(const dy of [-.17,.47,.95])strut(at(0,side,dy),at(14,side,dy),dy<0?.119:.042);
      for(let i=0;i<=14;i+=2){
        const foot=at(i,side,-.17);
        strut(foot,at(i,side,.95),.041);
        if(i%4===0){
          strut([foot[0],roof,foot[2]],foot,.084);
          box(m,at(i,side,.15),[.09,.105,.23],'#ffd181',1.25);
        }
      }
    }
    // A drain and a maintenance walk break up the long shutter.
    for(const y of [5.31,6.72])box(m,[69.37,y,13],[.64,.14,13.06],frame);
    for(const end of [6.74,19.24]){
      strut([69.42,0,end],[69.42,6.78,end],.118,trim);
      for(let i=0;i<5;i++)box(m,[69.49,.62+1.26*i,end],[.42,.093,.33],frame);
    }
    for(let i=0;i<7;i++){
      const at=7.57+i*1.8;
      box(m,[69.459,6.02,at],[.04,.67,1.57],i%3===2?'#ffce88':pane,[.72,.09,.82,.33,.46,.11,.8][i]);
      for(const dz of [-.36,.36])box(m,[69.422,6,at+dz],[.048,.74,.054],frame);
      box(m,[69.42,5.89,at],[.06,.06,1.60],frame);
      if(i%2===0){
        box(m,[69.32,5.19,at],[.32,.18,.92],frame);
        box(m,[69.15,5.14,at],[.047,.088,.74],'#ffe1a1',1.37);
      }
    }
    for(let j=0;j<4;j++){
      const at=9.05+j*2.62;
      box(m,[69.834,3.46,at],[.058,.58,2.28],frame);
      for(const dz of [-.72,0,.72])box(m,[69.79,3.46,at+dz],[.04,.41,.62],j===2?'#edbc72':pane,j===1?.09:.51);
    }
    hearthServiceBridge(m,frame,trim,strut);
  }
  function hearthServiceBridge(m,frame,trim,strut){
    // Paired service mains run out of the workshop's last bay over the
    // quay. Keep the apron lane open underneath. The high handrail is
    // well below the lowest belly of the clinic shuttle.
    const line=71.18,start=19.49,pitch=6.48,end=start+4*pitch,walk=7.46;
    const pipe=(a,b,r,tone,n=10)=>tube(m,a,b,r,r,tone,n);
    const along=(u,y,a,b,r,tone,n)=>pipe([line+u,y,a],[line+u,y,b],r,tone,n);
    for(const u of [-1.18,1.18]){
      box(m,[line+u,walk-.21,(start+end)/2],[.17,.38,end-start],frame);
      for(const h of [.5,1.03])along(u,walk+h,start,end,.038,trim,6);
      for(let j=0;j<=16;j++){
        const at=start+j*pitch/4;
        strut([line+u,walk,at],[line+u,walk+1.04,at],.047);
      }
    }
    for(const [u,y,r,tone] of [[-.51,6.28,.603,'#617886'],[.68,6.11,.429,frame],[-1.08,5.66,.128,'#aa7651']]){
      along(u,y,start,end,r,tone,20);
      for(let k=0;k<8;k++){
        const at=start+(k+.5)*pitch/2;
        for(const d of [-.125,.015])along(u,y,at+d,at+d+.11,r+.074,k%3===1?trim:frame,20);
        if(r>.5)for(let i=-2;i<=2;i++){
          const a=i*.53;
          along(u-(r+.041)*Math.cos(a),y+(r+.041)*Math.sin(a),at-.16,at+.16,.027,trim,6);
        }
      }
    }
    for(let j=0;j<=4;j++){
      const at=start+j*pitch;
      if(j<4){
        box(m,[line,walk-.058,at+pitch/2],[2.21,.115,pitch-.006],steel);
        for(const s of [-1,1]){
          const x=line+s*1.18;
          tube(m,[x,5.39,at],[x,7.16,at+pitch],.084,.084,frame,6);
          tube(m,[x,7.16,at],[x,5.39,at+pitch],.084,.084,frame,6);
          const anchor=i=>[x,5.32-.51*Math.sin(Math.PI*i/9),at+pitch*i/9];
          for(let i=0;i<9;i++)strut(anchor(i),anchor(i+1),.039);
        }
        for(const dz of [.82,4.41]){
          const z=at+dz;
          box(m,[line-1.24,7.22,z],[.31,.24,.98],frame);
          box(m,[line-1.402,7.20,z],[.026,.124,.76],'#ffda8c',1.43);
        }
      }
      box(m,[line,5.26,at],[3.05,.27,.45],frame);
      if(!j)box(m,[line,5.1,at-.21],[2.92,.24,.42],frame);
      for(const s of [-1,1]){
        const x=line+1.27*s;
        if(j){
          box(m,[x,.166,at],[.84,.432,.84],steel);
          box(m,[x,2.77,at],[.36,4.82,.39],frame);
          for(const h of [.46,4.51])box(m,[x,h,at],[.49,.154,.50],trim);
          for(const d of [-1,1])if(j<4||d<0)strut([x,3.86,at],[x,5.29,at+1.12*d],.127);
        }
        box(m,[x,6.29,at],[.235,2.29,.24],frame);
      }
      if(j===1||j===3){
        const x=line-1.18,top=10.69+.36*j;
        strut([x,walk,at],[x,top,at],.088,trim);
        for(const h of [9.05,top-.41])strut([x,h,at-.5],[x,h,at+.5],.054);
        tube(m,[x,top,at],[x,top+.213,at],.127,.093,'#ff4a3a',8,1.64);
      }
    }
    // End manifold and return risers on the last pair of columns.
    box(m,[line,6.23,end+.19],[2.52,1.68,.38],frame);
    for(const u of [-.56,.56]){
      pipe([line+u,-.05,end+.19],[line+u,5.45,end+.19],.306,steel,14);
      for(const h of [.32,2.79,5.12])pipe([line+u,h,end+.19],[line+u,h+.13,end+.19],.366,trim,14);
    }
  }
  function hearthArrivalHall(){
    const m=mesh(),sand='#a98a68',copper='#82694a',paint='#536964',lamp='#ffe2a2';
    m.surfaceAtlas='art/hearth-apron-materials.webp';m.closedSolids=true;
    const panel=(...args)=>mappedRoomPanel(m,...args);
    for(let x=-3;x<=5;x++)for(let z=-5;z<=6;z++)
      panel([x*4,-.135,z*4],[3.988,.26,3.988],'#8e8579',1);
    box(m,[43,-.21,1],[45,.39,87],'#757b75');
    // The runway continues beyond the covered arrivals deck. A parapet and
    // inset expansion joints give the distant city a physical foreground edge.
    box(m,[46.65,-.29,1],[46.30,.48,146],'#73766e');
    for(const [z,span] of [[-40.54,62.92],[42.04,63.92]])
      box(m,[80.65,-.29,z],[21.70,.48,span],'#73766e');
    for(const z of [-60,-38,-16,6,28,50,72]){
      box(m,[57,-.042,z],[69,.012,.083],'#484e4e');
      for(const x of [39,44,49])box(m,[x,-.034,z-3],[2.81,.009,.12],'#c4ae83');
    }
    for(const z of [-60,-40,-20,20,40,60]){
      panel([89,.43,z],[.54,.96,19.94],'#9b9784',0);
      box(m,[88.91,.99,z],[.83,.14,20.01],'#766f62');
    }
    // The opposite side of the apron is a rescue workshop. Open bays reveal
    // the rear wall, a gantry, bench lamps and racks at their actual depths.
    // The central workshop is a through bay. Carry the runway from
    // 69.8 to the motor pool at 79.405, including a bed under slab joints.
    box(m,[74.60,-.29,.50],[9.64,.48,19.18],'#555759');
    for(let i=0;i<4;i++)for(let j=-3;j<=3;j++)
      panel([71+i*2.4,-.11,j*2.56],[2.39,.16,2.55],'#737878',1);
    for(const side of [-1,1]){
      for(let i=0;i<8;i++)box(m,[70.4+1.2*i,-.025,side*4.22],[.96,.009,.10],'#cb9e4d');
      for(let i=0;i<33;i++)box(m,[78.92,-.022,side*(i+.5)*.132],[.32,.014,.063],'#4a5051');
    }
    for(const [bay,z] of [-26,-13,0,13].entries()){
      const x=74.8;
      if(bay===2){
        for(const sign of [-1,1])panel([x+4.65,2.97,z+sign*5.74],[.48,5.94,1.51],'#887964',0);
        panel([x+4.65,6.23,z],[.48,.64,12.98],'#887964',0);
      }else panel([x+4.65,3.28,z],[.48,6.55,12.98],'#887964',0);
      panel([x,6.68,z],[10.3,.34,12.98],'#81725e',3);
      panel([x,3.28,z-6.45],[10.16,6.55,.32],'#937f63',0);
      const front=x-5.05;
      box(m,[front,5.93,z],[.37,1.16,12.84],'#74776a');
      for(let j=0;j<7;j++){
        const pane=z-5.43+j*1.80;
        box(m,[front-.214,5.97,pane],[.076,.81,1.63],(j+bay)%3?'#4a6265':'#75847c');
        box(m,[front-.262,5.9,pane],[.035,.059,1.64],'#96896f');
      }
      tube(m,[front,4.62,z-6.16],[front+1.20,6.31,z-6.16],.13,.13,steel,8);
      box(m,[front,2.69,z-6.14],[.40,5.37,.43],'#716e5d');
      if(bay===0||bay===3){
        for(let k=0;k<11;k++)panel([front+.18,.23+k*.48,z],[.15,.45,11.85],k%3?'#727b73':'#858574',2);
      }else{
        for(const end of [-1,1]){
          // Tuck both benches behind the jambs to clear the Waylark's rails.
          const center=z+end*(bay===2?5.44:3.15),span=bay===2?1.47:3.16;
          box(m,[x+2.90,1.02,center],[2.48,.17,span],copper);
          for(const cx of [-.91,.91])for(const cz of [-.4*span,.4*span])
            tube(m,[x+2.90+cx,0,center+cz],[x+2.90+cx,.95,center+cz],.065,.065,steel,8);
          box(m,[x+4.20,2.21,center],[.21,.14,.66*span],lamp,.68);
        }
        for(const u of [-3.9,3.9])box(m,[x,4.98,z+u],[9.38,.24,.16],copper);
        box(m,[x-.87,4.78,z],[.28,.24,8.31],paint);
        box(m,[x-.87,4.47,z+1.2],[.58,.48,.69],'#c79b5e');
        tube(m,[x-.87,4.23,z+1.2],[x-.87,2.83,z+1.2],.026,.026,charcoal,8);
      }
    }
    hearthWatchGallery(m);
    for(let z=-17;z<22;z+=1.35){
      for(const x of [-1.27,1.27])box(m,[x,.002,z],[.075,.008,.82],'#b8a05e');
      for(const x of [19.7,30.7])box(m,[x,.019,z],[.26,.06,.49],'#c7e3db',.56);
    }
    // Recesses between the piers become work areas. The outer arcade
    // remains open at eye level, with structural knees carrying the canopy.
    for(const x of [-10.8,9.8])for(const z of [-15,-5,5,15,24]){
      panel([x,.24,z],[1.95,.47,1.9],sand,0);
      for(let course=0;course<6;course++){
        const width=1.28-course*.076;
        panel([x,.495+(course+.5)*.95,z],[width,.925,1.22-course*.043],course%3===1?'#b29877':sand,0);
      }
      const dir=x>0?-1:1;
      tube(m,[x,4.55,z],[x+dir*2.46,7.02,z],.33,.215,copper,8);
      panel([x,6.50,z],[1.48,.71,1.54],sand,0);
      for(const dz of [-.65,.65]){
        tube(m,[x+dir*.77,.48,z+dz],[x+dir*.52,5.70,z+dz],.042,.042,copper,10);
        box(m,[x+dir*.78,2.29,z+dz],[.13,.65,.25],'#615545');
        box(m,[x+dir*.855,2.29,z+dz],[.025,.47,.12],lamp,.62);
      }
      box(m,[x,6.99,z],[1.85,.38,1.95],copper);
    }
    for(let z=-20;z<25;z+=5){
      panel([-.5,7.585,z+2.5],[23.9,.38,4.98],'#756b59',3);
      box(m,[-.5,7.17,z],[23.8,.47,.34],copper);
      for(const x of [-7.8,-3,3.2,7.6]){
        box(m,[x,6.86,z],[2.15,.14,.37],'#4f534c');
        box(m,[x,6.777,z],[1.91,.035,.22],lamp,.84);
      }
      for(const x of [-7.8,7.6])for(const dx of [-.15,.15])
        tube(m,[x+dx,7.26,z],[x+dx,7.26,z+5],.088,.088,paint,10);
    }
    // The admissions wall contains six distinct shutter bays. Each has its
    // own floor threshold, recessed frame, rollers, grille and wall fixtures.
    for(let bay=0;bay<6;bay++){
      const z=-16+bay*7;
      if(bay>=4){
        // The arrivals bar shares this wall. Two actual window openings let
        // people at the last table look across the lane to the ward doors.
        panel([-12.09,.414,z],[.72,.828,6.98],sand,0);
        panel([-12.09,5.16,z],[.72,3.52,6.98],sand,0);
        for(const dz of [-3.30,3.30])panel([-12.09,2.11,z+dz],[.72,2.58,.38],sand,0);
        for(const dz of [-3.05,0,3.05])box(m,[-12.08,2.12,z+dz],[.15,2.60,.074],copper);
        for(const y of [.854,2.73,3.38])box(m,[-12.08,y,z],[.15,.063,6.22],copper);
        continue;
      }
      panel([-12.09,3.46,z],[.72,6.92,6.98],sand,0);
      panel([-11.63,1.83,z],[.31,3.65,4.83],copper,3);
      panel([-11.41,1.66,z],[.18,3.16,4.46],paint,2);
      for(let j=0;j<9;j++)box(m,[-11.304,.27+j*.34,z],[.068,.044,4.33],'#617771');
      box(m,[-11.14,.048,z],[.83,.088,4.92],'#aaa593');
      for(const dz of [-2.27,2.27])tube(m,[-11.28,.14,z+dz],[-11.28,3.35,z+dz],.075,.075,copper,12);
      box(m,[-11.59,4.34,z],[.42,.81,3.3],charcoal);
      for(let k=0;k<6;k++)box(m,[-11.34,4.05+k*.113,z],[.11,.056,3.04],paint);
    }
    for(const x of [-7.4,7.4])panel([x,2.58,22.3],[10,5.16,.6],sand,0);
    panel([0,4.62,22.3],[5.35,1.08,.64],sand,0);
    // Beyond the threshold the parked stretcher can travel into the ward.
    for(const side of [-1,1]){
      const x=side*2.52;
      panel([x,2.01,25.05],[.28,4.02,6.06],paint,2);
      box(m,[x,2.04,21.92],[.33,4.08,.38],copper);
      box(m,[x,3.36,21.69],[.13,.73,.08],lamp,.79);
      tube(m,[side*2.30,.93,22],[side*2.30,.93,28],.043,.043,titanium,12);
    }
    panel([0,4.17,25],[5.18,.27,6.04],paint,2);
    panel([0,2.05,28.12],[5.28,4.10,.34],paint,2);
    // From admissions the patient disappears into a lit transfer lobby.
    // Keep the full wheel track clear, including the rear attendant's walk.
    for(const z of [23.10,25.07,27.04]){
      box(m,[0,3.97,z],[1.68,.14,.48],'#65706a');
      box(m,[0,3.891,z],[1.48,.038,.31],lamp,.84);
      for(const sign of [-1,1]){
        const x=sign*2.34;
        box(m,[x,.39,z],[.10,.48,1.89],'#849084');
        box(m,[x,2.39,z],[.12,1.08,1.68],'#5a6560');
        box(m,[x-sign*.076,2.39,z],[.048,.91,1.50],'#9eae9e',.18);
        for(const dz of [-.45,0,.45])box(m,[x-sign*.110,2.40,z+dz],[.03,.89,.032],paint);
      }
    }
    // A second set of internal doors has insulated kick plates, observation
    // glass, long push bars and an illuminated lintel distinct from the apron.
    for(const s of [-1,1]){
      panel([s*.75,1.33,27.88],[1.47,2.66,.16],'#809084',2);
      box(m,[s*.75,.34,27.78],[1.33,.59,.058],'#92978a');
      box(m,[s*.78,1.82,27.77],[.84,.84,.072],'#535f56');
      box(m,[s*.78,1.82,27.719],[.72,.70,.04],'#a5b7a4',.17);
      tube(m,[s*.22,.99,27.68],[s*1.19,.99,27.68],.03,.03,steel,12);
    }
    box(m,[0,2.76,27.81],[3.19,.14,.22],copper);
    box(m,[0,2.99,27.80],[.64,.23,.16],'#68786b');
    box(m,[0,2.99,27.69],[.47,.12,.06],lamp,.61);
    // Perforated benches, bolted seats, back rails and dividers for families.
    for(const z of [-12,-5,9,15]){
      for(const dz of [-1.18,1.18]){
        // The pressed feet span the seat slats. Gussets run from the
        // mounting flange up to the crosspiece under the seat.
        box(m,[-7.205,.023,z+dz],[.645,.056,.255],steel);
        for(const end of [-1,1]){
          const x=-7.205+end*.24;
          for(const d of [-.083,.083])tube(m,[x,.05,z+dz+d],[x,.073,z+dz+d],.025,.022,copper,6);
          tube(m,[-7.205,.154,z+dz],[x,.406,z+dz],.037,.026,copper,12);
        }
        tube(m,[-7.205,.047,z+dz],[-7.205,.115,z+dz],.109,.078,copper,20);
        tube(m,[-7.205,.10,z+dz],[-7.205,.41,z+dz],.07,.055,steel,16);
        box(m,[-7.205,.401,z+dz],[.617,.047,.109],steel);
      }
      for(let i=0;i<4;i++)box(m,[-7.43+i*.15,.46,z],[.122,.074,3.13],'#9a7556');
      for(const dz of [-1.48,0,1.48]){
        box(m,[-7.265,.406,z+dz],[.57,.038,.047],steel);
        tube(m,[-7.50,.393,z+dz],[-7.58,.92,z+dz],.035,.035,copper,14);
        for(const y of [.69,.83])tube(m,[-7.585,y,z+dz],[-7.606,y,z+dz],.019,.015,steel,8);
        tube(m,[-7.10,.402,z+dz],[-7.10,.63,z+dz],.022,.022,copper,12);
        tube(m,[-7.1,.63,z+dz],[-7.53,.63,z+dz],.024,.024,copper,10);
      }
      for(const y of [.69,.83])box(m,[-7.56,y,z],[.06,.112,3.12],'#916a4b');
    }
    // Intake station, supply shelves and an angled thumb reader at working height.
    for(const x of [-3.55,-2.48])for(const z of [4.85,5.57])tube(m,[x,.02,z],[x,.94,z],.052,.052,steel,10);
    panel([-3.01,.95,5.21],[1.43,.095,1.02],copper,3);
    box(m,[-3.11,.49,5.26],[1.0,.73,.57],paint);
    for(const y of [.31,.59]){box(m,[-3.10,y,4.945],[.93,.23,.08],'#7e8b83');box(m,[-3.1,y+.04,4.895],[.27,.032,.047],copper)}
    const reader=[-2.56,1.03,4.87];
    box(m,reader,[.24,.076,.29],'#404848');
    box(m,add(reader,[0,.041,0]),[.19,.012,.225],'#202e30');
    box(m,add(reader,[0,.049,0]),[.165,.01,.176],'#415e60',.12);
    for(const dx of [-.102,.102])for(const dz of [-.119,.119])
      tube(m,add(reader,[dx,.038,dz]),add(reader,[dx,.043,dz]),.008,.008,titanium,10);
    const wire=[[-2.60,1.031,5.02],[-2.65,1.003,5.14],[-2.65,1.003,5.42],[-2.53,1.003,5.55],[-2.47,.97,5.74],[-2.49,.58,5.75],[-2.50,.51,5.58]];
    for(let i=1;i<wire.length;i++)tube(m,wire[i-1],wire[i],.011,.011,'#514c41',8);
    // Thin stacked intake forms carry ruled fields, a brass clip and a pencil.
    for(let i=0;i<3;i++)box(m,[-3.33+.013*i,1.005+i*.006,5.28],[.255,.005,.36],'#c6c3af',0,.023*i);
    for(let row=0;row<10;row++){
      const z=5.15+row*.023;
      box(m,[-3.32,1.0201,z],[.177,.001,.0017],'#808783',0,.045);
      if(row<5)box(m,[-3.374+row*.003,1.021,z+.008],[.044+row*.004,.001,.0020],'#6a726f',0,.045);
    }
    box(m,[-3.313,1.024,5.43],[.055,.008,.018],'#9b8558');
    tube(m,[-3.095,1.004,5.15],[-3.044,1.004,5.32],.004,.004,'#9e7545',8);
    tube(m,[-3.095,1.004,5.15],[-3.098,1.004,5.14],.004,.0006,'#4a443a',8);
    // Wheelchairs and a folding luggage rack share the covered waiting bay.
    for(const z of [-4.8,9.0]){
      for(const x of [-8.58,-8.0]){
        tube(m,[x,.13,z-.40],[x,.54,z+.28],.020,.023,'#8d9188',10);
        tube(m,[x,.13,z+.30],[x,.54,z-.31],.021,.023,'#8d9188',10);
        tube(m,[x,.37,z+.16],[x,.98,z+.28],.020,.018,'#8d9188',10);
        const hub=[x,.307,z+.18];tube(m,add(hub,[-.045,0,0]),add(hub,[.045,0,0]),.046,.046,steel,12);
        for(let j=0;j<24;j++){
          const a=j*TAU/24,b=(j+1)*TAU/24;
          const edge=t=>[x,.307+.293*Math.sin(t),z+.18+.293*Math.cos(t)];
          tube(m,edge(a),edge(b),.016,.016,'#4a4b47',8);
          if(j%3===0)tube(m,hub,edge(a),.004,.004,titanium,6);
        }
        tube(m,[x-.043,.084,z-.38],[x+.043,.084,z-.38],.082,.082,'#494b48',16);
      }
      box(m,[-8.29,.50,z-.03],[.55,.044,.51],'#536a65');
      box(m,[-8.29,.745,z+.232],[.55,.43,.045],'#5d6e66');
      for(const x of [-8.58,-8])tube(m,[x,.60,z-.29],[x,.60,z+.22],.028,.028,'#55574f',12);
    }
    // Personal effects stay by the benches while their owners are at the desk.
    for(const [x,z,wide,tone] of [[-6.45,-4,.52,'#825f4c'],[-6.25,-4.73,.37,'#6f7878'],[-6.55,8.65,.48,'#677050']]){
      box(m,[x,.22,z],[wide,.40,.31],tone);
      for(const dx of [-.32,.32]){
        box(m,[x+dx*wide,.221,z],[.029,.405,.32],'#514c43');
        box(m,[x+dx*wide,.30,z-.17],[.045,.036,.02],copper);
      }
      for(const dx of [-.069,.069])tube(m,[x+dx,.425,z],[x+dx,.48,z],.012,.012,'#5a4b3b',9);
      tube(m,[x-.069,.48,z],[x+.069,.48,z],.014,.014,'#65503d',10);
    }
    // Ward marker faces the landing lane. Its metal backing, raised enamel
    // cross and two shielded lamps read from the approaching stretcher.
    box(m,[0,4.65,21.89],[2.1,.75,.12],'#3e4947');
    box(m,[0,4.65,21.81],[1.95,.65,.05],'#e1d6b4');
    box(m,[-.54,4.65,21.774],[.14,.49,.055],'#966047');
    box(m,[-.54,4.65,21.77],[.45,.145,.067],'#966047');
    for(let k=0;k<3;k++)box(m,[.30,4.79-k*.13,21.767],[.62-.1*k,.042,.044],'#557069');
    // The front marker is edge-on from the bar. Hang a second light box
    // perpendicular to the wall, above stretcher height, for families
    // watching the closed doors from the west gallery.
    const sx=-3.26,sy=3.15,sz=20.71;
    panel([sx,sy+.15,21.945],[.43,1.51,.105],copper,3);
    for(const y of [sy-.205,sy+.205])
      tube(m,[sx,y,21.91],[sx,y,sz+.93],.046,.046,steel,12);
    tube(m,[sx,sy+.79,21.90],[sx,sy+.33,sz-.64],.032,.032,copper,12);
    box(m,[sx,sy,sz],[.21,.685,1.95],charcoal);
    box(m,[sx-.109,sy,sz],[.035,.615,1.89],copper);
    box(m,[sx-.13,sy,sz],[.021,.552,1.821],'#163f43',.23);
    for(const dz of [-.923,.923])for(const dy of [-.277,.277])
      tube(m,[sx-.125,sy+dy,sz+dz],[sx-.148,sy+dy,sz+dz],.014,.013,titanium,8);
    const lit='#ffe5a9',face=sx-.15;
    box(m,[face,sy,sz+.637],[.02,.37,.126],lit,1.45);
    box(m,[face,sy,sz+.637],[.023,.126,.37],lit,1.45);
    box(m,[face,sy,sz+.36],[.018,.423,.012],'#a4cbb8',.6);
    // Continuous stencil strokes, in em units. Keep the counters clear
    // after the lettering is foreshortened through the pressure glass.
    const strokes=[
      [[[0,1],[.18,0],[.4,.61],[.62,0],[.8,1]]],
      [[[0,0],[.28,1],[.34,1],[.62,0]],[[.09,.34],[.53,.34]]],
      [[[0,0],[0,1],[.43,1],[.57,.87],[.57,.62],[.43,.49],[0,.49]],[[.32,.49],[.59,0]]],
      [[[0,0],[0,1],[.39,1],[.58,.8],[.58,.2],[.39,0],[0,0]]]
    ];
    for(const [k,glyph] of strokes.entries())for(const path of glyph){
      const point=(u,v)=>[face,sy+.31*(v-.5),sz+.263-.31*([0,1,1.82,2.65][k]+u)];
      for(let j=1;j<path.length;j++){
        const [a,b]=path[j-1],[c,d]=path[j],dx=c-a,dy=d-b,r=.064/Math.hypot(dx,dy);
        const x=dx*r,y=dy*r;
        quad(m,point(a-x+y,b-y-x),point(a-x-y,b-y+x),point(c+x-y,d+y+x),
          point(c+x+y,d+y-x),lit,1.32,[sx,sy,sz]);
      }
    }
    // Caged guide lights and their feed run down the wall by the
    // stretcher rails. They stay above the reach of the bench backs.
    for(const x of [-6.2,6.2]){
      tube(m,[x,2.11,21.94],[x,5.13,21.94],.027,.027,copper,12);
      for(const y of [2.88,3.60,4.32,5.04])box(m,[x,y,21.94],[.12,.047,.127],steel);
      box(m,[x,2.19,21.95],[.31,.69,.12],charcoal);
      for(const y of [1.942,2.438]){
        tube(m,[x,y,21.95],[x,y,21.739],.053,.053,copper,12);
        tube(m,[x,y-.046,21.736],[x,y+.046,21.736],.143,.143,copper,20);
      }
      tube(m,[x,1.98,21.736],[x,2.4,21.736],.094,.094,'#ffae52',24,1.63);
      for(let i=0;i<8;i++){
        const a=i*TAU/8,u=x+.122*Math.cos(a),v=21.736+.122*Math.sin(a);
        tube(m,[u,1.98,v],[u,2.4,v],.008,.008,copper,6);
      }
    }
    // Two continuous stretcher guards and their wall saddles terminate
    // short of the moving jamb. A coved plinth meets the floor below.
    panel([-7.35,.127,21.94],[9.17,.264,.119],paint,2);
    for(const y of [.49,.98]){
      for(let k=0;k<=7;k++){
        const x=-2.95-k*1.26;
        box(m,[x,y,21.968],[.14,.21,.064],steel);
        tube(m,[x,y,21.95],[x,y,21.80],.034,.034,copper,10);
      }
      tube(m,[-11.85,y,21.80],[-2.88,y,21.80],.047,.047,titanium,12);
      tube(m,[-2.88,y,21.80],[-2.88,y,22],.047,.047,titanium,12);
    }
    return m;
  }
  function hearthStretcher(){
    let m=mesh();const ivory='#c6c1a7',frame='#87928a',rubber='#484a44';m.closedSolids=true;
    for(const x of [-.338,.338]){
      tube(m,[x,.32,-.82],[x,.32,.82],.043,.043,frame,14);
      for(const side of [-1,1]){
        const end=side*.83;
        tube(m,[x,.22,end],[x,.34,end],.051,.047,frame,14);
        tube(m,[x,.34,end],[x,.77,-side*.51],.028,.031,frame,12);
        tube(m,[x,.758,end],[x,.98,end+side*.15],.022,.022,frame,10);
        tube(m,[x,.98,end+side*.15],[x,.98,end+side*.24],.022,.022,frame,10);
      }
      tube(m,[x,.77,-1.01],[x,.77,1.01],.043,.043,frame,16);
      for(const z of [-.53,.48])tube(m,[x,.81,z],[x,1.036,z],.024,.024,frame,12);
      tube(m,[x,1.036,-.53],[x,1.036,.48],.028,.028,ivory,12);
    }
    for(const s of [-1,1]){
      const z=s*1.07;
      tube(m,[-.338,.98,z],[.338,.98,z],.029,.029,frame,16);
      for(const x of [-.18,.18])tube(m,[x-.081,.98,z],[x+.081,.98,z],.034,.034,rubber,16);
      tube(m,[-.338,.32,s*.80],[.338,.32,s*.80],.036,.036,frame,12);
    }
    box(m,[0,.74,0],[.637,.078,1.93],frame);
    const chassis=m;m=mesh();chassis.bedding=m;
    // Rounded shoulders and squared ends of the stitched mattress, not a flat slab.
    const bed=deck=>Array.from({length:32},(_,i)=>{
      const a=TAU*i/32;
      return [.337*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.31,deck,.99*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.31];
    });
    const top=bed(.857),bottom=bed(.778);join(m,bottom,top,ivory);cap(m,top,ivory,0,[0,.80,0]);cap(m,bottom,ivory,0,[0,.80,0]);
    for(let i=0;i<top.length;i++)tube(m,top[i],top[(i+1)%top.length],.007,.007,'#978d72',8);
    // The rescue blanket lies over shoulders, hips, knees and separated boots.
    // A ridge across the splinted leg runs under Rook’s belt and metal buckle.
    const crossSections=[[-.72,.16,.12],[-.64,.234,.21],[-.48,.255,.252],[-.29,.226,.227],[-.12,.201,.168],[.04,.184,.181],[.26,.165,.162],[.45,.161,.15],[.61,.151,.135],[.78,.145,.14],[.89,.13,.16]];
    let previous;
    for(const [index,[z,width,height]] of crossSections.entries()){
      const loop=Array.from({length:32},(_,i)=>{
        const a=TAU*i/32,x=width*Math.cos(a),upper=Math.max(0,Math.sin(a));
        const creases=.009*Math.sin(5*a+z*11)+.004*Math.sin(11*a-z*19);
        const cleft=Math.exp(-((x/.053)**2))*clamp((z-.12)/.41,0,1)*.074;
        return [x,.87+(Math.sin(a)>0?(height+creases-cleft)*upper:.010*Math.sin(a)),z];
      });
      if(previous)join(m,previous,loop,index%4===1?'#945f49':'#a26b52',-1);
      if(!index||index===crossSections.length-1)cap(m,loop,'#9c836e',0,[0,.89,z+(index?-.1:.1)]);
      previous=loop;
    }
    for(const x of [-.173,-.013])tube(m,[x,.921,.06],[x,.95,.79],.015,.015,'#93693d',10);
    for(const z of [.27,.56]){
      const path=[[-.176,.923,z],[-.153,.983,z],[-.092,1.012,z],[-.039,1.004,z],[-.007,.977,z]];
      for(let i=1;i<path.length;i++)tube(m,path[i-1],path[i],.018,.018,'#534438',8);
      box(m,[-.15,.987,z],[.045,.021,.051],frame);
    }
    // Pillow and worn folded cover below the patient's head.
    deckContour(m,[0,.872,-.795],[[0,.131,.096],[.016,.17,.141],[.048,.168,.141],[.069,.112,.103]],'#c5bc9f',24);
    return chassis;
  }
  function hearthWardLeaf(){
    const m=mesh();m.surfaceAtlas='art/hearth-apron-materials.webp';m.closedSolids=true;
    box(m,[0,2.02,0],[2.36,4.04,.17],'#57756b');
    mapSurfaceTriangles(m,0,m.p.length,(x,y,z,c)=>Math.abs(c[2])>.08?atlasQuarter(2,.5+x/2.36,1-y/4.04):null);
    box(m,[0,2.27,-.107],[1.28,.72,.12],charcoal);
    box(m,[0,2.27,-.184],[1.12,.55,.035],'#7e9b94',.12);
    for(const x of [-.49,.49])box(m,[x,2.27,-.214],[.037,.54,.043],titanium);
    box(m,[0,.42,-.095],[2.23,.66,.07],'#8e9687');return m;
  }
  function admissionThumb(){
    const m=mesh();
    deckContour(m,[0,0,0],[[-1.06,.40,.35],[-.95,.79,.67],[-.70,.89,.72],
      [-.38,.93,.79],[-.15,.99,.81],[.04,.89,.73],[.12,.43,.38]],'#ad8263',16);
    mapSurfaceTriangles(m,0,m.p.length,(x,y,z)=>atlasQuarter(0,.47+x*.020,.724-y*.023+z*.008));
    return m;
  }
  function admissionReader(state){
    const m=mesh(),ink=state==='signed'?'#86c99d':state==='reading'?'#e4c688':'#698d8b';
    const y=1.086;
    // A fingerprint guide etched into the reader glazing, with broken ridges
    // around the thumb pad and status lights clear of the hand.
    for(let k=0;k<4;k++){
      const a0=-1.97+k*.18,a1=2.42-k*.12;
      const point=a=>[-2.56+(.015+.007*k)*Math.cos(a),y,4.87+(.024+.009*k)*Math.sin(a)];
      for(let j=0;j<16;j++)tube(m,point(a0+(a1-a0)*j/16),point(a0+(a1-a0)*(j+1)/16),.0011,.0011,ink,6,.43);
    }
    for(let i=0;i<4;i++)box(m,[-2.607+i*.032,y,4.942],[.021,.002,.005],state==='waiting'&&i>0?'#3e5652':ink,.48);
    return m;
  }
  function receivingFloorTile(m,x,z){
    const cx=x*4,cz=z*4,half=1.985,finish=((x+4)*7+(z+3)*11)%8;
    function slab(left,right){
      const start=m.p.length;
      box(m,[(left+right)/2,-.13,cz],[right-left,.24,2*half],'#484b49');
      mapSurfaceTriangles(m,start,m.p.length,(px,y,pz,center)=>{
        if(center[1]<-.011)return null;
        let u=.5+(px-cx)/4,v=.5+(pz-cz)/4;
        if(finish&1)[u,v]=[v,u];
        return [1+(finish&2?1-u:u),finish&4?1-v:v];
      });
    }
    if(Math.abs(x)!==1){slab(cx-half,cx+half);return}
    const drain=x*3.45;
    slab(cx-half,drain-.21);slab(drain+.21,cx+half);
    box(m,[drain,-.19,cz],[.42,.12,3.97],'#252722');
    for(const side of [-1,1]){
      box(m,[drain+side*.191,-.069,cz],[.038,.12,3.97],'#797976');
      box(m,[drain+side*.155,-.047,cz],[.035,.023,3.97],dark);
    }
    for(let k=0;k<4;k++){
      const mid=cz-1.5+k;
      for(let bar=-3;bar<=3;bar++)
        box(m,[drain,-.022,mid+bar/7],[.342,.026,.032],'#727470');
    }
  }
  function custodyBay(){
    const m=mesh(),rail='#83909a',paint='#b79c69';
    // Every wall, floor tile and fitting in this room is a closed solid.
    m.closedSolids=true;
    m.surfaceAtlas='art/deck-bay-materials.webp';
    for(let x=-4;x<=4;x++)for(let z=-3;z<=5;z++)receivingFloorTile(m,x,z);
    for(const side of [-1,1]){
      box(m,[side*2.1,.012,4],[.10,.018,24],paint);
      for(let z=-7;z<=15;z+=2){
        box(m,[side*2.42,.018,z],[.28,.02,.5],z%4?'#cbb17e':'#707f87');
        box(m,[side*10.5,.09,z],[.19,.12,.75],ice,.7);
      }
      box(m,[side*16.6,4.8,5],[.55,9.6,35],dark);
      for(let z=-9;z<=19;z+=7){
        const panel=m.p.length;
        box(m,[side*16.17,3.4,z+2.9],[.35,6.5,5.6],'#505c63');
        mapSurfaceTriangles(m,panel,m.p.length,(x,y,pz,center)=>Math.abs(center[0])<16.01?atlasQuarter(3,(pz-z-.1)/5.6,(6.65-y)/6.5):null);
        for(let y of [1.2,1.5,5.8])tube(m,[side*15.84,y,z],[side*15.84,y,z+7],.09,.09,y===1.5?paint:titanium,8);
        box(m,[side*15.84,4.8,z+2.8],[.18,.19,2.85],amber,.85);
        box(m,[side*16,4,z],[.66,8,.72],steel);
        tube(m,[side*16,6,z],[side*12,9,z],.35,.25,rail,6);
        box(m,[side*14,8.4,z],[3.7,.16,.35],ice,.75);
      }
    }
    box(m,[0,9.5,5],[36,.45,33],dark);
    for(let z=-9;z<21;z+=6){
      box(m,[0,9.05,z],[34,.55,.45],steel);
      for(let x=-12;x<=12;x+=6)box(m,[x,8.74,z],[2.4,.06,.27],ice,.88);
    }
    for(const side of [-1,1]){
      box(m,[side*11,4,19],[16,8.4,.7],steel);
      for(let x=0;x<4;x++){
        box(m,[side*(5.4+x*3.2),4.6,18.57],[2.85,2.2,.2],charcoal);
        box(m,[side*(5.4+x*3.2),5.0,18.43],[2.48,.98,.09],'#365769',.22);
        box(m,[side*(5.4+x*3.2),2.5,18.50],[2.58,.12,.3],amber,.55);
      }
      box(m,[side*3.3,2.6,18.8],[.32,5.2,.6],rail);
      box(m,[side*3.1,2.65,18.45],[.07,4.8,.12],ice,.7);
    }
    box(m,[0,6.6,19],[7.4,3.8,.72],dark);
    // Deep seal, matched clamping dogs and two inspection lights at the far end of the trolley run.
    box(m,[0,2.5,19.70],[6.3,5,.26],'#272b2e');
    for(const s of [-1,1]){
      const x=s*1.47,leaf=m.p.length;
      box(m,[x,2.37,19.40],[2.90,4.74,.30],'#77766d');
      mapSurfaceTriangles(m,leaf,m.p.length,(px,y,z,c)=>c[2]<19.26?
        atlasQuarter(1,.04+.42*(.5+(px-x)/2.90),.06+.88*(1-y/4.74)):null);
      box(m,[x,2.80,19.19],[2.01,1.23,.18],charcoal);
      box(m,[x,2.80,19.074],[1.74,.97,.11],'#546869');
      for(const dx of [-.48,0,.48])box(m,[x+dx,2.80,19.005],[.055,.98,.07],steel);
      for(const y of [.78,3.91]){
        tube(m,[s*.42,y,19.22],[s*2.61,y,19.22],.10,.10,'#635b4a',10);
        for(const px of [.49,2.50]){
          box(m,[s*px,y,19.17],[.31,.40,.19],titanium);
          tube(m,[s*px,y,19.10],[s*px,y,19.015],.083,.072,'#827357',8);
        }
      }
      // External actuator and brass piston share their axis and seat in the jamb.
      const base=[s*2.98,.21,18.54],elbow=[s*2.98,2.16,18.54],top=[s*2.76,3.57,18.54];
      tube(m,base,elbow,.17,.17,steel,16);
      tube(m,elbow,top,.087,.087,titanium,12);
      for(const pt of [base,elbow,top]){
        box(m,[pt[0],pt[1],18.93],[.42,.17,.84],charcoal);
        tube(m,[pt[0],pt[1],18.55],[pt[0],pt[1],18.38],.13,.12,'#9e8053',12);
      }
      const lx=s*3.68;
      box(m,[lx,3.25,18.54],[.49,1.06,.42],dark);
      tube(m,[lx,2.86,18.28],[lx,3.64,18.28],.127,.127,'#ffe3a2',16,.9);
      for(const y of [2.84,3.08,3.42,3.66])tube(m,[lx,y,18.28],[lx,y+.045,18.28],.166,.166,'#786a52',12);
      for(const dx of [-.11,.11])tube(m,[lx+dx,2.87,18.17],[lx+dx,3.67,18.17],.014,.014,steel,6);
    }
    box(m,[0,4.91,18.83],[6.41,.28,.85],rail);
    box(m,[0,4.73,18.50],[2.85,.09,.19],'#ffe6aa',.88);
    for(let z=4;z<=14;z+=2.9){
      box(m,[11,1.1,z],[2.75,2.2,2.3],'#58656a');
      for(let x of [-1.02,1.02])box(m,[11+x,1.13,z],[.14,2.31,2.38],titanium);
      box(m,[11,1.5,z-1.18],[.79,.19,.09],amber,.22);
    }
    // The receiving aisle ends beside a pressure door with two armored leaves.
    // The wheel route stays open between this work area and the opposite lockers.
    const doorZ=13.5;
    box(m,[-15.46,1.74,doorZ],[.39,3.48,3.7],charcoal);
    for(const side of [-1,1]){
      const z=doorZ+side*.83;
      const plate=m.p.length;
      box(m,[-15.19,1.56,z],[.23,3.04,1.59],'#69716d');
      mapSurfaceTriangles(m,plate,m.p.length,(px,y,pz,c)=>c[0]>-15.10?
        atlasQuarter(1,.08+.82*(pz-z+.80)/1.60,.03+.94*(3.08-y)/3.04):null);
      for(const dy of [.32,1.07]){
        const hinge=[-14.94,dy,z+side*.71];
        tube(m,hinge,add(hinge,[0,.19,0]),.083,.083,'#94866c',10);
        tube(m,add(hinge,[0,.14,0]),[-14.94,dy+.42,z-side*.50],.045,.071,steel,6);
      }
      box(m,[-14.99,2.28,z],[.18,.54,.87],dark);
      box(m,[-14.89,2.28,z],[.025,.36,.66],'#627c82',.12);
      box(m,[-15.04,.64,z],[.16,.88,1.19],'#4c5858');
      tube(m,[-15.02,1.68,doorZ+side*.20],[-14.88,1.68,doorZ+side*.20],.043,.04,titanium,10);
      tube(m,[-14.88,1.68,doorZ+side*.20],[-14.88,1.40,doorZ+side*.20],.035,.035,titanium,10);
      const jamb=doorZ+side*1.78;
      box(m,[-15.10,1.65,jamb],[.68,3.32,.28],steel);
      tube(m,[-14.92,3.18,jamb],[-14.92,3.52,jamb-side*.29],.155,.155,steel,8);
      tube(m,[-14.79,1.82,jamb+side*.37],[-14.79,2.19,jamb+side*.37],.112,.112,amber,14,.75);
      for(const y of [1.8,1.99,2.2])tube(m,[-14.79,y,jamb+side*.37],[-14.79,y+.031,jamb+side*.37],.13,.13,rail,12);
    }
    box(m,[-15.05,3.51,doorZ],[.72,.28,3.24],rail);
    box(m,[-14.78,3.32,doorZ],[.27,.09,1.63],amber,.72);
    // Portable oxygen bottle rack in the foreground of the receiving door.
    const rackX=-5.25,rackZ=13.35;
    box(m,[rackX,.15,rackZ],[1.15,.28,2.06],charcoal);
    for(const dx of [-.50,.50])for(const dz of [-.93,.93]){
      tube(m,[rackX+dx,.23,rackZ+dz],[rackX+dx,1.36,rackZ+dz],.038,.038,rail,10);
    }
    for(const dx of [-.50,.50])tube(m,[rackX+dx,1.35,rackZ-.93],[rackX+dx,1.35,rackZ+.93],.04,.04,rail,10);
    for(let i=0;i<3;i++){
      const z=rackZ-.62+i*.62,col=i===1?'#8b7350':'#748e85';
      const sections=[[.27,.175],[.31,.226],[.39,.247],[1.42,.247],[1.51,.224],[1.57,.155],[1.59,.065]];
      for(let j=1;j<sections.length;j++){
        const [lo,r0]=sections[j-1],[hi,r1]=sections[j];
        tube(m,[rackX,lo,z],[rackX,hi,z],r0,r1,col,16);
      }
      tube(m,[rackX,1.59,z],[rackX,1.72,z],.061,.043,'#a88956',12);
      tube(m,[rackX,1.70,z],[rackX+.17,1.70,z],.036,.041,'#a88956',10);
      for(const y of [.60,1.18])tube(m,[rackX,y,z],[rackX,y+.048,z],.25,.25,titanium,16);
    }
    // Closed equipment drawers on the wall beside the bottle stand.
    for(let i=0;i<3;i++){
      const z=6.5+i*1.48,x=-13.8;
      box(m,[x,.66,z],[1.22,1.29,1.42],'#536267');
      box(m,[x,1.34,z],[1.32,.11,1.46],titanium);
      for(let j=0;j<3;j++){
        const y=.30+j*.36;
        const drawer=m.p.length;
        box(m,[x+.62,y,z],[.07,.30,1.27],j===0?'#687377':'#768082');
        mapSurfaceTriangles(m,drawer,m.p.length,(px,py,pz,c)=>c[0]>x+.64?
          atlasQuarter(1,.06+.44*(pz-z+.635)/1.27,.57+.12*j+.10*(py-y+.15)/.30):null);
        tube(m,[x+.71,y+.035,z-.17],[x+.71,y+.035,z+.17],.024,.024,charcoal,8);
      }
    }
    // The armored opening and its shutter pocket are visible from the flight lane.
    for(const side of [-1,1]){
      box(m,[side*17.6,4.4,-13.9],[2.5,11.0,3.25],steel);
      box(m,[side*16.1,4.5,-13.7],[.47,8.9,1.5],charcoal);
      for(let j=0;j<5;j++){
        box(m,[side*17.5,.55+j*1.7,-15.58],[1.65,.8,.18],j%2?steel:paint);
        box(m,[side*15.6,.33,-12+j*5.4],[.48,.35,1.6],'#88cdb3',.75);
      }
    }
    box(m,[0,10.5,-13.6],[38,3.1,3.65],steel);
    for(const x of [-1.15,0,1.15])box(m,[x,10.6,-15.46],[.47,1.5,.19],ice,.68);
    for(const x of [-12,12])tube(m,[x,10.4,-14],[x,14.4,12],1.15,1.5,charcoal,8);
    // The bay sheet places the engineering atlas on the left and the 4 m steel scan on the right.
    for(let i=0;i<m.uv.length;i+=2)if(m.uv[i]!==undefined)m.uv[i]*=.5;
    return m;
  }
  function custodyBerth(){
    const room=cache.custodyBay??=custodyBay(),m=mesh();
    for(let i=0;i<room.p.length;i+=3){
      m.p.push(custodyMouth[0]-room.p[i],room.p[i+1]-custodyMouth[1],custodyMouth[2]-room.p[i+2]);
      m.n.push(-room.n[i],room.n[i+1],-room.n[i+2]);
    }
    m.c=room.c;m.e=room.e;m.uv=room.uv;m.surfaceAtlas=room.surfaceAtlas;return m;
  }
  function custodyShutter(){
    const m=mesh();
    box(m,[0,0,0],[32.8,1.15,.26],'#626f78');
    box(m,[0,-.35,.15],[32.2,.12,.1],charcoal);
    for(const x of [-12,-4,4,12])box(m,[x,.18,.16],[5.7,.28,.09],steel);
    return m;
  }
  // The two sealed transfer cases on the admissions cart have a deep
  // drawn shell. The corner radius continues through the bumper and lid.
  function wardCase(m,z){
    const gasket='#252e32',edge='#757b73',skin='#526976';
    const rim=(y,rx,rz,r)=>{
      const ring=[];
      for(let j=0;j<4;j++){
        const cx=(j===1||j===2?-1:1)*(rx-r),cz=(j<2?1:-1)*(rz-r);
        for(let i=0;i<=5;i++){
          const a=j*Math.PI/2+i*Math.PI/10;
          ring.push([cx+r*Math.cos(a),y,z+cz+r*Math.sin(a)]);
        }
      }
      return ring;
    };
    function shell(rows,c,tile=false){
      const start=m.p.length,rings=rows.map(([y,w])=>rim(y,w,w-.125,.058+w-.47));
      for(let i=1;i<rings.length;i++)join(m,rings[i-1],rings[i],c);
      const middle=[0,(rows[0][0]+rows.at(-1)[0])*.5,z];
      cap(m,rings[0],c,0,middle);cap(m,rings.at(-1),c,0,middle);
      if(tile)mapSurfaceTriangles(m,start,m.p.length,(x,y,d,center)=>{
        // Unwrap the long and short walls separately. Reserve the upper
        // atlas strip for the actual service hatches on the case ends.
        const roof=center[1]>1.0059||Math.abs(center[1]-rows[0][0])<1e-6;
        const along=Math.abs(center[0])>.418?(d-z)/.69:x/.94;
        return atlasQuarter(3,.5+.91*(roof?x/.94:along),roof?.60+.67*(d-z)/.69:.32+1.48*(.94-y));
      });
    }
    shell([[.53,.461],[.54,.483],[.565,.483],[.585,.466]],gasket);
    shell([[.58,.461],[.599,.47],[.913,.47],[.924,.462]],skin,true);
    shell([[.921,.474],[.939,.474]],gasket);
    shell([[.937,.476],[.95,.482],[.962,.48],[.968,.465]],edge);
    shell([[.965,.464],[.989,.464],[1.006,.442]],skin,true);
    for(const s of [-1,1]){
      // Recessed catches pivot around the pin below the lid.
      for(const end of [-1,1]){
        const d=z+.219*end;
        box(m,[.474*s,.871,d],[.016,.178,.086],gasket);
        for(const y of [.826,.935])tube(m,[.492*s,y,d-.042],[.492*s,y,d+.042],.011,.011,edge,12);
        box(m,[.493*s,.877,d],[.013,.085,.051],titanium);
        box(m,[.499*s,.839,d],[.009,.021,.052],amber);
      }
      // A pressed sleeve holds the faded life support stencil on each
      // side. The writing faces outward on both left and right walls.
      const card=m.p.length;
      box(m,[.473*s,.754,z],[.015,.122,.313],edge);
      mapSurfaceTriangles(m,card,m.p.length,(x,y,d,mid)=>Math.abs(mid[0])>.480?
        atlasQuarter(0,.68+.58*s*(d-z)/.313,.541-.22*(y-.754)/.122):null);
      for(const dx of [-.298,.298]){
        box(m,[dx,.753,z+s*.346],[.05,.336,.012],edge);
        box(m,[dx,.99,z],[.051,.043,.666],edge);
      }
      for(const h of [.634,.863]){
        box(m,[0,h,z+s*.35],[.508,.021,.021],gasket);
        box(m,[0,h+.006,z+s*.36],[.502,.008,.009],steel);
      }
      box(m,[.127*s,1.018,z],[.046,.052,.066],steel);
      tube(m,[s*.099,1.037,z],[s*.16,1.037,z],.025,.025,edge,14);
    }
    tube(m,[-.102,1.037,z],[.102,1.037,z],.019,.019,charcoal,16);
  }
  function apronServiceCart(type,finish){
    const m=mesh(),paint=['#a89871','#7f938d','#a07452','#858d9b'][finish];
    m.surfaceAtlas='art/deck-engineering.webp';
    const ward=type==='ward';
    for(const side of [-1,1]){
      if(ward){
        // Keep the chassis inboard of the tire. Only the axle reaches
        // the hub. The two channels sit below the carrying deck.
        box(m,[side*.405,.352,0],[.119,.118,1.87],steel);
        box(m,[side*.405,.31,0],[.135,.023,1.87],charcoal);
      }else box(m,[side*.52,.38,0],[.15,.17,1.87],steel);
      for(const z of [-.65,.65]){
        const at=x=>[side*x,.20,z];
        if(ward){
          // Rounded tire shoulders, recessed rim, bearing and lug nuts.
          const ring=(x,r)=>Array.from({length:32},(_,i)=>[side*x,.20+r*Math.cos(i*TAU/32),z+r*Math.sin(i*TAU/32)]);
          const rows=[[.48,.14],[.48,.177],[.492,.195],[.505,.20],[.597,.20],[.61,.195],[.62,.176],[.62,.14]];
          for(let i=1;i<rows.length;i++)join(m,ring(...rows[i-1]),ring(...rows[i]),'#24292a');
          tube(m,at(.48),at(.622),.142,.142,steel,32);
          tube(m,at(.622),at(.627),.114,.106,'#384040',32);
          tube(m,at(.627),at(.648),.068,.049,titanium,20);
          for(let i=0;i<6;i++){
            const offset=[0,.088*Math.cos(i*TAU/6),.088*Math.sin(i*TAU/6)];
            tube(m,add(at(.627),offset),add(at(.639),offset),.012,.012,steel,6);
          }
        }else{
          tube(m,at(.48),at(.62),.20,.20,'#373b39',16);
          tube(m,at(.62),at(.635),.128,.124,steel,12);
          tube(m,at(.636),at(.647),.057,.048,titanium,8);
        }
        if(ward){
          tube(m,at(.328),at(.495),.036,.036,steel,16);
          for(const k of [-1,1])tube(m,at(.404),[side*.404,.34,z+k*.151],.043,.031,titanium,10);
        }else tube(m,at(.50),[side*.50,.42,z-.09],.047,.038,titanium,8);
      }
      tube(m,[side*.43,.45,.83],[side*.43,1.03,1.0],.035,.035,steel,10);
    }
    tube(m,[-.43,1.03,1],[.43,1.03,1],.035,.035,titanium,10);
    const deck=m.p.length;
    box(m,[0,.47,0],[1.12,.12,1.91],charcoal);
    mapSurfaceTriangles(m,deck,m.p.length,(x,y,z,c)=>c[1]>.52?atlasQuarter(2,.28+.44*(x+.56)/1.12,.20+.59*(z+.955)/1.91):null);
    if(type==='bottles'){
      for(const side of [-1,1]){
        const x=side*.24;
        tube(m,[x,.54,-.60],[x,.54,.61],.077,.077,steel,10);
        tube(m,[x,.80,-.59],[x,.80,.44],.224,.224,paint,20);
        tube(m,[x,.80,-.68],[x,.80,-.59],.14,.224,paint,20);
        tube(m,[x,.80,.44],[x,.80,.58],.224,.084,paint,20);
        tube(m,[x,.80,.58],[x,.80,.70],.065,.052,'#a38251',10);
        for(const z of [-.42,.27])tube(m,[x,.80,z],[x,.80,z+.044],.231,.231,titanium,16);
        tube(m,[x-.073,.80,.68],[x+.073,.80,.68],.018,.018,'#ad6245',8);
      }
    }else if(type==='samples'||ward){
      if(ward){
        tube(m,[-.37,1.03,1],[.37,1.03,1],.044,.044,charcoal,20);
        for(const s of [-1,1]){
          box(m,[s*.563,.469,0],[.022,.093,1.875],'#414848');
          for(const z of [-.79,.79])box(m,[s*.575,.469,z],[.009,.052,.145],'#edbc69');
          for(let i=0;i<6;i++){
            const z=-.58+.232*i;
            tube(m,[s*.57,.471,z],[s*.584,.471,z],.013,.012,titanium,6);
          }
        }
      }
      for(const z of [-.47,.40]){
        if(ward){wardCase(m,z);continue;}
        const panel=m.p.length;
        box(m,[0,.77,z],[.94,.47,.69],paint);
        mapSurfaceTriangles(m,panel,m.p.length,(x,y,pz,c)=>c[1]>1?atlasQuarter(1,.09+.7*(x+.47)/.94,.73+.15*(pz-z+.345)/.69):null);
        for(const x of [-.32,.32]){
          box(m,[x,.78,z],[.045,.49,.71],titanium);
          box(m,[x,.87,z-.36],[.088,.11,.038],'#8e7855');
        }
        tube(m,[-.15,1.035,z],[.15,1.035,z],.024,.024,charcoal,10);
      }
    }else{
      const housing=m.p.length;
      box(m,[0,.80,.35],[1.01,.55,.83],paint);
      mapSurfaceTriangles(m,housing,m.p.length,(x,y,z,c)=>Math.abs(c[0])>.50?
        atlasQuarter(3,.035+.81*(z+.07)/.83,.03+.47*(1.08-y)/.55):null);
      // Wound supply cable between the reel cheeks, with a stowed plug.
      for(const x of [-.42,.42]){
        tube(m,[x,.54,-.44],[x,.82,-.44],.051,.051,steel,8);
        tube(m,[x-.035,.81,-.44],[x+.035,.81,-.44],.271,.271,paint,20);
      }
      tube(m,[-.39,.81,-.44],[.39,.81,-.44],.204,.204,'#433f37',20);
      for(let i=0;i<10;i++){
        const x=-.37+i*.074;
        tube(m,[x,.81,-.44],[x+.053,.81,-.44],.218,.217,'#605448',20);
      }
      tube(m,[.34,.68,-.62],[.16,.58,-.81],.018,.018,'#605448',8);
      tube(m,[.16,.58,-.81],[.055,.58,-.81],.036,.031,titanium,8);
    }
    return m;
  }
  function apronCable(connector){
    const m=mesh();
    if(connector){
      tube(m,[0,0,0],[0,0,.78],.052,.052,'#9e7950',12);
      tube(m,[0,0,.78],[0,0,1],.046,.039,'#69645c',12);
    }else tube(m,[0,0,0],[0,0,1],.029,.029,'#4e4536',10);
    return m;
  }
  function boardingStair(height,side){
    const m=mesh(),steps=Math.max(4,Math.ceil(height/.215)),run=.26*steps,half=.34;
    m.wheelCentres=[];
    const treadMark=m.treadMark=mesh();
    for(const sign of [-1,1]){
      box(treadMark,[.054,0,sign*.045],[.032,.016,.004],'#d2b575');
      box(treadMark,[-.054,0,sign*.045],[.032,.012,.004],steel);
    }
    const rubber='#393a36',frame='#a4946c',tread='#778381';
    // The top landing extends from z=0 to .64. Each nosing covers the leading edge of its tread.
    for(const s of [-1,1]){
      const x=s*half;
      tube(m,[x,height-.10,.62],[x,.08,.62+run],.039,.047,frame,8);
      tube(m,[x,.14,.10],[x,.14,run+.43],.039,.039,steel,8);
      tube(m,[x,.14,.10],[x,height-.055,.10],.045,.045,frame,8);
      tube(m,[x,.18,.14],[x,height*.58,.62+run*.42],.023,.023,steel,8);
      for(const z of [.10,run+.40]){
        // The stair rolls away along local X. Fit the axle across that
        // travel and leave the tyre exposed between the two fork plates.
        for(const side of [-1,1])box(m,[x,.115,z+side*.055],[.064,.108,.014],steel);
        m.wheelCentres.push([x,.079,z]);
        tube(m,[x,.079,z-.044],[x,.079,z+.044],.079,.079,rubber,16);
        tube(m,[x,.079,z-.068],[x,.079,z+.068],.027,.027,titanium,12);
      }
      const railY=height+.76;
      tube(m,[x,height-.06,.64],[x,railY,.64],.024,.024,frame,8);
      tube(m,[x,.20,.64+run-.19],[x,1.01,.64+run-.19],.024,.024,frame,8);
      tube(m,[x,railY,.64],[x,1.01,.64+run-.19],.030,.030,frame,10);
      if(s===side){
        tube(m,[x,height-.03,.06],[x,railY,.06],.024,.024,frame,8);
        tube(m,[x,railY,.06],[x,railY,.64],.030,.030,frame,10);
      }
    }
    box(m,[0,height-.034,.32],[.73,.068,.64],tread);
    for(let i=1;i<=steps;i++){
      const y=height*(1-i/(steps+1)),z=.64+(i-.5)*.26;
      box(m,[0,y-.022,z],[.73,.044,.26],tread);
      box(m,[0,y-.013,z+.124],[.72,.030,.023],frame);
      for(const dz of [-.074,-.020,.034])box(m,[0,y+.003,z+dz],[.61,.006,.018],rubber);
    }
    return m;
  }
  function landingHydraulics(m,ankle,crown){
    const axis=sub(crown,ankle),length=Math.hypot(...axis);
    if(length<.18)return;
    const u=unit(axis),out=unit(cross(u,[0,0,1])),r=Math.min(.095,length*.12);
    const point=(h,d)=>add(add(ankle,scale(axis,h)),scale(out,d*r));
    // Threaded gland and wiper around the chrome rod, then the clamp bolts
    // and flexible brake hose on its outside. Both hangar views use these parts.
    for(const h of [.43,.46,.49])tube(m,point(h,0),point(h+.016,0),r*1.54,r*1.54,'#afa78c',12);
    for(const d of [-1,1]){
      tube(m,point(.51,1.1*d),point(.76,1.1*d),r*.20,r*.20,titanium,8);
      tube(m,point(.74,1.1*d),point(.78,1.1*d),r*.32,r*.32,'#96846a',6);
    }
    const path=[[.78,1.45],[.65,2.14],[.46,2.42],[.23,1.86],[.10,.75]];
    for(let i=1;i<path.length;i++)tube(m,point(...path[i-1]),point(...path[i]),r*.18,r*.18,'#433f38',8);
    tube(m,point(.76,1.45),point(.81,1.45),r*.34,r*.29,'#9a8463',8);
  }
  function parkedUndercarriage(sockets,height){
    const m=mesh();
    for(const socket of sockets){
      const [x,y,z]=socket,top=[x,height+y+.03,z],foot=[x*1.08,.065,z*1.035];
      const mid=add(midway(foot,top),[0,0,-.12]),axle=[foot[0],.16,foot[2]];
      box(m,foot,[.46,.13,.68],charcoal);box(m,[foot[0],.145,foot[2]],[.31,.055,.47],steel);
      for(const side of [-1,1]){
        tube(m,[foot[0]+side*.10,.18,foot[2]],[foot[0]+side*.19,.18,foot[2]],.056,.046,'#ad9670',12);
      }
      tube(m,axle,mid,.07,.084,titanium,12);
      tube(m,mid,top,.135,.158,steel,14);
      landingHydraulics(m,axle,top);
      tube(m,mid,add(mid,scale(sub(top,mid),.13)),.144,.145,amber,12);
      tube(m,add(top,[-.17,0,0]),add(top,[.17,0,0]),.12,.12,charcoal,12);
      for(const sign of [-1,1]){
        const knee=add(mid,[sign*.115,-.065,.19]);
        tube(m,add(axle,[sign*.105,0,0]),knee,.034,.042,steel,8);
        tube(m,knee,add(top,[sign*.11,-.04,.05]),.05,.042,titanium,8);
        tube(m,add(knee,[-.04,0,0]),add(knee,[.04,0,0]),.052,.052,charcoal,10);
      }
    }
    return m;
  }
  const landingFeet=Object.freeze([[0,2.35],[-1.7,-1.5],[1.7,-1.5]].map(Object.freeze));
  function landingGear(){
    const m=mesh();
    for(const [x,z] of landingFeet){
      const base=[x,.08,z],joint=[x*.83,.80,z-.25];
      tube(m,base,joint,.087,.11,titanium);
      tube(m,joint,[x*.72,1.7,z-.42],.15,.18,steel);
      landingHydraulics(m,base,[x*.72,1.7,z-.42]);
      tube(m,[x,.25,z],[x*.68,1.53,z+.35],.045,.07,amber);
      box(m,base,[.41,.16,.73],charcoal);
    }
    return m;
  }
  function custodyCart(){
    const m=mesh(),bar=m.grip={x:.313,y:1.12,z:-1.592,radius:.054};
    m.surfaceAtlas='art/deck-engineering.webp';
    // End plates stop inboard of the wheel wells. The fixed yokes straddle
    // the rolling sidewalls, with separate axle caps and inspection marks.
    for(const sign of [-1,1]){
      const x=sign*.686;
      box(m,[x,.36,0],[.114,.21,3.0],dark);
      box(m,[x+sign*.059,.326,0],[.007,.021,2.95],'#836347');
      for(const z of [-1.08,1.08]){
        box(m,[x,.297,z],[.161,.19,.245],steel);
        tube(m,[x,.27,z-.33],[x,.15,z],.037,.048,titanium,10);
        tube(m,[0,.23,z],[sign*1.024,.23,z],.038,.038,steel,12);
        box(m,[sign*.887,.494,z],[.309,.045,.234],'#5b6263');
        for(const u of [.765,1.012]){
          const a=sign*u;
          tube(m,[a-sign*.012,.23,z],[a+sign*.012,.23,z],.078,.078,'#51575c',20);
          for(const dir of [-1,1]){
            const foot=[a,.23,z+dir*.041],top=[a,.487,z+dir*.086];
            tube(m,foot,top,.025,.036,steel,8);
            tube(m,[a+sign*.021,.28,z+dir*.05],[a+sign*.031,.47,z+dir*.083],.005,.008,'#90928c',6);
          }
          box(m,[a,.459,z],[.038,.027,.19],dark);
          box(m,[a,.44,z],[.029,.011,.129],'#a97d45');
        }
        const cap=(d,e,r,col,n)=>tube(m,[sign*d,.23,z],[sign*e,.23,z],r,r,col,n);
        cap(1.024,1.032,.055,titanium,18);
        cap(1.032,1.046,.037,dark,6);
        cap(1.046,1.05,.018,'#ae7950',10);
        for(const dz of [-.075,.075])
          tube(m,[sign*.994,.513,z+dz],[sign*.994,.525,z+dz],.017,.017,titanium,6);
      }
    }
    for(const z of [-.82,.72]){
      box(m,[0,.34,z],[1.51,.12,.15],charcoal);
      for(const side of [-1,1]){
        const a=[side*.13,.49,z],b=[side*.44,.59,z],c=[side*.57,.74,z];
        tube(m,a,b,.074,.078,steel,12);tube(m,b,c,.078,.067,steel,12);
        tube(m,[c[0],c[1],z-.07],[c[0],c[1],z+.07],.084,.084,'#48443c',12);
      }
    }
    for(let i=0;i<4;i++){
      const z=-1.14+i*.76,base=m.p.length;
      box(m,[0,.457,z],[i===1||i===2?1.84:1.49,.095,.743],steel);
      mapSurfaceTriangles(m,base,m.p.length,(x,y,pz,center)=>center[1]>.5?atlasQuarter(2,(x+.92)/1.84,(pz-z+.372)/.744):null);
    }
    for(const x of [-.89,.89]){
      for(const z of [-.57,-.15,.26,.63]){
        box(m,[x,.44,z],[.072,.095,.15],'#997746');
        box(m,[x,.393,z+.087],[.06,.019,.042],charcoal);
      }
      tube(m,[x,.54,-1.38],[x,.54,1.25],.046,.046,titanium,16);
      box(m,[Math.sign(x)*.816,.468,-1.36],[.24,.077,.149],steel);
      tube(m,[x,.49,-1.36],[x,bar.y,bar.z],.042,.042,titanium,16);
      tube(m,[x,.499,-1.36],[x,.614,-1.406],.055,.055,steel,16);
      tube(m,[x,.598,-1.4],[x,.614,-1.406],.057,.057,'#a67c47',16);
      tube(m,[x-.055,bar.y,bar.z],[x+.055,bar.y,bar.z],.060,.060,steel,16);
    }
    tube(m,[-.89,bar.y,bar.z],[.89,bar.y,bar.z],.043,.043,titanium,24);
    // The grip coordinates also drive the medic's arm solver.
    for(const side of [-1,1]){
      const x=side*bar.x;
      const band=(a,b,r,col)=>tube(m,[x+a,bar.y,bar.z],[x+b,bar.y,bar.z],r,r,col,20);
      band(-.107,.107,.052,'#4c504b');
      for(const dx of [-.09,-.06,-.03,0,.03,.06,.09])band(dx,dx+.009,bar.radius,charcoal);
      for(const dir of [-1,1])band(dir*.107,dir*.119,.053,'#96714d');
    }
    box(m,[.69,1.11,bar.z],[.085,.12,.12],dark);
    const cable=[[.69,1.08,bar.z-.06],[.78,1.02,-1.647],[.86,.89,-1.57],[.86,.47,-1.39],[1.035,.42,-1.323],[1.036,.29,-1.11]];
    for(let j=1;j<cable.length;j++)tube(m,cable[j-1],cable[j],.011,.011,'#433e35',8);
    return m;
  }
  function custodyWheel(){
    const m=mesh(),tread='#272a2c',flank='#303339';
    // A turned profile gives twin rubber contact bands, a relief groove,
    // a rounded shoulder and a recessed hub. Keep the .23 m rolling radius
    // shared by the stretcher, yard carrier and transfer trolley.
    const radial=(x,r,n=40)=>Array.from({length:n},(_,i)=>[x,r*Math.cos(TAU*i/n),r*Math.sin(TAU*i/n)]);
    const strip=(a,r,b,s,tone)=>join(m,radial(a,r),radial(b,s),tone);
    strip(-.012,.22,.012,.22,'#1c1d21');
    for(const sign of [-1,1]){
      // The lip folds back towards the axle. Its exposed side and the
      // two flat rings face out along X even when their radius decreases.
      const face=(x,r,y,s,tone)=>{
        if(r<=s)return strip(sign*x,r,sign*y,s,tone);
        const A=radial(sign*x,r),B=radial(sign*y,s);
        for(let i=0;i<A.length;i++){
          const j=(i+1)%A.length;
          quad(m,A[i],A[j],B[j],B[i],tone,0,add(A[i],[-sign,0,0]));
        }
      };
      face(.012,.22,.018,.23,flank);
      face(.018,.23,.055,.23,tread);
      face(.055,.23,.072,.222,'#34373a');
      face(.072,.222,.08,.201,flank);
      face(.08,.201,.08,.17,tread);
      face(.08,.17,.086,.163,'#646362');
      face(.086,.163,.086,.149,titanium);
      face(.086,.149,.073,.139,steel);
      const disc=(from,to,r,tone,n=24)=>tube(m,[sign*from,0,0],[sign*to,0,0],r,r,tone,n);
      disc(.054,.073,.14,dark);
      disc(.074,.088,.078,steel);
      disc(.088,.099,.057,'#777975');
      for(let i=0;i<8;i++){
        const a=TAU*i/8,c=Math.cos(a),s=Math.sin(a);
        tube(m,[sign*.078,.068*c,.068*s],[sign*.078,.141*c,.141*s],.019,.012,'#616768',6);
        tube(m,[sign*.088,.069*c,.069*s],[sign*.093,.069*c,.069*s],.008,.008,titanium,6);
      }
      box(m,[sign*.083,.188,0],[.012,.032,.025],amber,.16);
    }
    return m;
  }
  // Elliptical sections share tangent normals across garment seams and curved
  // skin. Each row gives height, half width, half depth and fore/aft offset.
  function deckContour(m,center,rows,tone,n=16,woven=false){
    // Extra sections let cloth gather and twist around the body between its anatomical landmarks.
    const sections=[];
    for(let j=0;j<rows.length;j++){
      const [y,w,d,z=0]=rows[j];
      if(woven&&j){
        const [py,pw,pd,pz=0]=rows[j-1],steps=Math.ceil((y-py)/.022);
        for(let k=1;k<steps;k++){
          const t=k/steps;sections.push([py+(y-py)*t,pw+(w-pw)*t,pd+(d-pd)*t,pz+(z-pz)*t]);
        }
      }
      sections.push([y,w,d,z]);
    }
    const rings=sections.map(([y,w,d,z])=>Array.from({length:n},(_,i)=>{
      const phi=TAU*i/n;
      const drape=Math.sin(3*phi+y*13);
      const fold=Math.sin(y*58+4*Math.cos(phi-.7)+2*Math.sin(2*phi+y*8));
      const gather=woven?.028*drape+.033*fold*(.55+.45*Math.cos(phi+12*y)):0;
      return add(center,[w*Math.cos(phi)*(1+gather),y,d*Math.sin(phi)*(1+gather)+z]);
    }));
    const last=rings.length-1,col=rgb(tone);
    const normals=rings.map((ring,j)=>ring.map((p,i)=>unit(cross(
      sub(rings[Math.min(last,j+1)][i],rings[Math.max(0,j-1)][i]),
      sub(ring[(i+1)%n],ring[(i+n-1)%n])))));
    function vertex(row,i){
      const normal=normals[row][i],crease=woven?1+Math.min(.075,normal[1]*.21):1;
      m.p.push(...rings[row][i]);m.n.push(...normal);m.c.push(...col.map(c=>c*crease));
      // Mode 11 uses negative material IDs for cloth. Skin, hair and hardware keep their own finish.
      m.e.push(woven?-1:0);
    }
    for(let j=0;j<last;j++)for(let i=0;i<n;i++){
      const k=(i+1)%n;
      vertex(j,i);vertex(j+1,i);vertex(j+1,k);vertex(j,i);vertex(j+1,k);vertex(j,k);
    }
    const inside=midway(mean(rings[0]),mean(rings[last]));
    cap(m,rings[0],tone,0,inside);cap(m,rings[last],tone,0,inside);
  }
  // The lining and gussets join the curved fabric to the garment, including
  // the underside of a hem as the leg swings past the camera.
  function deckPanel(m,center,rows,start,end,tone,edge,inset=.003,panel=null){
    const strips=rows.map(([y,w,d,z=0])=>Array.from({length:9},(_,i)=>{
      const a=start+(end-start)*i/8;
      return add(center,[Math.cos(a)*w,y,Math.sin(a)*d+z]);
    }));
    const lining=strips.map(strip=>strip.map((point,i)=>{
      const angle=start+(end-start)*i/8;
      return sub(point,[Math.cos(angle)*inset,0,Math.sin(angle)*inset]);
    }));
    const faceStart=m.p.length;
    for(let j=1;j<strips.length;j++)for(let i=1;i<strips[j].length;i++){
      quad(m,strips[j-1][i-1],strips[j][i-1],strips[j][i],strips[j-1][i],tone,-1,add(center,[0,rows[j][0],0]));
    }
    if(panel!=null){
      const mid=(start+end)/2,bottom=rows[0][0],height=rows.at(-1)[0]-bottom;
      mapSurfaceTriangles(m,faceStart,m.p.length,(x,y,z)=>{
        const a=Math.atan2(z-center[2],x-center[0])-mid;
        const along=Math.atan2(Math.sin(a),Math.cos(a))/(end-start);
        return atlasQuarter(panel,.50+along*.60,.68-.44*(y-center[1]-bottom)/height);
      });
    }
    for(let j=1;j<strips.length;j++){
      const a=strips[j-1],b=strips[j],u=lining[j-1],v=lining[j];
      for(let i=1;i<b.length;i++){
        quad(m,u[i],v[i],v[i-1],u[i-1],edge,-1);
        if(j===1)quad(m,a[i-1],a[i],u[i],u[i-1],edge,-1);
        if(j===strips.length-1)quad(m,b[i],b[i-1],v[i-1],v[i],edge,-1);
      }
      quad(m,b[0],a[0],u[0],v[0],edge,-1);
      const last=b.length-1;
      quad(m,a[last],b[last],v[last],u[last],edge,-1);
    }
    const hem=strips[0];
    for(let i=1;i<hem.length;i++)tube(m,hem[i-1],hem[i],.0028,.0028,edge,5);
  }
  // Sweep a closed, flattened lock along its comb direction. The narrow
  // raised surface catches the deck lamps as the actor turns her head.
  function deckHairLock(m,sections,panel,patch,sides=5){
    // The measured scalp changes slope at the ears. Ease tight corners
    // before building the rings so their tangents follow a continuous
    // sweep. Preserve the two roots and the fitted surface underneath.
    if(m.faceFit){
      sections=sections.map((s,j)=>{
        if(!j||j===sections.length-1)return s;
        const mid=V.mix(sections[j-1].p,sections[j+1].p,.5);
        return {...s,p:V.mix(s.p,mid,.52)};
      });
    }
    // Textured locks can carry the local fibre direction in place of
    // the fallback colour. Encode it in [0,1] on each swept ring.
    const comb=m.boothPortrait===1;
    const color=rgb('#392d26'),rings=sections.map((s,j)=>{
      const tangent=unit(sub(sections[Math.min(sections.length-1,j+1)].p,sections[Math.max(0,j-1)].p));
      const across=unit(cross(s.out,tangent)),up=unit(cross(tangent,across));
      return Array.from({length:sides},(_,i)=>{
        const a=TAU*i/sides,wide=Math.cos(a),deep=Math.sin(a);
        const normal=unit(add(scale(across,wide*s.d),scale(up,deep*s.w)));
        // A broad ribbon represents many soft fibres. Blend the outward
        // highlights along the combed mass and keep the underside shaded.
        const weight=(s.soft||0)*Math.max(0,deep);
        const soft=weight?unit(add(scale(normal,1-weight),scale(up,weight))):normal;
        return {p:add(s.p,add(scale(across,s.w*wide),scale(up,s.d*deep))),
          n:soft,tone:comb?tangent.map(x=>.5+.5*x):color,
          uv:atlasQuarter(panel,patch[0]+patch[2]*j/(sections.length-1),
            (comb?.855+.082*clamp((patch[1]-.838)/.105,0,1):patch[1])+.018*wide)};
      });
    });
    function vertex(v){
      const at=m.p.length/3*2;m.p.push(...v.p);m.n.push(...v.n);m.c.push(...v.tone);m.e.push(0);
      m.uv[at]=v.uv[0];m.uv[at+1]=v.uv[1];
    }
    for(let j=1;j<rings.length;j++)for(let i=0;i<sides;i++){
      const a=rings[j-1],b=rings[j],k=(i+1)%sides;
      vertex(a[i]);vertex(a[k]);vertex(b[k]);vertex(a[i]);vertex(b[k]);vertex(b[i]);
    }
    cap(m,rings[0].map(v=>v.p),'#392d26',0,sections[1].p);
    cap(m,rings.at(-1).map(v=>v.p),'#392d26',0,sections.at(-2).p);
  }
  function deckHair(m,surface,medic,sideWatch){
    const direction=(a,y)=>{
      const up=clamp((y-1.55)/.131,-.99,.99),r=Math.sqrt(1-up*up);
      return [Math.sin(a)*r,up,Math.cos(a)*r];
    };
    if(!medic){
      // Close-cropped locks show between the helmet rim, ears and collar.
      const count=sideWatch?15:11;
      for(let i=0;i<count;i++){
        const a=1.86+i/(count-1)*2.56,top=1.533,bottom=1.467+.014*Math.abs(Math.sin(a))+.004*Math.sin(i*3);
        const rows=Array.from({length:6},(_,j)=>{
          const t=j/5,y=top+(bottom-top)*t,angle=a+.09*t,out=direction(angle,y),full=.12+.88*Math.sin(t*Math.PI);
          return {p:add(surface(angle,y),scale(out,.0005+.0015*full)),out,w:.005*full,d:.0015*full};
        });
        deckHairLock(m,rows,3,[.16,.28+i%3*.018,.072]);
      }
      return;
    }
    // Follow the skull from the forehead, temples and nape to the tie.
    // Unequal roots and a slight wave prevent evenly spaced helmet ridges.
    for(let i=0;i<25;i++){
      const a=(i+.22*Math.sin(i*2.8))*TAU/25-Math.PI;
      const hairline=1.464+.161*(1+Math.cos(a))/2+.022*Math.exp(-(((Math.abs(a)-1.66)/.26)**2))+.003*Math.sin(5*a);
      const root=direction(a,hairline),end=unit([.13*Math.sin(a)-.033,-.13+.10*Math.cos(a),-1]);
      const angle=Math.acos(clamp(dot(root,end),-1,1)),den=Math.sin(angle);
      const rows=Array.from({length:16},(_,j)=>{
        const t=j/15,swell=Math.sin(Math.PI*t),d=unit(add(scale(root,Math.sin((1-t)*angle)/den),scale(end,Math.sin(t*angle)/den)));
        const az=Math.atan2(d[0],d[2])+swell*(.033*Math.sin(i*1.9+7*t)-.045);
        const y=1.55+.131*d[1],out=direction(az,y),width=(.005+.0019*Math.sin(i*2.3))*(.09+.91*swell**.65);
        const height=(.0014+.00055*Math.cos(i))*(.10+.90*swell);
        return {p:add(surface(az,y),scale(out,height*.13)),out,w:width,d:height};
      });
      deckHairLock(m,rows,2,[.17,.18+.021*(i%5),.24]);
    }
    // The compressed core overlaps the occiput. A twist lies along its rear
    // hemisphere, with the loose end tucked into the existing mass of hair.
    const cx=-.006,cy=1.518,cz=-.109,start=m.p.length;
    deckContour(m,[cx,cy,cz],[[-.044,.014,.018],[-.036,.032,.032],[-.021,.049,.042],
      [0,.055,.045],[.022,.049,.042],[.037,.032,.033],[.045,.013,.019]],'#30251e',32);
    mapSurfaceTriangles(m,start,m.p.length,(x,y,z)=>atlasQuarter(2,.113+(z-cz)*.64,.539-(y-cy)*.73));
    const rows=Array.from({length:69},(_,j)=>{
      const t=j/68,a=t*TAU*1.84+.37,r=(.97-.81*t)*(1+.014*Math.sin(3*a));
      const x=r*Math.cos(a),y=r*Math.sin(a),z=-Math.sqrt(1-r*r);
      const thick=(.009+.002*Math.sin(2*a))*(.25+.75*Math.sin(Math.PI*t)**.4);
      return {p:[cx+.055*x,cy+.044*y,cz+.045*z],out:unit([x,y,z]),w:thick,d:thick*.36};
    });
    deckHairLock(m,rows,2,[.13,.24,.28],9);
  }
  function deckTempleHair(side){
    const m=mesh();m.uv=[];
    const angle=side*(2.25+.018*side),level=1.525;
    const root=deckHeadSurface(angle,level);
    m.root=sub(root,[0,1.392,0]);
    // Fine locks turn around the occiput and taper against the nape.
    // Build them on the same skull that receives their shadow and color.
    for(let i=0;i<4;i++){
      const spread=(i-1.5)*.021,length=[.037,.051,.042,.030][i]+side*.0015;
      const rows=Array.from({length:11},(_,j)=>{
        const t=j/10,a=angle+side*(spread+.22*t+.055*Math.sin(t*3+i));
        const y=level+.0015*i-length*t,p=deckHeadSurface(a,y);
        const around=sub(deckHeadSurface(a+.001,y),deckHeadSurface(a-.001,y));
        const vertical=sub(deckHeadSurface(a,y+.0004),deckHeadSurface(a,y-.0004));
        const out=unit(cross(around,vertical)),tip=(1-t)**.78;
        const lift=-.0006+.0013*t+.0021*Math.sin(Math.PI*t);
        return {p:add(sub(p,root),scale(out,lift)),out,w:.00010+.00105*tip,d:.00006+.00043*tip};
      });
      deckHairLock(m,rows,2,[.16,.26+i*.012,.16]);
    }
    return m;
  }
  // Each ring follows a measured facial landmark from chin to crown. The
  // unwrapped photographs meet behind the head and turn with the anatomy.
  const crewSkullProfile=[
    [1.402,.025,.033,.057],[1.414,.050,.054,.045],[1.430,.072,.070,.032],
    [1.450,.084,.082,.023],[1.474,.092,.091,.015],[1.498,.099,.095,.01],
    [1.519,.106,.100,.004],[1.536,.110,.104,.001],[1.555,.111,.108,-.003],
    [1.578,.112,.109,-.007],[1.606,.109,.106,-.009],[1.632,.100,.096,-.013],
    [1.654,.080,.080,-.016],[1.67,.054,.056,-.018],[1.681,.009,.012,-.018]
  ];
  // Carry the tangent through jaw, cheek and occiput. A straight loft
  // between these close landmarks leaves a horizontal crease under the ear.
  // A zero tangent at each local extremum preserves the measured silhouette.
  const crewSkullTangents=crewSkullProfile.map((row,i)=>[1,2,3].map(k=>{
    const left=crewSkullProfile[Math.max(0,i-1)],right=crewSkullProfile[Math.min(crewSkullProfile.length-1,i+1)];
    const before=i?(row[k]-left[k])/(row[0]-left[0]):0;
    const after=i<crewSkullProfile.length-1?(right[k]-row[k])/(right[0]-row[0]):0;
    if(!i)return after;
    if(i===crewSkullProfile.length-1)return before;
    return before*after>0?2*before*after/(before+after):0;
  }));
  // Half-millimetre anterior depths from the CC0 MakeHuman body and eyes.
  // Rows are 3 mm apart from chin to brow, columns 4 mm from the midline.
  // Reproduce with scripts/sample-crew-anatomy.py base.obj --face.
  const crewFaceDepth=[
    [232,230,228,223,218,212,68,54,41,28,17,8,0,-13,-35,-90,null,null,null,null,null,null,null],
    [239,237,236,233,229,224,214,203,180,36,23,13,2,-11,-33,-87,null,null,null,null,null,null,null],
    [244,243,241,238,235,231,223,214,202,185,29,17,4,-7,-31,-84,null,null,null,null,null,null,null],
    [247,246,244,241,239,236,228,221,211,198,183,162,7,-4,-27,-121,null,null,null,null,null,null,null],
    [250,249,247,244,240,237,231,224,216,207,194,179,159,-1,-22,null,null,null,null,null,null,null,null],
    [250,249,247,244,241,237,232,226,219,211,201,189,173,154,-18,null,null,null,null,null,null,null,null],
    [249,248,246,244,241,237,232,227,221,214,206,195,182,165,147,-57,null,null,null,null,null,null,null],
    [248,247,245,243,241,238,233,228,222,217,209,200,188,175,157,138,null,null,null,null,null,null,null],
    [251,250,249,247,244,239,235,230,225,219,212,204,194,181,166,148,125,null,null,null,null,null,null],
    [254,254,254,251,248,243,238,232,227,222,215,208,198,186,172,155,137,null,null,null,null,null,null],
    [266,264,261,258,254,246,240,234,229,223,218,211,201,190,178,161,143,121,null,null,null,null,null],
    [267,265,262,259,255,249,243,235,230,224,219,213,204,194,182,167,150,131,null,null,null,null,null],
    [267,265,263,260,257,250,244,237,230,225,221,215,208,198,186,173,156,137,109,null,null,null,null],
    [264,263,261,259,256,251,244,237,230,226,222,217,210,201,190,177,161,142,118,null,null,null,null],
    [259,259,258,256,252,243,238,232,229,227,223,218,212,203,193,181,164,147,125,null,null,null,null],
    [269,268,266,264,261,256,249,243,237,230,225,219,213,205,196,184,169,153,132,102,null,null,null],
    [273,272,270,267,263,258,253,247,239,231,226,220,214,207,199,188,173,157,137,109,null,null,null],
    [276,275,273,269,265,261,256,248,240,233,227,221,215,210,201,190,178,162,143,116,74,null,null],
    [276,276,275,272,267,261,255,246,240,233,228,222,217,211,203,193,180,167,149,124,90,null,null],
    [271,273,274,271,265,258,251,245,240,234,228,223,218,213,205,196,184,171,154,130,99,null,null],
    [268,270,269,266,260,255,249,244,239,234,229,224,219,214,207,198,188,175,158,136,108,62,null],
    [266,268,265,262,258,253,248,244,239,234,230,225,221,215,209,200,190,178,162,142,115,71,null],
    [266,266,263,260,256,251,247,243,238,234,230,226,221,217,210,202,193,182,167,147,120,80,null],
    [268,267,263,258,254,250,245,241,237,234,230,226,222,218,212,204,196,185,170,152,127,89,null],
    [275,272,263,257,253,248,244,240,237,234,231,227,224,219,213,206,198,188,174,156,133,97,null],
    [283,280,266,258,254,250,243,240,238,235,231,228,224,219,214,207,199,189,177,160,138,105,51],
    [290,287,283,262,259,258,242,240,237,235,232,228,224,220,215,208,200,190,180,164,143,113,65],
    [295,293,290,282,274,264,242,239,237,235,232,229,225,221,215,209,200,191,181,168,147,120,76],
    [298,295,292,285,276,265,242,239,238,235,233,230,226,222,216,210,201,192,183,170,151,124,83],
    [297,296,292,286,278,264,243,240,238,237,235,231,228,222,217,211,204,195,185,173,156,131,93],
    [295,293,289,283,274,257,242,240,238,236,234,232,228,222,217,212,205,198,188,176,161,135,102],
    [291,289,285,277,264,248,241,239,238,237,235,232,227,223,218,212,206,199,190,178,164,140,106],
    [286,283,279,270,256,245,240,238,237,236,234,232,227,223,218,213,206,200,190,179,164,143,109],
    [280,277,271,263,251,242,238,236,235,234,232,230,227,223,218,212,206,199,190,179,165,144,112],
    [275,272,265,258,247,240,237,235,234,232,230,228,224,221,217,211,205,198,189,179,166,145,113],
    [270,267,261,253,243,237,233,232,231,230,228,225,222,218,214,209,203,196,188,178,165,145,115],
    [267,263,257,248,239,233,231,229,228,226,225,222,220,216,212,207,201,195,187,178,166,145,116],
    [263,259,252,244,235,230,227,225,224,223,222,221,218,214,210,205,200,193,186,178,165,145,116],
    [259,256,249,240,233,226,221,222,222,223,223,223,220,216,211,204,199,193,185,177,164,145,117],
    [256,254,247,238,230,223,220,220,222,223,224,224,222,219,214,206,199,193,185,177,164,144,116],
    [253,252,246,237,229,224,217,211,217,220,221,221,219,213,215,207,200,194,187,177,163,142,115],
    [252,251,246,238,232,226,223,218,217,221,221,221,219,213,203,210,202,195,188,177,162,141,114],
    [252,251,247,241,235,230,226,224,224,219,221,220,217,216,218,212,203,196,188,177,160,139,112],
    [252,251,248,244,239,234,231,227,226,226,226,226,224,221,216,210,203,196,188,176,158,137,110],
    [252,252,250,247,243,239,236,233,230,227,226,224,222,220,215,210,204,197,187,174,157,136,107],
    [253,253,251,249,246,243,240,237,234,231,229,226,224,220,216,210,204,197,186,173,156,135,105],
    [255,254,253,251,249,246,243,240,237,234,231,228,225,221,216,210,204,195,184,172,155,134,104],
    [256,255,254,252,250,248,245,242,239,236,233,229,225,221,216,210,203,194,185,172,154,133,104],
    [257,256,255,253,252,249,247,243,240,237,233,230,226,221,216,209,203,194,184,172,154,132,103],
    [258,257,256,254,253,251,248,245,242,238,234,230,226,221,216,209,202,194,183,170,154,130,104],
    [-249,257,256,255,253,251,248,245,242,238,234,231,226,221,216,209,201,193,183,169,154,132,106],
    [259,258,257,255,253,252,249,245,242,239,235,230,226,220,215,208,200,192,181,168,153,132,107],
    [258,258,257,255,254,252,249,246,242,239,234,230,225,220,214,207,200,191,181,167,151,134,109],
    [258,257,257,255,253,251,248,245,242,238,234,230,224,219,213,207,199,190,180,167,152,134,110],
    [257,257,256,254,253,251,248,245,241,238,233,229,223,218,212,206,198,189,179,168,151,133,112],
    [256,256,255,253,252,250,247,244,241,237,233,228,222,217,211,205,197,187,177,167,150,131,113],
    [255,254,254,252,251,249,247,243,240,236,231,226,222,216,210,203,196,186,176,164,149,130,112],
  ];
  function deckSkullSurface(angle,y){
    let i=1;while(i<crewSkullProfile.length-1&&y>crewSkullProfile[i][0])i++;
    const lo=crewSkullProfile[i-1],hi=crewSkullProfile[i],span=hi[0]-lo[0],t=clamp((y-lo[0])/span,0,1),s=1-t;
    const curve=k=>s*s*((1+2*t)*lo[k]+t*span*crewSkullTangents[i-1][k-1])+
      t*t*((3-2*t)*hi[k]-s*span*crewSkullTangents[i][k-1]);
    const x=Math.sin(angle)*curve(1),facing=Math.cos(angle);
    const base=curve(3)+facing*curve(2);
    if(y<=1.414||y>=1.582||facing<=.42||Math.abs(x)>=.088)return [x,y,base];
    const u=Math.abs(x)/.004,v=(y-1.414)/.003,j=Math.min(55,Math.floor(v)),k=Math.min(21,Math.floor(u));
    const rowDepth=row=>{
      const a=(row[k]??base*2000)*.0005,b=(row[k+1]??base*2000)*.0005;
      return a+(b-a)*(u-k);
    };
    const loDepth=rowDepth(crewFaceDepth[j]),hiDepth=rowDepth(crewFaceDepth[j+1]);
    // Register the orbital rim and mouth to this cast's profile. The source
    // actor has a heavier supraorbital ridge and a more projecting muzzle.
    const brow=.012*smoothStep(clamp((y-1.535)/.016,0,1));
    const mouth=.010*(1-smoothStep(clamp((y-1.461)/.028,0,1)));
    const depth=loDepth+(hiDepth-loDepth)*(v-j)-brow-mouth;
    // A frontal ray beside the lowest jaw may see the neck behind it.
    // Preserve the cast member's side silhouette around that occluding edge.
    const front=smoothStep(clamp((facing-.42)/.39,0,1))*smoothStep(clamp((.088-Math.abs(x))/.015,0,1));
    const ends=smoothStep(clamp((y-1.414)/.019,0,1))*smoothStep(clamp((1.582-y)/.023,0,1));
    return [x,y,base+front*ends*clamp(depth-base,-.016,.055)];
  }
  // Join the throat and skull along their actual outer contour. A separate
  // neck cylinder cuts into the hair at different heights as the head turns.
  function deckHeadSurface(angle,y){
    if(y>=1.508)return deckSkullSurface(angle,y);
    const sn=Math.sin(angle),cs=Math.cos(angle),height=clamp((y-1.335)/.155,0,1);
    const collar=1-smoothStep(clamp((y-1.335)/.092,0,1));
    const back=Math.max(0,-cs),azimuth=Math.acos(clamp(cs,-1,1));
    // The paired neck muscles run diagonally from the collarbones to just
    // behind the ears. A broader slope meets the shoulders at the back.
    const band=(azimuth-.57-1.48*height)/.245;
    const tendon=.0038*Math.exp(-band*band)*Math.sin(Math.PI*height);
    const width=.058+.005*height+collar*(.020+.010*back)+tendon;
    const throat=.0035*Math.max(0,cs)**5*Math.exp(-(((y-1.406)/.020)**2));
    const depth=.052+.006*height+collar*(.006+.006*back)+tendon+throat;
    const neck=[sn*width,y,-.005+cs*depth];
    if(y<1.38)return neck;
    const skull=deckSkullSurface(angle,y),gap=(skull[0]-neck[0])*sn+(skull[2]-neck[2])*cs;
    const opening=smoothStep(clamp((y-1.38)/.030,0,1)),outer=smoothStep(clamp((gap+.011)/.022,0,1));
    return add(neck,scale(sub(skull,neck),opening*outer));
  }
  // Use two supported poses of the same anatomical hand. The towel
  // bunches up towards the little finger, while the other hand rests
  // directly on the oak. Distances are in metres in wrist coordinates.
  function counterPadHeight(x,z,cloth){
    const curve=(lo,hi,t)=>smoothStep(clamp((t-lo)/(hi-lo),0,1));
    const thumb=curve(.037,.048,-x);
    const middle=curve(-.019,-.008,x),ring=curve(.012,.017,x),little=curve(.037,.043,x);
    const reach=curve(.068,.121,z);
    const bend=cloth?.0066+.0025*middle+.0011*ring-.0045*little:
      .0056+.0022*middle+.0028*ring-.0013*little;
    const thumbPad=cloth?.0009+.00122*(1-curve(.075,.087,z)):.00036;
    return thumb*thumbPad*curve(.04,.074,z)-(1-thumb)*reach*bend;
  }
  function restingCrewHand(side,curled=false,writing=false,marr=false,oak=false,crossed=false){
    const m=mesh(),tone=rgb('#bb896e');m.uv=[];
    for(let i=0;i<crewHandFaces.length;i+=3){
      const corners=side===1?[0,1,2]:[0,2,1];
      for(const k of corners){
        const at=crewHandFaces[i+k]*6,v=crossed?(side>0?kadeLowerHand:kadeUpperHand):writing?crewWritingHand:crewHandVertices;
        const x=v[at]*.0001,y=v[at+1]*.0001,z=v[at+2]*.0001;
        let ny=v[at+4]*.001,nz=v[at+5]*.001;
        if(curled&&z>.09){
          // Curl the finger chains around a 32 mm tool grip. The palm and
          // heel remain on the wrist. The shifted radius preserves skin thickness.
          const r=.035,t=(z-.09)/r,c=Math.cos(t),s=Math.sin(t),rad=r+y;
          m.p.push(side*x,rad*c-r,.09+rad*s);
          m.n.push(...unit([side*v[at+3]*.001,c*ny-s*nz*r/rad,s*ny+c*nz*r/rad]));
        }else if(marr||oak){
          const offset=(u,w)=>counterPadHeight(u,w,marr&&side===1),delta=.0001;
          const dx=(offset(x+delta,z)-offset(x-delta,z))/(2*delta);
          const dz=(offset(x,z+delta)-offset(x,z-delta))/(2*delta);
          m.p.push(side*x,y+offset(x,z),z);
          m.n.push(...unit([side*(v[at+3]*.001-ny*dx),ny,nz-ny*dz]));
        }else{
          m.p.push(side*x,y,z);m.n.push(side*v[at+3]*.001,ny,nz);
        }
        m.c.push(...tone);m.e.push(crossed?-15:0);
        // A clean patch of each cast portrait supplies skin colour and grain.
        m.uv.push(...(marr?atlasQuarter(1,.493+.73*x,.714+.48*z-.32*y):atlasQuarter(0,.611+.53*x,.486+.36*z-.20*y)));
      }
    }
    return crossed?fitBoothSkin(refineBoothHand(m,side<0),side>0?'lower':'upper'):m;
  }
  // Close the scanned hand about the vertical strap. Keep the thenar
  // pad above the top return and the four finger pads inside the loop.
  function boothCupHand(){
    const m=restingCrewHand(1);
    m.e.fill(-15);
    m.poseShape=[];
    for(const index of crewHandFaces){
      for(let j=0;j<6;j++){
        const at=index*6+j;
        m.poseShape.push((crewCupHand[at]-crewHandVertices[at])*(j<3?.0001:.001));
      }
    }
    return fitBoothSkin(refineBoothHand(m,false),'grip');
  }
  // Head-space guides in millimetres. The shorter locks descend in front
  // of the ear. The longer ones turn behind it, covering the transition
  // from forehead to scalp even on the side hidden in the booth painting.
  function boothTempleWaves(m,random){
    const guides=[
      [[30,248,86],[53,255,101],[81,222,99],[93,205,83],[100,199,56],[113,172,34]],
      [[32,248,84],[57,259,106],[84,226,99],[93,211,89],[106,208,58],[113,177,28],[106,154,23]],
      [[36,253,79],[64,254,104],[81,228,99],[100,213,73],[112,193,56],[108,171,46]],
      [[44,248,83],[69,253,100],[90,222,90],[111,205,53],[117,191,25],[110,163,9]],
      [[45,246,82],[69,259,91],[94,233,81],[111,202,47],[118,192,4],[109,176,-28]],
      [[48,252,73],[79,243,98],[90,216,90],[105,193,67],[117,178,27],[111,177,-21]],
      [[48,245,72],[72,254,98],[99,225,81],[112,208,49],[119,189,12],[114,173,-33],[97,144,-60]],
      [[62,246,51],[90,234,80],[107,208,65],[117,198,25],[115,185,-26],[100,158,-55]],
      [[63,238,44],[89,245,65],[107,219,51],[119,209,14],[119,176,-19],[97,152,-65]],
      [[69,226,42],[93,216,74],[102,200,60],[112,178,43],[107,161,34],[96,136,39]],
      [[63,230,51],[88,220,79],[106,192,62],[112,174,38],[114,166,7],[109,151,-18]],
      [[63,236,56],[96,219,76],[106,199,55],[114,180,31],[115,167,1],[110,164,-28],[102,140,-44]],
      [[68,238,33],[95,239,47],[110,216,26],[119,201,-7],[110,173,-51],[93,151,-73]]
    ];
    // The far part opens further, with shorter, layered sideburns.
    const far=[
      [[52,232,67],[79,220,86],[94,204,72],[98,176,56],[102,157,46],[98,142,51]],
      [[59,224,69],[85,222,85],[98,192,68],[104,171,55],[104,154,35],[98,131,32]],
      [[67,236,69],[86,214,84],[102,188,65],[106,165,39],[105,144,29],[97,134,19]],
      [[64,234,61],[84,217,91],[97,193,78],[108,169,52],[108,160,26],[99,138,9]],
      [[69,229,67],[90,221,86],[99,194,76],[110,177,45],[112,166,11],[110,159,-21]]
    ];
    for(const side of [-1,1])for(const guide of side<0?guides.concat(far):guides){
      const knots=guide.map(([x,y,z])=>[side*x,y+(side<0?4:0)+random()*4-2,z]);
      const steps=3*(knots.length-1);
      const sweep=Array.from({length:steps+1},(_,j)=>{
        const i=Math.min(knots.length-2,Math.floor(j/3)),t=j/3-i;
        const a=knots[Math.max(i-1,0)],b=knots[i],c=knots[i+1],d=knots[Math.min(knots.length-1,i+2)];
        const p=b.map((x,k)=>.001*(x+(c[k]-x)*smoothStep(t)+
          .5*t*(1-t)*((1-t)*(c[k]-a[k])+t*(b[k]-d[k]))));
        return {p,out:unit([p[0],p[1]-.173,p[2]])};
      });
      const width=.006+random()*.003;
      for(let k=0;k<4;k++){
        const phase=random()*TAU,spread=(k-2)*.68;
        const rows=sweep.map(({p,out},j)=>{
          const t=j/steps,body=.01+.99*Math.sin(Math.PI*t)**.68;
          const w=k?.00054*body:width*body;
          if(k){
            const axis=sub(sweep[Math.min(steps,j+1)].p,sweep[Math.max(0,j-1)].p);
            const lateral=spread+.20*Math.sin(phase+5*t);
            p=add(p,scale(unit(cross(out,axis)),width*lateral*(body+t*t*.45)));
            p=add(p,scale(out,width*((.46-.19*lateral*lateral)*body+.26*t*t)));
          }
          return {p,out,w,d:w*(k?.74:.43),soft:.54};
        });
        deckHairLock(m,rows,3,[.65,.838+.102*random(),.30],k?3:6);
      }
    }
  }
  // Trace the large waves of each painted part. Resolve the centre of
  // each lock against the actual skin and underlayer once at bind time.
  // Every fibre below is ordinary head-local geometry in both renderers.
  function boothFringe(m,bed,rook,random){
    const guides=rook?[
      [562,170,530,127,499,188,511,229,525,257,505,282],
      [558,170,536,141,512,168,507,208,520,237,514,270],
      [550,176,535,149,516,178,519,220,512,250,493,269],
      [557,177,525,141,501,184,497,208,473,241,434,251,407,244],
      [542,168,504,139,489,177,467,209,426,228,386,220],
      [566,178,545,142,502,141,466,174,430,210,372,218,349,208],
      [538,147,508,127,472,138,433,174,398,204,358,224,344,248],
      [513,136,478,121,442,137,409,164,380,207,348,235],
      [483,135,449,125,417,144,382,181,357,221,349,260,332,275],
      [475,222,441,242,401,232,376,250,361,272,338,287],
      [487,227,450,262,413,267,382,275,365,297,350,308],
      [455,254,421,275,391,292,378,327,387,353],
      [425,261,386,282,370,312,376,334,401,361],
      [411,242,373,259,357,293,363,320,381,342],
      [399,246,377,272,363,305,377,334,388,360],
      [383,241,366,269,361,301,371,328,403,351],
      [420,274,400,287,389,316,397,341,413,358],
      [385,241,359,281,370,319,388,335,410,346],
      [407,256,387,281,378,307,392,337,417,348]
    ]:[
      [1322,180,1288,166,1246,184,1218,216,1174,239,1135,238,1101,260],
      [1316,195,1286,184,1252,196,1213,228,1163,235,1131,258,1111,290],
      [1301,206,1264,209,1235,230,1196,251,1143,254,1108,278],
      [1284,218,1249,228,1229,256,1191,274,1167,289,1156,311],
      [1326,169,1289,148,1241,157,1193,187,1160,217,1124,226],
      [1312,158,1267,142,1220,151,1170,185,1156,207,1119,220],
      [1281,152,1249,142,1208,155,1167,179,1145,203],
      [1267,178,1216,184,1189,194,1146,231,1122,247],
      [1221,202,1177,232,1156,252,1144,276,1151,294],
      [1264,220,1206,239,1177,256,1158,271,1141,277],
      [1214,210,1196,236,1157,248,1132,266,1127,277],
      [1234,202,1206,230,1161,244,1145,269,1139,297],
      [1269,227,1222,244,1177,270,1154,276,1140,293],
      [1241,220,1207,248,1162,262,1134,276,1114,305,1104,310],
      [1216,222,1195,245,1161,259,1132,291,1117,299,1106,294],
      [1254,199,1202,234,1169,239,1130,259,1111,277,1099,278],
      [1248,218,1227,242,1182,254,1156,283,1129,296],
      [1260,208,1207,237,1168,253,1130,265,1119,291],
      [1214,245,1207,256,1162,275,1137,303,1120,313],
      [1319,174,1299,199,1309,235,1347,271,1363,310],
      [1330,176,1318,213,1343,249,1365,270,1378,297],
      [1329,162,1354,178,1363,220,1379,257,1366,303],
      [1311,153,1340,157,1375,190,1389,232,1380,277]
    ];
    const [x0,y0,horizontal,vertical,depth]=rook?
      [-325,-60,[-538,7,825],[259,-934,177],[-.352,-.141,-.229]]:
      [430,-32,[-758,-42,-661],[-228,-927,320],[.280,-.176,-.309]];
    const front=unit(scale(depth,-1));
    function root(x,y){
      const u=x-836,v=y-470.5;
      const a=sub(horizontal,scale(depth,u)),b=sub(vertical,scale(depth,v));
      const into=unit(cross(a,b));
      // Solve the two pixel planes, then trace the hairline in depth.
      const ray=dot(into,front)>0?scale(into,-1):into;
      const base=scale(add(scale(cross(b,ray),u-x0),scale(cross(ray,a),v-y0)),1/dot(a,cross(b,ray)));
      const origin=sub(base,scale(ray,.55));
      const hit=meshContact(bed,origin,ray,.9);
      // A loose tip can lie beyond the silhouette. Continue in the
      // tangent plane there instead of folding back through the head.
      const tangent=dot(sub([0,.19,0],base),ray);
      const d=hit?Math.min(tangent,hit.distance-.55):tangent;
      return add(base,scale(ray,d));
    }
    for(const line of guides){
      const n=line.length/2;
      const steps=24;
      const points=Array.from({length:steps+1},(_,i)=>{
        const t=i/steps*(n-1),j=Math.min(n-2,Math.floor(t)),s=t-j;
        function value(k){
          const sample=d=>line[2*clamp(j+d,0,n-1)+k];
          const a=sample(-1),b=sample(0),c=sample(1),d=sample(2);
          return b+.5*s*(c-a+s*(2*a-5*b+4*c-d+s*(3*(b-c)+d-a)));
        }
        const p=root(value(0),value(1));
        if(!rook){
          // A guide beyond the temple misses the scalp. Its tangent
          // plane can leave the tip 60 mm out in space. Bend the lock
          // around the side of the skull, then let the end fall.
          const length=Math.hypot(p[0],p[2]);
          const side=smoothStep(clamp((p[0]-.030)/.045,0,1));
          const end=smoothStep(clamp((i/steps-.56)/.44,0,1));
          const curl=side*smoothStep(clamp((length-.097)/.055,0,1));
          // Give each guide its own reach, and turn the ends in
          // different directions rather than forming a blunt edge.
          const fan=Math.sin(line[0]*1.31+line[1]*2.55);
          const inset=curl*(length-.131+(.012+.009*fan)*end);
          p[0]-=inset*.36;
          p[1]-=(.011+.010*fan)*end*curl;
          p[2]-=inset*.95;
        }
        return p;
      });
      for(let pass=0;pass<4;pass++){
        const src=points.slice();
        for(let j=1;j<steps;j++)points[j]=V.mix(src[j],V.mix(src[j-1],src[j+1],.5),.66);
      }
      const width=(rook?.007:.005)+.004*random(),phase=TAU*random();
      for(let k=0;k<8;k++){
        const offset=k?(random()-.5)*width*2.6:0;
        const radius=k?.00024+.00039*random():width;
        const path=points.map((p,i)=>{
          const t=i/steps,wave=Math.sin(Math.PI*t);
          const out=unit(add(unit(sub(p,[0,.18,0])),scale(front,.67)));
          const tangent=unit(sub(points[Math.min(steps,i+1)],points[Math.max(0,i-1)]));
          const across=unit(cross(tangent,out));
          const lift=((rook?.013:.008)+.002*Math.sin(phase+8*t)+(k?.004:0))*wave**.6-.002;
          // Let the outer waves follow the skull rather than sticking
          // straight out from the silhouette at the temple.
          const rise=unit(add(front,scale(out,.31)));
          const q=add(add(p,scale(rise,lift)),scale(across,offset*wave*(1+.24*Math.sin(11*t+k))));
          // Split fine ends away from each other after leaving the
          // guide. Keep the root fixed to the broad wave underneath.
          if(k){
            const tip=smoothStep(clamp((t-.52)/.48,0,1));
            const bend=phase+2.4*k+5.2*t;
            q[0]+=.005*tip*Math.cos(bend);
            q[1]+=.009*tip*Math.sin(bend);
            q[2]+=.006*tip*Math.cos(bend+1.2);
          }
          // At the short temple, route the fringe around the outer
          // corner of the eye even when the head turns towards us.
          if(!rook&&q[0]>0&&q[2]>.08){
            const near=smoothStep(clamp((.19-q[1])/.026,0,1));
            const sweep=near*smoothStep(clamp(q[0]/.033,0,1));
            q[0]+=sweep*Math.max(0,.069-q[0]);
            q[2]-=sweep*.006;
          }
          // Scatter the fine ends beyond the mass, but tangle the
          // broad locks back into the temple before the wispy tips.
          const taper=rook?1:smoothStep(clamp((1-t)/.43,0,1));
          const w=radius*(.006+.994*wave**(k?.66:.95))*(k?1:.44+.56*taper);
          return {p:q,out,w,d:w*(k?.63:.39),soft:.61};
        });
        deckHairLock(m,path,3,[.65,.838+.102*random(),.30],k?3:7);
      }
    }
  }
  // Grow the loose upper layers from a side part. One broad wave carries
  // several smaller fibres. Each fibre uses the same guide at the root
  // and follows its own curl towards the ear or temple.
  // Control points in millimetres in the fitted skull frame. The first
  // station sits under an existing wave. Outer turns are free of the
  // scalp, including the curls against the windows and the fine ends
  // which roll back over the part. No camera or projection at runtime.
  function boothRimLocks(m,rook){
    const guides=rook?[
      [[17,257,77],[14,268,100],[-5,270,107],[-31,252,114],[-54,227,112],[-64,195,106],[-59,174,102]],
      [[3,261,79],[-2,271,105],[-30,264,112],[-58,242,109],[-69,210,109],[-66,179,101]],
      [[-11,270,71],[-4,283,98],[-21,272,111],[-43,239,118],[-52,203,118]],
      [[-31,267,73],[6,294,71],[41,305,53],[22,307,6],[31,298,-13],[65,281,-8]],
      [[-17,268,52],[11,299,41],[52,300,36],[49,300,-13],[71,285,-41],[71,272,-72]],
      [[61,279,22],[83,282,-17],[84,260,-66],[84,248,-104],[99,211,-116],[100,178,-130]],
      [[83,253,-34],[120,233,-54],[123,211,-81],[115,171,-102],[110,152,-136],[101,159,-142]],
      [[99,219,-35],[128,205,-55],[114,173,-94],[110,153,-98],[109,135,-118],[119,141,-126]],
      [[22,254,73],[65,262,90],[82,251,83],[87,212,95],[92,191,91],[94,184,86]]
    ]:[
      [[3,280,35],[15,285,84],[43,266,101],[82,230,89],[110,212,94],[130,203,105],[121,217,103]],
      [[-10,265,73],[12,260,108],[59,229,109],[93,206,98],[115,199,104],[127,181,104],[135,176,113]],
      [[-43,257,91],[-3,247,118],[43,209,110],[81,190,96],[96,173,111],[117,165,115],[134,170,119]],
      [[13,253,104],[50,223,108],[92,198,95],[110,179,106],[108,163,92],[101,156,83]],
      [[-28,262,52],[5,275,89],[54,259,100],[88,239,87],[105,226,92],[114,216,101],[125,221,115]],
      [[-31,273,2],[-13,307,34],[29,314,38],[78,285,28],[100,267,42],[106,244,58],[104,235,96]],
      [[-51,273,-16],[-25,308,0],[7,318,2],[47,316,2],[65,297,16],[58,275,42]],
      [[-72,260,-6],[-69,295,0],[-38,310,-21],[-9,311,-13],[5,292,-21]],
      [[-48,275,-33],[-74,284,-52],[-88,264,-65],[-97,222,-80],[-103,176,-84],[-84,128,-69]],
      [[-53,239,68],[-39,236,115],[11,205,119],[62,182,105],[83,163,100],[94,156,89]],
      [[58,252,16],[98,210,22],[120,180,29],[124,157,18],[119,153,-12],[104,163,-42]],
      [[75,241,30],[99,203,22],[121,166,30],[128,150,10],[118,147,-20],[102,154,-47]]
    ];
    const random=grow(rook?1745:9285);
    for(const [id,path] of guides.entries()){
      const fringe=rook&&(id<=2||id===8),temple=!rook&&id>=10;
      const narrow=rook?id===3||id===4||id===8:id===6||id===7;
      const width=narrow?.003:temple?.008:.0048;
      const steps=(path.length-1)*5;
      const guide=Array.from({length:steps+1},(_,i)=>{
        const j=Math.min(path.length-2,Math.floor(i/5)),u=i/5-j;
        const p=path[j].map((b,k)=>{
          const a=path[Math.max(j-1,0)][k],c=path[j+1][k],d=path[Math.min(j+2,path.length-1)][k];
          return .001*(b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a))));
        });
        // Curl the floating tips back towards the temple.
        const r=Math.hypot(p[0],p[2]);
        const inset=rook?(fringe?.002*smoothStep(clamp((.25-p[1])/.06,0,1)):0):
          (temple?0:.42*Math.max(0,r-.134));
        p[0]*=1-inset/r;p[2]*=1-inset/r;
        p[1]-=(rook?.005:.012)*smoothStep(clamp((p[1]-.277)/.028,0,1));
        return p;
      });
      for(let h=0;h<9;h++){
        const phase=random()*TAU,roll=random()*TAU,fine=h>1;
        const radius=fine?.00032+random()*.00042:width;
        const fan=fine?.003+.008*random():.005;
        const end=.74+.26*random();
        const rows=guide.map((p,i)=>{
          const t=i/steps,s=Math.sin(t*Math.PI),wave=Math.sin(phase+t*8);
          const reach=smoothStep(clamp(t/.39,0,1));
          const tangent=unit(sub(guide[Math.min(i+1,steps)],guide[Math.max(0,i-1)]));
          const out=unit(sub(p,[0,.165,0])),across=unit(cross(tangent,out));
          const q=add(p,add(scale(across,reach*fan*(Math.cos(roll)+.41*wave)),scale(out,fan*s*Math.sin(roll)-.014*(1-reach)-(fine?0:.005))));
          // Spread the loose ends, keeping the base tucked beneath the wave.
          const w=radius*(.008+.992*s**.75)*(1-.92*smoothStep(clamp((t-end)/.16,0,1)));
          return {p:q,out,w,d:.72*w,soft:.48};
        });
        deckHairLock(m,rows,3,[.65,.838+.102*random(),.30],fine?3:5);
      }
    }
  }
  function boothHair(m,scalp,random,rook,marr=false){
    const part=rook?-.25:-.33;
    while(m.uv.length<m.e.length*2)m.uv.push(-1,0);
    // Continuous underlayer through the part, temples and crown. Leave
    // the pinna exposed and feather the lower edge into the scalp. The
    // loose locks can separate without opening a view through the head.
    const first=m.p.length,rows=26,cols=88;
    function foundation(u,t){
      const a=TAU*u,fore=(1+Math.cos(a))*.5,side=Math.sin(a);
      const ear=Math.exp(-((Math.cos(a)/.30)**2));
      const line=marr?1.470+.152*fore**2.1+.037*ear+.002*Math.sin(8*a):(rook?1.474:1.491)+(.156-(rook?0:.017))*fore**2.8+
        ear*(rook?.065:.046)-.016*side*fore+.003*Math.sin(a*9);
      const angle=a+side*(marr?.095:.31)*Math.sin(Math.PI*t);
      const y=line+(1.679-line)*Math.sin(t*Math.PI*.5);
      const mass=smoothStep(clamp(t*4.8,0,1))*(1-smoothStep(clamp((t-.79)*4.76,0,1)));
      const furrow=.0024*Math.sin(17*angle+10*t)+.0015*Math.sin(28*angle-5*t);
      const back=1-smoothStep(clamp((Math.cos(angle)+.62)/.53,0,1));
      const extra=mass*((rook?.017:marr?.007:.013)+furrow+.004*fore+(rook?.011:.003)*back);
      const p=scalp(angle,y);
      // Sink the front edge into the temples. The donor scalp is
      // wider than the fitted brow here and clips through the fringe.
      const temple=smoothStep(clamp((fore-.46)/.35,0,1));
      const brow=rook?.012*smoothStep(clamp((fore-.74)/.16,0,1))*(1-smoothStep(clamp((t-.18)/.26,0,1))):0;
      const r=marr?extra-.017*(1-mass)-.010*temple*(1-t):extra-brow-(.003+.020*temple)*(1-mass)-.008*temple*(1-smoothStep(clamp(t*1.9,0,1)));
      const close=smoothStep(clamp((t-.91)/.09,0,1));
      p[0]=(p[0]+Math.sin(angle)*r)*(1-close);
      p[1]+=(rook?.013:.010)*smoothStep(t);
      p[2]=(p[2]+Math.cos(angle)*r)*(1-close);
      return p;
    }
    const bed=Array.from({length:rows+1},(_,j)=>Array.from({length:cols},(_,i)=>{
      const u=i/cols,t=j/rows,p=foundation(u,t);
      const da=sub(foundation(u+.002,t),foundation(u-.002,t));
      const dt=sub(foundation(u,Math.min(1,t+.008)),foundation(u,Math.max(0,t-.008)));
      const n=j===rows?[0,1,0]:unit(cross(da,dt));
      // Stay within the fibre swatch (840..1013, 936..1011).
      if(marr){
        // Project the salt-and-pepper curls above the painted ear,
        // avoiding both the skin below it and the cropped texture edges.
        const a=TAU*u;
        return {p,n,tone:[.18,.15,.13],uv:[.31-.077*t+.041*Math.sin(a),.22+.056*Math.cos(a)-.048*t]};
      }
      const v=rook?.902+.057*Math.sin(TAU*u):.85+.067*Math.sin(TAU*u);
      return {p,n,tone:rook?unit(dt).map(x=>.5+.5*x):[.18,.12,.09],uv:atlasQuarter(3,.65+.29*t,v)};
    }));
    function vertex(v){
      m.p.push(...v.p);m.n.push(...v.n);m.c.push(...v.tone);m.e.push(-10);m.uv.push(...v.uv);
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=bed[j],b=bed[j+1],k=(i+1)%cols;
      vertex(a[i]);vertex(a[k]);vertex(b[k]);
      if(j+1<rows){vertex(a[i]);vertex(b[k]);vertex(b[i])}
    }
    if(marr)return (a,t)=>foundation(a/TAU,clamp(t,0,1));
    const bedMesh={p:m.p.slice(0,(m.headFaces||hearthHeadFaces).length*3).concat(m.p.slice(first))};
    boothFringe(m,bedMesh,rook,grow(rook?749:251));
    // Comb short overlapping waves into the back of the crop. The
    // same surface supplies both roots and tips so a turned head
    // doesn't expose the smooth cap between the side locks and nape.
    const comb=grow(rook?763:633);
    for(const side of [-1,1])for(let i=0;i<22;i++){
      const start=(rook?.074:.155)+(rook?.38:.32)*(i+comb())/22,phase=TAU*comb();
      const top=(rook?.77:.68)+.18*comb(),width=.006+.004*comb();
      const strands=Array.from({length:16},(_,j)=>{
        const t=j/15,wave=Math.sin(Math.PI*t);
        const u=side*(start+(.059+.022*Math.cos(phase))*t+.019*wave*Math.sin(phase+8*t));
        const p=foundation(u,top*(1-t)+(rook?.22:.038)*t);
        const out=unit(sub(p,[0,.165,0]));
        const lift=-.003+(rook?.013:.008)*wave+.0017*wave*Math.sin(phase+11*t);
        const w=width*(.006+.994*wave**.72);
        return {p:add(p,scale(out,lift)),out,w,d:w*.49,soft:.56};
      });
      deckHairLock(m,strands,3,[.65,.838+.102*comb(),.30],5);
    }
    if(rook)boothTempleWaves(m,grow(8861));
    else{
      // Tuck the ends behind the ears. Overlap soft locks from the
      // temple to the nape so the background cannot split the hairline.
      const random=grow(554);
      for(const side of [-1,1])for(let i=0;i<34;i++){
        const a=(i+random())/34,phase=random()*TAU;
        const fine=i%3===0,fall=.010*random();
        const rows=Array.from({length:14},(_,j)=>{
          const t=j/13,curl=Math.sin(t*Math.PI);
          const y=.186-(.096+fall-.007*a)*t+.004*Math.sin(a*8+t*3);
          // Pass behind the widest part of the helix before curling
          // forward to the nape. Keep shorter locks inside the hair bed.
          const turn=smoothStep(clamp((.154-y)/.065,0,1));
          const z=-.032+.035*turn-.059*a+.002*Math.sin(phase+t*6);
          const x=.087+.010*curl-.015*t-.017*a+.009*turn+
            .004*Math.sin(phase+5*t)*curl;
          const out=[side*.95,.02,-.31];
          const w=(fine?.00053:.0058)*(.014+.986*Math.sin(Math.PI*(.11+.89*t))**.98);
          return {p:[side*x,y,z],out,w,d:w*.62,soft:.6};
        });
        deckHairLock(m,rows,3,[.650,.859+.077*random(),.30],fine?3:5);
      }
    }
    for(const side of [-1,1])for(let i=0;i<43;i++){
      const q=(i+random()*.67)/43;
      const heavy=side===1,fringe=1-smoothStep(clamp(q*3.5,0,1));
      // Walk the part from brow to occiput. Distributing the roots along
      // this arc keeps the lifted fringe from gathering at a single point.
      const along=Math.PI*(.15+.77*q);
      const base=Math.atan2(Math.sin(part)*.75,Math.cos(along));
      const a=side*(1.23+1.91*q)-(heavy?0:side*.34*fringe);
      const ear=Math.exp(-(((q-.30)/.15)**2));
      const end=1.566-(rook?.094:.08)*smoothStep(q)+.035*ear+.025*fringe+.016*(random()-.5);
      const phase=TAU*random(),curl=.085+.105*random();
      const root=1.626+.044*Math.sin(along);
      const height=(rook?.022:.017)*(.78+.43*random())+.002*fringe;
      const layers=rook?4:3;
      for(let k=0;k<layers;k++){
        const fine=k>0,offset=fine?(random()-.5)*.193:0;
        const length=fine?.91+.15*random():1;
        const width=fine?.00021+.00056*random():.007+.004*random();
        const rows=Array.from({length:18},(_,j)=>{
          const t=j/17,s=t*length,wave=Math.sin(t*Math.PI);
          const wrap=smoothStep(clamp(s*1.25,0,1));
          const az=base+normAngle(a-base)*(.37*s+.63*wrap)+side*curl*Math.sin(phase+8*s)*wave+offset*s;
          const y=root+(end-root)*s**1.27+.009*wave*Math.sin(phase+8*s);
          const out=unit([Math.sin(az),clamp((y-1.561)/.071,-.16,2.),Math.cos(az)]);
          const lift=height*wave**.71*(1+.18*Math.sin(phase+10*s))+(fine?.002:0)*wave;
          const tuck=1-(rook?.63:.80)*smoothStep(clamp((1.60-y)/.073,0,1));
          const p=add(scalp(az,y),scale(out,.001+lift*tuck));
          p[1]+=(.006-.003*fringe)*Math.sin(Math.PI*Math.min(1,1.55*s));
          const w=width*(.009+.991*wave**(fine?.66:1.45));
          return {p,out,w,d:w*(fine?.62:.41),soft:.74};
        });
        deckHairLock(m,rows,3,[.65,.838+.102*random(),.30],fine?3:7);
      }
    }
    if(rook){
      // Overlapping waves behind the ears, between collar and crown.
      // A changing radius closes the nape as the hair tucks inwards.
      for(const side of [-1,1])for(let j=0;j<27;j++){
        const a=1.80+(j+random()*.7)*1.33/27;
        const phase=random()*TAU,end=.052+.033*random();
        const path=Array.from({length:16},(_,i)=>{
          const t=i/15,wave=Math.sin(Math.PI*t),y=.212+(end-.212)*t;
          const angle=side*(a+.15*Math.sin(phase+9*t)+.045*t);
          const out=unit([Math.sin(angle),.24-t*.58,Math.cos(angle)]);
          // Curl the ends back towards the ear. Vary the lower edge so
          // the nape breaks into locks instead of a single pointed tip.
          const depth=.110+.019*wave-.026*t+.009*Math.sin(phase+9*t);
          const p=[Math.sin(angle)*depth,y,Math.cos(angle)*depth-.013];
          const w=.0002+.014*wave**.78;
          return {p,out,w,d:.42*w,soft:.76};
        });
        deckHairLock(m,path,3,[.65,.838+.102*random(),.30],6);
      }
    }
    // Smaller locks slip out from the raised wave above the temples.
    // Start inside the mass of hair and taper the ends over the brow.
    // Carry fine fibres past the broad cards so the edge breaks up.
    for(const side of [-1,1])for(let i=0;i<16;i++){
      const q=(i+random()*.42)/16,root=part+side*(.12+.48*q);
      const azimuth=side*(.72+.84*q)+part*.30;
      const end=1.602-.044*q-.023*random()+(rook?.046-.022*q:.021);
      const phase=random()*TAU,depth=.007+.010*random();
      for(let k=0;k<5;k++){
        const offset=(random()-.5)*.075;
        const len=k?.86+.22*random():1;
        const rows=Array.from({length:16},(_,j)=>{
          const s=j/15,t=s*len,wave=Math.sin(s*Math.PI);
          const angle=root+(azimuth-root)*smoothStep(t)+side*.19*Math.sin(phase+t*6)*wave+offset;
          const y=1.632+(end-1.632)*t+.021*Math.sin(3.94*t);
          const out=unit([Math.sin(angle),clamp((y-1.57)*10,-.12,1),Math.cos(angle)]);
          const p=add(scalp(angle,y),scale(out,.0016+(depth+.006)*wave+.00047*k));
          const w=(k?.00027:.0035)*(.014+.986*wave**.77);
          return {p,out,w,d:w*.56,soft:.51};
        });
        deckHairLock(m,rows,3,[.65,.838+.102*random(),.30],k?3:5);
      }
    }
  }
  function hearthFittedHead(role,booth=false,standing=false){
    const m=mesh(),skin=rgb('#a37c62'),kade=role==='kade',pilot=role==='rook',doctor=role==='doctor',scientist=role==='van-esch',fitter=role==='mair',lookout=role==='lookout',shipwright=role==='tobin',fieldworker=role==='senet';
    const width=pilot?(booth?1.077:1.04):fieldworker?.96:doctor?.96:lookout?.96:fitter?.97:kade?(booth?1.015:.95):1.06,depth=doctor?.96:pilot?1.035:fieldworker?.97:1;
    const marr=role==='bartender',age=shipwright?1:fitter?.77:scientist?.49:marr?.52:0;
    m.uv=[];m.speechSeam=true;m.speechShape=[];
    if(fieldworker||booth||marr)m.faceFit=[width,depth];
    if(marr)m.counterPortrait=true;
    const bodyShape=booth?crewBodies[boothBuilds[role].base].face:null;
    // Shorten Kade's philtrum without shortening her neck. Move the
    // dental arches, tongue and both lips together through this region.
    function lowerFace(y,z){
      if(!booth||!kade)return 0;
      return smoothStep(clamp((.101-y)/.025,0,1))*smoothStep(clamp((y+.020)/.064,0,1))
        *smoothStep(clamp((z-.014)/.060,0,1));
    }
    for(const index of hearthHeadFaces){
      const at=index*8,v=hearthHeadVertices;
      const edit=index*6,shape=crewAgedFace,speech=crewSpeechShape;
      const x=(v[at]+age*shape[edit])*.0001,y=(v[at+1]+age*shape[edit+1])*.0001,z=(v[at+2]+age*shape[edit+2])*.0001;
      // Bring the relaxed lower vermilion into contact with the upper lip.
      // The donor's full opening and the fixed upper lip retain their shape.
      const seal=(booth?kade?.0032:.0028:marr?.0032:.0017)*clamp((-speech[edit+1]-50)/65,0,1)*clamp((z-.098)/.012,0,1)
        *clamp(1-Math.abs(y-.063)/.008,0,1);
      // Carry the soft lower lip farther than the corners on opening.
      // This delta vanishes at closure, including M, B and P.
      const curl=booth&&pilot?smoothStep(clamp((-speech[edit+1]-75)/65,0,1))*
        Math.exp(-(((Math.abs(x)-.012)/.014)**2+((y-.061)/.011)**2))*smoothStep(clamp((z-.084)/.015,0,1)):0;
      m.speechShape.push(speech[edit]*.0001*width,speech[edit+1]*.0001-seal-.0044*curl,speech[edit+2]*.0001*depth,
        speech[edit+3]*.001/width,speech[edit+4]*.001,speech[edit+5]*.001/depth);
      // The flared base ends below the turned-up collar in every head pose.
      const collar=fieldworker?smoothStep(clamp(-y/.092,0,1)):0;
      // Lift the corners into the cheeks and widen the smile without
      // moving the hinge, the eye sockets or the incisors.
      const smile=booth&&pilot?Math.exp(-(((Math.abs(x)-.031)/.019)**2+((y-.072)/.030)**2))*smoothStep(clamp((z-.06)/.04,0,1)):0;
      // Narrow the upper lid and raise the lower one toward the iris.
      // The socket and brow remain fixed. Ease the cheek up into the smile.
      const lid=booth?Math.exp(-(((Math.abs(x)-.036)/.021)**4+((y-.144)/.012)**2))*smoothStep(clamp((z-.08)/.02,0,1)):0;
      const nose=booth&&pilot?Math.exp(-((x/.023)**2+((y-.104)/.019)**2))*smoothStep(clamp((z-.103)/.023,0,1)):0;
      const lower=booth&&pilot?smoothStep(clamp((.096-y)/.046,0,1))*smoothStep(clamp((z-.084)/.033,0,1)):0;
      // Keep the smiling chin close to the neutral profile below the lip.
      const chin=booth&&pilot?Math.exp(-((x/.041)**2+((y-.030)/.024)**2))*smoothStep(clamp((z-.060)/.037,0,1)):0;
      m.p.push(x*width*(1-.32*collar+.18*smile),y+seal-.030*collar+.003*smile-.0033*nose-(pilot?.16:.17)*lid*(y-.143),
        z*depth*(1-.20*collar)-.001*smile-.002*lower+(.001+.009*smoothStep(clamp((y-.030)/.020,0,1)))*chin+.0046*nose);
      if(bodyShape){
        // Raise the eye globe, lid margins and lash line as a unit.
        // Fall off across the arch and the upper cheek, leaving the
        // bridge of the nose and the base of the brow in place.
        const socket=smoothStep(clamp((z-.052)/.033,0,1))
          *smoothStep(clamp((Math.abs(x)-.004)/.013,0,1))
          *smoothStep(clamp((.079-Math.abs(x))/.021,0,1))
          *smoothStep(clamp((.032-Math.abs(y-.144))/.019,0,1));
        m.p[m.p.length-2]+=(boothEyeHeight[role]-.144)*socket;
        // Curve the lower rim under the iris. Leave the globe and the
        // two canthi fixed and ease the lift into the upper fold.
        if(v[at+6]<8190){
          const dx=(Math.abs(m.p[m.p.length-3])-(pilot?.042:.039))/.014;
          const dy=(m.p[m.p.length-2]-boothEyeHeight[role])/.004;
          const margin=Math.exp(-dx*dx)*smoothStep(clamp((z-.077)/.020,0,1));
          m.p[m.p.length-2]+=margin*((pilot?.00076:x<0?-.00165:.00078)*Math.exp(-((dy-1.12)**2))-
            (pilot?.00118:x<0?.00235:.00075)*Math.exp(-((dy+1.13)**2)));
        }
        for(let axis=0;axis<3;axis++)m.p[m.p.length-3+axis]+=.000063*bodyShape[index*3+axis];
        if(pilot){
          // Set both sockets into the brow and upper cheek. Keep the
          // lids and the globe together across the full aperture.
          const plane=smoothStep(clamp((z-.032)/.045,0,1))
            *smoothStep(clamp((y-.095)/.033,0,1))
            *smoothStep(clamp((.225-y)/.059,0,1));
          // Blend the socket into the cheekbone on each side of the
          // nose. Leave the nasal wings and the lip seal untouched.
          const cheek=smoothStep(clamp((Math.abs(x)-.018)/.019,0,1))
            *smoothStep(clamp((.086-Math.abs(x))/.034,0,1))
            *smoothStep(clamp((z-.034)/.043,0,1))
            *smoothStep(clamp((y-.072)/.030,0,1))
            *smoothStep(clamp((.142-y)/.027,0,1));
          // Keep some projection above the bridge of the nose.
          const forehead=smoothStep(clamp((y-.153)/.039,0,1));
          const inset=plane*(1-.58*forehead)+cheek*(1-plane);
          m.p[m.p.length-3]*=1-.048*inset-.022*cheek;
          m.p[m.p.length-1]-=.0105*inset;
          // Broaden the two sides of the chin pad without advancing
          // its centre or displacing the lower lip.
          const pad=chin*smoothStep(clamp((.049-y)/.021,0,1));
          m.p[m.p.length-3]+=.004*pad*clamp(x/.021,-1,1);
        }
        if(kade){
          // Carry Kade’s sockets forward into the brow and cheek.
          // Keep the margin around both eyes rigid during the fit.
          const ridge=smoothStep(clamp((z-.026)/.045,0,1))
            *smoothStep(clamp((y-.081)/.045,0,1))
            *smoothStep(clamp((.236-y)/.064,0,1));
          // Advance the lips and dental arch by the same distance.
          const muzzle=smoothStep(clamp((z-.044)/.042,0,1))*smoothStep(clamp((y-.024)/.029,0,1))
            *smoothStep(clamp((.130-y)/.047,0,1));
          m.p[m.p.length-1]+=.011*ridge+.007*muzzle;
          m.p[m.p.length-3]+=.006*ridge*smoothStep(clamp((Math.abs(x)-.045)/.025,0,1))*Math.sign(x);
          // Recess the cheek below the cheekbone on the portrait. Fade
          // below the socket so neither eyeball nor lid changes shape.
          const cheek=Math.exp(-(((Math.abs(x)-.054)/.026)**2+((y-.094)/.038)**2));
          const cheekPad=cheek*smoothStep(clamp((.136-y)/.025,0,1))
            *smoothStep(clamp((z-.017)/.050,0,1))*smoothStep(clamp((Math.abs(x)-.025)/.019,0,1));
          const lips=Math.exp(-((x/.042)**4+((y-.066)/.019)**2))*smoothStep(clamp((z-.070)/.034,0,1));
          m.p[m.p.length-3]+=.0008*cheekPad*Math.sign(x)-.127*x*lips;
          const lift=lowerFace(y,z);
          const chin=Math.exp(-((x/.037)**2+((y-.018)/.018)**2))*smoothStep(clamp((z-.062)/.036,0,1));
          // Carry the chin pad across the jaw instead of ending at a
          // point. Fade before the lower lip and the dental cavity.
          const jaw=smoothStep(clamp((.069-y)/.031,0,1))*smoothStep(clamp((y+.014)/.034,0,1))
            *smoothStep(clamp((z-.039)/.050,0,1))*smoothStep(clamp((.062-Math.abs(x))/.032,0,1));
          m.p[m.p.length-3]+=.0036*jaw*clamp(x/.019,-1,1);
          m.p[m.p.length-2]+=.0105*lift+.0016*chin-.0022*jaw*smoothStep(clamp(Math.abs(x)/.023,0,1));
          m.p[m.p.length-1]+=-.0025*cheekPad+.004*lift+.002*chin;
          // Turn the lobe toward the jaw without moving the temple.
          const ear=smoothStep(clamp((Math.abs(x)-.075)/.016,0,1))
            *smoothStep(clamp((.029-z)/.019,0,1))*smoothStep(clamp((z+.038)/.017,0,1));
          const lobe=ear*smoothStep(clamp((.140-y)/.042,0,1))*smoothStep(clamp((y-.077)/.016,0,1));
          m.p[m.p.length-1]+=.006*ear+.013*lobe;
          m.p[m.p.length-2]+=.004*ear-.002*lobe;
          m.p[m.p.length-3]-=Math.sign(x)*.003*ear;
        }
      }
      if(marr){
        // Raise the orbit together with the globe, lids and brow.
        // Preserve the donor's lid spacing through the whole blink.
        const socket=smoothStep(clamp((z-.040)/.046,0,1))
          *smoothStep(clamp((y-.096)/.032,0,1))*smoothStep(clamp((.238-y)/.048,0,1))
          *smoothStep(clamp((.084-Math.abs(x))/.021,0,1));
        m.p[m.p.length-2]+=.006*socket;
        // Marr has a broad jaw below the moustache. Let it turn into
        // the neck under the ear without pulling the mouth or the lids.
        const jaw=smoothStep(clamp((.087-y)/.058,0,1))*smoothStep(clamp((y+.022)/.04,0,1))
          *smoothStep(clamp((z+.021)/.065,0,1));
        const ear=smoothStep(clamp((Math.abs(x)-.073)/.021,0,1))*smoothStep(clamp((.036-z)/.03,0,1));
        const chin=jaw*smoothStep(clamp((.056-y)/.025,0,1))*smoothStep(clamp((z-.054)/.049,0,1));
        m.p[m.p.length-3]+=.0045*chin*clamp(x/.024,-1,1)-.0012*jaw*clamp(x/.037,-1,1)-.006*ear*Math.sign(x);
        // Round the underside into the neck. Keep the ear lobe close to
        // the side of the jaw, particularly in a front view.
        const under=smoothStep(clamp((.04-y)/.032,0,1))*smoothStep(clamp((y+.042)/.041,0,1))
          *smoothStep(clamp((z-.008)/.051,0,1));
        const angle=smoothStep(clamp((Math.abs(x)-.024)/.037,0,1));
        m.p[m.p.length-2]+=.001*chin+.010*under+.002*jaw*angle+ear*(.11*(y-.116)+.001);
        m.p[m.p.length-3]-=.006*ear*Math.sign(x)*smoothStep(clamp((.117-y)/.033,0,1));
        const bridge=Math.exp(-((x/.019)**2+((y-.102)/.025)**2))*smoothStep(clamp((z-.099)/.035,0,1));
        m.p[m.p.length-1]+=.006*chin+.007*ear+.006*bridge;
      }
      m.n.push(...unit([(v[at+3]+age*shape[edit+3])/width,v[at+4]+age*shape[edit+4],(v[at+5]+age*shape[edit+5])/depth]));
      let skinU=v[at+6]*.0001;
      let skinV=v[at+7]*.0001;
      if(booth&&pilot){
        // U runs down the nose on this portrait. The dark alar crease
        // was on the bridge at U=.529, above the modeled nostril at
        // .543. Ease across the tip and back to the upper lip.
        const wing=smoothStep(clamp((.051-Math.abs(skinV-.5))/.030,0,1));
        const tip=smoothStep(clamp((skinU-.496)/.047,0,1));
        const lip=smoothStep(clamp((.582-skinU)/.039,0,1));
        skinU-=.014*wing*tip*lip;
        // The far ear occupied only the top of its painted island. Bind
        // the helix and lobe in rest space and keep stray curls off the
        // exposed temple between the ear and the outer eyebrow.
        const sx=-m.p[m.p.length-3],sy=m.p[m.p.length-2],sz=m.p[m.p.length-1];
        const ear=smoothStep(clamp((sx-.090)/.011,0,1))*smoothStep(clamp((.013-sz)/.019,0,1))
          *smoothStep(clamp((.163-sy)/.014,0,1))*smoothStep(clamp((sy-.082)/.016,0,1));
        const temple=smoothStep(clamp((sx-.063)/.022,0,1))*smoothStep(clamp((sy-.127)/.031,0,1))
          *smoothStep(clamp((.226-sy)/.026,0,1))*smoothStep(clamp((sz+.019)/.045,0,1));
        skinV+=temple*(.66-.61*sz-skinV);
        skinU+=temple*(.466-1.04*(sy-.142)-skinU);
        skinU+=ear*(clamp(.440+2.72*(.147-sy),.435,.582)-skinU);
        skinV+=ear*(clamp(.681-2.27*sz+1.56*(sx-.094),.69,.78)-skinV);
      }
      if(booth&&kade){
        // The outer rim of each ear was sampling hair. Use the helix,
        // concha and lobe of the skin atlas on the corresponding folds.
        const ear=smoothStep(clamp((Math.abs(x)-.080)/.011,0,1))
          *smoothStep(clamp((.026-z)/.016,0,1))*smoothStep(clamp((z+.036)/.012,0,1))
          *smoothStep(clamp((.161-y)/.012,0,1))*smoothStep(clamp((y-.079)/.015,0,1));
        const h=clamp((.151-y)/.056,0,1);
        const across=clamp((.012-z-.014*h*h)/.034,0,1);
        const u=.426+.118*h;
        const v=.710+(.064-.040*h*h)*across;
        skinU+=ear*(u-skinU);
        skinV+=ear*((x<0?v:1-v)-skinV);
      }
      m.uv.push(skinU,skinV);
      m.c.push(...(booth&&pilot?[.74,skin[1],skin[2]]:skin));
      // Keep the material boundary above the forehead and under the
      // hair bed. Mixed scalp and skin triangles show as dark wedges.
      const roots=booth&&y>.257+.12*z-.044*Math.abs(x);
      m.e.push(roots?-10:y<=crewLipY&&z>.053?-3:fieldworker?-8:0);
    }
    if((booth&&pilot)||marr){
      // The base of the mouth follows the mandible during jaw opening.
      // Fade out below the vermilion and before the external chin.
      for(let i=0;i<m.p.length;i+=3){
        const y=m.p[i+1],z=m.p[i+2];
        if(z<=.055||z>=.112||y<=.010||y>=.062)continue;
        const floor=smoothStep(clamp((z-.055)/.015,0,1))*smoothStep(clamp((.112-z)/.019,0,1))
          *smoothStep(clamp((.062-y)/.015,0,1))*smoothStep(clamp((y-.010)/.023,0,1));
        m.speechShape[i*2+1]-=.006*floor;
      }
    }
    if(booth||marr)fitBoothNormals(m);
    if(booth||marr){
      if(booth)m.boothPortrait=pilot?1:2;
      m.brow=boothExpression(m,'brow');
      m.lipRaise=boothExpression(m,'lipRaise');
    }
    if(booth&&pilot)m.smile=boothExpression(m);
    const mouthTones=[booth&&pilot?'#cba38c':'#bcad9b','#9f8978',booth&&pilot?'#993237':'#714247'].map(rgb);
    for(const index of crewMouthFaces){
      const v=crewMouthVertices,i=index*13;
      const tissue=v[i+12],crown=fieldworker&&tissue!==2;
      // Keep Senet's upper incisors seated just inside the upper lip and let
      // the lower arch recede below the lip during quiet conversation.
      const lift=lowerFace(v[i+1]*.0001,v[i+2]*.0001);
      // Rook's upper arch is fixed to the skull. Set it high enough to
      // leave a narrow crescent of shadow above the lower lip at rest.
      const upper=booth&&pilot&&tissue===0;
      // Shorten the point of the near canine. Blend into the sides
      // of the crown and leave the incisor edges and roots in place.
      const tip=upper?Math.exp(-(((Math.abs(v[i])-201)/22)**2))*smoothStep(clamp((644-v[i+1])/24,0,1)):0;
      // The central and lateral incisors have a flatter cutting edge
      // than the canines. Bring the rounded corners down to that edge,
      // leaving a shallow notch and the gum line untouched.
      const lateral=smoothStep(clamp((Math.abs(v[i])-83)/26,0,1));
      const cutting=upper?(1-smoothStep(clamp((Math.abs(v[i])-147)/31,0,1)))*
        (1-smoothStep(clamp((v[i+1]-624)/39,0,1))):0;
      const corner=.0001*cutting*Math.min(15,Math.max(0,v[i+1]-605-14*lateral));
      // Slightly lengthen the far incisor and its neighbour, keeping
      // the root fixed where the arch turns back under the upper lip.
      const far=upper?.0013*smoothStep(clamp((21-v[i])/95,0,1))*
        (1-smoothStep(clamp((v[i+1]-623)/54,0,1))):0;
      const seat=upper?.00291-.0026*smoothStep(clamp((v[i]-110)/103,0,1))+.00058*tip-corner-far:
        marr&&tissue===0?.0026:0;
      const recess=crown?.0015:marr&&tissue!==2?.0025:upper?.00136:booth&&pilot&&tissue===1?.004:0;
      // Seat Kade’s two arches together, clearing the inner lip at rest
      // and the lower lip on an open vowel without changing the bite.
      const arch=booth&&kade&&tissue!==2;
      m.p.push(v[i]*.0001*width,v[i+1]*.0001+seat+(arch?.0013:0)+.0105*lift-(crown?(tissue===0?.0013:.0018):0),
        v[i+2]*.0001*depth+.004*lift-recess+(booth&&kade?.007:0)-(arch?.00055:0));
      m.n.push(...unit([v[i+3]/width,v[i+4],v[i+5]/depth]));
      m.speechShape.push(v[i+6]*.0001*width,v[i+7]*.0001,v[i+8]*.0001*depth,
        v[i+9]*.001/width,v[i+10]*.001,v[i+11]*.001/depth);
      // Light reaches the projecting incisors before the back of the arch or
      // tongue. Both renderers shade these occluded surfaces with the scene lamps.
      const front=clamp((v[i+2]-770)/300,0,1);
      // In the three-quarter smile the lower row sits in the shadow of
      // the upper arch. Keep it attached to the moving jaw during speech.
      // The exposed tongue picks up warm light reflected from the lip.
      // Keep that bounce off the teeth and the back of the throat.
      const tongue=marr?.51+.48*front:booth&&pilot?.31+.77*smoothStep(clamp((v[i+2]-792)/196,0,1)):.32+.38*front;
      // In the booth, the lip corners screen the sides of both arches.
      const aperture=(booth||marr)&&!(marr&&tissue===2)?1-(kade||marr?.64:.36)*smoothStep(clamp((Math.abs(v[i])-94)/170,0,1)):1;
      const enamel=marr?(tissue===0?.47:.17)+.30*front:upper?.70+.09*front:booth&&pilot?.26+.39*front:
        arch?tissue===1?.20+.35*front:.29+.43*front:.43+.53*front;
      const gum=smoothStep(clamp((v[i+1]-480)/88,0,1));
      const ambient=tissue===2?tongue*(.66+.34*front):
        enamel*(tissue===1?.39+.61*gum:1);
      const light=(booth||marr)?aperture*ambient:tissue===2?tongue:enamel;
      // Occlusion under the lip and between crowns. Use the donor
      // normals so this follows each tooth through both render paths.
      const shade=upper||marr&&tissue===0?(.56+.44*smoothStep(clamp((v[i+5]+50)/940,0,1)))
        *(1-.46*smoothStep(clamp((v[i+1]-632)/82,0,1))):1;
      m.c.push(...scale(mouthTones[tissue],light*shade));m.e.push(fieldworker||booth||marr?-7:0);m.uv.push(-1,0);
    }
    if((booth&&pilot)||marr)refineBoothMouth(m);
    if(booth&&kade){
      boothLashes(m);
      // Seat the bezel on the outer lobe, along its fitted normal.
      // All three sections share the rigid part of the head rotation.
      const anchor=3*hearthHeadFaces.indexOf(2081);
      const root=m.p.slice(anchor,anchor+3),axis=m.n.slice(anchor,anchor+3);
      const pin=h=>add(root,scale(axis,h));
      tube(m,pin(-.0013),pin(.0003),.0016,.0024,'#462c20',14,-9);
      tube(m,pin(.0003),pin(.0011),.0024,.0017,'#967655',14,-9);
      tube(m,pin(.0011),pin(.00155),.00155,.00085,'#514036',12,-9);
    }
    const rim=hearthNeckHem.map(index=>{
      const at=index*8,v=hearthHeadVertices,y=v[at+1]*.0001,c=fieldworker?smoothStep(clamp(-y/.092,0,1)):0;
      return [v[at]*.0001*width*(1-.32*c),y-.030*c,v[at+2]*.0001*depth*(1-.20*c)];
    });
    // The donor skin traverses each hem edge from j to i. Close it in the
    // opposite order, including where the cut doubles back at the tendons.
    const neckCenter=mean(rim);
    for(let i=0;i<rim.length;i++){
      const j=(i+1)%rim.length;
      tri(m,neckCenter,rim[i],rim[j],'#846249');
    }
    while(m.uv.length<m.p.length/3*2)m.uv.push(-1,0);
    const random=grow(kade?7182:pilot?9461:doctor?872:fieldworker?42231:shipwright?32145:fitter?18327:lookout?63241:scientist?39251:13074);
    function scalp(angle,y){
      const a=((angle/TAU%1+1)%1)*80,h=clamp((y-1.455)/.224*40,0,39.999);
      const i=Math.floor(a),j=Math.floor(h),u=a-i,v=h-j;
      const row=k=>hearthScalp[k*80+i]*(1-u)+hearthScalp[k*80+(i+1)%80]*u;
      const r=.0001*(row(j)*(1-v)+row(j+1)*v);
      return [width*r*Math.sin(angle),y-1.392,depth*r*Math.cos(angle)];
    }
    // The fringe sweeps from Kade's part across her brow. The bartender's
    // shorter waves follow the temples. Tips finish against the photographed
    // hairline and stack in thin layers over the curved scalp.
    const hairStart=m.e.length;
    for(let i=0;i<(pilot?154:fieldworker?168:lookout?124:shipwright?153:fitter?147:scientist?135:kade?218:marr?146:90);i++){
      const a=i*2.39996+random()*.23,front=(1+Math.cos(a))*.5;
      const tip=(pilot?1.450+.181*front**2.1-.039*Math.sin(a)*front:
        kade?1.461+.165*front**1.8-.042*Math.sin(a)*front:
        marr?1.525+.107*front**2+.004*Math.sin(a*4):
        fieldworker?1.502+.124*front**2.1-.014*Math.sin(a+.40)*front:shipwright?1.448+.202*front**1.65:scientist?1.448+.183*front**1.5:lookout?1.491+.151*front**1.8-.037*Math.sin(a)*front:1.466+.149*front)+.015*random();
      // Keep the undergrowth behind the pinna. The fitted outer
      // waves already dress the temple and continue down to the neck.
      const ear=1-smoothStep(clamp((Math.abs(front-.554)-.084)/.254,0,1));
      const brow=smoothStep(clamp((front-.60)/.22,0,1));
      const end=booth?Math.max(tip,1.478+.096*ear,1.475+.146*brow):tip;
      const start=1.653+.023*random(),phase=random()*TAU;
      const thick=(kade?.0011:.00125)*(.7+.5*random()),wide=(kade?.0031:marr?.0031:.0045)*(.72+.55*random());
      const shift=fieldworker?.78*normAngle(Math.PI-a):pilot?.90*Math.sin(a+.64):doctor||fitter?-.83*Math.sin(a):lookout?(.50+.71*front)*Math.sin(a-.7):kade?(.65+.46*front)*Math.sin(a-.52):marr?.56*Math.sin(a+.91):.19*Math.sin(a+.9);
      const rows=Array.from({length:13},(_,j)=>{
        const t=j/12,y=start+(end-start)*t,az=a+(1-t)*shift+(fieldworker?.25:pilot?.12:scientist||fitter||lookout||shipwright?.17:marr?.12:.026)*Math.sin(phase+(scientist?9:fieldworker?11+3*Math.cos(phase):6)*t);
        const out=unit([Math.sin(az),clamp((y-1.561)/.085,-.2,1.5),Math.cos(az)]);
        const full=.06+.94*Math.sin(Math.PI*t)**.63;
        const volume=booth?-.001:pilot?.016*(.62+.38*Math.sin(phase+4*t)**2):fieldworker?.008+.007*Math.sin(phase+13*t):scientist||fitter||lookout||shipwright?.013+.005*Math.cos(phase+9*t):kade?.006+.0026*Math.cos(phase+5*t):doctor?.001:marr?.005+.003*Math.cos(phase+9*t):.002;
        return {p:add(scalp(az,y),scale(out,.0007+(thick+volume)*full)),out,soft:.67,
          w:(booth?.94:pilot?1.65:kade?1.20:1)*wide*full,d:thick*full};
      });
      // Keep the dense undercoat behind the fitted front hairline.
      const fibre=.859+.084*random();
      if(booth&&pilot&&front>.91)continue;
      if(marr&&front>.17)continue; // the shorter curls form their own hairline
      deckHairLock(m,rows,3,[.650,fibre,.30],6);
    }
    if(booth){
      boothHair(m,scalp,random,pilot);
      boothRimLocks(m,pilot);
      if(pilot){
        // Lay down the short side of the part above the left temple.
        // Move the undercoat and outer waves together. Transform both
        // the comb direction and the surface normal with the new slope.
        for(let j=3*hairStart;j<m.p.length;j+=3){
          const x=m.p[j],y=m.p[j+1];
          if(x>=0||y<=.204)continue;
          const t=Math.min(1,-x/.092),slope=.30*smoothStep(t);
          const dx=.30*6*t*(1-t)*(y-.204)/.092,dy=1-slope;
          m.p[j+1]-=slope*(y-.204);
          const ny=m.n[j+1]/dy;
          const n=unit([m.n[j]-dx*ny,ny,m.n[j+2]]);
          const a=2*m.c[j]-1,b=2*m.c[j+1]-1;
          const tangent=unit([a,dx*a+dy*b,2*m.c[j+2]-1]);
          for(let k=0;k<3;k++){m.n[j+k]=n[k];m.c[j+k]=.5+.5*tangent[k]}
        }
      }
      if(standing&&pilot){
        // The crown breaks into overlapping curls over the occiput.
        // Short fibres follow the same sweep and taper onto the nape.
        const rnd=grow(90265);
        for(let i=0;i<158;i++){
          const az=Math.PI+2.78*((i+rnd())/158-.5);
          const phase=TAU*rnd(),fine=i%3===0;
          const top=.252+.027*rnd(),tip=.006+.038*rnd()+.082*Math.abs(Math.sin(az))**5;
          const rows=Array.from({length:23},(_,j)=>{
            const t=j/22,flow=Math.sin(Math.PI*t),y=top+(tip-top)*t;
            const a=az+.142*Math.sin(phase+10*t)+.23*(1-t)+.20*t*t*Math.cos(phase);
            const out=unit([Math.sin(a),.45-t*.6,Math.cos(a)]);
            const breadth=.104+.026*flow-.023*t**3;
            const depth=.103+.052*flow-.021*t;
            const lift=.006*Math.sin(phase+t*12)+.005*Math.cos(t*4+az*5);
            const w=(fine?.00074:.0074)*(.018+.982*flow**.76);
            return {p:[(breadth+lift)*Math.sin(a),y,(depth+lift)*Math.cos(a)],out,w,d:w*.55,soft:.64};
          });
          deckHairLock(m,rows,3,[.65,.838+.10*rnd(),.30],fine?3:5);
        }
        // Trace the outer volume of the existing locks in a spherical
        // grid. Anchor finer wisps inside it at both ends, with a small
        // free arch between. This keeps them attached on every turn.
        const cols=72,rows=37,radii=new Float32Array(cols*rows);
        const centre=[0,.166,-.012];
        for(let j=hairStart*3;j<m.p.length;j+=3){
          const x=m.p[j],y=m.p[j+1]-centre[1],z=m.p[j+2]-centre[2];
          const r=Math.hypot(x,y,z);
          const a=Math.round(Math.atan2(x,z)*cols/TAU),b=Math.round((rows-1)*Math.acos(clamp(y/r,-1,1))/Math.PI);
          const slot=b*cols+(a+cols)%cols;
          radii[slot]=Math.max(radii[slot],r);
        }
        function surface(a,b){
          let total=0,weight=0;
          const u=cols*a/TAU,v=(rows-1)*b/Math.PI;
          for(let i=Math.floor(u)-1;i<=u+2;i++)for(let j=Math.max(0,Math.floor(v)-1);j<=Math.min(rows-1,v+2);j++){
            const r=radii[j*cols+(i+cols)%cols];
            if(!r)continue;
            const w=Math.exp(-.84*((i-u)**2+(j-v)**2));
            total+=w*r;weight+=w;
          }
          return weight?total/weight:0;
        }
        m.fineLocks=m.e.length;
        for(let i=0;i<245;i++){
          const side=i%2?1:-1,phase=rnd()*TAU,front=i%5===0;
          const from=front?.22+rnd()*.38:.48+2.16*rnd(),height=.16+rnd()*(front?.21:.89);
          const fall=.44+.70*rnd(),lift=.002+.006*rnd();
          const curve=[];
          for(let j=0;j<=16;j++){
            const t=j/16,h=Math.sin(t*Math.PI);
            const a=side*(from+.46*t+.098*h*Math.sin(phase+9*t));
            const b=height+fall*t+.078*h*Math.cos(phase+7*t);
            const r=surface(a,b);
            if(!r)break;
            const out=[Math.sin(a)*Math.sin(b),Math.cos(b),Math.cos(a)*Math.sin(b)];
            const w=(i%4?.00050:.00106)*(.04+.96*h**.65);
            curve.push({p:add(centre,scale(out,r-.010+(.010+lift)*h)),out,w,d:w*.63,soft:.64});
          }
          if(curve.length===17)deckHairLock(m,curve,3,[.65,.838+.102*rnd(),.30],3);
        }
      }
      m.e.fill(-10,hairStart);
    }
    if(fieldworker){
      // The bun is pinned above the occiput. Curved locks overlap a small
      // continuous core, with thinner wisps unwinding toward the temples.
      const center=[.018,.199,-.161],first=m.p.length;
      deckContour(m,center,[[-.063,.023,.021],[-.050,.047,.041],[-.025,.065,.053],
        [0,.071,.059],[.028,.064,.053],[.049,.044,.037],[.060,.018,.016]],'#332a25',36);
      mapSurfaceTriangles(m,first,m.p.length,(x,y,z)=>[.909+x*.88,.954+(y-.241)*.42]);
      for(let i=0;i<54;i++){
        const phase=i*2.39996,r=.98+.066*random();
        const rows=Array.from({length:20},(_,j)=>{
          const t=j/19,lat=(t-.5)*2.86,a=phase+2.72*t+.14*Math.sin(phase+12*t);
          const out=[Math.cos(a)*Math.cos(lat),Math.sin(lat),Math.sin(a)*Math.cos(lat)];
          const full=.16+.84*Math.sin(Math.PI*t);
          return {p:add(center,[r*.071*out[0],r*.064*out[1],r*.059*out[2]]),out,w:.0039*full,d:.0018*full};
        });
        deckHairLock(m,rows,3,[.653,.83+.10*random(),.30],5);
      }
      // Loose coils catch the window light around the pinned hair. They
      // turn back into the same bun at both ends instead of floating off it.
      for(let i=0;i<112;i++){
        const a=i*2.39996,lat=-1.26+random()*2.54,phase=random()*TAU;
        const axis=unit([Math.cos(a)*Math.cos(lat),Math.sin(lat),Math.sin(a)*Math.cos(lat)]);
        const along=unit(cross(axis,[0,1,0])),across=cross(axis,along);
        const root=add(center,[.065*axis[0],.058*axis[1],.054*axis[2]]);
        const height=.012+.038*random(),sweep=.025+.032*random();
        const rows=Array.from({length:17},(_,j)=>{
          const t=j/16,arch=Math.sin(Math.PI*t),wave=phase+t*10.5;
          const q=add(root,add(scale(along,(t-.5)*sweep+.005*arch*Math.cos(wave)),add(scale(axis,arch*height),scale(across,.012*arch*Math.sin(wave)))));
          const radius=.00029+.00053*arch;
          return {p:q,out:axis,w:radius,d:radius*.65};
        });
        deckHairLock(m,rows,3,[.650,.847+.093*random(),.30],4);
      }
      for(const side of [-1,1])for(let i=0;i<5;i++){
        const start=side*(.64+.104*i),phase=random()*TAU;
        const rows=Array.from({length:18},(_,j)=>{
          const t=j/17,az=start+side*(.17*t+.094*Math.sin(phase+t*7.4)),y=1.609-(.073+.031*(i%3)/2)*t;
          const out=unit([Math.sin(az),.08,Math.cos(az)]),p=add(scalp(az,y),scale(out,.003+.004*t));
          return {p,out,w:.0015*(1-.88*t),d:.0007*(1-.82*t)};
        });
        deckHairLock(m,rows,3,[.646,.846+.09*random(),.29],4);
      }
      // Gathered coils spread out from the knot across the crown and
      // behind the ears. Each coil and its finer neighbour share the
      // same two roots. Measure the lift from the fitted scalp at every
      // station so a turning head doesn't expose disconnected ringlets.
      // Stagger the wet clumps across the part. The crown needs its own
      // coverage: a random sample between the temple and crown leaves
      // the broad underlying ribbons exposed as she turns to the yard.
      for(let i=0;i<153;i++){
        const side=i%2?1:-1,a=side*(.04+random()*3.06);
        const low=1.489+.124*((1+Math.cos(a))*.5)**2;
        const crown=i%8===0||i%8===5; // alternate sides across pairs
        const root=low+(1.648-low)*(crown?.80+.2*random():random()),end=Math.min(1.674,root+.044+.031*random());
        const phase=TAU*random(),twist=7+random()*6,reach=.14+random()*.32;
        const lift=.018+random()*.021,loop=.005+random()*.007;
        const radius=.0012+.0027*random();
        for(let k=0;k<(i%3?1:2);k++){
          const rows=Array.from({length:23},(_,j)=>{
            const t=j/22,arch=Math.sin(Math.PI*t),theta=phase+twist*t+k*.35;
            const az=a+side*(reach*t+arch*.145*Math.sin(theta));
            const y=root+(end-root)*t+arch*loop*Math.cos(theta);
            const out=unit([Math.sin(az),clamp((y-1.56)/.085,-.2,1.5),Math.cos(az)]);
            // Keep the upper curls close to the crown. More of the
            // volume is gathered behind her ear than above her brow.
            const temple=smoothStep(clamp((Math.cos(a)-.32)/.52,0,1));
            const height=.0005+arch*(lift+.008*Math.sin(theta)+k*.005)*(1-.58*smoothStep(clamp((y-1.618)/.050,0,1)))*(1-.32*temple);
            const w=(k?.00041:radius)*(.18+.82*arch)*(.86+.14*Math.cos(theta));
            return {p:add(scalp(az,y),scale(out,height)),out,w,d:w*.61,soft:.33};
          });
          deckHairLock(m,rows,3,[.65,.842+.089*random(),.30],k?4:5);
        }
      }
      // Pin the lower hair into the knot. Its shorter wisps hang
      // towards the nape rather than following a combed skull.
      for(let i=0;i<68;i++){
        const side=i%2?1:-1,phase=TAU*random(),a=side*(1.49+1.35*random());
        const length=.082+random()*.079,width=.00045+random()*.0019;
        const start=1.57+.052*random(),reach=.38+.48*random();
        const rows=Array.from({length:31},(_,j)=>{
          const t=j/30,arch=Math.sin(Math.PI*t),turn=phase+t*(14+5*Math.cos(phase));
          const az=a+side*(reach*t+.16*arch*Math.cos(turn));
          // Below the ear the measured scalp rings include the ear
          // shell. Walk around the nape instead of tracing that edge.
          const y=start-t*Math.min(length,start-1.456)+arch*.015*Math.sin(turn);
          const out=unit([Math.sin(az),-.30,Math.cos(az)]);
          const lift=.0006+arch*(.030+.014*Math.cos(turn*.54));
          const w=width*(.27+.73*arch);
          const base=scalp(az,y);
          const nape=[.077*Math.sin(az),y-1.392,.098*Math.cos(az)-.016];
          const blend=arch*smoothStep(clamp((1.575-y)/.065,0,1));
          return {p:add(V.mix(base,nape,blend),scale(out,lift)),out,w,d:w*.84};
        });
        deckHairLock(m,rows,3,[.65,.843+.089*random(),.30],4);
      }
      // Loose spirals wind over the knot itself. Give each one a
      // narrower companion to break the silhouette against the glass.
      for(let i=0;i<42;i++){
        const phase=TAU*random(),a=i*2.39996,turns=7+random()*9;
        const y0=-.89+.89*random(),height=.54+.89*random();
        const depth=.020+.016*random(),width=.0013+.0020*random();
        for(let k=0;k<2;k++){
          const rows=Array.from({length:25},(_,j)=>{
            const t=j/24,arch=Math.sin(Math.PI*t),theta=phase+t*turns+k*.5;
            const lat=y0+t*height+.16*arch*Math.sin(theta);
            const az=a+1.7*t+.21*arch*Math.cos(theta);
            const out=[Math.cos(az)*Math.cos(lat),Math.sin(lat),Math.sin(az)*Math.cos(lat)];
            const r=-.005+arch*(depth+.010*Math.cos(theta)+.006*k);
            const p=add(center,[(.071+r)*out[0],(.064+r)*out[1],(.059+r)*out[2]]);
            const w=(k?.00038:width)*(.28+.72*arch);
            return {p,out,w,d:w*.74,soft:.3};
          });
          deckHairLock(m,rows,3,[.65,.841+.09*random(),.30],4);
        }
      }
      // Taper a few finer, escaped strands down the back of the neck.
      // Sink the roots into the pinned hair above and behind each ear.
      for(let i=0;i<36;i++){
        const side=i%2?1:-1,a=side*(1.91+.85*random()),phase=TAU*random();
        const length=.080+.048*random(),reach=.035+.030*random(),twist=8+random()*8;
        const rows=Array.from({length:28},(_,j)=>{
          const t=j/27,turn=phase+t*twist,az=a+side*t*(.28+.17*Math.sin(turn));
          const y=1.541-length*t+.009*t*Math.cos(turn);
          const out=[Math.sin(az),0,Math.cos(az)];
          const base=[.073*out[0],y-1.392,.096*out[2]-.014];
          const p=add(base,scale(out,reach*Math.sin(t*2.3)+.013*t*Math.sin(turn)));
          const w=(i%3?.00081:.00141)*(1-.83*t);
          return {p,out,w,d:w*.76};
        });
        deckHairLock(m,rows,3,[.65,.841+.09*random(),.30],4);
      }
      m.e.fill(-10,hairStart);
    }
    if(marr){
      const bed=boothHair(m,scalp,random,false,true);
      // Sweep the greying sideburns back into the dark curls. Sample
      // the silver strands beside the ear in Marr's own skin atlas.
      for(const side of [-1,1])for(let i=0;i<88;i++){
        const start=.93+.53*random(),base=.10+.187*random();
        const phase=TAU*random(),length=.40+.41*random();
        const rows=Array.from({length:11},(_,j)=>{
          const t=j/10,bend=Math.sin(t*Math.PI);
          const a=side*(start+length*t),h=base+.105*t+.038*bend*Math.sin(phase+7*t);
          const out=unit([Math.sin(a),.19+.34*t,Math.cos(a)]);
          const w=.00012+.00174*bend;
          return {p:add(bed(a,h),scale(out,-.004+.009*bend)),out,w,d:w*.56,soft:.69};
        });
        if(i%3===0)deckHairLock(m,rows,3,[.65,.86+.07*random(),.30],4);
        else deckHairLock(m,rows,0,[.665,.642+.023*random(),.133],4);
      }
      // Short bent tufts grow tangentially out of the combed layer.
      // Anchor both ends to the scalp so the tips do not hang over the brow.
      for(let i=0;i<326;i++){
        const a=i*2.39996,front=.5+.5*Math.cos(a),phase=TAU*random();
        const temple=Math.sin(a)**2;
        const root=.06+random()*(.55+.19*front);
        // Shorter, close-set waves at the temples, deeper overlapping
        // curls along the brow. Keep their ends rooted under the next curl.
        const rise=.009+.005*random()-.004*temple,sweep=.28+.34*random();
        const rows=Array.from({length:11},(_,j)=>{
          const t=j/10,arch=Math.sin(Math.PI*t),az=a+sweep*t+.106*arch*Math.sin(phase+6*t);
          const h=root+.093*t+.078*arch*Math.cos(phase+6*t);
          const out=unit([Math.sin(az),1.6*h,Math.cos(az)]);
          const w=.00014+.00236*arch;
          return {p:add(bed(az,h),scale(out,-.003+rise*arch)),out,w,d:w*.75,soft:.73};
        });
        if(temple>.64&&i%3===1)deckHairLock(m,rows,0,[.614,.618+.042*random(),.13],5);
        else deckHairLock(m,rows,3,[.65,.879+.057*random(),.30],5);
      }
      // Taper the lamp response across the whole crown, including the
      // base below the curls, to keep the temple greys cool.
      m.e.fill(-5.5,hairStart);
      while(m.uv.length<m.e.length*2)m.uv.push(-1,0);
      for(let i=hairStart;i<m.e.length;i++){
        if(m.uv[2*i]<0){m.uv[2*i]=.88;m.uv[2*i+1]=.95;}
      }
    }
    if(doctor||fitter){
      const at=m.p.length;
      deckContour(m,[0,.122,-.109],[[-.042,.017,.021],[-.032,.039,.043],[-.016,.050,.052],
        [0,.054,.054],[.020,.050,.049],[.036,.035,.039],[.044,.014,.018]],'#39302a',36);
      mapSurfaceTriangles(m,at,m.p.length,(x,y,z)=>[.909+x*.96,.953+(y-.122)*.73]);
      for(let i=0;i<12;i++){
        const rows=Array.from({length:15},(_,j)=>{
          const t=j/14,a=i*TAU/12+1.23*t,lat=(t-.50)*2.64,out=[Math.cos(a)*Math.cos(lat),Math.sin(lat),Math.sin(a)*Math.cos(lat)];
          const full=.16+.84*Math.sin(Math.PI*t);
          return {p:[.055*out[0],.122+.044*out[1],-.109+.054*out[2]],out,w:.0041*full,d:.0018*full};
        });
        deckHairLock(m,rows,3,[.652,.87+.06*random(),.30],6);
      }
    }
    return m;
  }
  function deckHead(role){
    if(['kade','bartender','rook','doctor','van-esch','mair','lookout','tobin','senet'].includes(role))return hearthFittedHead(role);
    const portrait=['rook','doctor','kez','patient','father','daughter','kade','bartender'].includes(role),helmet=role==='guard'||role==='port watch';
    const m=mesh(),medic=role==='medic'||role==='porter',skin=medic?'#ad795e':role==='port watch'?'#835e47':'#976d54';
    const form=(center,rows,tone,n)=>deckContour(m,center,rows,tone,n);
    const rolePanel=medic||role==='rook'||role==='kez'||role==='father'||role==='kade'?0:1;
    const rings=90,sectors=96,col=rgb(skin);
    const speaks=['rook','doctor','kez','kade','bartender'].includes(role);
    // Neighbouring triangles share normals and atlas coordinates, including
    // at the UV seam. Sample each landmark once for this fitted head.
    const samples=Array.from({length:rings+1},(_,j)=>Array.from({length:sectors+1},(_,i)=>{
      const u=i/sectors,v=j/rings,angle=(u-.5)*TAU,y=1.335+v*.346;
      const pos=deckHeadSurface(angle,y);
      const vertical=sub(deckHeadSurface(angle,Math.min(1.681,y+.0007)),deckHeadSurface(angle,Math.max(1.335,y-.0007)));
      const around=sub(deckHeadSurface(angle+.006,y),deckHeadSurface(angle-.006,y));
      const normal=unit(cross(around,vertical));
      return {pos,normal,uv:atlasQuarter(rolePanel,u,1-v)};
    }));
    m.uv=[];
    for(let j=0;j<rings;j++)for(let i=0;i<sectors;i++){
      const a=samples[j][i],b=samples[j][i+1],c=samples[j+1][i+1],d=samples[j+1][i];
      for(const v of [a,b,c,a,c,d]){
        // Two coincident lip edges separate when the lower jaw opens.
        const edge=speaks&&j===28&&(v===c||v===d)?-3:0;
        m.p.push(...v.pos);m.n.push(...v.normal);m.c.push(...col);m.e.push(edge);m.uv.push(...v.uv);
      }
    }
    if(speaks){
      m.speechSeam=true;
      const mouth=rgb('#422c2a');
      for(let i=0;i<sectors;i++){
        const a=samples[29][i],b=samples[29][i+1];
        if(a.pos[2]<.052||b.pos[2]<.052||Math.min(Math.abs(a.pos[0]),Math.abs(b.pos[0]))>.053)continue;
        for(const [v,lower] of [[a,1],[b,1],[b,0],[a,1],[b,0],[a,0]]){
          m.p.push(...v.pos);m.n.push(...v.normal);m.c.push(...mouth);m.e.push(lower?-3:0);m.uv.push(-1,0);
        }
      }
    }
    for(const y of [1.335,1.681]){
      const ring=Array.from({length:sectors},(_,i)=>deckHeadSurface(i/sectors*TAU,y));
      cap(m,ring,y>1.6?'#302820':skin,0,[0,1.54,0]);
    }
    // The visible ear is raised above the cheek, with the ear folds from the profile.
    for(const side of [-1,1]){
      const start=m.p.length;
      form([side*.103,1.519,-.006],[[-.031,.006,.010],[ -.019,.012,.017],
        [0,.015,.021],[.019,.013,.018],[.030,.007,.010]],skin,16);
      mapSurfaceTriangles(m,start,m.p.length,(x,y,z)=>atlasQuarter(rolePanel+2,
        (portrait?(role==='doctor'?.46:.428):medic?.405:.375)+(z+.006)*3.25,(portrait?.411:.515)-(y-1.519)*3.18));
    }
    if(portrait){
      // Layer overlapping locks from the crown toward the temples and nape.
      const rand=grow(role==='rook'?743:role==='doctor'?305:role==='kez'?658:204);
      const long=role==='rook'||role==='kez'||role==='daughter';
      for(let i=0;i<(long?114:62);i++){
        const a=i*2.39996+.15*rand(),wave=rand()*TAU,depth=long?.0033:.0019;
        const forward=(1+Math.cos(a))*.5;
        const end=(role==='daughter'?1.44:1.46)+.145*forward+.018*rand()+(role==='patient'?.034*forward**3:0),begin=1.65+.029*rand();
        const rows=Array.from({length:11},(_,j)=>{
          const f=j/10,y=begin+(end-begin)*f,az=a+(long?.65:.3)*(1-f)+.09*Math.sin(f*7+wave);
          const out=unit([Math.sin(az),clamp((y-1.55)/.12,-.2,1),Math.cos(az)]),thick=.10+.90*Math.sin(f*Math.PI)**.7;
          return {p:add(deckSkullSurface(az,y),scale(out,depth*thick)),out,w:(long?.0048:.0031)*thick,d:depth*thick};
        });
        deckHairLock(m,rows,rolePanel+2,portrait?[.24,.16+(i%5)*.017,.24]:[.14,.22+(i%4)*.021,.16]);
      }
      if(role==='doctor'){
        const start=m.p.length;
        form([0,1.51,-.111],[[-.041,.027,.022],[-.021,.052,.040],[.014,.056,.044],[.044,.033,.024],[.051,.013,.012]],'#443d37',28);
        mapSurfaceTriangles(m,start,m.p.length,(x,y,z)=>atlasQuarter(3,.18+x*1.2,.46-(y-1.51)*1.3));
      }
    }else deckHair(m,deckSkullSurface,medic,role==='port watch');
    if(helmet){
      form([0,0,-.008],[[1.534,.117,.116],[1.554,.128,.128],[1.59,.127,.13],[1.631,.112,.116],[1.665,.088,.092],[1.687,.057,.067],[1.697,.018,.028]],'#526575',24);
      form([0,0,-.007],[[1.54,.122,.12],[1.549,.13,.129],[1.561,.129,.13]],'#273a44',24);
      form([0,1.546,.104],[[-.02,.071,.017],[0,.095,.026],[.018,.087,.021]],'#263e49');
      for(const side of [-1,1]){
        form([side*.109,1.53,-.005],[[-.043,.014,.021],[-.02,.024,.035],[.028,.026,.036],[.044,.012,.021]],'#293c49');
      }
      // A segmented helmet rim, ear pickups, and stripe wrap with the skull.
      deckPanel(m,[0,0,-.008],[[1.567,.131,.134],[1.582,.133,.134]],2.92,6.25,'#8e937b','#68746b');
      for(const side of [-1,1]){
        tube(m,[side*.112,1.532,-.003],[side*.14,1.532,-.003],.031,.028,'#384342',14);
        tube(m,[side*.139,1.532,-.003],[side*.145,1.532,-.003],.017,.017,'#6c786d',12);
      }
    }
    // Head geometry turns at the base of the neck. Its reference pose matches the uniform.
    for(let i=1;i<m.p.length;i+=3)m.p[i]-=1.392;
    return m;
  }
  // A separate rolled binding closes the back of the neckline even when
  // the outer lapels stand clear of the shoulders.
  function hearthBinding(role){
    const m=mesh(),rook=role==='rook';
    deckContour(m,[0,0,0],[
      [1.328,.113,.100,-.005],[1.352,.107,.092,-.003],[1.373,.091,.082,-.005],
      [1.391,.080,.073,-.006],[1.407,.071,.067,-.009],[1.412,.070,.065,-.010],
      [1.414,.072,.067,-.010],[1.418,.071,.066,-.010],[1.420,.065,.061,-.010],
      [1.418,.046,.043,-.012]
    ],rook?'#61422b':'#27242b',64,true);
    for(let i=0;i<m.p.length;i+=3){
      const y=m.p[i+1],z=m.p[i+2];
      if(rook){
        const fit=smoothStep(clamp((y-1.35)/.063,0,1));
        const open=smoothStep(clamp((z-.006)/.049,0,1))*(1-smoothStep(clamp(Math.abs(m.p[i])/.068,0,1)));
        m.p[i+1]-=.059*open*fit;
        m.p[i]*=1-.123*fit;
        m.p[i+2]-=(z+.015)*.18*fit;
      }
      m.p[i+1]-=.020*smoothStep(clamp((z+.064)/.13,0,1));
    }
    mapSurfaceTriangles(m,0,m.p.length,(x,y,z)=>hearthBindingUV(rook,x,y,z));
    return m;
  }
  function hearthCoat(role,barCollar=false,standing=false){
    if(role==='senet')return buildFieldShirt({mesh,quad,tube,cap,havenPlate});
    const m=mesh(),pilot=role==='rook',doctor=role==='doctor',scientist=role==='van-esch',base=pilot?'#714c35':doctor?'#838e79':scientist?'#a38866':'#686852';
    const panel=pilot||role==='kez'||role==='kade'?0:2,trim=pilot?'#5d4434':'#737c69';
    // The pilot's jacket stops at the belt. The doctor's tunic has a longer,
    // split hem. Both are cut to the same shoulder and waist joints as the arms.
    const hem=pilot?.86:doctor?.79:.81,rows=[[hem,.151,.106,-.005],[hem+.025,.169,.116,-.005],
      [.895,.171,.117],[.962,.164,.112],[1.02,.155,.109],[1.10,.162,.112,.004],
      [1.19,.179,.119,.009],[1.27,.201,.119,.004],[1.317,.195,.092],[1.344,.164,.081],[1.379,.075,.058]];
    if(role==='kade'){
      // Pattern the patrol coat over the ribs, from the narrow belt to
      // the armholes. Keep the harness and its clips on this same surface.
      rows.splice(2,rows.length-2,[.903,.163,.115],[.977,.146,.104],[1.028,.145,.107,.004],
        [1.095,.158,.118,.009],[1.153,.171,.135,.016],[1.196,.181,.141,.019],
        [1.24,.192,.135,.013],[1.28,.195,.119,.004],[1.314,.193,.097],
        [1.342,.164,.085],[1.365,.111,.074],[1.379,.083,.066]);
    }
    if(role==='bartender'){
      rows.splice(2,rows.length-2,[.895,.174,.125],[.962,.170,.124,.006],[1.02,.165,.126,.011],
        [1.10,.176,.127,.012],[1.19,.192,.134,.013],[1.25,.199,.131,.011],
        [1.297,.203,.115,.004],[1.329,.192,.092],[1.347,.152,.079],[1.365,.106,.073],[1.379,.075,.063]);
    }
    deckContour(m,[0,0,0],rows,base,40,true);
    const uv=(x,y,z,c)=>{
      const front=c[2]>=0,angle=Math.atan2(x,Math.abs(z));
      if(scientist||role==='mair'||role==='lookout'||role==='tobin'){
        const level=clamp((1.379-y)/(1.379-hem),0,1);
        if(role==='tobin'){
          const width=.096+.135*smoothStep(clamp(level/.32,0,1));
          return atlasQuarter(front?1:3,.5+(front?-1:1)*width*Math.sin(angle),.110+.78*level);
        }
        return atlasQuarter(front?1:3,.5+(front?-1:1)*.235*Math.sin(angle),.027+(role==='mair'?.65:role==='lookout'?.84:.925)*level);
      }
      if(role==='bartender'||role==='kade'){
        // The side of a torso meets the armhole in the photograph. Using
        // the full tile here duplicated its shoulder shell across the chest.
        const level=clamp((1.379-y)/(1.379-hem),0,1);
        const width=role==='bartender'?.128+.061*smoothStep(clamp(level/.25,0,1)):.124+.064*smoothStep(clamp(level/.25,0,1))-.014*Math.sin(Math.PI*level);
        return atlasQuarter(panel+(front?0:1),.5+(front?-1:1)*width*Math.sin(angle),.08+.86*level);
      }
      const u=.5+(front?-1:1)*angle/Math.PI;
      return atlasQuarter(panel+(front?0:1),u,(1.379-y)/(1.379-hem));
    };
    mapSurfaceTriangles(m,0,m.p.length,uv);
    // Fit sewn details to the curved chest, including the folds in the
    // jacket. A flat pocket used to stand clear of the rib cage at its sides.
    function breast(x,y,offset){
      const k=Math.max(1,rows.findIndex(r=>r[0]>=y)),lo=rows[k-1],hi=rows[k];
      const t=clamp((y-lo[0])/(hi[0]-lo[0]),0,1),mix=(a,b)=>a+(b-a)*t;
      const w=mix(lo[1],hi[1]),d=mix(lo[2],hi[2]),z=mix(lo[3]||0,hi[3]||0);
      let amount=1,phi;
      for(let n=0;n<3;n++){
        phi=Math.acos(clamp(x/(w*amount),-.999,.999));
        amount=1+.028*Math.sin(3*phi+y*13)+.033*Math.sin(y*58+4*Math.cos(phi-.7)+2*Math.sin(2*phi+y*8))*(.55+.45*Math.cos(phi+12*y));
      }
      return [x,y,z+d*amount*Math.sin(phi)+offset];
    }
    // Quilt two layers over the fabric. The sculpted centre holds the pocket
    // open and its attachment line sinks back into the jacket on every edge.
    function pocketLayer(cx,cy,width,height,flap){
      const rows=[],back=[],start=m.p.length,baseDepth=flap?.008:.001;
      for(let j=0;j<=4;j++){
        const v=j/4,front=[],lining=[];
        for(let i=0;i<=8;i++){
          const u=i/8,splay=1-(1-v)**4*(flap?.09:.17);
          const x=cx+(u-.5)*width*splay,y=cy+(v-.5)*height-(flap?.006:.004)*(1-v)**4*Math.sin(u*Math.PI);
          const relief=(flap?.006:.010)*Math.sin(u*Math.PI)**.55*(flap?1-v*.4:Math.sin(v*Math.PI*.75)**.65);
          front.push(breast(x,y,baseDepth+.004+relief));lining.push(breast(x,y,baseDepth-.002));
        }
        rows.push(front);back.push(lining);
      }
      for(let j=0;j<4;j++)for(let i=0;i<8;i++){
        const a=rows[j][i],b=rows[j][i+1],c=rows[j+1][i+1],d=rows[j+1][i];
        quad(m,a,b,c,d,base,0,add(mean([a,b,c,d]),[0,0,-.04]));
        const A=back[j][i],B=back[j][i+1],C=back[j+1][i+1],D=back[j+1][i];
        quad(m,A,D,C,B,trim,0,add(mean([A,B,C,D]),[0,0,.04]));
      }
      const perimeter=g=>[...g[0],...g.slice(1).map(row=>row[8]),...g[4].slice(0,8).reverse(),...g.slice(1,4).reverse().map(row=>row[0])];
      const edge=perimeter(rows);join(m,perimeter(back),edge,trim);
      mapSurfaceTriangles(m,start,m.p.length,uv);
      for(let i=0;i<edge.length;i++)tube(m,edge[i],edge[(i+1)%edge.length],.0011,.0011,trim,5);
    }
    // Rook's worn, turned collar at Hearth. The stand wraps the back of
    // the neck. Its folded wings open above the notches of the two lapels.
    if(barCollar&&pilot)m.collarStart=m.e.length;
    if(barCollar&&pilot)for(const side of [-1,1]){
      const sample=(u,v)=>{
        const angle=.89+(Math.PI-.89)*u,front=Math.cos(angle),flare=Math.pow(1-u,6);
        const fold=Math.sin(Math.PI*v);
        const back=smoothStep(clamp((-front+.03)/.66,0,1));
        if(standing){
          // Seat the lower edge on the yoke. Draw the upper edge in
          // toward the binding as the collar wraps around the neck.
          const width=.158-.077*v+.009*fold;
          const depth=.115-.024*v+.007*fold+.009*flare;
          return [side*width*Math.sin(angle),1.291+.129*v-.038*flare*(1-v)+.005*Math.sin(4*angle)*fold,
            -.002+depth*front+.033*flare*(1-v)];
        }
        const x=.114-.022*v+.016*fold+.031*flare+.026*back;
        const z=.097-.020*v+.009*fold+(.031+.025*v)*back;
        return [side*x*Math.sin(angle),1.326+.068*v-.055*flare*(1-v)+.006*Math.sin(4*angle)*fold,
          -.008+z*front+.037*flare*(1-v)];
      };
      for(let j=0;j<36;j++){
        const a=j/36,b=(j+1)/36,ang=.89+(Math.PI-.89)*(a+b)*.5;
        for(let k=0;k<7;k++){
          const v=k/7,w=(k+1)/7,start=m.p.length;
          const outer=[sample(a,v),sample(b,v),sample(b,w),sample(a,w)];
          havenPlate(m,outer,[-side*.005*Math.sin(ang),-.001,-.005*Math.cos(ang)],base);
          mapSurfaceTriangles(m,start,m.p.length,(x,y,z)=>atlasQuarter(0,.48+x*1.62,.117+(1.43-y)*1.33));
          if(!j)tube(m,outer[0],outer[3],.0017,.0017,trim,7);
        }
        tube(m,sample(a,1),sample(b,1),.0023,.0023,trim,8);
        tube(m,sample(a,.938),sample(a+.67/36,.938),.00068,.00068,'#b28b57',5);
      }
    }
    if(barCollar&&pilot)m.collarEnd=m.e.length;
    const coat=m;
    // Each lapel turns over the breast, with a narrow outer edge and inner facing.
    for(const s of [-1,1]){
      if(role==='kade'){
        // Only the raised half flexes. Cut the piping, thread and facing
        // in the same mesh so the turn cannot separate them.
        const m=barCollar&&s<0?mesh():coat;
        const inner=[],outer=[],segments=barCollar?36:20;
        for(let j=0;j<=segments;j++){
          const gap=barCollar?.81:.15;
          const a=s*(gap+j*(Math.PI-gap)/segments),edge=Math.max(0,Math.cos(a))**4;
          // Flare the rear of the open storm collar above the nape.
          // The fronts lie flat along the zipper at the sternum.
          const flap=barCollar?smoothStep(clamp((.96-Math.cos(a))/.80,0,1)):0;
          // Kade wears the near side of the storm collar up, with the
          // other side turned back. Leave clearance for her lowered jaw.
          const stand=barCollar&&s<0?1-smoothStep(clamp((Math.abs(a)-.81)/1.25,0,1)):0;
          // Leave room for the ear lobe when she tips her head to listen.
          const flare=barCollar&&s<0?.014*Math.exp(-(((a+1.67)/.41)**2)):0;
          // Roll the near lip out of the jaw silhouette. The opposite
          // wing fans out over her shoulder and rises behind the cheek.
          const wing=barCollar&&s>0?Math.exp(-(((a-1.34)/.60)**2)):0;
          // Ease the far front away from the moving jaw, and scoop out
          // the return behind the opposite ear during the listening tilt.
          const ease=barCollar&&s>0?.023*Math.exp(-(((a-.81)/.31)**2)):0;
          const nape=barCollar&&s>0?Math.exp(-(((a-2.49)/.53)**2))*smoothStep(clamp((Math.PI-a)/.35,0,1)):0;
          const roll=barCollar&&s<0?Math.exp(-(((a+1.14)/.50)**2)):0;
          outer.push([(.081+.017*flap+flare)*Math.sin(a)-.026*roll+.032*wing+ease,
            1.412-.029*edge+.017*flap-.011*stand+.043*wing-.023*nape,
            -.003+(.076+.014*flap)*Math.cos(a)+.044*stand+.016*wing-.024*nape]);
          inner.push([(.109-.017*flap)*Math.sin(a)+.022*stand+.030*wing+ease,1.36-.012*edge,-.003+(.085+.015*flap)*Math.cos(a)+.044*stand-.024*nape]);
        }
        for(let j=0;j<segments;j++){
          const face=[inner[j],inner[j+1],outer[j+1],outer[j]];
          const aMid=s*(.81+(j+.5)*(Math.PI-.81)/segments);
          const at=m.p.length;
          havenPlate(m,face,[-.005*Math.sin(barCollar?aMid:s*j*Math.PI/20),-.002,-.005*Math.cos(barCollar?aMid:j*Math.PI/20)],'#383a39');
          if(barCollar)m.e.fill(-4,at/3);
          mapSurfaceTriangles(m,at,m.p.length,(x,y,z)=>atlasQuarter(1,.52+x*.69,.028+(1.412-y)*1.03));
          tube(m,outer[j],outer[j+1],.0018,.0018,barCollar?(s<0?'#191726':'#4b3328'):'#585852',8);
          if(barCollar){
            const lining=t=>V.mix(V.mix(outer[j],inner[j],.085),V.mix(outer[j+1],inner[j+1],.085),t);
            const thread=t=>add(lining(t),[ .00055*Math.sin(aMid),0,.00055*Math.cos(aMid)]);
            tube(m,thread(.1),thread(.75),.00054,.00054,'#5c5148',5,-5);
          }
        }
        if(barCollar&&s<0){
          // Bind the standing edge down into the facing of the open zip.
          const end=breast(-.032,1.330,.013);
          const lip=t=>t<.86?V.mix(outer[0],inner[0],t/.86):V.mix(inner[0],end,(t-.86)/.14);
          const tab=(t,f)=>add(lip(t),[-.017*f,.003*f,.002*Math.sin(f*Math.PI)-.008*f]);
          for(let i=0;i<21;i++){
            const t=i/21,h=(i+1)/21;
            for(let j=0;j<3;j++){
              const a=j/3,b=(j+1)/3;
              quad(m,tab(t,a),tab(t,b),tab(h,b),tab(h,a),'#252128',-5,[0,1.35,0]);
            }
            tube(m,lip(t),lip(h),.0022,.0022,'#272432',8,-5);
            tube(m,tab(t,.34),tab(t+.026,.34),.00052,.00052,'#907961',5,-5);
          }
          coat.stormCollar=fitStormCollar(m);
        }
      }else if(!barCollar||!pilot){
        // Fold the facing back over the actual breast. The notched edge
        // lies on the fabric at each end and rolls outward between them.
        const end=pilot?1.126:1.223;
        const levels=[[1.37,.046,.065],[1.346,.050,.110],[1.32,.052,.125],
          [1.289,.049,.134],[1.277,.047,.100],[1.261,.044,.113],[end+.012,.027,.043],[end,.027,.029]];
        const start=m.p.length;
        let last;
        for(const [y,lo,hi] of levels){
          const row=[];
          for(let j=0;j<=6;j++){
            const u=j/6;
            row.push(breast(s*(lo+(hi-lo)*u),y,.003+.009*Math.sin(Math.PI*u)));
          }
          if(last){
            for(let j=0;j<6;j++)havenPlate(m,[last[j],last[j+1],row[j+1],row[j]],[0,0,-.004],base);
            tube(m,last[6],row[6],.0017,.0017,trim,6);
          }
          last=row;
        }
        mapSurfaceTriangles(m,start,m.p.length,uv);
      }
      // Patch pockets have a sewn gusset, an overlapping flap and snap or pen.
      const x=s*.103,py=standing&&pilot?1.123:pilot?1.161:1.124;
      if(role==='bartender'){
        // A narrow double welt lies flat on a civilian waistcoat.
        for(const dy of [-.004,.004])for(let j=0;j<6;j++){
          const a=x-.044+.088*j/6,b=a+.088/6;
          tube(m,breast(a,1.032+dy+s*(a-x)*.17,.004),breast(b,1.032+dy+s*(b-x)*.17,.004),.0023,.0023,'#544138',7);
        }
        continue;
      }
      if(role==='kade'){
        if(barCollar){
          boothHarness(m,s,breast,quad,tube);
          continue;
        }
        const strap=[];
        for(let i=0;i<=8;i++){
          const y=1.020+i*.038,x=s*(.10+.026*i/8);
          strap.push([breast(x-.017,y,.009),breast(x+.017,y,.009)]);
        }
        for(let i=1;i<strap.length;i++){
          const start=m.p.length;
          havenPlate(m,[...strap[i-1],strap[i][1],strap[i][0]],[0,0,-.008],'#524e42');
          mapSurfaceTriangles(m,start,m.p.length,(x,y,z)=>atlasQuarter(0,.689-(y-1.02)*.125+.62*(Math.abs(x)-.10-.026*(y-1.02)/.304),.49-(y-1.02)*1.17));
          for(let k=0;k<2;k++)tube(m,strap[i-1][k],strap[i][k],.0012,.0012,'#514736',6);
        }
        // Follow the chest curvature at both edges of the webbing. A
        // flat buckle on this surface floated off the outboard edge.
        const clasp=(dx,dy,lift=.015)=>breast(s*(.10+.026*(.17+dy)/.304)+dx,1.19+dy,lift);
        for(const dx of [-.021,.021])tube(m,clasp(dx,-.014),clasp(dx,.014),.003,.003,'#776f5e',12);
        for(const dy of [-.014,0,.014]){
          const pin=dy===0;
          for(let j=0;j<4;j++){
            const at=k=>clasp((k-2)*.0105,dy,pin?.017:.015);
            tube(m,at(j),at(j+1),.0027,.0027,pin?'#62503a':'#9a968c',10);
          }
        }
        continue;
      }
      if(barCollar&&pilot&&!standing)continue;
      pocketLayer(x,py,.108,.129,false);pocketLayer(x,py+.054,.113,.039,true);
      tube(m,breast(x,py+.049,.016),breast(x,py+.049,.022),.006,.005,pilot?'#a98e62':trim,12);
      if((doctor||scientist||role==='tobin')&&s<0){
        tube(m,breast(x+.027,py+.067,.010),breast(x+.027,py+.113,.010),.004,.004,'#b0a175',10);
        tube(m,breast(x+.027,py+.108,.010),breast(x+.032,py+.064,.020),.002,.002,titanium,8);
      }
    }
    const low=hem+.027;
    if(standing&&pilot){
      // The two tapes open above the slider. Sample the same chest
      // surface as the jacket for every tooth and both rows of stitches.
      const split=1.193,top=1.335;
      for(const side of [-1,1]){
        const at=(y,x,h)=>breast(side*(.0015+x+.067*clamp((y-split)/(top-split),0,1)),y,h);
        const count=100;
        for(let j=0;j<count;j++){
          const y=low+(top-low)*j/count,b=low+(top-low)*(j+1)/count;
          quad(m,at(y,-.001,.003),at(y,.010,.003),at(b,.010,.003),at(b,-.001,.003),'#322520',-5,[0,1,0]);
          tube(m,at(y,.008,.0034),at((y+b)*.5,.008,.0034),.00052,.00052,'#ae8662',5,-5);
          const t=y+(side===1?.001:.003);
          tube(m,at(t,.004,.004),at(t,-.0018,.0045),.00125,.0011,'#a58c6a',6,-6);
        }
      }
      const slider=breast(0,split,.008);
      box(m,slider,[.013,.015,.007],'#806446');
      for(const s of [-1,1]){
        tube(m,add(slider,[s*.004,.001,0]),add(slider,[s*.004,-.026,.006]),.0016,.0018,'#b79863',8,-6);
      }
      tube(m,add(slider,[-.004,-.026,.006]),add(slider,[.004,-.026,.006]),.0019,.0019,'#ad8c58',8,-6);
    }else if(pilot){
      for(let j=0;j<24;j++){
        const y=low+j*.009;
        box(m,[.014*(y-low),y,.121],[.009,.003,.007],'#a79472');
      }
      box(m,[.013,1.115,.131],[.016,.034,.009],'#a79472');
    }else if(role==='bartender'){
      // Turned shirt collar and folded points. The fastenings are already
      // woven into the waistcoat atlas, offset from its centre seam.
      const collar=m.p.length;
      deckContour(m,[0,0,0],[[1.342,.092,.079],[1.366,.091,.079],[1.388,.086,.077],[1.396,.08,.071]],'#b29782',42);
      mapSurfaceTriangles(m,collar,m.p.length,(x,y,z)=>atlasQuarter(2,.746+.057*x/.1,.23+(y-1.346)*3.2));
      for(const side of [-1,1]){
        const edge=m.p.length;
        havenPlate(m,[[side*.026,1.389,.078],[side*.079,1.391,.04],breast(side*.064,1.321,.006),breast(side*.047,1.335,.008)],[0,0,-.006],'#98867b');
        mapSurfaceTriangles(m,edge,m.p.length,(x,y,z)=>atlasQuarter(2,.806+.82*(Math.abs(x)-.02),.248+(1.39-y)*2.1));
      }
    }else if(barCollar&&role==='kade'){
      boothZip(m,breast,quad,tube);
    }else if(role==='kade'){
      // A joined zip follows the front seam. Above the slider the tapes
      // separate and meet the two flared edges of the standing collar.
      for(const s of [-1,1]){
        let previous=breast(.003*s,.91,.003);
        for(let i=1;i<=44;i++){
          const y=.91+.0105*i;
          const at=breast(s*(.003+.012*smoothStep(clamp((y-1.283)/.089,0,1))),y,.003);
          tube(m,previous,at,.00165,.00165,i%2?'#806f52':'#524839',6);
          previous=at;
        }
      }
      const slider=breast(0,1.277,.007);
      box(m,slider,[.012,.014,.006],titanium);
      box(m,add(slider,[0,-.012,.005]),[.007,.021,.005],'#958464');
    }else for(const y of [.878,.958,1.045,1.138,1.223])
      tube(m,[.004,y,.12],[.004,y,.131],.008,.008,'#969b85',10);
    if(pilot&&barCollar&&standing){
      m.boothSurface='leather';
      for(const side of [-1,1])boothLapel(m,side,breast,quad,tube,true);
      // A pair of folded cotton facings exposes the neck between the
      // lapels. The low ends meet at the top stop of the closed zipper.
      for(const side of [-1,1]){
        const at=(t,u)=>{
          const split=smoothStep(clamp((t-.47)/.53,0,1));
          const x=side*((.003+.064*t)*(1-u*.97)+u*.033*split),y=1.193+.184*t;
          const p=breast(x,y,.009+.004*Math.sin(u*Math.PI));
          p[1]+=.009*t*t*u;
          return p;
        };
        const start=m.p.length;
        for(let i=0;i<28;i++)for(let j=0;j<7;j++){
          const a=i/28,b=(i+1)/28,u=j/7,v=(j+1)/7;
          quad(m,at(a,u),at(b,u),at(b,v),at(a,v),'#826851',-4.25,[0,1.26,0]);
        }
        mapSurfaceTriangles(m,start,m.p.length,(x,y,z)=>hearthBindingUV(true,x,y,z));
        // Fold the shirt collar down over the placket on each side.
        const tip=breast(side*.052,1.301,.023),upper=[side*.043,1.398,.074];
        const shoulder=breast(side*.071,1.345,.021),crease=breast(side*.023,1.334,.025);
        const cotton=m.p.length;
        havenPlate(m,[tip,shoulder,upper,crease],[0,-.004,-.005],'#695144');
        mapSurfaceTriangles(m,cotton,m.p.length,(x,y,z)=>hearthBindingUV(true,x,y,z));
        m.e.fill(-4.25,cotton/3);
        tube(m,tip,crease,.0013,.0012,'#423026',7,-5);
        tube(m,tip,shoulder,.0012,.0012,'#423026',7,-5);
        if(side>0)for(const h of [.27,.61]){
          const here=at(h,.86);
          tube(m,here,add(here,[0,0,.003]),.0049,.0045,'#3f3023',12,-5);
        }
        for(let i=0;i<18;i++){
          const a=at(i/18,1),b=at((i+1)/18,1);
          tube(m,a,b,.0016,.0016,'#503e30',6,-5);
        }
      }
      // Continue the undershirt behind the unbuttoned collar. The top
      // of the knit turns inward under the neck instead of exposing the
      // leather surface used as the base of the coat.
      const knit=m.p.length;
      const knitPoint=(u,t)=>{
        const x=(.001+.047*t)*u,y=1.197+.173*t;
        const p=breast(x,y,.005);
        p[1]+=.020*t**5*(.6+.4*u*u);
        p[2]-=.004*u*u+.008*t**5;
        return p;
      };
      for(let i=0;i<20;i++)for(let j=0;j<22;j++){
        const a=i/10-1,b=a+.1,t=j/22,v=(j+1)/22;
        quad(m,knitPoint(a,t),knitPoint(b,t),knitPoint(b,v),knitPoint(a,v),'#694632',-4.25,[0,1.29,0]);
      }
      mapSurfaceTriangles(m,knit,m.p.length,(x,y,z)=>hearthBindingUV(true,x,y,z));
      for(let i=0;i<20;i++)tube(m,knitPoint(i/10-1,1),knitPoint((i+1)/10-1,1),.0016,.0016,'#503b2e',7,-5);
      // Reinforced waistband seam and back yoke. Continue the stitching
      // around the jacket rather than painting a stripe on the back.
      for(const y of [.904,1.281]){
        const p=(t,dy)=>{
          const a=(y<1?Math.PI*2:Math.PI)*t;
          const w=y<1?.170:.201,d=y<1?.117:.113;
          const level=y+dy-.007*Math.sin(a);
          const phi=TAU-a;
          const amount=1+.028*Math.sin(3*phi+level*13)+.033*Math.sin(level*58+4*Math.cos(phi-.7)+2*Math.sin(2*phi+level*8))*(.55+.45*Math.cos(phi+12*level));
          return [(w*amount+.0008)*Math.cos(a),level,-(d*amount+.001)*Math.sin(a)];
        };
        for(let j=0;j<112;j++){
          tube(m,p(j/112,0),p((j+1)/112,0),.0014,.0014,'#281e19',6,-5);
          tube(m,p(j/112,.003),p((j+.6)/112,.003),.00055,.00055,'#987257',5,-5);
        }
      }
      return dressBoothModel(m,role,'torso');
    }
    if(pilot&&barCollar){
      m.boothSurface='leather';
      // Open the shirt to the sternum. Carry the throat into the V under
      // the jaw, and turn two separate sewn plackets back over the edge.
      m.wingStart=m.e.length;
      for(const side of [-1,1])boothLapel(m,side,breast,quad,tube,standing);
      m.wingEnd=m.e.length;
      const top=1.422,bottom=1.239;
      // The open shirt pulls across the chest as he leans on the
      // counter. Both edges and the throat share the same biased cut.
      const opening=(s,t)=>.012+.003*t+s*(.0006+.060*Math.sin(t*1.68));
      const root=(s,t)=>{
        const y=bottom+(top-bottom)*t,x=opening(s,t);
        const tendon=.0029*Math.exp(-(((Math.abs(s)-.63)/.23)**2));
        const hollow=.004*Math.exp(-((s/.32)**2));
        const seam=breast(x,Math.min(1.379,y),.010+t*(.006+tendon-hollow+boothThroat(x,y,.054))-s*s*.003);
        // Continue beyond the last jacket section under the actual head.
        // Looking up the coat profile above its last row wraps to the hem.
        const rise=smoothStep(clamp((y-1.37)/.052,0,1));
        return [x*(1-.23*rise),y,seam[2]-rise*(.052+.027*s*s)];
      };
      for(let j=0;j<21;j++)for(let i=-10;i<10;i++){
        const s=i/10,t=j/21,a=root(s,t),b=root(s+.1,t);
        const d=root(s,t+1/21),c=root(s+.1,t+1/21);
        quad(m,a,b,c,d,'#9e6046',-14,[0,1.27,0]);
      }
      // His work shirt is unbuttoned just below the throat. Leave
      // the ochre fabric visible between the two open leather wings.
      const cotton=m.p.length;
      for(const side of [-1,1]){
        function shirt(y,f){
          const open=clamp((y-bottom)/(top-bottom),0,1);
          const edge=opening(side,open),outside=side>0?.087:-.073;
          const x=edge+(outside-edge)*f;
          const wrinkle=.0032*Math.sin(y*112+side*32*x)*Math.sin(f*Math.PI);
          return breast(x,y,.0065+wrinkle+.0036*Math.cos(107*x-13*y)-.002*f);
        }
        for(let i=0;i<34;i++)for(let j=0;j<14;j++){
          const y=1.173+.006*i,a=j/14,b=(j+1)/14;
          quad(m,shirt(y,a),shirt(y,b),shirt(y+.006,b),shirt(y+.006,a),'#866142',-4.25,[0,1.27,0]);
        }
      }
      mapSurfaceTriangles(m,cotton,m.p.length,(x,y)=>atlasQuarter(0,.48+x*1.62,.117+(1.43-y)*1.33));
      for(const side of [-1,1]){
        const edge=(t,f)=>{
          const y=1.198+.235*t;
          const open=clamp((y-bottom)/(top-bottom),0,1);
          const [x,,z]=root(side,open);
          const drift=.004*Math.sin(t*5.9)*(1-open);
          const crease=.003*Math.sin(13*t+.8*side);
          const start=y<bottom?breast(x,y,.011)[2]:z;
          return [x+drift+side*f*(.014+.004*open),y-.012*f*open,start+.004+(.006+crease)*Math.sin(f*Math.PI)];
        };
        for(let i=0;i<20;i++){
          const t=i/27,v=(i+1)/27,start=m.p.length;
          for(let j=0;j<4;j++){
            const a=j/4,b=(j+1)/4;
            quad(m,edge(t,a),edge(t,b),edge(v,b),edge(v,a),'#775238',-4.25,[0,1.27,0]);
          }
          mapSurfaceTriangles(m,start,m.p.length,(x,y)=>atlasQuarter(0,.48+x*1.62,.117+(1.43-y)*1.33));
          tube(m,edge(t,0),edge(v,0),.0012,.0012,'#52331f',6,-5);
          tube(m,edge(t,.75),edge(t+.023,.75),.00062,.00062,'#ae8c5c',5);
        }
        if(side>0)for(const h of [.14,.36,.56]){
          // Seat each press stud along the local fold normal. A raised
          // rolled rim catches the lamp around a recessed, worn centre.
          const at=edge(h,.5);
          const along=sub(edge(h+.01,.5),edge(h-.01,.5));
          const normal=unit(cross(sub(edge(h,.6),edge(h,.4)),along));
          const stud=z=>add(at,scale(normal,z));
          tube(m,stud(-.002),stud(.001),.0064,.006,'#38261b',20,-5);
          tube(m,stud(.001),stud(.0026),.006,.0053,'#956c3d',20,-6);
          tube(m,stud(.0026),stud(.003),.0053,.0047,'#c59861',20,-6);
          tube(m,stud(.003),stud(.0032),.0046,.0036,'#412b1a',20,-5);
          tube(m,stud(.0032),stud(.0038),.0036,.0027,'#896a46',16,-6);
        }
      }
    }
    if(!barCollar)return m;
    m.boothSurface=pilot?'leather':'canvas';
    return fitBoothPanel(dressBoothModel(m,role,'torso'),role+'Chest');
  }
  function shipwrightForearm(side){
    const m=mesh(),skin='#ac8467',fabric='#756c60';
    const rows=[[-.248,.028,.028,.005],[-.232,.034,.030,.004],[-.195,.041,.034],
      [-.148,.050,.043,-.003],[-.102,.056,.049,-.006],[-.071,.057,.050,-.007],
      [-.045,.053,.046,-.006],[-.031,.051,.044],[.004,.049,.045],[.026,.039,.037]];
    deckContour(m,[0,0,0],rows,skin,32);
    mapSurfaceTriangles(m,0,m.p.length,(x,y,z)=>atlasQuarter(0,.346+.037*Math.atan2(x*side,z)/Math.PI,.475-.39*y));
    // The rolled chambray twists at the elbow. Its pale cut edge has two
    // exposed turns while the skin of the forearm tapers into the hand.
    const start=m.p.length;
    deckContour(m,[0,0,0],[[-.075,.053,.048,-.007],[-.073,.061,.053,-.006],[-.061,.064,.055,-.006],[-.053,.059,.052,-.004],
      [-.048,.064,.056,-.003],[-.031,.062,.052],[-.014,.059,.050],[.016,.050,.047],[.029,.040,.041]],fabric,32,true);
    mapSurfaceTriangles(m,start,m.p.length,(x,y,z)=>atlasQuarter(1,.857+.020*Math.atan2(x*side,z)/Math.PI,.329-.57*y));
    m.hand=mesh();return m;
  }
  // Olin works with the sleeves of his shirt turned back. The upper cap
  // rolls inward over the armhole. Keep the wrist narrow where it leaves
  // the double fold, so a palm can lie flat without exposing a disk.
  function marrSleeve(part,side){
    const m=mesh(),upper=part==='sleeve';
    m.hand=mesh();m.shoulderSleeve=upper;
    const rows=upper?[
      [-.335,.016,.017],[-.322,.042,.041],[-.294,.059,.057],[-.273,.067,.063],
      [-.255,.061,.056],[-.248,.057,.054],[-.234,.065,.064],[-.22,.059,.060],
      [-.184,.064,.063],[-.127,.071,.069],[-.083,.079,.077],[-.04,.081,.080],
      [-.005,.078,.076],[.012,.067,.066],[.024,.051,.052],[.031,.031,.033],[.034,.006,.007]
    ]:[
      [-.196,.033,.029],
      [-.194,.043,.040],[-.188,.046,.042],[-.155,.050,.047],[-.150,.052,.048],
      [-.144,.051,.046],[-.141,.044,.041],[-.125,.055,.049],[-.113,.053,.047],
      [-.10,.059,.053],[-.084,.056,.050],[-.062,.061,.054],[-.032,.061,.054],
      [-.008,.054,.050],[.019,.042,.040],[.031,.014,.014]
    ];
    deckContour(m,[0,0,0],rows,'#99867a',36,true);
    for(let i=0;i<m.p.length;i+=3){
      const y=m.p[i+1];
      if(upper){
        const t=clamp((y+.084)/.118,0,1);
        m.p[i]-=side*.046*smoothStep(t);
        const [nx,ny,nz]=m.n.slice(i,i+3);
        const normal=unit([nx,ny+nx*side*.046*6*t*(1-t)/.118,nz]);
        m.n[i]=normal[0];m.n[i+1]=normal[1];m.n[i+2]=normal[2];
      }
      m.e[i/3]=0;
    }
    mapSurfaceTriangles(m,0,m.p.length,(x,y,z,c)=>{
      const t=upper?clamp((.034-y)/.35,0,1):clamp((.031-y)/.226,0,1);
      const v=upper?.145+.38*t:.525+.251*t;
      const center=upper?.772+.066*t:.838+.024*t;
      return atlasQuarter(2,center+.044*Math.sin(Math.atan2(x*side,Math.abs(z))),v);
    });
    // Separate the wrist from the rolled cloth. Both wrist and hand
    // sample the same patch below Olin's chin on the cast portrait.
    if(!upper){
      const w=m.wrist=mesh();
      deckContour(w,[0,0,0],[[-.256,.018,.014],[-.246,.026,.021],[-.237,.029,.022],
        [-.223,.030,.023],[-.207,.032,.026],[-.191,.034,.029],[-.184,.035,.030]],'#a37559',32);
      mapSurfaceTriangles(w,0,w.p.length,(x,y,z)=>atlasQuarter(1,.493+.73*x*side,.714+.72*(y+.241)+.32*z));
    }
    return m;
  }
  // Rook has turned the right cuff back to keep the admission band
  // visible. The wrist follows the forearm when the palm rests on oak.
  function admissionsSleeve(){
    const coat=mesh(),wrist=coat.wrist=mesh();
    coat.boothSurface='leather';
    coat.hand=hearthSleeve('forearm','rook',1,false).hand;
    // Turn the leather back over itself. Carry the lining under the
    // forearm instead of capping the opening with a flat disk.
    const roll=[
      [-.051,.049,.045],[-.065,.056,.050],[-.070,.059,.054],
      [-.071,.064,.059],[-.069,.068,.062],[-.064,.070,.063],
      [-.059,.069,.062],[-.055,.066,.059],[-.051,.067,.061],
      [-.048,.072,.065],[-.043,.075,.067],[-.032,.075,.066],
      [-.025,.072,.064],[-.021,.068,.060],[-.017,.070,.063],
      [-.006,.073,.066],[.012,.070,.062],[.024,.059,.055],[.039,.041,.039]
    ];
    const count=80;
    const turned=roll.map(([y,w,d],j)=>Array.from({length:count},(_,i)=>{
      const a=i*TAU/count,twist=j/(roll.length-1);
      const seam=Math.sin(2*a-.7)+.34*Math.sin(5*a+3*twist);
      const fold=.0024*Math.sin(3*a+4*twist)+.0018*Math.cos(6*a-2*twist);
      return [(w+fold)*Math.cos(a),y+.007*seam+.005*Math.cos(a+twist),(d+fold)*Math.sin(a)-.003];
    }));
    for(let j=1;j<turned.length;j++)for(let i=0;i<count;i++){
      const k=(i+1)%count,lo=turned[j-1],hi=turned[j];
      const inside=j<=3?add(hi[i],scale([hi[i][0],0,hi[i][2]],.35)):[0,0,0];
      quad(coat,lo[i],hi[i],hi[k],lo[k],j<=3?'#33291f':'#593b27',-1,inside);
    }
    smoothBoothShell(coat,0);
    // Unwrap each face on its own side of the back seam. Interpolating
    // from +pi to -pi used to smear a full sleeve over one triangle.
    mapSurfaceTriangles(coat,0,coat.p.length,(x,y,z,center)=>{
      let a=Math.atan2(x,z);
      if(z<0&&x*center[0]<=0)a=center[0]<0?-Math.abs(a):Math.abs(a);
      return atlasQuarter(1,.67+.087*a/Math.PI,.62-y*.85);
    });
    // Bind the piping and the broken thread to the rolled edge.
    // These are separate from the broad leather texture.
    const welt=(i,h)=>{
      const p=turned[5][i];
      return add(p,scale(unit([p[0],0,p[2]+.003]),h));
    };
    for(let i=0;i<count;i++){
      const k=(i+1)%count;
      tube(coat,welt(i,0),welt(k,0),.00135,.00135,'#483524',6);
      if(i%13!==7)tube(coat,welt(i,.00128),V.mix(welt(i,.00128),welt(k,.00128),.61),.00053,.00053,'#a27c54',5);
    }
    while(coat.uv.length<coat.e.length*2)coat.uv.push(-1,0);
    deckContour(wrist,[0,0,0],[
      [-.245,.009,.009],[-.239,.015,.014],[-.234,.022,.019],[-.230,.027,.023],
      [-.226,.031,.025],[-.222,.034,.027],[-.208,.036,.029],[-.194,.037,.030],
      [-.178,.041,.034,-.001],[-.159,.046,.038,-.002],[-.135,.051,.043,-.003],
      [-.109,.055,.048,-.004],[-.088,.057,.051,-.004],[-.066,.057,.052,-.004],
      [-.048,.054,.049,-.004],[-.034,.051,.045,-.004]
    ],'#ad7454',64);
    mapSurfaceTriangles(wrist,0,wrist.p.length,(x,y,z)=>atlasQuarter(0,.611+.53*x,.486-.36*(y+.16)-.20*z));
    wrist.e.fill(-15);
    // Paper over a polymer lining. The printing and crimp are part of
    // the bracelet, independent of the portrait atlas on the skin.
    deckContour(wrist,[0,0,0],[[-.222,.036,.029],[-.221,.038,.031],[-.198,.040,.033],[-.197,.038,.031]],'#d5c9af',96);
    // Project print onto the same tapered ellipse as the paper. The
    // offset is smaller than a sheet of card, even at the narrow end.
    const wrap=(a,y,lift=.00014)=>{
      const radius=.038+.002*(y+.221)/.023+lift;
      return [radius*Math.cos(a),y,(radius-.007)*Math.sin(a)];
    };
    const ink=(a,w,y,h,color='#453c36')=>{
      const n=Math.ceil(w/.047);
      for(let j=0;j<n;j++){
        const l=a+w*j/n,r=a+w*(j+1)/n;
        quad(wrist,wrap(l,y),wrap(l,y+h),wrap(r,y+h),wrap(r,y),color,0,[0,-.21,0]);
      }
    };
    // Repeat the Haven Seven mark, machine bars and tear guide so a
    // reader can identify the band from either side of the wrist.
    for(let j=0;j<3;j++){
      const start=TAU*j/3;
      for(let k=0;k<12;k++)ink(start+.174*k,.092,-.2196,.00052,'#978873');
      ink(start+.25,1.65,-.2006,.0006,'#847366');
      const letters=['1010111','1010001','1110010','1010010','1010100'];
      letters.forEach((line,row)=>[...line].forEach((cell,k)=>{
        if(cell==='1')ink(start+.268+k*.032,.032,-.208-row*.0011,.0011);
      }));
      let a=start+.591;
      for(let i=0;i<26;i++){
        const width=.011+.009*((i*7+j*3)%4);
        ink(a,width,-.217,.010);
        if(i%3!==1)ink(a,width,-.2056,.0018,'#786c5d');
        a+=width+.017+.006*(i%3);
      }
      if(j===0){
        const pin=d=>wrap(start+.09,-.21,d);
        tube(wrist,pin(-.0007),pin(.0005),.0039,.0039,'#82796d',24);
        tube(wrist,pin(.0005),pin(.0012),.0035,.0029,'#bcb3a5',24);
        tube(wrist,pin(.0012),pin(.0014),.0014,.0013,'#514940',16);
      }
    }
    fitBoothSkin(wrist,'arm');
    return fitBoothPanel(coat,'rookRoll');
  }
  // The arm rolls forward over the table. Give the cloth room over
  // the deltoid and gather it into diagonal folds at the bent elbow.
  function boothCloth(m,part,role,side){
    const upper=part==='sleeve',rook=role==='rook';
    const shape=upper?[
      [-.336,.018],[-.324,.048],[-.303,.064],[-.275,.071],[-.237,.076],
      [-.214,.08],[-.164,.089],[-.103,.096],[-.057,.102],[-.022,.105],
      [.009,.092],[.034,.066],[.048,.045],[.055,.009]
    ]:[
      [-.248,.036],[-.245,.044],[-.238,.045],[-.215,.046],[-.208,.045],
      [-.201,.051],[-.167,.054],[-.103,.067],[-.053,.075],[-.008,.075],
      [.022,.063],[.045,.037],[.051,.013]
    ];
    const rows=[];
    shape.forEach(([y,r],i)=>{
      if(i){
        const [a,b]=shape[i-1],steps=Math.ceil((y-a)/.005);
        for(let j=1;j<steps;j++)rows.push([a+(y-a)*j/steps,b+(r-b)*j/steps]);
      }
      rows.push([y,r]);
    });
    const n=48;
    const rings=rows.map(([y,r])=>Array.from({length:n},(_,i)=>{
      const a=TAU*i/n,c=Math.cos(a),s=Math.sin(a);
      const ease=upper?smoothStep(clamp((y+.108)/.164,0,1)):0;
      const pressed=upper?1-ease:smoothStep(clamp((y+.20)/.08,0,1));
      // The selvedge runs lengthwise. Short diagonal folds bunch on the
      // inside of the bend and die out across the back of the elbow.
      const fold=(h,angle,tilt,width,height)=>{
        const d=a-angle*side,along=Math.cos(d),across=Math.sin(d);
        const t=(y-h-tilt*across-.013*(1-along))/width;
        return height*smoothStep(clamp((along+.28)/1.12,0,1))*
          (Math.exp(-t*t)-.62*Math.exp(-((t+1.37)**2)));
      };
      const drape=upper?
        fold(-.234,.41,.042,.013,.008)+fold(-.276,-.54,-.029,.011,.005)+
        fold(-.182,1.54,-.076,.016,.005)+fold(-.124,-2.06,.059,.013,.004):
        fold(-.054,1.02,-.048,.012,.006)+fold(-.122,-.79,.043,.015,.005)+
        fold(-.17,2.57,.022,.011,.003);
      const line=a-side*(.12+.56*y);
      const seam=.0018*Math.exp(-((Math.sin(line)/.087)**2));
      const taper=upper?smoothStep(clamp((-y-.09)/.18,0,1)):0;
      const easeAtElbow=upper?1-.055*taper:1;
      // The underside of Kade's supporting sleeve is cut flatter at
      // the elbow. Leave the cuff and the outside of the arm full.
      const rest=!rook&&!upper&&side>0?smoothStep(clamp((y+.194)/.085,0,1))*
        smoothStep(clamp((.85*c-.53*s-.33)/.51,0,1)):0;
      // Take in the pilot's jacket through the biceps. Blend back to
      // the existing cap and rolled cuff so they still meet in motion.
      const takeIn=rook&&upper?.22*smoothStep(clamp((y+.302)/.089,0,1))
        *(1-smoothStep(clamp((y+.116)/.153,0,1))):0;
      const radius=r*(rook?(upper?1.032:1):.918)*(1-takeIn)*easeAtElbow*(1-.202*rest)+
        pressed*(drape+seam+.0018*Math.cos(3*a+side*y*8));
      if(rook&&upper){
        // Tuck the front of the sleeve below the turned lapel. Leave
        // the back full where it rolls into the padded shoulder.
        const armhole=smoothStep(clamp((y+.195)/.135,0,1));
        const inside=armhole*smoothStep(clamp((.39-side*c)/.93,0,1));
        const front=smoothStep(clamp(s/.77,0,1));
        const crown=smoothStep(clamp((y+.067)/.116,0,1));
        return [radius*c-side*.025*ease+side*inside*front*.024,
          y+.013*crown,radius*s*(.927-.44*inside*front)];
      }
      return [radius*c-side*.038*ease,y,radius*s*(upper?.927:.965)];
    }));
    const last=rings.length-1;
    const normals=rings.map((ring,j)=>ring.map((point,i)=>unit(cross(
      sub(rings[Math.min(last,j+1)][i],rings[Math.max(0,j-1)][i]),
      sub(ring[(i+1)%n],ring[(i+n-1)%n])))));
    const tone=rgb(rook?'#593b27':'#343445');
    function emit(j,i){
      m.p.push(...rings[j][i]);m.n.push(...normals[j][i]);m.c.push(...tone);m.e.push(rook?-12:0);
    }
    for(let j=1;j<=last;j++)for(let i=0;i<n;i++){
      const k=(i+1)%n;
      emit(j-1,i);emit(j,i);emit(j,k);emit(j-1,i);emit(j,k);emit(j-1,k);
    }
    for(const j of [0,last])cap(m,rings[j],rook?'#593b27':'#343445',0,[0,-.121,0]);
    if(rook&&upper){
      // A raised binding runs down the sleeve into the underarm dart.
      // Sample the same rings as the jacket before fitting and skinning.
      const trim=(j,i,h)=>add(rings[j][i],scale(normals[j][i],h));
      for(const i of [12,12+side]){
        for(let j=1;j<last;j++){
          if(rows[j-1][0]<-.175||rows[j][0]>.048)continue;
          const a=trim(j-1,i,.0006),b=trim(j,i,.0006);
          tube(m,a,b,.00175,.00175,'#412617',6,-5);
          if(j%2===0)tube(m,trim(j-1,i,.0023),trim(j,i,.0023),.00054,.00054,'#b88c64',5,-5);
        }
      }
    }
    if(!rook&&!upper){
      // Turn the cut end of the patrol sleeve back over a knitted
      // cuff. Two bound edges and raised ribs share its taper.
      const at=(angle,y,lift)=>{
        const t=(y+.246)/.038;
        const radius=.0427+.0014*t+.0015*Math.sin(Math.PI*t)+lift;
        return [radius*Math.cos(angle),y,.965*radius*Math.sin(angle)];
      };
      const center=[0,-.227,0];
      // Roll the ribbing inward against the wrist and continue into the lining.
      const lip=[[-.246,.001],[-.249,-.002],[-.251,-.007],[-.250,-.012],[-.244,-.016]];
      for(let i=0;i<96;i++){
        const angle=TAU*i/96,next=TAU*(i+1)/96;
        for(let j=0;j<4;j++){
          const y=-.246+.0095*j,h=y+.0095;
          const a=i%2?.0003:.0013,b=i%2?.0013:.0003;
          quad(m,at(angle,y,a),at(next,y,b),at(next,h,b),at(angle,h,a),'#252430',-5,center);
        }
        for(let j=1;j<lip.length;j++){
          const a=lip[j-1],b=lip[j];
          quad(m,at(angle,...a),at(angle,...b),at(next,...b),at(next,...a),
            j>2?'#211e25':i%2?'#363341':'#484554',-5,center);
        }
        for(const y of [-.246,-.211])tube(m,at(angle,y,.001),at(next,y,.001),.0018,.0018,'#383744',6,-5);
        if(i%2===0)tube(m,at(angle,-.242,.0016),at(next,-.242,.0016),.00048,.00048,'#6c6562',4,-5);
      }
    }
    mapSurfaceTriangles(m,0,m.p.length,(x,y,z,c)=>{
      if(rook){
        let a=Math.atan2(x*side,z);
        if(z<0&&x*c[0]<=0)a=Math.sign(c[0]*side)*Math.abs(a);
        return atlasQuarter(1,.67+.087*a/Math.PI,(upper?.25:.62)-y*.85);
      }
      if(!upper&&y<-.208)return [-1,0];
      const v=upper?clamp(.347-y*.89,.29,.634):clamp(.611-y*1.374,.57,.958);
      const spread=.059-.016*smoothStep(clamp((v-.60)/.35,0,1));
      return atlasQuarter(c[2]>=0?0:1,.751+.164*v+spread*2*Math.atan2(x*side,Math.abs(z))/Math.PI,v);
    });
  }
  function hearthSleeve(part,role,side,band=true,booth=false){
    if(role==='bartender')return marrSleeve(part,side);
    if(role==='senet')return buildFieldSleeve(part,side,{mesh,tube,deckContour,fitCrewGarment,restingCrewHand});
    if(role==='tobin'&&part==='forearm')return shipwrightForearm(side);
    const jacket=role==='rook'||role==='kez'||role==='kade'?0:2,source=booth?null:deckLimb(part,false,side);
    const m=mesh(),hand=mesh();m.hand=hand;m.shoulderSleeve=part==='sleeve';
    if(booth){
      boothCloth(m,part,role,side);
      dressBoothModel(m,role,part,side);
      m.boothSurface=role==='rook'?'leather':'canvas';
    }
    else for(let i=0;i<source.p.length;i+=9){
      if(part==='forearm'&&role==='rook'&&side<0&&i>=source.thumbStart)break;
      const palm=part==='forearm'&&i>=source.palmStart,dest=palm?hand:m;
      for(let j=i;j<i+9;j+=3){
        const [x,py,z]=source.p.slice(j,j+3);
        // Leave the knuckles at their measured locations. A civilian cuff
        // and the top of the sleeve carry less padding than the guard's coat.
        // A civilian sleeve fits closer over the deltoid and has extra
        // ease at the elbow. The taper joins the torso beneath the armhole.
        const t=part==='sleeve'?clamp((py+.16)/.16,0,1):0,w=t*t*(3-2*t),dw=6*t*(1-t)/.16;
        const sx=palm?1:.90-.13*w,sz=palm?1:.92-.095*w;
        dest.p.push(x*sx,py,z*sz);
        const n=source.n.slice(j,j+3),nx=n[0]/sx,nz=n[2]/sz;
        dest.n.push(...(palm?n:unit([nx,n[1]+dw*(nx*.13*x+nz*.095*z),nz])));
        dest.c.push(...source.c.slice(j,j+3));dest.e.push(0);
        const pub=role==='kade'||role==='bartender';
        const sleeveV=(part==='sleeve'?(role==='kade'?.384:.25):.62)-py*(part==='sleeve'?.98:.85);
        const u=.67+.087*Math.atan2(x*side,z)/Math.PI;
        const mairV=part==='sleeve'?.12+.23*clamp(-py/.295,0,1):.35+.155*clamp(-py/.245,0,1);
        const clerkV=(part==='sleeve'?.17:.56)+clamp(-py/(part==='sleeve'?.295:.245),0,1)*(part==='sleeve'?.39:.32);
        // Front and back of the workwear atlas each contain a full
        // sleeve. Choose the half per triangle so no UV crosses the seam.
        let jacketUV;
        if(role==='kade'&&!palm){
          const front=source.p[i+2]+source.p[i+5]+source.p[i+8]>=0;
          const v=part==='sleeve'?clamp(.347-py*.89,.29,.634):clamp(.611-py*1.374,.57,.958);
          const mid=.751+.164*v,half=.059-.016*smoothStep(clamp((v-.60)/.35,0,1));
          const across=2*Math.atan2(x*side,Math.abs(z))/Math.PI;
          jacketUV=atlasQuarter(front?0:1,mid+half*across,v);
        }
        const uv=jacketUV|| (role==='tobin'?atlasQuarter(1,.710+.145*clamp(-py/.30,0,1)+.025*Math.atan2(x*side,z)/Math.PI,.12+.24*clamp(-py/.30,0,1)):
          role==='lookout'&&!palm?atlasQuarter(1,.683+.26*clerkV+.024*Math.atan2(x*side,z)/Math.PI,clerkV):
          role==='mair'&&!palm?atlasQuarter(1,.613+.39*mairV+.016*Math.atan2(x*side,z)/Math.PI,mairV):
          role==='van-esch'||role==='mair'?(palm?atlasQuarter(0,.62+.57*x,.49+.18*z):atlasQuarter(1,.807+.068*sleeveV+.024*Math.atan2(x*side,z)/Math.PI,sleeveV)):
          palm?atlasQuarter(role==='rook'||role==='kez'||role==='father'||role==='kade'?0:1,.477+x*.57,.731+(py+.28)*.41+z*.17):atlasQuarter(jacket+(pub?0:1),u,sleeveV));
        (dest.uv??=[]).push(...uv);
      }
    }
    if(role==='kade'&&part==='sleeve'){
      // Fit the ceramic shoulder to the sleeved arm. The cloth already
      // includes the inward slope from the humeral head to the clavicle.
      const cloth={p:m.p.slice()};
      // Pitch the carrier back on the upper arm when Kade rests her
      // wrists together. Turn the cutting pattern before fitting it to
      // the cloth so the lining and hem still meet the sleeve.
      // Rest rotations from the two fitted shoulder frames. The far
      // strap also twists inward as the elbow folds across her lap.
      const tilt=side>0?[-.094,.005,-.016]:[-.098,-.058,.031];
      const angle=Math.hypot(...tilt),axis=unit(tilt),co=Math.cos(angle),si=Math.sin(angle);
      const turn=p=>booth?add(add(scale(p,co),scale(V.cross(axis,p),si)),
        scale(axis,(1-co)*V.dot(axis,p))):p;
      const center=booth?turn([-side*.008,-.044,0]):[-side*.032,-.048,0];
      const shoulderAt=m.e.length;
      const hemSeats=[];
      // Angular cutting patterns around the humerus. The two arm rolls
      // differ at the table. Carry the outer edge past the deltoid, then
      // turn it up along the harness. Angles are in the upper arm frame.
      const skirt=side>0?
        [[-1.84,1.41],[-1,1.54],[.14,1.86],[.49,1.98],[.84,2.21],[1.12,2.34],[1.25,2.23],[1.45,2.25],[1.77,1.95],[2.02,1.78]]:
        [[-1.84,1.06],[-.95,1.19],[-.42,.99],[.38,.98],[.64,1.24],[.81,2.02],[.98,2.29],[1.10,2.11],[1.19,1.79],[1.4,1.55],[1.66,1.30]];
      function skirtAngle(a){
        let i=1;
        while(i<skirt.length-1&&a>skirt[i][0])i++;
        const [start,y]=skirt[i-1],[end,z]=skirt[i];
        return y+(z-y)*(a-start)/(end-start);
      }
      function fitted(polar,azimuth,height,hemSeat){
        const ray=turn([side*Math.sin(polar)*Math.cos(azimuth),Math.cos(polar),Math.sin(polar)*Math.sin(azimuth)]);
        const from=add(center,scale(ray,.30)),hit=meshContact(cloth,from,scale(ray,-1),.34);
        const radius=hit ? .30-hit.distance : .083;
        if(hemSeat)hemSeats.push(add(center,scale(ray,hit?radius-.003:.045)));
        // Leave space for the cloth to slide as the arm turns under the shell.
        const fit=booth?Math.max(radius,.089+.005*Math.max(0,ray[1])):radius;
        // The outside cheek of the near shell continues past the
        // deltoid. Fade the padded spacer before reaching the armhole.
        const spacer=booth?(side>0?.026:.016)*smoothStep(clamp(side*ray[0],0,1))*smoothStep(clamp((ray[1]+.64)/.34,0,1)):0;
        return add(center,scale(ray,fit+height+spacer));
      }
      // A single pressed shell follows the deltoid. Turn the bottom
      // edge up near the armhole and cut two steps into the lower skirt.
      const rows=[],inner=[],columns=booth?56:28,bands=booth?32:16;
      for(let j=0;j<=bands;j++){
        const top=[],lining=[],v=j/bands;
        for(let i=0;i<=columns;i++){
          // Her left arm folds farther across the chest. Shorten the
          // inboard skirt there so it clears the shoulder webbing.
          const u=2*i/columns-1;
          const extent=u>0?skirt.at(-1)[0]:-skirt[0][0];
          const azimuth=(booth?extent:1.42)*u;
          const edge=Math.abs(u),corner=.28*edge**6;
          const hem=booth?skirtAngle(azimuth):1.77-.17*smoothStep(clamp((edge-.36)*7,0,1))-corner;
          const polar=((booth?.035:.23)+corner)*(1-v)+hem*v;
          const bevel=Math.min(1,j,bands-j,i,columns-i);
          const roll=(booth?.014:.0065)+.004*bevel+.005*Math.sin(Math.PI*v)*(1-u*u);
          const crown=booth?(side<0?.012:.009)*Math.sin(v*Math.PI)*
            smoothStep(clamp((u+.14)/.54,0,1))*(1-smoothStep(clamp((edge-.62)/.38,0,1))):0;
          const pad=booth?(side>0?.005:.008)*Math.sin(v*Math.PI)*smoothStep(clamp((u+.03)/.52,0,1)):0;
          const p=fitted(polar,azimuth,roll+crown+pad,booth&&j===bands);
          top.push(p);
          lining.push(add(p,scale(unit(sub(p,center)),.0008-roll-crown)));
        }
        rows.push(top);inner.push(lining);
      }
      const at=m.p.length;
      for(let j=0;j<bands;j++)for(let i=0;i<columns;i++){
        const front=[rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i]];
        const back=[inner[j][i],inner[j][i+1],inner[j+1][i+1],inner[j+1][i]];
        quad(m,...front,'#b5b1a3',0,center);
        quad(m,...back,'#665e50',0,add(mean(front),scale(unit(sub(mean(front),center)),.04)));
      }
      if(booth)smoothBoothShell(m,at);
      // Use separate axes for the wrap and the fall of the plate. A
      // height projection crushed the texture at the top of the shoulder.
      mapSurfaceTriangles(m,at,m.p.length,(x,y,z)=>{
        const dx=(x-center[0])*side;
        const a=Math.atan2(z,dx),v=Math.atan2(Math.hypot(dx,z),y-center[1]);
        return atlasQuarter(0,.225+.021*a,.116+.055*v);
      });
      function rim(j,i,k,l,inside){
        quad(m,rows[j][i],rows[k][l],inner[k][l],inner[j][i],'#5e5547',0,inside);
        tube(m,inner[j][i],inner[k][l],.0022,.0022,'#252320',7);
      }
      for(let i=0;i<columns;i++){
        rim(0,i,0,i+1,rows[1][i]);rim(bands,i,bands,i+1,rows[bands-1][i]);
      }
      for(let j=0;j<bands;j++){
        rim(j,0,j+1,0,rows[j][1]);rim(j,columns,j+1,columns,rows[j][columns-1]);
      }
      if(booth){
        // Bind the floating edge to the sleeve. The rolled pad follows
        // the real cloth contact along each ray, including at the notch.
        const binding=['#18141a','#312a2b','#171319'];
        const seat=inner[bands].map((p,i)=>{
          const down=unit(sub(p,inner[bands-1][i]));
          return [p,add(V.mix(p,hemSeats[i],.15),scale(down,.003)),
            add(V.mix(p,hemSeats[i],.48),scale(down,.004)),hemSeats[i]];
        });
        for(let i=0;i<columns;i++){
          const a=seat[i],b=seat[i+1];
          for(let k=0;k<3;k++){
            quad(m,a[k],a[k+1],b[k+1],b[k],binding[k],-5,inner[bands-1][i]);
          }
          tube(m,a[1],b[1],.0007,.0007,'#494041',5,-5);
        }
        // Two shallow press lines and a turned, weathered lip follow
        // the real skirt. Keep these below the bolt seats and off the
        // inboard flat where the shell passes close to the harness.
        const wear=grow(side>0?4193:8711);
        const raised=(j,i,d)=>{
          const p=rows[j][i];
          return add(p,scale(unit(sub(p,center)),d));
        };
        function seam(j,i,k,l){
          const a=raised(j,i,.00024),b=raised(k,l,.00024);
          tube(m,a,b,.00084,.00084,'#544233',5);
          if(wear()>.30)tube(m,raised(j,i,.001),raised(k,l,.001),.00023,.00023,'#d8c9aa',4);
        }
        for(let i=3;i<columns-3;i++){
          seam(bands-2,i,bands-2,i+1);
          const chip=wear();
          tube(m,raised(bands,i,0),raised(bands,i+1,0),.0013,.0013,
            chip<.14?'#a79577':chip<.31?'#554b3e':'#7e7159',7);
        }
        for(const edge of [3,columns-3]){
          for(let j=8;j<bands-2;j++)seam(j,edge,j+1,edge);
        }
        // Dirt settles against the lip and around the heads of the
        // recessed fasteners. Use a fixed seed per physical plate.
        for(const i of [7,20,39,48]){
          tube(m,raised(bands-3,i,0),raised(bands-3,i,.001),.0036,.0031,'#4c4336',10);
          tube(m,raised(bands-3,i,.001),raised(bands-3,i,.0015),.0023,.0019,'#baaa8c',9);
          tube(m,raised(bands-3,i,.0015),raised(bands-3,i,.0017),.00094,.00094,'#382d22',6);
        }
        for(let j=10;j<bands;j++)for(let i=4;i<columns-4;i++){
          if(wear()>(j>bands-6?.245:.095))continue;
          const p=raised(j,i,.00026);
          const a=sub(raised(j,i+1,.00026),p),b=sub(raised(j+1,i,.00026),p);
          const chip=(s,t)=>add(p,add(scale(a,s),scale(b,t)));
          const length=.09+.46*wear(),width=.07+.24*wear();
          quad(m,p,chip(length*.72,-.04),chip(length,width*.72),chip(.06,width),
            wear()<.21?'#d5c8ad':'#645244',0,center);
        }
      }
      const stride=booth?2:1;
      for(const i of [3*stride,columns-3*stride])for(const j of [5*stride,13*stride]){
        const foot=rows[j][i],n=unit(sub(foot,center));
        const post=h=>add(foot,scale(n,h));
        tube(m,post(-.001),post(.0015),.0056,.0051,'#453f34',16);
        tube(m,post(.0015),post(.0024),.0038,.0033,'#91856f',12);
        tube(m,post(.0024),post(.0026),.0017,.0017,'#2a2624',6);
      }
      // Two short painted bars wrap around the outside of the sleeve.
      const ink=(j,i)=>add(rows[j][i],scale(unit(sub(rows[j][i],center)),.00048));
      for(const row of [8*stride,11*stride])for(let j=row;j<row+2*stride;j++)for(let i=11*stride;i<17*stride;i++){
        quad(m,ink(j,i),ink(j,i+1),ink(j+1,i+1),ink(j+1,i),'#28323c',0,center);
      }
      if(booth){
        // The ceramic shell pivots as one piece on the upper arm. Only
        // the fabric underneath should deform across the shoulder seam.
        const plate=m.plate=mesh();
        for(const [field,size] of Object.entries({p:3,n:3,c:3,e:1,uv:2})){
          plate[field]=m[field].splice(shoulderAt*size);
        }
        plate.boothSurface='ceramic';
      }
    }
    if(role==='kez'&&side<0&&part==='forearm'){
      // Kez burned this hand at the cargo lift. Crossing cloth strips keep
      // the dressing over the palm while leaving the fingertips visible.
      for(let k=0;k<6;k++){
        const y=-.254-k*.009;
        deckContour(hand,[0,y,.009],[[0,.038+.001*k,.029],[.008,.039+.001*k,.029]],'#c5b89b',24);
      }
    }
    if(band&&role==='rook'&&side>0&&part==='forearm'){
      // The shuttle ward band stays on the wrist Kade sees at the booth.
      // Its folded overlap, fastening stud and print turn with the hand.
      deckContour(hand,[0,0,.003],[[-.264,.038,.037],[-.262,.041,.039],[-.242,.044,.042],[-.240,.042,.040]],'#d2cbb8',32);
      for(let i=0;i<15;i++){
        const a=.26+i*.108,rad=i%4===0?.044:.0437;
        tube(hand,[rad*Math.cos(a),-.260,.003+.040*Math.sin(a)],[rad*Math.cos(a),-.248+(i%3)*.001,.003+.040*Math.sin(a)],i%3===0?.0013:.0007,i%3===0?.0013:.0007,'#4d5350',6);
      }
      tube(hand,[-.042,-.252,.008],[-.045,-.252,.008],.0032,.0032,'#9a9c93',10);
    }
    if(booth){
      const hand=side>0?'Right':'Left';
      if(m.plate)fitBoothPanel(m.plate,'plate'+hand);
      fitBoothPanel(m,part==='sleeve'?role+hand:role==='rook'?(side>0?'rookRoll':'rookCuff'):'kade'+hand+'Cuff');
    }
    return m;
  }
  function deckUniform(role){
    const m=mesh(),medic=role==='medic',cloth=medic?'#b9c7c0':'#435969',trim=medic?'#677e79':'#293c49';
    const form=(center,rows,tone,n)=>deckContour(m,center,rows,tone,n,tone===cloth);
    form([0,0,0],[[.78,.129,.10,-.014],[.82,.16,.122,-.02],[.9,.179,.124,-.012],[.98,.153,.113],[1.04,.151,.105],[1.15,.173,.114,.013],[1.24,.199,.128,.017],[1.3,.208,.114,.013],[1.34,.183,.095],[1.385,.08,.065]],cloth,24);
    const jacket=(x,y,z,center)=>{
      const front=center[2]>=0,angle=Math.atan2(x,Math.abs(z));
      const u=clamp(.5+(front?-1:1)*angle/Math.PI,.004,.996);
      const v=y<.93?.996-.16*clamp((.93-y)/.15,0,1):clamp((1.385-y)/.455,.004,.996);
      return atlasQuarter((medic?0:2)+(front?0:1),u,v);
    };
    mapSurfaceTriangles(m,0,m.p.length,jacket);
    const beltStart=m.p.length;
    form([0,0,0],[[.918,.173,.128,-.01],[.927,.176,.131,-.01],[.956,.17,.128,-.008],[.965,.166,.122,-.008]],trim,22);
    // The narrow vertical woven strap in the guard atlas wraps horizontally
    // around the waist. Both halves meet at the buckle without a UV jump.
    mapSurfaceTriangles(m,beltStart,m.p.length,(x,y,z)=>atlasQuarter(3,
      .757+.048*clamp((y-.918)/.047,0,1),.20+.70*Math.abs(Math.atan2(x,z+.009))/Math.PI));
    // A turned collar has a folded top, an inner facing and a small opening
    // over the zipper. The back rises against the nape as the wearer leans.
    const profile=[[1.346,.119,.089],[1.37,.103,.082],[1.397,.087,.074],[1.403,.085,.073],
      [1.404,.081,.069],[1.398,.078,.066],[1.37,.096,.075],[1.346,.114,.084]];
    const collarStart=m.p.length,sections=36;
    const collar=profile.map(([y,w,d])=>Array.from({length:sections+1},(_,i)=>{
      const height=clamp((y-1.346)/.058,0,1),opening=.075+.19*height;
      const angle=opening+(TAU-2*opening)*i/sections,front=Math.max(0,Math.cos(angle));
      return [w*Math.sin(angle),y-.026*height*front**3,d*Math.cos(angle)-.003];
    }));
    for(let j=0;j<collar.length;j++){
      const row=collar[j],next=collar[(j+1)%collar.length];
      for(let i=0;i<sections;i++)quad(m,row[i],row[i+1],next[i+1],next[i],cloth,-1);
    }
    for(const i of [0,sections]){
      const rim=collar.map(row=>row[i]);
      cap(m,rim,trim,-1,mean(collar.map(row=>row[i===0?1:i-1])));
    }
    mapSurfaceTriangles(m,collarStart,m.p.length,(x,y,z)=>atlasQuarter(medic?1:3,
      .32+.36*Math.abs(Math.atan2(x,z+.003))/Math.PI,.145-.088*clamp((y-1.346)/.058,0,1)));
    // The jackets already carry their stitched yoke or load-bearing webbing
    // in the photographed back panel. Keep the top free to roll at the shoulder.
    if(!medic){
      tube(m,[-.19,.87,.147],[.09,1.27,.15],.026,.045,dark,9);
      tube(m,[-.29,.73,.146],[-.19,.87,.147],.014,.021,steel,8);
    }
    const gathered=m.p.length;
    form([0,0,-.003],[[.952,.167,.123],[.971,.162,.117],[.984,.159,.115]],cloth,22);
    mapSurfaceTriangles(m,gathered,m.p.length,jacket);
    form([medic?-.145:.136,1.025,-.085],[[-.058,.034,.026],[-.044,.041,.033],[.055,.04,.031],[.064,.031,.024]],'#39434a',12);
    tube(m,[medic?-.155:.145,1.08,-.08],[medic?-.16:.15,1.145,-.088],.006,.004,trim,7);
    for(const side of [-1,1]){
      const pouch=m.p.length;
      form([side*.15,.94,-.066],[[-.073,.033,.029],[-.053,.045,.038],[.023,.043,.04],[.039,.032,.03]],trim,12);
      // Cut the canvas from the photographed radio pocket. The rear faces
      // the tracking camera during the handover, so give it a continuous weave.
      mapSurfaceTriangles(m,pouch,m.p.length,(x,y,z)=>atlasQuarter(2,
        .709+.044*Math.sin(Math.atan2(x-side*.15,z+.066)),.51+.055*clamp((.98-y)/.112,0,1)));
    }
    const binding=medic?'#8b9a91':'#5e6c72';
    // The medic carries a washable split tabard. The watch wears an articulated vest.
    if(medic){
      deckPanel(m,[0,0,0],[[.781,.168,.13,-.012],[.83,.186,.143,-.016],[.935,.179,.14,-.012]],
        -.37,3.53,'#bcc5b6',binding);
    }
    // Belt buckle and two press-stud flaps catch the hangar lamps at walking distance.
    box(m,[.008,.947,.131],[.058,.029,.013],'#505957');
    for(const x of [-.017,.033])box(m,[x,.947,.139],[.005,.027,.005],'#aaa89b');
    for(const y of [.935,.959])box(m,[.008,y,.139],[.052,.004,.005],'#aaa89b');
    for(const side of [-1,1]){
      const base=[side*.146,.92,-.086];
      form(base,[[-.016,.041,.037],[-.006,.048,.042],[.022,.043,.04]],binding,14);
      box(m,[base[0],.919,-.127],[.012,.012,.006],'#a3aea5');
    }
    return m;
  }
  // Each padded phalanx has an overlapping knuckle cap. Its unit length
  // allows the four fingers and opposed thumb to share this glove mesh.
  function deckFingerSegment(){
    const m=mesh();m.uv=[];
    deckContour(m,[0,0,0],[[-1.10,.38,.36],[-1.02,.73,.64],[-.91,.87,.75],
      [-.65,.91,.77],[-.24,.96,.84],[-.06,1,.91],[.08,.84,.74],[.16,.43,.37]],'#645647',12);
    mapSurfaceTriangles(m,0,m.p.length,(x,y,z)=>atlasQuarter(2,
      .48+Math.atan2(x,Math.abs(z))*.14,.42+.24*y));
    for(const x of [-.53,.53])tube(m,[x,-.16,.67],[x*.92,-.62,.64],.045,.038,'#a78b69',5);
    return m;
  }
  // Measured from the CC0 MakeHuman body. Regenerate with scripts/sample-crew-anatomy.py.
  const crewLimbSections={
    sleeve:[
      [98,99,100,96,94,89,82,83,93,121,128,113,107,100,98,98],
      [95,98,101,101,100,94,88,87,95,119,124,111,103,96,93,92],
      [85,91,99,106,105,100,94,93,99,118,124,115,103,94,88,85],
      [82,89,101,109,109,104,95,92,101,117,123,116,103,91,85,81],
      [82,90,106,113,115,107,97,94,102,114,118,112,101,88,82,79],
      [81,91,107,117,117,110,101,99,106,114,113,106,98,85,77,79],
      [81,94,113,125,118,110,104,104,107,110,109,99,90,83,76,75],
    ],
    forearm:[
      [84,88,97,107,114,115,110,114,119,115,102,92,87,84,87,84],
      [87,88,95,102,106,106,105,111,120,116,105,97,90,88,94,89],
      [88,89,93,97,98,97,100,109,120,117,109,102,95,93,101,91],
      [90,89,90,92,94,94,98,108,119,116,109,106,100,98,102,95],
      [90,87,87,88,90,95,99,108,117,115,112,109,105,100,101,97],
      [88,81,78,80,86,96,103,112,114,114,115,114,109,106,104,98],
      [84,73,69,72,81,97,111,114,109,111,119,125,119,113,107,98],
    ],
    thigh:[
      [74,87,106,115,114,117,120,118,112,109,107,101,89,82,77,72],
      [78,91,111,120,115,114,114,110,105,102,102,99,94,88,81,75],
      [78,92,112,124,117,112,109,106,101,100,102,99,95,90,84,77],
      [80,90,111,125,120,114,107,101,99,101,102,100,95,89,85,79],
      [80,88,106,123,120,118,111,102,100,103,104,98,94,88,84,81],
      [79,87,102,112,116,119,114,104,100,106,106,101,98,93,87,79],
      [79,82,93,103,107,108,110,104,100,106,109,113,108,102,93,83],
    ],
    shin:[
      [108,85,73,65,55,51,52,59,72,91,124,156,163,161,152,134],
      [111,89,76,64,52,46,44,48,61,87,126,159,170,170,160,138],
      [117,98,83,65,52,47,43,45,53,74,117,160,171,174,163,139],
      [119,102,89,71,58,51,47,49,56,71,102,148,170,169,160,138],
      [121,106,95,81,66,58,53,54,61,74,97,128,159,160,153,136],
      [119,110,104,94,80,68,60,59,62,74,90,113,143,151,142,132],
      [112,109,112,112,104,88,74,63,63,71,81,102,125,137,127,120],
    ],
  };
  function fitCrewGarment(m,part,side){
    const sections=crewLimbSections[part];
    if(!sections)return m;
    const boneLength={sleeve:.295,forearm:.245,thigh:.405,shin:.405}[part];
    const strength=part==='shin'?.59:.77;
    const factor=(x,y,z)=>{
      const t=-y/boneLength;
      if(t<=0||t>=1)return 1;
      const row=clamp((t-.26)*10,0,6),i=Math.floor(row);
      const angle=(Math.atan2(z,side*x)/TAU+1)%1*16,j=Math.floor(angle),next=(j+1)%16;
      const radius=k=>sections[k][j]+(angle-j)*(sections[k][next]-sections[k][j]);
      const a=radius(i),b=radius(Math.min(6,i+1));
      const ease=clamp(Math.min(t/.26,(1-t)/.14),0,1);
      return 1+strength*ease*ease*(3-2*ease)*((a+(b-a)*(row-i))*.01-1);
    };
    // Sew pockets and tape onto the same form as the base cloth. Transform
    // the smooth normals by the inverse transpose of the local deformation.
    const h=.0001,seen=new Map();
    for(let i=0;i<m.p.length;i+=3){
      const x=m.p[i],y=m.p[i+1],z=m.p[i+2];
      if(y>=0||y<=-boneLength)continue;
      const key=x+','+y+','+z;
      let local=seen.get(key);
      if(!local){
        const s=factor(x,y,z);
        const dx=(factor(x+h,y,z)-factor(x-h,y,z))/(2*h);
        const dy=(factor(x,y+h,z)-factor(x,y-h,z))/(2*h);
        const dz=(factor(x,y,z+h)-factor(x,y,z-h))/(2*h);
        const X=[s+x*dx,0,z*dx],Y=[x*dy,1,z*dy],Z=[x*dz,0,s+z*dz];
        local={s,normal:[cross(Y,Z),cross(Z,X),cross(X,Y)]};seen.set(key,local);
      }
      m.p[i]=x*local.s;m.p[i+2]=z*local.s;
      const [a,b,c]=local.normal;
      const n=unit(add(scale(a,m.n[i]),add(scale(b,m.n[i+1]),scale(c,m.n[i+2]))));
      m.n[i]=n[0];m.n[i+1]=n[1];m.n[i+2]=n[2];
    }
    if(part==='sleeve'){
      // The acromion runs inwards to the collar. Above the humeral head
      // the source body's shoulder is a shelf, with the axilla below it.
      // Pull the rounded pattern over that shelf and carry the normals
      // through the same shear. The rest of the arm retains its measured fit.
      for(let i=0;i<m.p.length;i+=3){
        const y=m.p[i+1],t=clamp((y+.035)/.116,0,1);
        if(t===0)continue;
        const w=t*t*(3-2*t),dw=6*t*(1-t)/.116;
        m.p[i]-=side*.086*w;m.p[i+1]-=.024*w;
        const nx=m.n[i],ny=(m.n[i+1]+side*.086*dw*nx)/(1-.024*dw),nz=m.n[i+2];
        const length=Math.hypot(nx,ny,nz);
        m.n[i]=nx/length;m.n[i+1]=ny/length;m.n[i+2]=nz/length;
      }
      m.shoulderSleeve=true;
    }
    return m;
  }
  function deckLimb(part,medic,side=1){
    const m=mesh(),cloth=medic?'#a6b7af':'#415765',edge=medic?'#768b83':'#324652',boot='#344042';
    const leather='#645d51';
    const form=(rows,tone,x=0,z=0,n=18)=>{
      const start=m.p.length;
      deckContour(m,[x,0,z],rows,tone,n,tone===cloth);
      if(part==='sleeve')return;
      const panel=tone===cloth?(medic?0:1):tone===leather?2:tone===boot?3:null;
      if(panel===null)return;
      const bottom=rows[0][0],height=rows.at(-1)[0]-bottom;
      mapSurfaceTriangles(m,start,m.p.length,(px,y,pz,center)=>{
        // Split the wrap at the inseam. Use the triangle's side at the seam
        // so a single face cannot interpolate across an entire swatch.
        let angle=Math.atan2(px-x,pz-z);
        if(Math.abs(angle)>Math.PI-.001)angle=center[0]<x?-Math.PI:Math.PI;
        return atlasQuarter(panel,.5+angle/TAU,1-(y-bottom)/height);
      });
    };
    if(part==='sleeve'){
      // The tape and its folded edges share the sleeve's drape and silhouette.
      // A second overlapping cylinder used to poke through in red triangles.
      const lower=-.161,upper=-.139;
      form([[-.339,.009,.012],[-.332,.033,.035],[-.32,.052,.056],[-.302,.061,.063],[-.29,.066,.068],[-.248,.061,.063,-.006],[-.21,.073,.075],
        [lower-.002,.0804,.0804,.0026],[lower,.0818,.0818,.0028],[upper,.0854,.0844,.004],[upper+.002,.0843,.0833,.004],
        [-.07,.091,.089],[0,.089,.089],[.052,.067,.067],[.081,.025,.035]],cloth);
      mapSurfaceTriangles(m,0,m.p.length,(x,y,z,center)=>{
        if(center[1]>=lower&&center[1]<=upper){
          const along=(1+Math.cos(Math.atan2(z,x)))*.5;
          const across=clamp((upper-y)/(upper-lower),0,1);
          return medic?atlasQuarter(0,.61+.22*along,.350+.047*across):
            atlasQuarter(2,.15+.24*along,.360+.074*across);
        }
        const a=Math.atan2(z,Math.abs(x)),outside=side*center[0]>0;
        const u=outside?.5+.18*a:.24+.075*a;
        return atlasQuarter(medic?1:3,u,.12+clamp((.066-y)/.40,0,1)*.82);
      });
      for(const y of [-.238,-.222])tube(m,[-.052,y,-.039],[.045,y+.016,-.056],.006,.004,edge,7);
    }else if(part==='forearm'){
      form([[-.245,.042,.043],[-.213,.046,.05],[-.169,.054,.058],[-.122,.061,.066,-.004],[-.09,.066,.070,-.009],[-.052,.062,.064,-.013],[-.032,.065,.066,-.012],[-.018,.059,.06,-.006],[.013,.054,.056],[.037,.034,.040]],cloth,0,0,24);
      form([[-.252,.044,.045],[-.246,.047,.047],[-.238,.046,.046],[-.232,.048,.049],[-.225,.047,.048]],edge);
      // The palm pad covers the metacarpals. Four differently sized fingers
      // curl back toward the wheel rim and an opposed thumb catches its side.
      m.palmStart=m.p.length;
      form([[-.307,.030,.023,.015],[-.3,.039,.028,.014],[-.284,.040,.029,.009],
        [-.262,.035,.027,.003],[-.246,.029,.024]],leather,0,0,22);
      // The medic’s working glove has articulated knuckles drawn by the rig.
      if(medic&&side>0)return fitCrewGarment(m,part,side);
      const thread='#897862',palm='#514a40';
      for(let i=0;i<4;i++){
        const x=side*(.027-i*.017),tip=[-.334,-.34,-.337,-.325][i],radius=.0093-i*.00065;
        const root=[x,-.293,.027],mid=[x*1.06,tip+.014,.030],joint=[x*1.06,tip,.020],end=[x,tip+.002,.005];
        tube(m,root,mid,radius,radius*.96,leather,10);
        tube(m,mid,joint,radius*.96,radius*.86,leather,10);
        tube(m,joint,end,radius*.86,radius*.65,palm,10);
        tube(m,[mid[0]-.004,mid[1],mid[2]+radius*.75],[mid[0]+.004,mid[1]+.001,mid[2]+radius*.75],.0014,.0011,thread,5);
      }
      m.thumbStart=m.p.length;
      tube(m,[-side*.028,-.265,.014],[-side*.048,-.286,.021],.014,.012,leather,10);
      tube(m,[-side*.048,-.286,.021],[-side*.049,-.301,.006],.012,.009,leather,10);
      tube(m,[-side*.049,-.301,.006],[-side*.038,-.305,-.004],.009,.007,palm,10);
    }else if(part==='thigh'){
      form([[-.426,.065,.072,.012],[-.394,.079,.085,.012],[-.335,.077,.084,.007],[-.271,.084,.094],[-.15,.101,.108,-.009],[-.066,.106,.116,-.014],[.006,.096,.106],[.056,.071,.08]],cloth,0,0,20);
      const angle=side>0?0:Math.PI;
      deckPanel(m,[0,0,0],[[-.285,.090,.099],[-.244,.107,.104],[-.121,.116,.116],[-.104,.110,.114]],
        angle-.60,angle+.6,medic?'#919f94':'#485d65',edge,.018,medic?0:1);
      deckPanel(m,[0,0,0],[[-.17,.116,.113],[-.146,.119,.118],[-.12,.119,.118]],
        angle-.66,angle+.66,edge,medic?'#ccd0b5':'#78867a',.006,medic?0:1);
    }else if(part==='shin'){
      form([[-.403,.056,.054],[-.352,.059,.063],[-.268,.066,.071,-.013],[-.187,.079,.087,-.017],[-.12,.083,.085,-.012],[-.065,.07,.073],[0,.074,.081,.013],[.03,.054,.061,.013]],cloth);
      for(const y of [-.298,-.274])tube(m,[-.051,y,-.036],[.042,y+.017,-.057],.006,.004,edge,7);
      form([[-.1,.049,.029],[-.067,.062,.045],[-.02,.061,.044],[.008,.043,.031]],edge,0,.052);
    }else{
      form([[-.128,.072,.123,.044],[-.115,.079,.132,.045],[-.096,.079,.129,.046]],'#273134',0,0,20);
      form([[-.098,.075,.124,.045],[-.077,.078,.126,.042],[-.056,.075,.122,.037],[-.036,.068,.091,.018],[.014,.064,.064,-.003],[.07,.061,.058,-.004]],boot,0,0,20);
      form([[.04,.065,.061,-.005],[.052,.067,.062,-.005],[.068,.064,.059,-.005]],edge);
      for(const y of [-.047,-.021,.003]){
        tube(m,[-.041,y,.068],[.039,y+.013,.068],.004,.004,'#72766a',5);
      }
    }
    return fitCrewGarment(m,part,side);
  }
  function abandonedLoadingArm(){
    const m=mesh(),rust='#966b51';
    for(const z of [-.3,.3]){
      tube(m,[-3,0,z],[2.75,0,z],.095,.08,steel);
      tube(m,[-3,.65,z],[2.55,.65,z],.075,.06,rust);
      for(let i=0;i<8;i++){
        const x=-2.96+i*.69;
        tube(m,[x,i%2?.64:0,z],[x+.69,i%2?0:.64,z],.054,.054,titanium,6);
        if(!i||i===6)tube(m,[x,0,-.3],[x,0,.3],.056,.056,steel,6);
      }
    }
    box(m,[-2.15,-.39,0],[1.75,.75,1.15],charcoal);
    for(let i=0;i<3;i++)box(m,[-2.75+i*.58,-.4,.59],[.42,.47,.045],rust);
    tube(m,[1.6,0,0],[1.6,-1.35,.08],.055,.032,steel);
    box(m,[1.60,-1.38,.08],[.51,.18,.27],rust);
    box(m,[-1.84,.91,0],[.82,.51,.88],titanium);
    box(m,[-1.82,.96,.45],[.61,.16,.02],dark);
    tube(m,[-1.8,1.17,0],[-1.84,1.86,.12],.04,.018,rust,6);
    return m;
  }
  function tugEmblem(){
    // Alder's daughter painted a harbour tug under each side window.
    // Follow the narrowing bridge from its first to second frame. Each
    // irregular brush stroke sits just outside the preceding coat.
    const m=mesh(),red='#e64f3b',cream='#ffdfa0',coal='#272f39';
    for(const side of [-1,1]){
      const mid=[0,.2,1.32],point=(u,v,layer)=>{
        const z=1.324+.00275*u;
        return [side*(.35-.01*(z-1.04)/.51+.0016+.00055*layer),.195+.00275*v,z];
      };
      const paint=(layer,col,...points)=>cap(m,points.map(([u,v])=>point(u,v,layer)),col,.18,mid);
      const dab=(u,v,r,layer,col)=>paint(layer,col,...Array.from({length:10},(_,i)=>{
        const angle=TAU*i/10;
        return [u+Math.cos(angle)*r,v+Math.sin(angle)*r*.96];
      }));
      paint(0,red,[-51,-3],[53,2],[40,-20],[24,-24],[-36,-23],[-49,-15]);
      paint(1,'#ae332a',[-45,-16],[43,-15],[35,-20],[23,-23],[-35,-22]);
      paint(2,cream,[-50,-5],[52,0],[50,-4],[-49,-8]);
      paint(1,red,[-24,-3],[-19,14],[16,17],[28,0]);
      paint(2,cream,[-14,0],[-13,11],[14,13],[21,1]);
      for(const x of [-10,0,10])paint(3,coal,[x,2],[x-1,9],[x+5,10],[x+6,3]);
      paint(3,red,[-22,12],[19,15],[16,18],[-21,16]);
      paint(0,red,[-36,-4],[-41,20],[-29,19],[-25,-3]);
      paint(1,cream,[-40,17],[-30,16],[-29,12],[-39,13]);
      dab(-41,24,3,1,cream);dab(-50,28,4,1,cream);
      for(const u of [-32,25]){
        dab(u,-11,7,3,coal);dab(u,-11,3.3,4,'#dc4830');
      }
      paint(1,cream,[-45,-27],[21,-26],[49,-23],[28,-28],[-30,-29]);
      paint(1,cream,[-61,-23],[-39,-24],[-51,-26]);
    }
    return m;
  }
  function fragmentTurret(){
    const m=mesh(),hull='#6c6453',rim='#918c7e',iron='#393f3d';
    const ring=(y,w,front,rear)=>[[-w*.72,y,front],[w*.72,y,front],[w,y,front-.22],[w,y,rear+.15],[w*.69,y,rear],[-w*.69,y,rear],[-w,y,rear+.15],[-w,y,front-.22]];
    const lower=ring(-.14,.71,.50,-.78),belt=ring(.22,.76,.55,-.80),roof=ring(.51,.57,.39,-.67);
    join(m,lower,belt,iron);join(m,belt,roof,hull);cap(m,roof,hull,0,[0,.1,0]);
    for(const side of [-1,1]){
      const x=side*.24;
      tube(m,[x,.19,.32],[x,.19,.83],.192,.156,rim,18);
      tube(m,[x,.19,.76],[x,.19,1.66],.127,.087,iron,18);
      for(let i=0;i<5;i++){
        const z=.86+.12*i;
        tube(m,[x,.19,z],[x,.19,z+.055],.141,.141,rim,16);
      }
      tube(m,[x,.19,1.56],[x,.19,1.66],.113,.115,rim,18);
      tube(m,[x,.19,1.659],[x,.19,1.666],.077,.077,'#1c2425',18);
      box(m,[side*.53,.30,-.22],[.12,.1,.42],iron);
      for(let j=0;j<7;j++)box(m,[side*.375,.52,-.53+j*.072],[.2,.023,.027],iron);
    }
    box(m,[0,.56,.14],[.33,.13,.3],iron);
    box(m,[0,.57,.296],[.19,.055,.018],'#a1c9bd',.5);
    return m;
  }
  function cruiserCradle(){
    // Local geometry is rigid. Reuse its contact tree while the renderer
    // and the collision pass supply a fresh pose for each mount.
    if(cache.cruiserCradle)return cache.cruiserCradle;
    const m=mesh();disc(m,-.12,.16,.63,.53,steel);box(m,[0,.16,0],[.79,.34,.82],charcoal);
    return cache.cruiserCradle=m;
  }
  function flagshipCradle(){
    if(cache.flagshipCradle)return cache.flagshipCradle;
    const m=mesh();
    disc(m,0,.068,.68,.66,charcoal,24);
    disc(m,.068,.112,.64,.60,'#818979',24);
    // The twin breech slides between the cheeks. Its bore centres share
    // the trunnion axis, so the carriage stays on the race during recoil.
    m.pivot=.70;
    for(const side of [-1,1]){
      const x=.536*side;
      box(m,[x,.39,0],[.13,.59,.39],'#788475');
      tube(m,[.4601*side,m.pivot,0],[.611*side,m.pivot,0],.195,.18,steel,16);
      tube(m,[.61*side,m.pivot,0],[.635*side,m.pivot,0],.124,.115,'#967755',12);
      box(m,[x+side*.069,.372,0],[.017,.22,.13],charcoal);
      for(const y of [.30,.36,.42])box(m,[x+side*.08,y,0],[.011,.018,.114],titanium);
    }
    return cache.flagshipCradle=m;
  }
  function cruiserBarrels(){
    if(cache.cruiserBarrels)return cache.cruiserBarrels;
    const m=mesh();box(m,[0,.16,.13],[.92,.36,.74],titanium);
    for(const x of [-.24,.24]){tube(m,[x,.19,.31],[x,.19,1.66],.15,.082,dark,8);tube(m,[x,.19,1.25],[x,.19,1.52],.135,.12,steel,8);}
    return cache.cruiserBarrels=m;
  }
  function slipCoupling(length,outer,radius){
    const m=mesh(),low=-length/2,high=length/2;
    const shaft=(a,b,r0,r1,color)=>tube(m,[0,0,a],[0,0,b],r0,r1,color,16);
    if(outer){
      shaft(low,low+1.4,3.2,3.2,'#485157');
      shaft(low+1.4,high,2.2,2.0,'#967653');
      for(const f of [.18,.37,.78,.96]){
        const z=low+length*f;shaft(z-.35,z+.35,2.4,2.4,'#41494c');
      }
      for(const side of [-1,1])tube(m,[side*2.1,0,low+1.6],[side*2.0,0,high-.5],.32,.32,'#bd976a',9);
    }else{
      shaft(low,high-1.8,1.12,1.12,'#aab9bd');
      shaft(high-1.8,high-.72,1.5,2.05,'#6d7474');
      shaft(high-.72,high,2.05,1.86,'#39434b');
    }
    m.p=m.p.map(v=>v/radius);return m;
  }
  // Shipyard steelwork, in metres. Normalise once for the contact tree and renderer.
  // Keep the central apertures open. At the service towers the hydraulic ram
  // starts at the origin and exits horizontally between two service decks.
  function slipFrame(size,radius,broken=false,compact=false){
    const m=mesh(),[x,y,z]=size,vertical=y>z,length=vertical?y:z;
    const p=(side,h,t)=>[side*(x/2-1),vertical?t:h*(y/2-1),vertical?h*(z/2-1):t];
    const paint=broken?'#423638':'#bb6030',edge=broken?'#786665':'#a9b3b6',web='#414b57';
    const amber=broken?'#4c312b':'#ffac4d',lit=broken?0:1;
    const bar=(a,b,r,c,n=4)=>tube(m,a,b,r,r,c,n,0,Math.PI/n);
    const random=grow(331*length);
    for(const side of [-1,1])for(const h of [-1,1]){
      const a=p(side,h,-length/2),b=p(side,h,length/2);
      tube(m,a,b,1.4,1.4,web,4);
      if(!compact){
        const offset=vertical?[side*1.06,0,0]:[0,h*1.06,0];
        bar(add(a,offset),add(b,offset),.34,edge);
      }
    }
    const bays=Math.ceil(length/15);
    for(let j=0;j<=bays;j++){
      const a=length*(j/bays-.5),b=a+length/bays;
      for(const side of [-1,1]){
        bar(p(side,-1,a),p(side,1,a),.81,web);
        const h=j%2?1:-1;
        if(j<bays&&(!vertical||j!==2)){
          bar(p(side,h,a),p(side,-h,b),.86,shade(edge,.66+random()*.34));
          if(!compact)bar(p(side,-h,a),p(side,h,b),.34,web);
        }
        if(!compact&&j<bays){
          const joint=p(side,h,a);
          box(m,joint,vertical?[2.6,1.25,2.6]:[2.6,2.6,1.25],paint);
          box(m,add(joint,[side*1.35,0,0]),[.18,.8,.8],edge);
        }
      }
      bar(p(-1,1,a),p(1,1,a),.9,steel);
      bar(p(-1,-1,a),p(1,-1,a),.68,web);
    }
    if(vertical){
      // Lift spine, work platforms and glazed control cabin.
      box(m,[0,-1,-4],[4.2,57,2.15],web);
      box(m,[0,-1,-5.14],[2.65,57,.22],paint);
      for(const h of [-20,-7,9,19,25]){
        box(m,[0,h,0],[13.8,1.05,13.8],web);
        box(m,[0,h+.51,0],[14,.2,14],edge);
        if(!compact)for(const s of [-1,1]){
          const a=[6.62*s,h+1.77,-6.62],b=[a[0],a[1],6.62];
          bar(a,b,.115,amber);bar([6.62,h+1.77,s*6.62],[-6.62,h+1.77,s*6.62],.115,amber);
          for(const v of [-6.62,0,6.62]){
            bar([a[0],h+.6,v],[a[0],a[1],v],.094,paint);
            if(!v)bar([0,h+.6,a[0]],[0,a[1],a[0]],.094,paint);
          }
        }
      }
      box(m,[0,22,0],[12.9,5.1,12.9],web);
      box(m,[0,20.41,0],[13.05,1.38,13.05],paint);
      for(const side of [-1,1]){
        for(let j=-2;j<=2;j++){
          const light=j===1?'#9ec4cf':'#ffcd89';
          box(m,[side*6.51,22.85,j*2.49],[.24,1.74,2.14],light,lit*(j===-1?.14:1.25));
          box(m,[j*2.49,22.85,side*6.51],[2.14,1.74,.24],light,lit*(j===2?.16:1.05));
        }
        box(m,[side*4.9,27,0],[2.2,3.5,4.8],paint);
        box(m,[side*5,31,side*5],[1.1,1.1,1.1],amber,2*lit);
        box(m,[side*5,8.4,5.9],[1.7,.74,1.12],'#b7e8ff',2.6*lit);
        if(!compact){
          for(let j=0;j<3;j++){
            const u=side*(1.15+j*.58);
            bar([u,-27,-5.83],[u,28,-5.83],.26,j?edge:paint,7);
          }
          for(const h of [-17,-11,3,12,17]){
            box(m,[side*5.74,h,3.66],[1.4,3.9,2.3],paint);
            for(let i=-1;i<=1;i++)box(m,[side*6.49,h+i*.76,3.66],[.13,.26,1.83],web);
          }
          for(let j=0;j<14;j++)box(m,[side*2.77,-19+j*1.86,-5.99],[1.38,.13,.16],edge);
        }
      }
    }else{
      const top=y*.5,half=x*.5-1;
      // Leave the centre clear for a banked fighter. Each side has its own walk.
      for(const s of [-1,1]){
        box(m,[s*(half-.2),top,.0],[1.46,.34,length],edge);
        bar([s*half,top+1.36,-length*.5],[s*half,top+1.36,length*.5],.17,amber);
        bar([s*(half-.2),-top+2,-length*.5],[s*(half-.2),-top+2,length*.5],.61,paint,6);
        for(let j=0;j<bays;j++){
          const step=length/bays,a=step*(j+.5)-length*.5;
          box(m,[s*half,top+.56,a],[.53,1.68,.52],web);
          box(m,[s*half,top+1.57,a],[.78,.55,.88],amber,1.65*lit);
          if(compact)continue;
          for(const end of [-1,1])box(m,[s*half,top+.66,a+end*step*.34],[.18,1.4,.18],paint);
          if((j+s+1)%3===0){
            box(m,[s*half,top+.84,a-2.7],[2.3,1.8,3.8],paint);
            box(m,[s*half,top+1.81,a-2.7],[2.46,.19,4.03],edge);
          }
          if(j%2!==0)continue;
          // Bundled power lines pass through the lower half of every other bay.
          const lead=t=>[s*(half+.6),-top+5.8-3.6*4*t*(1-t),a+(t-.5)*step];
          for(let i=0;i<6;i++)bar(lead(i/6),lead((i+1)/6),.26,dark);
          box(m,[s*half,-top+1.1,a],[1,.56,3.6],'#bcdeff',1.7*lit);
        }
      }
    }
    m.surfaceTexture='art/material-hull.webp';m.materialScale=radius*.16;
    m.p=m.p.map(value=>value/radius);return m;
  }
  function prisonIce(seed,detail){
    const m=mesh(),random=grow(541+seed*9187);
    function prism(foot,tip,radius){
      const axis=unit(sub(tip,foot)),right=unit(cross(axis,[1,0,0])),up=cross(axis,right);
      const angle=random()*TAU,n=6,faces=Array.from({length:n},()=>.87+random()*.15);
      const section=(height,width)=>Array.from({length:n},(_,i)=>{
        const a=angle+TAU*i/n,offset=scale(add(scale(right,Math.cos(a)),scale(up,Math.sin(a))),radius*width*faces[i]);
        return add(add(foot,scale(sub(tip,foot),height)),offset);
      });
      const base=section(0,.62),shoulder=section(.17,1),cleave=section(.68,.82),crown=section(.86,.61),end=section(1,.12);
      // Successive freezes leave ledges and cloudy mineral bands across the six faces.
      let lower=shoulder;
      for(let j=1;j<=8;j++){
        const h=.17+.51*j/8,w=1-.18*j/8,ledge=section(h-.009,w+.023),upper=section(h,w);
        const sideLight=.77+.34*random(),frost=.86+.16*random();
        if(detail){join(m,lower,ledge,shade('#7c9fa9',sideLight));join(m,ledge,upper,shade('#b5cbd0',frost))}
        lower=upper;
      }
      if(!detail)join(m,shoulder,cleave,'#7496a0');
      join(m,base,shoulder,'#536d7c');join(m,cleave,crown,'#9ebcc3');join(m,crown,end,'#cbd9d5');
      cap(m,end,'#e3ede8',0,foot);cap(m,base,'#547382',0,tip);
      // Cleavage cracks follow the inclined crystal face, tapering to a point.
      if(detail)for(let side=0;side<n;side+=2){
        const next=(side+1)%n;
        const along=(ring,t)=>add(scale(ring[side],1-t),scale(ring[next],t));
        const start=along(shoulder,.61),bend=along(cleave,.24),stop=along(crown,.53);
        tube(m,start,bend,radius*.015,radius*.008,'#587c87',5);
        tube(m,bend,stop,radius*.009,radius*.001,'#88a9ad',5);
      }
    }
    prism([0,-.78,0],[.15,.97,.09],.36);
    const count=5+Math.floor(random()*4);
    for(let i=0;i<count;i++){
      const a=i*TAU/count+.26*random(),x=Math.cos(a),z=Math.sin(a),height=-.04+random()*.77,spread=.41+random()*.35;
      prism([x*.13,-.50+random()*.13,z*.13],[x*spread,height,z*spread],.12+random()*.15);
    }
    return m;
  }
  function prisonCradle(){
    const m=mesh(),paint='#465961',primer='#b8793c',metal='#8c928d',rubber='#202633';
    m.materialScale=3.2;
    // Two parallel trusses with passageways down the outside. The centre is open at both ends.
    for(const side of [-1,1]){
      const x=side*63,outer=x+side*9;
      // Two pressure lines run along the inboard beam. The inspection
      // booths sit on saddles bolted through the vertical web, even at
      // the end bays where there is no outer diagonal to support them.
      for(const y of [24,27])tube(m,[x,y,-152],[x,y,152],.59,.59,y===24?primer:rubber,7);
      for(const rail of [x,outer])for(const y of [-31,32])tube(m,[rail,y,-157],[rail,y,157],1.8,1.8,paint,8);
      for(let bay=0;bay<=8;bay++){
        const z=-152+bay*38;
        tube(m,[x,-32,z],[x,32,z],2.1,2.1,metal,8);
        tube(m,[x,31,z],[outer,31,z],1,1,primer,8);
        box(m,[x,25.5,z],[5.4,6.7,3],paint);
        box(m,[x,26,z],[5.8,2,3.3],primer);
        box(m,[side*68,-15,z],[13,1.8,3.6],metal);
        tube(m,[x,-28,z],[outer+side*4,-15,z],.98,.98,paint,6);
        box(m,[outer+side*4,-13.9,z],[.49,2.3,.49],primer);
        if(bay<8){
          tube(m,[x,-30,z],[x,31,z+38],1.15,1.15,primer,7);
          tube(m,[outer,31,z],[outer,-30,z+38],1.15,1.15,paint,7);
          box(m,[outer+side*2,-15,z+19],[6,1.4,38],paint);
          tube(m,[outer+side*4,-13,z],[outer+side*4,-13,z+38],.23,.23,metal,6);
        }
        box(m,[x-side*1.3,33.4,z],[4.9,2.2,5.2],rubber);
        box(m,[x-side*2,34.7,z],[2,1.5,3],bay%2?amber:ice,.76);
        if(bay%2===0){
          const hut=outer+side*4;
          box(m,[side*72,6.6,z],[20,2.5,20],rubber);
          tube(m,[x,-5,z],[hut,6,z],1.45,1.45,primer,8);
          box(m,[hut,12,z],[10,10,19],paint);
          box(m,[hut,17,z],[11,1.2,20],metal);
          box(m,[hut,18,z],[8,1.4,12],rubber);
          box(m,[hut,18.8,z],[7.2,.5,11],primer);
          for(const dz of [-8.8,8.8]){
            box(m,[hut,12,z+dz],[10.8,10.2,1.2],rubber);
            box(m,[hut,10,z+dz],[11.1,2.2,1.35],primer);
          }
          box(m,[outer+side*9,14,z],[.6,2.7,16],rubber);
          for(let k=-2;k<=2;k++)box(m,[outer+side*9.4,14,z+k*3.2],[.3,1.3,1.9],k===1?amber:ice,.48);
          tube(m,[x,-29,z],[side*43,-21,z],2.8,2.1,metal,12);
          tube(m,[side*53,-25,z],[side*48,-23,z],3.45,3.45,primer,8);
          box(m,[side*43,-21,z],[3,8,7],rubber);
          box(m,[side*41,-21,z],[1.2,7,6],metal);
        }
      }
    }
    for(const z of [-152,-76,0,76,152]){
      for(const dz of [-2.8,2.8])tube(m,[-72,-34,z+dz],[72,-34,z+dz],1.5,1.5,paint,8);
      for(let i=-70;i<69;i+=14)tube(m,[i,-34,z-2.8],[i+14,-34,z+2.8],.88,.88,primer,6);
    }
    return m;
  }
  // Quiet Landing is built in 45 m modules. A fitted panel uses the same
  // corner positions for sunlight, the material atlas, and collision tests.
  function fitGantrySkin(m){
    const panels=[];
    function cover(tile,work,coords){
      const first=m.p.length;
      work();
      panels.push({tile,first,end:m.p.length,coords});
    }
    function finish(){
      m.surfaceAtlas='art/quiet-gantry.webp';
      const uv=m.uv=new Float32Array(2*m.p.length/3).fill(-1);
      for(const {tile,first,end,coords} of panels){
        for(let i=first;i<end;i+=3){
          const [u,v]=coords(m.p[i],m.p[i+1],m.p[i+2],i);
          const inset=t=>.012+.476*Math.min(1,Math.max(0,t));
          uv[2*i/3]=.5*(tile%2)+inset(u);uv[2*i/3+1]=.5*Math.floor(tile/2)+inset(v);
        }
      }
    }
    // Select the two in-plane axes on each side independently so a long
    // edge never smears a single pixel over an entire panel.
    function clad(p,size,tile,col){
      cover(tile,()=>box(m,p,size,col),(x,y,z,i)=>{
        const d=[(x-p[0])/size[0],(y-p[1])/size[1],(z-p[2])/size[2]];
        const side=Math.abs(m.n[i])>.5,top=Math.abs(m.n[i+1])>.5;
        return [.5+d[side?2:0],.5-d[top?2:1]];
      });
    }
    function bay(z,index){
      for(const side of [-1,1]){
        const out=side>0?.665:-.725;
        const at=(u,v,d=.004)=>[out+side*d,.59-v*.62,z+side*(u-.5)*.98];
        cover(0,()=>quad(m,at(0,0),at(1,0),at(1,1),at(0,1),'#a3947d',-4,[0,.25,z]),
          (x,y,w)=>[.5+side*(w-z)/.98,(.59-y)/.62]);
        // Stencilled bay numbers share a baseline on the ivory enamel.
        const strokes=[[0,1],[1,1],[1,-1],[0,-1],[-1,-1],[-1,1],[0,0]];
        for(const [a,mask] of [[-.051,63],[.051,[6,91,79,102,109,125][index]]]){
          for(const [i,[h,v]] of strokes.entries()){
            if(!(mask&(1<<i)))continue;
            const center=at(.5,.38,.006);
            center[2]+=side*(a+h*.032);
            center[1]+=h?v*.032:v*.064;
            box(m,center,[.003,h?.059:.013,h?.013:.072],'#251f19');
          }
        }
        for(const sign of [-1,1]){
          const w=z+sign*.476,x=out+side*.027;
          tube(m,[x,side<0?.055:-.12,w],[x,.6,w],.024,.024,charcoal,8);
          tube(m,[x,.6,w],[x-side*.12,.705,w],.024,.024,steel,8);
          for(const y of [side<0?.065:-.03,.23,.50])box(m,[x,y,w],[.062,.03,.06],titanium);
        }
        for(const i of [-1,1]){
          box(m,at(.5+i*.35,.125,.04),[.054,.047,.14],charcoal);
          box(m,at(.5+i*.35,.125,.07),[.01,.022,.106],'#ffc46b',.95);
        }
      }
    }
    function stop(z){
      // Red shock absorber with an inset grille and a stepped rim. The
      // path of the gangway passes above this structure.
      const oct=(x,r)=>[[-.6,-1],[.6,-1],[1,-.6],[1,.6],[.6,1],[-.6,1],[-1,.6],[-1,-.6]]
        .map(([u,v])=>[x,-.36+v*r,z+u*r]);
      const a=oct(3.8,.157),b=oct(3.84,.18),c=oct(3.969,.18),d=oct(4,.165);
      cap(m,a,steel,0,[3.9,-.36,z]);
      join(m,a,b,'#66392d');
      cover(2,()=>join(m,b,c,'#a64732'),(x,y,w,i)=>[(x-3.84)/.129,
        .5+(Math.abs(m.n[i+1])>.7?w-z:y+.36)/.36]);
      join(m,c,d,'#bc7351');
      cover(1,()=>cap(m,d,'#9f3521',-4,[3.9,-.36,z]),(x,y,w)=>[.5+(w-z)/.33,.5-(y+.36)/.33]);
      for(let i=-1;i<=1;i++)box(m,[4.006,-.36+.031*i,z+.006],[.011,.007,.148],steel);
      box(m,[4.008,-.244,z],[.014,.015,.063],amber,.94);
      for(const side of [-1,1]){
        box(m,[3.91,-.346,z+side*.181],[.071,.18,.009],'#e2ac3c',.18);
        for(let j=-1;j<=1;j++)box(m,[3.91,-.346+.063*j,z+side*.187],[.072,.028,.006],charcoal);
      }
    }
    function girder(z){
      for(const side of [-1,1]){
        const w=z+side*.17;
        for(let i=0;i<7;i++){
          const x=1.08+i*.51;
          tube(m,[x,2.36,w],[x+.48,2.03+i*.012,w],.025,.025,'#a3432d',6);
          box(m,[x,2.365,w],[.135,.11,.046],'#743120');
          tube(m,[x,2.365,w],[x,2.365,w+side*.041],.029,.029,'#d98d50',8);
        }
        for(let i=0;i<5;i++){
          const a=.48+i*.1,y=.57+i*.276;
          clad([a,y,w],[.158,.265,.065],2,'#a7523b');
          box(m,[a,y-.119,w],[.199,.029,.091],steel);
        }
        // Rail stanchions at 5 m intervals and a continuous upper handrail.
        for(let i=0;i<31;i++)box(m,[1+i*.12,2.47,w],[.009,.115,.009],'#b98335',.23);
        for(const y of [2.48,2.526])box(m,[2.8,y,w],[3.61,.009,.009],'#f0b452',.49);
        for(let i=0;i<5;i++){
          const x=.5+i*.69;
          clad([x,-.474,z+side*.137],[.653,.12,.019],3,steel);
          box(m,[x,-.566,z+side*.115],[.255,.041,.091],charcoal);
          box(m,[x,-.589,z+side*.115],[.196,.011,.057],'#60e2e5',.93);
        }
      }
      for(let j=0;j<7;j++){
        const x=1.14+j*.54;
        box(m,[x,2.44,z],[.052,.028,.4],steel);
        box(m,[x,2.464,z],[.043,.031,.069],amber,.99);
        if(j%3===0){
          tube(m,[x,2.48,z],[x,2.58,z],.009,.009,charcoal,6);
          box(m,[x,2.59,z],[.023,.031,.023],'#ff3925',1);
        }
      }
      stop(z);
    }
    // Join the inboard uprights above the office, clear of both clock
    // faces. The walkway and lattice are solids in the same flight mesh.
    function catwalk(start){
      const a=start+.15,b=start+2.45;
      for(const x of [.74,.88]){
        for(const y of [1.52,1.83])clad([x,y,start+1.3],[.065,.082,2.36],2,'#b44830');
        for(let i=0;i<8;i++){
          const w=a+i*(b-a)/8;
          tube(m,[x,i%2?1.83:1.52,w],[x,i%2?1.52:1.83,w+(b-a)/8],.026,.027,'#c15538',6);
          box(m,[x,i%2?1.83:1.52,w],[.087,.115,.105],'#712b21');
        }
      }
      box(m,[.81,1.88,start+1.3],[.238,.035,2.36],steel);
      for(const y of [1.96,2.009])box(m,[.92,y,start+1.3],[.01,.008,2.36],amber,.43);
      for(let i=0;i<=16;i++){
        const z=a+i*(b-a)/16;
        box(m,[.92,1.95,z],[.01,.123,.01],'#f8aa4f',.28);
        if(i%4===2){
          box(m,[.913,1.866,z],[.043,.077,.148],charcoal);
          box(m,[.94,1.845,z],[.018,.033,.089],'#ffd389',.99);
        }
      }
    }
    return {clad,finish,bay,girder,catwalk};
  }
  function quietLandingYard(){
    const m=mesh(),paint='#c9bda6',red='#8c4d3e',beam='#57626c',gold='#ffbb65';
    // The main building runs down the port side. Three lattice cranes leave the berth open to space.
    const skin=fitGantrySkin(m);
    skin.catwalk(-2.6);skin.catwalk(0);
    skin.clad([0,.04,0],[1.18,.83,6.8],3,beam);
    for(let deck=0;deck<6;deck++){
      const z=-2.8+deck*1.12;
      skin.clad([-.03,.28,z],[1.39,.62,.98],3,deck%2?paint:'#958c7c');
      skin.bay(z,deck);
      tube(m,[-.50,-.51,z-.46],[-.50,-.51,z+.46],.22,.22,steel,9);
    }
    // A continuous service balcony, condenser tanks and pipework give the long hall a human scale.
    box(m,[.79,-.07,0],[.38,.065,6.72],charcoal);
    for(const y of [.05,.16])tube(m,[.97,y,-3.32],[.97,y,3.32],.015,.015,titanium,5);
    for(let i=0;i<24;i++){
      const z=-3.27+i*.285;box(m,[.97,.055,z],[.021,.22,.021],steel);
      if(i%2===0)box(m,[.97,-.07,z],[.033,.034,.075],amber,.8);
    }
    for(let i=0;i<6;i++){
      const z=-2.8+i*1.12;
      for(const x of [-.39,.27]){
        tube(m,[x,.69,z-.33],[x,.69,z+.33],.115,.115,'#58656c',20);
        for(const w of [-.29,-.14,.14,.29]){
          tube(m,[x,.69,z+w-.015],[x,.69,z+w+.015],.123,.123,charcoal,20);
          tube(m,[x,.69,z+w-.006],[x,.69,z+w+.006],.125,.125,'#bd8c4d',20);
        }
        box(m,[x,.812,z],[.085,.036,.182],steel);
        box(m,[x+.038,.816,z],[.022,.022,.125],'#f7b356',.85);
        for(const sign of [-1,1])tube(m,[x,.69,z+sign*.33],[x,.69,z+sign*.38],.115,.075,steel,12);
      }
      for(let j=0;j<4;j++)box(m,[.715,.095,z-.30+j*.18],[.038,.157,.034],charcoal);
      tube(m,[.73,.24,z-.46],[.73,.24,z+.46],.026,.026,'#9b6950',7);
      box(m,[.72,.26,z+.47],[.049,.54,.045],steel);
    }
    for(const z of [-2.6,0,2.6]){
      for(const dz of [-.12,.12]){
        const root=[.40,.45,z+dz],knee=[1.05,1.97,z+dz],end=[4.74,2.16,z+dz];
        tube(m,root,knee,.097,.087,red,6);tube(m,knee,end,.075,.058,red,6);
        tube(m,[.37,.55,z+dz],[.94,2.37,z+dz],.076,.066,paint,6);tube(m,[.94,2.37,z+dz],[4.74,2.40,z+dz],.075,.052,paint,6);
        for(let j=0;j<7;j++){const x=1.08+j*.51;tube(m,[x,2.03+.023*j,z+dz],[x+.49,2.36,z+dz],.034,.034,beam,5)}
      }
      // Two parallel rails and an end stop carry the travelling hoist.
      for(const side of [-1,1]){
        box(m,[3.07,2.13,z+side*.155],[3.42,.065,.045],steel);
        box(m,[3.07,2.09,z+side*.155],[3.42,.027,.089],titanium);
      }
      box(m,[4.74,2.18,z],[.19,.22,.42],paint);
      box(m,[2.15,-.48,z],[3.67,.13,.28],beam);
      skin.girder(z);
    }
    box(m,[-.08,.86,-2.15],[1.5,.41,1.36],charcoal);box(m,[-.08,1.1,-2.15],[1.66,.12,1.42],paint);
    box(m,[-.08,.9,-1.46],[1.34,.15,.034],'#86a9b2',.52);
    for(let i=0;i<8;i++)box(m,[-.73+i*.185,.9,-1.432],[.026,.18,.027],charcoal);
    for(const x of [-.62,.52]){
      tube(m,[x,1.14,-2.53],[x,1.76,-2.53],.023,.009,steel,7);
      box(m,[x,1.76,-2.53],[.035,.041,.035],'#ff7857',.9);
    }
    fitWatchHardware(m,{box,tube});
    skin.finish();
    return m;
  }
  function yardHoist(){
    const m=mesh(),yellow='#bf882d',rope='#aab3b6';
    box(m,[0,2.01,0],[.48,.10,.46],steel);
    for(const side of [-1,1]){
      box(m,[0,2.055,side*.225],[.44,.14,.024],charcoal);
      for(const x of [-.156,.156])tube(m,[x,2.1305,side*.182],[x,2.1305,side*.235],.011,.011,titanium,10);
    }
    for(const z of [-.104,.104]){
      tube(m,[-.16,1.98,z],[.16,1.98,z],.048,.048,charcoal,16);
      for(const x of [-.123,.123]){
        tube(m,[x-.015,1.98,z],[x+.015,1.98,z],.056,.056,yellow,14);
        tube(m,[x,1.947,z],[x*.62,1.167,z*.8],.0032,.0032,rope,8,.58);
      }
    }
    box(m,[0,1.1,0],[.28,.14,.38],yellow);
    for(const side of [-1,1]){
      box(m,[side*.141,1.104,0],[.014,.102,.324],charcoal);
      for(let j=-4;j<=4;j++)box(m,[side*.152,1.104,j*.034],[.01,.098,.009],steel);
      for(const z of [-.122,.122]){
        box(m,[side*.117,1.025,z],[.076,.032,.082],charcoal);
        box(m,[side*.142,1.022,z],[.037,.024,.059],'#ffb341',1);
      }
    }
    for(const sign of [-1,1]){
      for(const x of [-.093,0,.093])box(m,[x,1.105,sign*.193],[.047,.11,.009],charcoal);
      tube(m,[-.11,1.13,sign*.085],[.11,1.13,sign*.085],.047,.047,steel,16);
      tube(m,[-.05,1.04,sign*.13],[-.05,.94,sign*.13],.026,.043,charcoal,10);
    }
    box(m,[0,1.023,0],[.2,.023,.22],'#ffeac5',.96);
    return m;
  }
  function yardHoistWheel(){
    const m=mesh();
    tube(m,[0,0,-.009],[0,0,.009],.027,.027,titanium,16);
    for(const sign of [-1,1]){
      tube(m,[0,0,sign*.009],[0,0,sign*.012],.021,.021,charcoal,16);
      tube(m,[0,0,sign*.012],[0,0,sign*.017],.008,.008,steel,12);
      for(let i=0;i<5;i++){
        const a=i*TAU/5;
        tube(m,[.007*Math.cos(a),.007*Math.sin(a),sign*.014],[.019*Math.cos(a),.019*Math.sin(a),sign*.014],.002,.002,titanium,5);
      }
    }
    return m;
  }
  // Visitor receiving shed on the far side of the shipyard's service spine.
  function yardVisitorBerth(){
    const m=mesh(),brick='#935e4c',zinc='#828e8b',green='#99d5b8';
    box(m,[0,-7.8,-17],[40,1.3,38],steel);
    box(m,[0,8.5,-17],[41,1.35,38],zinc);
    box(m,[0,0,-35.6],[40,16.5,1.2],charcoal);
    for(const sign of [-1,1]){
      box(m,[sign*19.35,0,-17],[1.7,16.7,38],brick);
      for(let i=0;i<5;i++){
        const z=-2-i*6.2;
        box(m,[sign*18.6,0,z],[1.22,15.9,.58],charcoal);
        tube(m,[sign*18.25,-5.9,z],[sign*15.9,-6.75,z],.19,.24,titanium,6);
        box(m,[sign*15.5,-6.96,z],[1.18,.38,1.4],green,.66);
        box(m,[sign*18.39,2.9,z-2.9],[.39,2.55,4.8],'#49656a',.21);
        box(m,[sign*18.12,3.1,z-2.9],[.23,2.6,.21],zinc);
      }
      for(let k=0;k<6;k++){
        const z=-2-k*5.5;
        box(m,[sign*19.6,2,z],[1.9,13,.74],zinc);
        tube(m,[sign*19.9,-3.5,z],[sign*19.9,6.8,z-4.5],.31,.31,brick,7);
      }
      box(m,[sign*19.65,0,1.3],[3.4,18.8,2.3],zinc);
      for(let j=0;j<4;j++)box(m,[sign*19.65,-5.1+j*3.3,2.49],[1.6,.85,.14],j%2?charcoal:amber,.16);
    }
    box(m,[0,10.3,-.4],[43,4.9,5.4],brick);
    for(const z of [-10,-22,-30]){
      box(m,[0,7.85,z],[37.8,.8,.62],charcoal);
      for(const x of [-12,-4,4,12])box(m,[x,7.36,z],[4.6,.18,.34],ice,.76);
    }
    for(const x of [-9,-6,6,9])box(m,[x,-7.09,-19],[.21,.10,30],amber,.3);
    box(m,[1,1.1,-34.88],[14,10,.42],zinc);
    for(const x of [-3.8,-.65,2.5,5.65])box(m,[x,2.4,-34.6],[2.7,2.4,.26],'#658a8e',.32);
    for(let k=0;k<4;k++)box(m,[-8+k*5,10.27,2.38],[2.65,.64,.15],green,.7);
    return m;
  }
  function yardTransferCabin(){
    const m=mesh(),pale='#b7b9aa',enamel='#9d5e38';
    tube(m,[0,1.35,-1.23],[0,1.35,1.32],.81,.81,pale,16);
    for(const z of [-1.2,-.52,.52,1.25])tube(m,[0,1.35,z],[0,1.35,z+.06],.843,.843,z<-.6?enamel:steel,16);
    for(const side of [-1,1]){
      box(m,[side*.795,1.47,.02],[.105,.54,1.55],charcoal);
      for(const z of [-.48,0,.48])box(m,[side*.853,1.47,z],[.04,.33,.39],'#4e9093',.37);
      box(m,[side*.725,1.03,.10],[.16,.1,1.78],enamel);
    }
    for(const z of [-1.25,1.36]){
      const sign=Math.sign(z);
      tube(m,[0,1.35,z],[0,1.35,z+sign*.065],.605,.605,steel,14);
      box(m,[0,1.35,z+sign*.07],[.05,.89,.05],charcoal);
    }
    box(m,[0,2.19,-.35],[.42,.13,.4],steel);
    tube(m,[0,2.23,-.35],[0,2.32,-.35],.13,.095,amber,10,.76);
    return m;
  }
  // This crosshead fits the centre tie at Quiet Landing. Coordinates here
  // are metres from the tie, with the two rams directly below the hull.
  function yardCradleBed(){
    const m=mesh(),oxide='#9a4930',ochre='#bc8339';
    box(m,[0,-15.6,3.77],[5.4,4.7,28],steel);
    for(const z of [-7.57,15.11]){
      box(m,[13.6,-14.6,z],[27.2,2.6,3.3],charcoal);
      for(const side of [-1,1]){
        const edge=z+side*1.68;
        for(const y of [-15.94,-13.28])box(m,[13.6,y,edge],[27.4,.29,.41],titanium);
        for(let i=0;i<10;i++){
          const x=i*2.7;
          tube(m,[x,i%2?-15.87:-13.31,edge],[x+2.7,i%2?-13.31:-15.87,edge],.19,.19,oxide,7);
        }
        tube(m,[1,-17.75,edge],[19,-15.8,edge],.52,.37,steel,10);
        tube(m,[.5,-12.7,edge*.99],[24,-12.7,edge*.99],.11,.11,ochre,8);
      }
      box(m,[26.7,-14.56,z],[1.6,3.1,4.3],oxide);
      for(const y of [-15.1,-14.47,-13.84])box(m,[27.53,y,z],[.09,.18,2.91],amber,.74);
      for(const x of [15.37,25.63]){
        tube(m,[x,-13.34,z],[x,-4,z],1.81,1.46,steel,18);
        for(const y of [-13,-12,-7,-5,-4])tube(m,[x,y,z],[x,y+.27,z],1.89,1.89,y===-5?ochre:dark,20);
        for(let i=0;i<8;i++){
          const dx=1.59*Math.cos(TAU*i/8),dz=1.59*Math.sin(TAU*i/8);
          tube(m,[x+dx,-12,z+dz],[x+dx,-4,z+dz],.12,.12,titanium,7);
        }
      }
    }
    return m;
  }
  function yardCradleRam(){
    const m=mesh();
    // The origin is the mating face. The polished rod slides inside the bed.
    disc(m,-9.4,-.78,1,1,'#9caaa9',20);
    disc(m,-1.53,-1.1,1.15,1.15,dark,20);
    disc(m,-1.1,-.58,1.18,1.78,'#d19d46',20);
    box(m,[0,-.45,0],[3.6,.52,3.87],steel);
    box(m,[0,-.095,0],[2.85,.19,3.3],dark);
    for(const side of [-1,1]){
      box(m,[side*1.81,-.45,0],[.06,.14,2.17],ice,.72);
      for(const z of [-1.64,1.64])tube(m,[side*1.53,-.8,z],[side*1.53,-.16,z],.14,.14,titanium,8);
    }
    return m;
  }
  function yardGangway(){
    const m=mesh();box(m,[0,0,0],[1,.22,.29],steel);
    for(const z of [-.15,.15]){box(m,[0,.16,z],[1,.035,.035],amber);for(let i=-2;i<=2;i++)box(m,[i*.21,.09,z],[.026,.14,.026],titanium)}
    return m;
  }
  function margravine(part){
    // The five independently flying sections must carry their own equipment.
    // Build them once and copy the outer faces before adding the torn bulkheads.
    const parts={body:mesh(),bow:mesh(),stern:mesh(),engine:mesh(),tower:mesh()};
    const iron='#464942',plate='#606454',trim='#ada99e',brass='#bc804d',light='#ffc279',
      seam='#201f20',reveal='#323131',rib='#827d77',blue='#6fc4fa';
    const frame=(z,w,h)=>[[-w,.03,z],[-w*.86,h*.57,z],[-w*.43,h,z],[w*.43,h,z],[w*.86,h*.57,z],[w,.03,z],[w*.84,-h*.72,z],[w*.41,-h,z],[-w*.41,-h,z],[-w*.84,-h*.72,z]];
    const sections=[[-3.3,.59,.47],[-2.72,.94,.74],[-1.74,1.09,.84],[.98,1.05,.73],[1.62,.85,.58],[3.40,.48,.40],[3.69,.29,.25]];
    const hull=sections.map(args=>frame(...args)),wear=grow(897);
    const between=(a,b,u)=>add(a,scale(sub(b,a),u));
    function at(z,lift=0){
      const i=sections.findIndex(row=>row[0]>=z),[a,w,h]=sections[i-1],[b,x,y]=sections[i],u=(z-a)/(b-a);
      return frame(z,w+(x-w)*u+lift,h+(y-h)*u+lift);
    }
    // Back the staggered belt armour with a dark watertight hull. Bias each
    // course outward along its own normal, including the sloped bow cheeks.
    for(let i=1;i<hull.length;i++){
      const m=i<=2?parts.stern:i>=5?parts.bow:parts.body,A=hull[i-1],B=hull[i];
      const center=midway(mean(A),mean(B)),rows=Math.ceil((B[0][2]-A[0][2])/.36);
      join(m,A,B,reveal);
      for(let j=0;j<A.length;j++){
        const k=(j+1)%A.length,normal=unit(cross(sub(A[k],A[j]),sub(B[j],A[j])));
        const outward=scale(normal,dot(normal,sub(A[j],center))>0?1:-1);
        const face=(u,v,d)=>add(between(between(A[j],A[k],u),between(B[j],B[k],u),v),scale(outward,d));
        const paint=j>4&&j<9?iron:plate;
        for(let r=0;r<rows;r++){
          const cut=(r+j)%2?.61:.39;
          for(const [u,v] of [[.012,cut-.011],[cut+.011,.988]]){
            const a=(r+.02)/rows,b=(r+.98)/rows,d=.006+wear()*.005;
            quad(m,face(u,a,d),face(v,a,d),face(v,b,d),face(u,b,d),shade(paint,.8+wear()*.37),0,center);
            if((j===1||j===3)&&u<.1&&r%2===0){
              const slot=(x,y)=>face(u+x*(v-u),a+y*(b-a),d+.004);
              quad(m,slot(.1,.1),slot(.87,.1),slot(.87,.53),slot(.1,.53),reveal,0,center);
              for(const t of [.17,.43,.69])quad(m,slot(t,.12),slot(t+.08,.12),slot(t+.08,.51),slot(t,.51),rib,0,center);
            }
          }
        }
      }
    }
    cap(parts.stern,hull[0],charcoal,0,[0,0,0]);cap(parts.bow,hull.at(-1),trim,0,[0,0,0]);
    // Flanged pressure rings. The dark foot seats inside the skin, with
    // bevels on both sides of each band so it reads from either approach.
    function belt(m,z,width){
      const a=at(z,-.003),b=at(z+width*.18,.048),c=at(z+width*.82,.048),d=at(z+width,-.003);
      join(m,a,b,reveal);join(m,b,c,rib);join(m,c,d,shade(trim,.74));
      join(m,at(z+width*.29,.051),at(z+width*.43,.051),trim);
    }
    for(const z of [-2.89,-2.47,-1.92])belt(parts.stern,z,.084);
    for(const z of [1.67,3.26])belt(parts.bow,z,.068);
    const {body,bow,stern,tower,engine}=parts;
    for(let bay=0;bay<5;bay++){
      const start=-1.71+bay*.656,z=start+.364,roof=at(z)[2][1];
      belt(body,start,.093);
      // Armoured cabins have chamfered edges, a recessed black frame
      // and individual warm panes. The fifth follows the narrowing hull.
      for(const side of [-1,1]){
        const x=bay===4?1.064:1.164;
        const surround=(w,h,l)=>[[-l,-h+.04],[-l+.04,-h],[l-.04,-h],[l,-h+.04],
          [l,h-.04],[l-.04,h],[-l+.04,h],[-l,h-.04]].map(([u,v])=>[side*w,v,z+u]);
        const outer=surround(x-.048,.24,.248),lip=surround(x,.206,.215);
        join(body,surround(x-.29,.24,.248),outer,iron);
        join(body,outer,lip,shade(plate,.86+wear()*.22));cap(body,lip,iron,0,[0,0,z]);
        box(body,[side*(x+.007),.054,z],[.019,.132,.392],seam);
        for(let port=0;port<4;port++){
          const p=z+(port-1.5)*.091;
          box(body,[side*(x+.018),.057,p],[.009,.058,.057],light,.48+wear()*.2);
        }
        for(const y of [.135,-.174])box(body,[side*(x+.011),y,z],[.024,.014,.389],rib);
        // Bronze return mains below the cabins, with unions either side
        // of the pressure ring. Stop each run short of the fracture plane.
        const place=(d,y,p)=>[side*(Math.abs(at(p)[5][0])+d),y,p];
        const pipe=(a,b,d,y,r,col)=>tube(body,place(d,y,start+a),place(d,y,start+b),r,r,col,7);
        pipe(.01,.644,-.037,-.411,.039,brass);
        pipe(.065,.634,-.072,.323,.021,brass);
        pipe(.065,.634,-.086,.371,.012,rib);
        for(const p of [.124,.59]){
          box(body,place(-.107,.344,start+p),[.144,.097,.032],seam);
          box(body,place(-.034,.344,start+p),[.012,.085,.026],rib);
        }
        for(const a of [.03,.475])pipe(a,a+.079,-.037,-.411,.053,rib);
        const clamp=place(-.071,-.402,z);
        box(body,clamp,[.19,.119,.094],iron);
        box(body,[side*(x-.106),-.29,z],[.182,.122,.31],reveal);
        for(const offset of [-.08,.04])box(body,[side*(x-.011),-.302,z+offset],[.018,.029,.074],amber,.78);
      }
      if(!bay)continue;
      box(body,[0,roof+.025,z],[.56,.079,.408],seam);
      for(let slat=0;slat<5;slat++){
        const rail=z+(slat-2)*.075;
        box(body,[0,roof+.081,rail],[.485,.049,.036],rib);
        box(body,[0,roof+.108,rail],[.43,.009,.021],trim);
      }
    }
    // Bearing rings align with both animated defence battery pivots.
    for(const [x,z] of [[.91,.64],[-.91,-.88]]){
      box(body,[x,.31,z],[.517,.18,.532],iron);
      tube(body,[x,.38,z],[x,.415,z],.236,.225,seam,16);
      tube(body,[x,.41,z],[x,.42,z],.206,.206,trim,16);
    }
    for(const side of [-1,1]){
      // Raised forecastle shelter over a recessed cargo transfer gallery.
      // All of the deck furniture moves away with the bow.
      const deck=(x,y,z,sizes,col,e=0)=>box(bow,[side*x,y,z],sizes,col,e);
      deck(.772,-.156,2.145,[.473,.06,.82],iron);
      deck(.777,.224,2.145,[.423,.095,.82],iron);
      deck(.777,.265,2.145,[.396,.03,.855],rib);
      deck(.719,.025,2.145,[.23,.306,.8],seam);
      deck(.935,.124,2.146,[.056,.066,.837],brass);
      for(const z of [1.774,2.128,2.517]){
        deck(.866,.021,z,[.091,.33,.05],rib);
        deck(.984,.093,z,[.031,.056,.064],reveal);
        deck(1.001,.091,z,[.015,.032,.035],amber,.84);
        deck(1.008,-.076,z,[.013,.114,.018],trim);
      }
      for(const y of [-.113,-.042])deck(1.008,y,2.145,[.014,.013,.80],trim);
      for(const [z,h,col] of [[1.944,.17,steel],[2.243,.105,brass],[2.39,.158,trim]]){
        deck(.916,h*.5-.126,z,[.133,h,.116],col);
        deck(.987,h*.5-.126,z,[.009,h,.018],seam);
      }
      for(let j=0;j<6;j++)deck(.978,-.158,1.81+j*.125,[.071,.024,.072],amber,.17);
      for(let j=0;j<4;j++){
        const z=2.63+j*.154,x=.743-j*.033;
        deck(x,.137,z,[.216,.176,.146],rib);
        deck(x+.11,.137,z,[.015,.13,.106],iron);
      }
      for(const z of [2.657,3.05]){
        const x=.565-(z-2.657)*.16;
        deck(x,-.303,z,[.131,.07,.179],seam);
        for(const d of [-.04,.026])deck(x+.066,-.297,z+d,[.01,.029,.046],amber,.6);
      }
      for(const z of [-2.53,-2.20]){
        box(stern,[side*1.006,-.01,z],[.166,.345,.268],reveal);
        box(stern,[side*1.099,-.176,z],[.081,.048,.272],trim);
        for(const d of [-.074,0,.074])box(stern,[side*1.095,.067,z+d],[.021,.043,.04],light,.68);
      }
      // Ribbed drive cans. A cool annular discharge surrounds the
      // existing amber core glow at the old nozzle station.
      const bell=(z,r)=>Array.from({length:16},(_,i)=>[side*.69+r*Math.cos(i*TAU/16),-.13+r*Math.sin(i*TAU/16),z]);
      join(engine,bell(-2.43,.369),bell(-3.51,.301),charcoal);
      for(let i=0;i<5;i++){
        const z=-3.50+i*.211,r=.314+i*.014;
        join(engine,bell(z,r-.026),bell(z+.016,r),seam);
        join(engine,bell(z+.016,r),bell(z+.049,r),i===1?blue:steel,i===1?.75:0);
        join(engine,bell(z+.049,r),bell(z+.065,r-.025),rib);
      }
      for(let j=0;j<8;j++){
        const a=j*TAU/8,at=(z,r)=>[side*.69+r*Math.cos(a),-.13+r*Math.sin(a),z];
        tube(engine,at(-3.49,.308),at(-2.51,.369),.019,.03,rib,5);
      }
      join(engine,bell(-3.51,.301),bell(-3.57,.28),steel);
      recess(engine,bell(-3.57,.28),bell(-3.53,.193),blue,.76);
      cap(engine,bell(-3.53,.193),light,.93,[side*.69,-.13,-3]);
      cap(engine,bell(-2.43,.369),seam,0,[side*.69,-.13,-3]);
    }
    // Both engines are jettisoned on a common thrust frame. The yoke is
    // hidden inside the stern until the drive section breaks loose.
    box(engine,[0,-.128,-2.804],[1.214,.196,.247],iron);
    for(const y of [-.212,-.044]){
      box(engine,[0,y,-2.804],[1.097,.041,.275],rib);
      tube(engine,[-.5,y,-2.663],[.5,y,-2.663],.024,.024,brass,6);
    }
    box(engine,[0,-.128,-2.664],[.283,.174,.09],seam);
    for(const x of [-.085,0,.085])box(engine,[x,-.128,-2.613],[.031,.114,.024],steel);
    box(bow,[0,.034,3.688],[.305,.156,.011],reveal);
    box(bow,[0,.034,3.694],[.24,.064,.006],light,.94);
    // Navigation bridge, inset glazed wings and communications yard.
    box(tower,[0,.887,-1.54],[.695,.213,.94],iron);
    box(tower,[0,.974,-1.418],[1.014,.074,.649],reveal);
    box(tower,[0,1.077,-1.418],[.925,.145,.564],iron);
    box(tower,[0,1.165,-1.418],[1.046,.055,.676],rib);
    for(let j=-4;j<=4;j++)box(tower,[j*.095,1.073,-1.13],[.073,.067,.02],light,.94);
    for(const side of [-1,1]){
      for(let i=0;i<5;i++)box(tower,[side*.469,1.073,-1.207-i*.106],[.021,.061,.074],light,.79);
      box(tower,[side*.396,.868,-1.432],[.164,.098,.439],reveal);
      for(let j=0;j<3;j++)box(tower,[side*.482,.867,-1.537+j*.102],[.018,.037,.05],amber,.53);
      for(const z of [-1.274,-1.623]){
        box(tower,[side*.264,1.219,z],[.319,.07,.134],plate);
        tube(tower,[side*.385,1.237,z],[side*.385,1.355,z],.012,.008,trim,6);
      }
      for(const z of [-2.132,-2.358]){
        const x=side*.257;
        tube(stern,[x,.716,z],[x,1.016,z],.023,.011,steel,6);
        tube(stern,[x,1.014,z],[x,1.035,z],.014,.014,amber,6,.78);
      }
    }
    tube(tower,[0,1.17,-1.53],[0,1.61,-1.63],.045,.025,brass,8);
    tube(tower,[0,1.191,-1.534],[0,1.315,-1.565],.074,.048,trim,8);
    const whole=mesh();
    for(const key of ['p','n','c','e'])whole[key]=body[key].concat(bow[key],stern[key],engine[key],tower[key]);
    for(const name of ['bow','body','stern']){
      const m=parts[name];
      const cuts=name==='body'?[[2,-1],[4,1]]:name==='stern'?[[2,1]]:[[4,-1]];
      for(const [index,side] of cuts){
        const [z,w,h]=sections[index],face=z+side*.012;
        cap(m,hull[index],seam,0,[0,0,z-side]);
        // A central pressure trunk, paired lift shafts and the severed
        // deck rails are exposed on both sides of each matching break.
        for(const x of [-.533,.533]){
          box(m,[x*w,.022,face],[.128,.91*h,.032],iron);
          for(const y of [-.23,.19])
            box(m,[x*w,y*h,face+side*.023],[.068,.087,.026],brass);
        }
        tube(m,[0,0,z],[0,0,face+side*.02],.21,.19,rib,12);
        tube(m,[0,0,face+side*.016],[0,0,face+side*.027],.156,.156,reveal,12);
        tube(m,[0,0,face+side*.025],[0,0,face+side*.033],.081,.081,'#b35631',8,.22);
        for(const y of [-.36,0,.36]){
          box(m,[0,y*h,face],[1.43*w,.035,.025],trim);
          for(const x of [-.43,.43])box(m,[x*w,y*h+.075,face+side*.008],[.025,.11,.025],brass);
        }
        for(const x of [-.31,.28])tube(m,[x*w,-.48*h,face],[x*w,.43*h,face+side*.06],.032,.021,brass,7);
        box(m,[0,-.22*h,face+side*.017],[.24,.050,.025],'#bf6843',.48);
      }
    }
    for(const [name,section] of Object.entries({...parts,'':whole})){
      // On Canvas the turrets and detached sections share a depth pass.
      // Otherwise a long triangle on the hull can cover nearer fittings.
      section.canvasDepth=section.canvasLitHull=true;
      if(name===''||name==='body')section.canvasAssembly=true;
      cache['margravine'+name]=section;
    }
    return cache['margravine'+part];
  }
  // Local +Z points out of the struck plate. The blackened lips overlap
  // the skin while torn curling strips stand clear of the surviving ribs.
  function splitPlate(slot){
    const m=mesh(),rand=grow(2518+slot*97),segments=28;
    const ring=Array.from({length:segments},(_,i)=>{
      const angle=i*TAU/segments,span=.7+.36*rand(),x=Math.cos(angle)*span,y=Math.sin(angle)*span;
      return [[x*.121,y*.102,.014],[x*.062,y*.045,.018],[x*(.027+.067*rand()),y*(.026+.051*rand()),.029+rand()**2*.06]];
    });
    for(let i=0;i<segments;i++){
      const [a,b,c]=ring[i],[d,e,f]=ring[(i+1)%segments];
      tri(m,[0,0,.014],a,d,'#100f13');
      quad(m,a,d,e,b,shade('#443632',.55+rand()*.55));
      if(i%4!==1){
        quad(m,b,e,f,c,shade('#78604e',.5+.61*rand()));
        // Both sides of the torn metal can be visible past the curled edge.
        quad(m,b,c,f,e,'#392b25');
        tube(m,c,f,.004,.002,i%3?'#fa9944':'#b54022',5,i%3?.65:.18);
      }
    }
    for(const x of [-.037,-.016,.029]){
      const tip=[x+.014*rand(),.008-rand()*.04,.035+rand()*.035];
      tube(m,[x,-.09,.022],tip,.007,.005,'#726859',6);
      tube(m,tip,add(tip,[0,.003,.003]),.005,.004,'#ffc48a',6,.9);
    }
    return m;
  }
  // Cut only the rendered outer skin. The flight and missile contact mesh
  // remains the intact pressure hull, including while the other rounds fly.
  function sundialBreach(source,at,end,normal,seed){
    const m=mesh(),random=grow(7301+seed*109),centre=midway(at,end),half=Math.hypot(...sub(end,at))*.5;
    const along=half>.001?unit(sub(end,at)):unit(cross(normal,[0,1,0]));
    const across=unit(cross(normal,along)),out=unit(cross(along,across));
    const point=(u,v,w)=>add(centre,add(scale(along,u),add(scale(across,v),scale(out,w))));
    // The damaged bay has a hard inner wall behind the frame members.
    // Clip the projecting triangles by the six sides of the opening.
    // Split just the intersecting triangles, preserving flat normals and UV.
    m.surfaceAtlas=source.surfaceAtlas;m.uv=[];m.sundialHull=m.canvasDepth=m.canvasAssembly=m.canvasLitHull=true;
    const planes=[[along,half+.096],[scale(along,-1),half+.096],[across,.077],[scale(across,-1),.077],[out,.13],[scale(out,-1),.16]];
    const distance=(v,[n,h])=>dot(n,v)-dot(n,centre)-h;
    const vertex=k=>[source.p[k],source.p[k+1],source.p[k+2],source.uv[k/3*2]??-1,source.uv[k/3*2+1]??0];
    function append(i,a,b,c){
      if(Math.hypot(...cross(sub(b,a),sub(c,a)))<1e-9)return;
      for(const v of [a,b,c]){
        m.p.push(v[0],v[1],v[2]);m.n.push(source.n[i],source.n[i+1],source.n[i+2]);
        m.c.push(source.c[i],source.c[i+1],source.c[i+2]);const uv=m.e.length*2;
        m.e.push(source.e[i/3]);m.uv[uv]=v[3];m.uv[uv+1]=v[4];
      }
    }
    const lo=Math.min(at[2],end[2])-.16,hi=Math.max(at[2],end[2])+.16;
    for(let i=0;i<source.p.length;i+=9){
      const p=source.p,z=(p[i+2]+p[i+5]+p[i+8])/3;
      const dark=source.e[i/3]===-1.375&&p[i]*centre[0]>0&&z>=lo&&z<=hi;
      if(!dark&&Math.max(p[i+2],p[i+5],p[i+8])>=lo-.14&&Math.min(p[i+2],p[i+5],p[i+8])<=hi+.14){
        let poly=[vertex(i),vertex(i+3),vertex(i+6)];
        if(!planes.some(plane=>poly.every(v=>distance(v,plane)>0))){
          for(const plane of planes){
            if(poly.length<3)break;
            const inside=[],outside=[];
            for(let j=0;j<poly.length;j++){
              const a=poly[j],b=poly[(j+1)%poly.length],da=distance(a,plane),db=distance(b,plane);
              (da>0?outside:inside).push(a);
              if((da>0)!==(db>0)){
                const v=a.map((x,k)=>x+(b[k]-x)*da/(da-db));
                inside.push(v);outside.push(v);
              }
            }
            for(let k=2;k<outside.length;k++)append(i,outside[0],outside[k-1],outside[k]);
            poly=inside;
          }
          continue;
        }
      }
      const base=m.p.length/3*2;
      for(let j=i;j<i+9;j++){m.p.push(p[j]);m.n.push(source.n[j]);m.c.push(dark?.044:source.c[j])}
      for(let j=i/3;j<i/3+3;j++)m.e.push(dark?0:source.e[j]);
      const uv=i/3*2;
      if(source.uv[uv]>=0)for(let j=0;j<6;j++)m.uv[base+j]=source.uv[uv+j];
    }
    // Bake the scorch gradient into the actual torn plates, including the
    // newly clipped vertices. Adjacent unbroken hull sections keep their finish.
    for(let i=0;i<m.e.length;i++){
      if(!(m.uv[2*i]>=0))continue;
      const q=sub(m.p.slice(i*3,i*3+3),centre);
      const d=Math.hypot(Math.max(0,Math.abs(dot(q,along))-half),dot(q,across),dot(q,out));
      if(d>.41)continue;
      const f=.15+.85*Math.max(0,Math.min(1,(d-.09)/.32));
      for(let j=0;j<3;j++)m.c[3*i+j]*=f;
    }
    const n=Math.ceil((2*half+.192)/.033),length=half+.096,black='#100e10';
    const sheet=(a,b,c,d,color,e=0)=>quad(m,point(...a),point(...b),point(...c),point(...d),color,e,point(0,0,-.24));
    // Fold the two lips away from the longitudinal split. Carry the
    // liner through the torn edges so oblique views cannot see space.
    sheet([-length,-.10,-.115],[length,-.10,-.115],[length,.10,-.115],[-length,.10,-.115],black);
    for(const sign of [-1,1]){
      const x=sign*length;
      sheet([x,-.08,-.12],[x,.08,-.12],[x,.08,.026],[x,-.08,.026],'#392924');
      let prior;
      for(let i=0;i<=n;i++){
        const u=length*(i*2/n-1),peak=.015+random()**2*.055;
        const v=sign*(.048+random()*.037),lip=sign*(.103+random()*.04);
        const row=[[u,sign*.077,-.12],[u,v,peak],[u,lip,.014]];
        if(prior){
          sheet(prior[0],row[0],row[1],prior[1],shade('#442b26',.22+random()*.56));
          sheet(prior[1],row[1],row[2],prior[2],shade('#56443c',.44+.95*random()));
          if(random()<.55)tube(m,point(...prior[1]),point(...row[1]),.0022,.001,'#ff7123',5,.26+.46*random());
        }
        prior=row;
      }
    }
    for(let j=0;j<=n;j+=3){
      const u=length*(j*2/n-1);
      tube(m,point(u,-.09,-.035),point(u+.018,.085,-.061),.009,.008,'#504741',6);
    }
    for(let k=0;k<4;k++){
      let last;
      for(let j=0;j<=n;j++){
        const u=length*(j*2/n-1);
        const q=point(u,.019*(k-1.5)+.015*Math.sin(u*17+2*k),-.018+.024*Math.sin(11*u+k));
        if(last)tube(m,last,q,.003,.003,k%2?'#a45332':'#676064',6,k===1?.22:0);
        last=q;
      }
    }
    return m;
  }
  function sundialDeck(bare){return bare?cache.sundialDeck??=sundial(true):cache.sundial??=sundial()}
  // A burnt-out gun house: the ring survives, the walls are peeled open, one
  // barrel is torn off short and the other hangs over the deck.
  function deckGunWreck(slot){
    const key='deckGunWreck'+slot;if(cache[key])return cache[key];
    const m=mesh(),rand=grow(4127+slot*61),sides=11,turn=slot%2?-1:1;
    disc(m,-.12,.10,.64,.58,'#2b2523',20);disc(m,.10,.115,.50,.46,'#160f0e',20);
    for(let i=0;i<sides;i++){
      if((i+slot)%4===3)continue;
      const a=i*TAU/sides,b=a+TAU/sides*.93,high=.20+.34*rand(),low=.12+.26*rand(),flare=.44+.17*rand();
      const at=(t,r,y)=>[Math.cos(t)*r,y,Math.sin(t)*r];
      const skin=shade('#4b3c34',.45+.6*rand());
      quad(m,at(a,.47,.09),at(a,flare+.04,high),at(b,flare,low),at(b,.47,.09),skin);
      quad(m,at(b,.45,.09),at(b,flare-.02,low),at(a,flare+.02,high),at(a,.45,.09),'#1b1413');
      tube(m,at(a,flare+.03,high),at(b,flare-.01,low),.012,.008,'#e8742c',5,.7);
    }
    for(let i=0;i<7;i++){
      const a=i*2.4+slot,r=.08+.27*rand(),x=Math.cos(a)*r,z=Math.sin(a)*r;
      tube(m,[x,.10,z],[x+.16*(rand()-.5),.20+.30*rand(),z+.16*(rand()-.5)],.032,.018,i%3?'#3a302b':'#ff9a3c',6,i%3?0:.85);
    }
    disc(m,.116,.128,.27,.20,'#ff6a1e',12);
    const x=.22*turn;
    tube(m,[x,.24,.28],[x+.10*turn,.19,.86],.15,.14,'#332b28',9);
    tube(m,[x+.10*turn,.19,.86],[x+.36*turn,-.03,1.40],.14,.12,'#28211f',9);
    tube(m,[x+.36*turn,-.03,1.40],[x+.37*turn,-.04,1.42],.09,.09,'#0c0908',9);
    tube(m,[-x,.26,.26],[-x*1.1,.36,.62],.15,.12,'#332b28',9);
    tube(m,[-x*1.1,.36,.62],[-x*1.12,.37,.64],.10,.09,'#d65a20',9,.5);
    return cache[key]=m;
  }
  function damagedSundial(breaches,bare=false,dark=false,soot=[]){
    let hull=sundialDeck(bare);
    for(const {at,end,normal,slot} of breaches)hull=sundialBreach(hull,at,end,normal,slot);
    if(!dark&&!soot.length)return hull;
    return woundedHull(hull,dark,soot,lit=>lit===-1.375||lit>.81&&lit<.94);
  }
  function woundedHull(hull,dark,soot,window){
    // Whole panes go out, so both triangles of a window share one roll.
    const m={...hull,e:hull.e.slice(),c:hull.c.slice()};
    for(let i=0;i<m.p.length;i+=3)for(const {at,size} of soot){
      const near=1-Math.hypot(m.p[i]-at[0],m.p[i+1]-at[1],(m.p[i+2]-at[2])*.7)/size;
      if(near>0){const left=1-.88*Math.min(1,near*1.7);for(let c=0;c<3;c++)m.c[i+c]*=left}
    }
    if(!dark)return m;
    for(let i=0;i<m.e.length;i+=3){
      if(!window(m.e[i]))continue;
      const k=i*3,pane=Math.round((m.p[k+2]+m.p[k+5]+m.p[k+8])/3/.12)*7+Math.round((m.p[k]+m.p[k+3]+m.p[k+6])/3/.12)*13+Math.round(m.p[k+1]/.3)*5;
      if(((pane%5)+5)%5>1)continue;
      for(let j=i;j<i+3;j++){m.e[j]=0;for(let c=0;c<3;c++)m.c[3*j+c]*=.12}
    }
    return m;
  }
  // The bare deck leaves its gun rings empty for the six working mounts.
  function sundial(bare=false){
    const m=mesh(),random=grow(5543),ivory='#adaba1',iron='#454953',oxide='#a8532a',bronze='#ad7950',shadow='#191e26';
    m.canvasDepth=m.canvasAssembly=m.canvasLitHull=true;m.canvasTileScale=.042;
    m.surfaceAtlas='art/sundial-armor.webp';m.uv=[];m.sundialHull=true;
    // Keep the two bows open. The step between the armoured decks
    // carries the service trunk, passenger lights and weather seals.
    const section=[[-3.23,.61,.47],[-2.85,.75,.60],[-2.38,.77,.63],[.56,.77,.60],[1.9,.55,.41],[3.5,.25,.22],[3.72,.17,.14]];
    const paint=()=>shade(ivory,.82+random()*.22);
    for(const side of [-1,1]){
      const slab=(x,y,z,w,h,d,c,e=0)=>box(m,[side*x,y,z],[w,h,d],c,e);
      const spar=(x,y,z,end,r,c)=>tube(m,[side*x,y,z],[side*x,y,end],r,r,c,8);
      const frames=section.map(([z,w,h])=>{
        const x=.69+Math.max(0,z-.56)*.09;
        return [[-.96,-.42],[-1,-.2],[-1,.26],[-.94,.63],[-.65,1],[.61,1],[.97,.54],[1,.23],[.99,-.14],[.94,-.51],[.55,-.91],[-.59,-.91]]
          .map(([u,v])=>[side*(x+w*u),h*v,z]);
      });
      for(let i=1;i<frames.length;i++){
        const A=frames[i-1],B=frames[i],center=midway(mean(A),mean(B));
        join(m,A,B,shadow);
        for(let j=0;j<A.length;j++){
          const k=(j+1)%A.length,rows=Math.ceil((B[j][2]-A[j][2])/.295),columns=j===4||j===10?3:1;
          const n=unit(cross(sub(A[k],A[j]),sub(B[j],A[j]))),normal=dot(n,sub(A[j],center))>0?n:scale(n,-1);
          const face=(u,v,h)=>add(scale(normal,h),add(scale(add(scale(A[j],1-u),scale(A[k],u)),1-v),scale(add(scale(B[j],1-u),scale(B[k],u)),v)));
          const panel=(a,b,c,d,h,color,e=0)=>quad(m,face(a,c,h),face(b,c,h),face(b,d,h),face(a,d,h),color,e,center);
          for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
            const a=(col+.012)/columns,b=(col+.988)/columns,c=(row+.018)/rows,d=(row+.982)/rows;
            const stripe=(i===3&&(row===2||row===9)||i===5&&row===3);
            const trench=j===1||j===7||j===8||j===0,grate=(j===5||j===9)&&((i===3&&row<2)||(i===4&&row===2));
            const base=trench?iron:j>8?'#646974':paint();
            const plateStart=m.p.length;
            panel(a,b,c,d,.008,grate?shadow:base);
            if(!grate&&!trench&&j<9){
              // Each course of the actual hull gets its own access plates.
              // Preserve the orientation of the hatches along the length.
              const tile=(i*71+j*5+row*3+col*7+(side>0?11:0))%16;
              const corners=[face(a,c,.008),face(b,c,.008),face(b,d,.008),face(a,d,.008)];
              for(let k=plateStart;k<m.p.length;k+=3){
                const at=corners.findIndex(v=>v[0]===m.p[k]&&v[1]===m.p[k+1]&&v[2]===m.p[k+2]);
                m.uv[k/3*2]=(tile%4+(at===1||at===2?.992:.008))/4;
                m.uv[k/3*2+1]=(Math.floor(tile/4)+(at>=2?.992:.008))/4;
              }
            }
            if(grate){
              for(let g=0;g<9;g++)panel(.05,.95,c+g*(d-c)/9,c+(g+.41)*(d-c)/9,.018,iron);
              for(const x of [.08,.92])panel(x-.02,x+.02,c,d,.022,steel);
            }else if(trench){
              panel(.26,.74,c,d,.013,shadow);
              panel(.34,.57,c+.02,d-.02,.016,random()<.24?bronze:iron);
              if(random()<.27)panel(.40,.49,c+.028,c+.035,.019,amber,.9);
            }else{
              if(stripe)panel(a,b,c,.56*c+.44*d,.012,oxide);
              if(random()<.69){
                panel(a+.09*(b-a),a+.29*(b-a),d-.11/rows,d-.06/rows,.015,iron);
                panel(b-.11*(b-a),b-.07*(b-a),c+.07/rows,c+.12/rows,.015,bronze);
              }
            }
          }
        }
      }
      cap(m,frames[0],iron,0,[side*.69,0,0]);cap(m,frames.at(-1),steel,0,[side*.84,0,0]);
      slab(.976,0,3.725,.25,.081,.02,shadow);slab(1.04,0,3.74,.062,.026,.014,amber,.95);
      // Three metres of glazing, recessed behind paired frame members.
      slab(1.453,.055,-.915,.096,.242,2.96,shadow);
      for(const y of [-.041,.161]){
        slab(1.497,y,-.915,.058,.041,2.97,iron);
        spar(1.522,y,-2.401,.57,.009,bronze);
      }
      for(let i=0;i<24;i++){
        const z=-2.295+i*.12;
        slab(1.503,.06,z,.009,.113,.108,shade('#ffae55',.63+random()*.36),-1.375);
        slab(1.509,.114,z,.006,.005,.101,bronze,.22);
        slab(1.512,.061,z+.06,.038,.16,i%4===3?.033:.012,iron);
        slab(1.51,.06,z-.019,.009,.11,.006,shadow);
        slab(1.51,.009,z,.012,.009,.106,iron);
        if(i%4===0){
          slab(1.501,.19,z+.18,.07,.036,.433,paint());
          slab(1.463,-.107,z+.18,.055,.057,.431,iron);
          for(let k=0;k<5;k++)slab(1.494,-.108,z+.076+.05*k,.012,.013,.041,bronze,.46);
        }
      }
      for(let i=0;i<5;i++){
        const z=-2.065+i*.564;
        slab(1.365,-.317,z,.155,.251,.524,shadow);
        slab(1.449,-.291,z,.035,.189,.467,iron);
        for(let k=0;k<6;k++)slab(1.47,-.345+k*.024,z,.022,.012,.414,shadow);
        for(const x of [-1,1])slab(1.465,-.258,z+x*.238,.045,.268,.031,steel);
        spar(1.453,-.403,z-.25,z+.25,.021,bronze);
        slab(.724,-.548,z,.71,.085,.527,iron);
        for(let k=-2;k<=2;k++)slab(.724+.122*k,-.599,z,.075,.025,.463,k?steel:bronze);
      }
      // The shroud is open at the stern. Its hot throat sits well
      // inside the rim so the exhaust cannot shine through the casing.
      const nozzle=(z,r)=>Array.from({length:40},(_,i)=>[side*.69+r*Math.cos(TAU*i/40),-.08+r*Math.sin(TAU*i/40),z]);
      const layers=[[-2.90,.546,iron],[-3.22,.541,shadow],[-3.26,.569,steel],[-3.38,.569,iron],[-3.4,.538,steel],[-3.59,.48,shadow],[-3.62,.493,bronze],[-3.665,.49,iron],[-3.665,.404,bronze]];
      for(let i=1;i<layers.length;i++)join(m,nozzle(...layers[i-1]),nozzle(...layers[i]),layers[i][2]);
      recess(m,nozzle(-3.665,.404),nozzle(-3.56,.377),iron);
      recess(m,nozzle(-3.56,.377),nozzle(-3.55,.36),amber,.86);
      recess(m,nozzle(-3.55,.36),nozzle(-3.40,.22),oxide,.44);
      cap(m,nozzle(-3.4,.22),'#ffdfa1',1,[side*.69,0,-3.2]);
      for(let i=0;i<20;i++){
        const a=TAU*i/20,X=r=>.69+r*Math.cos(a),Y=r=>-.08+r*Math.sin(a);
        spar(X(.542),Y(.542),-3.27,-2.93,.029,i%4?iron:bronze);
        tube(m,[side*X(.551),Y(.551),-3.37],[side*X(.482),Y(.482),-3.627],.028,.021,i%5?steel:bronze,6);
        tube(m,[side*X(.385),Y(.385),-3.62],[side*X(.234),Y(.234),-3.41],.013,.008,bronze,5);
      }
      for(const z of [-.23, .94,1.66]){
        const y=z<0?.62:z<1?.553:.45,x=z<0?.72:.78;
        slab(x,y,z,.48,.08,.32,iron);
        for(let i=-3;i<=3;i++)slab(x+i*.058,y+.047,z,.049,.02,.263,z<0?oxide:steel);
      }
      // Two actual swivelling mounts sit on the forward pair of collars.
      for(const [z,y,x] of [[.307,.633,.85],...(bare?[[1.30,.544,.80]]:[]),[2.25,.405,.883]]){
        tube(m,[side*x,y-.089,z],[side*x,y,z],.219,.184,iron,16);
        tube(m,[side*x,y,z],[side*x,y+.019,z],.179,.17,bronze,16);
        if(z<1&&!bare){
          slab(x,y+.059,z,.245,.09,.185,steel);
          for(const dx of [-.064,.064])spar(x+dx,y+.066,z+.08,z+.22,.028,shadow);
        }
      }
    }
    // An armoured saddle closes the gap between the two pressure hulls aft.
    box(m,[0,0,-1.53],[.74,1.064,2.68],iron);
    for(let i=0;i<12;i++)box(m,[0,-.55,-2.67+i*.21],[.58,.067,.162],i%3?steel:shadow);
    const course=(y,w,l,z=-1.69)=>[[-.8,-1],[.8,-1],[1,-.76],[1,.75],[.72,1],[-.72,1],[-1,.75],[-1,-.76]].map(([u,v])=>[u*w,y,z+l*v]);
    const tower=[[.48,.86,.99,iron],[.72,.845,.89,steel],[.76,.736,.84,shadow],[.84,.72,.84,iron],[.866,.78,.88,bronze],[.91,.78,.88,ivory],[.96,.52,.65,iron],[1.01,.52,.65,shadow],[1.164,.601,.71,shadow],[1.176,.65,.76,bronze],[1.224,.65,.76,paint()],[1.254,.55,.647,iron]];
    for(let i=1;i<tower.length;i++){
      const [y,w,l,c]=tower[i],[y0,w0,l0]=tower[i-1];
      const A=course(y0,w0,l0),B=course(y,w,l);
      join(m,A,B,c);
      if(i===tower.length-1)cap(m,B,steel,0,[0,1,-1.69]);
      if(i!==8&&i!==3)continue;
      for(let j=0;j<8;j++){
        const k=(j+1)%8,n=Math.ceil(Math.hypot(...sub(B[j],B[k]))/.105),offset=[0,y0,-1.69];
        const point=(u,t)=>add(offset,scale(sub(add(scale(add(scale(A[j],1-u),scale(A[k],u)),1-t),scale(add(scale(B[j],1-u),scale(B[k],u)),t)),offset),1.006));
        for(let q=0;q<n;q++){
          const a=(q+.09)/n,b=(q+.91)/n;
          quad(m,point(a,.16),point(b,.16),point(b,.84),point(a,.84),shade('#ffc272',.42+random()*.54),.82,[0,y,-1.69]);
          if(i===8)quad(m,point(a,.71),point(b,.71),point(b,.80),point(a,.80),'#ffe2a1',.93,[0,y,-1.69]);
        }
      }
    }
    for(const side of [-1,1]){
      for(let i=0;i<10;i++){
        const z=-2.32+i*.14;
        tube(m,[side*.794,.67,z],[side*.757,.86,z],.021,.017,iron,6);
        tube(m,[side*.738,.89,z],[side*.738,.972,z],.007,.007,bronze,5);
      }
      tube(m,[side*.738,.971,-2.33],[side*.738,.971,-1.04],.009,.009,steel,6);
      for(const dz of [-.24,.24])tube(m,[side*.196,1.24,-1.84+dz],[side*.046,1.59,-1.84],.035,.021,bronze,8);
      for(const [x,z,h] of [[.46,-1.37,1.61],[.30,-1.24,1.46],[.447,-2.08,1.49]]){
        tube(m,[side*x,1.233,z],[side*x,1.347,z],.047,.025,iron,8);
        tube(m,[side*x,1.346,z],[side*x,h,z],.014,.007,titanium,8);
        tube(m,[side*x,h,z],[side*x,h+.024,z],.014,.014,side===1?'#94ddae':'#ff6351',8,.95);
      }
    }
    // The ship's namesake. Brass segments, four tension spokes and a hub.
    for(let i=0;i<48;i++){
      const point=j=>[Math.cos(TAU*j/48)*.389,1.907+Math.sin(TAU*j/48)*.389,-1.84];
      tube(m,point(i),point(i+1),.031,.031,i%4?bronze:iron,8);
      if(i%12===0)tube(m,[0,1.907,-1.84],point(i),.017,.011,steel,8);
      if(i%4===0)box(m,point(i),[.031,.031,.073],amber,.69);
    }
    tube(m,[0,1.907,-1.877],[0,1.907,-1.805],.049,.05,iron,12);
    return m;
  }

  // A passing shadow on the frosted glass, at crew scale.
  function sundialShadow(){
    const m=mesh(),ink='#442c24';
    const ring=(y,r)=>Array.from({length:12},(_,i)=>[.00055*Math.cos(i*TAU/12),y,r*Math.sin(i*TAU/12)]);
    const profile=[[0,.009],[.026,.009],[.032,.008],[.036,.003],[.039,.003],[.041,.004],[.046,.004],[.048,.002],[.0485,0]];
    for(let i=1;i<profile.length;i++)join(m,ring(...profile[i-1]),ring(...profile[i]),ink,.23);
    return m;
  }
  function directorateGunboat(registry){
    const random=grow(hash(registry));
    const m=mesh(),armor='#67756d',paint='#84928b',oxide='#705449',band='#c4b28d';
    const sections=[[-1.85,.24,.23],[-1.72,.47,.32],[-1.52,.56,.38],[-.98,.70,.40],[-.62,.74,.39],
      [-.12,.69,.35],[.67,.56,.28],[1.26,.45,.23],[1.65,.37,.19],[1.98,.21,.15],[2.18,.16,.12]];
    function section(z,w,h){
      return [[-w,.035,z],[-w*.94,h*.54,z],[-w*.70,h*.94,z],[-w*.46,h,z],[w*.46,h,z],
        [w*.70,h*.94,z],[w*.94,h*.54,z],[w,.035,z],[w*.87,-h*.64,z],[w*.59,-h,z],[-w*.59,-h,z],[-w*.87,-h*.64,z]];
    }
    const decks=sections.map(args=>section(...args));
    for(let i=1;i<decks.length;i++){
      const back=decks[i-1],front=decks[i],inside=midway(mean(front),mean(back));
      for(let j=0;j<back.length;j++){
        const k=(j+1)%back.length,col=j===0||j===6?oxide:j>=8?steel:j===3?paint:armor;
        quad(m,back[j],back[k],front[k],front[j],shade(col,1-.028*(i%3)),0,inside);
      }
    }
    cap(m,decks[0],dark,0,[0,0,0]);cap(m,decks.at(-1),titanium,0,[0,0,0]);
    // Each belt of armor follows the actual chine between two bulkheads.
    // Inspection covers, cabin lights and repairs stay flush on the tapered bow.
    for(let i=1;i<decks.length;i++){
      const aft=decks[i-1],fore=decks[i];
      for(const side of [1,-1]){
        const lower=side>0?7:0,upper=side>0?6:1,center=[0,0,(sections[i-1][0]+sections[i][0])*.5];
        const panel=(u,v,offset)=>{
          const rail=(deck,a)=>add(scale(deck[lower],1-a),scale(deck[upper],a));
          return add(add(scale(rail(aft,v),1-u),scale(rail(fore,v),u)),[side*offset,0,0]);
        };
        function plate(u0,u1,v0,v1,offset,finish,em=0){
          quad(m,panel(u0,v0,offset),panel(u1,v0,offset),panel(u1,v1,offset),panel(u0,v1,offset),finish,em,center);
        }
        for(let bay=0;bay<2;bay++){
          const start=.02+bay*.49,end=start+.46;
          plate(start,end,.12,.89,.006,shade(armor,.75+.32*random()));
          if(i>=3&&i<=7){
            plate(start+.06,end-.04,.60,.78,.009,charcoal);
            for(let j=0;j<3;j++){
              const lit=random()>.32,u=start+.075+j*.104;
              plate(u,u+.066,.64,.745,.012,lit?'#c1c6a4':'#424e58',lit?.40:0);
            }
            if(random()<.5)plate(start+.09,end-.10,.27,.34,.011,band);
          }
        }
        if(i===4||i===7){
          const a=panel(.15,.14,.016),b=panel(.85,.14,.016);
          tube(m,a,b,.008,.008,charcoal,6);
          for(const u of [.18,.48,.82]){
            const foot=panel(u,.14,.007);tube(m,foot,add(foot,[side*.018,0,0]),.014,.014,titanium,6);
          }
        }
      }
    }

    for(const side of [-1,1]){
      const x=side*.93;
      tube(m,[side*.30,.02,-.45],[x,-.10,-1.02],.28,.20,oxide,10);
      tube(m,[x,-.11,-1.90],[x,-.09,-.58],.222,.157,armor,16);
      for(const [z,r] of [[-1.82,.223],[-1.59,.214],[-1.27,.199],[-.79,.174]]){
        tube(m,[x,-.103,z-.035],[x,-.103,z+.035],r+.012,r+.014,titanium,16);
      }
      tube(m,[x,-.11,-1.96],[x,-.11,-1.87],.173,.207,charcoal,16);
      tube(m,[x,-.11,-1.969],[x,-.11,-1.962],.136,.146,'#bd7042',16,.42);
      tube(m,[x,-.11,-1.973],[x,-.11,-1.969],.076,.087,'#ffcf8a',16,.90);
      // Pipework runs forward from each drive and disappears under a bolted cover.
      for(const dx of [-.049,.049]){
        tube(m,[x+dx,.088,-1.49],[x+dx,.112,-.90],.017,.017,band,7);
        tube(m,[x+dx,.112,-.90],[side*.57+dx,.17,-.55],.018,.018,titanium,7);
      }
      for(let i=0;i<5;i++)box(m,[side*.37,.393,-1.38+i*.13],[.19,.042,.047],i===2?band:charcoal);
      for(const [z,w,h] of sections.slice(2,-2)){
        const center=[side*w*.78,h*.84,z];
        tube(m,center,[side*w*.56,h*1.01,z],.012,.014,titanium,6);
      }
      for(let i=0;i<5;i++)box(m,[side*.249,.499,-.41+i*.12],[.025,.046,.078],i===1?'#617970':'#b0c3ac',i===1?.08:.33);
      box(m,[side*.28,.28,.68],[.045,.047,.49],band);
      tube(m,[side*.25,-.16,1.25],[side*.12,-.12,1.94],.034,.015,titanium,9);
      box(m,[x,.08,-.72],[.064,.042,.05],side<0?'#d88469':'#a6cab3',.70);
    }
    box(m,[0,.40,-.12],[.52,.24,.83],charcoal);
    box(m,[0,.531,-.15],[.56,.039,.85],armor);
    for(let i=0;i<4;i++)box(m,[(i-1.5)*.105,.466,.303],[.086,.063,.016],ice,.46);
    tube(m,[.08,.51,-.40],[.08,.736,-.44],.032,.019,titanium,9);
    box(m,[.08,.722,-.44],[.31,.032,.056],paint);
    for(let i=0;i<4;i++)box(m,[0,.54,-.12+i*.075],[.31,.022,.036],steel);
    for(const [x,z] of [[.43,.62],[-.43,-.65]]){
      tube(m,[x,.24,z],[x,.312,z],.15,.137,charcoal,16);
      tube(m,[x,.306,z],[x,.317,z],.139,.14,band,16);
    }
    tube(m,[0,-.34,-1.12],[0,-.23,1.25],.10,.048,oxide,10);
    return m;
  }
  // Reference registration uses the existing 0.72-wide aperture as
  // the ruler. All front fixtures stay outside the original dock cut.
  function researchGalleries(m){
    const copper='#b07756',enamel='#c8c4b5',brace='#414a53',glass='#e59c5c';
    const beam=(a,b,r=.007,c=steel)=>tube(m,a,b,r,r,c,8);
    const pipe=(points,r,c)=>points.slice(1).forEach((end,i)=>beam(points[i],end,r,c));
    function face(x,y,z,w,h,c,light=0){
      quad(m,[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],c,light);
    }
    // Pressure modules are drilled into the seam. Their free ends sit on
    // triangular brackets below the gallery, not on the window mullions.
    function service(x,y,z,w){
      const back=z-.45,front=z+.03;
      box(m,[x,y-.012,z-.22],[w,.022,.5],brace);
      box(m,[x,y+.045,z-.075],[w*.62,.09,.164],titanium);
      box(m,[x,y+.04,z+.009],[w*.25,.08,.008],steel);
      box(m,[x,y+.089,z-.071],[w*.649,.011,.17],enamel);
      face(x,y+.04,z+.014,w*.208,.064,brace);
      face(x-.005,y+.069,z+.015,.022,.007,glass,.48);
      face(x+w*.077,y+.04,z+.015,.005,.017,enamel);
      for(const s of [-1,1]){
        const a=x+s*w*.38;
        beam([a,y-.022,z],[a,y-.23,back],.011);
        beam([a,y-.148,z-.019],[a,y-.01,z-.019],.007);
        beam([a,y-.145,z-.019],[a,y-.14,back],.009);
        beam([a,y-.135,z-.019],[x,y-.022,z-.019],.006);
        face(a,y-.015,front+.001,.018,.009,glass,.61);
        for(const u of [.14,.48])beam([x+s*w*u,y,front],[x+s*w*u,y+.039,front],.0026,enamel);
        box(m,[x+s*w*.205,y+.061,z+.011],[.033,.024,.01],brace);
        face(x+s*w*.205,y+.061,z+.017,.024,.017,glass,s>0?.49:.16);
        for(let j=0;j<3;j++)face(x+s*w*.205,y+.017+j*.009,z+.009,.035,.006,dark);
      }
      for(const h of [.014,.037])beam([x-w*.48,y+h,front],[x+w*.48,y+h,front],.0026,enamel);
    }
    service(.57,-.14,1.126,.358);
    // External handwheel on the edge of the intake cabinet.
    box(m,[.56,-.058,1.09],[.076,.095,.102],steel);
    box(m,[.56,-.06,1.143],[.059,.054,.008],brace);
    for(let j=0;j<3;j++)box(m,[.56,-.075+j*.014,1.15],[.047,.005,.006],titanium);
    box(m,[.688,-.096,1.055],[.055,.089,.12],brace);
    beam([.688,-.093,1.115],[.688,-.093,1.137],.019,copper);
    beam([.688,-.093,1.136],[.688,-.093,1.142],.008,enamel);
    service(.986,.044,.852,.379);
    service(-.942,.049,.922,.338);
    service(.618,.293,1.059,.239);
    service(-.887,.278,1.014,.235);
    // Observation rooms spanning the portal. Frames, ventilation,
    // recessed amber panes and darker unoccupied bays are separate.
    box(m,[0,.356,.918],[1.035,.132,.41],brace);
    for(let i=-4;i<=4;i++){
      const x=i*.11;
      box(m,[x,.4,1.097],[.108,.054,.083],i%3?enamel:titanium);
      face(x,.416,1.139,.102,.003,steel);
      face(x+.034,.395,1.14,.012,.016,i%3?steel:brace);
      box(m,[x,.315,1.11],[.105,.027,.068],titanium);
      box(m,[x,.35,1.125],[.107,.041,.012],dark);
      for(let j=0;j<4;j++){
        const lit=(i*11+j*3+46)%7;
        const pane=x+.025*(j-1.5);
        const occupied=i>=-1||lit>3;
        face(pane,.35,1.134,.023,.034,lit&&occupied?glass:'#705745',occupied?.055+lit*.046:.025);
        face(pane,.362,1.135,.022,.008,lit?'#7a563d':dark,.14);
        if(lit>3)face(pane,.358,1.136,.012,.003,'#ffe0a8',.81);
        face(pane,.337,1.136,.021,.006,shade(brace,.76));
        if(lit%4===1)face(pane-.003,.342,1.137,.009,.009,brace);
      }
      if(i%4===1)for(let h=0;h<5;h++)box(m,[x,.384+h*.007,1.142],[.058,.004,.008],dark);
      beam([x-.055,.28,1.149],[x-.055,.436,1.149],.006,titanium);
      beam([x-.055,.436,1.149],[x-.055,.45,.81],.006);
      box(m,[x-.055,.309,1.14],[.018,.024,.034],brace);
      face(x,.306,1.145,.087,.004,steel);
      if(i%2)face(x,.303,1.146,.013,.004,glass,.73);
    }
    // Jacketed heat return and the two pressure accumulators.
    box(m,[0,.278,1.112],[.11,.061,.108],brace);
    for(let i=-2;i<=2;i++)box(m,[i*.018,.278,1.168],[.009,.038,.006],steel);
    for(const side of [-1,1])for(let i=0;i<2;i++){
      const h=.269+i*.014,x=side*(.486+i*.021),z=1.136+i*.006;
      const feed=side*(.56+i*.128),junction=side>0?-.017:.17;
      pipe([[side*.04,h,z],[x,h,z],[x+side*.025,h-.026,z],
        [x+side*.025,.188,z],[feed,.188,z],[feed,junction,z],[feed,junction,1.067],
        [feed,side>0?-.078:.138,1.067]],.0055,copper);
      if(side>0)beam([feed,-.052,1.067],[feed,-.039,1.067],.011,enamel);
      else beam([feed,.141,1.067],[feed,.164,1.067],.017,copper);
      for(const k of [.16,.31,.452])box(m,[side*k,h,z-.022],[.009,.016,.062],steel);
      box(m,[x+side*.025,.21,z-.067],[.012,.019,.154],brace);
    }
    box(m,[-.628,-.146,.857],[.404,.025,.605],steel);
    for(const x of [-.81,-.72,-.63,-.54,-.45]){
      beam([x,-.134,1.15],[x,-.099,1.15],.003);
      beam([x,-.16,1.137],[x,-.30,.604],.01);
      beam([x,-.16,1.137],[x,-.277,1.02],.007);
      beam([x,-.277,1.02],[x,-.20,.736],.01);
    }
    for(const h of [-.10,-.118])beam([-.814,h,1.15],[-.443,h,1.15],.0035,enamel);
    for(const x of [-.56,-.688]){
      beam([x,-.15,1.099],[x,-.34,.72],.014);
      tube(m,[x,-.089,1.067],[x,.111,1.067],.055,.055,enamel,24);
      for(const side of [-1,1]){
        const cap=(h)=>[x,.011+side*(.1+h),1.067];
        tube(m,cap(0),cap(.026),.055,.046,enamel,24);
        tube(m,cap(.026),cap(.043),.046,.017,enamel,24);
        beam(cap(.043),cap(.06),.013,brace);
        beam(cap(-.035),cap(-.02),.059,steel);
        for(let i=-2;i<=2;i++)face(x+.019*i,.011+side*.073,1.127-.003*i*i,.004,.005,enamel);
        beam([x,.011+side*.07,1.04],[x,.011+side*.07,.76],.023);
      }
      box(m,[x,-.035,1.122],[.025,.009,.006],copper);
    }
    // An insulated antenna tower on the ridge, a narrowband dish
    // turned off-axis, and two shorter receivers on the same deck.
    // The deck bears on a socket cut into the ridge and two cross-braced
    // piles. The front-facing camera looks along -Z, with +X to its left.
    service(.592,.69,.49,.434);
    box(m,[.568,.499,.318],[.29,.35,.29],brace);
    for(const x of [.46,.57,.68,.77]){
      beam([x,.24,.435],[x,.693,.435],.016,steel);
      beam([x,.684,.445],[x-.126,.352,.297],.011,titanium);
      box(m,[x,.671,.46],[.05,.022,.064],copper);
    }
    box(m,[.49,.708,.496],[.377,.112,.109],brace);
    for(let i=0;i<8;i++){
      box(m,[.332+i*.045,.719,.552],[.037,.022,.007],i%5?glass:dark,i%5?.35:0);
      face(.332+i*.045,.719,.557,.003,.024,steel);
    }
    box(m,[.49,.752,.496],[.378,.04,.121],titanium);
    for(let i=0;i<5;i++){
      const h=i*.012,r=y=>Math.sqrt(Math.max(0,.0036-y*y));
      tube(m,[.43,.772+h,.466],[.43,.784+h,.466],r(h),r(h+.012),enamel,14);
    }
    for(const [x,h] of [[.772,.173],[.647,.431],[.511,.253]]){
      const node=(i,s)=>[x+s*(.031-.005*i),.69+i*h*.155,.313];
      for(let i=0;i<5;i++)for(const s of [-1,1]){
        beam(node(i,s),node(i+1,s),.0046,titanium);
        beam(node(i,s),node(i+1,-s),.0026,copper);
      }
      const top=.69+h;
      beam(node(5,0),[x,top,.313],.004,titanium);
      box(m,[x,top,.313],[.012,.014,.012],'#ff533e',1.5);
    }
    beam([.776,.69,.34],[.776,.832,.34],.011);
    const rim=a=>[.79+.069*Math.cos(a),.854+.063*Math.sin(a),.359-.019*Math.cos(a)-.027*Math.sin(a)];
    for(let i=0;i<24;i++){
      tri(m,[.776,.831,.33],rim(i*TAU/24),rim((i+1)*TAU/24),enamel,0,[.756,.821,.256]);
      if(i%8===0)beam(rim(i*TAU/24),[.808,.878,.401],.0025);
    }
  }
  // The Pale Reach cut and its strata share a single manifold surface.
  // The four banks of the first loop register with the actual berth sheath.
  // Growing the slope from that rectangle leaves no crescent under the floor.
  function paleReachStone(mouth){
    const m=mesh(),n=128,bands=60,dip=unit([.18,1,.23]),erosion=grow(874);
    const cut=[],steps=n/4;
    for(let j=0;j<4;j++){
      const a=mouth[j],b=mouth[(j+1)%4];
      for(let i=0;i<steps;i++)cut.push(add(a,scale(sub(b,a),i/steps)));
    }
    const clamp=v=>Math.max(0,Math.min(1,v));
    // A Cartesian rear patch avoids the pinched radiating triangles that
    // result from closing every sector on a single point. Its rim shares
    // exactly the same coordinates as the final course of stone.
    // Offset each cell before evaluating the folds. Otherwise flat-lit
    // Canvas triangles reveal a regular grid and radial rows of facets.
    const drift=()=>.62*(erosion()-.5);
    const rear=Array.from({length:steps+1},(_,i)=>Array.from({length:steps+1},(_,j)=>{
      const x=1.12*((i+drift())/steps-.5),y=.95*((j+drift())/steps-.5)-.059;
      const bed=34*y+7*x+Math.sin(6*x);
      return [x,y,-1.304+.32*(x*x+y*y)+.012*Math.sin(bed)+.011*Math.sin(19*x-9*y)+.003*Math.cos(89*x+23*y)];
    }));
    const edge=i=>i<steps?rear[0][i]:i<steps*2?rear[i-steps][steps]:
      i<steps*3?rear[steps][steps*3-i]:rear[steps*4-i][0];
    function section(i,j){
      const q=cut[i];
      // Walking clockwise from the lower left, around the occupied face.
      const a=TAU*(-.375-(i+drift())/n),u=Math.cos(a),v=Math.sin(a),t=(j+drift())/bands;
      const north=v>0,crest=.025*Math.sin(5*a-.3)+.031*Math.sin(9*a)+.012*Math.cos(17*a);
      const footprint=1+crest-.094*(u*v)**2;
      const radius=Math.sin(Math.PI*t);
      const shoulder=1.384*u*footprint,top=(north?.913:1.326)*v*footprint;
      let x=q[0]*Math.max(0,1-2*t)+shoulder*radius;
      let y=q[1]*Math.max(0,1-2*t)+top*radius;
      let z=1.073-.039*t-2.35*Math.sin(t*Math.PI*.5)**2;
      // Eroded beds dip across the frame. The coarser folds shape the
      // skyline, the smaller cuts describe ledges under the sunlit ridge.
      const bed=y+.16*x+.22*z+.057*Math.sin(5*x-3*z)+.022*Math.cos(13*z+3*x);
      const fold=.039*Math.cos(18*bed)+.023*Math.sin(16*x-7*z+9*y)
          +.024*Math.sin(12*z+9*y-7*x)-.039*Math.max(0,Math.cos(46*bed))**4;
      const weather=.012*Math.sin(69*x+92*z-57*y)+.008*Math.cos(109*y-61*z+5*a);
      const relief=(.65*fold+.47*weather)*clamp((bands-j)*.064)*clamp((j-1)*.36);
      x+=u*relief*radius;y+=v*relief*radius;
      z+=relief*Math.cos(t*Math.PI);
      if(j>41){
        const p=(j-41)/8;
        return add(scale([x,y,z],1-p),scale(edge(i),p));
      }
      // Chisel a level bed behind the occupied modules. Keep all the
      // exposed faces clear, including the small inhabited side balconies.
      if(t<.5){
        const apron=Math.max(Math.abs(x)-.52,Math.abs(y-.14)-.30);
        z=Math.min(z,1.054+Math.max(0,apron)*.6);
        if(x<-.66&&Math.abs(y-.08)<.12)z=Math.min(z,.731+Math.abs(x+.83)*.68);
        if(x>.65&&Math.abs(y-.08)<.12)z=Math.min(z,.91+Math.abs(x-.77)*.45);
        if(x>.17&&y>.49){
          const bench=.672+.29*clamp((.45-x)/.29)-.18*clamp((z-.4)/.39);
          y=Math.min(y,bench+.008*Math.sin(23*x+44*z));
        }
      }
      return [x,y,z];
    }
    // Direct winding preserves the underside of each ledge. Correcting
    // against the asteroid centre would turn the overhangs inside out.
    function ledge(a,b,c,d){
      const ac=sub(c,a),bd=sub(d,b);
      if(dot(ac,ac)<dot(bd,bd))quad(m,a,b,c,d,'#b1ada6');
      else quad(m,b,c,d,a,'#b1ada6');
    }
    let prev=cut;
    for(let j=1;j<=49;j++){
      const next=cut.map((_,i)=>section(i,j));
      for(let i=0;i<n;i++){
        const k=(i+1)%n;
        ledge(prev[i],prev[k],next[k],next[i]);
      }
      prev=next;
    }
    for(let i=0;i<steps;i++)for(let j=0;j<steps;j++)
      ledge(rear[i][j],rear[i][j+1],rear[i+1][j+1],rear[i+1][j]);
    const normals=new Map(),keys=[];
    for(let i=0;i<m.p.length;i+=3){
      const key=m.p.slice(i,i+3).join(',');keys.push(key);
      normals.set(key,add(normals.get(key)||[0,0,0],m.n.slice(i,i+3)));
    }
    for(let i=0;i<keys.length;i++){
      const j=i*3,[x,y,z]=m.p.slice(j,j+3),plate=m.n.slice(j,j+3);
      const normal=unit(normals.get(keys[i]));
      // Canvas culls on the first corner of each plate.
      const N=i%3?unit(add(normal,scale(plate,.18))):plate;
      const bed=dot([x,y,z],dip)+.054*Math.sin(5*x-3*z)+.021*Math.cos(13*z+3*x);
      const fissure=Math.max(0,Math.sin(83*bed+Math.sin(31*x+9*y)))**4;
      const grain=Math.cos(114*x+67*y-31*z)*Math.sin(73*z-27*y+22*x);
      const recess=z>.72?clamp((.77-Math.abs(x))*5)*clamp((.46-Math.abs(y-.06))*7):0;
      const tone=(.87+.08*Math.sin(35*bed)+.105*grain-.18*fissure)*(1-.13*recess)
        *(.79+.21*clamp(dot(plate,normal)));
      for(let k=0;k<3;k++){m.n[j+k]=N[k];m.c[j+k]=Math.min(1,m.c[j+k]*tone)}
    }
    m.materialScale=7.2;
    m.rockStrata={plane:dip,depth:2,axes:[1,1,1],phase:.64};
    return m;
  }
  function researchLab(rock,mine=false){
    const mouth=[[-.36,-.19,1.16],[-.36,.22,1.16],[.36,.22,1.16],[.36,-.19,1.16]];
    if(!mine)return rock?paleReachStone(mouth):paleReachWorks(mouth);
    // Bellwether has 36 bolt stations around the cut. Match the rim of the
    // loading frame exactly. The research berth has a different opening.
    let m=mesh();const rand=grow(mine?617:874),rings=[],n=mine?36:18;
    for(const [z,r] of [[-1.42,.31],[-1.03,.88],[-.46,1.15],[.24,1.02],[.82,.79],[1.08,.48]]){
      const ring=[];for(let i=0;i<n;i++){
        const a=TAU*i/n,w=r*(.84+rand()*.28);
        ring.push([Math.cos(a)*w*1.16,Math.sin(a)*w*.85,z+(rand()-.5)*.16]);
      }rings.push(ring);
    }
    function split(a,b){
      const v=midway(a,b),n=unit([v[0],v[1],v[2]*.66]);
      // Preserve the shared front and rear rims which attach to the cut faces.
      if((a[2]>.88&&b[2]>.88)||(a[2]<-1.3&&b[2]<-1.3))return v;
      return add(v,scale(n,.023+.041*Math.sin(11*v[0]-5*v[1])*Math.cos(8*v[2]+3*v[1])));
    }
    // The weighhouse looks along the shoulder of the seam. Split long
    // edges here only, using the same decision and relief from both faces.
    // Keep a coarser mesh elsewhere and leave the cut around the lock alone.
    function outcrop(a,b,c,pass=0){
      const edge=[a,b,c],ring=[];
      if(pass<2)for(let i=0;i<3;i++){
        const u=edge[i],v=edge[(i+1)%3],q=midway(u,v),[x,y,z]=q;
        ring.push(u);
        if(x<.68||y<-.17||y>.6||z<-.21||z>.92||Math.hypot(...sub(u,v))<.033)continue;
        const vein=7*Math.sin(13*y+4*x)+43*y+25*z;
        const d=(.007*Math.sin(vein)+.005*Math.sin(73*z-91*x+55*y))/(pass+1);
        ring.push(add(q,scale(unit([x,y,z*.46]),d)));
      }
      if(ring.length<=3){tri(m,a,b,c,'#75686b',0,[0,0,0]);return}
      if(ring.length===6){
        for(let i=0;i<6;i+=2)outcrop(ring[i],ring[i+1],ring[(i+5)%6],pass+1);
        outcrop(ring[1],ring[3],ring[5],pass+1);
        return;
      }
      const center=mean(edge);
      for(let i=0;i<ring.length;i++)outcrop(ring[i],ring[(i+1)%ring.length],center,pass+1);
    }
    function basalt(a,b,c,depth=0){
      if(mine&&depth===1){
        // Vertices on shared edges are a function of the midpoint alone.
        // Relief decays into the saw cut so no point crosses the shaft.
        const ridge=(u,v)=>{
          const q=midway(u,v),[x,y,z]=q;
          if(z< -1.30||z>1.0)return q;
          const d=.013*Math.sin(37*x-23*z+5*Math.cos(y*27))+.012*Math.sin(y*59+14*z);
          return add(q,scale(unit([x,y,z*.5]),d));
        };
        const ab=ridge(a,b),bc=ridge(b,c),ca=ridge(c,a);
        for(const f of [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]])outcrop(...f);
        return;
      }
      const ab=split(a,b),bc=split(b,c),ca=split(c,a);
      for(const f of [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]]){
        basalt(...f,1);
      }
    }
    for(let k=1;k<rings.length;k++)for(let i=0;i<n;i++){
      const j=(i+1)%n;
      basalt(rings[k-1][i],rings[k][i],rings[k][j]);basalt(rings[k-1][i],rings[k][j],rings[k-1][j]);
    }
    const normals=new Map(),keys=[];
    for(let i=0;i<m.p.length;i+=3){
      const key=m.p.slice(i,i+3).join(',');keys.push(key);normals.set(key,add(normals.get(key)||[0,0,0],m.n.slice(i,i+3)));
    }
    for(let i=0;i<keys.length;i++){
      // Canvas culls and lights a triangle by the stored normal of its first
      // corner. That one stays true to the plate; the other two are smoothed.
      const j=i*3,[x,y,z]=m.p.slice(j,j+3),n=i%3?unit(add(unit(normals.get(keys[i])),scale(m.n.slice(j,j+3),.34))):m.n.slice(j,j+3);
      let band=.82+.13*Math.sin(14*y+3*z+Math.sin(x*7))+.05*Math.sin(11*z-8*x);
      if(mine){
        const bedding=33*y+12*x+8*z+2*Math.sin(x*6+3*z);
        const oxide=Math.max(0,Math.cos(bedding))**5;
        band*=.92+.14*Math.sin(bedding*2)+.14*Math.sin(y*111+24*x);
        m.c[j]+=.24*oxide;m.c[j+1]+=.08*oxide;
      }
      for(let k=0;k<3;k++){m.n[j+k]=n[k];m.c[j+k]*=band;}
    }
    cap(m,rings[0],steel,0,[0,0,0]);
    for(let i=0;i<n;i++){
      const a=TAU*i/n,b=TAU*(i+1)/n,inner=t=>[Math.cos(t)*.41,Math.sin(t)*.26,1.10];
      quad(m,rings.at(-1)[i],rings.at(-1)[(i+1)%n],inner(b),inner(a),steel,0,[0,0,0]);
    }
    if(mine){
      m.bellRock=true;m.materialScale=2.55;
      // The fracture shader also cuts and scales loose asteroids. Keep its
      // cutting plane beyond the mine so only the coloured beds apply.
      m.rockStrata={plane:unit([.63,1.81,.48]),depth:2,axes:[1,1,1],phase:.27};
    }
    return m;
  }
  function paleReachWorks(mouth){
    const copper='#b07756',m=mesh(),back=mouth.map(([x,y])=>[x*.88,y*.91,.48]);
    join(m,mouth,back,dark);cap(m,back,charcoal,0,[0,0,1.5]);
    // That sheath faces the surrounding rock. Line the berth with plates wound
    // toward the open bay: the Canvas renderer culls by these normals, WebGL
    // draws both sides.
    const bay=[0,0,.82],room=mouth.map(([x,y,z])=>[x*.985,y*.985,z]),end=back.map(([x,y])=>[x*.985,y*.985,.485]);
    for(let i=0;i<4;i++){
      const j=(i+1)%4,beyond=add(bay,scale(sub(midway(room[i],end[j]),bay),2));
      quad(m,room[i],room[j],end[j],end[i],dark,0,beyond);quad(m,mouth[i],mouth[j],room[j],room[i],dark,0,bay);
    }
    cap(m,end,charcoal,0,[0,0,0]);
    // The shutter leaves retract just behind these reinforced jambs.
    // Their lamp recesses and steel footings never narrow the flight path.
    for(const x of [-.36,.36]){
      box(m,[x,0,1.145],[.055,.414,.088],charcoal);
      box(m,[x,-.190,1.156],[.064,.043,.101],steel);
      for(let k=0;k<4;k++){
        const y=-.14+k*.096;
        box(m,[x,y,1.159],[.055,.093,.078],k===2?'#929ea3':titanium);
        box(m,[x,y,1.201],[.033,.04,.011],dark);
        box(m,[x,y,1.207],[.024,.031,.005],'#77d8fd',.72);
        for(const side of [-1,1])for(const h of [-.036,.036])
          box(m,[x+.019*side,y+h,1.2],[.004,.004,.006],steel);
      }
    }
    box(m,[0,.23,1.137],[.76,.06,.12],charcoal);
    for(let k=-2;k<=2;k++){
      box(m,[k*.149,.229,1.2],[.144,.053,.019],k%2?steel:'#6a767c');
      box(m,[k*.149,.209,1.211],[.127,.006,.006],dark);
      for(const side of [-1,1])box(m,[k*.149+.06*side,.245,1.21],[.005,.005,.004],titanium);
    }
    box(m,[0,-.201,1.14],[.67,.021,.058],steel);
    for(let k=-3;k<=3;k++)box(m,[k*.085,-.195,1.17],[.081,.009,.007],k%2?steel:'#7a8686');
    for(let i=0;i<4;i++)for(const sign of [-1,1]){
      const z=1.09-i*.145,x=sign*(.342-i*.007);
      box(m,[x,0,z],[.018,.34,.023],steel);
      box(m,[x-sign*.012,-.12,z],[.012,.022,.04],amber,.60);
      box(m,[x-sign*.008,.149,z],[.018,.016,.035],ice,.43);
      box(m,[sign*.265,-.181+i*.003,z-.03],[.022,.008,.063],'#e5c48c',.34);
    }
    // Inner pressure wall, seen at the end of the docking slide. Keep
    // the catwalk and cable trays aft of the deepest transport stop.
    for(const side of [-1,1]){
      for(let i=0;i<3;i++){
        const x=side*(.052+i*.104);
        box(m,[x,.004,.49],[.102,.324,.007],i===1?'#3d4852':'#303e4b');
        for(let j=0;j<4;j++){
          const y=.083-j*.059;
          box(m,[x,y,.495],[.092,.054,.006],j===2?'#475159':'#26323c');
          box(m,[x,y+.017,.499],[.064,.004,.003],steel);
        }
        for(let k=-2;k<=2;k++){
          const u=x+k*.018;
          box(m,[u,.134,.497],[.016,.022,.008],dark);
          box(m,[u,.134,.502],[.013,.017,.003],k===1&&i!==1?'#4d626c':amber,k===1&&i!==1?.12:.52);
        }
        box(m,[x,.154,.507],[.104,.007,.024],titanium);
        box(m,[x,.113,.511],[.104,.009,.043],steel);
        box(m,[x,.126,.531],[.104,.002,.002],copper);
        for(const k of [-1,0,1])box(m,[x+k*.034,.12,.531],[.002,.016,.002],steel);
      }
      for(const x of [.01,.107,.211,.296]){
        box(m,[side*x,-.024,.501],[.009,.27,.012],steel);
        box(m,[side*x,-.024,.509],[.003,.269,.004],titanium);
      }
      for(let i=0;i<6;i++){
        const x=side*(.034+i*.044);
        box(m,[x,-.122,.503],[.043,.019,.012],dark);
        box(m,[x,-.122,.51],[.033,.005,.003],ice,.69);
      }
      for(let k=0;k<3;k++){
        const x=side*(.247+.011*k);
        tube(m,[x,-.123,.508],[x,.108,.508],.004,.004,k===2?steel:copper,7);
        for(const y of [-.08,.017,.085])box(m,[x,y,.51],[.011,.007,.013],titanium);
      }
      for(const h of [-1,1])for(let i=0;i<3;i++){
        const y=.053*i-.043;
        box(m,[side*.181+h*.012,y,.502],[.023,.008,.006],dark);
        box(m,[side*.181+h*.012,y,.506],[.019,.004,.002],i===1?amber:ice,.55);
      }
    }
    researchGalleries(m);
    return m;
  }
  // Each truss and its receiver are built in the hub frame, even when
  // detached. The gallery and the wreck therefore see the same rigging.
  function beckfordCollectorBoom(m,k){
    const angle=k*TAU/3+.4,pt=(r,y,s=0)=>radial(angle,r,y,s),wear=grow(8123+k*173);
    const iron='#41434a',bronze='#ad7047',rail='#b8a389',alloy='#968f82',insulator='#252931';
    const beam=(a,b,r,color,t=r)=>tube(m,a,b,r,t,color,4,0,Math.PI/4);
    // Both ends of a stay are buried in their supports. Omit their
    // end caps, which cost as much as a third of the fine wire geometry.
    const stay=(a,b,r,t,color)=>{
      const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.85?[1,0,0]:[0,1,0])),v=cross(axis,u);
      const sides=[u,add(scale(u,-.5),scale(v,.866)),add(scale(u,-.5),scale(v,-.866))];
      join(m,sides.map(d=>add(a,scale(d,r))),sides.map(d=>add(b,scale(d,t))),color);
    };
    const high=x=>.126+.16*(x-.4),low=x=>-.23+.635*(x-.4);
    // The walk runs over the two return lines. Both chords of the Warren
    // truss pass through the saddles at radius .40, not just up to the skin.
    beam(pt(.35,high(.35)),pt(1.14,high(1.14)),.052,iron,.038);
    beam(pt(.35,low(.35)),pt(1.09,low(1.09)),.033,iron,.019);
    for(const d of [-1,1]){
      const walk=x=>pt(x,high(x)+.027,d*.038),pipe=x=>pt(x,high(x)-.003,d*.046);
      const edge=x=>pt(x,high(x)+.061,d*.039);
      beam(walk(.39),walk(1.12),.011,alloy);
      tube(m,pipe(.36),pipe(1.115),.014,.012,bronze,8);
      tube(m,edge(.415),edge(1.095),.0024,.0024,rail,4);
      for(let i=0;i<=7;i++){
        const x=.454+i*.09;
        stay(walk(x),edge(x),.0026,.0026,shade(rail,.82+wear()*.3));
        if(i%2===0)tube(m,pipe(x-.007),pipe(x+.007),.017,.017,i===0?alloy:iron,6);
      }
      const node=j=>{
        const x=.445+j*.078;
        return j%2?pt(x,high(x)-.021,d*.026):pt(x,low(x),d*.014);
      };
      for(let i=0;i<8;i++)beam(node(i),node(i+1),.011,shade(alloy,.57+wear()*.35),.008);
      beam(pt(.405,low(.405)+.011,d*.023),pt(1.055,low(1.055)+.011,d*.013),.005,rail);
    }
    const marker=.724;
    tube(m,pt(marker,high(marker)+.061,.039),pt(marker,high(marker)+.078,.039),.004,.004,iron,4);
    tube(m,pt(marker,high(marker)+.078,.039),pt(marker,high(marker)+.09,.039),.006,.005,amber,5,1.1);
    // Turned bearing, insulating washers and a lamp under the forward cap.
    const axis=x=>pt(x,.25);
    for(const [x,y,a,b,c,n,e] of [
      [1.045,1.1,.044,.061,alloy,10],[1.095,1.147,.067,.067,iron,12],
      [1.143,1.162,.072,.063,rail,12],[1.16,1.198,.058,.044,insulator,10],
      [1.195,1.33,.038,.031,steel,10],[1.199,1.214,.045,.045,bronze,10],
      [1.263,1.273,.039,.039,iron,10],[1.32,1.345,.037,.034,bronze,10],
      [1.343,1.349,.035,.033,insulator,10],[1.348,1.354,.029,.027,'#ffbd60',12,.78]
    ])tube(m,axis(x),axis(y),a,b,c,n,e);
    // A rolled, chamfered annulus, open through to space. The two tension
    // wires cross the radial stays on the same shallow cone as the screens.
    const rim=(t,r,x=1.144+.145*r)=>pt(x,.25+Math.cos(t)*r,Math.sin(t)*r);
    const section=t=>[[1.16,.271],[1.16,.286],[1.168,.294],[1.194,.294],[1.201,.287],[1.201,.271]].map(([x,r])=>rim(t,r,x));
    const finish=[iron,alloy,'#817665',titanium,'#a79581',iron];
    for(let i=0;i<40;i++){
      const a=i*TAU/40,b=(i+1)*TAU/40,A=section(a),B=section(b),inside=midway(mean(A),mean(B));
      for(let j=0;j<A.length;j++){
        const next=(j+1)%A.length;
        quad(m,A[j],A[next],B[next],B[j],shade(finish[j],.75+.42*wear()),0,inside);
      }
      // The dark front gasket is split into replaceable lengths between
      // the rim clamps. A pale lip catches the light on either side.
      const lip=(t,r)=>rim(t,r,1.202);
      quad(m,lip(a+.009,.276),lip(a+.009,.282),lip(b-.009,.282),lip(b-.009,.276),
        i%4===k?iron:insulator,0,inside);
      for(const r of [.115,.227]){
        const band=[rim(a,r-.0015),rim(a,r+.0015),rim(b,r+.0015),rim(b,r-.0015)];
        quad(m,...band,rail);quad(m,band[0],band[3],band[2],band[1],bronze);
      }
      if(i%2)continue;
      stay(rim(a,.048),rim(a,.275),.0019,.0014,alloy);
      if(i%4===0){
        const p=rim(a,.282),q=rim(a,.301);
        beam(p,q,.019,i%8?bronze:alloy);
        if(!(i%8))tube(m,q,rim(a,.309),.009,.009,amber,5,.88);
      }
    }
    // Each collector screen is a fan of real filaments. Gaps transmit
    // starlight and preserve a clear path between adjacent panels for fire.
    for(const i of [2,5,8,12,18]){
      for(let j=1;j<8;j++){
        const t=(i+j/8)*TAU/20;
        stay(rim(t,.055),rim(t,.274),.0008,.0029,
          shade(i%2?alloy:bronze,.67+wear()*.45));
      }
    }
  }
  // Beckford's working drum and the detached wreck share these exact faces.
  // A model unit is 83 m × .82. +Z is the signal cabin, −Z the live berth.
  function beckfordPressureDrum(m){
    const shell='#68747a',plate='#8c918f',seam='#242c32',iron='#3d464d',cream='#c9bba2';
    const copper='#b2764e',brass='#d7a059',bronze='#836046',glass='#ffaf4d';
    const sectors=32,step=TAU/sectors,origin=[0,0,0];
    // Turn the hull in one piece. Shoulders, recessed belts, outboard faces
    // of the walkways and the lip of the roof replace stacks of solid discs.
    const profile=[
      [-.48,.389],[-.472,.427,iron],[-.438,.427,seam],[-.43,.438,plate],
      [-.417,.438,iron],[-.415,.412,bronze],[-.225,.412,shell],
      [-.221,.437,iron],[-.196,.437,seam],[-.19,.415,plate],
      [-.071,.415,iron],[-.064,.427,bronze],[-.052,.427,iron],[-.048,.411,seam],
      [.083,.411,shell],[.089,.443,iron],[.111,.443,bronze],[.115,.409,seam],
      [.226,.409,shell],[.240,.453,iron],[.385,.453,iron],[.405,.464,seam],
      [.425,.464,plate],[.444,.439,cream],[.444,.358,shell],[.466,.354,iron],
      [.478,.336,plate]
    ];
    const rim=([h,r])=>Array.from({length:sectors},(_,i)=>radial(i*step,r,h));
    let last=rim(profile[0]);cap(m,last,iron,0,origin);
    for(const row of profile.slice(1)){
      const next=rim(row);
      if(row[0]===last[0][1]){
        // The flat roof walk has no axial separation to establish winding.
        for(let i=0;i<sectors;i++){
          const j=(i+1)%sectors;
          quad(m,last[i],last[j],next[j],next[i],row[2],0,origin);
        }
      }else join(m,last,next,row[2]);
      last=next;
    }
    cap(m,last,shell,0,origin);
    // Flat plates use the chords of the hull. Even the outer rows of rivets
    // sit on the skin rather than projecting onto an imaginary perfect circle.
    const skin=(i,r,h,t)=>V.mix(radial(i*step,r,h),radial((i+1)*step,r,h),t);
    function rail(a,b,r,tone=bronze){
      // Thin stays meet another member at both ends. Three continuous
      // sides suffice even in the silhouette, without hidden end caps.
      const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.8?[1,0,0]:[0,1,0])),v=cross(axis,u);
      const sides=[scale(u,r),add(scale(u,-.5*r),scale(v,.866*r)),sub(scale(u,-.5*r),scale(v,.866*r))];
      join(m,sides.map(d=>add(a,d)),sides.map(d=>add(b,d)),tone);
    }
    for(let i=0;i<sectors;i++){
      const bay=(r,h,H,col,a=.03,b=.97,e=0,shear=0)=>{
        quad(m,skin(i,r,h,a),skin(i,r,h,b),skin(i,r,H,b+shear),skin(i,r,H,a+shear),col,e,[0,h,0]);
      };
      const pale=[1,2,3,4,11,12,13,17,18,21,26,27,28].includes(i);
      const cool=shade(plate,.76+.18*Math.sin(7.58*i));
      bay(.414,-.404,-.236,cool);
      bay(.417,-.183,-.077,[6,7,18,23,29].includes(i)?cream:cool);
      bay(.413,-.041,.077,cool);
      bay(.411,.126,.222,shade(cool,.79));
      bay(.455,.247,.38,pale?cream:cool);
      if(pale)bay(.455,.381,.401,plate);
      // Lit panes behind the two long gallery sills. Several rooms are dark.
      for(const [r,y] of [[.456,.316],[.414,.026]]){
        if(y>.1?pale||i===10:i%10<2||i===16||i===17||i===24)continue;
        bay(r,y-.025,y+.023,seam,.005,.995);
        bay(r+.001,y-.025,y-.021,bronze,.005,.995);
        for(let k=0;k<3;k++){
          const a=.052+k*.318,v=(i*5+k*13+(y>.1?7:0))%11;
          bay(r+.002,y-.012,y+.012,v<2?'#76563c':v===2?'#96b6c2':v%3?'#ef9d39':'#f8c777',a,a+.246,v<2?0:.064+.026*v);
        }
      }
      for(const [r,h] of [[.429,-.470],[.439,-.219]]){
        if(h>-.3&&i%5!==0&&i!==8&&i!==9)continue;
        for(let j=0;j<3;j++)bay(r,h,h+(h<-.3?.030:.020),'#af8037',j/3,j/3+.15,0,.16);
      }
      for(const [r,h] of [[.457,.37],[.457,.258],[.419,-.089],[.416,-.391]])
        bay(r,h,h+.007,i%3?iron:bronze,.075,.157);
      if([1,5,11,14,19,28].includes(i)){
        bay(.416,-.312,-.255,seam,.19,.81);
        bay(.418,-.304,-.263,bronze,.27,.73);
        bay(.42,-.297,-.270,glass,.34,.66,.75);
      }
    }
    // Perimeter handrails and a service ladder linking the lab and its airlock.
    for(const [r,y] of [[.39,.444],[.437,.112]]){
      for(let i=0;i<sectors;i++){
        const a=i*step,b=a+step;
        if(y<.2&&Math.cos(3*(a+.5*step-.4))>.75)continue;
        rail(radial(a,r,y),radial(a,r,y+.039),.0026,brass);
        rail(radial(a,r,y+.038),radial(b,r,y+.038),.0027,brass);
      }
    }
    for(const [a,r,h,H] of [[2.012,.469,.235,.449],[2.27,.44,-.445,-.186],[4.82,.47,.24,.45]]){
      for(const s of [-1,1])rail(radial(a,r,h,s*.014),radial(a,r,H,s*.014),.0034,bronze);
      for(let y=h+.018;y<H;y+=.027)rail(radial(a,r,y,-.014),radial(a,r,y,.014),.0024,brass);
      for(const y of [h,H])rail(radial(a,y>.44?.345:r-.043,y),radial(a,r,y),.007,iron);
    }
    for(let k=0;k<3;k++){
      const a=.4+k*TAU/3;
      for(const [h,w] of [[.126,.19],[-.23,.135]]){
        // The aft lower foot bears on the collar as well as the drum.
        // Extend its saddle past the flange so the beam clears the lip.
        const lift=k===2&&h<0?.052:0;
        box(m,radial(a,.402+lift/2,h),[.114+lift,w*.74,w],iron,0,-a);
        box(m,radial(a,.452+lift,h),[.02,w*.65,w*.89],plate,0,-a);
        for(const s of [-1,1])
          box(m,radial(a,.463+lift,h,s*w*.39),[.011,w*.65,.011],bronze,0,-a);
      }
    }
    // Clamped, swept pipe lengths share a joint at every bend. Their ends
    // terminate in machinery or turn back into the pressure wall.
    function run(points,r,tone=copper){
      let across;
      const rings=points.map((p,i)=>{
        const axis=unit(sub(points[Math.min(i+1,points.length-1)],points[Math.max(i-1,0)]));
        // Parallel transport keeps the six sides from twisting at elbows.
        across=across?unit(sub(across,scale(axis,dot(across,axis)))):unit(cross(axis,Math.abs(axis[1])<.81?[0,1,0]:[0,0,1]));
        const v=cross(axis,across);
        return Array.from({length:6},(_,k)=>add(p,add(scale(across,r*Math.cos(TAU*k/6)),scale(v,r*Math.sin(TAU*k/6)))));
      });
      for(let i=1;i<rings.length;i++){
        join(m,rings[i-1],rings[i],tone);
        if(i%3===0){
          const a=points[i-1],b=points[i];
          const band=t=>rings[i-1].map(p=>add(V.mix(a,b,t),scale(sub(p,a),1.25)));
          join(m,band(.34),band(.46),brass);
        }
      }
    }
    function vessel(x,z,h,H,r){
      const rows=[[h,r*.46],[h+r*.24,r*.93],[h+r*.4,r],[H-r*.4,r],[H-r*.16,.92*r],[H,r*.48]];
      const rim=([y,r])=>Array.from({length:9},(_,i)=>add([x,0,z],radial(i*TAU/9,r,y)));
      const center=[x,(h+H)/2,z];
      let prev=rim(rows[0]);cap(m,prev,bronze,0,center);
      for(const [i,row] of rows.slice(1).entries()){
        const next=rim(row);join(m,prev,next,i%2?bronze:copper);prev=next;
      }
      cap(m,prev,brass,0,center);
      for(const y of [h+.29*(H-h),h+.72*(H-h)])join(m,rim([y,r*1.05]),rim([y+r*.105,r*1.05]),iron);
    }
    for(const side of [-1,1]){
      const x=side*.464;
      vessel(x,0,-.303,.135,.087);
      run([[x,.11,0],[x,.155,0],[x*.95,.169,0],[x*.84,.169,0]],.022);
      run([[x,-.283,0],[x,-.358,0],[x*.96,-.374,0],[x*.84,-.374,0]],.015);
      // The original carriage sockets stay bare at exactly y=.50.
      const a=side*.18,b=side>0?.10:-.12;
      tube(m,[a,.476,b],[a,.49,b],.088,.079,iron,12);
      tube(m,[a,.49,b],[a,.50,b],.075,.07,plate,12);
    }
    for(const angle of [1.87,2.065]){
      const [x,,z]=radial(angle,.446,0);
      vessel(x,z,-.193,-.069,.036);
      for(const h of [-.166,-.098])box(m,radial(angle,.417,h),[.047,.016,.052],bronze,0,-angle);
      run([[x,-.078,z],[x,-.043,z],radial(angle-.034,.45,-.032),radial(angle-.24,.449,-.032),radial(angle-.28,.4,-.032)],.008);
    }
    for(const a of [2.365,2.443,5.72,5.80]){
      run([radial(a,.325,.46),radial(a,.325,.484),radial(a,.345,.507),radial(a,.413,.507),radial(a,.454,.484),radial(a,.482,.451),radial(a,.482,.235),radial(a,.441,.197),radial(a,.38,.197)],.012);
    }
    for(const t of [0,.022]){
      run([[-.248-t,-.414,.29],[-.248-t,-.414,.38],[-.248-t,-.393,.40],[-.248-t,-.236,.40],
        [-.225-t,-.216,.40],[-.150+t,-.216,.40],[-.136+t,-.234,.40],[-.136+t,-.26,.40]],.007);
    }
    // The lower signal cabin is the landmark on the opposite side to the
    // live docking approach. Recessed amber lamps sit behind protective grids.
    const cabin=(z,w,h)=>[[-w+.023,-h],[w-.023,-h],[w,-h+.023],[w,h-.023],[w-.023,h],[-w+.023,h],[-w,h-.023],[-w,-h+.023]]
      .map(([x,y])=>[x,y-.361,z]);
    const shoulder=cabin(.29,.231,.116),lip=cabin(.542,.231,.116),face=cabin(.559,.215,.109);
    join(m,shoulder,lip,shell);join(m,lip,face,bronze);
    cap(m,shoulder,iron,0,[0,-.36,.40]);cap(m,face,iron,0,[0,-.36,.40]);
    const panel=(x,y,z,w,h,col,e=0)=>quad(m,[x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z],col,e,[0,y,.40]);
    for(const x of [-.14,0,.14]){
      panel(x,-.361,.561,.062,.098,shell);
      panel(x,-.342,.564,.050,.045,seam);
      panel(x,-.342,.565,.043,.037,bronze);
      panel(x,-.342,.567,.037,.032,iron);
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
        panel(x+i*.022,-.342+j*.018,.569,.009,.0076,glass,i||j?.22+.04*(i+j):.68);
      panel(x,-.420,.564,.041,.021,iron);
      for(let i=0;i<4;i++)panel(x,-.434+i*.009,.565,.027,.002,seam);
      box(m,[x,-.237,.463],[.119,.018,.13],plate);
    }
    for(const x of [-.210,-.07,.07,.210]){
      box(m,[x,-.36,.562],[.011,.196,.016],iron);
      for(const y of [-.445,-.282])panel(x,y,.571,.0036,.0036,brass);
    }
    for(const s of [-1,1]){
      box(m,[s*.232,-.366,.451],[.012,.145,.121],iron);
      box(m,[s*.239,-.366,.451],[.006,.131,.102],plate);
      for(const z of [.416,.486])box(m,[s*.244,-.366,z],[.008,.022,.010],bronze);
    }
    // The live gallery is a separate game object. Brace its access tube
    // behind the pressure wall, never inside the mouth or shutter path.
    const deck=-.28/.82;
    tube(m,[0,deck,-.365],[0,deck,-.468],.136,.125,iron,16);
    tube(m,[0,deck,-.465],[0,deck,-.485],.134,.134,bronze,16);
    for(let i=0;i<12;i++){
      const x=.12*Math.cos(i*TAU/12),h=deck+.12*Math.sin(i*TAU/12);
      tube(m,[x,h,-.484],[x,h,-.495],.011,.010,i%3?plate:glass,4,i%3?0:.57);
    }
    // Paired heat exchangers and liquid loops on the roof. The two banks run
    // across X so that a gun carriage can still seat on either side of them.
    for(const side of [-1,1]){
      const x=-side*.124,z=side*.134;
      box(m,[x,.519,z],[.196,.083,.155],iron);
      for(let i=0;i<10;i++){
        const u=x-.095+i*.021;
        const v=[[u,.485,z-.087],[u,.577,z-.087],[u,.577,z+.087],[u,.485,z+.087]];
        quad(m,...v,seam);quad(m,...v.reverse(),shell);
        quad(m,[u-.002,.578,z-.086],[u+.002,.578,z-.086],[u+.002,.578,z+.086],[u-.002,.578,z+.086],plate,0,[x,.51,z]);
        quad(m,[u-.002,.577,z+.087*side],[u+.002,.577,z+.087*side],[u+.002,.486,z+.087*side],[u-.002,.486,z+.087*side],plate,0,[x,.51,z]);
      }
      run([[x-.076,.513,z],[x-.076,.513,z*1.78],[x-.048,.518,z*1.94],[x+.084,.518,z*1.94],[x+.096,.505,z*1.94],[x+.096,.461,z*1.94]],.010);
      vessel(side*.28,-side*.043,.47,.62,.042);
    }
    for(const [x,z,H] of [[-.32,.19,.718],[.32,.19,.718],[.087,-.306,.641]]){
      const at=(y,s=0)=>[x+s,y,z];
      tube(m,at(.442),at(.508),.029,.022,bronze,7);
      tube(m,at(.506),at(H),.010,.005,plate,7);
      for(const s of [-1,1])rail(at(.448,.024*s),at(H-.018),.003,plate);
      for(let j=0;j<3;j++){
        const h=.518+j*.04;rail(at(h,-.014),at(h,.014),.0035,brass);
      }
      tube(m,at(H-.01),at(H),.014,.013,iron,8);
      tube(m,at(H),at(H+.012),.010,.009,glass,7,.73);
    }
  }
  function collectionStation(part=null){
    const m=mesh();
    m.materialScale=3.65;m.canvasTileScale=.043*m.materialScale;m.canvasDepth=m.canvasAssembly=m.canvasLitHull=true;
    if(part===null||part===-1)beckfordPressureDrum(m);
    for(let k=0;k<3;k++)if(part===null||part===k)beckfordCollectorBoom(m,k);
    return m;
  }
  // Built in flight metres with the shutter plane at z=0. The public gallery
  // sits one deck above the working apron and connects to the old superstructure.
  function wagerBerth(){
    const m=mesh(),brass='#c3a169',enamel='#344e50',lamp='#d4eadd',walnut='#73543d';
    box(m,[0,-8.8,-15],[41,1.5,40],steel);
    box(m,[0,0,-34],[41,18,1.2],enamel);
    box(m,[0,9,-18],[42,2,37],charcoal);
    for(const sign of [-1,1]){
      box(m,[sign*19,0,-15],[2,17,39],enamel);
      box(m,[sign*15.6,-8.01,-14],[.32,.12,32],brass);
      for(let i=0;i<5;i++){
        const z=-1-i*6.3;
        box(m,[sign*18,0,z],[1.2,15,.55],steel);
        box(m,[sign*16.6,7.65,z],[1.9,.3,2.3],lamp,.65);
        box(m,[sign*15.6,-7.98,z],[1.15,.15,1.45],ice,.4);
      }
      // Chamfered crash barriers keep the crew walkway outside the flight path.
      tube(m,[sign*18.7,-7.4,2.2],[sign*18.7,-7.4,-31],.74,.74,charcoal,8);
      box(m,[sign*18.95,0,4.58],[2.06,17,.58],steel);
      for(let row=0;row<8;row++)for(let col=0;col<2;col++)
        box(m,[sign*(18.51+col*.86),-3.6+row*.86,4.91],[.84,.84,.07],(col+row)%2?charcoal:'#ded0ae');
      for(const y of [-6.7,6.7])box(m,[sign*18.95,y,4.95],[1.32,.38,.18],amber,.65);
      tube(m,[sign*17,-8,-22],[sign*12,-14,-54],1.4,2.1,steel,8);
    }
    for(let i=-3;i<=3;i++){
      const x=i*4.8;
      box(m,[x,1,-33.28],[4.45,11,.34],i%2?charcoal:enamel);
      box(m,[x,4.6,-33.04],[3.55,.28,.22],lamp,.52);
      for(const y of [-2.4,-1.8,-1.2])box(m,[x,y,-33.01],[2.7,.16,.19],dark);
    }
    for(const x of [-13.4,13.4]){
      box(m,[x,-7.97,-18],[.34,.2,25],brass);
      for(let j=0;j<9;j++)box(m,[x,-7.80,-6-j*2.8],[1.8,.13,.34],j%3?charcoal:'#cfac66',0,.42);
    }
    for(const z of [-13,-18,-23])box(m,[0,-8,z],[22,.1,.24],titanium);
    // Outdoor glazing frames use real openings. Their sill, roof and handrail
    // are visible both from a cockpit and from the observation windows.
    box(m,[0,10.35,-21],[43,.6,42],walnut);
    box(m,[0,18.8,-21],[44,1.05,43],enamel);
    box(m,[0,11.1,-.6],[43,1.5,1],brass);
    for(const x of [-21,-13,-4.5,4.5,13,21]){
      box(m,[x,15,-.65],[.48,7,.8],enamel);
      box(m,[x,15,-.19],[.13,7,.13],brass);
    }
    tube(m,[-21,12.15,-1.3],[21,12.15,-1.3],.14,.14,brass,10);
    for(const x of [-20,20]){
      box(m,[x,14.5,-21],[1,8,40],charcoal);
      for(const z of [-6,-14,-22,-30])box(m,[x*.968,15,z],[.23,.45,3],lamp,.65);
    }
    box(m,[0,15,-45],[12,6,27],steel);
    return m;
  }
  function wagerGallery(){
    const m=mesh(),brass='#ba9667';
    box(m,[0,1.08,.20],[1.48,.30,2.46],steel);
    box(m,[0,1.31,.20],[1.34,.23,2.22],brass);
    for(const side of [-1,1]){
      for(let k=0;k<8;k++)box(m,[side*.68,1.31,-.72+k*.26],[.025,.14,.20],ice,.67);
      for(const z of [-.72,.18,1.08])tube(m,[side*.58,.18,z],[side*.69,1.04,z],.09,.05,charcoal,6);
    }
    box(m,[0,1.45,.20],[1.47,.07,2.40],dark);
    tube(m,[0,1.46,-.6],[0,2.17,-.6],.036,.017,brass,6);
    return m;
  }
  function bellApron(m,oxide,yellow){
    // The forward cantilever carries the tow road. Its two deep girders
    // taper from anchor shoes in the rock to the end of the landing deck.
    const iron='#24262a',paint='#b57532',lamp='#ffcd79',wear=grow(4701);
    box(m,[0,-.22,1.39],[1.12,.06,.90],iron);
    for(const s of [-1,1]){
      const lower=k=>[s*(.324+.025*k),-.607+.054*k,.65+.194*k];
      const upper=k=>[s*(.324+.025*k),-.25,.65+.194*k];
      tube(m,lower(0),lower(6),.042,.023,iron,6);
      for(let k=1;k<=5;k++){
        tube(m,lower(k),upper(k),.016,.016,steel,5);
        tube(m,lower(k-1),upper(k),.013,.013,oxide,5);
        box(m,lower(k),[.076,.071,.048],paint);
      }
      box(m,upper(6),[.13,.112,.067],iron);
      // Battered aprons on both sides of the tow road. The footlights
      // face an approaching ship, with a second lens visible from above.
      box(m,[s*.493,-.185,1.509],[.126,.014,.652],charcoal);
      box(m,[s*.55,-.173,1.511],[.020,.031,.655],iron);
      for(let k=0;k<6;k++){
        const z=1.247+.105*k;
        box(m,[s*.49,-.175,z],[.097,.009,.022],k%2?paint:yellow,0,s*.29);
        box(m,[s*.417,-.178,z],[.035,.026,.065],iron);
        box(m,[s*.417,-.169,z+.015],[.022,.012,.042],lamp,.96);
        box(m,[s*.548,-.166,z],[.024,.023,.048],oxide);
      }
      // On the outer ends, inclined posts and stays protect the beacons.
      const foot=[s*.48,-.18,1.74],head=[s*.55,.11,1.74];
      tube(m,foot,head,.023,.014,steel,8);
      tube(m,[s*.545,-.17,1.46],V.mix(foot,head,.75),.012,.009,iron,6);
      for(const k of [.09,.29,.49,.69,.89])
        tube(m,V.mix(foot,head,k),V.mix(foot,head,k+.063),.026-.008*k,.026-.008*k,k===.89?lamp:paint,7,k===.89?.86:0);
      box(m,[s*.55,.113,1.74],[.054,.022,.052],charcoal);
      box(m,[s*.55,.135,1.74],[.031,.025,.030],lamp,.94);
      box(m,[s*.55,.15,1.74],[.047,.009,.047],iron);
    }
    // Recessed expansion joints separate the traction plates. A different
    // patch of rolled metal on each one breaks up the repeated weld pattern.
    for(let k=0;k<6;k++){
      const z=1.232+.108*k;
      for(let j=-3;j<=3;j++){
        const x=.113*j,first=m.p.length,u=.36+.28*wear(),v=.36+.28*wear();
        box(m,[x,-.189,z],[.109,.008,.104],shade(steel,.69+.27*wear()));
        mapSurfaceTriangles(m,first,m.p.length,(px,py,pz,c)=>c[1]>-.1851?
          atlasQuarter(j===0?3:1,u+6*(px-x),v+6*(pz-z)):null);
      }
      box(m,[0,-.184,z],[.012,.004,.064],yellow,.28);
      for(const s of [-1,1])box(m,[s*.32,-.184,z],[.012,.004,.095],paint,.11);
    }
    // Open lattice along the leading edge, lit in three lamp groups.
    box(m,[0,-.304,1.821],[.995,.018,.025],steel);
    for(let i=0;i<16;i++){
      const joint=k=>[(k-8)*.059,k%2?-.302:-.245,1.821];
      tube(m,joint(i),joint(i+1),.009,.009,i%4===0?paint:oxide,4);
      const x=(i-7.5)*.059;
      box(m,[x,-.218,1.842],[.054,.037,.008],i%4?charcoal:paint);
      if(i%7<2)box(m,[x,-.216,1.847],[.042,.011,.006],lamp,.88);
    }
  }
  function bellSeparator(m,oxide,yellow){
    // Worn separator drum. Rings overlap the pipe ends and double as
    // saddles for the diagonals, so the pipework reads in silhouette.
    const pipe=(y,h,a,b,c,e=0)=>tube(m,[0,y,-.5],[0,y+h,-.5],a,b,c,16,e);
    pipe(.69,.62,.15,.125,charcoal);
    pipe(.85,.085,.184,.175,oxide);
    pipe(1.088,.053,.16,.16,'#ab6c30');
    pipe(1.272,.055,.163,.163,dark);
    pipe(1.318,.018,.154,.154,amber,.75);
    pipe(1.334,.04,.169,.15,yellow);
    pipe(1.37,.055,.121,.072,steel);
    pipe(1.42,.082,.022,.014,dark);
    pipe(1.5,.023,.016,.016,'#ff7433',.88);
    const leg=(i,r,y)=>add(radial(TAU*i/10,r,y),[0,0,-.5]);
    for(let i=0;i<10;i++){
      const a=leg(i,.164,.89),b=leg(i,.151,1.294);
      tube(m,a,b,.015,.013,i%2?steel:oxide,6);
      tube(m,leg(i,.164,.912),leg(i+1,.158,1.11),.008,.008,steel,4);
      tube(m,leg(i+1,.158,1.114),leg(i,.151,1.288),.008,.008,steel,4);
      if(i%2===0)tube(m,leg(i,.32,.65),a,.043,.026,dark,6);
    }
  }
  function bellOreWorks(){
    const m=mesh(),oxide='#815139',yellow='#d69b48';
    m.materialScale=2.8;
    m.surfaceAtlas='art/hearth-motor-pool-metals.webp';
    // The long direction on each sheet follows its rolled edge. Paint only
    // the face of each plate, leaving the dark returns and reveals exposed.
    const facing=(x,y,z,w,h,panel)=>{
      const first=m.p.length;
      box(m,[x,y,z],[w,h,.006],charcoal);
      mapSurfaceTriangles(m,first,m.p.length,(px,py,pz,c)=>c[2]>z+.0029?
        atlasQuarter(panel,.5+.96*(px-x)/w,.5-.96*(py-y)/h):null);
    };
    // The rock ends on an elliptical cut. Join the cut to the rectangular
    // portal and line the blasted shaft all the way to the receiving wall.
    const throat=t=>{const x=Math.cos(t),y=Math.sin(t),r=Math.min(.36/Math.abs(x),.19/Math.abs(y));return [x*r,y*r,1.16]};
    for(let i=0;i<36;i++){
      const a=TAU*i/36,b=TAU*(i+1)/36;
      const rim=t=>[Math.cos(t)*.41,Math.sin(t)*.26,1.1];
      quad(m,rim(a),rim(b),throat(b),throat(a),oxide);
    }
    const frame=z=>[[-.36,-.19,z],[.36,-.19,z],[.36,.19,z],[-.36,.19,z]];
    join(m,frame(1.16),frame(.48),charcoal);cap(m,frame(.48),dark,0,[0,0,2]);
    // That sheath faces the rock around the shaft. Line the shaft with plates
    // wound toward the open bay, as the research berth is: Canvas culls by
    // these normals, WebGL draws both sides.
    const bay=[0,0,.82],portal=frame(1.16),room=portal.map(([x,y,z])=>[x*.985,y*.985,z]),end=frame(.485).map(([x,y,z])=>[x*.985,y*.985,z]);
    for(let i=0;i<4;i++){
      const j=(i+1)%4,beyond=add(bay,scale(sub(midway(room[i],end[j]),bay),2));
      quad(m,room[i],room[j],end[j],end[i],charcoal,0,beyond);quad(m,portal[i],portal[j],room[j],room[i],charcoal,0,bay);
    }
    cap(m,end,dark,0,[0,0,0]);
    bellApron(m,oxide,yellow);
    for(const side of [-1,1]){
      box(m,[side*.395,.005,1.14],[.07,.46,.12],oxide);
      for(let j=0;j<5;j++){
        const y=-.161+.085*j;
        facing(side*.395,y,1.202,.061,.079,j%3===0?3:1);
        for(const dy of [-.027,.027]){
          const x=side*.414;
          tube(m,[x,y+dy,1.203],[x,y+dy,1.209],.004,.0035,titanium,7);
        }
        box(m,[side*.373,y,1.208],[.006,.035,.006],j===3?amber:yellow,j===3?.9:.12);
      }
      for(const x of [.44,.456]){
        tube(m,[side*x,-.17,1.14],[side*x,.255,1.14],.007,.007,steel,8);
      }
      for(const y of [-.16,-.04,.10,.21])box(m,[side*.442,y,1.14],[.054,.013,.025],oxide);
      // Open lattice portal surrounds the apron lights and cable runs.
      // All of the outer braces sit forward of the retracting doors.
      box(m,[side*.523,.024,1.18],[.052,.44,.065],dark);
      for(let k=0;k<4;k++){
        const y=-.183+k*.104;
        const node=i=>[side*(i%2?.523:.423),-.183+i*.104,1.188];
        tube(m,node(k),node(k+1),.015,.015,oxide,5);
        box(m,[side*.523,y+.052,1.214],[.044,.095,.012],k%3?'#aa6d30':oxide);
        facing(side*.523,y+.052,1.222,.034,.067,k%3?1:3);
        box(m,[side*.523,y+.052,1.226],[.027,.011,.006],k%2?amber:yellow,k%2?.84:.1);
      }
      tube(m,[side*.506,.215,1.176],[side*.28,.264,1.171],.031,.019,charcoal,6);
      for(let k=0;k<5;k++){
        const z=1.10-k*.126;
        box(m,[side*.35,0,z],[.021,.36,.021],steel);
        box(m,[side*.31,-.175,z],[.034,.019,.047],yellow,.52);
        box(m,[side*.331,.136,z],[.035,.036,.081],dark);
        for(const dz of [-.019,.019])box(m,[side*.312,.132,z+dz],[.006,.015,.033],'#ffe0a6',.90);
        for(const y of [.087,-.065,-.094]){
          tube(m,[side*.337,y,z-.106],[side*.337,y,z+.025],.006,.006,y===.087?oxide:steel,8);
          box(m,[side*.335,y,z],[.026,.018,.012],titanium);
        }
        box(m,[side*.285,.171,z],[.128,.017,.028],steel);
        tube(m,[side*.325,.136,z],[side*.249,.171,z],.008,.008,oxide,6);
        box(m,[side*.157,.181,z],[.238,.011,.012],steel);
        box(m,[side*.074,.173,z],[.051,.005,.008],amber,.59);
      }
      // Keep the weighhouse sightline and the trolley swept volume
      // below the truss. Two longitudinal chords carry the outer spans.
      const at=(x,y,z)=>[side*x,y,z];
      for(const y of [.61,.78])box(m,at(.77,y,.74),[.052,.038,2.16],steel);
      for(const z of [-.22,.39,1.03,1.73]){
        box(m,at(.77,.69,z),[.072,.226,.073],oxide);
        box(m,at(1.59,.73,z),[.084,.068,.09],steel);
        for(const y of [.61,.78]){
          const start=at(.77,y,z),end=at(1.59,.72,z);
          tube(m,start,end,.022,.019,oxide,10);
          for(const t of [.12,.47,.83])tube(m,V.mix(start,end,t),V.mix(start,end,t+.034),.026,.026,steel,8);
        }
        for(let j=0;j<5;j++){
          const joint=k=>at(.77+.164*k,(k%2?.61:.78)*(1-k/5)+.72*k/5,z);
          tube(m,joint(j),joint(j+1),.008,.008,titanium,5);
        }
        box(m,at(1.596,.768,z),[.027,.021,.038],amber,.84);
      }
      for(const z of [-.24,.39]){
        tube(m,at(.43,.27,z),at(.77,.67,z),.055,.044,steel,9);
        tube(m,at(.69,.13,z),at(.77,.66,z),.036,.032,oxide,9);
      }
      tube(m,at(.77,.60,.39),at(.77,.78,1.03),.016,.016,titanium,7);
      tube(m,at(.77,.78,1.03),at(.77,.60,1.73),.016,.016,titanium,7);
      // The wheels run inside two opposed channels. The free gap between
      // the lower flanges carries the bogie hangers all along the track.
      for(const edge of [-1,1]){
        const x=1.655+edge*.045,web=x+edge*.022;
        box(m,at(web,.657,.76),[.009,.059,2.24],charcoal);
        for(const y of [.631,.686])box(m,at(x+edge*.005,y,.76),[.045,.010,2.24],steel);
        for(let k=0;k<11;k++){
          const z=-.26+k*.204,first=m.p.length;
          box(m,at(web+edge*.005,.657,z),[.006,.041,.191],k%3?steel:oxide);
          mapSurfaceTriangles(m,first,m.p.length,(px,py,pz,c)=>edge*(c[0]*side-web)>.007?
            atlasQuarter(k%3?1:3,.5+4.9*(pz-z),.18+.24*(k%3)-4.9*(py-.657)):null);
          box(m,at(web+edge*.010,.657,z-.090),[.008,.048,.009],oxide);
          for(const dy of [-.012,.012])box(m,at(web+edge*.015,.657+dy,z-.090),[.005,.005,.005],titanium);
        }
      }
      for(let k=0;k<11;k++){
        const z=-.27+k*.202;
        box(m,at(1.655,.70,z),[.164,.019,.024],oxide);
        box(m,at(1.571,.70,z),[.018,.026,.029],charcoal);
        if(k%3===0)box(m,at(1.561,.70,z),[.006,.010,.021],amber,.67);
      }
      for(const y of [.694,.706])tube(m,at(1.568,y,-.27),at(1.568,y,1.75),.003,.003,'#99705b',6);
      for(const z of [-.30,1.81])box(m,at(1.655,.652,z),[.15,.085,.034],yellow);
      bellServiceWalk(m,at,side);
      for(let k=0;k<3;k++)box(m,[side*.86,.32,-.54+k*.32],[.26,.21,.27],k%2?oxide:charcoal);
    }
    for(let i=-3;i<=3;i++){
      const x=i*.09;
      box(m,[x,.005,.50],[.088,.31,.018],dark);
      facing(x,-.026,.512,.080,.208,i%2?1:3);
      facing(x,.112,.512,.080,.054,i%2?2:1);
      for(const y of [-.106,.061])box(m,[x,y,.517],[.076,.006,.007],oxide);
      for(let k=0;k<5;k++)box(m,[x,.005+k*.009,.518],[.056,.005,.005],charcoal);
      box(m,[x,.145,.519],[.067,.021,.015],steel);
      box(m,[x,.144,.528],[.056,.008,.004],'#ffda93',.9);
      for(const sign of [-1,1]){
        box(m,[x+.036*sign,-.021,.517],[.004,.193,.006],steel);
        box(m,[x+.029*sign,-.065,.521],[.006,.038,.009],yellow);
      }
      box(m,[x,.207,1.167],[.089,.044,.047],steel);
      facing(x,.21,1.193,.081,.036,i%2?3:1);
      box(m,[x,.19,1.195],[.066,.006,.01],amber,.70);
    }
    // Weather covers over the door drive and the centre ranging lamp.
    box(m,[0,.253,1.166],[.657,.054,.053],dark);
    for(let k=-3;k<=3;k++){
      const x=.091*k;
      box(m,[x,.255,1.194],[.086,.042,.013],k%2?oxide:'#b67836');
      facing(x,.255,1.201,.073,.028,k%2?3:1);
      box(m,[x,.251,1.205],[.054,.008,.007],k===0?amber:yellow,k===0?.9:.19);
    }
    // The weighhouse overlooks both the loading booms and the marked channel.
    box(m,[.65,.32,1.19],[.43,.04,.37],steel);
    box(m,[.65,.54,1.19],[.45,.032,.39],oxide);
    box(m,[.65,.36,1.02],[.42,.055,.025],oxide);
    for(const x of [.50,.63,.76]){
      box(m,[x,.370,1.07],[.12,.018,.073],dark);
      for(let j=0;j<4;j++)box(m,[x-.035+j*.023,.382,1.08],[.012,.008,.015],j===3?amber:titanium,j===3?.4:0);
    }
    for(const x of [.45,.65,.85])for(const z of [1.035,1.35]){
      // Flanged steel mullions leave the apron visible between the window seals.
      box(m,[x,.43,z],[.0034,.20,.012],steel);
      for(const face of [-1,1]){
        const lip=z+face*.006;
        box(m,[x,.43,lip],[.011,.20,.0028],charcoal);
        for(const y of [.37,.395,.45,.505]){
          tube(m,[x,y,lip],[x,y,lip+face*.0022],.0024,.0024,dark,10);
          tube(m,[x,y,lip+face*.0022],[x,y,lip+face*.0029],.00155,.0013,steel,6);
        }
        for(const dx of [-.0047,.0047])box(m,[x+dx,.43,lip+face*.0016],[.001,.20,.001],dark);
      }
      box(m,[x,.387,z],[.014,.008,.015],oxide);
    }
    for(const x of [.45,.85])box(m,[x,.36,1.19],[.02,.055,.34],oxide);
    // A conduit runs from the lamp hood to the sill switch.
    box(m,[.829,.513,1.10],[.041,.026,.063],steel);
    box(m,[.829,.499,1.10],[.028,.004,.043],amber,.77);
    for(let j=-2;j<=2;j++)box(m,[.829,.497,1.10+.009*j],[.032,.003,.0015],dark);
    for(const [x,z] of [[.844,1.041],[.839,1.046]]){
      tube(m,[x,.377,z],[x,.516,z],.0018,.0018,z<1.044?dark:'#805241',8);
      tube(m,[x,.516,z],[x,.516,1.073],.0018,.0018,dark,8);
    }
    for(const y of [.389,.435,.486])box(m,[.843,y,1.0435],[.013,.004,.012],steel);
    box(m,[.65,.36,1.35],[.41,.055,.021],oxide);
    box(m,[.65,.514,1.368],[.446,.024,.027],dark);
    for(let k=0;k<5;k++){
      const x=.65+.084*(k-2);
      facing(x,.36,1.362,.079,.045,1);
      facing(x,.538,1.386,.080,.025,k%2?1:3);
      box(m,[x,.513,1.383],[.049,.009,.007],amber,.76);
    }
    // The old inboard foot entered the shaft through its ceiling.
    for(const z of [1.07,1.29])tube(m,[.425,.13,1.12],[.69,.32,z],.042,.035,steel,10);
    for(const z of [1.08,1.30])tube(m,[.77,.543,z],[.77,.63,z],.019,.019,steel,8);
    bellSeparator(m,oxide,yellow);
    return m;
  }
  function bellServiceWalk(m,at,side){
    // A grated walk along the outside of the machinery, with the return
    // pipe and inspection bays on the rock side. Keep the raised guard
    // beyond the hopper's widest point (x 1.777). Its keel drops to .075.
    for(const z of [-.18,.42]){
      tube(m,at(.64,-.14,z),at(1.85,-.085,z),.049,.041,charcoal,9);
      tube(m,at(.69,-.41,z),at(1.66,-.10,z),.033,.029,steel,9);
    }
    tube(m,at(.78,-.30,.44),at(1.62,-.09,1.73),.049,.036,steel,10);
    for(const x of [1.57,1.87])box(m,at(x,-.068,.78),[.044,.083,2.16],charcoal);
    for(const x of [1.52,1.548]){
      tube(m,at(x,-.062,-.26),at(x,-.062,1.84),.013,.013,'#976546',10);
    }
    for(let i=0;i<12;i++){
      const z=-.21+i*.18;
      box(m,at(1.718,-.029,z),[.343,.023,.177],steel);
      if(i)box(m,at(1.718,-.041,z-.09),[.343,.008,.023],dark);
      box(m,at(1.53,-.060,z),[.058,.037,.013],dark);
      // Unequal repair plates are cut from the same worn material as the
      // rail. Keep the grain at the same scale on both sides of the mine.
      const first=m.p.length;
      box(m,at(1.681,-.014,z),[.243,.009,.168],i%4?charcoal:steel);
      mapSurfaceTriangles(m,first,m.p.length,(x,y,pz,c)=>c[1]>-.010?
        atlasQuarter(i%4?1:3,.5+3.6*(x*side-1.681),.35+.12*(i%3)+3.6*(pz-z)):null);
      for(const dx of [-.15,.043,.135])box(m,at(1.72+dx,-.008,z),[.009,.009,.163],i%4?steel:'#b17b47');
      const fence=1.87;
      box(m,at(fence,.031,z),[.012,.105,.011],steel);
      box(m,at(fence,.003,z),[.019,.033,.035],dark);
      if(i%3===0){
        box(m,at(fence,.086,z),[.022,.022,.038],charcoal);
        box(m,at(fence-.012,.084,z),[.006,.009,.031],amber,.93);
      }
    }
    for(const y of [.041,.079])tube(m,at(1.87,y,-.212),at(1.87,y,1.77),.004,.004,'#a57752',7);
    for(const z of [-.19,1.75]){
      // Gantry legs run down outside the moving skip, directly under the
      // end beams. The diagonal knees face away from the travel envelope.
      for(const x of [1.812,1.855]){
        box(m,at(x,.312,z),[.026,.676,.032],steel);
        for(const y of [.006,.238,.55,.632])box(m,at(x,y,z),[.038,.027,.042],'#a46740');
      }
      box(m,at(1.78,.696,z),[.19,.026,.041],charcoal);
      tube(m,at(1.846,.57,z),at(1.737,.683,z),.011,.011,'#965c39',8);
      for(let k=0;k<7;k++)box(m,at(1.832,.05+.085*k,z),[.046,.012,.019],charcoal);
    }
  }
  function bellTrolley(){
    const m=mesh();box(m,[0,-.014,0],[.15,.042,.19],steel);
    m.materialScale=5;
    m.surfaceAtlas='art/hearth-motor-pool-metals.webp';
    for(const side of [-1,1])for(const z of [-.065,.065]){
      box(m,[side*.018,.023,z],[.012,.053,.028],'#79523c');
      tube(m,[side*.018,.043,z],[side*.045,.043,z],.007,.007,titanium,10);
      tube(m,[side*.033,.043,z],[side*.057,.043,z],.020,.020,dark,16);
    }
    box(m,[0,-.044,0],[.12,.020,.135],'#b58140');
    for(const side of [-1,1]){
      // Sheaves sit alongside the moving carriage. Hub covers and the
      // telescoping guides belong to the same collision mesh.
      for(const z of [-.065,.065]){
        const hub=(d,r,color)=>tube(m,[.074*side,-.015,z],[d*side,-.015,z],r,r,color,16);
        hub(.082,.024,dark);hub(.085,.019,steel);hub(.088,.009,'#ac7236');
        for(let k=0;k<6;k++){
          const y=-.015+.014*Math.sin(k*TAU/6),p=z+.014*Math.cos(k*TAU/6);
          tube(m,[.085*side,y,p],[.088*side,y,p],.0022,.002,titanium,6);
        }
        box(m,[side*.074,-.041,z],[.031,.008,.049],charcoal);
      }
      const start=m.p.length;
      box(m,[0,-.014,side*.096],[.142,.036,.005],charcoal);
      mapSurfaceTriangles(m,start,m.p.length,(x,y,z,c)=>side*c[2]>.098?atlasQuarter(3,.5+6*x,.5-6*y):null);
      for(const x of [-.052,-.039,.039,.052])box(m,[x,-.014,side*.099],[.006,.032,.004],steel);
      box(m,[side*.075,-.014,0],[.022,.040,.060],charcoal);
      for(let j=-2;j<=2;j++)box(m,[side*.086,-.014,j*.010],[.005,.031,.005],steel);
      box(m,[side*.067,-.042,0],[.039,.018,.054],dark);
      box(m,[side*.076,-.051,0],[.017,.009,.042],amber,.82);
      for(const z of [-.017,0,.017])box(m,[side*.077,-.053,z],[.019,.009,.0025],charcoal);
      const x=side*.041;
      tube(m,[x,-.054,0],[x,-.171,0],.018,.017,steel,16);
      for(const y of [-.054,-.074,-.149,-.163])
        tube(m,[x,y,0],[x,y-.008,0],.020,.020,y===-.163?'#ae773b':dark,12);
      tube(m,[x,-.051,.020],[x,-.144,.020],.003,.003,'#976a4f',8);
      box(m,[x,-.147,.018],[.010,.009,.010],dark);
    }
    return m;
  }
  function bellSleeve(){
    const m=mesh();m.materialScale=7;
    for(const x of [-.041,.041]){
      tube(m,[x,.0585,0],[x,-.0585,0],.013,.013,'#808384',16);
      tube(m,[x,-.05,0],[x,-.0585,0],.015,.015,dark,12);
    }
    return m;
  }
  function bellOreSkip(){
    const m=mesh(),lip='#bd8b50';
    m.materialScale=4;
    for(const x of [-.041,.041]){
      tube(m,[x,.147,0],[x,.03,0],.008,.008,titanium,12);
      tube(m,[x,.030,0],[x,.021,0],.016,.015,steel,12);
      tube(m,[x,.026,-.019],[x,.026,.019],.009,.009,'#a17750',10);
    }
    const frame=(w,h,y)=>[[-w,y,-h],[w,y,-h],[w,y,h],[-w,y,h]];
    const rim=frame(.115,.092,-.016),ore=frame(.09,.072,-.033),floor=frame(.08,.070,-.12);
    join(m,floor,rim,lip);cap(m,ore,dark,0,[0,-.2,0]);
    // Close the hopper for the Canvas renderer, which culls by these normals:
    // a floor facing down, and an inner lip from the rim to the ore facing up.
    cap(m,floor,lip,0,[0,0,0]);
    for(let i=0;i<4;i++){const j=(i+1)%4;quad(m,rim[i],rim[j],ore[j],ore[i],dark,0,[0,-.2,0]);}
    const rand=grow(882);
    for(let k=0;k<35;k++){
      const x=(k%7-3)*.024,z=(Math.floor(k/7)-2)*.026;
      const radius=.016+rand()*.009,top=-.021+rand()*.025-.008*(Math.abs(x)/.072);
      const color=['#68493e','#59474b','#8a6252','#4f4648'][k%4];
      const crown=Array.from({length:6},(_,j)=>{
        const a=j*TAU/6+rand()*.35,r=radius*(.68+.32*rand());
        return [x+r*Math.cos(a),top-.004-.008*rand(),z+r*Math.sin(a)];
      });
      const peak=[x+.01*(rand()-.5),top,z+.01*(rand()-.5)];
      const base=crown.map(([x,,z])=>[x,-.039,z]);
      join(m,base,crown,color);
      for(let j=0;j<6;j++)tri(m,crown[j],crown[(j+1)%6],peak,shade(color,.72+rand()*.57),0,[x,-.06,z]);
    }
    for(const x of [-.1,.1])tube(m,[x,-.018,0],[x*.4,.034,0],.012,.012,charcoal,7);
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      const point=(along,down)=>V.mix(V.mix(rim[j],rim[k],along),V.mix(floor[j],floor[k],along),down);
      tube(m,rim[j],rim[k],.007,.007,'#755240',7);
      tube(m,floor[j],floor[k],.005,.005,charcoal,6);
      for(const u of [0,.24,.76]){
        tube(m,point(u,0),point(u,1),.007,.005,steel,6);
      }
      tube(m,point(.04,.67),point(.96,.67),.003,.003,dark,5);
      for(const u of [.07,.17,.83,.93]){
        const a=point(u,.12),b=point(u,.56);
        tube(m,a,b,.004,.004,'#e3bb71',5);
      }
      tube(m,point(.31,.22),point(.69,.22),.007,.007,charcoal,6);
      tube(m,point(.36,.22),point(.64,.22),.008,.008,amber,6,.69);
    }
    return m;
  }
  function fieldReceiver(type){
    const m=mesh(),weather=type==='weather',listener=type==='listener';
    const foil=weather?'#d3883b':listener?'#dbae59':'#a98253',tile=weather?'#ae5633':listener?'#dad8c6':'#6c99ac';
    disc(m,-.72,-.52,.49,.68,dark,32);disc(m,-.52,.72,.68,.62,charcoal,32);
    // Pinched foil around the batteries. A continuous shared edge at
    // every seam prevents pinholes in grazing light.
    const rand=grow(weather?134:listener?97:53);
    for(const [lo,hi] of [[-.51,-.28],[.36,.69]]){
      let row;
      for(let j=0;j<=4;j++){
        const y=lo+(hi-lo)*j/4;
        const next=Array.from({length:48},(_,i)=>radial(TAU*i/48,
          .666-.05*y+(j>0&&j<4?rand()*.021:0),y));
        if(row)for(let i=0;i<48;i++){
          const k=(i+1)%48;
          quad(m,row[i],next[i],next[k],row[k],shade(foil,.7+.52*rand()),.08,[0,0,0]);
        }
        row=next;
      }
    }
    for(const y of [-.51,-.28,.36,.69])ring(m,.669-.05*y,.025,y,32,titanium);
    // Concentric inspection hatch and connector on the formerly blank end.
    disc(m,-.746,-.715,.44,.48,steel,24);
    disc(m,-.77,-.74,.3,.32,dark,24);
    disc(m,-.787,-.763,.21,.22,tile,16,.08);
    ring(m,.34,.019,-.751,24,foil);
    for(let i=0;i<8;i++)box(m,radial(i*TAU/8,.404,-.758),[.045,.04,.055],titanium,0,-i*TAU/8);
    // Instrument bays sit between the external ribs and the radiator fins.
    for(let i=0;i<8;i++){
      const a=TAU*i/8;
      tube(m,radial(a,.69,-.54),radial(a,.63,.73),.031,.026,steel,8);
      if(i%2){
        box(m,radial(a,.642,.04),[.076,.54,.38],tile,.07,-a);
        box(m,radial(a,.684,-.095),[.016,.15,.16],dark,0,-a);
        box(m,radial(a,.697,-.095),[.018,.076,.08],ice,.32,-a);
        for(const side of [-1,1])box(m,radial(a,.682,.23,.125*side),[.024,.04,.04],steel,0,-a);
      }else for(let j=0;j<5;j++)
        box(m,radial(a,.665,-.18+.11*j),[.048,.045,.29],i%4?charcoal:titanium,0,-a);
    }
    const panels=listener?1:weather?3:2;
    for(const side of [-1,1]){
      tube(m,[side*.52,.1,0],[side*(1+panels*.62),.1,0],.065,.05,titanium);
      for(let i=0;i<panels;i++){
        const x=side*(1.12+i*.62);
        box(m,[x,.13,0],[.59,.055,1.17],dark);
        for(const edge of [-1,1]){
          box(m,[x,.13,edge*.571],[.61,.089,.036],titanium);
          box(m,[x+edge*.29,.13,0],[.028,.092,1.14],foil);
        }
        for(let j=-4;j<=4;j++)box(m,[x+j*.06,.085,0],[.015,.045,1.1],j%4?steel:foil);
        for(let cell=0;cell<5;cell++)for(const half of [-1,1]){
          const z=(cell-2)*.219;
          box(m,[x+half*.137,.166,z],[.252,.014,.195],['#314861','#49617a','#405875'][(i+cell)%3]);
        }
      }
      const tip=[side*(listener?2.6:1.1),listener?1.23:-1.08,.50];
      tube(m,[side*.43,-.36,.28],tip,.048,.018,titanium);
      if(listener){
        tube(m,[tip[0],tip[1],-.56],tip,.024,.024,amber);
        tube(m,tip,add(tip,[0,0,.09]),.046,.041,side<0?'#ff6450':ice,8,.8);
      }
      if(weather)tube(m,tip,[tip[0],tip[1]-.35,.72],.10,.08,steel,12);
    }
    // The dish pivots at 1.47 above the drum. Keep its spindle seated
    // through the sweep, including the shorter clock and weather receivers.
    disc(m,.69,1.04,.33,.18,steel,20);
    disc(m,.99,1.29,.2,.24,titanium,20);
    disc(m,1.27,1.47,.18,.115,charcoal,20);
    ring(m,.244,.026,1.24,24,amber,.25);
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      tube(m,radial(a,.51,.69),radial(a,.2,1.18),.045,.036,titanium);
      tube(m,radial(a,.51,.69),radial(a,.39,.88),.058,.049,charcoal);
    }
    return m;
  }
  function courierRack(){
    const m=mesh();
    box(m,[0,-.45,0],[.76,2.7,5.1],steel);
    for(const z of [-2.04,2.04]){
      box(m,[2.4,-1.68,z],[4.8,.3,.42],titanium);
      tube(m,[.1,-.85,z],[3.4,-1.68,z],.13,.13,charcoal);
      for(const x of [.7,2.2,3.8])box(m,[x,-1.49,z],[.3,.09,.46],'#b9975c');
    }
    for(const x of [1.4,3.6])tube(m,[x,-1.66,-2.04],[x,-1.66,2.04],.16,.16,steel);
    return m;
  }
  function courierLatch(){
    const m=mesh();
    tube(m,[-.15,0,0],[3.8,0,0],.17,.17,steel);
    for(const x of [.5,3.1]){
      box(m,[x,.8,0],[.38,1.6,.3],titanium);
      box(m,[x,1.6,0],[.56,.26,.39],'#c49c55');
    }
    return m;
  }
  function dispatchDrum(){
    const m=mesh(),enamel='#596b76',brass='#bc995f';
    disc(m,-.73,.73,.71,.71,enamel,32);
    for(const y of [-.64,-.47,.47,.64])ring(m,.72,.04,y,32,y===-.47||y===.47?brass:titanium);
    for(const end of [-1,1]){
      disc(m,end*.72,end*.78,.71,.65,dark,32);
      disc(m,end*.78,end*.81,.56,.54,steel,32);
      disc(m,end*.81,end*.83,.24,.24,brass,20);
      for(let i=0;i<8;i++){
        const angle=TAU*i/8;
        tube(m,radial(angle,.60,end*.78),radial(angle,.60,end*.82),.031,.031,titanium,6);
      }
    }
    // The outer rails take the tractor load. Insulating collars isolate the recording core.
    for(let i=0;i<6;i++){
      const angle=TAU*i/6;
      for(const y of [-.55,.55])tube(m,radial(angle,.66,y),radial(angle,.84,y),.10,.08,dark,10);
      tube(m,radial(angle,.83,-.59),radial(angle,.83,.59),.045,.045,titanium,12);
    }
    box(m,[0,.02,.69],[.48,.38,.11],dark);
    box(m,[-.06,.09,.76],[.23,.055,.03],ice,.48);
    for(let i=0;i<5;i++)box(m,[-.16+.071*i,-.055,.76],[.032,.078,.02],i%2?brass:titanium);
    return m;
  }
  function customsMast(){
    const m=mesh(),enamel='#9aab9e',brass='#b38b58';
    disc(m,-1.58,-1.36,.40,.68,dark,24);
    disc(m,-1.36,-.53,.68,.59,enamel,24);
    for(const y of [-1.19,-.67])disc(m,y,y+.09,.69,.68,steel,24);
    disc(m,-.53,-.35,.60,.38,titanium,24);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2;
      tube(m,radial(a,.31,-.36),radial(a,.22,1.64),.07,.05,steel,12);
      for(let j=0;j<3;j++){
        const y=-.32+j*.63;
        tube(m,radial(a,.28,y),radial(a+Math.PI/2,.25,y+.58),.029,.029,brass,8);
      }
    }
    disc(m,1.60,1.72,.39,.42,charcoal,20);disc(m,1.72,2.02,.32,.29,ice,24,.45);
    disc(m,2.02,2.14,.38,.18,titanium,20);
    for(const side of [-1,1]){
      tube(m,[side*.47,-.88,0],[side*1.07,-.88,0],.084,.084,titanium,12);
      box(m,[side*1.49,-.89,0],[1.16,.10,1.17],steel);
      for(let i=0;i<3;i++)for(let j=0;j<4;j++)
        box(m,[side*(1.10+i*.38),-.822,-.44+j*.29],[.34,.032,.26],(i+j)%2?'#49616e':'#385461');
    }
    return m;
  }
  function assayBottle(){
    const m=mesh(),brass='#ae8d58',paint='#a59e86',orange='#b45c32';
    tube(m,[0,0,-.87],[0,0,-.63],.30,.53,steel,32);
    tube(m,[0,0,-.63],[0,0,.64],.53,.53,paint,32);
    tube(m,[0,0,.64],[0,0,.84],.53,.24,steel,32);
    for(const z of [-.54,.45]){
      tube(m,[0,0,z],[0,0,z+.1],.55,.55,orange,32);
      for(const x of [-.44,.44])tube(m,[x,-.14,z],[x,-.58,z],.065,.065,titanium,10);
      box(m,[0,-.58,z],[1.02,.10,.19],dark);
    }
    // The lifting rail and sealed valve stand clear of the pressure shell.
    for(const x of [-.38,.38]){
      for(const z of [-.49,.46])tube(m,[x,.31,z],[x,.56,z],.045,.045,steel,10);
      tube(m,[x,.56,-.50],[x,.56,.48],.052,.052,titanium,12);
    }
    tube(m,[0,0,.83],[0,0,1.02],.115,.095,brass,16);
    tube(m,[-.20,0,1.01],[.20,0,1.01],.047,.047,orange,12);
    tube(m,[0,.45,.28],[0,.58,.28],.17,.17,steel,24);
    tube(m,[0,.579,.28],[0,.595,.28],.135,.135,'#c5c6a9',24);
    tube(m,[0,.603,.28],[.08,.603,.34],.013,.010,dark,8);
    box(m,[0,.54,-.22],[.36,.044,.30],charcoal);
    for(let i=0;i<6;i++)box(m,[-.12+i*.045,.566,-.22],[i%2?.018:.030,.016,.17],'#c3c6b6');
    return m;
  }
  function disposalCrate(variant){
    const m=mesh(),brass='#b08d55';
    if(variant===0){
      // Two insulated ignition bottles nested inside a ventilated lifting cage.
      for(const x of [-.38,.38]){
        tube(m,[x,-.43,0],[x,.35,0],.29,.29,'#88573a',24);
        tube(m,[x,.35,0],[x,.44,0],.29,.13,brass,24);
        tube(m,[x,.44,0],[x,.54,0],.09,.09,dark,12);
        for(const y of [-.28,.18])tube(m,[x,y,0],[x,y+.05,0],.301,.301,titanium,24);
      }
      for(const y of [-.51,.58]){
        for(const z of [-.43,.43])box(m,[0,y,z],[1.75,.08,.08],steel);
        for(const x of [-.83,.83])box(m,[x,y,0],[.09,.08,.92],titanium);
      }
      for(const x of [-.83,.83])for(const z of [-.43,.43])box(m,[x,.03,z],[.09,1.17,.09],steel);
      for(const z of [-.44,.44]){
        tube(m,[-.79,-.46,z],[.79,.54,z],.033,.033,brass,8);
        box(m,[0,0,z],[1.66,.065,.055],steel);
      }
      box(m,[.49,.19,.45],[.46,.29,.045],'#c49b56');
      for(const x of [.35,.49,.63])box(m,[x,.19,.48],[.055,.23,.012],dark);
    }else{
      box(m,[0,0,0],[1.65,1.02,1.24],'#78969b');
      box(m,[0,.22,0],[1.68,.045,1.26],charcoal);
      for(const x of [-.66,.66]){
        box(m,[x,0,0],[.105,1.08,1.28],titanium);
        for(const z of [-.54,.54])box(m,[x,-.55,z],[.22,.10,.22],dark);
      }
      for(const z of [-.63,.63]){
        box(m,[0,.08,z],[.47,.42,.03],'#d2d7c6');
        box(m,[0,.08,z*1.035],[.09,.28,.018],'#41655b');
        box(m,[0,.08,z*1.039],[.26,.094,.018],'#41655b');
        for(let i=0;i<6;i++)box(m,[.37+i*.03,-.29,z*1.02],[i%2?.011:.023,.11,.015],dark);
      }
      for(let i=0;i<7;i++)box(m,[-.36+i*.12,.54,0],[.048,.045,.65],steel);
      box(m,[.57,.54,.39],[.13,.024,.09],ice,.65);
    }
    return m;
  }
  function freightProjector(head){
    const m=mesh(),orange='#c06b3f',brass='#b39260';
    if(!head){
      box(m,[0,.08,0],[1.35,.16,1.06],charcoal);
      for(const x of [-.55,.55]){
        box(m,[x,.30,0],[.17,.52,.79],steel);
        tube(m,[x,.53,-.35],[x,.53,.35],.12,.12,titanium,12);
      }
      for(const z of [-.42,.42])box(m,[0,.165,z],[.91,.06,.09],orange);
      for(const x of [-.83,.83]){
        box(m,[x,.10,1.32],[.12,.16,2.04],steel);
        tube(m,[x*.62,.12,.24],[x,.10,.90],.07,.07,titanium,12);
        for(const z of [.77,1.46,2.12])tube(m,[x-.11,.14,z],[x+.11,.14,z],.075,.075,orange,12);
      }
    }else{
      tube(m,[0,0,-.43],[0,0,.36],.38,.28,dark,16);
      for(const z of [-.35,-.19,.04,.29])tube(m,[0,0,z],[0,0,z+.055],.39,.39,titanium,16);
      tube(m,[0,0,.36],[0,0,.52],.28,.21,brass,16);
      tube(m,[0,0,.52],[0,0,.55],.17,.14,ice,16);
    }
    return m;
  }
  // A transport latch wraps the existing steel band. The lever stands
  // proud of the catch, with a cross-pin and two journals at its hinge.
  function freightLatch(m,x,side){
    const plate=(dx,y,z,w,h,d,col)=>box(m,[x+dx,y,z*side],[w,h,d],col);
    const rod=(dx,y,z,w,r,col)=>tube(m,[x+dx-w/2,y,z*side],[x+dx+w/2,y,z*side],r,r,col,8);
    plate(0,.157,.65,.188,.265,.035,dark);
    plate(0,.155,.673,.146,.221,.015,steel);
    plate(0,.141,.691,.094,.141,.024,charcoal);
    for(const hand of [-1,1]){
      plate(hand*.06,.18,.692,.015,.122,.029,titanium);
      rod(hand*.061,.243,.70,.037,.022,steel);
      for(const y of [.061,.258]){
        const center=d=>[x+hand*.074,y,d*side];
        tube(m,center(.667),center(.676),.012,.009,titanium,6);
        tube(m,center(.676),center(.677),.005,.005,dark,5);
      }
    }
    rod(0,.243,.7,.09,.019,titanium);
    rod(0,.124,.707,.104,.009,titanium);
    plate(0,.105,.714,.098,.032,.021,'#909694');
    plate(0,.181,.706,.058,.052,.008,steel);
  }
  function freightTrim(m,side,paint,rand){
    // Sunken lid seam, steel corner guards, rubbed rails and plate screws.
    for(const x of [-.66,.66])freightLatch(m,x,side);
    for(const y of [-.383,.363]){
      box(m,[0,y,side*.621],[1.52,.009,.004],shade(paint,.49));
    }
    for(const x of [-.46,.46])for(const y of [-.137,.218]){
      tube(m,[x,y,side*.636],[x,y,side*.642],.011,.009,titanium,7);
      tube(m,[x,y,side*.642],[x,y,side*.644],.005,.005,dark,5);
    }
    for(const hand of [-1,1]){
      const x=hand*.66;
      box(m,[x,.392,side*.633],[.115,.014,.021],charcoal);
      box(m,[x,-.376,side*.637],[.112,.012,.012],titanium);
      for(let j=0;j<9;j++){
        const a=x+hand*(.05-rand()*.011),b=rand()*.36-.35;
        const p=(dx,dy)=>[a+hand*dx,b+dy,side*.640];
        tri(m,p(0,0),p(-.004,rand()*.04),p(.004,.012),j%3?titanium:dark,0,[0,0,0]);
      }
    }
    for(let i=-2;i<=2;i++){
      box(m,[i*.27,-.55,side*.49],[.104,.033,.014],dark);
      box(m,[i*.27,-.55,side*.501],[.069,.013,.009],steel);
    }
    for(const x of [-.19,-.125,0,.125,.19]){
      tube(m,[x-.006,.64,side*.38],[x+.006,.64,side*.38],.034,.034,x===0?steel:dark,10);
    }
  }
  function sealedCase(id,enamel,distant=false){
    const m=mesh(),rand=grow(id*479909),paint=shade(enamel||'#385c85',.86+rand()*.27);
    const band=id<32?'#cb944e':'#9cc9de',width=.87,depth=.62;
    const rim=(y,inset)=>[[-width+.11,y,depth], [width-.11,y,depth], [width,y,depth-.11],
      [width,y,-depth+.11], [width-.11,y,-depth], [-width+.11,y,-depth], [-width,y,-depth+.11],
      [-width,y,depth-.11]].map(([x,h,z])=>[x*inset,h,z*inset]);
    const base=rim(-.5,.93),wall=rim(-.43,1),shoulder=rim(.40,1),lid=rim(.5,.93);
    join(m,base,wall,steel);join(m,wall,shoulder,paint);join(m,shoulder,lid,shade(paint,1.3));
    cap(m,base,charcoal,0,[0,0,0]);cap(m,lid,paint,0,[0,0,0]);
    if(distant)return m;
    for(const x of [-.66,.66]){
      box(m,[x,.51,0],[.10,.052,1.10],titanium);
      for(const z of [-1,1]){
        box(m,[x,0,z*.622],[.11,.77,.035],steel);
        if(!enamel){
          box(m,[x,.17,z*.648],[.19,.24,.045],charcoal);
          box(m,[x,.17,z*.680],[.10,.13,.032],titanium);
        }
        box(m,[x,-.51,z*.43],[.20,.10,.21],charcoal);
      }
    }
    for(const z of [-.38,.38]){
      for(const x of [-.23,.23])tube(m,[x,.50,z],[x,.64,z],.029,.029,steel,10);
      tube(m,[-.23,.64,z],[.23,.64,z],.032,.032,charcoal,12);
    }
    for(const side of [-1,1]){
      box(m,[0,.04,side*.626],[.98,.42,.02],shade(paint,.67));
      box(m,[-.21,.13,side*.645],[.38,.065,.018],band);
      for(let bit=0;bit<6;bit++){
        const mark=id&(1<<bit)?band:steel;
        box(m,[-.36+.12*bit,-.033,side*.646],[.071,.089,.019],mark);
      }
      for(let j=0;j<13;j++){
        const x=(rand()-.5)*1.05,y=-.26-rand()*.11,w=.012+rand()*.06;
        quad(m,[x,y,side*.623],[x+w,y+.01,side*.623],[x+w*.8,y+.017,side*.623],[x,y+.007,side*.623],steel,0,[0,0,0]);
      }
    }
    box(m,[.47,.522,0],[.18,.04,.32],dark);
    for(let i=0;i<3;i++)box(m,[.47,.550,-.09+i*.09],[.10,.021,.036],i===0?ice:band,i===0?.65:0);
    if(enamel){
      for(const side of [-1,1]){
        freightTrim(m,side,paint,rand);
        // Skids take the load on the four feet. The indented end plates
        // protect the lifting handles while cans slide along the freight bed.
        box(m,[0,-.55,side*.43],[1.53,.06,.11],steel);
        box(m,[0,-.584,side*.43],[1.33,.012,.07],dark);
        box(m,[side*.872,.03,0],[.024,.59,.83],shade(paint,.64));
        for(const z of [-.26,.26]){
          tube(m,[side*.875,.15,z],[side*.92,.23,z],.033,.033,titanium,10);
          box(m,[side*.893,-.18,z],[.024,.107,.057],titanium);
        }
        tube(m,[side*.92,.23,-.26],[side*.92,.23,.26],.035,.035,steel,12);
        for(let row=0;row<3;row++)box(m,[side*.894,-.12+row*.069,0],[.033,.034,.34],charcoal);
      }
      box(m,[0,-.506,0],[1.16,.03,.60],steel);
      box(m,[0,-.527,0],[1.02,.025,.48],shade(paint,.78));
      for(const x of [-.46,.46])for(const z of [-.19,.19])
        tube(m,[x,-.548,z],[x,-.539,z],.022,.023,titanium,6);
    }
    return m;
  }
  function recoveryCase(variant){
    const m=mesh(),paint=['#b5864a','#96b3bc','#6d8975'][variant];
    box(m,[0,0,0],[1.65,1.04,1.25],paint);
    for(const x of [-.63,.63]){
      box(m,[x,0,0],[.12,1.12,1.32],titanium);
      for(const z of [-.52,.52])box(m,[x,-.56,z],[.25,.12,.24],charcoal);
    }
    box(m,[0,.54,0],[.78,.05,.54],steel);
    for(const x of [-.27,0,.27])box(m,[x,.58,0],[.06,.03,.44],variant===1?ice:titanium);
    box(m,[.69,.48,.64],[.18,.13,.08],ice,.65);
    return m;
  }
  function timingRecorder(){
    const m=mesh();
    box(m,[0,0,0],[.57,.39,.4],'#c28b4d');
    for(const x of [-.23,.23])box(m,[x,0,0],[.055,.42,.42],steel);
    box(m,[0,.09,.21],[.24,.05,.025],ice,.65);
    tube(m,[-.15,.21,0],[-.15,.30,0],.025,.025,charcoal);
    tube(m,[.15,.21,0],[.15,.30,0],.025,.025,charcoal);
    tube(m,[-.15,.30,0],[.15,.30,0],.026,.026,titanium);
    return m;
  }
  function coastPilotLight(){
    // A station-keeping buoy. The origin is the centre of the amber optic.
    const m=mesh(),paint='#d6792a';
    disc(m,-2.85,-2.24,.82,1.26,charcoal);
    disc(m,-2.24,-1.48,1.26,1.26,paint);
    disc(m,-2.04,-1.82,1.29,1.29,titanium);
    disc(m,-1.48,-.82,1.26,.68,dark);
    disc(m,-.74,.74,.76,.76,'#ffbf49',16,1);
    for(const sign of [-1,1]){
      disc(m,sign*.8-.1,sign*.8+.1,1.03,1.03,steel,16);
      for(let i=1;i<=2;i++)disc(m,sign*i*.26-.035,sign*i*.26+.035,.81,.81,'#fff6bb',16,1);
    }
    disc(m,.9,1.23,.85,.52,paint);
    disc(m,1.23,1.37,.53,.53,titanium);
    for(let i=0;i<4;i++){
      const a=i*TAU/4;
      tube(m,radial(a,.94,-.74),radial(a,.94,.74),.06,.06,dark,6);
      tube(m,radial(a,.85,-2.63),radial(a,1.75,-1.5),.13,.13,steel,6);
      tube(m,radial(a,1.75,-1.5),radial(a,.91,-.84),.13,.09,titanium,6);
      tube(m,radial(a,1.59,-1.49),radial(a,2.1,-1.49),.19,.31,charcoal);
    }
    return m;
  }
  function channelBeacon(){
    const m=mesh(),copper='#aa7851';
    tube(m,[0,-.9,0],[0,-.62,0],.54,.39,charcoal,10);
    tube(m,[0,-.63,0],[0,.62,0],.19,.15,titanium,10);
    tube(m,[0,.49,0],[0,.58,0],.40,.40,copper,10);
    tube(m,[0,.57,0],[0,.99,0],.28,.23,ice,10,.95);
    tube(m,[0,1,0],[0,1.12,0],.36,.21,steel,10);
    for(let i=0;i<4;i++){
      const a=i*TAU/4;
      tube(m,radial(a,.45,-.7),radial(a,.89,-.09),.075,.06,copper,7);
      tube(m,radial(a,.89,-.09),radial(a,.19,.33),.06,.055,steel,7);
    }
    return m;
  }
  function miningCharge(){
    const m=mesh();
    tube(m,[0,-.6,0],[0,.45,0],.64,.64,charcoal,8);
    tube(m,[0,.45,0],[0,.68,0],.64,.35,steel,8);
    for(let i=0;i<8;i++){const angle=TAU*i/8;
      tube(m,radial(angle,.48,.12),radial(angle,1.15,i%2?-.23:.28),.12,.055,titanium,6);
    }
    box(m,[0,.73,0],[.23,.11,.23],amber,.9);return m;
  }
  function constructionCoil(stage){
    const m=mesh(),point=(a,r,z)=>[Math.sin(a)*r,Math.cos(a)*r,z];
    const bays=24,completed=stage==='gantry'?14:stage==='spine'?19:22;
    for(let i=0;i<completed;i++){
      const a=TAU*i/bays,b=TAU*(i+1)/bays,mid=(a+b)/2;
      for(const side of [-1,1]){
        const z=side*.39;
        tube(m,point(a,2.20,z),point(b,2.20,z),.066,.066,titanium,8);
        tube(m,point(a,1.84,z),point(b,1.84,z),.085,.085,steel,8);
        tube(m,point(a,2.20,z),point(b,1.84,z),.039,.039,'#a57945',6);
        tube(m,point(mid,1.85,-z),point(mid,2.18,z),.044,.044,steel,6);
      }
      tube(m,point(a,2.20,-.39),point(a,2.20,.39),.065,.065,titanium,8);
      if(i%3===0){
        tube(m,point(mid,1.96,-.49),point(mid,1.96,.49),.19,.19,'#586671',10);
        tube(m,point(mid,1.96,.48),point(mid,1.96,.53),.125,.125,amber,8,.7);
      }
      if(stage==='wired'&&i%3!==0){
        for(const z of [-.23,-.11,.01,.13,.25])tube(m,point(a,1.9,z),point(b,1.9,z),.052,.052,'#aa7853',8);
      }
    }
    return m;
  }
  function brokenOreCoil(fracture=false,sleeve=0){
    const m=mesh(),point=(a,r,z)=>[Math.sin(a)*r,Math.cos(a)*r,z];
    const iron=['#675951','#695f57','#434948','#88705d'],copper='#a46a43';
    // The two rails shear off at different angles. Empty segments are open
    // space for a ship or projectile, including in the software renderer.
    for(const side of [-1,1]){
      const z=side*.34;
      for(let i=0;i<32;i++){
        // The second debris trail lost a longer quadrant and the opposite lower rail.
        const missing=fracture?i>=13&&i<(side===1?23:19)||i>=29&&i<=31:i>=4&&i<(side===1?10:8)||i>=23&&i<=24;
        if(missing)continue;
        const a=i*TAU/32,b=(i+1)*TAU/32,mid=(a+b)*.5;
        tube(m,point(a,1.87,z),point(b,1.87,z),.094,.094,iron[i%4],7);
        tube(m,point(a,2.24,z),point(b,2.24,z),.075,.075,iron[(i+2)%4],6);
        tube(m,point(a,2.24,z),point(b,1.87,z),.036,.036,copper,6);
        tube(m,point(a,1.87,z),point(a,2.24,z),.043,.043,steel,6);
        if(!sleeve)tube(m,point(a,2.04,z+side*.07),point(b,2.04,z+side*.07),.032,.032,copper,7);
        else{
          // Replace the plain bus with a sleeved conductor. Stay within
          // the steel rail envelope, including at the broken ends.
          const jacket=point(a,2.04,z+side*.07),end=point(b,2.04,z+side*.07);
          const band=(u,v,r,color)=>tube(m,add(jacket,scale(sub(end,jacket),u)),add(jacket,scale(sub(end,jacket),v)),r,r,color,12);
          const finish=['#b8834c','#bf945a','#98643b','#d8aa68','#709082'][(i*7+sleeve+side)%5];
          band(0,1,.044,'#443b34');band(.08,.92,.063,finish);
          for(const t of [.075,.86]){
            band(t,t+.06,.073,'#524940');
            band(t+.014,t+.029,.075,'#e4bd7c');
          }
          // The live sleeve has a pair of ceramic feedthroughs. One
          // section on the split specimen shows a dark brazing line.
          if(sleeve===7&&i===2)for(const t of [.32,.61])band(t,t+.09,.08,'#dfd7b5');
          if(sleeve===6&&i===4)band(.38,.406,.066,'#4a302b');
          if(i%3===0)for(const radius of [1.87,2.24]){
            const foot=point(a,radius,z+side*.055);
            tube(m,foot,point(a,radius,z+side*.117),.075,.065,'#383945',8);
            tube(m,point(a,radius,z+side*.117),point(a,radius,z+side*.128),.044,.04,steel,6);
          }
        }
        if(side===1&&i%2===0){
          tube(m,point(mid,2.06,-z),point(mid,2.06,z),.10,.10,iron[i%4],8);
          tube(m,point(a,2.24,-z),point(b,2.24,z),.047,.047,titanium,6);
        }
      }
      for(const i of fracture?[13,29]:[4,23]){
        const a=i*TAU/32;
        for(let j=0;j<4;j++)tube(m,point(a,1.87+j*.10,z),point(a+.065+.025*(j%3),1.78+j*.14,z+side*.08*j),.037,.013,copper,5);
      }
    }
    return m;
  }
  // Sol's two-sided glass inserts sit in the outer bus bar of a timing
  // sector. Local +Z is the plane normal. Both faces stay outside the bore.
  function quayLens(){
    const m=mesh();
    for(const side of [-1,1]){
      const rim=(a,b,r,s,col,e=0)=>tube(m,[0,0,a*side],[0,0,b*side],r,s,col,20,e);
      rim(.039,.055,.048,.045,'#343f45');
      rim(.055,.063,.045,.043,'#ad8761',.14);
      rim(.063,.068,.039,.038,'#182737');
      rim(.068,.073,.035,.032,'#acf1fa',.82);
      rim(.073,.077,.032,.022,'#fffdf1',1);
      for(let i=0;i<8;i++){
        const x=.042*Math.cos(i*TAU/8),y=.042*Math.sin(i*TAU/8);
        tube(m,[x,y,side*.061],[x,y,side*.066],.002,.0017,'#e1d9c1',6,.2);
      }
    }
    return m;
  }
  // Grid study in docs/reference/wager. Units are multiples of the clear
  // scoring radius. Keep the segmented chords clear even on the inside
  // surface. Both faces are working instruments (the course doubles back).
  function wagerFrame(signal,near){
    const m=mesh(),fine=near===true,distant=near==='far';
    const active=signal==='active',next=signal==='next',rnd=grow(31997);
    const point=(a,r,z)=>[Math.sin(a)*r,Math.cos(a)*r,z];
    const black='#191c20',iron='#353438',brass='#9c784e',silver='#b4a998';
    const panel=['#928b7c','#908375','#aa9d8c','#636463','#746458','#886742'];
    function casting(a,b,r,R,z,Z,c,e=0){
      const at=t=>[point(t,r,z),point(t,R,z),point(t,R,Z),point(t,r,Z)];
      const l=at(a),h=at(b),center=midway(mean(l),mean(h));
      join(m,l,h,c,e);cap(m,l,c,e,center);cap(m,h,c,e,center);
    }
    function strip(a,b,r,R,z,c,e=0){
      for(const side of [-1,1]){
        const p=point(a,r,z*side);
        quad(m,p,point(b,r,z*side),point(b,R,z*side),point(a,R,z*side),c,e,[p[0],p[1],0]);
      }
    }
    function strut(a,r,z,b,R,Z,w,c,n=4,e=0){tube(m,point(a,r,z),point(b,R,Z),w,w,c,n,e)}
    for(let i=0;i<48;i++){
      const a=TAU*i/48,b=TAU*(i+1)/48,mid=(a+b)/2;
      const blue=next&&i%6<3,hot=active||blue;
      const glass=active?'#ff821b':blue?'#43bfff':next?'#244564':'#925328';
      const core=active?'#ffcd69':blue?'#c3faff':glass;
      const plate=panel[Math.floor(rnd()*panel.length)];
      const covered=i%7!==2&&i%7!==3;
      if(distant){
        strip(a,b,1.006,1.237,.043,covered?iron:black);
        strip(a+.004,b-.004,1.009,1.077,.052,hot?core:glass,hot?.99:.22);
        const l=point(a,1.005,-.05),h=point(b,1.005,-.05);
        quad(m,l,h,point(b,1.005,.05),point(a,1.005,.05),glass,hot?.94:.24,point(mid,1.06,0));
        continue;
      }
      // Armoured raceway with two independent banks of lamps. Dark
      // vertical baffles divide the chambers. Keep the bore lit on edge.
      casting(a,b,1.005,1.097,-.048,.048,iron);
      casting(a+.003,b-.003,1.004,1.012,-.033,.033,glass,hot?.88:.16);
      strip(a+.004,b-.004,1.012,1.072,.049,black);
      for(const r of [1.014,1.046]){
        strip(a+.005,b-.005,r,r+.024,.050,glass,hot?.94:.22);
        if(hot)strip(a+.007,b-.007,r+.006,r+.015,.051,core,1);
      }
      casting(a-.004,a+.004,1.009,1.103,-.06,.06,black);
      casting(a,b,1.078,1.088,-.055,.055,brass);
      // Open radial girders and lower spine, alternating with removable
      // covers. The rails have real depth in profile as the pilot passes.
      casting(a,b,1.202,1.225,-.038,.038,iron);
      casting(a-.006,a+.006,1.094,1.231,-.047,.047,black);
      if(covered){
        casting(a+.003,b-.003,1.102,1.211,-.047,.047,plate);
        strip(a+.005,b-.005,1.106,1.114,.048,'#564943');
      }else{
        for(const side of [-1,1]){
          strut(a,1.2,side*.036,mid,1.098,side*.036,.009,'#81786a');
          strut(mid,1.098,side*.036,b,1.2,side*.036,.009,'#615e54');
        }
      }
      if(!fine)continue;
      casting(a,b,1.073,1.076,-.059,.059,black);
      casting(a,b,1.008,1.011,-.055,.055,silver);
      strip(a-.002,a+.002,1.01,1.084,.061,brass);
      strip(a+.003,b-.003,1.098,1.102,.049,silver);
      for(const side of [-1,1]){
        const z=side*.047;
        strut(a,1.244,z,b,1.244,z,.0038,brass);
        strut(a,1.219,z,a,1.244,z,.0048,silver);
        strut(a,1.232,z*.14,mid,1.252,z*.32,.0045,black);
        strut(mid,1.252,z*.32,b,1.232,z*.14,.0045,black);
        strut(a,1.091,z,b,1.091,z,.0045,brass);
      }
      if(covered){
        for(const t of [a+.011,b-.011])for(const r of [1.125,1.19]){
          strip(t-.004,t+.004,r-.005,r+.005,.0483,black);
          strip(t-.002,t+.002,r-.002,r+.002,.0486,silver);
        }
        if(i%4===0){
          strip(mid-.032,mid+.032,1.123,1.175,.049,'#504338');
          for(let j=0;j<6;j++)strip(mid-.028,mid+.028,1.128+.008*j,1.132+.008*j,.050,black);
        }
      }
      if(i%3===1){
        casting(mid-.023,mid+.023,1.181,1.248,-.065,.065,black);
        strip(mid-.019,mid+.019,1.184,1.232,.067,plate);
        strip(mid-.013,mid+.013,1.194,1.21,.068,glass,hot?1:.28);
      }
    }
    if(!distant)for(let i=0;i<8;i++){
      const a=i*TAU/8;
      casting(a-.039,a+.039,1.133,1.289,-.074,.074,black);
      strip(a-.033,a+.033,1.153,1.277,.075,'#766451');
      strip(a-.03,a+.03,1.19,1.254,.076,iron);
      for(let j=-1;j<=1;j++){
        const t=a+j*.016;
        strip(t-.005,t+.005,1.211,1.236,.077,next?'#53caff':'#ff961e',active||next?.99:.38);
      }
      // Two aerials and a return lead share the same weatherproof foot.
      strut(a+.022,1.27,0,a+.022,1.387,0,.006,silver);
      strut(a-.021,1.27,0,a-.021,1.342,0,.0035,iron);
      strut(a+.022,1.379,0,a+.022,1.393,0,.008,'#ff5d1c',6,.98);
      if(fine){
        casting(a+.008,a+.036,1.285,1.315,-.028,.028,brass);
        casting(a-.064,a-.035,1.173,1.254,-.055,.055,iron);
        for(const side of [-1,1]){
          const z=side*.066;
          strut(a-.03,1.237,z,a-.08,1.277,z,.005,black);
          strut(a-.08,1.277,z,a-.14,1.222,z,.005,black);
          strut(a+.015,1.282,side*.01,a+.022,1.37,0,.0025,brass);
          strut(a-.02,1.167,z,a-.02,1.167,side*.081,.009,silver,8);
        }
      }
    }
    return m;
  }
  // Orthographic depth from the evening sun. Store height in 1/20 terrain
  // units (1 metre). A column of sunlight reaches the wash at x+2y, z-1.25y.
  // The camera crosses the whole valley, so bake this once in terrain space.
  function goldenSunMap(terrain){
    const w=1024,h=1536,x0=-25.6,z0=-16,density=20,pixels=new Uint8Array(w*h);
    const raster=points=>{
      for(let i=0;i<points.length;i+=9){
        const a=points[i+1],b=points[i+4],c=points[i+7];
        const x=(points[i]+2*a-x0)*density-.5,z=(points[i+2]-1.25*a-z0)*density-.5;
        const bx=(points[i+3]+2*b-x0)*density-.5,bz=(points[i+5]-1.25*b-z0)*density-.5;
        const cx=(points[i+6]+2*c-x0)*density-.5,cz=(points[i+8]-1.25*c-z0)*density-.5;
        const lo=Math.max(0,Math.ceil(Math.min(x,bx,cx))),hi=Math.min(w-1,Math.floor(Math.max(x,bx,cx)));
        const top=Math.max(0,Math.ceil(Math.min(z,bz,cz))),bottom=Math.min(h-1,Math.floor(Math.max(z,bz,cz)));
        const det=(bx-x)*(cz-z)-(bz-z)*(cx-x);
        if(Math.abs(det)<1e-7||hi<lo||bottom<top)continue;
        for(let row=top;row<=bottom;row++)for(let col=lo;col<=hi;col++){
          const u=((col-x)*(cz-z)-(row-z)*(cx-x))/det,v=((row-z)*(bx-x)-(col-x)*(bz-z))/det;
          if(u<0||v<0||u+v>1)continue;
          const index=row*w+col,level=Math.round((a+(b-a)*u+(c-a)*v+2)*density);
          pixels[index]=Math.min(255,Math.max(pixels[index],level));
        }
      }
    };
    raster(terrain.p);
    // Use the deck slab and receiving shed as occluders. The lab interior
    // and thin rigging are smaller than the terrain shadow texels.
    const works=mesh(),cx=1.3*Math.sin(895/180);
    box(works,[cx,-.0695,42.75],[3.9,.13,7.1],steel);
    box(works,[cx,.6,45.4],[3.6,1.2,1.95],steel);
    raster(works.p);
    return {w,h,x0,z0,density,pixels,revision:1};
  }
  function goldenCanyon(detailed){
    const count=detailed?402:106,m=mesh(),sections=Array.from({length:count},(_,i)=>-12+i*72.2/(count-1));
    const strata=['#aa8065','#a77d65','#b79374','#9d7460','#bc9377'];
    const axis=z=>1.3*Math.sin(z/9);
    // The dry wash, talus and walls share vertices along each bank.
    const bank=(z,side)=>axis(z)+side*(3.6+.62*Math.sin(z*.33+side)+.42*Math.sin(z*.94+side));
    const bed=(x,z)=>-.65+.12*Math.sin(z*.75+x*.63)+.08*Math.sin(x*1.8+z*.36);
    const floor=sections.map(z=>Array.from({length:10},(_,j)=>{
      const x=bank(z,-1)+(bank(z,1)-bank(z,-1))*j/9;
      return [x,bed(x,z),z];
    }));
    for(let i=0;i<sections.length-1;i++)for(let j=0;j<9;j++)
      quad(m,floor[i][j],floor[i+1][j],floor[i+1][j+1],floor[i][j+1],'#bc9b79');
    for(const side of [-1,1]){
      const grid=sections.map(z=>{
        const edge=bank(z,side),foot=bed(edge,z),h=3.1+.85*Math.sin(z*.31+side)+.63*Math.cos(z*.70-side);
        return Array.from({length:24},(_,j)=>{
          const f=Math.min(1,j/19),ledge=.18*Math.sin(f*40+side+.7*Math.sin(z*.39));
          const shoulder=j>19?(j-19)*1.5:0;
          const crack=.17*Math.sin(z*2.2+f*8)+.13*Math.sin(z*3.5-f*11)
            +.12*Math.tanh(4*Math.sin(z*6.25+side+f))+.055*Math.cos(z*10.3+f*27);
          return [edge+side*(3*f+f*(ledge+crack)+shoulder),foot+h*f+.16*f*Math.sin(z*1.6+f*9)-shoulder*.09,z];
        });
      });
      for(let i=0;i<grid.length-1;i++)for(let j=0;j<grid[i].length-1;j++){
        const a=grid[i][j],b=grid[i+1][j],c=grid[i+1][j+1],d=grid[i][j+1];
        quad(m,a,b,c,d,strata[Math.floor(j/3)%strata.length],0,[side*27,-8,a[2]]);
      }
    }
    // Flanking mesas continue to the horizon on each bend. Keep the
    // near skirts below the bank and tie the far ridges into the floor.
    const relief=grow(19007);
    for(const side of [-1,1]){
      let last;
      const n=detailed?264:85;
      for(let i=0;i<=n;i++){
        const z=-24+132*i/n,u=side*1.8+z*.25;
        const row=Array.from({length:detailed?39:17},(_,k)=>{
          const t=k/(detailed?38:16),distance=9+100*t*t+2*Math.sin(u*2.36+t*t*14);
          const front=Math.sin(u+.47*distance)+.52*Math.sin(2.31*u-.28*distance);
          const ridge=.52+.3*Math.cos(u*.6+distance*.27)+.18*Math.sin(1.4*distance-u);
          const h=(1.6+Math.sqrt(distance)*(.17+.85*ridge)+front*1.1+relief()*.69)
            *Math.min(1,Math.max(0,(distance-10)/18));
          return [side*distance+axis(z),k===0?-1.4:h,z+.32*front];
        });
        if(last)for(let k=1;k<row.length;k++)
          quad(m,last[k-1],last[k],row[k],row[k-1],strata[k%5],0,[side*15,-98,z]);
        last=row;
      }
    }
    // The far rim has several separate escarpments. Their crowns occlude
    // one another as the aircraft descends below the nearest terrace.
    const rock=grow(24710);
    for(let layer=0;layer<3;layer++){
      let previous;
      const n=detailed?284:106;
      for(let j=0;j<=n;j++){
        const x=-130+260*j/n,phase=x*.083+layer*3.74;
        const height=5+layer*3+1.7*Math.sin(phase)+.95*Math.sin(phase*3.8)
          +.6*Math.sin(phase*9.1)+rock()*.84;
        const edge=58+13*layer+3*Math.sin(x*.13+layer)+.9*Math.sin(phase*6.8);
        const ridge=[[-.32,-2],[.53,1.4],[.68,2.1],[.92,2.28],[1,2.8],[.84,5]].map(([h,d])=>
          [x,height*h-.6,edge+d+rock()*.26]);
        if(previous)for(let k=0;k<ridge.length-1;k++)
          quad(m,previous[k],previous[k+1],ridge[k+1],ridge[k],shade(strata[(layer+k)%5],.8+rock()*.28),0,[x,0,edge+12]);
        previous=ridge;
      }
    }
    // Jointed outcrops rise through the bank, with broad talus skirts
    // and narrow caps broken by the same vertical cracks as the layers below.
    const courses=[[0,1.68],[.18,1.29],[.41,.93],[.49,.81],[.54,.83],[.77,.7],[.89,.67],[.97,.60],[1,.46]];
    for(let i=0;i<(detailed?310:85);i++){
      const z=-6+rock()*65,side=i%2?1:-1;
      const x=axis(z)+side*(5.15+rock()*5.8),r=.45+rock()*1.6;
      const h=.85+rock()*3.72+.62*Math.sin(z*.72);
      const shear=rock()*.7-.35,tilt=rock()*.33-.16;
      const strataShift=rock()*.27-.135;
      const corners=Array.from({length:detailed?16:7},(_,k)=>{
        const a=TAU*(k+rock()*.44)/(detailed?16:7),w=r*(.63+rock()*.48);
        return [w*Math.cos(a),rock()*.38,w*Math.sin(a)];
      });
      let low;
      for(const [index,[height,width]] of courses.entries()){
        const f=height+strataShift*Math.sin(height*Math.PI);
        const rim=corners.map(([dx,dy,dz])=>{
          const w=width*(.91+rock()*.18);
          return [x+dx*w+shear*f,-1.08+h*f+dy+rock()*.06+tilt*dz,z+dz*w];
        });
        if(low)join(m,low,rim,shade(strata[(i+index)%5],.92+rock()*.19));
        low=rim;
      }
      cap(m,low,'#d7aa83',0,[x,0,z]);
    }
    // A sandstone bench projects from the left bank under the receiving
    // apron. Its toe runs below the wash. Stop below the deck and keep
    // clear of the drive on the left of the incoming flight.
    const pad=axis(895/20);
    const ledges=[[-.98,.51],[-.64,.41],[-.40,.26],[-.27,.18],[-.196,.19],[-.16,.13]];
    const shelf=Array.from({length:detailed?101:38},(_,j)=>{
      const u=j/(detailed?100:37),a=(u-.5)*Math.PI;
      const x=pad-3.51+3.36*Math.cos(a),z=42.72+4.14*Math.sin(a);
      const chip=.042*Math.sin(31*a)+.064*Math.sin(13*a);
      return ledges.map(([y,reach],k)=>{
        const offset=reach+chip+.021*Math.sin(7*a+k);
        return [x+offset*Math.cos(a),y+.012*Math.sin(z*4+k),z+offset*Math.sin(a)];
      });
    });
    for(let j=1;j<shelf.length;j++){
      const a=shelf[j-1],b=shelf[j];
      for(let k=1;k<ledges.length;k++)
        quad(m,a[k-1],b[k-1],b[k],a[k],strata[k-1],0,[pad-5,-.6,42]);
      const back=q=>[pad-5.3,-.22,q[2]];
      quad(m,a.at(-1),b.at(-1),back(b.at(-1)),back(a.at(-1)),'#bc8969',0,[pad-3,-1,42]);
    }
    // Outward continuation of the cliff under the loading apron. Leave
    // the near row of iron piers exposed over the drop to the dry wash.
    const buttress=grow(4788);
    for(let i=0;i<(detailed?35:14);i++){
      const x=pad-2.97-2.34*buttress(),z=39.22+7.1*buttress();
      // Keep the crowns below the ray from the sun to the wash.
      const h=Math.min(1+.32*(pad-x),1.28+.75*(pad-x-2.5)+.76*buttress());
      const w=.32+.47*buttress();
      let old;
      for(const [f,width] of [[0,1.54],[.44,1],[.77,.93],[.83,.99],[.96,.88],[1,.61]]){
        const rim=Array.from({length:9},(_,k)=>{
          const a=k*TAU/9,s=w*width*(.82+.21*buttress());
          return [x+s*Math.cos(a),-1+h*f+.06*buttress(),z+s*Math.sin(a)];
        });
        if(old)join(m,old,rim,strata[i%5]);
        old=rim;
      }
      cap(m,old,'#c29978',0,[x,0,z]);
    }
    // Scree and detached blocks break up the foot of each bluff.
    const rand=grow(57013);
    for(let i=0;i<(detailed?1300:164);i++){
      const z=-10+rand()*67,side=i%2?-1:1,x=bank(z,side)-side*(rand()**2)*1.7;
      const r=.03+.32*rand()**3,y=bed(x,z)-r*.4,az=rand()*TAU;
      const ring=outer=>Array.from({length:6},(_,j)=>[x+Math.cos(az+j*TAU/6)*r*outer*(.78+.33*rand()),y+(outer===1?0:r*(.4+.62*rand())),z+Math.sin(az+j*TAU/6)*r*outer]);
      const base=ring(1),top=ring(.72),color=strata[i%5];
      join(m,base,top,color);cap(m,top,color,0,[x,y-.1,z]);
    }
    // Share normals on eroded slopes while keeping the corners of
    // hard ledges and detached blocks sharp. Hash only coincident points.
    if(detailed){
      const sums=new Map(),keys=new Float64Array(m.p.length/3);
      for(let i=0;i<m.p.length;i+=3){
        const key=Math.round(m.p[i]*1000)*4e10+Math.round(m.p[i+1]*1000)*2e5+Math.round(m.p[i+2]*1000);
        keys[i/3]=key;
        let sum=sums.get(key);
        if(!sum)sums.set(key,sum=[0,0,0]);
        for(let k=0;k<3;k++)sum[k]+=m.n[i+k];
      }
      for(let i=0;i<m.p.length;i+=3){
        const n=m.n.slice(i,i+3),average=unit(sums.get(keys[i/3]));
        if(dot(n,average)<.56)continue;
        const soft=unit(add(scale(n,.27),scale(average,.73)));
        for(let k=0;k<3;k++)m.n[i+k]=soft[k];
      }
      m.sunMap=goldenSunMap(m);
    }
    return m;
  }
  function goldenBluff(){
    // The loading shed sits under a lip in the rock. Continue that same surface
    // over the roof and down either side, keeping the incoming flight path open.
    const m=mesh(),columns=Array.from({length:43},(_,i)=>(i-21)*5.8);
    const grid=columns.map(x=>{
      const side=Math.abs(x),sill=Math.min(1,Math.max(0,(41-side)/8));
      const face=-12+Math.sin(x*.13)*3+Math.cos(x*.047)*5;
      const crest=45+8*Math.cos(x*.046)+4*Math.sin(x*.13);
      return [[face-12, -10],[face-8,4],[face-5,13],[face-1.4,19],[face,25],
        [face+2,29],[face+8,35],[face+16,crest],[face+30,crest+3],[face+72,crest-4],[face+115,9]].map(([z,y],j)=>{
          // Meet the crown tangentially. Pushing the lowest vertices eight
          // metres behind it folded the side seam into a sunlit triangle.
          if(j<4){y+=(24.7-y)*sill;z+=(face-z)*sill}
          return [x/20,y/20,z/20];
        });
    });
    for(let i=0;i<grid.length-1;i++)for(let j=0;j<grid[i].length-1;j++)
      quad(m,grid[i][j],grid[i][j+1],grid[i+1][j+1],grid[i+1][j],j%3?'#ae826d':'#a47b62',0,[0,-1,4]);
    return m;
  }
  function goldenCutFace(){
    const m=mesh(),rand=grow(74806),stone='#a17a60';
    m.materialScale=.16;
    // Divide the excavated wall along bedding and vertical joints. A hard bed
    // projects beyond the friable seam below it and casts a lip in silhouette.
    const xs=Array.from({length:157},(_,j)=>-34+(j===0||j===156?j:j+(rand()-.5)*.48)*68/156);
    const beds=[8.25,9.21,10.66,11.05,12.40,13.12,13.66,15.17,16.23,16.62,
      17.41,18.76,19.58,20.02,21.44,22.23,23.08,24.25];
    const bedsAt=(x,height)=>{
      const edge=clamp(Math.min(height-8.25,24.25-height)/3.5,0,1);
      const fracture=.38*Math.tanh((x+14-height*.27)*1.45)-.27*Math.tanh((x-5+height*.18)*1.7);
      return height+edge*(.52*Math.sin(.12*x+.07*height)+.14*Math.sin(.43*x-.21*height)+x*.0078+fracture);
    };
    const base=(x,y)=>30.92+.68*Math.sin(x*.18+y*.074)+.36*Math.sin(x*.31-y*.22);
    const rows=[],colors=[];
    const row=(h)=>xs.map(x=>{const y=bedsAt(x,h);return [x,y,base(x,y)+.32]});
    rows.push(row(beds[0]));
    for(let i=1;i<beds.length;i++){
      const bottom=beds[i-1],top=beds[i],height=top-bottom;
      const breaks=[];
      for(let x=-39;x<39;x+=1.8+rand()*4.6)
        breaks.push({x,lean:(rand()-.5)*1.1,depth:.18+rand()*.47,offset:(rand()-.5)*.70});
      const hard=.29+rand()*.65;
      const palette=['#a78163','#ab866d','#937561','#b58d69','#8b705d'];
      const bedColor=palette[Math.floor(rand()*palette.length)];
      for(const [t,step,tone] of [[.12,.30,.68],[.23,1,.80],[.79,.89,1],[.93,1.02,1.09]]){
        rows.push(xs.map(x=>{
          const y=bedsAt(x,bottom+height*t);
          let nearest=Infinity,joint,block;
          for(const mark of breaks){
            const d=x-mark.x-mark.lean*(t-.5);
            if(d>=0)block=mark;
            if(Math.abs(d)<nearest){nearest=Math.abs(d);joint=mark}
          }
          const worn=.12*Math.sin(x*1.4+t*2+i)+.055*Math.sin(x*3.3-y);
          const notch=(joint?.depth||0)*Math.max(0,1-nearest/.44);
          const exposure=.16+.84*(.5+.5*Math.sin(x*.27+i*1.97+.65*Math.sin(x*.54-i)));
          return [x,y,base(x,y)-hard*step*exposure+(block?.offset||0)+worn+notch];
        }));
        colors.push(shade(bedColor,tone));
      }
      rows.push(row(top));colors.push(shade(bedColor,.81));
    }
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<xs.length-1;j++)
      quad(m,rows[i][j],rows[i+1][j],rows[i+1][j+1],rows[i][j+1],colors[i]);
    const rim=[...rows[0],...rows.slice(1).map(r=>r.at(-1)),...rows.at(-1).slice(0,-1).reverse(),...rows.slice(1,-1).reverse().map(r=>r[0])];
    const behind=rim.map(([x,y])=>[x,y,35.5]);join(m,rim,behind,stone);
    quad(m,[-34,8.25,35.5],[34,8.25,35.5],[34,24.25,35.5],[-34,24.25,35.5],stone,0,[0,13,31]);
    return m;
  }
  function fieldCaseShell(m,p,size,r,paint){
    const [w,h,d]=size,b=Math.min(h*.22,r*.34);
    const loop=(y,inset)=>Array.from({length:24},(_,i)=>{
      const k=Math.floor(i/6),a=(k+i%6/5)*Math.PI/2,dx=k===0||k===3?1:-1,dz=k<2?1:-1;
      return [p[0]+dx*(w/2-r)+Math.cos(a)*(r-inset),p[1]+y,p[2]+dz*(d/2-r)+Math.sin(a)*(r-inset)];
    });
    const rings=[loop(-h/2,b),loop(-h/2+b,0),loop(h/2-b,0),loop(h/2,b)];
    for(let j=1;j<rings.length;j++)join(m,rings[j-1],rings[j],paint);
    cap(m,rings[0],paint,0,p);cap(m,rings[3],paint,0,p);
  }
  function fieldPageUV(page,u,v){
    const [x,y]=atlasQuarter(page,u,v);return [x*.5,y];
  }
  function fieldAwning(m){
    // The field log is kept under a salt-stained fly, tensioned between four
    // bolt-down standards. Leave the approach to the table open to the crew.
    const iron='#5d6259',canvas='#ad9a72',thread='#8f7857',w=2.23;
    const corner=(sx,sz)=>[sx*w,sz<0?2.92:3.24,sz<0?-.56:2.83];
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const [x,h,z]=corner(sx,sz);
      fieldCaseShell(m,[x,.037,z],[.29,.074,.31],.035,iron);
      for(const a of [-1,1])tube(m,[x+a*.094,.072,z-.092],[x+a*.094,.09,z-.092],.024,.024,'#a8a293',6);
      tube(m,[x,.07,z],[x,1.80,z],.052,.048,iron,14);
      tube(m,[x,1.78,z],[x,h+.035,z],.035,.029,'#aba698',14);
      tube(m,[x,1.67,z],[x,1.77,z],.062,.064,'#8d7353',12);
      tube(m,[x-.097,h,z],[x+.097,h,z],.047,.047,iron,12);
    }
    const point=(u,v)=>{
      const sag=Math.sin(Math.PI*u),span=Math.sin(Math.PI*v);
      const ripple=.022*Math.sin(u*38+v*7)*sag*span;
      return [(2*u-1)*w,2.92+.32*v-.33*sag-.19*span+ripple,-.56+3.39*v];
    };
    // The tensioned perimeter and the shallow ridges are visible from above
    // and from the pilot's eye level beside the table.
    const nx=24,nz=18,first=m.p.length;
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const a=point(i/nx,j/nz),b=point((i+1)/nx,j/nz),c=point((i+1)/nx,(j+1)/nz),d=point(i/nx,(j+1)/nz);
      quad(m,a,d,c,b,canvas);const down=[0,-.018,0];
      quad(m,add(a,down),add(b,down),add(c,down),add(d,down),'#988768');
      for(const [edge,p,q] of [[i===0,a,d],[i+1===nx,c,b],[j===0,b,a],[j+1===nz,d,c]]){
        if(edge)quad(m,p,q,add(q,down),add(p,down),thread,0,[0,2.8,1.1]);
      }
    }
    mapSurfaceTriangles(m,first,m.p.length,(x,y,z)=>fieldPageUV(2,.05+.89*(.5+x/(2*w)),.06+.86*(z+.56)/3.39));
    for(const u of [0,.333,.667,1]){
      for(let j=0;j<nz;j++)tube(m,point(u,j/nz),point(u,(j+1)/nz),.011,.011,thread,6);
    }
    // The rear spreader carries a caged inspection lantern and its power lead.
    tube(m,corner(-1,1),corner(1,1),.044,.044,iron,12);
    const x=-1.71,z=2.83;
    tube(m,[x,3.19,z],[x,2.89,z],.012,.012,'#514a40',8);
    for(const y of [2.64,2.86])tube(m,[x,y,z],[x,y+.038,z],.104,.10,iron,16);
    tube(m,[x,2.685,z],[x,2.858,z],.065,.067,'#ffe0ab',18,.8);
    for(let i=0;i<8;i++){
      const a=i*TAU/8,dx=.092*Math.cos(a),dz=.092*Math.sin(a);
      tube(m,[x+dx,2.674,z+dz],[x+dx,2.865,z+dz],.008,.008,iron,7);
    }
    tube(m,[x,3.18,z],[-2.23,3.2,z+.043],.013,.013,'#534e42',8);
  }
  function goldenSurveyBench(){
    const m=mesh(),paint='#a58051',iron='#4b514b',canvas='#928771',brass='#bd9a62';
    m.surfaceAtlas='art/golden-field-materials.webp';m.closedSolids=true;m.materialScale=11;m.fieldTable=true;
    // Field table, with folding legs, adjustable feet, a split top and tool tray.
    for(const x of [-1.19,1.19]){
      for(const s of [-1,1]){
        tube(m,[x,.068,s*.66],[x,.935,-s*.48],.038,.045,iron,10);
        box(m,[x,.042,s*.66],[.16,.084,.21],'#373a34');
      }
      tube(m,[x-.085,.50,0],[x+.085,.50,0],.061,.061,brass,10);
    }
    box(m,[0,.91,0],[2.78,.11,1.34],iron);
    for(const s of [-1,1]){
      const start=m.p.length,cx=s*.695;
      box(m,[cx,.986,0],[1.374,.052,1.32],canvas);
      mapSurfaceTriangles(m,start,m.p.length,(x,y,z,c)=>c[1]>.99?fieldPageUV(2,.12+.71*(x-cx+.687)/1.374,.04+.81*(z+.66)/1.32):null);
    }
    box(m,[-.77,.69,.03],[.87,.32,1.04],paint);
    box(m,[-.77,.70,-.513],[.79,.24,.05],iron);
    tube(m,[-.93,.72,-.56],[-.61,.72,-.56],.023,.023,brass,8);
    // Stove, field kettle and a cup next to the paper log. The handle arches
    // over the lid and joins both ears. The spout has a recessed dark mouth.
    const kettleX=-.87,kettleZ=-.10;
    fieldCaseShell(m,[kettleX,1.064,kettleZ],[.52,.104,.48],.045,iron);
    tube(m,[kettleX+.13,1.064,kettleZ-.236],[kettleX+.13,1.064,kettleZ-.27],.032,.032,dark,20);
    box(m,[kettleX+.13,1.077,kettleZ-.269],[.009,.022,.012],'#c9b397');
    for(const dx of [-.11,-.06,-.01])box(m,[kettleX+dx,1.061,kettleZ-.240],[.026,.021,.006],'#887a60');
    for(let k=0;k<5;k++)box(m,[kettleX+.259,1.060,kettleZ-.10+k*.044],[.007,.024,.021],dark);
    tube(m,[kettleX,1.115,kettleZ],[kettleX,1.14,kettleZ],.195,.19,'#9b704b',24);
    const body=[[1.14,.155],[1.16,.185],[1.24,.203],[1.34,.186],[1.374,.155],[1.392,.139]];
    const brushed=m.p.length;
    deckContour(m,[kettleX,0,kettleZ],body.map(([y,w])=>[y,w,w]),'#a49d8f',64);
    mapSurfaceTriangles(m,brushed,m.p.length,(x,y,z,c)=>fieldPageUV(3,.11+.78*((x-kettleX)/.406+.5),.83-.67*(y-1.14)/.252));
    tube(m,[kettleX,1.393,kettleZ],[kettleX,1.415,kettleZ],.148,.116,iron,24);
    tube(m,[kettleX,1.413,kettleZ],[kettleX,1.448,kettleZ],.045,.037,'#7d5941',16);
    const arc=(a,r)=>[kettleX+Math.cos(a)*r,1.31+Math.sin(a)*r,kettleZ+.013];
    for(let i=0;i<16;i++)tube(m,arc(i*Math.PI/16,.204),arc((i+1)*Math.PI/16,.204),.016,.016,i>4&&i<11?iron:brass,8);
    tube(m,[kettleX,1.22,kettleZ-.15],[kettleX+.035,1.37,kettleZ-.294],.070,.047,'#a7a79a',16);
    tube(m,[kettleX+.035,1.37,kettleZ-.294],[kettleX+.037,1.376,kettleZ-.300],.041,.043,'#191712',24);
    const cupX=-.49;
    const lip=r=>Array.from({length:24},(_,i)=>[cupX+r*Math.cos(TAU*i/24),1.145,-.29+r*Math.sin(TAU*i/24)]);
    const cupBase=lip(.061).map(([x,y,z])=>[x,1.015,z]);
    const inner=lip(.068),outer=lip(.078),low=inner.map(([x,y,z])=>[x,.995+.064,z]);
    join(m,cupBase,outer,'#a28b6d');cap(m,cupBase,iron,0,[cupX,1.06,-.29]);
    for(let i=0;i<24;i++)quad(m,outer[i],outer[(i+1)%24],inner[(i+1)%24],inner[i],brass,0,[cupX,1.10,-.29]);
    recess(m,inner,low,'#706352');cap(m,low,'#494334',0,[cupX,1,-.29]);
    const handle=[[-.068,1.123],[-.115,1.116],[-.128,1.095],[-.119,1.065],[-.063,1.046]];
    for(let i=1;i<handle.length;i++)tube(m,[cupX+handle[i-1][0],handle[i-1][1],-.29],[cupX+handle[i][0],handle[i][1],-.29],.011,.011,brass,8);
    // Open field log with a fabric spine, a pencil and a spring clip.
    box(m,[.04,1.029,-.14],[.68,.034,.47],'#584f40',0,-.07);
    for(const s of [-1,1]){
      const x=.04+s*.165,start=m.p.length;
      box(m,[x,1.053,-.14],[.318,.021,.435],'#c9bea1');
      mapSurfaceTriangles(m,start,m.p.length,(px,y,z,c)=>c[1]>1.063?fieldPageUV(s<0?0:1,(px-x)/.318+.5,.5-(z+.14)/.435):null);
      for(const y of [1.046,1.051,1.055,1.059])box(m,[x,y,-.358],[.309,.0015,.003],'#a69876');
    }
    // The pencil rests across the leaves. Keeping its centre a radius
    // above the paper avoids the old floating tip beside the sample case.
    const pencil=t=>[-.090+.205*t,1.072,-.281+.079*t];
    tube(m,pencil(0),pencil(.10),.001,.008,'#37312c',8);
    tube(m,pencil(.10),pencil(.22),.008,.009,'#d9b785',8);
    tube(m,pencil(.22),pencil(.93),.009,.009,'#c48831',6);
    tube(m,pencil(.93),pencil(1),.009,.009,brass,12);
    // A surveyor's dividers and a 60 cm datum inlaid in the lip.
    const pin=[-.58,1.023,-.485],tip=[[-.35,1.019,-.604],[-.30,1.026,-.458]];
    for(const [i,end] of tip.entries()){
      const rear=add(pin,[0,i*.011,0]),toe=add(rear,scale(sub(end,rear),.77));
      tube(m,rear,toe,.019,.011,i?brass:titanium,6);
      tube(m,toe,end,.012,.001,titanium,7);
    }
    tube(m,[-.58,1.013,-.485],[-.58,1.052,-.485],.037,.037,brass,20);
    tube(m,[-.58,1.052,-.485],[-.58,1.060,-.485],.015,.015,iron,12);
    box(m,[.1,1.013,-.615],[.60,.002,.004],'#dfcba2');
    for(let i=0;i<=20;i++){
      const d=i%5===0?.042:i%2?.012:.022;
      box(m,[-.20+.03*i,1.013,-.615+d*.5],[.003,.002,d],'#ead7af');
    }
    for(let i=0;i<8;i++)box(m,[.45+i*.014,1.014,-.607],[.014,.003,.019],i%2?'#e7d4b0':dark);
    // Samples are logged by bore. Stamp each loose tag beside the case.
    const strokes=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
    const stamp=(x,z,n)=>{
      box(m,[x,1.015,z],[.135,.006,.078],'#d8b586');
      tube(m,[x-.05,1.018,z],[x-.05,1.020,z],.009,.009,brass,12);
      tube(m,[x-.05,1.02,z],[x-.05,1.021,z],.005,.005,iron,9);
      for(const [i,d] of String(n).split('').entries()){
        for(const c of strokes[d]){
          const [dx,dz]=[[0,2],[1,1],[1,-1],[0,-2],[-1,-1],[-1,1],[0,0]]['abcdefg'.indexOf(c)];
          box(m,[x-.016+.029*i+.009*dx,1.019,z+.010*dz],[dx?.004:.02,.001,dx?.021:.004],'#342724');
        }
      }
    };
    stamp(.536,-.465,347);stamp(.946,-.489,348);stamp(1.054,-.58,352);
    for(const sign of [-1,1]){
      const edge=sign*1.331;
      fieldCaseShell(m,[edge,.944,-.615],[.134,.147,.128],.015,'#967047');
      for(const y of [.899,.987])tube(m,[edge,y,-.672],[edge,y,-.685],.011,.011,iron,10);
    }
    // Padded carrying case. Separate cores lie in the foam with bore marks.
    const shellStart=m.p.length;
    fieldCaseShell(m,[.88,1.11,.06],[.82,.19,.83],.071,iron);
    mapSurfaceTriangles(m,shellStart,m.p.length,(x,y,z,c)=>c[2]<-.28?fieldPageUV(2,(x-.47)/.82,.2+.41*(y-1.015)/.19):null);
    fieldCaseShell(m,[.88,1.215,.06],[.76,.052,.77],.045,'#48483f');
    for(const z of [-.306,-.073,.157,.382])fieldCaseShell(m,[.88,1.250,z],[.70,.052,.06],.022,'#555449');
    const lid=m.p.length;
    fieldCaseShell(m,[.88,1.53,.472],[.83,.69,.073],.034,paint);
    mapSurfaceTriangles(m,lid,m.p.length,(x,y,z,c)=>c[2]<.46?fieldPageUV(2,(x-.465)/.83,1-(y-1.185)/.69):null);
    // Continuous convoluted foam. The softly rounded cells merge at the
    // bottom of each valley and never expose the liner between the peaks.
    const foam=(x,y)=>{
      const a=(x-.88)*81,b=(y-1.54)*76;
      return .42-.023*(.5+.5*Math.cos(a)*Math.cos(b));
    };
    const foamAt=(i,j)=>{const x=.525+i*.71/64,y=1.265+j*.53/48;return [x,y,foam(x,y)]};
    for(let i=0;i<64;i++)for(let j=0;j<48;j++){
      const start=m.p.length;
      quad(m,foamAt(i,j),foamAt(i,j+1),foamAt(i+1,j+1),foamAt(i+1,j),'#292927',0,[.88,1.53,.48]);
      for(let k=start;k<m.p.length;k+=3){
        const x=m.p[k],y=m.p[k+1],normal=unit([foam(x+.001,y)-foam(x-.001,y),foam(x,y+.001)-foam(x,y-.001),-.002]);
        m.n[k]=normal[0];m.n[k+1]=normal[1];m.n[k+2]=normal[2];
      }
    }
    for(const sign of [-1,1]){
      const x=.88+sign*.367;
      for(const [y,z] of [[1.116,-.348],[1.827,.435]]){
        fieldCaseShell(m,[x,y,z],[.088,.093,.045],.014,'#b88b54');
        for(const dy of [-.025,.025])tube(m,[x,y+dy,z-.02],[x,y+dy,z-.026],.009,.009,iron,9);
      }
    }
    for(const dx of [-.36,.36])box(m,[.88+dx,1.53,.418],[.018,.555,.034],dark);
    for(const dy of [-.27,.27])box(m,[.88,1.53+dy,.418],[.73,.018,.034],dark);
    for(const [j,z] of [-.19,.04,.27].entries()){
      const start=m.p.length;
      tube(m,[.59,1.305,z],[1.14-j*.025,1.305,z],.067,.071,'#bd9671',32);
      mapSurfaceTriangles(m,start,m.p.length,(x,y,pz)=>[.511+.475*(x-.59)/.55,.018+j*.28+.24*(y-1.234)/.142]);
      tube(m,[.77,1.305,z],[.79,1.305,z],.072,.072,'#c9b99a',24);
      for(const x of [.642,.683+j*.006,1.032-j*.021])tube(m,[x,1.305,z],[x+.003,1.305,z],.071,.071,'#d4c8ac',24);
      for(const x of [.565,1.19])box(m,[x,1.302,z],[.046,.124,.138],'#484239');
    }
    for(const x of [.57,1.19]){
      box(m,[x,1.128,-.357],[.094,.13,.035],brass);
      for(const dx of [-.040,.040])tube(m,[x+dx,1.09,-.379],[x+dx,1.18,-.379],.008,.008,steel,10);
      tube(m,[x-.040,1.18,-.379],[x+.040,1.18,-.379],.009,.009,steel,10);
      tube(m,[x-.047,1.193,.428],[x+.047,1.193,.428],.015,.015,brass,12);
    }
    tube(m,[.73,1.13,-.360],[.73,1.13,-.427],.016,.016,iron,10);
    tube(m,[1.03,1.13,-.360],[1.03,1.13,-.427],.016,.016,iron,10);
    tube(m,[.73,1.13,-.427],[1.03,1.13,-.427],.022,.022,'#393a33',14);
    // A jointed inspection lamp stays over the core, leaving the aisle open.
    const arm=[[-1.20,1.02,.46],[-1.20,1.62,.46],[-.71,1.92,.40],[-.37,1.80,.26]];
    for(let i=1;i<arm.length;i++){
      for(const dx of [-.031,.031])tube(m,add(arm[i-1],[dx,0,0]),add(arm[i],[dx,0,0]),.016,.016,paint,8);
      tube(m,add(arm[i],[-.055,0,0]),add(arm[i],[.055,0,0]),.054,.054,iron,12);
    }
    box(m,[-.30,1.76,.24],[.34,.11,.21],iron);
    box(m,[-.30,1.695,.24],[.28,.029,.16],'#ffdfa5',.94);
    for(const side of [-1,1]){
      box(m,[-.3,1.719,.24+.102*side],[.363,.017,.016],brass);
      tube(m,[-.3+side*.12,1.77,.14],[-.3+side*.12,1.77,.127],.012,.012,brass,10);
    }
    tube(m,[kettleX+.13,1.064,kettleZ-.27],[kettleX+.13,1.064,kettleZ-.274],.012,.012,'#fa7123',10,.9);
    fieldAwning(m);
    return m;
  }
  function goldenCoreRig(m){
    // Cable tool rig on its four screw jacks. The crown sheaves sit between
    // the mast rails. A separate draw cable runs back to the hoist drum.
    const iron='#48504b',ochre='#aa763f',rubber='#353933',x=-4,z=14;
    for(const dx of [-1.40,1.40])for(const dz of [-1.10,1.10]){
      box(m,[x+dx,.10,z+dz],[.71,.20,.70],iron);
      tube(m,[x+dx,.20,z+dz],[x+dx,.72,z+dz],.11,.11,titanium,12);
      tube(m,[x+dx,.36,z+dz],[x+dx,.54,z+dz],.18,.18,ochre,10);
    }
    box(m,[x,.82,z],[3.42,.34,2.75],iron);
    for(const dx of [-.66,.66])for(const dz of [-.48,.48]){
      const bottom=[x+dx,.94,z+dz],top=[x+dx*.66,8.33,z+dz*.67];
      tube(m,bottom,top,.105,.085,ochre,10);
      for(let k=0;k<6;k++){
        const f=k/6,g=(k+1)/6,mx=dx*(1-.34*f),mz=dz*(1-.33*f);
        tube(m,[x+mx,.94+7.39*f,z+mz],[x-dx*(1-.34*g),.94+7.39*g,z+dz*(1-.33*g)],.044,.044,iron,7);
      }
    }
    for(const side of [-1,1]){
      const sx=x+side*.25;
      tube(m,[sx-.075,8.28,z],[sx+.075,8.28,z],.39,.39,rubber,24);
      for(const dx of [-.075,.075])tube(m,[sx+dx-.018,8.28,z],[sx+dx+.018,8.28,z],.425,.425,ochre,24);
    }
    tube(m,[x-.59,8.28,z],[x+.59,8.28,z],.074,.074,titanium,10);
    tube(m,[x-.25,8.28,z+.38],[x-.25,1.77,z+1.07],.032,.032,rubber,8);
    tube(m,[x-.71,1.67,z+1.03],[x+.69,1.67,z+1.03],.39,.39,iron,22);
    for(let i=0;i<14;i++)tube(m,[x-.6+i*.088,1.67,z+1.03],[x-.56+i*.088,1.67,z+1.03],.40,.40,rubber,18);
    for(const dx of [-.82,.82])box(m,[x+dx,1.37,z+1.03],[.15,.80,.68],ochre);
    box(m,[x-1.22,1.33,z-.24],[.72,.72,1.76],'#798677');
    for(let k=0;k<8;k++)box(m,[x-1.594,1.37,z-.89+k*.17],[.038,.33,.067],rubber);
    tube(m,[x+.25,8.28,z-.38],[x+.25,3.35,z-.38],.032,.032,rubber,8);
    tube(m,[x+.25,3.36,z-.38],[x+.25,1.00,z-.38],.13,.16,steel,16);
  }
  function goldenCoreYard(m){
    const iron='#434b46',ochre='#ab7947',brass='#c6a671',enamel='#768882';
    // The sampling room sits on its own service deck. The stairs and landing
    // meet the open doorway and the rail has a gap the width of the stairs.
    const rear=23.5;
    for(const x of [-26,-20,-14,-8,-2,4]){
      for(const z of [rear-2.6,rear+2.6]){
        box(m,[x,2.05,z],[.36,4.1,.42],iron);
        box(m,[x,.10,z],[.83,.2,.83],steel);
      }
      tube(m,[x,.23,rear+2.6],[x+5.7,3.84,rear+2.6],.10,.10,ochre,7);
    }
    box(m,[-11,4.0,rear],[31,.36,6.25],iron);
    box(m,[-11,5.9,rear+2.65],[30.7,3.5,.28],enamel);
    box(m,[-11,7.75,rear],[31.6,.38,6.7],enamel);
    for(let i=0;i<6;i++){
      const x=-23.9+i*5.05;
      box(m,[x,4.72,rear-.62],[4.99,1.08,.27],enamel);
      box(m,[x+2.35,5.92,rear-.62],[.26,3.5,.32],ochre);
      if(i===1||i===4)box(m,[x,6.22,rear-.58],[4.60,1.72,.12],'#81968c',.11);
      else{
        box(m,[x,5.52,rear+.57],[4.48,.14,1.59],steel);
        for(const dx of [-1.25,.24,1.46]){
          box(m,[x+dx,5.83,rear+.75],[.78,.50,.64],dx<0?ochre:enamel);
          box(m,[x+dx,5.88,rear+.414],[.56,.19,.045],dx<0?'#efcc92':'#93b3a8',.48);
        }
        box(m,[x,7.32,rear+.22],[2.90,.11,.24],'#ffd8a3',.9);
      }
      box(m,[x,6.18,rear-.72],[4.83,.085,.12],iron);
      box(m,[x,7.25,rear-.90],[4.60,.14,.66],iron);
      if(i<5){
        tube(m,[x-2.2,4.17,rear-3],[x-2.2,5.18,rear-3],.052,.052,ochre,8);
        for(const y of [4.70,5.17])tube(m,[x-2.2,y,rear-3],[x+2.85,y,rear-3],.052,.052,brass,8);
      }
    }
    for(const side of [-1,1]){
      const x=2+side*.94;
      tube(m,[x,.09,13.6],[x,4.14,20.6],.12,.12,iron,8);
      tube(m,[x,1.08,13.6],[x,5.13,20.6],.073,.073,ochre,8);
      for(const t of [0,.5,1])tube(m,[x,.1+4.05*t,13.6+7*t],[x,1.08+4.05*t,13.6+7*t],.055,.055,ochre,8);
    }
    for(let i=1;i<=21;i++)box(m,[2,.197*i-.045,13.6+(i-.5)/3],[1.96,.09,.34],i%3?steel:enamel);
    // Wet-cut sample saw. A slotted steel table supports the stone under
    // the sliding bridge. Water and electrical services run down its legs.
    for(const x of [-19,-12]){
      for(const dx of [-1.32,1.32])for(const dz of [-.64,.64]){
        box(m,[x+dx,.61,11+dz],[.12,1.22,.14],enamel);
        box(m,[x+dx,.065,11+dz],[.29,.13,.29],iron);
      }
      box(m,[x,.42,11],[2.85,.12,1.46],iron);
      for(let t=-4;t<=4;t++)box(m,[x+t*.31,1.23,11],[.26,.18,1.70],steel);
      tube(m,[x-.35,1.42,10.64],[x+.41,1.42,10.64],.16,.17,'#9b7962',10);
      for(const dz of [-.52,.52])box(m,[x+.74,1.82,11+dz],[.13,1.02,.14],ochre);
      box(m,[x+.74,2.32,11],[.32,.18,1.21],ochre);
      tube(m,[x+.69,1.72,10.89],[x+.78,1.72,10.89],.40,.40,steel,28);
      tube(m,[x+.50,1.80,11.05],[x+.71,1.80,11.05],.28,.28,enamel,16);
    }
    // Make the rack readable from both the approach and the standing
    // camera under the awning. There is a clear path in front of the saws.
    const cable='#342e29',frame='#454b4c',cold='#c3edfb';
    for(const x of [-23,-17,-11,-5,1]){
      box(m,[x,3.716,21.45],[1.72,.23,.92],frame);
      box(m,[x,3.583,21.45],[1.47,.052,.68],cold,.97);
      // Clamp a pair of return pipes along the rear wall, turning down
      // beside each instrument bay. Leave the foot of the stairs clear.
      for(const dz of [0,.26]){
        const y=2.46+.98*dz;
        tube(m,[x-1.68,.04,24.85-dz],[x-1.68,y-.18,24.85-dz],.092,.092,enamel,12);
        let a=[x-1.68,y-.18,24.85-dz];
        for(let i=1;i<=6;i++){
          const angle=TAU*i/24,b=[x-1.5-.18*Math.cos(angle),y-.18+.18*Math.sin(angle),a[2]];
          tube(m,a,b,.092,.092,enamel,10);a=b;
        }
        tube(m,a,[x+2.1,y,a[2]],.092,.092,enamel,12);
        for(const dx of [-1.25,.17,1.84])tube(m,[x+dx,y,a[2]],[x+dx+.12,y,a[2]],.127,.127,frame,10);
        box(m,[x+2.14,2.51,a[2]],[.3,.86,.37],iron);
      }
      box(m,[x,3.18,25.91],[5.86,1.2,.16],frame);
      for(const dx of [-2.43,2.43])box(m,[x+dx,1.93,25.72],[.11,3.84,.21],steel);
    }
    for(const x of [-19.8,-12.6,-6.3]){
      tube(m,[x,5.24,20.50],[x,5.02,20.25],.048,.048,ochre,9);
      for(let j=0;j<4;j++){
        const loop=t=>[x+(.30+.034*j)*Math.cos(t),4.44+(.64+.025*j)*Math.sin(t),20.46+.092*Math.sin(t)-j*.029];
        for(let i=0;i<24;i++)tube(m,loop(i*TAU/24),loop((i+1)*TAU/24),.028,.028,cable,7);
      }
    }
    // Spare cylinders stand in a secured cradle on the left of the wet saw.
    for(let i=0;i<4;i++){
      const x=-18.55+i*.42,z=9.53,col=i===2?'#58706d':'#b5ada0';
      tube(m,[x,.10,z],[x,1.64,z],.169,.169,col,16);
      tube(m,[x,1.64,z],[x,1.77,z],.169,.065,col,16);
      tube(m,[x,1.77,z],[x,1.93,z],.044,.044,brass,10);
      tube(m,[x-.091,1.90,z],[x+.091,1.90,z],.028,.028,iron,9);
      tube(m,[x,.11,z],[x,.17,z],.178,.178,frame,16);
      tube(m,[x,1.35,z],[x,1.39,z],.17,.17,ochre,16);
    }
    box(m,[-17.92,.06,9.53],[1.82,.12,.55],frame);
    for(const dx of [-.86,.86])box(m,[-17.92+dx,.58,9.53],[.08,1.14,.5],frame);
    for(const dz of [-.202,.202])box(m,[-17.92,1.,9.53+dz],[1.79,.107,.046],ochre);
    for(const [x,z] of [[-12.7,11],[-11.45,11],[-19,11],[-13.1,21.88],[-16.06,21.9]]){
      const y=z<15?.489:.001;
      fieldCaseShell(m,[x,y+.265,z],[.925,.53,.84],.056,'#655748');
      fieldCaseShell(m,[x,y+.466,z],[.946,.044,.856],.048,frame);
      for(const dx of [-.327,.327]){
        box(m,[x+dx,y+.266,z-.42],[.067,.507,.022],iron);
        box(m,[x+dx,y+.40,z-.448],[.092,.123,.035],brass);
      }
    }
    // Dust separator and ductwork beside the laboratory. Three tangent
    // branches collect dust at different workstations along the back wall.
    for(const x of [10,14.3]){
      for(const sx of [-1,1])for(const sz of [-1,1])tube(m,[x+sx*.99,.05,24+sz*.99],[x+sx*.77,4.4,24+sz*.77],.105,.105,iron,8);
      tube(m,[x,1.48,24],[x,4.68,24],.30,1.48,ochre,28);
      tube(m,[x,4.68,24],[x,7.38,24],1.48,1.48,enamel,28);
      tube(m,[x,7.38,24],[x,7.78,24],1.48,.55,steel,28);
      for(const y of [4.70,6.93,7.36])tube(m,[x,y,24],[x,y+.10,24],1.55,1.55,iron,28);
      tube(m,[x,7.67,24],[x,9.04,24],.44,.44,steel,18);
      tube(m,[x,9.04,24],[x,9.04,28],.44,.44,steel,18);
      box(m,[x,.71,24],[2.15,1.42,2.1],iron);
    }
    tube(m,[-27,9.04,28],[15,9.04,28],.46,.46,steel,20);
    for(let x=-25;x<16;x+=3)tube(m,[x,9.04,28],[x+.12,9.04,28],.52,.52,iron,16);
    for(const x of [-22,-10,1]){
      tube(m,[x,9.04,28],[x,9.04,25.3],.25,.25,enamel,14);
      tube(m,[x,9.04,25.3],[x,7.81,25.3],.25,.25,enamel,14);
    }
    // Three racked core trays, with a section of that bore's sandstone still
    // in each channel. Keep the turnaround aisle clear of both landing fixes.
    const sample=grow(29018);
    for(const x of [22.8,27.5])for(const z of [6.3,11.8]){
      for(const dx of [-1.55,1.55])for(const dz of [-.64,.64])box(m,[x+dx,1.25,z+dz],[.1,2.5,.12],ochre);
      for(const y of [.34,1.22,2.10]){
        box(m,[x,y,z],[3.24,.12,1.39],iron);
        for(let j=-1;j<=1;j++){
          const cz=z+j*.40,first=x-1.42;
          box(m,[x,y+.15,cz-.19],[3.10,.19,.045],enamel);
          for(let n=0;n<4;n++){
            const a=first+n*.71,l=.49+sample()*.18;
            tube(m,[a,y+.20,cz],[a+l,y+.20,cz],.147,.143,sample()>.5?'#bc8f62':'#946b54',12);
            tube(m,[a+.17,y+.20,cz],[a+.20,y+.20,cz],.148,.148,'#d5b490',12);
          }
        }
      }
    }
    // Valve stems, inspection doors and threaded collars on the collectors.
    for(const x of [10,14.3]){
      for(const y of [2.3,5.54,6.05]){
        const r=y<4?.63:1.48;
        tube(m,[x,y,24-r+.08],[x,y,24-r-.09],.23,.26,iron,16);
        tube(m,[x,y,24-r-.09],[x,y,24-r-.12],.21,.21,brass,16);
        for(let j=0;j<6;j++){
          const a=TAU*j/6,bx=x+.234*Math.cos(a),by=y+.234*Math.sin(a);
          tube(m,[bx,by,24-r-.08],[bx,by,24-r-.13],.043,.039,steel,6);
        }
      }
      tube(m,[x-1.52,4.6,23.8],[x-1.52,7.09,23.8],.108,.108,brass,10);
    }
    // Two overhead lifting tracks. Each exposed web has a top and bottom
    // flange, triangular roof braces and a trolley hanging onto the rail.
    for(const x of [-13,18]){
      for(const y of [9.66,10.22])box(m,[x,y,9.4],[.57,.14,23],ochre);
      box(m,[x,9.94,9.4],[.13,.49,22.90],iron);
      for(const dz of [-1,8,19]){
        tube(m,[x,10.23,dz],[x,23.08,dz],.11,.11,iron,10);
        tube(m,[x,11.2,dz],[x,14.05,dz+2.85],.072,.072,ochre,8);
      }
      const z=x<0?8:15;
      for(const dx of [-.34,.34]){
        box(m,[x+dx,9.48,z],[.13,.68,1.26],iron);
        for(const dz of [-.43,.43])tube(m,[x+dx*.36,9.83,z+dz],[x+dx*1.12,9.83,z+dz],.16,.16,steel,14);
      }
      box(m,[x,9.13,z],[.91,.31,1.34],ochre);
      tube(m,[x-.28,8.99,z],[x+.28,8.99,z],.235,.235,iron,16);
      for(const dx of [-.20,.20])tube(m,[x+dx,8.94,z],[x+dx,5.93,z],.032,.032,iron,8);
      box(m,[x,5.85,z],[.57,.34,.35],ochre);
      const hook=[[0,5.69],[0,5.52],[-.07,5.36],[-.24,5.33],[-.36,5.42],[-.37,5.54]];
      for(let i=1;i<hook.length;i++)tube(m,[x+hook[i-1][0],hook[i-1][1],z],[x+hook[i][0],hook[i][1],z],.062,.055,steel,10);
    }
    // Wall-mounted floodlight arms at both work areas.
    for(const x of [-18,21]){
      tube(m,[x,7.6,27],[x,7.59,18],.10,.10,iron,10);
      tube(m,[x,9.02,26],[x,7.64,20],.056,.056,steel,8);
      for(const dx of [-.63,.63]){
        box(m,[x+dx,7.47,18],[1.17,.27,.73],iron);
        box(m,[x+dx,7.316,17.99],[.98,.045,.60],'#ffe3b4',.94);
      }
    }
  }
  function goldenPad(){
    const m=mesh(),rand=grow(52903);
    m.surfaceAtlas='art/deck-bay-materials.webp';m.materialScale=8;m.closedSolids=true;
    box(m,[0,-1.39,-40],[78,2.6,142],'#54504a');
    for(let i=0;i<13;i++)for(let j=0;j<26;j++){
      const x=-36+i*6,z=-111+(j+.5)*142/26,depth=142/26,first=m.p.length,turn=rand()<.5,flip=rand()<.5;
      box(m,[x,-.049,z],[5.978,.098,depth-.022],'#655f53');
      mapSurfaceTriangles(m,first,m.p.length,(px,y,pz,c)=>{
        if(c[1]<-.001)return null;
        let u=(px-x)/6+.5,v=(pz-z)/depth+.5;
        if(turn)[u,v]=[v,u];
        return [.503+.494*(flip?1-u:u),.005+.990*v];
      });
    }
    // Caissons go below the lowest point of the dry wash. Cross-braced
    // bays carry the deck and the two service lines below the landing lights.
    const girder=(a,b,r=.21,c=steel)=>tube(m,a,b,r,r,c,6);
    for(const x of [-36,-12,12,36]){
      for(let i=0;i<10;i++){
        const z=-109+i*14;
        box(m,[x,-11,z],[2.1,19,2.1],'#675949');
        box(m,[x,-3.5,z],[3.4,1.9,3.4],steel);
        if(i<9)for(const d of [-1,1])girder([x,-7+4*d,z],[x,-7-4*d,z+14]);
        if(x<36)for(const d of [-1,1])girder([x,-8+4*d,z],[x+24,-8-4*d,z],.34);
      }
    }
    for(const side of [-1,1]){
      const x=side*38;
      for(const y of [-1.35,-2.15])girder([x+side,y,-110],[x+side,y,1],.32,'#a16745');
      for(let i=0;i<14;i++){
        const z=-109+i*8;
        box(m,[x,-1.46,z],[3.3,2.35,.26],steel);
        box(m,[x,.18,z],[1.86,.4,6.8],i%2?'#b27844':'#a99880');
      }
    }
    for(const side of [-1,1]){
      const x=side*38;
      tube(m,[x,.34,-109],[x,.90,-109],.26,.16,steel,8);
      tube(m,[x,.90,-109],[x,1.15,-109],.145,.145,'#ffb35b',10,.82);
      tube(m,[x,1.15,-109],[x,1.21,-109],.18,.14,steel,8);
    }
    // The cable Kade points out leads all the way from the bend to the shed.
    // Each span hangs from the crossarm insulators, outside the aircraft lane.
    let previous;
    for(let i=0;i<8;i++){
      const z=-285+39*i,x=-37+26*(Math.sin((895+z)/180)-Math.sin(895/180));
      const y=10+Math.max(0,4-i)*1.2,base=z<-111?-21:0;
      for(const side of [-1,1]){
        const foot=[x+side*1.4,base,z];
        girder(foot,[x+side*.38,y,z],.23,'#946747');
        for(let h=0;h<4;h++){
          const a=h/4,b=(h+1)/4;
          girder([x+side*(1.4-a),base+(y-base)*a,z],[x-side*(1.4-b),base+(y-base)*b,z],.11);
        }
      }
      box(m,[x,y,z],[5.5,.42,.54],steel);
      box(m,[x,y+.53,z],[.5,.74,.52],amber,1);
      for(const side of [-1,1]){
        box(m,[x+2*side,y+.34,z],[.43,.73,.43],titanium);
        if(!previous)continue;
        const point=t=>[previous[0]*(1-t)+x*t+2*side,previous[1]*(1-t)+y*t+.68-10*t*(1-t),z-39*(1-t)];
        for(let k=0;k<12;k++)girder(point(k/12),point((k+1)/12),.091,dark);
      }
      previous=[x,y];
    }
    goldenCoreYard(m);goldenCoreRig(m);
    // The two landing axes are the actual final flight slots. Leave gaps
    // between painted sectors for the marshaller to sight the centreline.
    for(const x of [-5,13]){
      const point=(r,a)=>[x+Math.sin(a)*r,.009,Math.cos(a)*r];
      for(let i=0;i<96;i++){
        if(i%12<2)continue;
        const a=i*TAU/96,b=(i+1)*TAU/96;
        quad(m,point(5.32,a),point(5.53,a),point(5.53,b),point(5.32,b),
          shade(i%12<4?'#e5ae55':'#c4b18c',.72+.19*Math.sin(i*14.3)),0,[x,-1,0]);
      }
      for(let i=0;i<8;i++){
        const a=(i*12+1)*TAU/96;
        quad(m,point(5.2,a-.018),point(6.12,a-.018),point(6.12,a+.018),point(5.2,a+.018),'#d7a75b',0,[x,-1,0]);
      }
      for(let i=0;i<16;i++){
        const z=-8-i*6;
        box(m,[x,.005,z],[.15,.01,2.45],'#b99462');
        if(!(i%3))for(const sign of [-1,1]){
          box(m,[x+sign*5.52,.006,z],[.67,.012,.16],'#bf904a');
          box(m,[x+sign*5.52,.008,z+.33],[.37,.016,.083],'#ffbf6e',.48);
        }
      }
    }
    for(let i=0;i<18;i++){
      const z=24-i*8;
      for(const sign of [-1,1]){
        box(m,[sign*26,.002,z],[.35,.004,5.8],'#ba975d');
        box(m,[sign*32,.5,z],[.95,.85,.8],steel);box(m,[sign*32,.98,z],[.8,.12,.62],ice,.85);
      }
    }
    // A rock-cut receiving shed. Its open mouth and recessed lamps face inbound traffic.
    for(const side of [-1,1])box(m,[side*34,12,13],[3.5,24,39],'#674f43');
    box(m,[0,24.3,13],[72,2.6,39],'#876958');box(m,[0,4.35,32.3],[72,8.7,2.4],'#49453e');
    // Lintel and bearing blocks tuck into the cliff at each end, including
    // the triangular daylight crack where the rock undercut meets the roof.
    box(m,[0,24.45,-8.1],[75,3.1,5.7],'#50473f');
    for(const y of [22.99,25.88])box(m,[0,y,-10.91],[75.7,.30,.53],steel);
    for(let i=-8;i<=8;i++){
      box(m,[i*4.4,24.44,-10.99],[.28,2.79,.35],'#77614b');
      if(i%2===0)box(m,[i*4.4,23.50,-11.20],[.40,.29,.16],'#ffc26b',.85);
    }
    for(const side of [-1,1]){
      box(m,[side*35.98,11.55,-8.1],[6.84,23.1,5.9],'#50463d');
      for(const x of [32.68,34.15,36.85])box(m,[side*x,11.64,-11.03],[.40,23.28,.48],steel);
      for(let i=0;i<5;i++)
        box(m,[side*34.4,2.41+4.5*i,-11.13],[3.36,.25,.46],'#a77b42');
    }
    for(const z of [-5,3,11,19,27]){
      box(m,[0,22.6,z],[69,1.5,1.1],steel);
      for(const side of [-1,1]){
        box(m,[side*32,11.4,z],[1.25,22.8,1.1],titanium);
        box(m,[side*31.2,13,z],[.5,.7,.8],amber,.8);
      }
    }
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const at=[side*(23+i%2*4.4),1.25,14+i*3];box(m,at,[3.7,2.5,2.7],i%2?steel:'#866547');
      for(const dx of [-1.2,1.2])box(m,add(at,[dx,0,0]),[.2,2.62,2.8],titanium);
    }
    return m;
  }
  function senetPanels(){
    return buildSenetPanels({mesh,box,tube,tri,quad,join,shade});
  }
  // Four pressure-isolated quadrants. The unbroken contact mesh uses the
  // same section boundaries as the pieces that drift after the attack.
  function surveyCollar(quarter,powered=true){
    const key='survey-collar-'+(quarter??'whole')+(powered?'':'-dark');if(cache[key])return cache[key];
    const m=mesh(),point=(a,r,z)=>[r*Math.cos(a),r*Math.sin(a),z];
    const ceramic='#e5d8bd',rim='#a8977d',graphite='#32383c',rail='#6c7171',brass='#c28442',black='#171e21';
    // Annular extrusions leave actual recesses between adjacent covers.
    function band(a,b,r0,r1,z0,z1,color,n=1,light=0){
      const row=u=>[point(u,r0,z0),point(u,r1,z0),point(u,r1,z1),point(u,r0,z1)];
      let end=row(a);
      for(let k=1;k<=n;k++){
        const next=row(a+(b-a)*k/n),inside=midway(mean(end),mean(next));
        if(k===1)cap(m,end,color,light,inside);
        join(m,end,next,color,light);
        if(k===n)cap(m,next,color,light,inside);
        end=next;
      }
    }
    const pitch=TAU/16;
    for(let i=quarter==null?0:quarter*4;i<(quarter==null?16:(quarter+1)*4);i++){
      const a=i*pitch,b=a+pitch,hub=i%4===0;
      band(a,b,.928,1.036,-.084,.052,graphite,5);
      band(a,b,.966,1.045,-.296,-.23,rail,5);
      band(a,b,.964,1.001,-.322,-.295,ceramic,5);
      for(let j=0;j<5;j++){
        const u=a+pitch*j/5,v=a+pitch*(j+1)/5;
        const coat=(i+j)%7===0?rim:(i*3+j)%5===1?'#cdbfa9':ceramic;
        band(u+.002,v-.002,.932,1.055,.051,.076,coat);
        band(u+.008,v-.008,1.035,1.062,-.048,.056,coat);
        band(u+.004,v-.004,1.035,1.06,-.29,-.231,coat);
        band(u+.003,v-.003,.916,.931,-.061,.04,(i+j)%3===1?rim:rail);
        if((j+i)%3===0){
          band(u+.012,v-.012,.977,1.027,.076,.078,graphite);
          for(let f=0;f<3;f++)band(u+.015,v-.015,.982+f*.014,.987+f*.014,.078,.08,rail);
        }
        tube(m,point(u,.991,-.076),point(v,.991,-.249),.014,.012,brass,5);
        tube(m,point(u,.973,-.073),point(u,.973,-.25),.009,.009,rail,5);
      }
      for(const z of [-.111,-.192])band(a,b,1.031,1.048,z-.009,z+.009,brass,5);
      band(a,b,1.014,1.033,-.151,-.139,black,5);
      // Paired ceramic guide bars on the inner sill.
      const mid=(a+b)/2;
      band(mid-.038,mid+.038,.876,.929,-.033,.064,graphite);
      for(const side of [-1,1]){
        const t=mid+side*.014;
        band(t-.007,t+.007,.859,.908,-.035,.078,powered?'#99e5ff':'#637176',1,powered?1.45:0);
      }
      if(i%2===1){
        band(a+.074,b-.056,1.044,1.058,-.228,-.068,black,4);
        for(let j=0;j<11;j++){
          const u=a+.085+j*.023;
          band(u,u+.009,1.058,1.082,-.215,-.081,j%3?brass:rim);
        }
      }
      const seam=hub?.096:.04;
      band(a,a+seam,.892,1.088,-.309,.092,rail,2);
      band(a+.007,a+seam-.006,.906,1.102,-.302,.098,hub?graphite:rim,2);
      if(hub){
        // Pressurised maintenance galleries cantilever over the joint.
        band(a+.009,a+.089,1.093,1.153,-.257,.048,rim,2);
        band(a+.012,a+.086,1.152,1.157,-.239,.033,black,2);
        for(let j=0;j<5;j++)for(let k=0;k<2;k++){
          const u=a+.019+.034*k,z=-.224+j*.05;
          band(u,u+.025,1.157,1.159,z,z+.033,powered?'#ffd797':'#4f4840',1,powered?.95:0);
        }
        for(const z of [-.278,.059])band(a,a+.095,1.094,1.145,z-.012,z+.012,ceramic,2);
      }
      if(i===0||i===8)for(const z of [-.20,-.014]){
        const base=point(a+.045,1.15,z),neck=point(a+.045,1.206,z);
        tube(m,base,neck,.02,.013,graphite,7);
        tube(m,neck,point(a+.045,1.29,z),.006,.003,titanium,6);
        tube(m,point(a+.045,1.285,z),point(a+.045,1.3,z),.006,.006,'#ff784a',5,powered?1.1:0);
      }
    }
    return cache[key]=m;
  }
  // Survey receiving bay, in metres. Keep the shell on the apron fragment
  // so the approach, launch and broken station all share the same opening.
  function wickPressureBay(m){
    const graphite='#293237',rib='#8a9086',copper='#9b6243',lining='#45535b',brass='#d7a65b',lamp='#ffdeb0';
    // Wing walls and sloping shoulders. Each rib crosses the roof in one
    // piece. The gallery stays open to the terminal at the back of the bay.
    const step=8.6;
    for(const side of [-1,1]){
      const x=side*29.4;
      for(let j=0;j<8;j++){
        const z=(j-3.5)*step;
        box(m,[x,5,z],[.64,10,step],graphite);
        for(const k of [-1,1]){
          const panel=z+k*2.04;
          havenPanelBox(m,[x-side*.38,2.15,panel],[3.95,4.18,.24],rib,-side*Math.PI/2,j===6&&k<0?0:j%2?1:3);
          box(m,[x-side*.44,6.3,panel],[.40,3.45,4.02],lining);
          for(let i=0;i<4;i++){
            const cz=panel+(i-1.5)*.93;
            box(m,[x-side*.66,6.65,cz],[.14,1.54,.86],graphite);
            box(m,[x-side*.75,6.74,cz],[.05,1.13,.72],'#54818a',(i+j)%5===0?.02:.11+.035*((i*5+j*3)%7));
            box(m,[x-side*.79,7.28,cz],[.05,.084,.70],lamp,.84);
            if((j+i+k)%3)box(m,[x-side*.79,6.35,cz+.10],[.09,.44,.44],graphite);
          }
        }
        box(m,[x-side*.96,5.66,z],[1.59,.26,step],rib);
        box(m,[x-side*1.38,5.51,z],[.43,.09,3.75],lamp,.94);
        const a=z-step/2,b=z+step/2;
        const u=x,v=x-side*5.4;
        quad(m,[u,9.85,a],[u,9.85,b],[v,12.45,b],[v,12.45,a],copper,0,[u,13,z]);
        if(j===7)tri(m,[u,9.85,b],[v,9.85,b],[v,12.45,b],lining,0,[v,11,b+1]);
        for(const f of [.21,.83]){
          const px=u+(v-u)*f,y=9.78+2.6*f;
          tube(m,[px,y,a],[px,y,b],.09,.09,graphite,8);
          for(const k of [-2.2,2.2])tube(m,[px,y,z+k-.085],[px,y,z+k+.085],.14,.14,rib,8);
        }
        for(const [i,y] of [8.42,9.12,9.61].entries()){
          const r=i?.17:.29,px=x-side*.88;
          tube(m,[px,y,a],[px,y,b],r,r,i===1?rib:copper,10);
          tube(m,[px,y,z-.11],[px,y,z+.11],r+.06,r+.06,graphite,10);
        }
      }
      for(let j=-4;j<=4;j++){
        const z=j*step;
        box(m,[x-side*.94,4.8,z],[1.52,9.6,.44],rib);
        box(m,[x-side*1.68,4.67,z],[.18,9.34,.71],lining);
        tube(m,[x-side*1.06,9.18,z],[side*22.58,12.13,z],.67,.67,rib,8);
        box(m,[x-side*1.81,3.65,z],[.13,1.32,.22],'#ff7346',.85);
      }
    }
    // Keep the survey darkroom's two portholes above the roof.
    for(let j=-4;j<=4;j++){
      const z=j*step;
      box(m,[0,12.15,z],[46,.87,.52],rib);
      box(m,[0,11.72,z],[46,.12,.89],graphite);
      for(const x of [-17,-6,6,17]){
        for(const k of [-1,1])box(m,[x+k*1.23,11.63,z],[2.21,.14,.30],lamp,.97);
      }
      if(j<4){
        box(m,[0,12.73,z+step/2],[48,.59,step],lining);
        for(let i=-4;i<=4;i++){
          box(m,[i*5,12.31,z+step/2],[.18,.28,step],graphite);
          if((j+i)%3)tube(m,[i*5+.27,12.17,z],[i*5+.27,12.17,z+step],.13,.13,copper,8);
        }
      }
    }
    // The nose points 0.18 radians to port. Centre the threshold on
    // the flight path at z=34, well to the left of the transfer cell.
    const cx=-7.3;
    for(const [left,right,count] of [[-29,-19.3,2],[4.7,29,5]]){
      const mid=(left+right)/2,w=right-left,pitch=w/count;
      box(m,[mid,5,34],[w,10,.8],graphite);
      for(let i=0;i<count;i++){
        const x=left+(i+.5)*pitch;
        havenPanelBox(m,[x,2.45,33.45],[pitch-.22,4.8,.42],rib,Math.PI,i%2?1:3);
        box(m,[x,6.99,33.39],[pitch-.18,3.66,.62],lining);
        for(const k of [-1,0,1]){
          const px=x+k*1.35;
          box(m,[px,7.12,33.04],[1.26,2.64,.22],graphite);
          box(m,[px,7.16,32.91],[1.04,2.17,.08],'#679398',i===2?.03:.12+.06*k);
          box(m,[px+.16,6.38,32.84],[.59,.62,.12],graphite);
          if(k!==0)box(m,[px+.16,6.74,32.77],[.46,.18,.04],'#70c7de',.61);
          box(m,[px,8.18,32.81],[.96,.10,.13],lamp,.92);
          box(m,[px,6.48,32.81],[1.17,.10,.14],graphite);
        }
        box(m,[x,5.52,32.91],[pitch,.33,1.42],rib);
        box(m,[x,5.29,32.52],[2.7,.13,.44],lamp,.98);
        box(m,[x,1.16,33.18],[pitch-.14,.19,.18],brass);
      }
    }
    box(m,[0,11.22,34],[48,2.48,.80],lining);
    for(const side of [-1,1]){
      const x=cx+side*12.32;
      box(m,[x,5.25,33.1],[1.22,10.5,1.65],rib);
      box(m,[x,5.25,32.21],[.84,10.5,.18],graphite);
      for(let j=0;j<6;j++)box(m,[x,.87+j*1.53,32.08],[.28,1.16,.16],j===5?'#ff5437':lamp,.95);
      tube(m,[x,8.18,33.13],[x-side*3.22,11.4,33.13],.59,.59,rib,8);
      for(const z of [32.62,33.64])tube(m,[x,8.18,z],[x-side*3.22,11.4,z],.13,.13,copper,8);
      for(const y of [2.12,8.52]){
        const px=x+side*1.18;
        box(m,[x+side*.75,y,32.98],[.59,.4,.4],rib);
        box(m,[px,y,32.85],[.94,1.43,1.55],graphite);
        tube(m,[px,y-.48,32.02],[px,y+.48,32.02],.29,.29,'#dc3724',12,.94);
        for(const dy of [-.47,0,.47])tube(m,[px,y+dy-.04,32.02],[px,y+dy+.04,32.02],.325,.325,graphite,12);
      }
    }
    box(m,[cx,10.65,33.12],[24.8,1.41,1.46],rib);
    for(const side of [-1,1])box(m,[cx+side*11,11.45,33.1],[3.4,.53,1.46],lining);
    for(let i=-3;i<=3;i++){
      box(m,[cx+i*3,10.6,32.34],[2.82,.89,.18],graphite);
      box(m,[cx+i*3,10.6,32.22],[2.26,.21,.13],i===0?'#ff603e':lamp,.92);
    }
    // Recessed grates flank the maintenance lane. The centre line and
    // inset guide lamps follow the same heading as the parked fighter.
    for(const side of [-1,1]){
      for(let i=0;i<16;i++){
        const z=-27+4*i,x=-2.4-(z-7.2)*Math.tan(.18)+side*7.48;
        if(side<0&&z>13&&z<25)continue;
        const start=m.p.length;
        box(m,[x,.009,z],[.85,.018,4.04],graphite,0,-.18);
        mapSurfaceTriangles(m,start,m.p.length,(a,b,c,mid)=>mid[1]<.017?null:
          [.125+.28*((a-x)*Math.cos(.18)+(c-z)*Math.sin(.18)),.75+.116*(c-z)]);
        box(m,[x-side*.72,.01,z],[.095,.02,3.92],brass,0,-.18);
        box(m,[x-side*1.08,.016,z],[.12,.032,1.14],'#a2e2f3',.84,-.18);
      }
      for(const z of [1.6,13.4]){
        const x=-2.4-(z-7.2)*Math.tan(.18)+side*4.87;
        box(m,[x,.013,z],[2.41,.026,.19],brass,0,-.18);
      }
    }
  }
  // All coordinates here are metres above the pressure deck. The winches,
  // chain block and stores travel with the same piece as the launch rail.
  function wickServiceBay(m){
    const iron='#333939',enamel='#56605f',steel='#84857b',edge='#b8ad95',rubber='#1b2022',
      ochre='#b17c32',copper='#81432f',lamp='#ffe6bf';
    const block=(x,y,z,w,h,d,color,e=0)=>box(m,[x,y,z],[w,h,d],color,e);
    const rod=(a,b,r,color,n=6)=>tube(m,a,b,r,r,color,n);

    // Port cable loft. A steel stair reaches the guarded top walkway;
    // the front of the frame is open to service both winding motors.
    block(-24,4.96,12.8,4.1,.25,11.6,iron);
    for(const x of [-25.9,-22.1]){
      block(x,4.88,12.8,.24,.48,11.7,ochre);
      block(x,4.65,12.8,.36,.09,11.78,steel);
      for(const y of [5.59,6.16])rod([x,y,7],[x,y,18.6],.039,ochre);
      for(let i=0;i<=8;i++){
        const z=7+i*1.45;
        block(x,5.59,z,.088,1.2,.088,steel);
        block(x,4.88,z,.31,.37,.13,iron);
        if(i%4)continue;
        block(x,2.35,z,.26,4.7,.27,enamel);
        block(x,.19,z,.43,.38,.45,steel);
        for(const d of [-1,1])if(i+d>0&&i+d<8)
          rod([x,3.55,z],[x,4.72,z+1.13*d],.128,steel,4);
      }
    }
    for(const z of [7,18.6]){
      block(-24,4.88,z,4,.45,.21,ochre);
      for(const y of [5.59,6.16])rod([-25.9,y,z],[z===7?-23.65:-22.1,y,z],.04,ochre);
    }
    for(const x of [-23.65,-22.1]){
      rod([x,.08,.6],[x,4.96,7],.12,enamel,4);
      for(const y of [.63,1.18])rod([x,y,.6],[x,y+4.98,7],.041,ochre);
      for(let i=0;i<=4;i++)block(x,.61+i*1.245,.6+i*1.6,.075,1.13,.075,steel);
    }
    for(let i=0;i<24;i++){
      const y=.13+i*.211,z=.72+i*.267;
      block(-22.875,y,z,1.55,.095,.31,iron);
      block(-22.875,y+.04,z-.136,1.57,.043,.041,edge);
    }
    for(const [i,z] of [9.94,15.58].entries()){
      const shaft=(a,b,r,col,n=16)=>rod([-23.7,2.24,z+a],[-23.7,2.24,z+b],r,col,n);
      block(-23.7,.25,z,2.85,.49,4.68,iron);
      block(-23.7,4.62,z,2.27,.09,.35,lamp,.82);
      shaft(-2.44,2.44,.23,steel);
      shaft(-1.64,1.64,1.08,rubber,24);
      const cable=i?'#7d4135':'#542f27';
      for(let k=-6;k<=6;k++)shaft(.247*k-.094,.247*k+.094,1.115,k%4?cable:enamel,16);
      for(const side of [-1,1]){
        const end=z+side*2.08;
        shaft(1.63*side,1.77*side,1.33,steel,24);
        shaft(1.77*side,1.82*side,1.23,iron,24);
        shaft(1.82*side,1.94*side,.55,enamel);
        shaft(2.26*side,2.49*side,.34,ochre);
        for(const dx of [-1.22,1.22])rod([-23.7+dx,.47,end],[-23.7,2.36,end],.156,enamel,4);
        block(-23.7,2.24,end,.71,.59,.37,iron);
      }
      block(-22.31,.51,z,.16,.18,4.48,ochre);
    }

    // The loaded traveller and its twin falls hang above the clear
    // passage between the reel cradles and the core benches.
    block(-18,11.51,12.9,.51,.35,9.08,iron);
    block(-18,11.33,12.9,.74,.085,9.08,steel);
    block(-18,11.09,11.2,.93,.44,1.49,ochre);
    for(const x of [-18.29,-17.71]){
      rod([x,11,11.2],[x,7.03,11.2],.04,rubber);
      for(let i=0;i<13;i++)block(x,7.19+.29*i,11.2,.112,.099,.11,steel);
    }
    block(-18,6.94,11.2,.94,.85,.56,ochre);
    for(const x of [-18.36,-17.64])block(x,6.92,11.2,.139,.91,.64,iron);
    rod([-18,6.98,10.83],[-18,6.98,11.57],.16,steel,10);
    rod([-18,6.57,11.2],[-18,5.28,11.2],.068,iron);
    const hook=a=>[-18+.31*Math.sin(a),4.99+.31*Math.cos(a),11.2];
    for(let i=0;i<7;i++)rod(hook(i*.71),hook((i+1)*.71),.087,iron,8);

    // Hardshell transit boxes, with reinforced corners, latches and
    // recessed grips. The two trolleys carry different instrument sets.
    function crate(x,y,z,w,h,d,color){
      const start=m.p.length;
      block(x,y+h*.5,z,w,h,d,color);
      // Pick out the scuffed paint, weld or grille region, avoiding a
      // metre-wide stencil on a hand-sized case. Project each face separately.
      const tile=w>2?1:h>1.5?2:3;
      mapSurfaceTriangles(m,start,m.p.length,(px,py,pz,mid)=>{
        const u=Math.abs(mid[0]-x)>.49*w?(pz-z)/d+.5:(px-x)/w+.5;
        if(Math.abs(mid[1]-y-h*.5)>.49*h)return [.56+.23*u,.16+.37*((pz-z)/d+.5)];
        return [.25*(tile%2)+.006+.238*u,(tile>1?.5:0)+.01+.48*(1-(py-y)/h)];
      });
      block(x,y+h-.10,z,w+.033,.075,d+.033,iron);
      block(x,y+h-.029,z,w+.047,.056,d+.047,steel);
      for(const side of [-1,1]){
        for(const end of [-1,1])block(x+side*(w/2-.046),y+h*.5,z+end*(d/2-.048),.119,h+.012,.123,enamel);
        block(x+w*.28*side,y+h-.14,z-d/2-.036,.103,.21,.047,edge,.08);
        block(x+w*.28*side,y+.078,z-d/2-.018,.19,.14,.046,steel,.05);
        block(x+side*w/2,y+h*.54,z,.034,.22,.43,rubber);
        block(x+side*(w/2+.026),y+h*.56,z,.047,.044,.31,steel);
      }
    }
    for(const [x,z] of [[-14.1,1.65],[6.6,14.8]]){
      for(const dx of [-.66,.66])for(const dz of [-1,1]){
        const px=x+dx,pz=z+dz;
        rod([px-.082,.152,pz],[px+.082,.152,pz],.153,rubber,10);
        rod([px-.114,.152,pz],[px+.114,.152,pz],.073,steel,8);
        block(px,.78,pz,.08,1.25,.08,enamel);
      }
      for(const y of [.36,1.25]){
        block(x,y,z,1.5,.124,2.23,iron);
        for(const d of [-.75,.75])block(x+d,y+.02,z,.038,.10,2.25,ochre);
      }
      crate(x,.426,z-.45,1.07,.68,.87,iron);
      crate(x,.426,z+.51,1.17,.54,.79,'#575e4a');
      crate(x+.08,1.314,z+.33,1.03,.62,1.06,x<0?enamel:ochre);
      block(x-.13,1.43,z-.62,.86,.23,.57,x<0?ochre:enamel);
      for(const dx of [-.66,.66])block(x+dx,1.48,z+1,.079,.38,.08,steel);
      rod([x-.66,1.67,z+1],[x+.66,1.67,z+1],.052,iron);
    }
    for(const [x,z] of [[-20.5,5.35],[8.8,18.5],[8.8,23.5]]){
      const wide=z<20?2.49:1.84;
      block(x,.17,z,wide,.34,1.54,rubber);
      crate(x,.34,z,wide,1.29,1.58,x<0?'#535b4c':iron);
      crate(x-.17,1.64,z,1.46,.67,1.14,z>20?ochre:enamel);
      if(z<20)crate(x+1.94,0,z+.19,1.21,1.89,1.58,'#444749');
    }
    // Scratched access faces, vertical drawer pulls and inventory tags
    // break up the matching core benches without covering their sockets.
    for(const [i,z] of [5.8,9.4,13].entries()){
      havenPanelBox(m,[-13.5,1.62,z-1.436],[1.39,.88,.089],steel,Math.PI,i===2?1:3);
      for(const dz of [-1.19,1.19]){
        block(-12.71,1.55,z+dz,.08,.74,.067,iron);
        block(-12.69,1.70,z+dz*.81,.047,.107,.24,i===1?ochre:edge);
      }
      crate(-13.55,2.28,z+.46,1.02,i===2?.78:.49,1.14,i===1?ochre:iron);
    }

    // Switch cabinets sit clear of the rib flanges, with a narrow
    // reveal around the doors and a common cable tray under the sill.
    for(const z of [4.3,12.9,21.5,30.1]){
      block(-28.28,2.42,z,1.06,4.68,7.78,iron);
      for(let i=-1;i<=1;i++){
        const cz=z+i*2.48;
        havenPanelBox(m,[-27.71,2.22,cz],[2.35,3.96,.18],steel,Math.PI/2,i===0?1:3);
        block(-27.58,1.96,cz-.93,.083,.53,.08,edge);
        block(-27.57,3.76,cz+.74,.096,.10,.24,i?ochre:lamp,i?0:.64);
      }
      block(-27.79,4.71,z,.94,.24,7.74,enamel);
      block(-27.56,4.55,z,.29,.096,2.82,lamp,.89);
      for(const y of [5.91,7.65])rod([-28.29,y,z-4.19],[-28.29,y,z+4.19],.094,iron);
    }
    for(const x of [-19.62,5.02]){
      const side=x<0?-1:1;
      for(const d of [.52,2.03]){
        const px=x+d*side;
        rod([px,.18,31.96],[px,10.8,31.96],.119,d>1?copper:iron,10);
        block(px,.20,31.96,.56,.40,.56,enamel);
        block(px,10.78,32.86,.42,.43,1.78,enamel);
        block(px,5.76,32.62,.22,.16,1.43,iron);
        for(const y of [.45,3.26,5.72,7.43,9.91])block(px,y,31.96,.34,.136,.34,steel);
      }
      for(let i=0;i<6;i++)block(x+side*.32,.9+i*1.54,32.085,.071,1.43,.128,iron);
    }
    for(const x of [-20,-14,-10,1,10]){
      for(const z of [8.6,17.2,25.8]){
        rod([x,11.96,z],[x,11.96,z+8.6],.144,x===-14?copper:iron,8);
        block(x,11.89,z+4.3,.37,.30,.18,steel);
      }
    }
  }
  function wickSampleApron(m){
    const bench=mesh(),gold='#ac8850',frame='#63706d',aluminum='#a4aaa1',rubber='#343b3c';
    const floorWidth=1.24*48,floorLength=1.45*48,dx=floorWidth/10,dz=floorLength/12;
    // Build the fittings in metres, then place them on the same fracture piece as the deck.
    for(let x=0;x<10;x++)for(let z=0;z<12;z++){
      const cx=(x-4.5)*dx,cz=(z-5.5)*dz,start=bench.p.length;
      box(bench,[cx,-.036,cz],[dx-.023,.072,dz-.023],'#55574f');
      const finish=(x*3+z*7)%8;
      mapSurfaceTriangles(bench,start,bench.p.length,(px,y,pz,c)=>{
        if(c[1]<-.001)return null;
        let u=(px-cx)/dx+.5,v=(pz-cz)/dz+.5;
        if(finish&1)[u,v]=[v,u];
        return [.502+.496*(finish&2?1-u:u),.004+.992*(finish&4?1-v:v)];
      });
    }
    wickPressureBay(bench);
    wickServiceBay(bench);
    // The runners stop outside the central launch path. Both ends of the gantry
    // carry a web and two flanges, and the hoist hangs from the lower flange.
    for(const x of [-20,-10]){
      for(const z of [17,21]){
        box(bench,[x,.073,z],[.79,.146,.75],aluminum);
        box(bench,[x,2.48,z],[.30,4.89,.32],frame);
        for(const side of [-1,1])box(bench,[x+side*.18,2.48,z],[.075,4.89,.46],frame);
        tube(bench,[x,3.66,z],[x+(x===-20?1:-1)*1.18,4.82,z],.10,.10,frame,8);
        for(const sx of [-.29,.29])for(const sz of [-.22,.22])
          tube(bench,[x+sx,.14,z+sz],[x+sx,.19,z+sz],.058,.055,'#73694e',6);
      }
      box(bench,[x,4.96,19],[.39,.31,4.48],frame);
      tube(bench,[x,5.50,17],[x,5.78,17],.156,.125,'#9a6049',14);
      for(const y of [5.48,5.79])tube(bench,[x,y,17],[x,y+.055,17],.168,.168,frame,14);
      for(const sz of [-.12,.12])tube(bench,[x,5.51,17+sz],[x,5.80,17+sz],.018,.018,aluminum,8);
      tube(bench,[x,1.25,17],[x,4.77,21],.072,.072,aluminum,8);
    }
    for(const z of [17,21]){
      box(bench,[-15,5.23,z],[10.62,.47,.14],gold);
      for(const y of [5.01,5.45])box(bench,[-15,y,z],[10.75,.085,.44],gold);
    }
    box(bench,[-12,4.77,17],[1.47,.32,.68],frame);
    box(bench,[-12,4.64,16.77],[1.25,.14,.30],'#fff0d4',.92);
    const carriage=-15.8;
    for(const z of [17,21])for(const side of [-1,1]){
      const x=carriage+side*.39;
      tube(bench,[x,5.11,z-.27],[x,5.11,z-.08],.125,.125,rubber,12);
      box(bench,[x,4.95,z-.27],[.14,.38,.12],aluminum);
    }
    box(bench,[carriage,4.70,19],[1.20,.29,4.62],frame);
    tube(bench,[carriage-.46,4.37,19],[carriage+.48,4.37,19],.26,.26,steel,16);
    for(let j=-4;j<=4;j++)tube(bench,[carriage+j*.084,4.37,19],[carriage+j*.084+.046,4.37,19],.279,.279,aluminum,16);
    for(const s of [-1,1]){
      tube(bench,[carriage+s*.32,4.39,18.74],[carriage+s*.30,2.72,18.75],.026,.026,rubber,8);
      tube(bench,[carriage+s*.30,2.72,18.75],[carriage+s*.77,1.63,18.75],.036,.036,aluminum,8);
    }
    box(bench,[carriage,2.72,18.75],[.76,.19,.25],gold);
    // Three transport skids. The one under the spreader is latched for lifting.
    for(const [i,x] of [carriage,-11.9,-19].entries()){
      const z=i===1?22.2:18.75,body=i===1?'#ad896a':'#7b8b83';
      for(const sx of [-.67,.67])box(bench,[x+sx,.12,z],[.27,.24,1.65],rubber);
      box(bench,[x,.87,z],[1.59,1.30,1.51],body);
      for(const sx of [-.77,.77]){
        box(bench,[x+sx,.93,z],[.09,1.41,1.57],frame);
        box(bench,[x+sx,1.59,z],[.17,.13,.28],gold);
      }
      box(bench,[x,1.55,z],[1.66,.09,1.60],aluminum);
      box(bench,[x,.99,z-.77],[.58,.42,.08],frame);
      box(bench,[x,1.04,z-.82],[.40,.15,.03],'#899f92',.18);
    }
    // Bench with core sleeves under the upper shelf, instrument drawers and work light.
    for(const z of [5.8,9.4,13]){
      const x=-13.5;
      for(const sx of [-.70,.70])for(const sz of [-1.48,1.48]){
        box(bench,[x+sx,1.14,z+sz],[.11,2.28,.11],aluminum);
        box(bench,[x+sx,.045,z+sz],[.29,.09,.29],frame);
      }
      for(const y of [.27,1.12,2.22])box(bench,[x,y,z],[1.64,.105,3.20],frame);
      for(let j=-1;j<=1;j++){
        const cz=z+j*.87;
        tube(bench,[x-.64,.59,cz],[x+.64,.59,cz],.26,.26,'#8c958c',18);
        for(const end of [-1,1])tube(bench,[x+end*.58,.59,cz],[x+end*.68,.59,cz],.285,.277,gold,18);
        tube(bench,[x+.67,.59,cz],[x+.70,.59,cz],.21,.20,rubber,16);
      }
      box(bench,[x,1.55,z],[1.37,.75,2.80],'#687876');
      for(const dy of [1.39,1.70]){
        box(bench,[x+.70,dy,z],[.10,.27,2.62],aluminum);
        tube(bench,[x+.78,dy,z-.32],[x+.78,dy,z+.32],.036,.036,frame,8);
      }
      box(bench,[x+.72,2.14,z],[.17,.09,1.85],'#ffdcb1',.74);
    }
    // Shielded transfer cell. Its open service face exposes the cassette locks,
    // cable glands and the space behind the visor from an oblique camera.
    const cellX=4.4,cellZ=26,coating='#aa9e88';
    box(bench,[cellX,.12,cellZ],[5.66,.24,3.55],frame);
    box(bench,[cellX,1.81,cellZ+1.62],[5.45,3.30,.20],coating);
    for(const s of [-1,1]){
      const x=cellX+s*2.59;
      box(bench,[x,1.90,cellZ],[.22,3.53,3.40],coating);
      for(const z of [cellZ-1.54,cellZ+1.46]){
        box(bench,[x,1.87,z],[.37,3.60,.19],frame);
        for(const y of [.32,1.95,3.38])tube(bench,[x,y,z-.12],[x,y,z-.17],.073,.066,gold,8);
      }
      tube(bench,[x+s*.20,.57,cellZ-1.48],[x+s*.20,2.97,cellZ-1.48],.096,.096,'#856951',12);
    }
    box(bench,[cellX,3.64,cellZ],[5.77,.27,3.74],frame);
    box(bench,[cellX,3.48,cellZ-1.63],[4.91,.14,.32],rubber);
    for(const sx of [-1.21,1.21])box(bench,[cellX+sx,3.445,cellZ-1.81],[2.19,.058,.06],'#ffdfac',.79);
    for(let i=0;i<4;i++){
      const x=cellX-1.88+i*1.25;
      box(bench,[x,.80,cellZ-.60],[1.16,1.18,1.37],frame);
      box(bench,[x,1.42,cellZ-.59],[1.21,.12,1.44],aluminum);
      for(const y of [.56,1.03]){
        box(bench,[x,y,cellZ-1.30],[1.03,.35,.09],coating);
        tube(bench,[x-.19,y+.04,cellZ-1.37],[x+.19,y+.04,cellZ-1.37],.031,.031,rubber,8);
      }
      box(bench,[x,1.89,cellZ-.60],[1.06,.85,1.15],rubber);
      for(const sx of [-.26,.26]){
        const z=cellZ-1.19;
        tube(bench,[x+sx,1.93,z+.10],[x+sx,1.93,z-.07],.207,.222,aluminum,16);
        tube(bench,[x+sx,1.93,z-.072],[x+sx,1.93,z-.091],.160,.157,'#4b514d',16);
      }
      for(const sx of [-.47,.47])tube(bench,[x+sx,1.53,cellZ-.27],[x+sx,2.71,cellZ-.27],.037,.037,aluminum,8);
      box(bench,[x,2.43,cellZ-.29],[.97,.45,.078],'#5c797d',.16);
    }
    for(const y of [2.04,2.60,3.02])tube(bench,[cellX-2.51,y,cellZ+1.37],[cellX+2.51,y,cellZ+1.37],.078,.078,y===2.60?gold:aluminum,12);
    const start=m.p.length/3;
    for(let i=0;i<bench.p.length;i+=3){
      m.p.push(1.09+bench.p[i]/48,-.0325+bench.p[i+1]/48,.92+bench.p[i+2]/48);
      m.n.push(bench.n[i],bench.n[i+1],bench.n[i+2]);m.c.push(bench.c[i],bench.c[i+1],bench.c[i+2]);m.e.push(bench.e[i/3]);
    }
    m.surfaceAtlas='art/deck-bay-materials.webp';m.materialScale=6;m.uv??=[];
    for(let i=0;i<bench.uv.length;i++)if(bench.uv[i]!==undefined)m.uv[2*start+i]=bench.uv[i];
  }
  function wickReceivingWorks(m){
    const iron='#3c4447',ochre='#b16e3b',bone='#bdb6a4',blue='#567882';
    // The pad meets the bottom of the pressure gallery at deck height.
    // Leave a strip of clear wall around the hatch for the two status lamps.
    box(m,[1.08,.032,.258],[.367,.129,.127],steel);
    box(m,[1.08,.019,.327],[.123,.104,.017],iron);
    for(const side of [-1,1]){
      const x=1.08+.025*side;
      box(m,[x,.016,.337],[.047,.091,.009],bone);
      box(m,[x,.031,.343],[.031,.026,.004],dark);
      box(m,[x,.031,.346],[.026,.019,.003],blue,.18);
      box(m,[1.08+.068*side,.04,.329],[.018,.037,.023],iron);
      box(m,[1.08+.068*side,.04,.342],[.012,.029,.006],titanium);
      for(const y of [.002,.018,.034,.05])box(m,[1.08+.116*side,y,.325],[.061,.008,.012],dark);
      for(const i of [0,1,2,3])box(m,[1.08+side*(.009+.016*i),-.027,.365],[.009,.008,.064],ochre,0,-side*.32);
    }
    box(m,[1.08,.078,.351],[.17,.009,.061],iron);
    box(m,[1.08,.072,.37],[.129,.004,.009],'#ffddad',.8);
    // Sill, return ducts and individual pressure panes across the darkroom.
    // The interior camera sits at z .316. Keep the outer frame behind it.
    box(m,[1.08,.258,.282],[.405,.178,.015],iron);
    for(let i=0;i<7;i++){
      const x=.919+i*.0535;
      for(let j=0;j<2;j++){
        const lit=(i===2||i===4||i===5)&&j===0;
        box(m,[x,.224+j*.066,.294],[.048,.058,.009],lit?'#e5ae77':blue,lit?.68:.23);
      }
      box(m,[x,.353,.287],[.05,.026,.016],i===5?ochre:steel);
      box(m,[x,.153,.289],[.044,.028,.025],bone);
      for(let k=0;k<4;k++)box(m,[x,.143+k*.006,.303],[.038,.002,.004],iron);
    }
    for(const y of [.177,.257,.329,.376])box(m,[1.08,y,.301],[.416,.008,.021],titanium);
    for(const x of [.858,1.302]){
      box(m,[x,.203,.273],[.029,.421,.038],steel);
      for(const z of [-.255,.268])tube(m,[x,.025,z],[x,.426,z],.011,.011,ochre,12);
      for(const y of [.085,.206,.336,.402])box(m,[x,y,.285],[.044,.022,.036],bone);
      tube(m,[x,.376,.279],[x,.376,.496],.007,.007,iron,8);
      tube(m,[x,.334,.288],[x,.376,.48],.005,.005,titanium,8);
    }
    // Ribbed sunshade and ventilators on the roof.
    box(m,[1.08,.385,.37],[.49,.016,.26],iron);
    for(let k=0;k<13;k++){
      const x=.846+.039*k;
      box(m,[x,.396,.369],[.009,.014,.272],titanium);
      box(m,[x,.378,.494],[.034,.015,.018],k%3?steel:ochre);
    }
    for(const x of [.948,1.16]){
      box(m,[x,.443,.04],[.147,.081,.23],steel);
      for(let i=0;i<8;i++)box(m,[x,.488,-.058+i*.028],[.153,.013,.012],titanium);
      for(let j=0;j<5;j++)box(m,[x,.419+j*.012,.158],[.129,.006,.012],iron);
    }
    // Low guide lights and inset rail sockets across the visible edge of
    // the apron. The horizontal feed pipes continue around both corners.
    for(let i=0;i<16;i++){
      const x=.51+i*.0773;
      box(m,[x,-.068,1.649],[.073,.06,.014],i%4===0?ochre:iron);
      box(m,[x,-.06,1.658],[.059,.033,.009],steel);
      box(m,[x,-.06,1.664],[.047,.02,.006],dark);
      box(m,[x,-.041,1.666],[.056,.006,.009],i%4===0?amber:bone,i%4===0?.82:0);
      box(m,[x,-.083,1.68],[.009,.03,.036],titanium);
    }
    for(const y of [-.078,-.09]){
      tube(m,[.455,y,1.677],[1.725,y,1.677],.005,.005,y<-.08?ochre:steel,12);
      for(const x of [.455,1.725])tube(m,[x,y,.24],[x,y,1.677],.005,.005,y<-.08?ochre:steel,12);
    }
    // Braced tray under the pier. Tie both rows of struts to longitudinal beams.
    for(const x of [.33,1.10]){
      const y=x<1?-.38:-.29,z=x<1?.16:.28;
      tube(m,[x,y,z],[x,y,z+.96],.031,.031,steel,10);
      for(let j=0;j<4;j++){
        const end=[x,y,z+j*.32];
        tube(m,end,[.72,-.086,.36+j*.32],.014,.014,iron,8);
        if(j>0)tube(m,end,[1.38,-.082,.04+j*.32],.012,.012,titanium,8);
      }
    }
  }
  function wickPumpWorks(m){
    // Inspection walk around the pressure drum, with alternating replaceable
    // heat shields and twin feeds to the eight condenser banks below.
    const rand=grow(753),iron='#303c48',brass='#bd8854';
    for(let j=0;j<32;j++){
      const a=j*TAU/32,b=a+TAU/32;
      const skin=shade(j%4===0?'#976549':'#758590',.76+rand()*.37);
      quad(m,radial(a+.007,.475,-.386),radial(b-.007,.475,-.386),
        radial(b-.007,.438,-.089),radial(a+.007,.438,-.089),skin,0,[0,-.2,0]);
      for(const y of [-.09,-.049]){
        tube(m,radial(a,.485,y),radial(b,.485,y),.004,.004,y<-.08?steel:brass,5);
      }
      tube(m,radial(a,.485,-.09),radial(a,.485,-.049),.003,.003,iron,5);
      if(j%2===0)tube(m,radial(a,.42,-.15),radial(a,.485,-.09),.009,.009,steel,5);
      if(j%4)continue;
      const angle=a+.093;
      for(const d of [-.029,.029]){
        const top=radial(angle,.478,-.11,d),foot=radial(angle,.535,-.401,d);
        tube(m,top,foot,.014,.014,iron);
        tube(m,top,radial(angle,.417,-.064,d),.014,.014,brass);
        tube(m,foot,radial(angle,.433,-.418,d),.014,.014,brass);
      }
      for(let i=0;i<7;i++){
        const u=i/6;
        box(m,radial(angle,.493+.038*u,-.164-.19*u),[.111,.017,.049],i%2?steel:'#8d9899',0,Math.PI/2-angle);
      }
    }
    disc(m,.298,.315,.297,.286,iron,48);
    disc(m,.315,.329,.19,.182,titanium,32);
    disc(m,.329,.334,.145,.144,steel,32);
    for(let j=0;j<16;j++){
      const a=j*TAU/16;
      box(m,radial(a,.237,.32),[.051,.018,.073],j%4?steel:brass,0,Math.PI/2-a);
      if(j%4===0)box(m,radial(a,.237,.331),[.022,.006,.044],amber,.64,Math.PI/2-a);
    }
  }
  function wickSurvey(part=null){
    const m=mesh();
    if(part===null||part===0){
      disc(m,-.46,.12,.47,.4,steel,48);disc(m,.12,.3,.4,.32,titanium,48);
      wickPumpWorks(m);
      for(const y of [-.41,-.28,-.15,.105,.135,.276]){
        const radius=y<.12?.4+(.12-y)*.12:.4-(y-.12)*.44;
        disc(m,y,y+.014,radius+.015,radius+.015,y<0?charcoal:steel,48);
      }
      for(let j=0;j<36;j++){
        const a=j*TAU/36;
        for(const y of [.17,.218]){
          const at=radial(a,.408-(y-.12)*.44,y);
          box(m,at,[.047,.032,.019],dark,0,Math.PI/2-a);
          box(m,radial(a,.42-(y-.12)*.44,y),[.036,.018,.009],j%5===2?amber:ice,(j*7+Math.round(y*100))%5<2?.67:.10,Math.PI/2-a);
        }
      }
      for(let i=0;i<10;i++){
        const a=i*TAU/10,at=radial(a,.42,.03);
        box(m,at,[.13,.07,.035],i%3===0?amber:'#718d99',i%3===0?.8:.1,-a);
        tube(m,radial(a,.38,-.15),radial(a,.71,-.52),.026,.038,steel);
      }
    }
    if(part===null||part===1){
      tube(m,[.25,-.07,0],[1.18,-.07,0],.16,.14,steel,8);
      for(let i=0;i<6;i++)box(m,[.35+i*.14,.085,0],[.045,.035,.21],amber,.65);
      box(m,[1.08,.23,0],[.48,.35,.55],titanium);
      wickReceivingWorks(m);
      // Service apron, retractable umbilicals and a sheltered walkway to the hatch.
      box(m,[1.09,-.0665,.92],[1.24,.065,1.45],steel);
      wickSampleApron(m);
      for(let j=0;j<14;j++){
        const z=.26+j*.10;
        for(const side of [-1,1]){
          box(m,[1.09+side*.43,-.0324,z],[.009,.0002,.060],'#b9a172');
          if(j%3===0){
            const x=1.09+side*.57;
            box(m,[x,-.030,z],[.017,.005,.015],charcoal);
            tube(m,[x,-.0275,z],[x,-.025,z],.0068,.0056,titanium,12);
            tube(m,[x,-.025,z],[x,-.0238,z],.0049,.0044,ice,12,.66);
          }
        }
      }
      for(let j=0;j<4;j++){
        const z=.36+j*.32;tube(m,[.52,-.07,z],[.33,-.38,z-.20],.023,.035,titanium,6);
        tube(m,[1.64,-.07,z],[1.1,-.29,z-.08],.018,.036,steel,6);
      }
      for(const x of [.48,1.69]){
        tube(m,[x,.074,.22],[x,.074,.66],.009,.009,amber,6);
        for(const z of [.22,.44,.66])tube(m,[x,-.025,z],[x,.074,z],.007,.007,titanium,6);
      }
      // The observation gallery also looks across the eastern berth toward the Rift star.
      box(m,[1.331,.255,0],[.023,.24,.48],dark);
      for(const z of [-.154,0,.154])box(m,[1.344,.258,z],[.012,.17,.137],'#728c9c',.32);
      for(const y of [.14,.37])tube(m,[1.331,y,-.25],[1.331,y,.25],.014,.014,titanium,6);
    }
    if(part===null||part===2){
      tube(m,[-.30,.03,0],[-.78,.20,0],.09,.10,titanium,8);
      tube(m,[-.77,.12,0],[-.77,.69,0],.065,.034,steel,16);
      for(const side of [-1,1]){
        const rail=(u,z)=>[-.77+side*.066,.17+u*.47,z];
        for(const z of [-.056,.056])tube(m,rail(0,z),rail(1,z),.009,.006,titanium,6);
        for(let i=0;i<6;i++){
          const z=i%2?.056:-.056;
          tube(m,rail(i/6,z),rail((i+1)/6,-z),.005,.005,'#a87441',5);
          tube(m,rail(i/6,z),[-.77,.17+i*.47/6,0],.005,.005,steel,5);
        }
        tube(m,rail(1,.056),[-.77,.69,0],.009,.014,steel);
      }
      // The dish and feed stay on the antenna fragment after separation.
      const bowl=(a,r)=>[-.77+.38*r*Math.cos(a),.69+.13*r*r+.18*r*Math.sin(a),.32*r*Math.sin(a)];
      const feed=[-.77,1.02,-.157];
      for(let j=0;j<48;j++){
        const a=j*TAU/48,b=(j+1)*TAU/48,start=bowl(a,1);
        tube(m,start,bowl(b,1),.011,.011,titanium,6);
        if(j%3===0)tube(m,bowl(a,0),start,.012,.007,steel,6);
        if(j%16===0)tube(m,start,feed,.006,.005,titanium,6);
        for(let k=0;k<6;k++){
          const r=k/6,t=(k+1)/6;
          quad(m,bowl(a,r),bowl(a,t),bowl(b,t),bowl(b,r),j%3===0?'#77838a':'#8d999d',0,[-.77,.25,0]);
        }
      }
      tube(m,feed,[-.77,1.097,-.195],.046,.027,'#ac7946',14);
    }
    return m;
  }
  function veilFlagship(registry){
    // Dimensions are in 68 m hull units. A crew window spans 1.3 m.
    const m=mesh(),rand=grow([...registry].reduce((h,c)=>Math.imul(h,31)+c.charCodeAt(0)|0,7));
    const paint=['#737e72','#748479','#68786e','#81897a','#788475'],repair=['#92785d','#9da292','#515c58'];
    const sections=[[-3.5,.46,.43],[-3.32,.68,.57],[-2.86,.88,.71],[-2.34,1,.80],[-1.65,1.06,.82],[-.9,1.08,.80],
      [-.15,1.07,.76],[.64,1.01,.73],[1.32,.88,.64],[1.91,.74,.53],[2.68,.58,.45],[3.24,.44,.36],[3.56,.31,.28],[3.7,.13,.17]];
    const facets=32,section=(z,w,h)=>Array.from({length:facets},(_,i)=>{
      const a=TAU*i/facets,x=Math.cos(a),y=Math.sin(a);
      return [Math.sign(x)*Math.abs(x)**.64*w,Math.sign(y)*Math.abs(y)**.76*h,z];
    });
    const hull=sections.map(([z,w,h])=>section(z,w,h));
    for(let i=0;i<hull.length-1;i++){
      const a=hull[i],b=hull[i+1],inside=midway(mean(a),mean(b));
      for(let j=0;j<facets;j++){
        const k=(j+1)%facets,plate=rand()<.075?repair[Math.floor(rand()*repair.length)]:paint[Math.floor(rand()*paint.length)];
        quad(m,a[j],a[k],b[k],b[j],shade(plate,.88+rand()*.15),0,inside);
      }
    }
    cap(m,hull[0],charcoal,0,[0,0,-3.2]);cap(m,hull.at(-1),steel,0,[0,0,3.2]);
    const shapeAt=z=>{
      const i=sections.findIndex(([at])=>at>=z),a=sections[i-1],b=sections[i],u=(z-a[0])/(b[0]-a[0]);
      return [a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u];
    };
    for(let j=0;j<28;j++){
      const z=-3.13+j*.239,[w,h]=shapeAt(z),bulwark=section(z,w*1.003,h*1.004);
      join(m,bulwark,section(z+.009,w*1.003,h*1.004),'#47554f');
      if(j%4===0)join(m,section(z+.02,w*1.009,h*1.018),section(z+.042,w*1.009,h*1.018),'#9b9d88');
    }
    for(const side of [-1,1]){
      for(let j=0;j<14;j++){
        const z=-2.65+j*.323,[w,h]=shapeAt(z);
        const x=side*(w+.021),patch=rand()<.16,lit=rand()>.14;
        box(m,[side*w,.07,z],[.064,.223,.288],patch?'#78867c':'#495951');
        box(m,[x,.095,z],[.038,.12,.262],charcoal);
        for(let row=0;row<2;row++)for(let k=0;k<5;k++){
          const on=lit&&rand()>.16;
          box(m,[side*(w+.043),.068+row*.053,z-.103+k*.051],[.008,.018,.025],
            on?(rand()>.63?'#efbd84':'#a8c8c1'):'#374644',on?.66:.02);
        }
        if(j%3===0){
          tube(m,[side*w*.90,-h*.55,z-.15],[side*w*.90,-h*.55,z+.17],.031,.031,'#a48969',12);
          for(const k of [-1,1])tube(m,[side*w*.90,-h*.55,z+k*.10],[side*w*.90,-h*.55,z+k*.10+.013],.036,.036,steel,12);
        }
        if(patch)box(m,[side*(w+.036),-.1,z],[.02,.032,.17],'#9b805d');
      }
      // Two armoured boat bays. The doors sit behind the jambs; their orange
      // guide strips and person-sized service hatches remain visible in shadow.
      const z=side>0?-.60:.36,x=side*1.063;
      box(m,[x,-.17,z],[.055,.28,.75],dark);
      for(const end of [-1,1])box(m,[x+side*.055,-.17,z+end*.38],[.11,.32,.045],steel);
      for(const y of [-.305,-.035])box(m,[x+side*.05,y,z],[.11,.038,.80],steel);
      for(let k=0;k<15;k++){
        box(m,[x+side*.032,-.16,z-.34+k*.048],[.02,.20,.039],k%3?charcoal:'#56625e');
        if(k%2===0)box(m,[x+side*.11,-.294,z-.34+k*.048],[.012,.015,.025],'#efb46a',.83);
      }
      for(let j=0;j<6;j++){
        const dz=-2.55+j*.40,[w,h]=shapeAt(dz);
        box(m,[side*w*.48,h*.94,dz],[.25,.055,.27],'#495850');
        for(let l=0;l<5;l++)box(m,[side*w*.48,h*.985,dz-.1+l*.047],[.221,.017,.014],'#9aa294');
      }
      const ex=side*.58;
      tube(m,[ex,-.11,-2.74],[ex,-.11,-3.46],.35,.29,'#424e4b',28);
      for(let k=0;k<6;k++)tube(m,[ex,-.11,-3.43+k*.105],[ex,-.11,-3.403+k*.105],.30+k*.008,.30+k*.008,'#858a76',28);
      tube(m,[ex,-.11,-3.47],[ex,-.11,-3.49],.24,.23,charcoal,28);
      tube(m,[ex,-.11,-3.492],[ex,-.11,-3.496],.155,.155,'#b68459',28,.57);
    }
    // Bridge galley, communications mast, radiators and staggered deckhouses.
    for(let j=0;j<4;j++){
      const z=-1.84+j*.23,w=.65-j*.07,h=.11+j*.045;
      box(m,[0,.77+h/2,z],[w,h,.26],paint[j]);
      for(let k=0;k<7;k++)box(m,[-w*.39+k*w*.13,.77+h,z+.132],[.036,.021,.009],'#b5d1c7',.58);
    }
    tube(m,[0,.88,-1.74],[0,1.49,-1.80],.043,.014,'#a98e63',12);
    tube(m,[-.27,1.27,-1.78],[.27,1.27,-1.78],.016,.016,steel,10);
    for(const side of [-1,1])tube(m,[side*.27,1.27,-1.78],[0,1.02,-1.75],.009,.009,steel,8);
    // Staggered barbettes rise through the armoured shoulders. Use the
    // finished race centres for the guns, including their collision poses.
    m.batterySeats=[[.82,.77,.72],[-.82,.815,-.64]];
    for(const [x,y,z] of m.batterySeats){
      const drum=(a,b,r,s,color)=>tube(m,[x,a,z],[x,b,z],r,s,color,24);
      drum(.29,y-.054,.214,.183,'#59655e');
      drum(y-.056,y-.036,.193,.19,'#919786');
      drum(y-.036,y-.014,.179,.179,charcoal);
      drum(y-.014,y,.185,.174,'#747e72');
      for(let i=0;i<12;i++){
        const a=TAU*i/12;
        box(m,[x+.184*Math.sin(a),y-.025,z+.184*Math.cos(a)],[.018,.022,.016],i%3?steel:'#d49f62',0,a);
      }
    }
    return m;
  }
  function veilPump(){
    const m=mesh(),paint='#56777d',oxide='#896344',nickel='#9baeb0';
    box(m,[0,0,0],[9,6,30],dark);
    for(const side of [-1,1]){
      const x=side*12;
      tube(m,[x,0,-16],[x,0,14],4.6,4.6,paint,24);
      tube(m,[x,0,-19],[x,0,-16],2.1,4.6,nickel,24);
      tube(m,[x,0,14],[x,0,17],4.6,2.5,nickel,24);
      for(let z=-12;z<=12;z+=6){
        tube(m,[x,0,z-.35],[x,0,z+.35],4.85,4.85,oxide,24);
        tube(m,[side*3,-2,z+2],[x,-3,z],.65,.65,steel,8);
        tube(m,[side*3,2,z-2],[x,3,z],.48,.48,steel,8);
      }
      tube(m,[x,3,-13],[x,7,-13],.66,.66,oxide,12);
      tube(m,[x,7,-13],[side*3,7,-13],.66,.66,oxide,12);
    }
    for(let i=0;i<6;i++)box(m,[0,3.2,-12+i*3.6],[6.9,.45,2.5],i%2?steel:paint);
    box(m,[0,4.5,11],[7,4,6],paint);
    for(let i=-2;i<=2;i++)box(m,[i*1.2,5.3,14.06],[.85,1.05,.12],'#9bdae1',.58);
    tube(m,[0,-3,0],[0,-8,0],4.4,6.8,oxide,24);
    const skirt=(r,y)=>Array.from({length:32},(_,i)=>radial(TAU*i/32,r,y));
    const lip=skirt(8.2,-15),throat=skirt(6.8,-8);
    join(m,throat,lip,steel);
    const innerLip=skirt(7.76,-15),innerThroat=skirt(6.34,-8);
    for(let i=0;i<32;i++){
      const j=(i+1)%32;
      quad(m,innerLip[i],innerLip[j],innerThroat[j],innerThroat[i],charcoal);
      quad(m,lip[i],innerLip[i],innerLip[j],lip[j],nickel);
    }
    tube(m,[0,-14,0],[0,-7.8,0],.85,1.65,nickel,18);
    for(const side of [-1,1]){
      for(let j=0;j<3;j++){
        const x=side*(6+j*1.3),z=-9+j*3;
        tube(m,[x,-1,z],[x,-6,z],.42,.42,oxide,10);
        tube(m,[x,-6,z],[side*4.6,-6,z],.42,.42,oxide,10);
      }
      box(m,[side*7.25,4.6,-4],[3.1,.45,16.4],charcoal);
      for(const z of [-11,-7,-3,1,4]){
        tube(m,[side*8.65,4.8,z],[side*8.65,6.9,z],.15,.15,oxide,8);
      }
      tube(m,[side*8.65,6.9,-11],[side*8.65,6.9,4],.15,.15,oxide,8);
    }
    ring(m,8.3,.55,-15,32,nickel);
    return m;
  }
  function veilRotor(){
    const m=mesh();
    disc(m,-.7,.7,1.4,1.25,steel,16);
    for(let i=0;i<10;i++){
      const a=i*TAU/10;
      // A blade is one sheet seen from both sides. Canvas culls by the stored
      // normal, so each side needs its own plate on the same fold; WebGL draws
      // either.
      const blade=[radial(a,1,0),radial(a+.12,7.4,.55),radial(a+.36,7.3,-.4),radial(a+.40,1,-.25)];
      quad(m,blade[0],blade[1],blade[2],blade[3],'#758f90');quad(m,blade[0],blade[3],blade[2],blade[1],'#758f90');
    }
    return m;
  }
  function veilFragment(part){
    const m=mesh(),heavy=part.startsWith('flag'),bow=part.endsWith('bow'),middle=part==='cruiser spine';
    const width=heavy?24:15,height=heavy?13:9,end=heavy?82:55;
    // Torn frames remain open. Box girders and longitudinal strips give the
    // fracture faces thickness from either side, including a flight inside.
    const ribs=7;
    for(let i=0;i<ribs;i++){
      const u=i/(ribs-1),z=(u-.5)*end,w=width*(bow?1-.73*u:1-.16*u),h=height*(bow?1-.60*u:1-.12*u);
      for(const side of [-1,1]){
        box(m,[side*w,0,z],[1.2,h*2,1.65],steel);
        for(const y of [-h,h])box(m,[side*w*.51,y,z],[w,1.1,1.65],i%3===0?amber:steel);
        if(i<ribs-1&&(i+Number(side>0))%3!==0)box(m,[side*(w-.25),h*.16,z+end/12],[1.5,h*1.68,end/6+.15],i%2?'#565e5b':'#434e4f');
        if(i<ribs-1&&i%3!==1)box(m,[side*w*.47,h-.1,z+end/12],[w*.88,.95,end/6],i%2?'#6c705f':'#5c6560');
      }
    }
    for(let i=0;i<ribs-1;i++){
      const u=i/(ribs-1),z=(u-.5)*end,step=end/(ribs-1);
      const w=width*(bow?1-.73*u:1-.16*u),h=height*(bow?1-.60*u:1-.12*u);
      for(const side of [-1,1]){
        tube(m,[side*w,-h*.83,z],[side*w*.94,h*.69,z+step],.69,.55,'#807765',7);
        tube(m,[side*w*.8,-h*.72,z],[side*w*.89,-h*.58,z+step],.52,.6,'#9c7757',9);
        if(i>0&&i%3!==1){
          for(let k=0;k<3;k++)box(m,[side*(w+.53),h*.26,z+step*(.24+.17*k)],[.24,h*.25,step*.12],charcoal);
        }
      }
      if(i===2&&!middle){
        box(m,[0,h+1.7,z],[w*1.07,3.4,step*1.3],'#676d63');
        box(m,[0,h+4,z+2],[w*.65,2,step*.55],'#414d4c');
        for(let j=-2;j<=2;j++)box(m,[j*w*.12,h+4.5,z+2+step*.282],[w*.08,.6,.14],dark);
      }
    }
    // A snapped turret and a pressure capsule survive on the inner deck.
    const gunZ=bow?end*.16:-end*.18,gunY=height*.92;
    tube(m,[0,gunY-1,gunZ],[0,gunY+1.6,gunZ],width*.37,width*.29,'#4c5756',24);
    box(m,[0,gunY+2,gunZ],[width*.42,3.4,width*.36],'#737b6e');
    for(const side of [-1,1]){
      tube(m,[side*1.15,gunY+2.5,gunZ],[side*1.15,gunY+3.3,gunZ+(side<0?8:5)],.78,.48,'#464d4c',12);
      const x=side*width*.61,h=height*.34;
      tube(m,[x,h,-end*.12],[x,h,end*.07],2.45,2.45,'#565b53',16);
      tube(m,[x,h,end*.07],[x,h,end*.09],2.45,1.75,'#8a8774',16);
      for(let j=0;j<7;j++){
        const z=-end*.35+j*2.8;
        box(m,[side*(width*.89),height*.53,z],[1.4,2.5,2],j%3?'#6b746b':'#353f3f');
      }
      // Torn, oblique plates bridge only portions of the ribs. The remaining
      // voids take the same shape for light, missiles and a fitted ship.
      const lower=[side*width,-height*.7,-end*.48],upper=[side*width,height*.59,-end*.46],
        corner=[side*width*.75,height*.65,-end*.28],rag=[side*width*.81,-height*.37,-end*.49];
      // A torn plate is seen from outside the hull and from a flight within
      // it. Canvas culls by the stored normal, so it carries both faces.
      quad(m,lower,upper,corner,rag,'#505953');quad(m,lower,rag,corner,upper,'#505953');
      tube(m,lower,rag,.46,.19,'#966d4a',7);
    }
    for(const side of [-1,1]){
      tube(m,[side*width*.77,-height,-end*.60],[side*width*(bow?.18:.69),-height*.7,end*.51],.85,1.2,'#927859',8);
      if(!bow&&!middle)tube(m,[side*width*.48,0,-end*.61],[side*width*.48,0,-end*.44],5.4,4.3,charcoal,20);
      tube(m,[side*width*.85,height,-end*.5],[side*width*.65,height*1.5,-end*(side>0?.58:.63)],1.2,.28,titanium,6);
    }
    return m;
  }
  // Silver Harbor's pressure line and the three test chambers have the
  // same service fittings, with different frames and different hulls.
  function frostlineModule(works){
    const m=mesh(),iron='#36404a',seam='#19222d',silver='#a6aaa9',bronze='#b56d39',
      brass='#d69747',ceramic='#c7beb0',copper='#8f4827',rim='#697783';
    m.materialScale=works?4:5;
    m.surfaceAtlas='art/material-hull.webp';
    m.canvasTileScale=.043*m.materialScale;
    m.closedSolids=true;
    m.canvasDepth=true;
    function pipe(a,b,r,color=bronze,n=7){tube(m,a,b,r,r,color,n)}
    function mast(x,y,z,h,r){
      pipe([x,y,z],[x,y+h,z],r,silver);
      for(const f of [.06,.47,.63])pipe([x,y+h*f,z],[x,y+h*f+.17,z],r*2.3,bronze);
      tube(m,[x,y+h,z],[x,y+h+.22,z],.15,.13,'#ff4b16',8,.85);
    }
    function gallery(y,z,l,w){
      box(m,[0,y,z],[w,2.9,l],iron);
      box(m,[0,y+.76,z],[w+.25,1.25,l+.2],seam);
      for(const side of [-1,1]){
        for(let i=0;i<Math.floor(l);i++)
          box(m,[side*(w/2+.16),y+.75,z-l/2+.5+i],[.1,.78,.77],i%5===1?'#96542a':'#ffc271',.22);
        for(let i=0;i<5;i++)box(m,[w*(i-2)*.18,y+.75,z+side*(l/2+.14)],[w*.15,.78,.1],amber,.24);
      }
      box(m,[0,y+1.5,z],[w+.85,.38,l+.85],rim);
      box(m,[0,y+1.82,z],[w,.26,l-.2],iron);
    }
    if(works){
      // Trussed plinth and two narrow walkways. Each bottle has its own
      // saddles, spun end caps and an exposed return into the manifold.
      box(m,[0,-3.5,0],[11,1.8,55],iron);
      box(m,[0,-2.4,0],[14,.64,57],iron);
      box(m,[0,-2.08,0],[11.7,.05,49],seam);
      for(const side of [-1,1]){
        const edge=side*6.9;
        box(m,[side*6.45,-2.1,0],[1.2,.12,56.8],rim);
        for(const y of [-1.64,-1.15])pipe([edge,y,-28],[edge,y,28],.065,brass,5);
        for(let j=-7;j<=7;j++){
          const z=j*4;
          pipe([edge,-2.24,z],[edge,-1.1,z],.07,brass,5);
          if(j<7){
            const foot=[side*6,-4.6,z+2];
            for(const dz of [0,4])pipe(foot,[edge,-2.58,z+dz],.25,rim,5);
            box(m,foot,[1,.69,1.1],iron);
          }
        }
        for(const sign of [-1,1]){
          for(const z of [12.55,20.45]){
            box(m,[side*4,-1.78,z*sign],[4.7,1.52,1.3],iron);
            pipe([side*3.7,-1.38,z*sign],[side*1.28,1.7,z*sign],.41,rim,6);
            box(m,[side*.86,1.12,z*sign],[1.82,.88,1.1],iron);
          }
          // The middle cylinder is elevated between the two side tanks.
          for(const row of side<0?[0,side]:[side]){
            const x=row*4.26,y=row?.46:2.94,z=sign*16.5;
            const at=(d,dy=0)=>[x,y+dy,z+d];
            const paint=row?'#a15534':'#984627';
            pipe(at(-6.4),at(6.4),2.17,paint,20);
            for(const end of [-1,1]){
              let from=at(end*6.4),r=2.17;
              for(let k=1;k<=4;k++){
                const a=k*.35,to=at(end*(6.4+1.86*Math.sin(a))),next=2.17*Math.cos(a);
                tube(m,from,to,r,next,paint,20);from=to;r=next;
              }
              tube(m,from,at(end*8.51),.53,.43,rim,10);
              for(const [d,w,r0,c] of [[3.95,.57,2.29,iron],[4.3,.085,2.31,silver],[6.32,.16,2.21,copper]]){
                pipe(at(end*d-w*.5),at(end*d+w*.5),r0,c,16);
              }
              pipe(at(end*5,2.03),at(end*5,2.88),.28,bronze);
              pipe(at(end*5,2.25),at(end*5,2.42),.43,iron);
            }
            pipe(at(-5.2,2.84),at(5.2,2.84),.19,bronze);
            for(const d of [-2.8,2.8])pipe(at(d-.15,2.84),at(d+.15,2.84),.31,silver);
          }
          // Paired isolation wheels over each manifold, accessible from the rail.
          for(const offset of [-2.8,2.8]){
            const z=sign*16.5+offset;
            pipe([side*4.26,3.3,z],[side*5.62,3.3,z],.13,rim);
            const hoop=(x,r)=>Array.from({length:12},(_,i)=>[side*x,3.3+r*Math.sin(i*TAU/12),z+r*Math.cos(i*TAU/12)]);
            const A=hoop(5.57,.54),B=hoop(5.67,.54),C=hoop(5.67,.42),D=hoop(5.57,.42);
            join(m,A,B,bronze);recess(m,C,D,bronze);
            for(let i=0;i<12;i++){
              const j=(i+1)%12;
              quad(m,B[i],B[j],C[j],C[i],brass,0,A[i]);
              quad(m,D[i],D[j],A[j],A[i],brass,0,C[i]);
              if(i<6&&!(i%2))pipe(D[i],D[i+6],.067,silver,5);
            }
          }
          // A short transfer line from each side tank to the upper one.
          pipe([side*4.26,3.3,sign*16.5],[side*4.26,5.78,sign*16.5],.18,bronze);
          pipe([side*4.26,5.78,sign*16.5],[0,5.78,sign*16.5],.18,bronze);
          for(const z of [6.8,26.4]){
            const x=side*4.1;
            tube(m,[x,-2.1,z*sign],[x,.6,z*sign],.81,.81,rim,12);
            tube(m,[x,.6,z*sign],[x,1.1,z*sign],.81,.34,silver,12);
            pipe([x,1,z*sign],[x,1.65,z*sign],.22,brass);
            pipe([x,1.6,z*sign],[x,1.6,(z>20?22:11)*sign],.17,bronze);
          }
        }
        for(const z of [-6,0,6]){
          const foot=[side*4,-2.1,z];
          for(const d of [-2,2])pipe(foot,[side*4,1.25,z+d],.27,rim,6);
        }
        for(let i=-4;i<=4;i++)box(m,[side*4.05,2.18,i],[.32,2.06,.21],rim);
        for(const z of [-3,3]){
          pipe([edge,-2.1,z],[edge,1.35,z],.18,copper);
          pipe([edge,1.35,z],[side*4,1.35,z],.17,bronze);
          for(const y of [-1,.3,1.12])pipe([edge,y,z],[edge,y+.17,z],.31,brass);
        }
      }
      box(m,[0,1.42,0],[9,.7,16],rim);
      gallery(2.96,0,10,8);
      for(const z of [-6.37,6.37])box(m,[0,2.8,z],[6,2.2,2.72],iron);
      for(let j=0;j<4;j++){
        const at=(q,h)=>[(j&1?1:-1)*q,4.8+h,(j&2?1:-1)*q];
        pipe(at(1.24,0),at(.23,7.9),.095,rim,5);
        for(let n=0;n<4;n++){
          const pt=at(1.24-n*.25,n*1.95),opp=at(.99-n*.25,(n+1)*1.95);
          opp[j&1?2:0]*=-1;
          pipe(pt,opp,.067,bronze,5);
        }
      }
      for(let j=0;j<5;j++)box(m,[0,4.85+1.95*j,0],[2.7-.5*j,.13,2.7-.5*j],silver);
      mast(0,12.6,0,1.62,.09);
      return m;
    }
    // Octagonal pressure hull. The seals are narrower than the sleeves,
    // and the end rings and hatch have the same centre as the chambers.
    const section=(z,x,y,b)=>[[-x+b,y],[x-b,y],[x,y-b],[x,b-y],[x-b,-y],[b-x,-y],[-x,b-y],[-x,y-b]].map(([u,v])=>[u,v,z]);
    function sleeve(a,b,w,h,bevel,col){
      const A=section(a,w,h,bevel),B=section(b,w,h,bevel),inside=[0,0,(a+b)/2];
      join(m,A,B,col);cap(m,A,col,0,inside);cap(m,B,col,0,inside);
    }
    sleeve(-18.22,18.22,4.35,3.09,1.31,seam);
    for(const sign of [-1,1]){
      for(let j=-2;j<=2;j++)sleeve(sign*5.95+j*.24-.065,sign*5.95+j*.24+.065,4.55,3.26,1.29,iron);
      for(const [d,w,h,b,c] of [[17.35,4.75,3.55,1.28,rim],[17.86,4.65,3.44,1.32,ceramic],[18.2,4.1,3,1.17,seam],
        [18.43,3.69,2.8,1.12,rim],[18.65,3.35,2.55,.99,bronze],[18.81,3.09,2.31,1.05,seam],[18.98,2.76,2.11,.99,silver]]){
        sleeve(d*sign,(d+.28)*sign,w,h,b,c);
      }
      box(m,[0,0,19.28*sign],[.08,4.13,.09],iron);
      // The 8 is a later addition to the yard's 12 stencil, in red oxide.
      const plate=(u,v,w,h,col)=>box(m,[-sign*(u-1.31),v,19.29*sign],[w,h,.08],col);
      plate(-.63,.15,.13,1.19,iron);
      for(const v of [-.4,.15,.7]){plate(-.12,v,.54,.11,iron);plate(.62,v-.06,.49,.12,copper)}
      for(const s of [-1,1]){
        plate(-.12+.21*s,.15+.27*s,.12,.56,iron);
        for(const j of [-1,1])plate(.62+.19*s,.09+.27*j,.12,.56,copper);
      }
      for(const side of [-1,1]){
        box(m,[side*3.22,0,18.98*sign],[.16,.96,.14],amber,.57);
        box(m,[side*2.6,0,19.28*sign],[.32,1.12,.16],iron);
      }
    }
    for(const z of [-11.9,0,11.9]){
      sleeve(z-5.29,z+5.29,4.87,3.6,1.35,ceramic);
      for(const end of [-1,1]){
        const d=z+end*5.1;sleeve(d-.17,d+.17,4.96,3.71,1.39,'#8b8278');
      }
      for(const side of [-1,1]){
        box(m,[side*4.87,.1,z],[.34,1.86,9.8],seam);
        for(let j=-3;j<=3;j++){
          const warm=j===(z===0?-2:2);
          box(m,[side*5.04,.09,z+j*1.31],[.13,1.17,1.14],warm?'#ffac47':shade('#165d87',.8+.19*Math.sin(j*4+z)),warm?.27:.13);
          box(m,[side*5.12,.31,z+j*1.31],[.07,.063,1.17],iron);
          box(m,[side*5.12,.09,z+j*1.31],[.07,1.2,.047],iron);
        }
        for(const y of [-1.86,1.85]){
          const a=[side*4.94,y,z-.38],b=[side*4.94,y,z+3.8];
          pipe(a,b,.105,copper);
          for(const pt of [a,b])box(m,pt,[.48,.49,.51],rim);
        }
        for(let i=0;i<3;i++){
          const x=side*4.898,y=z-3.75+i*.53;
          quad(m,[x,-1.35,y],[x,-1.35,y+.34],[x,-2.08,y+.78],[x,-2.08,y+.44],'#c14926',0,[0,-1.8,y]);
        }
        box(m,[side*2.53,3.65,z+3],[1.36,.23,2.47],iron);
        for(let i=-3;i<=3;i++)box(m,[side*2.53,3.8,z+3+i*.31],[1.29,.1,.07],silver);
        box(m,[side*2.65,-3.75,z],[1.62,.59,6.4],rim);
      }
    }
    gallery(4.08,-3.45,3.75,5);
    for(const side of [-1,1])mast(side*.78,3.6,10,side>0?4:3.25,.09);
    const centre=-11.9;
    tube(m,[0,3.6,centre],[0,4.6,centre],2.92,2.83,silver,24);
    const dome=(i,j)=>{const a=i*Math.PI/12,b=j*Math.PI/12,r=2.76*Math.cos(a);return [r*Math.sin(b),4.6+2.76*Math.sin(a),centre+r*Math.cos(b)]};
    for(let i=0;i<6;i++)for(let j=0;j<24;j++){
      const a=dome(i,j),b=dome(i,j+1),c=dome(i+1,j+1),d=dome(i+1,j);
      quad(m,a,b,c,d,shade('#18609b',.57+i*.12+.14*Math.sin(j*.87)),.049,[0,4.6,centre]);
      if(!(j%3))pipe(a,d,.066,bronze,5);
      if(i===0||i===3)pipe(a,b,.049,iron,5);
    }
    return m;
  }
  function veilYardModule(part){
    if(part==='Prison laboratory'||part==='Prison pressure works')return frostlineModule(part==='Prison pressure works');
    const m=mesh(),broken=part.includes('ruin');
    if(part==='lab'||part==='works'||part==='office ruin'||part==='habitat ruin'){
      const len=part==='works'?29:19;
      box(m,[0,0,0],[14,8,len*2],steel);
      for(const side of [-1,1]){
        for(let i=0;i<6;i++)box(m,[side*7.2,1.1,-len+4+i*len*.31],[.5,1.35,3],broken?charcoal:'#8cc9d4',broken?0:.42);
        tube(m,[side*5,4,-len*.9],[side*5,4,len*.9],1.15,1.15,'#a27d59',12);
      }
      tube(m,[0,4,0],[0,broken?9:18,0],1.1,.4,titanium,10);
    }else{
      const wide=part.includes('bank'),row=part.includes('single')?1:2;
      for(let i=0;i<(wide?4:2);i++)for(let j=0;j<row;j++){
        const x=(i-(wide?1.5:.5))*8,y=(j-(row-1)/2)*7.4,z=broken?i*1.1:0;
        tube(m,[x,y,z-13],[x,y,z+13],3.5,3.5,'#6e8985',24);
        for(const sign of [-1,1]){
          tube(m,[x,y,z+sign*13],[x,y,z+sign*15],3.5,1.5,steel,24);
          tube(m,[x,y,z+sign*8],[x,y,z+sign*8.6],3.74,3.74,'#9b724b',24);
        }
      }
      box(m,[0,-5,0],[wide?34:19,2,4],dark);
    }
    return m;
  }
  globalThis.Landmarks=Object.freeze({
    iceStream:()=>cache.iceStream??=buildIceStream({mesh,tri,grow}),
    driftIce:(i,distant=false)=>cache[(distant?'ice-chip-':'drift-ice-')+i]??=buildDriftIce(i,{mesh,tri,grow},distant),
    infirmaryLaunch:()=>cache.infirmaryLaunch??=buildInfirmaryLaunch({mesh,box,tube,tri,quad,join,cap,shade,grow}),
    acousticArray:part=>cache['acoustic-array-'+part]??=buildAcousticArray(part,{mesh,box,tube,tri,quad,join,cap,shade,grow}),
    carbonAnalyser:part=>cache['carbon-analyser-'+part]??=buildCarbonAnalyser(part,{mesh,box,tube,tri,quad,join,cap,shade,grow}),
    carbonHardware:part=>cache['carbon-hardware-'+part]??=buildCarbonHardware(part,{mesh,box,tube,tri,quad,join,cap,shade,grow}),
    greyhavenBlock:part=>cache['greyhaven-block-'+part]??=buildGreyhavenBlock(part,{mesh,box,tube,tri,quad,join,cap,shade,grow}),
    nightShift:part=>cache['night-shift-'+part]??=buildNightShift(part,{mesh,box,tube,tri,quad,join,cap,shade,grow}),
    fareHardware:part=>cache['fare-hardware-'+part]??=buildFareHardware(part,{mesh,box,tube,tri,quad,join,cap,shade,grow}),
    auctionExchange:part=>cache['auction-exchange-'+part]??=buildAuctionExchange(part,{mesh,box,tube,tri,quad,join,cap,shade,grow}),
    auctionReceipt:part=>cache['auction-receipt-'+part]??=buildAuctionReceipt(part,{mesh,box,tube,tri,quad,join,cap,shade,grow}),
    claimBuoy:part=>cache['claim-buoy-'+part]??=buildClaimBuoy(part,{mesh,box,tube,tri,quad,join,cap,shade,grow}),
    witnessReader:part=>cache['witness-reader-'+part]??=buildWitnessReader(part,{mesh,tube,box,tri,quad,join,cap,shade,grow}),
    claimsDesk:part=>cache["claims-desk-"+part]??=buildClaimsDesk(part,{mesh,tube,box,tri,quad,join,cap,shade,grow}),
    valeTug:()=>cache.valeTug??=buildValeTug({mesh,tube,box,tri,quad,join,cap,shade,grow}),
    harbourClock:part=>cache['harbour-clock-'+part]??=buildHarbourClock(part,{mesh,tube,box,tri,quad,join,cap,shade,grow}),
    registerFittings:()=>cache.registerFittings??=buildRegisterFittings({mesh,tube,box,tri,quad,join,cap,shade,grow}),
    assemblyBeacon:part=>cache['assembly-'+part]??=buildAssemblyBeacon(part,{mesh,box,tube,join,cap,quad,shade,grow,tri}),
    arrivalRegister:part=>cache['arrival-register-'+part]??=buildArrivalRegister(part,{mesh,tube,box,tri,quad,join,cap,shade,grow}),
    waterTender:()=>cache.waterTender??=buildWaterTender({mesh,box,tube,join,cap,quad}),
    condenser:part=>cache['condenser-'+part]??=buildCondenser(part,{mesh,box,tube,join,cap,quad,shade,grow,tri}),
    // An immediate look aft or a contact query can beat the background
    // build. Preserve the identity of any mesh already used for collision.
    preparedLens(type,parts){
      const keys=['lens fragment ','lens quarter ','lens foundations '].map(prefix=>prefix+type);
      if(parts)keys.forEach((key,i)=>{cache[key]??=parts[i]});
      if(keys.every(key=>cache[key]))return keys.map(key=>cache[key]);
    },
    lensLaunchLiner:()=>cache.lensLaunchLiner??=buildLensQuarter('A',{mesh,tube,box,quad},true),
    preparedMiner(id,stacked,geometry){
      const key='walker-miner-'+id+(stacked?' stacked':'');
      if(geometry)cache[key]??=geometry;
      return cache[key];
    },
    berthLight:(resort,part)=>cache['berth-light-'+resort+part]??=buildBerthLight(resort,part,{mesh,tube,box,join,cap}),
    payTokens:()=>cache.payTokens??=payTokens(),
    glassDeck:i=>cache['pell-player-'+i]??=buildGlassDeck({mesh,box,tube,shade,grow},i),
    schoolGlider:book=>cache['school-glider-'+book]??=schoolGlider(book),
    nightCylinder:(pins,seam)=>cache['cylinder-'+pins+seam]??=nightCylinder(pins,seam),
    winterRing:seam=>cache['winter-ring-'+seam]??=winterRing(seam),
    bunkHook:()=>cache.bunkHook??=bunkHook(),
    lampCast:(kind,code)=>cache['grebe-'+kind+'-'+code]??=buildLampCast({mesh,box,tube,join,cap,shade,grow},kind,code),
    lampHammer:()=>cache.lampHammer??=buildLampCast({mesh,box,tube,join,cap,shade,grow},'hammer'),
    havenCup:()=>cache.havenCup??=havenCup(),
    willowScales:()=>cache.willowScales??=buildWillowScales({mesh,box,tube,shade,grow}),
    bicycleBells:()=>cache['bicycle-bells']??=bicycleBells(),
    quayCheck:mark=>cache['quay-check-'+mark.shaft+'-'+mark.evi+'-'+mark.sol]??=quayCheck(mark),
    nightPlates:mark=>cache['night-plates-'+mark]??=nightPlates(mark),
    passageBadge:(outer,tint)=>cache['badge-'+outer+'-'+tint]??=passageBadge(outer,tint),
    nightGatePass:()=>cache.nightGatePass??=nightGatePass(),
    heronSlip:roll=>cache[roll?"rollSlip":"lampSlip"]??=heronSlip(roll),
    watchCard:mask=>cache['watch-card-'+mask]??=buildWatchCard({mesh,quad},mask),
    salChart:kind=>cache['sal-chart-'+kind]??=buildWatchCard({mesh,quad},null,kind),
    ward:part=>cache['ward '+part]??=wardHardware({mesh,box,tube,disc,quad,radial,shade,join,cap},part),
    greyfinProof:edition=>cache['proof-'+edition]??=havenPaperMesh({mesh,quad,grow},'paper/greyfin-'+edition,false),
    havenBrakeLog:()=>cache.havenBrakeLog??=havenPaperMesh({mesh,quad,grow},'paper/haven-log',false),
    couplingCard:()=>cache.couplingCard??=havenPaperMesh({mesh,quad,grow},'paper/relief-hand',false),
    kezTicket:()=>cache.kezTicket??=buildKezTicket({mesh,quad,grow}),
    shoeDrawing:edition=>cache['shoes-'+edition]??=buildShoeDrawing({mesh,quad,grow,tube},edition),
    reliefStub:()=>cache.reliefStub??=buildReliefStub({mesh,quad,grow}),
    vossDocket:tallied=>tallied?(cache.vossTally??=vossDocket(true)):(cache.vossDocket??=vossDocket()),
    sortingOffice:()=>cache.sortingOffice??=sortingOffice(false),
    mailTrain:()=>cache.mailTrain??=sortingOffice(true),
    planetRingPart:(part,detailed=true)=>cache[(detailed?'planetary berth ':'distant planetary berth ')+part]??=buildPlanetRingPart(part,{mesh,box,tube,quad,join,cap},detailed),
    sphereCityPlatform:()=>cache.sphereCityPlatform??=buildSphereCityPlatform({mesh,quad,cap,tube}),
    unyoTransport:part=>cache['Unyo transport '+part]??=buildUnyoTransport(part,{mesh,box,tube,quad,tri}),
    coldStore:part=>cache['cold-store-'+part]??=buildColdStore(part,{mesh,box,tube,join,cap}),
    texasRelay:()=>cache.texasRelay??=buildTexasRelay({mesh,box,tube}),
    rift5Base:(type,part)=>cache['Rift-5 base '+type+' '+part]??=buildRift5Base(type,part,{mesh,tri,quad,box,tube}),
    tobinReceivingQuay:()=>cache.tobinReceivingQuay??=buildTobinReceivingQuay({mesh,quad,tri}),
    tobinQuayHardware:()=>cache.tobinQuayHardware??=buildTobinQuayHardware({mesh,tube,quad}),
    tobinWalk:()=>cache.tobinWalk??=buildTobinWalk({mesh,quad,cap}),
    tobinYardRain:()=>cache.tobinYardRain??=buildTobinYardRain({mesh,tri}),
    tobinServiceWall:()=>cache.tobinServiceWall??=buildTobinServiceWall({mesh,quad}),
    tobinYardJambs:()=>cache.tobinYardJambs??=buildTobinYardJambs({mesh,tube,quad,cap}),
    tobinReceivingRoom:()=>cache.tobinReceivingRoom??=buildTobinShop({mesh,box,tube,quad,cap,panel:mappedRoomPanel},true),
    tobinWorkshop:()=>cache.tobinWorkshop??=buildTobinShop({mesh,box,tube,quad,cap,panel:mappedRoomPanel}),
    tobinCastor:()=>cache.tobinCastor??=buildTobinCastor({mesh,tube}),
    goldenTrench:()=>cache.goldenTrench??=buildGoldenTrench({mesh,box,tube,quad,cap,join,grow}),
    goldenPanels:()=>cache.goldenPanels??=buildGoldenPanels({mesh,box,tube,tri,quad,join,shade}),
    goldenLoading:()=>cache.goldenLoading??=buildGoldenLoading({mesh,box,tube,quad,cap,join,grow}),
    copperCanteen:()=>cache.copperCanteen??=buildCopperCanteen({mesh,box,tube,quad,cap,join}),
    slateDeck:()=>cache.slateDeck??=buildSlateDeck({mesh,box,tube,quad,cap,join}),
    tobinPanelCart:()=>cache.tobinPanelCart??=buildTobinPanelCart({mesh,box,tube}),
    tobinLoanCoat:()=>cache.tobinLoanCoat??=buildTobinLoanCoat({mesh,tube,quad}),
    tobinDocket:()=>cache.tobinDocket??=buildTobinDocket({mesh,box,quad}),
    tobinInk:()=>{if(!cache.tobinInk){const m=mesh();tube(m,[0,0,0],[0,1,0],.00062,.00062,'#514b44',6);cache.tobinInk=m}return cache.tobinInk},
    tobinPassage:()=>cache.tobinPassage??=buildTobinPassage({mesh,box,tube,panel:mappedRoomPanel}),
    tobinDoor:()=>cache.tobinDoor??=buildTobinDoor({mesh,box,tube,panel:mappedRoomPanel}),
    tobinRain:()=>cache.tobinRain??=buildTobinRain({mesh,tube}),
    tobinEastQuay:()=>cache.tobinEastQuay??=buildTobinQuay({mesh,box,tube,panel:mappedRoomPanel},true),
    tobinQuay:()=>cache.tobinQuay??=buildTobinQuay({mesh,box,tube,panel:mappedRoomPanel}),
    tobinTin:part=>cache['apprentice tin '+part]??=buildApprenticeTin(part,{mesh,box,tube,quad,join,cap}),
    lanternSeat:()=>cache.lanternSeat??=buildLanternSeat({mesh,tube,box,quad,join,cap,panel:mappedRoomPanel}),
    lanternWorkshop:()=>cache.lanternWorkshop??=buildLanternWorkshop({mesh,box,tube,quad,panel:mappedRoomPanel}),
    lanternPressShop:()=>cache.lanternPressShop??=buildLanternWorkshop({mesh,box,tube,quad,panel:mappedRoomPanel,inspection:true}),
    lanternFixture:()=>cache.lanternFixture??=buildLanternFixture({mesh,tube,quad,cap,join}),
    lanternNeedle:()=>cache.lanternNeedle??=buildLanternNeedle({mesh,tube,box}),
    lanternRatchet:()=>cache.lanternRatchet??=buildLanternRatchet({mesh,tube,join,cap}),
    lanternPressScrew:()=>cache.lanternPressScrew??=buildLanternPressScrew({mesh,tube,quad}),
    lanternPressRail:()=>cache.lanternPressRail??=buildLanternRail({mesh,tube,panel:mappedRoomPanel}),
    crewTrousers:(part,side,tile,role='')=>cache['crew trousers '+part+side+tile+role]??=dressBoothModel(buildCrewTrousers(part,side,tile,{mesh,deckContour,quad,cap,tube}),role,part,side),
    ledgerWritingHand:side=>cache['ledger hand '+side]??=restingCrewHand(side,false,true),
    lanternPencil:()=>{if(!cache.lanternPencil){const m=mesh();
      for(const [y,Y,r,R,color,n] of [[0,.0025,.0004,.0012,'#403e37',8],[.0025,.016,.0012,.0043,'#bc9861',6],[.016,.143,.0043,.0043,'#936333',6],[.143,.153,.0046,.0046,'#9e9c92',12],[.153,.157,.0041,.0034,'#a47e72',10]])
        tube(m,[0,y,0],[0,Y,0],r,R,color,n);
      cache.lanternPencil=m;
    }return cache.lanternPencil},
    lanternRegister:(state='home')=>{
      const k='lantern register '+state;if(cache[k])return cache[k];
      const m=mesh(),pen=state==='missing'?'#8c443b':'#514e45';
      const stroke=(x,z,X,Z)=>tube(m,[x,0,z],[X,.0001,Z],.0008,.0008,pen,5);
      if(state==='visitor')stroke(.012,.004,.018,-.005);
      else if(state==='missing'){stroke(.008,-.005,.020,.006);stroke(.008,.006,.020,-.005)}
      else{stroke(.006,0,.014,.004);stroke(.014,.004,.027,-.005)}
      return cache[k]=m;
    },
    lanternInstrumentFaces:()=>cache.lanternInstrumentFaces??=buildLanternInstrumentFaces({mesh,tube,cap,quad}),
    lanternWipingCloth:()=>cache.lanternWipingCloth??=buildLanternWipingCloth({mesh,quad,tube}),
    lanternGaugeFeeler:()=>{if(!cache.lanternGaugeFeeler){const m=mesh();tube(m,[0,0,0],[0,1,0],.0038,.0025,steel,10);cache.lanternGaugeFeeler=m}return cache.lanternGaugeFeeler},
    lanternGauge:()=>{if(!cache.lanternGauge){const m=mesh();tube(m,[0,-.007,0],[0,.047,0],.0024,.0011,'#8c3934',7);tube(m,[0,0,-.001],[0,0,.004],.005,.004,steel,16);cache.lanternGauge=m}return cache.lanternGauge},
    lanternLamp:(state='home')=>{const k='crew lamp '+state;if(!cache[k]){const m=mesh(),tone=state==='home'?'#a8d6ab':state==='missing'?'#eba55f':'#45474a';tube(m,[0,0,0],[0,0,.007],.024,.022,tone,20,state==='off'?0:.55);tube(m,[0,0,.007],[0,0,.012],.022,.012,tone,20,state==='off'?0:.72);cache[k]=m}return cache[k]},
    freightFace:state=>cache['pressure face '+state]??=freightFace(state),
    tidalFoundation:(width,heights)=>buildTidalFoundation(width,heights,{mesh,tri}),
    tidalGun:(type,part,spec)=>cache['tidal gun '+(spec?.meshId||type)+part]??=buildTidalGun(type,part,{mesh,tube,box,quad,cap},spec),
    winterGasHull:fine=>cache['Winter Lotus pressure works '+fine]??=buildWinterGasHull(fine,{mesh,box,tube,join,cap}),
    pumpWages:part=>cache['pump wages '+part]??=buildPumpWages(part,{mesh,quad,box,tube}),
    outerPump:part=>cache['outer pump '+part]??=buildOuterPump(part,{mesh,quad,tri,tube,cap,box,join,recess,grow,shade}),
    azureQuay:()=>cache.azureQuay??=buildAzureQuay({mesh,quad,tri,join,cap,tube,box,grow}),
    chartDesk:()=>cache.chartDesk??=buildChartDesk({mesh,quad,tri,join,cap,tube,box,grow}),
    lanternToolHand:side=>cache['tool grip '+side]??=restingCrewHand(side,true),beckfordBulkhead:()=>cache.beckfordBulkhead??=buildBeckfordBulkhead({mesh,box,tube,panel:mappedRoomPanel}),beckfordStage:()=>cache.beckfordStage??=buildBeckfordStage({mesh,tube}),beckfordBulb:(lit=true)=>cache['beckford bulb '+lit]??=buildBeckfordBulb(lit,{mesh,tube}),beckfordLab:()=>cache.beckfordLab??=buildBeckfordLab({mesh,box,tube,quad,join,cap,panel:mappedRoomPanel}),kezStone:()=>cache.kezStone??=buildKezStone(),beckfordStone:(stop=0,lit=true)=>buildBeckfordStone(stop,lit),beckfordBulletin:(right=false)=>cache['beckford bulletin '+right]??=buildBeckfordBulletin(right,{mesh,quad}),cartHub:side=>cache['cart hub '+side]??=buildWorkshopHub(side,{mesh,tube}),hearthMotorPool:()=>cache.hearthMotorPool??=buildHearthMotorPool({mesh,box,tube,join,cap,quad,panel:mappedRoomPanel}),loanerTag:()=>cache.loanerTag??=buildHandoverTag({mesh}),hearthBarTowel:()=>cache.hearthBarTowel??=buildBarTowel({mesh,quad,tube}),hearthBarRoom:()=>cache.hearthBarRoom??=buildHearthBar({mesh,box,tube,join,cap,quad,mean,add,panel:mappedRoomPanel}),admissionThumb:()=>cache.admissionThumb??=admissionThumb(),admissionReader:state=>cache['arrival reader '+state]??=admissionReader(state),hearthBinding:role=>cache['crew binding '+role]??=hearthBinding(role),hearthCoat:(role,barCollar=false,standing=false)=>cache['arrival coat '+role+(barCollar?' bar':'')+(standing?' standing':'')]??=hearthCoat(role,barCollar,standing),admissionsSleeve:()=>cache.admissionsSleeve??=admissionsSleeve(),
    boothSleeve:(part,role,side)=>cache['booth sleeve '+part+role+side]??=hearthSleeve(part,role,side,false,true),
    boothHead:(role,standing=false)=>cache['booth head '+role+(standing?' standing':'')]??=hearthFittedHead(role,true,standing),
    hearthSleeve:(part,role,side)=>cache['arrival sleeve '+part+role+side]??=hearthSleeve(part,role,side),hearthWardLeaf:()=>cache.hearthWardLeaf??=hearthWardLeaf(),hearthArrivalHall:()=>cache.hearthArrivalHall??=hearthArrivalHall(),hearthStretcher:()=>cache.hearthStretcher??=hearthStretcher(),havenBoat:()=>cache.havenBoat??=havenBoat(),hearthReliefBoat:()=>cache.hearthReliefBoat??=havenBoat(true),havenHub:()=>cache.havenHub??=havenHub(),havenDome:(ward,broken=false)=>cache['haven dome '+ward+' '+broken]??=havenDome(ward,broken),havenBridge:length=>cache['haven bridge '+length]??=havenBridge(length),havenRemnant:(kind,serial)=>cache['haven remnant '+serial]??=havenRemnant(kind,serial),fragmentTurret:()=>cache.fragmentTurret??=fragmentTurret(),newgateHatch:()=>cache.newgateHatch??=newgateHatchPlate({mesh,tri}),newgateSpike:()=>cache.newgateSpike??=newgateSpike({mesh,tube}),newgateStation:()=>cache.newgateStation??=newgateStation({mesh,box,tube,join,cap}),riftSpike:()=>cache.riftSpike??=buildRiftMineSpike({mesh,tube}),lensFragment:type=>cache['lens fragment '+type]??=buildLensFragment(type,{mesh,tri}),lensQuarter:type=>cache['lens quarter '+type]??=buildLensQuarter(type,{mesh,tube,box,quad}),lensFoundations:type=>cache['lens foundations '+type]??=buildLensFoundations(type,{mesh,tri,tube}),lensStationGun:part=>cache['lens station gun '+part]??=buildLensStationGun(part,{mesh,tube,box}),companyPlatform:(serial=0)=>cache['companyPlatform'+serial]??=buildCompanyPlatform({mesh,tube,box,join,cap},serial),companyTurret:()=>cache.companyTurret??=buildCompanyTurret({mesh,tube,box}),rockEmplacement,furnaceWatch,assayHoppers:()=>cache.assayHoppers??=assayHoppers(),manifestPanel:stamp=>cache['manifest panel '+stamp]??=manifestPanel(stamp),harborWheel:()=>cache.harborWheel??=harborWheel(),harborCart:n=>cache['ore cart '+n]??=harborCart(n),saffronHarbor:spec=>cache['saffron harbor '+spec.number]??=saffronHarbor(spec),harborShutter:()=>cache.harborShutter??=harborShutter(),freightCoupler:length=>cache['freight coupling '+length]??=freightCoupler(length),freightJaw:length=>cache['freight jaw '+length]??=freightJaw(length),gloamingLift:()=>cache.gloamingLift??=gloamingLift(),gloamingSeats,veil19Miner:fine=>cache['refinery shell '+fine]??=buildVeil19PressureHull(fine,{mesh,join,recess,quad,tube}),refineryPipework:fine=>cache['refinery plumbing '+fine]??=buildVeil19Pipework(fine,{mesh,box,tube}),
    refineryWorkshop:(serial,bank,fine)=>cache['refinery workshop '+[serial,bank,fine]]??=buildRefineryWorkshop(serial,bank,fine,{mesh,box,tube,join,cap}),
    oreManifold:low=>cache['ore manifold '+low]??=oreManifold(low),
    oreFeedSection:()=>cache.oreFeedSection??=oreFeedSection(),
    oreTransferHead:upper=>cache['ore head '+upper]??=oreTransferHead(upper),
    oreLockShoe:()=>cache.oreLockShoe??=oreLockShoe(),
    sternFittings:()=>cache.sternFittings??=sternFittings(),
    lockPetal:()=>cache.lockPetal??=buildLockPetal({mesh,quad,tri,tube}),
    generatorCovers:seed=>cache['generator covers '+seed]??=outerSphereGenerator(seed,true),
    damagedSundial,
    splitPlate:slot=>cache['shear plate '+slot]??=splitPlate(slot),
    bellSleeve:()=>cache.bellSleeve??=bellSleeve(),
    quayLens:()=>cache.quayLens??=quayLens(),
    refineryPlate:serial=>cache['refinery plate '+serial]??=buildRefineryPlate(serial,{mesh,box}),refineryShutter:()=>cache.refineryShutter??=buildRefineryShutter({mesh,box}),walkerMiner:(id=0,stacked=false)=>cache['walker-miner-'+id+(stacked?' stacked':'')]??=walkerMiner(id,stacked),minerGunSeats,walkerServiceDeck:()=>cache.walkerServiceDeck??=walkerServiceDeck(),miningLink:length=>cache['mine-link-'+length]??=miningLink(length),ironmereBleedCap:()=>cache.ironmereBleed??=ironmereBleedCap({mesh,tube}),ironmereDrum:slot=>cache['ironmere-drum-'+slot]??=ironmereDrum({mesh,tube},slot),miningCutter:()=>cache.mineCutter??=miningCutter(),gloamingShell:base=>cache['gloaming shell '+base]??=gloamingShell(base),gloamingWorks:base=>cache['gloaming works '+base]??=gloamingWorks(base),siltShale:seed=>cache['siltShale'+seed]??=siltShale(seed),alboradaScrap:seed=>cache['alborada scrap '+seed]??=alboradaScrap(seed),alborada:()=>cache.alborada??=alboradaHull(),mantleFragment:(seed,close=false)=>cache[(close?'mantle outcrop ':'mantle fragment ')+seed]??=mantleFragment(seed,close),cityPowerSupply:seed=>cache['city power '+seed]??=cityPowerSupply(seed),cityGun:()=>cache.cityGun??=cityGunPlatform(),outerBattery:tall=>cache['outer wall turret '+tall]??=outerBattery(tall),outerSphereGenerator:seed=>cache['outer generator '+seed]??=outerSphereGenerator(seed),outerPressureSeat:()=>cache.outerPressureSeat??=outerPressureSeat(),outerPressureLeaf:()=>cache.outerPressureLeaf??=outerPressureLeaf(),outerAirlock:()=>cache.outerAirlock??=outerAirlock(),outerDome:()=>cache.outerDome??=outerDome(),prisonIce:(seed,detail=true)=>cache['prison ice '+seed+' '+detail]??=prisonIce(seed,detail),prisonCradle:()=>cache.prisonCradle??=prisonCradle(),slipCoupling,parkedUndercarriage,veilFlagship:registry=>cache['veil flagship '+registry]??=veilFlagship(registry),veilPump:()=>cache.veilPump??=veilPump(),veilRotor:()=>cache.veilRotor??=veilRotor(),veilFragment:part=>cache['veil '+part]??=veilFragment(part),veilYardModule:part=>cache['veil '+part]??=veilYardModule(part),cedarSpan:()=>cache.cedarSpan??=arch('geology'),cedarPavilions:()=>cache.cedarPavilions??=arch('pavilions'),cedarGenerator:()=>cache.cedarGenerator??=cedarGenerator(),cedarServiceDeck:()=>cache.cedarServiceDeck??=cedarServiceDeck(),cedarHall:()=>cache.cedarHall??=cedarHall(),cedarDistantHall:()=>cache.cedarDistantHall??=cedarHall(true),cedarFoundation:()=>cache.cedarFoundation??=cedarFoundation(),silverOutcrop:()=>cache.silverOutcrop??=silverOutcrop(),silverLiftWorks:()=>cache.silverLiftWorks??=silverLiftWorks(),silverLiftCar:()=>cache.silverLiftCar??=silverLiftCar(),spireLink:i=>cache['spireLink'+i]??=spireLink(i),spireRock:()=>cache.spireRock??=spireRock(),frostlineMine:detailed=>cache["frostlineMine"+detailed]??=frostlineMine(detailed),badlandsRock:()=>cache.badlandsRock??=spireRock(false,true),badlandsRepairQuay:()=>cache.badlandsRepairQuay??=badlandsRepairQuay(),badlandsWashing:i=>cache["washing-"+i]??=badlandsWashing(i),badlandsHoist:()=>cache.badlandsHoist??=badlandsHoist(),amberRock:()=>cache.amberRock??=spireRock(true),amberPrintWorks:()=>cache.amberPrintWorks??=amberPrintWorks(),spireReceiver,spireQuays:()=>cache.spireQuays??=spireQuays(),quietLandingHub:()=>cache.quietLandingHub??=quietLandingHub(),slateLandingWorks:()=>cache.slateLandingWorks??=slateLandingWorks(),slateFreightTrolley:()=>cache.slateFreightTrolley??=slateFreightTrolley(),goldenCanyon:detailed=>cache["goldenCanyon"+detailed]??=goldenCanyon(detailed),goldenBluff:()=>cache.goldenBluff??=goldenBluff(),goldenPad:()=>cache.goldenPad??=goldenPad(),goldenSurveyBench:()=>cache.goldenSurveyBench??=goldenSurveyBench(),goldenCutFace:()=>cache.goldenCutFace??=goldenCutFace(),senetPanels:()=>cache.senetPanels??=senetPanels(),lanternOreLift:()=>cache.lanternOreLift??=lanternOreLift(),lanternWorks:()=>cache.lanternWorks??=lanternWorks(),freightProjector:head=>cache['freightProjector'+head]??=freightProjector(head),customsMast:()=>cache.customsMast??=customsMast(),assayBottle:()=>cache.assayBottle??=assayBottle(),disposalCrate:v=>cache['disposalCrate'+v]??=disposalCrate(v),dispatchDrum:()=>cache.dispatchDrum??=dispatchDrum(),brokenDepot:side=>cache['depotFragment'+side]??=brokenDepot(side),courierRack:()=>cache.courierRack??=courierRack(),courierLatch:()=>cache.courierLatch??=courierLatch(),criticalCase:id=>cache['criticalCase'+id]??=sealedCase(id),looseCase:(id,enamel,distant)=>cache['loose-case '+id+enamel+distant]??=sealedCase(id,enamel,distant),recoveryCase:v=>cache['freightCase'+v]??=recoveryCase(v),blastPlate:()=>{if(!cache.blastPlate){const m=mesh();box(m,[0,0,0],[1.7,.08,.76],steel);box(m,[-.2,.07,0],[1,.08,.07],titanium);cache.blastPlate=m}return cache.blastPlate},sphereShell:()=>cache.shell??=sphereShell(),distantShell:()=>cache.shellOrbit??=sphereShell(true),sphereGenerator:()=>cache.generator??=sphereGenerator(),sphereCity:()=>cache.city??=sphereCity(),sphereCrystal:()=>cache.crystal??=sphereCrystal(),cityField:()=>cache.cityField??=cityField(),verdantBasalt:()=>cache.verdantBasalt??=verdantBasalt(),verdantColony:()=>cache.verdantColony??=verdantColony(),hollowProcessingWorks:()=>cache.hollowProcessingWorks??=hollowProcessingWorks(),dishPedestal:()=>cache.dishPedestal??=dishPedestal(),hollowTrackingDish:()=>cache.hollowTrackingDish??=trackingDish(),berthGallery:()=>cache.berthGallery??=berthGallery(),
    slateDogCenters,slateGallery:()=>cache.slateGallery??=berthGallery(null,'slate'),
    spireGallery:()=>cache.spireGallery??=berthGallery(null,'spire'),
    verdantGallery:()=>cache.verdantGallery??=berthGallery(null,'verdant'),
    spireLeaf:leading=>cache['spireLeaf/'+leading]??=spireLeaf(leading),
    verdantLeaf:marked=>cache['verdantLeaf/'+marked]??=verdantLeaf(marked),
    riftGallery:site=>cache['riftGallery/'+site]??=berthGallery(site),
    riftLeaf:()=>cache.riftLeaf??=buildRiftLeaf({mesh,box}),
    coastPilotLight:()=>cache.coastPilotLight??=coastPilotLight(),
    copperWorks:(compact=false)=>{
      const key=compact?'iceworksCompact':'iceworks';
      return cache[key]??=buildCopperWorks(compact,{mesh,box,tri,quad,tube,grow,shade});
    },
    landingRing:()=>cache.landingRing??=landingRing(true),landingRingFar:()=>cache.landingRingFar??=landingRing(false),sphereSeal:()=>{if(!cache.seal){const m=mesh();disc(m,-1,1,275,275,'#799cb8',64,.35);for(let i=1;i<9;i++)ring(m,i*30,2,1.5,48,'#b8e1e3',.52);cache.seal=m}return cache.seal},plasmaTwinSocket:()=>cache.plasmaTwinSocket??=buildPlasmaTwinPart('seat',{mesh,tube,box}),plasmaTwinCarriage:()=>cache.plasmaTwinCarriage??=buildPlasmaTwinPart('carriage',{mesh,tube,box}),plasmaTwinEmitter:()=>cache.plasmaTwinEmitter??=buildPlasmaTwinPart('gun',{mesh,tube,box}),choirGunSocket:()=>cache.choirGunSocket??=choirGunSocket(),choirGunEmitter:()=>cache.choirGunEmitter??=choirGunEmitter(),choirGunboat:()=>cache.choirGunboat??=choirGunboat(),choirCapital,choirLaunchVessel:()=>cache.choirLaunchVessel??=choirLaunchVessel(),lairSeal:()=>{const m=mesh();disc(m,-.4,.4,136,136,'#9e80c8',72,.4);return m},lairVault:()=>cache.lairVault??=buildLairChamberPart('vault',{mesh,quad,tri,tube}),lairReactor:()=>cache.lairReactor??=buildLairChamberPart('rotor',{mesh,quad,tri,tube}),lairChamber:()=>cache.lairChamber??=lairChamber(),shellBattery:()=>cache.shellBattery??=shellBattery(),choirLair:(surveyed=false)=>surveyed?(cache.shellLair??=choirLair(true)):(cache.choirLair??=choirLair()),plasmaGenerator:()=>cache.plasmaGenerator??=plasmaGenerator(),lairEmitter:(active=true)=>cache['lair emitter '+active]??=lairEmitter(active),turnedPart,lairCell:()=>cache.lairCell??=lairCell(),freightWeatherRelay:()=>cache.weatherRelay??=freightWeatherRelay(),trackingDish,prisonWard:()=>cache.ward??=prisonWard(),prisonLock:()=>cache.prisonLock??=prisonLock(),newgateLock:()=>cache.newgateLock??=prisonLock(78),prisonDoor:()=>cache.prisonDoor??=prisonDoor(),slipFrame,wagerGallery:()=>cache.wagerGallery??=wagerGallery(),wagerBerth:()=>cache.wagerBerth??=wagerBerth(),bellOreShell:()=>cache.bellShell??=researchLab(true,true),bellOreWorks:()=>cache.bellWorks??=bellOreWorks(),bellTrolley:()=>cache.bellTrolley??=bellTrolley(),bellOreSkip:()=>cache.bellOreSkip??=bellOreSkip(),fieldReceiver:type=>cache["field-"+type]??=fieldReceiver(type),timingRecorder:()=>cache.timingRecorder??=timingRecorder(),constructionCoil:stage=>cache['construction-coil-'+stage]??=constructionCoil(stage),brokenOreCoil:(fracture,sleeve=0)=>cache['broken ore coil '+!!fracture+'-'+sleeve]??=brokenOreCoil(fracture,sleeve),channelBeacon:()=>cache.channelBeacon??=channelBeacon(),miningCharge,wagerFrame:(signal='idle',near=false)=>cache['wagerFrame '+signal+near]??=wagerFrame(signal,near),surveyCollar,wickSurvey:(part=null)=>cache['wick survey '+part]??=wickSurvey(part),collectionStation:(part=null)=>cache['collector-station-'+part]??=collectionStation(part),quietLandingYard:()=>cache.yard??=quietLandingYard(),yardHoist:()=>cache.yardHoist??=yardHoist(),yardHoistWheel:()=>cache.hoistWheel??=yardHoistWheel(),yardVisitorBerth:()=>cache.yardVisitor??=yardVisitorBerth(),yardTransferCabin:()=>cache.yardCar??=yardTransferCabin(),yardGangway:()=>cache.yardBridge??=yardGangway(),
    yardCradleBed:()=>cache.yardBed??=yardCradleBed(),yardCradleRam:()=>cache.yardRam??=yardCradleRam(),margravine:(part='')=>cache['margravine'+part]??=margravine(part),sundialShadow:()=>cache.sundialShadow??=sundialShadow(),woundedHull,deckGunWreck,sundial:(bare=false)=>sundialDeck(bare===true),cedarDestroyer:()=>cache.cedarDestroyer??=buildCedarDestroyer({mesh,box,tube,quad,cap,join}),directorateGunboat:(registry='Directorate')=>cache['gunboat '+registry]??=directorateGunboat(registry),researchLab:rock=>rock?(cache.labRock??=researchLab(true)):(cache.labStructure??=researchLab(false)),lanternShutter:()=>cache.lanternShutter??=lanternShutter(),shutterLeaf:lab=>lab?(cache.labLeaf??=shutterLeaf(true)):(cache.ferryLeaf??=shutterLeaf(false)),carrierHangar:()=>cache.carrierHangar??=carrierHangar(),cruiserCradle,flagshipCradle,cruiserBarrels,abandonedLoadingArm:()=>cache.loadingArm??=abandonedLoadingArm(),tugEmblem,boothCupHand:()=>cache.cupHand??=boothCupHand(),boothHand:side=>cache['booth hand '+side]??=restingCrewHand(side,false,false,false,true),
    crossedHand:side=>cache['Kade palm '+side]??=restingCrewHand(side,false,false,false,false,true),
    restingCrewHand:(side,marr=false)=>cache[(marr?"Marr hand ":"resting hand ")+side]??=restingCrewHand(side,false,false,marr),boardingStair:(height,side)=>cache['boarding stair '+height.toFixed(3)+' '+side]??=boardingStair(height,side),apronCable:plug=>cache['apron cable '+plug]??=apronCable(plug),apronServiceCart:(type,finish)=>cache[type+' service cart '+finish]??=apronServiceCart(type,finish),landingGear,landingFeet,custodyPad,custodyMouth,custodyBay:()=>cache.custodyBay??=custodyBay(),custodyBerth:()=>cache.custodyBerth??=custodyBerth(),custodyShutter:()=>cache.custodyShutter??=custodyShutter(),custodyCart:()=>cache.cart??=custodyCart(),custodyWheel:()=>cache.cartWheel??=custodyWheel(),deckUniform,deckFingerSegment:()=>cache.fingerSegment??=deckFingerSegment(),deckTempleHair:side=>cache['temple hair '+side]??=deckTempleHair(side),deckHead,deckLimb,pressureWheel,pressureDial,pressureNeedle,podSeat:()=>cache.podSeat??=podSeat(),podJaw:()=>cache.podJaw??=podJaw(),rescuePod:()=>cache.rescuePod??=rescuePod(),prisonTransport:()=>cache.prisonTransport??=prisonTransport(),freightDepot:()=>cache.freightDepot??=freightDepot(),foundryBattery:()=>cache.foundryBattery??=foundryBattery(),yardBattery:()=>cache.yardBattery??=platform(false),platform:()=>cache.platform??=(platform()),archFeedPlinth:()=>cache.archPlinth??=archFeedPlinth(),archCoil:()=>cache.archCoil??=archCoil(),archFoundation,arch:()=>cache.arch??=(arch()),nomad:()=>cache.nomad??=(nomad())});
})();
