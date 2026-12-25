// Material islands traced inside Kade's own source crops. Each material
// owns a separate buffer. Pixels outside the island come from an interior
// swatch of that same material, including the four taps at a filtered edge.
export function kadeAtlas(sheets,views){
 if(sheets.kade?.source===sheets.face.pixels&&sheets.kade.body===sheets.body.pixels)return sheets.kade;
 const regions={};
 const box=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b]];
 function island(material,key,fallback,...polys){
  const [left,top,width=512,height=key.startsWith('face')?512:724]=views[key].cell;
  const sheet=key.startsWith('face')?sheets.face:sheets.body;
  const valid=new Uint8Array(width*height);
  for(const poly of polys){
   const last=Math.min(height,Math.ceil(Math.max(...poly.map(p=>p[1]))));
   for(let y=Math.min(...poly.map(p=>p[1]));y<last;y++){
    const cut=[];
    for(let j=0;j<poly.length;j++){
     const [x0,y0]=poly[j],[x1,y1]=poly[(j+1)%poly.length];
     if((y0>y)!==(y1>y))cut.push(x0+(x1-x0)*(y-y0)/(y1-y0));
    }
    cut.sort((a,b)=>a-b);
    for(let i=0;i<cut.length;i+=2)valid.fill(1,y*width+Math.ceil(cut[i]),y*width+Math.ceil(cut[i+1]));
   }
  }
  const [x0,y0,w,h]=fallback;
  const pixels=new Uint8ClampedArray(4*valid.length);
  // Interior distance gives a smooth transition to the isolated fallback
  // under a fringe or behind an ear. Never dilate into a neighbouring dye.
  const edge=valid.slice();
  const radius=material==='skin'&&key.startsWith('face')?13:material==='hair'?15:1;
  for(let i=width;i<edge.length-width;i++)if(edge[i])edge[i]=Math.min(radius,1+Math.min(edge[i-width],edge[i-1]));
  for(let i=edge.length-width-1;i>=width;i--)if(edge[i])edge[i]=Math.min(edge[i],1+Math.min(edge[i+width],edge[i+1]));
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const i=y*width+x;
   const u=valid[i]?x:x0+(x+Math.floor(y*.17))%w,v=valid[i]?y:y0+y%h;
   if(!valid[v*width+u])throw Error('Unsafe interior on '+material+' '+key);
   const q=((top+v)*sheet.w+left+u)*4;
   for(let c=0;c<3;c++)pixels[i*4+c]=sheet.pixels[q+c];
   pixels[4*i+3]=Math.round(255*edge[i]/radius);
  }
  (regions[material]??={})[key]={pixels,w:width,valid};
 }
 island('skin','face-1',[296,227,32,34],[[178,232],[182,209],[200,188],[236,172],[257,158],[281,124],
  [305,114],[323,126],[343,150],[356,182],[358,222],[350,273],[339,304],[323,321],
  [327,375],[296,416],[271,454],[246,417],[207,379],[201,322],[186,301]],
  box(211,343,318,397));
 island('skin','face-3',[308,247,41,38],[[255,243],[271,251],[282,278],[297,237],[326,190],[366,162],
  [392,154],[389,196],[414,245],[393,256],[386,284],[387,325],[353,336],
  [307,318],[281,315],[263,287]],[[359,270],[398,270],[405,284],[403,290],[400,295],[403,303],[397,309],[390,323],[360,317]],
  [[270,279],[324,270],[377,281],[389,309],[391,331],[382,347],[364,345],[332,336],[308,329],[282,317],[271,306]],
  [[209,224],[207,212],[210,207],[215,203],[223,201],[237,208],[244,214],[251,226],
   [256,233],[260,245],[258,256],[242,257],[230,251],[219,241]]);
 island('skin','face-5',[173,240,35,44],[[146,161],[165,120],[185,118],[225,157],[238,204],[242,257],[273,274],
  [267,311],[211,324],[156,332],[147,312],[140,278],[150,257],[126,245],[151,197]],
  [[135,269],[169,264],[172,311],[144,313],[136,303],[138,292],[133,286]],
  [[148,279],[235,265],[262,282],[250,307],[229,314],[214,323],[186,331],[159,338],[146,332],[145,312]],
  [[285,231],[288,216],[294,207],[298,191],[301,184],[309,180],[320,183],[327,191],
   [330,203],[326,219],[316,232],[302,244],[286,244]]);
 island('skin','body-1',[150,363,6,10],[[146,357],[160,357],[164,373],[157,377],[153,389],[145,383]]);
 island('hair','face-1',[178,81,41,43],[[118,175],[136,117],[178,65],[225,35],[274,21],[321,36],[369,78],
  [387,132],[378,184],[353,138],[321,101],[292,101],[266,126],[233,155],[175,190],[134,207]]);
 island('hair','face-3',[164,94,68,49],[[99,175],[115,113],[173,58],[228,27],[289,24],[342,46],[391,90],
  [390,123],[354,146],[316,181],[281,206],[241,184],[209,196],[196,229],[212,275],[187,296],[152,255],[123,220]]);
 island('hair','face-4',[192,102,94,76],[[146,149],[161,97],[218,43],[270,23],[323,36],[362,68],[388,108],
  [394,166],[368,209],[352,255],[330,285],[290,293],[228,288],[200,268],[172,216]]);
 island('hair','face-5',[254,82,73,44],[[149,88],[206,49],[278,20],[335,29],[388,65],[421,122],
  [423,181],[392,246],[366,288],[340,306],[338,250],[350,199],[329,164],[302,166],[275,186],[232,127],[192,90]]);
 island('fabric','body-1',[215,236,13,29],box(152,245,174,281),box(215,221,234,293),box(204,366,234,432));
 island('fabric','body-3',[115,629,12,27],box(112,625,134,668));
 island('fabric','face-4',[230,412,19,28],box(222,402,272,446));
 island('ceramic','face-3',[188,455,34,20],box(155,450,251,484));
 island('leather','face-4',[226,463,26,17],box(211,459,293,485));
 return sheets.kade={source:sheets.face.pixels,body:sheets.body.pixels,regions};
}
