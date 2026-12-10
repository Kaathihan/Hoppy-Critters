(function (root) {
  'use strict';

  var EduGames = (root.EduGames = root.EduGames || {});

  var STORAGE_KEY = 'sunny_sprout_arcade_v1';
  var MAX_STARS = 1000000000;

  var CRITTER_CATALOG = [
    { id: 'bunny', name: 'Sunny Bunny', starsRequired: 0, prizeOnly: false },
    { id: 'ducky', name: 'Splash Ducky', starsRequired: 10, prizeOnly: true },
    { id: 'kitty', name: 'Mochi Kitty', starsRequired: 15, prizeOnly: true },
    { id: 'foxy', name: 'Clever Foxy', starsRequired: 25, prizeOnly: true },
    { id: 'dino', name: 'Sprout Dino', starsRequired: 35, prizeOnly: true },
    { id: 'panda', name: 'Bamboo Panda', starsRequired: 45, prizeOnly: true },
    { id: 'penguin', name: 'Chilly Penguin', starsRequired: 55, prizeOnly: true },
    { id: 'froggy', name: 'Bouncy Froggy', starsRequired: 65, prizeOnly: true },
    { id: 'puppy', name: 'Cocoa Puppy', starsRequired: 75, prizeOnly: true },
    { id: 'owl', name: 'Starry Owl', starsRequired: 85, prizeOnly: true },
    { id: 'unicorn', name: 'Rainbow Unicorn', starsRequired: 100, prizeOnly: true },
    { id: 'dragon', name: 'Spark Dragon', starsRequired: 120, prizeOnly: true },
    { id: 'axolotl', name: 'Coral Axolotl', starsRequired: 140, prizeOnly: true },
    { id: 'capybara', name: 'Chill Capybara', starsRequired: 160, prizeOnly: true },
    { id: 'koala', name: 'Cuddle Koala', starsRequired: 180, prizeOnly: true },
    { id: 'otter', name: 'Splash Otter', starsRequired: 200, prizeOnly: true },
    { id: 'hedgehog', name: 'Prickly Hedgie', starsRequired: 220, prizeOnly: true },
    { id: 'flamingo', name: 'Pinky Flamingo', starsRequired: 240, prizeOnly: true },
    { id: 'bee', name: 'Buzzy Bee', starsRequired: 260, prizeOnly: true },
    { id: 'butterfly', name: 'Flutter Bug', starsRequired: 280, prizeOnly: true },
    { id: 'narwhal', name: 'Sparkle Narwhal', starsRequired: 300, prizeOnly: true },
    { id: 'redpanda', name: 'Berry Red Panda', starsRequired: 320, prizeOnly: true },
    { id: 'tiger', name: 'Stripy Tiger', starsRequired: 340, prizeOnly: true },
    { id: 'phoenix', name: 'Sunfire Phoenix', starsRequired: 360, prizeOnly: true }
  ];

  var CRITTER_UNLOCKS = {};
  for (var ci = 0; ci < CRITTER_CATALOG.length; ci++) {
    CRITTER_UNLOCKS[CRITTER_CATALOG[ci].id] = CRITTER_CATALOG[ci].starsRequired;
  }

  var VALID_CRITTER_IDS = CRITTER_CATALOG.map(function (c) {
    return c.id;
  });

  var WORLD_CATALOG = [
    { id: 'meadow', name: 'Sunny Meadow', icon: '🌳', crittersRequired: 0 },
    { id: 'candy', name: 'Candy Creek', icon: '🍭', crittersRequired: 2 },
    { id: 'snow', name: 'Snow Village', icon: '❄️', crittersRequired: 4 },
    { id: 'space', name: 'Rainbow Space', icon: '🌌', crittersRequired: 6 },
    { id: 'ocean', name: 'Coral Reef', icon: '🐠', crittersRequired: 10 },
    { id: 'sunset', name: 'Dino Canyon', icon: '🌋', crittersRequired: 14 }
  ];

  var VALID_WORLD_IDS = WORLD_CATALOG.map(function (w) {
    return w.id;
  });

  var ACCESSORY_CATALOG = [
    { id: 'none', name: 'No Hat', emoji: '🐾' },
    { id: 'crown', name: 'Golden Crown', emoji: '👑' },
    { id: 'wizard', name: 'Magic Hat', emoji: '🧙' },
    { id: 'sunglasses', name: 'Cool Shades', emoji: '😎' },
    { id: 'party', name: 'Party Hat', emoji: '🎉' },
    { id: 'bowtie', name: 'Cute Bow', emoji: '🎀' },
    { id: 'flower', name: 'Flower Crown', emoji: '🌸' },
    { id: 'halo', name: 'Star Halo', emoji: '😇' },
    { id: 'pirate', name: 'Pirate Hat', emoji: '🏴‍☠️' },
    { id: 'headphones', name: 'Music Beats', emoji: '🎧' },
    { id: 'astro', name: 'Space Helmet', emoji: '🪐' },
    { id: 'rainbow', name: 'Rainbow Crest', emoji: '🌈' }
  ];

  var VALID_ACCESSORY_IDS = ACCESSORY_CATALOG.map(function (a) {
    return a.id;
  });

  var TRAIL_CATALOG = [
    { id: 'none', name: 'Classic Hop', emoji: '💨', colors: ['#FFFFFF'] },
    { id: 'sparkles', name: 'Star Dust', emoji: '✨', colors: ['#FFD43B', '#FFF3BF'] },
    { id: 'hearts', name: 'Heart Pop', emoji: '💖', colors: ['#FF6B9D', '#FFC9DE'] },
    { id: 'bubbles', name: 'Bubble Trail', emoji: '🫧', colors: ['#74C0FC', '#D0EBFF'] },
    { id: 'rainbow', name: 'Rainbow Puff', emoji: '🌈', colors: ['#FF6B6B', '#FFD43B', '#51CF66', '#4DABF7', '#CC5DE8'] },
    { id: 'fireflies', name: 'Firefly Glow', emoji: '🌟', colors: ['#A9E34B', '#FFE066'] }
  ];

  var VALID_TRAIL_IDS = TRAIL_CATALOG.map(function (t) {
    return t.id;
  });

  var RECOGNIZED_PROFILE_KEYS = [
    'version',
    'playerName',
    'currentTier',
    'assessedTier',
    'placementDone',
    'stars',
    'coins',
    'lifetimeCoins',
    'bestDistance',
    'prizeCount',
    'goldenCrowns',
    'totalCorrect',
    'totalAttempts',
    'selectedCritter',
    'unlockedCritters',
    'selectedAccessory',
    'unlockedAccessories',
    'selectedTrail',
    'unlockedTrails',
    'selectedWorld',
    'cozyMode',
    'soundEnabled',
    'bgmEnabled',
    'voiceEnabled',
    'tierStats',
    'reviewQueue',
    'sessionLog',
    'telemetryLog'
  ];

  var memoryStore = Object.create(null);
  var customBackend = null;
  var lastOperationFellBack = false;

  function clampInt(val, min, max, fallback) {
    var n = Number(val);
    if (typeof val === 'boolean' || val === null || val === '' || !isFinite(n)) {
      return fallback;
    }
    var floored = Math.floor(n);
    if (floored < min) return min;
    if (floored > max) return max;
    return floored;
  }

  function nonNegInt(val, fallback) {
    var n = Number(val);
    if (typeof val === 'boolean' || val === null || val === '' || !isFinite(n)) {
      return fallback;
    }
    var floored = Math.floor(n);
    return floored < 0 ? 0 : floored;
  }

  function isValidCritterId(id) {
    return typeof id === 'string' && Object.prototype.hasOwnProperty.call(CRITTER_UNLOCKS, id);
  }

  function isValidWorldId(id) {
    return typeof id === 'string' && VALID_WORLD_IDS.indexOf(id) !== -1;
  }

  function getCritterById(id) {
    for (var i = 0; i < CRITTER_CATALOG.length; i++) {
      if (CRITTER_CATALOG[i].id === id) return CRITTER_CATALOG[i];
    }
    return CRITTER_CATALOG[0];
  }

  function getUnlockedCrittersForStars(stars) {
    var s = nonNegInt(stars, 0);
    var unlocked = ['bunny'];
    // Keep milestone unlocks compatible if stars are earned externally, while Mystery Eggs also unlock any critter
    for (var i = 1; i < CRITTER_CATALOG.length; i++) {
      if (CRITTER_CATALOG[i].starsRequired <= s && !CRITTER_CATALOG[i].prizeOnly) {
        unlocked.push(CRITTER_CATALOG[i].id);
      }
    }
    return unlocked;
  }

  function getUnlockedWorldsForCritters(unlockedCritters) {
    var count = Array.isArray(unlockedCritters) ? unlockedCritters.length : 1;
    var out = [];
    for (var i = 0; i < WORLD_CATALOG.length; i++) {
      if (count >= WORLD_CATALOG[i].crittersRequired) {
        out.push(WORLD_CATALOG[i].id);
      }
    }
    if (out.indexOf('meadow') === -1) out.unshift('meadow');
    return out;
  }

  function createEmptyTierStat() {
    return {
      attempts: 0,
      correct: 0,
      streak: 0,
      bestStreak: 0,
      recentResults: [],
      consecutiveMisses: 0
    };
  }

  function normalizeTierStat(rawStat) {
    if (!rawStat || typeof rawStat !== 'object' || Array.isArray(rawStat)) {
      return createEmptyTierStat();
    }
    var attempts = nonNegInt(rawStat.attempts, 0);
    var correct = Math.min(attempts, nonNegInt(rawStat.correct, 0));
    var streak = nonNegInt(rawStat.streak, 0);
    var bestStreak = Math.max(streak, nonNegInt(rawStat.bestStreak, 0));
    var consecutiveMisses = nonNegInt(rawStat.consecutiveMisses, 0);
    var recentResults = [];
    if (Array.isArray(rawStat.recentResults)) {
      var sliced = rawStat.recentResults.slice(-10);
      for (var i = 0; i < sliced.length; i++) {
        recentResults.push(Boolean(sliced[i]));
      }
    }
    return {
      attempts: attempts,
      correct: correct,
      streak: streak,
      bestStreak: bestStreak,
      recentResults: recentResults,
      consecutiveMisses: consecutiveMisses
    };
  }

  function normalizeReviewQueue(rawQueue) {
    if (!Array.isArray(rawQueue)) return [];
    var out = [];
    var seenKeys = Object.create(null);
    for (var i = 0; i < rawQueue.length; i++) {
      var item = rawQueue[i];
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      if (typeof item.key !== 'string') continue;
      var normKey = item.key.trim().slice(0, 80);
      if (!normKey || seenKeys[normKey]) continue;
      var hasValidAnswer =
        (typeof item.answer === 'number' && isFinite(item.answer)) ||
        (typeof item.answer === 'string' && item.answer.length > 0);
      if (!hasValidAnswer) continue;

      seenKeys[normKey] = true;
      var normalizedItem = {
        key: normKey,
        prompt: typeof item.prompt === 'string' && item.prompt.trim() ? item.prompt.trim() : normKey,
        answer: item.answer,
        tier: clampInt(item.tier, 0, 8, 0),
        op: typeof item.op === 'string' && item.op ? item.op.slice(0, 24) : '+',
        misses: Math.max(1, nonNegInt(item.misses, 1)),
        reviewStreak: nonNegInt(item.reviewStreak, 0)
      };
      if (typeof item.a === 'number' && isFinite(item.a)) normalizedItem.a = item.a;
      if (typeof item.b === 'number' && isFinite(item.b)) normalizedItem.b = item.b;
      if (item.visual && typeof item.visual === 'object' && !Array.isArray(item.visual)) {
        normalizedItem.visual = {
          type: typeof item.visual.type === 'string' ? item.visual.type : 'none',
          itemKind: typeof item.visual.itemKind === 'string' ? item.visual.itemKind : 'apple',
          leftCount: nonNegInt(item.visual.leftCount, 0),
          rightCount: nonNegInt(item.visual.rightCount, 0),
          op: typeof item.visual.op === 'string' ? item.visual.op : normalizedItem.op,
          total: nonNegInt(item.visual.total, 0)
        };
      }
      if (typeof item.hintText === 'string' && item.hintText) {
        normalizedItem.hintText = item.hintText;
      }
      out.push(normalizedItem);
    }
    return out.slice(-30);
  }

  function normalizeSessionLog(rawLog) {
    if (!Array.isArray(rawLog)) return [];
    var out = [];
    for (var i = 0; i < rawLog.length; i++) {
      var entry = rawLog[i];
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      var ts = typeof entry.ts === 'number' && isFinite(entry.ts) ? entry.ts : Date.now();
      var game = typeof entry.game === 'string' && entry.game.trim() ? entry.game.trim().slice(0, 40) : 'arcade';
      var tier = clampInt(entry.tier, 0, 8, 0);
      var correct = nonNegInt(entry.correct, 0);
      var attempts = Math.max(correct, nonNegInt(entry.attempts, correct));
      var starsEarned = nonNegInt(entry.starsEarned, 0);
      var distance = nonNegInt(entry.distance, 0);
      out.push({
        ts: ts,
        game: game,
        tier: tier,
        correct: correct,
        attempts: attempts,
        starsEarned: starsEarned,
        distance: distance
      });
    }
    return out.slice(-50);
  }

  function normalizeTelemetryLog(rawLog) {
    if (!Array.isArray(rawLog)) return [];
    var out = [];
    for (var i = 0; i < rawLog.length; i++) {
      var entry = rawLog[i];
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      out.push({
        ts: typeof entry.ts === 'number' && isFinite(entry.ts) ? Math.floor(entry.ts) : Date.now(),
        profileName: typeof entry.profileName === 'string' ? entry.profileName.slice(0, 24) : 'Sprout',
        game: typeof entry.game === 'string' ? entry.game.slice(0, 32) : 'crossy',
        level: clampInt(entry.level, 0, 8, 0),
        op: typeof entry.op === 'string' ? entry.op.slice(0, 24) : '+',
        skill: typeof entry.skill === 'string' ? entry.skill.slice(0, 24) : 'counting',
        prompt: typeof entry.prompt === 'string' ? entry.prompt.slice(0, 120) : '',
        expected: entry.expected !== undefined && entry.expected !== null ? String(entry.expected).slice(0, 40) : '',
        chosen: entry.chosen !== undefined && entry.chosen !== null ? String(entry.chosen).slice(0, 40) : '',
        correct: Boolean(entry.correct),
        responseMs: nonNegInt(entry.responseMs, 0),
        usedTapToCount: Boolean(entry.usedTapToCount),
        tapsCounted: nonNegInt(entry.tapsCounted, 0),
        attemptsOnPrompt: Math.max(1, nonNegInt(entry.attemptsOnPrompt, 1)),
        coinsEarned: nonNegInt(entry.coinsEarned, 0)
      });
    }
    return out.slice(-300);
  }

  function createDefaultProfile() {
    var tierStats = {};
    for (var t = 0; t <= 8; t++) {
      tierStats[t] = createEmptyTierStat();
    }
    return {
      version: 2,
      playerName: 'Sprout',
      currentTier: 0,
      assessedTier: 0,
      placementDone: false,
      stars: 0,
      coins: 0,
      lifetimeCoins: 0,
      bestDistance: 0,
      prizeCount: 0,
      goldenCrowns: 0,
      totalCorrect: 0,
      totalAttempts: 0,
      selectedCritter: 'bunny',
      unlockedCritters: ['bunny'],
      selectedAccessory: 'none',
      unlockedAccessories: ['none'],
      selectedTrail: 'none',
      unlockedTrails: ['none'],
      selectedWorld: 'meadow',
      cozyMode: false,
      soundEnabled: true,
      bgmEnabled: false,
      voiceEnabled: true,
      tierStats: tierStats,
      reviewQueue: [],
      sessionLog: [],
      telemetryLog: []
    };
  }

  function normalizeProfile(raw) {
    var src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    var stars = Math.min(MAX_STARS, nonNegInt(src.stars, 0));
    var coins = src.coins !== undefined ? Math.min(MAX_STARS, nonNegInt(src.coins, stars)) : stars;
    var lifetimeCoins =
      src.lifetimeCoins !== undefined
        ? Math.min(MAX_STARS, nonNegInt(src.lifetimeCoins, Math.max(stars, coins)))
        : Math.max(stars, coins);
    var totalCorrect = nonNegInt(src.totalCorrect, 0);
    var totalAttempts = Math.max(totalCorrect, nonNegInt(src.totalAttempts, 0));
    var defaultTier = src.version === 1 ? 1 : 0;
    var currentTier = clampInt(src.currentTier, 0, 8, defaultTier);
    var assessedTier = clampInt(src.assessedTier, 0, 8, currentTier);

    var unlockedSet = Object.create(null);
    var unlockedList = ['bunny'];
    unlockedSet.bunny = true;

    if (Array.isArray(src.unlockedCritters)) {
      for (var i = 0; i < src.unlockedCritters.length; i++) {
        var id = src.unlockedCritters[i];
        if (isValidCritterId(id) && !unlockedSet[id]) {
          unlockedSet[id] = true;
          unlockedList.push(id);
        }
      }
    }

    var selectedCritter =
      isValidCritterId(src.selectedCritter) && unlockedSet[src.selectedCritter]
        ? src.selectedCritter
        : 'bunny';

    var rawAcc = Array.isArray(src.unlockedAccessories) ? src.unlockedAccessories : ['none'];
    var accSet = { none: true };
    for (var ai = 0; ai < rawAcc.length; ai++) {
      if (VALID_ACCESSORY_IDS.indexOf(rawAcc[ai]) !== -1) accSet[rawAcc[ai]] = true;
    }
    var unlockedAccessories = [];
    for (var aj = 0; aj < VALID_ACCESSORY_IDS.length; aj++) {
      if (accSet[VALID_ACCESSORY_IDS[aj]]) unlockedAccessories.push(VALID_ACCESSORY_IDS[aj]);
    }
    var selectedAccessory =
      typeof src.selectedAccessory === 'string' && accSet[src.selectedAccessory]
        ? src.selectedAccessory
        : 'none';

    var rawTrail = Array.isArray(src.unlockedTrails) ? src.unlockedTrails : ['none'];
    var trailSet = { none: true };
    for (var ti = 0; ti < rawTrail.length; ti++) {
      if (VALID_TRAIL_IDS.indexOf(rawTrail[ti]) !== -1) trailSet[rawTrail[ti]] = true;
    }
    var unlockedTrails = [];
    for (var tj = 0; tj < VALID_TRAIL_IDS.length; tj++) {
      if (trailSet[VALID_TRAIL_IDS[tj]]) unlockedTrails.push(VALID_TRAIL_IDS[tj]);
    }
    var selectedTrail =
      typeof src.selectedTrail === 'string' && trailSet[src.selectedTrail]
        ? src.selectedTrail
        : 'none';

    var unlockedWorlds = getUnlockedWorldsForCritters(unlockedList);
    var selectedWorld =
      isValidWorldId(src.selectedWorld) && unlockedWorlds.indexOf(src.selectedWorld) !== -1
        ? src.selectedWorld
        : 'meadow';

    var playerName =
      typeof src.playerName === 'string' && src.playerName.trim().length > 0
        ? src.playerName.trim().slice(0, 24)
        : 'Sprout';

    var tierStats = {};
    var rawStats = src.tierStats && typeof src.tierStats === 'object' && !Array.isArray(src.tierStats) ? src.tierStats : {};
    for (var t = 0; t <= 8; t++) {
      tierStats[t] = normalizeTierStat(rawStats[t] || rawStats[String(t)]);
    }

    return {
      version: 2,
      playerName: playerName,
      currentTier: currentTier,
      assessedTier: assessedTier,
      placementDone: Boolean(src.placementDone),
      stars: stars,
      coins: coins,
      lifetimeCoins: lifetimeCoins,
      bestDistance: nonNegInt(src.bestDistance, 0),
      prizeCount: nonNegInt(src.prizeCount, 0),
      goldenCrowns: nonNegInt(src.goldenCrowns, 0),
      totalCorrect: totalCorrect,
      totalAttempts: totalAttempts,
      selectedCritter: selectedCritter,
      unlockedCritters: unlockedList,
      selectedAccessory: selectedAccessory,
      unlockedAccessories: unlockedAccessories,
      selectedTrail: selectedTrail,
      unlockedTrails: unlockedTrails,
      selectedWorld: selectedWorld,
      cozyMode: Boolean(src.cozyMode),
      soundEnabled: src.soundEnabled === undefined ? true : Boolean(src.soundEnabled),
      bgmEnabled: src.bgmEnabled === undefined ? false : Boolean(src.bgmEnabled),
      voiceEnabled: src.voiceEnabled === undefined ? true : Boolean(src.voiceEnabled),
      tierStats: tierStats,
      reviewQueue: normalizeReviewQueue(src.reviewQueue),
      sessionLog: normalizeSessionLog(src.sessionLog),
      telemetryLog: normalizeTelemetryLog(src.telemetryLog)
    };
  }

  function resolveBackend() {
    if (customBackend !== null) {
      return customBackend;
    }
    try {
      if (
        typeof root.localStorage !== 'undefined' &&
        root.localStorage &&
        typeof root.localStorage.getItem === 'function' &&
        typeof root.localStorage.setItem === 'function'
      ) {
        return root.localStorage;
      }
    } catch (_) {
      lastOperationFellBack = true;
      return null;
    }
    return null;
  }

  function isMemoryFallback() {
    if (lastOperationFellBack) return true;
    return resolveBackend() === null;
  }

  function _setStorageBackend(backendOrNull) {
    customBackend = backendOrNull === undefined ? null : backendOrNull;
    lastOperationFellBack = false;
  }

  function readRawString() {
    var backend = resolveBackend();
    if (!backend) {
      lastOperationFellBack = true;
      return Object.prototype.hasOwnProperty.call(memoryStore, STORAGE_KEY) ? memoryStore[STORAGE_KEY] : null;
    }
    try {
      var val = backend.getItem(STORAGE_KEY);
      lastOperationFellBack = false;
      return val;
    } catch (_) {
      lastOperationFellBack = true;
      return Object.prototype.hasOwnProperty.call(memoryStore, STORAGE_KEY) ? memoryStore[STORAGE_KEY] : null;
    }
  }

  function writeRawString(jsonStr) {
    memoryStore[STORAGE_KEY] = jsonStr;
    var backend = resolveBackend();
    if (!backend) {
      lastOperationFellBack = true;
      return false;
    }
    try {
      backend.setItem(STORAGE_KEY, jsonStr);
      lastOperationFellBack = false;
      return true;
    } catch (_) {
      lastOperationFellBack = true;
      return false;
    }
  }

  function syncProfileRef(target, saved) {
    if (!target || typeof target !== 'object') return saved;
    var keys = Object.keys(saved);
    for (var i = 0; i < keys.length; i++) {
      target[keys[i]] = saved[keys[i]];
    }
    return target;
  }

  function loadProfile() {
    var rawStr = readRawString();
    if (typeof rawStr !== 'string' || rawStr.trim() === '') {
      return createDefaultProfile();
    }
    try {
      var parsed = JSON.parse(rawStr);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return createDefaultProfile();
      }
      return normalizeProfile(parsed);
    } catch (_) {
      return createDefaultProfile();
    }
  }

  function saveProfile(profile) {
    var normalized = normalizeProfile(profile);
    var jsonStr = JSON.stringify(normalized);
    writeRawString(jsonStr);
    return normalized;
  }

  function exportProfileJSON(profile) {
    var target = profile && typeof profile === 'object' ? normalizeProfile(profile) : loadProfile();
    return JSON.stringify(target, null, 2);
  }

  function hasRecognizedKey(obj) {
    for (var i = 0; i < RECOGNIZED_PROFILE_KEYS.length; i++) {
      if (Object.prototype.hasOwnProperty.call(obj, RECOGNIZED_PROFILE_KEYS[i])) {
        return true;
      }
    }
    return false;
  }

  function importProfileJSON(jsonStr) {
    if (typeof jsonStr !== 'string' || !jsonStr.trim()) {
      return { ok: false, error: 'Profile backup must be a non-empty JSON string.' };
    }
    var parsed;
    try {
      parsed = JSON.parse(jsonStr);
    } catch (_) {
      return { ok: false, error: 'Could not parse JSON backup.' };
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Profile backup must be a JSON object.' };
    }
    if (parsed.version !== undefined && parsed.version !== 1 && parsed.version !== 2) {
      return { ok: false, error: 'Unsupported profile version.' };
    }
    if (!hasRecognizedKey(parsed)) {
      return { ok: false, error: 'JSON does not match a Hoppy Critters profile.' };
    }
    var saved = saveProfile(parsed);
    return { ok: true, profile: saved };
  }

  function resetProfile() {
    delete memoryStore[STORAGE_KEY];
    var backend = resolveBackend();
    if (backend && typeof backend.removeItem === 'function') {
      try {
        backend.removeItem(STORAGE_KEY);
      } catch (_) {
        lastOperationFellBack = true;
      }
    }
    var fresh = createDefaultProfile();
    saveProfile(fresh);
    return fresh;
  }

  function getNextPrizeCost(profile) {
    var hatches = profile ? nonNegInt(profile.prizeCount, 0) : 0;
    if (hatches < 3) return 15;
    if (hatches < 8) return 25;
    if (hatches < 16) return 35;
    return 45;
  }

  function hatchPrizeCritter(profile, rngFn) {
    var target = profile && typeof profile === 'object' && !Array.isArray(profile) ? profile : createDefaultProfile();
    var p = normalizeProfile(target);
    var cost = getNextPrizeCost(p);
    var rng = typeof rngFn === 'function' ? rngFn : Math.random;

    if (p.coins < cost) {
      return {
        ok: false,
        reason: 'not_enough_coins',
        cost: cost,
        coins: p.coins,
        needed: cost - p.coins
      };
    }

    var prevWorlds = getUnlockedWorldsForCritters(p.unlockedCritters);
    var locked = [];
    for (var i = 0; i < CRITTER_CATALOG.length; i++) {
      if (p.unlockedCritters.indexOf(CRITTER_CATALOG[i].id) === -1) {
        locked.push(CRITTER_CATALOG[i]);
      }
    }

    if (locked.length === 0) {
      var netCost = Math.max(0, cost - 5);
      p.coins -= netCost;
      p.prizeCount += 1;
      p.goldenCrowns += 1;
      var savedCrown = saveProfile(p);
      syncProfileRef(target, savedCrown);
      return {
        ok: true,
        critter: null,
        goldenCrown: true,
        goldenCrowns: savedCrown.goldenCrowns,
        cost: netCost,
        remainingCoins: savedCrown.coins,
        newWorldUnlocked: null,
        alreadyAllUnlocked: true,
        profile: target
      };
    }

    var idx = Math.floor(rng() * locked.length);
    if (idx < 0) idx = 0;
    if (idx >= locked.length) idx = locked.length - 1;
    var picked = locked[idx];

    p.coins -= cost;
    p.prizeCount += 1;
    p.unlockedCritters.push(picked.id);
    p.selectedCritter = picked.id;

    var nextWorlds = getUnlockedWorldsForCritters(p.unlockedCritters);
    var newWorldUnlocked = null;
    for (var w = 0; w < nextWorlds.length; w++) {
      if (prevWorlds.indexOf(nextWorlds[w]) === -1) {
        for (var wc = 0; wc < WORLD_CATALOG.length; wc++) {
          if (WORLD_CATALOG[wc].id === nextWorlds[w]) {
            newWorldUnlocked = WORLD_CATALOG[wc];
            break;
          }
        }
        break;
      }
    }

    var saved = saveProfile(p);
    syncProfileRef(target, saved);

    return {
      ok: true,
      critter: picked,
      goldenCrown: false,
      cost: cost,
      remainingCoins: saved.coins,
      newWorldUnlocked: newWorldUnlocked,
      alreadyAllUnlocked: false,
      profile: target
    };
  }

  function recordGameSession(profile, summary) {
    var target = profile && typeof profile === 'object' && !Array.isArray(profile) ? profile : createDefaultProfile();
    var preNormalized = normalizeProfile(target);
    var prevUnlocked = preNormalized.unlockedCritters.slice();
    var prevSet = Object.create(null);
    for (var i = 0; i < prevUnlocked.length; i++) {
      prevSet[prevUnlocked[i]] = true;
    }

    var s = summary && typeof summary === 'object' ? summary : {};
    var correct = nonNegInt(s.correct, 0);
    var attempts = Math.max(correct, nonNegInt(s.attempts, correct));
    var earned = Math.min(MAX_STARS, nonNegInt(s.coinsEarned !== undefined ? s.coinsEarned : s.starsEarned, 0));
    var tier = clampInt(s.tier, 0, 8, preNormalized.currentTier || 0);
    var game = typeof s.game === 'string' && s.game.trim() ? s.game.trim().slice(0, 40) : 'arcade';
    var ts = typeof s.ts === 'number' && isFinite(s.ts) ? s.ts : Date.now();
    var distance = nonNegInt(s.distance, 0);

    preNormalized.stars = Math.min(MAX_STARS, preNormalized.stars + earned);
    preNormalized.coins = Math.min(MAX_STARS, preNormalized.coins + earned);
    preNormalized.lifetimeCoins = Math.min(MAX_STARS, preNormalized.lifetimeCoins + earned);
    if (distance > preNormalized.bestDistance) {
      preNormalized.bestDistance = distance;
    }

    if (s.totalsAlreadyRecorded !== true) {
      preNormalized.totalCorrect += correct;
      preNormalized.totalAttempts = Math.max(
        preNormalized.totalCorrect,
        preNormalized.totalAttempts + attempts
      );
    }

    if (attempts > 0 || earned > 0 || distance > 0) {
      preNormalized.sessionLog.push({
        ts: ts,
        game: game,
        tier: tier,
        correct: correct,
        attempts: attempts,
        starsEarned: earned,
        distance: distance
      });
      if (preNormalized.sessionLog.length > 50) {
        preNormalized.sessionLog = preNormalized.sessionLog.slice(-50);
      }
    }

    var saved = saveProfile(preNormalized);
    syncProfileRef(target, saved);

    return {
      profile: target,
      newlyUnlocked: []
    };
  }

  function unlockNextAccessory(profile) {
    if (!profile || typeof profile !== 'object') return { unlocked: false, accessory: null };
    if (!Array.isArray(profile.unlockedAccessories)) profile.unlockedAccessories = ['none'];
    for (var i = 1; i < ACCESSORY_CATALOG.length; i++) {
      var acc = ACCESSORY_CATALOG[i];
      if (profile.unlockedAccessories.indexOf(acc.id) === -1) {
        profile.unlockedAccessories.push(acc.id);
        profile.selectedAccessory = acc.id;
        return { unlocked: true, accessory: acc };
      }
    }
    return { unlocked: false, accessory: null };
  }

  function unlockNextTrail(profile) {
    if (!profile || typeof profile !== 'object') return { unlocked: false, trail: null };
    if (!Array.isArray(profile.unlockedTrails)) profile.unlockedTrails = ['none'];
    for (var i = 1; i < TRAIL_CATALOG.length; i++) {
      var tr = TRAIL_CATALOG[i];
      if (profile.unlockedTrails.indexOf(tr.id) === -1) {
        profile.unlockedTrails.push(tr.id);
        profile.selectedTrail = tr.id;
        return { unlocked: true, trail: tr };
      }
    }
    return { unlocked: false, trail: null };
  }

  EduGames.Storage = {
    STORAGE_KEY: STORAGE_KEY,
    CRITTER_UNLOCKS: CRITTER_UNLOCKS,
    CRITTER_CATALOG: CRITTER_CATALOG,
    VALID_CRITTER_IDS: VALID_CRITTER_IDS,
    ACCESSORY_CATALOG: ACCESSORY_CATALOG,
    VALID_ACCESSORY_IDS: VALID_ACCESSORY_IDS,
    TRAIL_CATALOG: TRAIL_CATALOG,
    VALID_TRAIL_IDS: VALID_TRAIL_IDS,
    WORLD_CATALOG: WORLD_CATALOG,
    VALID_WORLD_IDS: VALID_WORLD_IDS,
    createDefaultProfile: createDefaultProfile,
    normalizeProfile: normalizeProfile,
    loadProfile: loadProfile,
    saveProfile: saveProfile,
    exportProfileJSON: exportProfileJSON,
    importProfileJSON: importProfileJSON,
    resetProfile: resetProfile,
    recordGameSession: recordGameSession,
    getUnlockedCrittersForStars: getUnlockedCrittersForStars,
    getUnlockedWorldsForCritters: getUnlockedWorldsForCritters,
    getCritterById: getCritterById,
    getNextPrizeCost: getNextPrizeCost,
    hatchPrizeCritter: hatchPrizeCritter,
    unlockNextAccessory: unlockNextAccessory,
    unlockNextTrail: unlockNextTrail,
    isMemoryFallback: isMemoryFallback,
    _setStorageBackend: _setStorageBackend
  };
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
