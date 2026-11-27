(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});

  const APPS_SCRIPT_URL =
    'https://script.google.com/macros/s/AKfycbwJfNKWGnQZT2vRvkb8Rd_kuSJAmF0DlWPUquzpOXRNvBBk75gToXah5z-LQraAyNyK/exec';
  const TOKEN_KEY = 'atelier_vow_gs_token';

  function getToken() {
    try {
      return global.localStorage.getItem(TOKEN_KEY) || '';
    } catch (_) {
      return '';
    }
  }

  function setToken(token) {
    try {
      if (token) global.localStorage.setItem(TOKEN_KEY, token);
      else global.localStorage.removeItem(TOKEN_KEY);
    } catch (_) {}
  }

  async function parseResponse(res) {
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch (_) {
      return {
        ok: false,
        error: 'Service is temporarily unavailable. Please try again later.'
      };
    }
  }

  async function getAction(params) {
    const qs = new URLSearchParams(params || {}).toString();
    const url = APPS_SCRIPT_URL + (qs ? '?' + qs : '');
    try {
      const res = await fetch(url, { method: 'GET', redirect: 'follow' });
      return await parseResponse(res);
    } catch (_) {
      return { ok: false, networkError: true, error: 'Unable to connect to the server. Please check your connection.' };
    }
  }

  async function postAction(payload) {
    try {
      const res = await fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload || {})
      });
      return await parseResponse(res);
    } catch (_) {
      return { ok: false, networkError: true, error: 'Unable to connect to the server. Please check your connection.' };
    }
  }

  async function fetchPublicConfig() {
    return getAction({ action: 'publicConfig' });
  }

  async function verifySession() {
    const token = getToken();
    if (!token) return { ok: false, unauthorized: true };
    const data = await postAction({ action: 'verifySession', token });
    if (!data.ok && data.unauthorized) {
      setToken('');
    }
    return data;
  }

  async function login(username, password) {
    const data = await postAction({ action: 'login', username, password });
    if (data && data.ok && data.token) {
      setToken(data.token);
    }
    return data;
  }

  async function register(username, displayName, password) {
    const data = await postAction({ action: 'register', username, displayName, password });
    if (data && data.ok && data.token) {
      setToken(data.token);
    }
    return data;
  }

  async function logout() {
    const token = getToken();
    setToken('');
    if (token) {
      await postAction({ action: 'logout', token }).catch(() => {});
    }
  }

  async function saveTemplate(tplRecord) {
    return postAction({
      action: 'saveTemplate',
      token: getToken(),
      template: tplRecord
    });
  }

  async function deleteTemplate(key) {
    return postAction({
      action: 'deleteTemplate',
      token: getToken(),
      key
    });
  }

  async function saveGrandEntrances(items) {
    return postAction({
      action: 'saveGrandEntrances',
      token: getToken(),
      grandEntrances: items
    });
  }

  async function saveItineraryDesigns(items) {
    return postAction({
      action: 'saveItineraryDesigns',
      token: getToken(),
      itineraryDesigns: items
    });
  }

  async function saveWebConfig(webConfig) {
    return postAction({
      action: 'saveWebConfig',
      token: getToken(),
      webConfig
    });
  }

  async function fetchUserTemplates() {
    return postAction({ action: 'listUserTemplates', token: getToken() });
  }

  async function saveUserTemplate(tplRecord) {
    return postAction({ action: 'saveUserTemplate', token: getToken(), template: tplRecord });
  }

  async function deleteUserTemplate(key) {
    return postAction({ action: 'deleteUserTemplate', token: getToken(), key });
  }

  Atelier.Api = {
    APPS_SCRIPT_URL,
    getToken,
    setToken,
    fetchPublicConfig,
    verifySession,
    login,
    register,
    logout,
    saveTemplate,
    deleteTemplate,
    fetchUserTemplates,
    saveUserTemplate,
    deleteUserTemplate,
    saveGrandEntrances,
    saveItineraryDesigns,
    saveWebConfig
  };
})(window);
