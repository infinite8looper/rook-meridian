#!/usr/bin/env node
// Keep original pixels. The local notes server keys feedback to these files.
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {writeFittingPage} from './hearth-neutral-page.mjs';
import {digest,referenceSet} from './reference-set.mjs';

const [directory,site]=process.argv.slice(2);
if(!directory||!site)throw Error('Usage: node scripts/play/review-reference.mjs <reference folder> <fresh review folder>');
const {role,title,sheets,images}=referenceSet(directory);
const framing=Object.fromEntries(images.map(i=>[i.name,[i.width,i.height]]));
const id=digest(images.map(i=>i.hash).join(''));
const manifest=JSON.stringify({reference:role,ids:{[role]:id},angles:{sheet:0},framing},null,2)+'\n';
const path=join(site,'neutral.json');
if(existsSync(path)&&readFileSync(path,'utf8')!==manifest)throw Error('Use a separate directory for each reference set');
mkdirSync(site,{recursive:true});
for(const {name,bytes} of images)writeFileSync(join(site,'still-'+role+'-sheet-'+name+'.png'),bytes);
writeFileSync(path,manifest);
writeFittingPage(site,{title,sheets});
