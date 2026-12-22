(() => {
  const api = 'https://lhxwmdcsfsyrynvtwrfe.supabase.co/functions/v1/workingai-test-auth';
  const $ = id => document.getElementById(id);
  let mode = 'login', token = null;
  async function call(body) {
    const r = await fetch(api, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'});
    const result=await r.json();
    if(!result.success) throw new Error(result.message || '테스트 요청 실패');
    return result;
  }
  function showMode(m) {
    mode=m;
    $('login').setAttribute('aria-selected',String(m==='login'));
    $('register').setAttribute('aria-selected',String(m==='register'));
    $('submit').textContent=m==='register'?'가입하기':'로그인하기';
    $('error').textContent='';
  }
  $('login').onclick=()=>showMode('login');$('register').onclick=()=>showMode('register');
  const display=r=>{$('result').hidden=false;$('result').textContent=['인증 성공',r.title,'클래스: '+r.classCode,'등록일: '+r.registrationDate,'연결 경로: '+r.workbookPath].join('\n');$('logout').hidden=false;};
  $('form').onsubmit=async e=>{
    e.preventDefault();$('error').textContent='';$('submit').disabled=true;$('result').hidden=true;
    try{if(token)await call({action:'logout',token});token=null;const r=await call({action:mode,classId:$('classId').value,code:$('code').value});token=r.token;const session=await call({action:'session',token});display(session);$('code').value='';}
    catch(err){$('error').textContent=err.message;}
    finally{$('submit').disabled=false;}
  };
  $('logout').onclick=async()=>{try{if(token)await call({action:'logout',token});token=null;$('result').hidden=true;$('logout').hidden=true;$('error').textContent='로그아웃되었습니다.';}catch(err){$('error').textContent=err.message;}};
})();