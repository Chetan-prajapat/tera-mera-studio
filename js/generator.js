(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(url, fallback) {
    const raw = String(url || '').trim();
    if (!raw) return fallback || '';
    if (
      /^https?:\/\//i.test(raw) ||
      /^data:image\//i.test(raw) ||
      /^data:audio\//i.test(raw) ||
      raw.startsWith('#')
    ) {
      return raw;
    }
    return fallback || '';
  }

  function safeJsonEmbed(obj) {
    return JSON.stringify(obj)
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e')
      .replace(/&/g, '\\u0026');
  }

  function buildFaviconSvg(monogram, bg, accent) {
    const label = esc((monogram || 'W').slice(0, 5));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${bg}"/><rect x="4" y="4" width="56" height="56" rx="13" fill="none" stroke="${accent}" stroke-width="2"/><text x="32" y="39" text-anchor="middle" fill="${accent}" font-family="Georgia,serif" font-size="18" font-weight="bold">${label}</text></svg>`;
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  }

  function editable(editMode, path, singleLine) {
    if (!editMode || !path) return '';
    return `contenteditable="true" spellcheck="false" data-edit-path="${esc(path)}" data-single-line="${singleLine ? '1' : '0'}"`;
  }

  function renderSectionToolbar(editMode, sec, idx, total) {
    if (!editMode) return '';
    return `
      <div class="section-editor-bar" contenteditable="false">
        <span class="sec-bar-label">${esc(sec.label || sec.type)}</span>
        <button type="button" class="sec-bar-btn" data-sec-action="up" data-sec-id="${esc(sec.id)}" ${idx === 0 ? 'disabled' : ''} title="Move Section Up">↑</button>
        <button type="button" class="sec-bar-btn" data-sec-action="down" data-sec-id="${esc(sec.id)}" ${idx === total - 1 ? 'disabled' : ''} title="Move Section Down">↓</button>
        <button type="button" class="sec-bar-btn sec-bar-del" data-sec-action="remove" data-sec-id="${esc(sec.id)}" ${total <= 1 ? 'disabled' : ''} title="Remove Section">✕</button>
      </div>
    `;
  }

  function buildThemeColorTokens(c) {
    return {
      ACCENT: c.accent,
      ACCENT_TEXT: c.accentText,
      ACCENT_SOFT: c.accentSoft,
      BG: c.bg,
      BG_ALT: c.bgAlt,
      SURFACE: c.surface,
      SURFACE_BORDER: c.surfaceBorder,
      TEXT: c.text,
      TEXT_MUTED: c.textMuted,
      CURTAIN_PRIMARY: c.curtainPrimary,
      CURTAIN_SECONDARY: c.curtainSecondary,
      ENVELOPE_PAPER: c.envelopePaper,
      ENVELOPE_LINING: c.envelopeLining,
      WAX_COLOR: c.waxColor,
      PARCHMENT_COLOR: c.parchmentColor,
      PARCHMENT_TEXT: c.parchmentText
    };
  }

  function applyTokens(tplStr, tokens, colorTokens) {
    if (!tplStr) return '';
    let out = String(tplStr);
    if (colorTokens) {
      out = out.replace(/\{\{RGBA:([A-Z0-9_]+):([0-9.]+)\}\}/g, (_, key, alpha) => {
        const hex = colorTokens[key];
        return hex ? Atelier.Themes.hexToRgba(hex, Number(alpha)) : 'transparent';
      });
    }
    const merged = Object.assign({}, colorTokens || {}, tokens || {});
    return out.replace(/\{\{([A-Z0-9_]+)\}\}/g, (_, key) =>
      merged[key] !== undefined ? String(merged[key]) : ''
    );
  }

  function safeStyleEmbed(css) {
    return String(css || '').replace(/<\/style/gi, '');
  }

  function safeScriptEmbed(js) {
    return String(js || '').replace(/<\/script/gi, '<\\/script');
  }

  function findEntranceRecord(state) {
    const type = (state.effects && state.effects.entranceType) || 'wax-seal';
    const list = (Atelier.State.getGrandEntrances && Atelier.State.getGrandEntrances()) || [];
    return list.find((e) => e && e.type === type) || list[0] || null;
  }

  function findItineraryRecord(state) {
    const design = (state.effects && state.effects.itineraryDesign) || 'classic-grid';
    const list = (Atelier.State.getItineraryDesigns && Atelier.State.getItineraryDesigns()) || [];
    return list.find((d) => d && d.type === design) || list[0] || null;
  }

  function findTemplateRecord(state) {
    if (!Atelier.State.getTemplateRecord || !state || !state.templateKey) return null;
    return Atelier.State.getTemplateRecord(state.templateKey);
  }

  function renderEntranceMarkup(state, theme) {
    const c = theme.colors;
    const colorTokens = buildThemeColorTokens(c);
    const monogram = esc(
      state.couple.monogram ||
        `${(state.couple.partner1 || 'A')[0]} & ${(state.couple.partner2 || 'M')[0]}`
    );
    const names = `${esc(state.couple.partner1)} &amp; ${esc(state.couple.partner2)}`;
    const entRow = findEntranceRecord(state);

    if (entRow && entRow.htmlCode) {
      return applyTokens(
        entRow.htmlCode,
        {
          PARTNER1: esc(state.couple.partner1),
          PARTNER2: esc(state.couple.partner2),
          NAMES: names,
          COUPLE_NAMES: names,
          MONOGRAM: monogram,
          DISPLAY_DATE: esc(state.wedding.displayDate || ''),
          DISPLAY_TIME: esc(state.wedding.displayTime || ''),
          VENUE_NAME: esc(state.wedding.venueName || ''),
          VENUE_ADDRESS: esc(state.wedding.venueAddress || '')
        },
        colorTokens
      );
      // Always omit date/venue block from Hero section
      out = out.replace(/<div class="space-y-1 reveal-item">[\s\S]*?<\/div>\s*<\/div>/, '');
      if (!state.couple.heroQuote) {
        out = out.replace(/<blockquote[\s\S]*?<\/blockquote>/, '');
      }
      if (state.couple && state.couple.crest) {
        out = out.replace(/(<[^>]*class="[^"]*tpl-hero-crest[^"]*"[^>]*>)[^<]*(<\/)/i, `$1${esc(state.couple.crest)}$2`);
      }
      if (editMode) {
        out = out.replace(/class=(["'])([^"']*tpl-hero-crest[^"']*)\1/i, `class=$1$2 editable-inline$1 ${editable(editMode, 'couple.crest', true)}`);
      }
      return out;
    }

    return `
      <div id="entrance-overlay" class="entrance-overlay" role="dialog" aria-label="Wedding Invitation Entrance">
        <div class="text-center max-w-md mx-auto">
          <p class="text-[11px] uppercase tracking-[0.28em] opacity-80" style="color:${c.accent}">Personal Invitation</p>
          <h2 class="text-3xl mt-2" style="font-family:var(--font-display); color:${c.text}">${names}</h2>
          <button id="entrance-trigger-btn" type="button" class="entrance-cta mt-6">Open Invitation</button>
        </div>
      </div>
    `;
  }

  function renderHeroSection(sec, secIdx, total, state, theme, decor, editMode) {
    const c = theme.colors;
    const colorTokens = buildThemeColorTokens(c);
    const coupleNames = `${state.couple.partner1} & ${state.couple.partner2}`;
    const heroPhoto =
      safeUrl(state.couple.heroImage) ||
      Atelier.Themes.createSvgPhotoDataUri(state.couple.heroArtVariant || 'palace', c, coupleNames);
    const mainVenueMap = safeUrl(
      state.wedding.mapsUrl ||
        `https://maps.google.com/?q=${encodeURIComponent((state.wedding.venueName || '') + ' ' + (state.wedding.venueAddress || ''))}`,
      '#'
    );

    const showGanesha =
      state.effects.showGaneshaDoodle === true ||
      (theme.preset.hasGanesha && state.effects.showGaneshaDoodle !== false);
    const ganeshaHtml = showGanesha
      ? `<div class="mb-5 reveal-item">
          <div class="w-24 h-24 sm:w-28 sm:h-28 mx-auto mb-1.5" aria-label="Shri Ganesha Blessing">
            ${Atelier.Themes.getGaneshaDoodleSvg(c.accent)}
          </div>
          <p class="text-xs sm:text-sm font-medium tracking-[0.16em] ${editMode ? 'editable-inline' : ''}" style="color:var(--accent); font-family:var(--font-serif)" ${editable(editMode, 'couple.ganeshaMantra', true)}>${esc(state.couple.ganeshaMantra || '॥ श्री गणेशाय नमः ॥')}</p>
        </div>`
      : '';

    const heroActionsHtml = `
      ${state.utilities.enableCalendar ? `<button id="hero-calendar-btn" type="button" class="btn-primary-pill">📅 Add to Calendar (.ics)</button>` : ''}
      ${state.utilities.enableDirections ? `<a href="${esc(mainVenueMap)}" target="_blank" rel="noopener noreferrer" class="btn-outline-sm px-5 py-3 text-sm">📍 Get Directions ↗</a>` : ''}
    `;

    const tplRow = findTemplateRecord(state);
    if (tplRow && tplRow.htmlCode) {
      let out = applyTokens(
        tplRow.htmlCode,
        {
          SECTION_ID: esc(sec.id),
          SECTION_TOOLBAR_HTML: renderSectionToolbar(editMode, sec, secIdx, total),
          HERO_HALO_SVG: decor.heroHaloSvg,
          DIVIDER_SVG: decor.dividerSvg,
          GANESHA_HTML: ganeshaHtml,
          HERO_PHOTO: esc(heroPhoto),
          COUPLE_NAMES: esc(coupleNames),
          NAMES: `${esc(state.couple.partner1)} &amp; ${esc(state.couple.partner2)}`,
          MONOGRAM: esc(state.couple.monogram || ''),
          PARTNER1: esc(state.couple.partner1),
          PARTNER2: esc(state.couple.partner2),
          FAMILY_BLESSING: esc(state.couple.familyBlessing),
          HEADLINE: esc(state.couple.headline),
          DISPLAY_DATE: state.effects.scratchTarget === 'date' ? 'Date Revealed Below ✨' : esc(state.wedding.displayDate),
          DISPLAY_TIME: state.effects.scratchTarget === 'date' ? 'Scratch Card Below' : esc(state.wedding.displayTime),
          VENUE_NAME: esc(state.wedding.venueName),
          VENUE_ADDRESS: esc(state.wedding.venueAddress),
          HERO_QUOTE: esc(state.couple.heroQuote),
          HASHTAG: esc(state.couple.hashtag),
          HERO_ACTIONS_HTML: '',
          EDIT_CLASS: editMode ? 'editable-inline' : '',
          EDIT_BLESSING: editable(editMode, 'couple.familyBlessing', true),
          EDIT_PARTNER1: editable(editMode, 'couple.partner1', true),
          EDIT_PARTNER2: editable(editMode, 'couple.partner2', true),
          EDIT_HEADLINE: editable(editMode, 'couple.headline', false),
          EDIT_DISPLAY_DATE: editable(editMode, 'wedding.displayDate', true),
          EDIT_DISPLAY_TIME: editable(editMode, 'wedding.displayTime', true),
          EDIT_VENUE_NAME: editable(editMode, 'wedding.venueName', true),
          EDIT_VENUE_ADDRESS: editable(editMode, 'wedding.venueAddress', true),
          EDIT_HERO_QUOTE: editable(editMode, 'couple.heroQuote', false),
          EDIT_HASHTAG: editable(editMode, 'couple.hashtag', true),
          EDIT_CREST: editable(editMode, 'couple.crest', true)
        },
        colorTokens
      );
      // Always omit date/venue block from Hero section
      out = out.replace(/<div class="space-y-1 reveal-item">[\s\S]*?<\/div>\s*<\/div>/, '');
      if (!state.couple.heroQuote) {
        out = out.replace(/<blockquote[\s\S]*?<\/blockquote>/, '');
      }
      if (state.couple && state.couple.crest) {
        out = out.replace(/(<[^>]*class="[^"]*tpl-hero-crest[^"]*"[^>]*>)[^<]*(<\/)/i, `$1${esc(state.couple.crest)}$2`);
      }
      if (editMode) {
        out = out.replace(/class=(["'])([^"']*tpl-hero-crest[^"']*)\1/i, `class=$1$2 editable-inline$1 ${editable(editMode, 'couple.crest', true)}`);
      }
      return out;
    }

    return `
      <header id="section-hero" data-sec-id="${esc(sec.id)}" class="section-shell min-h-screen flex flex-col items-center justify-center text-center px-5 py-16 relative overflow-hidden">
        ${renderSectionToolbar(editMode, sec, secIdx, total)}
        <div class="relative z-10 max-w-2xl mx-auto">
          ${ganeshaHtml}
          <p class="section-eyebrow mb-3 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, 'couple.familyBlessing', true)}>${esc(state.couple.familyBlessing)}</p>
          <h1 class="text-4xl sm:text-6xl leading-tight mb-3" style="font-family:var(--font-display); color:var(--text)">
            <span class="${editMode ? 'editable-inline' : ''}" ${editable(editMode, 'couple.partner1', true)}>${esc(state.couple.partner1)}</span>
            <span class="mx-2" style="color:var(--accent)">&amp;</span>
            <span class="${editMode ? 'editable-inline' : ''}" ${editable(editMode, 'couple.partner2', true)}>${esc(state.couple.partner2)}</span>
          </h1>
          <p class="text-base max-w-xl mx-auto opacity-90 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, 'couple.headline', false)}>${esc(state.couple.headline)}</p>
          <div class="mt-6 text-sm" style="color:var(--accent)">
            <span class="${editMode ? 'editable-inline' : ''}" ${editable(editMode, 'wedding.displayDate', true)}>${esc(state.wedding.displayDate)}</span>
            • <span class="${editMode ? 'editable-inline' : ''}" ${editable(editMode, 'wedding.venueName', true)}>${esc(state.wedding.venueName)}</span>
          </div>
          <div class="mt-8 flex flex-wrap items-center justify-center gap-3">${heroActionsHtml}</div>
        </div>
      </header>
    `;
  }

  function renderOdoStrip() {
    let html = '<div class="odo-strip">';
    for (let i = 0; i <= 9; i++) {
      html += `<span>${i}</span>`;
    }
    html += '</div>';
    return html;
  }

  function renderCountdownSection(sec, secIdx, total, state, editMode) {
    const isOdometer = state.effects.countdownStyle === 'odometer';
    const units = [
      { key: 'days', label: 'Days' },
      { key: 'hours', label: 'Hours' },
      { key: 'mins', label: 'Minutes' },
      { key: 'secs', label: 'Seconds' }
    ];

    const items = units
      .map((u) => {
        if (isOdometer) {
          return `
            <div class="countdown-unit">
              <div class="odometer-box" data-unit="${u.key}">
                <div class="odo-col" data-digit="0">${renderOdoStrip()}</div>
                <div class="odo-col" data-digit="1">${renderOdoStrip()}</div>
              </div>
              <span class="countdown-label">${u.label}</span>
            </div>
          `;
        }
        return `
          <div class="countdown-unit">
            <div class="flip-clock-card" data-flip-unit="${u.key}">
              <div class="flip-half flip-top"><span data-val>00</span></div>
              <div class="flip-half flip-bottom"><span data-val>00</span></div>
              <div class="flip-hinge"></div>
            </div>
            <span class="countdown-label">${u.label}</span>
          </div>
        `;
      })
      .join('');

    return `
      <section id="section-countdown" data-sec-id="${esc(sec.id)}" class="section-shell section-pad relative z-10">
        ${renderSectionToolbar(editMode, sec, secIdx, total)}
        <div class="max-w-3xl mx-auto text-center reveal-item">
          <p class="section-eyebrow ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.eyebrow`, true)}>${esc(sec.eyebrow || 'Counting Every Heartbeat')}</p>
          <h2 class="section-heading mt-1 mb-6 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.heading`, true)}>${esc(sec.heading || 'Until We Say “I Do”')}</h2>
          <div id="countdown-grid" class="countdown-grid">${items}</div>
          <p id="countdown-status-msg" class="text-xs mt-4 opacity-75 hidden"></p>
        </div>
      </section>
    `;
  }

  function renderScratchSection(sec, secIdx, total, state, editMode) {
    let revealTitle = 'Our Wedding Date';
    let revealMain = `${state.wedding.displayDate} • ${state.wedding.displayTime}`;
    let revealSub = state.wedding.venueName;
    let mainPath = '';

    if (state.effects.scratchTarget === 'venue') {
      revealTitle = 'Secret Ceremony Detail';
      revealMain = state.wedding.venueName;
      revealSub = state.effects.scratchMessage || state.wedding.venueAddress;
      mainPath = 'effects.scratchMessage';
    } else if (state.effects.scratchTarget === 'message') {
      revealTitle = 'A Note From Us';
      revealMain = state.effects.scratchMessage || 'We cannot wait to celebrate with you!';
      revealSub = `${state.couple.partner1} & ${state.couple.partner2}`;
      mainPath = 'effects.scratchMessage';
    } else if (state.effects.scratchTarget === 'venue-countdown') {
      revealTitle = 'Secret Venue & Countdown';
      revealMain = state.wedding.venueName;
      revealSub = `${state.wedding.venueAddress || ''} • ${state.wedding.displayDate}`;
      mainPath = 'effects.scratchMessage';
    }

    return `
      <section id="section-scratch" data-sec-id="${esc(sec.id)}" class="section-shell section-pad relative z-10">
        ${renderSectionToolbar(editMode, sec, secIdx, total)}
        <div class="max-w-xl mx-auto text-center reveal-item">
          <p class="section-eyebrow ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.eyebrow`, true)}>${esc(sec.eyebrow || 'Interactive Keepsake')}</p>
          <h2 class="section-heading mt-1 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.heading`, true)}>${esc(sec.heading || 'Scratch to Reveal')}</h2>
          <p class="text-sm mt-2 mb-6 opacity-80 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, 'effects.scratchHint', true)}>${esc(state.effects.scratchHint || 'Scratch the metallic foil below')}</p>

          <div class="scratch-card-frame">
            <div id="scratch-stage" class="scratch-stage">
              <div class="scratch-secret-content">
                <span class="text-[11px] uppercase tracking-[0.26em] font-semibold ${editMode ? 'editable-inline' : ''}" style="color:var(--accent)" ${editable(editMode, 'effects.scratchTitle', true)}>${esc((state.effects && state.effects.scratchTitle) || revealTitle)}</span>
                <p class="text-lg sm:text-xl font-semibold mt-2 leading-snug ${editMode && mainPath ? 'editable-inline' : ''}" style="font-family:var(--font-serif)" ${editMode && mainPath ? editable(editMode, mainPath, false) : ''}>${esc(revealMain)}</p>
                ${
                  state.effects.scratchTarget === 'venue-countdown'
                    ? `<div id="scratch-mini-countdown" class="mt-1.5 text-xs font-semibold tracking-wider" style="color:var(--accent)"></div>
                       <div class="mt-2.5 flex flex-wrap items-center justify-center gap-2">
                         <a href="${esc(safeUrl(state.effects.scratchMapsUrl || state.wedding.mapsUrl || `https://maps.google.com/?q=${encodeURIComponent((state.wedding.venueName || '') + ' ' + (state.wedding.venueAddress || ''))}`, '#'))}" target="_blank" rel="noopener noreferrer" class="btn-outline-sm text-[11px]">📍 Get Directions ↗</a>
                         <button type="button" id="scratch-calendar-btn" class="btn-outline-sm text-[11px]">📅 + Calendar (.ics)</button>
                       </div>`
                    : ''
                }
                <p class="text-xs mt-2 opacity-80 ${editMode && mainPath ? 'editable-inline' : ''}" ${editMode && mainPath ? editable(editMode, mainPath, false) : ''}>${esc(revealSub)}</p>
              </div>
              ${
                editMode
                  ? `<div class="scratch-edit-preview-note">Previewing secret underneath (Foil active in Guest Preview &amp; Export)</div>`
                  : `<canvas id="scratch-canvas" class="scratch-canvas" aria-label="Scratch off metallic foil"></canvas>`
              }
            </div>
            ${
              editMode
                ? ''
                : `<div class="flex items-center justify-between text-xs mt-3 px-1 opacity-80">
                    <span id="scratch-progress-label">Scratched: 0%</span>
                    <button id="scratch-quick-reveal" type="button" class="underline hover:opacity-100 cursor-pointer bg-transparent border-0 text-inherit text-xs">
                      Quick Reveal
                    </button>
                  </div>`
            }
          </div>
        </div>
      </section>
    `;
  }

  /**
   * Render a single event card's repeated inner block from a DB card-template string.
   * Replaces {{EVENT_*}} tokens with per-event data.
   */
  function _buildEventCardHtml(cardTpl, ev, idx, secIdx, state, editMode, design) {
    const mapHref = safeUrl(
      ev.mapsUrl || `https://maps.google.com/?q=${encodeURIComponent((ev.venue || '') + ' ' + (ev.address || ''))}`,
      '#'
    );

    // Build balloon cluster HTML for balloon-burst design
    const palette = (ev.dressColors && ev.dressColors.length ? ev.dressColors.map((c) => c.hex) : []).slice(0, 3);
    while (palette.length < 3) palette.push(['#E69F24', '#E3877F', '#D4AF37'][palette.length % 3]);
    const balloonsHtml = palette
      .map(
        (hex, bIdx) => `
        <button type="button" class="itin-balloon-btn"
          data-balloon-event="${idx}"
          style="--b-color:${esc(hex)}; --b-delay:${(idx * 0.25 + bIdx * 0.35).toFixed(2)}s; --b-tilt:${bIdx === 0 ? '-8deg' : bIdx === 2 ? '8deg' : '0deg'}"
          title="Tap to pop celebration balloon" aria-label="Pop balloon for ${esc(ev.name)}">
          <svg viewBox="0 0 46 78" class="itin-balloon-svg" aria-hidden="true">
            <defs><radialGradient id="bGrad_${secIdx}_${idx}_${bIdx}" cx="34%" cy="28%" r="68%">
              <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.82"/>
              <stop offset="32%" stop-color="${esc(hex)}" stop-opacity="0.98"/>
              <stop offset="100%" stop-color="#1E1410" stop-opacity="0.45"/>
            </radialGradient></defs>
            <ellipse cx="23" cy="24" rx="17" ry="20" fill="${esc(hex)}"/>
            <ellipse cx="23" cy="24" rx="17" ry="20" fill="url(#bGrad_${secIdx}_${idx}_${bIdx})"/>
            <ellipse cx="17" cy="17" rx="4.2" ry="7" transform="rotate(-18 17 17)" fill="#FFFFFF" opacity="0.45"/>
            <polygon points="20,43 26,43 23,48" fill="${esc(hex)}"/>
            <path d="M23 48 C 19 56, 27 64, 22 76" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.55"/>
          </svg>
        </button>`
      )
      .join('');

    // Build dress-code swatches HTML
    const swatchBtns = (ev.dressColors || [])
      .map(
        (sw, sIdx) => `<button type="button" class="swatch-btn ${sIdx === 0 ? 'is-selected' : ''}"
          style="background:${esc(sw.hex)}" data-swatch-event="${esc(ev.id)}"
          data-swatch-name="${esc(sw.name)}" data-swatch-hex="${esc(sw.hex)}"
          title="${esc(sw.name)} (${esc(sw.hex)})" aria-label="Dress code color ${esc(sw.name)}"></button>`
      )
      .join('');
    const firstSw = (ev.dressColors && ev.dressColors[0]) || null;
    const swatchesHtml =
      ev.dressCodeLabel || swatchBtns
        ? `<div class="mt-4 pt-3 border-t" style="border-color:var(--surface-border)">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs uppercase tracking-wider opacity-75">Attire: <strong class="opacity-100 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `events.${idx}.dressCodeLabel`, true)}>${esc(ev.dressCodeLabel || 'Festive')}</strong></span>
              ${firstSw ? `<span class="swatch-readout text-[11px]" data-readout-for="${esc(ev.id)}">${esc(firstSw.name)} • ${esc(firstSw.hex)}</span>` : ''}
            </div>
            ${swatchBtns ? `<div class="flex flex-wrap items-center gap-2 mt-2.5">${swatchBtns}</div>` : ''}
          </div>`
        : '';

    // Build actions HTML
    const actionsHtml = `<div class="mt-4 flex flex-wrap gap-2">
      ${state.utilities.enableDirections ? `<a href="${esc(mapHref)}" target="_blank" rel="noopener noreferrer" class="btn-outline-sm">Get Directions ↗</a>` : ''}
      ${state.utilities.enableCalendar ? `<button type="button" class="btn-outline-sm js-add-event-ics" data-event-index="${idx}">+ Calendar (.ics)</button>` : ''}
    </div>`;

    // Remove-event button in edit mode
    const removeBtnHtml = editMode
      ? `<button type="button" class="inline-item-del" data-sec-action="removeEvent" data-item-idx="${idx}" title="Remove Event">✕</button>`
      : '';

    const tokens = {
      EVENT_INDEX: String(idx),
      EVENT_NAME: esc(ev.name || ''),
      EVENT_DATE: esc(ev.date || ''),
      EVENT_TIME: esc(ev.time || ''),
      EVENT_VENUE: esc(ev.venue || ''),
      EVENT_ADDRESS: esc(ev.address || ''),
      EVENT_SUBTITLE: esc(ev.subtitle || ''),
      EVENT_SIDE_CLASS: idx % 2 === 0 ? 'is-left' : 'is-right',
      EVENT_BALLOONS_HTML: balloonsHtml,
      EVENT_SWATCHES_HTML: swatchesHtml,
      EVENT_ACTIONS_HTML: actionsHtml,
      EVENT_REMOVE_BTN_HTML: removeBtnHtml,
      EDIT_EVENT_NAME: editable(editMode, `events.${idx}.name`, true),
      EDIT_EVENT_DATE: editable(editMode, `events.${idx}.date`, true),
      EDIT_EVENT_TIME: editable(editMode, `events.${idx}.time`, true),
      EDIT_EVENT_VENUE: editable(editMode, `events.${idx}.venue`, true),
      EDIT_EVENT_ADDRESS: editable(editMode, `events.${idx}.address`, true),
      EDIT_EVENT_SUBTITLE: editable(editMode, `events.${idx}.subtitle`, false),
      EDIT_EVENT_DRESSCODE: editable(editMode, `events.${idx}.dressCodeLabel`, true),
      EDIT_CLASS: editMode ? 'editable-inline' : ''
    };

    return applyTokens(cardTpl, tokens, {});
  }

  /**
   * Render the full itinerary section from a DB row's htmlCode.
   * Expands the <!--EVENT_CARD_START--> / <!--EVENT_CARD_END--> block into per-event HTML,
   * then substitutes the section-level tokens.
   */
  function _renderItineraryFromDb(itinRow, sec, secIdx, total, state, decor, editMode, events) {
    let tpl = String(itinRow.htmlCode);

    // Extract the repeating card template between comment markers
    const cardStartMarker = '<!--EVENT_CARD_START-->';
    const cardEndMarker = '<!--EVENT_CARD_END-->';
    const startIdx = tpl.indexOf(cardStartMarker);
    const endIdx = tpl.indexOf(cardEndMarker);

    let eventsHtml = '';
    if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
      const cardTpl = tpl.slice(startIdx + cardStartMarker.length, endIdx);
      eventsHtml = events.map((ev, idx) => _buildEventCardHtml(cardTpl, ev, idx, secIdx, state, editMode, itinRow.type)).join('');
      // Remove the event card block from the template so {{EVENTS_HTML}} can be substituted
      tpl = tpl.slice(0, startIdx) + '{{EVENTS_HTML}}' + tpl.slice(endIdx + cardEndMarker.length);
    }

    const addEventBtnHtml = editMode
      ? `<div class="text-center mt-6"><button type="button" class="btn-outline-sm px-4 py-2" data-sec-action="addEvent">+ Add Wedding Event</button></div>`
      : '';

    const sectionTokens = {
      SECTION_ID: esc(sec.id || ''),
      SECTION_TOOLBAR_HTML: renderSectionToolbar(editMode, sec, secIdx, total),
      DIVIDER_SVG: decor.dividerSvg || '',
      EVENTS_HTML: eventsHtml,
      ADD_EVENT_BTN_HTML: addEventBtnHtml,
      EYEBROW: esc(sec.eyebrow || 'The Celebrations'),
      HEADING: esc(sec.heading || 'Wedding Itinerary'),
      EDIT_EYEBROW: editable(editMode, `sections.${secIdx}.eyebrow`, true),
      EDIT_HEADING: editable(editMode, `sections.${secIdx}.heading`, true),
      EDIT_CLASS: editMode ? 'editable-inline' : ''
    };

    return applyTokens(tpl, sectionTokens, {});
  }

  function renderItinerarySection(sec, secIdx, total, state, decor, editMode) {
    const events = state.events || [];
    const design = (state.effects && state.effects.itineraryDesign) || 'classic-grid';

    /* ---- DB-first path ---- */
    const itinRow = findItineraryRecord(state);
    if (itinRow && itinRow.htmlCode) {
      return _renderItineraryFromDb(itinRow, sec, secIdx, total, state, decor, editMode, events);
    }
    /* ---- Fallback: hardcoded designs (preserved below) ---- */

    function renderEventSwatchesBlock(ev, idx) {
      const swatches = (ev.dressColors || [])
        .map(
          (sw, sIdx) => `
            <button
              type="button"
              class="swatch-btn ${sIdx === 0 ? 'is-selected' : ''}"
              style="background:${esc(sw.hex)}"
              data-swatch-event="${esc(ev.id)}"
              data-swatch-name="${esc(sw.name)}"
              data-swatch-hex="${esc(sw.hex)}"
              title="${esc(sw.name)} (${esc(sw.hex)})"
              aria-label="Dress code color ${esc(sw.name)}"
            ></button>
          `
        )
        .join('');
      if (!ev.dressCodeLabel && !swatches) return '';
      const firstSw = (ev.dressColors && ev.dressColors[0]) || null;
      return `
        <div class="mt-4 pt-3 border-t" style="border-color:var(--surface-border)">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs uppercase tracking-wider opacity-75">Attire: <strong class="opacity-100 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `events.${idx}.dressCodeLabel`, true)}>${esc(ev.dressCodeLabel || 'Festive')}</strong></span>
            ${
              firstSw
                ? `<span class="swatch-readout text-[11px]" data-readout-for="${esc(ev.id)}">${esc(firstSw.name)} • ${esc(firstSw.hex)}</span>`
                : ''
            }
          </div>
          ${swatches ? `<div class="flex flex-wrap items-center gap-2 mt-2.5">${swatches}</div>` : ''}
        </div>
      `;
    }

    function renderEventActionsBlock(idx, mapHref) {
      return `
        <div class="mt-4 flex flex-wrap gap-2">
          ${
            state.utilities.enableDirections
              ? `<a href="${esc(mapHref)}" target="_blank" rel="noopener noreferrer" class="btn-outline-sm">Get Directions ↗</a>`
              : ''
          }
          ${
            state.utilities.enableCalendar
              ? `<button type="button" class="btn-outline-sm js-add-event-ics" data-event-index="${idx}">+ Calendar (.ics)</button>`
              : ''
          }
        </div>
      `;
    }

    function renderEventHeaderAndVenue(ev, idx) {
      return `
        ${
          editMode
            ? `<button type="button" class="inline-item-del" data-sec-action="removeEvent" data-item-idx="${idx}" title="Remove Event">✕</button>`
            : ''
        }
        <div class="flex flex-wrap items-center justify-between gap-2 mb-2 pr-6">
          <span class="event-pill ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `events.${idx}.date`, true)}>${esc(ev.date)}</span>
          <span class="text-xs font-medium opacity-80 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `events.${idx}.time`, true)}>${esc(ev.time)}</span>
        </div>
        <h3 class="text-xl sm:text-2xl font-semibold ${editMode ? 'editable-inline' : ''}" style="font-family:var(--font-serif)" ${editable(editMode, `events.${idx}.name`, true)}>${esc(ev.name)}</h3>
        <p class="text-sm italic opacity-80 mt-1 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `events.${idx}.subtitle`, false)}>${esc(ev.subtitle || '')}</p>
        <div class="mt-4 pt-3 border-t text-sm space-y-1.5" style="border-color:var(--surface-border)">
          <div class="flex items-start gap-2">
            <span class="opacity-70">📍</span>
            <div class="flex-1">
              <div class="font-medium ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `events.${idx}.venue`, true)}>${esc(ev.venue)}</div>
              <div class="text-xs opacity-75 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `events.${idx}.address`, true)}>${esc(ev.address || '')}</div>
            </div>
          </div>
        </div>
      `;
    }

    let itineraryBody = '';
    if (design === 'scrolling-deck') {
      const scrollCards = events
        .map((ev, idx) => {
          const mapHref = safeUrl(
            ev.mapsUrl || `https://maps.google.com/?q=${encodeURIComponent((ev.venue || '') + ' ' + (ev.address || ''))}`,
            '#'
          );
          return `
            <article class="itin-scroll-card timeline-card luxury-card relative" data-event-idx="${idx}">
              ${renderEventHeaderAndVenue(ev, idx)}
              ${renderEventSwatchesBlock(ev, idx)}
              ${renderEventActionsBlock(idx, mapHref)}
            </article>
          `;
        })
        .join('');
      itineraryBody = `
        <div class="itin-scroll-shell reveal-item" data-itinerary-design="scrolling-deck">
          <div class="itin-scroll-toolbar">
            <span class="text-xs uppercase tracking-[0.2em] opacity-75">Swipe or scroll celebration cards</span>
            <div class="flex items-center gap-2">
              <button type="button" id="itin-scroll-prev" class="itin-nav-btn" aria-label="Previous event card">‹</button>
              <button type="button" id="itin-scroll-next" class="itin-nav-btn" aria-label="Next event card">›</button>
            </div>
          </div>
          <div id="itin-scroll-track" class="itin-scroll-track">${scrollCards}</div>
        </div>
      `;
    } else if (design === 'balloon-burst') {
      const balloonCards = events
        .map((ev, idx) => {
          const mapHref = safeUrl(
            ev.mapsUrl || `https://maps.google.com/?q=${encodeURIComponent((ev.venue || '') + ' ' + (ev.address || ''))}`,
            '#'
          );
          const palette = (ev.dressColors && ev.dressColors.length ? ev.dressColors.map((c) => c.hex) : []).slice(0, 3);
          while (palette.length < 3) {
            palette.push(['#E69F24', '#E3877F', '#D4AF37'][palette.length % 3]);
          }
          const balloonsHtml = palette
            .map(
              (hex, bIdx) => `
                <button
                  type="button"
                  class="itin-balloon-btn"
                  data-balloon-event="${idx}"
                  style="--b-color:${esc(hex)}; --b-delay:${(idx * 0.25 + bIdx * 0.35).toFixed(2)}s; --b-tilt:${bIdx === 0 ? '-8deg' : bIdx === 2 ? '8deg' : '0deg'}"
                  title="Tap to pop celebration balloon"
                  aria-label="Pop celebration balloon for ${esc(ev.name)}"
                >
                  <svg viewBox="0 0 46 78" class="itin-balloon-svg" aria-hidden="true">
                    <defs>
                      <radialGradient id="bGrad_${secIdx}_${idx}_${bIdx}" cx="34%" cy="28%" r="68%">
                        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.82"/>
                        <stop offset="32%" stop-color="${esc(hex)}" stop-opacity="0.98"/>
                        <stop offset="100%" stop-color="#1E1410" stop-opacity="0.45"/>
                      </radialGradient>
                    </defs>
                    <ellipse cx="23" cy="24" rx="17" ry="20" fill="${esc(hex)}"/>
                    <ellipse cx="23" cy="24" rx="17" ry="20" fill="url(#bGrad_${secIdx}_${idx}_${bIdx})"/>
                    <ellipse cx="17" cy="17" rx="4.2" ry="7" transform="rotate(-18 17 17)" fill="#FFFFFF" opacity="0.45"/>
                    <polygon points="20,43 26,43 23,48" fill="${esc(hex)}"/>
                    <path d="M23 48 C 19 56, 27 64, 22 76" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.55"/>
                  </svg>
                </button>
              `
            )
            .join('');
          return `
            <div class="itin-balloon-wrap reveal-item" data-event-idx="${idx}">
              <div class="itin-balloon-cluster">${balloonsHtml}</div>
              <article class="timeline-card luxury-card relative">
                ${renderEventHeaderAndVenue(ev, idx)}
                ${renderEventSwatchesBlock(ev, idx)}
                ${renderEventActionsBlock(idx, mapHref)}
              </article>
            </div>
          `;
        })
        .join('');
      itineraryBody = `
        <div class="itin-balloon-bar reveal-item" data-itinerary-design="balloon-burst">
          <span class="text-xs sm:text-sm opacity-85">🎈 Tap any balloon to pop &amp; shower celebration confetti</span>
          <button type="button" id="itin-pop-all-balloons" class="btn-outline-sm">🎈 Pop All</button>
        </div>
        <div class="timeline-grid itin-balloon-grid" data-itinerary-design="balloon-burst">${balloonCards}</div>
      `;
    } else if (design === 'vertical-timeline') {
      const timelineRows = events
        .map((ev, idx) => {
          const mapHref = safeUrl(
            ev.mapsUrl || `https://maps.google.com/?q=${encodeURIComponent((ev.venue || '') + ' ' + (ev.address || ''))}`,
            '#'
          );
          const sideClass = idx % 2 === 0 ? 'is-left' : 'is-right';
          return `
            <div class="itin-vtl-row ${sideClass} reveal-item" data-event-idx="${idx}">
              <div class="itin-vtl-node" aria-hidden="true"><span></span></div>
              <article class="timeline-card luxury-card itin-vtl-card relative">
                ${renderEventHeaderAndVenue(ev, idx)}
                ${renderEventSwatchesBlock(ev, idx)}
                ${renderEventActionsBlock(idx, mapHref)}
              </article>
            </div>
          `;
        })
        .join('');
      itineraryBody = `<div class="itin-vtimeline" data-itinerary-design="vertical-timeline">${timelineRows}</div>`;
    } else if (design === 'flip-deck') {
      const flipCards = events
        .map((ev, idx) => {
          const mapHref = safeUrl(
            ev.mapsUrl || `https://maps.google.com/?q=${encodeURIComponent((ev.venue || '') + ' ' + (ev.address || ''))}`,
            '#'
          );
          return `
            <div class="itin-flip-card reveal-item" data-event-idx="${idx}">
              <div class="itin-flip-inner">
                <article class="luxury-card itin-flip-face itin-flip-front relative">
                  ${renderEventHeaderAndVenue(ev, idx)}
                  <div class="mt-5 pt-3 border-t flex items-center justify-between gap-2" style="border-color:var(--surface-border)">
                    <span class="text-[11px] uppercase tracking-wider opacity-65">Dress Code &amp; Map</span>
                    <button type="button" class="btn-outline-sm js-itin-flip-toggle">Flip Card ↻</button>
                  </div>
                </article>
                <article class="luxury-card itin-flip-face itin-flip-back relative">
                  <div class="flex flex-wrap items-center justify-between gap-2 mb-2 pr-6">
                    <span class="event-pill">${esc(ev.date)}</span>
                    <button type="button" class="btn-outline-sm js-itin-flip-toggle">← Details</button>
                  </div>
                  <h3 class="text-lg sm:text-xl font-semibold mt-1" style="font-family:var(--font-serif)">${esc(ev.name)}</h3>
                  <div class="text-xs opacity-75 mt-1">📍 ${esc(ev.venue)}${ev.address ? ` • ${esc(ev.address)}` : ''}</div>
                  ${renderEventSwatchesBlock(ev, idx)}
                  ${renderEventActionsBlock(idx, mapHref)}
                </article>
              </div>
            </div>
          `;
        })
        .join('');
      itineraryBody = `
        <div class="text-center text-xs uppercase tracking-[0.2em] opacity-70 mb-5 reveal-item">Tap any card or “Flip Card” to reveal dress palette &amp; venue links</div>
        <div class="timeline-grid itin-flip-grid" data-itinerary-design="flip-deck">${flipCards}</div>
      `;
    } else {
      const gridCards = events
        .map((ev, idx) => {
          const mapHref = safeUrl(
            ev.mapsUrl || `https://maps.google.com/?q=${encodeURIComponent((ev.venue || '') + ' ' + (ev.address || ''))}`,
            '#'
          );
          return `
            <article class="timeline-card luxury-card reveal-item relative" data-event-idx="${idx}">
              ${renderEventHeaderAndVenue(ev, idx)}
              ${renderEventSwatchesBlock(ev, idx)}
              ${renderEventActionsBlock(idx, mapHref)}
            </article>
          `;
        })
        .join('');
      itineraryBody = `<div class="timeline-grid" data-itinerary-design="classic-grid">${gridCards}</div>`;
    }

    return `
      <section id="section-itinerary" data-sec-id="${esc(sec.id)}" class="section-shell section-pad relative z-10">
        ${renderSectionToolbar(editMode, sec, secIdx, total)}
        <div class="max-w-5xl mx-auto">
          <div class="text-center mb-10 reveal-item">
            <p class="section-eyebrow ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.eyebrow`, true)}>${esc(sec.eyebrow || 'The Celebrations')}</p>
            <h2 class="section-heading mt-1 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.heading`, true)}>${esc(sec.heading || 'Wedding Itinerary')}</h2>
            <div class="mt-3">${decor.dividerSvg}</div>
          </div>
          ${itineraryBody}
          ${
            editMode
              ? `<div class="text-center mt-6"><button type="button" class="btn-outline-sm px-4 py-2" data-sec-action="addEvent">+ Add Wedding Event</button></div>`
              : ''
          }
        </div>
      </section>
    `;
  }

  function renderStorySection(sec, secIdx, total, state, decor, editMode) {
    const chapters = (state.story.milestones || [])
      .map(
        (m, idx) => `
        <div class="story-milestone luxury-card reveal-item relative">
          ${
            editMode
              ? `<button type="button" class="inline-item-del" data-sec-action="removeMilestone" data-item-idx="${idx}" title="Remove Chapter">✕</button>`
              : ''
          }
          <div class="story-year-badge ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `story.milestones.${idx}.year`, true)}>${esc(m.year || `0${idx + 1}`)}</div>
          <h3 class="text-lg sm:text-xl font-semibold mt-2 ${editMode ? 'editable-inline' : ''}" style="font-family:var(--font-serif)" ${editable(editMode, `story.milestones.${idx}.title`, true)}>${esc(m.title)}</h3>
          <p class="text-sm opacity-85 mt-1.5 leading-relaxed ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `story.milestones.${idx}.description`, false)}>${esc(m.description)}</p>
        </div>
      `
      )
      .join('');

    return `
      <section id="section-story" data-sec-id="${esc(sec.id)}" class="section-shell section-pad relative z-10">
        ${renderSectionToolbar(editMode, sec, secIdx, total)}
        <div class="max-w-4xl mx-auto">
          <div class="text-center mb-10 reveal-item">
            <p class="section-eyebrow ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.eyebrow`, true)}>${esc(sec.eyebrow || 'Chapters of Us')}</p>
            <h2 class="section-heading mt-1 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.heading`, true)}>${esc(sec.heading || 'Our Love Story')}</h2>
            <div class="mt-3">${decor.dividerSvg}</div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-5">${chapters}</div>
          ${
            editMode
              ? `<div class="text-center mt-6"><button type="button" class="btn-outline-sm px-4 py-2" data-sec-action="addMilestone">+ Add Story Chapter</button></div>`
              : ''
          }
        </div>
      </section>
    `;
  }

  function renderGallerySection(sec, secIdx, total, state, theme, editMode) {
    const photos = state.story.photos || [];
    const isCarousel = state.story.galleryMode === 'carousel';

    if (isCarousel) {
      const slides = photos
        .map((ph, idx) => {
          const imgSrc =
            safeUrl(ph.url) ||
            Atelier.Themes.createSvgPhotoDataUri(ph.variant || 'rings', theme.colors, ph.caption || 'Memories');
          return `
            <div class="carousel-slide">
              <div class="carousel-card luxury-card">
                <div class="carousel-img-wrap">
                  <img src="${esc(imgSrc)}" alt="${esc(ph.caption || 'Wedding memory')}" loading="lazy" />
                </div>
                <div class="p-4 flex items-center justify-between gap-2">
                  <span class="font-medium text-base ${editMode ? 'editable-inline' : ''}" style="font-family:var(--font-serif)" ${editable(editMode, `story.photos.${idx}.caption`, true)}>${esc(ph.caption)}</span>
                  <span class="text-xs opacity-70 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `story.photos.${idx}.date`, true)}>${esc(ph.date)}</span>
                </div>
              </div>
            </div>
          `;
        })
        .join('');

      const dots = photos
        .map(
          (_, i) =>
            `<button type="button" class="carousel-dot ${i === 0 ? 'active' : ''}" data-slide-to="${i}" aria-label="Slide ${i + 1}"></button>`
        )
        .join('');

      return `
        <section id="section-gallery" data-sec-id="${esc(sec.id)}" class="section-shell section-pad relative z-10">
          ${renderSectionToolbar(editMode, sec, secIdx, total)}
          <div class="max-w-3xl mx-auto">
            <div class="text-center mb-8 reveal-item">
              <p class="section-eyebrow ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.eyebrow`, true)}>${esc(sec.eyebrow || 'Captured Moments')}</p>
              <h2 class="section-heading mt-1 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.heading`, true)}>${esc(sec.heading || 'Photo Keepsakes')}</h2>
            </div>
            <div class="carousel-shell reveal-item">
              <div id="carousel-viewport" class="carousel-viewport">
                <div id="carousel-track" class="carousel-track">${slides}</div>
              </div>
              <button id="carousel-prev" type="button" class="carousel-nav prev" aria-label="Previous photo">‹</button>
              <button id="carousel-next" type="button" class="carousel-nav next" aria-label="Next photo">›</button>
              <div id="carousel-dots" class="carousel-dots">${dots}</div>
            </div>
          </div>
        </section>
      `;
    }

    const polaroids = photos
      .map((ph, i) => {
        const imgSrc =
          safeUrl(ph.url) ||
          Atelier.Themes.createSvgPhotoDataUri(ph.variant || 'rings', theme.colors, ph.caption || 'Memories');
        const tiltClass = i % 2 === 0 ? 'rot-left' : 'rot-right';
        return `
          <div class="polaroid-card ${tiltClass} reveal-item">
            <div class="polaroid-glare"></div>
            <div class="polaroid-photo-box">
              <img src="${esc(imgSrc)}" alt="${esc(ph.caption || 'Wedding memory')}" loading="lazy" />
            </div>
            <div class="polaroid-caption-bar">
              <span class="polaroid-title ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `story.photos.${i}.caption`, true)}>${esc(ph.caption)}</span>
              <span class="polaroid-date ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `story.photos.${i}.date`, true)}>${esc(ph.date)}</span>
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <section id="section-gallery" data-sec-id="${esc(sec.id)}" class="section-shell section-pad relative z-10">
        ${renderSectionToolbar(editMode, sec, secIdx, total)}
        <div class="max-w-5xl mx-auto">
          <div class="text-center mb-10 reveal-item">
            <p class="section-eyebrow ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.eyebrow`, true)}>${esc(sec.eyebrow || 'Captured Moments')}</p>
            <h2 class="section-heading mt-1 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.heading`, true)}>${esc(sec.heading || 'Polaroid Memories')}</h2>
            <p class="text-xs opacity-70 mt-1">Hover or touch cards to tilt</p>
          </div>
          <div class="polaroid-grid">${polaroids}</div>
        </div>
      </section>
    `;
  }

  function renderRsvpSection(sec, secIdx, total, state, decor, editMode) {
    const eventCheckboxes = (state.events || [])
      .map(
        (ev) => `
          <label class="rsvp-event-chip">
            <input type="checkbox" name="rsvpEvents" value="${esc(ev.name)}" checked />
            <span>${esc(ev.name)}</span>
          </label>
        `
      )
      .join('');

    const guestOptions = [];
    const maxG = Math.max(1, Math.min(12, Number(state.rsvp.maxGuests) || 5));
    for (let g = 1; g <= maxG; g++) {
      guestOptions.push(`<option value="${g}">${g} ${g === 1 ? 'Guest' : 'Guests'}</option>`);
    }

    const sampleWishes = (state.rsvp.sampleWishes || [])
      .map(
        (w, idx) => `
          <div class="wish-card">
            <p class="text-sm italic leading-relaxed opacity-90">“<span class="${editMode ? 'editable-inline' : ''}" ${editable(editMode, `rsvp.sampleWishes.${idx}.message`, false)}>${esc(w.message)}</span>”</p>
            <div class="mt-2.5 flex items-center justify-between text-xs opacity-75">
              <strong class="${editMode ? 'editable-inline' : ''}" ${editable(editMode, `rsvp.sampleWishes.${idx}.name`, true)}>${esc(w.name)}</strong>
              <span class="${editMode ? 'editable-inline' : ''}" ${editable(editMode, `rsvp.sampleWishes.${idx}.relation`, true)}>${esc(w.relation || 'Guest')}</span>
            </div>
          </div>
        `
      )
      .join('');

    return `
      <section id="section-rsvp" data-sec-id="${esc(sec.id)}" class="section-shell section-pad relative z-10 pb-20">
        ${renderSectionToolbar(editMode, sec, secIdx, total)}
        <div class="max-w-3xl mx-auto">
          <div class="text-center mb-8 reveal-item">
            <p class="section-eyebrow ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.eyebrow`, true)}>${esc(sec.eyebrow || 'Kindly Reply')}</p>
            <h2 class="section-heading mt-1 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.heading`, true)}>${esc(sec.heading || 'RSVP & Warm Wishes')}</h2>
            ${
              state.rsvp.deadline
                ? `<p class="text-xs opacity-80 mt-2">Kindly respond by <strong class="${editMode ? 'editable-inline' : ''}" ${editable(editMode, 'rsvp.deadline', true)}>${esc(state.rsvp.deadline)}</strong></p>`
                : ''
            }
            <div class="mt-3">${decor.dividerSvg}</div>
          </div>

          <div class="luxury-card p-6 sm:p-8 reveal-item">
            <form id="rsvp-form" class="space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="rsvp-label" for="rsvp-name">Full Name *</label>
                  <input id="rsvp-name" type="text" required placeholder="e.g. Priya Sharma" class="rsvp-input" />
                </div>
                <div>
                  <label class="rsvp-label" for="rsvp-status">Will You Join Us?</label>
                  <select id="rsvp-status" class="rsvp-input">
                    <option value="Joyfully Accepts">Joyfully Accepts</option>
                    <option value="Regretfully Declines">Regretfully Declines</option>
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="rsvp-label" for="rsvp-guests">Number of Guests</label>
                  <select id="rsvp-guests" class="rsvp-input">${guestOptions.join('')}</select>
                </div>
                ${
                  state.rsvp.enableDietary
                    ? `<div>
                        <label class="rsvp-label" for="rsvp-dietary">Dietary Notes / Allergies</label>
                        <input id="rsvp-dietary" type="text" placeholder="Vegetarian, Vegan, Nut-free..." class="rsvp-input" />
                      </div>`
                    : '<div></div>'
                }
              </div>

              ${
                eventCheckboxes
                  ? `<div>
                      <span class="rsvp-label">Events Attending</span>
                      <div class="flex flex-wrap gap-2 mt-1.5">${eventCheckboxes}</div>
                    </div>`
                  : ''
              }

              <div>
                <label class="rsvp-label" for="rsvp-wish">Blessing or Message for ${esc(state.couple.partner1)} &amp; ${esc(state.couple.partner2)}</label>
                <textarea id="rsvp-wish" rows="3" placeholder="Share a heartfelt blessing or song request..." class="rsvp-input"></textarea>
              </div>

              <button id="rsvp-submit-btn" type="submit" class="btn-primary-full">
                ${
                  state.rsvp.mode === 'webhook'
                    ? 'Send RSVP Confirmation'
                    : state.rsvp.mode === 'both'
                    ? 'Submit RSVP &amp; Open WhatsApp'
                    : 'Confirm RSVP via WhatsApp'
                }
              </button>
            </form>

            <div id="rsvp-feedback" class="hidden mt-5 p-4 rounded-xl border text-center" style="border-color:var(--accent); background:var(--accent-soft)">
              <p class="font-semibold text-base">Thank You! Your response has been recorded.</p>
              <p id="rsvp-feedback-sub" class="text-xs opacity-85 mt-1"></p>
              <a id="rsvp-wa-fallback" href="#" target="_blank" rel="noopener noreferrer" class="hidden btn-outline-sm mt-3">Open WhatsApp Message ↗</a>
            </div>
          </div>

          ${
            state.rsvp.enableWishesWall
              ? `<div class="mt-10 reveal-item">
                  <h3 class="text-center text-lg font-semibold mb-4" style="font-family:var(--font-serif)">Blessings &amp; Guestbook</h3>
                  <div id="wishes-wall" class="grid grid-cols-1 sm:grid-cols-2 gap-4">${sampleWishes}</div>
                </div>`
              : ''
          }
        </div>
      </section>
    `;
  }

  function renderFamilySection(sec, secIdx, total, decor, editMode) {
    return `
      <section id="section-family" data-sec-id="${esc(sec.id)}" class="section-shell section-pad relative z-10">
        ${renderSectionToolbar(editMode, sec, secIdx, total)}
        <div class="max-w-3xl mx-auto text-center reveal-item">
          <p class="section-eyebrow ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.eyebrow`, true)}>${esc(sec.eyebrow || 'With Blessings Of')}</p>
          <h2 class="section-heading mt-1 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.heading`, true)}>${esc(sec.heading || 'Our Beloved Families')}</h2>
          <div class="my-4">${decor.dividerSvg}</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="luxury-card p-6 text-center">
              <div class="text-xs uppercase tracking-widest opacity-70 mb-1 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.brideLabel`, true)}>${esc(sec.brideLabel || "Bride's Family")}</div>
              <p class="text-base font-semibold ${editMode ? 'editable-inline' : ''}" style="font-family:var(--font-serif)" ${editable(editMode, `sections.${secIdx}.brideParents`, false)}>${esc(sec.brideParents || 'Smt. Sunita & Shri Sanjay Kumar')}</p>
            </div>
            <div class="luxury-card p-6 text-center">
              <div class="text-xs uppercase tracking-widest opacity-70 mb-1 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.groomLabel`, true)}>${esc(sec.groomLabel || "Groom's Family")}</div>
              <p class="text-base font-semibold ${editMode ? 'editable-inline' : ''}" style="font-family:var(--font-serif)" ${editable(editMode, `sections.${secIdx}.groomParents`, false)}>${esc(sec.groomParents || 'Smt. Seema & Shri Satpal Singh')}</p>
            </div>
          </div>
          <p class="mt-4 text-sm italic opacity-85 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.eldersNote`, false)}>${esc(sec.eldersNote || '')}</p>
        </div>
      </section>
    `;
  }

  function renderWelcomersSection(sec, secIdx, total, decor, editMode) {
    return `
      <section id="section-welcomers" data-sec-id="${esc(sec.id)}" class="section-shell section-pad relative z-10">
        ${renderSectionToolbar(editMode, sec, secIdx, total)}
        <div class="max-w-3xl mx-auto text-center reveal-item">
          <p class="section-eyebrow ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.eyebrow`, true)}>${esc(sec.eyebrow || 'Warm Welcome')}</p>
          <h2 class="section-heading mt-1 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.heading`, true)}>${esc(sec.heading || 'Awaiting Your Presence')}</h2>
          <div class="my-4">${decor.dividerSvg}</div>
          <div class="luxury-card p-6 sm:p-8 text-center">
            <p class="text-base font-medium leading-relaxed ${editMode ? 'editable-inline' : ''}" style="font-family:var(--font-serif)" ${editable(editMode, `sections.${secIdx}.hostsList`, false)}>${esc(sec.hostsList || 'All Brothers, Sisters, Uncles, Aunts & Dear Friends')}</p>
            <p class="mt-3 text-sm italic opacity-85 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.welcomeNote`, false)}>${esc(sec.welcomeNote || '')}</p>
          </div>
        </div>
      </section>
    `;
  }

  function renderQuickActionsSection(sec, secIdx, total, state, decor, editMode) {
    const mapHref = safeUrl(
      state.wedding.mapsUrl || `https://maps.google.com/?q=${encodeURIComponent((state.wedding.venueName || '') + ' ' + (state.wedding.venueAddress || ''))}`,
      '#'
    );
    return `
      <section id="section-quick-actions" data-sec-id="${esc(sec.id)}" class="section-shell section-pad relative z-10">
        ${renderSectionToolbar(editMode, sec, secIdx, total)}
        <div class="max-w-xl mx-auto text-center reveal-item">
          <p class="section-eyebrow ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.eyebrow`, true)}>${esc(sec.eyebrow || 'Save The Date & Venue')}</p>
          <h2 class="section-heading mt-1 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.heading`, true)}>${esc(sec.heading || 'Quick Actions')}</h2>
          <div class="my-4">${decor.dividerSvg}</div>
          <div class="luxury-card p-6 flex flex-wrap items-center justify-center gap-3">
            <button type="button" id="hero-calendar-btn" class="btn-primary-pill">📅 Add to Calendar (.ics)</button>
            <a href="${esc(mapHref)}" target="_blank" rel="noopener noreferrer" class="btn-outline-sm px-5 py-2.5">📍 Get Directions ↗</a>
          </div>
        </div>
      </section>
    `;
  }

  function renderCustomSection(sec, secIdx, total, decor, editMode) {
    const ctaHref = safeUrl(sec.ctaUrl, '');
    return `
      <section id="section-${esc(sec.id)}" data-sec-id="${esc(sec.id)}" class="section-shell section-pad relative z-10">
        ${renderSectionToolbar(editMode, sec, secIdx, total)}
        <div class="max-w-3xl mx-auto text-center reveal-item">
          <p class="section-eyebrow ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.eyebrow`, true)}>${esc(sec.eyebrow || 'Special Note')}</p>
          <h2 class="section-heading mt-1 ${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.heading`, true)}>${esc(sec.heading || 'Our Note')}</h2>
          <div class="my-4">${decor.dividerSvg}</div>
          <div class="luxury-card p-6 sm:p-8 text-center">
            <p class="text-base leading-relaxed opacity-90 ${editMode ? 'editable-inline' : ''}" style="font-family:var(--font-serif)" ${editable(editMode, `sections.${secIdx}.body`, false)}>${esc(sec.body || '')}</p>
            ${
              sec.ctaLabel
                ? `<div class="mt-5">
                    <a href="${esc(ctaHref || '#')}" target="_blank" rel="noopener noreferrer" class="btn-outline-sm px-5 py-2.5">
                      <span class="${editMode ? 'editable-inline' : ''}" ${editable(editMode, `sections.${secIdx}.ctaLabel`, true)}>${esc(sec.ctaLabel)}</span> ↗
                    </a>
                  </div>`
                : ''
            }
          </div>
        </div>
      </section>
    `;
  }

  function renderAddSectionBar(state, editMode) {
    if (!editMode) return '';
    const existingTypes = new Set((state.sections || []).map((s) => s.type));
    const chips = Atelier.State.SECTION_CATALOG.map((item, idx) => {
      const disabled = item.singleton && existingTypes.has(item.type);
      return `<button type="button" class="add-sec-chip" data-sec-action="addSection" data-catalog-idx="${idx}" ${disabled ? 'disabled title="Already in template"' : ''}>+ ${esc(item.label)}</button>`;
    }).join('');

    return `
      <div class="canvas-add-bar" contenteditable="false">
        <div class="text-[11px] uppercase tracking-[0.2em] font-semibold mb-2.5 opacity-80">Add Section to Template</div>
        <div class="flex flex-wrap justify-center gap-2">${chips}</div>
      </div>
    `;
  }

  function renderAllSections(state, theme, decor, editMode) {
    const list = state.sections || [];
    const total = list.length;
    return list
      .map((sec, idx) => {
        if (sec.type === 'hero') return renderHeroSection(sec, idx, total, state, theme, decor, editMode);
        if (sec.type === 'countdown') return renderCountdownSection(sec, idx, total, state, editMode);
        if (sec.type === 'scratch') return renderScratchSection(sec, idx, total, state, editMode);
        if (sec.type === 'itinerary') return renderItinerarySection(sec, idx, total, state, decor, editMode);
        if (sec.type === 'story') return renderStorySection(sec, idx, total, state, decor, editMode);
        if (sec.type === 'gallery') return renderGallerySection(sec, idx, total, state, theme, editMode);
        if (sec.type === 'rsvp') return renderRsvpSection(sec, idx, total, state, decor, editMode);
        if (sec.type === 'family') return renderFamilySection(sec, idx, total, decor, editMode);
        if (sec.type === 'welcomers') return renderWelcomersSection(sec, idx, total, decor, editMode);
        if (sec.type === 'quick-actions') return renderQuickActionsSection(sec, idx, total, state, decor, editMode);
        if (sec.type === 'custom') return renderCustomSection(sec, idx, total, decor, editMode);
        return '';
      })
      .join('');
  }

  function generateHTML(state, options) {
    const opts = options || {};
    const isPreview = Boolean(opts.isPreview);
    const editMode = Boolean(isPreview && opts.editMode);
    const startOpened = Boolean(opts.startOpened || editMode);

    const theme = Atelier.Themes.resolveTheme(state.style);
    const c = theme.colors;
    const f = theme.pairing;
    const decor = Atelier.Themes.getThemeDecorations(theme.preset.id, c.accent);
    const fontsLink = Atelier.Themes.getGoogleFontsLink(f.id);

    const coupleNames = `${state.couple.partner1} & ${state.couple.partner2}`;
    const pageTitle = state.meta.title || `${coupleNames} — Wedding Invitation`;
    const ogDesc =
      state.meta.ogDescription ||
      `Join ${coupleNames} on ${state.wedding.displayDate} at ${state.wedding.venueName}.`;
    const ogImg = safeUrl(state.meta.ogImage);

    const cardSurfaceCss =
      theme.preset.cardStyle === 'glass'
        ? `backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); box-shadow: 0 18px 45px rgba(130, 80, 90, 0.08);`
        : theme.preset.cardStyle === 'artdeco'
        ? `box-shadow: 0 20px 50px rgba(0,0,0,0.45), inset 0 0 0 1px ${Atelier.Themes.hexToRgba(c.accent, 0.16)};`
        : `box-shadow: 0 18px 45px rgba(0, 0, 0, 0.22);`;

    const runtimeConfig = {
      uniqueId: state.meta.uniqueId || 'wedding-card',
      coupleNames,
      wedding: state.wedding,
      events: state.events,
      effects: state.effects,
      intensity: theme.intensity,
      accentColor: c.accent,
      isDark: theme.preset.isDark,
      music: {
        enabled: Boolean(state.music && state.music.enabled),
        source: (state.music && state.music.source) || 'synth',
        synthPreset: (state.music && state.music.synthPreset) || 'canon',
        customUrl: (state.music && state.music.customUrl) || ''
      },
      rsvp: {
        mode: state.rsvp.mode,
        whatsappNumber: state.rsvp.whatsappNumber,
        webhookUrl: state.rsvp.webhookUrl
      },
      isPreview,
      editMode,
      startOpened
    };

    const faviconUrl = buildFaviconSvg(state.couple.monogram || coupleNames, c.bg, c.accent);

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>${esc(pageTitle)}</title>
  <meta name="description" content="${esc(ogDesc)}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${esc(pageTitle)}" />
  <meta property="og:description" content="${esc(ogDesc)}" />
  ${ogImg && !ogImg.startsWith('data:') ? `<meta property="og:image" content="${esc(ogImg)}" />` : ''}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="theme-color" content="${esc(c.bg)}" />
  <link rel="icon" type="image/svg+xml" href="${faviconUrl}" />

  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="${esc(fontsLink)}" rel="stylesheet" />

  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js" defer></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js" defer></script>
  <script src="https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.browser.min.js" defer></script>

  <style>
    :root {
      --bg: ${c.bg};
      --bg-alt: ${c.bgAlt};
      --surface: ${c.surface};
      --surface-border: ${c.surfaceBorder};
      --text: ${c.text};
      --text-muted: ${c.textMuted};
      --accent: ${c.accent};
      --accent-soft: ${c.accentSoft};
      --accent-text: ${c.accentText};
      --font-display: ${f.display};
      --font-serif: ${f.serif};
      --font-body: ${f.body};
    }

    * { box-sizing: border-box; }

    html {
      scroll-behavior: smooth;
      scrollbar-width: thin;
      scrollbar-color: ${Atelier.Themes.hexToRgba(c.accent, 0.35)} transparent;
    }

    ::-webkit-scrollbar { width: 5px; height: 5px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb {
      background: ${Atelier.Themes.hexToRgba(c.accent, 0.35)};
      border-radius: 999px;
    }

    body {
      margin: 0;
      padding: 0;
      background-color: var(--bg);
      background-image:
        radial-gradient(circle at 15% 10%, ${Atelier.Themes.hexToRgba(c.accent, 0.11)}, transparent 45%),
        radial-gradient(circle at 85% 75%, ${Atelier.Themes.hexToRgba(c.accent, 0.08)}, transparent 50%);
      color: var(--text);
      font-family: var(--font-body);
      overflow-x: hidden;
      -webkit-font-smoothing: antialiased;
    }

    body.entrance-locked {
      overflow: hidden;
      height: 100vh;
    }

    #ambient-canvas {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 4;
    }

    .corner-ornament {
      position: fixed;
      width: 96px;
      height: 96px;
      pointer-events: none;
      z-index: 3;
      opacity: 0.72;
    }
    .corner-tl { top: 10px; left: 10px; }
    .corner-tr { top: 10px; right: 10px; transform: scaleX(-1); }
    .corner-bl { bottom: 10px; left: 10px; transform: scaleY(-1); }
    .corner-br { bottom: 10px; right: 10px; transform: scale(-1); }

    @keyframes slowSpin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    .mandala-spin { animation: slowSpin 75s linear infinite; transform-origin: center; }

    @keyframes botanicalSway {
      0%, 100% { transform: rotate(-1.6deg); }
      50% { transform: rotate(1.8deg); }
    }
    .botanical-sway { animation: botanicalSway 7s ease-in-out infinite; transform-origin: bottom left; }

    .section-shell { position: relative; }
    .section-pad { padding: 4.5rem 1.25rem; }
    .section-eyebrow {
      font-size: 0.72rem;
      letter-spacing: 0.3em;
      text-transform: uppercase;
      color: var(--accent);
      font-weight: 600;
    }
    .section-heading {
      font-family: var(--font-display);
      font-size: clamp(1.75rem, 4vw, 2.75rem);
      line-height: 1.18;
      color: var(--text);
    }
    .luxury-card {
      background: var(--surface);
      border: 1px solid var(--surface-border);
      border-radius: 1.25rem;
      padding: 1.5rem;
      ${cardSurfaceCss}
      transition: transform 0.3s ease, border-color 0.3s ease;
    }

    .btn-primary-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      padding: 0.8rem 1.6rem;
      border-radius: 999px;
      background: var(--accent);
      color: var(--accent-text);
      font-weight: 600;
      font-size: 0.875rem;
      border: none;
      cursor: pointer;
      text-decoration: none;
      transition: transform 0.2s ease, filter 0.2s ease;
      box-shadow: 0 10px 26px ${Atelier.Themes.hexToRgba(c.accent, 0.28)};
    }
    .btn-primary-pill:hover { transform: translateY(-2px); filter: brightness(1.07); }

    .btn-primary-full {
      width: 100%;
      padding: 0.9rem 1.5rem;
      border-radius: 0.85rem;
      background: var(--accent);
      color: var(--accent-text);
      font-weight: 600;
      font-size: 0.92rem;
      border: none;
      cursor: pointer;
      transition: transform 0.2s ease, filter 0.2s ease;
    }
    .btn-primary-full:hover { filter: brightness(1.07); transform: translateY(-1px); }

    .btn-outline-sm {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.45rem 0.9rem;
      border-radius: 999px;
      border: 1px solid var(--surface-border);
      background: var(--accent-soft);
      color: var(--text);
      font-size: 0.75rem;
      font-weight: 500;
      text-decoration: none;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .btn-outline-sm:hover { border-color: var(--accent); transform: translateY(-1px); }

    ${
      editMode
        ? `
    /* Live Inline Editor Styles (Removed completely on export) */
    .section-shell {
      outline: 1px dashed transparent;
      transition: outline-color 0.2s ease;
    }
    .section-shell:hover {
      outline-color: ${Atelier.Themes.hexToRgba(c.accent, 0.45)};
    }
    .section-editor-bar {
      position: absolute;
      top: 12px;
      right: 12px;
      z-index: 40;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 6px;
      border-radius: 999px;
      background: rgba(16, 18, 24, 0.9);
      border: 1px solid rgba(212, 175, 55, 0.5);
      color: #f8e5a0;
      font-family: system-ui, sans-serif;
      font-size: 11px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
      opacity: 0.72;
      transition: opacity 0.2s ease;
    }
    .section-shell:hover .section-editor-bar { opacity: 1; }
    .sec-bar-label {
      padding: 0 6px;
      font-weight: 600;
      letter-spacing: 0.03em;
      max-width: 135px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .sec-bar-btn {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      border: none;
      background: rgba(255, 255, 255, 0.1);
      color: #fff;
      font-size: 11px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .sec-bar-btn:hover:not(:disabled) { background: #d4af37; color: #111; }
    .sec-bar-btn:disabled { opacity: 0.3; cursor: not-allowed; }
    .sec-bar-del:hover:not(:disabled) { background: #ef4444; color: #fff; }
    .inline-item-del {
      position: absolute;
      top: 10px;
      right: 10px;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      border: 1px solid rgba(248, 113, 113, 0.4);
      background: rgba(24, 14, 16, 0.75);
      color: #fca5a5;
      font-size: 11px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .inline-item-del:hover { background: #ef4444; color: #fff; }
    .editable-inline {
      border-radius: 4px;
      outline: 1px dashed ${Atelier.Themes.hexToRgba(c.accent, 0.3)};
      outline-offset: 2px;
      cursor: text;
      transition: outline-color 0.15s ease, background-color 0.15s ease;
    }
    .editable-inline:hover {
      outline-color: ${Atelier.Themes.hexToRgba(c.accent, 0.75)};
      background-color: ${Atelier.Themes.hexToRgba(c.accent, 0.08)};
    }
    .editable-inline:focus {
      outline: 2px solid var(--accent);
      background-color: ${Atelier.Themes.hexToRgba(c.accent, 0.14)};
    }
    .scratch-edit-preview-note {
      position: absolute;
      bottom: 8px;
      left: 50%;
      transform: translateX(-50%);
      font-size: 10px;
      padding: 2px 10px;
      border-radius: 999px;
      background: rgba(16, 18, 24, 0.85);
      color: #f8e5a0;
      white-space: nowrap;
      pointer-events: none;
    }
    .canvas-add-bar {
      max-width: 780px;
      margin: 1rem auto 2.5rem;
      padding: 1.25rem;
      border-radius: 1rem;
      border: 1.5px dashed ${Atelier.Themes.hexToRgba(c.accent, 0.45)};
      background: ${Atelier.Themes.hexToRgba(c.bgAlt, 0.65)};
      text-align: center;
      position: relative;
      z-index: 15;
    }
    .add-sec-chip {
      padding: 0.45rem 0.85rem;
      border-radius: 999px;
      border: 1px solid ${Atelier.Themes.hexToRgba(c.accent, 0.45)};
      background: ${Atelier.Themes.hexToRgba(c.accent, 0.14)};
      color: var(--text);
      font-size: 11.5px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .add-sec-chip:hover:not(:disabled) {
      background: var(--accent);
      color: var(--accent-text);
    }
    .add-sec-chip:disabled { opacity: 0.35; cursor: not-allowed; }
    `
        : ''
    }

    /* ================= ENTRANCES ================= */
    .entrance-overlay {
      position: fixed;
      inset: 0;
      z-index: 80;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 1.5rem;
      background: radial-gradient(circle at center, ${c.bgAlt}, ${c.bg});
      transition: opacity 0.45s ease, visibility 0.45s ease;
      user-select: none;
      -webkit-user-select: none;
      touch-action: none;
    }
    .entrance-overlay.is-dismissed {
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
    }
    .entrance-hint {
      font-size: 0.78rem;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--accent);
      opacity: 0.88;
      text-align: center;
    }
    .entrance-cta {
      padding: 0.72rem 1.45rem;
      border-radius: 999px;
      background: var(--accent);
      color: var(--accent-text);
      font-weight: 600;
      font-size: 0.82rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      border: none;
      cursor: pointer;
      box-shadow: 0 8px 25px rgba(0, 0, 0, 0.3);
      transition: transform 0.2s ease;
    }
    .entrance-cta:hover { transform: scale(1.04); }

    /* 1. 3D Wax Seal Envelope */
    .envelope-stage {
      width: 100%;
      max-width: 400px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .envelope-3d {
      position: relative;
      width: 100%;
      aspect-ratio: 1.42 / 1;
      perspective: 1400px;
      transform-style: preserve-3d;
    }
    .envelope-back {
      position: absolute;
      inset: 0;
      border-radius: 12px;
      background: ${c.envelopePaper};
      border: 1px solid ${Atelier.Themes.hexToRgba(c.accent, 0.4)};
      box-shadow: 0 28px 65px rgba(0, 0, 0, 0.45);
    }
    .envelope-card-insert {
      position: absolute;
      left: 7%;
      right: 7%;
      top: 10%;
      bottom: 10%;
      border-radius: 10px;
      background: var(--bg);
      border: 1px solid var(--accent);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem;
      text-align: center;
      z-index: 2;
      transition: transform 0.9s cubic-bezier(0.22, 1, 0.36, 1);
      box-shadow: 0 8px 25px rgba(0,0,0,0.25);
    }
    .insert-border {
      width: 100%;
      height: 100%;
      border: 1px dashed ${Atelier.Themes.hexToRgba(c.accent, 0.45)};
      border-radius: 6px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 0.75rem;
    }
    .envelope-pocket {
      position: absolute;
      inset: 0;
      z-index: 3;
      border-radius: 0 0 12px 12px;
      background: linear-gradient(160deg, ${c.envelopePaper}, ${Atelier.Themes.hexToRgba(c.bg, 0.92)});
      clip-path: polygon(0 0, 50% 56%, 100% 0, 100% 100%, 0 100%);
      border-bottom: 1px solid ${Atelier.Themes.hexToRgba(c.accent, 0.35)};
    }
    .envelope-flap {
      position: absolute;
      inset: 0;
      z-index: 4;
      transform-origin: top center;
      background: linear-gradient(180deg, ${c.envelopePaper}, ${Atelier.Themes.hexToRgba(c.envelopeLining, 0.25)});
      clip-path: polygon(0 0, 100% 0, 50% 59%);
      border-top: 2px solid ${Atelier.Themes.hexToRgba(c.accent, 0.5)};
      transition: transform 0.78s cubic-bezier(0.4, 0, 0.2, 1);
      backface-visibility: visible;
    }
    .wax-seal-btn {
      position: absolute;
      left: 50%;
      top: 56%;
      transform: translate(-50%, -50%);
      z-index: 6;
      width: 84px;
      height: 84px;
      border: none;
      background: transparent;
      padding: 0;
      cursor: grab;
      touch-action: none;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.25s ease, opacity 0.35s ease;
    }
    .wax-seal-btn:hover { transform: translate(-50%, -50%) scale(1.07); }
    .wax-seal-svg {
      width: 100%;
      height: 100%;
      filter: drop-shadow(0 8px 16px rgba(0, 0, 0, 0.45));
    }
    .wax-monogram {
      position: absolute;
      font-family: var(--font-display);
      font-size: 0.95rem;
      font-weight: 700;
      color: #fff3c4;
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.65);
      pointer-events: none;
    }
    .envelope-3d.is-unsealed .wax-seal-btn {
      transform: translate(-50%, -25%) scale(1.22);
      opacity: 0;
      pointer-events: none;
    }
    .envelope-3d.is-unsealed .envelope-flap {
      transform: rotateX(180deg);
      z-index: 1;
    }
    .envelope-3d.is-card-out .envelope-card-insert {
      transform: translateY(-44%) scale(1.04);
      z-index: 5;
    }

    /* 2. Royal Parchment Scroll */
    .parchment-wrap {
      width: 100%;
      max-width: 390px;
      display: flex;
      flex-direction: column;
      align-items: center;
      cursor: pointer;
    }
    .scroll-roller {
      position: relative;
      width: 106%;
      height: 24px;
      display: flex;
      align-items: center;
      z-index: 4;
      transition: transform 0.9s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .roller-rod {
      flex: 1;
      height: 16px;
      background: linear-gradient(180deg, #f3d78a, #9e7322 45%, #5c3e0f 90%);
      border-radius: 4px;
      box-shadow: 0 6px 14px rgba(0, 0, 0, 0.45);
    }
    .roller-cap {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: radial-gradient(circle at 30% 30%, #ffe69a, #a6781e);
      border: 1px solid rgba(255, 255, 255, 0.3);
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.4);
    }
    .parchment-body {
      width: 92%;
      background: ${c.parchmentColor};
      color: ${c.parchmentText};
      border-left: 3px solid ${Atelier.Themes.hexToRgba(c.accent, 0.55)};
      border-right: 3px solid ${Atelier.Themes.hexToRgba(c.accent, 0.55)};
      overflow: hidden;
      max-height: 175px;
      transition: max-height 0.75s cubic-bezier(0.22, 1, 0.36, 1);
      box-shadow: inset 0 12px 24px rgba(0, 0, 0, 0.14), 0 20px 50px rgba(0, 0, 0, 0.4);
      touch-action: none;
    }
    .parchment-wrap.is-unrolled .parchment-body {
      max-height: 360px;
    }
    .parchment-inner {
      padding: 2rem 1.5rem;
      text-align: center;
    }
    .parchment-crest {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 58px;
      height: 58px;
      border-radius: 50%;
      border: 1.5px solid ${c.accent};
      font-family: var(--font-display);
      font-weight: 700;
      margin-bottom: 0.75rem;
      color: ${c.accent};
    }
    .parchment-names {
      font-family: var(--font-display);
      font-size: 1.65rem;
      margin-bottom: 0.45rem;
    }
    .tassel {
      position: absolute;
      top: 20px;
      width: 10px;
      height: 46px;
      background: linear-gradient(180deg, #d4af37, #9e7322);
      border-radius: 0 0 6px 6px;
      animation: tasselSway 3.2s ease-in-out infinite;
      transform-origin: top center;
    }
    .tassel-left { left: 10px; }
    .tassel-right { right: 10px; animation-delay: 0.6s; }
    @keyframes tasselSway {
      0%, 100% { transform: rotate(-4deg); }
      50% { transform: rotate(4deg); }
    }

    /* 3. Velvet Curtain Reveal */
    .curtain-panel {
      position: absolute;
      top: 0;
      bottom: 0;
      width: 51%;
      background-color: ${c.curtainPrimary};
      background-image: repeating-linear-gradient(
        90deg,
        rgba(0, 0, 0, 0.34) 0px,
        rgba(255, 255, 255, 0.06) 28px,
        ${c.curtainSecondary} 56px
      );
      transition: transform 1.15s cubic-bezier(0.22, 1, 0.36, 1);
      box-shadow: 0 0 40px rgba(0, 0, 0, 0.6);
      z-index: 2;
    }
    .curtain-left { left: 0; }
    .curtain-right { right: 0; }
    .curtain-trim {
      position: absolute;
      top: 0;
      bottom: 0;
      width: 8px;
      background: linear-gradient(180deg, #f3dc93, #b58927, #f3dc93);
    }
    .right-trim { right: 0; }
    .left-trim { left: 0; }
    .curtain-center {
      position: relative;
      z-index: 4;
      text-align: center;
      transition: opacity 0.45s ease, transform 0.55s ease;
    }
    .curtain-medallion {
      background: ${Atelier.Themes.hexToRgba(c.bg, 0.88)};
      border: 1.5px solid ${c.accent};
      padding: 2rem 2.25rem;
      border-radius: 1.5rem;
      backdrop-filter: blur(10px);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
    }
    .curtain-monogram {
      font-family: var(--font-display);
      font-size: 2.2rem;
      color: var(--accent);
      margin: 0.4rem 0 0.25rem;
    }
    .curtain-names {
      font-family: var(--font-serif);
      font-size: 1.25rem;
      color: var(--text);
    }
    .entrance-curtain.is-parted .curtain-left { transform: translateX(-104%); }
    .entrance-curtain.is-parted .curtain-right { transform: translateX(104%); }
    .entrance-curtain.is-parted .curtain-center { opacity: 0; transform: scale(0.9); }

    /* 4. Royal Jharokha Palace Gates */
    .palace-stage {
      width: min(88vw, 340px);
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .palace-arch-crown { width: 100%; margin-bottom: -6px; z-index: 3; }
    .palace-portal {
      position: relative;
      width: 100%;
      height: 320px;
      perspective: 1400px;
      border: 2px solid ${c.accent};
      border-radius: 10px 10px 16px 16px;
      overflow: hidden;
      background: ${c.bgAlt};
      box-shadow: 0 28px 65px rgba(0, 0, 0, 0.55);
    }
    .palace-inner-glow {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 1.5rem;
      background: radial-gradient(circle at center, ${Atelier.Themes.hexToRgba(c.accent, 0.3)}, ${c.bg} 78%);
      opacity: 0.45;
      transition: opacity 0.6s ease, transform 0.8s ease;
    }
    .palace-door {
      position: absolute;
      top: 0;
      bottom: 0;
      width: 50%;
      background: linear-gradient(160deg, ${c.curtainPrimary}, ${c.curtainSecondary});
      border: 1px solid ${Atelier.Themes.hexToRgba(c.accent, 0.55)};
      padding: 14px;
      transition: transform 0.95s cubic-bezier(0.22, 1, 0.36, 1);
      z-index: 2;
      backface-visibility: hidden;
    }
    .palace-door-left { left: 0; transform-origin: left center; }
    .palace-door-right { right: 0; transform-origin: right center; }
    .palace-door-inlay {
      width: 100%;
      height: 100%;
      border: 1.5px solid ${Atelier.Themes.hexToRgba(c.accent, 0.6)};
      border-radius: 90px 90px 8px 8px;
      background-image: radial-gradient(circle at center, ${Atelier.Themes.hexToRgba(c.accent, 0.16)} 1px, transparent 1px);
      background-size: 14px 14px;
    }
    .palace-lock-btn {
      position: absolute;
      left: 50%;
      top: 52%;
      transform: translate(-50%, -50%);
      width: 78px;
      height: 78px;
      border-radius: 50%;
      border: 2px solid #FFF2BE;
      background: radial-gradient(circle at 32% 30%, #FCE79C, ${c.accent} 65%, #73500D);
      color: ${c.accentText};
      z-index: 4;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
      transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease;
    }
    .palace-lock-btn:hover { transform: translate(-50%, -50%) scale(1.08); }
    .palace-lock-monogram { font-family: var(--font-display); font-weight: 700; font-size: 0.95rem; }
    .entrance-palace-doors.is-doors-open .palace-door-left { transform: rotateY(-102deg); }
    .entrance-palace-doors.is-doors-open .palace-door-right { transform: rotateY(102deg); }
    .entrance-palace-doors.is-doors-open .palace-lock-btn { opacity: 0; transform: translate(-50%, -50%) scale(1.35) rotate(45deg); }
    .entrance-palace-doors.is-doors-open .palace-inner-glow { opacity: 1; transform: scale(1.06); }

    /* 5. Sacred Blooming Lotus */
    .lotus-stage {
      position: relative;
      width: 260px;
      height: 260px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .lotus-aura {
      position: absolute;
      width: 170px;
      height: 170px;
      border-radius: 50%;
      background: radial-gradient(circle, ${Atelier.Themes.hexToRgba(c.accent, 0.35)}, transparent 72%);
      transition: transform 0.9s ease, opacity 0.9s ease;
    }
    .lotus-petal {
      position: absolute;
      left: 50%;
      top: 50%;
      transform-origin: center center;
      transition: transform 0.92s cubic-bezier(0.22, 1, 0.36, 1) var(--delay, 0s), opacity 0.7s ease var(--delay, 0s);
      pointer-events: none;
    }
    .lotus-petal-outer {
      width: 58px;
      height: 88px;
      margin-left: -29px;
      margin-top: -72px;
      transform-origin: 29px 72px;
      transform: rotate(var(--ang)) translateY(-10px) scale(0.95);
    }
    .lotus-petal-inner {
      width: 48px;
      height: 74px;
      margin-left: -24px;
      margin-top: -58px;
      transform-origin: 24px 58px;
      transform: rotate(var(--ang)) translateY(-4px) scale(0.92);
    }
    .lotus-core-btn {
      position: relative;
      z-index: 4;
      width: 78px;
      height: 78px;
      border-radius: 50%;
      border: 2px solid #FFF2C2;
      background: radial-gradient(circle at 35% 30%, #FCE69C, ${c.accent} 70%);
      color: ${c.accentText};
      box-shadow: 0 0 28px ${Atelier.Themes.hexToRgba(c.accent, 0.45)};
      cursor: pointer;
      transition: transform 0.55s ease, opacity 0.45s ease;
    }
    .lotus-core-mono { font-family: var(--font-display); font-weight: 700; font-size: 0.95rem; }
    .entrance-lotus-bloom.is-bloomed .lotus-petal-outer {
      transform: rotate(var(--ang)) translateY(-88px) scale(1.22);
      opacity: 0;
    }
    .entrance-lotus-bloom.is-bloomed .lotus-petal-inner {
      transform: rotate(var(--ang)) translateY(-64px) scale(1.18);
      opacity: 0;
    }
    .entrance-lotus-bloom.is-bloomed .lotus-core-btn { transform: scale(1.4); opacity: 0; }
    .entrance-lotus-bloom.is-bloomed .lotus-aura { transform: scale(3.4); opacity: 0; }

    /* 6. Light the Sacred Diya */
    .entrance-diya-spark { overflow: hidden; }
    .diya-aura-bloom {
      position: absolute;
      width: 240px;
      height: 240px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(255, 214, 110, 0.42), rgba(232, 110, 12, 0.16) 45%, transparent 72%);
      pointer-events: none;
      transition: transform 0.95s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.95s ease;
    }
    .diya-stage {
      position: relative;
      z-index: 3;
      display: flex;
      flex-direction: column;
      align-items: center;
      cursor: pointer;
    }
    .diya-flame-wrap {
      margin-bottom: -14px;
      transform-origin: bottom center;
      animation: diyaFlicker 1.9s ease-in-out infinite;
      transition: transform 0.85s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.85s ease;
    }
    .diya-flame-svg { width: 52px; height: 76px; filter: drop-shadow(0 0 18px rgba(255, 200, 64, 0.75)); }
    .diya-lamp-svg { width: 210px; height: auto; filter: drop-shadow(0 18px 34px rgba(0, 0, 0, 0.45)); transition: transform 0.7s ease, opacity 0.7s ease; }
    @keyframes diyaFlicker {
      0%, 100% { transform: scale(1) rotate(-1.5deg); }
      50% { transform: scale(1.07, 1.12) rotate(1.5deg); }
    }
    .entrance-diya-spark.is-lit .diya-flame-wrap { transform: scale(2.8) translateY(-14px); opacity: 0; }
    .entrance-diya-spark.is-lit .diya-aura-bloom { transform: scale(8); opacity: 0.95; }
    .entrance-diya-spark.is-lit .diya-lamp-svg { transform: translateY(18px) scale(0.92); opacity: 0; }

    /* 7. Floral Toran Veil Parting */
    .entrance-petal-veil { overflow: hidden; }
    .petal-veil-panel {
      position: absolute;
      top: 0;
      bottom: 0;
      width: 52%;
      background: ${Atelier.Themes.hexToRgba(c.curtainPrimary, 0.92)};
      backdrop-filter: blur(6px);
      transition: transform 0.95s cubic-bezier(0.22, 1, 0.36, 1);
      z-index: 2;
      overflow: hidden;
    }
    .petal-curtain-left { left: 0; border-right: 2px solid ${Atelier.Themes.hexToRgba(c.accent, 0.45)}; }
    .petal-curtain-right { right: 0; border-left: 2px solid ${Atelier.Themes.hexToRgba(c.accent, 0.45)}; }
    .toran-strand {
      position: absolute;
      top: -10px;
      bottom: 0;
      width: 26px;
      display: flex;
      flex-direction: column;
      justify-content: space-around;
      align-items: center;
      border-left: 1.5px dashed ${Atelier.Themes.hexToRgba(c.accent, 0.5)};
    }
    .toran-bloom {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
    }
    .toran-bloom.gold { background: radial-gradient(circle, #FFD866, #E58E1A); }
    .toran-bloom.rose { background: radial-gradient(circle, #FF94B2, #C92A5B); }
    .toran-bloom.ivory { background: radial-gradient(circle, #FFFFFF, #EAE2CF); }
    .petal-veil-center { position: relative; z-index: 4; text-align: center; transition: opacity 0.45s ease, transform 0.55s ease; }
    .entrance-petal-veil.is-veiled-open .petal-curtain-left { transform: translateX(-106%) rotate(-3deg); }
    .entrance-petal-veil.is-veiled-open .petal-curtain-right { transform: translateX(106%) rotate(3deg); }
    .entrance-petal-veil.is-veiled-open .petal-veil-center { opacity: 0; transform: scale(1.06); }

    /* 8. Starlight Constellation Lock */
    .entrance-celestial-arch {
      background: radial-gradient(circle at center, ${c.curtainPrimary}, #050814 78%);
    }
    .celestial-stage {
      position: relative;
      width: min(76vw, 260px);
      height: min(76vw, 260px);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .celestial-ring {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      transition: transform 0.95s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.75s ease;
    }
    .celestial-ring.ring-outer { transform: rotate(-28deg); }
    .celestial-ring.ring-mid { transform: rotate(34deg); }
    .celestial-ring.ring-inner { transform: rotate(-16deg); }
    .celestial-core {
      position: relative;
      z-index: 3;
      width: 144px;
      height: 144px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 0.75rem;
      border-radius: 50%;
      background: rgba(8, 12, 26, 0.78);
      border: 1px solid ${Atelier.Themes.hexToRgba(c.accent, 0.45)};
      transition: transform 0.6s ease, opacity 0.5s ease;
    }
    .entrance-celestial-arch.is-aligned .ring-outer { transform: rotate(180deg) scale(1.3); opacity: 0; }
    .entrance-celestial-arch.is-aligned .ring-mid { transform: rotate(-180deg) scale(1.35); opacity: 0; }
    .entrance-celestial-arch.is-aligned .ring-inner { transform: rotate(220deg) scale(1.5); opacity: 0; }
    .entrance-celestial-arch.is-aligned .celestial-core { transform: scale(1.25); opacity: 0; }

    /* 9. Royal Mandala Iris Aperture */
    .mandala-iris-stage {
      position: relative;
      width: min(76vw, 268px);
      height: min(76vw, 268px);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .mandala-ring-outer, .mandala-ring-inner {
      position: absolute;
      transition: transform 0.95s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.75s ease;
    }
    .mandala-ring-outer { inset: 0; width: 100%; height: 100%; }
    .mandala-ring-inner { width: 74%; height: 74%; }
    .mandala-gem-btn {
      position: relative;
      z-index: 3;
      width: 72px;
      height: 72px;
      border-radius: 50%;
      border: 2px solid ${c.accent};
      background: ${c.bg};
      color: ${c.accent};
      font-family: var(--font-display);
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 24px ${Atelier.Themes.hexToRgba(c.accent, 0.35)};
      transition: transform 0.6s ease, opacity 0.5s ease;
    }
    .entrance-kaleidoscope-mandala.is-mandala-open .mandala-ring-outer { transform: rotate(135deg) scale(1.65); opacity: 0; }
    .entrance-kaleidoscope-mandala.is-mandala-open .mandala-ring-inner { transform: rotate(-165deg) scale(1.45); opacity: 0; }
    .entrance-kaleidoscope-mandala.is-mandala-open .mandala-gem-btn { transform: scale(0.75); opacity: 0; }

    /* 10. Champagne Cork & Effervescence */
    .champagne-stage {
      position: relative;
      width: 260px;
      height: 220px;
      cursor: pointer;
    }
    .champagne-svg { width: 100%; height: 100%; overflow: visible; }
    .champagne-cork, .flute-left, .flute-right {
      transform-origin: center center;
      transition: transform 0.8s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.55s ease;
    }
    .champagne-fizz {
      position: absolute;
      left: 50%;
      top: 46px;
      width: 140px;
      height: 90px;
      transform: translateX(-50%);
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.4s ease, transform 0.9s ease;
    }
    .champagne-fizz span {
      position: absolute;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: radial-gradient(circle, #FFF9DA, ${c.accent});
    }
    .champagne-fizz span:nth-child(1) { left: 18%; top: 45%; }
    .champagne-fizz span:nth-child(2) { left: 38%; top: 18%; width: 14px; height: 14px; }
    .champagne-fizz span:nth-child(3) { left: 52%; top: 38%; }
    .champagne-fizz span:nth-child(4) { left: 66%; top: 14%; width: 12px; height: 12px; }
    .champagne-fizz span:nth-child(5) { left: 82%; top: 42%; }
    .champagne-fizz span:nth-child(6) { left: 48%; top: 5%; width: 9px; height: 9px; }
    .entrance-champagne-toast.is-toasted .champagne-cork { transform: translateY(-165px) rotate(-22deg) scale(1.1); opacity: 0; }
    .entrance-champagne-toast.is-toasted .flute-left { transform: rotate(12deg) translate(10px, -4px); }
    .entrance-champagne-toast.is-toasted .flute-right { transform: rotate(-12deg) translate(-10px, -4px); }
    .entrance-champagne-toast.is-toasted .champagne-fizz { opacity: 1; transform: translateX(-50%) translateY(-85px) scale(1.3); }

    /* 11. Origami Sealed Letter Fold */
    .origami-letter {
      position: relative;
      width: min(86vw, 340px);
      aspect-ratio: 1.32 / 1;
      background: ${c.parchmentColor};
      border: 1.5px solid ${c.accent};
      border-radius: 8px;
      perspective: 1200px;
      transform-style: preserve-3d;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
      cursor: pointer;
    }
    .ori-base-content {
      position: absolute;
      inset: 14px;
      border: 1px dashed ${Atelier.Themes.hexToRgba(c.accent, 0.45)};
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 1rem;
    }
    .ori-flap {
      position: absolute;
      inset: 0;
      background: ${c.parchmentColor};
      border: 1px solid ${Atelier.Themes.hexToRgba(c.accent, 0.35)};
      transition: transform 0.85s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.6s ease;
    }
    .ori-flap-left { clip-path: polygon(0 0, 53% 50%, 0 100%); transform-origin: left center; filter: brightness(0.95); }
    .ori-flap-right { clip-path: polygon(100% 0, 100% 100%, 47% 50%); transform-origin: right center; filter: brightness(0.92); }
    .ori-flap-bottom { clip-path: polygon(0 100%, 50% 44%, 100% 100%); transform-origin: bottom center; filter: brightness(0.97); }
    .ori-flap-top { clip-path: polygon(0 0, 100% 0, 50% 58%); transform-origin: top center; z-index: 3; }
    .ori-seal-knot {
      position: absolute;
      left: 50%;
      top: 54%;
      transform: translate(-50%, -50%) rotate(45deg);
      width: 52px;
      height: 52px;
      background: ${c.accent};
      color: ${c.accentText};
      z-index: 4;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.25);
      transition: transform 0.45s ease, opacity 0.4s ease;
    }
    .ori-seal-knot span { transform: rotate(-45deg); font-family: var(--font-display); font-size: 0.78rem; font-weight: 700; }
    .entrance-origami-heart.is-unfolded .ori-seal-knot { opacity: 0; transform: translate(-50%, -50%) rotate(45deg) scale(1.4); }
    .entrance-origami-heart.is-unfolded .ori-flap-top { transform: rotateX(165deg); opacity: 0.2; }
    .entrance-origami-heart.is-unfolded .ori-flap-left { transform: rotateY(-160deg); opacity: 0.2; }
    .entrance-origami-heart.is-unfolded .ori-flap-right { transform: rotateY(160deg); opacity: 0.2; }
    .entrance-origami-heart.is-unfolded .ori-flap-bottom { transform: rotateX(-150deg); opacity: 0.2; }

    /* 12. Gala Spotlight Reveal */
    .entrance-spotlight-sweep {
      background: radial-gradient(circle at center, ${c.curtainPrimary}, #060812 80%);
      overflow: hidden;
    }
    .spot-beam {
      position: absolute;
      top: -20%;
      width: 340px;
      height: 150%;
      background: linear-gradient(180deg, ${Atelier.Themes.hexToRgba(c.accent, 0.36)}, transparent 75%);
      clip-path: polygon(44% 0, 56% 0, 100% 100%, 0 100%);
      transition: transform 0.9s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.8s ease;
      pointer-events: none;
    }
    .spot-beam-left { left: 10%; transform: rotate(-24deg); transform-origin: top center; }
    .spot-beam-right { right: 10%; transform: rotate(24deg); transform-origin: top center; }
    .spot-marquee {
      position: relative;
      z-index: 4;
      text-align: center;
      padding: 2.2rem 2.4rem;
      border-radius: 1.5rem;
      background: rgba(10, 12, 22, 0.72);
      border: 1.5px solid ${Atelier.Themes.hexToRgba(c.accent, 0.65)};
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
      transition: transform 0.7s ease, opacity 0.6s ease;
    }
    .entrance-spotlight-sweep.is-spotlight-open .spot-beam-left { transform: rotate(0deg) scale(2.8); opacity: 0.95; }
    .entrance-spotlight-sweep.is-spotlight-open .spot-beam-right { transform: rotate(0deg) scale(2.8); opacity: 0.95; }
    .entrance-spotlight-sweep.is-spotlight-open .spot-marquee { transform: scale(1.08); opacity: 0; }

    /* 13. Silk Satin Ribbon Untie */
    .entrance-ribbon-untie { overflow: hidden; }
    .ribbon-band-h, .ribbon-band-v {
      position: absolute;
      background: linear-gradient(90deg, ${c.curtainSecondary}, ${c.accent}, ${c.curtainSecondary});
      box-shadow: 0 0 26px rgba(0, 0, 0, 0.35);
      transition: transform 0.9s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.65s ease;
      z-index: 2;
      pointer-events: none;
    }
    .ribbon-band-h { left: 0; right: 0; top: 50%; height: 28px; margin-top: -14px; }
    .ribbon-band-v { top: 0; bottom: 0; left: 50%; width: 28px; margin-left: -14px; background: linear-gradient(180deg, ${c.curtainSecondary}, ${c.accent}, ${c.curtainSecondary}); }
    .ribbon-center-card { position: relative; z-index: 4; text-align: center; }
    .ribbon-bow {
      background: transparent;
      border: none;
      cursor: pointer;
      padding: 0;
      transition: transform 0.75s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.55s ease;
    }
    .ribbon-bow:hover { transform: scale(1.06); }
    .entrance-ribbon-untie.is-untied .ribbon-band-h { transform: translateX(105%); opacity: 0; }
    .entrance-ribbon-untie.is-untied .ribbon-band-v { transform: translateY(-105%); opacity: 0; }
    .entrance-ribbon-untie.is-untied .ribbon-bow { transform: scale(1.35) rotate(12deg); opacity: 0; }
    .entrance-ribbon-untie.is-untied .curtain-medallion { transform: scale(0.92); opacity: 0; transition: all 0.5s ease; }

    /* ================= HERO ================= */
    .hero-portrait-frame {
      position: relative;
      width: 240px;
      height: 290px;
      margin: 0 auto;
      border-radius: 120px 120px 24px 24px;
      padding: 8px;
      border: 1.5px solid var(--accent);
      background: var(--surface);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.28);
    }
    .hero-portrait-frame img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: 112px 112px 18px 18px;
      display: block;
    }

    /* ================= COUNTDOWN ================= */
    .countdown-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(64px, 110px));
      justify-content: center;
      gap: 0.85rem;
    }
    .countdown-unit {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.5rem;
    }
    .countdown-label {
      font-size: 0.7rem;
      text-transform: uppercase;
      letter-spacing: 0.22em;
      color: var(--text-muted);
      font-weight: 600;
    }
    .flip-clock-card {
      position: relative;
      width: 100%;
      height: 82px;
      border-radius: 12px;
      background: var(--surface);
      border: 1px solid var(--surface-border);
      perspective: 600px;
      overflow: hidden;
      box-shadow: 0 14px 28px rgba(0, 0, 0, 0.22);
    }
    .flip-half {
      position: absolute;
      left: 0;
      right: 0;
      height: 50%;
      overflow: hidden;
      display: flex;
      justify-content: center;
      font-family: var(--font-display);
      font-size: clamp(1.65rem, 4vw, 2.35rem);
      font-weight: 700;
      color: var(--accent);
    }
    .flip-top { top: 0; align-items: flex-end; background: var(--surface); }
    .flip-top span { transform: translateY(50%); }
    .flip-bottom { bottom: 0; align-items: flex-start; background: ${Atelier.Themes.hexToRgba(c.bgAlt, 0.92)}; }
    .flip-bottom span { transform: translateY(-50%); }
    .flip-hinge {
      position: absolute;
      left: 0;
      right: 0;
      top: 50%;
      height: 1.5px;
      background: ${Atelier.Themes.hexToRgba(c.bg, 0.75)};
      z-index: 4;
    }
    .flip-clock-card.tick {
      animation: flipPulse 0.45s cubic-bezier(0.22, 1, 0.36, 1);
    }
    @keyframes flipPulse {
      0% { transform: rotateX(0deg); }
      45% { transform: rotateX(-22deg) scale(1.03); }
      100% { transform: rotateX(0deg); }
    }

    .odometer-box {
      width: 100%;
      height: 82px;
      border-radius: 12px;
      background: var(--surface);
      border: 1px solid var(--surface-border);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      box-shadow: 0 14px 28px rgba(0, 0, 0, 0.22);
    }
    .odo-col {
      height: 44px;
      width: 28px;
      overflow: hidden;
      position: relative;
    }
    .odo-strip {
      display: flex;
      flex-direction: column;
      transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
      will-change: transform;
    }
    .odo-strip span {
      height: 44px;
      line-height: 44px;
      text-align: center;
      font-family: var(--font-display);
      font-size: 2rem;
      font-weight: 700;
      color: var(--accent);
    }

    /* ================= SCRATCH CARD ================= */
    .scratch-card-frame {
      background: var(--surface);
      border: 1.5px solid var(--accent);
      border-radius: 1.25rem;
      padding: 1rem;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
    }
    .scratch-stage {
      position: relative;
      width: 100%;
      min-height: 210px;
      padding: 1.25rem 1rem 1.75rem;
      border-radius: 0.9rem;
      overflow: hidden;
      border: 1px dashed var(--surface-border);
      background: ${Atelier.Themes.hexToRgba(c.bg, 0.72)};
      display: flex;
      align-items: center;
      justify-content: center;
      user-select: none;
    }
    .scratch-secret-content {
      padding: 0.5rem 0.75rem;
      text-align: center;
      z-index: 1;
      width: 100%;
    }
    .scratch-edit-preview-note {
      position: absolute;
      bottom: 6px;
      left: 0;
      right: 0;
      text-align: center;
      font-size: 10px;
      opacity: 0.6;
      pointer-events: none;
      z-index: 3;
    }
    .scratch-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: 2;
      cursor: crosshair;
      touch-action: none;
      transition: opacity 0.6s ease;
    }
    .scratch-canvas.is-revealed {
      opacity: 0;
      pointer-events: none;
    }

    /* ================= TIMELINE & SWATCHES ================= */
    .timeline-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
      gap: 1.35rem;
    }
    .event-pill {
      display: inline-block;
      padding: 0.25rem 0.75rem;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      background: var(--accent-soft);
      color: var(--accent);
    }
    .swatch-btn {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      border: 2px solid rgba(255, 255, 255, 0.55);
      cursor: pointer;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
    }
    .swatch-btn:hover { transform: scale(1.16); }
    .swatch-btn.is-selected {
      transform: scale(1.18);
      box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--accent);
    }

    /* ================= ITINERARY DESIGNS ================= */
    .itin-scroll-shell {
      display: flex;
      flex-direction: column;
      gap: 0.9rem;
    }
    .itin-scroll-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      flex-wrap: wrap;
    }
    .itin-nav-btn {
      width: 38px;
      height: 38px;
      border-radius: 999px;
      border: 1px solid var(--surface-border);
      background: var(--surface);
      color: var(--accent);
      font-size: 1.35rem;
      line-height: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: transform 0.2s ease, border-color 0.2s ease, background 0.2s ease;
    }
    .itin-nav-btn:hover {
      transform: translateY(-1px);
      border-color: var(--accent);
      background: var(--accent-soft);
    }
    .itin-scroll-track {
      display: flex;
      gap: 1.25rem;
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      scroll-behavior: smooth;
      padding: 0.35rem 0.25rem 1rem;
      scrollbar-width: thin;
      scrollbar-color: var(--accent) transparent;
    }
    .itin-scroll-track::-webkit-scrollbar { height: 7px; }
    .itin-scroll-track::-webkit-scrollbar-thumb {
      background: var(--accent-soft);
      border: 1px solid var(--accent);
      border-radius: 999px;
    }
    .itin-scroll-card {
      flex: 0 0 min(84vw, 370px);
      scroll-snap-align: center;
    }
    .itin-balloon-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      margin-bottom: 1.4rem;
      padding: 0.75rem 1.1rem;
      border-radius: 1rem;
      background: var(--surface);
      border: 1px solid var(--surface-border);
    }
    .itin-balloon-wrap {
      display: flex;
      flex-direction: column;
    }
    .itin-balloon-cluster {
      display: flex;
      justify-content: center;
      align-items: flex-end;
      gap: 0.75rem;
      margin-bottom: -0.5rem;
      min-height: 76px;
      z-index: 2;
      pointer-events: auto;
    }
    .itin-balloon-btn {
      width: 44px;
      height: 74px;
      background: transparent;
      border: none;
      padding: 0;
      cursor: pointer;
      color: var(--accent);
      transform-origin: center bottom;
      animation: itinBalloonFloat 3.4s ease-in-out var(--b-delay, 0s) infinite;
      transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.28s ease;
    }
    .itin-balloon-btn:hover:not(.is-popped) {
      transform: translateY(-6px) scale(1.1);
    }
    .itin-balloon-svg {
      width: 100%;
      height: 100%;
      display: block;
      filter: drop-shadow(0 8px 14px rgba(0, 0, 0, 0.28));
    }
    .itin-balloon-btn.is-popped {
      animation: itinBalloonPop 0.34s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      pointer-events: none;
    }
    @keyframes itinBalloonFloat {
      0%, 100% { transform: translateY(0) rotate(var(--b-tilt, 0deg)); }
      50% { transform: translateY(-9px) rotate(calc(var(--b-tilt, 0deg) * -0.5)); }
    }
    @keyframes itinBalloonPop {
      0% { transform: scale(1); opacity: 1; }
      45% { transform: scale(1.42); opacity: 0.85; }
      100% { transform: scale(0); opacity: 0; }
    }
    .itin-vtimeline {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 2rem;
      padding: 0.5rem 0;
    }
    .itin-vtimeline::before {
      content: "";
      position: absolute;
      top: 0;
      bottom: 0;
      left: 18px;
      width: 2px;
      background: linear-gradient(180deg, transparent, var(--accent) 12%, var(--accent) 88%, transparent);
      opacity: 0.65;
    }
    .itin-vtl-row {
      position: relative;
      padding-left: 46px;
    }
    .itin-vtl-node {
      position: absolute;
      left: 18px;
      top: 1.65rem;
      width: 20px;
      height: 20px;
      transform: translateX(-50%);
      border-radius: 50%;
      background: var(--bg);
      border: 2px solid var(--accent);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 0 5px var(--accent-soft);
      z-index: 2;
    }
    .itin-vtl-node span {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--accent);
      display: block;
    }
    @media (min-width: 768px) {
      .itin-vtimeline::before { left: 50%; }
      .itin-vtl-row { padding-left: 0; }
      .itin-vtl-node { left: 50%; }
      .itin-vtl-card { width: calc(50% - 2.25rem); }
      .itin-vtl-row.is-right .itin-vtl-card { margin-left: auto; }
    }
    .itin-flip-card {
      perspective: 1200px;
    }
    .itin-flip-inner {
      display: grid;
      transform-style: preserve-3d;
      transition: transform 0.7s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .itin-flip-card.is-flipped .itin-flip-inner {
      transform: rotateY(180deg);
    }
    .itin-flip-face {
      grid-area: 1 / 1;
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .itin-flip-front {
      pointer-events: auto;
    }
    .itin-flip-back {
      transform: rotateY(180deg);
      pointer-events: none;
    }
    .itin-flip-card.is-flipped .itin-flip-front {
      pointer-events: none;
    }
    .itin-flip-card.is-flipped .itin-flip-back {
      pointer-events: auto;
    }

    /* ================= STORY & GALLERY ================= */
    .story-year-badge {
      display: inline-block;
      font-family: var(--font-display);
      font-size: 0.85rem;
      font-weight: 700;
      padding: 0.25rem 0.75rem;
      border-radius: 999px;
      border: 1px solid var(--accent);
      color: var(--accent);
    }
    .polaroid-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 1.75rem;
    }
    .polaroid-card {
      position: relative;
      background: #fcfaf5;
      color: #2b2320;
      padding: 0.85rem 0.85rem 1.25rem;
      border-radius: 6px;
      box-shadow: 0 18px 40px rgba(0, 0, 0, 0.3);
      transform-style: preserve-3d;
      transition: transform 0.22s ease-out;
      will-change: transform;
      overflow: hidden;
    }
    .polaroid-card.rot-left { transform: rotate(-1.5deg); }
    .polaroid-card.rot-right { transform: rotate(1.5deg); }
    .polaroid-glare {
      position: absolute;
      inset: 0;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.25s ease;
      background: radial-gradient(circle at var(--gx, 50%) var(--gy, 50%), rgba(255, 255, 255, 0.45), transparent 60%);
      z-index: 3;
    }
    .polaroid-card:hover .polaroid-glare { opacity: 1; }
    .polaroid-photo-box {
      width: 100%;
      aspect-ratio: 4 / 3;
      overflow: hidden;
      background: #1a1817;
      border-radius: 2px;
    }
    .polaroid-photo-box img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .polaroid-caption-bar {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin-top: 0.85rem;
      gap: 0.5rem;
    }
    .polaroid-title { font-family: var(--font-serif); font-weight: 600; font-size: 1rem; }
    .polaroid-date { font-size: 0.72rem; opacity: 0.65; }

    .carousel-shell { position: relative; }
    .carousel-viewport { overflow: hidden; border-radius: 1.25rem; touch-action: pan-y; }
    .carousel-track {
      display: flex;
      transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1);
      will-change: transform;
    }
    .carousel-slide { min-width: 100%; padding: 0.25rem; }
    .carousel-img-wrap { width: 100%; aspect-ratio: 16 / 10; overflow: hidden; border-radius: 0.85rem; }
    .carousel-img-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .carousel-nav {
      position: absolute;
      top: 44%;
      transform: translateY(-50%);
      width: 40px;
      height: 40px;
      border-radius: 50%;
      border: 1px solid var(--surface-border);
      background: ${Atelier.Themes.hexToRgba(c.bg, 0.85)};
      color: var(--accent);
      font-size: 1.5rem;
      line-height: 1;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 4;
    }
    .carousel-nav.prev { left: 12px; }
    .carousel-nav.next { right: 12px; }
    .carousel-dots { display: flex; justify-content: center; gap: 0.5rem; margin-top: 1rem; }
    .carousel-dot {
      width: 8px;
      height: 8px;
      border-radius: 999px;
      border: none;
      background: var(--surface-border);
      cursor: pointer;
      transition: all 0.25s ease;
    }
    .carousel-dot.active { width: 22px; background: var(--accent); }

    /* ================= RSVP ================= */
    .rsvp-label {
      display: block;
      font-size: 0.78rem;
      font-weight: 600;
      margin-bottom: 0.35rem;
      color: var(--text-muted);
    }
    .rsvp-input {
      width: 100%;
      padding: 0.7rem 0.9rem;
      border-radius: 0.75rem;
      border: 1px solid var(--surface-border);
      background: ${Atelier.Themes.hexToRgba(c.bg, 0.6)};
      color: var(--text);
      font-family: inherit;
      font-size: 0.9rem;
      outline: none;
    }
    .rsvp-input:focus { border-color: var(--accent); }
    .rsvp-event-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0.4rem 0.75rem;
      border-radius: 999px;
      border: 1px solid var(--surface-border);
      background: var(--accent-soft);
      font-size: 0.78rem;
      cursor: pointer;
    }
    .rsvp-event-chip input { accent-color: var(--accent); }
    .wish-card {
      background: var(--surface);
      border: 1px solid var(--surface-border);
      border-radius: 1rem;
      padding: 1.15rem;
    }

    /* ================= DB DESIGN CSS (entrance / itinerary / template overrides) ================= */
    ${(() => {
      const colorTokens = buildThemeColorTokens(c);
      const entRow = findEntranceRecord(state);
      const itinRow = findItineraryRecord(state);
      const tplRow  = findTemplateRecord(state);
      const parts = [];
      if (entRow  && entRow.cssCode)  parts.push(safeStyleEmbed(applyTokens(entRow.cssCode,  {}, colorTokens)));
      if (itinRow && itinRow.cssCode) parts.push(safeStyleEmbed(applyTokens(itinRow.cssCode, {}, colorTokens)));
      if (tplRow  && tplRow.cssCode)  parts.push(safeStyleEmbed(applyTokens(tplRow.cssCode,  {}, colorTokens)));
      return parts.join('\n');
    })()}
  </style>
</head>
<body class="${startOpened ? '' : 'entrance-locked'}">
  <canvas id="ambient-canvas" aria-hidden="true"></canvas>

  <div class="corner-ornament corner-tl" aria-hidden="true">${decor.cornerSvg}</div>
  <div class="corner-ornament corner-tr" aria-hidden="true">${decor.cornerSvg}</div>
  <div class="corner-ornament corner-bl" aria-hidden="true">${decor.cornerSvg}</div>
  <div class="corner-ornament corner-br" aria-hidden="true">${decor.cornerSvg}</div>

  ${startOpened ? '' : renderEntranceMarkup(state, theme)}

  <main id="invitation-main" class="relative z-10">
    ${renderAllSections(state, theme, decor, editMode)}
    ${renderAddSectionBar(state, editMode)}

    <footer class="py-10 text-center text-xs opacity-75 relative z-10 border-t" style="border-color:var(--surface-border)">
      <div class="mb-2" style="font-family:var(--font-display); font-size:1.1rem; color:var(--accent)">${esc(coupleNames)}</div>
      <p>${esc((Atelier.State.getWebConfig && Atelier.State.getWebConfig().exportFooterText) || 'Made with love')} • ${esc(state.couple.hashtag || state.wedding.displayDate)}</p>
    </footer>
  </main>

  <script id="wedding-config" type="application/json">${safeJsonEmbed(runtimeConfig)}</script>
  <script>
    (function () {
      'use strict';
      var cfgEl = document.getElementById('wedding-config');
      var CFG = cfgEl ? JSON.parse(cfgEl.textContent) : {};

      ${Atelier.Music.getEmbeddedMusicRuntime()}
      var musicCtrl = createMusicController(CFG.music);

      function fireCelebration(originX, originY, countOverride) {
        var count = countOverride || (CFG.intensity && CFG.intensity.confettiCount) || 85;
        var ox = typeof originX === 'number' ? originX : 0.5;
        var oy = typeof originY === 'number' ? originY : 0.55;
        if (typeof window.confetti === 'function') {
          try {
            window.confetti({
              particleCount: count,
              spread: 75,
              origin: { x: ox, y: oy },
              colors: [CFG.accentColor || '#D4AF37', '#FFF5D6', '#E5989B', '#FFFFFF']
            });
            return;
          } catch (_) {}
        }
        var cv = document.getElementById('ambient-canvas');
        if (!cv) return;
        var ctx = cv.getContext('2d');
        var burst = [];
        for (var i = 0; i < Math.min(count, 60); i++) {
          var ang = Math.random() * Math.PI * 2;
          var spd = 2 + Math.random() * 6;
          burst.push({
            x: cv.width * ox,
            y: cv.height * oy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 3,
            life: 1,
            size: 3 + Math.random() * 4
          });
        }
        function stepBurst() {
          var alive = false;
          for (var j = 0; j < burst.length; j++) {
            var p = burst[j];
            if (p.life <= 0) continue;
            alive = true;
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.16;
            p.life -= 0.022;
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = CFG.accentColor || '#D4AF37';
            ctx.fillRect(p.x, p.y, p.size, p.size * 0.6);
            ctx.restore();
          }
          if (alive) requestAnimationFrame(stepBurst);
        }
        requestAnimationFrame(stepBurst);
      }

      /* ================= AMBIENT PARTICLE SYSTEM ================= */
      (function initParticles() {
        var fx = CFG.effects || {};
        if (!fx.enableParticles) return;
        var canvas = document.getElementById('ambient-canvas');
        if (!canvas) return;
        var ctx = canvas.getContext('2d');
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var W = 0;
        var H = 0;

        function resize() {
          W = window.innerWidth;
          H = window.innerHeight;
          canvas.width = W * dpr;
          canvas.height = H * dpr;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        resize();
        window.addEventListener('resize', resize);

        var count = (CFG.intensity && CFG.intensity.particleCount) || 32;
        var speedMult = (CFG.intensity && CFG.intensity.speedMult) || 1;
        var type = fx.particleType || 'sparkles';
        var particles = [];

        for (var i = 0; i < count; i++) {
          particles.push({
            x: Math.random() * W,
            y: Math.random() * H,
            r: 2 + Math.random() * 4.5,
            vx: (Math.random() - 0.5) * 0.7 * speedMult,
            vy: (type === 'fireflies' ? (Math.random() - 0.5) * 0.6 : 0.45 + Math.random() * 0.95) * speedMult,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 0.03,
            phase: Math.random() * Math.PI * 2
          });
        }

        function tick() {
          if (document.hidden) {
            requestAnimationFrame(tick);
            return;
          }
          ctx.clearRect(0, 0, W, H);
          var t = Date.now() * 0.0015;
          for (var i = 0; i < particles.length; i++) {
            var p = particles[i];
            p.x += p.vx + Math.sin(t + p.phase) * 0.35;
            p.y += p.vy;
            p.rot += p.vRot;
            if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; }
            if (p.y < -20) { p.y = H + 20; }
            if (p.x > W + 20) p.x = -20;
            if (p.x < -20) p.x = W + 20;

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);

            if (type === 'petals') {
              ctx.globalAlpha = 0.55;
              ctx.fillStyle = i % 2 === 0 ? '#E8A2AD' : (CFG.accentColor || '#D4AF37');
              ctx.beginPath();
              ctx.ellipse(0, 0, p.r * 1.5, p.r * 0.85, 0, 0, Math.PI * 2);
              ctx.fill();
            } else if (type === 'fireflies') {
              var alpha = 0.35 + 0.55 * Math.abs(Math.sin(t * 1.5 + p.phase));
              ctx.globalAlpha = alpha;
              var grad = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r * 3);
              grad.addColorStop(0, CFG.accentColor || '#FFE599');
              grad.addColorStop(1, 'transparent');
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.arc(0, 0, p.r * 3, 0, Math.PI * 2);
              ctx.fill();
            } else if (type === 'snow') {
              ctx.globalAlpha = 0.55;
              ctx.fillStyle = CFG.isDark ? '#FFFFFF' : '#E8B8C0';
              ctx.beginPath();
              ctx.arc(0, 0, p.r * 0.75, 0, Math.PI * 2);
              ctx.fill();
            } else {
              var tw = 0.3 + 0.7 * Math.abs(Math.sin(t * 2 + p.phase));
              ctx.globalAlpha = tw;
              ctx.fillStyle = CFG.accentColor || '#D4AF37';
              ctx.beginPath();
              var s = p.r * 1.25;
              ctx.moveTo(0, -s);
              ctx.lineTo(s * 0.28, -s * 0.28);
              ctx.lineTo(s, 0);
              ctx.lineTo(s * 0.28, s * 0.28);
              ctx.lineTo(0, s);
              ctx.lineTo(-s * 0.28, s * 0.28);
              ctx.lineTo(-s, 0);
              ctx.lineTo(-s * 0.28, -s * 0.28);
              ctx.closePath();
              ctx.fill();
            }
            ctx.restore();
          }
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      })();

      /* ================= SCROLL & GSAP ANIMATIONS ================= */
      function initScrollAnimations() {
        var fx = CFG.effects || {};
        if (!fx.enableParallax || CFG.editMode) return;
        if (typeof window.gsap === 'undefined') return;
        try {
          if (typeof window.ScrollTrigger !== 'undefined') {
            window.gsap.registerPlugin(window.ScrollTrigger);
          }
          var dist = (CFG.intensity && CFG.intensity.scrollDistance) || 36;
          var dur = 0.75 * ((CFG.intensity && CFG.intensity.durationMult) || 1);
          var items = document.querySelectorAll('.reveal-item');
          items.forEach(function (el) {
            if (el.dataset.animated) return;
            el.dataset.animated = '1';
            window.gsap.from(el, {
              y: dist,
              opacity: 0,
              duration: dur,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: el,
                start: 'top 90%',
                once: true
              }
            });
          });
          var motif = document.querySelector('.parallax-motif');
          if (motif && typeof window.ScrollTrigger !== 'undefined') {
            window.gsap.to(motif, {
              yPercent: 18,
              ease: 'none',
              scrollTrigger: {
                trigger: '#section-hero',
                start: 'top top',
                end: 'bottom top',
                scrub: true
              }
            });
          }
        } catch (_) {}
      }

      /* ================= ENTRANCE HANDLER ================= */
      (function initEntrance() {
        var overlay = document.getElementById('entrance-overlay');
        if (!overlay) {
          initScrollAnimations();
          return;
        }
        var triggerBtn = document.getElementById('entrance-trigger-btn');
        var opened = false;

        function completeOpen() {
          if (opened) return;
          opened = true;
          document.body.classList.remove('entrance-locked');
          if (musicCtrl) musicCtrl.tryAutoStart();

          function dismissOverlay() {
            overlay.classList.add('is-dismissed');
            initScrollAnimations();
            setTimeout(function () {
              overlay.style.display = 'none';
            }, 460);
          }

          var entranceSteps = {
            'curtain': { cls: 'is-parted', ox: 0.5, oy: 0.45, delay: 850 },
            'palace-doors': { cls: 'is-doors-open', ox: 0.5, oy: 0.48, delay: 950 },
            'lotus-bloom': { cls: 'is-bloomed', ox: 0.5, oy: 0.48, delay: 950 },
            'diya-spark': { cls: 'is-lit', ox: 0.5, oy: 0.45, delay: 950 },
            'petal-veil': { cls: 'is-veiled-open', ox: 0.5, oy: 0.45, delay: 900 },
            'celestial-arch': { cls: 'is-aligned', ox: 0.5, oy: 0.45, delay: 950 },
            'kaleidoscope-mandala': { cls: 'is-mandala-open', ox: 0.5, oy: 0.48, delay: 950 },
            'champagne-toast': { cls: 'is-toasted', ox: 0.5, oy: 0.42, delay: 950 },
            'origami-heart': { cls: 'is-unfolded', ox: 0.5, oy: 0.48, delay: 950 },
            'spotlight-sweep': { cls: 'is-spotlight-open', ox: 0.5, oy: 0.45, delay: 900 },
            'ribbon-untie': { cls: 'is-untied', ox: 0.5, oy: 0.48, delay: 900 }
          };
          var type = (CFG.effects && CFG.effects.entranceType) || 'wax-seal';
          var matchedStep = entranceSteps[type];
          if (matchedStep) {
            overlay.classList.add(matchedStep.cls);
            fireCelebration(matchedStep.ox, matchedStep.oy);
            setTimeout(dismissOverlay, matchedStep.delay);
          } else if (type === 'parchment') {
            var wrap = overlay.querySelector('.parchment-wrap');
            if (wrap) wrap.classList.add('is-unrolled');
            fireCelebration(0.5, 0.4);
            setTimeout(dismissOverlay, 900);
          } else {
            var env = document.getElementById('envelope-3d');
            if (env) env.classList.add('is-unsealed');
            fireCelebration(0.5, 0.55);
            setTimeout(function () {
              if (env) env.classList.add('is-card-out');
            }, 340);
            setTimeout(dismissOverlay, 880);
          }

          if (CFG.isPreview && window.parent && window.parent !== window) {
            try { window.parent.postMessage({ type: 'atelier:opened' }, '*'); } catch (_) {}
          }
        }

        var parchmentWrap = document.getElementById('parchment-wrap');
        var dragTarget = parchmentWrap || triggerBtn || overlay;

        if (triggerBtn) {
          triggerBtn.addEventListener('click', completeOpen);
        }
        overlay.querySelectorAll('.js-entrance-open').forEach(function (el) {
          el.addEventListener('click', completeOpen);
          el.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              completeOpen();
            }
          });
        });
        if (parchmentWrap) {
          parchmentWrap.addEventListener('click', completeOpen);
          parchmentWrap.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              completeOpen();
            }
          });
        }
        if (dragTarget) {
          var dragStartY = null;
          dragTarget.addEventListener('pointerdown', function (e) {
            dragStartY = e.clientY;
          });
          window.addEventListener('pointermove', function (e) {
            if (dragStartY === null || opened) return;
            var dy = e.clientY - dragStartY;
            if (Math.abs(dy) > 24) {
              dragStartY = null;
              completeOpen();
            }
          });
          window.addEventListener('pointerup', function () {
            dragStartY = null;
          });
        }
      })();

      /* ================= DB ENTRANCE JS (from design record) ================= */
      ${(() => {
        const entRow = findEntranceRecord(state);
        if (entRow && entRow.jsCode) {
          return `(function(){
try {
  var dismissOverlay = function() {
    if (musicCtrl) musicCtrl.tryAutoStart();
    var ov = document.getElementById('entrance-overlay');
    if (ov) {
      ov.classList.add('is-dismissed');
      setTimeout(function(){ ov.style.display='none'; }, 460);
    }
  };
  ${safeScriptEmbed(entRow.jsCode)}
} catch(e) { console.warn('DB entrance JS error:', e); }
})();`;
        }
        return '';
      })()}

      /* ================= COUNTDOWN CLOCK ================= */
      (function initCountdown() {
        var grid = document.getElementById('countdown-grid');
        var miniCd = document.getElementById('scratch-mini-countdown');
        if (!grid && !miniCd) return;
        var targetTime = new Date(CFG.wedding && CFG.wedding.dateISO ? CFG.wedding.dateISO : '').getTime();
        var scratchTargetTime = new Date((CFG.effects && CFG.effects.scratchDateISO) || (CFG.wedding && CFG.wedding.dateISO) || '').getTime();
        var statusMsg = document.getElementById('countdown-status-msg');
        var prevVals = {};

        function pad2(n) { return n < 10 ? '0' + n : String(n); }

        function update() {
          var diff = isNaN(targetTime) ? 0 : targetTime - Date.now();
          if (diff <= 0) {
            diff = 0;
            if (statusMsg) {
              statusMsg.textContent = 'The Celebration Has Arrived!';
              statusMsg.classList.remove('hidden');
            }
          }
          var totalSec = Math.floor(diff / 1000);
          var d = Math.floor(totalSec / 86400);
          var h = Math.floor((totalSec % 86400) / 3600);
          var m = Math.floor((totalSec % 3600) / 60);
          var s = totalSec % 60;

          var map = {
            days: d > 99 ? String(d) : pad2(d),
            hours: pad2(h),
            mins: pad2(m),
            secs: pad2(s)
          };

          if (miniCd) {
            var sDiff = isNaN(scratchTargetTime) ? diff : Math.max(0, scratchTargetTime - Date.now());
            var sSec = Math.floor(sDiff / 1000);
            var sd = Math.floor(sSec / 86400);
            var sh = Math.floor((sSec % 86400) / 3600);
            var sm = Math.floor((sSec % 3600) / 60);
            var ss = sSec % 60;
            miniCd.textContent = sDiff <= 0 ? '🎉 Celebration Day!' : (sd > 99 ? String(sd) : pad2(sd)) + 'd • ' + pad2(sh) + 'h • ' + pad2(sm) + 'm • ' + pad2(ss) + 's';
          }
          if (!grid) return;

          Object.keys(map).forEach(function (unit) {
            var valStr = map[unit];
            var flipCard = grid.querySelector('[data-flip-unit="' + unit + '"]');
            if (flipCard) {
              if (prevVals[unit] !== valStr) {
                var spans = flipCard.querySelectorAll('[data-val]');
                for (var i = 0; i < spans.length; i++) spans[i].textContent = valStr;
                if (prevVals[unit] !== undefined) {
                  flipCard.classList.remove('tick');
                  void flipCard.offsetWidth;
                  flipCard.classList.add('tick');
                }
                prevVals[unit] = valStr;
              }
            }
            var odoBox = grid.querySelector('[data-unit="' + unit + '"]');
            if (odoBox) {
              var padded = valStr.slice(-2);
              var cols = odoBox.querySelectorAll('.odo-col');
              for (var cIdx = 0; cIdx < cols.length; cIdx++) {
                var digit = parseInt(padded[cIdx] || '0', 10) || 0;
                var strip = cols[cIdx].querySelector('.odo-strip');
                if (strip) strip.style.transform = 'translateY(-' + digit * 44 + 'px)';
              }
            }
          });
        }
        update();
        setInterval(update, 1000);
      })();

      /* ================= SCRATCH-TO-REVEAL CANVAS ================= */
      (function initScratch() {
        var canvas = document.getElementById('scratch-canvas');
        if (!canvas) return;
        var stage = document.getElementById('scratch-stage');
        var progressEl = document.getElementById('scratch-progress-label');
        var quickBtn = document.getElementById('scratch-quick-reveal');
        var ctx = canvas.getContext('2d');
        var revealed = false;
        var drawing = false;
        var lastPt = null;
        var strokeTicks = 0;

        function paintFoil() {
          var rect = stage.getBoundingClientRect();
          var w = Math.max(260, Math.round(rect.width));
          var h = Math.max(160, Math.round(rect.height));
          canvas.width = w;
          canvas.height = h;

          var foilType = (CFG.effects && CFG.effects.scratchFoil) || 'gold';
          var grad = ctx.createLinearGradient(0, 0, w, h);
          if (foilType === 'silver') {
            grad.addColorStop(0, '#9ba8b5');
            grad.addColorStop(0.28, '#f0f4f8');
            grad.addColorStop(0.52, '#a7b4c2');
            grad.addColorStop(0.76, '#eef2f6');
            grad.addColorStop(1, '#8c99a6');
          } else if (foilType === 'rose-gold') {
            grad.addColorStop(0, '#b76e79');
            grad.addColorStop(0.3, '#fbdcd8');
            grad.addColorStop(0.55, '#c98891');
            grad.addColorStop(0.8, '#f7dad6');
            grad.addColorStop(1, '#a9626c');
          } else {
            grad.addColorStop(0, '#bf953f');
            grad.addColorStop(0.25, '#fcf6ba');
            grad.addColorStop(0.5, '#b38728');
            grad.addColorStop(0.75, '#fbf5b7');
            grad.addColorStop(1, '#aa771c');
          }
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          ctx.strokeStyle = 'rgba(255,255,255,0.16)';
          ctx.lineWidth = 1;
          for (var y = 0; y < h; y += 4) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y + ((y % 8) - 4));
            ctx.stroke();
          }

          ctx.fillStyle = 'rgba(40, 26, 12, 0.65)';
          ctx.font = '600 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✦  SCRATCH TO REVEAL  ✦', w / 2, h / 2);
        }

        paintFoil();
        window.addEventListener('resize', function () {
          if (!revealed) paintFoil();
        });

        function getPoint(e) {
          var rect = canvas.getBoundingClientRect();
          return {
            x: ((e.clientX - rect.left) / rect.width) * canvas.width,
            y: ((e.clientY - rect.top) / rect.height) * canvas.height
          };
        }

        function scratchAt(pt) {
          ctx.globalCompositeOperation = 'destination-out';
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.lineWidth = 34;
          ctx.beginPath();
          if (lastPt) {
            ctx.moveTo(lastPt.x, lastPt.y);
            ctx.lineTo(pt.x, pt.y);
            ctx.stroke();
          } else {
            ctx.arc(pt.x, pt.y, 17, 0, Math.PI * 2);
            ctx.fill();
          }
          lastPt = pt;
          strokeTicks++;
          if (strokeTicks % 6 === 0) checkRatio();
        }

        function triggerRevealed() {
          if (revealed) return;
          revealed = true;
          canvas.classList.add('is-revealed');
          if (progressEl) progressEl.textContent = 'Revealed!';
          var rect = stage.getBoundingClientRect();
          var ox = (rect.left + rect.width / 2) / window.innerWidth;
          var oy = (rect.top + rect.height / 2) / window.innerHeight;
          fireCelebration(Math.min(0.9, Math.max(0.1, ox)), Math.min(0.9, Math.max(0.1, oy)));
        }

        function checkRatio() {
          if (revealed) return;
          try {
            var data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            var total = 0;
            var cleared = 0;
            for (var i = 3; i < data.length; i += 32) {
              total++;
              if (data[i] < 128) cleared++;
            }
            var pct = total ? Math.round((cleared / total) * 100) : 0;
            if (progressEl) progressEl.textContent = 'Scratched: ' + Math.min(100, pct) + '%';
            if (pct >= 60) {
              triggerRevealed();
            }
          } catch (_) {}
        }

        canvas.addEventListener('pointerdown', function (e) {
          if (revealed) return;
          drawing = true;
          lastPt = null;
          if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
          scratchAt(getPoint(e));
        });
        canvas.addEventListener('pointermove', function (e) {
          if (!drawing || revealed) return;
          scratchAt(getPoint(e));
        });
        window.addEventListener('pointerup', function () {
          if (drawing) {
            drawing = false;
            lastPt = null;
            checkRatio();
          }
        });
        if (quickBtn) {
          quickBtn.addEventListener('click', triggerRevealed);
        }
      })();

      /* ================= DRESS CODE SWATCHES ================= */
      document.querySelectorAll('.swatch-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var evId = btn.getAttribute('data-swatch-event');
          var name = btn.getAttribute('data-swatch-name');
          var hex = btn.getAttribute('data-swatch-hex');
          document.querySelectorAll('[data-swatch-event="' + evId + '"]').forEach(function (el) {
            el.classList.remove('is-selected');
          });
          btn.classList.add('is-selected');
          var readout = document.querySelector('[data-readout-for="' + evId + '"]');
          if (readout) readout.textContent = name + ' • ' + hex;
        });
      });

      /* ================= ITINERARY INTERACTIVE DESIGNS ================= */
      ${(() => {
        const itinRow = findItineraryRecord(state);
        if (itinRow && itinRow.jsCode) {
          return `(function(){
try {
  ${safeScriptEmbed(itinRow.jsCode)}
} catch(e) { console.warn('DB itinerary JS error:', e); }
})();`;
        }
        return `(function initItineraryDesigns() {
        var scrollTrack = document.getElementById('itin-scroll-track');
        var prevScroll = document.getElementById('itin-scroll-prev');
        var nextScroll = document.getElementById('itin-scroll-next');
        if (scrollTrack) {
          var stepPx = 360;
          if (prevScroll) {
            prevScroll.addEventListener('click', function () {
              scrollTrack.scrollBy({ left: -stepPx, behavior: 'smooth' });
            });
          }
          if (nextScroll) {
            nextScroll.addEventListener('click', function () {
              scrollTrack.scrollBy({ left: stepPx, behavior: 'smooth' });
            });
          }
        }

        function popSingleBalloon(btn) {
          if (!btn || btn.classList.contains('is-popped')) return;
          btn.classList.add('is-popped');
          var r = btn.getBoundingClientRect();
          var ox = Math.min(0.95, Math.max(0.05, (r.left + r.width / 2) / Math.max(window.innerWidth, 1)));
          var oy = Math.min(0.92, Math.max(0.08, (r.top + r.height / 2) / Math.max(window.innerHeight, 1)));
          fireCelebration(ox, oy, 70);
        }

        var balloons = Array.prototype.slice.call(document.querySelectorAll('.itin-balloon-btn'));
        var popAllBtn = document.getElementById('itin-pop-all-balloons');
        function syncPopAllLabel() {
          if (!popAllBtn) return;
          var remaining = balloons.some(function (b) { return !b.classList.contains('is-popped'); });
          popAllBtn.textContent = remaining ? '🎈 Pop All' : '🎈 Inflate Balloons';
        }
        balloons.forEach(function (btn) {
          btn.addEventListener('click', function (e) {
            e.stopPropagation();
            popSingleBalloon(btn);
            syncPopAllLabel();
          });
        });
        if (popAllBtn && balloons.length) {
          popAllBtn.addEventListener('click', function () {
            var remaining = balloons.filter(function (b) { return !b.classList.contains('is-popped'); });
            if (!remaining.length) {
              balloons.forEach(function (b) { b.classList.remove('is-popped'); });
              syncPopAllLabel();
              return;
            }
            remaining.forEach(function (b, idx) {
              setTimeout(function () {
                popSingleBalloon(b);
                if (idx === remaining.length - 1) syncPopAllLabel();
              }, idx * 95);
            });
          });
        }

        document.querySelectorAll('.itin-flip-card').forEach(function (card) {
          card.querySelectorAll('.js-itin-flip-toggle').forEach(function (toggleBtn) {
            toggleBtn.addEventListener('click', function (e) {
              e.stopPropagation();
              card.classList.toggle('is-flipped');
            });
          });
          card.addEventListener('click', function (e) {
            if (CFG.editMode) return;
            if (e.target && e.target.closest && e.target.closest('a, button, input, textarea, [contenteditable="true"], .swatch-btn, .inline-item-del')) {
              return;
            }
            card.classList.toggle('is-flipped');
          });
        });
      })();`;
      })()}

      /* ================= CALENDAR (.ICS) DOWNLOAD ================= */
      function formatIcsStamp(dt) {
        var yyyy = dt.getFullYear();
        var mm = String(dt.getMonth() + 1).padStart(2, '0');
        var dd = String(dt.getDate()).padStart(2, '0');
        var hh = String(dt.getHours()).padStart(2, '0');
        var mi = String(dt.getMinutes()).padStart(2, '0');
        return yyyy + mm + dd + 'T' + hh + mi + '00';
      }

      function downloadIcs(title, location, description, startIso) {
        var start = new Date(startIso || (CFG.wedding && CFG.wedding.dateISO) || Date.now());
        if (isNaN(start.getTime())) start = new Date(Date.now() + 86400000);
        var end = new Date(start.getTime() + 3 * 3600 * 1000);
        var clean = function (s) {
          return String(s || '').replace(/\\n/g, '\\\\n').replace(/,/g, '\\\\,').replace(/;/g, '\\\\;');
        };
        var ics = [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'PRODID:-//Tera Mera Studio//Wedding Invitation//EN',
          'BEGIN:VEVENT',
          'UID:' + (CFG.uniqueId || 'wedding') + '-' + Date.now() + '@ateliervow',
          'DTSTAMP:' + formatIcsStamp(new Date()),
          'DTSTART:' + formatIcsStamp(start),
          'DTEND:' + formatIcsStamp(end),
          'SUMMARY:' + clean(title),
          'LOCATION:' + clean(location),
          'DESCRIPTION:' + clean(description),
          'END:VEVENT',
          'END:VCALENDAR'
        ].join('\\r\\n');

        var blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = (CFG.uniqueId || 'wedding') + '.ics';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      }

      var heroCalBtn = document.getElementById('hero-calendar-btn');
      if (heroCalBtn) {
        heroCalBtn.addEventListener('click', function () {
          downloadIcs(
            (CFG.coupleNames || 'Wedding') + ' — Wedding Celebration',
            (CFG.wedding.venueName || '') + ', ' + (CFG.wedding.venueAddress || ''),
            CFG.wedding.calendarDescription || 'Join us to celebrate!',
            CFG.wedding.dateISO
          );
        });
      }

      var scratchCalBtn = document.getElementById('scratch-calendar-btn');
      if (scratchCalBtn) {
        scratchCalBtn.addEventListener('click', function () {
          downloadIcs(
            (CFG.coupleNames || 'Wedding') + ' — Special Celebration',
            (CFG.wedding.venueName || '') + ', ' + (CFG.wedding.venueAddress || ''),
            (CFG.effects && CFG.effects.scratchMessage) || CFG.wedding.calendarDescription || 'Join us to celebrate!',
            (CFG.effects && CFG.effects.scratchDateISO) || CFG.wedding.dateISO
          );
        });
      }

      document.querySelectorAll('.js-add-event-ics').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = parseInt(btn.getAttribute('data-event-index'), 10);
          var ev = (CFG.events && CFG.events[idx]) || null;
          if (!ev) return;
          downloadIcs(
            (CFG.coupleNames || 'Wedding') + ': ' + ev.name,
            (ev.venue || '') + (ev.address ? ', ' + ev.address : ''),
            (ev.subtitle || '') + ' (' + (ev.date || '') + ' ' + (ev.time || '') + ')',
            CFG.wedding.dateISO
          );
        });
      });

      /* ================= POLAROID 3D TILT & CAROUSEL ================= */
      var tiltMax = (CFG.intensity && CFG.intensity.tiltMax) || 10;
      document.querySelectorAll('.polaroid-card').forEach(function (card) {
        card.addEventListener('pointermove', function (e) {
          if (CFG.editMode) return;
          var r = card.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width;
          var y = (e.clientY - r.top) / r.height;
          var rx = (0.5 - y) * tiltMax * 2;
          var ry = (x - 0.5) * tiltMax * 2;
          card.style.setProperty('--gx', Math.round(x * 100) + '%');
          card.style.setProperty('--gy', Math.round(y * 100) + '%');
          card.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) scale3d(1.03,1.03,1.03)';
        });
        card.addEventListener('pointerleave', function () {
          card.style.transform = '';
        });
      });

      (function initCarousel() {
        var track = document.getElementById('carousel-track');
        var viewport = document.getElementById('carousel-viewport');
        if (!track || !viewport) return;
        var slides = track.querySelectorAll('.carousel-slide');
        var dots = document.querySelectorAll('.carousel-dot');
        var cur = 0;

        function go(idx) {
          cur = (idx + slides.length) % slides.length;
          track.style.transform = 'translateX(-' + cur * 100 + '%)';
          dots.forEach(function (d, i) { d.classList.toggle('active', i === cur); });
        }

        var prevBtn = document.getElementById('carousel-prev');
        var nextBtn = document.getElementById('carousel-next');
        if (prevBtn) prevBtn.addEventListener('click', function () { go(cur - 1); });
        if (nextBtn) nextBtn.addEventListener('click', function () { go(cur + 1); });
        dots.forEach(function (d) {
          d.addEventListener('click', function () { go(parseInt(d.getAttribute('data-slide-to'), 10) || 0); });
        });

        var startX = null;
        viewport.addEventListener('pointerdown', function (e) {
          if (e.target && e.target.closest && e.target.closest('[contenteditable="true"]')) return;
          startX = e.clientX;
        });
        viewport.addEventListener('pointerup', function (e) {
          if (startX === null) return;
          var dx = e.clientX - startX;
          startX = null;
          if (dx < -40) go(cur + 1);
          else if (dx > 40) go(cur - 1);
        });
      })();

      /* ================= INTERACTIVE RSVP & WISHES ================= */
      (function initRsvp() {
        var form = document.getElementById('rsvp-form');
        var wall = document.getElementById('wishes-wall');
        var storageKey = 'wishes_' + (CFG.uniqueId || 'card');

        function appendWishCard(w) {
          if (!wall) return;
          var div = document.createElement('div');
          div.className = 'wish-card';
          var p = document.createElement('p');
          p.className = 'text-sm italic leading-relaxed opacity-90';
          p.textContent = '“' + w.message + '”';
          var meta = document.createElement('div');
          meta.className = 'mt-2.5 flex items-center justify-between text-xs opacity-75';
          var strong = document.createElement('strong');
          strong.textContent = w.name;
          var span = document.createElement('span');
          span.textContent = w.status || 'Guest';
          meta.appendChild(strong);
          meta.appendChild(span);
          div.appendChild(p);
          div.appendChild(meta);
          wall.insertBefore(div, wall.firstChild);
        }

        try {
          var saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
          saved.forEach(appendWishCard);
        } catch (_) {}

        if (!form) return;
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var name = (document.getElementById('rsvp-name') || {}).value || '';
          var status = (document.getElementById('rsvp-status') || {}).value || 'Joyfully Accepts';
          var guests = (document.getElementById('rsvp-guests') || {}).value || '1';
          var dietaryEl = document.getElementById('rsvp-dietary');
          var dietary = dietaryEl ? dietaryEl.value.trim() : '';
          var wish = ((document.getElementById('rsvp-wish') || {}).value || '').trim();
          var selectedEvs = [];
          form.querySelectorAll('input[name="rsvpEvents"]:checked').forEach(function (cb) {
            selectedEvs.push(cb.value);
          });

          if (!name.trim()) return;

          if (wish && wall) {
            var wishObj = { name: name.trim(), message: wish, status: status };
            appendWishCard(wishObj);
            try {
              var existing = JSON.parse(localStorage.getItem(storageKey) || '[]');
              existing.push(wishObj);
              localStorage.setItem(storageKey, JSON.stringify(existing.slice(-20)));
            } catch (_) {}
          }

          var feedback = document.getElementById('rsvp-feedback');
          var feedbackSub = document.getElementById('rsvp-feedback-sub');
          var waFallback = document.getElementById('rsvp-wa-fallback');

          var msgLines = [
            '✨ *Wedding RSVP — ' + (CFG.coupleNames || '') + '* ✨',
            '• *Guest:* ' + name.trim(),
            '• *Status:* ' + status,
            '• *Guests:* ' + guests
          ];
          if (selectedEvs.length) msgLines.push('• *Events:* ' + selectedEvs.join(', '));
          if (dietary) msgLines.push('• *Dietary:* ' + dietary);
          if (wish) msgLines.push('• *Blessing:* ' + wish);

          var waNumber = ((CFG.rsvp && CFG.rsvp.whatsappNumber) || '').replace(/[^0-9]/g, '');
          var waHref = 'https://wa.me/' + waNumber + '?text=' + encodeURIComponent(msgLines.join('\\n'));
          var mode = (CFG.rsvp && CFG.rsvp.mode) || 'whatsapp';
          var webhookUrl = (CFG.rsvp && CFG.rsvp.webhookUrl) || '';

          if ((mode === 'webhook' || mode === 'both') && webhookUrl) {
            fetch(webhookUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                couple: CFG.coupleNames,
                name: name.trim(),
                status: status,
                guests: Number(guests),
                events: selectedEvs,
                dietary: dietary,
                wish: wish,
                submittedAt: new Date().toISOString()
              })
            }).catch(function () {});
          }

          if (feedback) feedback.classList.remove('hidden');
          if (feedbackSub) {
            feedbackSub.textContent =
              mode === 'webhook'
                ? 'Your RSVP was submitted directly to the hosts.'
                : 'Tap below if WhatsApp did not launch automatically.';
          }
          if (waFallback && (mode === 'whatsapp' || mode === 'both')) {
            waFallback.href = waHref;
            waFallback.classList.remove('hidden');
            if (!CFG.isPreview) {
              window.open(waHref, '_blank', 'noopener,noreferrer');
            }
          }

          fireCelebration(0.5, 0.7);
          form.reset();
        });
      })();

      ${
        isPreview
          ? `
      var initialScrollY = ${Number(opts.scrollY) || 0};
      if (initialScrollY > 0) {
        requestAnimationFrame(function () {
          window.scrollTo(0, initialScrollY);
          if (window.ScrollTrigger && typeof window.ScrollTrigger.refresh === 'function') {
            window.ScrollTrigger.refresh();
          }
        });
      }
      var scrollTick = null;
      window.addEventListener('scroll', function () {
        if (scrollTick) return;
        scrollTick = setTimeout(function () {
          scrollTick = null;
          if (window.parent && window.parent !== window) {
            try { window.parent.postMessage({ type: 'atelier:scroll', y: window.scrollY }, '*'); } catch (_) {}
          }
        }, 120);
      }, { passive: true });
      window.addEventListener('message', function (ev) {
        if (!ev.data || typeof ev.data !== 'object') return;
        if (ev.data.type === 'atelier:scrollTo') {
          var target = document.getElementById(ev.data.sectionId) || document.querySelector('[data-sec-id="' + ev.data.sectionId + '"]');
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });

      /* Live Inline Editing & On-Canvas Section Controls */
      if (CFG.editMode) {
        document.querySelectorAll('[data-edit-path]').forEach(function (el) {
          el.addEventListener('click', function (e) {
            var parentAnchor = el.closest('a');
            if (parentAnchor) e.preventDefault();
          });
          el.addEventListener('keydown', function (e) {
            if (el.getAttribute('data-single-line') === '1' && e.key === 'Enter') {
              e.preventDefault();
              el.blur();
            }
          });
          el.addEventListener('input', function () {
            var val = (el.textContent || '').replace(/\\u00a0/g, ' ');
            if (window.parent && window.parent !== window) {
              try {
                window.parent.postMessage({
                  type: 'atelier:inlineEdit',
                  path: el.getAttribute('data-edit-path'),
                  value: val
                }, '*');
              } catch (_) {}
            }
          });
        });

        document.querySelectorAll('[data-sec-action]').forEach(function (btn) {
          btn.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            if (window.parent && window.parent !== window) {
              try {
                window.parent.postMessage({
                  type: 'atelier:sectionAction',
                  action: btn.getAttribute('data-sec-action'),
                  sectionId: btn.getAttribute('data-sec-id'),
                  itemIdx: btn.getAttribute('data-item-idx'),
                  catalogIdx: btn.getAttribute('data-catalog-idx')
                }, '*');
              } catch (_) {}
            }
          });
        });
      }`
          : ''
      }
    })();
  </script>
</body>
</html>`;
  }

  Atelier.Generator = {
    generateHTML
  };
})(window);
