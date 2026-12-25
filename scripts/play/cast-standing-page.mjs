import {fineViewer} from './cast-fine-viewer.mjs';

// Only controls and camera behaviour are shared. The exported page carries
// its own scene, material functions and revision-specific pin configuration.
export function standingPage(html,{colors,switches,display,finish,instructions}){
 const flags=Object.keys(switches).length+7;
 const patch=(match,value)=>{
  const next=html.replace(match,()=>value);
  if(next===html)throw Error('Unrecognised cast viewer '+match);
  html=next;
 };
 patch(/const colors=\{.*?\};/,'const colors='+JSON.stringify(colors)+';\nconst display='+display.name+'(model);');
 patch(/const layers=\{.*?\};/,'const layers='+JSON.stringify(switches)+';');
 patch('data-flags="11"','data-flags="'+flags+'"');
 patch('>Skin</label>','>Materials</label>');
 patch('>Match camera</button>','>Match camera</button><label><input id="previous" type="checkbox"> Previous cameras</label>');
 patch('const portraits={',"if(!Object.hasOwn(views,query.get('view')))el('view').value='body-1';\nconst portraits={");
 patch("v.camera[0]+'°',key","v.camera[0]+'°'+(v.previous?' / '+v.previous.camera[0]+'°':''),key");
 patch('v=views[id],d=detections[id]',"v=enabled('previous')&&views[id].previous?{...views[id],...views[id].previous}:views[id],d=detections[id]");
 patch('start?.length?1:2','start ? .67 : 2');
 patch("joints[focus+'-hand-9'].xyz","joints[focus+'-hand-9'].rest");
 patch('hand?[260,340]','hand?[169,222]');
 patch("if(k!=='rear'){",'{');
 patch('if(!W||!H)return;', "if(!W||!H||enabled('skin')&&!['body','face','rear'].every(k=>images[k]?.ready))return;");
 patch('  refresh();\n };\n im.src=',"  im.ready=true;refresh();\n };\n im.onerror=()=>{im.ready=true;el('info').textContent='Missing reference '+k;refresh()};\n im.src=");
 patch(/outfit\(query.get\('outfit'\).*?sync\(\);/,"outfit(query.get('outfit')!=='bare');el('skin').checked=!query.has('plain');el('previous').checked=query.has('previous');el('previous').oninput=refresh;el('fine').checked=!query.has('fast');sync();");
 patch("'trace','marks','edge','skin'];","'trace','marks','edge','skin','previous','fine'];");
 patch("}else if(d.face?.length){","}else if(v.picks){path(v.picks,false,true);\n  }else if(d.face?.length){");
 patch("if(v.fitNote)note=v.fitNote;","if(v.fitNote&&!hand)note=v.fitNote;");
 patch("else if(group==='rear'||id==='face-6')note+=' This angle was excluded from the landmark fit.';",'');
 patch(' Rear joints were excluded from the pose fit.',' Some joints are hidden by cloth or other fingers.');
 patch('const meshes=model.filter(m=>enabled(m.layer));','const meshes=display(enabled,show,W,H,!!start);');
 patch('Switch off Skin to see the underlying shape in blue. Toggle the garments to inspect their fit.',
  instructions);
 html=fineViewer(html,{finish,portrait:true,locks:true,tailored:true});
 const call=finish.name+"(...args,sheets,views,enabled('skin'),S,C)";
 patch(call,call.slice(0,-1)+',n*scale*v.scale,model[0])');
 return html;
}
