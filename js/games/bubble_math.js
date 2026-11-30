(function (root) {
  'use strict';

  var EduGames = (root.EduGames = root.EduGames || {});

  var LOGICAL_WIDTH = 1280;
  var LOGICAL_HEIGHT = 720;
  var WAVE_SIZE = 5;

  var BUBBLE_BASE_SLOTS = [
    { x: 350, y: 335 },
    { x: 640, y: 265 },
    { x: 930, y: 340 }
  ];

  var BUBBLE_TINTS = [
    { fill: 'rgba(165, 216, 255, 0.56)', rim: '#74C0FC', glow: 'rgba(116, 192, 252, 0.45)' },
    { fill: 'rgba(178, 242, 187, 0.56)', rim: '#63E6BE', glow: 'rgba(99, 230, 190, 0.45)' },
    { fill: 'rgba(229, 219, 255, 0.56)', rim: '#B197FC', glow: 'rgba(177, 151, 252, 0.45)' }
  ];

  function getCoreDeps(deps) {
    var d = deps && typeof deps === 'object' ? deps : {};
    return {
      curriculum: d.curriculum || EduGames.Curriculum || null,
      storage: d.storage || EduGames.Storage || null,
      audio: d.audio || EduGames.Audio || null,
      renderer: d.renderer || EduGames.Renderer || null,
      profile: d.profile || null,
      context: d.context || null
    };
  }

  function syncProfileInPlace(target, saved) {
    if (!target || !saved || typeof target !== 'object' || typeof saved !== 'object') {
      return;
    }
    var keys = Object.keys(saved);
    for (var i = 0; i < keys.length; i++) {
      target[keys[i]] = saved[keys[i]];
    }
  }

  function formatPromptText(question) {
    if (!question || typeof question.prompt !== 'string') {
      return '';
    }
    return question.prompt;
  }

  function createState(options) {
    var opts = options && typeof options === 'object' ? options : {};
    var rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    var renderer = opts.renderer || EduGames.Renderer || null;
    var profile = opts.profile || null;
    var critterId = opts.critterId || (profile && profile.selectedCritter) || 'bunny';
    var waveTarget = typeof opts.waveTarget === 'number' && opts.waveTarget > 0
      ? Math.floor(opts.waveTarget)
      : WAVE_SIZE;

    var particles = renderer && typeof renderer.ParticlePool === 'function'
      ? new renderer.ParticlePool(180)
      : null;

    return {
      rng: rng,
      critterId: critterId,
      waveTarget: waveTarget,
      waveProgress: 0,
      wavesCompleted: 0,
      score: 0,
      starsEarned: 0,
      streak: 0,
      roundNumber: 0,
      unbankedCorrect: 0,
      unbankedAttempts: 0,
      unbankedStars: 0,
      currentQuestion: null,
      lastKey: null,
      roundResolved: false,
      showVisualHint: false,
      roundOpenedAtMs: Date.now(),
      tappedIndices: [],
      attemptsOnRound: 0,
      feedbackText: 'Pop the matching bubble!',
      feedbackTone: 'neutral',
      bubbles: [],
      ripples: [],
      clouds: [
        { x: 180, y: 78, scale: 1.0, speed: 12 },
        { x: 560, y: 58, scale: 0.82, speed: 9 },
        { x: 920, y: 95, scale: 1.12, speed: 14 }
      ],
      lilyPads: [
        { x: 225, y: 475, r: 44, phase: 0.4, hasFlower: true, angle: -0.3 },
        { x: 485, y: 495, r: 38, phase: 1.7, hasFlower: false, angle: 0.4 },
        { x: 785, y: 480, r: 46, phase: 2.8, hasFlower: true, angle: 0.2 },
        { x: 1095, y: 465, r: 40, phase: 3.9, hasFlower: false, angle: -0.5 }
      ],
      dragonflies: [
        { baseX: 300, baseY: 205, ampX: 70, ampY: 22, speed: 1.4, phase: 0.2, color: '#B197FC' },
        { baseX: 980, baseY: 215, ampX: 85, ampY: 26, speed: 1.1, phase: 2.1, color: '#FFD43B' }
      ],
      time: 0,
      roundTransitionTimer: 0,
      waveCelebrationTimer: 0,
      unlockNotice: '',
      unlockTimer: 0,
      critterState: {
        hopPhase: 0,
        hopping: false,
        squashX: 1,
        squashY: 1,
        facing: 1,
        happyTimer: 0,
        oopsTimer: 0,
        blinkTimer: 2.4
      },
      particles: particles
    };
  }

  function nextRound(state, curriculum, profile, options) {
    if (!state) return null;
    var cur = curriculum || EduGames.Curriculum;
    if (!cur || typeof cur.generateQuestion !== 'function') {
      return null;
    }
    var opts = options && typeof options === 'object' ? options : {};
    var tier = profile && typeof profile.currentTier === 'number' ? profile.currentTier : 0;
    var q = cur.generateQuestion(tier, {
      profile: profile || null,
      excludeKey: state.lastKey,
      rng: state.rng,
      forceReview: opts.forceReview === true
    });

    state.currentQuestion = q;
    state.lastKey = q.key;
    state.roundNumber += 1;
    state.roundResolved = false;
    state.roundTransitionTimer = 0;
    state.roundOpenedAtMs = Date.now();
    state.tappedIndices = [];
    state.attemptsOnRound = 0;
    if (profile && profile.selectedCritter) {
      state.critterId = profile.selectedCritter;
    }

    var tierStats = profile && profile.tierStats && profile.tierStats[q.tier];
    state.showVisualHint = Boolean(
      opts.showHint === true || q.tier <= 3 || (tierStats && tierStats.consecutiveMisses >= 2)
    );

    state.bubbles = [];
    for (var i = 0; i < q.choices.length; i++) {
      var slot = BUBBLE_BASE_SLOTS[i % BUBBLE_BASE_SLOTS.length];
      var jitterX = (state.rng() - 0.5) * 44;
      var jitterY = (state.rng() - 0.5) * 30;
      var bx = slot.x + jitterX;
      var by = slot.y + jitterY;
      state.bubbles.push({
        index: i,
        value: q.choices[i],
        label: String(q.choices[i]),
        baseX: bx,
        baseY: by,
        x: bx,
        y: by,
        r: 68,
        hitR: 80,
        phase: i * 2.1 + state.rng() * 1.2,
        speedY: 1.55 + i * 0.22,
        speedX: 1.05 + i * 0.18,
        popped: false,
        popAnim: 0,
        wobbleTimer: 0,
        disabledWrong: false,
        hovered: false,
        tint: BUBBLE_TINTS[i % BUBBLE_TINTS.length]
      });
    }

    state.feedbackText = 'Pop the matching bubble!';
    state.feedbackTone = 'neutral';

    return q;
  }

  function hitTestBubble(state, lx, ly) {
    if (!state || !Array.isArray(state.bubbles)) return null;
    if (typeof lx !== 'number' || typeof ly !== 'number' || !isFinite(lx) || !isFinite(ly)) {
      return null;
    }
    for (var i = 0; i < state.bubbles.length; i++) {
      var b = state.bubbles[i];
      if (!b || b.popped || b.disabledWrong) continue;
      var dx = lx - b.x;
      var dy = ly - b.y;
      var r = typeof b.hitR === 'number' && b.hitR > 0 ? b.hitR : b.r;
      if (dx * dx + dy * dy <= r * r) {
        return b;
      }
    }
    return null;
  }

  function flushSession(state, storage, profile, context, audio) {
    if (!state || !storage || !profile) return null;
    if (state.unbankedAttempts <= 0 && state.unbankedStars <= 0) {
      return null;
    }

    var summary = {
      game: 'bubble',
      tier: profile && typeof profile.currentTier === 'number' ? profile.currentTier : 0,
      correct: state.unbankedCorrect,
      attempts: state.unbankedAttempts,
      coinsEarned: state.unbankedStars,
      starsEarned: state.unbankedStars,
      totalsAlreadyRecorded: true
    };
    state.unbankedCorrect = 0;
    state.unbankedAttempts = 0;
    state.unbankedStars = 0;

    var sessRes = storage.recordGameSession(profile, summary);
    if (sessRes && Array.isArray(sessRes.newlyUnlocked) && sessRes.newlyUnlocked.length > 0) {
      state.unlockNotice = 'New critter friend unlocked: ' + sessRes.newlyUnlocked.join(', ') + '!';
      state.unlockTimer = 2.6;
      if (audio && typeof audio.play === 'function') {
        audio.play('level_up');
      }
    }
    if (context && typeof context.onProfileUpdated === 'function') {
      context.onProfileUpdated(profile);
    }
    return sessRes;
  }

  function resolveChoiceIndex(state, choiceIndexOrValue) {
    if (!state || !Array.isArray(state.bubbles)) return -1;
    if (choiceIndexOrValue && typeof choiceIndexOrValue === 'object') {
      if (typeof choiceIndexOrValue.index === 'number') {
        return choiceIndexOrValue.index;
      }
      if (choiceIndexOrValue.value !== undefined) {
        for (var j = 0; j < state.bubbles.length; j++) {
          if (state.bubbles[j].value === choiceIndexOrValue.value) return j;
        }
      }
      return -1;
    }
    if (
      typeof choiceIndexOrValue === 'number' &&
      isFinite(choiceIndexOrValue) &&
      Math.floor(choiceIndexOrValue) === choiceIndexOrValue &&
      choiceIndexOrValue >= 0 &&
      choiceIndexOrValue < state.bubbles.length
    ) {
      return choiceIndexOrValue;
    }
    for (var i = 0; i < state.bubbles.length; i++) {
      if (state.bubbles[i].value === choiceIndexOrValue) return i;
    }
    return -1;
  }

  function submitAnswer(state, choiceIndexOrValue, deps) {
    if (!state || !state.currentQuestion || state.roundResolved) {
      return { accepted: false, reason: 'round_locked' };
    }
    var idx = resolveChoiceIndex(state, choiceIndexOrValue);
    if (idx < 0 || idx >= state.bubbles.length) {
      return { accepted: false, reason: 'invalid_choice' };
    }
    var bubble = state.bubbles[idx];
    if (!bubble || bubble.popped || bubble.disabledWrong) {
      return { accepted: false, reason: 'already_tried' };
    }

    var resolved = getCoreDeps(deps);
    var cur = resolved.curriculum;
    var storage = resolved.storage;
    var audio = resolved.audio;
    var profile = resolved.profile;
    var context = resolved.context;
    var q = state.currentQuestion;
    var isCorrect = bubble.value === q.answer;

    var recordResult = null;
    if (cur && profile && typeof cur.recordAnswer === 'function') {
      recordResult = cur.recordAnswer(profile, q, isCorrect);
      if (storage && typeof storage.saveProfile === 'function') {
        var saved = storage.saveProfile(profile);
        syncProfileInPlace(profile, saved);
      }
    }

    state.unbankedAttempts += 1;
    state.attemptsOnRound = (state.attemptsOnRound || 0) + 1;
    var responseMs = state.roundOpenedAtMs ? Math.max(0, Date.now() - state.roundOpenedAtMs) : 0;
    var telemetry = resolved.telemetry || EduGames.Telemetry || null;
    var voice = resolved.voice || EduGames.Voice || null;

    if (isCorrect) {
      state.roundResolved = true;
      bubble.popped = true;
      bubble.popAnim = 1;
      state.streak += 1;
      state.waveProgress += 1;

      var waveCompleted = state.waveProgress >= state.waveTarget;
      var pointsDelta = 10 + Math.min(10, (state.streak - 1) * 2) + (waveCompleted ? 15 : 0);
      var starsDelta = 1 + (waveCompleted ? 2 : 0);

      state.score += pointsDelta;
      state.starsEarned += starsDelta;
      state.unbankedCorrect += 1;
      state.unbankedStars += starsDelta;

      state.critterState.hopPhase = 0.01;
      state.critterState.hopping = true;
      state.critterState.squashX = 0.88;
      state.critterState.squashY = 1.14;
      state.critterState.happyTimer = waveCompleted ? 1.4 : 0.85;
      state.critterState.oopsTimer = 0;

      state.ripples.push({
        x: bubble.x,
        y: Math.max(255, bubble.y + 45),
        r: 22,
        maxR: 135,
        alpha: 0.85
      });

      if (state.particles) {
        state.particles.emitBurst(bubble.x, bubble.y, 'bubble', 12);
        state.particles.emitBurst(bubble.x, bubble.y, 'sparkle', 10);
        if (waveCompleted) {
          state.particles.emitBurst(LOGICAL_WIDTH * 0.5, 250, 'confetti', 28);
          state.particles.emitBurst(bubble.x, bubble.y, 'star', 10);
        }
      }

      if (audio && typeof audio.play === 'function') {
        audio.play('bubble');
        audio.play('correct');
        if (waveCompleted || (recordResult && recordResult.promoted)) {
          audio.play('level_up');
        } else {
          audio.play('star');
        }
      }

      if (telemetry && profile && typeof telemetry.recordEvent === 'function') {
        telemetry.recordEvent(profile, {
          game: 'bubble',
          level: q.tier,
          op: q.op,
          prompt: q.prompt,
          expected: q.answer,
          chosen: bubble.value,
          correct: true,
          responseMs: responseMs,
          usedTapToCount: Array.isArray(state.tappedIndices) && state.tappedIndices.length > 0,
          tapsCounted: Array.isArray(state.tappedIndices) ? state.tappedIndices.length : 0,
          attemptsOnPrompt: state.attemptsOnRound,
          coinsEarned: starsDelta
        });
      }

      if (waveCompleted) {
        state.wavesCompleted += 1;
        state.waveProgress = 0;
        state.waveCelebrationTimer = 1.6;
        flushSession(state, storage, profile, context, audio);
        if (voice && typeof voice.speakClip === 'function' && (!profile || profile.voiceEnabled !== false)) {
          voice.speakClip('yay_coins');
        }
      } else {
        if (context && typeof context.onProfileUpdated === 'function' && profile) {
          context.onProfileUpdated(profile);
        }
        if (voice && typeof voice.speakClip === 'function' && (!profile || profile.voiceEnabled !== false)) {
          voice.speakClip('awesome');
        }
      }

      if (waveCompleted) {
        state.feedbackText = 'Splash-tastic! +3 🪙';
        state.feedbackTone = 'level';
      } else {
        state.feedbackText = 'Pop! +1 🪙';
        state.feedbackTone = 'good';
      }

      state.roundTransitionTimer = waveCompleted ? 1.1 : 0.55;

      return {
        accepted: true,
        isCorrect: true,
        waveCompleted: waveCompleted,
        starsDelta: starsDelta,
        pointsDelta: pointsDelta,
        recordResult: recordResult
      };
    }

    state.streak = 0;
    bubble.disabledWrong = true;
    bubble.wobbleTimer = 0.55;
    state.showVisualHint = true;
    state.critterState.oopsTimer = 0.65;
    state.critterState.happyTimer = 0;

    if (audio && typeof audio.play === 'function') {
      audio.play('oops');
    }
    if (voice && typeof voice.speakClip === 'function' && (!profile || profile.voiceEnabled !== false)) {
      voice.speakClip('oops_count');
    }
    if (telemetry && profile && typeof telemetry.recordEvent === 'function') {
      telemetry.recordEvent(profile, {
        game: 'bubble',
        level: q.tier,
        op: q.op,
        prompt: q.prompt,
        expected: q.answer,
        chosen: bubble.value,
        correct: false,
        responseMs: responseMs,
        usedTapToCount: Array.isArray(state.tappedIndices) && state.tappedIndices.length > 0,
        tapsCounted: Array.isArray(state.tappedIndices) ? state.tappedIndices.length : 0,
        attemptsOnPrompt: state.attemptsOnRound,
        coinsEarned: 0
      });
    }

    state.feedbackText = 'Oops! Tap to count!';
    state.feedbackTone = 'hint';

    if (context && typeof context.onProfileUpdated === 'function' && profile) {
      context.onProfileUpdated(profile);
    }

    return {
      accepted: true,
      isCorrect: false,
      waveCompleted: false,
      starsDelta: 0,
      pointsDelta: 0,
      recordResult: recordResult
    };
  }

  function stepSimulation(state, dt) {
    if (!state) return;
    var clampedDt = Math.min(Math.max(typeof dt === 'number' && isFinite(dt) ? dt : 0, 0), 0.05);
    if (clampedDt <= 0) return;

    state.time += clampedDt;

    if (state.roundTransitionTimer > 0) {
      state.roundTransitionTimer = Math.max(0, state.roundTransitionTimer - clampedDt);
    }
    if (state.waveCelebrationTimer > 0) {
      state.waveCelebrationTimer = Math.max(0, state.waveCelebrationTimer - clampedDt);
    }
    if (state.unlockTimer > 0) {
      state.unlockTimer = Math.max(0, state.unlockTimer - clampedDt);
    }

    for (var ci = 0; ci < state.clouds.length; ci++) {
      var cloud = state.clouds[ci];
      cloud.x += cloud.speed * clampedDt;
      if (cloud.x > LOGICAL_WIDTH + 130) {
        cloud.x = -130;
      }
    }

    for (var bi = 0; bi < state.bubbles.length; bi++) {
      var b = state.bubbles[bi];
      if (!b) continue;
      if (b.wobbleTimer > 0) {
        b.wobbleTimer = Math.max(0, b.wobbleTimer - clampedDt);
      }
      if (b.popped && b.popAnim > 0) {
        b.popAnim = Math.max(0, b.popAnim - clampedDt * 3.5);
      }
      if (!b.popped) {
        var wobbleX = b.wobbleTimer > 0 ? Math.sin(b.wobbleTimer * 40) * 8 : 0;
        b.x = b.baseX + Math.sin(state.time * b.speedX + b.phase) * 11 + wobbleX;
        b.y = b.baseY + Math.cos(state.time * b.speedY + b.phase) * 15;
      }
    }

    for (var ri = state.ripples.length - 1; ri >= 0; ri--) {
      var rp = state.ripples[ri];
      rp.r += 95 * clampedDt;
      rp.alpha = Math.max(0, 1 - rp.r / rp.maxR);
      if (rp.r >= rp.maxR) {
        state.ripples.splice(ri, 1);
      }
    }

    var cs = state.critterState;
    if (cs.happyTimer > 0) cs.happyTimer = Math.max(0, cs.happyTimer - clampedDt);
    if (cs.oopsTimer > 0) cs.oopsTimer = Math.max(0, cs.oopsTimer - clampedDt);
    cs.blinkTimer -= clampedDt;
    if (cs.blinkTimer <= 0) {
      cs.blinkTimer = 2.6 + (state.rng ? state.rng() * 1.8 : 0.8);
    }
    if (cs.hopping) {
      cs.hopPhase += clampedDt * 2.8;
      if (cs.hopPhase >= 1) {
        cs.hopPhase = 0;
        cs.hopping = false;
        cs.squashX = 1.12;
        cs.squashY = 0.88;
      }
    } else {
      cs.squashX += (1 - cs.squashX) * Math.min(1, clampedDt * 12);
      cs.squashY += (1 - cs.squashY) * Math.min(1, clampedDt * 12);
    }

    if (state.particles && typeof state.particles.update === 'function') {
      state.particles.update(clampedDt);
    }
  }

  function fillSkyGradient(ctx, renderer) {
    var palette = renderer && renderer.PALETTE ? renderer.PALETTE : null;
    var top = palette ? palette.skyTop : '#87CEFA';
    var bot = palette ? palette.skyBottom : '#E6F9FF';
    if (typeof ctx.createLinearGradient === 'function') {
      var skyGrad = ctx.createLinearGradient(0, 0, 0, 250);
      skyGrad.addColorStop(0, top);
      skyGrad.addColorStop(1, bot);
      ctx.fillStyle = skyGrad;
    } else {
      ctx.fillStyle = top;
    }
    ctx.fillRect(0, 0, LOGICAL_WIDTH, 255);
  }

  function fillWaterGradient(ctx, renderer) {
    var palette = renderer && renderer.PALETTE ? renderer.PALETTE : null;
    var light = palette ? palette.waterLight : '#74C0FC';
    var deep = palette ? palette.waterDeep : '#4DABF7';
    if (typeof ctx.createLinearGradient === 'function') {
      var grad = ctx.createLinearGradient(0, 235, 0, 610);
      grad.addColorStop(0, light);
      grad.addColorStop(1, deep);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = light;
    }
    ctx.fillRect(0, 235, LOGICAL_WIDTH, 385);
  }

  function drawCloud(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(-28, 6, 22, 0, Math.PI * 2);
    ctx.arc(0, -4, 30, 0, Math.PI * 2);
    ctx.arc(32, 6, 23, 0, Math.PI * 2);
    ctx.arc(4, 12, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSun(ctx, renderer, time) {
    var sx = 1145;
    var sy = 92;
    ctx.save();
    ctx.translate(sx, sy);

    // Rays
    ctx.strokeStyle = 'rgba(255, 212, 59, 0.72)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (var i = 0; i < 10; i++) {
      var a = (i * Math.PI * 2) / 10 + time * 0.25;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 48, Math.sin(a) * 48);
      ctx.lineTo(Math.cos(a) * 62, Math.sin(a) * 62);
      ctx.stroke();
    }

    // Glowing sun disc
    ctx.fillStyle = 'rgba(255, 212, 59, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 50, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = renderer && renderer.PALETTE ? renderer.PALETTE.sunGold : '#FFD43B';
    ctx.strokeStyle = '#FAB005';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Smiling face
    ctx.fillStyle = '#2B2D42';
    ctx.beginPath();
    ctx.arc(-11, -5, 3.2, 0, Math.PI * 2);
    ctx.arc(11, -5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2B2D42';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 2, 11, 0.2, Math.PI - 0.2, false);
    ctx.stroke();
    ctx.restore();
  }

  function drawLilyPad(ctx, renderer, pad, time) {
    var swayX = pad.x + Math.sin(time * 0.9 + pad.phase) * 7;
    var swayY = pad.y + Math.cos(time * 1.1 + pad.phase) * 3;
    var rx = pad.r;
    var ry = pad.r * 0.54;

    ctx.save();
    ctx.translate(swayX, swayY);
    ctx.fillStyle = renderer && renderer.PALETTE ? renderer.PALETTE.lilyPad : '#51CF66';
    ctx.strokeStyle = '#2B8A3E';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    if (typeof ctx.ellipse === 'function') {
      ctx.ellipse(0, 0, rx, ry, 0, pad.angle + 0.35, pad.angle + Math.PI * 2 - 0.1);
    } else {
      ctx.arc(0, 0, rx * 0.78, pad.angle + 0.35, pad.angle + Math.PI * 2 - 0.1);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (pad.hasFlower) {
      var fx = rx * 0.22;
      var fy = -ry * 0.25;
      ctx.fillStyle = '#FF9EB5';
      for (var p = 0; p < 5; p++) {
        var pa = (p * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(pa) * 7, fy + Math.sin(pa) * 5, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFD43B';
      ctx.beginPath();
      ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDragonfly(ctx, df, time) {
    var dx = df.baseX + Math.sin(time * df.speed + df.phase) * df.ampX;
    var dy = df.baseY + Math.sin(time * df.speed * 2 + df.phase) * df.ampY;
    var wingLift = Math.sin(time * 24 + df.phase) * 4;

    ctx.save();
    ctx.translate(dx, dy);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.strokeStyle = '#74C0FC';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-4, -7 + wingLift * 0.4, 7, 0, Math.PI * 2);
    ctx.arc(5, -7 - wingLift * 0.4, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = df.color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.stroke();

    ctx.fillStyle = '#2B2D42';
    ctx.beginPath();
    ctx.arc(10, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBubble(ctx, renderer, b, time) {
    if (!b) return;
    if (b.popped && b.popAnim <= 0) return;

    ctx.save();
    if (b.popped) {
      var expand = 1 + (1 - b.popAnim) * 0.45;
      ctx.globalAlpha = Math.max(0, b.popAnim);
      ctx.strokeStyle = b.tint.rim;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * expand, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    var scale = b.hovered && !b.disabledWrong ? 1.07 : 1.0;
    var radius = b.r * scale;

    if (b.disabledWrong) {
      ctx.globalAlpha = 0.45;
    }

    // Water shadow beneath floating bubble
    ctx.fillStyle = 'rgba(24, 100, 171, 0.18)';
    if (renderer && typeof renderer.ellipsePath === 'function') {
      renderer.ellipsePath(ctx, b.x, b.y + radius + 16, radius * 0.65, 11, 0);
      ctx.fill();
    }

    // Hover halo
    if (b.hovered && !b.disabledWrong) {
      ctx.fillStyle = 'rgba(255, 212, 59, 0.28)';
      ctx.beginPath();
      ctx.arc(b.x, b.y, radius + 10, 0, Math.PI * 2);
      ctx.fill();
    }

    // Main translucent sphere
    ctx.fillStyle = b.tint.fill;
    ctx.beginPath();
    ctx.arc(b.x, b.y, radius, 0, Math.PI * 2);
    ctx.fill();

    // Iridescent rim
    ctx.strokeStyle = b.disabledWrong ? '#FF8787' : '#FFFFFF';
    ctx.lineWidth = 4.5;
    if (b.disabledWrong && typeof ctx.setLineDash === 'function') {
      ctx.setLineDash([7, 6]);
    }
    ctx.beginPath();
    ctx.arc(b.x, b.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash([]);
    }

    ctx.strokeStyle = b.tint.rim;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, radius - 3, 0, Math.PI * 2);
    ctx.stroke();

    // Specular shine crescent
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    if (renderer && typeof renderer.ellipsePath === 'function') {
      renderer.ellipsePath(ctx, b.x - radius * 0.36, b.y - radius * 0.38, radius * 0.24, radius * 0.11, -0.6);
      ctx.fill();
    }

    // High-contrast cream disc for number legibility
    ctx.fillStyle = 'rgba(255, 253, 247, 0.90)';
    ctx.beginPath();
    ctx.arc(b.x, b.y + 2, radius * 0.58, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2B2D42';
    ctx.font = 'bold 40px "Trebuchet MS", "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.x, b.y + 4);

    // Key badge [1], [2], [3]
    var badgeX = b.x + radius * 0.62;
    var badgeY = b.y - radius * 0.62;
    ctx.fillStyle = b.disabledWrong ? '#FFE3E3' : '#FFD43B';
    ctx.strokeStyle = '#3D314A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2B2D42';
    ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
    ctx.fillText(String(b.index + 1), badgeX, badgeY + 1);

    // Subtle shimmer pulse
    var pulse = Math.sin(time * 2.4 + b.phase) * 0.15 + 0.85;
    ctx.fillStyle = 'rgba(255,255,255,' + (0.45 * pulse).toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(b.x + radius * 0.42, b.y + radius * 0.44, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawScene(ctx, state, renderer) {
    if (!ctx || !state) return;
    var r = renderer || EduGames.Renderer || null;
    var pal = r && r.PALETTE ? r.PALETTE : null;

    ctx.save();

    // 1. Sky + clouds + smiling sun
    fillSkyGradient(ctx, r);
    for (var ci = 0; ci < state.clouds.length; ci++) {
      var cl = state.clouds[ci];
      drawCloud(ctx, cl.x, cl.y, cl.scale);
    }
    drawSun(ctx, r, state.time);

    // 2. Distant green meadow ridge
    ctx.fillStyle = pal ? pal.grassStripe : '#A9F5B5';
    ctx.beginPath();
    ctx.moveTo(0, 240);
    ctx.quadraticCurveTo(320, 198, 640, 232);
    ctx.quadraticCurveTo(960, 200, 1280, 238);
    ctx.lineTo(1280, 260);
    ctx.lineTo(0, 260);
    ctx.closePath();
    ctx.fill();

    // 3. Pond water + animated shimmer
    fillWaterGradient(ctx, r);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (var wi = 0; wi < 8; wi++) {
      var wy = 278 + wi * 38;
      var wx = 120 + ((wi * 175 + state.time * 26) % 1020);
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + 68, wy);
      ctx.stroke();
    }

    // 4. Lily pads & expanding water ripples
    for (var li = 0; li < state.lilyPads.length; li++) {
      drawLilyPad(ctx, r, state.lilyPads[li], state.time);
    }
    for (var ri = 0; ri < state.ripples.length; ri++) {
      var rp = state.ripples[ri];
      ctx.save();
      ctx.globalAlpha = rp.alpha;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      if (r && typeof r.ellipsePath === 'function') {
        r.ellipsePath(ctx, rp.x, rp.y, rp.r, rp.r * 0.42, 0);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 5. Dragonflies
    for (var di = 0; di < state.dragonflies.length; di++) {
      drawDragonfly(ctx, state.dragonflies[di], state.time);
    }

    // 6. Grassy foreground bank
    ctx.fillStyle = pal ? pal.grassLight : '#8CE99A';
    ctx.beginPath();
    ctx.moveTo(0, 580);
    ctx.quadraticCurveTo(360, 545, 760, 575);
    ctx.quadraticCurveTo(1060, 552, 1280, 578);
    ctx.lineTo(1280, LOGICAL_HEIGHT);
    ctx.lineTo(0, LOGICAL_HEIGHT);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal ? pal.grassDark : '#69DB7C';
    ctx.fillRect(0, 622, LOGICAL_WIDTH, 98);

    // Bank wildflowers
    var flowerXs = [72, 295, 420, 610, 720];
    for (var fi = 0; fi < flowerXs.length; fi++) {
      ctx.fillStyle = fi % 2 === 0 ? '#FFD43B' : '#FF9EB5';
      ctx.beginPath();
      ctx.arc(flowerXs[fi], 612 + (fi % 3) * 14, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Critter cheering on the bank
    if (r && typeof r.drawCritter === 'function') {
      r.drawCritter(ctx, state.critterId, 165, 610, 1.9, state.critterState);
    }

    // 8. Floating bubbles
    for (var bi = 0; bi < state.bubbles.length; bi++) {
      drawBubble(ctx, r, state.bubbles[bi], state.time);
    }

    // 9. Top Storybook Prompt Board & Wave Progress Pill
    if (r && typeof r.roundRectPath === 'function') {
      // Wave pill top-left
      r.roundRectPath(ctx, 28, 22, 240, 58, 18);
      ctx.fillStyle = 'rgba(255, 249, 236, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#FFD43B';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#2B2D42';
      ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('Wave:', 44, 51);
      for (var wi2 = 0; wi2 < state.waveTarget; wi2++) {
        var cx = 112 + wi2 * 28;
        ctx.fillStyle = wi2 < state.waveProgress ? '#FFD43B' : '#E9ECEF';
        ctx.strokeStyle = '#3D314A';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx, 51, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Main math prompt sign top-center
      if (state.currentQuestion) {
        r.roundRectPath(ctx, 355, 18, 570, 82, 22);
        ctx.fillStyle = 'rgba(255, 253, 247, 0.95)';
        ctx.fill();
        ctx.strokeStyle = '#74C0FC';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.fillStyle = '#2B2D42';
        ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(formatPromptText(state.currentQuestion), 640, 59);
      }
    }

    // 10. Visual helper + hint card on miss or consecutive misses
    if (state.showVisualHint && state.currentQuestion) {
      var q = state.currentQuestion;
      if (r && typeof r.roundRectPath === 'function') {
        r.roundRectPath(ctx, 760, 492, 492, 204, 18);
        ctx.fillStyle = 'rgba(255, 249, 236, 0.96)';
        ctx.fill();
        ctx.strokeStyle = '#FFD43B';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      if (r && typeof r.drawVisualHelper === 'function' && q.visual && q.visual.type !== 'none') {
        r.drawVisualHelper(ctx, q.visual, 780, 504, 452, 134);
      } else {
        ctx.fillStyle = '#5F3DC4';
        ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Helpful Hint', 1006, 545);
      }
      ctx.fillStyle = '#2B2D42';
      ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(q.hintText || 'Count carefully and try again!', 1006, 668);
    }

    // 11. Particles
    if (state.particles && typeof state.particles.draw === 'function') {
      state.particles.draw(ctx);
    }

    // 12. Wave / Unlock celebration toast
    if ((state.waveCelebrationTimer > 0 || state.unlockTimer > 0) && r && typeof r.roundRectPath === 'function') {
      var bannerMsg = state.unlockTimer > 0 && state.unlockNotice
        ? state.unlockNotice
        : 'Wave Cleared! +2 Bonus Stars!';
      r.roundRectPath(ctx, 390, 114, 500, 46, 16);
      ctx.fillStyle = '#FFD43B';
      ctx.fill();
      ctx.strokeStyle = '#3D314A';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#2B2D42';
      ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bannerMsg, 640, 137);
    }

    ctx.restore();
  }

  function injectFallbackStylesOnce() {
    if (typeof document === 'undefined' || !document.head) return;
    if (typeof document.getElementById === 'function' && document.getElementById('edugames-minigame-fallback-css')) {
      return;
    }
    var style = document.createElement('style');
    style.id = 'edugames-minigame-fallback-css';
    style.textContent = [
      '.ssa-mini-shell { max-width: 1020px; margin: 0 auto; padding: 6px 14px 8px; box-sizing: border-box; font-family: "Trebuchet MS", "Nunito", system-ui, sans-serif; color: #2B2D42; }',
      '.ssa-hud-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; padding: 6px 12px; background: #FFF9EC; border: 3px solid #FFD43B; border-radius: 16px; box-shadow: 0 4px 12px rgba(43,45,66,0.08); }',
      '.ssa-hud-pills { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }',
      '.ssa-pill { display: inline-flex; align-items: center; gap: 6px; padding: 6px 13px; border-radius: 999px; background: #FFFFFF; border: 2px solid #A5D8FF; font-weight: 800; font-size: 15px; }',
      '.ssa-back-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; min-width: 48px; padding: 8px 16px; border-radius: 14px; border: 2.5px solid #3D314A; background: #FFE066; color: #2B2D42; font-weight: 800; font-size: 15px; cursor: pointer; box-shadow: 0 3px 0 #3D314A; }',
      '.ssa-back-btn:hover { background: #FFD43B; }',
      '.ssa-prompt-card { margin-bottom: 8px; padding: 8px 14px; background: #FFFDF7; border: 3px solid #74C0FC; border-radius: 16px; text-align: center; box-shadow: 0 4px 12px rgba(43,45,66,0.07); }',
      '.ssa-prompt-text { font-size: 23px; font-weight: 900; color: #2B2D42; line-height: 1.2; }',
      '.ssa-prompt-lead { font-size: 17px; font-weight: 800; color: #495057; margin-bottom: 2px; line-height: 1.2; }',
      '.ssa-prompt-seq { font-size: 24px; font-weight: 900; color: #2B2D42; letter-spacing: 0.5px; line-height: 1.2; }',
      '.ssa-feedback-bar { margin-top: 4px; font-size: 15px; font-weight: 700; color: #1971C2; min-height: 20px; line-height: 1.25; }',
      '.ssa-stage-wrap { display: flex; justify-content: center; margin-bottom: 8px; }',
      '.ssa-game-canvas { width: auto; max-width: min(960px, 100%); max-height: calc(100vh - 285px); aspect-ratio: 16 / 9; height: auto; object-fit: contain; display: block; margin: 0 auto; border-radius: 18px; border: 3px solid #3D314A; box-shadow: 0 10px 22px rgba(43,45,66,0.16); cursor: pointer; touch-action: manipulation; }',
      '.ssa-choice-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; max-width: 780px; margin: 0 auto; }',
      '.ssa-choice-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; min-width: 48px; padding: 10px 12px; border-radius: 16px; border: 3px solid #3D314A; background: linear-gradient(180deg, #FFFDF7 0%, #E7F5FF 100%); color: #2B2D42; font-size: 20px; font-weight: 900; cursor: pointer; box-shadow: 0 4px 0 #3D314A; transition: transform 0.08s ease; }',
      '.ssa-choice-btn:hover:not(:disabled) { transform: translateY(-2px); background: #FFF3BF; }',
      '.ssa-choice-btn:active:not(:disabled) { transform: translateY(2px); }',
      '.ssa-choice-btn:disabled { opacity: 0.45; cursor: not-allowed; box-shadow: none; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function clientToLogical(canvas, clientX, clientY) {
    if (!canvas || typeof canvas.getBoundingClientRect !== 'function') return null;
    if (typeof clientX !== 'number' || typeof clientY !== 'number' || !isFinite(clientX) || !isFinite(clientY)) {
      return null;
    }
    var rect = canvas.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return null;
    var targetAspect = LOGICAL_WIDTH / LOGICAL_HEIGHT;
    var boxAspect = rect.width / rect.height;
    var renderW = rect.width;
    var renderH = rect.height;
    var offsetX = 0;
    var offsetY = 0;
    if (boxAspect > targetAspect) {
      renderW = rect.height * targetAspect;
      offsetX = (rect.width - renderW) / 2;
    } else if (boxAspect < targetAspect) {
      renderH = rect.width / targetAspect;
      offsetY = (rect.height - renderH) / 2;
    }
    if (renderW <= 0 || renderH <= 0) return null;
    var lx = ((clientX - rect.left - offsetX) / renderW) * LOGICAL_WIDTH;
    var ly = ((clientY - rect.top - offsetY) / renderH) * LOGICAL_HEIGHT;
    if (!isFinite(lx) || !isFinite(ly) || lx < 0 || lx > LOGICAL_WIDTH || ly < 0 || ly > LOGICAL_HEIGHT) {
      return null;
    }
    return { x: lx, y: ly };
  }

  function mount(container, context) {
    if (!container || typeof document === 'undefined') {
      return {
        destroy: function () {},
        handleKey: function () {},
        getDebugState: function () { return null; }
      };
    }

    injectFallbackStylesOnce();

    var ctxObj = context && typeof context === 'object' ? context : {};
    var storage = ctxObj.storage || EduGames.Storage;
    var curriculum = ctxObj.curriculum || EduGames.Curriculum;
    var audio = ctxObj.audio || EduGames.Audio;
    var renderer = ctxObj.renderer || EduGames.Renderer;
    var profile = ctxObj.profile || (storage ? storage.loadProfile() : null);

    var state = createState({
      profile: profile,
      renderer: renderer,
      rng: typeof ctxObj.rng === 'function' ? ctxObj.rng : Math.random
    });

    var hasScreenTestId =
      typeof container.getAttribute === 'function' &&
      container.getAttribute('data-testid') === 'bubble-screen';

    var rootEl;
    if (hasScreenTestId) {
      container.innerHTML = '';
      rootEl = container;
      if (rootEl.classList && typeof rootEl.classList.add === 'function') {
        rootEl.classList.add('ssa-mini-shell', 'ssa-bubble-shell');
      }
    } else {
      container.innerHTML = '';
      rootEl = document.createElement('section');
      rootEl.setAttribute('data-testid', 'bubble-screen');
      rootEl.className = 'ssa-mini-shell ssa-bubble-shell';
      container.appendChild(rootEl);
    }

    // HUD
    var hudBar = document.createElement('div');
    hudBar.className = 'ssa-hud-bar';

    var backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'ssa-back-btn';
    backBtn.setAttribute('data-testid', 'back-hub-btn');
    backBtn.textContent = '← Home';

    var pillsWrap = document.createElement('div');
    pillsWrap.className = 'ssa-hud-pills';

    var scoreEl = document.createElement('div');
    scoreEl.className = 'ssa-pill';
    scoreEl.setAttribute('data-testid', 'bubble-score');

    var speakBtn = document.createElement('button');
    speakBtn.type = 'button';
    speakBtn.className = 'ssa-speak-btn';
    speakBtn.setAttribute('data-testid', 'bubble-speak-btn');
    speakBtn.setAttribute('aria-label', 'Hear prompt again');
    speakBtn.textContent = '🔊';

    pillsWrap.appendChild(scoreEl);
    pillsWrap.appendChild(speakBtn);
    hudBar.appendChild(backBtn);
    hudBar.appendChild(pillsWrap);

    // Prompt + Interactive Tap-to-Count Tray
    var promptCard = document.createElement('div');
    promptCard.className = 'ssa-prompt-card';

    var promptEl = document.createElement('div');
    promptEl.className = 'ssa-prompt-text';
    promptEl.setAttribute('data-testid', 'bubble-prompt');

    var visualTrayEl = document.createElement('div');
    visualTrayEl.className = 'ssa-visual-tray';
    visualTrayEl.setAttribute('data-testid', 'bubble-visual-tray');

    var feedbackEl = document.createElement('div');
    feedbackEl.className = 'ssa-feedback-bar';
    feedbackEl.setAttribute('data-testid', 'bubble-feedback');

    promptCard.appendChild(promptEl);
    promptCard.appendChild(visualTrayEl);
    promptCard.appendChild(feedbackEl);

    // Canvas stage
    var stageWrap = document.createElement('div');
    stageWrap.className = 'ssa-stage-wrap';
    var canvas = document.createElement('canvas');
    canvas.className = 'ssa-game-canvas';
    canvas.setAttribute('data-testid', 'bubble-canvas');
    stageWrap.appendChild(canvas);

    var canvasInfo = renderer && typeof renderer.setupHiDPICanvas === 'function'
      ? renderer.setupHiDPICanvas(canvas, LOGICAL_WIDTH, LOGICAL_HEIGHT)
      : null;
    var drawCtx = canvasInfo ? canvasInfo.ctx : (typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null);

    // Accessible Choice Buttons
    var choiceRow = document.createElement('div');
    choiceRow.className = 'ssa-choice-row';
    var choiceBtns = [];
    for (var ci = 0; ci < 3; ci++) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ssa-choice-btn';
      btn.setAttribute('data-testid', 'bubble-choice-' + ci);
      choiceRow.appendChild(btn);
      choiceBtns.push(btn);
    }

    rootEl.appendChild(hudBar);
    rootEl.appendChild(promptCard);
    rootEl.appendChild(stageWrap);
    rootEl.appendChild(choiceRow);

    var destroyed = false;
    var exited = false;
    var rafId = null;
    var lastFrameMs = 0;
    var lastKeyEvent = null;
    var activeTimers = new Set();
    var listeners = [];

    function addTrackedListener(target, type, fn, opts) {
      if (!target || typeof target.addEventListener !== 'function') return;
      target.addEventListener(type, fn, opts);
      listeners.push({ target: target, type: type, fn: fn, opts: opts });
    }

    function scheduleTimer(fn, ms) {
      if (destroyed || typeof setTimeout !== 'function') return null;
      var id = setTimeout(function () {
        activeTimers.delete(id);
        if (!destroyed) fn();
      }, ms);
      activeTimers.add(id);
      return id;
    }

    function renderVisualTray() {
      visualTrayEl.innerHTML = '';
      var q = state.currentQuestion;
      if (!q || !q.visual) return;
      var v = q.visual;
      var iconMap = { berry: '🍓', apple: '🍎', cookie: '🍪', star: '⭐', gem: '💎' };
      var icon = iconMap[v.itemKind] || '🍎';
      var totalItems = v.type === 'tap_add' || v.type === 'dots'
        ? (v.leftCount || 0) + (v.rightCount || 0)
        : (v.leftCount || 0);
      if (totalItems <= 0 || totalItems > 14) return;

      for (var i = 0; i < totalItems; i++) {
        (function (itemIdx) {
          var isEaten = (v.type === 'tap_sub' || v.op === '-') && itemIdx >= (v.leftCount - v.rightCount);
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ssa-tap-item' + (isEaten ? ' is-eaten' : '');
          var tappedPos = state.tappedIndices.indexOf(itemIdx);
          if (tappedPos !== -1) btn.classList.add('is-tapped');
          btn.disabled = isEaten;
          btn.innerHTML = '<span class="tap-emoji">' + icon + '</span>' +
            (tappedPos !== -1 ? '<span class="tap-num">' + (tappedPos + 1) + '</span>' : '');
          btn.addEventListener('click', function () {
            if (isEaten) return;
            if (state.tappedIndices.indexOf(itemIdx) === -1) {
              state.tappedIndices.push(itemIdx);
            }
            var count = state.tappedIndices.length;
            if (EduGames.Voice && typeof EduGames.Voice.speakNumber === 'function' && (!profile || profile.voiceEnabled !== false)) {
              EduGames.Voice.speakNumber(count);
            } else if (audio && typeof audio.play === 'function') {
              audio.play('click');
            }
            renderVisualTray();
          });
          visualTrayEl.appendChild(btn);
        })(i);
      }
    }

    function syncDom() {
      scoreEl.textContent = '🫧 ' + state.waveProgress + '/' + state.waveTarget + '  ·  🪙 ' + state.starsEarned;
      var q = state.currentQuestion;
      promptEl.textContent = q && q.op === 'count' ? '🔢' : formatPromptText(q);
      feedbackEl.textContent = state.feedbackText;
      renderVisualTray();

      for (var i = 0; i < choiceBtns.length; i++) {
        var b = state.bubbles[i];
        var btnEl = choiceBtns[i];
        if (b) {
          btnEl.textContent = b.label;
          btnEl.disabled = Boolean(state.roundResolved || b.popped || b.disabledWrong);
        } else {
          btnEl.textContent = '';
          btnEl.disabled = true;
        }
      }
    }

    function speakCurrentPrompt() {
      if (EduGames.Voice && typeof EduGames.Voice.speakQuestion === 'function' && (!profile || profile.voiceEnabled !== false)) {
        EduGames.Voice.speakQuestion(state.currentQuestion);
      }
    }

    function submitChoice(idx) {
      if (destroyed || state.roundResolved) return;
      if (audio && typeof audio.unlock === 'function') {
        audio.unlock();
      }
      var res = submitAnswer(state, idx, {
        curriculum: curriculum,
        storage: storage,
        audio: audio,
        profile: profile,
        context: ctxObj
      });
      syncDom();
      if (res && res.accepted && res.isCorrect) {
        var delayMs = res.waveCompleted ? 1050 : 520;
        scheduleTimer(function () {
          if (destroyed) return;
          nextRound(state, curriculum, profile);
          syncDom();
          speakCurrentPrompt();
        }, delayMs);
      }
    }

    function exitToHub() {
      if (destroyed || exited) return;
      exited = true;
      if (audio && typeof audio.play === 'function') {
        audio.play('click');
      }
      flushSession(state, storage, profile, ctxObj, audio);
      if (typeof ctxObj.onExitToHub === 'function') {
        ctxObj.onExitToHub();
      }
    }

    function handleKey(e) {
      if (destroyed || !e) return;
      if (e === lastKeyEvent) return;
      lastKeyEvent = e;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      var targetTag = e.target && e.target.tagName ? String(e.target.tagName).toUpperCase() : '';
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT') {
        return;
      }

      var key = e.key;
      if (key === '1' || key === '2' || key === '3') {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        submitChoice(Number(key) - 1);
      } else if (key === 'Escape') {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        exitToHub();
      }
    }

    addTrackedListener(backBtn, 'click', function () {
      exitToHub();
    });

    addTrackedListener(speakBtn, 'click', function () {
      speakCurrentPrompt();
    });

    for (var bi = 0; bi < choiceBtns.length; bi++) {
      (function (choiceIdx) {
        addTrackedListener(choiceBtns[choiceIdx], 'click', function () {
          submitChoice(choiceIdx);
        });
      })(bi);
    }

    addTrackedListener(canvas, 'click', function (e) {
      if (destroyed) return;
      if (audio && typeof audio.unlock === 'function') {
        audio.unlock();
      }
      var pt = clientToLogical(canvas, e.clientX, e.clientY);
      if (!pt) return;
      var hit = hitTestBubble(state, pt.x, pt.y);
      if (hit) {
        submitChoice(hit.index);
      }
    });

    addTrackedListener(canvas, 'mousemove', function (e) {
      if (destroyed) return;
      var pt = clientToLogical(canvas, e.clientX, e.clientY);
      var hit = pt ? hitTestBubble(state, pt.x, pt.y) : null;
      for (var i = 0; i < state.bubbles.length; i++) {
        state.bubbles[i].hovered = Boolean(hit && hit.index === state.bubbles[i].index);
      }
    });

    addTrackedListener(canvas, 'mouseleave', function () {
      for (var i = 0; i < state.bubbles.length; i++) {
        state.bubbles[i].hovered = false;
      }
    });

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      addTrackedListener(window, 'keydown', handleKey);
    }

    // Start Round 1 immediately + draw initial frame
    nextRound(state, curriculum, profile);
    syncDom();
    speakCurrentPrompt();
    if (drawCtx) {
      drawScene(drawCtx, state, renderer);
    }

    function frameLoop(nowMs) {
      if (destroyed) return;
      var now = typeof nowMs === 'number' && isFinite(nowMs) ? nowMs : Date.now();
      var dt = lastFrameMs > 0 ? (now - lastFrameMs) / 1000 : 1 / 60;
      lastFrameMs = now;
      stepSimulation(state, dt);
      if (drawCtx) {
        drawScene(drawCtx, state, renderer);
      }
      if (!destroyed && typeof requestAnimationFrame === 'function') {
        rafId = requestAnimationFrame(frameLoop);
      }
    }

    if (typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(frameLoop);
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;

      if (rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
      }
      rafId = null;

      activeTimers.forEach(function (tid) {
        if (typeof clearTimeout === 'function') {
          clearTimeout(tid);
        }
      });
      activeTimers.clear();

      for (var i = 0; i < listeners.length; i++) {
        var entry = listeners[i];
        if (entry.target && typeof entry.target.removeEventListener === 'function') {
          entry.target.removeEventListener(entry.type, entry.fn, entry.opts);
        }
      }
      listeners.length = 0;

      flushSession(state, storage, profile, ctxObj, audio);
      container.innerHTML = '';
    }

    return {
      destroy: destroy,
      handleKey: handleKey,
      getDebugState: function () {
        return {
          destroyed: destroyed,
          score: state.score,
          starsEarned: state.starsEarned,
          waveProgress: state.waveProgress,
          wavesCompleted: state.wavesCompleted,
          roundNumber: state.roundNumber,
          roundResolved: state.roundResolved,
          showVisualHint: state.showVisualHint,
          currentQuestion: state.currentQuestion,
          tier: profile ? profile.currentTier : 1,
          unbankedAttempts: state.unbankedAttempts
        };
      }
    };
  }

  EduGames.BubbleMath = {
    LOGICAL_WIDTH: LOGICAL_WIDTH,
    LOGICAL_HEIGHT: LOGICAL_HEIGHT,
    WAVE_SIZE: WAVE_SIZE,
    createState: createState,
    nextRound: nextRound,
    submitAnswer: submitAnswer,
    stepSimulation: stepSimulation,
    drawScene: drawScene,
    hitTestBubble: hitTestBubble,
    clientToLogical: clientToLogical,
    formatPromptText: formatPromptText,
    flushSession: flushSession,
    mount: mount
  };
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
