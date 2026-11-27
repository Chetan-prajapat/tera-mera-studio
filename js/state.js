(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});
  const STORAGE_KEY = 'atelier_vow_wedding_state_v3';

  function uid(prefix) {
    return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 8);
  }

  function futureDateISO(daysAhead, hour, minute) {
    const d = new Date(Date.now() + daysAhead * 86400000);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}T${String(hour || 18).padStart(2, '0')}:${String(minute || 30).padStart(2, '0')}`;
  }

  function formatDisplayDate(isoStr) {
    if (!isoStr) return 'Saturday, December 26, 2026';
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  function formatDisplayTime(isoStr) {
    if (!isoStr) return '6:30 PM Onwards';
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return '6:30 PM Onwards';
    return (
      d.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit'
      }) + ' Onwards'
    );
  }

  const SECTION_CATALOG = [
    {
      type: 'hero',
      label: 'Hero & Couple Names',
      desc: 'Portrait frame, couple names, date & venue',
      singleton: true,
      defaults: { label: 'Hero & Couple Names' }
    },
    {
      type: 'countdown',
      label: 'Countdown Clock',
      desc: 'Live 3D flip-clock or rolling odometer',
      singleton: true,
      defaults: {
        label: 'Countdown Clock',
        eyebrow: 'Counting Every Heartbeat',
        heading: 'Until We Say “I Do”'
      }
    },
    {
      type: 'scratch',
      label: 'Scratch-to-Reveal',
      desc: 'Interactive metallic foil surprise card',
      singleton: true,
      defaults: {
        label: 'Scratch-to-Reveal',
        eyebrow: 'Interactive Keepsake',
        heading: 'Scratch to Reveal'
      }
    },
    {
      type: 'itinerary',
      label: 'Event Itinerary',
      desc: 'Wedding functions, venues & dress swatches',
      singleton: true,
      defaults: {
        label: 'Event Itinerary',
        eyebrow: 'The Celebrations',
        heading: 'Wedding Itinerary'
      }
    },
    {
      type: 'story',
      label: 'Love Story Timeline',
      desc: 'Milestones & chapters of your journey',
      singleton: true,
      defaults: {
        label: 'Love Story Timeline',
        eyebrow: 'Chapters of Us',
        heading: 'Our Journey Together'
      }
    },
    {
      type: 'gallery',
      label: 'Photo Gallery',
      desc: '3D tilt Polaroids or swipeable carousel',
      singleton: true,
      defaults: {
        label: 'Photo Gallery',
        eyebrow: 'Captured Moments',
        heading: 'Polaroid Memories'
      }
    },
    {
      type: 'rsvp',
      label: 'RSVP & Guestbook',
      desc: 'WhatsApp / Webhook RSVP form & wishes wall',
      singleton: true,
      defaults: {
        label: 'RSVP & Guestbook',
        eyebrow: 'Kindly Reply',
        heading: 'RSVP & Warm Wishes'
      }
    },
    {
      type: 'family',
      label: 'Family Details',
      desc: 'Parents, grandparents & family elders',
      singleton: true,
      defaults: {
        label: 'Family Details',
        eyebrow: 'With Blessings Of',
        heading: 'Our Beloved Families',
        brideParents: 'Smt. Sunita & Shri Sanjay Kumar',
        groomParents: 'Smt. Seema & Shri Satpal Singh',
        eldersNote: 'With the blessings of grandparents & elders of both families'
      }
    },
    {
      type: 'welcomers',
      label: 'Welcomers & Hosts',
      desc: 'Warm welcome note & host family names',
      singleton: true,
      defaults: {
        label: 'Welcomers & Hosts',
        eyebrow: 'Warm Welcome',
        heading: 'Awaiting Your Presence',
        hostsList: 'All Brothers, Sisters, Uncles, Aunts & Dear Friends',
        welcomeNote: 'Your presence is the greatest blessing on our auspicious day.'
      }
    },
    {
      type: 'quick-actions',
      label: 'Calendar & Directions',
      desc: 'Add to Calendar (.ics) & Google Maps buttons',
      singleton: true,
      defaults: {
        label: 'Calendar & Directions',
        eyebrow: 'Save The Date & Venue',
        heading: 'Quick Actions'
      }
    },
    {
      type: 'custom',
      label: 'Custom Text Block',
      desc: 'Personal blessing, family note, or welcome letter',
      singleton: false,
      defaults: {
        label: 'Custom Note',
        eyebrow: 'With Warmest Regards',
        heading: 'A Note For Our Guests',
        body: 'Your presence is the greatest gift we could ask for.',
        ctaLabel: '',
        ctaUrl: ''
      }
    }
  ];

  function createDefaultSections(galleryHeading) {
    return [
      { id: 'sec_hero', type: 'hero', label: 'Hero & Couple Names' },
      { id: 'sec_countdown', type: 'countdown', label: 'Countdown Clock', eyebrow: 'Counting Every Heartbeat', heading: 'Until We Say “I Do”' },
      { id: 'sec_scratch', type: 'scratch', label: 'Scratch-to-Reveal', eyebrow: 'Interactive Keepsake', heading: 'Scratch to Reveal' },
      { id: 'sec_itinerary', type: 'itinerary', label: 'Event Itinerary', eyebrow: 'The Celebrations', heading: 'Wedding Itinerary' },
      { id: 'sec_story', type: 'story', label: 'Love Story Timeline', eyebrow: 'Chapters of Us', heading: 'Our Journey Together' },
      { id: 'sec_gallery', type: 'gallery', label: 'Photo Gallery', eyebrow: 'Captured Moments', heading: galleryHeading || 'Polaroid Memories' },
      { id: 'sec_rsvp', type: 'rsvp', label: 'RSVP & Guestbook', eyebrow: 'Kindly Reply', heading: 'RSVP & Warm Wishes' }
    ];
  }

  function createEmptySchemaState() {
    const iso = futureDateISO(30, 18, 0);
    return {
      _emptySchema: true,
      templateKey: '',
      meta: {
        uniqueId: 'wedding-card',
        title: 'Wedding Invitation',
        ogDescription: 'You are cordially invited to celebrate with us.',
        ogImage: ''
      },
      couple: {
        partner1: 'Partner 1',
        partner2: 'Partner 2',
        monogram: 'P1 & P2',
        familyBlessing: 'Together with their families',
        headline: 'Joyfully invite you to witness the beginning of forever',
        hashtag: '#SaveTheDate',
        heroQuote: '“Two hearts, one journey.”',
        heroImage: ''
      },
      wedding: {
        dateISO: iso,
        displayDate: formatDisplayDate(iso),
        displayTime: formatDisplayTime(iso),
        venueName: 'Celebration Venue',
        venueAddress: 'City',
        mapsUrl: '',
        calendarDescription: 'Wedding Celebration'
      },
      style: {
        themeId: 'royal-heritage',
        fontPairingId: 'royal-classic',
        customAccent: '',
        customBg: '',
        intensity: 'festive'
      },
      effects: {
        entranceType: 'wax-seal',
        itineraryDesign: 'classic-grid',
        enableParallax: true,
        enableParticles: true,
        particleType: 'sparkles',
        countdownStyle: 'flip',
        scratchFoil: 'gold',
        scratchTarget: 'venue',
        scratchMessage: '',
        scratchHint: 'Scratch the metallic foil below to reveal'
      },
      sections: createDefaultSections(),
      events: [],
      story: {
        milestones: [],
        galleryMode: 'polaroid',
        photos: []
      },
      utilities: {
        enableCalendar: true,
        enableDirections: true
      },
      music: {
        enabled: false,
        showFloatingWindow: false,
        source: 'synth',
        synthPreset: 'sitar',
        customUrl: ''
      },
      rsvp: {
        mode: 'whatsapp',
        whatsappNumber: '',
        webhookUrl: '',
        deadline: '',
        maxGuests: 5,
        enableDietary: true,
        enableWishesWall: true,
        sampleWishes: []
      }
    };
  }

  // Loaded exclusively from the remote database
  const STARTER_TEMPLATES = {};
  let grandEntrancesList = [];
  let itineraryDesignsList = [];

  let webConfigMap = {
    siteTitle: 'Tera Mera Studio',
    siteSubtitle: 'Crafting your forever in frames',
    allowRegistration: 'true',
    defaultTemplateKey: 'royal',
    showMusicWindow: 'false',
    defaultAnimationIntensity: 'festive',
    defaultRsvpMode: 'whatsapp',
    exportFooterText: 'Made with love',
    brandAccent: '#D4AF37',
    maintenanceMode: 'false'
  };

  let currentState = loadSavedState();
  const listeners = new Set();

  function getGrandEntrances() {
    return grandEntrancesList;
  }

  function getItineraryDesigns() {
    return itineraryDesignsList;
  }

  function getWebConfig() {
    return webConfigMap;
  }

  function getTemplateRecord(key) {
    return STARTER_TEMPLATES[key] || null;
  }

  function getMissingBuiltinTemplates() {
    return [];
  }

  function applyRemoteDatabase(payload) {
    const data = payload || {};
    if (Array.isArray(data.templates)) {
      Object.keys(STARTER_TEMPLATES).forEach((k) => delete STARTER_TEMPLATES[k]);
      data.templates.forEach((row) => {
        if (!row || !row.key) return;
        const tplData = row.data && typeof row.data === 'object' ? row.data : {};
        STARTER_TEMPLATES[row.key] = {
          key: row.key,
          label: row.label || row.key,
          subtitle: row.subtitle || '',
          themeId: row.themeId || (tplData.style && tplData.style.themeId) || 'royal-heritage',
          entranceLabel: row.entranceLabel || '',
          updatedAt: row.updatedAt || '',
          updatedBy: row.updatedBy || '',
          htmlCode: String(row.htmlCode || ''),
          cssCode: String(row.cssCode || ''),
          build: function () {
            const merged = mergeDefaults(createEmptySchemaState(), tplData);
            delete merged._emptySchema;
            merged.templateKey = row.key;
            return merged;
          }
        };
      });

      const defKey = (webConfigMap && webConfigMap.defaultTemplateKey) || Object.keys(STARTER_TEMPLATES)[0];
      if (currentState._emptySchema && defKey && STARTER_TEMPLATES[defKey]) {
        currentState = STARTER_TEMPLATES[defKey].build();
      }
    }

    if (Array.isArray(data.grandEntrances)) {
      grandEntrancesList = deepClone(data.grandEntrances).sort(
        (a, b) => (Number(a.sortOrder) || 999) - (Number(b.sortOrder) || 999)
      );
    }

    if (Array.isArray(data.itineraryDesigns)) {
      itineraryDesignsList = deepClone(data.itineraryDesigns).sort(
        (a, b) => (Number(a.sortOrder) || 999) - (Number(b.sortOrder) || 999)
      );
    }

    if (data.webConfig && typeof data.webConfig === 'object') {
      webConfigMap = Object.assign({}, webConfigMap, data.webConfig);
    }
  }

  function buildTemplatePayload(overrides) {
    const o = overrides || {};
    const s = deepClone(currentState);
    delete s._emptySchema;
    const key = String(o.key || s.templateKey || 'custom-' + uid('tpl'))
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-')
      .replace(/^-|-$/g, '');
    const existing = STARTER_TEMPLATES[key];
    const entRow = grandEntrancesList.find((e) => e.type === s.effects.entranceType);
    s.templateKey = key;
    const payload = {
      key,
      label: o.label || (existing && existing.label) || `${s.couple.partner1} & ${s.couple.partner2}`,
      subtitle: o.subtitle || (existing && existing.subtitle) || `${s.wedding.venueName || 'Custom Wedding Card'}`,
      themeId: s.style.themeId,
      entranceLabel: (entRow && entRow.label) || s.effects.entranceType,
      data: s
    };
    if (o.htmlCode !== undefined) payload.htmlCode = String(o.htmlCode);
    else if (existing && existing.htmlCode) payload.htmlCode = existing.htmlCode;
    if (o.cssCode !== undefined) payload.cssCode = String(o.cssCode);
    else if (existing && existing.cssCode) payload.cssCode = existing.cssCode;
    return payload;
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadSavedState() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.couple && Array.isArray(parsed.sections) && !parsed._emptySchema) {
          const merged = mergeDefaults(createEmptySchemaState(), parsed);
          delete merged._emptySchema;
          return merged;
        }
      }
    } catch (_) {}
    return createEmptySchemaState();
  }

  function mergeDefaults(base, incoming) {
    const out = deepClone(base);
    Object.keys(incoming || {}).forEach((k) => {
      if (
        incoming[k] &&
        typeof incoming[k] === 'object' &&
        !Array.isArray(incoming[k]) &&
        out[k] &&
        typeof out[k] === 'object'
      ) {
        out[k] = Object.assign({}, out[k], incoming[k]);
      } else if (incoming[k] !== undefined) {
        out[k] = incoming[k];
      }
    });
    if (!Array.isArray(out.sections) || !out.sections.length) {
      out.sections = createDefaultSections();
    }
    return out;
  }

  function persist() {
    try {
      if (!currentState._emptySchema) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(currentState));
      }
    } catch (_) {}
  }

  function get() {
    return currentState;
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function notify(meta) {
    persist();
    listeners.forEach((fn) => fn(currentState, meta || {}));
  }

  function update(mutatorFn, meta) {
    mutatorFn(currentState);
    delete currentState._emptySchema;
    notify(meta);
  }

  function setByPath(obj, dotPath, value) {
    const parts = String(dotPath || '').split('.');
    let cur = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      const key = /^\d+$/.test(parts[i]) ? Number(parts[i]) : parts[i];
      if (cur == null || cur[key] === undefined) return;
      cur = cur[key];
    }
    const last = /^\d+$/.test(parts[parts.length - 1])
      ? Number(parts[parts.length - 1])
      : parts[parts.length - 1];
    if (cur != null) cur[last] = value;
  }

  function moveSection(sectionId, direction) {
    update((s) => {
      const idx = s.sections.findIndex((sec) => sec.id === sectionId);
      if (idx < 0) return;
      const target = idx + direction;
      if (target < 0 || target >= s.sections.length) return;
      const item = s.sections.splice(idx, 1)[0];
      s.sections.splice(target, 0, item);
    }, { immediate: true, fullReload: true });
  }

  function reorderSection(fromIndex, toIndex) {
    update((s) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= s.sections.length ||
        toIndex >= s.sections.length ||
        fromIndex === toIndex
      ) {
        return;
      }
      const item = s.sections.splice(fromIndex, 1)[0];
      s.sections.splice(toIndex, 0, item);
    }, { immediate: true, fullReload: true });
  }

  function removeSection(sectionId) {
    update((s) => {
      if (s.sections.length <= 1) return;
      s.sections = s.sections.filter((sec) => sec.id !== sectionId);
    }, { immediate: true, fullReload: true });
  }

  function addSection(catalogIndex) {
    const entry = SECTION_CATALOG[catalogIndex];
    if (!entry) return;
    update((s) => {
      if (entry.singleton && s.sections.some((sec) => sec.type === entry.type)) {
        return;
      }
      const newSec = Object.assign(
        { id: uid('sec_' + entry.type), type: entry.type },
        deepClone(entry.defaults)
      );
      s.sections.push(newSec);
    }, { immediate: true, fullReload: true });
  }

  function applyStarter(key) {
    const starter = STARTER_TEMPLATES[key];
    if (!starter) return;
    currentState = starter.build();
    notify({ fullReload: true, immediate: true });
  }

  function importState(jsonObj) {
    currentState = mergeDefaults(createEmptySchemaState(), jsonObj);
    delete currentState._emptySchema;
    notify({ fullReload: true, immediate: true });
  }

  function compressImageFile(file, maxDimension, quality) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Please choose a valid image file.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image format.'));
        img.onload = () => {
          const maxDim = maxDimension || 1100;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality || 0.82));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  Atelier.State = {
    uid,
    formatDisplayDate,
    formatDisplayTime,
    SECTION_CATALOG,
    STARTER_TEMPLATES,
    get,
    subscribe,
    update,
    setByPath,
    moveSection,
    reorderSection,
    removeSection,
    addSection,
    applyStarter,
    importState,
    compressImageFile,
    deepClone,
    getGrandEntrances,
    getItineraryDesigns,
    getWebConfig,
    getTemplateRecord,
    applyRemoteDatabase,
    buildTemplatePayload,
    getMissingBuiltinTemplates
  };
})(window);
