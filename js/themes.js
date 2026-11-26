(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});

  const FONT_PAIRINGS = {
    'royal-classic': {
      id: 'royal-classic',
      name: 'Royal Classic',
      desc: 'Cinzel Decorative & Cormorant Garamond',
      display: "'Cinzel Decorative', Georgia, serif",
      serif: "'Cormorant Garamond', Georgia, serif",
      body: "'Lora', Georgia, serif",
      googleQuery:
        'family=Cinzel+Decorative:wght@400;700&family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400;1,600&family=Lora:ital,wght@0,400;0,500;0,600;1,400'
    },
    'romantic-script': {
      id: 'romantic-script',
      name: 'Romantic Calligraphy',
      desc: 'Great Vibes & Playfair Display',
      display: "'Great Vibes', cursive",
      serif: "'Playfair Display', Georgia, serif",
      body: "'DM Sans', sans-serif",
      googleQuery:
        'family=Great+Vibes&family=Playfair+Display:ital,wght@0,500;0,700;1,400&family=DM+Sans:wght@400;500;600'
    },
    'art-deco': {
      id: 'art-deco',
      name: 'Art Deco Luxe',
      desc: 'Cinzel & Montserrat',
      display: "'Cinzel', Georgia, serif",
      serif: "'Cormorant', Georgia, serif",
      body: "'Montserrat', sans-serif",
      googleQuery:
        'family=Cinzel:wght@400;600;700&family=Cormorant:ital,wght@0,500;0,600;1,400&family=Montserrat:wght@300;400;500;600'
    },
    'modern-minimal': {
      id: 'modern-minimal',
      name: 'Modern Minimal',
      desc: 'Cormorant & Plus Jakarta Sans',
      display: "'Cormorant Garamond', Georgia, serif",
      serif: "'DM Serif Display', Georgia, serif",
      body: "'Plus Jakarta Sans', sans-serif",
      googleQuery:
        'family=Cormorant+Garamond:ital,wght@0,500;0,600;1,400&family=DM+Serif+Display:ital@0;1&family=Plus+Jakarta+Sans:wght@300;400;500;600'
    }
  };

  const PRESETS = {
    'royal-heritage': {
      id: 'royal-heritage',
      name: 'Royal Heritage',
      tagline: 'Deep maroon, antique gold & mandala borders',
      fontPairingId: 'royal-classic',
      defaultParticle: 'sparkles',
      cardStyle: 'ornate',
      isDark: true,
      colors: {
        bg: '#2A070D',
        bgAlt: '#3B0B14',
        surface: 'rgba(68, 14, 24, 0.88)',
        surfaceBorder: 'rgba(212, 175, 55, 0.36)',
        text: '#F9F1E2',
        textMuted: '#DFC7A7',
        accent: '#D4AF37',
        accentSoft: 'rgba(212, 175, 55, 0.16)',
        accentText: '#23060B',
        curtainPrimary: '#4A0E17',
        curtainSecondary: '#2A050B',
        envelopePaper: '#3E0B15',
        envelopeLining: '#D4AF37',
        waxColor: '#9B1B30',
        parchmentColor: '#F5E7CE',
        parchmentText: '#3A1812'
      }
    },
    'botanical-garden': {
      id: 'botanical-garden',
      name: 'Botanical Garden',
      tagline: 'Sage green, ivory & swaying botanical motifs',
      fontPairingId: 'romantic-script',
      defaultParticle: 'petals',
      cardStyle: 'botanical',
      isDark: false,
      colors: {
        bg: '#F7F5EE',
        bgAlt: '#EDEFE7',
        surface: 'rgba(255, 255, 252, 0.90)',
        surfaceBorder: 'rgba(65, 94, 78, 0.24)',
        text: '#233329',
        textMuted: '#586E61',
        accent: '#416450',
        accentSoft: 'rgba(65, 100, 80, 0.12)',
        accentText: '#FFFFFF',
        curtainPrimary: '#355141',
        curtainSecondary: '#1F3227',
        envelopePaper: '#E6ECE3',
        envelopeLining: '#88A692',
        waxColor: '#4E725D',
        parchmentColor: '#FAF7EF',
        parchmentText: '#233329'
      }
    },
    'midnight-luxury': {
      id: 'midnight-luxury',
      name: 'Midnight Luxury',
      tagline: 'Deep navy, champagne gold & Art Deco geometry',
      fontPairingId: 'art-deco',
      defaultParticle: 'fireflies',
      cardStyle: 'artdeco',
      isDark: true,
      colors: {
        bg: '#080D1A',
        bgAlt: '#10172B',
        surface: 'rgba(17, 25, 46, 0.85)',
        surfaceBorder: 'rgba(230, 199, 139, 0.32)',
        text: '#F5EFE6',
        textMuted: '#B8C0D4',
        accent: '#E6C78B',
        accentSoft: 'rgba(230, 199, 139, 0.14)',
        accentText: '#080D1A',
        curtainPrimary: '#0E1730',
        curtainSecondary: '#060A16',
        envelopePaper: '#131D38',
        envelopeLining: '#E6C78B',
        waxColor: '#C5A059',
        parchmentColor: '#121B33',
        parchmentText: '#F5EFE6'
      }
    },
    'pastel-minimalist': {
      id: 'pastel-minimalist',
      name: 'Pastel Minimalist',
      tagline: 'Blush pink, warm cream & frosted glass cards',
      fontPairingId: 'modern-minimal',
      defaultParticle: 'snow',
      cardStyle: 'glass',
      isDark: false,
      colors: {
        bg: '#FDF6F5',
        bgAlt: '#F8EAE9',
        surface: 'rgba(255, 255, 255, 0.68)',
        surfaceBorder: 'rgba(201, 132, 143, 0.30)',
        text: '#3A282B',
        textMuted: '#7E6469',
        accent: '#C77B88',
        accentSoft: 'rgba(199, 123, 136, 0.14)',
        accentText: '#FFFFFF',
        curtainPrimary: '#D99EA8',
        curtainSecondary: '#B97883',
        envelopePaper: '#F9E8E8',
        envelopeLining: '#D99EA8',
        waxColor: '#C77B88',
        parchmentColor: '#FFF9F8',
        parchmentText: '#3A282B'
      }
    },
    'temple-gold': {
      id: 'temple-gold',
      name: 'Shubh Temple Gold',
      tagline: 'Sindoor vermilion, sandalwood ivory, Ganesha & toran doodles',
      fontPairingId: 'royal-classic',
      defaultParticle: 'sparkles',
      cardStyle: 'ornate',
      hasGanesha: true,
      isDark: true,
      colors: {
        bg: '#3A0A04',
        bgAlt: '#521107',
        surface: 'rgba(84, 18, 8, 0.88)',
        surfaceBorder: 'rgba(235, 184, 72, 0.42)',
        text: '#FFF6E5',
        textMuted: '#EAD2AC',
        accent: '#EBB848',
        accentSoft: 'rgba(235, 184, 72, 0.17)',
        accentText: '#2A0702',
        curtainPrimary: '#631408',
        curtainSecondary: '#330803',
        envelopePaper: '#4B0F06',
        envelopeLining: '#EBB848',
        waxColor: '#B82914',
        parchmentColor: '#FDF1D6',
        parchmentText: '#3A1107'
      }
    },
    'jaipur-mehendi': {
      id: 'jaipur-mehendi',
      name: 'Jaipur Henna & Paisley',
      tagline: 'Mehendi emerald, rani pink, paisley & peacock doodles',
      fontPairingId: 'royal-classic',
      defaultParticle: 'petals',
      cardStyle: 'ornate',
      hasGanesha: true,
      isDark: true,
      colors: {
        bg: '#0E291F',
        bgAlt: '#163D2F',
        surface: 'rgba(20, 56, 43, 0.90)',
        surfaceBorder: 'rgba(244, 198, 92, 0.38)',
        text: '#FDF8EC',
        textMuted: '#D6E2D5',
        accent: '#F4C65C',
        accentSoft: 'rgba(236, 95, 141, 0.18)',
        accentText: '#0E291F',
        curtainPrimary: '#1A4B39',
        curtainSecondary: '#0B2118',
        envelopePaper: '#184434',
        envelopeLining: '#EC5F8D',
        waxColor: '#D63E6F',
        parchmentColor: '#FCF4E2',
        parchmentText: '#143326'
      }
    },
    'haldi-utsav': {
      id: 'haldi-utsav',
      name: 'Marigold & Diya Utsav',
      tagline: 'Warm turmeric ivory, saffron marigold & kolam rangoli doodles',
      fontPairingId: 'romantic-script',
      defaultParticle: 'petals',
      cardStyle: 'botanical',
      hasGanesha: true,
      isDark: false,
      colors: {
        bg: '#FFF8E6',
        bgAlt: '#FCEEC9',
        surface: 'rgba(255, 252, 242, 0.92)',
        surfaceBorder: 'rgba(194, 89, 27, 0.32)',
        text: '#361606',
        textMuted: '#734424',
        accent: '#C2591B',
        accentSoft: 'rgba(234, 154, 29, 0.16)',
        accentText: '#FFFFFF',
        curtainPrimary: '#B84A14',
        curtainSecondary: '#7A2B09',
        envelopePaper: '#FBE6B2',
        envelopeLining: '#C2591B',
        waxColor: '#C2591B',
        parchmentColor: '#FFFDF5',
        parchmentText: '#361606'
      }
    },
    'banarasi-royal': {
      id: 'banarasi-royal',
      name: 'Banarasi Silk & Zari',
      tagline: 'Indigo zari silk, diya ghats & ornate Ganesha mandala doodles',
      fontPairingId: 'art-deco',
      defaultParticle: 'fireflies',
      cardStyle: 'artdeco',
      hasGanesha: true,
      isDark: true,
      colors: {
        bg: '#0E1329',
        bgAlt: '#172042',
        surface: 'rgba(22, 30, 61, 0.88)',
        surfaceBorder: 'rgba(236, 189, 86, 0.40)',
        text: '#FAF2E3',
        textMuted: '#CDD3E6',
        accent: '#ECBD56',
        accentSoft: 'rgba(236, 189, 86, 0.16)',
        accentText: '#0E1329',
        curtainPrimary: '#1A244D',
        curtainSecondary: '#0A0E1F',
        envelopePaper: '#182145',
        envelopeLining: '#ECBD56',
        waxColor: '#B83358',
        parchmentColor: '#FAF2E3',
        parchmentText: '#141B38'
      }
    }
  };

  const INTENSITY_CONFIG = {
    subtle: {
      id: 'subtle',
      label: 'Subtle',
      particleCount: 16,
      speedMult: 0.65,
      confettiCount: 45,
      scrollDistance: 20,
      tiltMax: 6,
      durationMult: 1.1
    },
    festive: {
      id: 'festive',
      label: 'Festive',
      particleCount: 34,
      speedMult: 1.0,
      confettiCount: 95,
      scrollDistance: 40,
      tiltMax: 11,
      durationMult: 1.0
    },
    extravagant: {
      id: 'extravagant',
      label: 'Extravagant',
      particleCount: 64,
      speedMult: 1.35,
      confettiCount: 170,
      scrollDistance: 62,
      tiltMax: 16,
      durationMult: 0.85
    }
  };

  function getGoogleFontsLink(fontPairingId) {
    const pairing = FONT_PAIRINGS[fontPairingId] || FONT_PAIRINGS['royal-classic'];
    return `https://fonts.googleapis.com/css2?${pairing.googleQuery}&display=swap`;
  }

  function resolveTheme(styleConfig) {
    const preset = PRESETS[styleConfig.themeId] || PRESETS['royal-heritage'];
    const pairing = FONT_PAIRINGS[styleConfig.fontPairingId] || FONT_PAIRINGS[preset.fontPairingId];
    const intensity = INTENSITY_CONFIG[styleConfig.intensity] || INTENSITY_CONFIG.festive;

    const colors = Object.assign({}, preset.colors);
    if (styleConfig.customAccent) {
      colors.accent = styleConfig.customAccent;
      colors.accentSoft = hexToRgba(styleConfig.customAccent, 0.15);
      colors.surfaceBorder = hexToRgba(styleConfig.customAccent, 0.34);
    }
    if (styleConfig.customBg) {
      colors.bg = styleConfig.customBg;
      colors.bgAlt = styleConfig.customBg;
    }

    return {
      preset,
      pairing,
      intensity,
      colors
    };
  }

  function hexToRgba(hex, alpha) {
    const clean = (hex || '').replace('#', '');
    if (clean.length !== 6) return `rgba(212, 175, 55, ${alpha})`;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  /**
   * Theme-specific ornate SVG decorations (Mandala corners, swaying botanical leaves, Art Deco sunbursts, Glass arches)
   */
  function getThemeDecorations(themeId, accentColor) {
    const c = accentColor || '#D4AF37';

    if (themeId === 'royal-heritage') {
      return {
        cornerSvg: `<svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-full h-full">
          <path d="M4 4H116M4 4V116" stroke="${c}" stroke-width="1.4" stroke-opacity="0.65"/>
          <path d="M12 12H84C64 12 48 24 38 38C24 48 12 64 12 84V12Z" stroke="${c}" stroke-width="1" stroke-opacity="0.45"/>
          <path d="M22 22C42 22 52 32 52 52C32 52 22 42 22 22Z" fill="${c}" fill-opacity="0.14" stroke="${c}" stroke-width="1"/>
          <circle cx="22" cy="22" r="4" fill="${c}"/>
          <circle cx="66" cy="14" r="2.2" fill="${c}" fill-opacity="0.7"/>
          <circle cx="14" cy="66" r="2.2" fill="${c}" fill-opacity="0.7"/>
        </svg>`,
        dividerSvg: `<svg viewBox="0 0 320 36" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-64 h-8 mx-auto">
          <line x1="8" y1="18" x2="122" y2="18" stroke="${c}" stroke-width="1" stroke-opacity="0.5"/>
          <line x1="198" y1="18" x2="312" y2="18" stroke="${c}" stroke-width="1" stroke-opacity="0.5"/>
          <path d="M160 4L172 18L160 32L148 18L160 4Z" stroke="${c}" stroke-width="1.3" fill="${c}" fill-opacity="0.18"/>
          <circle cx="160" cy="18" r="3.5" fill="${c}"/>
          <path d="M128 18C136 11 142 11 148 18C142 25 136 25 128 18Z" stroke="${c}" stroke-width="1" fill="none"/>
          <path d="M192 18C184 11 178 11 172 18C178 25 184 25 192 18Z" stroke="${c}" stroke-width="1" fill="none"/>
        </svg>`,
        heroHaloSvg: `<svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-full h-full mandala-spin">
          <circle cx="200" cy="200" r="186" stroke="${c}" stroke-width="1" stroke-dasharray="4 6" stroke-opacity="0.45"/>
          <circle cx="200" cy="200" r="165" stroke="${c}" stroke-width="0.9" stroke-opacity="0.3"/>
          <g stroke="${c}" stroke-opacity="0.35" stroke-width="1">
            <polygon points="200,18 228,150 356,110 245,196 356,290 228,250 200,382 172,250 44,290 155,196 44,110 172,150"/>
          </g>
        </svg>`
      };
    }

    if (themeId === 'botanical-garden') {
      return {
        cornerSvg: `<svg viewBox="0 0 140 140" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-full h-full botanical-sway">
          <path d="M10 130C18 82 48 44 118 16" stroke="${c}" stroke-width="1.5" stroke-linecap="round" stroke-opacity="0.65"/>
          <path d="M35 88C20 75 18 58 32 48C44 60 44 76 35 88Z" fill="${c}" fill-opacity="0.18" stroke="${c}" stroke-width="1"/>
          <path d="M62 56C54 40 60 22 76 18C82 34 74 48 62 56Z" fill="${c}" fill-opacity="0.18" stroke="${c}" stroke-width="1"/>
          <path d="M52 72C68 78 82 72 88 58C74 54 60 60 52 72Z" fill="${c}" fill-opacity="0.15" stroke="${c}" stroke-width="1"/>
          <circle cx="118" cy="16" r="3" fill="${c}" fill-opacity="0.7"/>
          <circle cx="94" cy="36" r="2.2" fill="${c}" fill-opacity="0.5"/>
        </svg>`,
        dividerSvg: `<svg viewBox="0 0 320 36" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-64 h-8 mx-auto">
          <path d="M24 18H132M188 18H296" stroke="${c}" stroke-width="1" stroke-opacity="0.45"/>
          <path d="M160 18C152 8 140 8 134 18C140 28 152 28 160 18Z" fill="${c}" fill-opacity="0.16" stroke="${c}" stroke-width="1.1"/>
          <path d="M160 18C168 8 180 8 186 18C180 28 168 28 160 18Z" fill="${c}" fill-opacity="0.16" stroke="${c}" stroke-width="1.1"/>
          <circle cx="160" cy="18" r="2.8" fill="${c}"/>
        </svg>`,
        heroHaloSvg: `<svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-full h-full botanical-sway">
          <circle cx="200" cy="200" r="176" stroke="${c}" stroke-width="1.2" stroke-opacity="0.35"/>
          <circle cx="200" cy="200" r="168" stroke="${c}" stroke-width="0.8" stroke-dasharray="6 8" stroke-opacity="0.4"/>
          <path d="M40 160C28 120 42 80 76 62C66 96 62 132 40 160Z" fill="${c}" fill-opacity="0.15" stroke="${c}" stroke-width="1"/>
          <path d="M360 240C372 280 358 320 324 338C334 304 338 268 360 240Z" fill="${c}" fill-opacity="0.15" stroke="${c}" stroke-width="1"/>
        </svg>`
      };
    }

    if (themeId === 'midnight-luxury') {
      return {
        cornerSvg: `<svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-full h-full">
          <path d="M6 6H114M6 6V114" stroke="${c}" stroke-width="1.5" stroke-opacity="0.7"/>
          <path d="M16 16H78L16 78V16Z" stroke="${c}" stroke-width="1" stroke-opacity="0.45"/>
          <path d="M6 34H34V6" stroke="${c}" stroke-width="1.1" stroke-opacity="0.65"/>
          <line x1="16" y1="16" x2="54" y2="54" stroke="${c}" stroke-width="1" stroke-opacity="0.45"/>
          <polygon points="54,54 62,50 58,58" fill="${c}"/>
        </svg>`,
        dividerSvg: `<svg viewBox="0 0 320 36" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-64 h-8 mx-auto">
          <path d="M12 18H116L132 8L160 28L188 8L204 18H308" stroke="${c}" stroke-width="1.1" stroke-opacity="0.65"/>
          <polygon points="160,4 166,18 160,32 154,18" fill="${c}" fill-opacity="0.75"/>
        </svg>`,
        heroHaloSvg: `<svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-full h-full">
          <rect x="44" y="44" width="312" height="312" stroke="${c}" stroke-width="1" stroke-opacity="0.35"/>
          <rect x="64" y="64" width="272" height="272" transform="rotate(45 200 200)" stroke="${c}" stroke-width="0.9" stroke-opacity="0.28"/>
          <circle cx="200" cy="200" r="154" stroke="${c}" stroke-width="1" stroke-opacity="0.32"/>
        </svg>`
      };
    }

    if (themeId === 'temple-gold' || themeId === 'jaipur-mehendi' || themeId === 'haldi-utsav' || themeId === 'banarasi-royal') {
      return getIndianDoodleDecorations(themeId, c);
    }

    // Pastel Minimalist
    return {
      cornerSvg: `<svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-full h-full">
        <path d="M12 72V36C12 22.7 22.7 12 36 12H72" stroke="${c}" stroke-width="1.2" stroke-linecap="round" stroke-opacity="0.55"/>
        <circle cx="12" cy="84" r="2.2" fill="${c}" fill-opacity="0.6"/>
        <circle cx="84" cy="12" r="2.2" fill="${c}" fill-opacity="0.6"/>
      </svg>`,
      dividerSvg: `<svg viewBox="0 0 280 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-56 h-6 mx-auto">
        <line x1="16" y1="12" x2="122" y2="12" stroke="${c}" stroke-width="0.9" stroke-opacity="0.45"/>
        <line x1="158" y1="12" x2="264" y2="12" stroke="${c}" stroke-width="0.9" stroke-opacity="0.45"/>
        <circle cx="140" cy="12" r="4" stroke="${c}" stroke-width="1.2" fill="none"/>
      </svg>`,
      heroHaloSvg: `<svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-full h-full">
        <rect x="40" y="24" width="320" height="352" rx="160" stroke="${c}" stroke-width="1" stroke-opacity="0.38"/>
        <rect x="54" y="38" width="292" height="324" rx="146" stroke="${c}" stroke-width="0.8" stroke-dasharray="3 5" stroke-opacity="0.3"/>
      </svg>`
    };
  }

  /**
   * Intricate fine-line Lord Ganesha mandala doodle SVG
   */
  function getGaneshaDoodleSvg(accentColor, softFill) {
    const c = accentColor || '#EBB848';
    const fill = softFill || hexToRgba(c, 0.14);
    return `<svg viewBox="0 0 180 180" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-full h-full">
      <!-- Outer Kolam / Lotus Mandala Halo -->
      <circle cx="90" cy="90" r="82" stroke="${c}" stroke-width="0.9" stroke-dasharray="2 5" stroke-opacity="0.55"/>
      <circle cx="90" cy="90" r="74" stroke="${c}" stroke-width="1.1" stroke-opacity="0.42"/>
      <!-- 12 Lotus Halo Petals -->
      <g stroke="${c}" stroke-width="1" stroke-opacity="0.6" fill="${fill}">
        <path d="M90 12 C95 22 95 28 90 32 C85 28 85 22 90 12 Z"/>
        <path d="M90 12 C95 22 95 28 90 32 C85 28 85 22 90 12 Z" transform="rotate(30 90 90)"/>
        <path d="M90 12 C95 22 95 28 90 32 C85 28 85 22 90 12 Z" transform="rotate(60 90 90)"/>
        <path d="M90 12 C95 22 95 28 90 32 C85 28 85 22 90 12 Z" transform="rotate(90 90 90)"/>
        <path d="M90 12 C95 22 95 28 90 32 C85 28 85 22 90 12 Z" transform="rotate(120 90 90)"/>
        <path d="M90 12 C95 22 95 28 90 32 C85 28 85 22 90 12 Z" transform="rotate(150 90 90)"/>
        <path d="M90 12 C95 22 95 28 90 32 C85 28 85 22 90 12 Z" transform="rotate(180 90 90)"/>
        <path d="M90 12 C95 22 95 28 90 32 C85 28 85 22 90 12 Z" transform="rotate(210 90 90)"/>
        <path d="M90 12 C95 22 95 28 90 32 C85 28 85 22 90 12 Z" transform="rotate(240 90 90)"/>
        <path d="M90 12 C95 22 95 28 90 32 C85 28 85 22 90 12 Z" transform="rotate(270 90 90)"/>
        <path d="M90 12 C95 22 95 28 90 32 C85 28 85 22 90 12 Z" transform="rotate(300 90 90)"/>
        <path d="M90 12 C95 22 95 28 90 32 C85 28 85 22 90 12 Z" transform="rotate(330 90 90)"/>
      </g>
      <!-- Mukut (Temple Crown) -->
      <path d="M74 58 L90 34 L106 58 Z" stroke="${c}" stroke-width="1.5" fill="${fill}" stroke-linejoin="round"/>
      <path d="M80 58 C84 48 96 48 100 58" stroke="${c}" stroke-width="1.2"/>
      <circle cx="90" cy="31" r="2.6" fill="${c}"/>
      <path d="M68 62 C78 55 102 55 112 62" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>
      <!-- Symmetrical Ears with Paisley Swirls -->
      <path d="M68 64 C46 58 34 74 40 95 C44 109 58 112 68 102" stroke="${c}" stroke-width="1.6" fill="${fill}" stroke-linecap="round"/>
      <path d="M47 78 C43 86 48 96 56 96 C60 96 61 90 57 87" stroke="${c}" stroke-width="1" stroke-linecap="round"/>
      <path d="M112 64 C134 58 146 74 140 95 C136 109 122 112 112 102" stroke="${c}" stroke-width="1.6" fill="${fill}" stroke-linecap="round"/>
      <path d="M133 78 C137 86 132 96 124 96 C120 96 119 90 123 87" stroke="${c}" stroke-width="1" stroke-linecap="round"/>
      <!-- Forehead, Tripundra Tilak & Eyes -->
      <path d="M68 64 C66 80 71 96 81 102" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M112 64 C114 80 109 96 99 102" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M83 68 Q90 66 97 68 M84 72 Q90 70 96 72" stroke="${c}" stroke-width="1.1" stroke-linecap="round"/>
      <circle cx="90" cy="76" r="2" fill="${c}"/>
      <path d="M74 82 Q79 79 84 82" stroke="${c}" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M96 82 Q101 79 106 82" stroke="${c}" stroke-width="1.3" stroke-linecap="round"/>
      <!-- Auspicious Vamamukhi Curved Trunk -->
      <path d="M84 86 C82 104 80 120 68 124 C59 127 54 119 60 113 C64 110 69 113 68 117" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M96 86 C94 108 90 134 69 136 C56 137 47 128 50 116" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>
      <!-- Trunk Bands & Tusks -->
      <path d="M85 98 Q90 100 94 98 M83 108 Q88 110 92 108" stroke="${c}" stroke-width="1" stroke-linecap="round"/>
      <path d="M76 99 C72 105 70 107 67 107" stroke="${c}" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M104 99 C108 105 111 107 114 104" stroke="${c}" stroke-width="1.3" stroke-linecap="round"/>
      <!-- Garland & Lotus Base -->
      <path d="M62 138 C76 150 104 150 118 138" stroke="${c}" stroke-width="1.3" stroke-dasharray="3 3" stroke-linecap="round"/>
      <path d="M90 148 C84 156 86 162 90 164 C94 162 96 156 90 148 Z" fill="${c}" fill-opacity="0.75"/>
      <circle cx="74" cy="146" r="2" fill="${c}"/>
      <circle cx="106" cy="146" r="2" fill="${c}"/>
    </svg>`;
  }

  /**
   * Complex Indian Henna, Paisley, Toran & Lotus Mandala SVG Decorations
   */
  function getIndianDoodleDecorations(themeId, accentColor) {
    const c = accentColor || '#EBB848';
    const fill = hexToRgba(c, 0.14);

    // Complex Henna & Paisley Corner Doodle
    const cornerSvg = `<svg viewBox="0 0 140 140" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-full h-full">
      <path d="M6 6H132M6 6V132" stroke="${c}" stroke-width="1.4" stroke-opacity="0.75"/>
      <path d="M14 14H98M14 14V98" stroke="${c}" stroke-width="0.9" stroke-dasharray="3 4" stroke-opacity="0.5"/>
      <!-- Central Paisley Boteh Doodle -->
      <path d="M20 20 C56 18 76 38 66 64 C56 76 34 74 26 56 C20 42 26 28 20 20 Z" fill="${fill}" stroke="${c}" stroke-width="1.3"/>
      <path d="M32 32 C48 32 54 44 48 54 C42 60 34 56 34 48 C34 42 40 40 42 44" stroke="${c}" stroke-width="1.1" stroke-linecap="round"/>
      <!-- Scalloped Henna Petals -->
      <path d="M72 16 C82 26 94 26 104 16 M16 72 C26 82 26 94 16 104" stroke="${c}" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M64 34 Q78 36 82 22 M34 64 Q36 78 22 82" stroke="${c}" stroke-width="1" stroke-linecap="round"/>
      <!-- Kolam Dots & Lotus Buds -->
      <circle cx="20" cy="20" r="3.5" fill="${c}"/>
      <circle cx="88" cy="18" r="2.2" fill="${c}" fill-opacity="0.8"/>
      <circle cx="18" cy="88" r="2.2" fill="${c}" fill-opacity="0.8"/>
      <circle cx="114" cy="14" r="1.8" fill="${c}" fill-opacity="0.6"/>
      <circle cx="14" cy="114" r="1.8" fill="${c}" fill-opacity="0.6"/>
      <circle cx="62" cy="62" r="2.4" fill="${c}" fill-opacity="0.75"/>
    </svg>`;

    // Complex Toran / Marigold / Diya Garland Divider
    const dividerSvg =
      themeId === 'haldi-utsav' || themeId === 'temple-gold'
        ? `<svg viewBox="0 0 360 44" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-72 h-10 mx-auto">
            <path d="M12 10 Q68 30 124 10 Q180 32 236 10 Q292 30 348 10" stroke="${c}" stroke-width="1.2" stroke-opacity="0.75"/>
            <path d="M12 10 Q68 20 124 10 Q180 22 236 10 Q292 20 348 10" stroke="${c}" stroke-width="0.8" stroke-dasharray="2 3" stroke-opacity="0.5"/>
            <!-- Hanging Temple Bells & Marigolds -->
            <circle cx="68" cy="24" r="5.5" fill="${fill}" stroke="${c}" stroke-width="1.2"/>
            <circle cx="180" cy="26" r="7" fill="${fill}" stroke="${c}" stroke-width="1.4"/>
            <circle cx="180" cy="26" r="2.5" fill="${c}"/>
            <circle cx="292" cy="24" r="5.5" fill="${fill}" stroke="${c}" stroke-width="1.2"/>
            <path d="M124 10 L124 22 M236 10 L236 22" stroke="${c}" stroke-width="1"/>
            <circle cx="124" cy="25" r="3" fill="${c}" fill-opacity="0.8"/>
            <circle cx="236" cy="25" r="3" fill="${c}" fill-opacity="0.8"/>
          </svg>`
        : `<svg viewBox="0 0 360 40" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-72 h-9 mx-auto">
            <line x1="12" y1="20" x2="130" y2="20" stroke="${c}" stroke-width="1" stroke-opacity="0.55"/>
            <line x1="230" y1="20" x2="348" y2="20" stroke="${c}" stroke-width="1" stroke-opacity="0.55"/>
            <!-- Intricate Lotus & Paisley Motif -->
            <path d="M180 4 C188 14 188 26 180 36 C172 26 172 14 180 4 Z" fill="${fill}" stroke="${c}" stroke-width="1.3"/>
            <path d="M180 20 C168 10 156 12 150 20 C156 28 168 30 180 20 Z" fill="${fill}" stroke="${c}" stroke-width="1.1"/>
            <path d="M180 20 C192 10 204 12 210 20 C204 28 192 30 180 20 Z" fill="${fill}" stroke="${c}" stroke-width="1.1"/>
            <path d="M144 20 C138 14 132 15 130 20 C132 25 138 26 144 20 Z" stroke="${c}" stroke-width="1"/>
            <path d="M216 20 C222 14 228 15 230 20 C228 25 222 26 216 20 Z" stroke="${c}" stroke-width="1"/>
            <circle cx="180" cy="20" r="3" fill="${c}"/>
          </svg>`;

    // Intricate 16-Petal Henna Paisley Mandala Halo
    const heroHaloSvg = `<svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-full h-full mandala-spin">
      <circle cx="200" cy="200" r="190" stroke="${c}" stroke-width="1" stroke-dasharray="3 6" stroke-opacity="0.5"/>
      <circle cx="200" cy="200" r="172" stroke="${c}" stroke-width="1.1" stroke-opacity="0.35"/>
      <circle cx="200" cy="200" r="142" stroke="${c}" stroke-width="0.9" stroke-dasharray="5 4" stroke-opacity="0.35"/>
      <g stroke="${c}" stroke-width="1" stroke-opacity="0.42" fill="${fill}">
        <path d="M200 14 C212 36 212 48 200 58 C188 48 188 36 200 14 Z"/>
        <path d="M200 14 C212 36 212 48 200 58 C188 48 188 36 200 14 Z" transform="rotate(22.5 200 200)"/>
        <path d="M200 14 C212 36 212 48 200 58 C188 48 188 36 200 14 Z" transform="rotate(45 200 200)"/>
        <path d="M200 14 C212 36 212 48 200 58 C188 48 188 36 200 14 Z" transform="rotate(67.5 200 200)"/>
        <path d="M200 14 C212 36 212 48 200 58 C188 48 188 36 200 14 Z" transform="rotate(90 200 200)"/>
        <path d="M200 14 C212 36 212 48 200 58 C188 48 188 36 200 14 Z" transform="rotate(112.5 200 200)"/>
        <path d="M200 14 C212 36 212 48 200 58 C188 48 188 36 200 14 Z" transform="rotate(135 200 200)"/>
        <path d="M200 14 C212 36 212 48 200 58 C188 48 188 36 200 14 Z" transform="rotate(157.5 200 200)"/>
        <path d="M200 14 C212 36 212 48 200 58 C188 48 188 36 200 14 Z" transform="rotate(180 200 200)"/>
        <path d="M200 14 C212 36 212 48 200 58 C188 48 188 36 200 14 Z" transform="rotate(202.5 200 200)"/>
        <path d="M200 14 C212 36 212 48 200 58 C188 48 188 36 200 14 Z" transform="rotate(225 200 200)"/>
        <path d="M200 14 C212 36 212 48 200 58 C188 48 188 36 200 14 Z" transform="rotate(247.5 200 200)"/>
        <path d="M200 14 C212 36 212 48 200 58 C188 48 188 36 200 14 Z" transform="rotate(270 200 200)"/>
        <path d="M200 14 C212 36 212 48 200 58 C188 48 188 36 200 14 Z" transform="rotate(292.5 200 200)"/>
        <path d="M200 14 C212 36 212 48 200 58 C188 48 188 36 200 14 Z" transform="rotate(315 200 200)"/>
        <path d="M200 14 C212 36 212 48 200 58 C188 48 188 36 200 14 Z" transform="rotate(337.5 200 200)"/>
      </g>
    </svg>`;

    return { cornerSvg, dividerSvg, heroHaloSvg };
  }

  /**
   * Generates crisp offline-safe inline SVG data URI illustrations for default hero/gallery cards
   */
  function createSvgPhotoDataUri(variant, colors, label) {
    const bg1 = (colors && colors.bgAlt) || '#3B0B14';
    const bg2 = (colors && colors.bg) || '#2A070D';
    const acc = (colors && colors.accent) || '#D4AF37';
    const txt = (colors && colors.text) || '#F9F1E2';

    const scenes = {
      rings: `<circle cx="185" cy="195" r="46" stroke="${acc}" stroke-width="5" fill="none"/>
              <circle cx="235" cy="195" r="46" stroke="${acc}" stroke-width="5" fill="none" opacity="0.88"/>
              <polygon points="235,140 244,151 235,160 226,151" fill="#fff" opacity="0.9"/>`,
      palace: `<path d="M90 270H330M115 270V195H305V270" stroke="${acc}" stroke-width="2" fill="${acc}" fill-opacity="0.08"/>
               <path d="M165 195C165 155 210 125 210 125C210 125 255 155 255 195" stroke="${acc}" stroke-width="2.5" fill="${acc}" fill-opacity="0.14"/>
               <path d="M125 195C125 170 145 155 145 155C145 155 165 170 165 195" stroke="${acc}" stroke-width="1.8" fill="none"/>
               <path d="M255 195C255 170 275 155 275 155C275 155 295 170 295 195" stroke="${acc}" stroke-width="1.8" fill="none"/>
               <circle cx="210" cy="86" r="16" fill="${acc}" fill-opacity="0.28"/>`,
      floral: `<path d="M210 275C210 210 185 160 145 125M210 275C210 205 245 160 275 130" stroke="${acc}" stroke-width="2.2" fill="none"/>
               <circle cx="145" cy="125" r="22" fill="${acc}" fill-opacity="0.2" stroke="${acc}" stroke-width="1.5"/>
               <circle cx="275" cy="130" r="18" fill="${acc}" fill-opacity="0.2" stroke="${acc}" stroke-width="1.5"/>
               <circle cx="210" cy="165" r="26" fill="${acc}" fill-opacity="0.25" stroke="${acc}" stroke-width="1.5"/>`,
      toast: `<path d="M160 125H192L184 195H168L160 125ZM176 195V255M158 255H194" stroke="${acc}" stroke-width="2.2" fill="${acc}" fill-opacity="0.14"/>
              <path d="M228 125H260L252 195H236L228 125ZM244 195V255M226 255H262" stroke="${acc}" stroke-width="2.2" fill="${acc}" fill-opacity="0.14"/>
              <circle cx="210" cy="108" r="3" fill="${acc}"/><circle cx="198" cy="96" r="2" fill="${acc}"/><circle cx="224" cy="94" r="2" fill="${acc}"/>`,
      ganesha: `<circle cx="210" cy="160" r="82" stroke="${acc}" stroke-width="1.2" stroke-dasharray="3 5" stroke-opacity="0.5"/>
                <path d="M192 120 L210 92 L228 120 Z" stroke="${acc}" stroke-width="2" fill="${acc}" fill-opacity="0.18"/>
                <path d="M184 128 C156 120 144 140 152 166 C158 182 174 184 184 172" stroke="${acc}" stroke-width="2" fill="${acc}" fill-opacity="0.14"/>
                <path d="M236 128 C264 120 276 140 268 166 C262 182 246 184 236 172" stroke="${acc}" stroke-width="2" fill="${acc}" fill-opacity="0.14"/>
                <path d="M202 154 C198 182 192 212 174 214 C160 215 154 202 164 194" stroke="${acc}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
                <path d="M218 154 C214 188 206 226 175 228" stroke="${acc}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
                <circle cx="210" cy="138" r="3" fill="${acc}"/>`,
      mehendi: `<g stroke="${acc}" stroke-width="1.8" fill="${acc}" fill-opacity="0.12">
                  <path d="M210 250 C162 240 146 196 168 156 C188 120 226 112 242 140 C252 160 236 182 216 176 C202 172 204 152 218 154"/>
                  <circle cx="210" cy="158" r="46" stroke-dasharray="4 6"/>
                  <path d="M148 165 Q130 140 150 118 Q170 135 162 158"/>
                  <path d="M272 165 Q290 140 270 118 Q250 135 258 158"/>
                </g>`,
      mandap: `<path d="M110 265H310M135 265V145M285 265V145M122 145H298" stroke="${acc}" stroke-width="2.2" fill="none"/>
               <path d="M135 145 Q172 170 210 145 Q248 170 285 145" stroke="${acc}" stroke-width="1.8" fill="${acc}" fill-opacity="0.16"/>
               <path d="M170 265 V195 C170 175 210 158 210 158 C210 158 250 175 250 195 V265" stroke="${acc}" stroke-width="1.8" fill="${acc}" fill-opacity="0.1"/>
               <path d="M202 245 Q210 220 218 245 Z" fill="${acc}" fill-opacity="0.8"/>`,
      diya: `<path d="M148 210 Q210 252 272 210 Q242 222 210 222 Q178 222 148 210 Z" fill="${acc}" fill-opacity="0.24" stroke="${acc}" stroke-width="2"/>
             <path d="M210 120 C226 150 226 176 210 190 C194 176 194 150 210 120 Z" fill="${acc}" fill-opacity="0.55" stroke="${acc}" stroke-width="1.8"/>
             <circle cx="210" cy="162" r="42" stroke="${acc}" stroke-dasharray="3 6" stroke-opacity="0.5" fill="none"/>`
    };

    const scene = scenes[variant] || scenes.rings;
    const safeLabel = (label || 'Memories')
      .toUpperCase()
      .replace(/&/g, '&amp;')
      .replace(/[<>"']/g, '');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 340">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </linearGradient>
      </defs>
      <rect width="420" height="340" fill="url(#g)"/>
      <rect x="16" y="16" width="388" height="308" fill="none" stroke="${acc}" stroke-opacity="0.4" stroke-width="1.2"/>
      <rect x="24" y="24" width="372" height="292" fill="none" stroke="${acc}" stroke-opacity="0.2" stroke-dasharray="4 6" stroke-width="1"/>
      ${scene}
      <text x="210" y="302" text-anchor="middle" fill="${txt}" fill-opacity="0.78" font-family="Georgia, serif" font-size="14" letter-spacing="3">${safeLabel}</text>
    </svg>`;
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  }

  Atelier.Themes = {
    PRESETS,
    FONT_PAIRINGS,
    INTENSITY_CONFIG,
    getGoogleFontsLink,
    resolveTheme,
    getThemeDecorations,
    getGaneshaDoodleSvg,
    createSvgPhotoDataUri,
    hexToRgba
  };
})(window);
