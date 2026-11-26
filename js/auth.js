(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});
  let currentUser = null;
  let pendingTemplateKey = null;
  let callbacks = {};

  function showAuthError(msg) {
    const box = document.getElementById('login-error-box');
    if (!box) return;
    if (!msg) {
      box.classList.add('hidden');
      box.textContent = '';
      return;
    }
    box.textContent = msg;
    box.classList.remove('hidden');
  }

  function applyPublicWebConfig(cfg) {
    if (!cfg) return;
    const titleEl = document.getElementById('login-site-title');
    if (titleEl && cfg.siteTitle) titleEl.textContent = cfg.siteTitle;

    const regTab = document.getElementById('auth-tab-register');
    if (regTab) {
      const allowReg = String(cfg.allowRegistration || 'true').toLowerCase() === 'true';
      regTab.classList.toggle('hidden', !allowReg);
    }
  }

  function updateAuthHeaderUI() {
    const signInBtn = document.getElementById('home-signin-btn');
    const userControls = document.getElementById('home-user-controls');
    const homeBadge = document.getElementById('home-user-badge');
    const topBadge = document.getElementById('topbar-user-badge');

    const signedIn = Boolean(currentUser);
    if (signInBtn) signInBtn.classList.toggle('hidden', signedIn);
    if (userControls) userControls.classList.toggle('hidden', !signedIn);

    if (signedIn) {
      const adminTag = isAdmin() ? ' (Admin)' : '';
      const icon = isAdmin() ? '🛡️' : '👤';
      const label = `${icon} ${currentUser.displayName || currentUser.username}${adminTag}`;
      if (homeBadge) homeBadge.textContent = label;
      if (topBadge) topBadge.textContent = label;
    }
  }

  function isAdmin() {
    return Boolean(
      currentUser && String(currentUser.role || '').trim().toLowerCase() === 'admin'
    );
  }

  function openLoginModal(templateKey) {
    pendingTemplateKey = templateKey || null;
    showAuthError('');
    const subEl = document.getElementById('login-site-subtitle');
    if (subEl) {
      subEl.textContent = pendingTemplateKey
        ? 'Sign in to customize this template live'
        : 'Sign in to open the live editing studio';
    }
    const loginScreen = document.getElementById('login-screen');
    if (loginScreen) loginScreen.classList.remove('hidden');
  }

  function closeLoginModal() {
    const loginScreen = document.getElementById('login-screen');
    if (loginScreen) loginScreen.classList.add('hidden');
  }

  function completeSignIn(res, openEditorImmediately) {
    currentUser = res.user || { username: 'editor', displayName: 'Editor', role: 'editor' };
    Atelier.State.applyRemoteDatabase({
      templates: res.templates,
      grandEntrances: res.grandEntrances,
      itineraryDesigns: res.itineraryDesigns,
      webConfig: res.webConfig
    });

    closeLoginModal();
    updateAuthHeaderUI();

    const chosenKey = pendingTemplateKey;
    pendingTemplateKey = null;

    if (openEditorImmediately) {
      const studioShell = document.getElementById('studio-shell');
      const gallery = document.getElementById('template-gallery-overlay');
      if (gallery) gallery.classList.add('hidden');
      if (studioShell) studioShell.classList.remove('hidden');
    }

    if (typeof callbacks.onAuthenticated === 'function') {
      callbacks.onAuthenticated(currentUser, chosenKey, Boolean(openEditorImmediately));
    }
  }

  async function performLogout() {
    await Atelier.Api.logout();
    currentUser = null;
    pendingTemplateKey = null;
    updateAuthHeaderUI();

    const studioShell = document.getElementById('studio-shell');
    const gallery = document.getElementById('template-gallery-overlay');
    if (studioShell) studioShell.classList.add('hidden');
    if (gallery) gallery.classList.remove('hidden');
    if (typeof callbacks.onLoggedOut === 'function') callbacks.onLoggedOut();
    Atelier.Toast && Atelier.Toast('Signed out successfully');
  }

  async function init(opts) {
    callbacks = opts || {};

    const tabLogin = document.getElementById('auth-tab-login');
    const tabReg = document.getElementById('auth-tab-register');
    const formLogin = document.getElementById('login-form');
    const formReg = document.getElementById('register-form');

    function switchAuthTab(mode) {
      showAuthError('');
      const isLogin = mode === 'login';
      if (tabLogin) tabLogin.classList.toggle('active', isLogin);
      if (tabReg) tabReg.classList.toggle('active', !isLogin);
      if (formLogin) formLogin.classList.toggle('hidden', !isLogin);
      if (formReg) formReg.classList.toggle('hidden', isLogin);
    }

    if (tabLogin) tabLogin.addEventListener('click', () => switchAuthTab('login'));
    if (tabReg) tabReg.addEventListener('click', () => switchAuthTab('register'));

    const closeLoginBtn = document.getElementById('close-login-btn');
    if (closeLoginBtn) closeLoginBtn.addEventListener('click', closeLoginModal);

    const homeSignInBtn = document.getElementById('home-signin-btn');
    if (homeSignInBtn) homeSignInBtn.addEventListener('click', () => openLoginModal(null));

    const homeLogoutBtn = document.getElementById('home-logout-btn');
    if (homeLogoutBtn) homeLogoutBtn.addEventListener('click', performLogout);

    const topLogoutBtn = document.getElementById('topbar-logout-btn');
    if (topLogoutBtn) {
      topLogoutBtn.addEventListener('click', () => {
        if (formLogin) formLogin.reset();
        performLogout();
      });
    }

    document.querySelectorAll('.js-toggle-pw').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inp = document.getElementById(btn.getAttribute('data-target'));
        if (!inp) return;
        inp.type = inp.type === 'password' ? 'text' : 'password';
        btn.textContent = inp.type === 'password' ? 'Show' : 'Hide';
      });
    });

    if (formLogin) {
      formLogin.addEventListener('submit', async (e) => {
        e.preventDefault();
        showAuthError('');
        const username = ((document.getElementById('login-username') || {}).value || '').trim();
        const password = (document.getElementById('login-password') || {}).value || '';
        const submitBtn = document.getElementById('login-submit-btn');

        if (!username || !password) {
          showAuthError('Please enter your username and password.');
          return;
        }
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Signing in...';
        }
        const res = await Atelier.Api.login(username, password);
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Sign In to Studio';
        }

        if (res && res.ok) {
          completeSignIn(res, true);
        } else if (res && res.networkError) {
          showAuthError('Unable to reach the authentication service. Please try again shortly.');
        } else {
          showAuthError((res && res.error) || 'Invalid username or password.');
        }
      });
    }

    if (formReg) {
      formReg.addEventListener('submit', async (e) => {
        e.preventDefault();
        showAuthError('');
        const username = ((document.getElementById('reg-username') || {}).value || '').trim();
        const displayName = ((document.getElementById('reg-displayname') || {}).value || '').trim();
        const password = (document.getElementById('reg-password') || {}).value || '';
        const submitBtn = document.getElementById('reg-submit-btn');

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Creating account...';
        }
        const res = await Atelier.Api.register(username, displayName, password);
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Create Account';
        }

        if (res && res.ok) {
          completeSignIn(res, true);
        } else if (res && res.networkError) {
          showAuthError('Unable to reach the registration service. Please try again shortly.');
        } else {
          showAuthError((res && res.error) || 'Unable to create account. Please try again.');
        }
      });
    }

    // Load public templates & site configuration immediately without login
    const pub = await Atelier.Api.fetchPublicConfig();
    if (pub && pub.ok) {
      if (pub.webConfig) {
        Atelier.State.applyRemoteDatabase({ webConfig: pub.webConfig });
        applyPublicWebConfig(pub.webConfig);
      }
      if (Array.isArray(pub.templates) && pub.templates.length) {
        Atelier.State.applyRemoteDatabase({
          templates: pub.templates,
          grandEntrances: pub.grandEntrances,
          itineraryDesigns: pub.itineraryDesigns
        });
      } else if (Array.isArray(pub.itineraryDesigns) && pub.itineraryDesigns.length) {
        Atelier.State.applyRemoteDatabase({
          grandEntrances: pub.grandEntrances,
          itineraryDesigns: pub.itineraryDesigns
        });
      }
      if (typeof callbacks.onPublicDataLoaded === 'function') {
        callbacks.onPublicDataLoaded();
      }
    }

    // Restore existing session cleanly if present
    if (Atelier.Api.getToken()) {
      const sess = await Atelier.Api.verifySession();
      if (sess && sess.ok) {
        completeSignIn(sess, false);
      }
    }
  }

  function isLoggedIn() {
    return Boolean(currentUser);
  }

  function getUser() {
    return currentUser;
  }

  Atelier.Auth = {
    init,
    isLoggedIn,
    isAdmin,
    getUser,
    openLoginModal,
    closeLoginModal
  };
})(window);
