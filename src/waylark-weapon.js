/* Waylark Writ Mk I. In the socket frame +Z is the optical axis, +Y is up.
   Only the telescope slides. See docs/WAYLARK-WEAPON-FIT.md for the stations. */
(() => {
  'use strict';
  const enamel=0xd9cdb8, ivory=0xf0e5ce, rim=0xb7ab99, orange=0xf28628, bronze=0xbc7846,
    copper=0xf0ae72, graphite=0x474749, rubber=0x212329, black=0x0d1216, iron=0x696865,
    steel=0x908f8b, nickel=0xc6c4bb, ice=0x80d9ff;
  const fresh=()=>({p:[],n:[],c:[],e:[],uv:[],surfaceAtlas:'art/waylark-writ.webp',
    surfaceTexture:'art/material-hull.webp',materialScale:.48});
  const once=build=>{let mesh;return ()=>mesh??=build()};
  const delta=(a,b)=>a.map((v,i)=>v-b[i]);
  const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
  function tri(m,a,b,c,color,light=0){
    const n=cross(delta(b,a),delta(c,a)),length=Math.hypot(...n);
    const normal=n.map(v=>v/length);
    for(const p of [a,b,c]){
      m.p.push(...p);m.n.push(...normal);m.uv.push(-1,0);
      m.c.push((color>>16)/255,(color>>8&255)/255,(color&255)/255);m.e.push(light);
    }
  }
  // Native sheet coordinates. Each section owns its projection, including at
  // seams. -1 keeps the material colour on the unpainted faces and optics.
  function ink(m,start,map){
    for(let i=start;i<m.p.length;i+=9){
      const uv=[i,i+3,i+6].map(j=>map(m.p[j],m.p[j+1],m.p[j+2],m.n[i],m.n[i+1],m.n[i+2]));
      if(uv.every(Boolean))uv.forEach(([u,v],k)=>{
        const j=i/3*2+2*k;
        m.uv[j]=u/1536;m.uv[j+1]=v/1024;
      });
    }
  }
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  function station(z,rows){
    for(let i=1;i<rows.length;i++){
      const [a,u]=rows[i-1],[b,v]=rows[i];
      if(z<=b)return u+(v-u)*clamp((z-a)/(b-a),0,1);
    }
    return rows[rows.length-1][1];
  }
  function cap(m,A,tint,light){
    for(let i=2;i<A.length;i++)tri(m,A[0],A[i-1],A[i],tint,light);
  }
  // Sweep CCW sections. A reversed axial step is the return wall of a recess.
  function strip(m,A,B,tint,light,first=0,end=A.length){
    A.forEach((a,i)=>{
      if(i<first||i>=end)return;
      const j=(i+1)%A.length;
      tri(m,a,A[j],B[j],tint,light);tri(m,a,B[j],B[i],tint,light);
    });
  }
  const point=(axis,t,x,y)=>axis===0?[t,x,y]:axis===1?[y,t,x]:[x,y,t];
  const circle=(n,offset=0)=>Array.from({length:n},(_,i)=>{
    const a=(i+offset)*2*Math.PI/n;return [Math.cos(a),Math.sin(a)];
  });
  function turn(m,axis,u,v,n,profile,back,front,light=0,phase=0,sign=1){
    let A;
    for(const [t,r,c,e] of profile){
      const B=circle(n,phase).map(([x,y])=>point(axis,sign*t,u+r*x,v+sign*r*y));
      if(A)strip(m,A,B,c,e);
      else if(back!=null)cap(m,B.slice().reverse(),back);
      A=B;
    }
    if(front!=null)cap(m,A,front,light);
  }
  function panel(m,axis,a,b,outline,c,side=c,light=0){
    const A=outline.map(([x,y])=>point(axis,a,x,y)),B=outline.map(([x,y])=>point(axis,b,x,y));
    strip(m,A,B,side);cap(m,A.reverse(),c,light);cap(m,B,c,light);
  }
  const rect=(x,y,w,h)=>[[x-w,y-h],[x+w,y-h],[x+w,y+h],[x-w,y+h]];
  const bevel=(u,v,w,h,k)=>[[u-w+k,v-h],[u+w-k,v-h],[u+w,v-h+k],[u+w,v+h-k],
    [u+w-k,v+h],[u-w+k,v+h],[u-w,v+h-k],[u-w,v-h+k]];
  function sides(m,sign,x0,x1,shape,tint,edge=tint,light=0){
    const a=sign*x0,b=sign*x1;
    panel(m,0,Math.min(a,b),Math.max(a,b),shape,tint,edge,light);
  }
  function stud(m,axis,t,u,v,r,sign=Math.sign(t)){
    const A=circle(6).map(([x,y])=>point(axis,t,u+r*x,v+r*y));
    const B=circle(6).map(([x,y])=>point(axis,t+sign*.005,u+r*x*.74,v+r*y*.74));
    if(sign<0){A.reverse();B.reverse()}
    strip(m,A,B,steel);cap(m,B,rubber);
  }

  // The loose rotary base ends at its own bottom rim. In flight the deck
  // casting replaces the bottom flange and includes every contact triangle.
  // An explicit null denotes the flat version of the installed shoe.
  const bases=new WeakMap(),loose={};
  function base(shoe){
    const source=shoe===undefined?loose:shoe?.model()??Items.mountBase();
    if(bases.has(source))return bases.get(source);
    const m=fresh();
    if(source!==loose){
      // Writ supplies its own bearing. Only inherit the welded sole and
      // any hull-specific casting appended after the shared mechanism.
      const standard=Items.mountBase();
      for(let i=0;i<source.p.length;i+=9){
        if(i>=standard.soleEnd&&i<standard.p.length)continue;
        for(const field of ['p','n','c'])m[field].push(...source[field].slice(i,i+9));
        m.e.push(...source.e.slice(i/3,i/3+3));
        m.uv.push(-1,0,-1,0,-1,0);
      }
      ink(m,0,(x,y,z,nx,ny)=>ny>.99?[371+x*207,446+z*31]:
        [374+(Math.abs(nx)>.66?z:x)*229,clamp(424-(y+.41)*240,424,466)]);
      for(const s of [-1,1])for(const t of [-1,1]){
        panel(m,1,-.418,-.402,bevel(s*.423,t*.523,.078,.081,.03),iron,graphite);
        stud(m,1,-.402,s*.423,t*.523,.043,1);
      }
    }
    // Two worn concentric flanges. The outer raised panels sit on a
    // shallow taper below the moving bearing race.
    const start=m.p.length,bottom=source===loose?-.619:-.507,top=-.393;
    const h=t=>bottom+(top-bottom)*t;
    turn(m,1,0,0,24,[[h(0),.472],[h(.06),.493,graphite],[h(.53),.493,iron],
      [h(.59),.49,steel],[h(.79),.46,steel],[h(.8),.444,graphite],
      [h(.8),.406,iron],[h(1),.406,rubber]],graphite,graphite);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,b=a+.509;
      const band=(y,r)=>[a,(a+b)*.5,b].map(t=>[r*Math.sin(t),y,r*Math.cos(t)]);
      const A=band(h(.06),.5),B=band(h(.53),.5);
      strip(m,A,B,iron,0,0,2);
      strip(m,B,band(h(.62),.483),steel,0,0,2);
      strip(m,band(h(.025),.49),A,graphite,0,0,2);
    }
    ink(m,start,(x,y,z,nx,ny)=>{
      const t=(y-bottom)/(top-bottom);
      if(ny>.99)return [372+x*165,437+z*29];
      if(ny<-.99)return null;
      return [371+(Math.abs(nx)>.66?z:x)*268,station(t,[[0,469],[.53,438],[.79,423],[1,417]])];
    });
    bases.set(source,m);return m;
  }
  function buildYoke(installed){
    const m=fresh();
    if(!installed){
      turn(m,1,0,0,20,[[-.399,.322],[-.386,.336,nickel],[-.328,.336,iron],
        [-.321,.326,steel],[-.321,.266,graphite],[-.305,.266,iron],[-.3,.198,rubber],
        [-.258,.198,rubber]],null,graphite);
      ink(m,0,(x,y,z,nx,ny)=>Math.abs(ny)<.85?[1258+174*(Math.abs(nx)>.7?z:x),clamp(389-(y+.321)*320,374,413)]:null);
    }
    for(const s of [-1,1]){
      // The installed cheeks flare out onto two independent lift columns.
      // Keep the entire pitch path between them open, including the breech.
      if(installed){
        const seat=m.p.length;
        panel(m,1,-.402,-.367,bevel(0,s*.444,.212,.06,.023),graphite,steel);
        ink(m,seat,(x,y,z)=>[370+280*z,393-370*(y+.388)]);
      }
      const foot=installed?.466:.359,knee=installed?.455:.392;
      const cheek=m.p.length;
      let previous;
      for(const [y,z0,z1,x] of [
        [-.394,-.223,.306,foot],[-.34,-.229,.304,knee],[-.236,-.226,.221,.441],
        [.024,-.206,.202,.441],[.087,-.185,.185,.441],[.15,-.136,.139,.441],
        [.19,-.076,.075,.441],[.201,-.019,.018,.441]]){
        const next=rect((z0+z1)/2,s*(x-.033),(z1-z0)/2,.033).map(([z,x])=>[x,y,z]);
        if(previous)strip(m,previous,next,enamel);
        else cap(m,next.slice().reverse(),graphite);
        previous=next;
      }
      cap(m,previous,rim);
      ink(m,cheek,(x,y,z,nx)=>Math.abs(nx)>.8?[342+z*310,255-y*(y>0?302:378)]:
        [1116+(.441-Math.abs(x))*221,clamp(250-y*308,198,400)]);
      const stripe=m.p.length;
      const stripeRow=(x,y,z)=>[[s*x,y,z],[s*x,y,z+.047]];
      const A=stripeRow(foot+.001,-.394,-.12),B=stripeRow(knee+.001,-.34,-.148),
        C=stripeRow(.442,-.236,-.198),D=stripeRow(.442,-.195,-.218);
      for(const [a,b] of [[A,B],[B,C],[C,D]])strip(m,s>0?b:a,s>0?a:b,orange,0,0,1);
      ink(m,stripe,(x,y,z)=>[342+z*310,255-y*378]);
      const hub=[[.298,.161],[.373,.161,rubber],[.398,.187,iron],[.452,.187,graphite],
        [.458,.18,nickel],[.458,.153,rim],[.465,.153,rubber],[.472,.14,steel],
        [.472,.126,graphite],[.482,.12,bronze],[.491,.10,copper],[.496,.052,bronze],[.496,.022,copper]];
      const disc=m.p.length;
      turn(m,0,0,0,16,hub,null,graphite,0,0,s);
      ink(m,disc,(x,y,z)=>[342+z*320,254-y*320]);
      for(const z of [-.183,.237])stud(m,0,s*(installed?.452:.404),-.316,z,.018);
    }
    return m;
  }
  const yoke=once(()=>buildYoke(false)),fork=once(()=>buildYoke(true));

  // The two copper feed loops bend from the underside into the side manifold.
  function line(m,s,x,z,y){
    const tube=(a,b,c,r=.024)=>circle(7).map(([u,v])=>[s*x+u*r,a+v*r*Math.cos(c),b-v*r*Math.sin(c)]);
    let last=tube(-.19,-.782,-Math.PI/2);
    const elbow=(a,b,c,tint,r)=>{
      const next=tube(a,b,c,r);
      strip(m,last,next,tint);last=next;
    };
    for(let i=0;i<=3;i++){
      const a=-Math.PI/2+i*Math.PI/6;
      elbow(y+.052*(1-Math.cos(a)),-.73+.052*Math.sin(a),a,copper);
    }
    elbow(y,-.676,0,bronze);elbow(y,z-.067,0,bronze);
    for(let i=1;i<=4;i++){
      const c=i*Math.PI/8;
      elbow(y+.067*(1-Math.cos(c)),z-.067*(1-Math.sin(c)),c,i===2?copper:bronze);
    }
    elbow(.012,z,Math.PI/2,bronze);
    elbow(.019,z,Math.PI/2,steel,.029);elbow(.069,z,Math.PI/2,iron,.029);
  }

  const cradle=once(()=>{
    const m=fresh();
    const frame=(z,w,h,b,k)=>bevel(0,(h+b)/2,w,(h-b)/2,k).map(([x,y])=>[x,y,z]);
    // The heat exchanger projects aft of the porcelain fairing.
    const tail=frame(-.96,.253,.258,-.201,.066);
    cap(m,tail.slice().reverse(),black);
    const exchanger=m.p.length;
    let prev=tail;
    for(const [z,w,h,b,k,tint] of [
      [-.898,.307,.32,-.245,.085,iron],[-.859,.307,.32,-.245,.085,graphite],
      [-.852,.312,.325,-.25,.087,nickel],[-.837,.312,.325,-.25,.087,iron],
      [-.832,.301,.314,-.239,.082,rubber],[-.531,.301,.314,-.239,.082,graphite],
      [-.52,.29,.302,-.232,.07,iron],[-.48,.29,.302,-.232,.07,rubber],
      [-.398,.323,.332,-.269,.079,graphite],[.224,.323,.332,-.269,.079,iron],
      [.281,.318,.29,-.271,.085,graphite],[.73,.318,.274,-.271,.088,iron],
      [.81,.305,.274,-.271,.094,iron]]){
      const next=frame(z,w,h,b,k);
      strip(m,prev,next,tint);prev=next;
    }
    strip(m,prev,circle(8,-2.5).map(([x,y])=>[x*.287,y*.287,.828]),graphite);
    ink(m,exchanger,(x,y,z,nx,ny)=>{
      if(z>-.479)return null;
      if(ny>.8)return [57+(z+.96)*270,758+x*295];
      return [57+(z+.96)*263,238-y*373];
    });
    const louvres=m.p.length;
    for(let i=-3;i<=3;i++){
      const y=.028+i*.056,w=.216-Math.max(0,Math.abs(i)-2)*.04;
      panel(m,0,-w,w,[[y-.018,-.977],[y+.003,-.977],[y+.018,-.952],[y-.01,-.952]],steel,iron);
    }
    ink(m,louvres,(x,y,z)=>[138+x*162,139+(z+.977)*435]);
    // Interlocking upper shells, keyed to the sightline around the hinge.
    const hood=(z,h,w)=>[[-w,.155],[w,.155],[w,h-.092],[w-.119,h],[-w+.119,h],[-w,h-.092]].map(([x,y])=>[x,y,z]);
    let cover=hood(-.427,.367,.312);
    cap(m,cover.slice().reverse(),rim);
    const shell=m.p.length;
    for(const [z,h,w,tint] of [[-.39,.408,.345,ivory],[-.087,.408,.345,enamel],[-.084,.405,.342,rim],
      [-.077,.405,.342,graphite],[-.073,.408,.345,ivory],[.144,.408,.345,enamel],
      [.48,.36,.339,enamel],[.581,.346,.337,orange],[.779,.317,.333,enamel],[.81,.304,.32,rim]]){
      const next=hood(z,h,w);
      // Leave the underside open over the receiver bore.
      strip(m,cover,next,tint,0,1);cover=next;
    }
    strip(m,cover,hood(.817,.293,.295),rim,0,1);
    // Different convergences in the plan and profile. Lock the broad orange
    // band to the same two physical stations on all three faces.
    ink(m,shell,(x,y,z,nx,ny)=>{
      if(ny>.91)return [station(z,[[-.427,322],[-.08,361],[.144,405],[.48,460],[.581,485],[.817,551]]),
        761+x*station(z,[[-.427,352],[.144,309],[.817,278]])];
      const u=station(z,[[-.427,218],[-.08,321],[.144,383],[.48,491],[.581,521],[.817,604]]);
      const top=station(z,[[-.427,105],[-.39,97],[.144,99],[.581,126],[.817,148]]);
      const low=station(z,[[-.427,153],[.144,154],[.255,183],[.817,186]]);
      const h=station(z,[[-.427,.367],[-.39,.408],[.144,.408],[.779,.317],[.817,.293]]);
      const v=y<h-.093?low:top+clamp((h-y)/.092,0,1)*(low-top)*.72;
      return [u,v];
    });
    const hatch=m.p.length;
    panel(m,1,.397,.423,bevel(-.095,0,.312,.125,.046),iron,steel);
    panel(m,1,.422,.432,bevel(.006,0,.125,.095,.021),steel,graphite);
    ink(m,hatch,(x,y,z,nx,ny)=>ny>.9?[station(z,[[-.41,212],[-.17,293],[-.12,308],[.13,389],[.217,407]]),761+x*378]:null);
    panel(m,1,.421,.427,rect(-.277,0,.091,.084),black);
    for(let j=-3;j<=3;j++)panel(m,1,.426,.433,rect(-.276+j*.023,0,.004,.081),iron);
    for(let j=0;j<5;j++){
      panel(m,1,.31,.332,rect(-.803+j*.059,0,.011,.214),iron,black);
    }
    for(const s of [-1,1]){
      // Recessed intake strips follow the two sloping faces of the cover.
      const slot=(z0,z1,u0,u1,rise,tint)=>{
        const at=(z,u)=>[s*(.226+.119*u),.408-.092*u+rise,z];
        const q=[at(z0,u0),at(z1,u0),at(z1,u1),at(z0,u1)];
        if(s<0)q.reverse();
        cap(m,q,tint);
      };
      slot(-.366,-.151,.105,.863,.002,iron);
      slot(-.351,-.166,.202,.766,.003,black);
      for(let j=0;j<7;j++)slot(-.34+j*.026,-.333+j*.026,.202,.766,.004,graphite);
      for(const z of [-.092,.101])stud(m,1,.432,z,s*.071,.012);
      const service=m.p.length;
      sides(m,s,.29,.315,bevel(.048,-.675,.221,.143,.043),steel,graphite);
      sides(m,s,.314,.318,bevel(.048,-.672,.177,.106,.028),graphite,rubber);
      sides(m,s,.317,.321,bevel(.038,-.676,.139,.091,.025),iron);
      ink(m,service,(x,y,z,nx)=>Math.abs(nx)>.9?[96+(z+.818)*284,236-y*314]:null);
      sides(m,s,.224,.371,bevel(-.178,-.772,.045,.057,.016),iron,rubber);
      const runs=m.p.length;
      line(m,s,.303,-.405,-.285);line(m,s,.344,-.331,-.253);
      ink(m,runs,(x,y,z,nx,ny,nz)=>y<-.2?[155+(z+.782)*102,351+ny*6]:
        [216+nz*7,251-y*220]);
      const hinge=m.p.length;
      sides(m,s,.289,.373,bevel(.077,-.375,.042,.095,.018),iron,rubber);
      sides(m,s,.308,.346,bevel(.025,.026,.209,.28,.077),iron,steel);
      ink(m,hinge,(x,y,z,nx)=>Math.abs(nx)>.95?[348+z*82,759-y*108]:null);
      sides(m,s,.315,.329,bevel(-.046,.531,.161,.236,.026),rubber,steel);
      sides(m,s,.327,.333,bevel(-.059,.531,.119,.209,.02),black);
      for(let j=0;j<4;j++){
        const z=.339+.092*j;
        const fin=m.p.length;
        sides(m,s,.332,.351,[[-.173,z],[.051,z+.089],[.051,z+.122],[-.173,z+.033]],iron,graphite);
        ink(m,fin,(x,y,t,nx)=>Math.abs(nx)>.9?[459+(t-z)*316+27*j,265-y*305]:null);
      }
      const rail=m.p.length;
      sides(m,s,.313,.343,bevel(.093,.536,.065,.272,.02),steel,graphite);
      ink(m,rail,(x,y,z,nx)=>Math.abs(nx)>.9?[station(z,[[.264,425],[.445,502],[.651,567],[.808,604]]),
        214-(y-.096)*318]:null);
      sides(m,s,.34,.35,bevel(.096,.548,.039,.103,.014),rubber,iron);
      sides(m,s,.349,.356,bevel(.096,.548,.017,.074,.008),ice,graphite,.68);
      for(const z of [.311,.759])stud(m,0,s*.343,.093,z,.014);
      for(const z of [-.383,-.104,.118])stud(m,0,s*.345,.194,z,.0125);
    }
    // Open receiver lip. Its inscribed radius clears the entire moving shroud.
    const lip=m.p.length;
    turn(m,2,0,0,20,[[.794,.293],[.815,.31,steel],[.849,.31,graphite],
      [.854,.307,nickel],[.949,.307,steel],[.961,.297,nickel],
      [.961,.269,graphite],[.946,.261,iron],[-.287,.261,rubber]],null,black);
    ink(m,lip,(x,y,z,nx,ny,nz)=>nx*x+ny*y>0?[616+220*(z-.794),238-263*(Math.abs(ny)>.73?x:y)]:null);
    return m;
  });

  const barrel=once(()=>{
    const m=fresh();
    turn(m,2,0,0,20,[[.71,.202],[.997,.202,rubber],[1.014,.227,iron],
      [1.058,.227,steel],[1.066,.223,graphite],[1.081,.223,rubber],[1.092,.229,nickel],
      [1.337,.229,steel],[1.342,.226,iron],[1.352,.226,rubber],[1.359,.232,steel],
      [1.412,.232,iron],[1.418,.23,graphite],[1.491,.23,orange],
      [1.496,.232,bronze],[1.565,.232,steel],[1.574,.226,graphite],[1.608,.226,rubber]]);
    ink(m,0,(x,y,z,nx,ny)=>[station(z,[[.71,671],[1.08,688],[1.34,765],[1.418,793],[1.491,815],[1.608,837]]),
      237-(Math.abs(ny)>.8?x:y)*335]);
    const lock=m.p.length;
    for(const s of [-1,1]){
      sides(m,s,.22,.236,bevel(0,1.218,.043,.112,.018),graphite,iron);
      sides(m,s,.235,.241,rect(0,1.218,.025,.071),steel);
    }
    ink(m,lock,(x,y,z,nx)=>Math.abs(nx)>.9?[739+288*(z-1.218),238-390*y]:null);
    const shroud=m.p.length;
    turn(m,2,0,0,8,[[1.589,.214],[1.589,.243,iron],[1.615,.255,steel],[1.69,.255,iron],
      [1.696,.252,graphite],[1.706,.255,steel],[1.895,.255,graphite],[1.977,.237,iron],
      [2,.222,steel],[2,.192,graphite],[1.98,.182,iron],[1.945,.182,rubber]],null,null,0,.5);
    ink(m,shroud,(x,y,z,nx,ny,nz)=>nz>.72?[1262+430*x,239-430*y]:
      nx*x+ny*y>.12?[846+(z-1.589)*167,236-(Math.abs(ny)>.8?x:y)*340]:null);
    for(const s of [-1,1]){
      const recess=m.p.length;
      sides(m,s,.233,.238,bevel(0,1.799,.069,.081,.018),rubber,iron);
      ink(m,recess,(x,y,z)=>[900+(z-1.799)*238,239-y*389]);
      for(const y of [-.058,.058])stud(m,0,s*.236,y,1.654,.012);
    }
    // Recessed optical stack. The glass follows the muzzle-on painting
    // independently of the metal housing. Keep a small energized pupil.
    const cell=m.p.length;
    turn(m,2,0,0,24,[[1.948,.184],[1.955,.17,black],[1.962,.164,nickel],
      [1.956,.158,iron],[1.9,.155,black],[1.888,.142,0x173341],[1.892,.128,0x396d80],
      [1.906,.107,0x6099a8],[1.917,.081,0x5794a7],[1.924,.049,0x376474],
      [1.928,.01,0x243f4c]]);
    ink(m,cell,(x,y)=>[1262-418*x,239-418*y]);
    turn(m,2,0,0,12,[[1.927,.011],[1.931,.006,0x407586,.18]],null,ice,.72);
    return m;
  });

  const inspection=once(()=>{
    const m=fresh();
    for(const part of [base(),yoke(),cradle(),barrel()]){
      for(const k of ['p','n','c','e','uv'])m[k].push(...part[k]);
    }
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    m.p.forEach((v,i)=>{const d=i%3;lo[d]=Math.min(lo[d],v);hi[d]=Math.max(hi[d],v)});
    const scale=4/(hi[2]-lo[2]),center=lo.map((v,i)=>(v+hi[i])/2);
    m.p=m.p.map((v,i)=>(v-center[i%3])*scale);
    return m;
  });
  // Lower convex support of the neutral receiver and optical shroud in Z,Y.
  // The extended muzzle is lowest when aiming down. At full kick its rear
  // end still stays above the breech envelope when aiming up.
  const support=[[-.977,-.158],[-.96,-.201],[-.898,-.245],[-.768,-.299],[-.73,-.309],
    [.815,-.31],[.849,-.31],[.949,-.307],[1.895,-.236],[1.977,-.219],[2,-.206]];
  const edge=circle(8,.5);
  function lift(localAxis,slot=0){
    const pitch=localAxis[1],horizontal=Math.sqrt(Math.max(0,1-pitch*pitch));
    let drop=0;
    for(const [z,y] of support)drop=Math.max(drop,-.36*(z*pitch+y*horizontal));
    // The muzzle overhangs the deck plate. When aiming up, the much
    // shorter breech instead passes over its upper rim at -.393 × .36.
    const slope=Math.abs(pitch),cos=Math.max(.001,horizontal);
    // At the rim of a horizontal obstacle of radius R the lowest possible
    // point is (.31 + R * |sin pitch|) / cos pitch in the yaw frame.
    const plate=.36*(.31+.817*slope)/cos-.146;
    const pads=.36*(.31+.766*slope)/cos-.144;
    const bolts=.36*(.31+.72*slope)/cos-.142;
    const deck=Math.min(drop-.14,Math.max(plate,pads,bolts));
    if(slot>1)return Math.max(0,drop-.175,deck);
    // Local +X points inboard on the port wing and outboard on starboard.
    // Bound the gentle rise of the airfoil toward the drive. The central
    // socket sits higher than this envelope and needs no wing correction.
    const inward=slot===1?-localAxis[0]:localAxis[0];
    const reach=.72*inward+.092*Math.sqrt(Math.max(0,1-inward*inward));
    const wing=.074*Math.max(0,reach-.12);
    let required=Math.max(0,deck,drop+wing-.18);
    // Only the muzzle can reach the inboard nacelle. Fit its measured
    // rising flank piecewise, checking the corners of a conservative prism.
    if(reach>.43&&horizontal>0){
      const right=localAxis[2]/horizontal,up=-pitch*inward/horizontal;
      for(const [x,y] of edge){
        const dx=.72*inward+.092*(right*x+up*y);
        const rise=Math.min(3.6*(dx-.43),.308+1.72*(dx-.525),.455+1.13*(dx-.61));
        required=Math.max(required,rise-.18-.72*pitch-.092*y*horizontal);
      }
    }
    return required;
  }

  // Sleeve tops sit just inside the yoke race. Each moves 39.6 mm, with
  // 7.2 mm of overlap at full extension. All lengths are socket-local.
  const step=.11,seatY=-.393,travel=.36*step;
  function sleeve(m,i,top){
    const width=.054-i*.0023,length=.198-i*.006,start=m.p.length;
    for(const s of [-1,1]){
      const ring=(y,dx,dz)=>bevel(0,s*.444,length+dz,width+dx,.012)
        .map(([z,x])=>[x,top+y,z]);
      const a=ring(-.13,-.003,-.005),b=ring(-.025,-.003,-.005);
      const c=ring(-.018,0,0),d=ring(0,0,0);
      strip(m,a,b,i%3===1?bronze:steel);
      strip(m,b,c,nickel);strip(m,c,d,graphite);
      strip(m,d,ring(0,-.006,-.012),iron);
    }
    ink(m,start,(x,y,z,nx,ny)=>Math.abs(ny)<.8?
      [372+(Math.abs(nx)>.71?z:Math.abs(x)-.444)*330,clamp(424+330*(top-y),424,465)]:null);
  }
  // At most two extra draws, even at the steepest pitch. Completed lower
  // stages share one static mesh. Only the final sleeve slides with the yoke.
  const stacks=[],sliders=[];
  function drawSupport(r,seat,anchor,basis,height){
    const count=Math.max(0,Math.ceil(height/travel)-1);
    if(count>0){
      const fixed=stacks[count]??=once(()=>{
        const m=fresh();
        for(let i=0;i<count;i++)sleeve(m,i,seatY+(i+1)*step);
        return m;
      });
      r.mesh('waylark-writ-stack-'+count,fixed,seat,.36,basis);
    }
    const moving=sliders[count]??=once(()=>{
      const m=fresh();sleeve(m,count,seatY);return m;
    });
    r.mesh('waylark-writ-slide-'+count,moving,anchor,.36,basis);
  }
  function draw(r,anchor,center,yawBasis,aimBasis,baseBasis,shoe,height=0){
    const seat=height>0?anchor.map((a,i)=>a-height*baseBasis[1][i]):anchor;
    r.mesh('waylark-writ-'+(shoe?.key||'base'),()=>base(shoe??null),seat,.36,baseBasis);
    if(height>0)drawSupport(r,seat,anchor,yawBasis,height);
    r.mesh('waylark-writ-yoke',fork,anchor,.36,yawBasis);
    r.mesh('waylark-writ-cradle',cradle,anchor,.36,aimBasis);
    r.mesh('mounted-gun-0',barrel,center,.36,aimBasis);
  }
  globalThis.WaylarkWeapon=Object.freeze({base,yoke,fork,cradle,barrel,inspection,draw,lift});
})();
