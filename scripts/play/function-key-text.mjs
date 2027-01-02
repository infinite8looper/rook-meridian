// Finds function keys in text a player can read. Takes plain text or markup.
// Command codes in data attributes are not shown, and “Sector F4” is a place.
// Used by tests/function-key-cues.test.mjs and scripts/play/key-cues.mjs.
export function functionKeys(text){
 const shown=String(text)
  .replace(/\s(?:data-[\w-]+|class|id|href|src|style)=(?:"[^"]*"|'[^']*')/g,' ');
 return [...shown.matchAll(/(?<![\w&#/.-])F(?:1[0-2]|[1-9])(?![\w])/g)]
  .filter(m=>!/\b(?:[Ss]ector|SECTOR|[Gg]rid) $/.test(shown.slice(0,m.index)))
  .map(m=>shown.slice(Math.max(0,m.index-50),m.index+40).replace(/\s+/g,' '));
}
