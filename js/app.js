(function (root) {
  'use strict';

  var EduGames = (root.EduGames = root.EduGames || {});

  var STICKER_CATALOG = [
    { id: 'first_hop', icon: '🐰', label: 'First Hop', check: function (p) { return (p.bestDistance || 0) >= 1; } },
    { id: 'coin_10', icon: '🪙', label: '10 Coins', check: function (p) { return (p.lifetimeCoins || 0) >= 10; } },
    { id: 'egg_1', icon: '🐣', label: '1st Egg', check: function (p) { return (p.prizeCount || 0) >= 1; } },
    { id: 'hop_25', icon: '👑', label: '25 Hops', check: function (p) { return (p.bestDistance || 0) >= 25; } },
    { id: 'coin_50', icon: '💰', label: '50 Coins', check: function (p) { return (p.lifetimeCoins || 0) >= 50; } },
    { id: 'squad_3', icon: '🐾', label: '3 Pals', check: function (p) { return Array.isArray(p.unlockedCritters) && p.unlockedCritters.length >= 3; } },
    { id: 'world_2', icon: '🍭', label: 'New World', check: function (p) { return Array.isArray(p.unlockedCritters) && p.unlockedCritters.length >= 2; } },
    { id: 'squad_6', icon: '🌈', label: '6 Pals', check: function (p) { return Array.isArray(p.unlockedCritters) && p.unlockedCritters.length >= 6; } },
    { id: 'squad_12', icon: '🦋', label: '12 Pals', check: function (p) { return Array.isArray(p.unlockedCritters) && p.unlockedCritters.length >= 12; } },
    { id: 'world_6', icon: '🌋', label: 'All Worlds', check: function (p) { return Array.isArray(p.unlockedCritters) && p.unlockedCritters.length >= 14; } },
    { id: 'squad_24', icon: '🏆', label: '24 Pals', check: function (p) { return Array.isArray(p.unlockedCritters) && p.unlockedCritters.length >= 24; } },
    { id: 'style_3', icon: '✨', label: 'Stylist', check: function (p) { return (Array.isArray(p.unlockedAccessories) ? p.unlockedAccessories.length : 1) + (Array.isArray(p.unlockedTrails) ? p.unlockedTrails.length : 1) >= 5; } }
  ];

  function clampTier(tier) {
    var n = Number(tier);
    if (!isFinite(n)) return 0;
    var t = Math.floor(n);
    if (t < 0) return 0;
    if (t > 8) return 8;
    return t;
  }

  function randInt(min, max, rng) {
    var fn = typeof rng === 'function' ? rng : Math.random;
    var lo = Math.ceil(min);
    var hi = Math.floor(max);
    if (hi <= lo) return lo;
    return lo + Math.floor(fn() * (hi - lo + 1));
  }

  function generateParentGateChallenge(rng) {
    var a = randInt(3, 9, rng);
    var b = randInt(2, 9, rng);
    var c = randInt(1, 9, rng);
    var answer = a * b + c;
    return {
      a: a,
      b: b,
      c: c,
      answer: answer,
      prompt: 'Grown-Up Check: Solve ' + a + ' × ' + b + ' + ' + c + ' = ?'
    };
  }

  function evaluateParentGateAnswer(challenge, rawInput) {
    if (!challenge || typeof challenge.answer !== 'number') {
      return { ok: false, message: 'Please refresh the Grown-Up check and try again.' };
    }
    var text = String(rawInput === undefined || rawInput === null ? '' : rawInput).trim();
    if (!/^-?\d+$/.test(text)) {
      return { ok: false, message: 'Please type a whole number answer.' };
    }
    var num = parseInt(text, 10);
    if (num === challenge.answer) {
      return { ok: true, message: 'Unlocked!' };
    }
    return { ok: false, message: 'Not quite! Double-check the math and try again.' };
  }

  function syncAudioWithProfile(profile, audio, voice) {
    if (!profile) return;
    if (audio) {
      if (typeof audio.setMuted === 'function') {
        audio.setMuted(profile.soundEnabled === false);
      }
      if (typeof audio.setBgmEnabled === 'function') {
        audio.setBgmEnabled(Boolean(profile.bgmEnabled));
      }
    }
    var v = voice || EduGames.Voice;
    if (v && typeof v.setEnabled === 'function') {
      v.setEnabled(profile.voiceEnabled !== false && profile.soundEnabled !== false);
    }
  }

  function formatTierBadgeText(tier, curriculum) {
    var t = clampTier(tier);
    var info =
      curriculum && typeof curriculum.getTierInfo === 'function'
        ? curriculum.getTierInfo(t)
        : { tier: t, name: 'Level ' + t, gradeLabel: '', description: '' };
    return 'Level ' + info.tier + ' · ' + info.name;
  }

  function getWardrobeItems(profile, storage) {
    var catalog =
      storage && Array.isArray(storage.CRITTER_CATALOG)
        ? storage.CRITTER_CATALOG
        : [{ id: 'bunny', name: 'Sunny Bunny', starsRequired: 0 }];
    var unlockedList =
      profile && Array.isArray(profile.unlockedCritters) ? profile.unlockedCritters : ['bunny'];
    var selectedId =
      profile && typeof profile.selectedCritter === 'string' ? profile.selectedCritter : 'bunny';

    var items = [];
    for (var i = 0; i < catalog.length; i++) {
      var c = catalog[i];
      var isUnlocked = unlockedList.indexOf(c.id) !== -1;
      var isSelected = isUnlocked && selectedId === c.id;
      items.push({
        id: c.id,
        name: c.name,
        unlocked: isUnlocked,
        selected: isSelected
      });
    }
    return items;
  }

  function selectCritterInProfile(profile, critterId, storage) {
    if (!profile || typeof profile !== 'object') {
      return { ok: false, profile: profile, error: 'Missing profile' };
    }
    var items = getWardrobeItems(profile, storage);
    var found = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === critterId) {
        found = items[i];
        break;
      }
    }
    if (!found || !found.unlocked) {
      return { ok: false, profile: profile, error: 'Critter not hatched yet' };
    }
    profile.selectedCritter = critterId;
    if (storage && typeof storage.saveProfile === 'function') {
      var saved = storage.saveProfile(profile);
      var keys = Object.keys(saved);
      for (var k = 0; k < keys.length; k++) {
        profile[keys[k]] = saved[keys[k]];
      }
    }
    return { ok: true, profile: profile, selectedCritter: critterId };
  }

  function getStickerShelf(profile) {
    var p = profile || {};
    return STICKER_CATALOG.map(function (st) {
      return {
        id: st.id,
        icon: st.icon,
        label: st.label,
        unlocked: Boolean(st.check(p))
      };
    });
  }

  function init() {
    if (typeof document === 'undefined') return null;

    var Storage = EduGames.Storage;
    var Curriculum = EduGames.Curriculum;
    var Telemetry = EduGames.Telemetry;
    var Voice = EduGames.Voice;
    var Audio = EduGames.Audio;
    var Voxel3D = EduGames.Voxel3D;

    var profile = Storage.loadProfile();
    syncAudioWithProfile(profile, Audio, Voice);

    var remoteSyncEnabled = false;
    var remoteSyncTimer = null;
    var lastRemoteSyncMs = 0;

    function scheduleRemoteSync(immediate) {
      if (!remoteSyncEnabled || !Telemetry) return;
      if (immediate) {
        if (remoteSyncTimer) {
          clearTimeout(remoteSyncTimer);
          remoteSyncTimer = null;
        }
        lastRemoteSyncMs = Date.now();
        Telemetry.flushRemote(Storage.loadProfile());
        return;
      }
      if (remoteSyncTimer) return;
      var elapsed = Date.now() - lastRemoteSyncMs;
      var delay = elapsed >= 6000 ? 350 : 6000 - elapsed;
      remoteSyncTimer = setTimeout(function () {
        remoteSyncTimer = null;
        lastRemoteSyncMs = Date.now();
        Telemetry.flushRemote(Storage.loadProfile());
      }, delay);
    }

    try {
      if (typeof window !== 'undefined' && window.location && (window.location.protocol === 'https:' || window.location.protocol === 'http:')) {
        // The public GitHub Pages demo has no /api/log backend, so keep progress local there.
        var isStaticDemo = /\.github\.io$/i.test(window.location.hostname || '');
        remoteSyncEnabled = !isStaticDemo;
        if (remoteSyncEnabled && Telemetry && typeof Telemetry.configureRemoteSync === 'function') {
          Telemetry.configureRemoteSync({ endpointUrl: '/api/log', familyCode: '' });
        }
        if (typeof URLSearchParams === 'function' && window.location.search) {
          var params = new URLSearchParams(window.location.search);
          var rawKid = params.get('kid');
          if (rawKid && rawKid.trim()) {
            var cleanKid = rawKid.trim().slice(0, 20);
            if (profile.playerName === 'Sprout' || (profile.totalAttempts || 0) === 0) {
              profile.playerName = cleanKid;
              profile = Storage.saveProfile(profile);
            }
            params.delete('kid');
            var nextQuery = params.toString();
            var nextUrl = window.location.pathname + (nextQuery ? '?' + nextQuery : '') + (window.location.hash || '');
            if (window.history && typeof window.history.replaceState === 'function') {
              window.history.replaceState(null, '', nextUrl);
            }
          }
        }
        window.addEventListener('pagehide', function () {
          if (Telemetry && typeof Telemetry.flushBeacon === 'function') {
            Telemetry.flushBeacon(Storage.loadProfile());
          }
        });
      }
    } catch (_) {}

    var appShell = document.querySelector('.app-shell');
    var screens = {
      hub: document.getElementById('hub-screen'),
      crossy: document.getElementById('crossy-screen'),
      bubble: document.getElementById('bubble-screen'),
      rocket: document.getElementById('rocket-screen')
    };

    var hubCritterCanvas = document.getElementById('hub-critter-canvas');
    var hubCritterNameEl = document.querySelector('[data-testid="hub-critter-name"]');
    var coinsCountEl = document.querySelector('[data-testid="coins-count"]');
    var eggProgressEl = document.querySelector('[data-testid="egg-progress-pill"]');
    var bestDistanceEl = document.querySelector('[data-testid="best-distance-pill"]');
    var critterCountEl = document.querySelector('[data-testid="critter-count-pill"]');
    var prizeDomeEl = document.querySelector('[data-testid="prize-dome"]');
    var prizeMeterEl = document.querySelector('[data-testid="prize-meter-fill"]');
    var prizeHatchBtn = document.querySelector('[data-testid="prize-hatch-btn"]');
    var worldPickerEl = document.querySelector('[data-testid="world-picker"]');
    var wardrobeSummaryEl = document.querySelector('[data-testid="wardrobe-summary"]');
    var wardrobeGridEl = document.querySelector('[data-testid="wardrobe-grid"]');
    var trophyGridEl = document.querySelector('[data-testid="trophy-grid"]');

    var voiceBtn = document.querySelector('[data-testid="voice-btn"]');
    var muteBtn = document.querySelector('[data-testid="mute-btn"]');
    var bgmBtn = document.querySelector('[data-testid="bgm-btn"]');
    var grownupBtn = document.querySelector('[data-testid="grownup-btn"]');

    var playCrossyBtn = document.querySelector('[data-testid="play-crossy-btn"]');
    var playBubbleBtn = document.querySelector('[data-testid="play-bubble-btn"]');
    var playRocketBtn = document.querySelector('[data-testid="play-rocket-btn"]');

    var prizeModal = document.getElementById('prize-modal');
    var prizeRevealCanvas = document.getElementById('prize-reveal-canvas');
    var prizeRevealName = document.querySelector('[data-testid="prize-reveal-name"]');
    var prizeRevealWorld = document.querySelector('[data-testid="prize-reveal-world"]');
    var prizeModalOkBtn = document.querySelector('[data-testid="prize-modal-ok-btn"]');

    var grownupModal = document.getElementById('grownup-modal');
    var closeGrownupBtn = document.querySelector('[data-testid="close-grownup-btn"]');
    var parentGatePanel = document.querySelector('[data-testid="parent-gate-panel"]');
    var parentGateQuestion = document.querySelector('[data-testid="parent-gate-question"]');
    var parentGateInput = document.querySelector('[data-testid="parent-gate-input"]');
    var parentGateSubmit = document.querySelector('[data-testid="parent-gate-submit"]');
    var parentGateError = document.querySelector('[data-testid="parent-gate-error"]');
    var dashboardPanel = document.querySelector('[data-testid="grownup-dashboard-panel"]');

    var dashCurrentTier = document.querySelector('[data-testid="dash-current-tier"]');
    var dashBestDist = document.querySelector('[data-testid="dash-best-distance"]');
    var dashTotalStars = document.querySelector('[data-testid="dash-total-stars"]');
    var dashAccuracy = document.querySelector('[data-testid="dash-accuracy"]');
    var playerNameInput = document.querySelector('[data-testid="player-name-input"]');

    // Build DOM from data with textContent only. Profile data can come from an
    // imported JSON backup or from localStorage (shared by every *.github.io
    // site on this origin), so it must never be parsed as HTML.
    function textEl(tag, text, className) {
      var el = document.createElement(tag);
      if (className) el.className = className;
      el.textContent = text === undefined || text === null ? '' : String(text);
      return el;
    }
    var manualTierSelect = document.querySelector('[data-testid="manual-tier-select"]');
    var modalCozyBtn = document.querySelector('[data-testid="modal-cozy-toggle-btn"]');
    var modalVoiceBtn = document.querySelector('[data-testid="modal-voice-toggle-btn"]');
    var skillSummaryList = document.querySelector('[data-testid="skill-summary-list"]');
    var reviewQueueList = document.querySelector('[data-testid="review-queue-list"]');
    var sessionLogList = document.querySelector('[data-testid="session-log-list"]');
    var exportBtn = document.querySelector('[data-testid="export-btn"]');
    var copySummaryBtn = document.querySelector('[data-testid="copy-summary-btn"]');
    var importBtn = document.querySelector('[data-testid="import-btn"]');
    var resetBtn = document.querySelector('[data-testid="reset-btn"]');
    var profileJsonArea = document.querySelector('[data-testid="profile-json-textarea"]');
    var importExportStatus = document.querySelector('[data-testid="import-export-status"]');
    var resetConfirmBar = document.querySelector('[data-testid="reset-confirm-bar"]');
    var resetConfirmBtn = document.querySelector('[data-testid="reset-confirm-btn"]');
    var resetCancelBtn = document.querySelector('[data-testid="reset-cancel-btn"]');

    var activeScreen = 'hub';
    var activeGameHandle = null;
    var hubAnimRaf = null;
    var hubStartMs = Date.now();
    var prizeRevealRaf = null;
    var hatchedCritterId = null;
    var parentGateChallenge = null;
    var audioUnlockedOnce = false;

    function unlockAudioOnGesture() {
      if (audioUnlockedOnce) return;
      audioUnlockedOnce = true;
      if (Audio && typeof Audio.unlock === 'function') Audio.unlock();
      if (Voice && typeof Voice.unlock === 'function') Voice.unlock();
    }

    document.addEventListener('pointerdown', unlockAudioOnGesture, { once: true });
    document.addEventListener('keydown', unlockAudioOnGesture, { once: true });

    function showScreen(name) {
      activeScreen = name;
      var keys = Object.keys(screens);
      for (var i = 0; i < keys.length; i++) {
        if (screens[keys[i]]) {
          screens[keys[i]].hidden = keys[i] !== name;
        }
      }
      if (appShell) {
        if (name === 'hub') {
          appShell.classList.remove('is-game-active');
        } else {
          appShell.classList.add('is-game-active');
        }
      }
      if (name === 'hub') {
        startHubPortraitLoop();
        renderHub();
      } else {
        stopHubPortraitLoop();
      }
    }

    function teardownActiveGame() {
      if (Voice && typeof Voice.stop === 'function') Voice.stop();
      if (activeGameHandle && typeof activeGameHandle.destroy === 'function') {
        activeGameHandle.destroy();
      }
      activeGameHandle = null;
      if (screens.crossy) screens.crossy.innerHTML = '';
      if (screens.bubble) screens.bubble.innerHTML = '';
      if (screens.rocket) screens.rocket.innerHTML = '';
    }

    function exitGameToHub() {
      teardownActiveGame();
      profile = Storage.loadProfile();
      scheduleRemoteSync(true);
      showScreen('hub');
    }

    function startHubPortraitLoop() {
      if (hubAnimRaf !== null || !hubCritterCanvas || !Voxel3D) return;
      if (!hubCritterCanvas.dataset.accBound) {
        hubCritterCanvas.dataset.accBound = '1';
        hubCritterCanvas.style.cursor = 'pointer';
        hubCritterCanvas.addEventListener('click', function () {
          var accs = Array.isArray(profile.unlockedAccessories) ? profile.unlockedAccessories : ['none'];
          if (accs.length <= 1) return;
          var curIdx = accs.indexOf(profile.selectedAccessory || 'none');
          profile.selectedAccessory = accs[(curIdx + 1) % accs.length];
          saveCurrentProfile();
          if (Audio && typeof Audio.play === 'function') Audio.play('click');
          Voxel3D.drawCritterPortrait(hubCritterCanvas, profile.selectedCritter, (Date.now() - hubStartMs) / 1000, profile.selectedWorld, profile.selectedAccessory);
        });
      }
      var hatCycleBtn = document.querySelector('[data-testid="cycle-hat-btn"]');
      if (hatCycleBtn && !hatCycleBtn.dataset.bound) {
        hatCycleBtn.dataset.bound = '1';
        hatCycleBtn.addEventListener('click', function () {
          var accs = Array.isArray(profile.unlockedAccessories) ? profile.unlockedAccessories : ['none'];
          if (accs.length <= 1) return;
          var curIdx = accs.indexOf(profile.selectedAccessory || 'none');
          profile.selectedAccessory = accs[(curIdx + 1) % accs.length];
          saveCurrentProfile();
          if (Audio && typeof Audio.play === 'function') Audio.play('click');
          renderHub();
        });
      }
      var trailCycleBtn = document.querySelector('[data-testid="cycle-trail-btn"]');
      if (trailCycleBtn && !trailCycleBtn.dataset.bound) {
        trailCycleBtn.dataset.bound = '1';
        trailCycleBtn.addEventListener('click', function () {
          var trs = Array.isArray(profile.unlockedTrails) ? profile.unlockedTrails : ['none'];
          if (trs.length <= 1) return;
          var curIdx = trs.indexOf(profile.selectedTrail || 'none');
          profile.selectedTrail = trs[(curIdx + 1) % trs.length];
          saveCurrentProfile();
          if (Audio && typeof Audio.play === 'function') Audio.play('click');
          renderHub();
        });
      }
      function tick() {
        if (activeScreen !== 'hub') {
          hubAnimRaf = null;
          return;
        }
        var t = (Date.now() - hubStartMs) / 1000;
        Voxel3D.drawCritterPortrait(hubCritterCanvas, profile.selectedCritter, t, profile.selectedWorld, profile.selectedAccessory);
        hubAnimRaf = root.requestAnimationFrame(tick);
      }
      if (typeof root.requestAnimationFrame === 'function') {
        hubAnimRaf = root.requestAnimationFrame(tick);
      }
    }

    function stopHubPortraitLoop() {
      if (hubAnimRaf !== null && typeof root.cancelAnimationFrame === 'function') {
        root.cancelAnimationFrame(hubAnimRaf);
      }
      hubAnimRaf = null;
    }

    function renderHub() {
      profile = Storage.loadProfile();
      syncAudioWithProfile(profile, Audio, Voice);

      var coins = profile.coins || 0;
      var cost = Storage.getNextPrizeCost(profile);
      var unlockedCount = Array.isArray(profile.unlockedCritters) ? profile.unlockedCritters.length : 1;
      var totalCritters = Storage.CRITTER_CATALOG.length;

      if (coinsCountEl) coinsCountEl.textContent = '🪙 ' + coins;
      if (eggProgressEl) eggProgressEl.textContent = '🥚 ' + Math.min(coins, cost) + ' / ' + cost;
      if (bestDistanceEl) bestDistanceEl.textContent = '👑 ' + (profile.bestDistance || 0);
      if (critterCountEl) critterCountEl.textContent = '🐾 ' + unlockedCount + ' / ' + totalCritters;

      var hatBtn = document.querySelector('[data-testid="cycle-hat-btn"]');
      if (hatBtn && Array.isArray(Storage.ACCESSORY_CATALOG)) {
        var curAcc = Storage.ACCESSORY_CATALOG[0];
        for (var ai = 0; ai < Storage.ACCESSORY_CATALOG.length; ai++) {
          if (Storage.ACCESSORY_CATALOG[ai].id === profile.selectedAccessory) { curAcc = Storage.ACCESSORY_CATALOG[ai]; break; }
        }
        var accTotal = Array.isArray(profile.unlockedAccessories) ? profile.unlockedAccessories.length : 1;
        hatBtn.textContent = curAcc.emoji + ' ' + curAcc.name + (accTotal > 1 ? ' (' + accTotal + ')' : '');
      }
      var trailBtn = document.querySelector('[data-testid="cycle-trail-btn"]');
      if (trailBtn && Array.isArray(Storage.TRAIL_CATALOG)) {
        var curTr = Storage.TRAIL_CATALOG[0];
        for (var ti = 0; ti < Storage.TRAIL_CATALOG.length; ti++) {
          if (Storage.TRAIL_CATALOG[ti].id === profile.selectedTrail) { curTr = Storage.TRAIL_CATALOG[ti]; break; }
        }
        var trTotal = Array.isArray(profile.unlockedTrails) ? profile.unlockedTrails.length : 1;
        trailBtn.textContent = curTr.emoji + ' ' + curTr.name + (trTotal > 1 ? ' (' + trTotal + ')' : '');
      }

      var critterInfo = Storage.getCritterById(profile.selectedCritter);
      if (hubCritterNameEl) hubCritterNameEl.textContent = critterInfo.name;

      var pct = Math.min(100, Math.round((coins / Math.max(1, cost)) * 100));
      if (prizeMeterEl) prizeMeterEl.style.width = pct + '%';
      if (prizeHatchBtn) {
        prizeHatchBtn.textContent = coins >= cost ? '🎁 OPEN EGG! (🪙 ' + cost + ')' : '🪙 ' + cost;
        if (coins >= cost) {
          prizeHatchBtn.classList.add('is-ready');
        } else {
          prizeHatchBtn.classList.remove('is-ready');
        }
      }

      if (voiceBtn) {
        var vOn = profile.voiceEnabled !== false;
        voiceBtn.setAttribute('aria-pressed', String(vOn));
        voiceBtn.textContent = vOn ? '🔊' : '🔇';
      }
      if (muteBtn) {
        var isMuted = profile.soundEnabled === false;
        muteBtn.setAttribute('aria-pressed', String(isMuted));
        muteBtn.textContent = isMuted ? '🔕' : '🎶';
      }
      if (bgmBtn) {
        var bOn = Boolean(profile.bgmEnabled);
        bgmBtn.setAttribute('aria-pressed', String(bOn));
      }

      // World Picker
      if (worldPickerEl) {
        worldPickerEl.innerHTML = '';
        var unlockedWorlds = Storage.getUnlockedWorldsForCritters(profile.unlockedCritters);
        for (var w = 0; w < Storage.WORLD_CATALOG.length; w++) {
          (function (world) {
            var unlocked = unlockedWorlds.indexOf(world.id) !== -1;
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'world-pill-btn' + (profile.selectedWorld === world.id ? ' is-selected' : '') + (unlocked ? '' : ' is-locked');
            btn.setAttribute('data-testid', 'world-btn-' + world.id);
            btn.disabled = !unlocked;
            btn.textContent = unlocked
              ? world.icon + ' ' + world.name
              : '🔒 ' + world.icon + ' (' + world.crittersRequired + ' 🐾)';
            btn.addEventListener('click', function () {
              if (!unlocked) return;
              profile.selectedWorld = world.id;
              Storage.saveProfile(profile);
              if (Audio && typeof Audio.play === 'function') Audio.play('click');
              renderHub();
            });
            worldPickerEl.appendChild(btn);
          })(Storage.WORLD_CATALOG[w]);
        }
      }

      // Critter Club (12)
      if (wardrobeSummaryEl) {
        wardrobeSummaryEl.textContent = unlockedCount + ' / ' + totalCritters;
      }
      if (wardrobeGridEl) {
        wardrobeGridEl.innerHTML = '';
        var items = getWardrobeItems(profile, Storage);
        for (var i = 0; i < items.length; i++) {
          (function (item) {
            var card = document.createElement('button');
            card.type = 'button';
            card.className = 'critter-card' + (item.selected ? ' is-selected' : '') + (item.unlocked ? '' : ' is-locked');
            card.setAttribute('data-testid', 'critter-card-' + item.id);
            card.disabled = !item.unlocked;

            if (item.unlocked && Voxel3D) {
              var c = document.createElement('canvas');
              c.width = 96;
              c.height = 80;
              Voxel3D.drawCritterPortrait(c, item.id, 0.35, profile.selectedWorld);
              card.appendChild(c);
            } else {
              var mys = document.createElement('div');
              mys.className = 'critter-mystery';
              mys.textContent = '🥚';
              card.appendChild(mys);
            }

            var lbl = document.createElement('span');
            lbl.className = 'critter-card-name';
            lbl.textContent = item.unlocked ? item.name : '???';
            card.appendChild(lbl);

            card.addEventListener('click', function () {
              if (!item.unlocked) return;
              selectCritterInProfile(profile, item.id, Storage);
              if (Audio && typeof Audio.play === 'function') Audio.play('hop');
              renderHub();
            });
            wardrobeGridEl.appendChild(card);
          })(items[i]);
        }
      }

      // Sticker Shelf
      if (trophyGridEl) {
        trophyGridEl.innerHTML = '';
        var stickers = getStickerShelf(profile);
        for (var si = 0; si < stickers.length; si++) {
          (function (st) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'sticker-badge' + (st.unlocked ? '' : ' is-locked');
            b.setAttribute('data-testid', 'sticker-' + st.id);
            b.appendChild(textEl('span', st.icon, 'sticker-emoji'));
            b.appendChild(textEl('span', st.label));
            b.addEventListener('click', function () {
              if (st.unlocked) {
                if (Audio && typeof Audio.play === 'function') Audio.play('star');
                if (Voice && typeof Voice.speakClip === 'function' && profile.voiceEnabled !== false) {
                  Voice.speakClip('awesome');
                }
              }
            });
            trophyGridEl.appendChild(b);
          })(stickers[si]);
        }
      }

      if (hubCritterCanvas && Voxel3D) {
        Voxel3D.drawCritterPortrait(hubCritterCanvas, profile.selectedCritter, (Date.now() - hubStartMs) / 1000, profile.selectedWorld, profile.selectedAccessory);
      }
    }

    function openPrizeRevealModal(critter, newWorld) {
      if (!prizeModal) return;
      hatchedCritterId = critter ? critter.id : profile.selectedCritter;
      if (prizeRevealName) {
        prizeRevealName.textContent = critter ? critter.name : 'Golden Crown! 👑';
      }
      if (prizeRevealWorld) {
        if (newWorld) {
          prizeRevealWorld.textContent = '✨ New World Unlocked: ' + newWorld.icon + ' ' + newWorld.name + '!';
          prizeRevealWorld.hidden = false;
        } else {
          prizeRevealWorld.hidden = true;
        }
      }
      prizeModal.hidden = false;

      if (prizeRevealRaf !== null && typeof root.cancelAnimationFrame === 'function') {
        root.cancelAnimationFrame(prizeRevealRaf);
      }
      function spinLoop() {
        if (!prizeModal || prizeModal.hidden) {
          prizeRevealRaf = null;
          return;
        }
        if (prizeRevealCanvas && Voxel3D) {
          Voxel3D.drawCritterPortrait(prizeRevealCanvas, hatchedCritterId, Date.now() / 1000, profile.selectedWorld);
        }
        if (typeof root.requestAnimationFrame === 'function') {
          prizeRevealRaf = root.requestAnimationFrame(spinLoop);
        }
      }
      spinLoop();
    }

    function handlePrizeHatch() {
      var cost = Storage.getNextPrizeCost(profile);
      if ((profile.coins || 0) < cost) {
        if (Audio && typeof Audio.play === 'function') Audio.play('oops');
        if (Voice && typeof Voice.speakClip === 'function' && profile.voiceEnabled !== false) {
          Voice.speakClip('more_coins');
        }
        if (prizeDomeEl) {
          prizeDomeEl.classList.add('is-shaking');
          setTimeout(function () {
            prizeDomeEl.classList.remove('is-shaking');
          }, 450);
        }
        return;
      }

      if (prizeDomeEl) prizeDomeEl.classList.add('is-shaking');
      if (Audio && typeof Audio.play === 'function') Audio.play('rocket');

      setTimeout(function () {
        if (prizeDomeEl) prizeDomeEl.classList.remove('is-shaking');
        var res = Storage.hatchPrizeCritter(profile);
        if (res && res.ok) {
          if (Audio && typeof Audio.play === 'function') Audio.play('level_up');
          if (Voice && typeof Voice.speakClip === 'function' && profile.voiceEnabled !== false) {
            Voice.speakClip('hatched');
          }
          renderHub();
          openPrizeRevealModal(res.critter, res.newWorldUnlocked);
          scheduleRemoteSync(true);
        }
      }, 360);
    }

    // ==================== HOPPY CRITTERS GAME SCREEN ====================
    function startCrossyGame() {
      teardownActiveGame();
      profile = Storage.loadProfile();
      showScreen('crossy');

      var container = screens.crossy;
      container.innerHTML = '';

      var shell = document.createElement('div');
      shell.className = 'crossy-shell';

      // Top HUD
      var hud = document.createElement('div');
      hud.className = 'ssa-hud-bar';

      var backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'ssa-back-btn';
      backBtn.setAttribute('data-testid', 'back-hub-btn');
      backBtn.textContent = '← Home';

      var pills = document.createElement('div');
      pills.className = 'ssa-hud-pills';

      var distPill = document.createElement('div');
      distPill.className = 'ssa-pill';
      distPill.setAttribute('data-testid', 'crossy-distance');

      var coinsPill = document.createElement('div');
      coinsPill.className = 'ssa-pill';
      coinsPill.setAttribute('data-testid', 'crossy-coins');

      var heartsPill = document.createElement('div');
      heartsPill.className = 'ssa-pill';
      heartsPill.setAttribute('data-testid', 'crossy-hearts');

      var speakHudBtn = document.createElement('button');
      speakHudBtn.type = 'button';
      speakHudBtn.className = 'ssa-speak-btn';
      speakHudBtn.setAttribute('data-testid', 'crossy-speak-btn');
      speakHudBtn.setAttribute('aria-label', 'Hear prompt again');
      speakHudBtn.textContent = '🔊';

      pills.appendChild(distPill);
      pills.appendChild(coinsPill);
      pills.appendChild(heartsPill);
      pills.appendChild(speakHudBtn);
      hud.appendChild(backBtn);
      hud.appendChild(pills);

      // 3D Stage + Floating Gate Overlay + End Card
      var stageWrap = document.createElement('div');
      stageWrap.className = 'crossy-stage-wrap';

      var canvas = document.createElement('canvas');
      canvas.id = 'crossy-canvas';
      canvas.setAttribute('data-testid', 'crossy-canvas');
      canvas.width = 1280;
      canvas.height = 720;
      stageWrap.appendChild(canvas);

      var gateOverlay = document.createElement('div');
      gateOverlay.className = 'crossy-gate-overlay';
      gateOverlay.setAttribute('data-testid', 'crossy-gate-overlay');
      gateOverlay.hidden = true;

      var gateTopRow = document.createElement('div');
      gateTopRow.className = 'gate-top-row';
      var gateEqBadge = document.createElement('div');
      gateEqBadge.className = 'gate-equation-badge';
      gateEqBadge.setAttribute('data-testid', 'crossy-prompt');
      var gateSpeakBtn = document.createElement('button');
      gateSpeakBtn.type = 'button';
      gateSpeakBtn.className = 'ssa-speak-btn';
      gateSpeakBtn.setAttribute('data-testid', 'gate-speak-btn');
      gateSpeakBtn.textContent = '🔊';
      gateTopRow.appendChild(gateEqBadge);
      gateTopRow.appendChild(gateSpeakBtn);

      var tapTray = document.createElement('div');
      tapTray.className = 'ssa-visual-tray';
      tapTray.setAttribute('data-testid', 'crossy-visual-tray');

      var doorRow = document.createElement('div');
      doorRow.className = 'gate-choices-row';
      var doorBtns = [];
      for (var di = 0; di < 3; di++) {
        var dBtn = document.createElement('button');
        dBtn.type = 'button';
        dBtn.className = 'gate-door-btn';
        dBtn.setAttribute('data-testid', 'crossy-choice-' + di);
        doorRow.appendChild(dBtn);
        doorBtns.push(dBtn);
      }

      gateOverlay.appendChild(gateTopRow);
      gateOverlay.appendChild(tapTray);
      gateOverlay.appendChild(doorRow);
      stageWrap.appendChild(gateOverlay);

      // End-of-Run Card
      var gameOverCard = document.createElement('div');
      gameOverCard.className = 'crossy-gameover-card';
      gameOverCard.setAttribute('data-testid', 'crossy-gameover-card');
      gameOverCard.hidden = true;
      gameOverCard.innerHTML =
        '<div class="gameover-inner">' +
        '  <h2>🎉 Great Run!</h2>' +
        '  <div class="gameover-stats">' +
        '    <span data-testid="gameover-dist">👑 0</span>' +
        '    <span data-testid="gameover-coins">🪙 0</span>' +
        '  </div>' +
        '  <div class="gameover-actions">' +
        '    <button type="button" class="prize-hatch-btn is-ready" data-testid="gameover-prize-btn" hidden>🎁 Open Mystery Egg!</button>' +
        '    <button type="button" class="play-hero-btn" data-testid="crossy-restart-btn">▶️ Play Again</button>' +
        '    <button type="button" class="secondary-btn" data-testid="gameover-home-btn">🏠 Home</button>' +
        '  </div>' +
        '</div>';
      stageWrap.appendChild(gameOverCard);

      // Compact D-pad
      var dpad = document.createElement('div');
      dpad.className = 'crossy-dpad-bar';
      dpad.innerHTML =
        '<button type="button" class="dpad-btn" data-testid="dpad-left" aria-label="Hop Left">⬅️</button>' +
        '<button type="button" class="dpad-btn" data-testid="dpad-up" aria-label="Hop Forward">⬆️</button>' +
        '<button type="button" class="dpad-btn" data-testid="dpad-down" aria-label="Hop Back">⬇️</button>' +
        '<button type="button" class="dpad-btn" data-testid="dpad-right" aria-label="Hop Right">➡️</button>';

      shell.appendChild(hud);
      shell.appendChild(stageWrap);
      shell.appendChild(dpad);
      container.appendChild(shell);

      var lastRenderedZoneKey = null;

      function renderGateTray(zone) {
        tapTray.innerHTML = '';
        if (!zone || !zone.question || !zone.question.visual) return;
        var v = zone.question.visual;
        var iconMap = { berry: '🍓', apple: '🍎', cookie: '🍪', star: '⭐', gem: '💎', coin: '🪙', potion: '🧪' };
        var icon = iconMap[v.itemKind] || '🍎';
        var tapped = Array.isArray(zone.tappedIndices) ? zone.tappedIndices : [];

        function makeTapButton(idx, eaten) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ssa-tap-item' + (eaten ? ' is-eaten' : '');
          btn.setAttribute('data-testid', 'tap-item-' + idx);
          var pos = tapped.indexOf(idx);
          if (!eaten && pos !== -1) btn.classList.add('is-tapped');
          btn.disabled = Boolean(eaten);
          btn.innerHTML =
            '<span class="tap-emoji">' + icon + '</span>' +
            (!eaten && pos !== -1 ? '<span class="tap-num">' + (pos + 1) + '</span>' : '');
          btn.addEventListener('click', function () {
            if (eaten) return;
            mounted.engine.tapVisualItem(idx);
            renderGateTray(mounted.engine.getActiveZone());
          });
          return btn;
        }

        if (v.type === 'tap_add' || v.type === 'dots') {
          var left = v.leftCount || 0;
          var right = v.rightCount || 0;
          for (var i = 0; i < left; i++) {
            tapTray.appendChild(makeTapButton(i, false));
          }
          if (right > 0) {
            var sep = document.createElement('span');
            sep.className = 'ssa-tap-group-sep';
            sep.textContent = '+';
            tapTray.appendChild(sep);
            for (var j = 0; j < right; j++) {
              tapTray.appendChild(makeTapButton(left + j, false));
            }
          }
        } else if (v.type === 'tap_sub') {
          var total = v.leftCount || 0;
          var eatenCount = v.rightCount || 0;
          var remaining = Math.max(0, total - eatenCount);
          for (var s = 0; s < total; s++) {
            tapTray.appendChild(makeTapButton(s, s >= remaining));
          }
        } else {
          var count = Math.min(12, v.leftCount || 0);
          for (var c = 0; c < count; c++) {
            tapTray.appendChild(makeTapButton(c, false));
          }
        }
      }

      function syncCrossyUI(st) {
        if (!st) return;
        distPill.textContent = '👑 ' + st.distance;
        coinsPill.textContent = '🪙 ' + (profile.coins || 0);
        if (st.cozyMode) {
          heartsPill.textContent = '🌈 Cozy';
        } else {
          var hStr = '';
          for (var h = 0; h < st.maxHearts; h++) {
            hStr += h < st.hearts ? '❤️' : '🤍';
          }
          heartsPill.textContent = hStr;
        }

        if (st.phase === 'gameover') {
          gateOverlay.hidden = true;
          gameOverCard.hidden = false;
          var goDist = gameOverCard.querySelector('[data-testid="gameover-dist"]');
          var goCoins = gameOverCard.querySelector('[data-testid="gameover-coins"]');
          var goPrize = gameOverCard.querySelector('[data-testid="gameover-prize-btn"]');
          if (goDist) goDist.textContent = '👑 ' + st.distance;
          if (goCoins) goCoins.textContent = '🪙 +' + st.sessionCoins;
          if (goPrize) {
            var ready = (profile.coins || 0) >= Storage.getNextPrizeCost(profile);
            goPrize.hidden = !ready;
          }
          return;
        }
        gameOverCard.hidden = true;

        var z = st.activeZone;
        if (z && !z.cleared && z.question) {
          gateOverlay.hidden = false;
          var q = z.question;
          var eqText = q.op === 'count' ? (q.storyIcon || '🔢') : String(q.prompt).replace('= ?', '').trim();
          gateEqBadge.textContent = q.op !== 'count' && q.storyIcon ? (q.storyIcon + ' ' + eqText) : eqText;
          var zoneRenderKey = z.id + ':' + (z.tapsUsed || 0) + ':' + (z.wrongDoorTried || []).join(',');
          if (lastRenderedZoneKey !== zoneRenderKey) {
            lastRenderedZoneKey = zoneRenderKey;
            renderGateTray(z);
          }
          for (var i = 0; i < 3; i++) {
            var val = q.choices && q.choices[i] !== undefined ? q.choices[i] : '';
            doorBtns[i].textContent = String(val);
            doorBtns[i].disabled = Boolean(z.wrongDoorTried && z.wrongDoorTried[i]);
          }
        } else {
          gateOverlay.hidden = true;
          lastRenderedZoneKey = null;
        }
      }

      var mounted = EduGames.CrossyMath.mount({
        canvas: canvas,
        profile: profile,
        storage: Storage,
        curriculum: Curriculum,
        telemetry: Telemetry,
        voice: Voice,
        audio: Audio,
        onTick: syncCrossyUI,
        onEvent: function (evName) {
          syncCrossyUI(mounted.engine.getState());
          if (evName === 'gate_answered' || evName === 'gameover') {
            scheduleRemoteSync(false);
          }
        }
      });

      function onKeyDown(e) {
        if (!e || activeScreen !== 'crossy') return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var key = e.key;
        if (key === 'ArrowUp' || key === 'w' || key === 'W' || key === ' ') {
          e.preventDefault();
          mounted.engine.move(0, 1);
        } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
          e.preventDefault();
          mounted.engine.move(0, -1);
        } else if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
          e.preventDefault();
          mounted.engine.move(-1, 0);
        } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
          e.preventDefault();
          mounted.engine.move(1, 0);
        } else if (key === '1' || key === '2' || key === '3') {
          e.preventDefault();
          mounted.engine.answerActiveGate(Number(key) - 1);
        } else if (key === 'r' || key === 'R') {
          e.preventDefault();
          mounted.engine.replayVoice();
        } else if (key === 'Escape') {
          e.preventDefault();
          exitGameToHub();
        }
      }

      root.addEventListener('keydown', onKeyDown);

      backBtn.addEventListener('click', exitGameToHub);
      speakHudBtn.addEventListener('click', function () { mounted.engine.replayVoice(); });
      gateSpeakBtn.addEventListener('click', function () { mounted.engine.replayVoice(); });

      for (var bi = 0; bi < 3; bi++) {
        (function (idx) {
          doorBtns[idx].addEventListener('click', function () {
            mounted.engine.answerActiveGate(idx);
          });
        })(bi);
      }

      dpad.querySelector('[data-testid="dpad-up"]').addEventListener('click', function () { mounted.engine.move(0, 1); });
      dpad.querySelector('[data-testid="dpad-down"]').addEventListener('click', function () { mounted.engine.move(0, -1); });
      dpad.querySelector('[data-testid="dpad-left"]').addEventListener('click', function () { mounted.engine.move(-1, 0); });
      dpad.querySelector('[data-testid="dpad-right"]').addEventListener('click', function () { mounted.engine.move(1, 0); });

      gameOverCard.querySelector('[data-testid="crossy-restart-btn"]').addEventListener('click', function () {
        mounted.engine.reset();
        syncCrossyUI(mounted.engine.getState());
      });
      gameOverCard.querySelector('[data-testid="gameover-home-btn"]').addEventListener('click', exitGameToHub);
      gameOverCard.querySelector('[data-testid="gameover-prize-btn"]').addEventListener('click', function () {
        exitGameToHub();
        handlePrizeHatch();
      });

      syncCrossyUI(mounted.engine.getState());

      activeGameHandle = {
        engine: mounted.engine,
        destroy: function () {
          root.removeEventListener('keydown', onKeyDown);
          mounted.destroy();
        }
      };
    }

    function startBubbleGame() {
      teardownActiveGame();
      profile = Storage.loadProfile();
      showScreen('bubble');
      activeGameHandle = EduGames.BubbleMath.mount(screens.bubble, {
        profile: profile,
        storage: Storage,
        curriculum: Curriculum,
        audio: Audio,
        renderer: EduGames.Renderer,
        onExitToHub: exitGameToHub,
        onProfileUpdated: function (updated) {
          profile = updated;
          scheduleRemoteSync(false);
        }
      });
    }

    function startRocketGame() {
      teardownActiveGame();
      profile = Storage.loadProfile();
      showScreen('rocket');
      activeGameHandle = EduGames.RocketHop.mount(screens.rocket, {
        profile: profile,
        storage: Storage,
        curriculum: Curriculum,
        audio: Audio,
        renderer: EduGames.Renderer,
        onExitToHub: exitGameToHub,
        onProfileUpdated: function (updated) {
          profile = updated;
          scheduleRemoteSync(false);
        }
      });
    }

    // ==================== PRIVATE GROWN-UP CORNER ====================
    function openGrownUpModal() {
      if (!grownupModal) return;
      parentGateChallenge = generateParentGateChallenge();
      if (parentGateQuestion) parentGateQuestion.textContent = parentGateChallenge.prompt;
      if (parentGateInput) parentGateInput.value = '';
      if (parentGateError) parentGateError.hidden = true;
      if (parentGatePanel) parentGatePanel.hidden = false;
      if (dashboardPanel) dashboardPanel.hidden = true;
      if (resetConfirmBar) resetConfirmBar.hidden = true;
      if (importExportStatus) importExportStatus.textContent = '';
      grownupModal.hidden = false;
      if (parentGateInput) parentGateInput.focus();
    }

    function renderDashboard() {
      profile = Storage.loadProfile();
      var summary = Telemetry.getSkillSummary(profile);
      if (dashCurrentTier) dashCurrentTier.textContent = formatTierBadgeText(profile.currentTier, Curriculum);
      if (dashBestDist) dashBestDist.textContent = (profile.bestDistance || 0) + ' hops';
      if (dashTotalStars) {
        dashTotalStars.textContent =
          (profile.coins || 0) + ' 🪙 · ' + profile.unlockedCritters.length + '/12 🐾';
      }
      if (dashAccuracy) {
        dashAccuracy.textContent =
          summary.overallAccuracyPct !== null ? summary.overallAccuracyPct + '% (' + summary.totalEvents + ' tries)' : '—';
      }
      if (playerNameInput) playerNameInput.value = profile.playerName || 'Sprout';
      if (manualTierSelect) manualTierSelect.value = String(clampTier(profile.currentTier));
      if (modalCozyBtn) {
        modalCozyBtn.setAttribute('aria-pressed', String(Boolean(profile.cozyMode)));
        modalCozyBtn.textContent = profile.cozyMode ? 'Cozy Mode: On' : 'Cozy Mode: Off';
      }
      if (modalVoiceBtn) {
        var vOn = profile.voiceEnabled !== false;
        modalVoiceBtn.setAttribute('aria-pressed', String(vOn));
        modalVoiceBtn.textContent = vOn ? 'Voice: On' : 'Voice: Off';
      }

      if (skillSummaryList) {
        skillSummaryList.innerHTML = '';
        for (var i = 0; i < summary.skills.length; i++) {
          var sk = summary.skills[i];
          var row = document.createElement('div');
          row.className = 'stat-row-item';
          row.appendChild(textEl('strong', sk.label));
          row.appendChild(textEl('span',
            sk.attempts > 0
              ? sk.correct + '/' + sk.attempts + ' (' + sk.accuracyPct + '%) · avg ' + (Number(sk.avgResponseMs) / 1000).toFixed(1) + 's · tap-count ' + sk.tapCountRatePct + '%'
              : 'No attempts yet'));
          skillSummaryList.appendChild(row);
        }
      }

      if (reviewQueueList) {
        reviewQueueList.innerHTML = '';
        if (summary.needsPractice.length === 0) {
          reviewQueueList.innerHTML = '<div class="stat-row-item"><span>No missed facts yet!</span></div>';
        } else {
          for (var j = 0; j < summary.needsPractice.length; j++) {
            var np = summary.needsPractice[j];
            var rRow = document.createElement('div');
            rRow.className = 'stat-row-item';
            rRow.appendChild(textEl('strong', np.prompt));
            rRow.appendChild(textEl('span', 'Missed ' + np.misses + '×'));
            reviewQueueList.appendChild(rRow);
          }
        }
      }

      if (sessionLogList) {
        sessionLogList.innerHTML = '';
        var logs = Array.isArray(profile.telemetryLog) ? profile.telemetryLog.slice(-15).reverse() : [];
        if (logs.length === 0) {
          sessionLogList.innerHTML = '<div class="stat-row-item"><span>No recorded activity yet.</span></div>';
        } else {
          for (var k = 0; k < logs.length; k++) {
            var ev = logs[k];
            var lRow = document.createElement('div');
            lRow.className = 'stat-row-item';
            lRow.appendChild(textEl('span', (ev.correct ? '✅' : '🔁') + ' [' + ev.game + '] ' + ev.prompt + ' → ' + ev.chosen));
            lRow.appendChild(textEl('span', ev.usedTapToCount ? '👆 ' + ev.tapsCounted : ''));
            sessionLogList.appendChild(lRow);
          }
        }
      }
    }

    // Event bindings
    if (hubCritterCanvas) {
      hubCritterCanvas.addEventListener('click', function () {
        if (Audio && typeof Audio.play === 'function') Audio.play('hop');
        if (Voice && typeof Voice.speakClip === 'function' && profile.voiceEnabled !== false) {
          Voice.speakClip('super_hop');
        }
      });
    }
    if (prizeHatchBtn) prizeHatchBtn.addEventListener('click', handlePrizeHatch);
    if (prizeModalOkBtn) {
      prizeModalOkBtn.addEventListener('click', function () {
        if (prizeModal) prizeModal.hidden = true;
      });
    }

    if (playCrossyBtn) playCrossyBtn.addEventListener('click', startCrossyGame);
    if (playBubbleBtn) playBubbleBtn.addEventListener('click', startBubbleGame);
    if (playRocketBtn) playRocketBtn.addEventListener('click', startRocketGame);

    if (voiceBtn) {
      voiceBtn.addEventListener('click', function () {
        profile.voiceEnabled = profile.voiceEnabled === false;
        Storage.saveProfile(profile);
        syncAudioWithProfile(profile, Audio, Voice);
        renderHub();
        if (profile.voiceEnabled && Voice) Voice.speakClip('welcome');
      });
    }
    if (muteBtn) {
      muteBtn.addEventListener('click', function () {
        profile.soundEnabled = profile.soundEnabled === false;
        Storage.saveProfile(profile);
        syncAudioWithProfile(profile, Audio, Voice);
        renderHub();
      });
    }
    if (bgmBtn) {
      bgmBtn.addEventListener('click', function () {
        profile.bgmEnabled = !profile.bgmEnabled;
        Storage.saveProfile(profile);
        syncAudioWithProfile(profile, Audio, Voice);
        renderHub();
      });
    }

    if (grownupBtn) grownupBtn.addEventListener('click', openGrownUpModal);
    if (closeGrownupBtn) {
      closeGrownupBtn.addEventListener('click', function () {
        if (grownupModal) grownupModal.hidden = true;
        renderHub();
      });
    }
    if (parentGateSubmit) {
      parentGateSubmit.addEventListener('click', function () {
        var check = evaluateParentGateAnswer(parentGateChallenge, parentGateInput ? parentGateInput.value : '');
        if (!check.ok) {
          if (parentGateError) {
            parentGateError.textContent = check.message;
            parentGateError.hidden = false;
          }
          return;
        }
        if (parentGatePanel) parentGatePanel.hidden = true;
        if (dashboardPanel) dashboardPanel.hidden = false;
        renderDashboard();
      });
    }
    if (parentGateInput) {
      parentGateInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && parentGateSubmit) parentGateSubmit.click();
      });
    }
    if (playerNameInput) {
      playerNameInput.addEventListener('change', function () {
        profile.playerName = playerNameInput.value.trim() || 'Sprout';
        Storage.saveProfile(profile);
        renderDashboard();
      });
    }
    if (manualTierSelect) {
      manualTierSelect.addEventListener('change', function () {
        profile.currentTier = clampTier(manualTierSelect.value);
        Storage.saveProfile(profile);
        renderDashboard();
      });
    }
    if (modalCozyBtn) {
      modalCozyBtn.addEventListener('click', function () {
        profile.cozyMode = !profile.cozyMode;
        Storage.saveProfile(profile);
        renderDashboard();
      });
    }
    if (modalVoiceBtn) {
      modalVoiceBtn.addEventListener('click', function () {
        profile.voiceEnabled = profile.voiceEnabled === false;
        Storage.saveProfile(profile);
        syncAudioWithProfile(profile, Audio, Voice);
        renderDashboard();
      });
    }
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var report = Telemetry.exportPrivateReport(profile);
        if (profileJsonArea) profileJsonArea.value = JSON.stringify(report, null, 2);
        if (importExportStatus) importExportStatus.textContent = 'Private play report ready below!';
      });
    }
    if (copySummaryBtn) {
      copySummaryBtn.addEventListener('click', function () {
        var text = Telemetry.formatPlainTextSummary(profile);
        if (profileJsonArea) profileJsonArea.value = text;
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(text).catch(function () {});
        }
        if (importExportStatus) importExportStatus.textContent = 'Plain-text summary generated!';
      });
    }
    if (importBtn) {
      importBtn.addEventListener('click', function () {
        var res = Storage.importProfileJSON(profileJsonArea ? profileJsonArea.value : '');
        if (!res.ok) {
          if (importExportStatus) importExportStatus.textContent = res.error;
          return;
        }
        profile = res.profile;
        renderDashboard();
        renderHub();
        if (importExportStatus) importExportStatus.textContent = 'Profile restored!';
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        if (resetConfirmBar) resetConfirmBar.hidden = false;
      });
    }
    if (resetCancelBtn) {
      resetCancelBtn.addEventListener('click', function () {
        if (resetConfirmBar) resetConfirmBar.hidden = true;
      });
    }
    if (resetConfirmBtn) {
      resetConfirmBtn.addEventListener('click', function () {
        profile = Storage.resetProfile();
        if (resetConfirmBar) resetConfirmBar.hidden = true;
        renderDashboard();
        renderHub();
        if (importExportStatus) importExportStatus.textContent = 'Profile reset to Level 0.';
      });
    }

    showScreen('hub');

    return {
      getProfile: function () { return profile; },
      showScreen: showScreen,
      renderHub: renderHub,
      startCrossyGame: startCrossyGame,
      startBubbleGame: startBubbleGame,
      startRocketGame: startRocketGame,
      handlePrizeHatch: handlePrizeHatch
    };
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
      EduGames._app = init();
    });
  }

  EduGames.App = {
    STICKER_CATALOG: STICKER_CATALOG,
    generateParentGateChallenge: generateParentGateChallenge,
    evaluateParentGateAnswer: evaluateParentGateAnswer,
    syncAudioWithProfile: syncAudioWithProfile,
    formatTierBadgeText: formatTierBadgeText,
    getWardrobeItems: getWardrobeItems,
    selectCritterInProfile: selectCritterInProfile,
    getStickerShelf: getStickerShelf,
    init: init
  };
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
