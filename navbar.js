/**
 * 공통 네비게이션 바 동적 로딩 및 인증 상태 제어 스크립트 (navbar.js)
 */

/**
 * [레이아웃 시프트 & FOUC 방지]
 * 이 IIFE는 스크립트 태그가 파싱되는 즉시 동기적으로 실행됩니다.
 * DOMContentLoaded를 기다리지 않고 <style>을 <head>에 삽입해
 * 브라우저가 body를 렌더링하기 전에 아래 CSS가 적용됩니다:
 *   1. body { opacity: 0 } — 콘텐츠 깜빡임 방지
 *   2. #navbar-placeholder { min-height: 64px } — navbar 공간 미리 예약
 *      (이 값이 없으면 navbar 삽입 시 콘텐츠가 아래로 밀림)
 */
(function () {
  const style = document.createElement('style');
  style.id = '__navbar-preload-style';
  style.textContent = [
    'html{overflow-x:hidden;}',
    'body{opacity:0;transition:opacity 0.2s ease, transform 0.3s ease-in-out;overflow-x:hidden;}',
    'body.menu-open{transform:translateX(-256px);}',
    '#navbar-placeholder{min-height:64px;}',
    // 드로어 & 백드롭은 <html> 직속으로 이동되므로 body transform에 영향 받지 않음
    '#mobile-menu-backdrop{position:fixed;inset:0;background:rgba(0,0,0,0.4);z-index:110;opacity:0;transition:opacity 0.3s ease;pointer-events:none;}',
    '#mobile-menu-backdrop.active{opacity:1;pointer-events:auto;}',
    '#mobile-menu{position:fixed;top:0;right:0;height:100%;width:256px;background:#fff;z-index:120;box-shadow:-4px 0 24px rgba(0,0,0,0.12);transform:translateX(100%);transition:transform 0.3s ease-in-out;display:flex;flex-direction:column;padding:24px;gap:16px;font-size:14px;font-weight:700;}',
    '#mobile-menu.open{transform:translateX(0);}',
  ].join('');
  document.head.appendChild(style);
})();

// 모든 페이지 마우스 우클릭 방지
document.addEventListener('contextmenu', event => event.preventDefault());

// migration 시트 기반 리다이렉트 처리 (5분 캐시 적용)
(async function checkMigrationRedirect() {
  const GAS_API_URL = "https://script.google.com/macros/s/AKfycbwmedfL4Q8uUhXqKg3xa1yMEfGGUHYjRrRn1wjZN3_n_QcUMqnxmHUi1OMT3oIhZCBtKA/exec";
  const CACHE_KEY = 'wa_redirect_rules';
  const CACHE_TTL = 5 * 60 * 1000; // 5분

  let rules = null;
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      const { data, ts } = JSON.parse(cached);
      if (Date.now() - ts < CACHE_TTL) {
        rules = data;
      }
    }
  } catch (e) {}

  // URL 정규화 헬퍼 (http/https, www, 끝 슬래시 제거)
  const normalizeUrl = (url) => {
    if (!url) return '';
    return url.toLowerCase()
      .replace(/^(https?:\/\/)?(www\.)?/, '')
      .replace(/\/+$/, '');
  };

  const checkRedirect = (rulesList) => {
    const normalizedCurrent = normalizeUrl(window.location.href);
    return rulesList.find(r => {
      const normalizedBefore = normalizeUrl(r.before);
      // 현재 주소가 before 주소를 포함하거나 완전히 일치하는지 대조
      return normalizedBefore && (normalizedCurrent.includes(normalizedBefore) || normalizedCurrent === normalizedBefore);
    });
  };

  // 1. 캐시된 규칙이 있으면 즉시 비교 후 리다이렉트 (깜빡임 최소화)
  if (rules) {
    const match = checkRedirect(rules);
    if (match && match.redirect) {
      window.location.replace(match.redirect);
      return;
    }
  }

  // 2. 캐시가 없거나 만료된 경우 백그라운드에서 신규 규칙 로드 및 캐시 갱신
  try {
    const res = await fetch(GAS_API_URL + '?action=getRedirects');
    const json = await res.json();
    const freshRules = json.rules || [];
    localStorage.setItem(CACHE_KEY, JSON.stringify({ data: freshRules, ts: Date.now() }));
    
    // 이전에 캐시가 없었을 때만 갱신된 규칙으로 한 번 더 확인
    if (!rules) {
      const match = checkRedirect(freshRules);
      if (match && match.redirect) {
        window.location.replace(match.redirect);
      }
    }
  } catch (e) {
    console.warn("리다이렉트 체크 실패:", e);
  }
})();

document.addEventListener('DOMContentLoaded', () => {
  const placeholder = document.getElementById('navbar-placeholder');
  if (!placeholder) {
    document.body.style.opacity = '1';
    return;
  }

  // 1. 현재 폴더 위치 분석 (워크숍 하위 폴더 여부 확인)
  const workshopMatch = window.location.pathname.match(/\/(workshop01|gptwork|workshop02|ssg|bizpro)(?:\/|$)/);
  const isSubdir = Boolean(workshopMatch);
  const prefix = /\/(?:ssg\/day2|bizpro\/[^/]+)(?:\/|$)/.test(window.location.pathname) ? '../../' : (isSubdir ? '../' : '');

  // 2. 공통 navbar.html 로드 (캐시 방지를 위해 버전 쿼리 추가)
  fetch(prefix + 'navbar.html?v=15')
    .then(res => {
      if (!res.ok) throw new Error('Navbar load error');
      return res.text();
    })
    .then(html => {
      // 서브디렉토리인 경우 경로를 상대경로(../)로 자동 보정
      let processedHtml = html;
      if (isSubdir) {
        processedHtml = processedHtml
          .replace(/href="index\.html"/g, 'href="' + prefix + 'index.html"')
          .replace(/href="mulcam01\.html"/g, 'href="' + prefix + 'mulcam01.html"')
          .replace(/href="(workshop01|gptwork|workshop02|ssg|bizpro)\//g, 'href="' + prefix + '$1/')
          .replace(/src="images\//g, 'src="' + prefix + 'images/');
      }

      if (/\/ssg(?:\/|$)/.test(window.location.pathname)) {
        processedHtml = processedHtml.replace(/(<a\b[^>]*href=")[^"]*("[^>]*>\s*<img\b[^>]*alt="Working AI")/, '$1' + (/\/ssg\/day2(?:\/|$)/.test(window.location.pathname) ? '../index.html' : './index.html') + '$2');
      }
      placeholder.innerHTML = processedHtml;

      // ★ 핵심: 드로어와 백드롭을 <html> 직속 자식으로 이동
      // body에 transform이 적용되면 fixed 요소의 기준이 body로 바뀌므로,
      // <html> 직속으로 이동시켜 뷰포트 기준 고정을 유지합니다.
      const drawer = document.getElementById('mobile-menu');
      const backdrop = document.getElementById('mobile-menu-backdrop');
      if (drawer) document.documentElement.appendChild(drawer);
      if (backdrop) document.documentElement.appendChild(backdrop);

      // 워크숍 실습 화면(ws01_index.html 제외)에서만 상단 네비게이션 좌우 끝 정렬 및 메뉴 간소화 적용
      const pathname = window.location.pathname;
      const isPro2612Index = /\/bizpro\/pro_2612(?:\/(?:index(?:\.html)?)?)?$/.test(pathname);
      const isWorkshopSubpage = isSubdir && !pathname.includes('ws01_index.html') && !isPro2612Index;
      if (isWorkshopSubpage) {
        // 1. 네비게이션 컨테이너를 전체 너비로 변경
        const navContainer = placeholder.querySelector('nav > div');
        if (navContainer) {
          navContainer.classList.remove('max-w-[1200px]', 'mx-auto');
          navContainer.classList.add('max-w-full');
        }

        // 2. 데스크톱 기본 링크 숨기기
        const desktopLinks = placeholder.querySelector('nav .hidden.md\\:flex');
        if (desktopLinks) {
          desktopLinks.classList.remove('md:flex');
        }

        // 3. 햄버거 버튼을 데스크톱에서도 표시
        const hamburgerBtn = document.getElementById('nav-hamburger-btn');
        if (hamburgerBtn) {
          hamburgerBtn.classList.remove('md:hidden');
        }
      }

      // navbar 삽입 완료 후 body 페이드인
      requestAnimationFrame(() => {
        document.body.style.opacity = '1';
      });

      // 3. 네비게이션 이벤트 핸들러 및 인증 상태 연동 초기화
      initNavbar(isSubdir, prefix);

      // 4. 우측 하단 카카오톡 플로팅 버튼 생성 및 추가 (서브디렉토리 제외)
      if (!isSubdir) {
        const kakaoBtn = document.createElement('a');
        kakaoBtn.href = 'https://open.kakao.com/me/choi_pro';
        kakaoBtn.target = '_blank';
        kakaoBtn.rel = 'noopener noreferrer';
        kakaoBtn.style.cssText = 'position: fixed; bottom: 24px; right: 24px; z-index: 9999; width: 60px; height: 60px; background-color: #FEE500; border-radius: 9999px; box-shadow: 0 4px 16px rgba(0,0,0,0.2); display: flex; align-items: center; justify-content: center; transition: transform 0.2s ease, hover 0.2s ease; cursor: pointer;';
        
        // 마우스 오버/아웃 효과
        kakaoBtn.addEventListener('mouseenter', () => {
          kakaoBtn.style.transform = 'scale(1.08)';
        });
        kakaoBtn.addEventListener('mouseleave', () => {
          kakaoBtn.style.transform = 'scale(1)';
        });

        const kakaoImg = document.createElement('img');
        kakaoImg.src = prefix + 'images/kakaotalk_logo.png';
        kakaoImg.alt = 'KakaoTalk';
        kakaoImg.style.cssText = 'width: 36px; height: 36px; object-fit: contain; pointer-events: none;';

        kakaoBtn.appendChild(kakaoImg);
        document.body.appendChild(kakaoBtn);
      }
    })
    .catch(err => {
    console.error('Failed to load shared navbar:', err);
    // 로드 실패해도 페이지는 보여줌
    document.body.style.opacity = '1';
  });
});

// 더보기 메뉴 토글 (화면이 왼쪽으로 밀리며 오른쪽에서 드로어가 나타나는 방식)
window.toggleMobileMenu = () => {
  const menu = document.getElementById('mobile-menu');
  const backdrop = document.getElementById('mobile-menu-backdrop');
  if (!menu || !backdrop) return;

  const isOpen = document.body.classList.contains('menu-open');
  if (!isOpen) {
    // 열기: body를 왼쪽으로 밀고, 드로어를 오른쪽에서 슬라이드인
    requestAnimationFrame(() => {
      document.body.classList.add('menu-open');
      menu.classList.add('open');
      backdrop.classList.add('active');
    });
  } else {
    // 닫기
    document.body.classList.remove('menu-open');
    menu.classList.remove('open');
    backdrop.classList.remove('active');
  }
};

function initNavbar(isSubdir, rootPrefix = isSubdir ? '../' : '') {
  const loginBtn = document.getElementById('nav-login-btn');
  const logoutBtn = document.getElementById('nav-logout-btn');
  const mobileLoginBtn = document.getElementById('mobile-login-btn');
  const mobileLogoutBtn = document.getElementById('mobile-logout-btn');

  // [로그인 버튼 클릭 시 처리]
  const handleLoginClick = () => {
    const isIndexPage = window.location.pathname.endsWith('index.html') || window.location.pathname.endsWith('/');
    if (isIndexPage && typeof openEntranceModal === 'function') {
      openEntranceModal();
    } else {
      const pageName = isSubdir ? window.location.pathname.replace(/^\//, '') : window.location.pathname.split('/').pop();
      const destIndex = rootPrefix + 'index.html';
      window.location.href = destIndex + '?redirect=' + pageName;
    }
  };

  if (loginBtn) {
    loginBtn.addEventListener('click', handleLoginClick);
  }
  if (mobileLoginBtn) {
    mobileLoginBtn.addEventListener('click', () => {
      handleLoginClick();
      window.toggleMobileMenu();
    });
  }

  // [로그아웃 버튼 클릭 시 처리]
  const handleLogoutClick = () => {
    localStorage.removeItem('ssg_authenticated_261015');
    localStorage.removeItem('ssg_authenticated_261021');
    sessionStorage.removeItem('ssg_authenticated_261021');
    sessionStorage.removeItem('ssg_authenticated_261015');
    localStorage.removeItem('workbook_logged_in');
    localStorage.removeItem('workbook_access_code');
    localStorage.removeItem('workbook_course_code');
    localStorage.removeItem('workbook_file_address');
    localStorage.removeItem('naver_client_id');
    localStorage.removeItem('naver_client_secret');
    localStorage.removeItem('gemini_api_key');
    window.location.href = rootPrefix + 'index.html';
  };

  if (logoutBtn) {
    logoutBtn.addEventListener('click', handleLogoutClick);
  }
  if (mobileLogoutBtn) {
    mobileLogoutBtn.addEventListener('click', handleLogoutClick);
  }

  // [인증 상태 기반 버튼 숨김/노출 상태값 제어]
  const isLoggedIn = localStorage.getItem('workbook_logged_in') === 'true';
  if (isLoggedIn) {
    if (loginBtn) loginBtn.classList.add('hidden');
    if (logoutBtn) logoutBtn.classList.remove('hidden');
    if (mobileLoginBtn) mobileLoginBtn.classList.add('hidden');
    if (mobileLogoutBtn) mobileLogoutBtn.classList.remove('hidden');
  } else {
    if (loginBtn) loginBtn.classList.remove('hidden');
    if (logoutBtn) logoutBtn.classList.add('hidden');
    if (mobileLoginBtn) mobileLoginBtn.classList.remove('hidden');
    if (mobileLogoutBtn) mobileLogoutBtn.classList.add('hidden');
  }

  // 비밀번호 로그인 상태에서 '직장인 AI' 혹은 실습실 링크 클릭 시 workingai_v1로 상시 강제 리다이렉트
  document.addEventListener('click', function (e) {
    const anchor = e.target.closest('a');
    if (anchor) {
      const text = anchor.textContent.trim();
      const href = anchor.getAttribute('href') || '';
      const destination = new URL(anchor.href, window.location.href);
      const isEmployeeDestination = /\/(workshop01|gptwork|workingai_v1|bizpro)(?:\/|$)/.test(destination.pathname);
      if ((text === '직장인 AI' || isEmployeeDestination) &&
          localStorage.getItem('workbook_access_code') === 'mkt1008') {
        e.preventDefault();
        e.stopImmediatePropagation();
        alert('마케터 AI 계정으로는 직장인 AI에 접근할 수 없습니다.');
        return;
      }
      if (destination.origin === window.location.origin && destination.pathname.includes('/workshop02/')) {
        const hasMarketingAccess = localStorage.getItem('workbook_logged_in') === 'true' &&
          localStorage.getItem('workbook_access_code') === 'mkt1008';
        if (!hasMarketingAccess) {
          e.preventDefault();
          const relativeDestination = 'workshop02/' + destination.pathname.split('/workshop02/')[1] + destination.search + destination.hash;
          if (typeof openEntranceModal === 'function') {
            openEntranceModal(relativeDestination);
          } else {
            const mainUrl = new URL(rootPrefix + 'index.html', window.location.href);
            mainUrl.searchParams.set('redirect', relativeDestination);
            window.location.href = mainUrl.href;
          }
          return;
        }
      }
      if (href.includes('workshop01/')) {
        if (localStorage.getItem('workbook_access_code') === 'workingai') {
          e.preventDefault();
          window.location.href = "/workingai_v1/index.html";
        }
      }
    }
  }, true);
}
function openShinsegaeWorkbook(anchor) {
  window.location.href = new URL('/workshop.html', window.location.href).href;
  return false;
}
