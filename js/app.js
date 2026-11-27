(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});
  let toastTimer = null;
  let workspaceBooted = false;
  let activeGuestPreviewKey = null;
  let pendingTemplateKey = null;
  let galleryLimit = 6;
  let gallerySearchQuery = '';

  Atelier.Toast = function (message) {
    const el = document.getElementById('studio-toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  };

  function applyWebConfigToUI() {
    const cfg = Atelier.State.getWebConfig();
    if (!cfg) return;
    const titleEl = document.getElementById('studio-brand-title');
    const subEl = document.getElementById('studio-brand-subtitle');
    const galEyebrow = document.getElementById('gallery-brand-eyebrow');
    if (titleEl && cfg.siteTitle) titleEl.textContent = cfg.siteTitle;
    if (subEl && cfg.siteSubtitle) subEl.textContent = cfg.siteSubtitle;
    if (galEyebrow && cfg.siteTitle) {
      galEyebrow.textContent = /studio$/i.test(cfg.siteTitle.trim())
        ? `✦ ${cfg.siteTitle.trim()}`
        : `✦ ${cfg.siteTitle.trim()} Studio`;
    }
    if (cfg.brandAccent && /^#[0-9a-fA-F]{6}$/.test(cfg.brandAccent)) {
      document.documentElement.style.setProperty('--studio-gold', cfg.brandAccent);
    }
    if (cfg.siteTitle) {
      document.title = `${cfg.siteTitle} — ${cfg.siteSubtitle || 'Crafting your forever in frames'}`;
    }
  }

  function openGuestPreview(tplKey, entranceOverride) {
    const tpl = Atelier.State.STARTER_TEMPLATES[tplKey];
    if (!tpl) return;
    activeGuestPreviewKey = tplKey;

    const modal = document.getElementById('guest-preview-modal');
    const titleEl = document.getElementById('guest-preview-title');
    const iframeEl = document.getElementById('gp-iframe');
    const entSel = document.getElementById('gp-entrance-select');
    if (titleEl) titleEl.textContent = `${tpl.label} — Live Preview`;

    const sample = tpl.build();
    const chosenEntrance = entranceOverride || (sample.effects && sample.effects.entranceType) || 'wax-seal';
    if (sample.effects) sample.effects.entranceType = chosenEntrance;

    if (entSel && Atelier.State.getGrandEntrances) {
      const allEnts = Atelier.State.getGrandEntrances();
      const visibleEnts = allEnts.filter((e) => e.enabled !== false);
      const list = visibleEnts.length ? visibleEnts : allEnts;
      entSel.innerHTML = '';
      list.forEach((ent) => {
        const opt = document.createElement('option');
        opt.value = ent.type;
        opt.textContent = ent.label;
        entSel.appendChild(opt);
      });
      entSel.value = chosenEntrance;
    }

    if (iframeEl) {
      iframeEl.srcdoc = Atelier.Generator.generateHTML(sample, {
        isPreview: true,
        editMode: false,
        startOpened: false
      });
    }
    if (modal) modal.classList.remove('hidden');
  }

  function closeGuestPreview() {
    const modal = document.getElementById('guest-preview-modal');
    const iframeEl = document.getElementById('gp-iframe');
    if (modal) modal.classList.add('hidden');
    if (iframeEl) iframeEl.srcdoc = '';
  }

  function renderTemplateGallery(onSelectEdit) {
    const grid = document.getElementById('template-showcase-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const allKeys = Object.keys(Atelier.State.STARTER_TEMPLATES);
    const loadMoreWrap = document.getElementById('gallery-load-more-wrap');
    const loadMoreBtn = document.getElementById('gallery-load-more-btn');

    if (!allKeys.length) {
      if (loadMoreWrap) loadMoreWrap.classList.add('hidden');
      const skeletonCard = `
        <div class="template-showcase-card animate-pulse">
          <div class="h-44 bg-white/10 w-full"></div>
          <div class="p-4 space-y-3">
            <div class="h-4 bg-white/15 rounded w-2/3"></div>
            <div class="h-3 bg-white/10 rounded w-full"></div>
            <div class="h-3 bg-white/10 rounded w-4/5"></div>
            <div class="grid grid-cols-2 gap-2 pt-2">
              <div class="h-8 bg-white/10 rounded-lg"></div>
              <div class="h-8 bg-amber-400/20 rounded-lg"></div>
            </div>
          </div>
        </div>
      `;
      grid.innerHTML = Array(6).fill(skeletonCard).join('');
      return;
    }

    const q = gallerySearchQuery.trim().toLowerCase();
    const filteredKeys = q
      ? allKeys.filter((k) => {
          const t = Atelier.State.STARTER_TEMPLATES[k];
          const hay = `${k} ${t.label || ''} ${t.subtitle || ''} ${t.entranceLabel || ''}`.toLowerCase();
          return hay.includes(q);
        })
      : allKeys;

    if (!filteredKeys.length) {
      if (loadMoreWrap) loadMoreWrap.classList.add('hidden');
      grid.innerHTML = `
        <div class="col-span-full text-center py-12 px-6 rounded-2xl border border-white/10 bg-black/25">
          <p class="text-sm font-medium text-amber-200">No templates match "${gallerySearchQuery}"</p>
          <p class="text-xs text-slate-400 mt-1">Try searching for Royal, Jaipur, Hindi, Gujarati, or Mandana.</p>
        </div>
      `;
      return;
    }

    const visibleKeys = filteredKeys.slice(0, galleryLimit);
    if (loadMoreWrap && loadMoreBtn) {
      const remaining = filteredKeys.length - visibleKeys.length;
      if (remaining > 0) {
        loadMoreWrap.classList.remove('hidden');
        loadMoreBtn.textContent = `Load More Templates (${remaining} more)`;
      } else {
        loadMoreWrap.classList.add('hidden');
      }
    }

    visibleKeys.forEach((key) => {
      const tpl = Atelier.State.STARTER_TEMPLATES[key];
      const sample = tpl.build();
      const theme = Atelier.Themes.resolveTheme(sample.style);
      const c = theme.colors;
      const f = theme.pairing;
      const showGanesha =
        sample.effects &&
        (sample.effects.showGaneshaDoodle === true ||
          (theme.preset.hasGanesha && sample.effects.showGaneshaDoodle !== false));
      const decor = Atelier.Themes.getThemeDecorations(theme.preset.id, c.accent);

      const card = document.createElement('div');
      card.className = 'template-showcase-card';
      card.innerHTML = `
        <div class="template-preview-banner overflow-hidden" style="background: radial-gradient(circle at center, ${c.bgAlt}, ${c.bg}); color:${c.text};">
          <div class="absolute top-1 left-1 w-12 h-12 opacity-60 pointer-events-none">${decor.cornerSvg}</div>
          <div class="absolute top-1 right-1 w-12 h-12 opacity-60 pointer-events-none" style="transform:scaleX(-1)">${decor.cornerSvg}</div>
          ${
            showGanesha
              ? `<div class="w-10 h-10 mb-1">${Atelier.Themes.getGaneshaDoodleSvg(c.accent)}</div>`
              : `<span class="text-[10px] uppercase tracking-[0.25em] mb-1.5" style="color:${c.accent}">${sample.couple.monogram}</span>`
          }
          <div class="text-2xl font-semibold leading-tight relative z-10" style="font-family:${f.display}; color:${c.text}">
            ${sample.couple.partner1} &amp; ${sample.couple.partner2}
          </div>
          <div class="text-xs mt-1 opacity-80 relative z-10" style="font-family:${f.serif}; color:${c.textMuted}">
            ${sample.wedding.venueName}
          </div>
          <span class="mt-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-medium border relative z-10" style="border-color:${c.accent}; color:${c.accent}; background:${c.accentSoft}">
            ${tpl.entranceLabel}
          </span>
        </div>
        <div class="p-4 flex flex-col justify-between flex-1 gap-3">
          <div>
            <div class="flex items-center justify-between gap-2">
              <h3 class="text-sm font-semibold text-white">${tpl.label}</h3>
              <div class="flex gap-1">
                <span class="w-3 h-3 rounded-full border border-white/20" style="background:${c.bg}"></span>
                <span class="w-3 h-3 rounded-full border border-white/20" style="background:${c.accent}"></span>
              </div>
            </div>
            <p class="text-xs text-slate-400 mt-1 leading-relaxed">${tpl.subtitle}</p>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <button type="button" class="btn-ghost py-2 text-xs js-preview-tpl" data-tpl="${key}">
              👁 Preview
            </button>
            <button type="button" class="btn-primary-gold py-2 text-xs js-pick-tpl" data-tpl="${key}">
              ✎ Edit Live →
            </button>
          </div>
        </div>
      `;

      card.querySelector('.js-preview-tpl').addEventListener('click', () => openGuestPreview(key));
      card.querySelector('.js-pick-tpl').addEventListener('click', () => onSelectEdit(key));
      grid.appendChild(card);
    });
  }

  function refreshStarterDropdown(starterWrap) {
    const starterMenu = document.getElementById('starter-dropdown-menu');
    if (!starterMenu) return;
    starterMenu.innerHTML = '';
    Object.keys(Atelier.State.STARTER_TEMPLATES).forEach((key) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'studio-dropdown-item';
      item.textContent = Atelier.State.STARTER_TEMPLATES[key].label;
      item.addEventListener('click', () => {
        if (starterWrap) starterWrap.classList.remove('open');
        Atelier.State.applyStarter(key);
        Atelier.Preview.setMode(true);
        Atelier.Toast(`Switched to "${Atelier.State.STARTER_TEMPLATES[key].label}"`);
      });
      starterMenu.appendChild(item);
    });
  }

  function refreshJumpMenu(jumpWrap) {
    const menu = document.getElementById('jump-dropdown-menu');
    if (!menu) return;
    const state = Atelier.State.get();
    menu.innerHTML = '';
    (state.sections || []).forEach((sec) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'studio-dropdown-item';
      btn.textContent = sec.label || sec.type;
      btn.addEventListener('click', () => {
        if (jumpWrap) jumpWrap.classList.remove('open');
        Atelier.Preview.scrollToSection(sec.id);
      });
      menu.appendChild(btn);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const builderEl = document.getElementById('builder-panel');
    const iframeEl = document.getElementById('preview-iframe');
    const deviceFrameEl = document.getElementById('device-frame');
    const workspaceEl = document.getElementById('studio-workspace');
    const galleryOverlay = document.getElementById('template-gallery-overlay');
    const studioShell = document.getElementById('studio-shell');

    function setupDropdown(wrapperId, btnId) {
      const wrap = document.getElementById(wrapperId);
      const btn = document.getElementById(btnId);
      if (!wrap || !btn) return null;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = wrap.classList.contains('open');
        document.querySelectorAll('.studio-dropdown.open').forEach((el) => el.classList.remove('open'));
        wrap.classList.toggle('open', !isOpen);
        btn.setAttribute('aria-expanded', !isOpen ? 'true' : 'false');
      });
      return wrap;
    }

    document.addEventListener('click', () => {
      document.querySelectorAll('.studio-dropdown.open').forEach((el) => el.classList.remove('open'));
    });

    const jumpWrap = setupDropdown('jump-dropdown', 'jump-dropdown-btn');
    const starterWrap = setupDropdown('starter-dropdown', 'starter-dropdown-btn');

    const isEditorPage = /\/editor(\/index\.html)?\/?$/i.test(window.location.pathname);
    const urlTplParam = new URLSearchParams(window.location.search).get('tpl');

    function openTemplateGallery() {
      if (isEditorPage) {
        window.location.href = 'index.html';
        return;
      }
      if (studioShell) studioShell.classList.add('hidden');
      if (galleryOverlay) galleryOverlay.classList.remove('hidden');
    }

    function openEditorWorkspace(tplKey) {
      if (!Atelier.Auth.isLoggedIn()) {
        if (Atelier.Api && Atelier.Api.getToken && Atelier.Api.getToken()) {
          pendingTemplateKey = tplKey || '__open__';
          Atelier.Toast('Restoring your session…');
          return;
        }
        Atelier.Auth.openLoginModal(tplKey || null);
        return;
      }

      if (!isEditorPage) {
        window.location.href = `editor/index.html${tplKey ? '?tpl=' + encodeURIComponent(tplKey) : ''}`;
        return;
      }

      if (galleryOverlay) galleryOverlay.classList.add('hidden');
      if (studioShell) studioShell.classList.remove('hidden');

      if (!workspaceBooted) {
        workspaceBooted = true;
        const cfg = Atelier.State.getWebConfig();
        const initialKey =
          tplKey || (cfg && cfg.defaultTemplateKey && Atelier.State.STARTER_TEMPLATES[cfg.defaultTemplateKey] ? cfg.defaultTemplateKey : null);
        if (initialKey && Atelier.State.STARTER_TEMPLATES[initialKey]) {
          Atelier.State.applyStarter(initialKey);
        }

        Atelier.Builder.init(builderEl);
        Atelier.Preview.init({
          iframe: iframeEl,
          deviceFrame: deviceFrameEl
        });
        refreshJumpMenu(jumpWrap);

        Atelier.State.subscribe((_, meta) => {
          if (meta && meta.syncBuilderInputs) {
            Atelier.Builder.syncBoundInputs();
          }
          if (meta && meta.fullReload) {
            Atelier.Builder.render();
            refreshJumpMenu(jumpWrap);
          }
          Atelier.Preview.scheduleRender(meta);
        });
      } else {
        if (tplKey && Atelier.State.STARTER_TEMPLATES[tplKey]) {
          Atelier.State.applyStarter(tplKey);
        } else {
          Atelier.Builder.render();
          refreshJumpMenu(jumpWrap);
        }
        Atelier.Preview.setMode(true);
      }

      if (tplKey && Atelier.State.STARTER_TEMPLATES[tplKey]) {
        Atelier.Toast(`Editing "${Atelier.State.STARTER_TEMPLATES[tplKey].label}" live!`);
      }
      const edLoader = document.getElementById('editor-youtube-loader');
      if (edLoader) edLoader.classList.add('hidden');
    }

    function refreshTemplateViews() {
      renderTemplateGallery((tplKey) => {
        openEditorWorkspace(tplKey);
      });
      refreshStarterDropdown(starterWrap);
    }

    Atelier.OpenTemplateGallery = openTemplateGallery;
    Atelier.RefreshTemplateViews = refreshTemplateViews;
    Atelier.ApplyWebConfigToUI = applyWebConfigToUI;

    // Public Guest Preview Modal Controls
    const gpFrame = document.getElementById('gp-device-frame');
    const gpMobBtn = document.getElementById('gp-mobile-btn');
    const gpDeskBtn = document.getElementById('gp-desktop-btn');
    const gpReplayBtn = document.getElementById('gp-replay-btn');
    const gpEntSelect = document.getElementById('gp-entrance-select');
    const gpEditBtn = document.getElementById('gp-edit-btn');
    const gpCloseBtn = document.getElementById('gp-close-btn');

    if (gpMobBtn && gpFrame) {
      gpMobBtn.addEventListener('click', () => {
        gpFrame.classList.remove('desktop');
        gpFrame.classList.add('mobile');
        gpMobBtn.classList.add('active');
        if (gpDeskBtn) gpDeskBtn.classList.remove('active');
      });
    }
    if (gpDeskBtn && gpFrame) {
      gpDeskBtn.addEventListener('click', () => {
        gpFrame.classList.remove('mobile');
        gpFrame.classList.add('desktop');
        gpDeskBtn.classList.add('active');
        if (gpMobBtn) gpMobBtn.classList.remove('active');
      });
    }
    if (gpEntSelect) {
      gpEntSelect.addEventListener('change', () => {
        if (activeGuestPreviewKey) openGuestPreview(activeGuestPreviewKey, gpEntSelect.value);
      });
    }
    if (gpReplayBtn) {
      gpReplayBtn.addEventListener('click', () => {
        if (activeGuestPreviewKey) openGuestPreview(activeGuestPreviewKey, gpEntSelect ? gpEntSelect.value : null);
      });
    }
    if (gpEditBtn) {
      gpEditBtn.addEventListener('click', () => {
        const key = activeGuestPreviewKey;
        closeGuestPreview();
        openEditorWorkspace(key);
      });
    }
    if (gpCloseBtn) gpCloseBtn.addEventListener('click', closeGuestPreview);

    // Render all templates immediately on Home Page without requiring login!
    applyWebConfigToUI();
    refreshTemplateViews();

    const searchInput = document.getElementById('gallery-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        gallerySearchQuery = searchInput.value || '';
        galleryLimit = 6;
        refreshTemplateViews();
      });
    }
    const loadMoreBtnEl = document.getElementById('gallery-load-more-btn');
    if (loadMoreBtnEl) {
      loadMoreBtnEl.addEventListener('click', () => {
        galleryLimit += 6;
        refreshTemplateViews();
      });
    }

    // Home Header "Open Editor ->" button (for logged-in users browsing Home)
    const openCurrentEditorBtn = document.getElementById('close-gallery-btn');
    if (openCurrentEditorBtn) {
      openCurrentEditorBtn.addEventListener('click', () => openEditorWorkspace(null));
    }

    // Editing Area Controls
    const openGalTopBtn = document.getElementById('open-gallery-topbar-btn');
    if (openGalTopBtn) openGalTopBtn.addEventListener('click', openTemplateGallery);

    const saveSheetTopBtn = document.getElementById('topbar-save-sheet-btn');
    if (saveSheetTopBtn) {
      saveSheetTopBtn.addEventListener('click', async () => {
        const payload = Atelier.State.buildTemplatePayload();
        saveSheetTopBtn.disabled = true;
        saveSheetTopBtn.textContent = 'Saving...';
        const res = await Atelier.Api.saveTemplate(payload);
        saveSheetTopBtn.disabled = false;
        saveSheetTopBtn.textContent = '☁ Save Changes';
        if (res && res.ok) {
          Atelier.State.applyRemoteDatabase({ templates: res.templates });
          refreshTemplateViews();
          Atelier.Builder.render();
          Atelier.Toast(`Saved "${payload.label}" changes.`);
        } else {
          Atelier.Toast((res && res.error) || 'Unable to save changes. Please try again.');
        }
      });
    }

    const topDownloadBtn = document.getElementById('topbar-download-btn');
    if (topDownloadBtn) {
      topDownloadBtn.addEventListener('click', () => Atelier.Preview.downloadStandalone());
    }

    const mobileVpBtn = document.getElementById('vp-mobile-btn');
    const desktopVpBtn = document.getElementById('vp-desktop-btn');
    if (mobileVpBtn) mobileVpBtn.addEventListener('click', () => Atelier.Preview.setViewport('mobile'));
    if (desktopVpBtn) desktopVpBtn.addEventListener('click', () => Atelier.Preview.setViewport('desktop'));

    const modeEditBtn = document.getElementById('mode-edit-btn');
    const modeGuestBtn = document.getElementById('mode-guest-btn');
    if (modeEditBtn) modeEditBtn.addEventListener('click', () => Atelier.Preview.setMode(true));
    if (modeGuestBtn) modeGuestBtn.addEventListener('click', () => Atelier.Preview.setMode(false));

    const replayBtn = document.getElementById('replay-animations-btn');
    if (replayBtn) replayBtn.addEventListener('click', () => Atelier.Preview.replayAnimations());

    const openTabBtn = document.getElementById('open-new-tab-btn');
    if (openTabBtn) openTabBtn.addEventListener('click', () => Atelier.Preview.openInNewTab());

    const mobEditBtn = document.getElementById('mob-view-edit');
    const mobPreviewBtn = document.getElementById('mob-view-preview');
    function setMobileView(view) {
      if (!workspaceEl) return;
      workspaceEl.setAttribute('data-mobile-view', view);
      if (mobEditBtn) mobEditBtn.classList.toggle('active', view === 'edit');
      if (mobPreviewBtn) mobPreviewBtn.classList.toggle('active', view === 'preview');
    }
    if (mobEditBtn) mobEditBtn.addEventListener('click', () => setMobileView('edit'));
    if (mobPreviewBtn) mobPreviewBtn.addEventListener('click', () => setMobileView('preview'));

    // Instant hydrate from sessionStorage while fresh DB syncs in background
    try {
      const cachedPub = sessionStorage.getItem('tms_public_cache');
      if (cachedPub) {
        Atelier.State.applyRemoteDatabase(JSON.parse(cachedPub));
        applyWebConfigToUI();
        refreshTemplateViews();
      }
    } catch (_) {}

    // Initialize Auth & Public Data Sync
    Atelier.Auth.init({
      onPublicDataLoaded: (data) => {
        try {
          if (data && data.templates) sessionStorage.setItem('tms_public_cache', JSON.stringify(data));
        } catch (_) {}
        applyWebConfigToUI();
        refreshTemplateViews();
        if (isEditorPage && !Atelier.Auth.isLoggedIn() && !(Atelier.Api && Atelier.Api.getToken && Atelier.Api.getToken())) {
          const edLoader = document.getElementById('editor-youtube-loader');
          if (edLoader) edLoader.classList.add('hidden');
          Atelier.Auth.openLoginModal(urlTplParam || null);
        }
      },
      onAuthenticated: (_user, chosenTemplateKey, shouldOpenEditor) => {
        applyWebConfigToUI();
        refreshTemplateViews();
        if (isEditorPage || shouldOpenEditor || pendingTemplateKey) {
          const targetKey = chosenTemplateKey || urlTplParam || (pendingTemplateKey === '__open__' ? null : pendingTemplateKey);
          pendingTemplateKey = null;
          openEditorWorkspace(targetKey);
        }
      },
      onLoggedOut: () => {
        if (Atelier.Builder && Atelier.Builder.setTab) {
          Atelier.Builder.setTab('sections');
        }
        refreshTemplateViews();
      }
    });
  });
})(window);
