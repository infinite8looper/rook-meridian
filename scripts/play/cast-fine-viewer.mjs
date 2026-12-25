// Rendering quality has no bearing on the coordinates or visibility
// flags recorded with a pin. Use native samples for the outline tool
// and while dragging. Bound the high resolution buffer on large screens.
export function fineViewer(html,{finish,tailored,locks,portrait}){
 if(tailored)html=html
  .replace("jaw:'Jaw & mouth'","jaw:'Jaw & mouth',collar:'Neck & collar'")
  .replace("focus==='ear'?", "focus==='collar'?[208,124]:focus==='ear'?");
 if(portrait)html=html
  .replace("jaw:'Jaw & mouth'","jaw:'Jaw & mouth',gaze:'Eyes & brows'")
  .replace("focus==='ear'?", "focus==='gaze'?[134,76]:focus==='ear'?");
 const tag='>Materials</label>';
 const render=`const pixels=shadeConstruction(meshes,show,colors,W,H,S,C,(...args)=>${finish.name}(...args,sheets,views,enabled('skin')));`;
 if(!html.includes(tag)||!html.includes(render))throw Error('Cast viewer changed');
 return html.replace(tag,tag+'<label title="Four samples per pixel at rest, except in outline mode or on large canvases"><input type="checkbox" id="fine" checked>Fine hair</label>')
  .replace("'skin','zoom',","'skin','fine','zoom',")
  .replace(render,`const n=enabled('fine')&&!start&&!enabled('edge')&&W*H<=1500000?2:1;
 const sample=q=>{const [x,y,z]=show(q);return [n*x,n*y,z]};
 const high=shadeConstruction(meshes,sample,colors,W*n,H*n,S,C,(...args)=>${finish.name}(...args,sheets,views,enabled('skin')${locks?',S,C':''}));
 const pixels=resolveCoverage(high,W,H,n);`);
}
