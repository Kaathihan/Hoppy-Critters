(function () {
  'use strict';

  // Run from the repo root: jsc tests/unit/test_v2.js  or  node tests/run-node.js tests/unit/test_v2.js
  var ROOT = (typeof globalThis.CRITTERS_ROOT === 'string' && globalThis.CRITTERS_ROOT) || '.';
  load(ROOT + '/js/core/storage.js');
  load(ROOT + '/js/core/curriculum.js');
  load(ROOT + '/js/core/telemetry.js');
  load(ROOT + '/js/core/voice.js');
  load(ROOT + '/js/core/audio.js');
  load(ROOT + '/js/core/renderer_helpers.js');
  load(ROOT + '/js/core/voxel3d.js');
  load(ROOT + '/js/games/crossy_math.js');
  load(ROOT + '/js/games/bubble_math.js');
  load(ROOT + '/js/games/rocket_hop.js');
  load(ROOT + '/js/app.js');

  var EduGames = globalThis.EduGames;
  var Storage = EduGames.Storage;
  var Curriculum = EduGames.Curriculum;
  var Telemetry = EduGames.Telemetry;
  var Voice = EduGames.Voice;
  var Voxel3D = EduGames.Voxel3D;
  var CrossyMath = EduGames.CrossyMath;
  var BubbleMath = EduGames.BubbleMath;
  var RocketHop = EduGames.RocketHop;
  var App = EduGames.App;

  var passed = 0;

  function assert(cond, msg) {
    if (!cond) throw new Error('Assertion failed: ' + (msg || 'unknown'));
  }

  function assertEqual(actual, expected, msg) {
    if (actual !== expected) {
      throw new Error('Assertion failed' + (msg ? ' (' + msg + ')' : '') + ': expected ' + expected + ', got ' + actual);
    }
  }

  function runTest(name, fn) {
    fn();
    passed += 1;
    print('PASS: ' + name);
  }

  function makeRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createMockCtx() {
    var ops = 0;
    return {
      ops: function () { return ops; },
      createLinearGradient: function () { return { addColorStop: function () {} }; },
      fillRect: function () { ops += 1; },
      beginPath: function () {},
      moveTo: function () {},
      lineTo: function () {},
      closePath: function () {},
      arc: function () {},
      ellipse: function () {},
      quadraticCurveTo: function () {},
      fill: function () { ops += 1; },
      stroke: function () { ops += 1; },
      save: function () {},
      restore: function () {},
      setLineDash: function () {},
      fillText: function () { ops += 1; },
      strokeText: function () { ops += 1; },
      clearRect: function () {},
      setTransform: function () {}
    };
  }

  runTest('1. Storage v2 defaults (Level 0, 24 critters, 6 worlds) & v1 migration', function () {
    Storage._setStorageBackend(null);
    var p = Storage.resetProfile();
    assertEqual(p.version, 2);
    assertEqual(p.currentTier, 0);
    assertEqual(p.coins, 0);
    assertEqual(p.voiceEnabled, true);
    assertEqual(p.selectedWorld, 'meadow');
    assertEqual(Storage.CRITTER_CATALOG.length, 24);
    assertEqual(Storage.WORLD_CATALOG.length, 6);
    assertEqual(Storage.ACCESSORY_CATALOG.length, 12);
    assertEqual(Storage.TRAIL_CATALOG.length, 6);

    // Migrate v1 profile seamlessly
    var migrated = Storage.normalizeProfile({
      version: 1,
      playerName: 'Niece',
      currentTier: 2,
      stars: 22,
      unlockedCritters: ['bunny', 'ducky'],
      selectedCritter: 'ducky'
    });
    assertEqual(migrated.version, 2);
    assertEqual(migrated.currentTier, 2);
    assertEqual(migrated.coins, 22);
    assertEqual(migrated.lifetimeCoins, 22);
    assertEqual(migrated.selectedCritter, 'ducky');
  });

  runTest('2. Mystery Prize Machine hatches critters without duplicates & unlocks worlds', function () {
    var p = Storage.resetProfile();
    p.coins = 50;
    Storage.saveProfile(p);

    assertEqual(Storage.getNextPrizeCost(p), 15);
    var h1 = Storage.hatchPrizeCritter(p, makeRng(11));
    assertEqual(h1.ok, true);
    assert(h1.critter && h1.critter.id !== 'bunny', 'hatched non-starter critter');
    assertEqual(h1.cost, 15);
    assertEqual(p.coins, 35);
    assertEqual(p.unlockedCritters.length, 2);
    assert(h1.newWorldUnlocked && h1.newWorldUnlocked.id === 'candy', '2 critters unlocks Candy Creek');

    var h2 = Storage.hatchPrizeCritter(p, makeRng(22));
    assertEqual(h2.ok, true);
    assertEqual(p.unlockedCritters.length, 3);
    assert(h2.critter.id !== h1.critter.id, 'no duplicate critters while locked remain');
  });

  runTest('3. Curriculum Levels 0-8 generate spoken non-reader prompts & adapt silently', function () {
    var rng = makeRng(42);
    for (var lvl = 0; lvl <= 8; lvl++) {
      for (var i = 0; i < 40; i++) {
        var q = Curriculum.generateQuestion(lvl, { rng: rng });
        assertEqual(q.tier, lvl);
        assert(Array.isArray(q.choices) && q.choices.length === 3);
        assert(q.choices.indexOf(q.answer) !== -1);
        assert(typeof q.spokenPrompt === 'string' && q.spokenPrompt.length > 0, 'spokenPrompt present');
        if (lvl === 0) {
          assertEqual(q.op, 'count');
          assertEqual(q.visual.type, 'tap_count');
          assert(q.voiceClips.length === 1 && q.voiceClips[0].indexOf('story_count_') === 0);
        }
      }
    }

    // Level 0-2 Rocket patterns default to visual patterns with spokenPrompt
    var pat = Curriculum.generatePatternOrWordQuestion(0, { rng: rng });
    assertEqual(pat.mode, 'pattern');
    assert(typeof pat.spokenPrompt === 'string' && pat.spokenPrompt.length > 0);

    // Mastery promotion from Level 0 -> Level 1 after 8 strong answers (streak >= 5)
    var p = Storage.resetProfile();
    for (var s = 0; s < 8; s++) {
      var q0 = Curriculum.generateQuestion(p.currentTier, { rng: rng });
      Curriculum.recordAnswer(p, q0, true);
    }
    assertEqual(p.currentTier, 1, 'silently promoted from Level 0 to Level 1');

    // Cosmetic accessory unlock & persistence
    var accUnlock = Storage.unlockNextAccessory(p);
    assertEqual(accUnlock.unlocked, true);
    assertEqual(p.selectedAccessory, 'crown');
  });

  runTest('4. Voice manifest & Telemetry skill aggregation / offline remote hook', function () {
    assertEqual(Voice.CLIP_MANIFEST.num_0, 'Zero');
    assertEqual(Voice.CLIP_MANIFEST.num_20, 'Twenty');
    assertEqual(Voice.CLIP_MANIFEST.cookies_start, 'cookies!');
    assertEqual(Voice.CLIP_MANIFEST.got_eaten_left, 'got eaten! How many are left?');
    assertEqual(typeof EduGames.Audio.setDucking, 'function');
    assertEqual(EduGames.Audio.setDucking(true), true);
    assertEqual(EduGames.Audio.setDucking(false), false);

    // Verify Level 2/3 subtraction Story Gate voiceClips include both a and b!
    var rngSub = makeRng(77);
    var sawSub = false;
    for (var si = 0; si < 30; si++) {
      var sq = Curriculum.generateQuestion(2, { rng: rngSub });
      if (sq.op === '-') {
        sawSub = true;
        assertEqual(sq.voiceClips.length, 5);
        assert(sq.voiceClips[0].indexOf('story_') === 0);
        assertEqual(sq.voiceClips[1], 'num_' + sq.a);
        assert(sq.voiceClips[2].indexOf('story_') === 0);
        assertEqual(sq.voiceClips[3], 'num_' + sq.b);
        assert(sq.voiceClips[4] === 'how_many_left' || sq.voiceClips[4] === 'story_still_left');
        break;
      }
    }
    assert(sawSub, 'generated Level 2 subtraction question');
    assert(typeof Voice.CLIP_MANIFEST.count_items === 'string');
    Voice.setEnabled(false);
    assertEqual(Voice.speakClip('welcome'), false);
    Voice.setEnabled(true);

    var p = Storage.resetProfile();
    p.playerName = 'Maya';
    Telemetry.recordEvent(p, {
      game: 'crossy',
      level: 0,
      op: 'count',
      prompt: 'Count! (3)',
      expected: 3,
      chosen: 3,
      correct: true,
      responseMs: 2400,
      usedTapToCount: true,
      tapsCounted: 3,
      attemptsOnPrompt: 1,
      coinsEarned: 5
    });
    Telemetry.recordEvent(p, {
      game: 'crossy',
      level: 2,
      op: '-',
      prompt: '4 - 1',
      expected: 3,
      chosen: 2,
      correct: false,
      responseMs: 3100,
      usedTapToCount: false,
      tapsCounted: 0,
      attemptsOnPrompt: 1,
      coinsEarned: 0
    });
    var summary = Telemetry.getSkillSummary(p);
    assertEqual(summary.totalEvents, 2);
    assertEqual(summary.overallAccuracyPct, 50);
    assertEqual(summary.needsPractice.length, 1);
    assertEqual(summary.needsPractice[0].prompt, '4 - 1');
    var rep = Telemetry.exportPrivateReport(p);
    assertEqual(rep.schemaVersion, 2);
    assertEqual(rep.player.name, 'Maya');
  });

  runTest('5. Voxel3D projection & all 12 critters + 4 worlds render without throwing', function () {
    var ctx = createMockCtx();
    var cam = Voxel3D.createCamera(3, 0, 620, 520, 1);
    var p0 = Voxel3D.project(3, 0, 0, cam);
    var pUp = Voxel3D.project(3, 1, 0, cam);
    assert(pUp.y < p0.y, 'moving +y moves upward on screen');

    for (var i = 0; i < Storage.CRITTER_CATALOG.length; i++) {
      var cId = Storage.CRITTER_CATALOG[i].id;
      Voxel3D.drawVoxelCritter(ctx, cam, cId, 3, 1, 0.2, { shield: i === 0, happy: i === 1, oops: i === 2 });
    }
    for (var w = 0; w < Storage.WORLD_CATALOG.length; w++) {
      var theme = Voxel3D.getWorldTheme(Storage.WORLD_CATALOG[w].id);
      Voxel3D.drawVoxelTree(ctx, cam, 1, 2, theme, 1);
    }
    assert(ctx.ops() > 100, 'Voxel3D executed drawing operations');
  });

  runTest('6. Hoppy Critters 3D Crossy flow: free lanes -> Magic Gate -> tap-to-count -> coins & shield', function () {
    var p = Storage.resetProfile();
    var engine = CrossyMath.createEngine({
      profile: p,
      storage: Storage,
      curriculum: Curriculum,
      telemetry: Telemetry,
      voice: Voice,
      seed: 12345
    });

    // Free lanes at start — no active gate on row 1
    engine.move(0, 1);
    for (var f = 0; f < 15; f++) engine.step(1 / 60);
    assertEqual(engine.getActiveZone(), null, 'no quiz interrupt on first Crossy lane');

    // Find first gate approach row and hop onto it
    var lanes = engine.getLanes();
    var approachRow = -1;
    for (var r = 0; r < lanes.length; r++) {
      if (lanes[r].isApproach && lanes[r].triggerZoneId) {
        approachRow = r;
        break;
      }
    }
    assert(approachRow >= 4, 'first gate is after multiple Crossy lanes: ' + approachRow);

    // Hop up to approachRow safely (Cozy mode off, step quickly across)
    engine.setCozyMode(true);
    while (engine.getPlayer().row < approachRow) {
      engine.move(0, 1);
      for (var s = 0; s < 14; s++) engine.step(1 / 60);
    }

    var zone = engine.getActiveZone();
    assert(zone !== null && zone.question, 'Magic Treasure Gate activated on approach row');
    var tapRes = engine.tapVisualItem(0);
    assertEqual(tapRes.countSoFar, 1);

    var wrongIdx = zone.question.choices[0] !== zone.question.answer ? 0 : 1;
    var wrongRes = engine.answerActiveGate(wrongIdx);
    assertEqual(wrongRes.correct, false);

    var rightIdx = zone.question.choices.indexOf(zone.question.answer);
    var rightRes = engine.answerActiveGate(rightIdx);
    assertEqual(rightRes.correct, true);
    assert(rightRes.coinsEarned >= 5, 'earned >= 5 bonus coins');
    assert(p.telemetryLog.length >= 2, 'telemetry recorded both attempts');

    // Render 3D scene
    var ctx = createMockCtx();
    engine.render(ctx);
    assert(ctx.ops() > 80, 'Hoppy Critters 3D rendered non-empty scene');
  });

  runTest('7. Companion games & App sticker shelf / wardrobe helpers work cleanly', function () {
    var p = Storage.resetProfile();
    var bState = BubbleMath.createState({ profile: p, rng: makeRng(7) });
    var bQ = BubbleMath.nextRound(bState, Curriculum, p);
    assertEqual(bQ.tier, 0);
    var bRight = bQ.choices.indexOf(bQ.answer);
    var bRes = BubbleMath.submitAnswer(bState, bRight, { profile: p, curriculum: Curriculum, storage: Storage, telemetry: Telemetry });
    assertEqual(bRes.isCorrect, true);

    var rState = RocketHop.createState({ profile: p, rng: makeRng(8) });
    var rQ = RocketHop.nextRound(rState, Curriculum, p);
    assertEqual(rQ.mode, 'pattern');

    var stickers = App.getStickerShelf(p);
    assertEqual(stickers.length, 12);
  });

  runTest('8. Full 24-critter Prize Machine hatch sequence -> Golden Crown + 6 Worlds', function () {
    var p = Storage.resetProfile();
    p.coins = 1200;
    Storage.saveProfile(p);
    var seen = {};
    seen[p.selectedCritter] = true;
    var rng = makeRng(99);
    for (var i = 0; i < 23; i++) {
      var res = Storage.hatchPrizeCritter(p, rng);
      assertEqual(res.ok, true);
      assert(res.critter && !seen[res.critter.id], 'unique critter #' + (i + 2));
      seen[res.critter.id] = true;
    }
    assertEqual(p.unlockedCritters.length, 24);
    var worlds = Storage.getUnlockedWorldsForCritters(p.unlockedCritters);
    assertEqual(worlds.length, 6, 'all 6 worlds unlocked');

    var crownRes = Storage.hatchPrizeCritter(p, rng);
    assertEqual(crownRes.ok, true);
    assertEqual(crownRes.goldenCrown, true);
    assertEqual(p.goldenCrowns, 1);
  });

  runTest('9. Level 0-8 Curriculum 200-iteration fuzz check (non-empty spokenPrompt, voiceClips & valid visuals)', function () {
    var rng = makeRng(202611);
    for (var lvl = 0; lvl <= 8; lvl++) {
      for (var n = 0; n < 200; n++) {
        var q = Curriculum.generateQuestion(lvl, { rng: rng });
        assert(q.choices.indexOf(q.answer) !== -1, 'answer in choices');
        assert(new Set(q.choices).size === 3, '3 unique choices');
        assert(Array.isArray(q.voiceClips) && q.voiceClips.length > 0, 'tier ' + lvl + ' has voiceClips');
        for (var vc = 0; vc < q.voiceClips.length; vc++) {
          assert(Object.prototype.hasOwnProperty.call(Voice.CLIP_MANIFEST, q.voiceClips[vc]), 'clip in manifest: ' + q.voiceClips[vc]);
        }
        assert(typeof q.spokenPrompt === 'string' && q.spokenPrompt.length > 4, 'spokenPrompt non-empty');
        assert(q.visual && typeof q.visual.type === 'string', 'visual descriptor present');
      }
    }
  });

  print('ALL V2 UNIT TESTS PASSED (' + passed + ' suites).');
})();
