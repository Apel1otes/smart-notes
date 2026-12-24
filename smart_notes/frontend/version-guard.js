(() => {
  const expectedSchema = __API_SCHEMA_VERSION__;
  const expectedBuild = '__APP_BUILD__';
  const isEnglish = localStorage.getItem('smart-notes-lang') === 'en';
  const showGuard = message => {
    const guard = document.querySelector('#version-guard');
    const text = document.querySelector('#version-guard-message');
    if (text) text.textContent = message;
    const title = guard?.querySelector('h2');
    const button = guard?.querySelector('button');
    if (title) title.textContent = isEnglish ? 'App update in progress' : '程序正在更新';
    if (button) button.textContent = isEnglish ? 'Check again' : '重新检查';
    if (guard) guard.hidden = false;
    document.documentElement.classList.add('version-mismatch');
  };
  fetch('/api/app/version', { cache: 'no-store' })
    .then(response => response.ok ? response.json() : Promise.reject(new Error('old backend')))
    .then(version => {
      if (version.api_schema !== expectedSchema || version.build !== expectedBuild) {
        showGuard(
          isEnglish
            ? 'The page and backend versions do not match. Refresh the page or restart Smart Notes.'
            : '检测到页面与后台版本不一致，请刷新页面或重新启动智慧笔记。'
        );
      }
    })
    .catch(() => showGuard(
      isEnglish
        ? 'Cannot verify backend version. Make sure Smart Notes is running and click Check again.'
        : '无法连接后台版本接口，请确认智慧笔记后台已启动后点击重新检查。'
    ));
})();
