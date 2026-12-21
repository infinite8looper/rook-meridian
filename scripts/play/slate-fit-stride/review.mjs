import {copyFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
const out=process.argv[2];
if(!out)throw Error('Pass review directory');
for(const file of ['0.png','10.png','32.png','walk.mp4','stride.json',...[0,12,22,33,44].map(i=>'side-'+i+'.png')])
 if(!statSync(join(out,file)).size)throw Error('Missing review file '+file);
for(const [from,to]of [['../trolley.png','first.png'],['passing.png','passing.png']])
 copyFileSync(new URL('../../../docs/reference/slate-custody/stride/'+from,import.meta.url),join(out,to));
copyFileSync(new URL('./review.html.in',import.meta.url),join(out,'index.html'));
