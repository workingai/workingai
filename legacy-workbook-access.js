// June 2026 legacy workbook: separate, tab-scoped password gate.
(function () {
  'use strict';
  const sessionKey = 'workingai_legacy_password_verified';
  const expectedPassword = 'workingai';
  const script = document.currentScript;
  const hasAccess = () => sessionStorage.getItem(sessionKey) === 'true';
  function logout() { sessionStorage.removeItem(sessionKey); }
  function openPassword(onSuccess, onCancel) {
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-labelledby', 'legacy-password-title');
    dialog.innerHTML = `
      <style>
        .legacy-password-dialog{box-sizing:border-box;width:calc(100% - 32px);max-width:400px;margin:auto;padding:28px;border:1px solid #dddcd5;border-radius:18px;color:#172722;background:#fff;box-shadow:0 20px 60px #0003;font:inherit;text-align:left}
        .legacy-password-dialog::backdrop{background:#17272288;backdrop-filter:blur(4px)}
        .legacy-password-dialog h2{margin:0 0 10px;font-size:22px;font-weight:800;letter-spacing:-.04em;color:#172722}
        .legacy-password-dialog p{margin:0 0 20px;font-size:14px;line-height:1.6;color:#606d67}
        .legacy-password-dialog input{display:block;width:100%;box-sizing:border-box;padding:13px;border:1px solid #c4cbc6;border-radius:9px;font:inherit;color:#172722;background:white;outline:none}
        .legacy-password-dialog input:focus{border-color:#2a6b52;box-shadow:0 0 0 3px #2a6b5222}
        .legacy-password-dialog .legacy-actions{display:flex;gap:10px;margin-top:18px}
        .legacy-password-dialog button{flex:1;border:1px solid #deded7;border-radius:9px;background:#fff;color:#606d67;padding:12px;font:inherit;font-weight:700;cursor:pointer}
        .legacy-password-dialog button[type=submit]{background:#2a6b52;border-color:#2a6b52;color:#fff}
        .legacy-password-dialog #legacy-password-error{margin:10px 0 0;color:#a12b2b;font-size:13px}
        .legacy-password-dialog #legacy-password-error:empty{display:none}
      </style>
      <h2 id="legacy-password-title">구버전 워크북 비밀번호</h2>
      <p>2026년 6월 이전 강의에서 안내받은 비밀번호를 입력해 주세요.</p>
      <form>
        <input type="password" aria-label="비밀번호" placeholder="비밀번호 입력" autocomplete="current-password" required autofocus>
        <p id="legacy-password-error" role="alert"></p>
        <div class="legacy-actions"><button type="button">취소</button><button type="submit">입장하기</button></div>
      </form>`;
    dialog.className = 'legacy-password-dialog';
    document.body.appendChild(dialog);
    const input = dialog.querySelector('input');
    let accepted = false;
    dialog.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      if (input.value.trim().toLowerCase() !== expectedPassword) {
        dialog.querySelector('#legacy-password-error').textContent = '비밀번호가 올바르지 않습니다.';
        input.focus();
        input.select();
        return;
      }
      sessionStorage.setItem(sessionKey, 'true');
      accepted = true;
      dialog.close();
      onSuccess();
    });
    dialog.querySelector('button[type=button]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (!accepted && onCancel) onCancel();
    });
    dialog.showModal();
  }
  // Direct entry to a protected lesson must pass the same legacy gate.
  if (script.hasAttribute('data-legacy-page')) {
    if (!hasAccess()) {
      document.documentElement.style.visibility = 'hidden';
      location.replace('index.html');
    }
    return;
  }
  document.addEventListener('DOMContentLoaded', () => {
    const entry = document.querySelector('[data-legacy-entry]');
    if (entry) entry.addEventListener('click', event => {
      event.preventDefault();
      openPassword(() => location.assign(entry.href));
    });
    if (script.hasAttribute('data-legacy-index')) {
      const showContent = () => {
        const content = document.getElementById('workbook-content');
        content.hidden = false;
        content.classList.remove('hidden');
        content.classList.add('flex');
        const button = document.getElementById('logout-btn');
        button.hidden = false;
        button.classList.remove('hidden');
        button.classList.add('flex');
      };
      document.getElementById('logout-btn').addEventListener('click', () => { logout(); location.reload(); });
      if (hasAccess()) showContent();
      else openPassword(showContent, () => location.replace('../bizpro.html'));
    }
  });
})();
