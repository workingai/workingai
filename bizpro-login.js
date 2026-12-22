// 직장인 AI 전용 로그인. 기존 마케팅 과정의 인증 및 경로는 변경하지 않는다.
(function () {
  'use strict';
  const GAS_API_URL = 'https://script.google.com/macros/s/AKfycbwmedfL4Q8uUhXqKg3xa1yMEfGGUHYjRrRn1wjZN3_n_QcUMqnxmHUi1OMT3oIhZCBtKA/exec';
  const el = id => document.getElementById(id);
  const form = el('auth-panel'), status = el('status'), submit = el('submit-btn');
  const loginTab = el('login-tab'), registerTab = el('register-tab');
  let mode = 'login';
  let busy = false;

  function showMode(next) {
    if (busy) return;
    mode = next;
    const registering = next === 'register';
    loginTab.setAttribute('aria-selected', String(!registering));
    registerTab.setAttribute('aria-selected', String(registering));
    form.setAttribute('aria-labelledby', registering ? 'register-tab' : 'login-tab');
    el('form-help').textContent = registering
      ? '강의에서 제공된 클래스 ID와 앞으로 사용할 개인접속코드를 입력하세요.'
      : '강의에서 제공된 클래스 ID와 가입 시 등록한 개인접속코드를 입력하세요.';
    el('personal-code').type = registering ? 'text' : 'password';
    el('personal-code').autocomplete = registering ? 'new-password' : 'current-password';
    submit.textContent = registering ? '가입하기' : '로그인하기';
    status.textContent = '';
  }

  // 날짜 비교는 한국 기준의 ISO 날짜 문자열로 수행한다.
  function selectCourse(registrationDate) {
    if (typeof registrationDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(registrationDate)) return null;
    const date = new Date(registrationDate + 'T00:00:00Z');
    if (isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== registrationDate) return null;
    if (registrationDate < '2026-10-01') return { key: 'workshop01', path: '/workshop01/01_wamingup.html' };
    if (registrationDate < '2026-12-21') return { key: 'gptwork', path: '/gptwork/01_wamingup.html' };
    return { key: 'pro_2612', path: '/bizpro/pro_2612/index.html' };
  }

  function saveLogin(result, code, course) {
    // 기존 워크북들이 사용하는 로그인 및 연동 키 유지.
    ['workshop01','gptwork','pro_2612'].forEach(k => localStorage.removeItem('workbook_course_login_' + k));
    localStorage.setItem('workbook_course_login_' + course.key, 'true');
    localStorage.setItem('workbook_logged_in', 'true');
    localStorage.setItem('workbook_access_code', code);
    localStorage.setItem('workbook_course_code', result.courseCode);
    localStorage.setItem('workbook_registration_date', result.registrationDate);
    localStorage.setItem('workbook_file_address', result.fileAddress || '');
    localStorage.setItem('gas_api_url', GAS_API_URL);
    localStorage.setItem('naver_client_id', result.naverClientId || '');
    localStorage.setItem('naver_client_secret', result.naverClientSecret || '');
    localStorage.setItem('gemini_api_key', result.geminiApiKey || '');
  }

  async function authenticate(classId, code, registering) {
    // 구버전 GAS는 알 수 없는 POST를 신규등록으로 간주할 수 있으므로,
    // 새 버전임을 먼저 확인하고 나서만 로그인/가입 요청을 보낸다.
    const check = await fetch(GAS_API_URL + '?action=employeeAuthVersion', { cache: 'no-store' });
    const version = await check.json();
    if (!check.ok || version.employeeAuthVersion !== 1) {
      throw new Error('직장인 AI 로그인 시스템 업데이트 중입니다. 관리자에게 문의해 주세요.');
    }
    const response = await fetch(GAS_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: registering ? 'employeeRegister' : 'employeeLogin', classId, code })
    });
    if (!response.ok) throw new Error('인증 서버에 연결하지 못했습니다. 다시 시도해 주세요.');
    const result = await response.json();
    if (!result.success) throw new Error(result.message || '클래스 ID 또는 개인접속코드가 일치하지 않습니다.');
    if (result.employeeAuthVersion !== 1 || typeof result.courseCode !== 'string' || result.courseCode.trim().toLowerCase() !== classId.toLowerCase()) {
      throw new Error('클래스 ID 또는 인증 정보를 확인할 수 없습니다. 관리자에게 문의해 주세요.');
    }
    const course = selectCourse(result.registrationDate);
    if (!course) throw new Error('가입일을 확인할 수 없습니다. 관리자에게 문의해 주세요.');
    saveLogin(result, code, course);
    location.assign(course.path);
  }

  loginTab.addEventListener('click', () => showMode('login'));
  registerTab.addEventListener('click', () => showMode('register'));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    const classId = el('class-id').value.trim();
    const code = el('personal-code').value.trim();
    if (!classId || !code) { status.textContent = '클래스 ID와 개인접속코드를 모두 입력해 주세요.'; return; }
    if (['workingai','jhchoi','mkt1008'].includes(code.toLowerCase())) {
      status.textContent = '관리자 또는 비밀번호 접속은 아래 별도 링크를 이용해 주세요.';
      return;
    }
    busy = true;
    submit.disabled = loginTab.disabled = registerTab.disabled = true;
    submit.textContent = mode === 'register' ? '가입 중…' : '확인 중…';
    status.textContent = '';
    try { await authenticate(classId, code, mode === 'register'); }
    catch (error) {
      status.textContent = error instanceof TypeError ? '네트워크 연결을 확인하고 다시 시도해 주세요.' : (error.message || '로그인하지 못했습니다.');
    } finally {
      busy = false;
      submit.disabled = loginTab.disabled = registerTab.disabled = false;
      submit.textContent = mode === 'register' ? '가입하기' : '로그인하기';
    }
  });
})();
