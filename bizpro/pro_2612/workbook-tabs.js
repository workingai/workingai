/* Keep the workbook page in place and delegate to its own exercise controls. */
(()=>{
 const nav=document.querySelector('main .wb-tabs');
 if(!nav||nav.classList.contains('research-tabs'))return;
 const tabs=Array.from(nav.querySelectorAll('button'));
 if(!tabs.length)return;
 const names=nav.dataset.pages.split(' ');
 const initial=tabs.findIndex(t=>t.matches('[aria-selected=true],[aria-pressed=true],.on'));
 let restoring=false;
 function sync(i){tabs.forEach((t,j)=>{t.tabIndex=i===j?0:-1})}
 function restore(){
  let i=names.indexOf(location.hash.slice(1));
  if(i<0&&location.hash)return;
  if(i<0)i=Math.max(initial,0);
  restoring=true;
  try{tabs[i].click();sync(i)}finally{restoring=false}
 }
 tabs.forEach((b,i)=>{
  b.addEventListener('click',()=>{sync(i);if(!restoring&&location.hash!=='#'+names[i])location.hash=names[i]});
  b.addEventListener('keydown',e=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   e.preventDefault();e.stopImmediatePropagation();
   const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowLeft'?-1:1)+tabs.length)%tabs.length;
   tabs[next].click();tabs[next].focus({preventScroll:true});
  },true);
 });
 window.addEventListener('hashchange',restore);restore();
})();
