(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});

  let containerEl = null;
  let activeTab = 'sections';
  let dragFromIdx = null;
  let userTemplatesCache = [];
  let userTemplatesLoaded = false;

  const TABS = [
    {
      id: 'sections',
      label: 'Sections',
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>`
    },
    {
      id: 'export',
      label: 'RSVP & Export',
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`
    },
    {
      id: 'db',
      label: 'Settings',
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>`
    }
  ];

  function h(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function init(panelEl) {
    containerEl = panelEl;
    render();
  }

  function isAdminUser() {
    return Boolean(Atelier.Auth && typeof Atelier.Auth.isAdmin === 'function' && Atelier.Auth.isAdmin());
  }

  function setTab(tabId) {
    if (tabId === 'db' && !isAdminUser()) {
      activeTab = 'sections';
      render();
      return;
    }
    activeTab = tabId;
    render();
  }

  function syncBoundInputs() {
    if (!containerEl) return;
    const s = Atelier.State.get();
    containerEl.querySelectorAll('[data-bind]').forEach((el) => {
      const val = getPath(s, el.getAttribute('data-bind'));
      if (val !== undefined && el.value !== String(val)) {
        el.value = String(val);
      }
    });
  }

  function getPath(obj, dotPath) {
    const parts = String(dotPath || '').split('.');
    let cur = obj;
    for (let i = 0; i < parts.length; i++) {
      if (cur == null) return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }

  function render() {
    if (!containerEl) return;
    const prevScrollEl = document.getElementById('builder-scroll');
    const prevScrollTop = prevScrollEl ? prevScrollEl.scrollTop : 0;
    const openDetailsKeys = [];
    containerEl.querySelectorAll('details[open]').forEach((d, i) => {
      openDetailsKeys.push(d.getAttribute('data-details-key') || String(i));
    });
    if (!userTemplatesLoaded && Atelier.Api && Atelier.Api.fetchUserTemplates && Atelier.Auth && Atelier.Auth.isLoggedIn()) {
      userTemplatesLoaded = true;
      Atelier.Api.fetchUserTemplates().then((res) => {
        if (res && res.ok && Array.isArray(res.userTemplates)) {
          userTemplatesCache = res.userTemplates;
          render();
        }
      }).catch(() => {});
    }
    const state = Atelier.State.get();
    const canViewSettings = isAdminUser();
    if (!canViewSettings && activeTab === 'db') {
      activeTab = 'sections';
    }
    const visibleTabs = canViewSettings ? TABS : TABS.filter((t) => t.id !== 'db');

    const tabsHtml = visibleTabs
      .map(
        (t) => `
      <button type="button" class="builder-tab-btn ${activeTab === t.id ? 'active' : ''}" data-tab="${t.id}">
        ${t.icon}
        <span>${t.label}</span>
      </button>
    `
      )
      .join('');

    let bodyHtml = '';
    if (activeTab === 'sections') bodyHtml = renderSectionsTab(state);
    else if (activeTab === 'design') bodyHtml = renderDesignTab(state);
    else if (activeTab === 'events') bodyHtml = renderDetailsMediaTab(state);
    else if (activeTab === 'export') bodyHtml = renderExportTab(state);
    else if (activeTab === 'db' && canViewSettings) bodyHtml = renderDbTab(state);

    containerEl.innerHTML = `
      <div class="builder-tabs" style="grid-template-columns: repeat(${visibleTabs.length}, 1fr);" role="tablist">${tabsHtml}</div>
      <div class="builder-scroll" id="builder-scroll">${bodyHtml}</div>
    `;

    bindEvents();
    if (openDetailsKeys.length) {
      containerEl.querySelectorAll('details').forEach((d, i) => {
        const k = d.getAttribute('data-details-key') || String(i);
        if (openDetailsKeys.includes(k)) d.setAttribute('open', '');
      });
    }
    const newScrollEl = document.getElementById('builder-scroll');
    if (newScrollEl && prevScrollTop > 0) {
      newScrollEl.scrollTop = prevScrollTop;
    }
  }

  function renderInlineSectionControls(sec, s) {
    if (sec.type === 'hero') {
      const entrances = Atelier.State.getGrandEntrances().filter((e) => e.enabled !== false);
      const entOpts = (entrances.length ? entrances : Atelier.State.getGrandEntrances())
        .map((e) => `<option value="${h(e.type)}" ${s.effects.entranceType === e.type ? 'selected' : ''}>${h(e.label)}</option>`)
        .join('');
      const themeOpts = Object.values(Atelier.Themes.PRESETS || Atelier.Themes.THEME_PRESETS || {})
        .map((t) => `<option value="${h(t.id)}" ${s.style.themeId === t.id ? 'selected' : ''}>${h(t.name)}</option>`)
        .join('');
      const fontOpts = Object.values(Atelier.Themes.FONT_PAIRINGS || {})
        .map((fp) => `<option value="${h(fp.id)}" ${s.style.fontPairingId === fp.id ? 'selected' : ''}>${h(fp.name || fp.label || fp.id)}</option>`)
        .join('');
      return `
        <div class="space-y-2 pt-2">
          <div class="field-grid">
            <div class="field-group">
              <label class="field-label">Partner 1</label>
              <input type="text" class="studio-input" data-bind="couple.partner1" value="${h(s.couple.partner1)}" />
            </div>
            <div class="field-group">
              <label class="field-label">Partner 2</label>
              <input type="text" class="studio-input" data-bind="couple.partner2" value="${h(s.couple.partner2)}" />
            </div>
          </div>
          <div class="field-grid">
            <div class="field-group">
              <label class="field-label">Monogram</label>
              <input type="text" class="studio-input" data-bind="couple.monogram" value="${h(s.couple.monogram)}" maxlength="7" />
            </div>
            <div class="field-group">
              <label class="field-label">Theme Palette</label>
              <select class="studio-select" data-bind="style.themeId">${themeOpts}</select>
            </div>
          </div>
          <div class="field-grid">
            <div class="field-group">
              <label class="field-label">Typography</label>
              <select class="studio-select" data-bind="style.fontPairingId">${fontOpts}</select>
            </div>
            <div class="field-group">
              <label class="field-label">Grand Entrance</label>
              <select class="studio-select" data-bind="effects.entranceType">${entOpts}</select>
            </div>
          </div>
          <div class="field-group">
            <label class="field-label">Couple Hero Portrait</label>
            <div class="flex gap-2">
              <input type="url" class="studio-input" id="hero-image-url-input" placeholder="https://... or Upload" value="${h(s.couple.heroImage && s.couple.heroImage.startsWith('data:') ? '[Uploaded Portrait]' : s.couple.heroImage)}" ${s.couple.heroImage && s.couple.heroImage.startsWith('data:') ? 'readonly' : ''} />
              <label class="btn-ghost shrink-0 cursor-pointer">Upload<input type="file" accept="image/*" id="hero-img-file" class="hidden" /></label>
              ${s.couple.heroImage ? `<button type="button" id="clear-hero-img-btn" class="btn-ghost shrink-0">✕</button>` : ''}
            </div>
          </div>
          <div class="toggle-row">
            <span class="toggle-title">Ganesha Doodle</span>
            <input type="checkbox" class="studio-switch" data-bind-bool="effects.showGaneshaDoodle" ${s.effects.showGaneshaDoodle ? 'checked' : ''} />
          </div>
          <div class="toggle-row">
            <span class="toggle-title">Ambient Particles</span>
            <input type="checkbox" class="studio-switch" data-bind-bool="effects.enableParticles" ${s.effects.enableParticles ? 'checked' : ''} />
          </div>
          <div class="toggle-row">
            <span class="toggle-title">Background Music</span>
            <input type="checkbox" class="studio-switch" data-bind-bool="music.enabled" ${s.music && s.music.enabled ? 'checked' : ''} />
          </div>
          ${
            s.music && s.music.enabled
              ? `<div class="field-group">
                  <label class="field-label">Music Source</label>
                  <div class="pill-group">
                    <button type="button" class="pill-btn ${!s.music.source || s.music.source !== 'custom' ? 'active' : ''}" data-set="music.source" data-val="synth">Built-in</button>
                    <button type="button" class="pill-btn ${s.music.source === 'custom' ? 'active' : ''}" data-set="music.source" data-val="custom">Custom URL</button>
                  </div>
                </div>
                ${
                  s.music.source === 'custom'
                    ? `<div class="field-group"><label class="field-label">Audio URL</label><input type="url" class="studio-input" placeholder="https://.../song.mp3" data-bind="music.customUrl" value="${h(s.music.customUrl || '')}" /></div>`
                    : `<div class="field-group"><label class="field-label">Melody</label><select class="studio-select" data-bind="music.synthPreset"><option value="canon" ${!s.music.synthPreset || s.music.synthPreset === 'canon' ? 'selected' : ''}>Canon in D</option><option value="romantic" ${s.music.synthPreset === 'romantic' ? 'selected' : ''}>Romantic Piano</option><option value="royal" ${s.music.synthPreset === 'royal' ? 'selected' : ''}>Royal Strings</option></select></div>`
                }`
              : ''
          }
        </div>`;
    }
    if (sec.type === 'countdown') {
      return `
        <div class="space-y-2 pt-2">
          <div class="field-group">
            <label class="field-label">Target Date &amp; Time</label>
            <input type="datetime-local" id="wedding-iso-input" class="studio-input" value="${h(s.wedding.dateISO)}" />
          </div>
          <div class="field-group">
            <label class="field-label">Clock Style</label>
            <div class="pill-group">
              <button type="button" class="pill-btn ${s.effects.countdownStyle === 'flip' ? 'active' : ''}" data-set="effects.countdownStyle" data-val="flip">3D Flip</button>
              <button type="button" class="pill-btn ${s.effects.countdownStyle === 'odometer' ? 'active' : ''}" data-set="effects.countdownStyle" data-val="odometer">Odometer</button>
            </div>
          </div>
        </div>`;
    }
    if (sec.type === 'scratch') {
      return `
        <div class="space-y-2 pt-2">
          <div class="field-group">
            <label class="field-label">Surprise Target</label>
            <div class="pill-group">
              <button type="button" class="pill-btn ${s.effects.scratchTarget === 'date' ? 'active' : ''}" data-set="effects.scratchTarget" data-val="date">Date</button>
              <button type="button" class="pill-btn ${s.effects.scratchTarget === 'venue' ? 'active' : ''}" data-set="effects.scratchTarget" data-val="venue">Venue</button>
              <button type="button" class="pill-btn ${s.effects.scratchTarget === 'message' ? 'active' : ''}" data-set="effects.scratchTarget" data-val="message">Note</button>
              <button type="button" class="pill-btn ${s.effects.scratchTarget === 'venue-countdown' ? 'active' : ''}" data-set="effects.scratchTarget" data-val="venue-countdown">Venue + Timer</button>
            </div>
          </div>
          <div class="field-group">
            <label class="field-label">Foil</label>
            <div class="pill-group">
              <button type="button" class="pill-btn ${s.effects.scratchFoil === 'gold' ? 'active' : ''}" data-set="effects.scratchFoil" data-val="gold">Gold</button>
              <button type="button" class="pill-btn ${s.effects.scratchFoil === 'silver' ? 'active' : ''}" data-set="effects.scratchFoil" data-val="silver">Silver</button>
              <button type="button" class="pill-btn ${s.effects.scratchFoil === 'rose-gold' ? 'active' : ''}" data-set="effects.scratchFoil" data-val="rose-gold">Rose Gold</button>
            </div>
          </div>
          <div class="field-group">
            <label class="field-label">Scratch Date &amp; Time (for Scratch Timer/Calendar)</label>
            <input type="datetime-local" class="studio-input" data-bind="effects.scratchDateISO" value="${h(s.effects.scratchDateISO || s.wedding.dateISO || '')}" />
          </div>
          <div class="field-group">
            <label class="field-label">Scratch Venue Maps URL</label>
            <input type="url" class="studio-input" data-bind="effects.scratchMapsUrl" value="${h(s.effects.scratchMapsUrl || '')}" placeholder="https://maps.google.com/?q=..." />
          </div>
          <div class="field-group">
            <label class="field-label">Hint Text</label>
            <input type="text" class="studio-input" data-bind="effects.scratchHint" value="${h(s.effects.scratchHint || '')}" />
          </div>
          <div class="field-group">
            <label class="field-label">Secret Message</label>
            <input type="text" class="studio-input" data-bind="effects.scratchMessage" value="${h(s.effects.scratchMessage || '')}" />
          </div>
        </div>`;
    }
    if (sec.type === 'itinerary') {
      const designs = (Atelier.State.getItineraryDesigns ? Atelier.State.getItineraryDesigns() : []).filter((d) => d.enabled !== false);
      const opts = designs
        .map((d) => `<option value="${h(d.type)}" ${(s.effects.itineraryDesign || 'classic-grid') === d.type ? 'selected' : ''}>${h(d.label)}</option>`)
        .join('');
      const eventMapInputs = (s.events || [])
        .map(
          (ev, eIdx) => `
          <div class="field-group">
            <label class="field-label">${h(ev.name || `Event ${eIdx + 1}`)} — Maps URL</label>
            <input type="url" class="studio-input" data-bind="events.${eIdx}.mapsUrl" value="${h(ev.mapsUrl || '')}" placeholder="https://maps.google.com/?q=..." />
          </div>`
        )
        .join('');
      return opts
        ? `<div class="space-y-2 pt-2">
            <div class="field-group"><label class="field-label">Itinerary Design</label><select class="studio-select" data-bind="effects.itineraryDesign">${opts}</select></div>
            <div class="toggle-row"><span class="toggle-title">Add to Calendar (.ics)</span><input type="checkbox" class="studio-switch" data-bind-bool="utilities.enableCalendar" ${s.utilities.enableCalendar ? 'checked' : ''} /></div>
            <div class="toggle-row"><span class="toggle-title">Get Directions Links</span><input type="checkbox" class="studio-switch" data-bind-bool="utilities.enableDirections" ${s.utilities.enableDirections ? 'checked' : ''} /></div>
            ${eventMapInputs}
          </div>`
        : '';
    }
    if (sec.type === 'gallery') {
      return `
        <div class="pt-2 field-group">
          <label class="field-label">Gallery Mode</label>
          <div class="pill-group">
            <button type="button" class="pill-btn ${s.story.galleryMode === 'polaroid' ? 'active' : ''}" data-set="story.galleryMode" data-val="polaroid">Polaroids</button>
            <button type="button" class="pill-btn ${s.story.galleryMode === 'carousel' ? 'active' : ''}" data-set="story.galleryMode" data-val="carousel">Carousel</button>
          </div>
        </div>`;
    }
    if (sec.type === 'rsvp') {
      return `
        <div class="space-y-2 pt-2">
          <div class="field-group">
            <label class="field-label">RSVP Mode</label>
            <div class="pill-group">
              <button type="button" class="pill-btn ${s.rsvp.mode === 'whatsapp' ? 'active' : ''}" data-set="rsvp.mode" data-val="whatsapp">WhatsApp</button>
              <button type="button" class="pill-btn ${s.rsvp.mode === 'webhook' ? 'active' : ''}" data-set="rsvp.mode" data-val="webhook">Webhook</button>
              <button type="button" class="pill-btn ${s.rsvp.mode === 'both' ? 'active' : ''}" data-set="rsvp.mode" data-val="both">Both</button>
            </div>
          </div>
          <div class="field-group">
            <label class="field-label">WhatsApp Number</label>
            <input type="text" class="studio-input" data-bind="rsvp.whatsappNumber" value="${h(s.rsvp.whatsappNumber || '')}" />
          </div>
        </div>`;
    }
    return '';
  }

  function renderSectionsTab(s) {
    const activeTpl = Atelier.State.STARTER_TEMPLATES[s.templateKey] || { label: 'Custom Template' };
    const sections = s.sections || [];
    const activeTypes = new Set(sections.map((sec) => sec.type));

    const stackHtml = sections
      .map((sec, idx) => {
        const inlineControls = renderInlineSectionControls(sec, s);
        return `
        <div class="section-stack-item flex-col items-stretch" draggable="true" data-sec-drag-idx="${idx}">
          <div class="flex items-center justify-between gap-2 w-full">
            <div class="flex items-center gap-2 min-w-0 flex-1">
              <span class="drag-handle" title="Drag to reorder">⋮⋮</span>
              <button type="button" class="text-left min-w-0 flex-1 bg-transparent border-0 p-0 cursor-pointer js-jump-sec" data-sec-id="${h(sec.id)}">
                <div class="text-xs font-semibold text-white truncate">${h(sec.label || sec.type)}</div>
                <div class="text-[10.5px] text-slate-400 truncate">${h(sec.heading || (sec.type === 'hero' ? `${s.couple.partner1} & ${s.couple.partner2}` : ''))}</div>
              </button>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" class="btn-ghost px-2 py-1 text-[11px] js-sec-move" data-id="${h(sec.id)}" data-dir="-1" ${idx === 0 ? 'disabled' : ''} title="Move Up">↑</button>
              <button type="button" class="btn-ghost px-2 py-1 text-[11px] js-sec-move" data-id="${h(sec.id)}" data-dir="1" ${idx === sections.length - 1 ? 'disabled' : ''} title="Move Down">↓</button>
              <button type="button" class="btn-danger-mini js-sec-remove" data-id="${h(sec.id)}" ${sections.length <= 1 ? 'disabled' : ''} title="Remove Section">✕</button>
            </div>
          </div>
          ${
            inlineControls
              ? `<details class="mt-1.5 border-t border-white/10 pt-1.5">
                  <summary class="text-[10.5px] text-amber-300/90 cursor-pointer select-none">Customize ${h(sec.label || sec.type)}</summary>
                  ${inlineControls}
                </details>`
              : ''
          }
        </div>
      `;
      })
      .join('');

    const catalogHtml = Atelier.State.SECTION_CATALOG.map((item, idx) => {
      const exists = item.singleton && activeTypes.has(item.type);
      return `
        <button type="button" class="catalog-add-card ${exists ? 'opacity-45 cursor-not-allowed' : ''}" data-add-catalog="${idx}" ${exists ? 'disabled' : ''}>
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-white">+ ${h(item.label)}</span>
            ${exists ? '<span class="text-[10px] text-emerald-300">Added</span>' : ''}
          </div>
          <p class="text-[10.5px] text-slate-400 mt-0.5 leading-snug">${h(item.desc)}</p>
        </button>
      `;
    }).join('');

    return `
      <div class="rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2.5 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">Active Template</div>
          <div class="text-xs font-semibold text-white truncate">${h(activeTpl.label)}</div>
        </div>
        <button type="button" id="open-templates-btn" class="btn-ghost text-xs py-1 px-2.5 shrink-0">Change Template</button>
      </div>

      <section class="studio-section">
        <div class="studio-section-header">
          <span class="studio-section-title">Page Sections Order</span>
          <span class="text-[10.5px] text-slate-400">Drag or ↑ ↓</span>
        </div>
        <p class="field-hint">Click any text directly in the live template on the right to edit names, dates &amp; copy.</p>
        <div class="space-y-2">${stackHtml}</div>
      </section>

      <section class="studio-section">
        <div class="studio-section-header">
          <span class="studio-section-title">Add Sections</span>
        </div>
        <div class="grid grid-cols-1 gap-2">${catalogHtml}</div>
      </section>

      <section class="studio-section">
        <div class="studio-section-header">
          <span class="studio-section-title">My Templates</span>
          <button type="button" id="my-tpl-save-btn" class="btn-ghost px-2.5 py-1 text-[11px] border-amber-400/40 text-amber-200">+ Save Current</button>
        </div>
        <div class="space-y-1.5">
          ${
            userTemplatesCache.length
              ? userTemplatesCache
                  .map(
                    (ut, idx) => `
                  <div class="flex items-center justify-between gap-2 bg-black/35 border border-white/10 rounded-lg px-2.5 py-2">
                    <div class="min-w-0">
                      <div class="text-xs font-semibold text-white truncate">${h(ut.label || ut.key)}</div>
                      <div class="text-[10px] text-slate-400 truncate">${h(ut.subtitle || '')}</div>
                    </div>
                    <div class="flex items-center gap-1 shrink-0">
                      <button type="button" class="btn-ghost px-2 py-1 text-[10px] js-my-tpl-load" data-idx="${idx}">Load</button>
                      <button type="button" class="btn-danger-mini js-my-tpl-del" data-key="${h(ut.key)}">✕</button>
                    </div>
                  </div>`
                  )
                  .join('')
              : `<p class="text-[11px] text-slate-400">No personal templates saved yet. Click "+ Save Current" to save privately.</p>`
          }
        </div>
      </section>
    `;
  }

  function renderDesignTab(s) {
    const themeCards = Object.values(Atelier.Themes.PRESETS)
      .map((p) => {
        const active = s.style.themeId === p.id;
        return `
        <button type="button" class="theme-card ${active ? 'active' : ''}" data-theme-pick="${p.id}">
          <div class="theme-swatches">
            <span class="theme-swatch-dot" style="background:${p.colors.bg}"></span>
            <span class="theme-swatch-dot" style="background:${p.colors.accent}"></span>
            <span class="theme-swatch-dot" style="background:${p.colors.text}"></span>
          </div>
          <div>
            <div class="text-xs font-semibold text-white">${h(p.name)}</div>
            <div class="text-[10.5px] text-white/60 leading-snug mt-0.5">${h(p.tagline)}</div>
          </div>
        </button>
      `;
      })
      .join('');

    const fontOptions = Object.values(Atelier.Themes.FONT_PAIRINGS)
      .map(
        (fp) => `<option value="${fp.id}" ${s.style.fontPairingId === fp.id ? 'selected' : ''}>${h(fp.name)} — ${h(fp.desc)}</option>`
      )
      .join('');

    const presetColors = Atelier.Themes.resolveTheme(s.style).colors;
    const allEntrances = Atelier.State.getGrandEntrances();
    const visibleEntrances = allEntrances.filter((e) => e.enabled !== false);
    const entList = visibleEntrances.length ? visibleEntrances : allEntrances;

    const allItinDesigns = Atelier.State.getItineraryDesigns ? Atelier.State.getItineraryDesigns() : [];
    const visibleItinDesigns = allItinDesigns.filter((d) => d.enabled !== false);
    const itinList = visibleItinDesigns.length ? visibleItinDesigns : allItinDesigns;
    const activeItinDesign = (s.effects && s.effects.itineraryDesign) || 'classic-grid';

    const entranceButtonsHtml = entList
      .map(
        (ent) => `
          <button type="button" class="pill-btn w-full text-left px-3 py-2 ${s.effects.entranceType === ent.type ? 'active' : ''}" data-entrance="${h(ent.type)}">
            <div class="flex items-center justify-between gap-2">
              <span class="font-semibold text-xs">${h(ent.label)}</span>
              ${ent.badge ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-white/10 opacity-80">${h(ent.badge)}</span>` : ''}
            </div>
            ${ent.description ? `<div class="text-[10.5px] opacity-70 mt-0.5">${h(ent.description)}</div>` : ''}
          </button>
        `
      )
      .join('');

    const itineraryButtonsHtml = itinList
      .map(
        (des) => `
          <button type="button" class="pill-btn w-full text-left px-3 py-2 ${activeItinDesign === des.type ? 'active' : ''}" data-itinerary-design="${h(des.type)}">
            <div class="flex items-center justify-between gap-2">
              <span class="font-semibold text-xs">${h(des.label)}</span>
              ${des.badge ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-white/10 opacity-80">${h(des.badge)}</span>` : ''}
            </div>
            ${des.description ? `<div class="text-[10.5px] opacity-70 mt-0.5">${h(des.description)}</div>` : ''}
          </button>
        `
      )
      .join('');

    return `
      <section class="studio-section">
        <div class="studio-section-header">
          <span class="studio-section-title">Grand Entrance</span>
          <span class="text-[11px] text-amber-300/80">${entList.length} styles</span>
        </div>
        <div class="space-y-2">${entranceButtonsHtml}</div>
      </section>

      <section class="studio-section">
        <div class="studio-section-header">
          <span class="studio-section-title">Wedding Itinerary Design</span>
        </div>
        <div class="space-y-2">${itineraryButtonsHtml}</div>
      </section>

      <section class="studio-section">
        <div class="studio-section-header">
          <span class="studio-section-title">Theme &amp; Typography</span>
          <button type="button" id="reset-colors-btn" class="text-[11px] text-amber-300 hover:underline cursor-pointer">Reset Colors</button>
        </div>
        <div class="theme-grid">${themeCards}</div>
        <div class="field-group mt-1">
          <label class="field-label">Font Pairing</label>
          <select class="studio-select" data-bind="style.fontPairingId">${fontOptions}</select>
        </div>
        <div class="field-grid">
          <div class="field-group">
            <label class="field-label">Accent Color</label>
            <div class="color-picker-wrap">
              <input type="color" id="custom-accent-picker" class="color-picker-input" value="${h(s.style.customAccent || presetColors.accent)}" />
              <span class="text-xs opacity-75">${h(s.style.customAccent || 'Preset')}</span>
            </div>
          </div>
          <div class="field-group">
            <label class="field-label">Background</label>
            <div class="color-picker-wrap">
              <input type="color" id="custom-bg-picker" class="color-picker-input" value="${h(s.style.customBg || presetColors.bg)}" />
              <span class="text-xs opacity-75">${h(s.style.customBg || 'Preset')}</span>
            </div>
          </div>
        </div>
      </section>

      <section class="studio-section">
        <div class="studio-section-header">
          <span class="studio-section-title">Interactive Effects</span>
        </div>
        <div class="field-group">
          <label class="field-label">Animation Intensity</label>
          <div class="pill-group">
            <button type="button" class="pill-btn ${s.style.intensity === 'subtle' ? 'active' : ''}" data-set="style.intensity" data-val="subtle">Subtle</button>
            <button type="button" class="pill-btn ${s.style.intensity === 'festive' ? 'active' : ''}" data-set="style.intensity" data-val="festive">Festive</button>
            <button type="button" class="pill-btn ${s.style.intensity === 'extravagant' ? 'active' : ''}" data-set="style.intensity" data-val="extravagant">Extravagant</button>
          </div>
        </div>

        <div class="field-group">
          <label class="field-label">Scratch Card Foil</label>
          <div class="pill-group">
            <button type="button" class="pill-btn ${s.effects.scratchFoil === 'gold' ? 'active' : ''}" data-set="effects.scratchFoil" data-val="gold">Gold</button>
            <button type="button" class="pill-btn ${s.effects.scratchFoil === 'silver' ? 'active' : ''}" data-set="effects.scratchFoil" data-val="silver">Silver</button>
            <button type="button" class="pill-btn ${s.effects.scratchFoil === 'rose-gold' ? 'active' : ''}" data-set="effects.scratchFoil" data-val="rose-gold">Rose Gold</button>
          </div>
        </div>

        <div class="field-group">
          <label class="field-label">Scratch Surprise Target</label>
          <div class="pill-group">
            <button type="button" class="pill-btn ${s.effects.scratchTarget === 'date' ? 'active' : ''}" data-set="effects.scratchTarget" data-val="date">Date</button>
            <button type="button" class="pill-btn ${s.effects.scratchTarget === 'venue' ? 'active' : ''}" data-set="effects.scratchTarget" data-val="venue">Venue</button>
            <button type="button" class="pill-btn ${s.effects.scratchTarget === 'message' ? 'active' : ''}" data-set="effects.scratchTarget" data-val="message">Note</button>
          </div>
        </div>
        <div class="field-group">
          <label class="field-label">Scratch Hint Text</label>
          <input type="text" class="studio-input" data-bind="effects.scratchHint" value="${h(s.effects.scratchHint || '')}" placeholder="Scratch the gold foil below..." />
        </div>
        <div class="field-group">
          <label class="field-label">Scratch Secret Message</label>
          <input type="text" class="studio-input" data-bind="effects.scratchMessage" value="${h(s.effects.scratchMessage || '')}" placeholder="Your secret detail or note..." />
        </div>

        <div class="field-group">
          <label class="field-label">Countdown Clock Style</label>
          <div class="pill-group">
            <button type="button" class="pill-btn ${s.effects.countdownStyle === 'flip' ? 'active' : ''}" data-set="effects.countdownStyle" data-val="flip">3D Flip Clock</button>
            <button type="button" class="pill-btn ${s.effects.countdownStyle === 'odometer' ? 'active' : ''}" data-set="effects.countdownStyle" data-val="odometer">Rolling Odometer</button>
          </div>
        </div>

        <div class="toggle-row">
          <span class="toggle-title">Ambient Particles</span>
          <input type="checkbox" class="studio-switch" data-bind-bool="effects.enableParticles" ${s.effects.enableParticles ? 'checked' : ''} />
        </div>
        <div class="pill-group">
          <button type="button" class="pill-btn ${s.effects.particleType === 'petals' ? 'active' : ''}" data-set="effects.particleType" data-val="petals">Petals</button>
          <button type="button" class="pill-btn ${s.effects.particleType === 'sparkles' ? 'active' : ''}" data-set="effects.particleType" data-val="sparkles">Sparkles</button>
          <button type="button" class="pill-btn ${s.effects.particleType === 'fireflies' ? 'active' : ''}" data-set="effects.particleType" data-val="fireflies">Fireflies</button>
          <button type="button" class="pill-btn ${s.effects.particleType === 'snow' ? 'active' : ''}" data-set="effects.particleType" data-val="snow">Snow</button>
        </div>

        <div class="toggle-row mt-1">
          <span class="toggle-title">GSAP Scroll Storytelling</span>
          <input type="checkbox" class="studio-switch" data-bind-bool="effects.enableParallax" ${s.effects.enableParallax ? 'checked' : ''} />
        </div>

        <div class="toggle-row mt-1">
          <span class="toggle-title">Shri Ganesha Blessing Doodle</span>
          <input type="checkbox" class="studio-switch" data-bind-bool="effects.showGaneshaDoodle" ${s.effects.showGaneshaDoodle === true || (Atelier.Themes.PRESETS[s.style.themeId] && Atelier.Themes.PRESETS[s.style.themeId].hasGanesha && s.effects.showGaneshaDoodle !== false) ? 'checked' : ''} />
        </div>
      </section>
    `;
  }

  function renderDetailsMediaTab(s) {
    const photosHtml = (s.story.photos || [])
      .map(
        (ph, i) => `
      <div class="item-card">
        <div class="item-card-head">
          <span class="text-xs font-semibold text-amber-200/80">Photo ${i + 1}: ${h(ph.caption)}</span>
          <button type="button" class="btn-danger-mini js-del-photo" data-idx="${i}">Remove</button>
        </div>
        <div class="flex gap-2">
          <input type="url" class="studio-input js-ph-field" data-idx="${i}" data-key="url" placeholder="https://... or Upload" value="${h(ph.url && ph.url.startsWith('data:') ? '[Uploaded Image]' : ph.url)}" ${ph.url && ph.url.startsWith('data:') ? 'readonly' : ''} />
          <label class="btn-ghost shrink-0 cursor-pointer">
            Upload
            <input type="file" accept="image/*" class="hidden js-ph-upload" data-idx="${i}" />
          </label>
          ${ph.url ? `<button type="button" class="btn-ghost shrink-0 js-ph-clear" data-idx="${i}">✕</button>` : ''}
        </div>
      </div>
    `
      )
      .join('');

    const swatchesHtml = (s.events || [])
      .map((ev, idx) => {
        const dots = (ev.dressColors || [])
          .map(
            (sw, sIdx) => `
          <div class="flex items-center gap-1 bg-black/40 border border-white/10 rounded-full pl-1.5 pr-2 py-0.5">
            <input type="color" class="w-4 h-4 rounded-full border-0 bg-transparent cursor-pointer js-sw-color" data-ev="${idx}" data-sw="${sIdx}" value="${h(sw.hex)}" />
            <input type="text" class="bg-transparent border-0 text-[11px] text-white/90 w-16 outline-none js-sw-name" data-ev="${idx}" data-sw="${sIdx}" value="${h(sw.name)}" />
            <button type="button" class="text-[10px] text-rose-300/80 cursor-pointer js-del-sw" data-ev="${idx}" data-sw="${sIdx}">✕</button>
          </div>
        `
          )
          .join('');

        return `
        <div class="item-card">
          <div class="item-card-head">
            <span class="text-xs font-semibold text-white truncate">${h(ev.name)}</span>
            <button type="button" class="text-[11px] text-amber-300 hover:underline cursor-pointer js-add-sw" data-ev="${idx}">+ Swatch</button>
          </div>
          <div class="flex flex-wrap gap-1.5">${dots}</div>
          <input type="url" class="studio-input js-ev-field" data-idx="${idx}" data-key="mapsUrl" placeholder="Google Maps URL" value="${h(ev.mapsUrl)}" />
        </div>
      `;
      })
      .join('');

    return `
      <section class="studio-section">
        <div class="studio-section-header">
          <span class="studio-section-title">Couple Names &amp; Countdown Target</span>
        </div>
        <div class="field-grid">
          <div class="field-group">
            <label class="field-label">Partner 1</label>
            <input type="text" class="studio-input" data-bind="couple.partner1" value="${h(s.couple.partner1)}" />
          </div>
          <div class="field-group">
            <label class="field-label">Partner 2</label>
            <input type="text" class="studio-input" data-bind="couple.partner2" value="${h(s.couple.partner2)}" />
          </div>
        </div>
        <div class="field-group">
          <label class="field-label">Seal Monogram</label>
          <input type="text" class="studio-input" data-bind="couple.monogram" value="${h(s.couple.monogram)}" maxlength="7" />
        </div>
        <div class="field-group">
          <label class="field-label">Target Countdown Date &amp; Time</label>
          <input type="datetime-local" id="wedding-iso-input" class="studio-input" value="${h(s.wedding.dateISO)}" />
        </div>
        <div class="field-group">
          <label class="field-label">Main Venue Google Maps URL</label>
          <input type="url" class="studio-input" data-bind="wedding.mapsUrl" value="${h(s.wedding.mapsUrl)}" />
        </div>
        <div class="toggle-row">
          <span class="toggle-title">Add to Calendar (.ics)</span>
          <input type="checkbox" class="studio-switch" data-bind-bool="utilities.enableCalendar" ${s.utilities.enableCalendar ? 'checked' : ''} />
        </div>
        <div class="toggle-row">
          <span class="toggle-title">Get Directions Links</span>
          <input type="checkbox" class="studio-switch" data-bind-bool="utilities.enableDirections" ${s.utilities.enableDirections ? 'checked' : ''} />
        </div>
      </section>

      <section class="studio-section">
        <div class="studio-section-header">
          <span class="studio-section-title">Portrait &amp; Gallery Photos</span>
        </div>
        <div class="field-group">
          <label class="field-label">Couple Hero Portrait</label>
          <div class="flex gap-2">
            <input type="url" class="studio-input" id="hero-image-url-input" placeholder="https://... or Upload" value="${h(s.couple.heroImage && s.couple.heroImage.startsWith('data:') ? '[Uploaded Portrait]' : s.couple.heroImage)}" ${s.couple.heroImage && s.couple.heroImage.startsWith('data:') ? 'readonly' : ''} />
            <label class="btn-ghost shrink-0 cursor-pointer">
              Upload
              <input type="file" accept="image/*" id="hero-img-file" class="hidden" />
            </label>
            ${s.couple.heroImage ? `<button type="button" id="clear-hero-img-btn" class="btn-ghost shrink-0">✕</button>` : ''}
          </div>
        </div>
        <div class="field-group">
          <label class="field-label">Gallery Display Mode</label>
          <div class="pill-group">
            <button type="button" class="pill-btn ${s.story.galleryMode === 'polaroid' ? 'active' : ''}" data-set="story.galleryMode" data-val="polaroid">3D Tilt Polaroids</button>
            <button type="button" class="pill-btn ${s.story.galleryMode === 'carousel' ? 'active' : ''}" data-set="story.galleryMode" data-val="carousel">Swipe Carousel</button>
          </div>
        </div>
        <div class="space-y-2">${photosHtml}</div>
        <button type="button" id="add-photo-btn" class="btn-ghost w-full">+ Add Gallery Photo</button>
      </section>

      <section class="studio-section">
        <div class="studio-section-header">
          <span class="studio-section-title">Background Music</span>
        </div>
        <div class="toggle-row">
          <span class="toggle-title">Enable Background Music</span>
          <input type="checkbox" class="studio-switch" data-bind-bool="music.enabled" ${s.music && s.music.enabled ? 'checked' : ''} />
        </div>
        <div class="field-group">
          <label class="field-label">Music Source</label>
          <div class="pill-group">
            <button type="button" class="pill-btn ${!s.music || s.music.source !== 'custom' ? 'active' : ''}" data-set="music.source" data-val="synth">Built-in Melody</button>
            <button type="button" class="pill-btn ${s.music && s.music.source === 'custom' ? 'active' : ''}" data-set="music.source" data-val="custom">Custom Audio URL</button>
          </div>
        </div>
        ${
          !s.music || s.music.source !== 'custom'
            ? `<div class="field-group">
                <label class="field-label">Built-in Melody</label>
                <select class="studio-select" data-bind="music.synthPreset">
                  <option value="canon" ${!s.music || s.music.synthPreset === 'canon' ? 'selected' : ''}>Canon in D (Classic)</option>
                  <option value="romantic" ${s.music && s.music.synthPreset === 'romantic' ? 'selected' : ''}>Romantic Piano</option>
                  <option value="royal" ${s.music && s.music.synthPreset === 'royal' ? 'selected' : ''}>Royal Strings</option>
                </select>
              </div>`
            : `<div class="field-group">
                <label class="field-label">Audio URL (.mp3 / .ogg / .wav)</label>
                <input type="url" class="studio-input" placeholder="https://example.com/wedding-song.mp3" data-bind="music.customUrl" value="${h((s.music && s.music.customUrl) || '')}" />
              </div>`
        }
      </section>

      <section class="studio-section">
        <div class="studio-section-header">
          <span class="studio-section-title">Event Swatches &amp; Maps</span>
        </div>
        <div class="space-y-2">${swatchesHtml}</div>
      </section>
    `;
  }

  function renderExportTab(s) {
    const htmlSizeKb = Math.round(
      new Blob([Atelier.Generator.generateHTML(s, { isPreview: false })]).size / 1024
    );

    return `
      <section class="studio-section">
        <div class="studio-section-header">
          <span class="studio-section-title">Interactive RSVP &amp; Wishes</span>
        </div>
        <div class="field-group">
          <label class="field-label">RSVP Delivery Mode</label>
          <div class="pill-group">
            <button type="button" class="pill-btn ${s.rsvp.mode === 'whatsapp' ? 'active' : ''}" data-set="rsvp.mode" data-val="whatsapp">WhatsApp</button>
            <button type="button" class="pill-btn ${s.rsvp.mode === 'webhook' ? 'active' : ''}" data-set="rsvp.mode" data-val="webhook">Webhook</button>
            <button type="button" class="pill-btn ${s.rsvp.mode === 'both' ? 'active' : ''}" data-set="rsvp.mode" data-val="both">Both</button>
          </div>
        </div>
        ${
          s.rsvp.mode !== 'webhook'
            ? `<div class="field-group">
                <label class="field-label">Host WhatsApp Number <span class="field-hint">(with country code)</span></label>
                <input type="text" class="studio-input" data-bind="rsvp.whatsappNumber" value="${h(s.rsvp.whatsappNumber)}" />
              </div>`
            : ''
        }
        ${
          s.rsvp.mode !== 'whatsapp'
            ? `<div class="field-group">
                <label class="field-label">Webhook POST URL</label>
                <input type="url" class="studio-input" data-bind="rsvp.webhookUrl" placeholder="https://hooks.zapier.com/..." value="${h(s.rsvp.webhookUrl)}" />
              </div>`
            : ''
        }
        <div class="field-grid">
          <div class="field-group">
            <label class="field-label">RSVP Deadline</label>
            <input type="text" class="studio-input" data-bind="rsvp.deadline" value="${h(s.rsvp.deadline)}" />
          </div>
          <div class="field-group">
            <label class="field-label">Max Guests</label>
            <input type="number" min="1" max="12" class="studio-input" data-bind-num="rsvp.maxGuests" value="${h(s.rsvp.maxGuests)}" />
          </div>
        </div>
        <div class="toggle-row">
          <span class="toggle-title">Dietary Preferences Input</span>
          <input type="checkbox" class="studio-switch" data-bind-bool="rsvp.enableDietary" ${s.rsvp.enableDietary ? 'checked' : ''} />
        </div>
        <div class="toggle-row">
          <span class="toggle-title">Blessings &amp; Wishes Wall</span>
          <input type="checkbox" class="studio-switch" data-bind-bool="rsvp.enableWishesWall" ${s.rsvp.enableWishesWall ? 'checked' : ''} />
        </div>
      </section>

      <section class="studio-section">
        <div class="studio-section-header">
          <span class="studio-section-title">Open Graph &amp; Export</span>
          <span class="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">~${htmlSizeKb} KB</span>
        </div>
        <div class="field-group">
          <label class="field-label">Share Title (og:title)</label>
          <input type="text" class="studio-input" data-bind="meta.title" value="${h(s.meta.title)}" />
        </div>
        <div class="field-group">
          <label class="field-label">WhatsApp Description (og:description)</label>
          <textarea class="studio-textarea" data-bind="meta.ogDescription">${h(s.meta.ogDescription)}</textarea>
        </div>
        <div class="field-group">
          <label class="field-label">Social Cover URL (og:image)</label>
          <input type="url" class="studio-input" data-bind="meta.ogImage" placeholder="https://yourdomain.com/cover.jpg" value="${h(s.meta.ogImage)}" />
        </div>

        <div class="grid grid-cols-1 gap-2 pt-1">
          <button type="button" id="builder-download-btn" class="btn-primary-gold w-full py-2.5">
            ⬇ Download
          </button>
          <div class="grid grid-cols-2 gap-2">
            <button type="button" id="builder-copy-html-btn" class="btn-ghost">Copy HTML</button>
            <button type="button" id="builder-export-json-btn" class="btn-ghost">Save Config</button>
          </div>
          <label class="upload-zone block">
            <span>Import Saved Config (.json)</span>
            <input type="file" accept=".json,application/json" id="import-json-input" class="hidden" />
          </label>
        </div>
      </section>
    `;
  }

  function renderDbTab(s) {
    if (!isAdminUser()) return '';
    const activeTpl = Atelier.State.STARTER_TEMPLATES[s.templateKey] || {
      key: s.templateKey || 'custom',
      label: `${s.couple.partner1} & ${s.couple.partner2}`,
      subtitle: s.wedding.venueName || ''
    };
    const entrances = Atelier.State.getGrandEntrances();
    const itineraryDesigns = Atelier.State.getItineraryDesigns ? Atelier.State.getItineraryDesigns() : [];
    const webCfg = Atelier.State.getWebConfig();

    const tplRowsHtml = Object.values(Atelier.State.STARTER_TEMPLATES)
      .map(
        (t) => `
      <div class="flex items-center justify-between gap-2 bg-black/35 border border-white/10 rounded-lg px-2.5 py-2">
        <div class="min-w-0">
          <div class="text-xs font-semibold text-white truncate">${h(t.label)} <span class="text-[10px] text-amber-300/80">(${h(t.key)})</span></div>
          <div class="text-[10px] text-slate-400 truncate">${h(t.entranceLabel || '')}</div>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button type="button" class="btn-ghost px-2 py-1 text-[10px] js-db-load-tpl" data-key="${h(t.key)}">Load</button>
          <button type="button" class="btn-danger-mini js-db-del-tpl" data-key="${h(t.key)}">✕</button>
        </div>
      </div>
    `
      )
      .join('');

    const entrancesHtml = entrances
      .map(
        (ent, idx) => `
      <div class="item-card">
        <div class="item-card-head">
          <span class="text-xs font-semibold text-amber-200">${h(ent.type)}</span>
          <label class="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
            <span>Enabled</span>
            <input type="checkbox" class="studio-switch js-ent-enabled" data-idx="${idx}" ${ent.enabled !== false ? 'checked' : ''} />
          </label>
        </div>
        <div class="field-grid">
          <div class="field-group">
            <label class="field-label">Display Label</label>
            <input type="text" class="studio-input js-ent-field" data-idx="${idx}" data-key="label" value="${h(ent.label)}" />
          </div>
          <div class="field-group">
            <label class="field-label">Badge</label>
            <input type="text" class="studio-input js-ent-field" data-idx="${idx}" data-key="badge" value="${h(ent.badge)}" />
          </div>
        </div>
        <div class="field-group">
          <label class="field-label">Description</label>
          <input type="text" class="studio-input js-ent-field" data-idx="${idx}" data-key="description" value="${h(ent.description)}" />
        </div>
        <details class="mt-2 border-t border-white/10 pt-2">
          <summary class="text-[11px] text-amber-300/90 cursor-pointer select-none">Code (HTML / CSS / JS)</summary>
          <div class="space-y-2 mt-2">
            <div class="field-group">
              <label class="field-label">HTML Code</label>
              <textarea rows="4" class="studio-input font-mono text-[11px] js-ent-field" data-idx="${idx}" data-key="htmlCode">${h(ent.htmlCode || '')}</textarea>
            </div>
            <div class="field-group">
              <label class="field-label">CSS Code</label>
              <textarea rows="4" class="studio-input font-mono text-[11px] js-ent-field" data-idx="${idx}" data-key="cssCode">${h(ent.cssCode || '')}</textarea>
            </div>
            <div class="field-group">
              <label class="field-label">JS Code</label>
              <textarea rows="3" class="studio-input font-mono text-[11px] js-ent-field" data-idx="${idx}" data-key="jsCode">${h(ent.jsCode || '')}</textarea>
            </div>
          </div>
        </details>
      </div>
    `
      )
      .join('');

    const itineraryDesignsHtml = itineraryDesigns
      .map(
        (des, idx) => `
      <div class="item-card">
        <div class="item-card-head">
          <span class="text-xs font-semibold text-amber-200">${h(des.type)}</span>
          <label class="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
            <span>Enabled</span>
            <input type="checkbox" class="studio-switch js-itin-enabled" data-idx="${idx}" ${des.enabled !== false ? 'checked' : ''} />
          </label>
        </div>
        <div class="field-grid">
          <div class="field-group">
            <label class="field-label">Display Label</label>
            <input type="text" class="studio-input js-itin-field" data-idx="${idx}" data-key="label" value="${h(des.label)}" />
          </div>
          <div class="field-group">
            <label class="field-label">Badge</label>
            <input type="text" class="studio-input js-itin-field" data-idx="${idx}" data-key="badge" value="${h(des.badge)}" />
          </div>
        </div>
        <div class="field-group">
          <label class="field-label">Description</label>
          <input type="text" class="studio-input js-itin-field" data-idx="${idx}" data-key="description" value="${h(des.description)}" />
        </div>
        <details class="mt-2 border-t border-white/10 pt-2">
          <summary class="text-[11px] text-amber-300/90 cursor-pointer select-none">Code (HTML / CSS / JS)</summary>
          <div class="space-y-2 mt-2">
            <div class="field-group">
              <label class="field-label">HTML Code</label>
              <textarea rows="4" class="studio-input font-mono text-[11px] js-itin-field" data-idx="${idx}" data-key="htmlCode">${h(des.htmlCode || '')}</textarea>
            </div>
            <div class="field-group">
              <label class="field-label">CSS Code</label>
              <textarea rows="4" class="studio-input font-mono text-[11px] js-itin-field" data-idx="${idx}" data-key="cssCode">${h(des.cssCode || '')}</textarea>
            </div>
            <div class="field-group">
              <label class="field-label">JS Code</label>
              <textarea rows="3" class="studio-input font-mono text-[11px] js-itin-field" data-idx="${idx}" data-key="jsCode">${h(des.jsCode || '')}</textarea>
            </div>
          </div>
        </details>
      </div>
    `
      )
      .join('');

    return `
      <section class="studio-section">
        <div class="studio-section-header">
          <span class="studio-section-title">Saved Templates</span>
        </div>
        <div class="field-grid">
          <div class="field-group">
            <label class="field-label">Template ID</label>
            <input type="text" id="db-tpl-key" class="studio-input" value="${h(activeTpl.key)}" />
          </div>
          <div class="field-group">
            <label class="field-label">Template Name</label>
            <input type="text" id="db-tpl-label" class="studio-input" value="${h(activeTpl.label)}" />
          </div>
        </div>
        <div class="field-group">
          <label class="field-label">Template Subtitle</label>
          <input type="text" id="db-tpl-subtitle" class="studio-input" value="${h(activeTpl.subtitle)}" />
        </div>
        <details class="mb-2 border-t border-white/10 pt-2">
          <summary class="text-[11px] text-amber-300/90 cursor-pointer select-none">Template Code (HTML / CSS)</summary>
          <div class="space-y-2 mt-2">
            <div class="field-group">
              <label class="field-label">HTML Code</label>
              <textarea id="db-tpl-htmlCode" rows="4" class="studio-input font-mono text-[11px]">${h(activeTpl.htmlCode || '')}</textarea>
            </div>
            <div class="field-group">
              <label class="field-label">CSS Code</label>
              <textarea id="db-tpl-cssCode" rows="4" class="studio-input font-mono text-[11px]">${h(activeTpl.cssCode || '')}</textarea>
            </div>
          </div>
        </details>
        <div class="grid grid-cols-2 gap-2">
          <button type="button" id="db-save-tpl-btn" class="btn-primary-gold py-2 text-xs">Save Template</button>
          <button type="button" id="db-save-new-tpl-btn" class="btn-ghost py-2 text-xs">+ Save As New</button>
        </div>
        ${
          Atelier.State.getMissingBuiltinTemplates && Atelier.State.getMissingBuiltinTemplates().length
            ? `<button type="button" id="db-sync-indian-btn" class="btn-ghost w-full py-2 text-xs border-amber-400/35 text-amber-200">
                + Add ${Atelier.State.getMissingBuiltinTemplates().length} Indian Doodle &amp; Ganesha Templates
              </button>`
            : ''
        }
        <div class="space-y-1.5 pt-2">${tplRowsHtml}</div>
      </section>

      <section class="studio-section">
        <div class="studio-section-header">
          <span class="studio-section-title">Grand Entrance Presets</span>
        </div>
        <div class="space-y-2.5">${entrancesHtml}</div>
        <button type="button" id="db-save-entrances-btn" class="btn-ghost w-full py-2 text-xs border-amber-400/35 text-amber-200">
          Save Entrance Presets
        </button>
      </section>

      <section class="studio-section">
        <div class="studio-section-header">
          <span class="studio-section-title">Itinerary Design Presets</span>
        </div>
        <div class="space-y-2.5">${itineraryDesignsHtml}</div>
        <button type="button" id="db-save-itinerary-btn" class="btn-ghost w-full py-2 text-xs border-amber-400/35 text-amber-200">
          Save Itinerary Presets
        </button>
      </section>

      <section class="studio-section">
        <div class="studio-section-header">
          <span class="studio-section-title">Website Settings</span>
        </div>
        <div class="field-grid">
          <div class="field-group">
            <label class="field-label">Site Title</label>
            <input type="text" id="wc-siteTitle" class="studio-input" value="${h(webCfg.siteTitle)}" />
          </div>
          <div class="field-group">
            <label class="field-label">Brand Accent Hex</label>
            <input type="text" id="wc-brandAccent" class="studio-input" value="${h(webCfg.brandAccent)}" />
          </div>
        </div>
        <div class="field-group">
          <label class="field-label">Site Subtitle</label>
          <input type="text" id="wc-siteSubtitle" class="studio-input" value="${h(webCfg.siteSubtitle)}" />
        </div>
        <div class="field-grid">
          <div class="field-group">
            <label class="field-label">Default Template</label>
            <input type="text" id="wc-defaultTemplateKey" class="studio-input" value="${h(webCfg.defaultTemplateKey)}" />
          </div>
          <div class="field-group">
            <label class="field-label">Footer Note</label>
            <input type="text" id="wc-exportFooterText" class="studio-input" value="${h(webCfg.exportFooterText)}" />
          </div>
        </div>
        <div class="toggle-row">
          <span class="toggle-title">Allow New Account Sign-Up</span>
          <input type="checkbox" id="wc-allowRegistration" class="studio-switch" ${String(webCfg.allowRegistration) !== 'false' ? 'checked' : ''} />
        </div>
        <button type="button" id="db-save-webconfig-btn" class="btn-primary-gold w-full py-2 text-xs">
          Save Website Settings
        </button>
      </section>
    `;
  }

  function bindEvents() {
    if (!containerEl) return;

    containerEl.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setTab(btn.getAttribute('data-tab')));
    });

    const saveMyTplBtn = document.getElementById('my-tpl-save-btn');
    if (saveMyTplBtn) {
      saveMyTplBtn.addEventListener('click', async () => {
        const cur = Atelier.State.get();
        const label = `${cur.couple.partner1 || 'Partner 1'} & ${cur.couple.partner2 || 'Partner 2'}`;
        const key = (cur.meta && cur.meta.uniqueId) || `${cur.templateKey || 'card'}-${Date.now().toString(36)}`;
        const payload = Atelier.State.buildTemplatePayload({ key, label, subtitle: cur.wedding.venueName || 'My Saved Card' });
        saveMyTplBtn.disabled = true;
        saveMyTplBtn.textContent = 'Saving...';
        const res = await Atelier.Api.saveUserTemplate(payload);
        saveMyTplBtn.disabled = false;
        saveMyTplBtn.textContent = '+ Save Current';
        if (res && res.ok) {
          userTemplatesCache = res.userTemplates || [];
          render();
          Atelier.Toast && Atelier.Toast('Saved to My Templates!');
        } else {
          Atelier.Toast && Atelier.Toast((res && res.error) || 'Failed to save.');
        }
      });
    }

    containerEl.querySelectorAll('.js-my-tpl-load').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ut = userTemplatesCache[Number(btn.getAttribute('data-idx'))];
        if (ut && ut.data) {
          Atelier.State.importState(ut.data);
          Atelier.Preview.setMode(true);
          Atelier.Toast && Atelier.Toast(`Loaded "${ut.label || ut.key}"`);
        }
      });
    });

    containerEl.querySelectorAll('.js-my-tpl-del').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.getAttribute('data-key');
        const res = await Atelier.Api.deleteUserTemplate(key);
        if (res && res.ok) {
          userTemplatesCache = res.userTemplates || [];
          render();
          Atelier.Toast && Atelier.Toast('Removed from My Templates.');
        }
      });
    });

    const openTplBtn = document.getElementById('open-templates-btn');
    if (openTplBtn && Atelier.OpenTemplateGallery) {
      openTplBtn.addEventListener('click', () => Atelier.OpenTemplateGallery());
    }

    // Section Stack Reordering (Buttons + Drag & Drop)
    containerEl.querySelectorAll('.js-sec-move').forEach((btn) => {
      btn.addEventListener('click', () => {
        Atelier.State.moveSection(btn.getAttribute('data-id'), Number(btn.getAttribute('data-dir')));
      });
    });

    containerEl.querySelectorAll('.js-sec-remove').forEach((btn) => {
      btn.addEventListener('click', () => {
        Atelier.State.removeSection(btn.getAttribute('data-id'));
        Atelier.Toast && Atelier.Toast('Section removed');
      });
    });

    containerEl.querySelectorAll('.js-jump-sec').forEach((btn) => {
      btn.addEventListener('click', () => {
        Atelier.Preview.scrollToSection(btn.getAttribute('data-sec-id'));
      });
    });

    containerEl.querySelectorAll('[data-add-catalog]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Atelier.State.addSection(Number(btn.getAttribute('data-add-catalog')));
        Atelier.Toast && Atelier.Toast('Added section to template');
      });
    });

    containerEl.querySelectorAll('[data-sec-drag-idx]').forEach((row) => {
      row.addEventListener('dragstart', (e) => {
        dragFromIdx = Number(row.getAttribute('data-sec-drag-idx'));
        row.classList.add('is-dragging');
        if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
      });
      row.addEventListener('dragover', (e) => {
        e.preventDefault();
        row.classList.add('drag-over');
      });
      row.addEventListener('dragleave', () => {
        row.classList.remove('drag-over');
      });
      row.addEventListener('drop', (e) => {
        e.preventDefault();
        row.classList.remove('drag-over');
        const toIdx = Number(row.getAttribute('data-sec-drag-idx'));
        if (dragFromIdx !== null && dragFromIdx !== toIdx) {
          Atelier.State.reorderSection(dragFromIdx, toIdx);
          Atelier.Toast && Atelier.Toast('Rearranged sections');
        }
        dragFromIdx = null;
      });
      row.addEventListener('dragend', () => {
        row.classList.remove('is-dragging');
        containerEl.querySelectorAll('.drag-over').forEach((el) => el.classList.remove('drag-over'));
        dragFromIdx = null;
      });
    });

    // Generic input bindings
    containerEl.querySelectorAll('[data-bind]').forEach((el) => {
      el.addEventListener('input', () => {
        const path = el.getAttribute('data-bind');
        Atelier.State.update((s) => Atelier.State.setByPath(s, path, el.value));
      });
    });

    containerEl.querySelectorAll('[data-bind-num]').forEach((el) => {
      el.addEventListener('input', () => {
        const path = el.getAttribute('data-bind-num');
        Atelier.State.update((s) => Atelier.State.setByPath(s, path, Number(el.value) || 1));
      });
    });

    containerEl.querySelectorAll('[data-bind-bool]').forEach((el) => {
      el.addEventListener('change', () => {
        const path = el.getAttribute('data-bind-bool');
        Atelier.State.update((s) => Atelier.State.setByPath(s, path, el.checked), { immediate: true });
        render();
      });
    });

    containerEl.querySelectorAll('[data-set]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const path = btn.getAttribute('data-set');
        const val = btn.getAttribute('data-val');
        Atelier.State.update((s) => Atelier.State.setByPath(s, path, val), { immediate: true });
        render();
      });
    });

    containerEl.querySelectorAll('[data-entrance]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-entrance');
        Atelier.State.update((s) => {
          s.effects.entranceType = val;
        }, { immediate: true, replayEntrance: true });
        render();
      });
    });

    containerEl.querySelectorAll('[data-itinerary-design]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-itinerary-design');
        Atelier.State.update((s) => {
          s.effects.itineraryDesign = val;
        }, { immediate: true });
        render();
      });
    });

    containerEl.querySelectorAll('[data-theme-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const themeId = btn.getAttribute('data-theme-pick');
        const preset = Atelier.Themes.PRESETS[themeId];
        Atelier.State.update((s) => {
          s.style.themeId = themeId;
          s.style.customAccent = '';
          s.style.customBg = '';
          if (preset) {
            s.style.fontPairingId = preset.fontPairingId;
            s.effects.particleType = preset.defaultParticle;
          }
        }, { immediate: true });
        render();
      });
    });

    const accentPicker = document.getElementById('custom-accent-picker');
    if (accentPicker) {
      accentPicker.addEventListener('input', () => {
        Atelier.State.update((s) => { s.style.customAccent = accentPicker.value; });
      });
    }
    const bgPicker = document.getElementById('custom-bg-picker');
    if (bgPicker) {
      bgPicker.addEventListener('input', () => {
        Atelier.State.update((s) => { s.style.customBg = bgPicker.value; });
      });
    }
    const resetColorsBtn = document.getElementById('reset-colors-btn');
    if (resetColorsBtn) {
      resetColorsBtn.addEventListener('click', () => {
        Atelier.State.update((s) => {
          s.style.customAccent = '';
          s.style.customBg = '';
        }, { immediate: true });
        render();
      });
    }

    const isoInput = document.getElementById('wedding-iso-input');
    if (isoInput) {
      isoInput.addEventListener('change', () => {
        Atelier.State.update((s) => {
          s.wedding.dateISO = isoInput.value;
          s.wedding.displayDate = Atelier.State.formatDisplayDate(isoInput.value);
          s.wedding.displayTime = Atelier.State.formatDisplayTime(isoInput.value);
        }, { immediate: true });
      });
    }

    // Hero Photo & Gallery Photos
    const heroUrlInput = document.getElementById('hero-image-url-input');
    if (heroUrlInput) {
      heroUrlInput.addEventListener('input', () => {
        if (!heroUrlInput.readOnly) {
          Atelier.State.update((s) => { s.couple.heroImage = heroUrlInput.value; });
        }
      });
    }
    const heroFile = document.getElementById('hero-img-file');
    if (heroFile) {
      heroFile.addEventListener('change', async () => {
        const file = heroFile.files && heroFile.files[0];
        if (!file) return;
        try {
          const dataUri = await Atelier.State.compressImageFile(file, 960, 0.82);
          Atelier.State.update((s) => { s.couple.heroImage = dataUri; }, { immediate: true });
          render();
          Atelier.Toast && Atelier.Toast('Portrait uploaded!');
        } catch (err) {
          Atelier.Toast && Atelier.Toast(err.message);
        }
      });
    }
    const clearHeroBtn = document.getElementById('clear-hero-img-btn');
    if (clearHeroBtn) {
      clearHeroBtn.addEventListener('click', () => {
        Atelier.State.update((s) => { s.couple.heroImage = ''; }, { immediate: true });
        render();
      });
    }

    containerEl.querySelectorAll('.js-ph-field').forEach((el) => {
      el.addEventListener('input', () => {
        if (el.readOnly) return;
        const idx = Number(el.getAttribute('data-idx'));
        const key = el.getAttribute('data-key');
        Atelier.State.update((s) => {
          if (s.story.photos[idx]) s.story.photos[idx][key] = el.value;
        });
      });
    });
    containerEl.querySelectorAll('.js-ph-upload').forEach((inp) => {
      inp.addEventListener('change', async () => {
        const idx = Number(inp.getAttribute('data-idx'));
        const file = inp.files && inp.files[0];
        if (!file) return;
        try {
          const dataUri = await Atelier.State.compressImageFile(file, 960, 0.8);
          Atelier.State.update((s) => {
            if (s.story.photos[idx]) s.story.photos[idx].url = dataUri;
          }, { immediate: true });
          render();
          Atelier.Toast && Atelier.Toast('Photo added!');
        } catch (err) {
          Atelier.Toast && Atelier.Toast(err.message);
        }
      });
    });
    containerEl.querySelectorAll('.js-ph-clear').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-idx'));
        Atelier.State.update((s) => {
          if (s.story.photos[idx]) s.story.photos[idx].url = '';
        }, { immediate: true });
        render();
      });
    });
    containerEl.querySelectorAll('.js-del-photo').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-idx'));
        Atelier.State.update((s) => s.story.photos.splice(idx, 1), { immediate: true });
        render();
      });
    });
    const addPhBtn = document.getElementById('add-photo-btn');
    if (addPhBtn) {
      addPhBtn.addEventListener('click', () => {
        Atelier.State.update((s) => {
          s.story.photos.push({
            id: Atelier.State.uid('ph'),
            url: '',
            variant: 'floral',
            caption: 'New Memory',
            date: '2026'
          });
        }, { immediate: true });
        render();
      });
    }

    containerEl.querySelectorAll('.js-ev-field').forEach((el) => {
      el.addEventListener('input', () => {
        const idx = Number(el.getAttribute('data-idx'));
        const key = el.getAttribute('data-key');
        Atelier.State.update((s) => {
          if (s.events[idx]) s.events[idx][key] = el.value;
        });
      });
    });

    containerEl.querySelectorAll('.js-sw-color').forEach((el) => {
      el.addEventListener('input', () => {
        const ev = Number(el.getAttribute('data-ev'));
        const sw = Number(el.getAttribute('data-sw'));
        Atelier.State.update((s) => {
          if (s.events[ev] && s.events[ev].dressColors[sw]) {
            s.events[ev].dressColors[sw].hex = el.value;
          }
        });
      });
    });
    containerEl.querySelectorAll('.js-sw-name').forEach((el) => {
      el.addEventListener('input', () => {
        const ev = Number(el.getAttribute('data-ev'));
        const sw = Number(el.getAttribute('data-sw'));
        Atelier.State.update((s) => {
          if (s.events[ev] && s.events[ev].dressColors[sw]) {
            s.events[ev].dressColors[sw].name = el.value;
          }
        });
      });
    });
    containerEl.querySelectorAll('.js-add-sw').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ev = Number(btn.getAttribute('data-ev'));
        Atelier.State.update((s) => {
          if (s.events[ev]) {
            s.events[ev].dressColors = s.events[ev].dressColors || [];
            s.events[ev].dressColors.push({ name: 'Gold', hex: '#D4AF37' });
          }
        }, { immediate: true });
        render();
      });
    });
    containerEl.querySelectorAll('.js-del-sw').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ev = Number(btn.getAttribute('data-ev'));
        const sw = Number(btn.getAttribute('data-sw'));
        Atelier.State.update((s) => {
          if (s.events[ev] && s.events[ev].dressColors) {
            s.events[ev].dressColors.splice(sw, 1);
          }
        }, { immediate: true });
        render();
      });
    });

    // Export Tab Actions
    const dlBtn = document.getElementById('builder-download-btn');
    if (dlBtn) dlBtn.addEventListener('click', () => Atelier.Preview.downloadStandalone());

    const cpBtn = document.getElementById('builder-copy-html-btn');
    if (cpBtn) cpBtn.addEventListener('click', () => Atelier.Preview.copyHtmlToClipboard());

    const jsonBtn = document.getElementById('builder-export-json-btn');
    if (jsonBtn) {
      jsonBtn.addEventListener('click', () => {
        if (!userTemplatesLoaded && Atelier.Api && Atelier.Api.fetchUserTemplates && Atelier.Auth && Atelier.Auth.isLoggedIn()) {
      userTemplatesLoaded = true;
      Atelier.Api.fetchUserTemplates().then((res) => {
        if (res && res.ok && Array.isArray(res.userTemplates)) {
          userTemplatesCache = res.userTemplates;
          render();
        }
      }).catch(() => {});
    }
    const state = Atelier.State.get();
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${state.meta.uniqueId || 'wedding'}-config.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        Atelier.Toast && Atelier.Toast('Saved configuration JSON!');
      });
    }

    const importInput = document.getElementById('import-json-input');
    if (importInput) {
      importInput.addEventListener('change', () => {
        const file = importInput.files && importInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            Atelier.State.importState(JSON.parse(reader.result));
            Atelier.Toast && Atelier.Toast('Configuration loaded!');
          } catch (_) {
            Atelier.Toast && Atelier.Toast('Invalid JSON file.');
          }
        };
        reader.readAsText(file);
      });
    }

    // Workspace Settings & Cloud Save Actions
    const saveTplBtn = document.getElementById('db-save-tpl-btn');
    if (saveTplBtn) {
      saveTplBtn.addEventListener('click', async () => {
        const key = ((document.getElementById('db-tpl-key') || {}).value || '').trim();
        const label = ((document.getElementById('db-tpl-label') || {}).value || '').trim();
        const subtitle = ((document.getElementById('db-tpl-subtitle') || {}).value || '').trim();
        const htmlEl = document.getElementById('db-tpl-htmlCode');
        const cssEl = document.getElementById('db-tpl-cssCode');
        const overrides = { key, label, subtitle };
        if (htmlEl) overrides.htmlCode = htmlEl.value;
        if (cssEl) overrides.cssCode = cssEl.value;
        const payload = Atelier.State.buildTemplatePayload(overrides);
        saveTplBtn.disabled = true;
        saveTplBtn.textContent = 'Saving...';
        const res = await Atelier.Api.saveTemplate(payload);
        saveTplBtn.disabled = false;
        saveTplBtn.textContent = 'Save Template';
        if (res && res.ok) {
          Atelier.State.applyRemoteDatabase({ templates: res.templates });
          Atelier.State.update((s) => { s.templateKey = res.key || payload.key; }, { skipPreviewReload: true });
          if (Atelier.RefreshTemplateViews) Atelier.RefreshTemplateViews();
          render();
          Atelier.Toast && Atelier.Toast('Template saved successfully.');
        } else {
          Atelier.Toast && Atelier.Toast((res && res.error) || 'Failed to save template.');
        }
      });
    }

    const saveNewTplBtn = document.getElementById('db-save-new-tpl-btn');
    if (saveNewTplBtn) {
      saveNewTplBtn.addEventListener('click', async () => {
        const curState = Atelier.State.get();
        const newKey = Atelier.State.uid(
          ((curState.couple.partner1 || 'tpl') + '-' + (curState.couple.partner2 || 'card'))
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '')
        );
        const label = `${curState.couple.partner1} & ${curState.couple.partner2}`;
        const subtitle = curState.wedding.venueName || 'Custom Wedding Card';
        const payload = Atelier.State.buildTemplatePayload({ key: newKey, label, subtitle });
        saveNewTplBtn.disabled = true;
        const res = await Atelier.Api.saveTemplate(payload);
        saveNewTplBtn.disabled = false;
        if (res && res.ok) {
          Atelier.State.applyRemoteDatabase({ templates: res.templates });
          Atelier.State.update((s) => { s.templateKey = res.key || newKey; }, { skipPreviewReload: true });
          if (Atelier.RefreshTemplateViews) Atelier.RefreshTemplateViews();
          render();
          Atelier.Toast && Atelier.Toast(`Created new template "${label}".`);
        } else {
          Atelier.Toast && Atelier.Toast((res && res.error) || 'Could not create template.');
        }
      });
    }

    const syncIndianBtn = document.getElementById('db-sync-indian-btn');
    if (syncIndianBtn) {
      syncIndianBtn.addEventListener('click', async () => {
        const missing = Atelier.State.getMissingBuiltinTemplates ? Atelier.State.getMissingBuiltinTemplates() : [];
        if (!missing.length) return;
        syncIndianBtn.disabled = true;
        let lastTemplates = null;
        for (let i = 0; i < missing.length; i++) {
          syncIndianBtn.textContent = `Adding (${i + 1}/${missing.length})...`;
          const res = await Atelier.Api.saveTemplate(missing[i]);
          if (res && res.ok && res.templates) lastTemplates = res.templates;
        }
        syncIndianBtn.disabled = false;
        if (lastTemplates) {
          Atelier.State.applyRemoteDatabase({ templates: lastTemplates });
          if (Atelier.RefreshTemplateViews) Atelier.RefreshTemplateViews();
          render();
          Atelier.Toast && Atelier.Toast(`Added ${missing.length} Indian wedding templates.`);
        } else {
          syncIndianBtn.textContent = `+ Add ${missing.length} Indian Doodle & Ganesha Templates`;
          Atelier.Toast && Atelier.Toast('Could not sync templates. Please try again.');
        }
      });
    }

    containerEl.querySelectorAll('.js-db-load-tpl').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-key');
        Atelier.State.applyStarter(key);
        Atelier.Preview.setMode(true);
        Atelier.Toast && Atelier.Toast(`Loaded template "${key}"`);
      });
    });

    containerEl.querySelectorAll('.js-db-del-tpl').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.getAttribute('data-key');
        const res = await Atelier.Api.deleteTemplate(key);
        if (res && res.ok) {
          Atelier.State.applyRemoteDatabase({ templates: res.templates });
          if (Atelier.RefreshTemplateViews) Atelier.RefreshTemplateViews();
          render();
          Atelier.Toast && Atelier.Toast(`Deleted template "${key}".`);
        } else {
          Atelier.Toast && Atelier.Toast((res && res.error) || 'Failed to delete template.');
        }
      });
    });

    containerEl.querySelectorAll('.js-ent-field').forEach((el) => {
      el.addEventListener('input', () => {
        const idx = Number(el.getAttribute('data-idx'));
        const key = el.getAttribute('data-key');
        const list = Atelier.State.getGrandEntrances();
        if (list[idx]) list[idx][key] = el.value;
      });
    });

    containerEl.querySelectorAll('.js-ent-enabled').forEach((el) => {
      el.addEventListener('change', () => {
        const idx = Number(el.getAttribute('data-idx'));
        const list = Atelier.State.getGrandEntrances();
        if (list[idx]) list[idx].enabled = el.checked;
      });
    });

    const saveEntBtn = document.getElementById('db-save-entrances-btn');
    if (saveEntBtn) {
      saveEntBtn.addEventListener('click', async () => {
        saveEntBtn.disabled = true;
        saveEntBtn.textContent = 'Saving...';
        const res = await Atelier.Api.saveGrandEntrances(Atelier.State.getGrandEntrances());
        saveEntBtn.disabled = false;
        saveEntBtn.textContent = 'Save Entrance Presets';
        if (res && res.ok) {
          Atelier.State.applyRemoteDatabase({ grandEntrances: res.grandEntrances });
          if (Atelier.RefreshTemplateViews) Atelier.RefreshTemplateViews();
          render();
          Atelier.Toast && Atelier.Toast('Entrance presets saved.');
        } else {
          Atelier.Toast && Atelier.Toast((res && res.error) || 'Failed to save entrance presets.');
        }
      });
    }

    containerEl.querySelectorAll('.js-itin-field').forEach((el) => {
      el.addEventListener('input', () => {
        const idx = Number(el.getAttribute('data-idx'));
        const key = el.getAttribute('data-key');
        const list = Atelier.State.getItineraryDesigns ? Atelier.State.getItineraryDesigns() : [];
        if (list[idx]) list[idx][key] = el.value;
      });
    });

    containerEl.querySelectorAll('.js-itin-enabled').forEach((el) => {
      el.addEventListener('change', () => {
        const idx = Number(el.getAttribute('data-idx'));
        const list = Atelier.State.getItineraryDesigns ? Atelier.State.getItineraryDesigns() : [];
        if (list[idx]) list[idx].enabled = el.checked;
      });
    });

    const saveItinBtn = document.getElementById('db-save-itinerary-btn');
    if (saveItinBtn) {
      saveItinBtn.addEventListener('click', async () => {
        saveItinBtn.disabled = true;
        saveItinBtn.textContent = 'Saving...';
        const items = Atelier.State.getItineraryDesigns ? Atelier.State.getItineraryDesigns() : [];
        const res = await Atelier.Api.saveItineraryDesigns(items);
        saveItinBtn.disabled = false;
        saveItinBtn.textContent = 'Save Itinerary Presets';
        if (res && res.ok) {
          Atelier.State.applyRemoteDatabase({ itineraryDesigns: res.itineraryDesigns });
          if (Atelier.RefreshTemplateViews) Atelier.RefreshTemplateViews();
          render();
          Atelier.Toast && Atelier.Toast('Itinerary presets saved.');
        } else {
          Atelier.Toast && Atelier.Toast((res && res.error) || 'Failed to save itinerary presets.');
        }
      });
    }

    const saveWcBtn = document.getElementById('db-save-webconfig-btn');
    if (saveWcBtn) {
      saveWcBtn.addEventListener('click', async () => {
        const payload = {
          siteTitle: ((document.getElementById('wc-siteTitle') || {}).value || '').trim() || 'Tera Mera Studio',
          siteSubtitle: ((document.getElementById('wc-siteSubtitle') || {}).value || '').trim(),
          brandAccent: ((document.getElementById('wc-brandAccent') || {}).value || '').trim() || '#D4AF37',
          defaultTemplateKey: ((document.getElementById('wc-defaultTemplateKey') || {}).value || '').trim() || 'royal',
          exportFooterText: ((document.getElementById('wc-exportFooterText') || {}).value || '').trim() || 'Made with love',
          allowRegistration: (document.getElementById('wc-allowRegistration') || {}).checked ? 'true' : 'false'
        };
        saveWcBtn.disabled = true;
        saveWcBtn.textContent = 'Saving...';
        const res = await Atelier.Api.saveWebConfig(payload);
        saveWcBtn.disabled = false;
        saveWcBtn.textContent = 'Save Website Settings';
        if (res && res.ok) {
          Atelier.State.applyRemoteDatabase({ webConfig: res.webConfig });
          if (Atelier.ApplyWebConfigToUI) Atelier.ApplyWebConfigToUI();
          Atelier.Preview.scheduleRender({ immediate: true });
          Atelier.Toast && Atelier.Toast('Website settings saved.');
        } else {
          Atelier.Toast && Atelier.Toast((res && res.error) || 'Failed to save website settings.');
        }
      });
    }
  }

  Atelier.Builder = {
    init,
    render,
    setTab,
    syncBoundInputs
  };
})(window);
