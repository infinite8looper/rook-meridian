/* Rebuild the listening page from the installed voice bank, without copying audio. */
const fs=require('node:fs'),crypto=require('node:crypto');
const {values}=require('node:util').parseArgs({options:{output:{type:'string',default:'docs/voice-review.html'}}});
const catalog=JSON.parse(fs.readFileSync('assets/voice-catalog.json','utf8'));
const takes=JSON.parse(fs.readFileSync('assets/voice-takes.json','utf8'));
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const groups=new Map();let modern=0,preview=0,missing=0;
for(const record of catalog){
 const filename=crypto.createHash('sha256').update(record.key).digest('hex').slice(0,20)+'.mp3';
 if(!fs.existsSync('assets/voices/'+filename)){missing++;continue}
 const production=['qwen3-tts','breeze-tts-2','voxcpm2'].includes(takes[filename]?.engine);
 if(!production){preview++;continue}modern++;
 const id=record.profile.id;if(!groups.has(id))groups.set(id,[]);groups.get(id).push({record,filename});
}
const body=[...groups].map(([speaker,rows])=>'<details><summary>'+escape(speaker)+' · '+rows.length+' recordings</summary>'+rows.map(({record,filename})=>'<article data-scene="'+escape(record.scene||'')+'"><p>'+escape(record.text)+'</p><audio controls preload="none" src="../assets/voices/'+filename+'"></audio></article>').join('')+'</details>').join('');
fs.mkdirSync(require('node:path').dirname(values.output),{recursive:true});
fs.writeFileSync(values.output,'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Installed voice review</title><style>body{max-width:850px;margin:30px auto;padding:0 20px;background:#101923;color:#e4eef5;font:18px system-ui}summary{cursor:pointer;padding:20px 0;font-weight:bold}article{padding:10px 0 20px;border-bottom:1px solid #496}audio{width:100%}input{display:block;box-sizing:border-box;width:100%;padding:12px;margin-top:8px;font:inherit}[hidden]{display:none}</style><h1>Installed voice recordings</h1><p>'+modern+' reference-based takes, '+preview+' system-voice previews, '+missing+' missing recordings. Review acting, pronunciation, identity consistency and cinematic timing. File validation does not replace listening.</p>'+'<label>Find a character or line <input id=search type=search placeholder="Search recordings"></label><p id=matches role=status></p>'+body+`<script>
const search=document.querySelector('#search'),groups=[...document.querySelectorAll('details')];
const params=new URLSearchParams(location.search),scene=params.get('scene');
search.value=params.get('q')||'';
function filter(){
 const query=search.value.trim().toLowerCase();let count=0;
 for(const group of groups){
  const speaker=group.querySelector('summary').textContent.toLowerCase();let visible=0;
  for(const row of group.querySelectorAll('article')){
   row.hidden=(!!scene&&row.dataset.scene!==scene)||(!!query&&!speaker.includes(query)&&!row.textContent.toLowerCase().includes(query));
   if(!row.hidden)visible++;else row.querySelector('audio').pause();
  }
  group.hidden=!visible;if((query||scene)&&visible)group.open=true;count+=visible;
 }
 const matches=document.querySelector('#matches');
 matches.textContent=query||scene?count+' matching recording'+(count===1?'':'s'):'';
 if(scene){const all=document.createElement('a');all.href=location.pathname;all.textContent='Show all scenes';matches.append(' · ',all)}
}
search.addEventListener('input',filter);
if(scene||search.value)filter();
document.addEventListener('play',event=>{if(event.target.tagName==='AUDIO')for(const audio of document.querySelectorAll('audio'))if(audio!==event.target)audio.pause();},true);
</script></html>`);
console.log(JSON.stringify({recordings:modern,previews:preview,missing,characters:groups.size}));
