// Review the lossless game capture and the matching part of the original painting.
(() => {
 const panel=document.querySelector('#detail-inspector');
 if(!panel)return;
 const overview=document.querySelector('#live').parentElement;
 const game=new Image(),painting=document.querySelector('img[src="reference.webp"]');
 const marker=document.createElement('span');
 marker.className='detail-marker';
 marker.hidden=true;
 overview.append(marker);
 let x=.47,y=.29,drag=null,deviceBox=null;
 const canvases=panel.querySelectorAll('canvas'),readout=panel.querySelector('output');
 function draw(){
  if(!panel.open||!game.naturalWidth||!painting.naturalWidth)return;
  const gameWidth=game.naturalWidth,gameHeight=game.naturalHeight;
  const ratio=window.devicePixelRatio||1,rect=canvases[0].getBoundingClientRect();
  const width=Math.min(gameWidth,Math.max(1,deviceBox?.inlineSize||Math.round(rect.right*ratio)-Math.round(rect.left*ratio)));
  const height=Math.min(gameHeight,Math.max(1,deviceBox?.blockSize||Math.round(rect.bottom*ratio)-Math.round(rect.top*ratio)));
  const left=Math.min(gameWidth-width,Math.max(0,Math.round(x*gameWidth-width/2)));
  const top=Math.min(gameHeight-height,Math.max(0,Math.round(y*gameHeight-height/2)));
  for(const [i,source] of [game,painting].entries()){
   const canvas=canvases[i],sx=source.naturalWidth/gameWidth,sy=source.naturalHeight/gameHeight;
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
   canvas.getContext('2d').drawImage(source,left*sx,top*sy,width*sx,height*sy,0,0,width,height);
  }
  Object.assign(marker.style,{left:100*left/gameWidth+'%',top:100*top/gameHeight+'%',
   width:100*width/gameWidth+'%',height:100*height/gameHeight+'%'});
  readout.value='Game crop at ('+left+', '+top+') · '+width+' × '+height+' pixels';
 }
 function select(event){
  const rect=overview.getBoundingClientRect();
  x=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
  y=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));draw();
 }
 panel.addEventListener('toggle',()=>{
  marker.hidden=!panel.open;overview.classList.toggle('select-detail',panel.open);
  if(panel.open){overview.tabIndex=0;if(!game.src)game.src='study-senet-detail.png';draw()}
  else overview.removeAttribute('tabindex');
 });
 overview.addEventListener('pointerdown',event=>{
  if(!panel.open||event.button!==0||!event.isPrimary)return;
  drag=event.pointerId;overview.setPointerCapture(drag);select(event);
 });
 overview.addEventListener('pointermove',event=>{if(event.pointerId===drag)select(event)});
 overview.addEventListener('lostpointercapture',()=>{drag=null});
 overview.addEventListener('keydown',event=>{
  const step=event.shiftKey?64:8,offset={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[event.key];
  if(!panel.open||!game.naturalWidth||!offset)return;
  event.preventDefault();x=Math.max(0,Math.min(1,x+offset[0]/game.naturalWidth));y=Math.max(0,Math.min(1,y+offset[1]/game.naturalHeight));draw();
 });
 game.addEventListener('load',draw);painting.addEventListener('load',draw);
 const resize=new ResizeObserver(([entry])=>{deviceBox=entry.devicePixelContentBoxSize?.[0];draw()});
 try{resize.observe(canvases[0],{box:'device-pixel-content-box'})}catch{resize.observe(canvases[0])}
 window.addEventListener('resize',draw);
})();
