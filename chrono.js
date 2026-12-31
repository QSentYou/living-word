/* Timeline and family tree routes. */
let C=null;
export const initChrono=ctx=>{C=ctx};
export async function timelineRoute(){const T2=await import('./timeline2.js?v=0.1.128-cd22c65f');return T2.timelineRoute2({view:C.view,top:C.top,people:C.people,thumb:C.thumb})}
export async function treeRoute(){const FT=await import('./familytree.js?v=0.1.128-cd22c65f');return FT.familyTreeRoute({view:C.view,top:C.top,people:C.people,trans:C.trans})}
