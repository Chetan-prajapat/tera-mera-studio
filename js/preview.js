(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});

  let iframeEl = null;
  let deviceFrameEl = null;
  let viewportMode = 'mobile';
  let editMode = true;
  let previewOpened = false;
  let lastScrollY = 0;
  let debounceTimer = null;

  function init(refs) {
    iframeEl = refs.iframe;
    deviceFrameEl = refs.deviceFrame;

    window.addEventListener('message', (ev) => {
      if (!ev.data || typeof ev.data !== 'object') return;
      const msg = ev.data;

      if (msg.type === 'atelier:opened') {
        previewOpened = true;
      } else if (msg.type === 'atelier:scroll') {
        lastScrollY = Number(msg.y) || 0;
      } else if (msg.type === 'atelier:inlineEdit') {
        Atelier.State.update((s) => {
          Atelier.State.setByPath(s, msg.path, msg.value);
          if (msg.path === 'couple.partner1' || msg.path === 'couple.partner2') {
            const p1 = (s.couple.partner1 || 'A').trim();
            const p2 = (s.couple.partner2 || 'M').trim();
            s.couple.monogram = `${(p1[0] || 'A').toUpperCase()} & ${(p2[0] || 'M').toUpperCase()}`;
            s.meta.title = `${p1} & ${p2} — Wedding Invitation`;
          }
        }, { skipPreviewReload: true, syncBuilderInputs: true });
      } else if (msg.type === 'atelier:sectionAction') {
        handleSectionAction(msg);
      }
    });

    setViewport('mobile');
    setMode(true);
  }

  function handleSectionAction(msg) {
    const action = msg.action;
    if (action === 'up') {
      Atelier.State.moveSection(msg.sectionId, -1);
      Atelier.Toast && Atelier.Toast('Moved section up');
    } else if (action === 'down') {
      Atelier.State.moveSection(msg.sectionId, 1);
      Atelier.Toast && Atelier.Toast('Moved section down');
    } else if (action === 'remove') {
      Atelier.State.removeSection(msg.sectionId);
      Atelier.Toast && Atelier.Toast('Removed section');
    } else if (action === 'addSection') {
      Atelier.State.addSection(Number(msg.catalogIdx));
      Atelier.Toast && Atelier.Toast('Added section to template');
    } else if (action === 'addEvent') {
      Atelier.State.update((s) => {
        s.events.push({
          id: Atelier.State.uid('evt'),
          name: 'New Celebration',
          subtitle: 'Music, dining & joyful gathering',
          date: 'Wedding Weekend',
          time: '6:00 PM Onwards',
          venue: s.wedding.venueName,
          address: s.wedding.venueAddress,
          mapsUrl: s.wedding.mapsUrl,
          dressCodeLabel: 'Festive Attire',
          dressColors: [{ name: 'Gold', hex: '#D4AF37' }, { name: 'Ivory', hex: '#FAF3E3' }]
        });
      }, { immediate: true, fullReload: true });
      Atelier.Toast && Atelier.Toast('Added new wedding event');
    } else if (action === 'removeEvent') {
      const idx = Number(msg.itemIdx);
      Atelier.State.update((s) => {
        if (s.events.length > 0) s.events.splice(idx, 1);
      }, { immediate: true, fullReload: true });
      Atelier.Toast && Atelier.Toast('Removed event');
    } else if (action === 'addMilestone') {
      Atelier.State.update((s) => {
        s.story.milestones.push({
          id: Atelier.State.uid('ms'),
          year: '2026',
          title: 'A Special Chapter',
          description: 'Click here to write your own memory.'
        });
      }, { immediate: true, fullReload: true });
      Atelier.Toast && Atelier.Toast('Added story chapter');
    } else if (action === 'removeMilestone') {
      const idx = Number(msg.itemIdx);
      Atelier.State.update((s) => {
        if (s.story.milestones.length > 0) s.story.milestones.splice(idx, 1);
      }, { immediate: true, fullReload: true });
      Atelier.Toast && Atelier.Toast('Removed chapter');
    }
  }

  function setViewport(mode) {
    viewportMode = mode === 'desktop' ? 'desktop' : 'mobile';
    if (deviceFrameEl) {
      deviceFrameEl.classList.remove('mobile', 'desktop');
      deviceFrameEl.classList.add(viewportMode);
    }
    const mBtn = document.getElementById('vp-mobile-btn');
    const dBtn = document.getElementById('vp-desktop-btn');
    if (mBtn) mBtn.classList.toggle('active', viewportMode === 'mobile');
    if (dBtn) dBtn.classList.toggle('active', viewportMode === 'desktop');
  }

  function setMode(isEdit) {
    editMode = Boolean(isEdit);
    if (editMode) {
      previewOpened = true;
    } else {
      previewOpened = false;
      lastScrollY = 0;
    }
    const editBtn = document.getElementById('mode-edit-btn');
    const guestBtn = document.getElementById('mode-guest-btn');
    if (editBtn) editBtn.classList.toggle('active', editMode);
    if (guestBtn) guestBtn.classList.toggle('active', !editMode);

    const hintBanner = document.getElementById('live-edit-banner');
    if (hintBanner) hintBanner.classList.toggle('hidden', !editMode);

    renderNow();
  }

  function renderNow() {
    if (!iframeEl) return;
    const state = Atelier.State.get();
    const html = Atelier.Generator.generateHTML(state, {
      isPreview: true,
      editMode: editMode,
      startOpened: editMode || previewOpened,
      scrollY: editMode || previewOpened ? lastScrollY : 0
    });
    iframeEl.srcdoc = html;
  }

  function scheduleRender(meta) {
    const m = meta || {};
    if (m.skipPreviewReload) return;
    if (m.replayEntrance) {
      editMode = false;
      previewOpened = false;
      lastScrollY = 0;
      const editBtn = document.getElementById('mode-edit-btn');
      const guestBtn = document.getElementById('mode-guest-btn');
      if (editBtn) editBtn.classList.remove('active');
      if (guestBtn) guestBtn.classList.add('active');
      const hintBanner = document.getElementById('live-edit-banner');
      if (hintBanner) hintBanner.classList.add('hidden');
    }
    if (m.immediate) {
      clearTimeout(debounceTimer);
      renderNow();
      return;
    }
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(renderNow, 220);
  }

  function replayAnimations() {
    setMode(false);
    Atelier.Toast && Atelier.Toast('Guest Preview: Tap entrance to reveal invitation');
  }

  function scrollToSection(sectionId) {
    if (!editMode && !previewOpened) {
      previewOpened = true;
      lastScrollY = 0;
      renderNow();
      setTimeout(() => postScrollTo(sectionId), 300);
      return;
    }
    postScrollTo(sectionId);
  }

  function postScrollTo(sectionId) {
    if (!iframeEl || !iframeEl.contentWindow) return;
    try {
      iframeEl.contentWindow.postMessage({ type: 'atelier:scrollTo', sectionId }, '*');
    } catch (_) {}
  }

  function generateStandaloneHtml() {
    const state = Atelier.State.get();
    return Atelier.Generator.generateHTML(state, {
      isPreview: false,
      editMode: false,
      startOpened: false
    });
  }

  function downloadStandalone() {
    const state = Atelier.State.get();
    const html = generateStandaloneHtml();
    const slug = (
      (state.couple.partner1 || 'wedding') +
      '-' +
      (state.couple.partner2 || 'invite')
    )
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug || 'wedding-invitation'}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    Atelier.Toast && Atelier.Toast(`Downloaded ${slug || 'wedding-invitation'}.html`);
  }

  function openInNewTab() {
    const html = generateStandaloneHtml();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function copyHtmlToClipboard() {
    const html = generateStandaloneHtml();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(html)
        .then(() => Atelier.Toast && Atelier.Toast('Standalone HTML copied to clipboard!'))
        .catch(() => Atelier.Toast && Atelier.Toast('Could not access clipboard. Use Download instead.'));
    }
  }

  Atelier.Preview = {
    init,
    setViewport,
    setMode,
    scheduleRender,
    replayAnimations,
    scrollToSection,
    downloadStandalone,
    openInNewTab,
    copyHtmlToClipboard
  };
})(window);
