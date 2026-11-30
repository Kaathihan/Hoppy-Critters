(function (root) {
  'use strict';

  var EduGames = (root.EduGames = root.EduGames || {});

  var CUE_COOLDOWNS = {
    hop: 45,
    correct: 60,
    door_open: 80,
    oops: 80,
    star: 40,
    level_up: 80,
    bubble: 35,
    rocket: 80,
    click: 30
  };

  // 16-step cheerful C-major pentatonic marimba loop (~104 BPM)
  var BGM_MELODY = [
    523.25, 659.25, 783.99, 880.0,
    783.99, 659.25, 587.33, 659.25,
    523.25, 587.33, 659.25, 783.99,
    880.0, 783.99, 659.25, 523.25
  ];

  // Bass notes kept well below 260 Hz so SFX retain clean mid/high headroom
  var BGM_BASS = [
    130.81, 0, 98.0, 0,
    110.0, 0, 87.31, 0,
    130.81, 0, 98.0, 0,
    87.31, 0, 98.0, 0
  ];

  var BGM_STEP_SEC = 0.288;

  var ctx = null;
  var masterGain = null;
  var sfxGain = null;
  var bgmGain = null;
  var compressor = null;
  var noiseBuffer = null;

  var muted = false;
  var bgmEnabled = true;
  var unlocked = false;
  var ducked = false;
  var lastPlayMs = Object.create(null);

  var bgmTimer = null;
  var bgmStep = 0;
  var bgmNextTime = 0;

  function getAudioContextCtor() {
    try {
      if (typeof root.AudioContext === 'function') return root.AudioContext;
      if (typeof root.webkitAudioContext === 'function') return root.webkitAudioContext;
    } catch (_) {
      return null;
    }
    return null;
  }

  function ensureNoiseBuffer() {
    if (!ctx || noiseBuffer) return;
    try {
      var sampleRate = ctx.sampleRate || 44100;
      var length = Math.max(1, Math.floor(sampleRate * 0.5));
      var buf = ctx.createBuffer(1, length, sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      noiseBuffer = buf;
    } catch (_) {
      noiseBuffer = null;
    }
  }

  function ensureGraph() {
    if (ctx) return true;
    var AudioCtx = getAudioContextCtor();
    if (!AudioCtx) return false;
    try {
      ctx = new AudioCtx();
      compressor = ctx.createDynamicsCompressor();
      if (compressor.threshold) compressor.threshold.value = -14;
      if (compressor.knee) compressor.knee.value = 12;
      if (compressor.ratio) compressor.ratio.value = 6;
      if (compressor.attack) compressor.attack.value = 0.003;
      if (compressor.release) compressor.release.value = 0.15;

      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.85;

      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.78;

      bgmGain = ctx.createGain();
      bgmGain.gain.value = !muted && bgmEnabled ? 0.15 : 0;

      sfxGain.connect(compressor);
      bgmGain.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      ensureNoiseBuffer();
      return true;
    } catch (_) {
      ctx = null;
      masterGain = null;
      sfxGain = null;
      bgmGain = null;
      compressor = null;
      return false;
    }
  }

  function setGainSmooth(gainNode, value) {
    if (!ctx || !gainNode || !gainNode.gain) return;
    try {
      var now = ctx.currentTime || 0;
      if (typeof gainNode.gain.cancelScheduledValues === 'function') {
        gainNode.gain.cancelScheduledValues(now);
      }
      if (typeof gainNode.gain.setValueAtTime === 'function') {
        gainNode.gain.setValueAtTime(value, now);
      } else {
        gainNode.gain.value = value;
      }
    } catch (_) {}
  }

  function playToneOnBus(bus, type, fStart, fEnd, delay, dur, peakGain, lpfHz) {
    if (!ctx || !bus) return;
    try {
      var t0 = (ctx.currentTime || 0) + (delay || 0);
      var safeDur = Math.max(0.02, dur || 0.1);
      var t1 = t0 + safeDur;

      var osc = ctx.createOscillator();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(Math.max(20, fStart), t0);
      if (fEnd && fEnd !== fStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), t1);
      }

      var env = ctx.createGain();
      var attackTime = Math.min(0.01, safeDur * 0.18);
      if (attackTime < 0.002) attackTime = 0.002;
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(Math.max(0.001, peakGain || 0.25), t0 + attackTime);
      env.gain.exponentialRampToValueAtTime(0.0001, t1);

      if (lpfHz && typeof ctx.createBiquadFilter === 'function') {
        var filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(lpfHz, t0);
        osc.connect(filter);
        filter.connect(env);
      } else {
        osc.connect(env);
      }

      env.connect(bus);
      osc.start(t0);
      osc.stop(t1 + 0.01);
    } catch (_) {}
  }

  function playTone(type, fStart, fEnd, delay, dur, peakGain, lpfHz) {
    playToneOnBus(sfxGain, type, fStart, fEnd, delay, dur, peakGain, lpfHz);
  }

  function playNoiseBurst(filterType, fStart, fEnd, delay, dur, peakGain, qVal) {
    if (!ctx || !sfxGain || !noiseBuffer) return;
    try {
      var t0 = (ctx.currentTime || 0) + (delay || 0);
      var safeDur = Math.max(0.015, dur || 0.05);
      var t1 = t0 + safeDur;

      var src = ctx.createBufferSource();
      src.buffer = noiseBuffer;

      var filter = ctx.createBiquadFilter();
      filter.type = filterType || 'lowpass';
      filter.frequency.setValueAtTime(Math.max(40, fStart), t0);
      if (fEnd && fEnd !== fStart) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), t1);
      }
      if (qVal && filter.Q) {
        filter.Q.setValueAtTime(qVal, t0);
      }

      var env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(Math.max(0.001, peakGain || 0.15), t0 + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, t1);

      src.connect(filter);
      filter.connect(env);
      env.connect(sfxGain);

      src.start(t0);
      src.stop(t1 + 0.01);
    } catch (_) {}
  }

  function synthesizeCue(cue) {
    if (!ctx || !sfxGain) return;
    switch (cue) {
      case 'hop':
        playTone('triangle', 220, 520, 0, 0.095, 0.35, 2200);
        break;
      case 'correct':
        playTone('sine', 523.25, 523.25, 0, 0.22, 0.30, 3200);
        playTone('sine', 659.25, 659.25, 0.055, 0.22, 0.30, 3200);
        playTone('sine', 783.99, 783.99, 0.11, 0.26, 0.32, 3400);
        playTone('triangle', 1318.51, 1318.51, 0.11, 0.16, 0.10, 3600);
        break;
      case 'door_open':
        playTone('triangle', 190, 340, 0, 0.055, 0.24, 1800);
        playTone('sine', 523.25, 523.25, 0.04, 0.20, 0.25, 3400);
        playTone('sine', 659.25, 659.25, 0.085, 0.20, 0.25, 3400);
        playTone('sine', 783.99, 783.99, 0.13, 0.22, 0.26, 3600);
        playTone('sine', 1046.5, 1046.5, 0.175, 0.26, 0.28, 3800);
        break;
      case 'oops':
        playTone('triangle', 330, 196, 0, 0.18, 0.28, 850);
        playTone('sine', 247, 165, 0.02, 0.16, 0.18, 800);
        break;
      case 'star':
        playTone('sine', 987.77, 987.77, 0, 0.08, 0.26, 4000);
        playTone('sine', 1318.51, 1318.51, 0.055, 0.20, 0.30, 4400);
        playTone('sine', 2637.02, 2637.02, 0.055, 0.12, 0.08, 4800);
        break;
      case 'level_up':
        playTone('triangle', 523.25, 523.25, 0, 0.18, 0.26, 3200);
        playTone('triangle', 659.25, 659.25, 0.08, 0.18, 0.26, 3200);
        playTone('triangle', 783.99, 783.99, 0.16, 0.18, 0.28, 3400);
        playTone('triangle', 1046.5, 1046.5, 0.25, 0.38, 0.28, 3800);
        playTone('sine', 1318.51, 1318.51, 0.25, 0.38, 0.22, 4200);
        break;
      case 'bubble':
        playTone('sine', 420, 1040, 0, 0.065, 0.30, 3200);
        playNoiseBurst('bandpass', 1600, 2200, 0.005, 0.025, 0.12, 2.5);
        break;
      case 'rocket':
        playNoiseBurst('lowpass', 260, 1900, 0, 0.36, 0.24, 1.2);
        playTone('triangle', 160, 660, 0, 0.32, 0.24, 2400);
        break;
      case 'click':
        playTone('sine', 680, 420, 0, 0.038, 0.24, 2600);
        break;
      default:
        break;
    }
  }

  function scheduleBgmNotes() {
    if (!ctx || !bgmGain || muted || !bgmEnabled) return;
    var now = ctx.currentTime || 0;
    if (typeof now !== 'number' || !isFinite(now)) return;
    if (bgmNextTime < now) {
      bgmNextTime = now + 0.02;
    }
    while (bgmNextTime < now + 0.25) {
      var idx = bgmStep % BGM_MELODY.length;
      var melFreq = BGM_MELODY[idx];
      var bassFreq = BGM_BASS[idx];
      var delay = Math.max(0, bgmNextTime - now);
      if (melFreq > 0) {
        playToneOnBus(bgmGain, 'triangle', melFreq, melFreq, delay, 0.20, 0.065, 1500);
        playToneOnBus(bgmGain, 'sine', melFreq, melFreq, delay, 0.18, 0.04, 1600);
      }
      if (bassFreq > 0) {
        playToneOnBus(bgmGain, 'sine', bassFreq, bassFreq, delay, 0.36, 0.08, 420);
      }
      bgmNextTime += BGM_STEP_SEC;
      bgmStep = (bgmStep + 1) % BGM_MELODY.length;
    }
  }

  function stopBgmScheduler() {
    if (bgmTimer !== null && typeof clearInterval === 'function') {
      try {
        clearInterval(bgmTimer);
      } catch (_) {}
    }
    bgmTimer = null;
    setGainSmooth(bgmGain, 0);
  }

  function startBgmScheduler() {
    if (muted || !bgmEnabled || !unlocked) return;
    if (!ensureGraph() || !ctx) return;
    setGainSmooth(bgmGain, 0.15);
    if (bgmTimer !== null) return;
    var now = ctx.currentTime || 0;
    bgmNextTime = (typeof now === 'number' && isFinite(now) ? now : 0) + 0.03;
    scheduleBgmNotes();
    if (typeof setInterval === 'function') {
      bgmTimer = setInterval(scheduleBgmNotes, 100);
    }
  }

  function unlock() {
    unlocked = true;
    if (!ensureGraph() || !ctx) {
      return false;
    }
    try {
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        var p = ctx.resume();
        if (p && typeof p.catch === 'function') {
          p.catch(function () {});
        }
      }
    } catch (_) {}

    if (bgmEnabled && !muted) {
      startBgmScheduler();
    }
    return true;
  }

  function setMuted(val) {
    muted = Boolean(val);
    setGainSmooth(masterGain, muted ? 0 : 0.85);
    if (muted) {
      stopBgmScheduler();
    } else if (bgmEnabled && unlocked) {
      startBgmScheduler();
    }
    return muted;
  }

  function setBgmEnabled(val) {
    bgmEnabled = Boolean(val);
    if (!bgmEnabled) {
      stopBgmScheduler();
    } else if (!muted && unlocked) {
      startBgmScheduler();
    }
    return bgmEnabled;
  }

  function setDucking(active) {
    ducked = Boolean(active);
    setGainSmooth(sfxGain, ducked ? 0.26 : 0.78);
    if (!muted && bgmEnabled) {
      setGainSmooth(bgmGain, ducked ? 0.04 : 0.15);
    } else {
      setGainSmooth(bgmGain, 0);
    }
    return ducked;
  }

  function isMuted() {
    return muted;
  }

  function isBgmEnabled() {
    return bgmEnabled;
  }

  function play(cue) {
    if (typeof cue !== 'string' || !Object.prototype.hasOwnProperty.call(CUE_COOLDOWNS, cue)) {
      return false;
    }
    if (muted) {
      return false;
    }
    var now = Date.now();
    var prev = lastPlayMs[cue];
    var cd = CUE_COOLDOWNS[cue];
    if (prev !== undefined && now >= prev && now - prev < cd) {
      return false;
    }
    lastPlayMs[cue] = now;

    try {
      if (getAudioContextCtor() && (ctx || unlocked)) {
        if (ensureGraph() && ctx) {
          if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
            var p = ctx.resume();
            if (p && typeof p.catch === 'function') {
              p.catch(function () {});
            }
          }
          synthesizeCue(cue);
        }
      }
    } catch (_) {}

    return true;
  }

  function startBgm() {
    setBgmEnabled(true);
  }

  function stopBgm() {
    setBgmEnabled(false);
  }

  function _resetForTest() {
    stopBgmScheduler();
    lastPlayMs = Object.create(null);
    muted = false;
    bgmEnabled = true;
    unlocked = false;
    ducked = false;
    bgmStep = 0;
    bgmNextTime = 0;
    setGainSmooth(masterGain, 0.85);
    setGainSmooth(sfxGain, 0.78);
  }

  EduGames.Audio = {
    CUE_COOLDOWNS: CUE_COOLDOWNS,
    unlock: unlock,
    setMuted: setMuted,
    setBgmEnabled: setBgmEnabled,
    setDucking: setDucking,
    isMuted: isMuted,
    isBgmEnabled: isBgmEnabled,
    play: play,
    startBgm: startBgm,
    stopBgm: stopBgm,
    _resetForTest: _resetForTest
  };
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
