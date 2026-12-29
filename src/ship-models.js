/* Hand-built Sirius flight meshes. Dimensions are in model space, forward is +Z. */
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const names = ['Starflier','Startracker','Hawk','Falcon','Eagle','Patriot','Defender','Rhino','Cavalier','Crusader','Clydesdale','Drake','Dragon','Drone','Banshee','Valkyrie','Humpback','Piranha','Barracuda','Hammerhead','Dagger','Stiletto','Sabre','Dromedary','Legionnaire','Centurion','Titan','Bloodhound','Wolfhound','Mule','Anubis','CSV','Armored Transport','Transport','Train','Liberty Cruiser','Liberty Dreadnought','Osiris','Nomad Fighter','Nomad Battleship','Mainspring','Sounder','Capstan','Glasswing','Lintel','Bale','Morrowglass','Large Train','Two-pod Transport','Four-pod Transport','Breakwater Command','Larch Defender'];
  const swatches = { steel:'#58646c', edge:'#9ba7aa', white:'#d6d6c9', dark:'#262f37', seam:'#17212a', black:'#111a23', gun:'#414d56', orange:'#ef7239', amber:'#ffc089', ice:'#83ddff', blue:'#4186a5', glass:'#174457', mint:'#68f5cf', red:'#ff5141', green:'#83ffbf' };
  const rgb = x => {
    if (Array.isArray(x) || ArrayBuffer.isView(x)) return x;
    if (typeof x !== 'string') return [0.5,0.55,0.6];
    x = swatches[x] || x;
    let hex = x.replace('#','');
    if (hex.length === 3) hex = hex.split('').map(c=>c+c).join('');
    if (!/^[0-9a-f]{6}$/i.test(hex)) return [0.5,0.55,0.6];
    const n = parseInt(hex,16);
    return [(n>>16)/255,((n>>8)&255)/255,(n&255)/255];
  };
  const tint = (col, light) => rgb(col).map(v=>Math.min(1,v * light));
  const mix = (a,b,t) => rgb(a).map((n,i)=>n+(rgb(b)[i]-n)*t);
  const add = (a,b) => [a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const mul = (a,b) => [a[0]*b,a[1]*b,a[2]*b];
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const unit = v => mul(v,1/(Math.sqrt(dot(v,v))||1));
  const between = (a,b,t) => add(a,mul(sub(b,a),t));
  const mean = pts => mul(pts.reduce((p,v)=>add(p,v),[0,0,0]),1/pts.length);
  function rng(seed) { let s = seed>>>0; return () => { s = Math.imul(s,1664525)+1013904223>>>0; return s/4294967296; }; }
  function mesh() {return {p:[],n:[],c:[],e:[],exhaust:[]};}
  function tri(m,a,b,c,color,emit=0,inside=null) {
    let n=cross(sub(b,a),sub(c,a));
    if (inside && dot(n,sub(a,inside))<0) {const t=b;b=c;c=t;n=mul(n,-1);}
    const d=Math.sqrt(dot(n,n)); if(d<1e-10)return;
    n=mul(n,1/d);
    const col=rgb(color);
    m.p.push(...a,...b,...c); m.n.push(...n,...n,...n); m.c.push(...col,...col,...col); m.e.push(emit,emit,emit);
  }
  function quad(m,a,b,c,d,col,em=0,inside=null) {tri(m,a,b,c,col,em,inside);tri(m,a,c,d,col,em,inside);}
  function wearQuad(m,a,b,c,d,col,inside) {
    // Cut a narrow chip out of the original first triangle. Both pieces stay
    // on its plane, including on a tapered hatch with a nonplanar outer rim.
    const panel=m.wearPanelCount=(m.wearPanelCount||0)+1;
    const tags=m.wearFaces??=[],start=m.p.length/9;
    const q=between(a,b,.39),r=between(a,c,.085);
    tri(m,a,q,r,col,0,inside);
    const cornerEnd=m.p.length/9;
    tri(m,q,b,c,col,0,inside);tri(m,q,c,r,col,0,inside);tri(m,a,c,d,col,0,inside);
    for(let i=start;i<m.p.length/9;i++)tags[i]=2*(1+(panel%126))+(i<cornerEnd?1:0);
  }
  function cap(m,points,col,em,inside) {for(let i=1;i<points.length-1;i++)tri(m,points[0],points[i],points[i+1],col,em,inside);}
  function box(m,pos,size,col,em=0) {
    const [x,y,z]=pos,[w,h,d]=mul(size,.5), p=[[x-w,y-h,z-d],[x+w,y-h,z-d],[x+w,y+h,z-d],[x-w,y+h,z-d],[x-w,y-h,z+d],[x+w,y-h,z+d],[x+w,y+h,z+d],[x-w,y+h,z+d]];
    for(const f of [[0,1,2,3],[4,5,6,7],[0,4,7,3],[1,5,6,2],[2,3,7,6],[0,1,5,4]])quad(m,p[f[0]],p[f[1]],p[f[2]],p[f[3]],col,em,pos);
  }
  // Tapered revolved sections can also be aligned to arbitrary structural struts.
  function tube(m,a,b,r0,r1,col,segments=8,em=0) {
    const axis=unit(sub(b,a)), u=unit(cross(axis,Math.abs(axis[1])>.8?[1,0,0]:[0,1,0])), v=cross(axis,u), A=[],B=[];
    for(let n=0;n<segments;n++) {
      const t=TAU*(n+.5)/segments, d=add(mul(u,Math.cos(t)),mul(v,Math.sin(t)));
      A.push(add(a,mul(d,r0))); B.push(add(b,mul(d,r1)));
    }
    const mid=between(a,b,.5);
    for(let i=0;i<segments;i++){const j=(i+1)%segments;quad(m,A[i],A[j],B[j],B[i],col,em,mid);}
    cap(m,A,col,em,mid);cap(m,B,col,em,mid);
  }
  // A chamfered fuselage is lofted through authored cross sections [z,width,height,centerY].
  const section=[[-.63,1],[.63,1],[1,.36],[1,-.39],[.59,-1],[-.59,-1],[-1,-.39],[-1,.36]];
  function body(m,x,rings,top,side,bottom=side,plated=false,clearSidesAt=-1,openBow=false) {
    const vs=rings.map(([z,w,h,y])=>section.map(([sx,sy])=>[x+sx*w,(y||0)+sy*h,z]));
    for(let j=1;j<vs.length;j++){
      const [z,,,y]=rings[j], prev=rings[j-1], mid=[x,((y||0)+(prev[3]||0))/2,(z+prev[0])/2];
      for(let k=0;k<8;k++) {
        const l=(k+1)%8, col=k===0?top:k===1||k===7?mix(top,side,.35):k>=3&&k<=5?bottom:side;
        quad(m,vs[j-1][k],vs[j-1][l],vs[j][l],vs[j][k],col,0,mid);
        if(plated)armorStrakes(m,vs[j-1][k],vs[j-1][l],vs[j][k],vs[j][l],col,mid,k,plated==='beveled');
        else if(x===0&&rings.length>=4&&z-prev[0]>.48&&Math.min(rings[j][1],prev[1])>.23&&[0,2,6].includes(k)&&(k===0||j!==clearSidesAt)){
          servicePanel(m,vs[j-1][k],vs[j-1][l],vs[j][k],vs[j][l],col,mid,j,k);
        }

      }
    }
    const c=[x,rings[0][3]||0,(rings[0][0]+rings[rings.length-1][0])/2];
    cap(m,vs[0],side,0,c);if(!openBow)cap(m,vs[vs.length-1],top,0,c);
  }
  function servicePanel(m,a,b,c,d,color,inside,station,face){
    let normal=unit(cross(sub(b,a),sub(c,a)));if(dot(normal,sub(a,inside))<0)normal=mul(normal,-1);
    // body() sends both edges in station order, k to k+1 on each row.
    const at=(u,v,h)=>add(between(between(a,b,u),between(c,d,u),v),mul(normal,h));
    const plate=(u0,u1,v0,v1,h,col)=>quad(m,at(u0,v0,h),at(u1,v0,h),at(u1,v1,h),at(u0,v1,h),col,0,inside);
    plate(.14,.85,.18,.78,.002,'seam');wearQuad(m,at(.16,.20,.004),at(.83,.20,.004),at(.83,.76,.004),at(.16,.76,.004),mix(color,'edge',.18),inside);
    if((station+face)%2){
      // Gasketed maintenance hatch with a recessed latch and four captive fasteners.
      plate(.67,.75,.36,.57,.005,'gun');plate(.69,.72,.38,.53,.007,'edge');
      for(const u of [.21,.78])for(const v of [.24,.71]){
        const foot=at(u,v,.004);tube(m,foot,at(u,v,.009),.011,.009,'edge',6);
      }
    }else{
      plate(.24,.75,.29,.67,.005,'dark');
      for(let n=0;n<5;n++){
        const v=.31+n*.070;
        quad(m,at(.26,v,.006),at(.73,v,.006),at(.73,v+.041,.017),at(.26,v+.041,.017),mix(color,'gun',.45),0,inside);
      }
    }
  }
  function slab(m,outline,thickness,top,side,wear=false) {
    const lower=outline.map(p=>[p[0],p[1]-thickness,p[2]]), mid=add(mean(outline),[0,-thickness/2,0]);
    if(wear)wearQuad(m,...outline,top,mid);else cap(m,outline,top,0,mid);
    cap(m,lower,side,0,mid);
    for(let i=0;i<outline.length;i++){const j=(i+1)%outline.length;quad(m,outline[i],outline[j],lower[j],lower[i],side,0,mid);}
  }
  // Vertical panels use three-dimensional outlines, allowing splayed rudders.
  function fin(m,p,thickness,col,trim) {
    const left=p.map(q=>add(q,[-thickness*.5,0,0])), right=p.map(q=>add(q,[thickness*.5,0,0])), mid=mean(p);
    cap(m,left,col,0,mid); cap(m,right,col,0,mid);
    for(let i=0;i<p.length;i++) {const j=(i+1)%p.length;quad(m,left[i],left[j],right[j],right[i],i===1?trim:'steel',0,mid);}
    for(const sx of [-1,1]) {
      const off=[sx*(thickness*.5+.001),0,0];
      const stripe=[between(p[0],p[1],.48),between(p[0],p[1],.62),between(p[3],p[2],.62),between(p[3],p[2],.48)].map(v=>add(v,off));
      quad(m,...stripe,trim,0,mid);
    }
  }
  function cylinderZ(m,x,y,z0,z1,r0,r1,col,n=8,em=0) {tube(m,[x,y,z0],[x,y,z1],r0,r1,col,n,em);}
  // Concentric spring bands retain a recessed ceramic liner. The full
  // flare fits ahead of the flight socket and outside the closed bulkhead.
  // Only the socket light and gas stream go out when the drive is cut.
  function escortDrive(m,x,y,back,r,core){
    const cool=core==='ice',segments=36;
    const point=(k,width,z)=>{
      const a=TAU*k/segments;
      return [x+Math.cos(a)*r*width,y+Math.sin(a)*r*width,back+z*r];
    };
    const section=[[.91,.75],[1.012,.44],[1.03,.392],[1.018,.25],[1.015,.083],
      [.97,-.078],[.904,-.13],[.834,-.13],[.805,-.108],[.765,-.119],
      [.72,-.12],[.684,-.082],[.492,-.024],[.416,-.015],[.35,-.011]];
    const metal=['#545350','#b9a68a','#2a2929','#49474a','#6d7276','#b1a58d',
      '#403f41','#161a20','#9a866e','#bba17b','#4c4542',cool?'#3a5369':'#885437',
      '#23242a','#141921'];
    const at=(i,k)=>point(k,...section[i]);
    for(let k=0;k<segments;k++){
      for(let j=0;j<metal.length;j++){
        const col=j===11&&k%2?(cool?'#6c9fc1':'#e7a566'):
          j===4&&k%3===1?'#424346':j===6&&k%6===0?'#bc945d':metal[j];
        quad(m,at(j+1,k),at(j+1,k+1),at(j,k+1),at(j,k),col);
      }
      tri(m,[x,y,back-.01*r],at(14,k+1),at(14,k),'seam');
      // Thin section breaks expose the rear-facing retaining ring.
      if(k%3===0){
        const key=(u,w)=>point(k+u,w,-.129+.001*(u-.1));
        quad(m,key(.08,.81),key(.08,.826),key(.35,.826),key(.35,.81),'#211e20',0,[x,y,back]);
      }
      const blade=(u,w,z)=>point(k+u,w,z);
      quad(m,blade(.17,.696,-.11),blade(.30,.696,-.11),blade(.47,.44,-.021),
        blade(.40,.44,-.021),k%3?'#ada091':'#504842',0,[x,y,back]);
    }
    m.exhaust.push({x,y,z:back-.18*r,r:r*.59,fuel:rgb(core),liner:r,throat:back-.021*r,cool});
  }
  function engine(m,x,y,back,radius,plate,core='ice',cold=false,enclosed=false) {
    if(m.escortDrive)return escortDrive(m,x,y,back,radius,core);
    // Recessed nozzle lip, alternating ceramic and steel collars, converging exhaust petals.
    // A continuous open shell avoids overlapping end caps as the camera banks.
    const profile=[[.88,.75],[1,.38],[1.02,.33],[1,.14],[.86,-.13],[.73,-.13],[.67,.04],[.55,.045],[.32,.045]];
    const finishes=['steel','edge','dark','edge','steel','gun','black',cold?'#543b30':core];
    const point=(j,k)=>{const angle=TAU*k/20,[r,z]=profile[j];return [x+Math.cos(angle)*radius*r,y+Math.sin(angle)*radius*r,back+z*radius]};
    for(let k=0;k<20;k++){
      for(let j=0;j<profile.length-1;j++){
        const a=point(j,k),b=point(j,k+1),c=point(j+1,k+1),d=point(j+1,k);
        // The contour winds from the engine case into the recessed throat.
        quad(m,d,c,b,a,finishes[j],j===7&&!cold?.86:0);
      }
      tri(m,[x,y,back+.045*radius],point(8,k+1),point(8,k),cold?'black':'#def8ff',cold?0:1);
    }
    m.exhaust.push({x,y,z:back-.18*radius,r:radius*.59,fuel:rgb(core)});
    if(enclosed)return; // Cooling ribs are hidden inside the armored stern.
    for(let i=0;i<10;i++) {
      const a=i*TAU/10, n=[Math.cos(a),Math.sin(a),0];
      const A=[x+n[0]*radius*.87,y+n[1]*radius*.87,back+.69*radius],B=[x+n[0]*radius*.93,y+n[1]*radius*.93,back+.18*radius];
      tube(m,A,B,radius*.065,radius*.052,plate,4);
    }
    // Copper coolant feeds and their clamps follow the outer nozzle housing.
    for(const side of [-1,1]){
      const pipe=[x+side*.81*radius,y+.53*radius,back+.60*radius];
      const elbow=[pipe[0],pipe[1],back+.32*radius],feed=[x+side*.61*radius,y+.79*radius,back+.17*radius];
      tube(m,pipe,elbow,radius*.065,radius*.065,'#a97852',8);
      tube(m,elbow,feed,radius*.065,radius*.055,'#a97852',8);
      cylinderZ(m,pipe[0],pipe[1],back+.45*radius,back+.52*radius,radius*.085,radius*.085,'edge',8);
    }
  }
  // Loft an elliptical shell through the designer's bulkhead sections. The
  // radius derivatives also give the canopy and cowling continuous normals.
  function curvedShell(m,x,rings,canopy,finish,closeFloor=false){
    const last=rings.length-1,steps=canopy?14:24,arc=canopy?Math.PI:TAU;
    function sample(i,t){
      const a=rings[i],b=rings[i+1],dz=b[0]-a[0],prev=rings[Math.max(0,i-1)],next=rings[Math.min(last,i+2)];
      const row=[a[0]+dz*t];
      for(let k=1;k<4;k++){
        const da=dz*(b[k]-prev[k])/(b[0]-prev[0]),db=dz*(next[k]-a[k])/(next[0]-a[0]);
        row[k]=a[k]+t*(da+t*(3*(b[k]-a[k])-2*da-db+t*(da+db-2*(b[k]-a[k]))));
      }
      return row;
    }
    function vertex(row,angle){return [x+row[1]*Math.cos(angle),row[3]+row[2]*Math.sin(angle),row[0]]}
    function band(i,t){
      const row=sample(i,t),before=sample(i,Math.max(0,t-.001)),after=sample(i,Math.min(1,t+.001));
      return Array.from({length:steps+1},(_,k)=>{
        const angle=k*arc/steps,along=sub(vertex(after,angle),vertex(before,angle));
        const across=[-row[1]*Math.sin(angle),row[2]*Math.cos(angle),0];
        return {p:vertex(row,angle),n:unit(cross(across,along))};
      });
    }
    function face(a,b,c,color){
      const col=rgb(color);
      for(const v of [a,b,c]){m.p.push(...v.p);m.n.push(...v.n);m.c.push(...col);m.e.push(canopy?-1:0)}
    }
    for(let i=0;i<last;i++){
      let a=band(i,0);
      for(const t of [.5,1]){
        const b=band(i,t);
        for(let k=0;k<steps;k++){
          const color=finish(i,k,steps);
          face(a[k],a[k+1],b[k+1],color);face(a[k],b[k+1],b[k],color);
        }
        if(closeFloor)quad(m,a[0].p,b[0].p,b[steps].p,a[steps].p,'gun',0,
          add(mean([a[0].p,b[steps].p]),[0,.1,0]));
        a=b;
      }
    }
    const inside=[x,rings[0][3],(rings[0][0]+rings[last][0])/2];
    for(const end of [0,last]){
      const rim=Array.from({length:canopy?steps+1:steps},(_,k)=>vertex(rings[end],k*arc/steps));
      cap(m,rim,'gun',0,inside);
    }
    vertex.section=sample;
    return vertex;
  }
  function cockpit(m,x,y,z,scale,glazing='glass',closeFloor=false,patrol=false) {
    const profile=[[-.68,.18,.055,-.04],[-.42,.285,.24,-.02],[-.08,.293,.31,.0],[.19,.255,.285,-.012],[.52,.17,.166,-.027],[.73,.07,.072,-.046]];
    const rings=profile.map(([zz,w,h,cy])=>[z+zz*scale,w*scale,h*scale,y+cy*scale]);
    const point=curvedShell(m,x,rings,true,()=>glazing,closeFloor);
    // The coaming and structural bows follow the actual glazing surface.
    for(const i of [1,4]){
      for(let k=0;k<14;k++){
        const a=point(rings[i],Math.PI*k/14),b=point(rings[i],Math.PI*(k+1)/14);
        const r=scale*(patrol?.021:.014);
        tube(m,a,b,r,r,patrol?(k%7===0?'steel':'#ab9672'):'gun',6);
      }
    }
    for(const angle of patrol?[.19*Math.PI,.81*Math.PI]:[0,.76*Math.PI,Math.PI]){
      for(let i=1;i<rings.length;i++){
        const a=point(rings[i-1],angle),b=point(rings[i],angle);
        const r=scale*(patrol?.019:.012);
        tube(m,a,b,r,r,patrol?'steel':'edge',6);
      }
    }
    for(const row of rings.slice(1,-1))for(const side of [-1,1]){
      const p=point(row,side<0?Math.PI:0);
      tube(m,p,add(p,[side*.012*scale,0,0]),scale*.015,scale*.012,'steel',8);
    }
    return point;
  }
  const families={
    star:    [1.66, -.95, .13, .24, '#d3cec1','#ce542a'],
    bird:    [1.71,-1.34, .29, .18, '#a6b0b1','#d89d45'],
    liberty: [1.53,-1.04, .03, .26, '#a7b4bf','#4f7da3'],
    breton:  [1.35, .66, .20, .27, '#c2c8b5','#507a69'],
    kusari:  [1.71, .41,-.25, .15, '#bcc0c0','#b3423c'],
    rhein:   [1.48,-.48,-.20, .34, '#8b9783','#ba7137'],
    hunter:  [1.64,-.78, .20, .19, '#b69b70','#8a4f39'],
    border:  [1.32, .37,-.06, .27, '#a9a7a6','#925b46'],
    corsair: [1.57,-1.26,-.18, .32, '#c4b190','#96663c'],
    outlaw:  [1.35,-.44,-.50, .21, '#999590','#aa4637'],
    order:   [1.82,-.87, .31, .25, '#a3a5aa','#625788']
  };
  const specifications=[['star',0],['star',1],['bird',0],['bird',1],['bird',2],['liberty',0],['liberty',1],['cargo',0],['breton',0],['breton',1],['cargo',1],['kusari',0],['kusari',1],['cargo',2],['rhein',0],['rhein',1],['cargo',3],['hunter',0],['hunter',1],['hunter',2],['border',0],['border',1],['border',2],['cargo',4],['corsair',0],['corsair',1],['corsair',2],['outlaw',0],['outlaw',1],['cargo',5],['order',0],['cargo',6],['armored',0],['cargo',8],['cargo',9],['capital',0],['capital',1],['capital',2],['nomad',0],['nomad',1],['race',0],['survey',0],['tug',0],['packet',0],['strike',0],['barge',0],['interceptor',0],['cargo',10],['transport',1],['transport',2],['command',1],['command',0]];
  function wing(m,s,w,tipZ,slope,level,hull,accent,zShift,innerY=.035,surveyed=false,patrol=false) {
    const root=.34, length=w-root, y = t => innerY+slope*t;
    const front=t=>surveyed?.43-.78*Math.sin(t*Math.PI)+.12*t:.77+zShift+(tipZ-.77)*t;
    const back=t=>surveyed?-1.33-.25*Math.sin(t*Math.PI)+1.18*t*t*t:-1.15+zShift+(tipZ+.92)*t;
    const point=(t,chord,h=0)=>[s*(root+length*t),y(t)+h,back(t)+(front(t)-back(t))*chord];
    const plate=(a,b,c,d,h,th,col,edge,wear=false) => slab(m,[point(a,c,h),point(a,d,h),point(b,d,h),point(b,c,h)],th,col,edge,wear);
    plate(0,1,0,patrol?.972:1,0,.12,'dark','seam');
    // The leading-edge extrusion rolls from the upper skin into the lower
    // spar. Breaks between its sections line up with the removable panels.
    for(const [a,b] of [[.018,.325],[.333,.571],[.579,.893],[.902,.983]]){
      const lip=(t,angle)=>{
        if(!patrol)return point(t,.959+.055*Math.sin(angle),-.044+.064*Math.cos(angle));
        // Follow the visible straight spar rather than the inset panel seam.
        const p=between(point(0,.968),point(1,.968),t);
        return add(p,[0,-.059+.061*Math.cos(angle),.058*Math.sin(angle)]);
      };
      for(let j=0;j<7;j++){
        const p=j*Math.PI/7,q=(j+1)*Math.PI/7;
        quad(m,lip(a,p),lip(b,p),lip(b,q),lip(a,q),j<4?mix(hull,'edge',.24):'steel',0,point((a+b)/2,.87,-.04));
      }
    }
    // Separate upper-surface metal tiles leave real recessed panel gaps.
    for(const [a,b] of [[.01,.32],[.33,.57],[.58,.89],[.90,.987]]){
      plate(a,b,.20,.956,.026,.03,b>.9?accent:hull,'gun',b<=.9);
      plate(a,b,.025,.17,.012,.03,tint(hull,.66),'dark',true);
    }
    plate(.34,.57,.66,.78,.030,.008,accent,accent);
    plate(.59,.89,.66,.78,.030,.008,accent,accent);
    for(let i=0;i<3;i++) {
      const a=.37+i*.056;
      plate(a,a+.017,.38,.55,.031,.006,'gun','dark');
    }
    for(const t of [.36,.547,.62,.865]){
      for(const chord of [.26,.89]){
        const foot=point(t,chord,.027);
        tube(m,foot,point(t,chord,.033),.009,.010,'gun',8);
      }
    }
    // Small safety bars are painted within a panel seam near the wing root.
    for(let j=0;j<3;j++)plate(.12+j*.032,.14+j*.032,.74,.81,.027,.002,accent,accent);
    if(m.escortDrive)escortUnderwing(m,point,hull,accent);
    if(patrol)patrolWingSkins(m,point,accent);
    if(m.kadeHull)kadeWing(m,s,point,hull,accent);
    const p=point(.96,.45,.035);box(m,p,[.046,.04,.068],s>0?'green':'red',.92);
    (m.runningLights??=[]).push({pos:p,side:s});
    const hinge=point(.53,.095,.015);
    cylinderZ(m,hinge[0],hinge[1],hinge[2]-.12,hinge[2]+.11,.037,.044,'gun',6);
    return [point(.99,.7,.03), point(.72,.53,-.07)];
  }
  function gun(m,x,y,z) {
    m.hardpoints=m.hardpoints||[];m.hardpoints.push([x,y+.10,z]);
    // Attachment coordinates guide the hull fitter. The installed socket supplies its own metal base.
  }
  function maneuverNozzle(m,seat,side,fore,tone){
    // A stepped annular housing with an open throat. X is the exhaust axis.
    const point=(depth,r,a)=>[seat[0]+side*depth,seat[1]+r*Math.cos(a),seat[2]+r*Math.sin(a)];
    const rings=[[-.024,.064],[.014,.069],[.033,.055],[.038,.043],[.033,.035],[.006,.022]];
    const metal=[tone,'gun','#9e8c73','#b5a78b','#5a4f48'];
    for(let i=0;i<rings.length-1;i++){
      const [d0,r0]=rings[i],[d1,r1]=rings[i+1];
      for(let j=0;j<12;j++){
        const a=j*TAU/12,b=(j+1)*TAU/12;
        // A point on the material side of each face also winds the inner bell correctly.
        const mid=point((d0+d1)/2,(r0+r1)/2,(a+b)/2);
        const radial=[0,Math.cos((a+b)/2),Math.sin((a+b)/2)];
        const inward=add(mul(radial,d0-d1),[side*(r1-r0),0,0]);
        quad(m,point(d0,r0,a),point(d0,r0,b),point(d1,r1,b),point(d1,r1,a),metal[i],0,add(mid,inward));
      }
    }
    const rim=Array.from({length:12},(_,j)=>point(.006,.022,j*TAU/12));
    cap(m,rim,'black',0,point(-.025,0,0));
    for(let j=0;j<4;j++){
      const a=(j+.5)*TAU/4;
      tube(m,point(.011,.058,a),point(.020,.058,a),.0065,.0058,'steel',6);
    }
    (m.maneuverPorts??=[]).push({pos:point(.039,0,0),side,fore,r:.036});
  }
  function tornWingRoot(m,s,x,hull){
    // Exposed flanges and shear pins on the outboard face of the engine casing.
    for(const [z,reach] of [[-.63,.18],[-.19,.10],[.26,.14]]){
      slab(m,[[s*(x-.10),.055,z-.10],[s*(x+reach),.035,z-.065],
        [s*(x+reach*.8),.057,z+.04],[s*(x-.10),.076,z+.13]],.036,hull,'steel');
      tube(m,[s*(x-.06),.005,z],[s*(x+reach*.76),-.023,z+.018],.038,.031,'gun',8);
      tube(m,[s*(x+reach*.59),.033,z],[s*(x+reach*.59),.074,z],.019,.018,'edge',8);
    }
  }
  function kadeFuselage(m,stations,hull){
    const frames=stations.map(([z,w,h,y])=>section.map(([u,v])=>[u*w,y+v*h,z]));
    cap(m,frames[0],'gun',0,[0,0,0]);
    const random=rng(6007);
    for(let j=1;j<frames.length;j++){
      const before=frames[j-1],after=frames[j],segments=Math.ceil((after[0][2]-before[0][2])/.29);
      const inside=[0,0,(before[0][2]+after[0][2])/2];
      for(let k=0;k<8;k++)for(let row=0;row<segments;row++){
        const l=(k+1)%8;
        const base=(u,t)=>between(between(before[k],before[l],u),between(after[k],after[l],u),(row+t)/segments);
        const a=base(0,0),b=base(1,0),d=base(0,1);
        quad(m,a,b,base(1,1),d,'black',0,inside);
        const n=unit(cross(sub(d,a),sub(b,a))),pt=(u,t,h)=>add(base(u,t),mul(n,h));
        const face=(u,v,w,h,r,col,em=0)=>quad(m,pt(u,v,r),pt(u+w,v,r),pt(u+w,v+h,r),pt(u,v+h,r),col,em,inside);
        const roof=k<=1||k===7,belt=k===2||k===6;
        const paint=tint(roof?hull:belt?mix(hull,'#453c34',.47):'#494849',.84+random()*.21);
        const corners=[[0,0],[1,0],[1,1],[0,1]];
        const lid=corners.map(([u,v])=>pt(.023+.954*u,.021+.958*v,.009));
        const rim=corners.map(([u,v])=>pt(.006+.988*u,.006+.988*v,0));
        wearQuad(m,...lid,paint,inside);
        for(let q=0;q<4;q++){
          const r=(q+1)%4;
          quad(m,rim[q],rim[r],lid[r],lid[q],q===2?'#978574':'#574b40',0,pt(.5,.5,.004));
        }
        for(const u of [.073,.886])face(u,.065,.038,.036,.011,'#332f29');
        if(belt&&j>=4){
          // The narrow observation strip sits between the nose thrust
          // blister and the cowl, on the tapered side of the pressure hull.
          face(.24,.12,.50,.76,.012,'#272328');
          face(.29,.14,.40,.71,.014,'#101821');
          for(let l=0;l<5;l++){
            const y=.183+.126*l;
            face(.312,y,.32,.025,.016,'#947250');
            if((row+l)%3)face(.414,y+.026,.125,.056,.017,'#ffb455',.73);
          }
        }else if(k===1||k===7){
          // Flush catches inside paired sockets on the shoulder plates.
          for(const t of [.155,.807]){
            face(.69,t,.147,.082,.012,'#362e26');
            face(.713,t+.015,.081,.05,.014,'#c29a5e');
          }
        }
        if(j>=4&&k===0&&row===0){
          face(.27,.32,.46,.30,.011,'#403b37');
          face(.31,.38,.38,.165,.013,'#827365');
          face(.35,.39,.061,.135,.014,'#383430');
        }
      }
    }
    // Rounded end of the nose cone with a recessed rangefinder.
    const rim=frames.at(-1),capRing=section.map(([u,v])=>[.066*u,.012+.039*v,2.007]);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      quad(m,rim[i],rim[j],capRing[j],capRing[i],'#92795b',0,[0,0,1.92]);
    }
    cap(m,capRing,'#605449',0,[0,0,1.92]);
    box(m,[0,.013,2.008],[.094,.026,.006],'black');
    for(const x of [-.027,.027])box(m,[x,.013,2.012],[.022,.009,.004],'#ffd09b',.48);
  }
  function kadeVisor(m){
    // Three structural bows and twin sill rails divide the forward glass,
    // shoulder windows and narrow side panes. All sit on the canopy loft.
    const rows=[[-.046,.14,.075,.251],[.115,.214,.171,.286],[.421,.233,.231,.286],
      [.724,.202,.188,.274],[.982,.128,.105,.247],[1.176,.055,.045,.206]];
    const pt=curvedShell(m,0,rows,true,(_,k)=>k<3||k>10?'#744528':'#162630',true);
    for(const i of [1,3,4])for(let k=1;k<13;k++){
      const seg=j=>pt(rows[i],j*Math.PI/14);
      tube(m,seg(k),seg(k+1),.01,.01,k===2||k===11?'#aa916f':'#51473e',5);
    }
    for(const k of [1,3,11,13])for(let i=1;i<rows.length;i++){
      const a=k*Math.PI/14,A=pt(rows[i-1],a),B=pt(pt.section(i-1,.5),a),C=pt(rows[i],a);
      const paint=k===1||k===13?'#403d3b':'#766652';
      tube(m,A,B,.011,.011,paint,4);
      tube(m,B,C,.011,.011,paint,4);
    }
  }
  function kadeDrive(m,s,x,rows,skin,hull,accent){
    // Revolved cowls. Keep inspection bands on the actual sampled rings
    // of the shell, including its change in taper near the forward lens.
    const point=(row,k,lift)=>{
      const a=TAU*k/24,p=skin(row,a);
      return add(p,[Math.cos(a)*lift,Math.sin(a)*lift,0]);
    };
    for(let i=0;i<rows.length-1;i++)for(const t of [0,.5]){
      const a=skin.section(i,t),b=skin.section(i,t+.5);
      for(let k=0;k<24;k++){
        const pos=(u,v,h)=>between(between(point(a,k,h),point(a,k+1,h),u),
          between(point(b,k,h),point(b,k+1,h),u),v);
        const mid=[x,.038,(a[0]+b[0])/2];
        if(k%3===0)quad(m,pos(.02,.04,.003),pos(.10,.04,.003),pos(.10,.96,.003),pos(.02,.96,.003),'#564f45',0,mid);
        quad(m,pos(0,.008,.004),pos(1,.008,.004),pos(1,.045,.004),pos(0,.045,.004),
          k%6===0?'#b39976':'#4f4741',0,mid);
        if(k%3===2&&k<12)quad(m,pos(.21,.09,.004),pos(.39,.09,.004),pos(.39,.135,.004),pos(.21,.135,.004),'#302d29',0,mid);
      }
    }
    // Removable radiator cartridges curve around the outer three
    // quarters of each pod. Follow the half-step rings of the actual loft.
    for(let i=0;i<4;i++)for(const half of [0,.5]){
      const a=skin.section(i,half),b=skin.section(i,half+.5);
      for(let j=0;j<10;j++){
        const k=s>0?j-5:17-j;
        const tile=(u,v,h)=>between(between(point(a,k,h),point(a,k+1,h),u),
          between(point(b,k,h),point(b,k+1,h),u),v);
        const inside=[x,.035,(a[0]+b[0])/2];
        const lay=(l,r,t,d,h,col,em=0)=>quad(m,tile(l,t,h),tile(l,d,h),tile(r,d,h),tile(r,t,h),col,em,inside);
        if(j<3&&i>0&&i<4){
          lay(.055,.944,.09,.91,.005,'#26262d');
          lay(.092,.91,.12,.875,.006,tint(hull,.57+.04*((j+i)%4)));
          for(const t of [.176,.754])lay(.2,.32,t,t+.061,.007,'#c5ab80');
        }
        if(j===5&&(i===2||i===3)){
          lay(.105,.86,.10,.92,.006,'#594939');
          lay(.166,.79,.13,.9,.007,'#121920');
          for(let l=0;l<4;l++){
            const z=.175+.18*l;
            lay(.341,.681,z,z+.114,.008,l===i?'#664427':'#edb463',l===i?0:.48);
          }
        }
        if(j===9&&i===1)lay(.23,.43,.06,.97,.007,'#98815d');
      }
    }
    const fore=rows.at(-1)[0];
    cylinderZ(m,x,.035,fore-.004,fore+.017,.052,.043,'#726050',12);
    cylinderZ(m,x,.035,fore+.016,fore+.021,.034,.03,'#211e1c',12);
    cylinderZ(m,x,.035,fore+.02,fore+.023,.014,.011,'#bd8954',8,.26);
    // Slanted exhaust vanes outside each rudder hinge. Each louvre
    // bridges a recessed channel with a lip facing aft.
    const surface=(u,v,h)=>{
      const row=skin.section(1,v),a=Math.PI*(.5-s*u);
      return add(skin(row,a),[Math.cos(a)*h,Math.sin(a)*h,0]);
    };
    for(let k=0;k<5;k++){
      const v=.12+.103*k;
      for(let j=0;j<3;j++){
        const a=.171+.05*j,b=a+.05;
        quad(m,surface(a,v,.008),surface(b,v,.008),surface(b,v+.086,.008),surface(a,v+.086,.008),'black',0,[x,0,-1.2]);
        quad(m,surface(a,v+.037,.021),surface(b,v+.037,.021),surface(b,v+.078,.009),surface(a,v+.078,.009),mix(hull,'#473e34',.48),0,[x,0,-1.2]);
      }
    }
    // The worn identification strip wraps across the crown.
    for(let j=0;j<4;j++){
      const a=4+j,b=a+1;
      const near=skin.section(2,.50),far=skin.section(2,0);
      wearQuad(m,point(far,a,.005),point(far,b,.005),point(near,b,.005),point(near,a,.005),tint(accent,.8),[x,0,-.38]);
    }
  }
  function kadeWing(m,s,point,hull,accent){
    const inside=point(.74,.5,-.035);
    for(const [a,b] of [[.425,.57],[.58,.735],[.745,.89],[.90,.978]]){
      for(const [u,v] of [[.22,.62],[.805,.935]]){
        const plate=(x,z)=>point(x,z,.032);
        wearQuad(m,plate(a,u),plate(a,v),plate(b,v),plate(b,u),b>.9?mix(accent,hull,.34):tint(hull,.78+.09*u),inside);
        for(const t of [a+.008,b-.018]){
          quad(m,point(t,u+.03,.034),point(t+.01,u+.03,.034),point(t+.01,u+.068,.034),point(t,u+.068,.034),'gun',0,inside);
        }
      }
      wearQuad(m,point(a,.04,-.124),point(b,.04,-.124),point(b,.93,-.124),point(a,.93,-.124),'#4f4e4f',inside);
      const p=point(b,.04,-.063);
      box(m,p,[.025,.065,.036],'#766756');
    }
    // Clamped spar cap under each physical weapon. The forward end of
    // the rail overhangs the swept edge, with a scalloped support below.
    const x=s*1.2832,z=-.495504;
    const support=[[x,-.016,-.694],[x,.075,-.696],[x,.078,-.419],[x,.039,-.411]];
    fin(m,support,.139,'gun','#635749');
    box(m,[x,.088,z-.031],[.233,.037,.307],'#342f2b');
    box(m,[x,.108,z],[.214,.013,.195],'#8d7b68');
    // Taper the outer cheek of the casting back into the swept spar.
    slab(m,[[x+s*.038,.073,-.402],[x+s*.114,.073,-.408],
      [x+s*.137,.08,-.688],[x+s*.044,.077,-.721]],.082,'#61554c','gun');
    for(const j of [-1,1]){
      box(m,[x+j*.106,.095,-.713],[.022,.026,.156],'#675c4c');
      box(m,[x+j*.106,.11,-.737],[.014,.009,.022],'#ab926f');
    }
    const lamp=point(.96,.45,.012);
    box(m,lamp,[.074,.031,.096],'#3b3732');
    for(const j of [-1,1])box(m,add(lamp,[0,.016,j*.041]),[.057,.016,.012],'#b69970');
  }
  function kadeFin(m,s,p,hull,accent){
    // Follow the two raked edges separately so the painted band wraps
    // around both sides of each fin at the same height.
    for(const sign of [-1,1]){
      // Match the same diagonal used to triangulate the splayed rudder.
      const at=(u,v,h=.032)=>{
        const q=u>v?3:1;
        return add(add(mul(p[0],1-Math.max(u,v)),mul(p[2],Math.min(u,v))),
          add(mul(p[q],Math.abs(u-v)),[sign*h,0,0]));
      };
      const inner=at(.5,.5,0);
      for(let i=0;i<5;i++)for(let j=0;j<3;j++){
        const u=i*.198+.009,v=[.05,.399,.632][j],v1=[.386,.622,.973][j];
        wearQuad(m,at(u,v),at(u+.187,v),at(u+.187,v1),at(u,v1),j===1?tint(accent,.7):tint(hull,.79+.03*((i+j)%4)),inner);
        quad(m,at(u+.024,v+.024,.036),at(u+.054,v+.024,.036),at(u+.054,v+.044,.036),at(u+.024,v+.044,.036),'gun',0,inner);
      }
      quad(m,at(.09,.765,.036),at(.23,.765,.036),at(.23,.854,.036),at(.09,.854,.036),'#383630',0,inner);
      quad(m,at(.11,.792,.037),at(.196,.792,.037),at(.196,.83,.037),at(.11,.83,.037),'#9d896f',0,inner);
    }
    // Hinged root on the cowl with individual inspection latches.
    const shoe=s*(Math.abs(p[0][0])+.033);
    box(m,[shoe,.293,-1.12],[.094,.063,.52],'#594f43');
    for(let i=0;i<4;i++){
      const z=-1.31+i*.129;
      box(m,[shoe,.319,z],[.114,.035,.041],'#a29580');
      box(m,[shoe+s*.056,.318,z],[.014,.018,.032],'#372c25');
      box(m,[shoe+s*.063,.318,z],[.005,.009,.016],'#edb674',.7);
    }
  }
  // Jackal Crown. The riveted rudder skins, pressure hull and intake
  // fairings share the same bronze fasteners and squadron stripe.
  function jackalCrownPanels(m,accent){
    const pearlescent='#c2bbb0',armor='#99989a',graphite='#272629',brass='#c49456',trim='#726759';
    const band=tint(accent,.74);
    // Match the diagonal used by cap() and quad(), including the slight
    // twist of each outboard rudder. Depth follows the local plate axis.
    function surface([a,b,c,d],axis){
      return (u,v,h=0)=>add(add(mul(a,1-Math.max(u,v)),mul(c,Math.min(u,v))),
        add(mul(u>v?b:d,Math.abs(u-v)),mul(axis,h)));
    }
    function rect(at,u,v,w,h,z){
      return [at(u,v,z),at(u+w,v,z),at(u+w,v+h,z),at(u,v+h,z)];
    }
    // Return the edges into the substrate so no plate floats at grazing incidence.
    function tile(at,u,v,w,h,col,depth=.006,foot=-.003){
      const face=rect(at,u,v,w,h,depth),base=rect(at,u,v,w,h,foot),inside=mean(base);
      wearQuad(m,...face,col,inside);
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        quad(m,base[j],base[k],face[k],face[j],j===1?trim:graphite,0,inside);
      }
    }
    function mark(at,u,v,w,h,z,col,em=0){
      quad(m,...rect(at,u,v,w,h,z),col,em,at(u,v,z-.02));
    }
    function vane(p,thick,cols){
      for(const side of [-1,1]){
        const at=surface([p[0],p[3],p[2],p[1]].map(q=>add(q,[side*thick/2,0,0])),[side,0,0]);
        for(let i=0;i<cols;i++){
          const u=(i+.037)/cols,w=.924/cols;
          for(const [v,h] of [[.097,.347],[.455,.179],[.647,.297]]){
            const color=v===.455?band:tint(pearlescent,.84+.049*((i+(v>.5?1:0))%4));
            tile(at,u,v,w,h,color,.005);
            if(v!==.455){
              mark(at,u+w*.10,v+.026,w*.15,.032,.0067,graphite);
              if((v>.5?i:i+1)%3===0){
                mark(at,u+w*.28,v+.104,w*.53,.082,.0067,graphite);
                mark(at,u+w*.33,v+.122,w*.31,.048,.008,brass);
              }
            }
          }
        }
        tile(at,.012,.957,.969,.035,'#82786c',.006);
        tile(at,.017,.056,.946,.029,'gun',.005);
      }
    }
    vane([[0,.25,-.24],[0,.85,-.85],[0,.68,-1.62],[0,.25,-1.44]],.085,7);
    // Dark glazing, with a thin brass edge inside the pressure seals. Use
    // the actual curvedShell rows, not a second approximation of the dome.
    const canopy=new Map();
    for(let i=0;i<m.e.length;i++)if(m.e[i]===-1){
      const k=3*i,z=m.p[k+2];
      if(!canopy.has(z))canopy.set(z,new Map());
      canopy.get(z).set(m.p[k],m.p.slice(k,k+3));
      m.c[k]=.065;m.c[k+1]=.101;m.c[k+2]=.127;
    }
    const rows=Array.from(canopy.values(),row=>[...row.values()].sort((a,b)=>a[0]-b[0]));
    for(const j of [2,5,8]){
      const p=rows[j],inside=mean([p[0],p[14]]);
      for(let k=0;k<14;k++){
        const at=(i,d,h)=>add(p[i],add(mul(unit(sub(p[i],inside)),h),[0,0,d]));
        for(const [l,r,h,col] of [[-.016,-.007,.013,trim],[-.007,.01,.014,graphite],[.01,.014,.012,brass]]){
          quad(m,at(k,l,h),at(k+1,l,h),at(k+1,r,h),at(k,r,h),col,0,inside);
        }
        for(const edge of [-.016,.014])
          quad(m,at(k,edge,-.009),at(k+1,edge,-.009),at(k+1,edge,.013),at(k,edge,.013),'gun',0,p[k]);
      }
    }
    const stations=[[-1.78,.2967,.175,-.02],[-1.42,.4515,.25,0],[-.49,.4816,.2975,.015],
      [.18,.43,.2625,.038],[1.07,.301,.18,.035],[1.65,.172,.1,.015],[1.99,.08,.0425,.012]];
    const shell=stations.map(([z,w,h,y])=>section.map(([sx,sy])=>[sx*w,y+sy*h,z]));
    for(let i=1;i<shell.length;i++){
      const n=[0,2,4,3,4,3,2][i];
      for(const j of [0,1,3,5,7]){
        const k=(j+1)%8,a=shell[i-1],b=shell[i],face=[a[j],a[k],b[k],b[j]];
        const dir=unit(cross(sub(face[1],face[0]),sub(face[2],face[0])));
        const at=surface(face,dot(dir,sub(mean(face),[0,0,mean(face)[2]]))<0?mul(dir,-1):dir);
        const belly=j===3||j===5;
        for(let v=0;v<n;v++){
          const z=(v+.036)/n,l=.928/n;
          if(j===0){
            // Keep the original dorsal service hatches and fastening screws.
            for(const u of [.015,.871])tile(at,u,z,.114,l,armor,.005);
          }else{
            const color=belly?'#716e6d':tint(armor,.94+.044*((i+v)%4));
            tile(at,.027,z,.946,l,color);
            mark(at,.137,z+l*.12,.068,l*.081,.008,graphite);
            if(!belly&&(i+v)%3===1){
              mark(at,.45,z+l*.32,.293,l*.23,.008,graphite);
              mark(at,.51,z+l*.38,.14,l*.11,.009,brass);
            }
          }
        }
      }
    }
    // Pressure equaliser above the third drive, between the dorsal rails.
    box(m,[0,.188,-1.702],[.25,.083,.015],graphite);
    for(let j=-5;j<=5;j++)box(m,[j*.021,.19,-1.709],[.009,.052,.012],j%3?'steel':trim);
    for(const side of [-1,1]){
      const x=.54*side;
      // Nacelle hoops seat at the original 24-sided loft stations. The
      // thin inset during each turn tucks the seam back into the fairing.
      for(const [z,w,h,y] of [[-1.42,1.16,1.02,.035],[-.51,1.32,1.12,.036],[.05,1.14,.94,.04],[.52,.57,.59,.04]]){
        const point=(j,d,r)=>[x+Math.cos(j*TAU/24)*(.203*w+r),y+Math.sin(j*TAU/24)*(.203*h+r),z+d];
        const inside=[x,y,z];
        for(let j=0;j<24;j++){
          const a=point(j,-.012,.0045),b=point(j+1,-.012,.0045);
          const c=point(j+1,.009,.0045),d=point(j,.009,.0045);
          quad(m,a,b,c,d,j%6===0?trim:'gun',0,inside);
          quad(m,a,b,point(j+1,-.015,-.007),point(j,-.015,-.007),graphite,0,inside);
          quad(m,d,c,point(j+1,.013,-.007),point(j,.013,-.007),'edge',0,inside);
        }
      }
      vane([[x,.13,-.64],[.6464*side,.5,-1.08],[.68*side,.56,-1.69],[x,.13,-1.45]],.057,4);
      // The small fins penetrate these brackets at the fairing crown.
      for(const z of [-1.33,-1.15,-.97]){
        box(m,[side*.575,.239,z],[.127,.056,.084],'gun');
        box(m,[side*.614,.266,z],[.032,.019,.038],brass);
      }
      // Deliberately follow the swept, raised wing and its sparse lower
      // spar. Leave the existing gun shoe, tip lamp and hinge exposed.
      const wingAt=(u,v,h)=>[side*(.34+1.48*u),.035+.31*u+h,-1.15+.05*u+(1.92-1.69*u)*v];
      const upper=(u,v,h)=>wingAt(u,v,.026+h),lower=(u,v,h)=>wingAt(u,v,-.12-h);
      for(const [i,[a,b]] of [[.325,.442],[.451,.566],[.586,.728],[.737,.882],[.908,.982]].entries()){
        const w=b-a;
        for(const [v,h] of [[.217,.172],[.403,.234],[.801,.139]]){
          if(i===4&&v===.403)continue;
          tile(upper,a,v,w,h,tint(pearlescent,.8+.04*((i+(v>.5?1:0))%4)),.007);
          mark(upper,a+.012,v+.022,.009,.026,.0085,graphite);
        }
        tile(lower,a,.202,w,.710,'#736f6e',.004);
        tile(lower,a,.046,w,.123,graphite,.005);
        if(i>1)tile(upper,a,.038,w,.106,'#79716c',-.007,-.02);
        if(i<4){
          const edge=(u,v,h)=>add(wingAt(u,0,-.12+.12*v),[0,0,-h]);
          tile(edge,a,.12,w,.77,graphite,.005);
          for(let j=0;j<6;j++)mark(edge,a+w*(j+.45)/6,.21,w*.036,.56,.008,trim);
        }
      }
      for(const j of [1,2,3,4,5]){
        const t=.454+j*.018;
        tile(upper,t,.426,.011,.188,'gun',.012,.005);
      }
      const at=(u,v,h)=>[x+.04669*u,.035+.05075*v,.77+h];
      // A perforated collector plate just inside each forward intake.
      cylinderZ(m,x,.035,.768,.779,.045,.042,trim,14);
      cylinderZ(m,x,.035,.778,.782,.036,.035,graphite,14);
      for(let j=-2;j<=2;j++)mark(at,j*.213-.046,-.49,.092,.98,.013,'steel');
      // Gilded rings around the cold-gas jets on the bow.
      const nozzle=[side*.2365,.037,1.36];
      for(let j=0;j<18;j++){
        const p=(k,r,h)=>add(nozzle,[h*side,r*Math.sin(k*TAU/18),r*Math.cos(k*TAU/18)]);
        quad(m,p(j,.054,.034),p(j+1,.054,.034),p(j+1,.059,.030),p(j,.059,.030),brass,0,nozzle);
      }
    }
  }
  function sturmkronePanels(m,accent){
    const shadow='#262a2a',rubber='#171b1e',lip='#c5b48b',brass='#ad8144',latch='#f1b966';
    const olive='#7f8265',dove='#949681',drab='#575e50',stripe=mix('#536853',accent,.23);
    const random=rng(15191);
    // Retain the double-curved glass and its normals. Take all eleven
    // stations directly from the loft, including its cubic half-steps.
    const glass=new Map();
    for(let i=0;i<m.e.length;i++){
      const j=3*i,x=m.p[j],z=m.p[j+2];
      if(m.e[i]===-1){
        if(!glass.has(z))glass.set(z,new Map());
        glass.get(z).set(x,m.p.slice(j,j+3));
        const col=rgb('#121b24');
        for(let k=0;k<3;k++)m.c[j+k]=col[k];
      }else if(!m.e[i]&&z> -1.61&&m.c[j+1]>.39&&m.c[j+1]>=m.c[j]){
        // Warm the olive ceramic and quiet the teal recognition bands.
        const t=m.c[j+1]>1.4*m.c[j]?stripe:dove;
        const col=mix(m.c.slice(j,j+3),t,.50);
        for(let k=0;k<3;k++)m.c[j+k]=col[k];
      }
    }
    const windows=[...glass.values()].map(row=>[...row.values()].sort((a,b)=>a[0]-b[0]));
    for(const i of [2,5,8])for(let j=0;j<14;j++){
      const a=windows[i][j],b=windows[i][j+1];
      const r=i===5?.013:.016;
      tube(m,a,b,r,r,j===2||j===11?brass:shadow,5);
    }
    for(const j of [1,13])for(let i=2;i<windows.length;i++){
      tube(m,windows[i-1][j],windows[i][j],.011,.011,i%3?brass:lip,5);
    }
    // Fair the foot of the windshield into the falling nose deck.
    body(m,0,[[.21,.223,.043,.392],[.57,.171,.053,.332],[.748,.077,.038,.305],[.837,.049,.017,.265]],shadow,drab);
    // Forward intake under the last glass bow, with a raised cowl over the
    // deck joint. The backing passes through the sloping pressure skin.
    const slot=(x,z,rise)=>[x,.4307-(z-.18)*(.2187/.89)+rise,z];
    const hood=(x0,x1,z0,z1,rise,h,col)=>slab(m,[slot(x0,z0,rise),slot(x1,z0,rise),slot(x1,z1,rise),slot(x0,z1,rise)],h,col,shadow,true);
    hood(-.154,.154,.819,.986,.031,.042,rubber);
    for(let i=0;i<10;i++){
      const x=-.136+i*.028;
      hood(x,x+.009,.839,.96,.037,.012,drab);
    }
    hood(-.149,.149,.815,.831,.041,.015,brass);
    const width=.626,height=.374;
    const shell=[[-1.78,width*.69,height*.70,-.02],[-1.42,width*1.05,height,0],[-.49,width*1.12,height*1.19,.015],
      [.18,width,height*1.05,.038],[1.07,width*.7,.19,.022],[1.65,width*.4,.09,.006],[2.16,.036,.021,0]];
    const frame=shell.map(([z,w,h,y])=>section.map(([a,b])=>[a*w,y+b*h,z]));
    for(let i=0;i<frame.length-1;i++)for(let f=0;f<8;f++){
      if(f===0&&i<4||f===4||i<3&&f!==1&&f!==7)continue;
      const k=(f+1)%8,a=frame[i][f],b=frame[i][k],c=frame[i+1][f],d=frame[i+1][k];
      const normal=unit(cross(sub(c,a),sub(b,a))),inside=[0,0,(a[2]+c[2])/2];
      const count=Math.ceil((c[2]-a[2])/.245),side=f===2||f===6;
      for(let j=0;j<count;j++){
        const p=(u,v,h)=>add(between(between(a,b,u),between(c,d,u),(j+v)/count),mul(normal,h));
        const tile=(x,y,w,h,lift,col,e=0)=>quad(m,p(x,y,lift),p(x+w,y,lift),p(x+w,y+h,lift),p(x,y+h,lift),col,e,inside);
        const lift=side||f===0?.019:.009;
        const corners=[[.032,.026],[.968,.026],[.968,.974],[.032,.974]];
        const rim=corners.map(([u,v])=>p(u,v,lift)),base=corners.map(([u,v])=>p(u,v,-.002));
        const paint=tint(side?drab:f>2&&f<6?'gun':olive,.87+.25*random());
        wearQuad(m,...rim,paint,inside);
        for(let k=0;k<4;k++){
          const n=(k+1)%4;
          quad(m,base[k],base[n],rim[n],rim[k],k===1?lip:shadow,0,p(.5,.5,.003));
        }
        if(i===5&&j===count-1)continue;
        tile(.055,.05,.04,.88,lift+.0015,shadow);
        tile(.13,.071,.047,.059,lift+.002,brass,.12);
        tile(.81,.071,.047,.059,lift+.002,shadow);
        if(side&&(i!==4||j!==1)){
          tile(.33,.155,.35,.69,lift+.002,rubber);
          tile(.44,.285,.12,.36,lift+.004,j%3?'steel':latch,j%3?0:.39);
        }
        if(f===0&&i===4&&j!==2){
          tile(.23,.10,.54,.8,lift+.002,shadow);
          tile(.26,.13,.48,.74,lift+.004,dove);
          tile(.59,.53,.07,.21,lift+.006,brass);
        }
      }
    }
    // Flush service latches on the aft lock, below the rudder hinges.
    box(m,[0,-.013,-1.815],[.162,.039,.006],shadow);
    for(const s of [-1,1]){
      box(m,[s*.051,-.013,-1.817],[.042,.018,.007],drab);
      for(const y of [-.087,.043])box(m,[s*.141,y,-1.816],[.024,.029,.008],brass,.09);
      box(m,[s*.232,-.021,-1.793],[.018,.115,.023],lip);
      // Intake vanes carry a rubbed bronze edge and a deep black lip.
      for(let k=-2;k<=2;k++){
        const y=.035+k*.057;
        box(m,[s*1.221,y,-.70],[.015,.013,.467],k%2?drab:brass,.06);
        box(m,[s*1.229,y+.003,-.70],[.004,.005,.455],lip,.16);
      }
      for(const z of [-.944,-.456]){
        box(m,[s*1.196,.035,z],[.062,.266,.024],shadow);
        for(const y of [-.067,.035,.137])box(m,[s*1.228,y,z],[.007,.019,.018],latch,.18);
      }
      // Hinge stops, lock dogs and pressure relief between the two bells.
      for(const y of [-.118,.083]){
        box(m,[s*.082,y,-1.817],[.062,.013,.006],shadow);
        box(m,[s*.082,y,-1.82],[.039,.008,.004],lip);
      }
      for(const y of [-.203,.161]){
        box(m,[s*.096,y,-1.784],[.11,.042,.018],shadow);
        box(m,[s*.096,y,-1.792],[.082,.022,.007],drab);
        box(m,[s*.127,y,-1.796],[.017,.014,.006],brass,.16);
      }
      // Three longitudinal keyways on each drive trunk. Keep the existing
      // plate boundaries clear of the outboard service thrusters.
      const pod=[[-1.48,.288*1.16,.288*1.02,.035],[-.51,.288*1.32,.288*1.12,.036],
        [.05,.288*1.14,.288*.94,.04],[.62,.288*.57,.288*.59,.04],[.85,.288*.23,.288*.25,.035]];
      for(let i=1;i<pod.length;i++){
        const edge=(row,t,lift)=>[s*(.78+row[1]*(.63+.37*t)+lift*.9),row[3]+row[2]*(1-.64*t)+lift*.5,row[0]];
        const at=(t,z,h)=>between(edge(pod[i-1],t,h),edge(pod[i],t,h),z);
        const col=i===2?stripe:drab,inside=[s*.78,.04,pod[i][0]];
        for(const u of [.042,.49,.94])quad(m,at(u,.03,.011),at(u+.026,.03,.011),at(u+.026,.97,.011),at(u,.97,.011),shadow,0,inside);
        for(const v of [.11,.58]){
          wearQuad(m,at(.53,v,.012),at(.84,v,.012),at(.84,v+.24,.012),at(.53,v+.24,.012),col,inside);
          quad(m,at(.59,v,.014),at(.70,v,.014),at(.70,v+.043,.014),at(.59,v+.043,.014),brass,.17,inside);
        }
      }
      // The inspection covers bridge the two air scoops just inboard of
      // each pod shoulder. Gold dogs mark the four fast-release corners.
      for(let i=1;i<=2;i++){
        const cover=(row,u,lift)=>[s*(.78+row[1]*u),row[2]+row[3]+lift,row[0]];
        const at=(u,t,h)=>between(cover(pod[i-1],u,h),cover(pod[i],u,h),t);
        const hatch=(a,b,c,d,h,color)=>slab(m,[at(a,c,h),at(b,c,h),at(b,d,h),at(a,d,h)],h-.003,color,shadow,true);
        const from=i===1?.64:.14,to=i===1?.91:.58;
        hatch(-.47,.47,from,to,.022,shadow);
        hatch(-.42,.42,from+.017,to-.017,.026,i===1?drab:stripe);
        hatch(-.36,-.3,from+.024,to-.024,.03,lip);
        for(const u of [-.24,.31])for(const v of [from+.037,to-.084]){
          const p=at(u,v,.028);
          box(m,p,[.024,.008,.019],brass,.17);
        }
        if(i===1)for(const v of [.055,.17,.285,.4]){
          hatch(-.36,.36,v,v+.069,.018,rubber);
          hatch(-.36,.36,v+.05,v+.068,.026,drab);
        }
      }
      // Slim removable flaperons and striped inspection tabs on the outer wing.
      const wingAt=(t,u,h)=>[s*(.34+1.26*t),.035-.2*t+h,-1.095+.50*t+u*(1.92-1.69*t)];
      for(const [a,b] of [[.664,.772],[.783,.883],[.913,.981]]){
        const tile=(u,v,h,color)=>slab(m,[wingAt(a,u,h),wingAt(b,u,h),wingAt(b,v,h),wingAt(a,v,h)],.019,color,shadow,true);
        tile(.217,.374,.035,drab);tile(.416,.645,.035,a>.9?stripe:olive);
        tile(.823,.932,.035,dove);
      }
      // The fin's pre-existing inspection covers sit 2.5 mm off the
      // substrate. Register the painted ribs directly on that plane.
      const rudder=(u,v,h)=>[s*(.045+h),height+(.96-.19*u-height)*v,-.24-1.2*u+v*(-.61+.43*u)];
      const line=(u,v,w,h,col,e=0)=>quad(m,rudder(u,v,.002),rudder(u+w,v,.002),rudder(u+w,v+h,.002),rudder(u,v+h,.002),col,e,[0,.6,-1]);
      for(let i=0;i<5;i++){
        const u=.027+.195*i;
        line(u,.41,.162,.098,stripe);line(u,.511,.162,.015,brass);
        line(u,.9,.162,.023,lip,.12);
        for(const v of [.25,.56,.815])line(u+.124,v,.024,.038,latch,.18);
      }
      for(let j=0;j<6;j++){
        const z=-.585-.149*j;
        box(m,[s*.069,.479,z],[.094,.081,.134],shadow);
        box(m,[s*.072,.517,z],[.085,.018,.108],j===1||j===4?brass:drab);
      }
    }
  }
  // Hinged service doors follow the lower flats. Taper the relief to
  // zero approaching the deepest frame so the flight envelope stays fixed.
  function escortKeel(m,frames,hull){
    const metal=mix(hull,'steel',.42),brass='#cda574';
    for(let i=0;i<frames.length-1;i++){
      const tip=i===2,a=frames[i],b=frames[i+1],mid=[0,0,(a[0]+b[0])/2];
      const foot=([z,w,h,y],u)=>[u*.59*w,y-h,z];
      const pt=(u,t,d=0)=>add(between(foot(a,u),foot(b,u),t),[0,-d*(i===0?1-t:i===1?t:1),0]);
      const plate=(u,v,f,g,d,col,em=0)=>{
        const q=(x,t)=>pt(x,t,d);
        quad(m,q(u,f),q(v,f),q(v,g),q(u,g),col,em,mid);
      };
      for(const s of [-1,1]){
        const trim=mix(metal,'gun',.41);
        for(const [f,g] of [[.035,.285],[.30,.665],[.687,.963]]){
          wearQuad(m,pt(s*.1,f,.008),pt(s*.94,f,.008),pt(s*.94,g,.008),pt(s*.1,g,.008),g>.7?trim:metal,mid);
          plate(s*.1,s*.89,f,f+.014,.011,'edge');
          plate(s*.68,s*.89,f+.022,g-.025,.012,'seam');
          plate(s*.72,s*.85,f+.032,g-.045,.014,brass);
          if(!tip)for(const t of [f+.044,g-.057])plate(s*.16,s*.26,t,t+.026,.015,'gun');
        }
        if(!tip){
          plate(s*.24,s*.6,.326,.634,.013,'seam');
          for(let k=0;k<5;k++){
            const t=.342+k*.057;
            quad(m,pt(s*.25,t,.027),pt(s*.58,t,.027),pt(s*.58,t+.034,.014),pt(s*.25,t+.034,.014),k%2?trim:'steel',0,mid);
          }
        }
      }
      plate(-.10,.10,.03,.96,.011,'black');
      for(const t of [.12,.22,.68,.78])plate(-.054,.054,t,t+.069,.016,'#ffc780',1.28);
      if(i===1){
        const arm=pt(0,.836,.021),n=unit(cross(sub(pt(.5,0),pt(0,0)),sub(pt(0,1),pt(0,0))));
        const end=d=>add(arm,mul(n,d));
        for(const [r,d,c] of [[.097,0,'gun'],[.083,.006,brass],[.072,.011,'seam'],[.051,.014,'steel']])
          tube(m,end(d-.027),end(d),r,r,c,16);
      }
    }
  }
  function escortUnderwing(m,point,hull,accent){
    const mid=point(.5,.4,0);
    for(const [a,b] of [[.34,.475],[.486,.615],[.626,.773],[.785,.887],[.9,.973]]){
      const tile=(f,g,d,c,em=0)=>{
        const p=(t,h)=>point(t,h,-.12-d);
        quad(m,p(a,f),p(a,g),p(b,g),p(b,f),c,em,mid);
      };
      tile(.075,.176,.004,'steel');
      tile(.197,.67,.004,mix(hull,'gun',a>.78?.40:.18));
      tile(.694,.74,.005,a>.89?accent:'edge');
      tile(.755,.932,.004,mix(hull,'gun',.38));
      if(a<.775){
        for(let j=0;j<3;j++)tile(.29+j*.082,.324+j*.082,.006,'gun');
      }else tile(.345,.58,.006,accent);
      tile(.117,.134,.006,'#ffb76e',.89);
    }
  }
  function escortDriveBands(m,skin,x,hull){
    // Close the thermal bands around the exposed lower half of each pod.
    for(const [row,t] of [[1,.18],[1,.26],[1,.79],[2,.16],[2,.78],[3,.33]]){
      const point=(k,u,r)=>{
        const [z,w,h,y]=skin.section(row,u);
        return skin([z,w+r,h+r,y],k*TAU/24);
      };
      const middle=[x,.035,skin.section(row,t)[0]];
      for(let k=12;k<24;k++){
        const strip=(a,b,r,s,col)=>quad(m,point(k,a,r),point(k,b,s),point(k+1,b,s),point(k+1,a,r),col,0,middle);
        strip(t-.018,t,-.003,.009,'gun');
        strip(t,t+.027,.009,.009,k===17||k===18?'#c4945d':mix(hull,'edge',.39));
        strip(t+.027,t+.046,.009,-.003,'steel');
      }
    }
  }
  function fighter(family,level,faction,damage) {
    const watchWreck=damage==='sableWatch',patrol=damage==='larch',surveyed=damage==='command'||patrol;
    const strippedWings=damage==='wings'||damage==='wingsAndTail',strippedFins=damage==='fins'||damage==='wingsAndTail';
    const m=mesh(),[span,tip,slope,h,defaultHull,defaultStripe]=families[family];
    const hull=faction?mix(defaultHull,faction,.18):rgb(defaultHull), accent=faction||defaultStripe;
    const survey=family==='rhein'&&level===1,kade=family==='liberty'&&level===1&&!damage;
    if(!damage&&(kade||survey||family==='order')){
      m.escortDrive=m.canvasAssembly=m.canvasDepth=m.canvasLitHull=true;
    }
    const width=.43+level*.076+(family==='rhein'?.12:0),height=h+level*.034;
    const cockpitZ=survey?.12:family==='corsair'?.86:family==='hunter'?.94:family==='rhein'?.45:.55;
    const forebody=survey?[[1.07,width*.70,.19,.022],[1.65,width*.4,.09,.006],[2.16,.036,.021,0]]
      :[[1.07,width*.70,height*.72,.035],[1.65,width*.4,height*.4,.015],[1.99,.08,height*.17,.012]];
    const stations=[[patrol?-1.704:-1.78,width*.69,height*.70,-.02],[-1.42,width*1.05,height,0],[-.49,width*1.12,height*1.19,.015],[.18,width,height*1.05,.038],...forebody];
    if(kade){
      m.kadeHull=true;
      kadeFuselage(m,stations,mix(hull,'#88735f',.37));
    }else body(m,0,stations,hull,mix(hull,'steel',.61),'gun',false,-1,patrol);
    if(survey)tube(m,[0,0,2.14],[0,0,2.43],.017,.006,'edge',8);
    // A bolted access cover and paired cooling slots on the aft pressure bulkhead.
    if(patrol)patrolDriveFrame(m);
    else{
      body(m,0,[[-1.807,width*.34,height*.38,-.02],[-1.793,width*.37,height*.41,-.02],[-1.778,width*.37,height*.41,-.02]],'gun','dark');
      body(m,0,[[-1.814,width*.30,height*.34,-.02],[-1.806,width*.32,height*.36,-.02]],'steel',mix(hull,'steel',.65));
      for(const side of [-1,1]){
        for(const h of [-.20,.20])cylinderZ(m,side*width*.22,-.02+h*height,-1.822,-1.813,.009,.009,'edge',6);
        for(const h of [-.17,0,.17])box(m,[side*width*.47,-.02+h*height,-1.782],[width*.15,.012,.008],'seam');
      }
    }
    const keel=[[-1.56,width*.36,height*(patrol?.48:.70),-.12],[-.62,width*.59,height*1.05,-.13],[.65,width*.45,height*.72,-.09],[1.76,.047,.034,-.04]];
    body(m,0,keel,'dark','gun');
    if(m.escortDrive)escortKeel(m,keel,hull);
    if(watchWreck){
      // The glass group and both engines have separated. The sill, pilot seat
      // and two sheared engine couplings remain part of the pressure hull.
      const floor=height*1.13;
      box(m,[0,floor,cockpitZ],[.39,.028,.78],'dark');
      box(m,[0,floor+.067,cockpitZ-.26],[.25,.115,.084],'gun');
      for(const side of [-1,1]){
        tube(m,[side*.20,floor+.016,cockpitZ-.38],[side*.17,floor+.016,cockpitZ+.33],.022,.016,'steel');
        box(m,[side*.14,floor+.025,cockpitZ-.02],[.045,.04,.33],'seam');
      }
    }else if(kade)kadeVisor(m);
    else cockpit(m,0,height*(survey?1.02:.83),cockpitZ,.80+level*.06,'glass',false,patrol);
    if(patrol)patrolRadome(m,forebody);
    // Sill height and forward wing clearance on the two tandem-nacelle civilian hulls.
    if(family==='star')m.boardingSill=[width*.81,height*.83,.94+level*.06];
    // A separate dorsal equipment bay, side service hatches, and vent louvers.
    body(m,0,[[-1.70,.22,.07,height*.75],[-1.42,.275,.12,height*.87],[-.96,.25,.13,height*.95],[-.15,.18,.09,height]],hull,'steel');
    if(kade){
      // The turret can aim over the glass, while the fifth fixed gun sits
      // ahead of it on the nose deck. Only the moving equipment adds guns.
      m.turretPads=[[0,-1.064]];
      box(m,[0,.415,-1.064],[.287,.082,.26],'#514939');
      tube(m,[0,.45,-1.064],[0,.503,-1.064],.171,.145,'gun',16);
      box(m,[0,.504,-1.064],[.222,.018,.209],'#837666');
      slab(m,[[-.114,.237,1.238],[.114,.237,1.238],[.114,.181,1.48],[-.114,.181,1.48]],.054,'#776454','gun',true);
      box(m,[0,.392,-.345],[.271,.058,.225],'#554c3d');
      box(m,[0,.422,-.345],[.217,.011,.19],'#332f2a');
      for(const s of [-1,1])box(m,[s*.078,.428,-.345],[.017,.012,.127],'#a38f74');
      for(const z of [-1.376,-.702]){
        box(m,[0,.39,z],[.321,.055,.333],'black');
        for(let j=0;j<8;j++){
          const a=z-.158+j*.039;
          quad(m,[-.14,.419,a],[.14,.419,a],[.14,.432,a+.021],[-.14,.432,a+.021],'#716352',0,[0,.31,z]);
        }
      }
      for(const s of [-1,1])box(m,[s*.172,.392,-.937],[.025,.054,1.23],'#6f6152');
    }else for(let j=0;j<7;j++){
      const z=-1.48+j*.129;
      box(m,[0,height*.94+.105,z],[.32+Math.sin(j*.5)*.04,.024,.072],'seam');
      box(m,[0,height*.94+.122,z+.026],[.33,.012,.017],'edge');
    }
    if(family==='hunter'&&level===2) {
      body(m,0,[[1.05,.34,.12,.04],[1.23,.87,.12,.04],[1.58,.92,.14,.04],[1.73,.59,.075,.04]],hull,'gun');
    }
    const pairDist=family==='star'?.70:family==='border'?.51:family==='rhein'?.74:.54;
    const back=-1.72-level*.06, radius=.203+level*.035+(family==='rhein'?.05:0);
    if(family==='star'){
      // The launcher bolt rows sit on the inboard faces of the drive beams.
      // The removable outer cowlings carry no weapons load.
      const boltX=pairDist+level*.04-radius*.50;
      m.launcherPads={port:[-boltX,.236],starboard:[boltX,.236]};
    }
    for(const s of [-1,1]) {
      const podX=s*(pairDist+level*.04);
      const panel=strippedWings||watchWreck&&s<0?null:surveyed?wing(m,s,patrol?1.7633:1.748,0,patrol?-.649:-.636,level,hull,accent,0,-.125,true,patrol):wing(m,s,span+level*.12,tip+level*.06,slope,level,hull,accent,level*.055);
      if(watchWreck){
        if(s<0)tornWingRoot(m,s,width*.94,hull);
        for(const z of [-1.30,-.57]){
          tube(m,[s*width*.86,.01,z],[s*(width+.12),.01,z],.095,.080,'steel',12);
          tube(m,[s*(width+.115),.01,z],[s*(width+.129),.01,z],.060,.060,'dark',10);
          for(const y of [-.05,.05])tube(m,[s*(width+.09),y,z],[s*(width+.16),y+.012,z+.014],.012,.010,'gun',6);
        }
        gun(m,s*width*.66,.02,.72);
        if(panel){const shoe=panel[1];gun(m,shoe[0],shoe[1],shoe[2]+.27)}
        continue;
      }
      if(strippedWings)tornWingRoot(m,s,Math.abs(podX)+radius*.98,hull);
      const cowling=[[back,radius*.93,radius*.87,.035],[back+.30,radius*1.16,radius*1.02,.035],[-.51,radius*1.32,radius*1.12,.036],[.05,radius*1.14,radius*.94,.04],[.52+level*.10,radius*.57,radius*.59,.04],[.77+level*.08,radius*.23,radius*.25,.035]];
      // Removable flat armour around the survey drives. Seat the side
      // thruster on the outer flat and omit the civilian circular bands.
      if(survey)body(m,podX,cowling,hull,mix(hull,'gun',.22),'gun',true);
      const skin=survey?null:curvedShell(m,podX,cowling,false,(station,k,n)=>k>n*.53?mix(hull,'gun',.55):k===0||k===n/2?mix(hull,'steel',.48):station===0?mix(hull,'gun',.32):hull);
      if(family==='star')civilianDrivePanels(m,podX,s,cowling,skin,hull);
      const aftSeat=survey?[podX+s*cowling[1][1],cowling[1][3],cowling[1][0]]:skin(cowling[1],s>0?0:Math.PI);
      maneuverNozzle(m,aftSeat,s,false,mix(hull,'steel',.34));
      const bowZ=1.36,bowWidth=family==='hunter'&&level===2?.87+.05*(bowZ-1.23)/.35:width*(.70-.30*(bowZ-1.07)/.58);
      maneuverNozzle(m,[s*bowWidth,.037,bowZ],s,true,mix(hull,'steel',.34));
      if(kade){
        const seat=[s*bowWidth,.037,bowZ];
        // Flare the thrust blister into the tapered nose without covering
        // the nozzle itself or its launch point.
        const lip=(a,r,d)=>add(seat,[s*d,Math.sin(a)*r,Math.cos(a)*r]);
        const skirt=t=>{
          const [,y,z]=lip(t,.118,0),q=(z-1.07)/.58;
          const u=(y-(.035-.02*q))/(height*(.72-.32*q));
          const bevel=Math.max(0,(u-.36)*.37/.64,(-.39-u)*.41/.61);
          return [s*(width*(.70-.30*q)*(1-bevel)-.003),y,z];
        };
        for(let i=0;i<18;i++){
          const a=TAU*i/18,b=TAU*(i+1)/18;
          quad(m,skirt(a),skirt(b),lip(b,.089,.018),lip(a,.089,.018),i%3?'#544639':'#716052',0,seat);
        }
        ring(m,.092,.027,.065,18,'#796048','x',seat,.012,TAU-.012);
        ring(m,.079,.012,.014,18,'#a78053','x',add(seat,[s*.032,0,0]),.022,TAU-.022);
        for(const h of [-.032,.032])box(m,[s*(bowWidth+.036),.037+h,bowZ-.068],[.018,.013,.025],'#483f33');
      }
      if(m.escortDrive&&skin)escortDriveBands(m,skin,podX,hull);
      if(patrol)patrolCooler(m,podX,cowling,skin);
      else if(kade)kadeDrive(m,s,podX,cowling,skin,hull,accent);
      else if(skin)for(const row of [cowling[1],cowling[3]]){
        for(let k=0;k<12;k++)tube(m,skin(row,k*Math.PI/12),skin(row,(k+1)*Math.PI/12),.008,.008,'gun',5);
      }
      // Engine-side cowling with thermal strips and staged inlet vents.
      if(kade){
        const rail=[[s*.363,.272,.467],[s*.591,.272,.467],[s*.591,.209,.693],[s*.363,.209,.693]];
        slab(m,rail,.111,'#83786c','gun',true);
        for(const x of [.356,.598])tube(m,[s*x,.253,.47],[s*x,.192,.69],.014,.014,'#4e4135',5);
      }else{
        for(let n=0;n<4;n++){
          const z=back+.43+n*.11;
          box(m,[podX,.035+radius*1.03,z],[radius*1.04,.022,.043],'dark');
        }
        box(m,[podX,.04+radius*1.13,-.38],[radius*.72,.019,.30],accent);
        box(m,[podX,.04+radius*1.13,-.17],[radius*.72,.019,.034],'edge');
      }
      if(surveyed){
        if(!patrol)cylinderZ(m,podX,.037,back-.04,back+.06,radius*.82,radius*.91,'gun',16);
      }else engine(m,podX,.037,back,radius*.97,hull,family==='rhein'?'amber':'ice');
      if(panel){const gunPos=panel[1];gun(m,gunPos[0],gunPos[1],gunPos[2]+.27,.86+level*.10)}
      if(strippedWings||level>0||family==='border'||family==='breton') gun(m,s*width*.94,-.085,.58,level?.96:.76);
      if(panel&&(family==='kusari'||family==='breton'||family==='border')) {
        const outer=panel[0];
        const pz=outer[2];
        body(m,outer[0],[[pz-.45,.055,.061,outer[1]],[pz-.17,.083,.082,outer[1]],[pz+.46+level*.15,.046,.047,outer[1]+.045],[pz+.68+level*.15,.011,.018,outer[1]+.065]],hull,accent,'dark');
      }
      if(!surveyed&&!strippedFins&&!['outlaw','corsair','border','rhein'].includes(family)){
        const x=podX, start=-.64, top=.50+(family==='liberty'?.16:0)+level*.08, spread=family==='kusari'?.35:.14;
        const rudder=[[x,.13,start],[x+s*spread*.76,top,start-.44],[x+s*spread,top+.06,-1.69],[x,.13,-1.45]];
        fin(m,rudder,.057,hull,accent);
        if(kade)kadeFin(m,s,rudder,hull,accent);
        if(family==='star')civilianRudderTrim(m,rudder,hull);
      }
      if(panel&&survey){
        // The survey wing folds down level with the side intakes.
        const p=panel[0];
        fin(m,[[p[0]*.86,p[1],p[2]+.45],[p[0],p[1]+.14,p[2]+.18],[p[0],p[1]+.14,p[2]-.16],[p[0]*.86,p[1],p[2]-.18]],.064,hull,accent);
      }else if(panel&&(family==='corsair'||family==='rhein')) {
        const p=panel[0];
        fin(m,[[p[0]*.86,p[1]-.07,p[2]+.58],[p[0]*1.02,p[1]+.44,p[2]+.24],[p[0]*1.05,p[1]+.36,p[2]-.26],[p[0]*.86,p[1]-.07,p[2]-.18]],.099,hull,accent);
      }
      if(family==='bird'||family==='kusari'||family==='order'){
        const reach=family==='kusari'?.80:.61;
        slab(m,[[s*.20,.07,1.34],[s*.22,.09,.64],[s*reach,.12,.28],[s*reach,.12,.57]],.045,hull,accent);
      }
      if(family==='rhein'){
        for(let j=0;j<4;j++)box(m,[podX+s*.16,.10,-.70+j*.20],[.19,.14,.14],'steel');
      }
      if(family==='outlaw'&&!strippedFins) {
        fin(m,[[s*.22,.10,-.10],[s*.49,.91,-.67],[s*.55,.86,-1.26],[s*.32,.12,-1.33]],.09,mix(hull,'gun',.26),accent);
      }
    }
    if(family==='bird'&&level===1&&!damage){
      // Goshawk. Stagger the two wing pairs clear of each other's recoil
      // and the cockpit. The fifth shoe belongs on the nose, ahead of the glass.
      m.hardpoints=[[-1.52,.291,-1.075],[-1,.189,-.6],[1.52,.291,-1.075],[1,.189,-.6],[0,.120,1.52]];
      // Its shoe is a wedge, so the slope of the nose does not dip the arc.
      m.levelHardpoints=[4];
    }
    if(kade){
      gun(m,0,.109,1.359);
      // Aft pressure hatch between the nozzles. Keep the plane of the
      // locking dogs just inside the existing envelope of the stern bolts.
      const at=(w,h,z)=>section.map(([u,v])=>[w*u,h*v-.02,z]);
      const rings=[at(.223,.141,-1.779),at(.209,.13,-1.795),at(.202,.121,-1.8),
        at(.174,.108,-1.8),at(.165,.1,-1.816)];
      const inside=[0,-.02,-1.62];
      for(let j=0;j<rings.length-1;j++)for(let i=0;i<8;i++){
        const a=rings[j],b=rings[j+1],k=(i+1)%8;
        quad(m,a[i],a[k],b[k],b[i],['#4b4647','#c6ab80','seam','#96806c'][j],0,inside);
      }
      cap(m,rings.at(-1),'#655e5d',0,inside);
      box(m,[0,-.023,-1.817],[.246,.053,.002],'#292729');
      box(m,[0,-.023,-1.819],[.153,.024,.003],'#928575');
      for(const s of [-1,1]){
        for(const t of [-1,1]){
          box(m,[s*.11,t*.056-.02,-1.818],[.029,.023,.006],'#b39362');
          box(m,[s*.259,t*.111-.02,-1.783],[.046,.028,.01],'#594a41');
        }
        for(let j=0;j<4;j++){
          box(m,[s*(.032+.04*j),.149,-1.783],[.033,.026,.013],'#42342d');
          box(m,[s*(.032+.04*j),.149,-1.791],[.021,.009,.005],'#f4bf81',.62);
        }
      }
    }
    if(survey)surveyRudder(m,hull,height);
    else if(['border','corsair','rhein','order'].includes(family))
      fin(m,[[0,height,-.24],[0,.85+level*.11,-.85],[0,.68+level*.09,-1.62],[0,height,-1.44]],.085,hull,accent);
    if(level===2||family==='order')engine(m,0,-.065,-1.83,.185,hull,'amber');
    if(family==='order'&&!damage)jackalCrownPanels(m,accent);
    if(survey&&!damage){
      sturmkronePanels(m,accent);
      // The stock layout has five guns. Without a fifth seat the
      // automatic fitter puts two on the port engine in the same line.
      gun(m,0,.15,1.31);
      const wedge=[[-.119,.254,1.18],[.119,.254,1.18],[.119,.254,1.44],[-.119,.254,1.44]];
      slab(m,wedge,.077,'#686652','#413e33',true);
      for(const side of [-1,1]){
        const x=side*1.324;
        // Span the seam between the spar and outboard shutter, clear
        // of the raised radiator housing on either side of the hull.
        m.hardpoints[side<0?0:2]=[x,-.032,-.225];
        box(m,[x,-.072,-.225],[.221,.087,.257],'#4a483f');
        box(m,[x,-.028,-.225],[.219,.013,.242],'#888365');
        for(const z of [-.323,-.127])box(m,[x+side*.11,-.057,z],[.012,.037,.032],'#b0965a');
      }
    }
    return m;
  }
  function surveyRudder(m,hull,height){
    // Narrow inspection panels riveted to both faces of the swept fin.
    fin(m,[[0,height,-.24],[0,.96,-.85],[0,.77,-1.62],[0,height,-1.44]],.085,'gun','edge');
    for(const side of [-1,1]){
      const at=(u,v)=>[side*.045,height+(.96-.19*u-height)*v,-.24-1.2*u+v*(-.61+.43*u)];
      for(let row=0;row<3;row++)for(let bay=0;bay<5;bay++){
        const u=.018+bay*.195,v=.03+row*.32;
        wearQuad(m,at(u,v),at(u+.182,v),at(u+.182,v+.298),at(u,v+.298),mix(hull,'steel',.11*((row+bay)%3)),[0,.6,-1]);
        for(const corner of [.022,.16]){
          const a=at(u+corner,v+.05);
          tube(m,a,add(a,[side*.006,0,0]),.008,.006,'edge',6);
        }
      }
      // Deep grille with a rolled lip and recessed cross braces.
      box(m,[side*1.132,.035,-.70],[.102,.255,.502],'gun');
      box(m,[side*1.187,.035,-.70],[.016,.219,.457],'black');
      for(let j=-4;j<=4;j++)
        box(m,[side*1.199,.035,-.70+j*.05],[.014,.211,.012],j%2?'gun':'steel');
      for(let j=-2;j<=2;j++)
        box(m,[side*1.211,.035+j*.057,-.70],[.018,.009,.465],Math.abs(j)===2?hull:'gun');
    }
    for(const [z,tip] of [[-.32,.72],[-.46,.91],[-.59,1.04]]){
      tube(m,[0,.4,z],[0,tip,z-.07],.012,.004,'steel',6);
      tube(m,[0,.42,z],[0,.51,z-.02],.024,.017,'gun',8);
    }
    box(m,[0,.779,-1.592],[.074,.041,.061],'#ed5c41',.8);
    m.runningLights.push({pos:[0,.792,-1.59],color:'#ff3c28'});
  }
  function vollTailDamage(){
    const m=mesh();
    // A glancing hit into the rudder seam. The marks follow the panel plane.
    for(const side of [-1,1]){
      for(let j=0;j<24;j++){
        const t=j/23,z=-.79-.63*t,y=.47+.26*t;
        const radius=.015+.058*Math.sin(Math.PI*t)**2+.009*Math.sin(j*5);
        const a=[side*(.047+j*.0001),y,z];
        tube(m,a,add(a,[side*.0001,0,0]),radius,radius,j%6?'#1c1b1a':'#322a22',7);
      }
    }
    return m;
  }
  function civilianRudderTrim(m,p,hull){
    const center=mean(p);
    for(const side of [-1,1]){
      const at=(u,v,h)=>add(between(between(p[0],p[1],v),between(p[3],p[2],v),u),[side*(.0285+h),0,0]);
      const plate=(a,b,c,d,h,color)=>quad(m,at(a,c,h),at(b,c,h),at(b,d,h),at(a,d,h),color,0,center);
      // Hinged balance tab, exposed pivot covers and a worn fleet stencil.
      plate(.74,.97,.34,.96,.004,'seam');
      plate(.76,.95,.36,.94,.006,mix(hull,'steel',.44));
      for(const v of [.42,.84])tube(m,at(.75,v,.002),at(.75,v,.012),.016,.013,'edge',6);
      plate(.04,.10,.29,.94,.004,'steel');
      for(const u of [.18,.27,.36])plate(u,u+.05,.70,.90,.004,'gun');
      plate(.45,.63,.76,.84,.004,'gun');
    }
  }
  function civilianDrivePanels(m,x,side,rings,skin,hull){
    m.surfaceAtlas='art/hearth-motor-pool-metals.webp';
    // Exposed ceramic petals run from the nozzle collar into the first
    // armoured casing. Split the shell on the same stations as curvedShell.
    const aft=(t,a,lift)=>{
      const row=skin.section(0,t);
      return add(skin(row,a),[lift*Math.cos(a),lift*Math.sin(a),0]);
    };
    const center=[x,rings[0][3],rings[0][0]+.18];
    for(let i=0;i<24;i++){
      const a=i*TAU/24,b=(i+1)*TAU/24;
      for(const [u,v,lift,col] of [[.24,.33,.014,'edge'],[.33,.50,.010,'gun'],[.50,.86,.011,i%4?'steel':'#aa7448'],[.86,.94,.015,'dark']]){
        const gap=u===.24?0:.011;
        quad(m,aft(u,a+gap,lift),aft(u,b-gap,lift),aft(v,b-gap,lift),aft(v,a+gap,lift),col,0,center);
      }
      if(i%3===0){
        tube(m,aft(.39,a,.009),aft(.81,a,.016),.012,.009,'#be8658',6);
        tube(m,aft(.74,a,.008),aft(.74,a,.027),.015,.013,'edge',6);
      }
    }
    // Form each removable cover around the actual drive casing. A reveal,
    // a rolled flange and two captive latches remain visible at bay distance.
    for(const section of [1,2,3]){
      const a=rings[section],b=rings[section+1],row=t=>skin.section(section,t);
      const angle=t=>side>0?t:Math.PI-t;
      const at=(t,az,lift)=>add(skin(row(t),angle(az)),[side*lift*Math.cos(az),lift*Math.sin(az),0]);
      for(const [index,az] of [-.67,.12,.91].entries()){
        const low=.052,high=.93,span=.72,center=[x,(a[3]+b[3])*.5,(a[0]+b[0])*.5];
        for(let k=0;k<6;k++){
          const start=az+span*k/6,end=az+span*(k+1)/6,first=m.p.length;
          const finish=index===0?mix(hull,'gun',.37):section===1&&index===1?'#c26835':hull;
          for(const [u,v] of [[low,.48],[.48,high]])
            quad(m,at(u,start,.012),at(v,start,.012),at(v,end,.012),at(u,end,.012),finish,0,center);
          mapSurfaceTriangles(m,first,m.p.length,(px,y,z)=>{
            const t=(z-a[0])/(b[0]-a[0]),r=row(t);
            const arc=Math.atan2((y-r[3])/(r[2]+.012),side*(px-x)/(r[1]+.012));
            return atlasQuarter(index===1?0:3,.16+.68*t,.13+.74*(arc-az)/span);
          });
          for(const t of [low,high]){
            const inside=at(t===low?.13:.85,(start+end)*.5,.008);
            quad(m,at(t,start,.001),at(t,end,.001),at(t,end,.012),at(t,start,.012),'gun',0,inside);
          }
        }
        for(const edge of [az,az+span]){
          for(const [u,v] of [[low,.48],[.48,high]])
            quad(m,at(u,edge,.001),at(v,edge,.001),at(v,edge,.012),at(u,edge,.012),'gun',0,at(.5,az+span/2,.008));
        }
        for(const t of [.14,.84]){
          const bolt=az+.55;
          tube(m,at(t,bolt,.012),at(t,bolt,.022),.012,.010,'steel',8);
        }
      }
    }
  }
  function mainspringMount(m,side,paint,edge,cover){
    body(m,side*.736,[[-.211,.080,.036,.148],[-.126,.129,.069,.148],[.052,.129,.069,.148],[.101,.065,.033,.148]],paint,edge);
    box(m,[side*.736,.222,-.037],[.238,.019,.214],cover);
    gun(m,side*.736,.1315,-.037);
  }
  // Hollis moved the motors inboard and faired over the gun shoes for the
  // Founders' circuit. The shop Mainspring keeps its tip pods and twin fins.
  function hollisMainspring(gold){
    const m=mesh(),rim='#f6ca80',bronze='#985f32',soot='#513a2d',fuel='#ffbc49';
    const fuselage=[[-1.5,.13,.14,.055],[-1.12,.27,.22,.066],[-.46,.44,.30,.075],
      [.36,.45,.312,.072],[.94,.389,.265,.066],[1.42,.278,.216,.066],
      [1.45,.273,.21,.066],[1.94,.126,.108,.06],[2.24,.019,.021,.055]];
    const nose=curvedShell(m,0,fuselage,false,(j,k)=>j===5?soot:k>=12?bronze:k===0||k===11?rim:gold);
    cockpit(m,0,.308,.725,.91,'#172e3d',true,true);
    // Single dorsal rudder seated in a rolled spine above the aft fairing.
    tube(m,[0,.222,-1.34],[0,.352,-.21],.05,.083,bronze,10);
    fin(m,[[0,.34,-.46],[0,.77,-1.44],[0,.754,-1.56],[0,.164,-1.37]],.048,gold,soot);
    m.hollisHull=true;
    // Reinforced leading edge of the fin, with a bronze inspection band.
    tube(m,[0,.34,-.46],[0,.77,-1.44],.018,.012,rim,8);
    fin(m,[[0,.57,-.995],[0,.63,-1.132],[0,.63,-1.498],[0,.57,-1.479]],.053,soot,bronze);
    // The nose service collar is concentric with the end of the bonnet.
    for(const side of [-1,1]){
      const angle=side>0?.17:Math.PI-.17;
      for(const j of [6,7]){
        const a=nose(fuselage[j],angle),b=nose(nose.section(j,.5),angle),c=nose(fuselage[j+1],angle);
        tube(m,a,b,.012,.010,rim,6);
        tube(m,b,c,.010,.008,rim,6);
      }
    }
    for(const side of [-1,1]){
      const x=.404*side;
      const pod=[[-1.815,.173,.173,.05],[-1.60,.236,.236,.05],[-1.24,.269,.269,.05],
        [-1.19,.269,.269,.05],[-.77,.267,.259,.05],[-.735,.269,.26,.05],
        [-.24,.246,.228,.05],[.19,.18,.164,.05],[.69,.031,.036,.045]];
      curvedShell(m,x,pod,false,(j,k)=>j===0||k>=12?soot:j===2||j===4?'seam':k===4||k===7?rim:j===1?bronze:gold);
      engine(m,x,.05,-1.872,.166,bronze,fuel,false,true);
      // Interrupted cooling slots on the flat section between the bands.
      for(let i=0;i<5;i++)box(m,[x,.31,-1.135+i*.072],[.128,.018,.038],soot);
      // The bevel and overlapping panels follow the swept, lifted wing.
      // u measures span and v runs from the trailing to the leading edge.
      const wing=(u,v,h=0)=>[side*(.36+u*1.365),.095+.094*u+h,
        (-1.03-.178*u)+(1.763-1.392*u)*v];
      const plate=(u0,u1,v0,v1,h,depth,paint,edge=bronze)=>
        slab(m,[wing(u0,v0,h),wing(u1,v0,h),wing(u1,v1,h),wing(u0,v1,h)],depth,paint,edge);
      plate(0,1,0,1,0,.088,soot,soot);
      plate(.006,.993,.88,.995,.02,.024,rim,gold);
      for(const [u,v] of [[.03,.43],[.445,.825],[.84,.98]]){
        plate(u,v,.025,.206,.011,.014,bronze);
        plate(u,v,.227,.864,.019,.023,gold);
      }
      for(const v of [.07,.93])tube(m,wing(.24,v,.018),wing(.965,v,.018),.015,.008,rim,6);
      // Separate access covers around the cooling pack. Seat the fins
      // inside a dark coaming and keep both rows clear of the gun shoe.
      for(const [a,b] of [[.264,.414],[.50,.685]]){
        plate(a,b,.46,.775,.023,.011,'gun',soot);
        for(let j=0;j<6;j++){
          const t=.48+.046*j;
          plate(a+.01,b-.01,t,t+.019,.032,.013,j%2?'steel':bronze,soot);
        }
        plate(a,b,.765,.782,.033,.013,rim);
      }
      plate(.694,.822,.387,.58,.023,.012,'#ae562e');
      for(let i=0;i<3;i++)plate(.716+i*.031,.732+i*.031,.428,.532,.027,.006,'#f5d79a');
      for(const u of [.448,.83]){
        plate(u,u+.013,.24,.86,.025,.012,'steel');
      }
      // Rolled tip, flush landing lamps and two hinges on the aileron.
      tube(m,wing(1,0,-.036),wing(1,1,-.036),.043,.048,bronze,8);
      for(const [a,b] of [[.438,.54],[.55,.62],[.882,.932]]){
        tube(m,wing(a,1,-.035),wing(b,1,-.035),.019,.019,fuel,6,.95);
      }
      for(const u of [.305,.703])tube(m,wing(u,.12,.018),wing(u,.315,.018),.02,.015,'gun',6);
      // Maintain the homologated mount datum even with the weapons removed.
      mainspringMount(m,side,gold,bronze,soot);
    }
    return m;
  }
  function mainspring(stripe='#54b8be') {
    if(stripe==='#d6953a')return hollisMainspring(stripe);
    const m=mesh(),ivory='#d6c9a3';
    body(m,0,[[-1.64,.31,.25,0],[-1.08,.48,.32,.04],[.13,.37,.24,.09],[1.40,.23,.15,.08],[2.17,.036,.05,.07]],ivory,'steel','dark');
    cockpit(m,0,.27,.54,.84);
    for(const side of [-1,1]){
      const point=(x,y,z)=>[side*x,y,z];
      slab(m,[point(.23,.12,.56),point(1.65,.21,-.25),point(1.64,.21,-.83),point(.32,.09,-.58)],.09,ivory,'steel');
      body(m,side*1.50,[[-1.54,.20,.19,.18],[-.93,.27,.24,.18],[-.22,.22,.19,.20],[.48,.06,.08,.21]],stripe,'gun');
      engine(m,side*1.50,.18,-1.59,.23,ivory);
      fin(m,[point(1.47,.31,-.53),point(1.55,.92,-1.28),point(1.48,.79,-1.62),point(1.44,.30,-1.42)],.062,ivory,stripe);
      for(let i=0;i<4;i++)box(m,point(.79+i*.13,.19+i*.009,-.31-i*.06),[.071,.025,.32],stripe);
      // Carry the entire shoe above the sloping wing and out of the louvers.
      mainspringMount(m,side,stripe,'gun','steel');
    }
    for(let i=0;i<7;i++)box(m,[0,.34,-1.18+i*.10],[.49,.035,.039],'seam');
    return m;
  }
  function morrowglass(stripe='#87729d'){
    const m=mesh(),hull='#8e9aa6';
    body(m,0,[[-1.85,.34,.2,-.05],[-.72,.42,.30,0],[.64,.32,.23,.01],[2.27,.058,.07,.04]],hull,'steel','gun');
    cockpit(m,0,.28,.2,.65);engine(m,0,-.05,-1.87,.24,'gun','ice');
    for(const side of [-1,1]){
      wing(m,side,1.85,-1.27,.12,1,hull,stripe,.08);
      const x=side*.74;
      body(m,x,[[-1.85,.14,.17,.07],[-.86,.28,.29,.04],[.64,.15,.16,.06],[1.44,.065,.10,.16]],stripe,'steel','gun');
      engine(m,x,.07,-1.87,.17,'gun','ice');
      fin(m,[[x,.19,-1.42],[side*1.41,.74,-1.73],[side*1.35,.71,-1.37],[x,.19,-.57]],.05,stripe,hull);
      for(let j=0;j<4;j++)box(m,[x,.31,-1.03+j*.14],[.18,.04,.048],'seam');
      gun(m,x,.17,.97);gun(m,side*1.40,.135,-.43);
    }
    return m;
  }
  // The head, charge port and branch valve leave with the tank. The copper
  // trunk and horseshoe saddles stay on the carrier during a changeover.
  function baleValve(m,z){
    const copper='#bc794e',brass='#d49e59';
    for(let j=0;j<8;j++){
      const a=j*TAU/8,x=.2+.089*Math.cos(a),pz=z+.089*Math.sin(a);
      tube(m,[x,.931,pz],[x,.945,pz],.012,.010,'gun',6);
    }
    const path=[[.2,.93,z],[.2,1.001,z],[.193,1.028,z],[.174,1.045,z],[.146,1.05,z],
      [.029,1.05,z],[.002,1.043,z],[-.017,1.024,z],[-.023,.998,z],[-.023,.794,z]];
    for(let i=1;i<path.length;i++)tube(m,path[i-1],path[i],.021,.021,copper,8);
    for(const [x,y] of [[.2,.952],[-.023,.832]]){
      tube(m,[x,y-.017,z],[x,y+.017,z],.044,.04,'gun',10);
      tube(m,[x,y+.012,z],[x,y+.025,z],.036,.036,brass,8);
    }
    box(m,[.2,.999,z],[.059,.028,.06],'steel');
    tube(m,[.2,1.012,z],[.2,1.036,z],.023,.023,brass,6);
  }
  function baleHead(m,skin,z,index){
    // Follow the welded head's loft rather than a decal on a flat quad.
    for(const side of [-1,1]){
      const at=(u,v)=>{
        const row=side>0?skin.section(2,1-u):skin.section(6,u);
        return skin([row[0]-side*.004,row[1]+.005,row[2]+.005,row[3]],side<0?Math.PI-v:v);
      };
      for(let j=0;j<4;j++){
        const u=.015+j*.243;
        quad(m,at(u,.08),at(u+.166,.08),at(u+.27,.167),at(u+.104,.167),'#ff9f32',.16,[.2,.35,z]);
      }
      // Drum numbers and witness marks next to the release clasps.
      const x=.20+side*.52;
      for(const offset of [-.26,.26]){
        const center=z+offset;
        box(m,[x,.25,center],[.041,.073,.075],'edge');
        box(m,[x+side*.021,.25,center],[.009,.035,.044],'gun');
        box(m,[x,.177,center],[.069,.08,.094],'steel');
      }
      for(let i=0;i<=index;i++)
        box(m,[x,.394,z+(i-index/2)*.04],[.01,.036,.023],'#fac474',.33);
    }
  }
  function baleDeck(m){
    // Tread plates on the port catwalk. Straps over the transfer line.
    for(let j=0;j<10;j++){
      const z=-1.39+j*.207;
      box(m,[-.578,.131,z],[.182,.015,.187],'gun');
      for(let k=-2;k<=2;k++)box(m,[-.59,.141,z+k*.033],[.125,.007,.013],'steel');
    }
    for(const x of [-.57,-.39]){
      tube(m,[x,.72,-1.53],[x,.741,-1.53],.02,.02,'gun',8);
      tube(m,[x,.235,-1.53],[x,.13,-1.58],.021,.025,'steel',8);
    }
    // The vent hatch sits in the sloping stern, between the two drives.
    for(const side of [-1,1]){
      const deck=(u,v,h)=>[side*u,.12+v*.10+h,-2.05+.48*v];
      quad(m,deck(.018,.085,.005),deck(.242,.085,.005),deck(.304,.62,.005),deck(.018,.62,.005),'gun',0,[0,0,-1.9]);
      for(let k=0;k<6;k++){
        const a=.122+.08*k;
        quad(m,deck(.035,a,.011),deck(.224+a*.10,a,.011),deck(.228+a*.10,a+.04,.011),deck(.035,a+.04,.011),'steel',0,[0,0,-1.9]);
      }
      const x=side*.178;
      box(m,[x,-.086,-2.056],[.247,.135,.023],'gun');
      box(m,[x,-.083,-2.071],[.215,.105,.016],'steel');
      box(m,[x,-.077,-2.082],[.088,.028,.012],'seam');
      // Keel shoes straddle the central tank access panels.
      for(const z of [-1.12,-.06,1.0]){
        const y=-.38+(z+1.57)*.02/3.17;
        box(m,[side*.39,y,z],[.086,.055,.58],'gun');
        for(const dz of [-.19,.19])box(m,[side*.39,y-.029,z+dz],[.104,.026,.155],'steel');
      }
    }
    for(const z of [-1.12,-.06,1.0]){
      const y=-.38+(z+1.57)*.02/3.17;
      box(m,[0,y-.003,z],[.598,.025,.79],'seam');
      box(m,[0,y-.018,z],[.563,.016,.736],'steel');
      for(const x of [-.24,.24])for(const dz of [-.25,.25])box(m,[x,y-.031,z+dz],[.041,.019,.082],'gun');
      for(let k=-3;k<=3;k++)box(m,[0,y-.029,z+k*.056],[.34,.015,.033],'gun');
    }
  }
  function baleLights(m){
    // The bridge projects past the port bow. The opposite cluster is
    // fixed to the starboard chine and clears the forward gun socket.
    for(const side of [-1,1]){
      const port=side<0,x=port?-.827:.742,y=port?.188:-.057,z=port?1.98:1.66;
      const color=port?'#ff5641':'#5affae';
      box(m,[x-side*.034,y,z],[.095,.117,.102],'gun');
      box(m,[x+side*.014,y,z],[.055,.103,.072],'black');
      const pos=[x+side*.044,y,z];
      tube(m,[pos[0],y-.037,z],[pos[0],y+.037,z],.024,.024,color,8,.95);
      for(const dy of [-.045,.045])box(m,[pos[0],y+dy,z],[.071,.017,.08],'edge');
      for(const dz of [-.03,.03])box(m,[pos[0]+side*.023,y,z+dz],[.011,.088,.01],'gun');
      (m.runningLights??=[]).push({pos,side,color});
    }
    for(const z of [1.07,1.48]){
      box(m,[-.95,.382,z],[.091,.064,.129],'gun');
      box(m,[-.996,.386,z],[.009,.029,.085],'#ffb553',.76);
    }
  }
  function bale(stripe='#7d9a95'){
    const m=mesh(),hull='#beac83';
    body(m,0,[[-2.05,.38,.22,-.10],[-1.57,.77,.30,-.08],[1.60,.78,.28,-.08],[2.10,.49,.21,-.06]],hull,'steel','gun');
    const enamel=mix(stripe,'steel',.52),collar=mix(enamel,'gun',.56);
    for(const [index,z] of [-1.18,-.08,1.02].entries()){
      // Dished pressure heads and a straight welded barrel between the cradles.
      const stations=[[-.52,.12],[-.49,.28],[-.42,.43],[-.32,.51],[-.21,.52],[.21,.52],[.32,.51],[.42,.43],[.49,.28],[.52,.12]];
      const rings=stations.map(([offset,r])=>[z+offset,r,r,.35]);
      const claddingStart=m.p.length;
      const skin=curvedShell(m,.20,rings,false,(j,k,n)=>k>n*.52?mix(enamel,'gun',.24):j===4&&k===3+index?mix(enamel,hull,.24):enamel);
      m.surfaceAtlas='art/deck-engineering.webp';
      mapSurfaceTriangles(m,claddingStart,m.p.length,(x,y,pz,center)=>{
        if(Math.abs(center[2]-z)>.325)return null;
        const u=(pz-z+.325)/.65,angle=Math.atan2(y-.35,Math.abs(x-.20));
        return atlasQuarter(1,center[0]>.2?u:1-u,.5-angle/Math.PI);
      });
      baleHead(m,skin,z,index);baleValve(m,z);
      for(const side of [-1,1]){
        // Lower pipe racks, insulated saddle frames and bolted lifting lugs.
        for(const [height,run] of [[.08,.49],[.14,.52]]){
          const px=.20+side*run;
          tube(m,[px,height,z-.44],[px,height,z+.44],.017,.017,'#847c68',9);
          for(const dz of [-.29,.29])box(m,[px,height,z+dz],[.067,.052,.038],'gun');
        }
        for(const dz of [-.26,.26]){
          const x=.20+side*.515;
          tube(m,[x,.36,z+dz-.021],[x,.36,z+dz+.021],.041,.041,'edge',10);
          tube(m,[x,.36,z+dz+.022],[x,.36,z+dz+.032],.021,.021,'gun',6);
        }
      }
      for(const offset of [-.26,.26]){
        ring(m,.535,.026,.048,24,offset<0?collar:'#d4c496','z',[.20,.35,z+offset]);
        for(const side of [-1,1])tube(m,[.2+side*.46,.13,z+offset],[.20+side*.55,.065,z+offset],.041,.057,'gun',6);
      }
      // The removable service flanges meet the next tank through a short coupling.
      for(const end of [-1,1]){
        const tip=z+end*.52;
        cylinderZ(m,.20,.35,tip,tip+end*.014,.15,.144,'gun',20);
        cylinderZ(m,.20,.35,tip+end*.014,tip+end*.027,.11,.093,'edge',16);
      }
      tube(m,[.20,.857,z],[.20,.915,z],.109,.097,'gun',14);
      tube(m,[.20,.915,z],[.20,.932,z],.115,.111,'edge',14);
      box(m,[-.56,.06,z],[.24,.13,.99],'steel');
      tube(m,[-.48,.25,z],[-.36,.51,z],.035,.035,'#996644',8);
      tube(m,[-.36,.51,z],[-.264,.59,z],.035,.052,'#b18359',8);
    }
    const intake=[.2,.35,-1.77];
    cylinderZ(m,.20,.35,-1.73,intake[2],.054,.054,'gun',12);
    ring(m,.097,.019,.018,18,'#ac6642','z',intake);
    for(let i=0;i<3;i++){
      const a=TAU*i/3;
      tube(m,intake,[.2+Math.cos(a)*.085,.35+Math.sin(a)*.085,intake[2]],.010,.009,'#ac6642',5);
    }
    tube(m,[-.48,.25,-1.48],[-.48,.25,1.29],.045,.045,'#876953',10);
    for(const z of [-1.38,-.57,.45,1.19]){
      cylinderZ(m,-.48,.25,z-.024,z+.024,.058,.058,'edge',10);
      box(m,[-.48,.164,z],[.087,.14,.048],'gun');
    }
    for(const x of [-.57,-.39])tube(m,[x,.24,-1.53],[x,.72,-1.53],.017,.017,'edge',8);
    for(const y of [.30,.44,.58,.71])tube(m,[-.57,y,-1.53],[-.39,y,-1.53],.014,.014,'#b2956c',8);
    for(const x of [-.57,-.39])tube(m,[x,.24,-1.53],[x,.13,-1.43],.020,.025,'gun',8);
    body(m,-.69,[[.60,.27,.27,.22],[1.22,.32,.34,.27],[1.87,.23,.26,.21],[2.05,.12,.16,.15]],hull,'edge','steel');
    // Coaming and bowed frames sit on the same six sections as the glass.
    const frame=cockpit(m,-.69,.56,1.27,.67);
    for(const a of [Math.PI*.16,Math.PI*.84]){
      let prior;
      for(let i=0;i<=10;i++){
        const p=frame(frame.section(Math.min(4,i>>1),i===10?1:i%2*.5),a);
        if(prior)tube(m,prior,p,.007,.007,'edge',5);
        prior=p;
      }
    }
    const bow=k=>frame(frame.section(2,.63),k*Math.PI/14);
    for(let k=0;k<14;k++)tube(m,bow(k),bow(k+1),.009,.009,'steel',6);
    // Two recessed grab bars in the very shallow bow plate.
    for(const x of [-.206,.206]){
      box(m,[x,-.063,2.102],[.185,.104,.018],'gun');
      box(m,[x,-.063,2.114],[.143,.068,.012],'seam');
      for(const dx of [-.047,.047])box(m,[x+dx,-.061,2.122],[.024,.044,.035],'edge');
      tube(m,[x-.047,-.061,2.14],[x+.047,-.061,2.14],.013,.013,'steel',8);
    }
    baleDeck(m);baleLights(m);
    // The automatic fit otherwise picks the relief pipe on the rear tank.
    // A saddle over the starboard drive takes the upper gun. The lower
    // turntable is bolted through the keel, clear of the landing shoes.
    m.turretPads=[[.896,-1.55],[0,-1.36]];
    for(const [x,y,z,sign] of [[.896,.282,-1.55,1],[0,-.466,-1.36,-1]]){
      box(m,[x,y-sign*.096,z],[.269,.125,.256],'steel');
      tube(m,[x,y-sign*.053,z],[x,y,z],.155,.144,'gun',16);
      ring(m,.151,.018,.021,16,'edge','y',[x,y-sign*.014,z]);
    }
    // The fixed starboard gun needs a level foot above the chamfer.
    box(m,[.53,.119,1.753],[.199,.156,.234],'steel');
    box(m,[.53,.198,1.753],[.222,.032,.214],'gun');
    for(const side of [-1,1]){
      const x=side*.79,pod=[[-2.14,.239,.238,-.1],[-2.03,.26,.255,-.1],[-1.73,.29,.30,-.08],[-1.20,.23,.24,-.07],[-.84,.17,.18,-.07]];
      curvedShell(m,x,pod,false,(row,k,n)=>row===0?'#555152':k<n/2?mix(hull,'steel',.46):'gun');
      for(let i=0;i<8;i++){
        const angle=TAU*i/8,dx=Math.cos(angle),dy=Math.sin(angle);
        tube(m,[x+.242*dx,-.10+.242*dy,-2.11],[x+.291*dx,-.08+.301*dy,-1.73],.012,.019,'gun',6);
      }
      engine(m,x,-.10,-2.16,.244,'gun','amber');
      // Shield the luminous throat with a convergent annulus of vanes.
      const petal=(a,r,z)=>[x+r*Math.cos(a),-.1+r*Math.sin(a),z];
      for(let i=0;i<24;i++){
        const a=TAU*i/24;
        quad(m,petal(a,.17,-2.161),petal(a+.252,.17,-2.161),petal(a+.235,.062,-2.154),petal(a+.014,.062,-2.154),
          i%2?'#322c27':'gun',0,[x,-.10,-2.13]);
      }
      m.exhaust.at(-1).r=.079;
      gun(m,side>0?.53:-.67,-.04,1.75);
    }
    return m;
  }
  // A Lintel panel follows the same triangle diagonal as the underlying
  // loft. Fold its perimeter back into the hull, including on the raked fins.
  function lintelSkin(m,[a,b,c,d],normal){
    function at(u,v,h){
      return add(add(mul(a,1-Math.max(u,v)),mul(c,Math.min(u,v))),
        add(mul(u>v?b:d,Math.abs(u-v)),mul(normal,h)));
    }
    function patch(u,v,w,h,lift){
      return [at(u,v,lift),at(u+w,v,lift),at(u+w,v+h,lift),at(u,v+h,lift)];
    }
    function plate(u,v,w,h,paint,lift=.006,wear=true){
      const top=patch(u,v,w,h,lift),foot=patch(u,v,w,h,-.004),inside=mean(foot);
      if(wear)wearQuad(m,...top,paint,inside);
      else quad(m,...top,paint,0,inside);
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        quad(m,foot[j],foot[k],top[k],top[j],j===1?'#847561':'#383537',0,inside);
      }
    }
    function mark(u,v,w,h,paint,lift=.0075,em=0){
      quad(m,...patch(u,v,w,h,lift),paint,em,at(u,v,-.01));
    }
    return {plate,mark};
  }
  function lintelPlating(m,x,stations,tone){
    const rows=stations.map(([z,w,h,y])=>section.map(([sx,sy])=>[x+sx*w,y+sy*h,z]));
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],b=rows[i],span=stations[i][0]-stations[i-1][0];
      const bays=Math.ceil(span/.33);
      // Leave the upper and lower flats untouched. The guns, tractor,
      // launcher and defensive equipment fit against those exact planes.
      for(const j of [1,7,2,6,3,5]){
        const outer=x>0?2:6;
        if((j===2||j===6)&&(!x||j!==outer))continue;
        if((j===3||j===5)&&(x?j!==(x>0?3:5):i<4))continue;
        const k=(j+1)%8;
        const axis=unit(cross(sub(b[j],a[j]),sub(a[k],a[j])));
        const {plate,mark}=lintelSkin(m,[a[j],b[j],b[k],a[k]],axis);
        const lower=j===3||j===5,belt=j===2||j===6;
        const paint=lower?'#5c5956':belt?'#706d69':tone;
        for(let n=0;n<bays;n++){
          const u=(n+.023)/bays,w=.954/bays;
          plate(u,.023,w,.954,tint(paint,.9+.04*((i+n+j)%4)));
          mark(u+w*.079,.115,w*.053,.069,'#2e2824');
          mark(u+w*.86,.818,w*.053,.069,'#353334');
          if(!lower&&(i+n)%3===1){
            mark(u+w*.34,.615,w*.39,.215,'#382f27');
            mark(u+w*.407,.674,w*.25,.09,'#cca264',.009);
          }
        }
      }
    }
  }
  function lintelStern(m){
    // The centre lock has two pressure leaves above a sliding safety bar.
    // Keep the recessed backing visible through each gap.
    const recess='#232328',leaf='#5c5b59',gold='#db9d50';
    const panel=(x,y,w,h,z,col,emit=0)=>box(m,[x,y,-1.778-z/2],[w,h,z],col,emit);
    panel(0,.007,.394,.55,.009,recess);
    for(const s of [-1,1]){
      panel(s*.1,.177,.192,.204,.018,leaf);
      panel(s*.1,-.175,.192,.192,.015,'#4d4c4b');
      for(const y of [-.247,.255])panel(s*.171,y,.021,.022,.021,'#898276');
      panel(s*.256,.008,.18,.123,.017,'gun');
      panel(s*.263,.014,.108,.046,.021,recess);
      panel(s*.263,.014,.066,.013,.025,'#8b7966');
    }
    panel(0,.003,.389,.129,.02,'#696462');
    for(const x of [-.117,.021]){
      panel(x,.009,.099,.052,.025,recess);
      panel(x,.009,.076,.026,.029,'gun');
    }
    for(let n=0;n<3;n++){
      const x=.082+n*.035;
      quad(m,[x,-.022,-1.8],[x+.022,-.022,-1.8],[x+.061,.033,-1.8],[x+.039,.033,-1.8],n===0?'edge':gold,.1,[0,0,-1.76]);
    }
    // Small dark louvres below the dorsal cooling fins.
    panel(0,.288,.177,.036,.012,recess);
    for(let n=-3;n<=3;n++)panel(n*.021,.288,.009,.024,.016,'#988977');
    // Factory stencil on the upper lock leaf. Each stroke lies just
    // above the enamel so the code remains legible in oblique views.
    const letters={
      L:[[0,2,0,0],[0,0,2,0]],T:[[0,2,2,2],[1,2,1,0]],'-':[[0,1,2,1]],
      4:[[0,2,0,1],[0,1,2,1],[2,2,2,0]],1:[[1,2,1,0]],
      2:[[0,2,2,2],[2,2,2,1],[2,1,0,1],[0,1,0,0],[0,0,2,0]],7:[[0,2,2,2],[2,2,2,0]]
    };
    [...'LT-4127'].forEach((letter,i)=>{
      const p=(a,b)=>[.021+i*.023+a*.007,.173+b*.014,-1.7975];
      for(const [x,y,u,v] of letters[letter]){
        const a=p(x,y),b=p(u,v),n=x===u?[.0014,0,0]:[0,.0014,0];
        quad(m,sub(a,n),add(a,n),add(b,n),sub(b,n),'#d0c8ad',.11,[0,0,-1.78]);
      }
    });
    const row=(x,t)=>[x,.39+.12*t,-1.69+.37*t];
    const deck=lintelSkin(m,[row(-.135,.08),row(.135,.08),row(.135,.865),row(-.135,.865)],[0,1,0]);
    deck.plate(0,0,1,1,recess,.013);
    for(const x of [.038,.527]){
      deck.mark(x,.073,.431,.83,'#514f4c',.015);
      for(let i=0;i<7;i++)deck.mark(x+.037,.13+i*.105,.354,.061,'#1c2024',.017);
    }
  }
  function lintelRudder(m,side,points,stripe,hull){
    for(const face of [-1,1]){
      const corners=[points[0],points[3],points[2],points[1]].map(q=>add(q,[face*.0325,0,0]));
      const {plate,mark}=lintelSkin(m,corners,[face,0,0]);
      for(let i=0;i<3;i++){
        const u=.025+i*.321;
        for(const [v,h] of [[.132,.331],[.47,.166],[.648,.321]]){
          const band=v===.47;
          plate(u,v,.306,h,band?stripe:tint(hull,.86+.055*i),.006,!band);
          mark(u+.031,v+.031,.028,.016,'#444143');
        }
        if(i===1){
          mark(u+.075,.76,.156,.069,'gun');
          mark(u+.1,.775,.1,.03,'#a59880',.009);
        }
      }
    }
    // Split clamps seat each root in the nacelle. The piston runs beside
    // them rather than disappearing into the outer face of the fin.
    for(const [z,y] of [[-1.371,.361],[-1.13,.399],[-.93,.36]]){
      const x=side*.934;
      box(m,[x,y,z],[.14,.074,.103],'#49443f');
      box(m,[x+side*.053,y+.04,z],[.041,.019,.072],'#a59883');
      box(m,[x+side*.053,y+.051,z],[.019,.009,.028],'#554737');
    }
  }
  function lintelJacket(m,side,stripe){
    const x=.85*side,lead='#393637',trim='#837870',gold='#db9950';
    // Amber drive-status windows follow the slope of each aft cowling.
    const corner=(dx,t)=>[x+dx,.28+.08*t,-1.75+.32*t];
    const brow=lintelSkin(m,[corner(-.093,.021),corner(.093,.021),corner(.093,.28),corner(-.093,.28)],[0,1,0]);
    brow.plate(0,0,1,1,lead,.013);
    brow.mark(.101,.16,.798,.69,gold,.014,.32);
    brow.mark(.17,.241,.62,.49,'#ffb755',.016,1.05);
    brow.mark(.48,.145,.045,.725,trim,.018);
    // Slatted heat exchanger; its hinges overlap the ceramic shoulder
    // while leaving the central equipment bay and feed pipes accessible.
    for(const s of [-1,1]){
      const p=x+s*.129;
      tube(m,[p,.45,-1.14],[p,.401,-.72],.015,.014,lead,6);
      for(const [z,y] of [[-1.12,.451],[-.765,.414]])
        box(m,[p,y,z],[.042,.033,.028],trim);
    }
    for(const z of [-.43,.03,.50]){
      const y=.335-(z+.43)*.04;
      // The nose falls away beneath the foremost service lid.
      box(m,[x,y-.022,z],[.292,.026,.311],lead);
      box(m,[x,y+.018,z-.137],[.216,.015,.026],lead);
      box(m,[x,y+.026,z-.137],[.121,.009,.015],trim);
      box(m,[x-side*.094,y+.019,z],[.037,.013,.126],lead);
      for(const dz of [-.042,0,.042])
        box(m,[x-side*.094,y+.026,z+dz],[.022,.006,.023],trim);
      box(m,[x+side*.115,y+.029,z],[.038,.009,.054],lead);
      box(m,[x+side*.115,y+.034,z],[.021,.005,.029],gold);
    }
    // The wing-tip beacon and live weapon own their original seats.
    // Frame the aperture at the back of the wing, clear of the gun shoe.
    const edge=(u,v)=>[side*(.34+1.41*u),.035+.15*u-.12+.12*v,-1.30-.02*u];
    const grille=lintelSkin(m,[edge(.821,.12),edge(.992,.12),edge(.992,.88),edge(.821,.88)],[0,0,-1]);
    grille.plate(.01,.02,.98,.96,lead);
    for(let i=0;i<8;i++)grille.mark(.055+i*.114,.15,.053,.7,'#948274');
    const lamp=[side*1.6936,.193,-1.18528];
    box(m,lamp,[.078,.026,.103],'gun');
    for(const z of [-.044,.044])box(m,add(lamp,[0,.015,z]),[.069,.016,.013],trim);
    // Two retractable shoes are already in the keel. Add the tread,
    // hinge blocks, and a visible actuator running into the skid beam.
    const k=side*.41;
    box(m,[k,-.401,-.80],[.129,.011,.255],lead);
    for(let i=0;i<5;i++)box(m,[k,-.407,-.897+i*.049],[.113,.006,.029],trim);
    for(const z of [-.904,-.7]){
      box(m,[k,-.355,z],[.193,.067,.049],trim);
      tube(m,[k+side*.082,-.352,z],[k+side*.105,-.352,z],.024,.021,'gun',8);
    }
    tube(m,[k+side*.073,-.344,-.698],[k+side*.087,-.279,-.42],.018,.024,'edge',7);
    tube(m,[k+side*.083,-.299,-.512],[k+side*.089,-.258,-.297],.026,.032,stripe,7);
  }
  function lintelScanner(m,x){
    // The port and starboard booms each have a recessed acquisition lens.
    // The lip retains the former 2.13 m front datum in model coordinates.
    const y=.08,z=2.13;
    const ring=(k,r,d)=>[x+r*Math.cos(k*TAU/16),y+r*Math.sin(k*TAU/16),z+d];
    for(let k=0;k<16;k++){
      const side=[x,y,z-.034];
      for(const [r,t,a,b,c] of [[.083,.078,-.025,-.005,'gun'],[.078,.065,-.005,0,k%4?'steel':'#bf8652'],
        [.065,.054,0,-.003,'edge'],[.054,.049,-.003,-.013,'dark']]){
        quad(m,ring(k,r,a),ring(k+1,r,a),ring(k+1,t,b),ring(k,t,b),c,0,side);
      }
      tri(m,ring(k,.049,-.013),ring(k+1,.049,-.013),[x,y,z-.009],'#14222b',-.87,side);
    }
    cylinderZ(m,x,y,z-.014,z-.008,.019,.014,'#e8c17c',14,.65);
    for(const s of [-1,1])box(m,[x+s*.084,y,.5*(z+2.108)],[.012,.036,.016],'#584838');
  }
  function lintelRadome(m){
    // Horizontal shutter strips behind the central bumper. Each strip
    // returns into the end plate, so it stays seated in an oblique view.
    body(m,0,[[1.222,.178,.13,-.03],[1.249,.162,.112,-.03],[1.255,.155,.106,-.03]],'steel','gun');
    box(m,[0,-.034,1.255],[.235,.104,.009],'seam');
    for(let i=0;i<5;i++)box(m,[0,-.074+i*.020,1.261],[.21,.009,.01],i===2?'#b48853':'steel');
    for(const s of [-1,1]){
      for(const j of [-1,1])cylinderZ(m,s*.097,j*.08-.03,1.25,1.26,.008,.007,'edge',6);
      box(m,[s*.13,-.034,1.257],[.012,.041,.009],'#ffbd76',.86);
    }
  }
  function lintel(stripe='#ac623e'){
    const m=mesh(),hull='#c3c4b4',ceramic='#6b625a',copper='#ae7357';
    m.lintelHull=m.canvasDepth=m.canvasAssembly=m.canvasLitHull=true;
    lintelRadome(m);
    const stations=[[-1.78,.37,.30,.01],[-1.49,.49,.37,.04],[-1.1,.52,.42,.05],[-.53,.48,.40,.05],[.27,.48,.34,.02],[.70,.40,.26,0],[1.23,.19,.14,-.03]];
    body(m,0,stations,hull,'steel','dark');
    lintelPlating(m,0,stations,'#adaea7');
    lintelStern(m);
    body(m,0,[[-1.69,.23,.07,.32],[-1.32,.32,.13,.38],[-.72,.31,.12,.41],[-.29,.20,.06,.40]],'#aca797','gun','dark');
    cockpit(m,0,.35,.27,.83,'#14222b');box(m,[0,.53,-.95],[.28,.032,.42],'gun');
    for(let n=0;n<6;n++)box(m,[0,.552,-1.11+n*.058],[.25,.027,.018],n%3?'edge':ceramic);
    for(const side of [-1,1]){
      const x=side*.85,accent=mix(copper,stripe,.33);
      wing(m,side,1.75,-.94,.15,1,hull,stripe,-.15);
      const jacket=[[-1.75,.30,.31,-.03],[-1.43,.35,.38,-.02],[-1.12,.34,.40,-.02],[-.42,.31,.31,.015],[.53,.27,.26,.03],[1.08,.21,.18,.055],[1.83,.13,.11,.075],[2.108,.10,.095,.08]];
      lintelScanner(m,x);
      body(m,x,jacket,accent,mix(hull,'steel',.53),'gun');
      lintelPlating(m,x,jacket,accent);
      engine(m,x,-.02,-1.78,.285,'gun','ice');
      m.exhaust.at(-1).cuff=.285;
      // Feed pipes run from the pump housing to the back of the engine jacket.
      for(const y of [-.09,.045]){
        const pipeX=x+side*.315;
        tube(m,[pipeX,y,-1.42],[pipeX+side*.052,y,-1.20],.028,.031,copper,10);
        tube(m,[pipeX+side*.052,y,-1.20],[pipeX+side*.027,y,-.66],.031,.027,copper,10);
        tube(m,[pipeX+side*.027,y,-.66],[x+side*.25,y,-.38],.027,.023,'steel',10);
        for(const z of [-1.13,-.84])box(m,[pipeX+side*.039,y,z],[.076,.076,.036],'edge');
      }
      body(m,x,[[-1.39,.14,.05,.32],[-1.13,.20,.078,.373],[-.71,.19,.072,.35],[-.47,.12,.035,.31]],hull,ceramic);
      for(let j=0;j<6;j++)box(m,[x,.456-j*.009,-1.13+j*.073],[.25,.022,.029],j%2?'seam':'gun');
      for(const z of [-.43,.03,.50]){
        const y=.335-(z+.43)*.04;
        box(m,[x,y,z],[.30,.034,.32],hull);
        box(m,[x+side*.115,y+.021,z],[.031,.014,.21],stripe);
        for(const end of [-.105,.105])box(m,[x-side*.098,y+.023,z+end],[.026,.012,.028],'gun');
      }
      // A structural foot holds the outer gun over the swept wing spar.
      body(m,side*1.40,[[-1.20,.08,.06,.135],[-1.02,.15,.095,.143],[-.84,.14,.088,.14],[-.60,.07,.055,.13]],'steel',hull);
      const rudder=[[x,.2,-1.50],[x+side*.28,.88,-1.69],[x+side*.26,.83,-1.40],[x,.2,-.64]];
      fin(m,rudder,.065,hull,stripe);
      lintelRudder(m,side,rudder,stripe,hull);
      tube(m,[x-side*.23,.32,-1.21],[x+side*.121,.56,-1.45],.035,.029,'gun',10);
      tube(m,[x+side*.12,.56,-1.45],[x+side*.184,.68,-1.48],.019,.017,'edge',10);
      // The lower keel and docking shoe remain visible when the fighter banks.
      body(m,side*.41,[[-1.27,.11,.10,-.24],[-.99,.14,.13,-.27],[.40,.105,.12,-.23],[.90,.07,.08,-.16]],'gun',ceramic);
      box(m,[side*.41,-.382,-.80],[.14,.043,.29],'steel');
      lintelJacket(m,side,stripe);
      gun(m,x,.20,1.40);gun(m,side*1.40,.20,-.89);
    }
    return m;
  }
  function nozzleCuff(){
    const m=mesh(),point=(a,r,z)=>[Math.cos(a)*r,Math.sin(a)*r,z];
    for(let i=0;i<16;i++){
      const a=TAU*i/16,b=a+TAU/16-.026;
      const outer=[point(a,1.015,.20),point(b,1.015,.20),point(b+.035,.83,-.29),point(a+.035,.83,-.29)];
      const inner=[point(a,.93,.20),point(b,.93,.20),point(b+.035,.75,-.29),point(a+.035,.75,-.29)];
      quad(m,...outer,i%3?'#7e807b':'#a1927e',0,[0,0,0]);
      quad(m,...inner,'#3f444b');quad(m,outer[2],outer[3],inner[3],inner[2],'#ac9174');
      quad(m,outer[0],inner[0],inner[3],outer[3],'gun');
    }
    return m;
  }
  // The sealed holds have replaceable pressure bands. Keep their four
  // flat landing shoes at y = -.46 for the rams on the Quiet Landing bed.
  function glasswingHold(m,side,i,z,paint){
    const x=side*.57,inside=[x,-.03,z],rim='#ad9574';
    const rings=[[-.39,.22,.30],[-.36,.29,.37],[-.30,.34,.416],[-.27,.35,.43],
      [.27,.35,.43],[.30,.34,.416],[.36,.29,.37],[.39,.22,.30]];
    const circle=(at,w,h)=>Array.from({length:24},(_,j)=>{
      const a=TAU*j/24;
      const bend=v=>Math.sign(v)*Math.pow(Math.abs(v),.69);
      return [x+w*bend(Math.cos(a)),-.03+h*bend(Math.sin(a)),z+at];
    });
    const join=(a,b,col)=>{
      for(let j=0;j<a.length;j++){
        const k=(j+1)%a.length;
        quad(m,a[j],a[k],b[k],b[j],typeof col==='function'?col(j):col,0,inside);
      }
    };
    const rows=rings.map(r=>circle(...r));
    cap(m,rows[0],'gun',0,inside);cap(m,rows[7],'gun',0,inside);
    for(let j=1;j<rows.length;j++)join(rows[j-1],rows[j],j===4?
      k=>k>=14&&k<22?'steel':k===1||k===10?'gun':tint(paint,.86+((k+i*3)%5)*.035):
      ['','seam','gun','edge','','edge','gun','seam'][j]);
    for(const end of [-1,1]){
      const a=circle(end*.249,.35,.43),b=circle(end*.24,.361,.438),
        c=circle(end*.205,.361,.438),d=circle(end*.196,.35,.43);
      join(a,b,'gun');join(b,c,rim);join(c,d,'seam');
      box(m,[side*.918,.017,z+end*.222],[.045,.122,.063],'gun');
      box(m,[side*.943,.02,z+end*.222],[.008,.044,.049],'edge');
    }
    box(m,[x,-.439,z],[.32,.042,.38],'gun');
    box(m,[x,.42,z],[.32,.08,.51],'gun');
    for(let j=0;j<5;j++)box(m,[x,.464,z-.16+j*.08],[.25,.014,.038],'seam');
    // The lock has an inset circular plug and a pair of telltales.
    const plug=(a,b,r,t,col,e=0)=>tube(m,[side*a,.016,z],[side*b,.016,z],r,t,col,16,e);
    plug(.89,.922,.174,.16,'gun');plug(.922,.934,.152,.145,'edge');
    plug(.934,.938,.121,.121,'dark');plug(.938,.942,.097,.094,mix(paint,'steel',.45));
    box(m,[side*.944,.012,z],[.008,.029,.142],'seam');
    for(const end of [-1,1])box(m,[side*.948,.012,z+end*.042],[.004,.017,.032],end>0?'amber':'ice',.83);
    for(const y of [.209,.255]){
      const u=side*(y>.22?.859:.899);
      tube(m,[u,y,z-.248],[u,y,z+.248],.014,.014,y>.22?'gun':'edge',6);
    }
  }
  // The governor's decoy still wears the museum colours when Sumi takes
  // the helm. The enamel seals fit over the eight circular pressure plugs.
  function heronSeal(m,side,z){
    const black='#121e24',gold='#e5a547',brass='#886036',foil='#ffda80';
    const at=(x,y)=>[side*x,.016+y,z];
    tube(m,at(.934,0),at(.954,0),.164,.157,brass,32);
    tube(m,at(.954,0),at(.963,0),.155,.149,black,32);
    ring(m,.154,.009,.009,32,gold,'x',at(.964,0),0,TAU,.24);
    ring(m,.137,.003,.004,32,brass,'x',at(.965,0));
    // Folded wings, bill and trailing legs. Both birds face the bow.
    const point=([u,v])=>[side*.968,.016+.13*v,z+.13*u];
    const fold=(a,b,c,col)=>tri(m,point(a),point(b),point(c),col,.34,at(.93,0));
    fold([-.9,-.31],[.27,.06],[-.31,-.35],gold);
    fold([-.31,-.35],[.27,.06],[.03,-.31],foil);
    fold([.03,-.31],[.27,.06],[.56,-.08],gold);
    fold([.56,-.08],[.49,.04],[.92,-.06],foil);
    fold([.11,-.09],[.54,.53],[-.34,.18],brass);
    fold([.16,-.09],[-.6,.72],[-.2,.02],foil);
    fold([.16,-.09],[-.6,.72],[-.09,.52],gold);
    fold([.18,-.09],[-.09,.52],[.34,.21],brass);
    fold([.18,-.1],[.34,.21],[.4,.07],gold);
    fold([-.28,-.3],[-.64,-.57],[-.03,-.28],gold);
    fold([-.65,-.57],[.38,-.62],[-.3,-.49],foil);
  }
  function heronFittings(m){
    const frame='#302e30',trim='#c58943',metal='#746651',glint='#ffce72',warm='#ffad4d';
    const digits={'G':[7,4,5,5,7],'H':[5,5,7,5,5],'-':[0,0,7,0,0],
      0:[7,5,5,5,7],1:[2,6,2,2,7],2:[7,1,7,4,7],3:[7,1,7,1,7],4:[5,5,7,1,1],7:[7,1,2,2,2],8:[7,5,7,5,7]};
    for(const side of [-1,1]){
      // Running numbers sit on the lower curve of each container. Join
      // adjacent stencil pixels to keep the fine print cheap in Canvas.
      function stencil(text,x,y,z,size,ink,slope=0){
        const pt=(u,v)=>[side*(x+v*size*slope),y+v*size,z+side*u*size];
        for(let i=0;i<text.length;i++)digits[text[i]].forEach((row,j)=>{
          for(let a=0;a<3;a++)if(row&(4>>a)){
            const start=a;
            while(a<2&&(row&(2>>a)))a++;
            const l=4*i-2*text.length+start,h=l+a-start+1,t=2.5-j;
            quad(m,pt(l,t),pt(h,t),pt(h,t-1),pt(l,t-1),ink,.12,[0,y,z]);
          }
        });
      }
      for(let i=0;i<4;i++){
        const z=-1.73+i*.84,ivory=i%2,ink=ivory?frame:'#fff1ce';
        heronSeal(m,side,z);
        // The serial plate is tangent to the sloped lower flank.
        const plate=(x,y,u)=>[side*(x+.20*y),-.205+y,z+u];
        quad(m,plate(.918,-.042,-.166),plate(.918,-.042,.166),plate(.918,.042,.166),plate(.918,.042,-.166),ivory?'#baac8d':'#0d493e',0,[0,0,z]);
        stencil('GH-0'+(4-i),.922,-.205,z,.0104,ink,.20);
        for(const end of [-1,1]){
          const lock=z+end*.222;
          box(m,[side*.938,.016,lock],[.021,.089,.058],trim);
          box(m,[side*.951,.016,lock],[.009,.053,.034],frame);
          box(m,[side*.956,.016,lock],[.006,.012,.017],glint,.36);
          for(const y of [-.127,.142])box(m,[side*.929,y,lock],[.016,.017,.024],metal);
        }
        for(const y of [.197,.213]){
          const x=y>.2?.903:.908;
          cylinderZ(m,side*x,y,z-.20,z+.20,.006,.006,trim,6,.23);
        }
        if(i<3){
          const joint=z+.42;
          box(m,[side*.771,-.16,joint],[.093,.118,.094],frame);
          box(m,[side*.817,-.16,joint],[.014,.068,.048],warm,.88);
        }
      }
      // Match the bow stripe and segmented bumper to the two tapered
      // fuselage sections, including the change in height near the nose.
      const nose=(z,y,offset)=>{
        const t=(z-1.56)/.91;
        return [side*(.42-.2*t+offset),y+.06*t,z];
      };
      for(const [a,b] of [[1.27,1.55],[1.56,2.18],[2.22,2.43]]){
        for(const [y,h,col] of [[0,.15,frame],[.09,.014,trim],[-.097,.023,metal]]){
          const at=(z,v)=>z<1.56?[side*(.43+(1.56-z)*.046),v,z]:nose(z,v,.012);
          quad(m,at(a,y-h/2),at(b,y-h/2),at(b,y+h/2),at(a,y+h/2),col,.09,[0,0,1.6]);
        }
      }
      box(m,[side*.446,.025,1.4],[.071,.214,.49],frame);
      stencil('GH-7748',.485,.04,1.4,.013,'#f7e8bf');
      for(let j=0;j<6;j++)box(m,[side*.483,-.033,1.46-j*.029],[.008,.024,.014],metal);
      // Glazed wheelhouse, access walkway, conduits and lamp pedestals.
      box(m,[side*.647,.711,-2.01],[.035,.246,.735],frame);
      for(let j=0;j<4;j++){
        const z=-2.25+j*.16;
        box(m,[side*.668,.726,z],[.018,.15,.14],metal);
        box(m,[side*.682,.724,z],[.012,.121,.114],j===1?'#553920':'#e7a653',j===1?.14:.54);
        box(m,[side*.69,.764,z],[.005,.021,.10],glint,.8);
      }
      for(const y of [.577,.853])box(m,[side*.657,y,-2.01],[.079,.036,.787],metal);
      box(m,[side*.689,.856,-2.01],[.016,.009,.755],glint,.24);
      for(let j=0;j<6;j++){
        box(m,[side*.61,.551,-2.29+j*.107],[.06,.081,.066],frame);
        box(m,[side*.646,.553,-2.29+j*.107],[.014,.031,.035],trim);
      }
      box(m,[side*.608,.972,-2.30],[.138,.046,.154],frame);
      cylinderZ(m,side*.61,1.04,-2.37,-2.24,.061,.061,metal,12);
      cylinderZ(m,side*.61,1.04,-2.389,-2.37,.041,.052,glint,12,.68);
      box(m,[side*.668,1.04,-2.31],[.014,.056,.071],warm,.65);
      const mast=side<0?1.27:1.16;
      tube(m,[side*.389,.935,-2.22],[side*.389,mast,-2.22],.018,.006,'gun',7);
      tube(m,[side*.389,mast-.025,-2.22],[side*.389,mast,-2.22],.009,.008,trim,7);
      for(let j=0;j<7;j++){
        const z=-1.90+j*.462;
        box(m,[side*.32,.45,z],[.086,.08,.057],metal);
        box(m,[side*.363,.454,z],[.016,.036,.04],trim);
      }
    }
    box(m,[0,.97,-2.225],[.43,.072,.254],metal);
    for(let j=0;j<5;j++)box(m,[0,1.013,-2.316+j*.047],[.365,.016,.025],frame);
    m.runningLights=[-1,1].map(side=>({side,pos:[side*.61,1.04,-2.394]}));
  }
  function glasswing(stripe='#958373',heron=false){
    const m=mesh(),hull='#d2cbb6';
    body(m,0,[[-2.8,.42,.34,0],[-2.18,.59,.43,.01],[1.56,.42,.37,0],[2.47,.22,.24,.06]],hull,'steel','dark',true);
    for(const side of [-1,1]){
      for(let i=0;i<4;i++){
        glasswingHold(m,side,i,-1.73+i*.84,i%2?hull:stripe);
      }
      const rail=side*.276;
      cylinderZ(m,rail,.447,-2.17,1.18,.043,.034,'gun',10);
      for(let i=0;i<6;i++){
        const z=-1.85+i*.57;
        box(m,[rail,.405,z],[.125,.15,.064],'edge');
        box(m,[rail,.486,z],[.086,.013,.045],'amber',.65);
      }
      if(!heron)box(m,[side*.638,.718,-2.01],[.02,.17,.70],'seam');
      if(!heron)for(let j=0;j<4;j++)box(m,[side*.65,.735,-2.25+j*.16],[.014,.095,.114],j===1?'glass':'ice',j===1?0:.55);
      box(m,[side*.449,.61,-1.59],[.35,.053,.18],'edge');
      tube(m,[side*.49,.34,-1.29],[side*.49,.61,-1.58],.044,.037,'gun',9);
      engine(m,side*.38,-.04,-2.76,.26,'steel','amber');
      tube(m,[side*.43,.23,-1.81],[side*.50,.82,-2.17],.07,.06,'edge',7);
      gun(m,side*.55,.32,1.57);
    }
    box(m,[0,.70,-2.01],[1.27,.31,.76],'steel');cockpit(m,0,.80,-1.87,.88);
    box(m,[0,.91,-2.07],[1.36,.09,.69],hull);gun(m,0,.13,2.31);
    if(heron)heronFittings(m);
    else m.runningLights=[-1,1].map(side=>({side,pos:[side*.66,.92,-2.35]}));
    return m;
  }
  function capstan(stripe='#d89648') {
    const m=mesh(),hull='#ada996';
    // The tow forks carry load straight back to the engine beds. The elevated wheelhouse can see over the tow.
    body(m,0,[[-1.65,.54,.40,0],[-1.28,.66,.49,0],[.32,.61,.44,.02],[.77,.42,.27,0]],hull,'steel','gun');
    box(m,[0,.52,-.24],[.78,.36,.82],hull);cockpit(m,0,.64,-.06,.68);
    for(const side of [-1,1]){
      const x=side*.95;
      box(m,[side*.65,-.09,-.74],[.72,.29,.55],'steel');
      body(m,x,[[-1.91,.29,.32,-.08],[-1.38,.40,.35,-.06],[-.16,.30,.26,-.07],[.38,.20,.21,-.06]],stripe,'steel');
      engine(m,x,-.08,-1.94,.29,hull,'amber');
      box(m,[x,-.11,1.03],[.24,.31,1.83],hull);box(m,[x,-.10,1.97],[.41,.51,.28],'dark');
      for(let j=0;j<4;j++)box(m,[x,.054,.63+j*.29],[.25,.022,.105],stripe);
      tube(m,[side*.32,.35,.24],[x,.04,1.58],.065,.056,'gun',8);
      gun(m,x,.25,-.13);
    }
    tube(m,[-.48,.13,.51],[.48,.13,.51],.18,.18,'dark',12);
    for(let i=0;i<8;i++)ring(m,.20,.022,.035,14,'steel','x',[-.36+i*.1,.13,.51]);
    return m;
  }
  // The Sounder's hull and survey booms share an octagonal frame. Fit
  // individual pressings to the changing beam and camber at each station.
  function sounderPlates(m,x,frames,paint){
    const boom=x!==0,rnd=rng(141+x*100),iron='#383433',shell='#998c7c';
    const rows=frames.map(([z,w,h,y])=>section.map(([u,v])=>[x+w*u,y+h*v,z]));
    const inside=[x,0,0];
    cap(m,rows[0],iron,0,inside);cap(m,rows.at(-1),iron,0,inside);
    for(let i=1;i<rows.length;i++){
      const prev=rows[i-1],next=rows[i],count=Math.ceil((next[0][2]-prev[0][2])/(boom?.37:.34));
      for(let k=0;k<8;k++){
        const l=(k+1)%8,belt=k===2||k===6,roof=k===0,keel=k===4,slope=k===1||k===7;
        const across=!boom&&(roof||keel)?3:1;
        // Use a local reference for the normals on the two tapered ends.
        const center=[x,0,(prev[0][2]+next[0][2])/2];
        const at=(u,v)=>between(between(prev[k],prev[l],u),between(next[k],next[l],u),v);
        for(let j=0;j<count;j++)for(let h=0;h<across;h++){
          const base=(u,v)=>at((h+u)/across,(v+j)/count);
          const a=base(0,0),b=base(1,0),c=base(1,1),d=base(0,1);
          quad(m,a,b,c,d,'black',0,center);
          const n=unit(cross(sub(d,a),sub(b,a)));
          const p=(u,v,t)=>add(base(u,v),mul(n,t));
          const panel=(u0,v0,u1,v1,t,col,e=0)=>quad(m,p(u0,v0,t),p(u1,v0,t),p(u1,v1,t),p(u0,v1,t),col,e,center);
          const corners=[[.026,.023],[.974,.023],[.974,.977],[.026,.977]];
          const top=corners.map(([u,v])=>p(u,v,.012));
          const rim=corners.map(([u,v])=>p(.5+(u-.5)*1.037,.5+(v-.5)*1.034,.0001));
          const mid=p(.5,.5,.004);
          const yellow=boom||i===4||i===3&&j===0||i===2&&j===1;
          const metal=roof||slope?(yellow?paint:shell):belt?(boom?'#625345':'#50463e'):keel?'#3c4347':'#4b4744';
          wearQuad(m,...top,tint(metal,.86+.23*rnd()),center);
          for(let q=0;q<4;q++){
            const r=(q+1)%4;
            quad(m,rim[q],rim[r],top[r],top[q],q===1?'#aa967d':'#61564a',0,mid);
          }
          // Countersunk fasteners and occasional bare edges in the paint.
          for(const t of [.08,.86])panel(t,.058,t+.055,.112,.014,iron);
          if(rnd()<.42)panel(.035,.48,.046,.57+.31*rnd(),.014,'#b5a18a');
          if(!boom&&belt){
            const u=k===2?.72:.28;
            panel(u-.17,.05,u+.17,.95,.014,'black');
            for(let q=0;q<(j%2?2:3);q++){
              const v=.25+.19*q;
              panel(u-.05,v,u+.05,v+.117,.016,'#ffd595',.91);
            }
            panel(.46,.03,.491,.97,.014,'#241f1b');
          }
          // Slotted heat sinks in the dorsal spine and keel. Each vane
          // stands proud of the recess and follows the slope of the panel.
          if(!boom&&i===2&&((roof&&h===1&&j<7)||(keel&&h!==1&&j%3===1))){
            panel(.12,.07,.88,.93,.015,'black');
            for(let q=0;q<8;q++){
              const v=.119+.10*q;
              quad(m,p(.15,v,.016),p(.85,v,.016),p(.85,v+.05,.023),p(.15,v+.05,.023),'#514943',0,center);
            }
            panel(.49,.10,.512,.9,.025,'#977450');
          }
          if(slope&&(j===0||j===3||i===4)&&!boom){
            panel(.37,.25,.66,.72,.014,'#362e27');
            panel(.425,.29,.621,.68,.017,'#827368');
            tube(m,p(.52,.34,.018),p(.52,.63,.018),.011,.011,iron,4);
          }
        }
      }
    }
  }
  function sounderBridge(m){
    // Side panes pick up the warm instrument lights beneath the blue-black
    // visor. Each bow follows the same surface as the curved glazing.
    const rows=[[.59,.185,.072,.40],[.81,.27,.204,.421],[1.1,.285,.255,.419],
      [1.43,.252,.235,.402],[1.60,.178,.158,.38],[1.726,.093,.075,.33]];
    const point=curvedShell(m,0,rows,true,(i,k,n)=>
      k<3||k>=n-3?i%2?'#975526':'#714123':'#172630',true);
    for(const i of [1,2,3,4])for(let j=1;j<13;j++){
      const a=point(rows[i],j*Math.PI/14),b=point(rows[i],(j+1)*Math.PI/14);
      tube(m,a,b,.011,.011,j===3||j===10?'#bf986d':'#534b44',4);
    }
    for(const k of [1,3,11,13]){
      for(let i=1;i<rows.length;i++){
        const a=point(rows[i-1],Math.PI*k/14),b=point(rows[i],Math.PI*k/14);
        const c=point(point.section(i-1,.5),Math.PI*k/14);
        tube(m,a,c,.014,.014,'#494038',4);
        tube(m,c,b,.014,.014,'#494038',4);
      }
    }
    // Bow camera and paired landing lamps are set back into an armored
    // coaming below the centre hardpoint.
    slab(m,[[-.111,.457,1.692],[.111,.457,1.692],[.111,.329,1.942],[-.111,.329,1.942]],.052,'#615245','gun');
    box(m,[0,-.031,2.081],[.341,.32,.015],'#4e4239');
    box(m,[0,.051,2.088],[.293,.113,.014],'#211e1d');
    box(m,[0,.051,2.096],[.221,.079,.013],'#554a40');
    box(m,[0,.047,2.103],[.136,.038,.009],'black');
    box(m,[0,-.104,2.089],[.311,.105,.017],'black');
    for(const s of [-1,1]){
      box(m,[s*.076,-.104,2.1],[.123,.067,.018],'#947152');
      for(const n of [-1,1])box(m,[s*.076+n*.026,-.104,2.11],[.042,.042,.011],'#ffce82',.99);
      for(const y of [-.166,-.014,.108])cylinderZ(m,s*.15,y,2.086,2.097,.009,.008,'#b49b84',5);
    }
  }
  function sounderIntake(m,x){
    // The intake fan is recessed behind a double ring. Blades twist from
    // the spindle towards the casing to catch light as the ship banks.
    cylinderZ(m,x,0,.778,.786,.186,.185,'#171414',24);
    ring(m,.191,.026,.039,24,'#70523b','z',[x,0,.792],.017,TAU-.017);
    ring(m,.172,.008,.015,20,'#a98059','z',[x,0,.812],.017,TAU-.017);
    const at=(r,a,z)=>[x+r*Math.cos(a),r*Math.sin(a),z];
    for(let k=0;k<28;k++){
      const a=k*TAU/28;
      const root=at(.033,a,.806),tip=at(.166,a+.13,.805);
      quad(m,root,tip,at(.165,a+.267,.790),at(.033,a+.17,.79),'#695849');
      quad(m,root,at(.033,a-.06,.804),at(.166,a+.09,.804),tip,'#b1987d');
    }
    cylinderZ(m,x,0,.785,.815,.046,.041,'#65503e',12);
    cylinderZ(m,x,0,.814,.819,.031,.026,'#292625',10);
  }
  function sounderStern(m){
    // Aft service door between two stacks of louvres. The same copper
    // coolant runs return along the keel and into the forward heat sinks.
    box(m,[0,0,-2.222],[.519,.627,.025],'#191b1c');
    box(m,[0,.006,-2.238],[.449,.555,.023],'#685e55');
    for(let j=0;j<6;j++){
      const y=.189-.077*j;
      box(m,[0,y,-2.252],[.414,.061,.012],j%2?'#373737':'#454443');
    }
    for(const s of [-1,1]){
      box(m,[s*.246,0,-2.243],[.036,.625,.037],'#b07136');
      box(m,[s*.143,.316,-2.227],[.191,.043,.027],'#201f1b');
      box(m,[s*.143,.317,-2.244],[.141,.017,.011],'#ffc473',.78);
      box(m,[s*.427,0,-2.225],[.26,.348,.025],'#15181b');
      for(let j=0;j<8;j++)box(m,[s*.425,.145-.041*j,-2.245],[.211,.018,.027],'#59544f');
      const a=[s*.412,-.519,-1.66],b=[s*.412,-.486,.74];
      tube(m,a,b,.039,.039,'#775345',8);
      for(let j=0;j<8;j++){
        const t=.03+j*.129;
        tube(m,between(a,b,t),between(a,b,t+.021),.053,.053,j%3?'#373939':'#94734d',6);
      }
      tube(m,a,[s*.412,-.43,-1.9],.043,.026,'gun',6);
      tube(m,b,[s*.36,-.414,1.02],.041,.028,'gun',6);
      for(let j=0;j<3;j++){
        const z=-1.27+j*.79,y=-.526+j*.012;
        box(m,[s*.195,y,z],[.264,.041,.28],'#252529');
        box(m,[s*.195,y-.024,z],[.22,.015,.241],'#514b45');
        box(m,[s*.195,y-.034,z],[.143,.009,.039],j===2?'ice':'#93704d',j===2?.54:0);
      }
    }
  }
  function sounderTripod(m){
    // The forward lattice stays entirely in front of the reflector and
    // fastens to the feed. The rear pair converge on the bearing behind it.
    const foot=[-1.29,.373,.107],feed=[-1.55,1.14,-.61];
    const at=(t,s)=>add(between(foot,feed,t),[s*(.066-.040*t),0,0]);
    for(const s of [-1,1]){
      tube(m,at(0,s),at(1,s),.021,.014,'#bd9d79',5);
      tube(m,[-1.29+s*.125,.353,-1.19],[-1.55,1.14,-.945],.026,.016,'#675e53',6);
      for(const z of [.107,-1.19])box(m,[-1.29+s*.119,.372,z],[.102,.068,.099],'#665649');
    }
    for(let k=0;k<13;k++){
      const sign=k%2?-1:1;
      tube(m,at(k/13,sign),at((k+1)/13,-sign),.009,.009,'#93775c',4);
    }
    cylinderZ(m,-1.55,1.14,-.973,-.907,.092,.104,'gun',12);
    cylinderZ(m,-1.55,1.14,-.634,-.602,.06,.06,'#b8895d',8);
  }
  function sounder(stripe='#be8050') {
    const m=mesh(),hull='#a39784',paint=mix('#d48a36',stripe||'#b57742',.28);
    m.sounder=true;
    m.canvasAssembly=m.canvasDepth=m.canvasLitHull=true;
    sounderPlates(m,0,[[-2.22,.65,.40,0],[-1.76,.87,.52,0],[.86,.87,.48,0],[1.65,.66,.42,.03],[2.08,.32,.26,-.03]],paint);
    sounderBridge(m);sounderStern(m);
    // The port sponson carries the interferometer. Its folding mast spans the baseline to the starboard receiver.
    for(const side of [-1,1]){
      for(const z of [-1.28,.25])box(m,[side*.93,.01,z],[.79,.19,.27],'gun');
      sounderPlates(m,side*1.29,[[-1.93,.26,.28,-.02],[-1.46,.35,.32,0],[.42,.34,.30,0],[.78,.21,.22,0]],paint);
      sounderIntake(m,side*1.29);
      slab(m,[[side*.601,.464,.41],[side*.759,.312,.41],[side*.759,.308,.65],
        [side*.601,.46,.65]],.063,'#77634c','gun');
      engine(m,side*1.29,0,-1.99,.26,hull,'amber');gun(m,side*.68,.41,.53);
      // Each armored boom encloses an exposed return line and cooling fins.
      tube(m,[side*1.29,.345,-1.638],[side*1.29,.345,.38],.05,.05,'dark',12);
      for(let i=0;i<5;i++){
        const z=-1.61+i*.42;
        box(m,[side*.91,.025,z],[.16,.24,.075],'dark');
        box(m,[side*1.29,.329,z],[.41,.082,.075],i===3?'amber':'steel');
      }
      box(m,[side*1.634,-.01,-.744],[.042,.212,1.32],'#201e1b');
      for(let j=0;j<7;j++)box(m,[side*1.657,-.092+.027*j,-.743],[.015,.012,1.287],'#594b42');
      for(let i=0;i<10;i++){
        const z=-1.33+i*.13;
        box(m,[side*1.65,.003,z],[.058,.26,.036],'#393531');
        box(m,[side*1.676,.098,z],[.013,.025,.021],'#a68b71');
      }
      const x=side*.42;
      tube(m,[x,.55,-1.52],[x,.54,-.34],.075,.066,'#665a50',12);
      for(const z of [-1.37,-.56]){
        box(m,[x,.531,z],[.183,.071,.113],'#2b2826');
        ring(m,.086,.021,.07,12,'gun','z',[x,.545,z],-.46*Math.PI,1.46*Math.PI);
      }
      for(const z of [-1.46,-.8,-.48])cylinderZ(m,x,.545,z,z+.023,.079,.079,'#9c7953',8);
      cylinderZ(m,x,.54,-.35,-.238,.054,.027,'#443d38',8);
    }
    sounderTripod(m);
    // Six removable curved reflector panels surround a recessed feed. Narrow
    // gaps and the rear ribs expose the mounting spider behind the dish.
    const lip=[-1.55,1.14,-.76];
    const reflector=(radius,angle,back=0)=>[lip[0]+radius*Math.cos(angle),lip[1]+radius*Math.sin(angle),lip[2]-.14+.14*(radius/.47)**2-back];
    for(let panel=0;panel<6;panel++){
      const from=panel*TAU/6+.012,to=(panel+1)*TAU/6-.012;
      for(let section=0;section<5;section++){
        const a=from+(to-from)*section/5,b=from+(to-from)*(section+1)/5;
        for(const [inner,outer] of [[.08,.24],[.25,.45]]){
          const front=[reflector(inner,a),reflector(outer,a),reflector(outer,b),reflector(inner,b)];
          const back=front.map(([x,y,z])=>[x,y,z-.021]);
          quad(m,...front,section===0?'gun':mix('steel','edge',.24+.06*section));
          quad(m,back[3],back[2],back[1],back[0],'gun');
          // The radial and circumferential gaps expose the edges of the sandwich panels.
          for(const edge of [1,3,...(section===0?[0]:[]),...(section===4?[2]:[])]){
            const j=(edge+1)%4;
            quad(m,front[edge],back[edge],back[j],front[j],'steel');
          }
        }
      }
      const spine=(from+to)/2;
      for(const a of [from,spine]){
        tube(m,reflector(.068,a,-.007),reflector(.245,a,-.006),.007,.006,'#5c4738',4);
        tube(m,reflector(.245,a,-.006),reflector(.46,a,-.005),.006,.008,'#5c4738',4);
      }
      tube(m,reflector(.09,spine,.036),reflector(.24,spine,.04),.019,.017,'gun',7);
      tube(m,reflector(.24,spine,.04),reflector(.44,spine,.037),.017,.01,'edge',7);
    }
    ring(m,.47,.045,.068,36,'#ae865f','z',lip,.006,TAU-.006);
    cylinderZ(m,lip[0],lip[1],-.92,-.55,.073,.045,'dark',14);
    cylinderZ(m,lip[0],lip[1],-.56,-.53,.046,.034,'ice',14,.65);
    for(let i=0;i<4;i++){const a=TAU*i/4;tube(m,[-1.55,1.14,-.56],[-1.55+Math.cos(a)*.46,1.14+Math.sin(a)*.46,-.76],.022,.017,'steel',5)}
    box(m,[1.28,.41,.15],[.30,.18,.38],'#393533');
    box(m,[1.28,.51,.15],[.20,.025,.28],'ice',.7);
    for(const s of [-1,1]){
      box(m,[1.28+s*.115,.506,.15],[.041,.044,.34],'#836549');
      box(m,[1.28+s*.06,.432,.345],[.08,.031,.022],'#ffe1a2',.94);
    }
    for(let j=0;j<3;j++)box(m,[1.28,.527,.05+j*.1],[.221,.015,.016],'gun');
    gun(m,0,.41,1.78);return m;
  }
  // The upper and lower shoulders follow the actual octagonal section.
  // Each pressing has an inset lip, a removable plate and folded ends.
  function freightShoulder(m,x,y,z,w,h,d,side,color,sign) {
    const inside=[x,y,z+d*.5],slope=sign>0?.36:.39;
    const a=[x+side*w*.5,y+sign*slope*h*.5,0];
    const b=[x+side*w*(sign>0?.315:.295),y+sign*h*.5,0];
    const n=unit([side*(1-slope)*h,sign*Math.abs(a[0]-b[0])*2,0]);
    const at=(u,v,lift)=>add(between(a,b,u),[n[0]*lift,n[1]*lift,z+v]);
    const count=Math.max(2,Math.round((d-.12)/.25)),step=(d-.12)/count;
    for(let i=0;i<count;i++){
      const lo=.06+i*step,hi=lo+step;
      const rim=[at(.07,lo,.001),at(.93,lo,.001),at(.93,hi-.003,.001),at(.07,hi-.003,.001)];
      const lid=[at(.12,lo+.007,.008),at(.88,lo+.007,.008),at(.88,hi-.010,.008),at(.12,hi-.010,.008)];
      const center=at(.5,(lo+hi)/2,.003);
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        quad(m,rim[j],rim[k],lid[k],lid[j],j%2?'seam':'steel',0,center);
      }
      wearQuad(m,...lid,sign>0?mix(color,'edge',.11):tint(color,.68),inside);
      // Paired captive screws and a rolled grip at the service end.
      for(const u of [.22,.78]){
        const v=lo+.024;
        quad(m,at(u-.035,v,.009),at(u,v-.006,.009),at(u+.035,v,.009),at(u,v+.006,.009),'gun',0,inside);
      }
      if(!i||i===count-1){
        const v=hi-.032;
        quad(m,at(.29,v-.008,.008),at(.71,v-.008,.008),at(.71,v,.014),at(.29,v,.014),'edge',0,inside);
        quad(m,at(.29,v,.014),at(.71,v,.014),at(.71,v+.008,.008),at(.29,v+.008,.008),'gun',0,inside);
      }
    }
  }
  function freightContainer(m,x,y,z,w,h,d,side,color,mark,row) {
    // Cargo pods bolt into the side frames. The recessed doors face the service bay aft.
    const top=y+h*.5,outer=x+side*w*.5;
    body(m,x,[[z,w*.45,h*.46,y],[z+.034,w*.5,h*.5,y],[z+d-.034,w*.5,h*.5,y],[z+d,w*.45,h*.46,y]],color,tint(color,.86),'dark');
    for(const sign of [-1,1])freightShoulder(m,x,y,z,w,h,d,side,color,sign);
    for(const end of [z+.04,z+d-.04]){
      body(m,x,[[end-.016,w*.51,h*.52,y],[end+.016,w*.51,h*.52,y]],'steel','gun');
      box(m,[outer,y+.012,end],[.032,h*.35,.053],mark);
    }
    box(m,[x,top+.008,z+d*.48],[w*.57,.018,d*.63],'dark');
    for(let j=0;j<6;j++)box(m,[x,top+.022,z+d*(.22+j*.10)],[w*.51,.021,.019],mix(color,'edge',j%2?.36:.15));
    for(const sign of [-1,1]){
      const cx=x+sign*w*.157;
      box(m,[cx,y,z-.004],[w*.287,h*.68,.018],mix(color,'steel',.28));
      tube(m,[cx,y-h*.24,z-.018],[cx,y+h*.24,z-.018],.009,.009,'edge',5);
      box(m,[cx+sign*.034,y-.017,z-.023],[.079,.018,.013],mark);
    }
    // The strap stops short of the two reinforced corners. Keep the
    // stencil and the latch lamp proud of the new exterior skins.
    for(const u of [.065,.765]){
      const face=(v,t,lift)=>[outer+side*lift,y+h*t,z+d*(u+v*.17)];
      wearQuad(m,face(0,-.17,.003),face(1,-.17,.003),face(1,.155,.003),face(0,.155,.003),tint(color,.9),[x,y,z+d*.5]);
      for(const i of [0,1,2]){
        const v=.19+.29*i;
        quad(m,face(v,-.132,.003),face(v+.045,-.132,.009),face(v+.045,.125,.009),face(v,.125,.003),'steel',0,[x,y,z+d*.5]);
        quad(m,face(v+.045,-.132,.009),face(v+.11,-.132,.003),face(v+.11,.125,.003),face(v+.045,.125,.009),'gun',0,[x,y,z+d*.5]);
      }
    }
    box(m,[outer,y,z+d*.50],[.012,h*.30,d*.46],mark);
    for(let j=0;j<=row%3;j++)box(m,[outer+side*.009,y,z+d*(.38+j*.07)],[.009,h*.24,.014],'white');
    box(m,[outer+side*.012,y+.026,z+d*.78],[.020,.019,.032],'amber',.62);
  }
  // Slice the original plated keel instead of lofting a new hull for each
  // half. A patch and its corner chip must retain their original IDs.
  function sliceHull(source,bow,cut){
    const m=mesh(),sign=bow?1:-1;
    m.wearFaces=[];
    for(let i=0;i<source.p.length;i+=9){
      if(i===source.bridgeStart){i=source.bridgeEnd-9;continue}
      const z0=sign*(source.p[i+2]-cut),z1=sign*(source.p[i+5]-cut),z2=sign*(source.p[i+8]-cut);
      if(Math.max(z0,z1,z2)<0)continue;
      const tag=source.wearFaces?.[i/9];
      // Most faces belong entirely to one section. Keep their original
      // normals and avoid generating new geometry at the moment of impact.
      if(Math.min(z0,z1,z2)>=0){
        if(tag)m.wearFaces[m.p.length/9]=tag;
        for(let k=i;k<i+9;k++){m.p.push(source.p[k]);m.n.push(source.n[k]);m.c.push(source.c[k])}
        m.e.push(source.e[i/3],source.e[i/3+1],source.e[i/3+2]);
        continue;
      }
      const points=[];
      for(let j=0;j<3;j++){
        const a=i+j*3,b=i+(j+1)%3*3;
        const da=(source.p[a+2]-cut)*sign,db=(source.p[b+2]-cut)*sign;
        if(da>=0)points.push(source.p.slice(a,a+3));
        if(da*db<0)points.push(between(source.p.slice(a,a+3),source.p.slice(b,b+3),da/(da-db)));
      }
      if(points.length<3)continue;
      const start=m.p.length/9;
      cap(m,points,source.c.slice(i,i+3),source.e[i/3]);
      if(tag)for(let j=start;j<m.p.length/9;j++)m.wearFaces[j]=tag;
    }
    return m;
  }
  function splitTransport(source,bow,cut){
    const m=sliceHull(source,bow,cut),sign=bow?1:-1;
    m.podSeats=source.podSeats.filter(p=>sign*(p[2]-cut)>0);
    const face=cut-sign*.005;
    // Interpolate the same two stations as the unbroken hull.
    const width=.31-.01*(cut+.68)/1.58;
    cap(m,section.map(([x,y])=>[x*width,.14+y*.24,cut]),'gun',0,[0,.14,cut+sign]);
    for(const x of [-.14,.14]){
      box(m,[x,.14,face],[.13,.29,.024],'#65534a');
      cylinderZ(m,x,.18,face-.023,face+.023,.048,.048,'gun',12);
      cylinderZ(m,x,.18,face-.026,face+.026,.030,.030,'black',12);
    }
    return m;
  }
  function utilityTransport(bays,livery,part='complete',podPaint){
    const m=mesh(),paint=mix('#aaa89d',livery||'#796f52',.18),end=-.76-bays*1.22;
    const cab=part==='bridge';
    if(cab){cockpit(m,0,.43,1.60,.58,'glass',true);return m;}
    // Living quarters and bridge sit ahead of the overhead load frame. The
    // single main engine and its coolant circuit remain accessible aft.
    const aft=[[end,.34,.24,.10],[end+.40,.46,.32,.11],[-.68,.31,.24,.14]];
    const front=[[.90,.30,.24,.14],[1.32,.47,.39,.17],[1.74,.40,.34,.17],[2.12,.23,.19,.14]];
    body(m,0,[...aft,...front],paint,'steel','gun','beveled');
    m.bridgeStart=m.p.length;
    cockpit(m,0,.43,1.60,.58);
    m.bridgeEnd=m.p.length;
    engine(m,0,.09,end,.34,'steel','amber');
    m.podSeats=[];m.runningLights=[];
    for(const side of [-1,1]){
      const x=side*.57;
      for(let bay=0;bay<bays;bay++){
        const z=.74-1.22*(bay+1),d=1.13;
        const medical=bays===2&&bay===1,mark=medical?'#c4cfb9':'#d2b77e';
        if(part!=='empty')freightContainer(m,x,-.06,z,.61,.59,d,side,podPaint||(medical?'#7c4c43':'#9f5545'),mark,bay);
        m.podSeats.push([x,-.06,z+d/2]);
        for(const dz of [.09,d-.09]){
          const at=z+dz;
          box(m,[side*.39,.292,at],[.64,.07,.08],'steel');
          tube(m,[side*.16,-.12,at],[side*.75,-.365,at],.045,.035,'gun',10);
          tube(m,[side*.30,.32,at-.16],[side*.75,.24,at],.032,.025,'edge',8);
          box(m,[side*.78,.257,at],[.093,.081,.106],'orange');
        }
        const outer=x+side*.325;
        if(medical&&!podPaint&&part!=='empty'){
          box(m,[outer,-.045,z+.63],[.015,.13,.040],mark);
          box(m,[outer,-.045,z+.63],[.016,.044,.125],mark);
        }
        const light=[side*.77,.326,z+d-.09];
        m.runningLights.push({pos:light,side,color:side>0?'#8fd2af':'#e7a08e'});
      }
      const walkwayX=side*.46;
      // Pump housings and replaceable heat sinks occupy the service space
      // between the cargo bay and nozzle. Each tank meets its supply pipe.
      cylinderZ(m,side*.398,.13,end+.30,end+1.23,.134,.134,'steel',20);
      for(const z of [end+.40,end+.80,end+1.14])
        cylinderZ(m,side*.398,.13,z,z+.055,.148,.148,'gun',20);
      tube(m,[side*.398,.13,end+1.23],[side*.27,.34,end+1.32],.041,.029,'#97775b',10);
      for(let fin=0;fin<9;fin++){
        const z=end+.41+fin*.085;
        box(m,[side*.40,-.067,z],[.25,.114,.03],fin%3?'gun':'steel');
      }
      for(let z=end+.31;z<1.18;z+=.36)
        tube(m,[walkwayX,.29,z],[walkwayX,.405,z],.012,.012,'steel',6);
      tube(m,[walkwayX,.405,end+.31],[walkwayX,.405,1.18],.015,.015,'edge',8);
      for(let j=0;j<5;j++){
        const z=end+.44+j*.063;
        box(m,[side*.36,.33,z],[.23,.065,.032],'gun');
      }
      tube(m,[side*.27,.34,end+.24],[side*.27,.34,.81],.024,.024,'#97775b',10);
      box(m,[side*.402,.16,1.49],[.06,.30,.24],'gun');
      box(m,[side*.437,.156,1.49],[.015,.24,.18],paint);
      box(m,[side*.447,.157,1.55],[.012,.075,.019],'edge');
    }
    return m;
  }
  // Broadback. From bow to stern the freight office loads rust, blue,
  // sage and ivory cases on each sill (see art/contact-hauler.webp).
  // Use the same bevels and rail clearances on the software renderer.
  function broadbackCase(m,side,x,z,bay,compact){
    const color=['#d3c6a4','#597866','#527397','#ad4635'][bay];
    const mid=[x,.035,z],outer=x+side*.271;
    const ring=(depth,w,h,c)=>[[-w+c,h],[w-c,h],[w,h-c],[w,c-h],[w-c,-h],[c-w,-h],[-w,c-h],[-w,h-c]]
      .map(([u,v])=>[x+u,.035+v,z+depth]);
    const loops=[ring(-.273,.25,.18,.021),ring(-.246,.271,.207,.031),
                 ring(.246,.271,.207,.031),ring(.273,.25,.18,.021)];
    for(const [i,row] of loops.entries()){
      if(i===0||i===3)cap(m,row,'gun',0,mid);
      if(!i)continue;
      for(let k=0;k<8;k++){
        const a=(k+1)%8;
        const finish=i===2?(k===4?'gun':k%2?mix(color,'edge',.55):tint(color,.72)):'steel';
        quad(m,loops[i-1][k],row[k],row[a],loops[i-1][a],finish,0,mid);
      }
    }
    // Inset access leaves and four corner locks sit on the exposed flank.
    const face=(y,d,lift=0)=>[outer+side*lift,y+.035,z+d];
    for(const s of [-1,1]){
      const a=s*.004,b=s*.211;
      wearQuad(m,face(-.156,a,.003),face(-.156,b,.003),face(.156,b,.003),face(.156,a,.003),color,mid);
      const end=z+s*.224;
      box(m,[outer,.035,end],[.028,.35,.028],'gun');
      if(compact)continue;
      tube(m,face(-.168,s*.224,.016),face(.168,s*.224,.016),.008,.008,'edge',6);
      for(const v of [-1,1]){
        box(m,face(.134*v,s*.218,.016),[.031,.048,.062],'steel');
        box(m,face(.134*v,s*.218,.033),[.007,.019,.033],'#dda858');
        box(m,[x+v*.144,.252,end],[.091,.026,.053],'gun');
      }
      box(m,[x,.246,end],[.48,.014,.032],'edge');
    }
    // Lid is proud of the cast rim. No coplanar decals or projected lettering.
    wearQuad(m,[x-.217,.245,z-.193],[x+.217,.245,z-.193],[x+.217,.245,z+.193],[x-.217,.245,z+.193],mix(color,'white',.14),mid);
    if(compact)return;
    for(const d of [-.112,0,.112])box(m,[x,.249,z+d],[.402,.011,.013],mix('steel',color,.65));
    box(m,face(.085,.108,.008),[.012,.046,.124],'seam');
    for(let n=0;n<=bay;n++)box(m,face(.085,.149-n*.027,.016),[.006,.026,.01],'white');
    box(m,face(-.087,-.152,.01),[.016,.05,.068],'gun');
    box(m,face(-.087,-.152,.02),[.006,.014,.026],'amber',.57);
    // Scrapes run down from the locking shoe, in the local paint plane.
    const random=rng(414+bay*53+side);
    for(let i=0;i<18;i++){
      const d=random()*.386-.193,y=random()*.28-.14;
      const edge=random()*.035+.009;
      tri(m,face(y,d,.005),face(y-.008,d,.005),face(y+.005,d-Math.sign(d)*edge,.005),mix(color,i%3?'#713f2a':'edge',.55),0,mid);
    }
  }
  // The same office, spine, container clearances and motor spacing as
  // the full carrier. Drop locking pins and seats below deck-reading range.
  function convoyHauler(){
    return cached('convoy-hauler',()=>{
      const m=mesh();
      body(m,0,[[-1.98,.27,.19,0],[-1.76,.49,.23,0],[.91,.47,.21,0],[1.4,.32,.25,.03],[1.98,.19,.13,.02]],'steel','gun','dark');
      broadbackCab(m,true);
      for(const s of [-1,1]){
        box(m,[s*.73,-.205,-.09],[.46,.07,2.47],'gun');
        for(let i=0;i<4;i++)
          box(m,[s*.73,.035,-1.27+(i+.5)*.59],[.51,.42,.55],['#bfac84','#617253','#3a5d81','#a14b36'][i]);
        box(m,[s*.445,.06,-1.64],[.48,.48,.72],'steel');
        box(m,[s*.445,.065,-2.005],[.27,.25,.02],'#96ecff',.87);
        box(m,[s*.5,.35,-1.55],[.05,.4,.75],'#98a9a7');
      }
      return m;
    });
  }
  function broadbackSill(m,side,stripe,compact){
    const x=side*.73,rail=side*.955;
    box(m,[x,-.205,-.09],[.46,.069,2.47],'gun');
    cylinderZ(m,rail,-.225,-1.47,1.08,.039,.039,'edge',compact?6:12);
    for(let i=0;i<=4;i++){
      const z=-1.27+i*.59;
      box(m,[side*.59,-.197,z],[.81,.096,.07],'steel');
      box(m,[rail,-.209,z],[.116,.116,.079],i===4?'orange':'gun');
      if(compact)continue;
      tube(m,[side*.38,-.055,z],[rail,-.212,z],.022,.023,'edge',8);
      box(m,[side*1.016,-.204,z],[.012,.078,.032],stripe);
    }
    const light=[side*.98,-.2,-1.29];
    box(m,light,[.074,.036,.058],side>0?'green':'red',.7);
    (m.runningLights??=[]).push({pos:light,side});
    // End the return pipe in the drive yoke and the forward service tank.
    tube(m,[rail,-.225,-1.47],[side*.57,.075,-1.59],.04,.04,'gun',8);
    cylinderZ(m,side*.82,-.17,1.05,1.35,.092,.075,'steel',10);
    tube(m,[side*.82,-.17,1.24],[side*.23,.02,1.28],.068,.065,'gun',8);
    tube(m,[rail,-.225,1.08],[side*.82,-.17,1.15],.039,.039,'edge',8);
    if(compact)return;
    for(let i=0;i<4;i++){
      const z=-1.27+i*.59;
      cylinderZ(m,rail,-.225,z+.09,z+.34,.054,.054,i%2?'#be905a':'steel',10);
      for(const d of [.09,.34])cylinderZ(m,rail,-.225,z+d-.014,z+d+.014,.06,.06,'gun',10);
      cylinderZ(m,side*.822,-.25,z+.02,z+.57,.019,.019,'#ae7442',8);
    }
  }
  function broadbackCab(m,compact){
    // The cargo frame rides high. Give both pilots a view forward and out
    // past the first pair of cases. The sloping panes replace the roof here.
    const inside=[0,.21,1.37],ochre='#dba542',ivory='#daceb5';
    function pane(a,b,c,d){
      const at=(u,v)=>between(between(a,b,u),between(d,c,u),v);
      const outline=[a,b,c,d];
      const ring=t=>[[t,t],[1-t,t],[1-t,1-t],[t,1-t]].map(([u,v])=>at(u,v));
      const frame=ring(.068),seal=ring(.10);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        quad(m,outline[i],outline[j],frame[j],frame[i],i===0?'edge':ochre,0,inside);
        quad(m,frame[i],frame[j],seal[j],seal[i],'black',0,inside);
      }
      // A narrow instrument ledge and two banks of telltales seen
      // through smoked bridge glass. Lay them on the pane's own axes.
      const glass=(u,v)=>add(at(u,v),mul(unit(sub(at(u,v),inside)),.0018));
      const strip=(left,bottom,right,top,color,em=0)=>quad(m,glass(left,bottom),
        glass(right,bottom),glass(right,top),glass(left,top),color,em,inside);
      quad(m,...seal,'#253645',-1,inside);
      if(!compact){
        strip(.13,.55,.87,.85,'#453228');
        strip(.14,.55,.86,.58,'#edaf5e',.77);
        for(let k=0;k<3;k++){
          const x=.18+k*.224;
          strip(x,.59,x+.182,.74,'#181819');
          strip(x+.01,.603,x+.161,.669,k===2?'#9ebac3':'#ffa644',.84);
          strip(x+.01,.694,x+.06,.72,'#f6ac52',.71);
        }
        strip(.205,.19,.786,.22,'#ffd08a',.58);
      }
    }
    for(const s of [-1,1]){
      const a=[s*.19,.475,1.46],b=[s*.17,.26,1.87],c=[s*.32,.26,1.54];
      const d=[s*.35,.26,1.07],e=[s*.221,.477,1.07],f=[s*.29,.421,1.37];
      const edge=[0,.48,1.46],sill=[0,.265,1.88];
      pane(edge,a,b,sill);pane(a,f,c,b);
      wearQuad(m,e,f,c,d,ivory,inside);
      tri(m,e,a,f,ochre,0,inside);
      const toe=[s*.15,.124,1.975],nose=[0,.13,1.982];
      const floor=[s*.315,.078,1.52],rear=[s*.35,.042,1.07];
      wearQuad(m,sill,b,toe,nose,ochre,inside);
      wearQuad(m,b,c,floor,toe,ochre,inside);
      wearQuad(m,c,d,rear,floor,ivory,inside);
      quad(m,[0,.497,1.07],e,a,edge,ivory,0,inside);
      quad(m,[0,.323,.71],[s*.245,.24,.71],e,[0,.497,1.07],ivory,0,inside);
      tri(m,[s*.245,.24,.71],d,e,ivory,0,inside);
      quad(m,[0,.323,.71],[s*.245,.24,.71],[s*.29,.064,.71],[0,.064,.71],'steel',0,inside);
      quad(m,[s*.245,.24,.71],[s*.29,.064,.71],rear,d,'steel',0,inside);
      quad(m,rear,floor,toe,[0,.044,1.68],'gun',0,inside);
      tri(m,toe,nose,[0,.044,1.68],'gun',0,inside);
      if(compact)continue;
      tube(m,a,b,.011,.013,ochre,8);
      tube(m,b,c,.009,.013,'edge',8);
      tube(m,[s*.105,.476,1.21],[s*.105,.52,1.22],.024,.016,'steel',8);
      cylinderZ(m,s*.105,.524,1.13,1.28,.021,.017,'edge',8);
      box(m,[s*.203,.143,1.835],[.071,.044,.058],'gun');
      box(m,[s*.215,.143,1.867],[.035,.023,.009],'white',.84);
      for(let i=0;i<6;i++){
        const z=1.088+i*.027;
        box(m,[s*(.351-i*.0018),.149,z],[.012,.102,.016],'gun');
      }
    }
    tube(m,[0,.48,1.46],[0,.265,1.88],.012,.012,ochre,6);
    box(m,[0,.495,1.102],[.15,.041,.105],'gun');
    box(m,[0,.522,1.102],[.083,.021,.048],'amber',.48);
  }
  function broadbackSeats(m){
    // Keep fittings off the glass and the removable case lids. Project
    // onto the fixed shoulders, the spine and the two drive housings.
    m.turretPads=[null,null,[-.45,-1.57],[-.45,-1.57],[.45,-1.57]];
    for(const side of [-1,1]){
      const x=side*.45;
      box(m,[side*.365,.15,1.25],[.39,.145,.27],'gun');
      box(m,[x,.229,1.25],[.237,.035,.232],'steel');
      box(m,[x,.292,-1.57],[.25,.088,.25],'steel');
      box(m,[x,-.16,-1.57],[.25,.107,.25],'gun');
      gun(m,x,.1465,1.25);
    }
    box(m,[0,.221,.36],[.252,.06,.235],'steel');
    gun(m,0,.151,.36);
  }
  // The bridge has a three-light lookout along each upper chine. Derive
  // the sills from the same station offsets as the pressure hull.
  function kestrelBridge(m,stations,stripe){
    cockpit(m,0,.408,1.32,.445,'glass',true);
    for(const s of [-1,1]){
      const inside=[0,.2,1.3];
      const edge=([z,w,h,y],t)=>[s*(w*(1-.37*t)+.006),y+h*(.36+.64*t)+.006,z];
      for(const i of [1,2]){
        const p=(u,t)=>between(edge(stations[i],t),edge(stations[i+1],t),u);
        quad(m,p(0,.02),p(1,.02),p(1,.88),p(0,.88),'seam',0,inside);
        const panes=i===1?2:1;
        for(let k=0;k<panes;k++){
          const a=(k+.05)/panes,b=(k+.95)/panes;
          const pane=(u,t)=>add(p(u,t),[s*.004,.003,0]);
          quad(m,pane(a,.14),pane(b,.14),pane(b,.78),pane(a,.78),'#215069',.22,inside);
          quad(m,pane(a,.78),pane(b,.78),pane(b,.83),pane(a,.83),'ice',.58,inside);
        }
        tube(m,p(0,.91),p(1,.91),.012,.012,'edge',6);
        tube(m,p(0,0),p(1,0),.012,.012,stripe,6);
      }
      box(m,[s*.347,.194,1.282],[.019,.099,.382],'seam');
      for(let k=0;k<7;k++)box(m,[s*.36,.192,1.14+k*.047],[.016,.073,.019],'steel');
      box(m,[s*.352,.195,1.424],[.03,.021,.073],'amber',.9);
    }
  }
  // Kestrel family. Each insulated tank sits on two cradles cantilevered
  // from the keel. The lower feed line passes through the strap buckles.
  function kestrelTank(m,side,x,y,z,length,row,hull,stripe){
    const end=length-.06,mid=end/2,center=[x,y,z+mid];
    const point=(t,r,a)=>[x+side*r*Math.cos(a),y+r*Math.sin(a),z+t];
    const jacket=mix(hull,'white',.24),trim='#95826a',rubber='#202932';
    const rings=[[0,.134],[.019,.167],[.055,.211],[.096,.23],[.12,.235],
      [end-.12,.235],[end-.096,.23],[end-.055,.211],[end-.019,.167],[end,.134]];
    const circle=([t,r])=>Array.from({length:24},(_,i)=>point(t,r,i*TAU/24));
    const sections=rings.map(circle);
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i];
      const color=[rubber,trim,'gun','steel',jacket,jacket,jacket,'steel','gun',trim][i];
      for(let j=0;j<a.length;j++){
        const k=(j+1)%a.length;
        if(i===5&&(j===2||j===9))quad(m,a[j],a[k],b[k],b[j],stripe,0,center);
        else if(i===5)wearQuad(m,a[j],a[k],b[k],b[j],j>=12?tint(hull,.80):jacket,center);
        else quad(m,a[j],a[k],b[k],b[j],color,0,center);
      }
    }
    for(const [i,sign] of [[0,-1],[sections.length-1,1]]){
      cap(m,sections[i],'seam',0,center);
      const face=z+rings[i][0];
      cylinderZ(m,x,y,face,face+sign*.018,.096,.087,'steel',16);
    }
    for(const t of [.161,end-.161]){
      const at=z+t;
      box(m,[side*.504,y-.035,at],[.34,.165,.092],'steel');
      tube(m,[side*.32,y-.17,at],[x,y-.204,at],.042,.028,'gun',8);
      cylinderZ(m,x,y,at-.038,at+.038,.244,.244,rubber,24);
      cylinderZ(m,x,y,at-.024,at+.024,.249,.249,'steel',24);
      cylinderZ(m,x,y,at-.025,at-.016,.251,.251,trim,24);
      box(m,[x+side*.237,y-.025,at],[.042,.157,.085],'gun');
      box(m,[x+side*.259,y+.008,at],[.012,.053,.056],trim);
      for(const dy of [-.008,.025])tube(m,[x+side*.264,y+dy,at],[x+side*.272,y+dy,at],.008,.008,'edge',6);
    }
    for(const dy of [-.078,-.046]){
      const pipe=x+side*.249;
      cylinderZ(m,pipe,y+dy,z+.111,z+end-.111,.011,.011,dy<-.06?'#a56637':'edge',8);
      for(const t of [.111,end-.111])tube(m,[pipe,y+dy,z+t],[x+side*.19,y+dy,z+t],.015,.015,'gun',7);
    }
    // The bay index is readable from both loading platforms.
    box(m,[x+side*.231,y+.015,z+mid],[.019,.086,.187],'seam');
    for(let j=0;j<=row;j++)box(m,[x+side*.242,y+.017,z+mid+(j-row/2)*.044],[.008,.052,.022],'white',.12);
    box(m,[x,y+.238,z+mid],[.119,.034,.215],'gun');
    box(m,[x,y+.257,z+mid],[.096,.008,.166],stripe);
    for(const a of [-1,1])box(m,[x+a*.051,y+.253,z+mid],[.009,.017,.159],'edge');
  }
  // Eight detachable pressure cases. The exposed face is the short vertical
  // land between the two sloping shoulders, not the full height of the case.
  function pressureCase(m,s,x,y,z,row,paint,stripe,compact){
    const first=m.p.length/9;
    const mid=[x,y,z],face=(u,v,lift=0)=>[x+s*(.25+lift),y+v,z+u];
    const rand=rng(713*row+457*s+10003);
    const scuff=rng(4115+281*row+91*s);
    const band=mix(stripe,paint,.12),rim=mix(paint,'edge',.41);
    body(m,x,[[z-.26,.215,.17,y],[z-.232,.25,.20,y],[z+.232,.25,.20,y],[z+.26,.215,.17,y]],
      tint(paint,.78),'seam','black');
    const panel=(at,a,b,c,d,h,col,wear=false)=>{
      const points=[at(a,c,h),at(b,c,h),at(b,d,h),at(a,d,h)];
      if(wear)wearQuad(m,...points,col,mid);
      else quad(m,...points,col,0,mid);
    };
    // The shoulders follow body()'s octagonal section. Close all four
    // edges of each pressed skin down to the backing instead of floating
    // the panels above the casting.
    for(const up of [-1,1]){
      const start=up>0?.072:.078,inset=up>0?.0925:.1025;
      const normal=unit([s*(.20-start),up*inset,0]);
      const at=(u,v,lift=0)=>add(face(u,up*(start+(.20-start)*v),-inset*v),mul(normal,lift));
      if(row===2&&up>0)(m.pressureOutlets??=[]).push({pos:at(.135,.5,.011),normal,lamp:face(.057,.002,.022)});
      for(let i=0;i<3;i++){
        const a=-.199+i*.135,b=a+.128;
        const col=mix(paint,up>0?'edge':'gun',.06+rand()*.23);
        const edge=[[a,.065],[b,.065],[b,.936],[a,.936]];
        panel(at,a,b,.065,.936,.006,col,true);
        // Match the chips to this plate's wear record. A drip starts at a
        // catch and runs down the inclined skin, clear of the vent blades.
        const chip=m.wearFaces[m.p.length/9-1]|1;
        if(i!==((row+(up>0?0:1))%3)){
          for(const sign of [-1,1]){
            const u=sign>0?b-.027:a+.027,v=up>0?.80:.20;
            const length=.16+.34*scuff(),shift=(scuff()-.5)*.007;
            const start=m.p.length/9;
            tri(m,at(u-.004,v,.0066),at(u+.003,v,.0066),at(u+shift,v-up*length,.0066),mix(col,'#593321',.49),0,mid);
            tri(m,at(u+.002,v,.0067),at(u+.005,v,.0067),at(u+.004,v-up*length*.67,.0067),mix(col,'edge',.5),0,mid);
            for(let j=start;j<m.p.length/9;j++)m.wearFaces[j]=chip;
          }
        }
        if(!compact)for(let j=0;j<4;j++){
          const p=edge[j],q=edge[(j+1)%4];
          quad(m,at(...p),at(...q),at(...q,.006),at(...p,.006),j===2?rim:'gun',0,at((a+b)/2,.5,.003));
        }
        // Rolled channels, inspection stencil and a bank of inclined vanes.
        if(i===(row+(up>0?0:1))%3){
          panel(at,a+.017,b-.017,.23,.77,.007,'black');
          for(let j=0;j<5;j++){
            const v=.25+.099*j;
            quad(m,at(a+.019,v,.007),at(b-.019,v,.007),at(b-.019,v+.054,.010),at(a+.019,v+.054,.010),rim,0,mid);
          }
        }else if(!compact){
          panel(at,a+.009,a+.018,.11,.89,.007,rim);
          panel(at,b-.018,b-.009,.11,.89,.007,tint(col,.64));
          for(const u of [a+.027,b-.027])for(const v of [.17,.83]){
            panel(at,u-.004,u+.004,v-.025,v+.025,.007,'gun');
          }
          if(i===1)for(let j=0;j<3;j++)panel(at,a+.045,b-.038-.011*j,.39+j*.079,.42+j*.079,.007,'white');
        }
      }
      // A cast lip protects the gasket along each door edge.
      cylinderZ(m,x+s*.252,y+up*.071,z-.214,z+.214,.009,.009,up>0?'edge':'steel',compact?4:8);
    }
    for(const a of [-1,1]){
      const end=z+a*.221;
      body(m,x,[[end-.017,.259,.208,y],[end+.017,.259,.208,y]],'steel','gun');
      const col=mix(paint,'steel',a===1?.12:.24);
      panel(face,a*.004,a*.201,-.064,.061,.003,col,true);
      const chip=m.wearFaces[m.p.length/9-1]|1;
      panel(face,a*.01,a*.198,-.037,.033,.005,band);
      // The locking rod passes through both split shoes, with a brass
      // keeper, a steel handle and an engraved lifting arrow at each end.
      box(m,face(a*.214,0,.009),[.018,.125,.041],'dark');
      tube(m,face(a*.166,-.066,.011),face(a*.166,.067,.011),.006,.006,'edge',compact?4:7);
      for(const v of [-1,1]){
        box(m,face(a*.192,v*.048,.011),[.019,.031,.082],rim);
        panel(face,a*.175,a*.203,v*.039,v*.057,.0215,'#d49b52');
        const tab=(u,h)=>face(a*u,v*h,.022);
        tri(m,tab(.184,.041),tab(.197,.041),tab(.19,.055),'seam',0,mid);
        for(const u of [.159,.219]){
          panel(face,a*(u-.005),a*(u+.005),v*.043,v*.053,.021,'gun');
          if(!compact){
            const start=m.p.length/9;
            const lug=(offset,h,lift)=>face(a*(u+offset),v*(.048+h),lift);
            quad(m,lug(-.004,-.004,.0212),lug(.004,-.004,.0212),lug(.003,.003,.0218),lug(-.003,.003,.0218),'edge',0,mid);
            m.wearFaces[start]=chip;
          }
        }
      }
      box(m,face(a*.163,-.012,.012),[.014,.012,.047],'steel');
      if(!compact){
        for(let j=0;j<9;j++){
          const u=a*(.02+rand()*.11),v=(rand()-.5)*.118;
          if(Math.abs(v)<.03)continue;
          const start=m.p.length/9;
          tri(m,face(u,v,.006),face(u+a*.003,v+.004,.006),face(u+a*(.008+rand()*.025),v+.002,.006),
            j%3?'#755341':'edge',0,mid);
          m.wearFaces[start]=chip;
        }
      }
    }
    // Rows are numbered from the bow. Keep the stencil legible against
    // the operator's paint even on a replacement door.
    panel(face,-.132,-.017,-.026,.023,.006,'seam');
    for(let k=0;k<4-row;k++)panel(face,-.12+.025*k,-.106+.025*k,-.018,.015,.007,'white');
    box(m,face(.081,.002,.009),[.015,.047,.099],'seam');
    box(m,face(.057,.002,.017),[.010,.023,.028],'amber',.76);
    if(!compact)for(let j=0;j<3;j++)panel(face,.086,.12-.007*j,-.011+j*.01,-.007+j*.01,.017,'edge');
    // A raised, ribbed loading hatch between the tiedown bands.
    const lid=(u,v,lift)=>[x+v,y+.2+lift,z+u];
    box(m,lid(0,0,.0005),[.302,.003,.402],'gun');
    panel(lid,-.20,.20,-.15,.15,.0025,mix(paint,'steel',.25),true);
    for(const u of [-.18,-.09,0,.09,.18])box(m,lid(u,0,.011),[.285,.021,.024],rim);
    const cases=m.caseFaces??=[];
    cases.length=m.p.length/9;
    cases.fill(true,first);
  }
  // All 24 ports use the hull's local coordinates, including the rake
  // across the nose. Glass carries the reflective material flag so the
  // hull plating and its bolt map stop at the seal.
  function pressureWindow(m,at,inside,ordinal,compact){
    const rect=(u,v,w,h,d,c,e=0)=>quad(m,at(u,v,d),at(w,v,d),at(w,h,d),at(u,h,d),c,e,inside);
    const corners=(t,d)=>[[t,t],[1-t,t],[1-t,1-t],[t,1-t]].map(([u,v])=>at(u,v,d));
    const bevel=(a,b,c,d)=>{
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        quad(m,a[i],a[j],b[j],b[i],i===0?c:d,0,inside);
      }
    };
    const rim=corners(.055,.012),seal=corners(.11,.007);
    if(!compact)bevel(corners(0,.003),rim,'steel','#80745b');
    bevel(compact?corners(0,.009):rim,seal,'edge','black');
    quad(m,...seal,ordinal%4===1?'#42687b':'#275065',-1.25,inside);
    // Cab lights sit just above the sill, with the occasional warm
    // instrument lamp visible past the cold strip along the lower edge.
    rect(.14,.126,.86,.163,.008,'#81afa9',.35);
    rect(.14,.824,.86,.883,.008,'#193344',-1);
    if(ordinal%3){
      rect(.175,.176,.46,.246,.008,'#152430');
      rect(.205,.197,.34,.224,.0088,ordinal%3===1?'#8ac8cb':'#ffc888',.58);
      if(!compact)rect(.375,.197,.42,.224,.0088,'#9fc49b',.47);
    }
  }
  function pressureBridge(m,bridge,hull,stripe,compact){
    // The wheelhouse and observation deck wrap the two forward chines.
    // Interpolate between the same rings as the shell so the mullions
    // retain their rake on the narrowing bow.
    const inside=[0,.17,1.37];
    for(const s of [-1,1]){
      // Seat the two deck fittings on the roof, clear of the glazing.
      box(m,[s*.153,.466,1.23],[.127,.063,.18],'gun');
      box(m,[s*.153,.502,1.23],[.213,.013,.192],'steel');
      const point=([z,w,h,y],v,lift)=>[s*(w*(1-.37*v)+lift),y+h*(.36+.64*v)+lift,z];
      for(const i of [1,2]){
        const at=(u,v,k)=>between(point(bridge[i],v,k),point(bridge[i+1],v,k),u);
        const patch=(u,v,w,h,k,c,em=0)=>quad(m,at(u,v,k),at(w,v,k),at(w,h,k),at(u,h,k),c,em,inside);
        patch(.012,.11,.988,.89,.003,'seam');
        const count=i===1?6:4;
        for(let k=0;k<count;k++){
          const pane=(u,v,d)=>at((k+.06+.88*u)/count,.15+.7*v,d);
          pressureWindow(m,pane,inside,k+6*(i-1),compact);
          if(!compact){
            patch((k+.94)/count,.13,(k+1.02)/count,.87,.006,'gun');
            for(const v of [.19,.78])patch((k+.95)/count,v,(k+1.01)/count,v+.032,.007,'edge');
          }
        }
        for(const v of [.1,.9])tube(m,at(0,v,.005),at(1,v,.005),.008,.008,v>.5?'edge':'gun',6);
      }
      // Two joined return lines bring coolant from the sill into the
      // forward pump. The larger pipe terminates inside the drive casing.
      tube(m,[s*.732,-.195,-1.33],[s*.53,-.105,-1.58],.035,.039,'gun',8);
      tube(m,[s*.732,-.195,1.08],[s*.36,-.084,1.29],.035,.041,'steel',8);
      box(m,[s*.337,-.073,1.279],[.17,.10,.21],'gun');
      for(let j=0;j<4;j++)box(m,[s*.423,-.073,1.212+.043*j],[.017,.068,.018],j===0?stripe:'edge');
      box(m,[s*.54,.163,-1.56],[.22,.15,.29],mix(hull,'gun',.52));
      cylinderZ(m,s*.639,.14,-1.84,-1.38,.046,.046,'steel',10);
      for(const z of [-1.805,-1.71,-1.50,-1.414])cylinderZ(m,s*.639,.14,z-.018,z+.018,.053,.053,z===-1.71?stripe:'gun',8);
    }
  }
  function pressureBow(m,bridge,hull,stripe,compact){
    // The last side panes end on this same trapezoid. The lower hull
    // projects slightly below the visor.
    const [z,w,h,y]=bridge.at(-1),inside=[0,y,z-.12];
    const face=(u,v,k)=>[w*u*(1-.37*v),y+h*(.36+.64*v),z+k];
    const pane=(u0,u1,v0,v1,k,c,e=0)=>quad(m,face(u0,v0,k),face(u1,v0,k),face(u1,v1,k),face(u0,v1,k),c,e,inside);
    pane(-1,1,.012,.96,.002,'seam');
    for(let i=0;i<4;i++){
      const a=-.98+i*.5;
      pressureWindow(m,(u,v,d)=>face(a+.46*u,.095+.78*v,d),inside,i,compact);
      tube(m,face(a-.02,.05,.006),face(a-.02,.91,.006),.008,.006,'steel',5);
    }
    for(const v of [.04,.93])tube(m,face(-1,v,.006),face(1,v,.006),.009,.01,v>.5?'edge':'gun',7);
    // A recessed access cover between the two raised rails on the rake.
    // Keep the aft edge ahead of the hardpoints and follow the roof slope.
    const roof=(u,v,d)=>add(between(...bridge.slice(-2).map(([z,w,h,y])=>[u*w*.63,y+h,z]),v),[0,d,d*.395]);
    const plate=(a,b,c,d,h,col)=>quad(m,roof(a,c,h),roof(b,c,h),roof(b,d,h),roof(a,d,h),col,0,inside);
    plate(-.68,.68,.14,.75,.002,'seam');
    plate(-.65,.65,.162,.72,.004,mix(hull,'edge',.26));
    plate(-.46,.46,.28,.53,.006,'gun');
    for(let j=0;j<5;j++){
      const v=.30+.044*j;
      quad(m,roof(-.435,v,.006),roof(.435,v,.006),roof(.435,v+.03,.013),roof(-.435,v+.03,.013),'steel',0,inside);
    }
    for(const s of [-1,1]){
      tube(m,roof(s*.83,.09,.004),roof(s*.83,.93,.004),.009,.006,'#ba9459',compact?4:7);
      if(compact)continue;
      for(const v of [.21,.62]){
        const x=s*.565;
        plate(x-.045,x+.045,v-.022,v+.022,.006,'dark');
        tube(m,roof(x,v,.006),roof(x,v,.012),.006,.005,'edge',6);
      }
      plate(s*.1,s*.38,.59,.64,.006,stripe);
    }
    box(m,[0,.158,1.925],[.39,.058,.033],'gun');
    box(m,[0,.157,1.942],[.302,.018,.006],stripe);
    // The split deflector clears the chin and carries the approach lamps.
    box(m,[0,0,1.97],[.236,.082,.012],'seam');
    for(const s of [-1,1]){
      const nose=[s*.146,0,1.969];
      box(m,nose,[.075,.081,.014],'gun');
      box(m,[s*.15,.012,1.978],[.047,.022,.004],'#ffe4ae',1);
      for(let j=0;j<3;j++)box(m,[s*(.034+j*.032),0,1.978],[.016,.066,.004],'steel');
      const lip=[s*.182,.143,1.833];
      box(m,lip,[.049,.037,.20],mix(stripe,hull,.36));
    }
  }
  function pressureSpine(m,hull,stripe,compact){
    // Return pipes disappear under the forward coaming and split to the
    // two drives at the stern. Three coolers share the same trunk.
    box(m,[0,.224,-.405],[.43,.063,2.43],'gun');
    for(const s of [-1,1]){
      cylinderZ(m,s*.204,.278,-1.53,.829,.029,.029,'#a97551',compact?6:10);
      tube(m,[s*.204,.278,-1.52],[s*.33,.275,-1.625],.03,.036,'steel',7);
      for(const at of [-1.47,-.87,-.28,.30,.68])
        box(m,[s*.204,.28,at],[.084,.089,.048],'steel');
    }
    for(const [i,at] of [-1.142,-.565,.025].entries()){
      const shell=mix(hull,'gun',.14+i*.07);
      body(m,0,[[at-.221,.13,.053,.289],[at-.17,.184,.082,.301],
        [at+.168,.184,.082,.301],[at+.222,.136,.049,.289]],shell,'steel');
      for(const s of [-1,1]){
        const z=at+s*.157;
        box(m,[0,.385,z],[.25,.02,.025],'edge');
        tube(m,[s*.172,.311,at],[s*.209,.273,at],.036,.036,'dark',6);
      }
      box(m,[0,.385,at],[.207,.008,.26],'seam');
      if(i===0){
        // A telescoping mast set into a ring of insulators.
        const rod=(a,b,r,q,c)=>tube(m,[0,a,at],[0,b,at],r,q,c,compact?6:12);
        rod(.37,.435,.092,.078,'steel');rod(.432,.487,.061,.05,'dark');
        rod(.48,.612,.034,.026,'edge');rod(.604,.65,.018,.013,'gun');
        m.rendezvousLamp=[0,.66,at];
        tube(m,[0,.65,at],m.rendezvousLamp,.019,.016,'#d5edf0',8,.28);
        if(!compact){
          rod(.45,.465,.066,.064,stripe);
          rod(.544,.559,.037,.037,'steel');
          for(const s of [-1,1]){
            tube(m,[0,.53,at],[s*.083,.601,at],.008,.005,'gun',5);
            box(m,[s*.084,.584,at],[.018,.087,.046],'steel');
          }
        }
      }else{
        for(let j=0;j<8;j++){
          const z=at-.117+j*.031;
          const points=[[-.092,.388,z],[.092,.388,z],[.092,.406,z+.021],[-.092,.406,z+.021]];
          if(compact)quad(m,...points,shell,0,[0,.3,at]);
          else slab(m,points,.008,j%3?shell:'edge','gun',true);
        }
      }
      for(const s of [-1,1]){
        box(m,[s*.184,.307,at-.076],[.009,.044,.098],'seam');
        box(m,[s*.19,.307,at-.076],[.005,.013,.073],i===2?'#85dddc':'#f8c27f',.65);
      }
    }
    // Ring hatch and dog catches in the open bay under the bridge.
    const hatch=(a,b,r,c)=>tube(m,[0,a,.508],[0,b,.508],r,r,c,compact?10:20);
    hatch(.251,.279,.155,'dark');hatch(.277,.308,.139,'edge');
    hatch(.306,.312,.115,'seam');hatch(.311,.32,.101,hull);
    box(m,[0,.326,.508],[.106,.015,.021],'gun');
    for(const s of [-1,1])box(m,[s*.045,.333,.508],[.018,.018,.057],stripe);
  }
  function pressureDrives(m,hull,stripe,compact,damaged){
    // Keep the carrier bulkhead forward of the throat. Jet light comes
    // from actual power, so an isolated port drive can go completely dark.
    box(m,[0,.002,-1.859],[.281,.316,.037],'gun');
    cylinderZ(m,0,0,-1.901,-1.874,.128,.139,'steel',compact?10:20);
    cylinderZ(m,0,0,-1.912,-1.90,.102,.108,'dark',compact?10:20);
    cylinderZ(m,0,0,-1.914,-1.91,.078,.078,'gun',compact?10:20);
    box(m,[0,0,-1.916],[.011,.16,.008],'seam');
    for(const s of [-1,1]){
      const x=s*.3822;
      const hood=[[-1.853,.208,.204,.069],[-1.774,.237,.231,.074],[-1.66,.25,.24,.08],
       [-1.22,.21,.18,.08],[-.86,.14,.095,.09]];
      body(m,x,hood,hull,'gun');
      engine(m,x,.065,-1.98,.203,hull,'amber',true);
      Object.assign(m.exhaust.at(-1),{cuff:.203,throat:-1.98+.203*.02});
      // Louvered covers and a copper return hug
      // each sloping nacelle. Match the actual height of the shell.
      const top=z=>.32-.06*(z+1.66)/.44;
      const corner=(t,z,lift)=>[x+t,top(z)+lift,z];
      for(const side of [-1,1]){
        const a=side*.125;
        tube(m,corner(a,-1.68,-.015),corner(a,-1.25,.003),.014,.012,'#a7754b',compact?5:8);
        for(const z of [-1.6,-1.34])box(m,corner(a,z,.002),[.043,.036,.029],'gun');
      }
      const face=(z,d,h,c)=>slab(m,[corner(-.099,z,h),corner(.099,z,h),
       corner(.099,z+d,h),corner(-.099,z+d,h)],h+.004,c,'gun');
      const broken=damaged&&s<0;
      if(s<0)m.driveCover=corner(-.032,-1.516,.017);
      face(-1.65,.377,.006,broken?'#120f10':'dark');
      for(let j=0;j<7;j++){
        if(broken&&j>=1&&j<=4)continue;
        face(-1.638+.052*j,.037,.017,j===5?stripe:mix(hull,'gun',.33));
      }
      if(broken){
        // The back edge of one shutter still grips its hinge. Its torn
        // forward edge peels back above the three missing center leaves.
        const lip=[corner(-.098,-1.59,.017),corner(.097,-1.59,.017),
          corner(.089,-1.573,.062),corner(-.081,-1.578,.104)];
        slab(m,lip,.012,'#a39278','#423328');
        for(const t of [-1,1]){
          const points=Array.from({length:8},(_,k)=>corner(t*(.072+.017*Math.cos(k*4+t)),-1.566+k*.022,.011));
          for(let k=1;k<points.length;k++){
            const a=points[k-1],b=points[k],rim=p=>add(p,[t*.027,.019,0]);
            quad(m,a,b,rim(b),rim(a),k%3?'#44312b':'#624a39',0,[x,.18,-1.50]);
          }
        }
      }
      const latch=[s*.167,.082,-1.895];
      box(m,latch,[.054,.137,.094],'steel');
      box(m,[s*.167,.091,-1.943],[.033,.091,.008],'seam');
      for(const y of [.067,.091,.115])box(m,[s*.167,y,-1.949],[.021,.01,.006],'amber',.7);
      if(compact)continue;
      for(const z of [-1.774,-1.685]){
        const t=(z+1.774)/.114;
        const w=.237+.013*t,h=.231+.009*t,y=.074+.006*t;
        const arc=[[.98,-.29],[1,.36],[.63,1],[-.63,1],[-1,.36]];
        const pt=([a,b])=>[x+w*a,y+h*b,z];
        for(let i=1;i<arc.length;i++)tube(m,pt(arc[i-1]),pt(arc[i]),.013,.013,'edge',6);
      }
    }
  }
  // Cleveland Bay. Six insulated drums on an underslung feed manifold.
  // Loft each jacket, strap and rolled end as a single watertight profile.
  // A forward-looking cab with a second row of low observation windows.
  // The glass follows the same cross sections as the hull. The two roof
  // lookouts share its sloping front deck and meet at a central spar.
  function bayBridge(m,stations,hull,stripe,compact){
    const cabin=[0,.21,1.37];
    for(const s of [-1,1]){
      const point=([z,w,h,y],v,d)=>[s*(w*(1-.37*v)+d),y+h*(.36+.64*v)+d,z];
      for(const i of [1,2]){
        const edge=(u,v,d)=>between(point(stations[i],v,d),point(stations[i+1],v,d),u);
        const n=i===1?3:2;
        quad(m,edge(0,0,.002),edge(1,0,.002),edge(1,1,.002),edge(0,1,.002),'seam',0,cabin);
        for(let j=0;j<n;j++){
          const at=(u,v,d)=>edge((j+.025+.95*u)/n,.08+.84*v,d);
          pressureWindow(m,at,cabin,j+3*(i-1),compact);
        }
        for(const v of [.04,.96])tube(m,edge(0,v,.009),edge(1,v,.009),.014,.014,v>.5?hull:stripe,compact?5:8);
      }
      const top=([z,w,h,y],u,d)=>[s*w*.63*u,y+h+d,z];
      const roof=(u,v,d)=>between(top(stations[3],u,d),top(stations[2],u,d),v);
      pressureWindow(m,(u,v,d)=>roof(.045+.899*u,.18+.76*v,d),cabin,2,compact);
      tube(m,roof(.98,0,.005),roof(.98,1,.005),.014,.018,'steel',6);
      // Intake on the flat side below the crew windows. End before
      // the forward break in the hull so the louvres don't overhang.
      const side=(u,v,d)=>[s*(.35-.01*u+d),.128+.137*v,1.04+.51*u];
      quad(m,side(.1,0,.003),side(.88,0,.003),side(.88,1,.003),side(.1,1,.003),'seam',0,cabin);
      for(let j=0;j<7;j++){
        const u=.16+j*.084;
        quad(m,side(u,.1,.01),side(u+.055,.1,.005),side(u+.085,.9,.005),side(u+.03,.9,.01),'steel',0,cabin);
      }
      box(m,[s*.346,.186,1.443],[.021,.067,.044],'gun');
      box(m,[s*.358,.186,1.443],[.006,.042,.025],'amber',.64);
      box(m,[s*.08,.211,1.936],[.123,.057,.022],'seam');
      box(m,[s*.08,.212,1.95],[.089,.026,.012],'ice',.74);
      if(!compact)for(const y of [.189,.231])box(m,[s*.08,y,1.948],[.125,.006,.008],'edge');
    }
    tube(m,[0,.443,1.55],[0,.292,1.93],.014,.01,'gun',8);
    // Removable manifold covers on the cargo spine leave the aft
    // centreline of the hull available to the dorsal mount.
    for(let j=0;j<4;j++){
      const z=-.61+.32*j,y=.23-.02*(z+1.76)/2.67;
      box(m,[0,y+.009,z],[.382,.027,.296],'dark');
      box(m,[0,y+.025,z],[.347,.018,.255],j%2?hull:mix('steel',hull,.52));
      box(m,[0,y+.035,z],[.14,.009,.041],'gun');
      if(!compact)for(const s of [-1,1])for(const k of [-1,1])
        box(m,[s*.144,y+.038,z+k*.095],[.028,.013,.029],'edge');
    }
  }
  function bayDrum(m,s,x,y,z,length,row,hull,stripe,compact){
    const last=length-.06,mid=[x,y,z+last/2],count=compact?12:28;
    const enamel=mix(hull,['#c8b999','#96abb2','#a8a38e'][row],.46);
    const rings=[[0,.124,'dark'],[.012,.171,'edge'],[.04,.222,'steel'],[.076,.267,enamel],[.116,.288,enamel],
      [.148,.288,'gun'],[.157,.301,'edge'],[.192,.301,'gun'],[.20,.289,'steel'],
      [last-.20,.289,enamel],[last-.192,.301,'steel'],[last-.157,.301,'gun'],[last-.148,.288,'edge'],
      [last-.116,.288,'gun'],[last-.076,.267,enamel],[last-.04,.222,enamel],[last-.012,.171,'steel'],[last,.124,'edge']];
    const point=(t,r,i)=>[x+s*Math.cos(i*TAU/count)*r,y+Math.sin(i*TAU/count)*r,z+t];
    let prev;
    for(let k=0;k<rings.length;k++){
      const [t,r,color]=rings[k],ring=Array.from({length:count},(_,i)=>point(t,r,i));
      if(!prev)cap(m,ring,'seam',0,mid);
      else for(let i=0;i<count;i++){
        const j=(i+1)%count,face=[prev[i],prev[j],ring[j],ring[i]];
        if(k!==9)quad(m,...face,color,0,mid);
        else if(i===0||i===count-1)quad(m,...face,stripe,0,mid);
        else{
          const finish=tint(enamel,(i<count/2?.98:.72)-.048*((i+3*row)%4));
          if(i%3===1)wearQuad(m,...face,finish,mid);
          else quad(m,...face,finish,0,mid);
        }
      }
      prev=ring;
    }
    cap(m,prev,'seam',0,mid);
    for(const sign of [-1,1]){
      const end=z+(sign>0?last:0);
      cylinderZ(m,x,y,end,end+sign*.018,.091,.084,'gun',compact?8:16);
      if(!compact)cylinderZ(m,x,y,end+sign*.016,end+sign*.024,.049,.048,'steel',8);
    }
    for(const d of [.1745,last-.1745]){
      // A saddle ties each strap to the hull and the copper line below.
      box(m,[s*.48,-.119,z+d],[.43,.091,.073],'gun');
      box(m,[x,-.254,z+d],[.107,.068,.067],'steel');
      box(m,[x+s*.298,y,z+d],[.021,.108,.064],'steel');
      if(!compact){
        for(const h of [-.031,.031])tube(m,[x+s*.307,y+h,z+d],[x+s*.317,y+h,z+d],.011,.009,'edge',6);
        tube(m,[s*.38,.101,z+d],[x,.295,z+d],.021,.018,'steel',7);
      }
    }
    const cz=mid[2];
    box(m,[x,.326,cz],[.146,.035,.184],'gun');
    box(m,[x,.348,cz],[.113,.013,.157],stripe);
    if(compact)return;
    // Raised loading plates and three different bay numbers in relief.
    for(let i=0;i<=row;i++)box(m,[x,.357,cz+(i-row/2)*.041],[.076,.008,.018],'white');
    for(const h of [-1,1]){
      const a=h*.76,ax=x+s*.277*Math.cos(a),ay=y+.277*Math.sin(a);
      cylinderZ(m,ax,ay,z+.126,z+last-.126,.022,.022,'steel',7);
    }
    const side=x+s*.288;
    box(m,[side,y,cz],[.013,.081,.18],'seam');
    box(m,[side+s*.009,y,cz],[.008,.057,.162],'edge');
    for(let i=0;i<4;i++)box(m,[side+s*.014,y,cz-.055+i*.026],[.004,.043,.01],'dark');
    box(m,[side+s*.016,y,cz+.056],[.008,.026,.023],'amber',.63);
  }
  function bayStern(m,s,x,hull,stripe,compact){
    // End the engine cowling ahead of the throat. The old sealed aft
    // bulkhead at -1.98 cut off the recessed nozzle and its working iris.
    body(m,x,[[-1.852,.196,.197,.065],[-1.76,.244,.234,.074],[-1.66,.25,.24,.08],
      [-1.22,.21,.18,.08],[-.86,.14,.095,.09]],hull,'gun');
    engine(m,x,.065,-1.98,.203,hull,'ice',true);
    Object.assign(m.exhaust.at(-1),{cuff:.203,throat:-1.98+.203*.02,cool:true});
    // Cooling vanes mounted flush along the taper of both drive backs.
    const top=(a,z,h)=>[x+a,.32-.06*(z+1.66)/.44+h,z];
    const panel=(z,d,rise,c)=>slab(m,[top(-.116,z,rise),top(.116,z,rise),
      top(.116,z+d,rise),top(-.116,z+d,rise)],rise+.009,c,'gun');
    panel(-1.656,.395,.006,'seam');
    for(let i=0;i<6;i++)panel(-1.644+i*.063,.045,.017,i===1?stripe:'steel');
    const rail=s*.73;
    cylinderZ(m,rail,-.267,-1.28,1.035,.027,.027,'#a87551',compact?6:12);
    for(const z of [-1.26,1.02]){
      tube(m,[rail,-.267,z],[s*.30,-.142,z],.029,.037,'gun',8);
      cylinderZ(m,rail,-.267,z-.023,z+.023,.04,.04,'steel',8);
    }
    // Bridge each canted fin to its engine instead of leaving the
    // trailing corner hanging above a gap between tanks.
    box(m,[s*.696,.15,-1.47],[.23,.104,.345],'gun');
    tube(m,[s*.575,.234,-1.565],[s*.823,.385,-1.539],.033,.021,'edge',compact?5:9);
    box(m,[s*.758,.158,-1.634],[.108,.079,.062],'seam');
    const pos=[s*.758,.158,-1.671],color=s>0?'#6df5ba':'#ff6049';
    box(m,pos,[.079,.042,.021],color,1.12);
    (m.runningLights??=[]).push({pos,side:s,color});
    const returnLine=[s*.212,-.043,-1.923];
    tube(m,[x-s*.137,-.033,-1.79],returnLine,.026,.021,'#c88554',8);
    tube(m,returnLine,[s*.112,-.064,-1.937],.021,.021,'#c88554',8);
    if(compact)return;
    for(const z of [-1.788,-1.69]){
      cylinderZ(m,x,.072,z,z+.036,.244,.252,'gun',24);
      cylinderZ(m,x,.072,z+.036,z+.046,.252,.247,'edge',24);
    }
    for(const a of [-.13,.13]){
      tube(m,top(a,-1.65,.001),top(a,-1.246,.001),.013,.012,'#b57e54',7);
      for(const z of [-1.60,-1.30])box(m,top(a,z,.004),[.037,.033,.026],'gun');
    }
    // Aft service hatch flanked by two shutter stacks.
    box(m,[s*.165,.045,-1.901],[.096,.174,.07],'dark');
    for(let i=0;i<5;i++)box(m,[s*.165,-.017+i*.031,-1.941],[.086,.016,.027],'steel');
    for(const z of [-1.235,-.45,.339,1.026]){
      box(m,[s*.325,.215,z],[.18,.05,.087],'gun');
      tube(m,[s*.33,.226,z],[s*.33,.266,z],.022,.021,'edge',8);
    }
  }
  // Removable salvage bins ride on two inner rails. The sloped shoulders
  // carry the hinge dogs, leaving the catches accessible from the outside.
  function recoveryBin(m,s,x,z,d,hull,stripe,row){
    const mid=z+d/2,paint=mix(hull,stripe,row?.26:.50),steel='#65727a',dark='#242f38';
    const at=(a,b,u)=>[x+s*a,b,z+u];
    body(m,x,[[z,.146,.154,.035],[z+.056,.178,.193,.035],[z+d-.056,.178,.193,.035],[z+d,.146,.154,.035]],dark,steel,'gun');
    // Two lids and side doors, recessed lock plates, three structural bands.
    for(const u of [.25,.75]){
      const a=d*u-.206,b=d*u+.206;
      const panel=(p,q,r,t,col)=>wearQuad(m,p,q,r,t,col,[x,.035,mid]);
      panel(at(-.111,.229,a),at(.111,.229,a),at(.111,.229,b),at(-.111,.229,b),paint);
      for(const side of [-1,1]){
        const y=side>0?.229:-.159;
        panel(at(side*.112,y,a),at(side*.179,side*.071+.035,a),at(side*.179,side*.071+.035,b),at(side*.112,y,b),mix(paint,dark,.14));
      }
      panel(at(.18,-.035,a),at(.18,.104,a),at(.18,.104,b),at(.18,-.035,b),paint);
      box(m,at(.181,.035,d*u),[.016,.100,.23],dark);
      for(let j=-2;j<=2;j++)box(m,at(.193,.04,d*u+.035*j),[.011,.083,.014],steel);
      for(const offset of [-.164,.164]){
        box(m,at(.184,.033,d*u+offset),[.018,.104,.042],'gun');
        box(m,at(.196,.042,d*u+offset),[.012,.050,.030],'edge');
      }
      box(m,at(0,.233,d*u),[.114,.012,.16],'gun');
      for(const dz of [-.04,0,.04])box(m,at(0,.244,d*u+dz),[.086,.012,.019],dz===0?'orange':'steel');
    }
    for(const u of [.058,d*.5,d-.058]){
      body(m,x,[[z+u-.026,.187,.201,.035],[z+u+.026,.187,.201,.035]],'steel','gun','dark');
      tube(m,at(.111,.197,u),at(.19,.063,u),.022,.019,'edge',8);
      box(m,at(.171,.12,u),[.056,.065,.033],'orange');
      tube(m,at(-.089,.20,u),[s*.31,.116,z+u],.029,.037,steel,8);
      tube(m,at(-.072,-.117,u),[s*.28,-.119,z+u],.045,.039,'gun',8);
    }
    cylinderZ(m,x+s*.101,-.157,z+.06,z+d-.06,.021,.021,'steel',10);
    for(const u of [.16,.42,.69,.95])box(m,at(.13,-.104,u),[.047,.038,.028],'edge');
  }
  function recoveryRig(m,hull,stripe){
    // The illuminated underside ring is the actual tractor's exit plane.
    const z=1.12;
    m.tractorPad=[0,z];
    for(const [a,b,r,tone,em] of [[-.12,-.228,.178,'gun',0],[-.227,-.257,.158,'steel',0],
      [-.256,-.269,.135,'dark',0],[-.268,-.274,.105,'ice',.85],[-.273,-.28,.073,'seam',0]]){
      tube(m,[0,a,z],[0,b,z],r,r,tone,24,em);
    }
    for(let i=0;i<12;i++){
      const angle=TAU*i/12,x=.145*Math.cos(angle),u=z+.145*Math.sin(angle);
      tube(m,[x,-.246,u],[x,-.265,u],.009,.009,'edge',6);
    }
    // A broad slew ring and level forward saddles take the articulated fit.
    m.turretPads=[[0,-.95]];
    tube(m,[0,.165,-.95],[0,.283,-.95],.247,.225,'gun',24);
    tube(m,[0,.283,-.95],[0,.308,-.95],.215,.202,'edge',24);
    m.hardpoints=[];
    for(const s of [-1,1]){
      const pt=(x,y,u)=>[s*x,y,u];
      body(m,s*.584,[[.604,.073,.046,.22],[.755,.153,.086,.22],[1.104,.153,.086,.22],[1.15,.098,.06,.22]],stripe,'gun','steel');
      tube(m,pt(.58,.145,.964),pt(.225,-.045,.995),.061,.046,'steel',10);
      box(m,pt(.584,.315,.931),[.23,.026,.228],'gun');
      m.hardpoints.push(pt(.584,.328,.931));
      // Sleeved hydraulic lines run the length of the cargo deck.
      for(const [x,y,r,col] of [[.405,.215,.026,'gun'],[.342,.237,.018,'#af7555']]){
        cylinderZ(m,s*x,y,-1.46,.823,r,r,col,10);
        for(let i=0;i<8;i++){
          const u=-1.39+i*.298;
          cylinderZ(m,s*x,y,u,u+.034,r*1.34,r*1.34,'edge',8);
          box(m,pt(x,.17,u+.017),[r*2,.134,.026],'gun');
        }
      }
      for(let i=0;i<6;i++){
        const u=-.53+i*.189;
        slab(m,[pt(.013,.246,u),pt(.28,.246,u),pt(.28,.246,u+.17),pt(.013,.246,u+.17)],.055,i%2?hull:'#877e6c','gun',true);
        for(let j=0;j<3;j++)box(m,pt(.138,.248,u+.046+.038*j),[.162,.008,.019],'seam');
      }
      const pos=pt(.874,.133,1.047);
      box(m,pt(.858,.086,1.009),[.089,.111,.122],'gun');
      box(m,pos,[.057,.046,.052],s>0?'mint':'orange',.96);
      (m.runningLights??=[]).push({pos,side:s});
    }
  }
  function cargo(variant,faction,wreckBays=null,podColor='#355f87',compact=false,damaged=false) {
    const m=mesh(), palettes=[['#b7bec0','#527995'],['#b5b6a4','#74733f'],['#bebcaa','#a5443c'],['#969e81','#ce7739'],['#b4a585','#aa623c'],['#a49b83','#914d3c'],['#ac995d','#c98c2e'],['#9ea3a1','#607a81'],['#aba9a0','#936c4a'],['#aba79d','#bd903f'],['#979fa2','#ae895b']];
    const broadback=variant===0&&wreckBays===null;
    const pressure=variant===8&&wreckBays===null,bay=variant===1&&wreckBays===null;
    if(bay){
      box(m,[0,0,-1.887],[.248,.27,.06],'steel');
      cylinderZ(m,0,0,-1.941,-1.91,.113,.117,'dark',compact?10:24);
      cylinderZ(m,0,0,-1.95,-1.939,.088,.089,'steel',compact?10:20);
      box(m,[0,0,-1.955],[.019,.156,.014],'seam');
    }
    if(pressure)m.closedSolids=m.canvasDepth=m.canvasAssembly=true;
    const [hull,base]=palettes[variant],stripe=faction||base, train=variant>=8, width=train?.49:variant===3?.74:.57;
    const extra=variant===10?1.18:0,end=-1.98-extra,front=1.98,rows=wreckBays!==null||variant===9?2:variant===10?3:variant>=7?4:variant===6?2:3,layers=variant===3||variant===7?2:1,bulb=variant===1||variant===4;
    body(m,0,[[pressure?-1.848:bay?-1.874:end,.27,.19,0],[-1.76-extra,width*.86,.23,0],[.91,width*.83,.21,0],[1.40,width*.56,.25,.03],[pressure?1.965:front,.19,.13,.02]],'steel','gun','dark');
    if(broadback){broadbackCab(m,compact);broadbackSeats(m)}
    else{
      const bridge=[[.70,.29,.18,.15],[1.04,.35,.27,.20],[1.55,.34,.24,.20],[1.93,.20,.16,.13]];
      // Reserve the unbroken side under each window for the yard artwork.
      body(m,0,bridge,hull,'steel','steel',false,pressure||bay?2:-1);
      if(pressure){
        pressureBridge(m,bridge,hull,stripe,compact);
        pressureBow(m,bridge,hull,stripe,compact);
        pressureDrives(m,hull,stripe,compact,damaged);
        pressureSpine(m,hull,stripe,compact);
      }else if(bay){
        bayBridge(m,bridge,hull,stripe,compact);
      }else if(variant===2){
        kestrelBridge(m,bridge,stripe);
        // Seat the lower starboard fitting on the chine below its dorsal
        // counterpart. The generic footprint straddles the new tank saddle.
        m.turretPads=[null,null,null,null,[.38,.505],[.38,.505]];
      }
      else cockpit(m,0,.34,1.32,.49);
    }
    for(const s of [-1,1]) {
      const x=s*(width+.16), length=(2.36+extra)/rows;
      if(broadback){
        for(let i=0;i<4;i++)broadbackCase(m,s,x,-1.27+(i+.5)*.59,i,compact);
        broadbackSill(m,s,stripe,compact);
      }else for(let r=0;r<rows;r++)for(let l=0;l<layers;l++) {
        const z=-1.27-extra+r*length, y=.035+l*.30;
        if(wreckBays!==null){
          // The two side loaders each held two detachable blue containers.
          for(const end of [z+.07,z+length-.14]){
            tube(m,[s*.31,y-.18,end],[x+s*.23,y-.18,end],.042,.038,'steel',8);
            box(m,[x+s*.23,y-.12,end],[.07,.13,.12],'orange');
          }
          if(wreckBays)freightContainer(m,x,y,z,.50,.4,length-.07,s,podColor,'#7dabb7',r);
          continue;
        }
        if(variant===2){
          kestrelTank(m,s,x,y,z,length,r,hull,stripe);
        }else if(bay){
          bayDrum(m,s,x,y,z,length,r,hull,stripe,compact);
        }else if(bulb) {
          const R=.29;
          cylinderZ(m,x,y,z,z+.09,R*.58,R,hull,10);
          cylinderZ(m,x,y,z+.09,z+length-.16,R,R,tint(hull,.89+(r%2)*.07),10);
          cylinderZ(m,x,y,z+length-.16,z+length-.06,R,R*.66,hull,10);
          for(const d of [.16,length-.22])cylinderZ(m,x,y,z+d,z+d+.055,R*1.04,R*1.04,'dark',10);
          box(m,[x,y+R,z+length*.48],[.12,.025,.18],stripe);
        }else{
          const w=train?.50:.55, h=layers===2?.285:.4, d=length-.07;
          if(variant===6){recoveryBin(m,s,x,z,d,hull,stripe,r);continue}
          if(variant>=7){
            const paints=['#a56c43','#758890','#536865','#a3956c'];
            const color=mix(hull,paints[(r+variant+(s>0?2:0)+l)%4],.69);
            if(variant===8)pressureCase(m,s,x,y,z+d/2,r,paints[(r+(s>0?2:0))%4],stripe,compact);
            else freightContainer(m,x,y,z,w,h,d,s,color,stripe,r);
            continue;
          }
          box(m,[x,y,z+d/2],[w,h,d],mix(hull,stripe,(r+l+variant)%3===0?.46:.13));
          for(const zz of [z+.03,z+d-.03])box(m,[x,y,zz],[w+.018,h+.025,.043],'gun');
          for(let i=1;i<4;i++)box(m,[x,y+h*.5,z+d*i/4],[w-.04,.023,.025],'edge');
          box(m,[x+s*w*.50,y+.012,z+d*.56],[.018,.065,d*.27],stripe);
        }
      }
      if(variant>=7){
        const walkway=s*(width+.16),high=layers===2?.50:.32;
        if(variant===8){
          // The posts used to terminate in the gaps between containers.
          // Seat each one on a crossmember carried by the central spine.
          for(let j=0;j<=4;j++){
            const at=j===0?-1.26:j===4?1.0:-1.305+j*.59;
            box(m,[s*.47,.281,at],[.59,.042,.046],'gun');
            tube(m,[walkway,.294,at],[walkway,.345,at],.014,.012,'edge',6);
            tube(m,[s*.23,.192,at],[s*.52,.28,at],.026,.018,'steel',6);
          }
          cylinderZ(m,s*.732,-.195,-1.33,1.08,.035,.035,'steel',compact?5:10);
          for(let j=0;j<4;j++){
            const at=-1.01+j*.59;
            box(m,[s*.532,-.167,at],[.52,.066,.082],'gun');
            box(m,[s*.731,-.182,at],[.114,.096,.073],'steel');
            if(compact)continue;
            cylinderZ(m,s*.732,-.192,at-.207,at+.207,.038,.038,'gun',8);
            cylinderZ(m,s*.794,-.166,at-.296,at+.296,.012,.012,'#b0754d',8);
            for(const offset of [-.18,.18])box(m,[s*.758,-.179,at+offset],[.115,.049,.022],'edge');
          }
        }else for(const at of (extra?[-2.44,-1.86,-1.26,-.68,-.08,.47,.98]:[-1.26,-.68,-.08,.47,.98]))tube(m,[walkway,high-.10,at],[walkway,high+.025,at],.012,.012,'steel',5);
        tube(m,[walkway,high+.025,-1.28-extra],[walkway,high+.025,1.0],.016,.016,'edge',6);
        (m.runningLights??=[]).push({pos:[walkway,high+.04,-1.26-extra],side:s});
      }
      if(bay)bayStern(m,s,s*width*.78,hull,stripe,compact);
      else if(!pressure){
        const xEngine=s*width*.78;
        body(m,xEngine,[[end,.225,.205,.07],[-1.66-extra,.25,.24,.08],[-1.22-extra,.21,.18,.08],[-.86-extra,.14,.095,.09]],hull,'gun');
        engine(m,xEngine,.065,end,.203,hull,train?'amber':'ice');
      }
      if(!train) {
        const x=s*(width+.18);
        if(variant===2){
          // Root of the tail fin bridges the nacelle and aft saddle.
          box(m,[s*.666,.174,-1.403],[.307,.102,.338],'gun');
          tube(m,[s*.58,.24,-1.51],[s*.84,.456,-1.36],.027,.025,'steel',8);
          const spine=[s*.69,.081,-1.646];
          box(m,spine,[.03,.142,.30],'seam');
          for(let k=0;k<6;k++)box(m,[s*.708,.081,-1.758+.044*k],[.012,.11,.018],'steel');
          box(m,[s*.711,.076,-1.548],[.02,.022,.042],'amber',.82);
          const pos=[s*.88,.507,-1.624];
          box(m,pos,[.046,.038,.065],s>0?'#82ecc7':'#ff7856',1.2);
          (m.runningLights??=[]).push({pos,side:s});
        }
        fin(m,[[x,.18,-.66],[x+s*.10,.55,-1.2],[x+s*.13,.51,-1.68],[x,.18,-1.56]],.07,hull,stripe);
      }
      if(pressure)gun(m,s*.153,.4085,1.23);
      else if(!broadback)gun(m,s*.26,-.02,1.24,.65);
      tube(m,[s*.20,.08,-1.42-extra],[s*(width+.24),.11,-1.60-extra],.07,.07,'gun',5);
    }
    if(wreckBays!==null){
      // The loader frame survives the freight release. Bent deck plates expose
      // the conduits underneath the damaged starboard pump housing.
      for(const s of [-1,1]){
        for(const run of [-.20,-.12,.045]){
          tube(m,[s*.36,run,-1.47],[s*.36,run,1.15],.026,.026,'gun',8);
          for(let i=0;i<7;i++)box(m,[s*.367,run,-1.35+i*.38],[.085,.075,.037],'edge');
        }
        for(let i=0;i<8;i++){
          const z=-1.32+i*.30;
          box(m,[s*.35,.222,z],[.21,.032,.244],i%3?'#65716d':'#a9a399');
          for(const x of [.28,.42])box(m,[s*x,.246,z-.08],[.020,.012,.020],'dark');
        }
        for(const z of [-1.19,-.01,.99]){
          tube(m,[s*.28,-.14,z],[s*.78,-.13,z],.039,.039,'gun',8);
          tube(m,[s*.28,.07,z+.17],[s*.76,-.13,z],.027,.027,'edge',8);
        }
      }
      box(m,[.29,.292,.74],[.25,.19,.36],'dark');
      for(let i=0;i<5;i++)tube(m,[.17+i*.043,.396,.62],[.17+i*.043,.405,.84],.014,.016,'#9d826b',7);
      slab(m,[[.14,.42,.56],[.43,.45,.58],[.48,.55,.70],[.22,.47,.73]],.018,'steel','dark');
    }
    if(variant===6&&wreckBays===null)recoveryRig(m,hull,stripe);
    if(variant>=9&&wreckBays===null){
      // The same full-size containers bolt onto two or three paired load frames.
      m.podSeats=[];m.runningLights=[];
      for(const side of [-1,1]){
        for(let j=0;j<rows;j++){
          const z=.50-j*1.18,x=side*(width+.16);
          m.podSeats.push([x,.035,z]);
          for(const dz of [-.50,.49]){
            tube(m,[side*.23,-.11,z+dz],[x,-.21,z+dz],.047,.040,'gun',10);
            tube(m,[side*.25,.17,z+dz+.14],[x,-.18,z+dz],.025,.025,'edge',8);
            const pos=[x+side*.252,.16,z+dz];
            box(m,pos,[.027,.032,.067],'white',.45);m.runningLights.push({pos,side,color:'#eee7cd'});
          }
          tube(m,[side*.35,.231,z-.44],[side*.35,.231,z+.48],.021,.021,'#8c7158',9);
        }
        for(const z of [end+.16,-.74,1.42])m.runningLights.push({pos:[side*.31,.25,z],side,color:'#e5dfc8'});
      }
      m.runningLights.push({pos:[0,.49,1.34],side:1,color:'#ece7db'});
    }
    if((train||variant===3)&&!pressure){
      for(let k=0;k<3;k++)box(m,[0,.29,-1.1+k*.55],[.38,.15,.34],hull);
      tube(m,[0,.29,-1.2],[0,.66,-1.2],.038,.016,'edge',6);
    }
    return m;
  }
  // Follow each tapered hull face in two directions. The narrow gaps expose
  // the underlying steel and the light strips sit in the side armor itself.
  function armorStrakes(m,a,b,c,d,color,inside,face,beveled=false){
    const length=c[2]-a[2],count=Math.max(1,Math.ceil(length/.27)),bands=face===0||face===4?4:2;
    let normal=unit(cross(sub(b,a),sub(c,a)));if(dot(normal,sub(a,inside))<0)normal=mul(normal,-1);
    const at=(x,z,h)=>add(between(between(a,b,x),between(c,d,x),z),mul(normal,h));
    const plate=(x0,x1,z0,z1,h,col,em=0)=>quad(m,at(x0,z0,h),at(x1,z0,h),at(x1,z1,h),at(x0,z1,h),col,em,inside);
    for(let row=0;row<bands;row++)for(let i=0;i<count;i++){
      const x0=(row+.035)/bands,x1=(row+.965)/bands,z0=(i+.025)/count,z1=(i+.975)/count;
      const mark=(i*7+face*3+row*5+Math.round(a[2]*13))&7;
      const ceramic=mix(color,mark===2?'edge':'gun',.08+.055*mark);
      if(mark===2||mark===5)wearQuad(m,at(x0,z0,.007),at(x1,z0,.007),at(x1,z1,.007),at(x0,z1,.007),ceramic,inside);
      else plate(x0,x1,z0,z1,.007,ceramic);
      if(beveled){
        const rim=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],center=at((x0+x1)/2,(z0+z1)/2,.003);
        const lip=rim.map(([x,z])=>at(x,z,.007));
        const seat=rim.map(([x,z])=>at(x+(x===x0?-1:1)*.012/bands,z+(z===z0?-1:1)*.012/count,-.001));
        for(let j=0;j<4;j++){const k=(j+1)%4;quad(m,seat[j],seat[k],lip[k],lip[j],'steel',0,center)}
      }
      if((face===2||face===6)&&row===0){
        plate(x0+.12,x0+.26,z0+.12/count,z1-.12/count,.010,'seam');
        for(const n of [1,3,4])plate(x0+.155,x0+.205,z0+n*.135/count,z0+(n*.135+.075)/count,.012,mark%3?'ice':'amber',.65);
      }
    }
  }
  function nightFerry(faction) {
    const m=mesh(),ceramic='#a3aaa2',belt='#434f54',livery=faction||'#576f67';
    // The stern is a raised roof over the receiving lock. The propulsion rooms
    // flank its approach, leaving the centreline below the roof clear.
    const hull=[[-1.83,.40,.09,.19],[-1.59,.58,.14,.17],[-1.13,.66,.21,.14],
      [-.55,.69,.26,.10],[.04,.65,.24,.09],[.62,.52,.23,.08],
      [1.18,.39,.19,.085],[1.64,.28,.14,.10],[1.96,.12,.077,.11],[2.10,.027,.025,.12]];
    const shell=curvedShell(m,0,hull,false,(row,k,n)=>k>=n/2?belt:k===0||k===n/2-1?'gun':row===6&&k<3?livery:ceramic);
    m.batterySeats=[[.43,.274,.62],[-.50,.328,-.65]];
    for(const s of [-1,1]){
      const x=s*.60, pod=[[-2.03,.16,.16,-.09],[-1.82,.22,.24,-.075],[-1.35,.26,.27,-.055],
        [-.83,.27,.23,-.02],[-.35,.23,.18,-.015],[.18,.16,.13,.005],[.47,.043,.047,.035]];
      const cowl=curvedShell(m,x,pod,false,(j,k,n)=>k>=n/2?'gun':j===1?livery:'#7d8987');
      engine(m,x,-.09,-2.09,.166,'steel','ice');
      // Clamped coolant mains nest in the outer shoulders of each engine room.
      for(const offset of [.28,.54]){
        const angle=s>0?offset:Math.PI-offset;
        const rail=pod.slice(1,6).map(r=>add(cowl(r,angle),[s*.008,.004,0]));
        for(let i=1;i<rail.length;i++){
          tube(m,rail[i-1],rail[i],.016,.016,'#876d58',8);
          tube(m,between(rail[i-1],rail[i],.28),between(rail[i-1],rail[i],.34),.022,.022,'edge',8);
        }
      }
      // Window ribbons follow the bulged hull, including the turn into the bow.
      for(let j=1;j<hull.length-2;j++)for(let bay=0;bay<6;bay++){
        const angle=v=>s>0?v:Math.PI-v;
        const glass=(t,v)=>add(between(shell(hull[j],angle(v)),shell(hull[j+1],angle(v)),t),[s*.016,.002,0]);
        const t=bay/6;
        quad(m,glass(t+.014,.04),glass(t+.14,.04),glass(t+.14,.16),glass(t+.014,.16),
          (bay+j)%5===0?'#3e5050':(bay+j)%3===0?'#dfbf94':'#99c5cc',.36,[0,.1,hull[j][0]]);
      }
      // Overlapping armoured leaves shelter the forward flight decks.
      for(let j=3;j<8;j++){
        const arc=v=>s>0?v:Math.PI-v;
        const deck=(t,v)=>add(between(shell(hull[j],arc(v)),shell(hull[j+1],arc(v)),t),[s*.009,.015,0]);
        for(const [a,b] of [[.32,.65],[.69,1.15]]){
          const mid=[0,.1,hull[j][0]];
          quad(m,deck(.04,a),deck(.94,a),deck(.88,b),deck(.10,b),
            (j===6&&a<.5)?livery:mix(ceramic,'steel',.11+(j%3)*.11),0,mid);
        }
      }
      // Recessed service galleries between the outer engine rooms and roof.
      for(let i=0;i<5;i++){
        const z=-1.68+.26*i;
        tube(m,[s*.42,.16,z+.11],[s*.74,.095,z-.07],.036,.047,'steel',8);
        tube(m,[s*.73,.10,z-.07],[s*.68,.15,z+.13],.018,.024,'edge',8);
      }
      const [sx,top,z]=m.batterySeats[s>0?0:1];
      tube(m,[sx,.075,z],[sx,top,z],.137,.108,'gun',18);
      tube(m,[sx,top-.016,z],[sx,top,z],.116,.116,'edge',18);
      (m.runningLights??=[]).push({pos:[s*.84,-.035,-1.34],side:s});
    }
    // Offset navigation island keeps the centre of the flight deck open.
    const island=[[-1.30,.047,.05,.28],[-1.13,.18,.14,.34],[-.91,.215,.19,.40],
      [-.69,.17,.155,.42],[-.49,.09,.09,.37],[-.35,.025,.03,.32]];
    curvedShell(m,-.205,island,false,(j,k,n)=>k>=n/2?'gun':j===2?livery:ceramic);
    const bridge=[[-1.16,.045,.033,.48],[-1.03,.146,.064,.54],[-.92,.179,.074,.555],
      [-.79,.155,.064,.55],[-.68,.092,.043,.52],[-.63,.023,.022,.50]];
    curvedShell(m,-.205,bridge,false,(j,k,n)=>k>=n/2?'gun':k===0||k===1||k===10||k===11?'glass':ceramic);
    for(let i=0;i<2;i++){
      const p=[-.205+i*.05,.586,-.96-i*.08],tip=[p[0],.78-i*.075,p[2]-.055];
      tube(m,p,tip,.015,.005,'edge',8);
      tube(m,add(tip,[-.075,-.035,0]),add(tip,[.075,-.035,0]),.006,.006,'steel',6);
    }
    // Aft radiators stand on a continuous dark bed with exposed louvers.
    body(m,.18,[[-1.40,.11,.04,.28],[-1.24,.15,.065,.31],[-.70,.15,.06,.335],[-.59,.10,.035,.33]],'dark','steel');
    for(let i=0;i<9;i++){
      const z=-1.25+i*.064,y=.368+i*.003;
      quad(m,[.065,y,z],[.291,y,z],[.281,y+.026,z+.029],[.075,y+.026,z+.029],'#78827d',0,[.18,.25,z]);
    }
    return m;
  }
  // Morning Rounds. The 60 m elevation in docs/reference/morning-rounds
  // spans x=30..1519, with the teal belt centred on y=264. The stern
  // study distinguishes two working upper engines from the lower bays.
  function morningRounds(){
    const m=mesh(),ceramic='#e7dfcf',trim='#b5ad9d',belt='#106269',gold='#ca8d3c';
    m.surfaceTexture='art/material-hull.webp';m.materialScale=3.84;
    m.canvasAssembly=m.canvasDepth=m.canvasLitHull=true;
    const side=.285,half=.151;
    // Common stations on the roof, bottom and both ward walls. Each
    // cabin bay replaces the wall section behind it, including its reveal.
    const ward=Array.from({length:14},(_,i)=>-.015+.055*i);
    const stations=[-.802,-.764,-.681,-.577,-.484,-.415,-.266,-.191,-.102,...ward];
    const nose=[.736,.77,.802,.83,.858,.881,.901,.916,.934,.945,.96,.972,.982,.99,.996,.999,1];
    const hull=[...stations,...nose];
    function sectionAt(z){
      if(z<-.764)return .91;
      if(z<=.7)return 1;
      return Math.sqrt(Math.max(.0001,1-((z-.7)/.3)**2));
    }
    function wall(s,d,z,x,y){const r=sectionAt(z);return [s*x*r,d*y*r,z]}
    const contour=[[side,0],[side,.032],[side,.044],[side,.092],[.277,.112],[.262,.132],[.241,.144],[.217,half],[.106,half],[0,half]];
    for(const s of [-1,1])for(const d of [-1,1]){
      const points=z=>contour.map(([x,y])=>wall(s,d,z,x,y));
      for(let i=1;i<hull.length;i++){
        const a=hull[i-1],b=hull[i],u=points(a),v=points(b),center=[0,0,(a+b)/2];
        for(let k=0;k<contour.length-1;k++){
          if(a===-.415&&k<3||a===-.681&&k>=2&&k<=4)continue;
          if(k===2&&a>=ward[0]&&b<=ward[13]){
            const bay=i-stations.indexOf(ward[0])-1;
            const panel=(x,y,z)=>[s*x,d*y,z];
            const corners=(x,y1,y2,inset)=>[panel(x,y1,a+inset),panel(x,y2,a+inset),panel(x,y2,b-inset),panel(x,y1,b-inset)];
            const outer=corners(side,.044,.092,0),rim=corners(side,.05,.085,.002),pane=corners(side-.006,.054,.081,.005);
            for(let j=0;j<4;j++){
              const n=(j+1)%4;
              quad(m,outer[j],outer[n],rim[n],rim[j],j%2?'gun':trim,0,center);
              quad(m,rim[j],rim[n],pane[n],pane[j],'seam',0,mean(pane));
            }
            const closed=(bay+(s+d)*3+18)%5===0;
            quad(m,...pane,closed?'#705236':'#ecac5e',closed?.04:.24,center);
            if(!closed){
              // Reading lamp, sill and a seat back in the lit rooms.
              const light=(x,y,z,w,h,c,e)=>quad(m,panel(x,y,z),panel(x,y+h,z),panel(x,y+h,z+w),panel(x,y,z+w),c,e,center);
              light(.28,d>0?.076:.055,a+.012,.022,.003,'#ffdb9e',.8);
              light(.281,d>0?.054:.071,a+.034,.009,.01,'#705336',0);
            }
            continue;
          }
          const face=[u[k],u[k+1],v[k+1],v[k]];
          const paint=k===0&&a<.945&&a>=-.764?belt:a<-.764?'gun':
            mix(ceramic,trim,((i*3+k*7)%5)*.057);
          if(k>=4&&i%4===2&&a<.7)wearQuad(m,...face,paint,center);
          else quad(m,...face,paint,0,center);
          // Continuous normals follow the rounded pressure hull at the bow.
          if(a>=.7){
            for(let q=m.n.length-18;q<m.n.length;q+=3){
              const x=m.p[q],y=m.p[q+1],z=m.p[q+2],r=sectionAt(z);
              const grad=unit([Math.sign(x)*Math.pow(Math.abs(x)/(r*side),5)/side,
                Math.sign(y)*Math.pow(Math.abs(y)/(r*half),5)/half,(z-.7)/(.09*r)]);
              m.n[q]=grad[0];m.n[q+1]=grad[1];m.n[q+2]=grad[2];
            }
          }
        }
      }
      for(const z of [hull[0],1])cap(m,[[0,0,z],...points(z)],z>0?ceramic:'gun',0,[0,0,0]);
      // The liner seams and toe rails follow the same rounded shoulders.
      for(const z of [-.67,-.48,-.214,-.039,.368,.698,.838,.916]){
        const a=points(z),b=points(z+.004);
        for(let j=3;j<a.length-1;j++){
          const raise=p=>add(p,[0,d*.0016,0]);
          quad(m,raise(a[j]),raise(a[j+1]),raise(b[j+1]),raise(b[j]),'#8a8278',0,[0,0,z]);
        }
      }
    }
    for(const s of [-1,1]){
      // A recessed steel transfer hatch and the six-point blue medical
      // mark share the flat flank between the coolers and forward wards.
      const point=(x,y,z)=>[s*x,y,z];
      const hub=-.119,cy=-.022;
      // One closed lathed profile. Nested capped cylinders would sort
      // through the hatch when the fallback camera looks down the hull.
      const profile=[[.276,.076],[.293,.075],[.306,.07],[.316,.062],[.316,.054],
        [.313,.051],[.318,.048],[.318,.012],[.321,.012]];
      const colors=['seam','steel',trim,'steel','dark',trim,ceramic,'gun'];
      const ring=(n,j)=>{
        const [x,r]=profile[n],a=j*TAU/32;
        return point(x,cy+r*Math.cos(a),hub+r*Math.sin(a));
      };
      for(let j=0;j<32;j++){
        const inside=point(.265,cy,hub);
        for(let i=0;i<profile.length-1;i++){
          const col=i===2&&j%4===0?j%8?'gun':gold:colors[i];
          quad(m,ring(i,j),ring(i,j+1),ring(i+1,j+1),ring(i+1,j),col,0,inside);
        }
        tri(m,point(.321,cy,hub),ring(8,j),ring(8,j+1),'steel',0,inside);
        tri(m,point(.276,cy,hub),ring(0,j),ring(0,j+1),'gun',0,point(.306,cy,hub));
      }
      for(const d of [-1,1])box(m,point(.319,cy+d*.03,hub),[.002,.036,.003],'steel');
      // The star replaces a panel, rather than sitting on a decal that
      // disappears into the stripe when the depth buffer loses precision.
      const id=-.3405,cyStar=.008,white='#fffaf0',blue='#0d477f';
      const radial=(angle,r)=>point(.29,cyStar+r*Math.cos(angle),id+r*Math.sin(angle));
      const outline=a=>radial(a,.073/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))));
      const center=radial(0,0),inside=[0,cyStar,id];
      const rim=(y,z)=>point(.29,cyStar+y,id+z);
      for(const d of [-1,1]){
        quad(m,rim(d*.073,-.073),rim(d*.073,.073),point(side,d*.092,-.266),point(side,d*.092,-.415),trim,0,inside);
        quad(m,rim(-.073,d*.073),rim(.073,d*.073),point(side,.092,id+d*.0745),point(side,-.092,id+d*.0745),'steel',0,inside);
      }
      // Include square corners in the radial sweep so the raised panel
      // meets its frame without overlapping faces, even at grazing angles.
      for(let i=0;i<6;i++){
        const a=i*TAU/6,delta=Math.atan2(.014,.06);
        const angles=[a-Math.PI/6,a-delta,a+delta,a+Math.PI/6];
        const points=angles.map((t,k)=>radial(t,k===0||k===3?.028:Math.hypot(.06,.014)));
        for(let j=0;j<3;j++){
          const u=points[j],v=points[j+1],l=angles[j],r=angles[j+1];
          tri(m,center,u,v,blue,0,inside);
          const corner=Math.PI/4+Math.ceil((l-Math.PI/4)/(Math.PI/2))*Math.PI/2;
          const border=[u,outline(l),...(corner<r?[outline(corner)]:[]),outline(r),v];
          cap(m,border,white,0,inside);
        }
      }
      box(m,point(.293,.007,id),[.006,.085,.004],'white');
      for(let i=0;i<6;i++){
        const coil=j=>point(.296,.042-j*.011,id+(j%2?.009:-.009));
        tube(m,coil(i),coil(i+1),.002,.002,ceramic,4);
      }

      // Recessed running lights on the curved portion of the bow.
      for(const d of [-1,1]){
        const upper=d===1,z=upper?.849:.818,y=upper?.059:-.081;
        const seat=side*sectionAt(z);
        const face=(x,h,t)=>point(side*sectionAt(t)+x,h,t);
        const pane=(x,dy,dz,col,em)=>quad(m,face(x,y-dy,z-dz),face(x,y-dy,z+dz),
          face(x,y+dy,z+dz),face(x,y+dy,z-dz),col,em,[0,0,z]);
        pane(.005,.01,.024,'steel',0);
        pane(.006,.007,.021,'dark',0);
        pane(.007,.003,.013,upper?'ice':'amber',.62);
        if(upper)(m.runningLights??=[]).push({pos:point(seat+.008,y,z),side:s,color:s>0?'#89efda':'#ff8461'});
      }

      // Upper power unit and the shorter, unlit service pod underneath.
      const x=s*.218;
      engine(m,x,.086,-.99064,.072,'steel','#4096ff',false,true);
      curvedShell(m,x,[[-.967,.065,.065,.086],[-.91,.073,.069,.086],[-.852,.074,.068,.086],[-.751,.069,.061,.086],[-.706,.044,.046,.086]],false,(i,k)=>i===0?'gun':i===1?'steel':k>13&&k<22?trim:ceramic);
      for(const [z,r,c] of [[-.95,.072,'dark'],[-.931,.075,gold],[-.907,.076,'gun'],[-.872,.076,trim]]){
        cylinderZ(m,x,.086,z,z+.009,r,r,c,20);
      }
      body(m,x,[[-.938,.052,.046,-.081],[-.898,.067,.059,-.081],[-.789,.073,.066,-.083],[-.701,.055,.046,-.081]],ceramic,trim,'steel');
      box(m,[x,-.085,-.94],[.094,.05,.012],'seam');
      box(m,[x,-.085,-.947],[.058,.018,.006],'amber',.58);
      body(m,x,[[-.849,.048,.049,0],[-.797,.069,.076,0],[-.75,.064,.105,0]],'gun','dark');
      for(const d of [-1,1]){
        // Seat the radiator in the shoulder itself. Each louver shares
        // its edges with the neighbouring shadow strips.
        const rect=(x,y,l,r)=>[point(x,d*y,l),point(x,d*y,r)];
        const rows=[rect(side,.044,-.681,-.484),rect(.29,.057,-.666,-.518),
          rect(.29,.061,-.662,-.522),rect(.287,.066,-.658,-.526),
          rect(.287,.114,-.658,-.526),rect(.29,.119,-.662,-.522),
          rect(.29,.123,-.666,-.518),rect(.262,.132,-.681,-.484)];
        const panel=(a,b,col)=>quad(m,a[0],a[1],b[1],b[0],col,0,[0,0,-.592]);
        for(const i of [0,1,2,4,5,6])panel(rows[i],rows[i+1],i===0||i===6?trim:'gun');
        for(let j=0;j<5;j++){
          const a=.066+j*.0096;
          panel(rect(.287,a,-.658,-.526),rect(.287,a+.006,-.658,-.526),'black');
          panel(rect(.287,a+.006,-.658,-.526),rect(.287,a+.0096,-.658,-.526),'steel');
        }
        for(let j=0;j<2;j++){
          const z=j?-.484:-.681;
          const edge=[point(side,d*.044,z),point(side,d*.092,z),point(.277,d*.112,z),point(.262,d*.132,z)];
          const slots=[1,2,3,4,5,6].map(i=>rows[i][j]);
          const center=point(.286,d*.087,j?-.505:-.671);
          const outline=[...edge,...slots.reverse()];
          for(let i=0;i<outline.length;i++)tri(m,center,outline[i],outline[(i+1)%outline.length],'steel',0,[0,0,z]);
        }
        const y=.15*d;
        box(m,point(.136,y,-.535),[.09,.025,.249],'steel');
        for(let j=0;j<9;j++)box(m,point(.136,y+d*.015,-.633+j*.024),[.078,.008,.011],'seam');
        for(const z of [-.564,-.102,.188,.674]){
          const rail=point(.189,d*.172,z);
          for(const dz of [-.076,0,.076])tube(m,add(rail,[0,0,dz]),point(.189,d*.143,z+dz),.003,.004,'steel',5);
          tube(m,add(rail,[0,0,-.08]),add(rail,[0,0,.08]),.003,.003,gold,6);
        }
      }
    }
    // Single swept bridge, with a deeper skirt bonded to the upper roof.
    const plan=[[-.122,.36],[-.135,.411],[-.13,.512],[-.109,.586],[-.067,.633],[0,.647],[.067,.633],[.109,.586],[.13,.512],[.135,.411],[.122,.36]];
    const levels=[[.139,1],[.164,1],[.172,.957],[.204,.914],[.211,1],[.219,.93],[.229,.66]];
    const bridge=[0,.183,.494];
    const cabin=(j,k)=>{
      const [y,w]=levels[j],[x,z]=plan[k%plan.length];
      return [x*w,y,.494+(z-.494)*w];
    };
    for(let k=0;k<plan.length;k++){
      for(let j=0;j<levels.length-1;j++){
        const a=cabin(j,k),b=cabin(j,k+1),c=cabin(j+1,k+1),d=cabin(j+1,k);
        if(j!==2){quad(m,a,b,c,d,[ceramic,trim,null,'gun',ceramic,ceramic][j],0,bridge);continue}
        const glass=[a,b,c,d],center=mean(glass);
        const panes=glass.map(p=>between(p,center,.126));
        for(let i=0;i<4;i++)quad(m,glass[i],glass[(i+1)%4],panes[(i+1)%4],panes[i],'seam',0,bridge);
        quad(m,...panes,k%4===0?'#976633':'#563f2a',.16,bridge);
        const lamp=(u,v)=>add(between(between(a,b,u),between(d,c,u),v),mul(unit(sub(center,bridge)),.001));
        quad(m,lamp(.29,.76),lamp(.72,.76),lamp(.72,.86),lamp(.29,.86),'#ffd18d',.62,bridge);
      }
    }
    cap(m,plan.map((_,k)=>cabin(6,k)),ceramic,0,bridge);
    const vents=(z,w,len,y)=>{
      box(m,[0,y,z],[w,.024,len],'steel');
      box(m,[0,y+.013,z],[w*.91,.009,len*.92],'seam');
      for(let j=-5;j<=5;j++)box(m,[0,y+.019,z+j*len*.078],[w*.86,.007,len*.044],'gun');
    };
    vents(.099,.198,.243,.164);vents(-.24,.163,.128,.151);
    for(const s of [-1,1]){
      const x=s*.119;
      body(m,x,[[-.014,.021,.011,.149],[.013,.031,.026,.156],[.21,.031,.026,.156],[.246,.016,.009,.149]],trim,'steel');
      tube(m,[x,.181,.006],[x,.181,.218],.003,.003,gold,6);
      box(m,[x,.151,.695],[.051,.011,.083],'dark');
      box(m,[x,.154,.736],[.028,.009,.009],'amber',.62);
      box(m,[x,-.143,.63],[.072,.038,.146],'gun');
      box(m,[x,-.153,.704],[.038,.014,.011],'amber',.59);
      // Recessed medical stores along the keel.
      for(let j=0;j<4;j++){
        const z=-.342+j*.225;
        box(m,[x,-.151,z],[.115,.029,.203],'steel');
        box(m,[x,-.167,z],[.097,.009,.184],trim);
        box(m,[x,-.171,z+.049],[.052,.007,.013],'gun');
      }
    }
    for(const [z,y,height] of [[.243,.15,.282],[.455,.228,.324]]){
      tube(m,[0,y-.008,z],[0,y+.026,z],.008,.006,'gun',8);
      tube(m,[0,y+.023,z],[0,height,z],.0021,.0012,'edge',6);
    }
    curvedShell(m,0,[[.263,.002,.002,.188],[.27,.016,.016,.188],[.284,.021,.021,.188],[.298,.016,.016,.188],[.305,.002,.002,.188]],false,()=>ceramic);
    tube(m,[0,.146,.284],[0,.174,.284],.012,.009,'steel',9);
    body(m,0,[[-.881,.066,.081,.003],[-.837,.084,.092,.004],[-.773,.101,.093,.004]],trim,'steel','gun');
    for(const d of [-1,1]){
      box(m,[0,d*.036,-.884],[.108,.056,.013],'black');
      for(let i=-2;i<=2;i++)box(m,[0,d*.036+i*.009,-.893],[.098,.004,.008],'steel');
      box(m,[d*.067,.002,-.877],[.017,.113,.026],'gun');
      box(m,[d*.068,.003,-.891],[.008,.036,.008],'amber',.62);
    }
    return m;
  }
  function cruiserForedeck(m,stripe) {
    // Continuous throat from the forward bulkhead to the inside of the
    // docking lip. The hatch is behind the rim, visible at an oblique angle.
    const collar=(r,z,i)=>[r*Math.cos(i*TAU/24),.05+r*Math.sin(i*TAU/24),z];
    const profile=[[.145,1.987],[.138,2.027],[.119,2.04],[.097,2.04],[.089,2.03],[.089,1.996]];
    for(let i=0;i<24;i++)for(let j=1;j<profile.length;j++){
      const a=k=>collar(...profile[j-1],k),b=k=>collar(...profile[j],k);
      const col=['','steel','gun',i%4===0?'#cd9042':'edge','steel','seam'][j];
      quad(m,a(i),a(i+1),b(i+1),b(i),col,0,collar(.113,2.004,i+.5));
    }
    cylinderZ(m,0,.05,1.986,1.998,.092,.092,'black',24);
    for(let j=-2;j<=2;j++)box(m,[0,.05+j*.028,2],[.151-Math.abs(j)*.022,.022,.006],j?'gun':'steel');
    for(const side of [-1,1]){
      body(m,side*.171,[[1.66,.08,.083,.04],[1.97,.071,.075,.049],[2.057,.044,.046,.05]],'edge','gun','dark');
      cylinderZ(m,side*.171,.05,2.05,2.063,.04,.033,'seam',12);
      cylinderZ(m,side*.171,.05,2.06,2.067,.018,.015,'amber',12,.87);
      // Paired light housings on the forward ends of the outer galleries.
      const x=side*.48;
      body(m,x,[[1.31,.087,.094,0],[1.38,.068,.074,0],[1.405,.055,.055,0]],'steel','gun','dark');
      cylinderZ(m,x,0,1.401,1.411,.047,.043,'seam',16);
      cylinderZ(m,x,0,1.408,1.417,.027,.022,side<0?'red':'green',12,.77);
      (m.runningLights??=[]).push({pos:[x,0,1.42],side});
      // The conduit follows the sloped deck between the bridge and lock.
      const rail=[[.32,.147,.289],[.48,.147,.307],[1.31,.139,.252],[1.89,.102,.222]];
      const points=rail.map(([z,x,y])=>[side*x,y,z]);
      for(let i=1;i<points.length;i++)tube(m,points[i-1],points[i],.016,.016,'#937456',10);
      for(const [x,y,z] of points)box(m,[x,y-.025,z],[.046,.081,.047],'steel');
      box(m,[side*.043,.05,2.003],[.007,.124,.005],'steel');
    }
    body(m,0,[[.31,.073,.034,.282],[.51,.116,.062,.286],[1.26,.104,.058,.24],[1.71,.061,.028,.211]],'steel','dark','gun');
    for(let i=0;i<12;i++){
      const z=.54+i*.058,y=.348-(z-.51)*.067;
      box(m,[0,y,z],[.133,.019,.035],i===1||i===10?stripe:'seam');
      box(m,[0,y+.009,z-.012],[.14,.008,.009],'edge');
    }
  }
  function cruiserStern(m,hull,stripe){
    // chase-cruiser.webp, looking forward from the escort. Keep the four
    // refractory collars open. Each engine owns its own plume socket.
    const row=[-.405,-.135,.135,.405],back=-2.052;
    body(m,0,[[-1.992,.565,.183,.003],[-1.954,.595,.212,.003],[-1.73,.594,.208,.01],[-1.61,.55,.18,.013]],
      'steel','gun','dark','beveled');
    for(const x of row){
      engine(m,x,-.018,back,.121,hull,'#459bff',false,true);
      // Faceted ceramic tiles around a dark throat with recessed joints.
      const ring=(a,r,z)=>[x+r*Math.cos(a),-.018+r*Math.sin(a),z];
      for(let i=0;i<24;i++){
        const start=TAU*(i+.06)/24,end=TAU*(i+.94)/24;
        const a=ring(start,.106,-2.066),b=ring(end,.106,-2.066);
        const c=ring(end,.132,-2.053),d=ring(start,.132,-2.053);
        const inside=[x,-.018,-2.001];
        quad(m,a,b,c,d,i%3?'gun':'steel',0,inside);
        quad(m,d,c,ring(end,.133,-1.984),ring(start,.133,-1.984),'seam',0,inside);
        if(i%3===0)quad(m,ring(start,.112,-2.064),ring(end,.112,-2.064),
          ring(end,.116,-2.062),ring(start,.116,-2.062),'edge',0,inside);
      }
      body(m,x,[[-2.068,.086,.019,.132],[-2.025,.112,.036,.145],[-1.898,.12,.052,.157],[-1.56,.105,.028,.184]],
        hull,'steel','gun');
      box(m,[x,.142,-2.063],[.142,.018,.018],'seam');
      for(const dx of [-.048,.048])box(m,[x+dx,.142,-2.074],[.018,.006,.006],'amber',.42);
      for(let i=0;i<6;i++){
        const y=.2085+i*.00038,z=-1.88+i*.043;
        quad(m,[x-.064,y,z],[x+.064,y,z],[x+.064,y+.004,z+.022],[x-.064,y+.004,z+.022],i===4?stripe:'gun',0,[x,.15,z]);
      }
    }
    for(const x of [-.27,0,.27]){
      for(const s of [-1,1]){
        const y=s>0?.123:-.16;
        body(m,x,[[-2.087,.029,.024,y],[-2.045,.046,.055,y],[-1.94,.055,.065,y],[-1.77,.037,.049,y]],'steel','gun','dark');
        cylinderZ(m,x,y,-2.093,-2.084,.012,.014,'edge',8);
      }
    }
    for(const side of [-1,1]){
      const x=.626*side;
      body(m,x,[[-2.056,.066,.114,.012],[-2.005,.092,.158,.015],[-1.84,.106,.165,.018],[-1.58,.089,.147,.015],[-1.34,.053,.12,0]],
        hull,'steel','gun','beveled');
      box(m,[x,.01,-2.058],[.096,.18,.013],'black');
      for(let i=0;i<8;i++)box(m,[x,-.066+i*.022,-2.067],[.09,.008,.014],i%3?'gun':'steel');
      tube(m,[x+side*.093,-.052,-1.964],[x+side*.093,-.052,-1.538],.012,.012,'#aa7956',8);
      for(const z of [-1.9,-1.76,-1.62])cylinderZ(m,x+side*.093,-.052,z,z+.022,.017,.017,'gun',8);
    }
  }
  function greyfinRemnant(stern){
    return cached(stern?'greyfin-stern':'greyfin-plate',()=>{
      const m=mesh();
      if(stern){
        // The same four bells, scorched, without their running lights or plumes.
        cruiserStern(m,'#797571','#65514b');
        m.exhaust.length=0;m.e.fill(0);
        for(let i=2;i<m.p.length;i+=3)m.p[i]+=1.8;
        for(let i=0;i<m.c.length;i++)m.c[i]*=.66;
        box(m,[0,0,.164],[1.12,.366,.08],'seam');
        for(let i=-6;i<=6;i++){
          const x=i*.081,z=.28+.085*Math.sin(i*11);
          box(m,[x,0,(z+.19)/2],[.056,.27,z-.19],'gun');
          for(const sign of [-1,1]){
            const y=sign*.108;
            tube(m,[x,y,z],[x+.034*Math.cos(i),y*.61,z+.072],.014,.009,i%3?'steel':'#bd6640',6);
            box(m,[x,y*.6,z+.069],[.03,.016,.018],'#ff8e4f',.55);
          }
        }
      }else{
        const a=[-1,-.07,-.42],b=[.92,-.07,-.52],c=[.63,.16,.45],d=[-.73,.07,.24];
        // Share diagonal AC across both sides of the bent plate. Using BD
        // on the back produces two different surfaces as the plate rolls.
        quad(m,a,b,c,d,'steel');quad(m,a,d,c,b,'gun');
        tube(m,a,b,.063,.048,'dark',6);tube(m,a,d,.044,.027,'#965135',5);
      }
      m.surfaceTexture='art/material-hull.webp';m.materialScale=1.8;
      return m;
    });
  }
  // Wrap the wheelhouse glazing around a single set of chamfered frames.
  // The mullions, visor and sill all follow the same corner cuts.
  function cruiserBridge(m,hull,stripe){
    const center=[0,.628,-.69];
    const plan=[[-.212,.139],[.212,.139],[.296,.073],[.296,-.064],[.17,-.14],[-.17,-.14],[-.296,-.064],[-.296,.073]];
    const courses=[[.549,.57],[.588,.84],[.6,.97],[.611,.97],[.617,.89],[.65,.925],[.654,1],[.67,.98],[.684,.81]];
    const at=(i,j)=>[plan[i%8][0]*courses[j][1],courses[j][0],center[2]+plan[i%8][1]*courses[j][1]];
    for(let i=0;i<8;i++){
      for(let j=0;j<courses.length-1;j++){
        const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);
        if(j===7)wearQuad(m,a,b,c,d,hull,center);
        else quad(m,a,b,c,d,['steel','gun','edge','seam','black','gun','steel'][j],0,center);
        if(j!==4)continue;
        const n=unit(sub(mean([a,b,c,d]),center));
        const pane=(u,v)=>add(between(between(a,b,u),between(d,c,u),v),mul(n,.002));
        const count=i%4===0?8:3;
        for(let k=0;k<count;k++){
          const l=(k+.11)/count,r=(k+.89)/count,dark=(i+k*3)%7===2;
          quad(m,pane(l,.17),pane(r,.17),pane(r,.85),pane(l,.85),dark?'glass':(k+i)%6?'#75bad9':'amber',dark?.08:.48,center);
        }
      }
    }
    cap(m,plan.map((_,i)=>at(i,8)),'edge',0,center);
    for(const side of [-1,1]){
      // Yardarm, beacon, braced radio mast and antenna crossbar.
      const yard=[side*.401,.654,-.725],tip=add(yard,[0,.072,0]);
      tube(m,[side*.132,.56,-.725],yard,.022,.015,'gun',6);
      tube(m,[side*.265,.662,-.725],yard,.015,.01,'edge',5);
      tube(m,yard,tip,.016,.008,'steel',6);
      tube(m,tip,add(tip,[0,.019,0]),.011,.009,side<0?'red':'green',6,.83);
      (m.runningLights??=[]).push({pos:add(tip,[0,.015,0]),side});
      const x=side*.134,z=-.722;
      tube(m,[x*.61,.685,z],[x,.834,z],.019,.009,'gun',6);
      tube(m,[x,.67,z],[x,.804,z],.031,.023,'steel',8);
      tube(m,[x,.80,z],[x,1.028+(side>0?.043:0),z],.017,.006,'edge',6);
      for(const h of [.849,.924,.99]){
        box(m,[x,h,z],[.032,.008,.029],'#ae9062');
        box(m,[x+side*.023,h-.006,z],[.014,.008,.011],'edge');
      }
      // Power trunk and the bridge's lower observation gallery.
      box(m,[side*.233,.442,-.648],[.03,.056,.432],'dark');
      for(let i=0;i<7;i++)box(m,[side*.248,.44,-.83+i*.06],[.006,.022,.043],i===3?'amber':'ice',.4);
      tube(m,[side*.153,.301,-.13],[side*.153,.432,-.38],.024,.024,'#9b785a',7);
    }
    body(m,0,[[-.799,.081,.029,.702],[-.742,.099,.063,.703],[-.65,.096,.055,.708],[-.602,.058,.039,.697]],'steel','gun');
    box(m,[0,.755,-.699],[.155,.029,.093],mix(stripe,'gun',.75));
    cylinderZ(m,0,.723,-.629,-.59,.029,.031,'seam',10);
    cylinderZ(m,0,.723,-.596,-.587,.019,.016,'ice',8,.61);
  }
  function cruiserGallery(m,s,j,z,reach){
    // Inset each bank into the tapered flank. World-aligned panes on the
    // original flat boxes stood proud of the narrowing bow and stern.
    const slope=z<-.55?.037:z<.7?-.088:-.159;
    const at=(dz,y,out)=>[s*(.48+reach+dz*slope+out),y,z+dz];
    const inside=at(0,0,-.08);
    const band=(a,b,h,k,out,col,em=0)=>quad(m,at(a,h,out),at(b,h,out),at(b,k,out),at(a,k,out),col,em,inside);
    const edge=[[-.134,-.036],[.134,-.036],[.134,.048],[-.134,.048]];
    for(let i=0;i<4;i++){
      const [a,b]=edge[i],[c,d]=edge[(i+1)%4];
      quad(m,at(a,b,.026),at(c,d,.026),at(c*1.12,d*1.13,-.009),at(a*1.12,b*1.13,-.009),i===2?'edge':'steel',0,inside);
    }
    band(-.134,.134,-.036,.048,.026,'dark');
    band(-.132,.132,.032,.045,.027,'#917055');
    for(let k=0;k<4;k++){
      const a=-.115+k*.06;
      const dark=(k+j)%5===1,warm=(k+2*j)%4<2;
      band(a,a+.045,-.01,.019,.028,dark?'#48718a':warm?'#ffac54':'#99c9e5',dark?.12:warm?.35:.39);
    }
  }
  function cruiserServiceDeck(m,hull,stripe){
    // The raised drive access spine runs to the back of the bridge. Keep
    // the tail inside the four open nozzles' existing protective fairings.
    body(m,0,[[-2.015,.102,.028,.215],[-1.917,.137,.051,.248],[-1.61,.139,.057,.285],[-1.025,.13,.048,.314]],hull,'steel','dark');
    for(let i=0;i<4;i++){
      const y=.313+i*.017,z=-1.85+i*.217;
      box(m,[0,y-.021,z],[.177,.047,.164],'gun');
      box(m,[0,y+.003,z],[.15,.012,.136],i===1?stripe:'edge');
      box(m,[0,y+.011,z-.034],[.11,.006,.021],'seam');
    }
    for(const s of [-1,1]){
      const x=s*.236;
      body(m,x,[[-1.93,.055,.029,.204],[-1.64,.076,.055,.251],[-1.051,.074,.045,.284],[-.96,.045,.027,.302]],'steel','gun');
      tube(m,[x,.29,-1.656],[x,.33,-1.039],.018,.018,'#926447',7);
      for(let j=0;j<5;j++)box(m,[x,.292+.008*j,-1.613+.122*j],[.118,.054,.022],'gun');
      // Interrupted guardrails wrap the service catwalk between the gun
      // pits. The stanchions follow the slope down toward the forecastle.
      const deck=z=>.20-.032*Math.max(0,z+.55);
      for(const [start,end] of [[-1.386,-.884],[-.403,.341]]){
        const x=s*.605;
        for(let i=0;i<6;i++){
          const z=start+(end-start)*i/5;
          box(m,[x,deck(z),z],[.008,.119,.008],i%2?'steel':'edge');
        }
        for(const h of [.026,.058])tube(m,[x,deck(start)+h,start],[x,deck(end)+h,end],.005,.005,'#ac977d',4);
      }
      // Two drum winches recessed into the forward plating, with narrow
      // warning bands at the exposed ends of each one.
      for(const z of [-.338,.062]){
        const y=.262,x=s*.337;
        box(m,[x,y,z],[.092,.123,.139],'gun');
        tube(m,[x,y+.047,z],[x+s*.094,y+.047,z],.048,.048,'steel',8);
        tube(m,[x+s*.066,y+.047,z],[x+s*.082,y+.047,z],.049,.049,'#976745',8);
        tube(m,[x+s*.092,y+.047,z],[x+s*.101,y+.047,z],.031,.028,'dark',8);
      }
      // Recessed belly launch racks with split shutters and guide lamps.
      const lane=s*.184;
      body(m,lane,[[-1.31,.067,.031,-.224],[-1.194,.096,.057,-.242],[.97,.087,.042,-.235],[1.18,.038,.022,-.208]],'gun','steel','dark');
      for(let i=0;i<6;i++){
        const z=-1.003+.336*i,y=-.295+.00335*i;
        box(m,[lane,y,z],[.118,.017,.259],i===4?stripe:'steel');
        box(m,[lane,y-.009,z],[.012,.006,.255],'dark');
        box(m,[lane+s*.039,y-.009,z+.102],[.019,.006,.018],i===5?'amber':'ice',.55);
      }
    }
  }
  const fleetKeel=[[-1.98,.25,.20,.02],[-1.68,.51,.26,.03],[-.79,.68,.28,.02],[.47,.57,.27,.02],[1.33,.40,.23,0],[1.99,.25,.15,.05]];
  const fleetSponson=[[-1.81,.16,.12,-.02],[-1.63,.26,.17,-.02],[-.55,.30,.20,0],[.70,.19,.15,.01],[1.33,.09,.10,0]];
  function stationSize(rings,z){
    const i=rings.findIndex(q=>q[0]>=z),a=rings[i-1],b=rings[i],t=(z-a[0])/(b[0]-a[0]);
    const [,w,h,y]=a.map((v,j)=>v+(b[j]-v)*t);
    return [w,h,y];
  }
  // Keep the live plating, bridge and exhaust housings on their respective
  // sides of each shear plane. Ribs and exposed conduits close all three
  // pressure sections independently, including the outer pontoons.
  function frostlineWreck(index,group){
    return cached('frostline-'+index+'-'+group,()=>{
      const source=ship(index,'#8e715d'),october=index===36;
      const cuts=october?[-1.19,.49]:[-1.49,.86];
      // The folded material comes out of the destroyed span. Keep each
      // lip inside its half of that span, even at the instant of release.
      const recess=.105;
      const aft=group?cuts[group-1]+recess:null,fore=group<2?cuts[group]-recess:null;
      let m=source;
      if(aft!=null)m=sliceHull(m,true,aft);
      if(fore!=null)m=sliceHull(m,false,fore);
      m.surfaceTexture=source.surfaceTexture;m.materialScale=source.materialScale;
      m.canvasDepth=m.canvasAssembly=m.canvasLitHull=true;
      const random=rng(279+index*17+group);
      for(let i=0;i<m.e.length;i++){
        const z=m.p[3*i+2],gap=Math.min(Math.abs(z-(aft??-3)),Math.abs(z-(fore??3)));
        // The forepeak crumples against October's sloping side.
        if(!october&&group===2&&z>1.53)m.p[3*i+2]-=(z-1.53)*.24;
        const shade=.42+.44*Math.min(1,gap*3.6);
        for(let j=3*i;j<3*i+3;j++)m.c[j]*=shade;
        // The severed drives are cold. A few emergency circuits remain.
        if(z< -1.66&&m.e[i]>0){
          m.e[i]=0;
          for(let j=3*i;j<3*i+3;j++)m.c[j]*=.19;
        }else m.e[i]*=.52;
      }
      for(const [z,dir] of [[aft,-1],[fore,1]]){
        if(z==null)continue;
        for(const side of [-1,0,1]){
          const x=side*(october?.65:.48),[w,h,y]=stationSize(side?fleetSponson:fleetKeel,z);
          const at=(u,v,d)=>[x+w*u,y+h*v,z+dir*(d<=0?d:recess*(1-Math.exp(-d*14)))];
          cap(m,section.map(([u,v])=>at(u,v,0)),'seam',0,at(0,0,-1));
          // Buckled skins pull away from the hull perimeter. Give each
          // broken lip different depths, with a dark reverse and raw edge.
          const broken=(a,b,c,d,col)=>{
            quad(m,a,b,c,d,col);quad(m,a,d,c,b,'#382a27');
          };
          for(let j=0;j<8;j++){
            const edge=section[j],next=section[(j+1)%8];
            const count=Math.ceil(Math.hypot((edge[0]-next[0])*w,(edge[1]-next[1])*h)*10);
            const rim=(t,r,d)=>at((edge[0]+(next[0]-edge[0])*t)*r,(edge[1]+(next[1]-edge[1])*t)*r,d);
            for(let k=0;k<count;k++){
              const d=.036+.19*random()**2,t=k/count,u=(k+.96)/count;
              const bend=.68+random()*.66;
              const a=rim(t,.99,-.006),b=rim(u,.99,-.006);
              const c=rim(u-.08/count,bend,.73*d),q=rim(t+.05/count,bend+.15,d);
              const c2=rim(u,1.02,.029),q2=rim(t,1.02,.029);
              broken(a,b,c2,q2,'#51453f');
              broken(q2,c2,c,q,random()>.5?'#70605b':'#493d38');
              if(random()<.48)tri(m,q,c,rim((t+u)*.5,bend-.24,d+.027),'#865335');
            }
          }
          // Crushed transverse frames with the coolant headers exposed.
          for(let i=-4;i<=4;i++){
            const u=i*.19,height=.51+.34*random(),depth=.02+.084*random();
            const a=at(u,-height,-.008),b=at(u+.19*(random()-.5),.15,depth);
            const end=at(u+.36*(random()-.5),height,.12*random());
            tube(m,a,b,.018,.022,'gun',5);
            tube(m,b,end,.021,.012,random()>.47?'#965d36':'#746d63',6);
            if(random()<.32)continue;
            const side=i<0?-1:1;
            const cable=at(u-side*.14,random()-.5,depth+.027);
            tube(m,b,cable,.011,.009,'#241c1b',6);
            tube(m,cable,at(u-side*.27,.44-random(),.035),.009,.006,'#995025',6);
          }
          for(let k=0;k<6;k++){
            const u=(random()-.5)*1.29,v=(random()-.5)*1.14;
            const radius=.014+.037*random(),reach=.02+random()*.058;
            const col=k%2?'#625445':'#312c2b';
            tube(m,at(u,v,-.028),at(u,v,reach),radius*1.23,radius,col,9);
            tube(m,at(u,v,reach),at(u,v,reach+.007),radius*.81,radius*.79,k%3?'black':'#f79438',9,k%3?0:.84);
          }
        }
      }
      return m;
    });
  }
  // October. The outboard armour, heat exchangers and observation galleries
  // share the stations of the pressure hull, including the bow taper.
  function blockadeShip(m,stripe){
    const iron='#374553',plate='#8897a1',trim='#b78049',voids='#111920';
    m.surfaceTexture='art/material-hull.webp';m.materialScale=2.25;
    m.canvasAssembly=m.canvasDepth=m.canvasLitHull=true;
    const shape=fleetSponson;
    for(const sign of [-1,1]){
      const x=sign*.65;
      body(m,x,shape,plate,iron,'dark','beveled');
      // Alternating banks of service louvres and inspection ports wrap
      // the shoulder. Sample both ends of each plate to avoid floating trim.
      function skin(z,v,rise){
        const [w,h,y]=stationSize(shape,z);
        return [x+sign*(w*(1-.37*Math.max(0,v-.36)/.64)+rise),y+v*h,z];
      }
      function strip(z,d,lo,hi,off,col,light=0){
        quad(m,skin(z,lo,off),skin(z+d,lo,off),skin(z+d,hi,off),skin(z,hi,off),col,light,[x,0,z]);
      }
      for(let j=0;j<13;j++){
        const z=-1.605+j*.21;
        strip(z,.198,-.28,.24,.013,voids);
        strip(z,.198,-.29,-.22,.017,'edge');
        if(j%3===1){
          for(let k=0;k<6;k++)strip(z+.012+k*.03,.015,-.18,.22,.019,'steel');
        }else{
          strip(z+.009,.181,-.13,.19,.016,iron);
          for(let k=0;k<5;k++)strip(z+.018+k*.035,.021,-.065,.056,.019,
            (j+2*k)%5?'#ffc580':'ice',(j*5+k)%7?.82:.15);
        }
        if(j===1||j===9){
          strip(z,.115,.36,.98,.018,trim);strip(z,.115,-.3,.36,.02,trim);
          for(let k=0;k<3;k++)strip(z+.007+k*.038,.014,.36,.98,.021,iron);
        }else if(j%3===0){
          strip(z,.162,.43,.91,.017,voids);
          for(let k=0;k<7;k++)strip(z+.01+k*.021,.008,.46,.88,.022,'steel');
        }
        const [w,h,y]=stationSize(shape,z+.09),top=y+h,dx=x+sign*w*.12;
        const span=Math.min(w*.89,.206);
        box(m,[dx,top+.015,z+.087],[span,.056,.17],j%4===1?stripe:iron);
        box(m,[dx,top+.046,z+.087],[span*.92,.013,.161],voids);
        for(let k=-2;k<=2;k++)
          box(m,[dx+span*k*.175,top+.061,z+.087],[span*.106,.032,.134],j%4===1?trim:'edge');
        if(j%4===1)for(let k=0;k<5;k++)
          box(m,[dx+sign*span*.504,top+.012,z+.03+k*.029],[.01,.05,.011],trim);
      }
      // Pipes, interrupted by the two servo rings for the live batteries.
      for(let j=0;j<8;j++){
        const z=-1.4+j*.312;
        if(sign*z>.38&&sign*z<.83)continue;
        const cx=.475*sign;
        box(m,[cx,.163,z],[.177,.105,.266],iron);
        for(const k of [-1,1]){
          const px=cx+k*.035;
          cylinderZ(m,px,.22,z-.133,z+.133,.032,.032,'steel',9);
          for(const dz of [-.11,.085])cylinderZ(m,px,.22,z+dz,z+dz+.024,.039,.039,j%3?'dark':trim,9);
        }
      }
      const seat=sign>0?.62:-.65;
      tube(m,[sign*.43,.116,seat],[sign*.43,.232,seat],.17,.142,iron,20);
      tube(m,[sign*.43,.228,seat],[sign*.43,.24,seat],.144,.137,trim,20);
      // Nozzle housings nest in the broad aft shoulder. A shadow gap
      // separates the ceramic collars from the armoured outer pontoon.
      const bell=sign*.36;
      cylinderZ(m,bell,.02,-1.82,-1.54,.177,.203,iron,24);
      for(let i=0;i<16;i++){
        const a=i*TAU/16,dx=Math.cos(a)*.174,y=.02+Math.sin(a)*.174;
        tube(m,[bell+dx,y,-1.816],[bell+dx*1.1,y,-1.655],.014,.022,i%3?'steel':trim,5);
      }
      engine(m,bell,.02,-1.83,.157,plate,'ice');
      box(m,[x,-.023,-1.81],[.245,.155,.018],iron);
      for(let k=-2;k<=2;k++){
        box(m,[x+k*.044,-.026,-1.825],[.035,.125,.018],voids);
        for(let j=0;j<3;j++)box(m,[x+k*.044,-.072+j*.044,-1.837],[.031,.009,.01],j===2&&k===0?'amber':'steel',j===2&&k===0?.7:0);
      }
      for(let j=0;j<6;j++){
        const z=-1.14+j*.35;
        box(m,[sign*.32,-.204,z],[.226,.091,.308],iron);
        for(let k=0;k<4;k++)box(m,[sign*.32,-.251,z-.104+k*.068],[.2,.024,.031],k?'steel':stripe);
      }
    }
    // Three protected command levels, with black recesses behind the
    // windows. Both ends are visible as the camera passes the bridge.
    for(const [i,[z,w,h,d,y]] of [[-.54,.64,.17,1.04,.29],[-.64,.48,.13,.60,.43],[-.68,.35,.12,.31,.54],[-.73,.59,.075,.20,.635]].entries()){
      const a=z-d*.5,b=z+d*.5;
      body(m,0,[[a,w*.34,h*.36,y],[a+d*.115,w*.5,h*.50,y],
        [b-d*.18,w*.48,h*.50,y],[b,w*.30,h*.35,y]],plate,iron,'gun');
      box(m,[0,y+h*.49,z],[w*.84,.019,d*.77],i===1?stripe:'steel');
      for(const sign of [-1,1]){
        const end=sign<0?a:b,width=w*(sign<0?.65:.57);
        box(m,[0,y,end+sign*.004],[width,.042,.016],voids);
        const n=2*Math.floor(width/.067)+1;
        for(let j=0;j<n;j++)box(m,[(j-(n-1)/2)*width/n,y,end+sign*.016],
          [width*.61/n,.016,.009],(j+i)%3?'#ffcf8d':'#c7ecff',.97);
        box(m,[0,y+.024,end+sign*.006],[width+.012,.009,.043],i===1?trim:'steel');
        for(let j=0;j<5;j++){
          const x=sign*w*(.496-j*.003);
          box(m,[x,y,a+d*(.2+j*.13)],[.017,.029,d*.095],voids);
          box(m,[x+sign*.01,y,a+d*(.2+j*.13)],[.008,.012,d*.066],j===2?'amber':'ice',.73);
        }
      }
    }
    for(const [x,top] of [[-.182,.928],[.013,1.086],[.176,.99]]){
      tube(m,[x,.663,-.73],[x,top,-.73],.021,.006,iron,10);
      for(let i=0;i<4;i++){
        const y=.692+(top-.695)*i/4;
        tube(m,[x,y,-.73],[x,y+.022,-.73],.023-.0035*i,.023-.0035*i,i===1?trim:'edge',8);
      }
      tube(m,[x,top,-.73],[x,top+.012,-.73],.008,.006,x<0?'red':'ice',8,1.2);
    }
    cylinderZ(m,0,-.045,-1.997,-1.73,.187,.246,'gun',28);
    engine(m,0,-.045,-2,.167,plate,'ice');
    return m;
  }
  function capital(variant,faction) {
    if(variant===2)return nightFerry(faction);
    const m=mesh(),hull='#b4babd',stripe=faction||'#657c91';
    body(m,0,fleetKeel,hull,'steel','gun','beveled');
    if(variant===1)return blockadeShip(m,stripe);
    m.surfaceTexture='art/material-hull.webp';m.materialScale=1.8;
    cruiserForedeck(m,stripe);cruiserStern(m,hull,stripe);
    for(const s of [-1,1]) {
      const width=.48;
      body(m,s*width,fleetSponson,mix(hull,'steel',.15),'gun','gun',true);
      for(let j=0;j<8;j++){
        const z=-1.36+j*.324;
        // Follow the taper of the outboard hull under each deckhouse.
        const u=Math.max(0,z+.55),x=s*width,y=.176-u*.043;
        const reach=z<-.55?.30+(z+.55)*.037:z<.70?.30-u*.088:.19-(z-.70)*.159;
        cruiserGallery(m,s,j,z,reach);
        // Match the live rotating cradles at (+.43,.24,.62) and
        // (-.43,.24,-.65). Never put fixed barrels through a moving gun.
        if(j===2||j===6){
          const forward=j===6,gun=forward===(s===1),cx=s*(gun?.43:.526),cz=forward?.62:-.65;
          const paint=mix(stripe,'#254d3c',.6);
          tube(m,[cx,.133,cz],[cx,.215,cz],gun?.181:.142,gun?.178:.135,paint,12);
          tube(m,[cx,.209,cz],[cx,gun?.23:.268,cz],gun?.181:.141,gun?.169:.101,paint,12);
          if(!gun){
            tube(m,[cx,.259,cz],[cx,.274,cz],.104,.105,'gun',12);
            body(m,cx,[[cz-.08,.055,.021,.282],[cz-.051,.081,.034,.282],[cz+.08,.069,.021,.282]],paint,'gun');
          }
          continue;
        }
        const dz=z+(j===3?.054:j===7?.036:0);
        body(m,x,[[dz-.139,.113,.029,y],[dz-.087,.115,.055,y],[dz+.081,.114,.051,y],[dz+.133,.086,.024,y]],hull,'steel','gun');
        box(m,[x,y+.053,dz],[.136,.013,.117],'dark');
        for(const slit of [-.035,0,.035])box(m,[x,y+.063,dz+slit],[.128,.009,.016],'edge');
      }
    }
    for(const [z,w,h,d,y] of [[-.54,.64,.17,1.04,.29],[-.64,.48,.13,.60,.43],[-.68,.35,.12,.31,.54],[-.73,.59,.075,.20,.635]]) {
      if(y>.6)continue;
      const end=d*.5;
      body(m,0,[[z-end,w*.34,h*.36,y],[z-end*.73,w*.5,h*.50,y],
        [z+end*.64,w*.48,h*.50,y],[z+end,w*.30,h*.35,y]],hull,mix(hull,'steel',.5),'gun');
    }
    m.canvasAssembly=m.canvasDepth=m.canvasLitHull=true;
    cruiserBridge(m,hull,stripe);
    cruiserServiceDeck(m,hull,stripe);
    return m;
  }
  function nomad(large) {
    const m=mesh(),count=large?5:3,skin=large?'#545475':'#66688a',mantle='#484a69',rib='#898aaa',vein='#c2c1f1';
    m.surfaceTexture='art/material-choir.webp';
    const spine=[[-1.65,.085,.08,0],[-1.10,.30,.20,.02],[-.42,.41,.28,.04],[.28,.37,.31,.06],[.95,.26,.22,.07],[1.65,.13,.11,.04],[2,.018,.018,.01]];
    curvedShell(m,0,spine,false,(row,k,n)=>k>n*.50?mantle:row===1||row===4?mix(skin,rib,.24):skin);
    // Preserve the fabrication boundaries. A rupturing prototype uses
    // these same vertices, normals and material coordinates in flight.
    if(large)m.forgeCuts=[0,m.p.length];
    const arm=[[-1.92,.013,.018,1.09],[-1.48,.105,.083,1.05],[-1.02,.187,.162,.90],[-.54,.218,.181,.67],[-.14,.198,.16,.54],[.24,.151,.14,.50],[.58,.096,.104,.49],[.88,.048,.055,.55],[1.07,.012,.022,.63]];
    for(let k=0;k<count;k++){
      const angle=TAU*k/count+Math.PI/2,axis=[Math.cos(angle),Math.sin(angle),0],tangent=[axis[1],-axis[0],0];
      const start=m.p.length;
      // The sweep is expressed in the arm's own frame. Continuous normals carry
      // light from the crown down to the thin recurved edge.
      const at=curvedShell(m,0,arm,false,(row,segment,n)=>{
        if(segment>n/2)return mix(mantle,'#494356',.25);
        return row%3===1?mix(skin,rib,.21):skin;
      });
      for(const side of [-1,1]){
        for(let j=1;j<arm.length-2;j++){
          const theta=side>0?.53:Math.PI-.53;
          const a=at(arm[j],theta),b=at(arm[j+1],theta);
          tube(m,a,b,j===1?.010:.014,j>4?.009:.014,rib,8);
          const c=at(arm[j],theta+side*.19),d=at(arm[j+1],theta+side*.19);
          tube(m,c,d,.006,.006,vein,6,.42);
        }
      }
      if(large)m.forgeCuts.push(m.p.length);
      for(let j=2;j<6;j++){
        const row=arm[j],height=row[3],z=row[0];
        // Swept attachment ribs connect to the keel and leave open channels between them.
        tube(m,[0,.20,z+.21],[0,height-row[2]*.58,z-.06],.085,.105,mantle,15);
        for(const side of [-1,1]){
          const root=[side*.045,.23,z+.20],knee=[side*.092,height*.72,z+.08],tip=[side*row[1]*.78,height-.04,z-.07];
          tube(m,root,knee,.033,.052,'#6b6c89',10);
          tube(m,knee,tip,.052,.025,rib,10);
        }
      }
      for(let i=start;i<m.p.length;i+=3){
        for(const v of [m.p,m.n]){
          const x=v[i],y=v[i+1];v[i]=tangent[0]*x+axis[0]*y;v[i+1]=tangent[1]*x+axis[1]*y;
        }
      }
      if(large)m.forgeCuts.push(m.p.length);
      m.exhaust.push({x:axis[0]*1.05,y:axis[1]*1.05,z:-1.48,r:.07});
    }
    return m;
  }
  // A true open annulus: inner surfaces, side walls, and end faces are individually oriented.
  function ring(m,R,thick,depth,segments,col,axis='z',center=[0,0,0],start=0,end=TAU,em=0) {
    const pt=(a,r,d) => add(center,axis==='z'?[Math.cos(a)*r,Math.sin(a)*r,d]:axis==='x'?[d,Math.cos(a)*r,Math.sin(a)*r]:[Math.cos(a)*r,d,Math.sin(a)*r]);
    for(let i=0;i<segments;i++) {
      const a=start+(end-start)*i/segments,b=start+(end-start)*(i+1)/segments,Ri=R-thick,h=depth/2;
      const p=[pt(a,R,-h),pt(b,R,-h),pt(b,R,h),pt(a,R,h),pt(a,Ri,-h),pt(b,Ri,-h),pt(b,Ri,h),pt(a,Ri,h)];
      const inside=mean(p);for(const f of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[3,2,6,7]])quad(m,p[f[0]],p[f[1]],p[f[2]],p[f[3]],col,em,inside);
      if(i===0)quad(m,p[0],p[3],p[7],p[4],col,em,inside);
      if(i===segments-1)quad(m,p[1],p[2],p[6],p[5],col,em,inside);
    }
  }
  function choirGate(simple=false) {
    const m=mesh(),steps=simple?20:64;
    m.choirCollar=true;
    const point=(a,r,z)=>[Math.cos(a)*r,Math.sin(a)*r,z];
    // Each crown turns slightly as it grows. Sample the same shell for
    // the nacre plates, recessed channels and copper veins on both cheeks.
    function shell(u,t,side,lift=0){
      const wave=Math.sin(Math.PI*u)**4;
      const bore=1.29+.10*Math.cos(TAU*u),rim=1.65+1.35*wave;
      const angle=Math.PI/2+TAU*u/3+(.03+.17*wave)*t;
      const arch=.24+.44*wave;
      return point(angle,bore+(rim-bore)*t,side*(lift+arch*(.49+.39*Math.sin(Math.PI*t)+.10*(1-t))));
    }
    const core=(u,t)=>between(shell(u,t,1),shell(u,t,-1),.5);
    const strips=simple?[0,.16,.76,1]:[0,.048,.092,.15,.24,.39,.58,.78,.95,1];
    const shellColors=simple?['#476766','#657873','#93795c']:
      ['#b59566','#233f3d','#558782','#213232','#5f766f','#738378','#596762','#3b504d','#a08054'];
    for(let j=0;j<steps*3;j++){
      const u=j/steps,v=(j+1)/steps,mid=(u+v)*.5;
      for(const edge of [0,1]){
        quad(m,shell(u,edge,-1),shell(v,edge,-1),shell(v,edge,1),shell(u,edge,1),
          edge?'#37403e':'#204440',0,core(mid,edge?.76:.2));
      }
      for(const side of [-1,1]){
        for(let i=1;i<strips.length;i++){
          const a=strips[i-1],b=strips[i];
          quad(m,shell(u,a,side),shell(v,a,side),shell(v,b,side),shell(u,b,side),
            shellColors[i-1],0,core(mid,(a+b)*.5));
        }
        // The light sits in the lip, with a return strip on the inside of
        // the bore. Broken lengths make the direction of travel legible.
        const gap=simple?.10:.035,lo=u+gap/steps,hi=v-gap/steps;
        const bead=(along,t)=>shell(along,t,side,.009);
        quad(m,bead(lo,.055),bead(hi,.055),bead(hi,.084),bead(lo,.084),
          j%4?'#55d4ad':'#bcf8cf',.42,core(mid,.07));
      }
      if(simple)continue;
      const lining=(u,z)=>{
        const p=shell(u,0,1);
        return [p[0]*.994,p[1]*.994,p[2]*z];
      };
      for(const z of [-.74,0,.74]){
        quad(m,lining(u,z-.075),lining(v,z-.075),lining(v,z+.075),lining(u,z+.075),
          z===0?'#72dab0':'#b8905f',z===0?.24:0,core(mid,.2));
      }
      if(j%2===0)quad(m,lining(u,-.61),lining(u+.006,-.61),lining(u+.006,.61),lining(u,.61),
        '#997855',0,core(mid,.2));
    }
    if(simple){
      m.canvasTileScale=.73;
      // The projector can see the opening before the full casting loads.
      // Store its contours once in model space, including both cheeks.
      m.choirWire=[];
      for(const side of [-1,1]){
        for(const t of [0,1])m.choirWire.push(Array.from({length:97},(_,k)=>shell(k/32,t,side)));
        for(let k=0;k<12;k++)m.choirWire.push([0,.24,.58,1].map(t=>shell(k/4,t,side)));
      }
      return m;
    }
    // The raised veins cross the inset lamps at grazing angles. Sorting
    // by triangle centre drops pieces of the lip on the approach.
    m.canvasDepth=true;
    m.closedSolids=true;
    // Overlapping scales standing proud of the dark base. Cross sections
    // terminate under rolled edges, including along the narrow saddle.
    for(const side of [-1,1])for(let arm=0;arm<3;arm++){
      for(let i=0;i<24;i++){
        const center=arm+(i+.5)/24;
        const bend=Math.sin(TAU*center)*.039;
        const span=Math.sin(Math.PI*center)**4;
        const profile=(f,w)=>{
          const u=center+bend*f+w*(.020-.001*f);
          const t=.19+(.74+.024*Math.sin(Math.PI*i/2))*f;
          const height=(.012+.021*span)*Math.sin(Math.PI*(.05+.90*f));
          return shell(u,t,side,.006+height*(1-w*w));
        };
        for(let k=0;k<8;k++){
          const a=k/8,b=(k+1)/8;
          for(const w of [-1,1]){
            const p=profile(a,w),q=profile(b,w),r=profile(b,0),s=profile(a,0);
            const inside=core(center,.5);
            quad(m,p,q,r,s,tint(w===1?'#617872':'#546f68',.91+.05*Math.cos(i*2.1)),0,inside);
          }
          if(i%2===0){
            const vein=(x,w)=>add(profile(x,w),[0,0,side*.006]);
            quad(m,vein(a,-.13),vein(b,-.13),vein(b,.13),vein(a,.13),'#b79257',0,core(center,.5));
          }
        }
        // Bronze saddles follow the fold of alternate plates. Their feet
        // sink into the scale, with an inlaid running light at the ridge.
        if(i%2===0&&span>.045&&Math.abs(i-11.5)>2){
          const inside=core(center,.5);
          for(const f of [.23+.075*Math.sin(2.1*i),.73+.048*Math.cos(1.4*i)]){
            const lug=(w,d,h)=>add(profile(f+d,w),[0,0,side*h]);
            for(const sign of [-1,1]){
              const toe=sign*.79;
              const edge=(x,d)=>lug(x*toe,d,.024-.028*x);
              for(const s of [-1,1])quad(m,edge(0,s*.023),edge(1,s*.014),
                lug(toe,s*.028,-.009),lug(0,s*.045,.001),'#463a2b',0,inside);
              quad(m,edge(0,-.023),edge(0,.023),edge(1,.014),edge(1,-.014),
                sign>0?'#ceaa78':'#917147',0,inside);
            }
            quad(m,lug(-.16,-.014,.025),lug(-.16,.014,.025),lug(.16,.014,.025),
              lug(.16,-.014,.025),'#91efc5',.18,inside);
          }
        }
      }
      // Three long keels split around a light well. The bronze spines follow
      // the changing curvature of the crown all the way into the collar.
      const at=(f,w,lift=0)=>shell(arm+.5+w,.12+.86*f,side,.08+lift);
      for(const sign of [-1,1]){
        for(let k=0;k<24;k++){
          const line=(f,edge)=>{
            const width=.007+.029*Math.sin(Math.PI*f)**2;
            const flare=.041*Math.sin(Math.PI*f)**3;
            return at(f,sign*(width+edge*.012+flare),edge===0?.047:-.045);
          };
          const a=k/24,b=(k+1)/24,inside=core(arm+.5,.5);
          for(const edge of [-1,1])quad(m,line(a,0),line(b,0),line(b,edge),line(a,edge),
            edge>0?'#a6855b':'#48514b',0,inside);
        }
      }
      // A stepped channel between the spines narrows at both ends.
      // All of its edges are in shell coordinates, including the undercut.
      const lip=[[-1,-.09],[-.90,.002],[-.81,.01],[-.73,-.015],[-.51,-.015],
                 [-.42,.024],[-.29,.045],[-.2,.020],[0,.025]];
      const stain=['#2f423f','#bf9c62','#71573b','#182c2d','#436464','#98a797','#30544d','#58e0be'];
      for(const sign of [-1,1])for(let k=0;k<32;k++){
        const edge=(n,i)=>{
          const f=.055+.89*n/32,s=Math.sin(Math.PI*(.03+.94*n/32));
          const [w,h]=lip[i];
          return at(f,sign*w*(.003+.070*s*s),h-.058*(1-s));
        };
        for(let i=0;i<lip.length-1;i++){
          const emit=i===7&&k%4===1?.27:0;
          const color=i===7&&!emit?'#163538':stain[i];
          quad(m,edge(k,i),edge(k+1,i),edge(k+1,i+1),edge(k,i+1),color,emit,core(arm+.5,.5));
        }
      }
    }
    return m;
  }
  // Rebuilt jump infrastructure uses metre-sized parts. Its armour panels,
  // seams and cable looms are authored around the measured transit clearance.
  function builtGateGun(part){
    const m=mesh(),steel='#616e73',edge='#87918f',iron='#37434b';
    if(part==='ring foundation'){
      tube(m,[0,-8,0],[0,-.02,0],6.1,5.2,steel,16);
    }else if(part==='shoe'){
      tube(m,[0,-.02,0],[0,.75,0],5.19,5.19,iron,18);
      tube(m,[0,.75,0],[0,3.35,0],5.19,4.05,steel,18);
      for(const x of [-2.25,2.25])box(m,[x,3.85,0],[1.8,3.3,5.6],edge);
    }else if(part==='barrel'){
      box(m,[0,0,-.65],[2.61,2.27,5.28],iron);
      tube(m,[0,0,1.85],builtGateGunBore,.94,.49,steel,12);
      tube(m,[0,0,7.8],[0,0,9.6],.80,.72,edge,12);
    }else{
      // The eight stern slots share four radial ribs. Their outer faces end
      // at the original opposed mounting planes and their roots reach the spar.
      for(let i=2;i<10;i+=2){
        const [left]=builtGateGunSeats[i],[right]=builtGateGunSeats[i+1];
        const mid=between(left,right,.5),out=unit([mid[0],mid[1],0]),across=unit(sub(right,left));
        const at=(x,h,z)=>add(add(add(mid,mul(across,x)),mul(out,h)),[0,0,z]);
        const w=Math.hypot(...sub(right,left))*.5;
        const face=(half,h0,h1,z0,z1)=>[at(-half,h0,z0),at(half,h0,z0),at(half,h1,z1),at(-half,h1,z1)];
        const fore=face(w,-54,8,-23,-7.5),aft=face(w,-54,8,34,8);
        const inside=mean([...fore,...aft]);
        for(let j=0;j<4;j++){const n=(j+1)%4;quad(m,fore[j],fore[n],aft[n],aft[j],j%2?steel:iron,0,inside)}
        cap(m,fore,edge,0,inside);cap(m,aft,steel,0,inside);
      }
      for(let i=0;i<2;i++){
        const [seat,up]=builtGateGunSeats[i];tube(m,add(seat,mul(up,-34)),seat,8.2,5.6,steel,12);
      }
    }
    return m;
  }

  function builtGate(part){
    const m=mesh(),steel='#56616a',dark='#283039',panel='#848681',edge='#a9aba0',copper='#886e52';
    // The gates are almost a kilometre long. Give each service bay its own
    // sheet instead of stretching the steel across the length of a spar.
    m.surfaceTexture='art/material-hull.webp';m.surfaceAtlas='art/built-gate-cladding.webp';m.materialScale=.035;m.uv=[];
    let sequence=0;
    function skin(vertices,tile,color,inside){
      const start=m.p.length;
      quad(m,...vertices,color,0,inside);
      const u=tile%4,v=Math.floor(tile/4),margin=.009;
      const uv=[[margin,margin],[1-margin,margin],[1-margin,1-margin],[margin,1-margin]];
      while(m.uv.length<start/3*2)m.uv.push(-1,-1);
      for(let i=start;i<m.p.length;i+=3){
        const j=vertices.findIndex(pt=>pt[0]===m.p[i]&&pt[1]===m.p[i+1]&&pt[2]===m.p[i+2]);
        m.uv.push((u+uv[j][0])/4,(v+uv[j][1])/2);
      }
    }
    function faced(a,b,c,d,color,inside,tile){
      const width=Math.hypot(...sub(b,a)),length=Math.hypot(...sub(d,a));
      if(Math.min(width,length)<10){quad(m,a,b,c,d,color,0,inside);return}
      const across=Math.max(1,Math.round(width/55)),along=Math.max(1,Math.round(length/53));
      let normal=unit(cross(sub(b,a),sub(d,a)));if(dot(normal,sub(a,inside))<0)normal=mul(normal,-1);
      const pos=(u,v,h)=>add(between(between(a,b,u),between(d,c,u),v),mul(normal,h));
      const corners=(x,y,dx,dy,h)=>[pos(x+dx,y+dy,h),pos(x+1/across-dx,y+dy,h),pos(x+1/across-dx,y+1/along-dy,h),pos(x+dx,y+1/along-dy,h)];
      // Neighbouring bevels meet on the structure itself. The seam runs down
      // to that surface, so the fit remains closed even at the grazed edges.
      for(let x=0;x<across;x++)for(let y=0;y<along;y++){
        const lower=corners(x/across,y/along,0,0,0),upper=corners(x/across,y/along,.65/width,.65/length,.7);
        const variant=tile??[0,2,1,5,7,2,0][(sequence++)%7];
        skin(upper,variant,color,inside);
        for(let k=0;k<4;k++){const n=(k+1)%4;quad(m,lower[k],lower[n],upper[n],upper[k],k===0?steel:dark,0,inside)}
      }
    }
    function finish(){
      while(m.uv.length<m.p.length/3*2)m.uv.push(-1,-1);
      return m;
    }
    function spar(rows,point,colors,plate=false){
      const sections=rows.map(([z,inner,outer,half])=>[
        point(-half,inner,z),point(half,inner,z),point(half,outer,z),point(-half,outer,z)]);
      for(let i=1;i<sections.length;i++){
        const a=sections[i-1],b=sections[i],inside=mean([...a,...b]);
        for(let k=0;k<4;k++){
          const n=(k+1)%4;
          if(plate)faced(a[k],a[n],b[n],b[k],colors[k],inside,k===0&&i%3===1?6:undefined);
          else quad(m,a[k],a[n],b[n],b[k],colors[k],0,inside);
        }
      }
      cap(m,sections[0],colors[0],0,mean(sections[1]));
      cap(m,sections.at(-1),colors[0],0,mean(sections.at(-2)));
    }
    if(part==='leaf'){
      const xyz=(x,y,z)=>[x,y,z];
      spar([[4,-7,8,57],[80,-12,8,65],[142,-23,-4,60],[210,-119,-103,31],[223,-143,-134,20]],xyz,[dark,steel,panel,steel],true);
      for(const side of [-1,1]){
        const seat=(x,y,z)=>[side*44+x,y,z];
        spar([[12,8,12,5],[83,8,12,5],[132,-2,2,4]],seat,[steel,edge,panel,dark]);
        tube(m,[side*51,4,102],[side*20,-128,213],3.5,2,copper,7);
      }
      for(let z=22;z<79;z+=14){
        for(const side of [-1,1]){
          const rail=(x,y,s)=>[x+side*22,y,s];
          spar([[z,8,10,13],[z+7,8,10,13]],rail,[dark,copper,'#a27657',copper]);
        }
      }
      // The concave face carries a bank of replaceable heat vanes. Raised
      // noses leave a real shadow gap between the broad door and the fins.
      for(let i=0;i<7;i++){
        const z=152+7.2*i;
        const edge=(x,s,depth)=>[x,-23-(s-142)*96/68-depth,s];
        const half=38-1.8*i,face=[edge(-half,z,1),edge(half,z,1),edge(half,z+3,3.5),edge(-half,z+3,3.5)];
        quad(m,...face,i%3===1?'#8e7554':'#725a49',0,[0,0,z]);
        quad(m,face[3],face[2],edge(half,z+5,.7),edge(-half,z+5,.7),dark,0,[0,0,z]);
      }
      tube(m,[-65,0,0],[65,0,0],10,10,dark,12);
      for(const side of [-1,1])tube(m,[side*65,0,0],[side*68,0,0],8,8,edge,12);
      return finish();
    }
    if(part==='rotor'){
      // One continuous drum skin. Each step meets the next at its edge;
      // overlapping rings would paint over the cladding in the software view.
      const flank=[[310,31],[306,34],[303,35],[303,43],[299,47],[291,48],
        [291,56],[288,59],[245,59],[241,61],[235,62],[232,60],[226,58],[226,47],[228,44],[228,33]];
      const profile=[...flank,...flank.slice().reverse().map(([r,z])=>[r,-z])];
      for(let i=0;i<24;i++){
        const a=i*TAU/24,b=(i+1)*TAU/24,mid=(a+b)/2;
        const at=(r,t,z)=>[Math.cos(t)*r,Math.sin(t)*r,z];
        for(let j=0;j<profile.length;j++){
          const [ra,za]=profile[j],[rb,zb]=profile[(j+1)%profile.length];
          const corners=[at(ra,a,za),at(ra,b,za),at(rb,b,zb),at(rb,a,zb)];
          const outward=unit([(zb-za)*Math.cos(mid),(zb-za)*Math.sin(mid),ra-rb]);
          const inside=sub(mean(corners),outward),width=Math.hypot(ra-rb,za-zb);
          if(width>=10){
            const shroud=za===zb,tile=shroud?[4,3,1][i%3]:[3,6,5,3][i%4];
            skin(corners,tile,shroud?panel:dark,inside);
          }else quad(m,...corners,width<4?steel:panel,0,inside);
        }
        for(const sign of [-1,1])if(i%3===1){
          const lens=(r,t)=>at(r,a+t,sign*59.65);
          quad(m,lens(278,.075),lens(281,.075),lens(281,.183),lens(278,.183),'#c8d4ce',.32,[0,0,0]);
        }
        const x=Math.cos(a),y=Math.sin(a);
        tube(m,[309*x,309*y,-32],[309*x,309*y,32],2,2,copper,6);
      }
      return finish();
    }
    for(const z of [-240,121])ring(m,276,16,12,24,steel,'z',[0,0,z]);
    for(let i=0;i<4;i++){
      const a=Math.PI/4+i*Math.PI/2,rx=Math.cos(a),ry=Math.sin(a);
      const at=(t,r,z)=>[rx*r-ry*t,ry*r+rx*t,z];
      // Four segmented longitudinal decks around the through-bore.
      spar([[-483,149,179,35],[-386,146,238,65],[-246,146,249,66],[-192,146,206,57],
        [-145,146,181,49],[64,146,181,49],[109,146,217,61],[166,157,210,58],[290,185,202,47],[342,193,203,40]],at,[dark,steel,panel,steel],true);
      for(const [z,run,r] of [[-449,49,192],[-375,55,238],[-310,52,248],[-240,37,247],[-138,56,182],[-69,58,182],[3,52,182],[114,37,218],[229,47,204]]){
        for(const side of [-1,1]){
          const vane=(x,y,s)=>at(x+side*29,y,s);
          spar([[z,r-3,r+2,10],[z+run*.83,r-3,r+4,10],[z+run,r-3,r+1,8]],vane,[dark,steel,i%2?panel:edge,steel]);
        }
      }
      for(const z of [-240,121]){
        const r=z<0?404:329;
        tube(m,at(0,207,z),at(0,r,z),10,2.5,steel,6);
        tube(m,at(-52,201,z),at(0,r-40,z),4,2.5,panel,6);
        tube(m,at(52,201,z),at(0,r-40,z),4,2.5,panel,6);
      }
      tube(m,at(0,399,-240),at(0,325,121),3,3,edge,6);
      for(const side of [-1,1])tube(m,at(side*57,192,-380),at(side*45,170,145),3.2,3.2,copper,6);
    }
    return finish();
  }

  // Two fixed transformer crowns surround the rotating guide. Each face has
  // its own cooling loop. No structural member crosses the moving race.
  function gate(distant=false,compact=false) {
    const m=mesh(),arc=TAU/8,rnd=rng(5402);
    const enamel=['#d4c3a5','#afaaa0','#dbceba','#bdb6a3','#b6b3aa'];
    const copper='#c87d42',brass='#dfab6b',casework='#323d46';
    for(const s of [-1,1]){
      const hoop=(r,w,d,z,col)=>ring(m,r,w,d,distant?48:96,col,'z',[0,0,z*s]);
      hoop(2.269,.174,.157,.238,casework);
      hoop(1.966,.091,.116,.233,'gun');
      if(!distant){
        hoop(1.908,.024,.025,.299,'edge');
        hoop(2.15,.031,.029,.327,copper);
        hoop(2.247,.015,.012,.326,'edge');
      }
    }
    for(let k=0;k<8;k++){
      const angle=k*arc,cs=Math.cos(angle),sn=Math.sin(angle);
      const P=(r,t,z)=>[cs*r-sn*t,sn*r+cs*t,z];
      const A=(r,a,z)=>[r*Math.cos(angle+a),r*Math.sin(angle+a),z];
      const link=(a,b,width,col,n=6,em=0)=>tube(m,a,b,width,width,col,n,em);
      const tip=k%2?2.46:2.60;
      // The outer bridge and its lamp lie along the axis of the tunnel.
      link(P(tip-.089,0,-.245),P(tip-.089,0,.245),.082,casework,8);
      link(P(tip-.018,0,-.151),P(tip-.018,0,.151),.021,k%2?'amber':'ice',6,.87);
      if(!distant){
        for(const t of [-.081,.081]){
          link(P(2.183,t,-.23),P(2.183,-t,.23),.027,'edge');
          link(P(tip-.114,t,-.21),P(tip-.114,t,.21),.016,copper);
        }
        if(!compact)for(let j=0;j<4;j++){
          const l=.058+j*(arc-.116)/4,h=l+(arc-.116)/4;
          link(A(2.178,l,-.169),A(2.178,h,.169),.024,'steel',5);
          link(A(2.229,l,.169),A(2.229,h,-.169),.017,'edge',5);
        }
      }
      for(const s of [-1,1]){
        const rim=(r,w,z,d,start,end,col,n,em=0)=>ring(m,r,w,d,n,col,'z',[0,0,z*s],angle+start,angle+end,em);
        // The four enamel panels are separated by lifting slots. Their
        // leading edges shield the conduit from incoming debris.
        const bays=distant?2:4;
        for(let j=0;j<bays;j++){
          const width=(arc-.112)/bays,lo=.056+j*width,hi=lo+width-.009;
          rim(2.293,.128,.314,.068,lo,hi,enamel[Math.floor(rnd()*5)],distant?3:4);
          if(!distant&&!compact){
            rim(2.276,.036,.350,.009,lo+.021,hi-.019,j%3?'#8c8b83':'gun',3);
            rim(2.26,.011,.356,.006,lo+.03,hi-.04,j%3?'white':brass,3);
            rim(2.231,.023,.35,.01,lo+.009,lo+.021,'seam',1);
            rim(2.114,.029,.33,.034,lo+.003,lo+.017,brass,1);
          }
        }
        const lights=distant?3:6;
        for(let j=0;j<lights;j++){
          const step=(arc-.104)/lights,l=.052+j*step;
          rim(1.949,.028,.293,.019,l,l+.70*step,'ice',distant?2:3,.91);
          if(!distant&&!compact){
            const end=l+step,z=s*.238;
            link(A(1.952,l,z),A(2.111,l+step*.5,z),.017,'edge',5);
            link(A(2.111,l+step*.5,z),A(1.952,end,z),.017,'steel',5);
          }
        }
        const arm=(a,b,ra,rb,col,n=10)=>tube(m,P(a,0,s*.236),P(b,0,s*.236),ra,rb,col,n);
        arm(1.868,tip-.042,.137,.104,casework,distant?6:12);
        arm(tip-.07,tip,.111,.072,'edge',8);
        arm(2.037,2.18,.152,.144,'white',8);
        // Two recessed blue lenses at the inner end of each transformer.
        for(const r of [1.921,1.999]){
          link(P(r,0,s*.35),P(r,0,s*.385),.038,'seam',8);
          link(P(r,0,s*.382),P(r,0,s*.393),.029,'ice',6,.93);
        }
        if(distant)continue;
        if(compact){arm(2.175,2.21,.15,.143,brass,6);continue}
        for(const r of [2.023,2.175,tip-.09])arm(r,r+.024,.15,.143,brass);
        for(const t of [-.084,.084]){
          link(P(2.19,t,s*.321),P(tip-.073,t,s*.308),.017,'steel');
          link(P(2.185,t,s*.265),P(tip-.072,t,s*.253),.015,copper);
        }
        const turns=k%2?4:7;
        for(let j=0;j<turns;j++){
          const r=2.209+(tip-2.32)*j/(turns-1);
          arm(r,r+.012,.125,.125,j%3?'gun':copper);
        }
        link(P(2.084,0,s*.358),P(2.084,0,s*.384),.028,'gun');
        link(P(2.084,0,s*.381),P(2.084,0,s*.39),.015,'amber',6,.68);
      }
    }
    return m;
  }
  // The throat must clear both the freighter convoy and its escort.
  // Coordinates share the relay frame used by the field and collision sweep.
  function tradeLane(offline=false,distant=false){
    return cached('lane-'+Number(offline)+'-'+Number(distant),()=>{
      const m=mesh(),rand=rng(481);
      const arc=TAU/12,steps=distant?4:8;
      const coil=offline?'#332f29':'#259cae',core=offline?'#58332c':'#ccfaf4';
      const marker=offline?'#f44c29':'#f67526',power=offline?0:.37;
      const metal=['#abafa6','#9f978a','#77868b','#bcc4bf','#818a87'];
      // Facing plates sit over a dark pressure jacket. Each bay carries
      // a pair of recessed conductors, broken at the twelve crossheads.
      for(const sign of [-1,1]){
        ring(m,1.724,.322,.19,steps*12,'seam','z',[0,0,.55*sign]);
        ring(m,1.452,.055,.135,steps*12,'gun','z',[0,0,.524*sign]);
      }
      for(let i=0;i<12;i++){
        const a=i*arc,co=Math.cos(a),si=Math.sin(a);
        const pt=(r,z,t=0)=>[co*r-si*t,si*r+co*t,z];
        const rim=(r,z,lo,hi,thick,depth,col,em=0,n=steps)=>ring(m,r,thick,depth,n,col,'z',[0,0,z],a+lo,a+hi,em);
        const spar=(r0,z0,t0,r1,z1,t1,w,col)=>tube(m,pt(r0,z0,t0),pt(r1,z1,t1),w,w,col,5);
        tube(m,pt(1.45,-.64),pt(1.45,.64),.117,.117,'gun',distant?8:14);
        spar(1.68,-.5,0,1.68,.5,0,.058,'steel');
        const paint=metal[Math.floor(rand()*metal.length)];
        for(const sign of [-1,1]){
          const z=.65*sign;
          rim(1.529,z,.060,arc-.060,.111,.026,coil,power);
          const openTruss=i%3===1;
          if(!openTruss)rim(1.716,z,.036,arc-.036,.16,.034,paint);
          else{
            rim(1.713,z,.034,arc-.034,.017,.041,'edge');
            rim(1.567,z,.034,arc-.034,.021,.04,'#966537');
            if(!distant){
              const rail=(theta,outer)=>{
                const r=outer?1.706:1.56;
                return pt(r*Math.cos(theta),sign*.657,r*Math.sin(theta));
              };
              for(let j=0;j<10;j++){
                const u=.035+j*.045;
                tube(m,rail(u,j%2),rail(u+.045,1-j%2),.011,.011,j%3?'edge':'#ca9554',5);
              }
            }
          }
          tube(m,pt(1.477,sign*.57),pt(1.477,sign*.692),.145,.119,'steel',distant?8:14);
          tube(m,pt(1.477,sign*.69),pt(1.477,sign*.709),.091,.080,'dark',10);
          tube(m,pt(1.477,sign*.708),pt(1.477,sign*.718),.038,.031,marker,10,.42);
          if(!distant){
            rim(1.484,.666*sign,.063,arc-.063,.016,.014,core,power);
            // Insulators, finely divided light bars and radiator fins.
            for(let k=1;k<=7;k++){
              const u=.061+k*(arc-.122)/8;
              rim(1.53,sign*.673,u-.003,u+.003,.106,.013,k===4?'seam':'#346474',0,1);
            }
            rim(1.541,.668*sign,.041,arc-.041,.019,.025,'edge');
            rim(1.706,.673*sign,.038,arc-.038,.014,.018,'edge');
            // Raised cover straps and the exposed cable recess on the inside.
            if(!openTruss)for(let k=1;k<4;k++){
              const u=k*arc/4;
              rim(1.699,.674*sign,u-.005,u+.005,.142,.02,'gun',0,1);
              rim(1.649,.684*sign,u-.003,u+.003,.022,.009,'edge',0,1);
            }
            rim(1.57,.445*sign,.062,arc-.062,.12,.047,'steel');
            rim(1.456,.434*sign,.073,arc-.073,.04,.054,'#a67449');
            rim(1.414,.533*sign,.079,arc-.079,.022,.046,coil,power);
            rim(1.763,.61*sign,.078,arc-.05,.022,.029,'edge');
            for(const offset of [.10,.25,.40])rim(1.757,.61*sign,offset,offset+.012,.047,.03,'gun',0,1);
            for(const t of [-.083,.083])spar(1.52,.49*sign,t,1.52,.042*sign,t,.019,'#bf8e5c');
            spar(1.716,.465*sign,-.18,1.68,.03*sign,0,.024,'edge');
            spar(1.716,.465*sign,.18,1.68,.03*sign,0,.024,'edge');
            for(const d of [.14,.38])tube(m,pt(1.45,sign*d),pt(1.45,sign*(d+.039)),.129,.129,'edge',10);
            const lo=openTruss?.32:.094;
            if(!openTruss){
              rim(1.656,sign*.674,.294,.377,.074,.018,'dark',0,2);
              for(let k=0;k<5;k++){
                const u=.3+k*.016;
                rim(1.652,sign*.684,u,u+.006,.065,.016,'edge',0,1);
              }
            }
            rim(1.68,.69*sign,lo,lo+.106,.098,.046,'seam',0,2);
            for(let j=0;j<4;j++){
              const start=lo+.01+j*.023;
              rim(1.654,.716*sign,start,start+.012,.024,.015,j===3?'steel':marker,j===3?0:.42,1);
            }
          }
          if(i%3===0){
            tube(m,pt(1.68,sign*.51),pt(2.015,0),.161,.124,'steel',8);
            if(!distant){
              for(const t of [-.095,.095]){
                spar(1.68,.55*sign,t,1.98,.39*sign,t,.031,'#c6944c');
                spar(1.98,.39*sign,t,2.03,.02*sign,t,.031,'edge');
                spar(1.98,.39*sign,t,1.86,.23*sign,t,.021,'edge');
              }
              tube(m,pt(1.98,.34*sign),pt(1.98,.44*sign),.131,.108,'gun',8);
              tube(m,pt(1.98,.44*sign),pt(1.98,.46*sign),.032,.028,marker,8,.51);
            }
          }
        }
        if(i%3===0){
          tube(m,pt(2.015,-.11),pt(2.015,.11),.143,.143,'seam',12);
          for(const z of [-.054,0,.054])tube(m,pt(2.015,z-.012),pt(2.015,z+.012),.148,.148,marker,12,.38);
        }
      }
      return m;
    });
  }
  function gateRotor(){
    const m=mesh();
    for(let i=0;i<12;i++){
      const a=i*TAU/12;
      ring(m,1.89,.095,.12,8,'gun','z',[0,0,0],a+.05,a+.46);
      ring(m,1.82,.026,.025,7,'ice','z',[0,0,.066],a+.07,a+.40,.62);
      ring(m,1.82,.026,.025,7,'ice','z',[0,0,-.066],a+.07,a+.40,.62);
      for(let j=0;j<3;j++){const rad=a+.11+j*.11;
       tube(m,[1.81*Math.cos(rad),1.81*Math.sin(rad),-.073],[1.9*Math.cos(rad),1.9*Math.sin(rad),.073],.016,.023,'edge',5)}
    }
    return m;
  }
  function galleryCar(){
    const m=mesh();
    body(m,0,[[-.126,.034,.010,.037],[-.103,.049,.021,.039],[.087,.049,.021,.039],[.132,.036,.012,.043]],'gun','dark','seam');
    for(const z of [-.079,.079])for(const x of [-.032,.032]){
      tube(m,[x-.012,.012,z],[x+.012,.012,z],.016,.016,'steel',12);
    }
    body(m,0,[[-.113,.037,.024,.068],[-.089,.050,.032,.074],[.067,.050,.032,.074],[.111,.040,.023,.069],[.129,.031,.012,.057]],'#c2ad86','#776a52','gun');
    body(m,0,[[-.096,.038,.011,.102],[-.071,.046,.012,.110],[.054,.046,.012,.110],[.092,.038,.009,.099]],'#b7b4a7','edge','gun');
    for(const side of [-1,1]){
      for(let i=0;i<4;i++){
        const z=-.072+i*.037;
        box(m,[side*.049,.081,z],[.0025,.033,.031],'seam');
        box(m,[side*.0506,.082,z],[.001,.028,.027],i%2?'#a7bdba':'#d9c2a2',.37);
        box(m,[side*.0513,.073,z+.006],[.0006,.010,.009],'#59616a');
        box(m,[side*.0515,.078,z+.006],[.0006,.005,.005],'#666461');
      }
      const glass=(v,y,z)=>[side*v,y,z],inside=[0,.07,.076];
      quad(m,glass(.05,.068,.062),glass(.05,.096,.062),glass(.039,.086,.112),glass(.041,.070,.109),'#527179',.13,inside);
      for(const z of [-.088,.056])box(m,[side*.049,.069,z],[.003,.042,.003],'gun');
      box(m,[side*.025,.051,.127],[.012,.006,.003],'ice',.85);
      box(m,[side*.027,.056,-.114],[.01,.006,.002],'red',.78);
    }
    for(let i=0;i<6;i++)box(m,[0,.124,-.045+i*.012],[.045,.003,.006],'gun');
    return m;
  }
  // Brass Hollow. Condensers straddle a pair of insulated headers that
  // take product back to the hub. Keep the outer rail and -Z lock clear.
  function carbonWorks(m){
    const enamel='#c8b898',copper='#ae6840',iron='#475259',lamp='#ffca86';
    const pipe=(a,b,r,col)=>tube(m,a,b,r,r,col,10);
    for(const hand of [-1,1]){
      const at=(x,y,z)=>[hand*x,y,z];
      for(const y of [-.47,.54]){
        box(m,at(1,y,0),[1.34,.09,.56],iron);
        for(const z of [-.25,.25]){
          pipe(at(.34,y,z),at(1.66,y,z),.045,enamel);
          pipe(at(.23,y*1.95,z),at(1.56,y,z),.038,'steel');
          for(let i=0;i<5;i++){
            const x=.55+.21*i;
            pipe(at(x,y,z),at(x+.17,y*(1+(1.44-x)*.73),z),.012,copper);
          }
        }
      }
      for(let bay=0;bay<3;bay++){
        const x=.73+bay*.36,z=-.04,top=1.16-.12*bay+(hand<0?.08:0);
        const course=(a,b,r,s,col)=>tube(m,at(x,a,z),at(x,b,z),r,s,col,20);
        course(-.94,-.78,.05,.145,'gun');
        course(-.78,top-.11,.145,.145,bay===1?'steel':enamel);
        course(top-.11,top-.03,.145,.095,enamel);
        course(top-.03,top,.095,.04,iron);
        for(const y of [-.78,-.62,-.32,.21,.45,.69,top-.12])course(y,y+.027,.153,.153,copper);
        // Return elbows and a pressure line on the outer skin.
        pipe(at(x,top,z),at(x,top,.2),.03,copper);
        pipe(at(x,top,.2),at(x,.55,.2),.03,copper);
        pipe(at(x,-.93,z),at(x,-.93,.2),.024,'steel');
        pipe(at(x,-.93,.2),at(x,-.47,.2),.024,'steel');
        pipe(at(x,-.65,-.19),at(x,top-.1,-.19),.014,iron);
        for(const y of [-.58,.31,.64])pipe(at(x,y,-.19),at(x,y,-.14),.024,'steel');
        box(m,at(x,.53,-.31),[.27,.13,.15],iron);
        for(let i=-2;i<=2;i++)box(m,at(x+i*.046,.54,-.388),[.031,.048,.012],(i+bay)%3?lamp:'glass',.65);
      }
      // Access tower and service bridges behind the ring.
      const tower=at(1.28,.28,.81);
      box(m,tower,[.33,1.28,.35],'steel');
      for(let i=0;i<8;i++){
        const y=-.32+.155*i;
        box(m,at(1.28,y,.81),[.39,.032,.4],i%3?iron:copper);
        for(let j=-1;j<=1;j++)box(m,at(1.28+.092*j,y+.07,.63),[.065,.044,.016],(i+j)%4?'ice':'glass',.54);
      }
      for(const y of [-.25,.78])pipe(at(1.28,y,.78),at(1.28,y,.03),.065,iron);
      pipe(at(1.28,.9,.81),at(1.28,1.32,.81),.019,'edge');
      box(m,at(1.28,1.32,.81),[.046,.06,.046],'red',.94);
    }
  }
  function station(variant=0) {
    const m=mesh(),kind=Math.abs(Math.floor(variant)||0)%3,base=['#bac2bf','#a6b0b5','#b0a48d'][kind],dark='#414c56',stripe=['#e3964b','#83b0c1','#bb7841'][kind];
    const shaft=(a,b,r0,r1,col,n=16)=>tube(m,[0,a,0],[0,b,0],r0,r1,col,n);
    shaft(-1.65,-.91,.09,.29,'steel');shaft(-.91,-.34,.29,.46,'gun');shaft(-.34,.45,.48,.51,base);shaft(.45,.82,.51,.37,'steel');shaft(.82,1.17,.35,.22,base);shaft(1.16,1.49,.18,.095,'gun');shaft(1.46,1.83,.045,.024,'edge');
    for(const [y,r] of [[-.68,.39],[-.32,.56],[.26,.56],[.48,.53],[.78,.43],[1.13,.28]]){
      shaft(y-.045,y+.045,r,r,'gun'); ring(m,r+.004,.016,.035,24,'amber','y',[0,y,0],0,TAU,.83);
    }
    if(variant===6)carbonWorks(m);
    if(variant===4){
      // The pressure deck and paired compressor batteries sit above the receiving axis.
      for(const side of [-1,1]){
        for(let j=0;j<4;j++){
          const x=side*(.65+.28*j),z=.55;
          tube(m,[x,-.23,z],[x,.57,z],.12,.12,'steel',16);
          tube(m,[x,.57,z],[x,.65,z],.12,.055,base,16);
          for(const y of [-.17,.11,.48])tube(m,[x,y,z],[x,y+.035,z],.13,.13,'gun',16);
          tube(m,[x,.64,z],[x,.64,.23],.026,.026,stripe,8);
          box(m,[x,.03,.37],[.21,.10,.08],dark);
        }
        tube(m,[side*.4,.64,.23],[side*1.63,.64,.23],.043,.043,'gun',10);
        tube(m,[side*.46,.40,-.22],[side*1.72,.55,-.40],.08,.07,base,10);
        const x=side*1.74;
        tube(m,[x,-.72,-.4],[x,.71,-.4],.22,.22,base,24);
        tube(m,[x,.71,-.4],[x,.9,-.4],.22,.07,'steel',24);
        for(let k=0;k<5;k++)box(m,[x-.13+k*.063,.44,-.61],[.043,.055,.015],'amber',.72);
        for(const y of [-.6,-.08,.36,.66])tube(m,[x,y,-.4],[x,y+.035,-.4],.235,.235,'gun',24);
      }
    }
    const spokes=kind===1?4:kind===2?6:8,R=kind===1?1.72:1.90;
    if(kind!==1){
      ring(m,R+.13,.26,.22,48,base,'y');
      for(const y of [-.145,.145])ring(m,R+.14,.23,.043,48,'gun','y',[0,y,0]);
      ring(m,R+.143,.015,.025,48,stripe,'y',[0,.074,0],0,TAU,.28);
      const span=TAU/spokes;
      for(const radius of [1.891,1.955])ring(m,radius,.013,.012,10,'edge','y',[0,.175,0],.11,span-.11);
      for(const angle of [.16,span-.16]){const stop=[1.84*Math.cos(angle),.17,1.84*Math.sin(angle)];box(m,stop,[.075,.03,.14],stripe)}
      for(let n=0;n<48;n++) {
        const a=TAU*n/48;
        // Glazing sits on the faceted wall. The dark frames stay visible as cabins light up.
        const facade=(u,y,h)=>{const rad=R+.13+h;return between([rad*Math.cos(a),y,rad*Math.sin(a)],
          [rad*Math.cos(a+TAU/48),y,rad*Math.sin(a+TAU/48)],u)};
        const pane=(u0,u1,y0,y1,h,col,em=0)=>quad(m,facade(u0,y0,h),facade(u1,y0,h),facade(u1,y1,h),facade(u0,y1,h),col,em,[0,0,0]);
        pane(.13,.88,-.065,-.009,.002,'seam');
        for(let j=0;j<3;j++){
          const u=.16+j*.24,lit=(n*3+j)%11;
          pane(u,u+.20,-.059,-.015,.0035,lit<3?'#ddbe92':lit<5?'#64777c':'#a2c2cc',lit<5?.18:.61);
          pane(u,u+.20,-.059,-.050,.005,'#52616a',.03);
          if(lit%3===0)pane(u+.075,u+.12,-.050,-.031,.005,'#5e6569',.04);
        }
      }
    }
    for(let i=0;i<spokes;i++){
      const a=TAU*i/spokes, d=[Math.cos(a),0,Math.sin(a)],t=[-d[2],0,d[0]],pt=(r,y,offset=0)=>add(add(mul(d,r),mul(t,offset)),[0,y,0]);
      for(const side of [-1,1]){
        tube(m,pt(.38,-.07,.08*side),pt(R,-.07,.12*side),.056,.061,dark,5);
        tube(m,pt(.44,.30,.075*side),pt(R,.10,.12*side),.034,.04,'edge',5);
        for(let j=0;j<4;j++)tube(m,pt(.48+j*.28,-.05,.08*side),pt(.75+j*.28,.15,.10*side),.022,.022,'steel',4);
      }
      tube(m,pt(.36,.02),pt(R,.02),kind===1?.12:.079,.10,base,8);
      const q=pt(R,0), rr=kind===1?.34:i%2?.18:.24,top=kind===2?.65:kind===1?.36:.28;
      tube(m,add(q,[0,-.26,0]),add(q,[0,.20,0]),rr*.72,rr,base,8);
      tube(m,add(q,[0,.20,0]),add(q,[0,top,0]),rr,rr*.69,'steel',8);
      tube(m,add(q,[0,.085,0]),add(q,[0,.12,0]),rr*1.02,rr*1.02,'amber',8,.70);
      if(i%2===0){
        tube(m,add(q,[0,top,0]),add(q,[0,top+.28,0]),.031,.014,'edge',6);
        tube(m,add(q,[0,top+.28,0]),add(q,[0,top+.317,0]),.028,.018,'red',5,.9);
      }
      if(kind===1){
        tube(m,pt(R,-.10,-.60),pt(R,-.10,.60),.112,.11,base,8);
        for(const j of [-1,1]){
          const q=pt(R,-.08,.5*j);box(m,q,[.19,.34,.20],dark);
          box(m,add(q,[0,.18,0]),[.16,.02,.12],'amber',.73);
        }
      }
    }
    return m;
  }
  function rock(seed=1,ice=false,tailings=false,greenstone=false,geology='') {
    const m=mesh(),random=rng(tailings?Math.imul(seed+31,2654435761):Number(seed)||1),n=greenstone?22:geology?18:tailings?14:10,lat=greenstone?14:geology?11:tailings?9:7,phase=random()*TAU,rings=[],rx=.7+random()*.46,ry=.61+random()*.58,rz=.74+random()*.51;
    const height=tailings?(seed%3===0?.62:.94):1;
    const top=[0,ry*1.01*height,0],bottom=[0,-ry*.93*height,0],middle=[0,0,0];
    for(let j=1;j<lat;j++) {
      const phi=Math.PI*j/lat,row=[];
      for(let i=0;i<n;i++){
        const a=(i+(j%2)*.42)*TAU/n+phase;
        const R=greenstone||geology ? .94+.11*Math.sin(3*a+phi*2)+.06*Math.cos(5*a-phi*4)+random()*.05:.8+random()*.25+Math.sin(3*a+j*.75)*.11;
        const v=[Math.cos(a)*Math.sin(phi)*R*rx,Math.cos(phi)*R*ry,Math.sin(a)*Math.sin(phi)*R*rz];
        if(tailings){
          // Sheared slabs and cleaved shoulders follow one bedding plane per fragment.
          const cut=v[0]*.63+v[1]*.57+v[2]*.32;
          if(cut>.55){const chip=cut-.55;v[0]-=chip*.72;v[1]-=chip*.65;v[2]-=chip*.36}
          v[0]=v[0]*(seed%3===0?1.12:.93)+v[1]*.15;v[1]*=seed%3===0?.62:.94;
        }
        row.push(v);
      }rings.push(row);
    }
    const base=greenstone?mix('#314d4b','#668278',random()):tailings?mix('#756b57','#a29479',random()):ice?mix('#548ba8','#c9e6ed',random()):mix('#675e57','#7d8185',random());
    // Adjacent facets share their fractured edge. Keep that topology until
    // shading is finished instead of reconstructing it from decimal strings.
    const points=[top,bottom,...rings.flat()],edges=new Map(),corners=[],normals=[];
    const stride=points.length;
    const midpoint=(a,b)=>{
      const key=Math.min(a,b)*stride+Math.max(a,b),found=edges.get(key);
      if(found!==undefined)return found;
      const v=mul(add(points[a],points[b]),.5),n=unit(v);
      const fracture=Math.sin(n[0]*17+n[2]*8+phase)*Math.sin(n[1]*11-n[0]*6);
      const index=points.push(add(v,mul(n,.014+fracture*(greenstone ? .025 : ice?.036:.060))))-1;
      edges.set(key,index);return index;
    };
    function face(a,b,c){
      const p=points[a],q=points[b],r=points[c];
      let normal=cross(sub(q,p),sub(r,p));
      if(dot(normal,sub(p,middle))<0){const t=b;b=c;c=t;normal=mul(normal,-1)}
      const length=Math.sqrt(dot(normal,normal));if(length<1e-10)return;
      normal=mul(normal,1/length);
      for(const i of [a,b,c]){
        normals[i]=add(normals[i]||[0,0,0],normal);
        corners.push(i);m.n.push(...normal);m.e.push(0);
      }
    }
    function facet(a,b,c){
      const ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);
      face(a,ab,ca);face(ab,b,bc);face(ca,bc,c);face(ab,bc,ca);
    }
    for(let i=0;i<n;i++){
      const k=(i+1)%n;facet(0,2+i,2+k);
      for(let row=2;row<stride-n;row+=n){
        facet(row+i,row+n+i,row+n+k);
        facet(row+i,row+k,row+n+k);
      }
      facet(1,stride-n+i,stride-n+k);
    }
    // Veins and soft normals continue across shared edges. A small fraction
    // of each face normal retains the highlight on a fracture lip.
    const colors=points.map(([x,y,z])=>{
      const layer=Math.sin(y*9+z*3+Math.sin(x*6+phase)*1.4),tone=.85+.105*layer+.055*Math.sin(z*18+y*9+phase);
      let pigment=base;
      if(geology){
        const seam=5*y+2.1*z+.65*Math.sin(x*4.8+phase)+Math.sin(z*9+y*3)*.18;
        const bands=.5+.5*Math.sin(16*seam+phase),metal=Math.max(0,1-Math.abs(Math.sin(5.5*seam))/.34)**2;
        if(geology==='ice'){
          const clear=mix('#527f9b','#99bdcc',bands*.85);
          const frost=Math.max(0,1-Math.abs(Math.sin(seam*3.1+phase))/.33);
          pigment=mix(clear,'#e2edf0',frost*.88);
        }else if(geology==='carbon ice'||geology==='carbon'){
          const ice=mix('#607786','#bfd1d5',bands*.83),vein=Math.max(0,1-Math.abs(Math.sin(seam*3.3))/.44);
          pigment=mix(ice,'#33393c',vein*.86);
        }else if(geology==='lava'){
          const scorch=mix('#332e32','#795344',bands*.72);
          pigment=mix(scorch,'#b1744c',metal*.65);
        }else{
          const accent=geology==='Copper'?'#cc8b5c':geology==='Cobalt'?'#718fb1':geology==='Silver'?'#d4d7d4':geology==='dry silver'?'#999b90':geology==='dry copper'?'#a07459':'#a49b8c';
          const host=mix('#484542','#706b62',bands*.7);
          pigment=mix(host,accent,metal*(geology==='ore'?.48:.90));
        }
      }else if(greenstone){
        const fold=11*y+2.8*x+1.6*Math.sin(3.1*z+phase);
        const quartz=Math.max(0,1-Math.abs(Math.sin(fold))/.28)**2;
        const iron=Math.max(0,Math.cos(fold*.56+phase)-.56)*1.2;
        pigment=mix(mix(base,'#95836c',iron),'#b9c6b1',quartz*.72);
      }else if(tailings){
        const seam=y*5.8+x*2.6-z*1.7+Math.sin(z*6+phase)*.40;
        const ore=Math.pow(Math.max(0,Math.cos(seam*2.3+phase)),7);
        pigment=mix(base,seed%3===1?'#799385':'#b28b58',ore*.84);
      }
      return mul(pigment,tone);
    });
    const smooth=normals.map(unit);
    for(let i=0;i<corners.length;i++){
      const index=corners[i],j=i*3;
      const normal=unit(add(smooth[index],mul(m.n.slice(j,j+3),tailings?.52:.16)));
      m.p.push(...points[index]);m.c.push(...colors[index]);
      for(let k=0;k<3;k++)m.n[j+k]=normal[k];
    }
    return m;
  }
  function buoy() {
    const m=mesh();tube(m,[0,-.69,0],[0,-.33,0],.09,.27,'gun',6);
    tube(m,[0,-.34,0],[0,.21,0],.27,.29,'orange',6);tube(m,[0,.21,0],[0,.43,0],.29,.16,'edge',6);
    tube(m,[0,.38,0],[0,.68,0],.062,.043,'gun',6);tube(m,[0,.68,0],[0,.77,0],.075,.04,'amber',6,1);
    for(let i=0;i<3;i++) {
      const a=i*TAU/3,x=Math.cos(a),z=Math.sin(a);
      tube(m,[x*.24,-.13,z*.24],[x*.54,-.32,z*.54],.043,.031,'steel',5);
      tube(m,[x*.54,-.32,z*.54],[x*.54,-.27,z*.54],.05,.05,'ice',5,.8);
    }
    return m;
  }
  function shipIndex(kind) {
    if(typeof kind==='string'){
      let q=kind.trim().toLowerCase(); if(q==='valkyre')q='valkyrie'; if(q==='combat service vehicle')q='csv';
      const i=names.findIndex(n=>n.toLowerCase()===q); if(i>=0)return i;
    }
    const n=Number(kind);return Number.isFinite(n)?((Math.trunc(n)%names.length)+names.length)%names.length:0;
  }
  const memo=new Map();
  function cached(k,build){if(!memo.has(k))memo.set(k,build());return memo.get(k);}
  // The registration band conforms to the bow plates of the active Lurcher mesh.
  function cabinStripe(source){
    const m=mesh(),{lo,hi}=contactTree(source);
    const startZ=lo[2]+(hi[2]-lo[2])*.69,endZ=lo[2]+(hi[2]-lo[2])*.86;
    const low=lo[1]+(hi[1]-lo[1])*.42,high=low+(hi[1]-lo[1])*.076;
    function trim(points,axis,edge,sign){
      const out=[];
      for(let i=0;i<points.length;i++){
        const a=points[i],b=points[(i+1)%points.length],da=(a[axis]-edge)*sign,db=(b[axis]-edge)*sign;
        if(da>=0)out.push(a);
        if((da>0&&db<0)||(da<0&&db>0))out.push(between(a,b,da/(da-db)));
      }
      return out;
    }
    for(let i=0;i<source.p.length;i+=9){
      const a=Array.from(source.p.slice(i,i+3)),b=Array.from(source.p.slice(i+3,i+6)),c=Array.from(source.p.slice(i+6,i+9));
      const normal=unit(cross(sub(b,a),sub(c,a)));
      if(Math.abs(normal[0])<.30)continue;
      let panel=trim([a,b,c],2,startZ,1);panel=trim(panel,2,endZ,-1);
      panel=trim(panel,1,low,1);panel=trim(panel,1,high,-1);
      if(panel.length<3)continue;
      const lift=mul(normal,.0025);
      cap(m,panel.map(v=>add(v,lift)),Math.floor(i/9)%4===0?'#e2d9b9':'#d6cbaa',.11);
    }
    return m;
  }
  function ship(kind=0,factionColor,compact=false,damaged=false) {
    const i=shipIndex(kind),[family,variant]=specifications[i];
    if(i===0)return cached('waylark-'+(factionColor||''),()=>buildWaylark({mesh,quad,cap,tube,box,wearQuad,maneuverNozzle,rgb,mix},factionColor));
    if(i===33&&damaged)return cached('transport-breach-'+compact+(factionColor||''),()=>cargo(variant,factionColor,null,undefined,compact,true));
    if((i===7||i===10||i===33)&&compact)return cached('s'+i+'-compact-'+(factionColor||''),()=>cargo(variant,factionColor,null,undefined,true));
    if(family==='command')return cached('command-'+variant+'-'+(factionColor||''),()=>commandFighter(factionColor,variant));
    if(family==='armored')return cached((compact?'armored-lite-':'armored-')+(factionColor||''),()=>buildArmoredTransport({mesh,quad,cap,wearQuad,tube,engine,mix},armoredTransportFixtures,factionColor,compact));
    return cached('s'+i+'_'+(factionColor||''),()=>family==='transport'?utilityTransport(variant,factionColor):family==='interceptor'?morrowglass(factionColor):family==='barge'?bale(factionColor):family==='strike'?lintel(factionColor):family==='packet'?glasswing(factionColor):family==='tug'?capstan(factionColor):family==='race'?mainspring(factionColor):family==='survey'?sounder(factionColor):family==='cargo'?cargo(variant,factionColor):family==='capital'?capital(variant,factionColor):family==='nomad'?nomad(variant):fighter(family,variant,factionColor));
  }
  // Recessed ranging window, brass retainers and individually removable
  // tiles lofted along the actual chamfered nose stations.
  function patrolRadome(m,rows){
    const [end,w,h,y]=rows[2],nose=end-.004,inside=[0,0,1.8];
    const mask=(a,b,z,c,e=0)=>quad(m,[-a,y-b,z],[a,y-b,z],[a,y+b,z],[-a,y+b,z],c,e,inside);
    // Keep the cap on the original nose datum.
    const rim=section.map(([u,v])=>[u*w,y+v*h,end]);
    const inner=section.map(([u,v])=>[u*.063,y+v*.024,nose+.001]);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      quad(m,rim[i],rim[j],inner[j],inner[i],'steel',0,inside);
    }
    cap(m,inner,'gun',0,inside);
    mask(.048,.013,nose+.003,'black');
    mask(.026,.006,nose+.004,'ice',.42);
    for(const face of [0,1,2,6,7]){
      const p=(i,k)=>{const [z,w,h,y]=rows[i],[a,b]=section[k%8];return [a*w,y+b*h,z]};
      const out=unit([section[face][0]+section[(face+1)%8][0],section[face][1]+section[(face+1)%8][1],0]);
      for(const [i,a,b] of [[0,.62,.958],[1,.04,.55],[1,.59,.953]]){
        const at=(u,v,h)=>add(between(between(p(i,face),p(i,face+1),u),between(p(i+1,face),p(i+1,face+1),u),a+(b-a)*v),mul(out,h));
        quad(m,at(.05,0,.003),at(.05,1,.003),at(.95,1,.003),at(.95,0,.003),'gun',0,inside);
        wearQuad(m,at(.09,.04,.005),at(.09,.96,.005),at(.91,.96,.005),at(.91,.04,.005),face===0?'#abb8bd':'#85939c',inside);
        if(i===0||a>.55)quad(m,at(.16,.14,.007),at(.16,.22,.007),at(.35,.22,.007),at(.35,.14,.007),'seam',0,inside);
      }
    }
  }

  // The swept light panels sit on top of a straight lower spar. Fit its
  // exposed skin to the actual panel edges, not a new flat plane.
  function patrolWingSkins(m,point,accent){
    const inside=point(.5,.4,-.06);
    for(const [a,b] of [[.01,.32],[.33,.57],[.58,.89],[.90,.987]]){
      const p=(t,z,h)=>between(point(a,z,h),point(b,z,h),t);
      for(const [left,right] of [[.034,.46],[.492,.956]]){
        // Preserve the live, removable gun shoe on the middle of bay 3.
        for(const [l,r] of [[.248,.59],[.813,.941]]){
          if(a===.58&&l<.6)continue;
          wearQuad(m,p(left,l,.029),p(left,r,.029),p(right,r,.029),p(right,l,.029),
            b>.9?mix(accent,'steel',.32):'#99a4a7',inside);
        }
      }
      // The exposed leading triangle widens towards the wing's elbow.
      const seat=(t,u)=>between(point(t,1,0),between(point(0,1,0),point(1,1,0),t),u);
      const tile=(t,v,h)=>add(between(seat(a,v),seat(b,v),t),[0,h,0]);
      for(const [l,r] of [[.04,.46],[.49,.925]]){
        quad(m,tile(.03,l,.009),tile(.03,r,.009),tile(.968,r,.009),tile(.968,l,.009),'gun',0,inside);
        if(a<.3||b>.9)continue;
        for(let i=0;i<5;i++){
          const v=l+.042+i*.077;
          quad(m,tile(.21,v,.011),tile(.21,v+.04,.016),tile(.772,v+.04,.016),tile(.772,v,.011),'seam',0,inside);
        }
      }
      // Flush underside inspection plates and rib along the keel side.
      const bottom=(t,v)=>add(between(between(point(0,0),point(1,0),t),
         between(point(0,1),point(1,1),t),v),[0,-.123,0]);
      for(let i=0;i<4;i++){
        const v=.04+.24*i;
        quad(m,bottom(a,v),bottom(b,v),bottom(b,v+.209),bottom(a,v+.209),i%3?'gun':'steel',0,inside);
      }
    }
    // Lamp bezel sits below the existing red/green glass and strobe.
    const panel=(a,b,l,r,h,c)=>quad(m,point(a,l,h),point(a,r,h),point(b,r,h),point(b,l,h),c,0,inside);
    panel(.924,.988,.329,.574,.032,'seam');
    panel(.932,.982,.35,.55,.034,'edge');
    for(const t of [.929,.983])for(const z of [.26,.61,.80])panel(t-.004,t+.004,z-.011,z+.011,.033,'dark');
  }

  // The two shoulder pods on the patrol fighter are radiators. Their
  // recessed, cross-braced screens are distinct from the centreline jets.
  function patrolCooler(m,x,rows,skin){
    const z=rows[0][0],y=rows[0][3];
    // The structural hoops share the cowling's section contours. Use a
    // single strip instead of dozens of individually capped tube segments.
    for(const row of [rows[1],rows[3]]){
      const rim=(i,offset)=>skin([row[0]+offset,row[1]+.008,row[2]+.008,row[3]],i*TAU/24);
      for(let i=0;i<24;i++)quad(m,rim(i,-.009),rim(i+1,-.009),rim(i+1,.009),rim(i,.009),i%4?'gun':'steel',0,[x,y,row[0]]);
    }
    const ring=(i,r,d)=>[x+Math.cos(TAU*i/24)*r,y+Math.sin(TAU*i/24)*r,z-d];
    const bands=[[.216,-.008],[.217,.016],[.204,.038],[.185,.038],[.172,.014]];
    for(let i=0;i<24;i++){
      for(let j=0;j<4;j++){
        const p=k=>ring(k,...bands[j]),q=k=>ring(k,...bands[j+1]);
        const center=j===3?ring(i+.5,.202,0):[x,y,z+.01];
        quad(m,p(i),p(i+1),q(i+1),q(i),['gun','steel',i%6?'edge':'#af8547','gun'][j],0,center);
      }
      tri(m,[x,y,z-.014],ring(i,.172,.014),ring(i+1,.172,.014),'black',0,[x,y,z]);
    }
    for(let i=-8;i<=8;i++){
      const dy=.019*i,w=Math.sqrt(.172**2-dy**2);
      quad(m,[x-w,y+dy,z-.016],[x+w,y+dy,z-.016],[x+w,y+dy+.005,z-.021],[x-w,y+dy+.005,z-.021],'gun',0,[x,y,z]);
    }
    box(m,[x,y,z-.026],[.012,.354,.013],'steel');
    box(m,[x,y,z-.026],[.354,.012,.013],'steel');
    // Inboard and outboard service doors pick up the local nacelle taper.
    for(const i of [1,2,3])for(const k of [0,2,4,7,9,11,13,16,22]){
      const at=(t,a)=>{const [u,w,h,cy]=skin.section(i,t);return skin([u,w+.003,h+.003,cy],a*TAU/24)};
      wearQuad(m,at(.1,k+.09),at(.1,k+1.83),at(.9,k+1.83),at(.9,k+.09),
        k>12?'#73808a':k%3?'#acb6b9':'#8b959b',[x,y,rows[i][0]]);
    }
    cylinderZ(m,x,.035,.835,.854,.058,.05,'gun',12);
    cylinderZ(m,x,.035,.853,.857,.037,.035,'seam',12);
  }

  function patrolDriveFrame(m){
    // Split the service cover around both nozzles. The previous plate
    // crossed the exhaust and even enclosed the upper plume socket.
    for(const s of [-1,1]){
      body(m,s*.305,[[-1.798,.041,.122,.047],[-1.759,.067,.149,.04],[-1.56,.086,.162,.033]],'edge','steel','gun');
      for(const y of [.101,-.009]){
        cylinderZ(m,s*.306,y,-1.807,-1.793,.023,.026,'dark',8);
        cylinderZ(m,s*.306,y,-1.822,-1.805,.012,.013,'edge',6);
      }
      tube(m,[s*.237,-.113,-1.733],[s*.16,-.391,-1.488],.019,.016,'#ad844e',7);
      body(m,s*.142,[[-1.576,.033,.029,-.507],[-1.51,.06,.044,-.514],[-1.266,.056,.043,-.523]],'steel','gun');
    }
  }
  function commandFighter(factionColor,command){
    const m=fighter('liberty',1,factionColor,command?'command':'larch');
    // Kade's security variant replaces the patrol hull's paired low rudders
    // with one deep dorsal sail. Its crest supports the dorsal gun carriage.
    const plate='#727f87',edge='#c2c6ba',gold='#aa8c4e';
    if(command){
      fin(m,[[0,.21,-.32],[0,1.568,-1.18],[0,1.568,-1.67],[0,.32,-1.93]],.17,plate,edge);
      body(m,0,[[-1.91,.15,.08,.35],[-1.72,.19,.09,.41],[-.91,.16,.08,.38],[-.37,.10,.06,.26]],plate,'gun');
      for(const side of [-1,1]){
        const x=side*.090;
        // Inspection covers follow the local sweep and leave the crest carriage clear.
        const skin=(u,v)=>[x,(.21+.11*u)*(1-v)+1.568*v,(-.32-1.61*u)*(1-v)+(-1.18-.49*u)*v];
        for(let row=0;row<3;row++)for(let bay=0;bay<4;bay++){
          const u=.13+bay*.19,v=.15+row*.23;
          const a=skin(u,v),b=skin(u+.17,v),c=skin(u+.17,v+.19),d=skin(u,v+.19);
          wearQuad(m,a,b,c,d,(bay+row)%3===0?'#748087':'#6e7880',[0,a[1],a[2]]);
          if((bay+row)%2===0)for(const t of [.025,.144]){
            const q=skin(u+t,v+.024);
            tube(m,q,[q[0]+side*.008,q[1],q[2]],.008,.007,'edge',6);
          }
        }
        for(const [a,b] of [[[-.53,.38],[-1.21,1.33]],[[-1.74,.44],[-1.40,1.33]]])
          tube(m,[x,a[1],a[0]],[x,b[1],b[0]],.015,.011,edge,7);
        for(let i=0;i<5;i++){
          const z=-1.35-i*.060;
          box(m,[side*.092,.90,z],[.016,.042,.041],i%2?gold:'seam');
        }
      }
      box(m,[0,1.563,-1.43],[.205,.031,.42],plate);
    }else{
      m.canvasDepth=m.canvasAssembly=m.canvasLitHull=true;
      m.materialScale=1.26;
      // The patrol hull carries a low transverse empennage, with the turret
      // on the middle saddle and the launcher outlets at either end.
      for(const side of [-1,1]){
        fin(m,[[side*.29,.14,-1.28],[side*.43,.51,-1.34],[side*.54,.51,-1.65],[side*.33,.16,-1.67]],.057,plate,edge);
        slab(m,[[0,.55,-1.27],[side*.54,.50,-1.28],[side*.70,.44,-1.56],[side*.70,.36,-1.72],[0,.49,-1.71]],.085,plate,edge);
        tube(m,[side*.12,.55,-1.36],[side*.54,.51,-1.39],.018,.012,gold,8);
      }
      box(m,[0,.577,-1.50],[.24,.085,.40],plate);
      body(m,0,[[-1.80,.14,.067,.35],[-1.60,.18,.10,.37],[-.82,.16,.08,.31]],plate,'gun');
    }
    body(m,0,[[-1.73,.262,.263,.082],[-1.44,.31,.29,.065],[-1.12,.29,.22,.045]],plate,'gun');
    body(m,0,[[-1.48,.177,.181,-.410],[-1.21,.195,.2,-.394],[-.89,.13,.13,-.285]],plate,'gun');
    engine(m,0,.082,-1.76,.259,plate,command?'ice':'#3881ba',false,!command);
    engine(m,0,-.410,-1.505,.18,plate,command?'ice':'#3881ba',false,!command);
    // Place the two exhaust sockets, mounting tags and skin on the same native
    // datum. The long fin puts the command ship's center aft of the cockpit.
    const dz=6.477/(15.591/3.92)-1.99;
    for(let i=2;i<m.p.length;i+=3)m.p[i]+=dz;
    for(const socket of m.exhaust)socket.z+=dz;
    for(const tag of m.hardpoints)tag[2]+=dz;
    for(const tag of [...m.maneuverPorts,...m.runningLights])tag.pos[2]+=dz;
    return m;
  }
  function transportPart(model,part,livery){
    if(part==='bow'||part==='stern')return cached('transport-'+model+'-'+part+'-'+(livery||''),()=>{
      const [family,bays]=specifications[model];
      const source=family==='transport'?ship(model,livery):utilityTransport(bays,livery);
      return splitTransport(source,part==='bow',-.53);
    });
    return cached('transport-'+model+'-'+part+'-'+(livery||''),()=>utilityTransport(specifications[model][1],livery,part));
  }
  function wreckTransport(model,paint,empty){
    return cached('wreck-transport-'+model+'-'+paint+'-'+empty,()=>utilityTransport(specifications[model][1],null,empty?'empty':'complete',paint));
  }
  function strippedFighter(model,damage='wings'){
    const [family,level]=specifications[model];
    return cached('stripped-fighter-'+model+'-'+damage,()=>fighter(family,level,null,damage));
  }
  function transportPod(side,paint){
    return cached('loose-transport-pod-'+side+'-'+paint,()=>{
      const m=mesh();freightContainer(m,0,0,-.565,.61,.59,1.13,side,paint,'#d2b77e',0);return m;
    });
  }
  globalThis.Models=Object.freeze({
    morningRounds:()=>cached('morning-rounds',morningRounds),
    rellLighter:(part,compact)=>buildRellLighter({mesh,box,tube,quad},part,compact),
    rellSection:(bow,compact)=>breakRellHull({mesh,box,tube,quad,sliceHull},bow,compact),
    shearPart:(part,compact=false)=>cached('shear-'+part+'-'+compact,()=>buildShearPart(part,compact,{mesh,tri,quad,cap,box,tube,body,cylinderZ,wearQuad})),
    shutter:()=>cached('shutter',()=>{
      const m=mesh();
      slab(m,[[-.092,0,-.018],[.094,0,-.018],[.072,.014,.019],[-.09,.003,.017]],.009,'#b09b80','gun');
      return m;
    }),
    glassHeron:()=>cached('glass-heron',()=>glasswing('#20715b',true)),
    names:Object.freeze(names),convoyHauler,shipIndex,ship,greyfinRemnant,frostlineWreck,vollTailDamage:()=>cached('voll-scorch',vollTailDamage),helmstead:()=>cached('helmstead',()=>buildHelmstead({mesh,quad,cap,box,tube,cylinderZ})),recoveryFerry:()=>cached('recovery-ferry',()=>buildRecoveryFerry({mesh,box,tube,quad,cap,body,cylinderZ})),recoveryFerryBay:()=>cached('recovery-ferry-bay',()=>buildRecoveryFerryBay({mesh,box,tube,quad})),recoveryFerryDoor:(i=0)=>cached('recovery-ferry-door-'+i,()=>buildRecoveryFerryDoor({mesh,box,quad},i)),recoverySection:part=>cached('recovery-cruiser-'+part,()=>buildRecoverySection(part,{mesh,body,box,cylinderZ,engine,quad})),strippedFighter,transportPart,wreckTransport,transportPod,wreckTrain:(loaded,paint)=>cached('broken-train-'+loaded+(paint||''),()=>cargo(9,null,loaded,paint)),trainPod:(side,paint='#355f87')=>cached('train-pod-'+side+paint,()=>{const m=mesh();freightContainer(m,0,0,-.555,.50,.4,1.11,side,paint,'#7dabb7',0);return m}),cabinStripe,nozzleCuff:()=>cached('nozzle-cuff',nozzleCuff),galleryCar:()=>cached('galleryCar',galleryCar),station:(k=0)=>cached('st'+k,()=>station(k)),gate:()=>cached('gate',gate),distantGate:()=>cached('distantGate',()=>gate(true)),compactGate:()=>cached('compactGate',()=>gate(false,true)),choirGate:(simple=false)=>cached(simple?'choir-shell':'choir-gate',()=>choirGate(simple)),tradeLane,gateRotor:()=>cached('gateRotor',gateRotor),builtGateGun:part=>cached('built-gate-gun-'+part,()=>builtGateGun(part)),builtGate:part=>cached('builtGate-'+part,()=>builtGate(part)),rock:(seed=1,ice=false,tailings=false,greenstone=false,geology='')=>cached('r'+seed+geology+(greenstone?'v':ice?'i':tailings?'c':''),()=>rock(seed,ice,tailings,greenstone,geology)),buoy:()=>cached('buoy',buoy)});
})();
