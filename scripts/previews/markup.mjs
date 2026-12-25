// Read the markup the game wrote into its page, for the clip preflight. This
// answers the questions a recorder setup asks about a page (is this button
// here, what does it say, is it disabled) and nothing about layout or pixels.
const empty=new Set(['area','br','circle','ellipse','hr','img','input','line','meta','path','polygon','polyline','rect','source','stop','use','wbr']);
const named={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',middot:'·'};
const plain=text=>text.replace(/&(#x[\da-f]+|#\d+|\w+);/gi,(all,code)=>code[0]!=='#'?named[code]??all:
 String.fromCodePoint(/^#x/i.test(code)?parseInt(code.slice(2),16):Number(code.slice(1))));

export function parsePage(html){
 const root={tag:'',attributes:{},children:[],parent:null};
 let at=root;
 for(const [,comment,close,tag,attributes,text] of html.matchAll(/(<!--[^]*?-->)|<\/([\w-]+)\s*>|<([\w-]+)((?:\s+|[^\s"'>]+(?:=(?:"[^"]*"|'[^']*'))?)*?)\s*\/?>|([^<]+|<)/g)){
  if(comment)continue;
  if(text!==undefined){at.children.push(plain(text));continue}
  if(close){
   for(let node=at;node.parent;node=node.parent)if(node.tag===close.toLowerCase()){at=node.parent;break}
   continue;
  }
  const node={tag:tag.toLowerCase(),attributes:{},children:[],parent:at};
  for(const [,key,double,single,bare] of attributes.matchAll(/([^\s=\/]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g))
   node.attributes[key.toLowerCase()]=plain(double??single??bare??'');
  at.children.push(node);
  if(!empty.has(node.tag)&&!/\/$/.test(attributes))at=node;
 }
 return root;
}
export const textOf=node=>typeof node==='string'?node:node.children.map(textOf).join('');
export function descendants(node){return node.children.flatMap(child=>typeof child==='string'?[]:[child,...descendants(child)])}

const part=/^([\w-]+)|^\.([\w-]+)|^#([\w-]+)|^\[([\w-]+)(?:(\^?=)"?([^"\]]*)"?)?\]|^:(last-child|first-child|disabled)|^:not\(([^()]+)\)/;
function matchesOne(node,simple){
 for(let rest=simple;rest;){
  const found=rest.match(part);
  if(!found)throw Error('Unread selector '+simple);
  const [all,tag,name,id,attribute,compare,value,pseudo,not]=found,has=node.attributes[attribute];
  if(tag&&node.tag!==tag.toLowerCase()||name&&!(node.attributes.class||'').split(/\s+/).includes(name)||id&&node.attributes.id!==id)return false;
  if(attribute&&(has===undefined||compare==='='&&has!==value||compare==='^='&&!has.startsWith(value)))return false;
  if(pseudo==='disabled'&&node.attributes.disabled===undefined)return false;
  if(pseudo?.endsWith('child')){
   const all=node.parent.children.filter(child=>typeof child!=='string');
   if(all.at(pseudo==='last-child'?-1:0)!==node)return false;
  }
  if(not&&matchesOne(node,not))return false;
  rest=rest.slice(all.length);
 }
 return true;
}
export function select(root,selector){
 const chains=selector.split(',').map(one=>one.trim().match(/(?:\[[^\]]*\]|[^\s>])+/g));
 if(selector.includes('>'))throw Error('Unread selector '+selector);
 return descendants(root).filter(node=>chains.some(chain=>{
  if(!matchesOne(node,chain.at(-1)))return false;
  let i=chain.length-2;
  for(let above=node.parent;i>=0&&above&&above.tag;above=above.parent)if(matchesOne(above,chain[i]))i--;
  return i<0;
 }));
}
