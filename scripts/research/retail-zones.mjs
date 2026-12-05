import fs from 'node:fs';
const text=fs.readFileSync(process.argv[2],'utf8').replace(/\r/g,'');
const blocks=text.split(/\n(?=\[)/);
const want=new RegExp(process.argv[3],'i');
for(const b of blocks){
 const name=(b.match(/^nickname\s*=\s*(.+)$/mi)||[])[1];
 if(!/^\[zone\]/i.test(b)||!name||!want.test(name))continue;
 const keep=b.split('\n').filter(l=>/^(nickname|pos|shape|size|rotate|toughness|density|repop_time|max_battle_size|pop_type|relief_time|encounter|faction|density_restriction|comment|sort|vignette_type|mission_type|lane_id|usage|path_label)\s*=/i.test(l)).map(l=>l.replace(/\s+/g,''));
 console.log(keep.join(' | '));
}
