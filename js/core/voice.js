(function (root) {
  'use strict';

  var EduGames = (root.EduGames = root.EduGames || {});

  var CLIP_MANIFEST = {
    num_0: 'Zero',
    num_1: 'One',
    num_2: 'Two',
    num_3: 'Three',
    num_4: 'Four',
    num_5: 'Five',
    num_6: 'Six',
    num_7: 'Seven',
    num_8: 'Eight',
    num_9: 'Nine',
    num_10: 'Ten',
    num_11: 'Eleven',
    num_12: 'Twelve',
    num_13: 'Thirteen',
    num_14: 'Fourteen',
    num_15: 'Fifteen',
    num_16: 'Sixteen',
    num_17: 'Seventeen',
    num_18: 'Eighteen',
    num_19: 'Nineteen',
    num_20: 'Twenty',
    num_30: 'Thirty',
    num_40: 'Forty',
    num_50: 'Fifty',
    num_60: 'Sixty',
    num_70: 'Seventy',
    num_80: 'Eighty',
    num_90: 'Ninety',
    welcome: 'Hi friend! Pick a game to play!',
    count_items: 'Tap each one to count! Then pick the matching door!',
    plus: 'plus',
    and_more: 'and',
    how_many_total: 'How many altogether? Tap to count!',
    take_away: 'Yum! Some got eaten! How many are left?',
    cookies_start: 'cookies!',
    got_eaten_left: 'got eaten! How many are left?',
    minus: 'take away',
    how_many_left: 'How many are left?',
    pick_door: 'Hop through the right door!',
    yay_coins: 'Woohoo! Treasure coins!',
    awesome: 'Awesome job!',
    super_hop: 'Super hop!',
    oops_count: "Oops! Let's count together!",
    prize_ready: 'Ooh! You have enough coins for a Mystery Egg!',
    hatched: 'Yay! You hatched a new critter friend!',
    bubble_prompt: 'Pop the bubble with the right number!',
    rocket_prompt: 'Pick what comes next to blast off!',
    more_coins: 'Collect more coins to hatch an egg!',
    story_count_gem: 'Ooh, shiny treasure! How many gems are in the chest?',
    story_count_potion: 'Ooh, magic potions! How many glowing potions do we have?',
    story_count_feed: 'A cute little critter found yummy snacks! How many are there?',
    story_potion_add_1: "Let's brew a magic potion! Put in",
    story_treasure_add_1: 'Ooh, a treasure chest! You found',
    story_feed_add_1: 'Snack time for our furry friend! We have',
    story_altogether: 'How many altogether?',
    story_lock_sub_1: 'Uh oh, the magic door is locked! You have',
    story_lock_sub_2: 'and the lock needs',
    story_feed_sub_1: 'A sleepy bear wants a snack! You have',
    story_feed_sub_2: 'and share',
    story_potion_sub_1: 'Time for a magic spell! You have',
    story_potion_sub_2: 'and pour',
    story_count_star: 'Look at the glowing stars! How many stars do you see?',
    story_garden_add_1: "Let's plant pretty flowers in the garden! Put in",
    story_total_now: 'How many do we have now?',
    story_dragon_sub_1: 'A friendly baby dragon wants snacks! You have',
    story_still_left: 'How many do you still have?',
    celebrate_1: 'Woohoo! You nailed it!',
    celebrate_2: 'High five! That was super smart!',
    celebrate_3: 'Look at you go! Shiny coins!',
    milestone_up: 'Woohoo! Your critter powered up! Ready for bigger adventures?',
    new_hat: 'Ooh! You unlocked a cute new style for your critter!',
    missing_add_1: 'plus what makes',
    place_value_1: 'tens and',
    place_value_2: 'ones! What number is that?',
    groups_1: 'baskets with',
    groups_2: 'berries in each! How many altogether?',
    skip_next: 'Count the pattern! What number comes next?'
  };

  var enabled = true;
  var activeSeqId = 0;
  var currentAudio = null;
  var audioBasePath = 'audio/voice/';
  var audioCache = Object.create(null);
  var voiceCtx = null;
  var bufferCache = Object.create(null);
  var bufferPromises = Object.create(null);
  var failedClips = {};
  var activeSources = [];

  function isEnabled() {
    return enabled;
  }

  function setEnabled(val) {
    enabled = Boolean(val);
    if (!enabled) {
      stop();
    }
    return enabled;
  }

  function setAudioBasePath(path) {
    if (typeof path === 'string' && path.length > 0) {
      audioBasePath = path.charAt(path.length - 1) === '/' ? path : path + '/';
    }
  }

  function canUseAudioElement() {
    try {
      return typeof root.Audio === 'function' && typeof root.document !== 'undefined';
    } catch (_) {
      return false;
    }
  }

  function canUseSpeechSynthesis() {
    try {
      return (
        typeof root.speechSynthesis !== 'undefined' &&
        root.speechSynthesis &&
        typeof root.speechSynthesis.speak === 'function' &&
        typeof root.SpeechSynthesisUtterance === 'function'
      );
    } catch (_) {
      return false;
    }
  }

  function setAudioDucking(active) {
    try {
      if (EduGames.Audio && typeof EduGames.Audio.setDucking === 'function') {
        EduGames.Audio.setDucking(active);
      }
    } catch (_) {}
  }

  function stopActiveSources() {
    for (var i = 0; i < activeSources.length; i++) {
      try {
        activeSources[i].onended = null;
        activeSources[i].stop(0);
      } catch (_) {}
    }
    activeSources = [];
  }

  function stop() {
    activeSeqId += 1;
    setAudioDucking(false);
    stopActiveSources();
    if (currentAudio) {
      try {
        currentAudio.onended = null;
        currentAudio.onerror = null;
        currentAudio.pause();
        currentAudio.currentTime = 0;
      } catch (_) {}
      currentAudio = null;
    }
    if (canUseSpeechSynthesis()) {
      try {
        root.speechSynthesis.cancel();
      } catch (_) {}
    }
  }

  function canUseWebAudioFetch() {
    try {
      var proto = root.location ? root.location.protocol : '';
      return (
        (proto === 'http:' || proto === 'https:') &&
        typeof root.fetch === 'function' &&
        Boolean(root.AudioContext || root.webkitAudioContext)
      );
    } catch (_) {
      return false;
    }
  }

  function ensureVoiceContext() {
    if (!canUseWebAudioFetch()) return null;
    if (!voiceCtx) {
      var Ctx = root.AudioContext || root.webkitAudioContext;
      voiceCtx = new Ctx();
    }
    if (voiceCtx && voiceCtx.state === 'suspended' && typeof voiceCtx.resume === 'function') {
      try {
        voiceCtx.resume();
      } catch (_) {}
    }
    return voiceCtx;
  }

  function loadClipBuffer(clipId) {
    if (bufferCache[clipId]) return Promise.resolve(bufferCache[clipId]);
    if (bufferPromises[clipId]) return bufferPromises[clipId];
    if (failedClips[clipId]) return Promise.reject(new Error('clip-unplayable'));
    var ctx = ensureVoiceContext();
    if (!ctx) return Promise.reject(new Error('no-web-audio'));
    var p = root
      .fetch(audioBasePath + clipId + '.m4a', { credentials: 'same-origin' })
      .then(function (resp) {
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        return resp.arrayBuffer();
      })
      .then(function (arr) {
        return new Promise(function (resolve, reject) {
          // Modern browsers also return a promise here. It rejects alongside the
          // callback (e.g. no AAC codec on Linux Chromium), so mark it handled.
          var pending = ctx.decodeAudioData(arr, resolve, reject);
          if (pending && typeof pending.catch === 'function') pending.catch(function () {});
        });
      })
      .then(function (decoded) {
        bufferCache[clipId] = decoded;
        return decoded;
      })
      .catch(function (err) {
        delete bufferPromises[clipId];
        // Don't refetch a clip this browser can't play; callers fall back to speech
        failedClips[clipId] = true;
        throw err;
      });
    bufferPromises[clipId] = p;
    return p;
  }

  function unlock() {
    var ctx = ensureVoiceContext();
    if (ctx) {
      try {
        var silent = ctx.createBuffer(1, 1, 22050);
        var src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
      } catch (_) {}
      var preloadIds = ['welcome', 'num_1', 'num_2', 'num_3', 'story_lock_sub_1', 'story_lock_sub_2', 'how_many_left'];
      for (var i = 0; i < preloadIds.length; i++) {
        loadClipBuffer(preloadIds[i]).catch(function () {});
      }
      return;
    }
    if (!canUseAudioElement()) return;
    try {
      var probe = audioCache.num_1 || new root.Audio(audioBasePath + 'num_1.m4a');
      probe.preload = 'auto';
      audioCache.num_1 = probe;
    } catch (_) {}
  }

  function pickWarmVoice() {
    if (!canUseSpeechSynthesis()) return null;
    try {
      var voices = root.speechSynthesis.getVoices ? root.speechSynthesis.getVoices() : [];
      if (!Array.isArray(voices) || voices.length === 0) return null;
      var preferred = ['Samantha', 'Karen', 'Moira', 'Daniel', 'Google US English'];
      for (var p = 0; p < preferred.length; p++) {
        for (var i = 0; i < voices.length; i++) {
          if (voices[i] && voices[i].name && voices[i].name.indexOf(preferred[p]) !== -1) {
            return voices[i];
          }
        }
      }
      for (var j = 0; j < voices.length; j++) {
        if (voices[j] && voices[j].lang && voices[j].lang.indexOf('en') === 0) {
          return voices[j];
        }
      }
      return voices[0] || null;
    } catch (_) {
      return null;
    }
  }

  function speakTextInternal(text, seqId) {
    if (!enabled) return false;
    var clean = typeof text === 'string' ? text.trim() : '';
    if (!clean) return false;
    if (!canUseSpeechSynthesis()) return false;
    if (seqId !== undefined && seqId !== activeSeqId) return false;

    try {
      var utter = new root.SpeechSynthesisUtterance(clean);
      var voice = pickWarmVoice();
      if (voice) utter.voice = voice;
      utter.lang = 'en-US';
      utter.rate = 0.96;
      utter.pitch = 1.02;
      utter.volume = 0.96;
      setAudioDucking(true);
      utter.onend = function () {
        if (seqId === undefined || seqId === activeSeqId) setAudioDucking(false);
      };
      utter.onerror = function () {
        if (seqId === undefined || seqId === activeSeqId) setAudioDucking(false);
      };
      root.speechSynthesis.speak(utter);
      return true;
    } catch (_) {
      setAudioDucking(false);
      return false;
    }
  }

  function speakText(text) {
    if (!enabled) return false;
    stop();
    return speakTextInternal(text, activeSeqId);
  }

  function hasAllClipsInManifest(clipIds) {
    if (!Array.isArray(clipIds) || clipIds.length === 0) return false;
    for (var i = 0; i < clipIds.length; i++) {
      var id = clipIds[i];
      if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(CLIP_MANIFEST, id)) {
        return false;
      }
    }
    return true;
  }

  function getClipAudio(clipId) {
    if (!canUseAudioElement()) return null;
    try {
      if (!audioCache[clipId]) {
        var el = new root.Audio(audioBasePath + clipId + '.m4a');
        el.preload = 'auto';
        audioCache[clipId] = el;
      }
      return audioCache[clipId];
    } catch (_) {
      return null;
    }
  }

  function speakSequence(clipIds, fallbackText) {
    if (!enabled) return false;
    stop();
    var seqId = activeSeqId;

    var list = Array.isArray(clipIds) ? clipIds : [];
    var derivedFallback =
      typeof fallbackText === 'string' && fallbackText.trim()
        ? fallbackText.trim()
        : list
            .map(function (id) {
              return CLIP_MANIFEST[id] || '';
            })
            .filter(Boolean)
            .join(' ');

    if (canUseWebAudioFetch() && hasAllClipsInManifest(list)) {
      var ctx = ensureVoiceContext();
      if (ctx) {
        setAudioDucking(true);
        Promise.all(
          list.map(function (id) {
            return loadClipBuffer(id);
          })
        )
          .then(function (buffers) {
            if (!enabled || seqId !== activeSeqId) {
              setAudioDucking(false);
              return;
            }
            var t = ctx.currentTime + 0.02;
            for (var bi = 0; bi < buffers.length; bi++) {
              var buf = buffers[bi];
              var src = ctx.createBufferSource();
              src.buffer = buf;
              src.connect(ctx.destination);
              if (bi === buffers.length - 1) {
                src.onended = function () {
                  if (seqId === activeSeqId) {
                    activeSources = [];
                    setAudioDucking(false);
                  }
                };
              }
              src.start(t);
              activeSources.push(src);
              t += Math.max(0.08, buf.duration - 0.03);
            }
          })
          .catch(function () {
            if (seqId === activeSeqId) {
              setAudioDucking(false);
              speakTextInternal(derivedFallback, seqId);
            }
          });
        return true;
      }
    }

    if (!canUseAudioElement() || !hasAllClipsInManifest(list)) {
      return speakTextInternal(derivedFallback, seqId);
    }

    var idx = 0;
    setAudioDucking(true);
    function playNext() {
      if (!enabled || seqId !== activeSeqId) {
        setAudioDucking(false);
        return;
      }
      if (idx >= list.length) {
        currentAudio = null;
        setAudioDucking(false);
        return;
      }
      var clipId = list[idx];
      idx += 1;
      var el = getClipAudio(clipId);
      if (!el) {
        speakTextInternal(derivedFallback, seqId);
        return;
      }
      currentAudio = el;
      try {
        el.currentTime = 0;
      } catch (_) {}

      el.onended = function () {
        if (seqId !== activeSeqId) return;
        playNext();
      };
      el.onerror = function () {
        if (seqId !== activeSeqId) return;
        currentAudio = null;
        speakTextInternal(derivedFallback, seqId);
      };

      try {
        var playPromise = el.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(function () {
            if (seqId !== activeSeqId) return;
            currentAudio = null;
            speakTextInternal(derivedFallback, seqId);
          });
        }
      } catch (_) {
        currentAudio = null;
        speakTextInternal(derivedFallback, seqId);
      }
    }

    playNext();
    return true;
  }

  function speakClip(clipId) {
    if (!enabled) return false;
    if (typeof clipId !== 'string' || !Object.prototype.hasOwnProperty.call(CLIP_MANIFEST, clipId)) {
      return false;
    }
    return speakSequence([clipId], CLIP_MANIFEST[clipId]);
  }

  function speakNumber(n) {
    if (!enabled) return false;
    var num = Number(n);
    if (isFinite(num) && Math.floor(num) === num && num >= 0 && num <= 99) {
      if (num <= 20) return speakClip('num_' + num);
      var tens = Math.floor(num / 10) * 10;
      var ones = num % 10;
      var seq = ones === 0 ? ['num_' + tens] : ['num_' + tens, 'num_' + ones];
      return speakSequence(seq, String(num));
    }
    return speakText(String(n));
  }

  function speakQuestion(questionObj) {
    if (!enabled || !questionObj || typeof questionObj !== 'object') return false;
    var spoken =
      typeof questionObj.spokenPrompt === 'string' && questionObj.spokenPrompt.trim()
        ? questionObj.spokenPrompt.trim()
        : typeof questionObj.prompt === 'string'
          ? questionObj.prompt.replace(/[?=]/g, '').trim()
          : '';

    if (Array.isArray(questionObj.voiceClips) && questionObj.voiceClips.length > 0 && hasAllClipsInManifest(questionObj.voiceClips)) {
      return speakSequence(questionObj.voiceClips, spoken);
    }
    if (spoken) {
      return speakText(spoken);
    }
    return false;
  }

  EduGames.Voice = {
    CLIP_MANIFEST: CLIP_MANIFEST,
    isEnabled: isEnabled,
    setEnabled: setEnabled,
    setAudioBasePath: setAudioBasePath,
    unlock: unlock,
    stop: stop,
    speakClip: speakClip,
    speakSequence: speakSequence,
    speakNumber: speakNumber,
    speakQuestion: speakQuestion,
    speakText: speakText
  };
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
