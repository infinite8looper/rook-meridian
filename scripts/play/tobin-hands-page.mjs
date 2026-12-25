const names=['Front','Right oblique','Right profile','Back','Left profile','Left oblique'];
const src=b=>'data:image/png;base64,'+b;
const n=x=>x.toFixed(3);

function controls(doc){
 const get=id=>doc.getElementById(id);
 const toggle=()=>{
  for(const id of ['overlay','plain','marks'])doc.body.classList.toggle(id,get(id).checked);
  get('mix').disabled=!get('overlay').checked;
  get('level').textContent=get('mix').value+'%';
  doc.body.style.setProperty('--level',get('mix').value/100);
 };
 for(const id of ['overlay','plain','marks','mix'])get(id).oninput=toggle;
 toggle();
 const list=[...doc.querySelectorAll('.tile')];
 let index=0;
 function select(i){
  index=(i+list.length)%list.length;
  const item=list[index];
  get('title').textContent=item.querySelector('span').textContent;
  get('detail').replaceChildren(item.querySelector('.pair').cloneNode(true));
 }
 list.forEach((button,i)=>button.onclick=()=>{select(i);get('zoom').showModal()});
 get('prev').onclick=()=>select(index-1);
 get('next').onclick=()=>select(index+1);
 get('close').onclick=()=>get('zoom').close();
 get('zoom').onkeydown=e=>{
  if(e.key==='ArrowLeft')select(index-1);
  if(e.key==='ArrowRight')select(index+1);
 };
}

export function tobinHandPage(tiles,spins,art){
 const groups={hands:[],neck:[],portrait:[],turns:[]};
 const defs=Object.entries(art).map(([name,png])=>{
  const [w,h]={body:[2172,724],rear:[1086,1448],face:[1536,1024]}[name];
  return `<image id="art-${name}" width="${w}" height="${h}" href="${src(png)}"/>`;
 });
 const card=(label,contents)=>`<button class="tile"><span>${label}</span><span class="pair">${contents}</span></button>`;
 for(const {v,frame,image,plain,side,marks,markers} of tiles){
  const [sheet,id]=v.name.split('-'),[x,y]=v.cell;
  const title=sheet==='rear'?(id==='1'?'Rear right':'Rear left'):names[id-1];
  const {width:w,height:h,scale,left,top}=frame;
  const art=`<use href="#art-${sheet}" transform="scale(${scale}) translate(${-x-left} ${-y-top})"/>`;
  const model=(mode,data)=>`<image class="${mode}" width="${w}" height="${h}" href="${src(data)}"/>`;
  const pane=(inside,key)=>{
   const dots=marks.map(m=>{
    const [u,v]=m[key];
    return `<circle cx="${n((u-left)*scale)}" cy="${n((v-top)*scale)}" r="3.7"/>`;
   });
   return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${inside}<g class="${key}">${dots.join('')}</g></svg>`;
  };
  const group=side!=='neck'?'hands':sheet==='face'?'portrait':'neck';
  const score=markers?markers.mean.toFixed(1)+' px':'unmarked';
  const name=side==='neck'?title:title+' · '+side+(markers?' hand':' forearm')+' · '+score;
  groups[group].push(card(name,pane(art,'observed')+pane(model('lit',image)+model('raw',plain),'point')));
 }
 for(const {image,yaw,side} of spins)groups.turns.push(card(yaw+'° · '+side,`<img alt="" src="${src(image)}">`));
 function section(k,label,description){
  return `<section id="${k}"><h2>${label}</h2><p>${description}</p><div class="grid">${groups[k].join('')}</div></section>`;
 }
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tobin · Hands and collar 08</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#171c1f;color:#f3eade;font:16px/1.45 system-ui}
header,main,nav{max-width:1560px;margin:auto;padding:1.1rem 3vw}header{padding-bottom:.2rem}
h1,h2{font:normal 2.35rem/1.12 Georgia,serif;letter-spacing:-.02em;margin:.55em 0 .25em}h2{font-size:1.9rem}
a{color:#efc18c;margin-right:1rem}p{color:#cbc8bf;margin:.6rem 0 1rem}
aside{background:#273037;position:sticky;top:0;z-index:1}nav{display:flex;flex-wrap:wrap;align-items:center;gap:.4rem 1.1rem;padding-block:.72rem;font-size:.9rem}
label{white-space:nowrap}input{accent-color:#efb373;vertical-align:middle}output{display:inline-block;width:3.2em}
section{scroll-margin-top:90px;margin-bottom:2.3rem}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}
#hands .grid{grid-template-columns:repeat(3,minmax(0,1fr))}#turns .grid{grid-template-columns:repeat(6,minmax(0,1fr))}
button{color:inherit;background:#303b42;border:0;border-radius:.48rem;padding:.45em .75em;font:inherit;cursor:pointer}
button:is(:focus-visible,:hover){outline:2px solid #efc18c}
.tile{overflow:hidden;cursor:zoom-in;padding:0;text-align:left;font-size:.91rem}.tile>span:first-child{display:block;padding:.5em .8em}
.pair{display:grid;grid-template-columns:1fr 1fr;background:#656461;align-items:center}
.pair svg,.pair img{min-width:0;width:100%;overflow:hidden}
.overlay .pair,.pair:has(img){grid-template-columns:1fr}.overlay .pair svg{grid-area:1/1}.overlay .pair svg+svg{opacity:var(--level)}
.observed{fill:#ffd072}.point{fill:#85ffda}circle{stroke:#342c26;stroke-width:1}
.raw,.plain .lit,circle{display:none}.plain .raw,.marks circle{display:inline}
dialog{background:#171c1f;color:inherit;width:min(1390px,96vw);border:1px solid #716654;border-radius:.6rem}
dialog::backdrop{background:#090806e6}dialog div:first-child{display:flex;align-items:center;gap:.4rem;margin-bottom:.7rem}
#title{flex:auto}#detail :is(svg,img){max-height:77vh;object-fit:contain}
@media(max-width:1150px){#hands .grid{grid-template-columns:1fr 1fr}#turns .grid{grid-template-columns:repeat(4,1fr)}}
@media(max-width:740px){.grid,#hands .grid{grid-template-columns:1fr}#turns .grid{grid-template-columns:1fr 1fr}section{scroll-margin-top:145px}}
</style><body><svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${defs.join('')}</defs></svg>
<header><a href="#hands">Hands</a><a href="#neck">Collar</a><a href="#portrait">Portrait</a><a href="#turns">Turnaround</a>
<h1>Tobin · Hands and collar 08</h1>
<p>Painting on the left, fitted model on the right. Select any pair to enlarge and use the arrow keys to step through the study.</p></header>
<aside><nav><label><input id="overlay" type="checkbox"> Overlay</label>
<label>Model <input id="mix" type="range" min="0" max="100" value="50"> <output id="level"></output></label>
<label><input id="plain" type="checkbox"> Construction</label>
<label><input id="marks" type="checkbox"> Hand landmarks</label></nav></aside>
<main>${section('hands','Fingers, wrists and rolled sleeves','Gold marks show detected joints and mint marks show the model. Labels give mean finger error in the original pixels. The rear views have about twice the resolution and no detections for the far hand. Watch for the missing fingers behind the apron in those two models.')}
${section('neck','Collar and throat','Construction removes the skin and portrait finish. Check how much of the neck the collar covers as the shoulders turn.')}
${section('portrait','Portrait cameras','The original chin and nape meet the new finish below the jaw. These six views use the close portrait paintings.')}
${section('turns','Turnaround','The nearer hand every 15°. These renders keep the finish on. Nail wear, creases and fine veins are interpretations of the small painted details.')}</main>
<dialog id="zoom" aria-labelledby="title"><div><span id="title"></span><button id="prev" aria-label="Previous">←</button><button id="next" aria-label="Next">→</button><button id="close">Close</button></div><div id="detail"></div></dialog>
<script>(${controls})(document)</script></body></html>`;
}
