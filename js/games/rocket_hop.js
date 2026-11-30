(function (root) {
  'use strict';

  var EduGames = (root.EduGames = root.EduGames || {});

  var LOGICAL_WIDTH = 1280;
  var LOGICAL_HEIGHT = 720;
  var CRYSTALS_FOR_LAUNCH = 5;

  var PAD_LAYOUTS = [
    { x: 64, y: 425, w: 220, h: 112 },
    { x: 312, y: 425, w: 220, h: 112 },
    { x: 560, y: 425, w: 220, h: 112 }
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

  function formatPromptLines(question) {
    if (!question || typeof question !== 'object') {
      return { lead: '', body: '' };
    }
    var lead = typeof question.prompt === 'string' ? question.prompt : '';
    var items = Array.isArray(question.displayItems) ? question.displayItems : [];
    var body = question.mode === 'pattern' ? items.join(', ') : items.join(' ');
    return { lead: lead, body: body };
  }

  function formatPromptText(question) {
    var lines = formatPromptLines(question);
    if (!lines.lead && !lines.body) return '';
    if (!lines.body) return lines.lead;
    if (!lines.lead) return lines.body;
    return lines.lead + '\n' + lines.body;
  }

  function buildTwinkleStars(rng) {
    var stars = [];
    for (var i = 0; i < 36; i++) {
      stars.push({
        x: 35 + rng() * (LOGICAL_WIDTH - 70),
        y: 26 + rng() * 365,
        size: 3.5 + rng() * 4.5,
        phase: rng() * Math.PI * 2,
        speed: 1.4 + rng() * 2.2
      });
    }
    return stars;
  }

  function createState(options) {
    var opts = options && typeof options === 'object' ? options : {};
    var rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    var renderer = opts.renderer || EduGames.Renderer || null;
    var profile = opts.profile || null;
    var critterId = opts.critterId || (profile && profile.selectedCritter) || 'bunny';
    var crystalsTarget = typeof opts.crystalsTarget === 'number' && opts.crystalsTarget > 0
      ? Math.floor(opts.crystalsTarget)
      : CRYSTALS_FOR_LAUNCH;

    var particles = renderer && typeof renderer.ParticlePool === 'function'
      ? new renderer.ParticlePool(200)
      : null;

    return {
      rng: rng,
      critterId: critterId,
      crystals: 0,
      crystalsTarget: crystalsTarget,
      launches: 0,
      score: 0,
      starsEarned: 0,
      streak: 0,
      roundNumber: 0,
      unbankedCorrect: 0,
      unbankedAttempts: 0,
      unbankedStars: 0,
      currentQuestion: null,
      lastKey: null,
      lastMode: null,
      roundResolved: false,
      showHint: false,
      roundOpenedAtMs: Date.now(),
      attemptsOnRound: 0,
      feedbackText: 'Pick what comes next to blast off!',
      feedbackTone: 'neutral',
      pads: [],
      starsBg: buildTwinkleStars(rng),
      time: 0,
      blastOffTimer: 0,
      blastOffDuration: 1.9,
      rocketLiftY: 0,
      roundTransitionTimer: 0,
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
        blinkTimer: 2.3
      },
      particles: particles
    };
  }

  function nextRound(state, curriculum, profile, options) {
    if (!state) return null;
    var cur = curriculum || EduGames.Curriculum;
    if (!cur || typeof cur.generatePatternOrWordQuestion !== 'function') {
      return null;
    }
    var opts = options && typeof options === 'object' ? options : {};
    var tier = profile && typeof profile.currentTier === 'number' ? profile.currentTier : 0;

    var chosenMode = opts.mode === 'pattern' || opts.mode === 'word'
      ? opts.mode
      : (tier <= 2
          ? 'pattern'
          : (state.lastMode === 'pattern'
              ? (state.rng() < 0.7 ? 'word' : 'pattern')
              : (state.lastMode === 'word'
                  ? (state.rng() < 0.7 ? 'pattern' : 'word')
                  : (state.rng() < 0.5 ? 'pattern' : 'word'))));

    var q = cur.generatePatternOrWordQuestion(tier, {
      excludeKey: state.lastKey,
      mode: chosenMode,
      rng: state.rng
    });

    state.currentQuestion = q;
    state.lastKey = q.key;
    state.lastMode = q.mode;
    state.roundNumber += 1;
    state.roundResolved = false;
    state.roundTransitionTimer = 0;
    state.roundOpenedAtMs = Date.now();
    state.attemptsOnRound = 0;
    if (profile && profile.selectedCritter) {
      state.critterId = profile.selectedCritter;
    }

    var tierStats = profile && profile.tierStats && profile.tierStats[q.tier];
    state.showHint = Boolean(
      opts.showHint === true || (tierStats && tierStats.consecutiveMisses >= 2)
    );

    state.pads = [];
    for (var i = 0; i < q.choices.length; i++) {
      var layout = PAD_LAYOUTS[i % PAD_LAYOUTS.length];
      state.pads.push({
        index: i,
        value: q.choices[i],
        label: String(q.choices[i]),
        x: layout.x,
        y: layout.y,
        w: layout.w,
        h: layout.h,
        disabledWrong: false,
        chosenCorrect: false,
        hovered: false,
        wobbleTimer: 0
      });
    }

    state.feedbackText = 'Pick what comes next!';
    state.feedbackTone = 'neutral';

    return q;
  }

  function hitTestChoicePad(state, lx, ly) {
    if (!state || !Array.isArray(state.pads)) return null;
    if (typeof lx !== 'number' || typeof ly !== 'number' || !isFinite(lx) || !isFinite(ly)) {
      return null;
    }
    for (var i = 0; i < state.pads.length; i++) {
      var pad = state.pads[i];
      if (!pad || pad.disabledWrong || pad.chosenCorrect) continue;
      if (lx >= pad.x && lx <= pad.x + pad.w && ly >= pad.y && ly <= pad.y + pad.h) {
        return pad;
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
      game: 'rocket',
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
    if (!state || !Array.isArray(state.pads)) return -1;
    if (choiceIndexOrValue && typeof choiceIndexOrValue === 'object') {
      if (typeof choiceIndexOrValue.index === 'number') {
        return choiceIndexOrValue.index;
      }
      if (choiceIndexOrValue.value !== undefined) {
        for (var j = 0; j < state.pads.length; j++) {
          if (String(state.pads[j].value) === String(choiceIndexOrValue.value)) return j;
        }
      }
      return -1;
    }
    if (
      typeof choiceIndexOrValue === 'number' &&
      isFinite(choiceIndexOrValue) &&
      Math.floor(choiceIndexOrValue) === choiceIndexOrValue &&
      choiceIndexOrValue >= 0 &&
      choiceIndexOrValue < state.pads.length
    ) {
      return choiceIndexOrValue;
    }
    for (var i = 0; i < state.pads.length; i++) {
      if (String(state.pads[i].value) === String(choiceIndexOrValue)) return i;
    }
    return -1;
  }

  function submitAnswer(state, choiceIndexOrValue, deps) {
    if (!state || !state.currentQuestion || state.roundResolved) {
      return { accepted: false, reason: 'round_locked' };
    }
    var idx = resolveChoiceIndex(state, choiceIndexOrValue);
    if (idx < 0 || idx >= state.pads.length) {
      return { accepted: false, reason: 'invalid_choice' };
    }
    var pad = state.pads[idx];
    if (!pad || pad.disabledWrong || pad.chosenCorrect) {
      return { accepted: false, reason: 'already_tried' };
    }

    var resolved = getCoreDeps(deps);
    var cur = resolved.curriculum;
    var storage = resolved.storage;
    var audio = resolved.audio;
    var profile = resolved.profile;
    var context = resolved.context;
    var q = state.currentQuestion;
    var isCorrect = String(pad.value) === String(q.answer);

    // CRITICAL: Pass q directly (string answer) so reviewQueue is never polluted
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
      pad.chosenCorrect = true;
      state.streak += 1;
      state.crystals += 1;

      var blastedOff = state.crystals >= state.crystalsTarget;
      var pointsDelta = 10 + Math.min(10, (state.streak - 1) * 2) + (blastedOff ? 25 : 0);
      var starsDelta = 1 + (blastedOff ? 2 : 0);

      state.score += pointsDelta;
      state.starsEarned += starsDelta;
      state.unbankedCorrect += 1;
      state.unbankedStars += starsDelta;

      state.critterState.hopPhase = 0.01;
      state.critterState.hopping = true;
      state.critterState.squashX = 0.88;
      state.critterState.squashY = 1.14;
      state.critterState.happyTimer = blastedOff ? 1.6 : 0.85;
      state.critterState.oopsTimer = 0;

      if (state.particles) {
        state.particles.emitBurst(pad.x + pad.w * 0.5, pad.y + 20, 'star', 10);
        state.particles.emitBurst(1035, 450, 'sparkle', 12);
        if (blastedOff) {
          state.particles.emitBurst(1035, 340, 'confetti', 34);
          state.particles.emitBurst(1035, 570, 'star', 14);
        }
      }

      if (telemetry && profile && typeof telemetry.recordEvent === 'function') {
        telemetry.recordEvent(profile, {
          game: 'rocket',
          level: q.tier,
          op: q.mode || 'pattern',
          prompt: q.prompt,
          expected: q.answer,
          chosen: pad.value,
          correct: true,
          responseMs: responseMs,
          usedTapToCount: false,
          tapsCounted: 0,
          attemptsOnPrompt: state.attemptsOnRound,
          coinsEarned: starsDelta
        });
      }

      if (blastedOff) {
        state.launches += 1;
        state.crystals = 0;
        state.blastOffTimer = state.blastOffDuration;
        state.rocketLiftY = 0;

        if (audio && typeof audio.play === 'function') {
          audio.play('rocket');
          audio.play('level_up');
          audio.play('star');
        }
        if (voice && typeof voice.speakClip === 'function' && (!profile || profile.voiceEnabled !== false)) {
          voice.speakClip('yay_coins');
        }

        flushSession(state, storage, profile, context, audio);
      } else {
        if (audio && typeof audio.play === 'function') {
          audio.play('star');
          audio.play('correct');
          if (recordResult && recordResult.promoted) {
            audio.play('level_up');
          }
        }
        if (voice && typeof voice.speakClip === 'function' && (!profile || profile.voiceEnabled !== false)) {
          voice.speakClip('awesome');
        }
        if (context && typeof context.onProfileUpdated === 'function' && profile) {
          context.onProfileUpdated(profile);
        }
      }

      if (blastedOff) {
        state.feedbackText = '3, 2, 1... BLAST OFF! +3 🪙';
        state.feedbackTone = 'level';
      } else {
        state.feedbackText = 'Fuel ' + state.crystals + '/' + state.crystalsTarget + ' (+1 🪙)';
        state.feedbackTone = 'good';
      }

      state.roundTransitionTimer = blastedOff ? 1.75 : 0.58;

      return {
        accepted: true,
        isCorrect: true,
        blastedOff: blastedOff,
        starsDelta: starsDelta,
        pointsDelta: pointsDelta,
        recordResult: recordResult
      };
    }

    state.streak = 0;
    pad.disabledWrong = true;
    pad.wobbleTimer = 0.55;
    state.showHint = true;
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
        game: 'rocket',
        level: q.tier,
        op: q.mode || 'pattern',
        prompt: q.prompt,
        expected: q.answer,
        chosen: pad.value,
        correct: false,
        responseMs: responseMs,
        usedTapToCount: false,
        tapsCounted: 0,
        attemptsOnPrompt: state.attemptsOnRound,
        coinsEarned: 0
      });
    }

    state.feedbackText = 'Oops! Look closely and try again!';
    state.feedbackTone = 'hint';

    if (context && typeof context.onProfileUpdated === 'function' && profile) {
      context.onProfileUpdated(profile);
    }

    return {
      accepted: true,
      isCorrect: false,
      blastedOff: false,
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
    if (state.unlockTimer > 0) {
      state.unlockTimer = Math.max(0, state.unlockTimer - clampedDt);
    }

    if (state.blastOffTimer > 0) {
      state.blastOffTimer = Math.max(0, state.blastOffTimer - clampedDt);
      var elapsed = state.blastOffDuration - state.blastOffTimer;
      var p = Math.min(1, Math.max(0, elapsed / state.blastOffDuration));
      if (p < 0.72) {
        var asc = p / 0.72;
        state.rocketLiftY = asc * asc * 460;
      } else {
        var ret = (p - 0.72) / 0.28;
        state.rocketLiftY = (1 - ret) * 90;
      }
      if (state.particles && p < 0.65) {
        state.particles.spawn({
          type: 'dust',
          x: 1035 + (state.rng() - 0.5) * 26,
          y: 590 - state.rocketLiftY,
          vx: (state.rng() - 0.5) * 60,
          vy: 90 + state.rng() * 110,
          size: 8 + state.rng() * 7,
          color: state.rng() < 0.5 ? '#FFD43B' : '#FF922B',
          maxLife: 0.35 + state.rng() * 0.2,
          gravity: 40,
          drag: 0.94
        });
      }
      if (state.blastOffTimer === 0) {
        state.rocketLiftY = 0;
      }
    } else {
      state.rocketLiftY = 0;
    }

    for (var pi = 0; pi < state.pads.length; pi++) {
      var pad = state.pads[pi];
      if (pad && pad.wobbleTimer > 0) {
        pad.wobbleTimer = Math.max(0, pad.wobbleTimer - clampedDt);
      }
    }

    var cs = state.critterState;
    if (cs.happyTimer > 0) cs.happyTimer = Math.max(0, cs.happyTimer - clampedDt);
    if (cs.oopsTimer > 0) cs.oopsTimer = Math.max(0, cs.oopsTimer - clampedDt);
    cs.blinkTimer -= clampedDt;
    if (cs.blinkTimer <= 0) {
      cs.blinkTimer = 2.5 + (state.rng ? state.rng() * 1.8 : 0.8);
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

  function fillTwilightSky(ctx) {
    if (typeof ctx.createLinearGradient === 'function') {
      var g = ctx.createLinearGradient(0, 0, 0, 600);
      g.addColorStop(0, '#232547');
      g.addColorStop(0.45, '#433878');
      g.addColorStop(0.8, '#8E7CC3');
      g.addColorStop(1, '#F6C6DF');
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = '#3B3368';
    }
    ctx.fillRect(0, 0, LOGICAL_WIDTH, 605);
  }

  function drawCrescentMoon(ctx) {
    ctx.save();
    ctx.translate(1150, 96);
    ctx.fillStyle = 'rgba(255, 243, 191, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFF3BF';
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#352D5F';
    ctx.beginPath();
    ctx.arc(14, -10, 31, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPlanet(ctx, renderer) {
    ctx.save();
    ctx.translate(925, 118);
    ctx.fillStyle = '#FF9EB5';
    ctx.strokeStyle = '#3D314A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FFD43B';
    ctx.lineWidth = 4;
    if (renderer && typeof renderer.ellipsePath === 'function') {
      renderer.ellipsePath(ctx, 0, 2, 42, 11, -0.25);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMissionBoard(ctx, renderer, state) {
    var q = state.currentQuestion;
    if (!q) return;

    var bx = 64;
    var by = 32;
    var bw = 716;
    var bh = 310;

    if (renderer && typeof renderer.roundRectPath === 'function') {
      renderer.roundRectPath(ctx, bx, by, bw, bh, 24);
      ctx.fillStyle = 'rgba(255, 249, 236, 0.96)';
      ctx.fill();
      ctx.strokeStyle = '#FFD43B';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Header pill
      renderer.roundRectPath(ctx, bx + 22, by + 18, 200, 34, 17);
      ctx.fillStyle = q.mode === 'word' ? '#F3D9FA' : '#D0EBFF';
      ctx.fill();
      ctx.strokeStyle = q.mode === 'word' ? '#B197FC' : '#74C0FC';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.fillStyle = '#2B2D42';
    ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(q.mode === 'word' ? 'WORD MISSION' : 'PATTERN MISSION', bx + 122, by + 35);

    // Prompt line
    ctx.fillStyle = '#2B2D42';
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(q.prompt || '', bx + 26, by + 84);

    var items = Array.isArray(q.displayItems) ? q.displayItems : [];
    if (q.mode === 'pattern') {
      var count = Math.max(1, items.length);
      var gap = 12;
      var tileW = Math.min(82, (bw - 56 - (count - 1) * gap) / count);
      var tileH = 92;
      var totalW = count * tileW + (count - 1) * gap;
      var startX = bx + (bw - totalW) / 2;
      var tileY = by + 148;

      for (var i = 0; i < count; i++) {
        var tx = startX + i * (tileW + gap);
        var tok = String(items[i]);
        var isMystery = tok === '?';

        if (renderer && typeof renderer.roundRectPath === 'function') {
          renderer.roundRectPath(ctx, tx, tileY, tileW, tileH, 16);
          ctx.fillStyle = isMystery ? '#FFF3BF' : '#FFFFFF';
          ctx.fill();
          ctx.strokeStyle = isMystery ? '#FCC419' : '#B197FC';
          ctx.lineWidth = isMystery ? 3.5 : 2.5;
          if (isMystery && typeof ctx.setLineDash === 'function') {
            ctx.setLineDash([6, 4]);
          }
          ctx.stroke();
          if (typeof ctx.setLineDash === 'function') {
            ctx.setLineDash([]);
          }
        }

        ctx.fillStyle = isMystery ? '#E67700' : '#2B2D42';
        ctx.font = isMystery || tok.length <= 2
          ? 'bold 34px "Trebuchet MS", sans-serif'
          : 'bold 28px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tok, tx + tileW / 2, tileY + tileH / 2 + 2);
      }
    } else {
      // Word mission card
      var badge = items[0] ? String(items[0]) : '🚀';
      var clue = items.slice(1).join(' ') || '';

      if (renderer && typeof renderer.roundRectPath === 'function') {
        renderer.roundRectPath(ctx, bx + 44, by + 132, 134, 134, 22);
        ctx.fillStyle = '#FFF0F6';
        ctx.fill();
        ctx.strokeStyle = '#FF9EB5';
        ctx.lineWidth = 3;
        ctx.stroke();

        renderer.roundRectPath(ctx, bx + 202, by + 146, bw - 246, 106, 20);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = '#74C0FC';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      ctx.fillStyle = '#2B2D42';
      ctx.font = '64px "Apple Color Emoji", "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badge, bx + 111, by + 201);

      ctx.fillStyle = '#2B2D42';
      ctx.font = 'bold 36px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(clue, bx + 202 + (bw - 246) / 2, by + 199);
    }
  }

  function drawChoicePad(ctx, renderer, pad) {
    if (!pad) return;
    var wobbleX = pad.wobbleTimer > 0 ? Math.sin(pad.wobbleTimer * 40) * 7 : 0;
    var px = pad.x + wobbleX;
    var py = pad.y - (pad.hovered && !pad.disabledWrong ? 5 : 0);

    ctx.save();
    if (pad.disabledWrong) {
      ctx.globalAlpha = 0.44;
    }

    // Thruster glow under pad
    ctx.fillStyle = pad.chosenCorrect
      ? 'rgba(99, 230, 190, 0.45)'
      : (pad.hovered && !pad.disabledWrong ? 'rgba(255, 212, 59, 0.35)' : 'rgba(116, 192, 252, 0.25)');
    if (renderer && typeof renderer.ellipsePath === 'function') {
      renderer.ellipsePath(ctx, px + pad.w / 2, py + pad.h + 10, pad.w * 0.44, 12, 0);
      ctx.fill();
    }

    if (renderer && typeof renderer.roundRectPath === 'function') {
      renderer.roundRectPath(ctx, px, py, pad.w, pad.h, 22);
      ctx.fillStyle = pad.chosenCorrect
        ? '#D3F9D8'
        : (pad.disabledWrong ? '#FFE3E3' : (pad.hovered ? '#FFF9DB' : '#FFFDF7'));
      ctx.fill();
      ctx.strokeStyle = pad.chosenCorrect ? '#2B8A3E' : (pad.disabledWrong ? '#FF8787' : '#3D314A');
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    // Key badge [1], [2], [3]
    ctx.fillStyle = pad.disabledWrong ? '#FFC9C9' : '#FFD43B';
    ctx.strokeStyle = '#3D314A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px + 26, py + 26, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2B2D42';
    ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(pad.index + 1), px + 26, py + 27);

    // Label text scaled for long words
    var len = pad.label.length;
    var fontSize = len >= 8 ? 24 : (len >= 5 ? 30 : 38);
    ctx.fillStyle = '#2B2D42';
    ctx.font = 'bold ' + fontSize + 'px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pad.label, px + pad.w / 2, py + pad.h / 2 + 8);

    ctx.restore();
  }

  function drawRocketAndFuel(ctx, renderer, state) {
    var rx = 1035;
    var baseY = 535;
    var ry = baseY - state.rocketLiftY;

    // Launch tower gantry behind rocket
    ctx.save();
    ctx.strokeStyle = '#868E96';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(1145, 595);
    ctx.lineTo(1145, 290);
    ctx.lineTo(1080, 290);
    ctx.moveTo(1172, 595);
    ctx.lineTo(1172, 290);
    ctx.stroke();

    // Blinking gantry beacon
    var beaconOn = Math.sin(state.time * 5) > 0;
    ctx.fillStyle = beaconOn ? '#FF8787' : '#862E9C';
    ctx.beginPath();
    ctx.arc(1158, 280, 7, 0, Math.PI * 2);
    ctx.fill();

    // Launchpad platform
    if (renderer && typeof renderer.roundRectPath === 'function') {
      renderer.roundRectPath(ctx, 935, 582, 230, 28, 12);
      ctx.fillStyle = '#ADB5BD';
      ctx.fill();
      ctx.strokeStyle = '#3D314A';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Flame plume during blast-off
    if (state.blastOffTimer > 0) {
      var flicker = 16 + Math.sin(state.time * 40) * 8;
      ctx.fillStyle = '#FF922B';
      ctx.beginPath();
      ctx.moveTo(rx - 22, ry + 56);
      ctx.lineTo(rx, ry + 118 + flicker);
      ctx.lineTo(rx + 22, ry + 56);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FFD43B';
      ctx.beginPath();
      ctx.moveTo(rx - 12, ry + 56);
      ctx.lineTo(rx, ry + 95 + flicker * 0.6);
      ctx.lineTo(rx + 12, ry + 56);
      ctx.closePath();
      ctx.fill();
    }

    ctx.translate(rx, ry);

    // Fins
    ctx.fillStyle = '#63E6BE';
    ctx.strokeStyle = '#3D314A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-38, 18);
    ctx.lineTo(-66, 62);
    ctx.lineTo(-28, 52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(38, 18);
    ctx.lineTo(66, 62);
    ctx.lineTo(28, 52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Exhaust nozzle
    ctx.fillStyle = '#495057';
    ctx.beginPath();
    ctx.moveTo(-22, 46);
    ctx.lineTo(-28, 60);
    ctx.lineTo(28, 60);
    ctx.lineTo(22, 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fuselage body
    if (renderer && typeof renderer.roundRectPath === 'function') {
      renderer.roundRectPath(ctx, -40, -110, 80, 160, 34);
      ctx.fillStyle = '#FFFDF7';
      ctx.fill();
      ctx.strokeStyle = '#3D314A';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    // Nose cone
    ctx.fillStyle = '#FF8787';
    ctx.beginPath();
    ctx.moveTo(-36, -92);
    ctx.quadraticCurveTo(0, -172, 36, -92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Porthole window
    ctx.fillStyle = '#74C0FC';
    ctx.beginPath();
    ctx.arc(0, -56, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(-6, -62, 6, 0, Math.PI * 2);
    ctx.fill();

    // 5 Fuel Crystal Slots on rocket body
    var litCount = state.blastOffTimer > 0 ? state.crystalsTarget : state.crystals;
    for (var fi = 0; fi < state.crystalsTarget; fi++) {
      var segY = 26 - fi * 13;
      var lit = fi < litCount;
      if (renderer && typeof renderer.roundRectPath === 'function') {
        renderer.roundRectPath(ctx, -20, segY, 40, 9, 4);
        ctx.fillStyle = lit ? '#63E6BE' : '#DEE2E6';
        ctx.fill();
        ctx.strokeStyle = '#3D314A';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    ctx.restore();

    // Side Fuel Crystal Gauge
    if (renderer && typeof renderer.roundRectPath === 'function') {
      renderer.roundRectPath(ctx, 845, 360, 102, 232, 18);
      ctx.fillStyle = 'rgba(255, 249, 236, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#FFD43B';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#2B2D42';
      ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('FUEL', 896, 382);

      for (var gi = 0; gi < state.crystalsTarget; gi++) {
        var cy = 560 - gi * 36;
        var filled = gi < litCount;
        if (typeof renderer.drawStar === 'function') {
          renderer.drawStar(
            ctx,
            896,
            cy,
            13,
            6,
            5,
            filled ? '#63E6BE' : '#E9ECEF',
            '#3D314A',
            1.8
          );
        }
      }
    }
  }

  function drawScene(ctx, state, renderer) {
    if (!ctx || !state) return;
    var r = renderer || EduGames.Renderer || null;

    ctx.save();

    // 1. Twilight sky + moon + ringed planet + twinkling stars
    fillTwilightSky(ctx);
    for (var si = 0; si < state.starsBg.length; si++) {
      var st = state.starsBg[si];
      var tw = 0.5 + 0.5 * Math.sin(state.time * st.speed + st.phase);
      ctx.save();
      ctx.globalAlpha = 0.35 + tw * 0.65;
      if (r && typeof r.drawStar === 'function') {
        r.drawStar(ctx, st.x, st.y, st.size, st.size * 0.42, 4, '#FFF3BF', null, 0);
      }
      ctx.restore();
    }
    drawCrescentMoon(ctx);
    drawPlanet(ctx, r);

    // 2. Moonlit launchpad horizon
    ctx.fillStyle = '#535A88';
    ctx.beginPath();
    ctx.moveTo(0, 595);
    ctx.quadraticCurveTo(420, 560, 860, 588);
    ctx.quadraticCurveTo(1080, 570, 1280, 594);
    ctx.lineTo(1280, LOGICAL_HEIGHT);
    ctx.lineTo(0, LOGICAL_HEIGHT);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#404670';
    ctx.fillRect(0, 625, LOGICAL_WIDTH, 95);

    // 3. Mission Board
    drawMissionBoard(ctx, r, state);

    // 4. Launch Pads
    for (var pi = 0; pi < state.pads.length; pi++) {
      drawChoicePad(ctx, r, state.pads[pi]);
    }

    // 5. Rocket & 5-crystal Fuel Gauge
    drawRocketAndFuel(ctx, r, state);

    // 6. Critter Astronaut with translucent space helmet
    var astroX = 148;
    var astroY = 615;
    if (r && typeof r.drawCritter === 'function') {
      r.drawCritter(ctx, state.critterId, astroX, astroY, 1.8, state.critterState);
    }
    ctx.save();
    ctx.fillStyle = 'rgba(165, 216, 255, 0.22)';
    ctx.strokeStyle = '#A5D8FF';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(astroX, astroY - 17, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(astroX, astroY - 17, 29, -2.4, -1.6);
    ctx.stroke();
    ctx.restore();

    // 7. Gentle Hint Banner on Miss
    if (state.showHint && state.currentQuestion && r && typeof r.roundRectPath === 'function') {
      r.roundRectPath(ctx, 250, 588, 565, 92, 18);
      ctx.fillStyle = 'rgba(255, 249, 236, 0.96)';
      ctx.fill();
      ctx.strokeStyle = '#FFD43B';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#5F3DC4';
      ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Mission Clue', 532, 612);

      ctx.fillStyle = '#2B2D42';
      ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
      ctx.fillText(state.currentQuestion.hintText || 'Look closely at the clues!', 532, 646);
    }

    // 8. Particles
    if (state.particles && typeof state.particles.draw === 'function') {
      state.particles.draw(ctx);
    }

    // 9. Orbit Launch / Unlock Banner
    if ((state.blastOffTimer > 0 || state.unlockTimer > 0) && r && typeof r.roundRectPath === 'function') {
      var bannerMsg = state.unlockTimer > 0 && state.unlockNotice
        ? state.unlockNotice
        : 'ORBIT LAUNCH #' + state.launches + '! +2 Bonus Stars!';
      r.roundRectPath(ctx, 240, 355, 530, 52, 18);
      ctx.fillStyle = '#FFD43B';
      ctx.fill();
      ctx.strokeStyle = '#3D314A';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#2B2D42';
      ctx.font = 'bold 23px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bannerMsg, 505, 381);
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
      container.getAttribute('data-testid') === 'rocket-screen';

    var rootEl;
    if (hasScreenTestId) {
      container.innerHTML = '';
      rootEl = container;
      if (rootEl.classList && typeof rootEl.classList.add === 'function') {
        rootEl.classList.add('ssa-mini-shell', 'ssa-rocket-shell');
      }
    } else {
      container.innerHTML = '';
      rootEl = document.createElement('section');
      rootEl.setAttribute('data-testid', 'rocket-screen');
      rootEl.className = 'ssa-mini-shell ssa-rocket-shell';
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
    scoreEl.setAttribute('data-testid', 'rocket-score');

    var speakBtn = document.createElement('button');
    speakBtn.type = 'button';
    speakBtn.className = 'ssa-speak-btn';
    speakBtn.setAttribute('data-testid', 'rocket-speak-btn');
    speakBtn.setAttribute('aria-label', 'Hear prompt again');
    speakBtn.textContent = '🔊';

    pillsWrap.appendChild(scoreEl);
    pillsWrap.appendChild(speakBtn);
    hudBar.appendChild(backBtn);
    hudBar.appendChild(pillsWrap);

    // Prompt + Feedback card (two child blocks inside rocket-prompt)
    var promptCard = document.createElement('div');
    promptCard.className = 'ssa-prompt-card';

    var promptEl = document.createElement('div');
    promptEl.className = 'ssa-prompt-text';
    promptEl.setAttribute('data-testid', 'rocket-prompt');

    var promptLeadEl = document.createElement('div');
    promptLeadEl.className = 'ssa-prompt-lead';

    var promptSeqEl = document.createElement('div');
    promptSeqEl.className = 'ssa-prompt-seq';

    promptEl.appendChild(promptLeadEl);
    if (typeof document.createTextNode === 'function') {
      promptEl.appendChild(document.createTextNode('\n'));
    }
    promptEl.appendChild(promptSeqEl);

    var feedbackEl = document.createElement('div');
    feedbackEl.className = 'ssa-feedback-bar';
    feedbackEl.setAttribute('data-testid', 'rocket-feedback');

    promptCard.appendChild(promptEl);
    promptCard.appendChild(feedbackEl);

    // Canvas stage
    var stageWrap = document.createElement('div');
    stageWrap.className = 'ssa-stage-wrap';
    var canvas = document.createElement('canvas');
    canvas.className = 'ssa-game-canvas';
    canvas.setAttribute('data-testid', 'rocket-canvas');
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
      btn.setAttribute('data-testid', 'rocket-choice-' + ci);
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

    function syncDom() {
      scoreEl.textContent = '🚀 ' + state.crystals + '/' + state.crystalsTarget + '  ·  🪙 ' + state.starsEarned;

      var lines = formatPromptLines(state.currentQuestion);
      promptLeadEl.textContent = state.currentQuestion && state.currentQuestion.mode === 'pattern' ? '🚀' : lines.lead;
      promptSeqEl.textContent = lines.body;
      feedbackEl.textContent = state.feedbackText;

      for (var i = 0; i < choiceBtns.length; i++) {
        var pad = state.pads[i];
        var btnEl = choiceBtns[i];
        if (pad) {
          btnEl.textContent = pad.label;
          btnEl.disabled = Boolean(state.roundResolved || pad.chosenCorrect || pad.disabledWrong);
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
        var delayMs = res.blastedOff ? 1750 : 560;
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
      var hit = hitTestChoicePad(state, pt.x, pt.y);
      if (hit) {
        submitChoice(hit.index);
      }
    });

    addTrackedListener(canvas, 'mousemove', function (e) {
      if (destroyed) return;
      var pt = clientToLogical(canvas, e.clientX, e.clientY);
      var hit = pt ? hitTestChoicePad(state, pt.x, pt.y) : null;
      for (var i = 0; i < state.pads.length; i++) {
        state.pads[i].hovered = Boolean(hit && hit.index === state.pads[i].index);
      }
    });

    addTrackedListener(canvas, 'mouseleave', function () {
      for (var i = 0; i < state.pads.length; i++) {
        state.pads[i].hovered = false;
      }
    });

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      addTrackedListener(window, 'keydown', handleKey);
    }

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
          crystals: state.crystals,
          launches: state.launches,
          roundNumber: state.roundNumber,
          roundResolved: state.roundResolved,
          showHint: state.showHint,
          currentQuestion: state.currentQuestion,
          tier: profile ? profile.currentTier : 1,
          unbankedAttempts: state.unbankedAttempts
        };
      }
    };
  }

  EduGames.RocketHop = {
    LOGICAL_WIDTH: LOGICAL_WIDTH,
    LOGICAL_HEIGHT: LOGICAL_HEIGHT,
    CRYSTALS_FOR_LAUNCH: CRYSTALS_FOR_LAUNCH,
    createState: createState,
    nextRound: nextRound,
    submitAnswer: submitAnswer,
    stepSimulation: stepSimulation,
    drawScene: drawScene,
    hitTestChoicePad: hitTestChoicePad,
    clientToLogical: clientToLogical,
    formatPromptLines: formatPromptLines,
    formatPromptText: formatPromptText,
    flushSession: flushSession,
    mount: mount
  };
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
