(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});

  const SYNTH_PRESETS = {
    canon: {
      id: 'canon',
      label: 'Canon in D (Harp & Strings)'
    },
    waltz: {
      id: 'waltz',
      label: 'Moonlight Waltz (Soft Piano)'
    },
    sitar: {
      id: 'sitar',
      label: 'Raag Yaman (Royal Strings)'
    }
  };

  /**
   * Background audio runtime (plays cleanly on entrance/interaction when enabled, with zero floating music window).
   */
  function getEmbeddedMusicRuntime() {
    return `
      function createMusicController(cfg) {
        if (!cfg || !cfg.enabled) return null;
        var isPlaying = false;
        var ctx = null;
        var masterGain = null;
        var timerId = null;
        var stepIdx = 0;
        var audioEl = null;

        function ensureAudioCtx() {
          if (ctx) return ctx;
          var AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          ctx = new AC();
          masterGain = ctx.createGain();
          masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
          masterGain.connect(ctx.destination);
          return ctx;
        }

        function playSoftNote(freq, dur, vol, type) {
          if (!ctx || !masterGain) return;
          var now = ctx.currentTime;
          var osc = ctx.createOscillator();
          var oscHarm = ctx.createOscillator();
          var filter = ctx.createBiquadFilter();
          var env = ctx.createGain();

          osc.type = type || 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          oscHarm.type = 'sine';
          oscHarm.frequency.setValueAtTime(freq * 2, now);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1650, now);
          filter.frequency.exponentialRampToValueAtTime(420, now + dur);

          var harmGain = ctx.createGain();
          harmGain.gain.setValueAtTime(0.18, now);

          env.gain.setValueAtTime(0.0001, now);
          env.gain.linearRampToValueAtTime(vol || 0.12, now + 0.04);
          env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

          osc.connect(filter);
          oscHarm.connect(harmGain);
          harmGain.connect(filter);
          filter.connect(env);
          env.connect(masterGain);

          osc.start(now);
          oscHarm.start(now);
          osc.stop(now + dur + 0.05);
          oscHarm.stop(now + dur + 0.05);
        }

        var PATTERNS = {
          canon: {
            tempoMs: 520,
            chords: [
              [293.66, 369.99, 440.0, 587.33],
              [220.0, 277.18, 329.63, 440.0],
              [246.94, 293.66, 369.99, 493.88],
              [185.0, 220.0, 277.18, 369.99],
              [196.0, 246.94, 293.66, 392.0],
              [146.83, 220.0, 293.66, 369.99],
              [196.0, 246.94, 392.0, 493.88],
              [220.0, 277.18, 329.63, 440.0]
            ]
          },
          waltz: {
            tempoMs: 460,
            chords: [
              [174.61, 261.63, 349.23, 440.0],
              [164.81, 261.63, 329.63, 392.0],
              [146.83, 220.0, 293.66, 349.23],
              [233.08, 293.66, 349.23, 466.16],
              [196.0, 246.94, 349.23, 392.0],
              [130.81, 261.63, 329.63, 392.0]
            ]
          },
          sitar: {
            tempoMs: 560,
            chords: [
              [130.81, 196.0, 261.63, 329.63, 369.99, 440.0],
              [130.81, 196.0, 293.66, 369.99, 493.88, 523.25],
              [130.81, 196.0, 329.63, 369.99, 440.0, 493.88],
              [130.81, 196.0, 261.63, 293.66, 329.63, 392.0]
            ]
          }
        };

        function startSynthLoop() {
          var ac = ensureAudioCtx();
          if (!ac) return;
          if (ac.state === 'suspended') {
            ac.resume().catch(function () {});
          }
          masterGain.gain.cancelScheduledValues(ac.currentTime);
          masterGain.gain.linearRampToValueAtTime(0.65, ac.currentTime + 0.6);

          var preset = PATTERNS[cfg.synthPreset] || PATTERNS.canon;
          if (timerId) clearInterval(timerId);

          function tick() {
            if (!isPlaying) return;
            var chordIdx = Math.floor(stepIdx / 4) % preset.chords.length;
            var chord = preset.chords[chordIdx];
            var notePos = stepIdx % 4;
            if (notePos === 0) {
              playSoftNote(chord[0] * 0.5, 2.2, 0.14, 'sine');
            }
            var note = chord[notePos % chord.length];
            playSoftNote(note, 1.45, 0.11, 'triangle');
            if (cfg.synthPreset === 'sitar' && notePos === 2 && chord[4]) {
              playSoftNote(chord[4], 1.2, 0.08, 'sine');
            }
            stepIdx++;
          }

          tick();
          timerId = setInterval(tick, preset.tempoMs);
        }

        function play() {
          if (isPlaying) return;
          if (cfg.source === 'custom' && cfg.customUrl) {
            if (!audioEl) {
              audioEl = new Audio(cfg.customUrl);
              audioEl.loop = true;
              audioEl.volume = 0.72;
              audioEl.addEventListener('error', function () {
                audioEl = null;
                startSynthLoop();
              });
            }
            audioEl.play().then(function () {
              isPlaying = true;
            }).catch(function () {
              startSynthLoop();
              isPlaying = true;
            });
          } else {
            startSynthLoop();
            isPlaying = true;
          }
        }

        return {
          tryAutoStart: play
        };
      }
    `;
  }

  Atelier.Music = {
    SYNTH_PRESETS,
    getEmbeddedMusicRuntime
  };
})(window);
