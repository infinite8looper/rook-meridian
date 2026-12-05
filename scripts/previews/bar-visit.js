// In-browser pilot for the documented first bar visit. Both recording passes
// press these campaign buttons at the same instants on their respective clocks.
const barVisitButtons=[[2,'next'],[12,'next'],[20,'next'],[28,'next'],[34,'window'],[36,'window']];
function barVisitInput(frame,hz){
 for(const [second,action] of barVisitButtons){
   if(frame!==second*hz)continue;
   const button=ui.querySelector('[data-action="hearth:'+action+'"]');
   if(!button)throw Error('Missing bar action '+action+' at '+second+' seconds');
   button.click();
 }
}
