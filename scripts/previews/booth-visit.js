// In-browser pilot for the documented talk with Orrel at the last booth. The
// picture and sound passes press these buttons at the same instants.
const boothVisitButtons=[[6.5,'next'],[15,'next'],[25.5,'keep'],[36,'next']];
function boothVisitInput(frame,hz){
 for(const [second,action] of boothVisitButtons){
   if(frame!==second*hz)continue;
   const button=ui.querySelector('[data-action="evac:'+action+'"]');
   if(!button)throw Error('Missing booth action '+action+' at '+second+' seconds');
   button.click();
 }
}
