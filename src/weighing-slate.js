// Emil's left-leaning print. Each pair is an advance and a set of chalk
// strokes on a 20-unit line. Preserve real word breaks at every width.
const slateLetters={
 I:[8,'M1 2L7 1.5 M4 2L3.7 14 M1 14L7 14'],
 T:[11,'M0 2Q5 1 11 1.3 M5 2L5 14'],
 Y:[10,'M0 2L5 8L10 1 M5 8L4 14'],
 a:[9,'M7 8C5 3 0 8 1 12S6 14 7 7L7 12Q7 14 9 14'],
 b:[9,'M1 1Q0 9 1 14C0 7 6 4 8 8S6 15 2 14'],
 c:[8,'M7 7C6 4 0 7 1 12Q2 16 7 13'],
 d:[9,'M7 8C4 3 0 8 1 12S6 15 7 9L8 1L8 14'],
 e:[9,'M1 10C4 10 9 8 7 6C5 4 0 7 1 11Q2 16 8 13'],
 f:[6,'M6 2Q1 -1 2 9L2 15 M0 7L6 6'],
 g:[9,'M7 7C5 4 0 7 1 12S7 13 7 7L7 15Q7 21 1 18'],
 h:[9,'M1 1L1 14C1 8 6 3 7 8L8 14'],
 i:[4,'M2 6L2.3 14 M2 2L2 2.7'],
 k:[8,'M1 1L1 14 M7 6L1 11 M3 10L8 14'],
 l:[4,'M1 1Q0 14 3 14'],
 m:[13,'M1 6L1 14C1 7 5 3 6 8L6 14C6 6 11 3 12 8L12 14'],
 n:[9,'M1 6L1 14C1 7 7 3 7 8L8 14'],
 o:[9,'M5 6C0 5 -1 14 4 14C9 15 10 6 5 6'],
 p:[9,'M1 6L1 19 M1 10C2 4 9 4 8 10Q7 16 1 13'],
 r:[7,'M1 6L1 14Q1 6 6 6'],
 s:[8,'M7 7C5 4 -2 8 3 10S9 15 1 14'],
 t:[7,'M3 3L3 12Q3 15 7 13 M0 7L6 6'],
 u:[9,'M1 6C0 18 6 15 7 9L7 6L8 14'],
 v:[9,'M1 6L4 14L8 6'],
 w:[13,'M1 6L3 14L6 7L9 14L12 6'],
 y:[9,'M1 6Q2 13 5 14 M8 6Q5 18 1 19'],
 '’':[4,'M2 1L1 4'],'.':[4,'M2 13L2 14'],',':[4,'M2 13L.5 16']
};
function slateWriting(words){
 if([...words].some(c=>c!==' '&&!slateLetters[c]))return '';
 const rand=seeded('Emil Vahl · '+words);
 let elapsed=0;
 const runs=words.split(' ').map(word=>{
  let advance=2;
  const strokes=[...word].map(c=>{
   const [width,path]=slateLetters[c],x=advance.toFixed(1),y=(rand()-.5).toFixed(2);
   advance+=width+1+rand()*.5;
   const delay=elapsed;
   elapsed+=c==='.'?17:34;
   return '<path transform="translate('+x+' '+y+') skewX('+(1+4*rand()).toFixed(1)+')" d="'+path+
    '" stroke-width="'+(1.18+rand()*.36).toFixed(2)+'" opacity="'+(.82+rand()*.18).toFixed(2)+
    '" pathLength="1" style="animation-delay:'+delay+'ms"/>';
  }).join('');
  elapsed+=22;
  const width=Math.ceil(advance)+1;
  return {width,strokes};
 });
 // Lay out once in pen units. The viewBox shares the exact aspect and
 // letterboxing of the painted table at any viewport size.
 const rows=[{width:0,ink:''}];
 for(const {width,strokes} of runs){
  let row=rows.at(-1);
  if(row.width&&row.width+width>242){
   row={width:0,ink:''};rows.push(row);
  }
  row.ink+='<g transform="translate('+row.width+' 0)">'+strokes+'</g>';
  row.width+=width+6;
 }
 const scale=Math.min(4,568/(rows.length*25),960/Math.max(...rows.map(r=>r.width)));
 const ink=rows.map(({ink},i)=>'<g transform="translate(0 '+(i*25)+')">'+ink+'</g>').join('');
 return '<svg class="emil-writing" aria-hidden="true" viewBox="0 0 1672 941">'+
  '<g transform="translate(835 466) rotate(-2.35) skewX(1) scale('+scale+') translate(-119 '+(4-rows.length*12.5)+')">'+
  ink+'</g></svg>';
}
