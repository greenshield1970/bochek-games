/* Rush Hour Loop - gentle original sounds, synthesized in code with Web Audio.
 * No audio files, no network. Starts only after the first tap or key press.
 */
(function (root) {
  'use strict';
  var ctx = null, master = null, musicGain = null, sfxGain = null;
  var state = { sound: true, music: true, honk: true };
  var lastHonk = 0, musicTimer = null, musicNodes = null, currentWorld = 1, musicOn = false;

  function ensure() {
    if (ctx) return true;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { return false; }
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.8; sfxGain.connect(master);
    musicGain = ctx.createGain(); musicGain.gain.value = 0.0; musicGain.connect(master);
    return true;
  }
  function unlock() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
  }
  function tone(freq, t0, dur, type, vol, dest, slideTo) {
    if (!ctx) return;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.03, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || sfxGain);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(t0, dur, volFrom, volTo, freqFrom, freqTo) {
    if (!ctx) return;
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.9;
    f.frequency.setValueAtTime(freqFrom, t0); f.frequency.exponentialRampToValueAtTime(freqTo, t0 + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(volFrom, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0001, volTo), t0 + dur);
    src.connect(f); f.connect(g); g.connect(sfxGain); src.start(t0); src.stop(t0 + dur + 0.02);
  }
  function now() { return ctx ? ctx.currentTime : 0; }

  var api = {
    configure: function (s) {
      state.sound = !!s.sound; state.music = !!s.music; state.honk = s.honk !== false;
      if (ctx) {
        sfxGain.gain.value = state.sound ? 0.8 : 0;
        musicGain.gain.value = state.music && musicOn ? 0.16 : 0;
      }
    },
    unlock: unlock,
    tap: function () { if (!state.sound || !ensure() || ctx.state !== 'running') return; var t = now(); tone(520, t, 0.09, 'triangle', 0.16, null, 640); },
    whoosh: function () { if (!state.sound || !ensure() || ctx.state !== 'running') return; var t = now(); noise(t, 0.38, 0.22, 0.001, 500, 2400); tone(220, t, 0.28, 'sine', 0.07, null, 420); },
    blocked: function () {
      if (!state.honk || !state.sound || !ensure() || ctx.state !== 'running') return;
      var t = now(); if (t - lastHonk < 2) return; lastHonk = t;
      // One short, soft two-tone honk.
      tone(330, t, 0.16, 'triangle', 0.12); tone(262, t + 0.02, 0.16, 'triangle', 0.1);
    },
    seated: function (indexInVehicle, cap) {
      if (!state.sound || !ensure() || ctx.state !== 'running') return;
      var k = Math.max(0, Math.min(1, indexInVehicle / Math.max(1, cap)));
      var f = 440 * Math.pow(2, k * 0.55);
      tone(f, now(), 0.11, 'sine', 0.2, null, f * 1.18);
      tone(f * 2, now(), 0.07, 'triangle', 0.05);
    },
    win: function () {
      if (!state.sound || !ensure() || ctx.state !== 'running') return;
      var t = now();
      [[523.25, 0], [659.25, 0.14], [783.99, 0.28], [1046.5, 0.44]].forEach(function (n, i) {
        tone(n[0], t + n[1], i === 3 ? 0.55 : 0.3, 'triangle', 0.17);
        tone(n[0] / 2, t + n[1], i === 3 ? 0.55 : 0.3, 'sine', 0.07);
      });
    },
    undo: function () { if (!state.sound || !ensure() || ctx.state !== 'running') return; var t = now(); tone(440, t, 0.1, 'sine', 0.13, null, 300); },
    hint: function () { if (!state.sound || !ensure() || ctx.state !== 'running') return; var t = now(); tone(660, t, 0.12, 'sine', 0.12); tone(880, t + 0.1, 0.18, 'sine', 0.12); },
    booster: function () { if (!state.sound || !ensure() || ctx.state !== 'running') return; var t = now(); tone(400, t, 0.16, 'triangle', 0.12, null, 760); },

    // Gentle ambient bed per world: slow soft chords. One tap to mute (Settings or Pause).
    music: function (world) {
      currentWorld = world || 1;
      if (!ensure()) return;
      musicOn = true;
      if (ctx.state !== 'running') return;
      if (musicTimer) return;
      musicGain.gain.setTargetAtTime(state.music ? 0.16 : 0, ctx.currentTime, 0.4);
      var chords = {
        1: [196.0, 246.94, 293.66, 329.63],
        2: [220.0, 261.63, 329.63, 392.0],
        3: [174.61, 220.0, 261.63, 329.63],
        4: [196.0, 293.66, 369.99, 440.0],
        5: [164.81, 196.0, 246.94, 293.66],
        6: [261.63, 329.63, 392.0, 493.88]
      };
      var step = 0;
      function playChord() {
        if (!ctx) return;
        var ch = chords[currentWorld] || chords[1];
        var t = ctx.currentTime + 0.05;
        var rot = step % 4;
        for (var i = 0; i < ch.length; i++) {
          var f = ch[(i + rot) % ch.length];
          var o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'sine'; o.frequency.value = f;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.05, t + 1.6);
          g.gain.linearRampToValueAtTime(0.0001, t + 6.4);
          o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 6.6);
        }
        step++;
      }
      playChord();
      musicTimer = setInterval(playChord, 5200);
    },
    setWorld: function (world) { currentWorld = world || 1; },
    musicStop: function () {
      musicOn = false;
      if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    },
    musicPause: function () { if (ctx && musicTimer) { clearInterval(musicTimer); musicTimer = null; } },
    musicResume: function () { if (ctx && musicOn && !musicTimer) { api.music(currentWorld); } },
    suspend: function () { if (ctx && ctx.state === 'running') { try { ctx.suspend(); } catch (e) {} } if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } },
    resume: function () { if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} } if (ctx && musicOn && !musicTimer) { api.music(currentWorld); } },
    isRunning: function () { return !!(ctx && ctx.state === 'running'); }
  };
  root.RHL = root.RHL || {};
  root.RHL.audio = api;
})(typeof self !== 'undefined' ? self : this);
