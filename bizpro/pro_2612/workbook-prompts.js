// Restore just the current prompt. Some prompts are rebuilt when the exercise changes.
(()=>{
 const main=document.querySelector('main.wb-content');
 if(!main)return;
 const original=new Map(Array.from(main.querySelectorAll('textarea[id]'),t=>[t.id,t.value]));
 const message=document.createElement('span');
 message.className='wb-reset-feedback';
 message.setAttribute('role','status');
 let timer;
 main.addEventListener('click',e=>{
  const button=e.target.closest('button.wb-reset');
  if(!button)return;
  const key=button.dataset.target;
  let fields=[];
  if(key==='deep')fields=Array.from(main.querySelectorAll('#panel-deep textarea'));
  else if(key==='news'){if(document.getElementById('keyword-count'))document.dispatchEvent(new Event('workbook-news-reset'));else fields=[document.getElementById('keyword')];}
  else fields=[key?document.getElementById(key):button.closest('article').querySelector('textarea')];
  for(const field of fields){
   if(field.id==='mini-prompt')field.value=miniPrompts[currentIdea];
   else if(field.id==='mini-upgrade-prompt')field.value=upgradePrompt();
   else field.value=original.get(field.id)??field.defaultValue;
   field.dispatchEvent(new Event('input',{bubbles:true}));
  }
  const status=button.closest('article')?.querySelector('.status')||document.getElementById('lab-copy-status')||document.getElementById('copy-status');
  if(status&&key!=='deep'&&key!=='news')status.textContent='';
  message.textContent=key==='news'?'검색 조건을 초기화했습니다.':'기본값으로 되돌렸습니다.';
  button.before(message);clearTimeout(timer);timer=setTimeout(()=>message.remove(),1800);
 });
 // The collapsed body, as well as its header, opens the step.
 main.addEventListener('click',e=>{
  if(e.target.closest('button,a,input,textarea,select,[onclick]'))return;
  const card=e.target.closest('.lab-step,.guide-step,.warmup-card,.steps>.card');
  const head=card?.querySelector('.lab-step-head,.guide-step-head,.warmup-head,.card-head');
  if(head&&(head.getAttribute('aria-expanded')==='false'||card.classList.contains('opacity-60')))head.click();
 });
})();
