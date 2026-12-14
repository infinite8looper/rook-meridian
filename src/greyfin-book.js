'use strict';

// The blue carbon stays with Rook. The printer sends a separate, two-sided
// proof to the next port, even if the pilot finished the campaign years ago.
const greyfinProofId='greyfin-flyleaf';
function greyfinPages(){
 if(p?.slot!=='classic'||p.chapter<11||!greyfinMemory())return null;
 if(p.greyfinPost==='cap')return {
  title:'Under the peak',mark:'PEAK LINING',
  home:'That picture was of a dog. I drew him on a luggage label and Dad wore him clear through a summer. You could still read the weight on the back. Our dog weighed fourteen tons.',
  ink:'He took a fourteen-ton dog to sea.'
 };
 if(p.greyfinPost==='clock')return {
  title:'Eleven minutes',mark:'KITCHEN TIME',
  home:'I set the clock in our kitchen eleven minutes slow too. If Dad said he’d be home at six I could sit on the counter and count the last minute with him over the radio.',
  ink:'We liked to get home together.'
 };
 return {
  title:'The lost property book',mark:'CLAIM No. 3',
  home:p.eyelet.choice==='pocket'?
   'I know that pencil. He cut little notches in it so it wouldn’t roll down the drain when I drew on the steps. One of the notches made a perfect bird if you rubbed it sideways.':
   'I did make him wait. He had to tell me what colour his umbrella was before I’d give it back. He said it was the colour of a bruise. I gave him the blue one.',
  ink:p.eyelet.choice==='pocket'?'There’s a bird inside his pencil.':'Dad always came to claim something.'
 };
}
function receiveGreyfinProof(port){
 if(!port||!greyfinPages())return;
 const book=p.greyfinBook;
 if(!book){
  if(p.system==='New York'&&port==='Manhattan')return;
  p.greyfinBook={};
  log('The flyleaf · A printer’s envelope from Strider’s daughter is waiting at the concourse mail window.');
 }else if(book.first&&!book.bound&&(p.system!==book.system||port!==book.port)){
  book.bound=true;
  log('The flyleaf · Strider’s daughter has sent a note about the first reading. Look in the concourse post.');
 }
}
function greyfinReading(){
 return p.greyfinBook.first==='home'?
  'I started with my page. Someone laughed in just the place where Dad would have laughed. I looked up. It was my aunt. I hadn’t heard her do that in a long time.':
  'A pilot read your page. When I turned it over to read mine he came round to my side of the table. By the end everybody was on my side and there was a row of empty chairs opposite.';
}
function greyfinBookNote(){
 const b=p.greyfinBook;
 if(!b||!greyfinPages())return '';
 if(b.finished)return 'She opened the book with '+(b.first==='home'?'her page.':'my page.')+' I saved her note with the proof.';
 if(b.bound)return 'There’s a note from the first reading at the concourse mail window.';
 if(b.first)return 'I suggested opening with '+(b.first==='home'?'her story from home.':'my story from the ship.')+' The printer will send word when I reach another port.';
 if(b.opened)return b.turned?'She’s asked me to pick the opening page. I can send a reply from the notebook while docked.':'I should turn the proof over in my notebook. She wrote on the back.';
 return 'Strider’s daughter sent a printer’s proof to the concourse mail window.';
}
function greyfinMail(){
 const b=p.greyfinBook,pages=greyfinPages();
 if(!b||!pages||b.finished||b.first&&!b.bound)return '';
 const offer=b.bound?'The envelope has been opened twice. In the corner she’s drawn a little folding chair.':
  b.opened?greyfinBookNote():'A printer’s envelope for Elias Rook. Through the thin paper I can see my own handwriting, backwards.';
 return '<article class="leftcard section"><span class="eyebrow">Concourse post · Strider’s daughter</span><h2>The flyleaf</h2><p>'+offer+'</p>'+
  button(b.bound?'Read her note':b.opened?'Return to the proof':'Open the envelope','flyleaf:open','act primary')+'</article>';
}
function greyfinBookPanel(){
 const b=p.greyfinBook,pages=greyfinPages();
 if(!b?.opened||!pages)return '';
 const order=b.turned&&!b.first?(p.port?'<div class="actions" role="group" aria-label="Send one answer to the binder">'+
  button('Her page first · Home','flyleaf:home')+button('My page first · Ship','flyleaf:ship')+'</div>':'<p>Land at any port to send your answer.</p>'):'';
 const letter=b.finished?'<div class="hearth-letter"><b>After the reading</b><p>'+greyfinReading()+'</p></div>':'';
 const ship='<div class="hearth-letter carbon"><b>Ship · My page</b><p>'+greyfinMemory()+'</p></div>';
 return (!b.turned?ship:'')+letter+
  (b.turned&&!b.first?'<div class="hearth-letter"><p>'+pages.home+'</p><p>They’re letting me read the first two pages out loud. Which one ought to come first?</p></div>':'')+order+
  button('Turn the proof over','flyleaf:turn')+
  (b.turned?'<details class="mine-watch-roll"><summary>Read the ship page</summary><p>'+greyfinMemory()+'</p></details>':'')+
  (b.first?'<details class="mine-watch-roll"><summary>Read the home page</summary><p>'+pages.home+'</p></details>':'');
}
function readGreyfinProof(){
 const b=p.greyfinBook,v=counter.view;
 if(!b?.opened||page!=='notebook'||v?.key!==greyfinProofId+greyfinEdition()||v.turn)return;
 const facing=Math.cos(counter.heading)*Math.cos(counter.tilt);
 const side=facing<0?'Home · Her page':'Ship · My page';
 if(v.flyleafSide!==side){
  v.flyleafSide=side;
  const label=v.el?.querySelector?.('.vlabel');
  if(label)label.textContent=side;
 }
 if(b.turned||facing>-.82)return;
 b.turned=true;save();
 $('#flyleaf-note').textContent=greyfinBookNote();
 const panel=$('#flyleaf'),focused=panel.contains?.(document.activeElement);
 panel.innerHTML=greyfinBookPanel();
 if(focused)panel.querySelector?.('button')?.focus?.({preventScroll:true});
 // Keep the beginning of her letter in view when the reply replaces the
 // shorter transcript. The pilot needs to read it before choosing an order.
 panel.querySelector?.('.hearth-letter')?.scrollIntoView?.({block:'nearest'});
}
function greyfinBookAction(key){
 const b=p.greyfinBook,pages=greyfinPages();
 if(!b||!pages)return;
 const choice=JSON.stringify(['artifact',greyfinProofId]);
 if(key==='open'&&mode==='station'&&lastPortTab==='concourse'&&p.port&&greyfinMail()){
  const incoming=!b.opened||b.bound;
  if(!b.opened){
   b.opened=true;
   recordObservation('artifact',greyfinProofId,'The flyleaf · '+pages.title,'Concourse post');
  }
  if(b.bound)b.finished=true;
  if(incoming){log('The flyleaf · '+greyfinBookNote());save()}
  notebookGroup='artifact';notebookChoice=choice;openPage('notebook');
  $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});
  if(b.finished)$('#flyleaf .hearth-letter')?.scrollIntoView?.({block:'nearest'});
  return;
 }
 if(mode!=='menu'||page!=='notebook'||notebookChoice!==choice||!b.opened||counter.view?.key!==greyfinProofId+greyfinEdition())return;
 if(key==='turn'){
  const reverse=counter.view.turn?!counter.view.turn.back:Math.cos(counter.heading)*Math.cos(counter.tilt)>=0;
  turnFieldObject(reverse,reverse?'Home · Her page':'Ship · My page','flyleaf:turn','Turn the proof over');
  counter.view.turn.back=reverse;delete counter.view.flyleafSide;
  return;
 }
 if(!p.port||!b.turned||b.first||!['home','ship'].includes(key))return;
 Object.assign(b,{first:key,system:p.system,port:p.port});
 log('The flyleaf · '+greyfinBookNote());save();notebookPage();
 $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});
 $('#flyleaf-note')?.scrollIntoView?.({block:'nearest'});
}

// Editions have distinct texture keys. Two local pilots can open different
// memories in the same browser without sharing the previous pilot's ink.
function greyfinEdition(){
 return p.greyfinPost==='eyelet'?(p.eyelet.choice==='pocket'?'pencil':'umbrella'):p.greyfinPost;
}
function greyfinPaper(){
 const pages=greyfinPages(),edition=greyfinEdition();
 const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=2048;
 const g=sheet.getContext('2d'),random=seeded('flyleaf'),ink='#263538',blue='#2c556b',red='#953f31';
 const line=(d,color=ink,width=3,fill=null)=>{
  const path=new Path2D(d);
  if(fill){g.fillStyle=fill;g.fill(path)}
  g.strokeStyle=color;g.lineWidth=width;g.stroke(path);
 };
 const print=(s,x,y,font,color=ink)=>{g.font=font;g.fillStyle=color;g.fillText(s,x,y)};
 function paragraph(text,y){
  const font='italic 31px Georgia, serif';
  g.font=font;let row='';
  for(const word of text.split(' ')){
   const next=row?row+' '+word:word;
   if(g.measureText(next).width>810){print(row,100,y,font);row=word;y+=41}
   else row=next;
  }
  print(row,100,y,font);
 }
 for(const home of [false,true]){
  g.save();g.translate(0,home?1024:0);g.scale(1,1024/600);
  const paper=g.createLinearGradient(0,0,1024,30);
  for(const [x,c] of [[0,'#ad9273'],[.07,'#eadcbc'],[.47,'#fff6dc'],[.498,'#dbcaad'],[.504,'#fff6dc'],[.9,'#ebddbe'],[1,'#bba284']])paper.addColorStop(x,c);
  g.fillStyle=paper;g.fillRect(0,0,1024,600);
  for(let i=0;i<14000;i++){
   g.fillStyle=i%3?'#74542612':'#fff8eb63';
   g.fillRect(random()*1024,random()*600,1+random()*5,.8);
  }
  line('M62 44H962V556H62Z M81 118H943 M81 123H943 M81 490H943',blue,2);
  for(let i=0;i<7;i++){
   const x=home?982:42,y=60+i*80;
   g.beginPath();g.arc(x,y,6,0,Math.PI*2);g.fillStyle='#745e40';g.fill();
   line('M'+(x-4)+' '+y+'l7 -3',ink,4);
  }
  print(home?'AT HOME':'ABOARD',96,96,'bold 28px monospace',red);
  print(pages.mark,640,96,'bold 24px monospace',blue);
  print(pages.title,98,197,'bold 56px Georgia, serif');
  paragraph(home?pages.home:greyfinMemory(),268);
  print(home?pages.ink:'Elias Rook',100,535,'italic bold 30px Georgia, serif',blue);
  g.translate(825,186);g.rotate(home?.095:-.09);
  if(edition==='clock'){
   for(const radius of [54,47]){
    g.beginPath();g.arc(0,0,radius,0,Math.PI*2);g.strokeStyle=blue;g.lineWidth=2;g.stroke();
   }
   for(let i=0;i<60;i++){line('M0 -46v'+(i%5?3:8),blue,i%5?1:3);g.rotate(Math.PI/30)}
   line('M-36 -16L0 0L4 29',red,5);
  }else if(edition==='cap'){
   line('M-85 9Q-84 -43 14 -47Q56 -46 64 0L47 23Q0 5 -85 9Z',blue,4,'#62808a55');
   line('M-81 -5Q-5 -8 54 11M-34 10Q-27 49 85 37L47 23M-40 -44Q-7 -22 -18 -7',blue,3);
   line('M-56 -19L-62 -35L-49 -29L-42 -36L-40 -24L-33 -22L-35 -16H-56Z',red,3);
  }else if(edition==='pencil'){
   line('M-81 17L61 -37L92 -33L70 -14L-74 39Z M61 -37L70 -14M-77 28L66 -26',blue,3,'#a5703f3d');
   line('M-26 -26Q-7 -30 2 -18Q7 -38 27 -41',red,4);
  }else{
   line('M-73 0Q0 -103 73 0Q37 -20 0 0Q-37 -20 -73 0Z',blue,4,'#34669370');
   line('M0 -58V42Q0 62 -19 51M-32 -8Q-25 -48 0 -50Q25 -48 32 -8',blue,3);
  }
  g.restore();
 }
 return sheet;
}
