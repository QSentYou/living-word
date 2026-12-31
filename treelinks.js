
let mapping=null;
const V=new URL(import.meta.url).search;
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
export function loadTreeLinks(){
 if(!mapping)mapping=fetch('data/chrono.json'+V).then(r=>{if(!r.ok)throw Error('Family tree');return r.json()}).then(d=>{
  const m=new Map();
  for(const n of d.tree.nodes)if(n.p&&!m.has(n.p))m.set(n.p,n.id);
  return m;
 }).catch(()=>{mapping=null;return new Map()});
 return mapping;
}
export function treeLink(m,id,name){
 const node=m&&m.get(id);
 if(!node)return '';
 return '<a class="lw-tree-link" href="#/tree/'+esc(encodeURIComponent(node))+'" aria-label="Show '+esc(name)+' in family tree">Show in family tree</a>';
}
