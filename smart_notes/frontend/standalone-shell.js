(() => {
  const LANG_KEY = 'smart-notes-lang';
  const THEME_KEY = 'smart-notes-theme';
  const VALID_THEMES = ['forest', 'ocean', 'violet', 'night'];
  const isEn = localStorage.getItem(LANG_KEY) === 'en';

  const copy = isEn
    ? {
        aiOnline: model => `AI Ready · ${model}`,
        aiOffline: 'AI Offline / Setup',
        loading: 'Loading settings…',
        testing: 'Testing connection…',
        testOk: model => `Connection succeeded (${model})`,
        testFail: msg => `Connection failed: ${msg}`,
        saving: 'Saving and testing…',
        saved: 'Saved and connected.',
        savedOffline: msg => `Saved, but health check failed: ${msg}`,
        failed: msg => `Request failed: ${msg}`,
        unknown: 'Unknown error',
        langBtn: '中文',
      }
    : {
        aiOnline: model => `AI 已连接 · ${model}`,
        aiOffline: 'AI 未配置 / 离线',
        loading: '正在读取配置…',
        testing: '正在测试连接…',
        testOk: model => `连接成功，当前模型：${model}`,
        testFail: msg => `连接测试失败：${msg}`,
        saving: '正在保存并测试…',
        saved: '设置已保存且连接正常。',
        savedOffline: msg => `设置已保存，但连接检测失败：${msg}`,
        failed: msg => `操作失败：${msg}`,
        unknown: '未知错误',
        langBtn: 'EN',
      };

  async function jsonFetch(url, options = {}) {
    const response = await fetch(url, options);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.detail || `HTTP ${response.status}`);
    }
    return data;
  }

  // ---- Theme selector ----
  const themeSelect = document.querySelector('#theme-select');
  const savedTheme = localStorage.getItem(THEME_KEY);
  const activeTheme = VALID_THEMES.includes(savedTheme) ? savedTheme : 'forest';
  document.documentElement.dataset.theme = activeTheme;
  if (themeSelect) {
    themeSelect.value = activeTheme;
    themeSelect.addEventListener('change', () => {
      const next = VALID_THEMES.includes(themeSelect.value) ? themeSelect.value : 'forest';
      document.documentElement.dataset.theme = next;
      localStorage.setItem(THEME_KEY, next);
    });
  }

  // ---- Language toggle ----
  const langToggle = document.querySelector('#lang-toggle');
  if (langToggle) {
    langToggle.textContent = copy.langBtn;
    langToggle.addEventListener('click', () => {
      localStorage.setItem(LANG_KEY, isEn ? 'zh-CN' : 'en');
      location.reload();
    });
  }

  // ---- AI Health badge & API Settings Dialog ----
  const healthBadge = document.querySelector('#ai-health-badge');
  const apiDialog = document.querySelector('#api-settings-dialog');
  const apiForm = document.querySelector('#api-settings-form');
  const apiResult = document.querySelector('#api-settings-result');
  const openBtn = document.querySelector('#api-settings-open');
  const closeBtn = document.querySelector('#api-settings-close');
  const cancelBtn = document.querySelector('#api-settings-cancel');
  const testBtn = document.querySelector('#api-settings-test');
  const saveBtn = document.querySelector('#api-settings-save');

  function renderHealth(health) {
    if (!healthBadge) return;
    const ai = health?.ai || {};
    if (ai.healthy) {
      healthBadge.textContent = copy.aiOnline(ai.model || 'AI');
      healthBadge.className = 'status good';
      healthBadge.title = ai.provider || 'OpenAI-compatible';
    } else {
      healthBadge.textContent = copy.aiOffline;
      healthBadge.className = 'status warn';
      healthBadge.title = ai.error || '';
    }
  }

  async function refreshHealth() {
    try {
      const data = await jsonFetch('/api/health');
      renderHealth(data);
    } catch (_) {
      renderHealth({ ai: { healthy: false } });
    }
  }

  function apiPayload() {
    return {
      base_url: document.querySelector('#api-base-url').value.trim(),
      api_key: document.querySelector('#api-key').value.trim() || null,
      model_id: document.querySelector('#api-model-id').value.trim(),
      vision_model_id: document.querySelector('#api-vision-model-id').value.trim() || null,
      auth_type: document.querySelector('#api-auth-type').value,
      chat_path: document.querySelector('#api-chat-path').value.trim(),
      models_path: document.querySelector('#api-models-path').value.trim(),
      timeout_seconds: Number(document.querySelector('#api-timeout').value),
      clear_api_key: document.querySelector('#api-clear-key').checked,
    };
  }

  async function openApiSettings() {
    if (!apiDialog) return;
    apiResult.textContent = copy.loading;
    apiResult.className = 'api-result show';
    apiDialog.showModal();
    try {
      const settings = await jsonFetch('/api/ai-settings');
      document.querySelector('#api-base-url').value = settings.base_url || '';
      document.querySelector('#api-model-id').value = settings.model_id || '';
      document.querySelector('#api-vision-model-id').value = settings.vision_model_id || '';
      document.querySelector('#api-auth-type').value = settings.auth_type || 'bearer';
      document.querySelector('#api-chat-path').value = settings.chat_path || '/chat/completions';
      document.querySelector('#api-models-path').value = settings.models_path || '/models';
      document.querySelector('#api-timeout').value = settings.timeout_seconds || 90;
      document.querySelector('#api-clear-key').checked = false;
      document.querySelector('#api-key').value = '';
      document.querySelector('#api-key').placeholder = settings.api_key_hint || 'sk-...';
      apiResult.className = 'api-result';
    } catch (error) {
      apiResult.textContent = copy.failed(error.message);
      apiResult.className = 'api-result error';
    }
  }

  openBtn?.addEventListener('click', openApiSettings);
  healthBadge?.addEventListener('click', openApiSettings);
  closeBtn?.addEventListener('click', () => apiDialog?.close());
  cancelBtn?.addEventListener('click', () => apiDialog?.close());

  testBtn?.addEventListener('click', async () => {
    if (!apiForm.reportValidity()) return;
    testBtn.disabled = true;
    apiResult.textContent = copy.testing;
    apiResult.className = 'api-result show';
    try {
      const health = await jsonFetch('/api/ai-settings/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(apiPayload()),
      });
      apiResult.textContent = health.healthy
        ? copy.testOk(health.model || document.querySelector('#api-model-id').value)
        : copy.testFail(health.error || copy.unknown);
      apiResult.className = `api-result ${health.healthy ? 'show' : 'error'}`;
    } catch (error) {
      apiResult.textContent = copy.testFail(error.message);
      apiResult.className = 'api-result error';
    } finally {
      testBtn.disabled = false;
    }
  });

  apiForm?.addEventListener('submit', async event => {
    event.preventDefault();
    saveBtn.disabled = true;
    apiResult.textContent = copy.saving;
    apiResult.className = 'api-result show';
    try {
      const data = await jsonFetch('/api/ai-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(apiPayload()),
      });
      apiResult.textContent = data.health?.healthy
        ? copy.saved
        : copy.savedOffline(data.health?.error || copy.unknown);
      apiResult.className = `api-result ${data.health?.healthy ? 'show' : 'error'}`;
      await refreshHealth();
    } catch (error) {
      apiResult.textContent = copy.failed(error.message);
      apiResult.className = 'api-result error';
    } finally {
      saveBtn.disabled = false;
    }
  });

  refreshHealth();
})();
