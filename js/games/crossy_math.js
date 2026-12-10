(function (root) {
  'use strict';

  var EduGames = (root.EduGames = root.EduGames || {});

  var COLS = 7;
  var START_COL = 3;
  var DOOR_COLS = [1, 3, 5];
  var STEP_DT = 1 / 60;
  var HOP_DURATION = 0.13;
  var BOUNCE_DURATION = 0.22;
  var INVULN_DURATION = 0.70;
  var SHIELD_DURATION = 4.2;
  var DEFAULT_MAX_HEARTS = 3;
  var INITIAL_GEN_ROWS = 36;
  var LOOKAHEAD_ROWS = 22;

  var LOGICAL_W = 1280;
  var LOGICAL_H = 720;

  var VEHICLE_COLORS = ['#FF6B6B', '#FFD43B', '#51CF66', '#4DABF7', '#F06595', '#FF922B'];
  var VEHICLE_KINDS = ['car', 'truck', 'bus', 'bike'];
  var FLOWER_COLORS = ['#FF8787', '#FFD43B', '#F06595', '#B197FC', '#FFFFFF'];
  var DOOR_ACCENTS = ['#FFD43B', '#63E6BE', '#B197FC'];

  var ROAD_WRAP_SPAN = COLS + 5.0;
  var RIVER_WRAP_SPAN = COLS + 5.4;
  var nextMountSeedSeq = 0;

  function createDynamicSeed(excludeSeed) {
    nextMountSeedSeq = (nextMountSeedSeq + 1) | 0;
    var randPart = Math.floor(Math.random() * 0x100000000);
    var candidate = ((Date.now() ^ randPart ^ Math.imul(nextMountSeedSeq, 0x9e3779b1)) >>> 0) || 1;
    if (typeof excludeSeed === 'number' && isFinite(excludeSeed) && candidate === (excludeSeed >>> 0)) {
      candidate = ((candidate + 0x9e3779b9) >>> 0) || 1;
    }
    return candidate;
  }

  function mulberry32(seed) {
    var s = (seed >>> 0) || 0x51a7beef;
    return function () {
      s = (s + 0x6d2b79f5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createFallbackProfile() {
    var tierStats = {};
    for (var t = 0; t <= 8; t++) {
      tierStats[t] = {
        attempts: 0,
        correct: 0,
        streak: 0,
        bestStreak: 0,
        recentResults: [],
        consecutiveMisses: 0
      };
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

  function cloneQuestion(q) {
    if (!q) return null;
    return {
      id: q.id,
      key: q.key,
      tier: q.tier,
      op: q.op,
      prompt: q.prompt,
      a: q.a,
      b: q.b,
      answer: q.answer,
      choices: Array.isArray(q.choices) ? q.choices.slice() : [],
      visual: q.visual
        ? {
            type: q.visual.type,
            itemKind: q.visual.itemKind || 'apple',
            leftCount: q.visual.leftCount,
            rightCount: q.visual.rightCount,
            op: q.visual.op,
            total: q.visual.total
          }
        : { type: 'none', itemKind: 'apple', leftCount: 0, rightCount: 0, op: '+', total: 0 },
      hintText: q.hintText || '',
      storyIcon: q.storyIcon || '',
      voiceClips: Array.isArray(q.voiceClips) ? q.voiceClips.slice() : [],
      spokenPrompt: q.spokenPrompt || '',
      isReview: Boolean(q.isReview)
    };
  }

  function cloneZone(z) {
    if (!z) return null;
    return {
      id: z.id,
      kind: z.kind,
      blockIndex: z.blockIndex,
      approachRow: z.approachRow,
      startRow: z.startRow,
      endRow: z.endRow,
      cleared: Boolean(z.cleared),
      openDoorIndex: z.openDoorIndex,
      openAnim: z.openAnim,
      gateShakeTimer: z.gateShakeTimer,
      wrongDoorTried: z.wrongDoorTried.slice(),
      attemptsOnZone: z.attemptsOnZone,
      missesOnZone: z.missesOnZone,
      openedAtMs: z.openedAtMs,
      tapsUsed: z.tapsUsed,
      tappedIndices: z.tappedIndices.slice(),
      question: cloneQuestion(z.question)
    };
  }

  function createEngine(options) {
    var opts = options && typeof options === 'object' ? options : {};
    var storage = opts.storage || EduGames.Storage || null;
    var curriculum = opts.curriculum || EduGames.Curriculum || null;
    var telemetry = opts.telemetry || EduGames.Telemetry || null;
    var voice = opts.voice || EduGames.Voice || null;
    var audio = opts.audio || EduGames.Audio || null;

    var profile = opts.profile;
    if (!profile || typeof profile !== 'object') {
      if (storage && typeof storage.loadProfile === 'function') {
        profile = storage.loadProfile();
      } else {
        profile = createFallbackProfile();
      }
    }

    var baseSeed = typeof opts.seed === 'number' && isFinite(opts.seed) ? (opts.seed >>> 0) : 0x51a7beef;
    var customRng = typeof opts.rng === 'function' ? opts.rng : null;
    var rng = customRng || mulberry32(baseSeed);
    var autoSave = opts.autoSave !== false;
    var explicitCozy = typeof opts.cozyMode === 'boolean' ? opts.cozyMode : null;
    var onEvent = typeof opts.onEvent === 'function' ? opts.onEvent : null;

    var phase = 'playing';
    var maxHearts = DEFAULT_MAX_HEARTS;
    var hearts = maxHearts;
    var distance = 0;
    var sessionCoins = 0;
    var pendingCoins = 0;
    var freeLaneCoinsSinceGate = 0;
    var MAX_FREE_COINS_PER_GATE = 1;
    var sessionCorrect = 0;
    var pendingCorrect = 0;
    var sessionAttempts = 0;
    var pendingAttempts = 0;
    var streak = 0;
    var elapsedTime = 0;
    var accumulator = 0;
    var camRow = 1.6;
    var camCol = 3.0;
    var activeZoneId = null;
    var lastClearedZoneId = null;
    var lastQuestionKey = null;
    var visualHintActive = false;
    var shieldTimer = 0;
    var chompProgress = 0;
    var nextBlockIndex = 0;
    var lanes = [];
    var zonesById = Object.create(null);
    var particles = [];
    var popups = [];

    var player = {
      row: 0,
      col: START_COL,
      colFloat: START_COL,
      visualRow: 0,
      visualCol: START_COL,
      startRow: 0,
      startCol: START_COL,
      targetRow: 0,
      targetCol: START_COL,
      hopTimer: 0,
      hopDuration: HOP_DURATION,
      isBouncing: false,
      squashX: 1,
      squashY: 1,
      facing: 1,
      ridingLog: false,
      lastSafeRow: 0,
      invulnTimer: 0,
      happyTimer: 0,
      oopsTimer: 0,
      blinkTimer: 0,
      blinkCooldown: 2.2,
      queuedMove: null
    };

    function emit(name, payload) {
      if (onEvent) {
        onEvent(name, payload || {});
      }
    }

    function playSfx(cue, arg) {
      if (audio && typeof audio.play === 'function') {
        try {
          audio.play(cue, arg);
        } catch (_) {}
      }
    }

    function speakClip(id) {
      if (voice && typeof voice.speakClip === 'function' && profile.voiceEnabled !== false) {
        try {
          voice.speakClip(id);
        } catch (_) {}
      }
    }

    function speakQuestion(q) {
      if (voice && typeof voice.speakQuestion === 'function' && profile.voiceEnabled !== false) {
        try {
          voice.speakQuestion(q);
        } catch (_) {}
      }
    }

    function isCozyMode() {
      if (explicitCozy !== null) return explicitCozy;
      return Boolean(profile && profile.cozyMode);
    }

    function makeMeadowDecor(rowIdx, allowTreesOnTrack) {
      var items = [];
      // Scenic outer trees/flowers along the margins
      for (var m = 0; m < 4; m++) {
        var isLeft = m < 2;
        var marginCol = isLeft
          ? -3.4 + rng() * 2.3
          : COLS + 0.5 + rng() * 2.5;
        items.push({
          kind: rng() < 0.7 ? 'tree' : 'flower',
          col: marginCol,
          scale: 0.85 + rng() * 0.35,
          color: FLOWER_COLORS[Math.floor(rng() * FLOWER_COLORS.length)]
        });
      }
      // Subtle flowers & optional edge trees inside track
      for (var c = 0; c < COLS; c++) {
        if (rowIdx <= 1 && c === START_COL) continue;
        if (allowTreesOnTrack && (c === 0 || c === COLS - 1) && rng() < 0.45) {
          items.push({
            kind: 'tree',
            col: c,
            scale: 0.92,
            blocking: true
          });
        } else if (rng() < 0.25) {
          items.push({
            kind: 'flower',
            col: c + (rng() - 0.5) * 0.32,
            color: FLOWER_COLORS[Math.floor(rng() * FLOWER_COLORS.length)]
          });
        }
      }
      return items;
    }

    function makeCoinForLane(rowIdx, preferredCol) {
      var col = typeof preferredCol === 'number' ? preferredCol : Math.floor(rng() * COLS);
      if (rowIdx === 0 && col === START_COL) col = 2;
      return {
        id: 'coin_' + rowIdx + '_' + col,
        col: col,
        collected: false
      };
    }

    function makeRoadVehicles(rowIdx, blockIdx, laneOffset) {
      var vehicles = [];
      var isFirstRoad = blockIdx === 0 && laneOffset === 0;
      var dir = isFirstRoad ? 1 : (rng() < 0.5 ? 1 : -1);
      var speedBoost = Math.min(1.05, blockIdx * 0.08);
      var baseSpeed = isFirstRoad ? 1.85 : (1.45 + rng() * 0.95 + speedBoost);
      var count = isFirstRoad ? 2 : (rng() < 0.55 ? 2 : 3);
      var span = ROAD_WRAP_SPAN;
      var spacing = span / count;
      var startPhase = isFirstRoad ? 0.5 : rng() * spacing;

      for (var i = 0; i < count; i++) {
        var kind = VEHICLE_KINDS[Math.floor(rng() * VEHICLE_KINDS.length)];
        var width = kind === 'bus' ? 1.82 : (kind === 'truck' ? 1.72 : (kind === 'bike' ? 0.72 : 1.32));
        var xPos = isFirstRoad
          ? (i === 0 ? 0.2 : 5.4)
          : (-2.5 + ((startPhase + i * spacing) % span));
        vehicles.push({
          id: 'v_' + rowIdx + '_' + i,
          kind: kind,
          x: xPos,
          width: width,
          dir: dir,
          speed: baseSpeed,
          color: VEHICLE_COLORS[Math.floor(rng() * VEHICLE_COLORS.length)]
        });
      }
      return vehicles;
    }

    function makeRiverLogs(rowIdx, blockIdx, laneOffset) {
      var logs = [];
      var isFirstRiver = blockIdx === 0 && laneOffset === 0;
      var dir = isFirstRiver ? 1 : (laneOffset % 2 === 0 ? 1 : -1);
      var baseSpeed = isFirstRiver ? 0.92 : (0.85 + rng() * 0.55);
      var count = 2;
      var span = RIVER_WRAP_SPAN;
      var spacing = span / count;
      var startOffset = isFirstRiver ? 0.2 : rng() * spacing;

      for (var i = 0; i < count; i++) {
        var width = 1.95 + rng() * 0.35;
        var xPos = isFirstRiver
          ? (i === 0 ? 1.6 : 5.2)
          : (-2.4 + ((startOffset + i * spacing) % span));
        logs.push({
          id: 'l_' + rowIdx + '_' + i,
          x: xPos,
          width: width,
          dir: dir,
          speed: baseSpeed,
          bobPhase: rng() * Math.PI * 2
        });
      }
      return logs;
    }

    function createGateZone(id, blockIndex, approachRow, gateRow) {
      var z = {
        id: id,
        kind: 'gate',
        blockIndex: blockIndex,
        approachRow: approachRow,
        startRow: gateRow,
        endRow: gateRow,
        cleared: false,
        openDoorIndex: -1,
        openAnim: 0,
        gateShakeTimer: 0,
        wrongDoorTried: [false, false, false],
        attemptsOnZone: 0,
        missesOnZone: 0,
        openedAtMs: 0,
        tapsUsed: 0,
        tappedIndices: [],
        question: null
      };
      zonesById[id] = z;
      return z;
    }

    function appendBlock() {
      var k = nextBlockIndex;
      nextBlockIndex += 1;

      // Free-flowing Crossy Road lanes (6-8 rows) BEFORE each Magic Treasure Gate!
      // 1. Starter grass transition
      var g0 = lanes.length;
      lanes.push({
        row: g0,
        type: 'meadow',
        isApproach: false,
        isCheckpoint: false,
        decor: makeMeadowDecor(g0, k > 0),
        coin: rng() < 0.7 ? makeCoinForLane(g0) : null
      });

      // 2. Road section (1-2 lanes of free traffic dodging)
      var roadCount = k === 0 ? 2 : (rng() < 0.65 ? 2 : 1);
      for (var r = 0; r < roadCount; r++) {
        var roadRow = lanes.length;
        lanes.push({
          row: roadRow,
          type: 'road',
          isApproach: false,
          isCheckpoint: false,
          vehicles: makeRoadVehicles(roadRow, k, r),
          coin: rng() < 0.45 ? makeCoinForLane(roadRow) : null,
          decor: makeMeadowDecor(roadRow, false)
        });
      }

      // 3. Safe grass median with a coin
      var medRow = lanes.length;
      lanes.push({
        row: medRow,
        type: 'meadow',
        isApproach: false,
        isCheckpoint: false,
        decor: makeMeadowDecor(medRow, true),
        coin: makeCoinForLane(medRow)
      });

      // 4. River section (1-2 lanes of drifting logs) OR Railway crossing on later blocks
      if (k >= 1 && k % 2 === 1) {
        var railRow = lanes.length;
        lanes.push({
          row: railRow,
          type: 'rail',
          isApproach: false,
          isCheckpoint: false,
          train: {
            active: false,
            warning: false,
            timer: 1.5 + rng() * 2.2,
            x: -8,
            dir: rng() < 0.5 ? 1 : -1,
            speed: 14.5,
            length: 5.4
          },
          coin: makeCoinForLane(railRow, 3),
          decor: makeMeadowDecor(railRow, false)
        });
      }

      var riverCount = k === 0 ? 1 : (rng() < 0.45 ? 2 : 1);
      for (var rv = 0; rv < riverCount; rv++) {
        var riverRow = lanes.length;
        lanes.push({
          row: riverRow,
          type: 'river',
          isApproach: false,
          isCheckpoint: false,
          logs: makeRiverLogs(riverRow, k, rv),
          lilyCols: rv === 0 && k === 0 ? [0, 6] : (rng() < 0.4 ? [0] : []),
          coin: rng() < 0.4 ? makeCoinForLane(riverRow, 3) : null,
          decor: makeMeadowDecor(riverRow, false)
        });
      }

      // 5. Gate approach plaza + 3-Door Magic Treasure Gate
      var gateApproachRow = lanes.length;
      var gateZoneId = 'z_' + k + '_gate';
      lanes.push({
        row: gateApproachRow,
        type: 'meadow',
        isApproach: true,
        isCheckpoint: false,
        triggerZoneId: gateZoneId,
        zoneId: null,
        decor: makeMeadowDecor(gateApproachRow, false)
      });

      var gateRow = lanes.length;
      createGateZone(gateZoneId, k, gateApproachRow, gateRow);
      lanes.push({
        row: gateRow,
        type: 'gate',
        isApproach: false,
        isCheckpoint: false,
        triggerZoneId: null,
        zoneId: gateZoneId,
        doorCols: DOOR_COLS.slice(),
        decor: makeMeadowDecor(gateRow, false)
      });

      // 6. Victory Checkpoint Meadow right beyond the doors
      var cpRow = lanes.length;
      lanes.push({
        row: cpRow,
        type: 'meadow',
        isApproach: false,
        isCheckpoint: true,
        checkpointIndex: k + 1,
        triggerZoneId: null,
        zoneId: null,
        coin: makeCoinForLane(cpRow, 3),
        decor: makeMeadowDecor(cpRow, false)
      });
    }

    function ensureRowsGenerated(minRows) {
      while (lanes.length < minRows) {
        appendBlock();
      }
    }

    function buildInitialWorld() {
      lanes = [];
      zonesById = Object.create(null);
      nextBlockIndex = 0;
      lanes.push({
        row: 0,
        type: 'meadow',
        isApproach: false,
        isCheckpoint: true,
        checkpointIndex: 0,
        triggerZoneId: null,
        zoneId: null,
        decor: makeMeadowDecor(0, false)
      });
      ensureRowsGenerated(INITIAL_GEN_ROWS);
    }

    function generateZoneQuestion(zone) {
      var tier = profile && typeof profile.currentTier === 'number' ? profile.currentTier : 0;
      if (curriculum && typeof curriculum.generateQuestion === 'function') {
        var q = curriculum.generateQuestion(tier, {
          rng: rng,
          profile: profile,
          excludeKey: lastQuestionKey
        });
        lastQuestionKey = q.key;
        zone.question = q;
        return q;
      }
      var fallbackQ = {
        id: 'q_fb_' + zone.id,
        key: '0:count:3:0',
        tier: 0,
        op: 'count',
        prompt: 'Count! (3)',
        a: 3,
        b: 0,
        answer: 3,
        choices: [2, 3, 4],
        visual: { type: 'tap_count', itemKind: 'apple', leftCount: 3, rightCount: 0, op: 'count', total: 3 },
        hintText: 'Tap each one to count!',
        voiceClips: ['count_items'],
        spokenPrompt: 'Tap each one to count! How many are there?',
        isReview: false
      };
      zone.question = fallbackQ;
      return fallbackQ;
    }

    function ensureZoneQuestion(zone) {
      if (!zone) return null;
      if (!zone.question) {
        return generateZoneQuestion(zone);
      }
      return zone.question;
    }

    function spawnParticles(wx, wy, wz, color, count) {
      var colors = Array.isArray(color) ? color : [color || '#FFD43B'];
      for (var i = 0; i < (count || 10); i++) {
        var ang = rng() * Math.PI * 2;
        var spd = 1.2 + rng() * 2.6;
        particles.push({
          x: wx,
          y: wy,
          z: wz || 0.4,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd * 0.5,
          vz: 2.2 + rng() * 2.6,
          size: 0.10 + rng() * 0.08,
          life: 0.55 + rng() * 0.4,
          maxLife: 0.95,
          color: colors[i % colors.length]
        });
      }
    }

    function spawnPopup(wx, wy, text, color) {
      popups.push({
        x: wx,
        y: wy,
        z: 0.9,
        text: text,
        color: color || '#FFD43B',
        life: 1.05,
        maxLife: 1.05
      });
    }

    function updateActiveZoneForPlayerRow() {
      var lane = lanes[player.row];
      var zId = lane ? (lane.triggerZoneId || lane.zoneId) : null;
      if (zId) {
        var z = zonesById[zId];
        if (z && !z.cleared) {
          var isNew = activeZoneId !== z.id;
          activeZoneId = z.id;
          lastClearedZoneId = null;
          ensureZoneQuestion(z);
          if (isNew) {
            z.openedAtMs = Date.now();
            chompProgress = 0;
            speakQuestion(z.question);
            emit('zone_activated', { zone: cloneZone(z) });
          }
          return;
        }
      }
      activeZoneId = null;
    }

    function commitSession() {
      if (pendingAttempts <= 0 && pendingCoins <= 0 && distance <= 0) {
        return null;
      }
      if (!storage || typeof storage.recordGameSession !== 'function') {
        pendingCoins = 0;
        pendingCorrect = 0;
        pendingAttempts = 0;
        return null;
      }
      var res = storage.recordGameSession(profile, {
        game: 'crossy',
        tier: profile && typeof profile.currentTier === 'number' ? profile.currentTier : 0,
        correct: pendingCorrect,
        attempts: pendingAttempts,
        coinsEarned: pendingCoins,
        distance: distance,
        totalsAlreadyRecorded: true
      });
      pendingCoins = 0;
      pendingCorrect = 0;
      pendingAttempts = 0;
      return res;
    }

    function getBlockingTreeAt(rowIdx, colIdx) {
      var lane = lanes[rowIdx];
      if (!lane || !Array.isArray(lane.decor)) return false;
      for (var i = 0; i < lane.decor.length; i++) {
        var d = lane.decor[i];
        if (d.blocking && Math.round(d.col) === colIdx) {
          return true;
        }
      }
      return false;
    }

    function spawnHopTrail(col, row) {
      var trailId = profile && profile.selectedTrail ? profile.selectedTrail : 'none';
      if (trailId === 'none') return;
      var colors = ['#FFD43B'];
      if (storage && Array.isArray(storage.TRAIL_CATALOG)) {
        for (var i = 0; i < storage.TRAIL_CATALOG.length; i++) {
          if (storage.TRAIL_CATALOG[i].id === trailId && Array.isArray(storage.TRAIL_CATALOG[i].colors)) {
            colors = storage.TRAIL_CATALOG[i].colors;
            break;
          }
        }
      }
      for (var p = 0; p < 5; p++) {
        spawnParticles(col, row, 0.25, colors[p % colors.length], 2);
      }
    }

    function checkCoinPickup() {
      var lane = lanes[player.row];
      if (!lane || !lane.coin || lane.coin.collected) return;
      if (Math.round(lane.coin.col) === player.col) {
        lane.coin.collected = true;
        playSfx('star');
        spawnParticles(player.col, player.row, 0.5, '#FFD43B', 8);
        if (freeLaneCoinsSinceGate < MAX_FREE_COINS_PER_GATE) {
          freeLaneCoinsSinceGate += 1;
          sessionCoins += 1;
          pendingCoins += 1;
          spawnPopup(player.col, player.row, '+1 🪙', '#FFD43B');
          if (autoSave) commitSession();
          emit('coin_collected', { coins: sessionCoins, totalProfileCoins: profile.coins });
        } else {
          spawnPopup(player.col, player.row, '+1 ⭐', '#74C0FC');
        }
      }
    }

    function findLogUnderPlayer(lane, colFloat) {
      if (!lane) return null;
      if (Array.isArray(lane.lilyCols)) {
        for (var li = 0; li < lane.lilyCols.length; li++) {
          if (Math.abs(colFloat - lane.lilyCols[li]) < 0.55) {
            return { x: lane.lilyCols[li], width: 1.1, dir: 0, speed: 0, stationary: true };
          }
        }
      }
      if (!Array.isArray(lane.logs)) return null;
      for (var i = 0; i < lane.logs.length; i++) {
        var log = lane.logs[i];
        var half = log.width * 0.5 + 0.34;
        if (Math.abs(colFloat - log.x) <= half) {
          return log;
        }
      }
      return null;
    }

    function handleHazard(reason) {
      if (phase !== 'playing') return;
      if (player.invulnTimer > 0 || shieldTimer > 0) {
        if (shieldTimer > 0) {
          spawnParticles(player.col, player.row, 0.5, ['#FFD43B', '#63E6BE', '#FF8FAB'], 8);
        }
        return;
      }

      playSfx('oops');
      player.oopsTimer = 0.65;
      player.invulnTimer = INVULN_DURATION;
      streak = 0;
      spawnParticles(player.col, player.row, 0.4, reason === 'water' ? '#74C0FC' : '#FF8787', 12);

      var safeRow = Math.max(0, player.lastSafeRow);
      player.row = safeRow;
      player.col = START_COL;
      player.colFloat = START_COL;
      player.visualRow = safeRow;
      player.visualCol = START_COL;
      player.startRow = safeRow;
      player.startCol = START_COL;
      player.targetRow = safeRow;
      player.targetCol = START_COL;
      player.hopTimer = 0;
      player.isBouncing = false;
      player.ridingLog = false;
      player.queuedMove = null;

      if (!isCozyMode()) {
        hearts = Math.max(0, hearts - 1);
        if (hearts <= 0) {
          phase = 'gameover';
          commitSession();
          emit('gameover', { distance: distance, sessionCoins: sessionCoins });
          return;
        }
      }

      updateActiveZoneForPlayerRow();
      emit('hazard', { reason: reason, hearts: hearts });
    }

    function stepPlayerHop(dt) {
      if (player.hopTimer > 0) {
        player.hopTimer = Math.max(0, player.hopTimer - dt);
        var duration = player.isBouncing ? BOUNCE_DURATION : player.hopDuration;
        var p = 1 - player.hopTimer / duration;
        var ease = 1 - (1 - p) * (1 - p);

        if (player.isBouncing) {
          var peak = Math.sin(p * Math.PI);
          player.visualRow = player.startRow + (player.targetRow - player.startRow) * peak * 0.42;
          player.visualCol = player.startCol + (player.targetCol - player.startCol) * peak * 0.42;
          player.squashX = 1 + peak * 0.16;
          player.squashY = 1 - peak * 0.14;
        } else {
          player.visualRow = player.startRow + (player.targetRow - player.startRow) * ease;
          player.visualCol = player.startCol + (player.targetCol - player.startCol) * ease;
          var arc = Math.sin(p * Math.PI);
          player.squashX = 1 - arc * 0.14;
          player.squashY = 1 + arc * 0.22;
        }

        if (player.hopTimer === 0) {
          var wasBouncing = player.isBouncing;
          player.visualRow = player.row;
          player.visualCol = player.colFloat;
          player.squashX = 1.18;
          player.squashY = 0.84;
          player.isBouncing = false;
          player.hopDuration = HOP_DURATION;

          var landedLane = lanes[player.row];
          if (landedLane) {
            if (landedLane.type === 'meadow') {
              player.lastSafeRow = player.row;
              player.colFloat = player.col;
              player.visualCol = player.col;
            } else if (landedLane.type === 'river') {
              var log = findLogUnderPlayer(landedLane, player.colFloat);
              if (log) {
                player.ridingLog = true;
              } else {
                handleHazard('water');
              }
            }
          }

          if (player.row > distance) {
            distance = player.row;
            if (profile && distance > (profile.bestDistance || 0)) {
              profile.bestDistance = distance;
            }
          }

          checkCoinPickup();
          updateActiveZoneForPlayerRow();
          if (!wasBouncing) {
            emit('hop_landed', { row: player.row, col: player.col, distance: distance });
          }

          if (player.queuedMove && phase === 'playing') {
            var qm = player.queuedMove;
            player.queuedMove = null;
            attemptMove(qm.dx, qm.dy);
          }
        }
      } else {
        player.squashX += (1 - player.squashX) * Math.min(1, dt * 15);
        player.squashY += (1 - player.squashY) * Math.min(1, dt * 15);
      }
    }

    function stepEnvironment(dt) {
      var minActiveRow = Math.max(0, player.row - 6);
      var maxActiveRow = Math.min(lanes.length - 1, player.row + 18);

      for (var r = minActiveRow; r <= maxActiveRow; r++) {
        var lane = lanes[r];
        if (!lane) continue;

        if (lane.type === 'road' && Array.isArray(lane.vehicles)) {
          for (var i = 0; i < lane.vehicles.length; i++) {
            var v = lane.vehicles[i];
            v.x += v.dir * v.speed * dt;
            if (v.dir > 0 && v.x > COLS + 2.8) {
              v.x -= ROAD_WRAP_SPAN;
            } else if (v.dir < 0 && v.x < -3.2) {
              v.x += ROAD_WRAP_SPAN;
            }
          }
        } else if (lane.type === 'rail' && lane.train) {
          var tr = lane.train;
          tr.timer -= dt;
          if (!tr.active && !tr.warning && tr.timer <= 1.35) {
            tr.warning = true;
          }
          if (!tr.active && tr.timer <= 0) {
            tr.active = true;
            tr.warning = false;
            tr.x = tr.dir > 0 ? -7.5 : COLS + 7.5;
          }
          if (tr.active) {
            tr.x += tr.dir * tr.speed * dt;
            if ((tr.dir > 0 && tr.x > COLS + 9.0) || (tr.dir < 0 && tr.x < -9.0)) {
              tr.active = false;
              tr.timer = 2.8 + rng() * 2.4;
            }
          }
        } else if (lane.type === 'river' && Array.isArray(lane.logs)) {
          for (var j = 0; j < lane.logs.length; j++) {
            var log = lane.logs[j];
            log.x += log.dir * log.speed * dt;
            log.bobPhase += dt * 3.0;
            if (log.dir > 0 && log.x > COLS + 2.8) {
              log.x -= RIVER_WRAP_SPAN;
            } else if (log.dir < 0 && log.x < -3.2) {
              log.x += RIVER_WRAP_SPAN;
            }
          }
        }
      }

      // Ride log smoothly while standing (or bouncing) on river
      if ((player.hopTimer === 0 || player.isBouncing) && phase === 'playing') {
        var pLane = lanes[player.row];
        if (pLane && pLane.type === 'river') {
          var riding = findLogUnderPlayer(pLane, player.colFloat);
          if (riding) {
            player.ridingLog = true;
            if (!riding.stationary) {
              var drift = riding.dir * riding.speed * dt;
              player.colFloat = Math.max(-0.2, Math.min(COLS - 0.8, player.colFloat + drift));
              player.col = Math.max(0, Math.min(COLS - 1, Math.round(player.colFloat)));
              if (player.isBouncing) {
                player.startCol += drift;
                player.targetCol += drift;
              } else {
                player.visualCol = player.colFloat;
              }
            }
          } else if (player.hopTimer === 0) {
            player.ridingLog = false;
            handleHazard('water');
          }
        } else {
          player.ridingLog = false;
        }
      }

      // Road & train collisions
      if (player.hopTimer === 0 && phase === 'playing') {
        var cLane = lanes[player.row];
        if (cLane && cLane.type === 'road' && Array.isArray(cLane.vehicles)) {
          for (var vi = 0; vi < cLane.vehicles.length; vi++) {
            var veh = cLane.vehicles[vi];
            if (Math.abs(player.colFloat - veh.x) < veh.width * 0.44 + 0.24) {
              handleHazard('vehicle');
              break;
            }
          }
        } else if (cLane && cLane.type === 'rail' && cLane.train && cLane.train.active) {
          var train = cLane.train;
          if (Math.abs(player.colFloat - train.x) < train.length * 0.46 + 0.24) {
            handleHazard('train');
          }
        }
      }

      // Gate animations
      var zIds = Object.keys(zonesById);
      for (var zi = 0; zi < zIds.length; zi++) {
        var z = zonesById[zIds[zi]];
        if (z.cleared && z.openAnim < 1) {
          z.openAnim = Math.min(1, z.openAnim + dt * 4.5);
        }
        if (z.gateShakeTimer > 0) {
          z.gateShakeTimer = Math.max(0, z.gateShakeTimer - dt);
        }
      }
    }

    function stepParticlesAndCamera(dt) {
      if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);
      if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
      if (player.happyTimer > 0) player.happyTimer = Math.max(0, player.happyTimer - dt);
      if (player.oopsTimer > 0) player.oopsTimer = Math.max(0, player.oopsTimer - dt);

      if (activeZoneId && chompProgress < 1) {
        chompProgress = Math.min(1, chompProgress + dt * 1.15);
      }

      player.blinkCooldown -= dt;
      if (player.blinkCooldown <= 0) {
        player.blinkTimer = 0.14;
        player.blinkCooldown = 2.4 + rng() * 2.4;
      } else if (player.blinkTimer > 0) {
        player.blinkTimer = Math.max(0, player.blinkTimer - dt);
      }

      for (var i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vz -= 7.5 * dt;
        if (p.z < 0) p.z = 0;
      }

      for (var j = popups.length - 1; j >= 0; j--) {
        var pop = popups[j];
        pop.life -= dt;
        if (pop.life <= 0) {
          popups.splice(j, 1);
          continue;
        }
        pop.z += dt * 1.1;
      }

      var targetCamRow = player.visualRow + 1.9;
      var targetCamCol = 3.0 + (player.visualCol - 3.0) * 0.35;
      var camRate = Math.min(1, dt * 7.5);
      camRow += (targetCamRow - camRow) * camRate;
      camCol += (targetCamCol - camCol) * camRate;
    }

    function step(dt) {
      if (phase === 'gameover') return;
      var clampedDt = Math.min(0.05, Math.max(0, Number(dt) || 0));
      if (clampedDt === 0) return;

      elapsedTime += clampedDt;
      ensureRowsGenerated(player.row + LOOKAHEAD_ROWS);

      stepEnvironment(clampedDt);
      stepPlayerHop(clampedDt);
      stepParticlesAndCamera(clampedDt);
    }

    function update(dt) {
      var rawDt = Math.min(0.25, Math.max(0, Number(dt) || 0));
      accumulator += rawDt;
      while (accumulator >= STEP_DT) {
        step(STEP_DT);
        accumulator -= STEP_DT;
      }
      if (accumulator > 1e-6) {
        step(accumulator);
        accumulator = 0;
      }
    }

    function triggerBounce(targetRow, targetCol) {
      player.startRow = player.row;
      player.startCol = player.colFloat;
      player.targetRow = targetRow;
      player.targetCol = targetCol;
      player.hopTimer = BOUNCE_DURATION;
      player.isBouncing = true;
      playSfx('oops');
    }

    function attemptMove(dx, dy) {
      if (phase !== 'playing') return false;
      if (player.hopTimer > 0) {
        player.queuedMove = { dx: dx, dy: dy };
        return true;
      }

      var nextRow = player.row + dy;
      var baseCol = Math.round(player.colFloat);
      var nextCol = Math.max(0, Math.min(COLS - 1, baseCol + dx));

      if (nextRow < Math.max(0, player.row - 3) || nextRow < 0) {
        return false;
      }

      ensureRowsGenerated(nextRow + LOOKAHEAD_ROWS);
      if (getBlockingTreeAt(nextRow, nextCol)) {
        triggerBounce(nextRow, nextCol);
        return false;
      }

      var nextLane = lanes[nextRow];
      if (nextLane && nextLane.type === 'gate' && nextLane.zoneId) {
        var gateZone = zonesById[nextLane.zoneId];
        if (gateZone && !gateZone.cleared) {
          var doorIdx = DOOR_COLS.indexOf(nextCol);
          if (doorIdx !== -1) {
            var res = answerActiveGate(doorIdx);
            if (!res || !res.correct) {
              triggerBounce(nextRow, nextCol);
              return false;
            }
            // Fall through and hop onto the open door!
          } else {
            // Hedge column between doors — nudge!
            triggerBounce(nextRow, nextCol);
            speakClip('pick_door');
            return false;
          }
        }
      }

      player.startRow = player.row;
      player.startCol = player.colFloat;
      player.row = nextRow;
      player.col = nextCol;
      player.colFloat = nextCol;
      player.targetRow = nextRow;
      player.targetCol = nextCol;
      player.hopDuration = HOP_DURATION;
      player.hopTimer = HOP_DURATION;
      player.isBouncing = false;
      player.facing = dx !== 0 ? (dx > 0 ? 1 : -1) : player.facing;
      playSfx('hop');
      spawnParticles(player.startCol, player.startRow, 0.08, '#FFFFFF', 4);
      spawnHopTrail(player.startCol, player.startRow);
      emit('hop_start', { row: nextRow, col: nextCol });
      return true;
    }

    function tapVisualItem(index) {
      if (!activeZoneId) return null;
      var z = zonesById[activeZoneId];
      if (!z || z.cleared) return null;
      var idx = Math.floor(Number(index));
      if (!isFinite(idx) || idx < 0) return null;

      if (z.tappedIndices.indexOf(idx) === -1) {
        z.tappedIndices.push(idx);
      }
      z.tapsUsed = z.tappedIndices.length;
      var countNum = z.tapsUsed;
      if (voice && typeof voice.speakNumber === 'function' && profile.voiceEnabled !== false) {
        voice.speakNumber(countNum);
      } else {
        playSfx('click');
      }
      emit('visual_tapped', { index: idx, countSoFar: countNum, zoneId: z.id });
      return { countSoFar: countNum, tappedIndices: z.tappedIndices.slice() };
    }

    function answerActiveGate(doorIndex) {
      if (phase !== 'playing') return { ok: false, reason: 'not_playing' };
      var idx = Math.floor(Number(doorIndex));
      if (!isFinite(idx) || idx < 0 || idx > 2) return { ok: false, reason: 'invalid_choice' };

      var z = activeZoneId ? zonesById[activeZoneId] : null;
      if (!z || z.cleared) return { ok: false, reason: 'no_active_zone' };

      var q = ensureZoneQuestion(z);
      var chosenVal = q && Array.isArray(q.choices) ? q.choices[idx] : undefined;
      var isCorrect = q ? chosenVal === q.answer : false;

      z.attemptsOnZone += 1;
      sessionAttempts += 1;
      pendingAttempts += 1;

      var adaptResult = { promoted: false, demoted: false, showVisualHint: false };
      if (curriculum && typeof curriculum.recordAnswer === 'function') {
        adaptResult = curriculum.recordAnswer(profile, q, isCorrect);
      }

      var responseMs = z.openedAtMs ? Math.max(0, Date.now() - z.openedAtMs) : 0;
      var coinsWon = 0;

      if (isCorrect) {
        z.cleared = true;
        z.openDoorIndex = idx;
        z.openAnim = 0.05;
        lastClearedZoneId = z.id;
        activeZoneId = null;
        visualHintActive = false;
        freeLaneCoinsSinceGate = 0;

        sessionCorrect += 1;
        pendingCorrect += 1;
        streak += 1;
        coinsWon = streak >= 3 ? 6 : 5;
        sessionCoins += coinsWon;
        pendingCoins += coinsWon;

        shieldTimer = SHIELD_DURATION;
        player.happyTimer = 1.1;

        var doorCol = DOOR_COLS[idx];
        spawnParticles(doorCol, z.startRow, 0.8, ['#FFD43B', '#63E6BE', '#FF8FAB', '#74C0FC'], 18);
        spawnPopup(doorCol, z.startRow, '+' + coinsWon + ' 🪙', '#FFD43B');
        playSfx('door_open');

        var unlockedAcc = null;
        if (profile && storage) {
          if (adaptResult.promoted || (streak > 0 && streak % 3 === 0)) {
            if (streak % 6 === 0 && typeof storage.unlockNextTrail === 'function') {
              var trRes = storage.unlockNextTrail(profile);
              if (trRes && trRes.unlocked && trRes.trail) unlockedAcc = trRes.trail;
            }
            if (!unlockedAcc && typeof storage.unlockNextAccessory === 'function') {
              var accRes = storage.unlockNextAccessory(profile);
              if (accRes && accRes.unlocked && accRes.accessory) unlockedAcc = accRes.accessory;
            }
            if (!unlockedAcc && typeof storage.unlockNextTrail === 'function') {
              var trRes2 = storage.unlockNextTrail(profile);
              if (trRes2 && trRes2.unlocked && trRes2.trail) unlockedAcc = trRes2.trail;
            }
          }
        }
        if (adaptResult.promoted) {
          spawnPopup(doorCol, z.startRow + 0.6, '🌟 POWER UP!', '#63E6BE');
          speakClip('milestone_up');
        } else if (unlockedAcc) {
          spawnPopup(doorCol, z.startRow + 0.6, unlockedAcc.emoji + ' NEW STYLE!', '#FF8FAB');
          speakClip('new_hat');
        } else {
          var celClips = ['celebrate_1', 'celebrate_2', 'celebrate_3', 'yay_coins', 'awesome'];
          speakClip(celClips[(sessionCorrect + streak) % celClips.length]);
        }

        // Auto-hop cleanly through the chosen door if standing on approach row
        if (player.row === z.approachRow && player.hopTimer === 0) {
          player.startRow = player.row;
          player.startCol = player.colFloat;
          player.row = z.startRow + 1;
          player.col = doorCol;
          player.colFloat = doorCol;
          player.targetRow = z.startRow + 1;
          player.targetCol = doorCol;
          player.hopDuration = HOP_DURATION * 1.4;
          player.hopTimer = HOP_DURATION * 1.4;
          player.isBouncing = false;
          player.lastSafeRow = z.startRow + 1;
          if (player.row > distance) {
            distance = player.row;
            if (profile && distance > (profile.bestDistance || 0)) {
              profile.bestDistance = distance;
            }
          }
        }
      } else {
        z.missesOnZone += 1;
        z.wrongDoorTried[idx] = true;
        z.gateShakeTimer = 0.42;
        streak = 0;
        visualHintActive = true;
        player.oopsTimer = 0.6;
        playSfx('oops');
        speakClip('oops_count');
      }

      if (telemetry && typeof telemetry.recordEvent === 'function') {
        telemetry.recordEvent(profile, {
          game: 'crossy',
          level: q ? q.tier : profile.currentTier || 0,
          op: q ? q.op : '+',
          prompt: q ? q.prompt : '',
          expected: q ? q.answer : '',
          chosen: chosenVal,
          correct: isCorrect,
          responseMs: responseMs,
          usedTapToCount: z.tapsUsed > 0,
          tapsCounted: z.tapsUsed,
          attemptsOnPrompt: z.attemptsOnZone,
          coinsEarned: coinsWon
        });
      }

      if (autoSave) {
        commitSession();
        if (storage && typeof storage.saveProfile === 'function') {
          storage.saveProfile(profile);
        }
      }

      var result = {
        ok: true,
        correct: isCorrect,
        doorIndex: idx,
        chosenValue: chosenVal,
        expectedValue: q ? q.answer : undefined,
        coinsEarned: coinsWon,
        streak: streak,
        promoted: Boolean(adaptResult.promoted),
        demoted: Boolean(adaptResult.demoted),
        newTier: adaptResult.newTier !== undefined ? adaptResult.newTier : profile.currentTier,
        zone: cloneZone(z)
      };
      emit('gate_answered', result);
      return result;
    }

    function replayVoice() {
      var z = activeZoneId ? zonesById[activeZoneId] : null;
      if (z && z.question) {
        speakQuestion(z.question);
        return true;
      }
      speakClip('pick_door');
      return false;
    }

    function render(ctx) {
      if (!ctx) return;
      var v3 = EduGames.Voxel3D;
      if (!v3) return;

      var theme = v3.getWorldTheme(profile && profile.selectedWorld ? profile.selectedWorld : 'meadow');

      // 1. Sky backdrop
      var skyGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      skyGrad.addColorStop(0, theme.skyTop);
      skyGrad.addColorStop(1, theme.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Decorative clouds or stars
      ctx.save();
      if (theme.id === 'space') {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        for (var st = 0; st < 28; st++) {
          var sx = ((st * 173) % LOGICAL_W);
          var sy = ((st * 89) % (LOGICAL_H * 0.55));
          ctx.fillRect(sx, sy, 4, 4);
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        for (var cl = 0; cl < 4; cl++) {
          var cx = ((cl * 360 + elapsedTime * (8 + cl * 2)) % (LOGICAL_W + 220)) - 110;
          var cy = 58 + (cl % 2) * 34;
          ctx.beginPath();
          ctx.arc(cx, cy, 26, 0, Math.PI * 2);
          ctx.arc(cx + 24, cy - 8, 32, 0, Math.PI * 2);
          ctx.arc(cx + 50, cy, 24, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      var cam = v3.createCamera(camCol, camRow, LOGICAL_W * 0.44, LOGICAL_H * 0.58, 0.96);

      var minRow = Math.max(-4, Math.floor(camRow - 9));
      var maxRow = Math.min(lanes.length - 1, Math.ceil(camRow + 12));

      // 2. Painter's back-to-front row pass (maxRow -> minRow)
      for (var r = maxRow; r >= minRow; r--) {
        if (r < 0) {
          var bgTop = Math.abs(r) % 2 === 0 ? theme.grassA : theme.grassB;
          v3.drawVoxelBox(ctx, cam, -4.5, r - 0.5, -0.26, 16.0, 1.0, 0.26, {
            top: bgTop,
            left: theme.grassSide,
            right: theme.grassRight
          }, { highlightTop: false });
          v3.drawVoxelTree(ctx, cam, -1.2, r, theme, 0.95);
          v3.drawVoxelTree(ctx, cam, 7.6, r, theme, 0.95);
          continue;
        }
        var lane = lanes[r];
        if (!lane) continue;

        // Draw 3D terrain slab across width [-4, 11]
        var slabColors;
        var slabZ = -0.26;
        var slabH = 0.26;
        if (lane.type === 'road') {
          slabColors = { top: theme.roadTop, left: theme.roadSide, right: theme.roadRight };
          slabZ = -0.28;
          slabH = 0.24;
        } else if (lane.type === 'rail') {
          slabColors = { top: theme.railTop, left: theme.roadSide, right: theme.roadRight };
          slabZ = -0.26;
          slabH = 0.24;
        } else if (lane.type === 'river') {
          slabColors = { top: theme.waterTop, left: theme.waterSide, right: theme.waterRight };
          slabZ = -0.32;
          slabH = 0.24;
        } else {
          var gTop = r % 2 === 0 ? theme.grassA : theme.grassB;
          slabColors = { top: gTop, left: theme.grassSide, right: theme.grassRight };
        }
        v3.drawVoxelBox(ctx, cam, -4.5, r - 0.5, slabZ, 16.0, 1.0, slabH, slabColors, { highlightTop: false });

        // Lane surface accents
        if (lane.type === 'road') {
          for (var dCol = -3; dCol < COLS + 4; dCol += 1.5) {
            v3.drawVoxelBox(ctx, cam, dCol, r - 0.04, -0.04, 0.72, 0.08, 0.02, theme.roadStripe, { highlightTop: false });
          }
        } else if (lane.type === 'rail') {
          for (var tCol = -4; tCol < COLS + 4; tCol += 0.9) {
            v3.drawVoxelBox(ctx, cam, tCol, r - 0.34, -0.02, 0.24, 0.68, 0.04, theme.railTie, { highlightTop: false });
          }
          v3.drawVoxelBox(ctx, cam, -4.5, r - 0.24, 0.02, 16.0, 0.07, 0.04, theme.railSteel, { highlightTop: false });
          v3.drawVoxelBox(ctx, cam, -4.5, r + 0.17, 0.02, 16.0, 0.07, 0.04, theme.railSteel, { highlightTop: false });
        } else if (lane.type === 'river') {
          for (var wCol = -3; wCol < COLS + 4; wCol += 2.2) {
            var waveShift = Math.sin(elapsedTime * 2.5 + r + wCol) * 0.25;
            v3.drawVoxelBox(ctx, cam, wCol + waveShift, r - 0.1, -0.08, 0.85, 0.14, 0.02, theme.waterDeep, { highlightTop: false });
          }
        }

        // Approach star pad glow
        if (lane.isApproach && lane.triggerZoneId) {
          var az = zonesById[lane.triggerZoneId];
          if (az && !az.cleared) {
            for (var dc = 0; dc < DOOR_COLS.length; dc++) {
              v3.drawVoxelBox(ctx, cam, DOOR_COLS[dc] - 0.35, r - 0.35, 0.0, 0.70, 0.70, 0.04, '#FFF3BF');
            }
          }
        }

        // Collect renderables for this row sorted left-to-right (x ascending)
        var drawList = [];

        if (Array.isArray(lane.decor)) {
          for (var di = 0; di < lane.decor.length; di++) {
            var dec = lane.decor[di];
            drawList.push({
              x: dec.col,
              fn: (function (item, rowNum) {
                return function () {
                  if (item.kind === 'tree') {
                    v3.drawVoxelTree(ctx, cam, item.col, rowNum, theme, item.scale || 1);
                  } else {
                    v3.drawVoxelFlower(ctx, cam, item.col, rowNum, item.color);
                  }
                };
              })(dec, r)
            });
          }
        }

        if (lane.type === 'river' && Array.isArray(lane.lilyCols)) {
          for (var li = 0; li < lane.lilyCols.length; li++) {
            drawList.push({
              x: lane.lilyCols[li],
              fn: (function (colNum, rowNum) {
                return function () {
                  v3.drawVoxelLilyPad(ctx, cam, colNum, rowNum, theme);
                };
              })(lane.lilyCols[li], r)
            });
          }
        }

        if (lane.type === 'river' && Array.isArray(lane.logs)) {
          for (var lgi = 0; lgi < lane.logs.length; lgi++) {
            var logObj = lane.logs[lgi];
            drawList.push({
              x: logObj.x - 10,
              fn: (function (lg, rowNum) {
                return function () {
                  v3.drawVoxelLog(ctx, cam, lg.x, rowNum, lg.width, Math.sin(lg.bobPhase) * 0.03);
                };
              })(logObj, r)
            });
          }
        }

        if (lane.coin && !lane.coin.collected) {
          drawList.push({
            x: lane.coin.col,
            fn: (function (cObj, rowNum) {
              return function () {
                v3.drawVoxelCoin(ctx, cam, cObj.col, rowNum, elapsedTime);
              };
            })(lane.coin, r)
          });
        }

        if (lane.type === 'road' && Array.isArray(lane.vehicles)) {
          for (var vi = 0; vi < lane.vehicles.length; vi++) {
            var veh = lane.vehicles[vi];
            drawList.push({
              x: veh.x,
              fn: (function (vh, rowNum) {
                return function () {
                  v3.drawVoxelVehicle(ctx, cam, vh.x, rowNum, vh.kind, vh.color, vh.dir, false);
                };
              })(veh, r)
            });
          }
        }

        if (lane.type === 'rail') {
          // Railway warning signal post at col -0.6
          drawList.push({
            x: -0.6,
            fn: (function (rowNum, trObj) {
              return function () {
                v3.drawVoxelBox(ctx, cam, -0.7, rowNum - 0.1, 0, 0.16, 0.16, 0.72, '#343A40');
                var lightOn = trObj && (trObj.warning || trObj.active) && Math.floor(elapsedTime * 10) % 2 === 0;
                v3.drawVoxelBox(ctx, cam, -0.74, rowNum - 0.14, 0.72, 0.24, 0.24, 0.20, lightOn ? '#FF3B30' : '#868E96');
              };
            })(r, lane.train)
          });
          if (lane.train && lane.train.active) {
            drawList.push({
              x: lane.train.x,
              fn: (function (trObj, rowNum) {
                return function () {
                  v3.drawVoxelTrain(ctx, cam, trObj.x, rowNum, trObj.length);
                };
              })(lane.train, r)
            });
          }
        }

        if (lane.type === 'gate' && lane.zoneId) {
          var gz = zonesById[lane.zoneId];
          var q = gz ? ensureZoneQuestion(gz) : null;
          // Hedges on non-door columns [0, 2, 4, 6]
          var hedgeCols = [0, 2, 4, 6];
          for (var hc = 0; hc < hedgeCols.length; hc++) {
            drawList.push({
              x: hedgeCols[hc],
              fn: (function (colNum, rowNum) {
                return function () {
                  v3.drawVoxelBox(ctx, cam, colNum - 0.42, rowNum - 0.36, 0, 0.84, 0.72, 0.62, theme.treeLeaves);
                  v3.drawVoxelBox(ctx, cam, colNum - 0.32, rowNum - 0.26, 0.62, 0.64, 0.52, 0.18, theme.treeLeaves2);
                };
              })(hedgeCols[hc], r)
            });
          }
          for (var di2 = 0; di2 < DOOR_COLS.length; di2++) {
            var dCol = DOOR_COLS[di2];
            var choiceLabel = q && Array.isArray(q.choices) ? q.choices[di2] : '?';
            var isOpen = gz && gz.cleared && gz.openDoorIndex === di2;
            var isDimmed = gz && gz.wrongDoorTried && gz.wrongDoorTried[di2];
            var shakeOff = gz && gz.gateShakeTimer > 0 ? Math.sin(gz.gateShakeTimer * 55) * 0.08 : 0;
            drawList.push({
              x: dCol,
              fn: (function (colNum, rowNum, lbl, accent, openFrac, dim, shake) {
                return function () {
                  v3.drawVoxelDoorGate(ctx, cam, colNum, rowNum, lbl, {
                    accentColor: accent,
                    openAnim: openFrac,
                    dimmed: dim,
                    shakeOffset: shake,
                    highlighted: !dim && openFrac === 0
                  });
                };
              })(dCol, r, choiceLabel, DOOR_ACCENTS[di2], isOpen ? gz.openAnim : 0, isDimmed, shakeOff)
            });
          }
        }

        if (Math.round(player.visualRow) === r) {
          drawList.push({
            x: player.visualCol,
            fn: function () {
              var hopArc = 0;
              if (player.hopTimer > 0) {
                var dur = player.isBouncing ? BOUNCE_DURATION : player.hopDuration;
                var pFrac = 1 - player.hopTimer / dur;
                hopArc = Math.sin(pFrac * Math.PI) * 0.52;
              }
              var blink = player.blinkTimer > 0;
              v3.drawVoxelCritter(ctx, cam, profile ? profile.selectedCritter : 'bunny', player.visualCol, player.visualRow, hopArc, {
                squashX: player.squashX,
                squashY: player.squashY,
                happy: player.happyTimer > 0,
                oops: player.oopsTimer > 0,
                shield: shieldTimer > 0,
                blink: blink,
                time: elapsedTime,
                accessory: profile ? profile.selectedAccessory : 'none'
              });
            }
          });
        }

        drawList.sort(function (a, b) {
          return a.x - b.x;
        });
        for (var dl = 0; dl < drawList.length; dl++) {
          drawList[dl].fn();
        }
      }

      // 3. Particles & floating coin popups
      for (var pi = 0; pi < particles.length; pi++) {
        var pt = particles[pi];
        v3.drawVoxelBox(ctx, cam, pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.z, pt.size, pt.size, pt.size, pt.color);
      }

      ctx.save();
      ctx.font = '900 24px "Nunito", "Quicksand", "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      for (var ppi = 0; ppi < popups.length; ppi++) {
        var pop = popups[ppi];
        var screenPt = v3.project(pop.x, pop.y, pop.z, cam);
        ctx.globalAlpha = Math.max(0, Math.min(1, pop.life / pop.maxLife));
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#2B2D42';
        ctx.strokeText(pop.text, screenPt.x, screenPt.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, screenPt.x, screenPt.y);
      }
      ctx.restore();
    }

    function reset(newSeed) {
      if (typeof newSeed === 'number' && isFinite(newSeed)) {
        baseSeed = newSeed >>> 0;
        rng = customRng || mulberry32(baseSeed);
      } else if (!customRng) {
        baseSeed = createDynamicSeed(baseSeed);
        rng = mulberry32(baseSeed);
      }
      phase = 'playing';
      hearts = maxHearts;
      distance = 0;
      sessionCoins = 0;
      pendingCoins = 0;
      sessionCorrect = 0;
      pendingCorrect = 0;
      sessionAttempts = 0;
      pendingAttempts = 0;
      streak = 0;
      elapsedTime = 0;
      accumulator = 0;
      activeZoneId = null;
      lastClearedZoneId = null;
      visualHintActive = false;
      shieldTimer = 0;
      chompProgress = 0;
      particles = [];
      popups = [];

      player.row = 0;
      player.col = START_COL;
      player.colFloat = START_COL;
      player.visualRow = 0;
      player.visualCol = START_COL;
      player.startRow = 0;
      player.startCol = START_COL;
      player.targetRow = 0;
      player.targetCol = START_COL;
      player.hopTimer = 0;
      player.isBouncing = false;
      player.squashX = 1;
      player.squashY = 1;
      player.ridingLog = false;
      player.lastSafeRow = 0;
      player.invulnTimer = 0;
      player.happyTimer = 0;
      player.oopsTimer = 0;
      player.queuedMove = null;
      camRow = 1.6;
      camCol = 3.0;

      buildInitialWorld();
      emit('reset', {});
    }

    function getState() {
      var z = activeZoneId ? zonesById[activeZoneId] : null;
      return {
        phase: phase,
        hearts: hearts,
        maxHearts: maxHearts,
        cozyMode: isCozyMode(),
        distance: distance,
        score: distance,
        sessionCoins: sessionCoins,
        sessionStars: sessionCoins,
        sessionCorrect: sessionCorrect,
        sessionAttempts: sessionAttempts,
        streak: streak,
        shieldTimer: shieldTimer,
        chompProgress: chompProgress,
        currentTier: profile && typeof profile.currentTier === 'number' ? profile.currentTier : 0,
        selectedWorld: profile && profile.selectedWorld ? profile.selectedWorld : 'meadow',
        selectedCritter: profile && profile.selectedCritter ? profile.selectedCritter : 'bunny',
        visualHintActive: visualHintActive,
        activeZone: z ? cloneZone(z) : null,
        player: {
          row: player.row,
          col: player.col,
          colFloat: player.colFloat,
          visualRow: player.visualRow,
          visualCol: player.visualCol,
          ridingLog: player.ridingLog,
          invulnTimer: player.invulnTimer
        }
      };
    }

    buildInitialWorld();

    return {
      step: step,
      update: update,
      render: render,
      move: attemptMove,
      answerActiveGate: answerActiveGate,
      tapVisualItem: tapVisualItem,
      replayVoice: replayVoice,
      commitSession: commitSession,
      reset: reset,
      getState: getState,
      getLanes: function () {
        return lanes;
      },
      getActiveZone: function () {
        return activeZoneId ? cloneZone(zonesById[activeZoneId]) : null;
      },
      getPlayer: function () {
        return {
          row: player.row,
          col: player.col,
          colFloat: player.colFloat,
          ridingLog: player.ridingLog,
          lastSafeRow: player.lastSafeRow
        };
      },
      setTier: function (t) {
        if (profile) {
          profile.currentTier = Math.max(0, Math.min(8, Math.floor(Number(t) || 0)));
        }
      },
      setCozyMode: function (val) {
        explicitCozy = Boolean(val);
        if (profile) profile.cozyMode = explicitCozy;
      },
      destroy: function () {
        commitSession();
      }
    };
  }

  function mount(opts) {
    var options = opts && typeof opts === 'object' ? opts : {};
    var canvas = options.canvas || null;
    var ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
    var engine = createEngine(options);
    var rafId = null;
    var lastTs = 0;
    var disposed = false;

    var touchStartX = null;
    var touchStartY = null;

    function handleCanvasTouchStart(e) {
      if (!e || !e.touches || !e.touches[0]) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }

    function handleCanvasTouchEnd(e) {
      if (touchStartX === null || !e || !e.changedTouches || !e.changedTouches[0]) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      var dy = e.changedTouches[0].clientY - touchStartY;
      touchStartX = null;
      touchStartY = null;
      if (Math.abs(dx) < 16 && Math.abs(dy) < 16) {
        engine.move(0, 1);
      } else if (Math.abs(dx) > Math.abs(dy)) {
        engine.move(dx > 0 ? 1 : -1, 0);
      } else {
        engine.move(0, dy < 0 ? 1 : -1);
      }
    }

    if (canvas && typeof canvas.addEventListener === 'function') {
      canvas.addEventListener('touchstart', handleCanvasTouchStart, { passive: true });
      canvas.addEventListener('touchend', handleCanvasTouchEnd, { passive: true });
    }

    function loop(ts) {
      if (disposed) return;
      if (!lastTs) lastTs = ts;
      var dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      engine.update(dt);
      if (ctx) {
        engine.render(ctx);
      }
      if (typeof options.onTick === 'function') {
        options.onTick(engine.getState());
      }
      if (typeof root.requestAnimationFrame === 'function') {
        rafId = root.requestAnimationFrame(loop);
      }
    }

    if (typeof root.requestAnimationFrame === 'function') {
      rafId = root.requestAnimationFrame(loop);
    }

    return {
      engine: engine,
      destroy: function () {
        disposed = true;
        if (rafId !== null && typeof root.cancelAnimationFrame === 'function') {
          root.cancelAnimationFrame(rafId);
        }
        if (canvas && typeof canvas.removeEventListener === 'function') {
          canvas.removeEventListener('touchstart', handleCanvasTouchStart);
          canvas.removeEventListener('touchend', handleCanvasTouchEnd);
        }
        engine.destroy();
      }
    };
  }

  EduGames.CrossyMath = {
    COLS: COLS,
    START_COL: START_COL,
    DOOR_COLS: DOOR_COLS,
    createDynamicSeed: createDynamicSeed,
    createEngine: createEngine,
    mount: mount
  };
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
